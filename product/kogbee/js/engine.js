/**
 * Scene-morphing particle engine (three.js).
 *
 * Every "scene" is a full arrangement of actors (bees, hive, flowers, icons…).
 * All scenes are baked into two float textures:
 *   uPos: xyz + point size,  uCol: rgb + alpha
 * The vertex shader blends scene A → scene B as you scroll. Because particle i
 * always belongs to the same point of the same actor, a bee keeps its shape
 * while it flies from the hive to a flower.
 *
 * Look & feel inspired by Crystal Bird (github.com/SahilK-027/Crystal-Bird):
 * part of each shape's particles are born on its surface, drift along a
 * simplex-noise flowfield, fade out and respawn, so shapes look alive and
 * glow with additive blending.
 */
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, DataTexture, FloatType,
  LineSegments, NearestFilter, NormalBlending, PerspectiveCamera, Points, RGBAFormat, Scene, ShaderMaterial, Vector3, WebGLRenderer
} from 'three';
import { mulberry32 } from './sampler.js';

const NOISE = /* glsl */ `
  vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
  vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
  vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
  vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
  float snoise(vec3 v){
    const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
    vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
    vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
    vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
    i=mod289(i);
    vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
    float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;
    vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
    vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
    vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
    vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
    vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
    vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
    vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
    p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
    vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
    return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
  }
`;

const makeVertexShader = (lines) => /* glsl */ `
  ${lines ? '#define LINES' : ''}
  uniform sampler2D uPos;
  uniform sampler2D uCol;
  uniform float uTexW;
  uniform float uTexH;
  uniform float uRows;
  uniform float uA;
  uniform float uB;
  uniform float uMix;
  uniform float uTime;
  uniform float uScale;
  uniform vec2  uCenter;
  uniform vec2  uOffset;
  uniform float uRecenter;
  uniform float uDustStart;
  uniform vec2  uDustFill;
  uniform float uIntro;
  uniform float uProj;
  uniform float uPixelRatio;
  uniform float uAlpha;
  uniform float uBurst;
  uniform float uStream;
  uniform float uMotion;
  uniform vec2  uMouse;
  uniform vec3  uTint;
  uniform float uTintAmt;

  attribute float aIndex;
  attribute float aSeed;
  attribute vec4  aMotion;   // wing, fly, phase, swirl
  attribute float aTint;
  attribute float aNode;
  uniform float uLine;

  varying vec4 vColor;

  ${NOISE}

  vec2 uvFor(float scene) {
    float row = scene * uRows + floor(aIndex / uTexW);
    float col = mod(aIndex, uTexW);
    return vec2((col + 0.5) / uTexW, (row + 0.5) / uTexH);
  }

  void main() {
    vec2 ua = uvFor(uA), ub = uvFor(uB);
    float m = smoothstep(0.0, 1.0, uMix);
    vec4 pa = texture2D(uPos, ua), pb = texture2D(uPos, ub);
    vec4 ca = texture2D(uCol, ua), cb = texture2D(uCol, ub);
    vec3 pos = mix(pa.xyz, pb.xyz, m);
    float size = mix(pa.w, pb.w, m);
    vec4 col = mix(ca, cb, m);

    float t = uTime * uMotion;
    float ph = aMotion.z * 6.2831853;
    float arc = sin(m * 3.14159265);

    // Flying actors (bees, AI models): arc between scenes, gentle hover
    pos.y += arc * aMotion.y * 0.9;
    pos.y += sin(t * 3.0 + ph) * 0.05 * aMotion.y;
    pos.x += cos(t * 2.1 + ph) * 0.035 * aMotion.y;
    // Wings flutter (amplitude grows toward the wing tip)
    pos.y += sin(t * 46.0 + ph * 3.0) * aMotion.x * size * 2.4;

    // Loose actors swirl while morphing
    float swirlAmt = (arc * 0.45 + uBurst * 0.8) * aMotion.w;
    if (swirlAmt > 0.002) {
      vec3 sw = vec3(snoise(pos * 0.45 + t * 0.15), snoise(pos * 0.45 + 17.0 + t * 0.15), 0.0);
      pos += sw * swirlAmt;
    }

    // Crystal-Bird style flowfield streamers: born on the shape, drift, fade, respawn
    #ifdef LINES
    float streamer = 0.0;
    #else
    float streamer = step(1.0 - uStream, fract(aSeed * 13.37)) * aMotion.w * (1.0 - aNode);
    #endif
    float life = fract(t * (0.10 + aSeed * 0.12) + aSeed * 7.0);
    if (streamer > 0.0) {
      vec3 base = pos;
      vec3 flow = normalize(vec3(
        snoise(vec3(base.xy * 0.55, t * 0.08)),
        snoise(vec3(base.xy * 0.55 + 31.0, t * 0.08)) + 0.35,
        snoise(vec3(base.xy * 0.55 + 67.0, t * 0.08)) * 0.5
      ) + 0.0001);
      pos += flow * life * life * 0.9 * streamer;
    }
    float lifeFade = mix(1.0, smoothstep(0.0, 0.08, life) * smoothstep(1.0, 0.55, life), streamer);

    // Tiny shimmer for everyone
    pos += vec3(sin(t * 1.3 + aSeed * 40.0), cos(t * 1.1 + aSeed * 31.0), 0.0) * 0.006;

    // Fly-in assembly: particles start scattered in space and gather into the shape
    if (uIntro > 0.0) {
      vec3 rp = (vec3(fract(aSeed * 91.37), fract(aSeed * 47.73), fract(aSeed * 13.19)) - 0.5) * vec3(26.0, 16.0, 10.0);
      float k = uIntro * uIntro * (3.0 - 2.0 * uIntro);
      k = clamp(k * (0.8 + fract(aSeed * 7.7) * 0.4), 0.0, 1.0);
      pos = mix(pos, rp, k);
    }

    // Framing (narrow screens re-centre and shrink the scene)
    vec3 rawPos = pos;
    pos.xy = (pos.xy - uCenter) * uScale + uCenter * (1.0 - uRecenter) + uOffset;
    pos.z *= uScale;
    // Background dust can be pinned to the whole screen, whatever the scene framing
    if (uDustFill.x > 0.0 && aIndex >= uDustStart) { pos.xy = rawPos.xy * uDustFill; pos.z = rawPos.z; }

    // Cursor parts the swarm a little
    vec2 d = pos.xy - uMouse;
    float dl = length(d);
    pos.xy += normalize(d + 0.0001) * smoothstep(1.4, 0.0, dl) * 0.45;

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    vec3 rgb = mix(col.rgb, uTint, uTintAmt * aTint);
    #ifdef LINES
    vColor = vec4(rgb, col.a * uAlpha * uLine);
    #else
    float sz = size * uScale * (streamer > 0.5 ? (0.55 + 0.6 * (1.0 - life)) : 1.0) * (1.0 + aNode * 0.7);
    gl_PointSize = max(1.0, sz * uProj * uPixelRatio / -mv.z);
    vColor = vec4(rgb, col.a * lifeFade * uAlpha);
    #endif
  }
`;

const lineFragment = /* glsl */ `
  varying vec4 vColor;
  void main() { gl_FragColor = vec4(vColor.rgb * 1.2, vColor.a); }
`;

const fragmentShader = /* glsl */ `
  varying vec4 vColor;
  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;
    // Solid, crisp dots (like image-to-particle pens) with a soft rim
    float a = smoothstep(0.5, 0.42, d); // crisp edge → tiny, clearly separated dots
    vec3 c = vColor.rgb * 1.08 + vec3(0.06) * smoothstep(0.3, 0.0, d);
    gl_FragColor = vec4(c, a * vColor.a);
  }
`;

/**
 * @typedef {{ name:string, shape:object, count:number, fly?:number, swirl?:number, tint?:number, sizeMul?:number }} Actor
 * @typedef {{ x:number, y:number, z?:number, s:number, rot?:number, flip?:boolean, a?:number }} Placement
 * Scene: { center:[x,y], span:number, dust:'spread'|'lattice'|'none', dustAlpha?:number, place:{[actor]:Placement} }
 */

const TEX_W = 512;

export function bakeDataset({ actors, scenes, total, hidden, dustColor = [1, 0.9, 0.6], seed = 1 }) {
  const rows = Math.ceil(total / TEX_W);
  const texH = rows * scenes.length;
  const pos = new Float32Array(TEX_W * texH * 4);
  const col = new Float32Array(TEX_W * texH * 4);
  const aSeed = new Float32Array(total);
  const aMotion = new Float32Array(total * 4);
  const aTint = new Float32Array(total);
  const aNode = new Float32Array(total);
  const edges = [];
  const rand = mulberry32(seed);

  // Allocate particle ranges
  // Fit every actor into the budget proportionally (sample order is random, so a prefix is an even subset)
  const wanted = actors.reduce((sum, a) => sum + (a.count ?? a.shape.count), 0);
  const fit = Math.min(1, (total * 0.93) / wanted);
  let cursor = 0;
  const ranges = actors.map((a) => {
    const want = Math.floor((a.count ?? a.shape.count) * fit);
    const r = { actor: a, start: cursor, count: Math.max(0, Math.min(want, a.shape.count, total - cursor)) };
    cursor += r.count;
    return r;
  });
  const dustStart = cursor, dustCount = total - cursor;

  for (let i = 0; i < total; i++) aSeed[i] = rand();
  ranges.forEach((r, k) => {
    const phase = (k * 0.137) % 1;
    for (let j = 0; j < r.count; j++) {
      const i = r.start + j, o = i * 4;
      aMotion[o] = r.actor.shape.wing[j] || 0;
      aMotion[o + 1] = r.actor.fly || 0;
      aMotion[o + 2] = phase;
      aMotion[o + 3] = r.actor.swirl ?? 1;
      aTint[i] = r.actor.tint || 0;
    }
    // Plexus: pick node particles and connect each to its nearest neighbours (low-poly wireframe look)
    if (r.actor.plexus !== true || r.count < 40) return;
    const nodeCount = Math.max(12, Math.min(r.actor.nodes || 220, Math.floor(r.count * 0.05)));
    const step = Math.max(1, Math.floor(r.count / nodeCount));
    const nodes = [];
    for (let j = 0; j < r.count; j += step) if (r.actor.shape.col[j * 4 + 3] > 0.3) nodes.push(j);
    const P = r.actor.shape.pos;
    const maxD = 3.2 * Math.sqrt(0.3 / nodes.length);
    const seen = new Set();
    for (const a of nodes) {
      aNode[r.start + a] = 1;
      const near = [];
      for (const b of nodes) {
        if (a === b) continue;
        const d = Math.hypot(P[a * 2] - P[b * 2], P[a * 2 + 1] - P[b * 2 + 1]);
        if (d < maxD) near.push([d, b]);
      }
      near.sort((x, y) => x[0] - y[0]);
      for (const [, b] of near.slice(0, 3)) {
        const key = a < b ? a * 100000 + b : b * 100000 + a;
        if (seen.has(key)) continue;
        seen.add(key);
        edges.push(r.start + a, r.start + b);
      }
    }
  });
  const dustRand = [];
  for (let j = 0; j < dustCount; j++) {
    const i = dustStart + j, o = i * 4;
    aMotion[o + 2] = rand(); aMotion[o + 3] = 1; aTint[i] = 1;
    dustRand.push([rand(), rand(), rand(), rand()]);
  }

  const lastPlace = {};
  scenes.forEach((scene, s) => {
    const base = s * rows * TEX_W;
    for (const r of ranges) {
      const a = r.actor, sh = a.shape;
      // Not in this scene → fade out where it was last (or at its hidden spot)
      let p = scene.place[a.name];
      if (!p) p = { ...(lastPlace[a.name] || hidden[a.name] || { x: 0, y: 0, s: 0.01 }), a: 0 };
      else lastPlace[a.name] = p;
      const alpha = p.a ?? 1;
      const c = Math.cos(p.rot || 0), sn = Math.sin(p.rot || 0);
      const fx = p.flip ? -1 : 1;
      // If the budget trimmed this actor, its dots spread out → grow them to keep the shape solid
      const thin = Math.sqrt(sh.count / Math.max(1, r.count));
      const ps = Math.min(0.08, Math.max(0.006, p.s * (sh.spacing || 0.01) * 1.45 * thin)) * (a.sizeMul || 1);
      for (let j = 0; j < r.count; j++) {
        const i = r.start + j, o = (base + i) * 4;
        const lx = sh.pos[j * 2] * p.s * fx, ly = sh.pos[j * 2 + 1] * p.s;
        pos[o] = p.x + lx * c - ly * sn;
        pos[o + 1] = p.y + lx * sn + ly * c;
        pos[o + 2] = (p.z || 0) + (aSeed[i] - 0.5) * 0.06 * (a.flat ? Math.min(p.s, 0.6) : p.s);
        pos[o + 3] = ps;
        col[o] = sh.col[j * 4]; col[o + 1] = sh.col[j * 4 + 1]; col[o + 2] = sh.col[j * 4 + 2];
        col[o + 3] = sh.col[j * 4 + 3] * alpha;
      }
    }
    // Ambient dust
    for (let j = 0; j < dustCount; j++) {
      const i = dustStart + j, o = (base + i) * 4;
      const [r1, r2, r3, r4] = dustRand[j];
      let x, y, z;
      if (scene.dust === 'lattice') {
        // points along a loose honeycomb lattice
        const R = 1.25, dx = R * Math.sqrt(3), dy = R * 1.5;
        const colI = Math.floor(r1 * 14) - 7, rowI = Math.floor(r2 * 9) - 4;
        const cx = colI * dx + (rowI & 1 ? dx / 2 : 0), cy = rowI * dy;
        const t = r3 * 6, side = Math.floor(t), f = t - side;
        const a0 = Math.PI / 6 + side * Math.PI / 3, a1 = a0 + Math.PI / 3;
        x = cx + (Math.cos(a0) * (1 - f) + Math.cos(a1) * f) * R;
        y = cy + (Math.sin(a0) * (1 - f) + Math.sin(a1) * f) * R;
        z = -2.5 + r4 * 0.4;
      } else {
        x = (r1 - 0.5) * 22; y = (r2 - 0.5) * 12; z = -1 - r3 * 3;
      }
      pos[o] = x; pos[o + 1] = y; pos[o + 2] = z; pos[o + 3] = 0.03 + r4 * 0.04;
      col[o] = dustColor[0]; col[o + 1] = dustColor[1]; col[o + 2] = dustColor[2];
      col[o + 3] = scene.dust === 'none' ? 0 : (scene.dustAlpha ?? 0.35) * (0.4 + r4 * 0.6);
    }
  });

  return {
    total, rows, texH, dustStart, pos, col, aSeed, aMotion, aTint, aNode, edges: Uint32Array.from(edges),
    centers: scenes.map((s) => s.center || [0, 0]),
    spans: scenes.map((s) => s.span || 16),
    lifts: scenes.map((s) => s.lift || 0),
    // optional full-screen fit ([world height, world width]) and ground line pinned to the screen bottom
    fills: scenes.map((s) => s.fill || null),
    grounds: scenes.map((s) => (s.ground ?? null))
  };
}

export function createEngine({ canvas, total, reducedMotion }) {
  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
  } catch (err) {
    console.warn('[KogBee] WebGL unavailable — static background only.', err);
    return null;
  }
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const camera = new PerspectiveCamera(50, 1, 0.1, 100);
  camera.position.set(0, 0, 12);

  const aIndex = new Float32Array(total);
  for (let i = 0; i < total; i++) aIndex[i] = i;
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(total * 3), 3));
  geometry.setAttribute('aIndex', new BufferAttribute(aIndex, 1));
  geometry.setAttribute('aSeed', new BufferAttribute(new Float32Array(total), 1));
  geometry.setAttribute('aMotion', new BufferAttribute(new Float32Array(total * 4), 4));
  geometry.setAttribute('aTint', new BufferAttribute(new Float32Array(total), 1));
  geometry.setAttribute('aNode', new BufferAttribute(new Float32Array(total), 1));

  const u = {
    uPos: { value: null }, uCol: { value: null },
    uTexW: { value: TEX_W }, uTexH: { value: 1 }, uRows: { value: 1 },
    uA: { value: 0 }, uB: { value: 0 }, uMix: { value: 0 },
    uTime: { value: 0 }, uScale: { value: 1 }, uCenter: { value: { x: 0, y: 0 } }, uOffset: { value: { x: 0, y: 0 } }, uRecenter: { value: 0 }, uDustStart: { value: 1e9 }, uDustFill: { value: { x: 0, y: 0 } }, uIntro: { value: 0 },
    uProj: { value: 1 }, uPixelRatio: { value: 1 }, uAlpha: { value: 0 }, uBurst: { value: 0 },
    uStream: { value: reducedMotion ? 0 : 0.05 }, uMotion: { value: reducedMotion ? 0.2 : 1 },
    uMouse: { value: { x: 99, y: 99 } },
    uTint: { value: { r: 1, g: 0.72, b: 0, isColor: true } }, uTintAmt: { value: 0 },
    uLine: { value: 0.22 }
  };
  const material = new ShaderMaterial({
    uniforms: u, vertexShader: makeVertexShader(false), fragmentShader,
    transparent: true, depthWrite: false, depthTest: false, blending: NormalBlending
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  scene.add(points);

  const lineMaterial = new ShaderMaterial({
    uniforms: u, vertexShader: makeVertexShader(true), fragmentShader: lineFragment,
    transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending
  });
  let lines = null;

  const datasets = new Map();
  let current = null;
  const track = { list: [0], target: 0, value: 0 };
  let fade = { from: 0, to: 1, t: 1, dur: 0.6, onDone: null };
  const mouse = { tx: 99, ty: 99, x: 99, y: 99 };
  let burst = 0;
  let intro = { v: 0, t: 1, dur: 2.2 };
  let halfH = 1, halfW = 1;
  // Stage: the part of the screen a scene is fitted into (fractions of width), eased between chapters.
  // { x0: 0, x1: 1 } = whole screen; { x0: .42, x1: .97 } = right of a text column.
  const stage = { x0: 0, x1: 1, tx0: 0, tx1: 1, on: false };

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    u.uPixelRatio.value = dpr;
    u.uProj.value = h / (2 * Math.tan((camera.fov * Math.PI) / 360));
    halfH = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
    halfW = halfH * camera.aspect;
  }
  resize();
  window.addEventListener('resize', resize);

  if (window.matchMedia('(pointer: fine)').matches && !reducedMotion) {
    window.addEventListener('pointermove', (e) => {
      mouse.tx = ((e.clientX / window.innerWidth) * 2 - 1) * halfW;
      mouse.ty = (-(e.clientY / window.innerHeight) * 2 + 1) * halfH;
    }, { passive: true });
    document.addEventListener('pointerleave', () => { mouse.tx = 99; mouse.ty = 99; });
  }

  function apply(name) {
    const d = datasets.get(name);
    if (!d) return;
    current = name;
    const mk = (data) => {
      const t = new DataTexture(data, TEX_W, d.texH, RGBAFormat, FloatType);
      t.minFilter = NearestFilter; t.magFilter = NearestFilter; t.needsUpdate = true;
      return t;
    };
    u.uPos.value?.dispose(); u.uCol.value?.dispose();
    u.uPos.value = mk(d.pos); u.uCol.value = mk(d.col);
    u.uTexH.value = d.texH; u.uRows.value = d.rows; u.uDustStart.value = d.dustStart ?? 1e9;
    geometry.setAttribute('aSeed', new BufferAttribute(d.aSeed, 1));
    geometry.setAttribute('aMotion', new BufferAttribute(d.aMotion, 4));
    geometry.setAttribute('aTint', new BufferAttribute(d.aTint, 1));
    geometry.setAttribute('aNode', new BufferAttribute(d.aNode, 1));

    // Wireframe: every line vertex points at a particle index and copies its attributes
    if (lines) { scene.remove(lines); lines.geometry.dispose(); lines = null; }
    if (d.edges.length) {
      const n = d.edges.length;
      const lg = new BufferGeometry();
      const li = new Float32Array(n), ls = new Float32Array(n), lm = new Float32Array(n * 4), lt = new Float32Array(n), ln = new Float32Array(n);
      for (let k = 0; k < n; k++) {
        const i = d.edges[k];
        li[k] = i; ls[k] = d.aSeed[i]; lt[k] = d.aTint[i];
        lm[k * 4] = d.aMotion[i * 4]; lm[k * 4 + 1] = d.aMotion[i * 4 + 1]; lm[k * 4 + 2] = d.aMotion[i * 4 + 2]; lm[k * 4 + 3] = d.aMotion[i * 4 + 3];
      }
      lg.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3));
      lg.setAttribute('aIndex', new BufferAttribute(li, 1));
      lg.setAttribute('aSeed', new BufferAttribute(ls, 1));
      lg.setAttribute('aMotion', new BufferAttribute(lm, 4));
      lg.setAttribute('aTint', new BufferAttribute(lt, 1));
      lg.setAttribute('aNode', new BufferAttribute(ln, 1));
      lines = new LineSegments(lg, lineMaterial);
      lines.frustumCulled = false;
      scene.add(lines);
    }
  }

  function startFade(to, dur, onDone) {
    fade = { from: u.uAlpha.value, to, t: 0, dur, onDone };
  }

  let last = performance.now(), time = 0, running = true;
  function frame() {
    if (!running) return;
    requestAnimationFrame(frame);
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now; time += dt;

    if (fade.t < 1) {
      fade.t = Math.min(1, fade.t + dt / fade.dur);
      u.uAlpha.value = fade.from + (fade.to - fade.from) * fade.t;
      if (fade.t >= 1 && fade.onDone) { const cb = fade.onDone; fade.onDone = null; cb(); }
    }

    const d = datasets.get(current);
    if (d) {
      track.value += (track.target - track.value) * (1 - Math.exp(-dt * 5));
      const n = track.list.length;
      const p = Math.min(Math.max(track.value, 0), n - 1);
      const i = Math.min(Math.floor(p), n - 1);
      const j = Math.min(i + 1, n - 1);
      const m = p - i;
      const A = track.list[i], B = track.list[j];
      u.uA.value = A; u.uB.value = B; u.uMix.value = m;

      // Framing
      const cA = d.centers[A], cB = d.centers[B];
      const span = d.spans[A] + (d.spans[B] - d.spans[A]) * m;
      const lift = d.lifts[A] + (d.lifts[B] - d.lifts[A]) * m;
      const narrow = window.innerWidth < 992;
      const cx = cA[0] + (cB[0] - cA[0]) * m, cy = cA[1] + (cB[1] - cA[1]) * m;
      if (stage.on && !narrow) {
        stage.x0 += (stage.tx0 - stage.x0) * (1 - Math.exp(-dt * 4));
        stage.x1 += (stage.tx1 - stage.x1) * (1 - Math.exp(-dt * 4));
        const w = (stage.x1 - stage.x0) * halfW * 2;
        // fit the scene's width into the stage, and its height (≈ 0.6 × span) into the screen;
        // a scene with `fill` fits its world height to the full screen height (capped by its width)
        const fitOf = (k) => {
          const f = d.fills && d.fills[k];
          if (f) return Math.min((halfH * 2) / f[0], (w * 0.98) / f[1]);
          return Math.min(1.25, (w * 0.92) / d.spans[k], (halfH * 2 * 0.8) / (d.spans[k] * 0.62));
        };
        const scale = fitOf(A) + (fitOf(B) - fitOf(A)) * m;
        // a scene with `ground` stands its ground line on the bottom edge of the screen
        const offOf = (k) => {
          const g = d.grounds && d.grounds[k];
          return g == null ? 0 : -halfH - (g - cy) * scale;
        };
        u.uScale.value = scale;
        u.uCenter.value = { x: cx, y: cy };
        u.uOffset.value = { x: -halfW + halfW * 2 * (stage.x0 + stage.x1) / 2, y: offOf(A) + (offOf(B) - offOf(A)) * m };
        u.uRecenter.value = 1;
        // dust (baked within ±11 × ±6 at depth −1…−4) stretched to cover the screen edge to edge
        const k = (camera.position.z + 2.5) / camera.position.z;
        u.uDustFill.value = { x: (halfW * k * 1.04) / 11, y: (halfH * k * 1.04) / 6 };
      } else {
        u.uDustFill.value = { x: 0, y: 0 };
        const scale = Math.min(1, (halfW * 2 * 0.94) / span);
        u.uScale.value = scale;
        u.uCenter.value = { x: cx, y: cy };
        u.uOffset.value = { x: 0, y: narrow ? lift : 0 };
        u.uRecenter.value = narrow ? 1 : 0;
      }
    }

    if (intro.t < 1) { intro.t = Math.min(1, intro.t + dt / intro.dur); intro.v = 1 - intro.t; }
    u.uIntro.value = reducedMotion ? 0 : intro.v;
    burst *= Math.exp(-dt * 3);
    u.uBurst.value = burst;
    u.uTime.value = time;
    mouse.x += (mouse.tx - mouse.x) * 0.08; mouse.y += (mouse.ty - mouse.y) * 0.08;
    u.uMouse.value = { x: mouse.x, y: mouse.y };
    camera.position.x += (Math.max(-1, Math.min(1, mouse.x / 10)) * 0.4 - camera.position.x) * 0.04;
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) running = false;
    else if (!running) { running = true; last = performance.now(); frame(); }
  });
  frame();

  // World → screen projection that mirrors the shader's framing (used by the hero overlay)
  const _v = new Vector3();
  function project(x, y, z = 0) {
    const sc = u.uScale.value, c = u.uCenter.value, rc = u.uRecenter.value, off = u.uOffset.value;
    const px = (x - c.x) * sc + c.x * (1 - rc) + off.x;
    const py = (y - c.y) * sc + c.y * (1 - rc) + off.y;
    _v.set(px, py, z * sc).project(camera);
    return { x: (_v.x + 1) / 2 * window.innerWidth, y: (1 - _v.y) / 2 * window.innerHeight };
  }

  return {
    project,
    get progress() { return track.value; },
    get trackList() { return track.list; },
    get intro() { return u.uIntro.value; },
    /** fit scenes into part of the screen: setStage(0.42, 0.97) → right of a text column; setStage(null) → whole screen */
    setStage(x0, x1 = 1) {
      if (x0 == null) { stage.on = false; stage.tx0 = stage.x0 = 0; stage.tx1 = stage.x1 = 1; return; }
      if (!stage.on) { stage.x0 = x0; stage.x1 = x1; }
      stage.on = true; stage.tx0 = x0; stage.tx1 = x1;
    },
    /** fly the current scene's particles in again (e.g. when the hero screen comes back) */
    replayIntro(dur = 2.0) { if (!reducedMotion) intro = { v: 1, t: 0, dur }; },
    get alpha() { return u.uAlpha.value; },
    renderer, scene, camera, points,
    uniforms: u,
    add(name, data) { datasets.set(name, data); },
    has(name) { return datasets.has(name); },
    get current() { return current; },
    /** Cross-fade to another dataset and follow its scene track. */
    use(name, list, start = 0, { holdIntro = false } = {}) {
      if (!datasets.has(name)) return;
      const swap = () => {
        apply(name);
        track.list = list; track.target = start; track.value = start;
        // holdIntro: keep the particles scattered (not assembling) until replayIntro() — e.g. while the page loader covers them
        intro = holdIntro && !reducedMotion ? { v: 1, t: 0, dur: Infinity } : { v: 1, t: 0, dur: 2.2 };
        startFade(1, 0.5);
      };
      if (!current) { swap(); return; }
      startFade(0, 0.35, swap);
    },
    setTrack(list) { track.list = list; },
    setProgress(p, jump = false) { track.target = p; if (jump) track.value = p; },
    burst(v = 1) { burst = Math.max(burst, v); },
    setTint(color, amt) {
      if (color) { u.uTint.value = { r: color.r, g: color.g, b: color.b, isColor: true }; }
      u.uTintAmt.value = amt;
    }
  };
}
