// Building blocks shared by the interiors (boxes, materials, textures, the lift bank).
'use strict';

// INTERIORS — rooms are built from simple shapes and shaders. Each room is a THREE.Group:
//   atrium (lobby + 180 m atrium), mahara (aquarium restaurant), suite (Royal Suite).
// Positions are in metres inside each room; colours are the hex values passed to std(...).
// ================================================================ INTERIOR helpers
const seeded = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, ...o });
const goldMat = std(0xe0b04a, { metalness: 1, roughness: 0.24 });

/** Indexed grid surface from fn(v, u, out). */
function surface(rows, cols, fn) {
  const pos = [], idx = [], p = new THREE.Vector3();
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { fn(i / rows, j / cols, p); pos.push(p.x, p.y, p.z); }
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const a = i * (cols + 1) + j, b = a + cols + 1;
    idx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Instanced boxes from [{p, s, ry, c}] */
function boxes(name, list, material, withColor = false) {
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, list.length);
  im.name = name;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  list.forEach((b, i) => {
    q.setFromEuler(e.set(b.rx || 0, b.ry || 0, b.rz || 0));
    im.setMatrixAt(i, m.compose(b.p, q, b.s));
    if (withColor) im.setColorAt(i, c.set(b.c));
  });
  im.instanceMatrix.needsUpdate = true;
  im.computeBoundingSphere();
  return im;
}

// water: gradient + shimmering caustic bands, used for the inside of every tank (clear planted-tank water:
// greenish near the soil, pale toward the lamp)
const waterMat = new THREE.ShaderMaterial({
  uniforms: { time: shared.time, deep: { value: new THREE.Color(0x173d30) }, shallow: { value: new THREE.Color(0xd3eadf) } },
  side: THREE.BackSide,
  vertexShader: 'varying vec2 vUv; varying vec3 vP; void main(){ vUv = uv; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform float time; uniform vec3 deep; uniform vec3 shallow; varying vec2 vUv; varying vec3 vP;
    void main(){
      float h = clamp(vUv.y, 0.0, 1.0);
      vec3 col = mix(deep, shallow, pow(h, 1.4));
      float c = pow(abs(sin(vP.x * 1.7 + time * 0.9 + sin(vP.z * 1.3 + time)) * sin(vP.z * 1.9 - time * 0.7 + sin(vP.x * 1.1))), 5.0);
      col += vec3(0.6, 0.7, 0.6) * c * (0.12 + 0.35 * h);
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }`,
});
const tankGlass = new THREE.MeshStandardMaterial({ color: 0x9fe3ff, transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.2, depthWrite: false });

/** Texture drawn on a canvas by draw(ctx, width, height): sRGB, repeating. Used for marble, mosaics and fabrics. */
const canvasTex = (wpx, hpx, draw) => {
  const cv = document.createElement('canvas');
  cv.width = wpx; cv.height = hpx;
  draw(cv.getContext('2d'), wpx, hpx);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
};
/** Mosaic look over a canvas: a little colour jitter per tessera and a faint grout grid. */
const tesserae = (g, wpx, hpx, cell) => {
  const r = seeded(5);
  for (let y = 0; y < hpx; y += cell) for (let x = 0; x < wpx; x += cell) {
    g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${r() * 0.12})` : `rgba(255,255,255,${r() * 0.1})`;
    g.fillRect(x, y, cell, cell);
  }
  g.strokeStyle = 'rgba(30,20,10,0.3)'; g.lineWidth = Math.max(1, cell * 0.14);
  g.beginPath();
  for (let x = 0; x <= wpx; x += cell) { g.moveTo(x, 0); g.lineTo(x, hpx); }
  for (let y = 0; y <= hpx; y += cell) { g.moveTo(0, y); g.lineTo(wpx, y); }
  g.stroke();
};

// LIFTS (from photographs, used in the lobby and the Royal Suite): art deco doors of gold and black, with stepped
// gold bands, fans and scrolls, mirrored about the centre line where the two leaves meet
const liftDoorTex = canvasTex(256, 512, (g, w, h) => {
  g.fillStyle = '#1c1a16'; g.fillRect(0, 0, w, h);
  const half = () => {
    // grey-blue fans between gold ribs, rising from the middle of the door
    for (const [cy, r0, r1] of [[h * 0.62, 30, 118], [h * 0.3, 20, 86]]) {
      for (let i = 0; i < 9; i++) {
        const a0 = Math.PI + (i / 9) * (Math.PI / 2), a1 = a0 + Math.PI / 18;
        g.beginPath(); g.moveTo(w / 2, cy); g.arc(w / 2, cy, r1, a0, a1); g.closePath();
        g.fillStyle = i % 2 ? '#3d444c' : '#596470'; g.fill();
      }
      g.strokeStyle = '#e0b552'; g.lineWidth = 3;
      for (let i = 0; i <= 9; i++) { const a = Math.PI + (i / 9) * (Math.PI / 2); g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(w / 2 + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.stroke(); }
    }
    // stepped gold frame
    g.strokeStyle = '#e8bf5c'; g.lineWidth = 12; g.lineJoin = 'miter';
    g.beginPath();
    g.moveTo(w * 0.12, h * 0.96); g.lineTo(w * 0.12, h * 0.42); g.lineTo(w * 0.24, h * 0.42); g.lineTo(w * 0.24, h * 0.24);
    g.lineTo(w * 0.36, h * 0.24); g.lineTo(w * 0.36, h * 0.1); g.lineTo(w * 0.5, h * 0.1);
    g.stroke();
    // scrolls
    g.lineWidth = 6;
    for (const [cx, cy, s] of [[w * 0.26, h * 0.53, 1], [w * 0.24, h * 0.78, 1.2], [w * 0.3, h * 0.17, 0.7]]) {
      g.beginPath();
      for (let t = 0; t <= 3.4 * Math.PI; t += 0.15) { const r = (3 + t * 3.2) * s; g.lineTo(cx + Math.cos(t) * r, cy + Math.sin(t) * r); }
      g.stroke();
    }
    // leaves down the centre line
    g.fillStyle = '#e8bf5c';
    for (const [cy, rx, ry] of [[h * 0.44, 16, 34], [h * 0.73, 12, 26], [h * 0.88, 10, 20]]) { g.beginPath(); g.ellipse(w / 2, cy, rx, ry, 0, 0, TAU); g.fill(); }
  };
  half();
  g.save(); g.translate(w, 0); g.scale(-1, 1); half(); g.restore();
  g.strokeStyle = '#e8bf5c'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
  g.fillStyle = '#0b0a08'; g.fillRect(w / 2 - 1.5, 0, 3, h);
});
/**
 * A bank of `n` lifts: patterned doors (doorW × doorH) in polished gold frames, cream marble pillars between them,
 * all set in a wall of horizontal polished gold bands wallH high. Local frame: the wall is the plane z = 0, facing +z,
 * centred on x = 0, standing on y = 0. pillarMat replaces the cream marble pillars (the Royal Suite uses red marble).
 */
function liftBank(n, doorW, doorH, wallH, pillarMat) {
  const g = new THREE.Group();
  const pitch = doorW + 1.6, W = n * pitch + 1.0;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, wallH), new THREE.MeshStandardMaterial({ color: 0x2a1a08, roughness: 0.6 }));
  back.position.set(0, wallH / 2, 0.01);
  const bands = [];
  for (let y = 0.2; y < wallH; y += 0.32) bands.push({ p: V(0, y, 0.1), s: V(W, 0.2, 0.16) });
  const doorMat = new THREE.MeshStandardMaterial({ map: liftDoorTex, roughness: 0.3, metalness: 0.55 });
  const frames = [], pillars = [], buttons = [];
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * pitch;
    const door = new THREE.Mesh(new THREE.PlaneGeometry(doorW, doorH), doorMat);
    door.position.set(x, doorH / 2, 0.24);
    g.add(door);
    frames.push({ p: V(x - doorW / 2 - 0.09, doorH / 2, 0.26), s: V(0.18, doorH, 0.2) }, { p: V(x + doorW / 2 + 0.09, doorH / 2, 0.26), s: V(0.18, doorH, 0.2) },
      { p: V(x, doorH + 0.35, 0.26), s: V(doorW + 0.36, 0.7, 0.24) });
    buttons.push({ p: V(x + pitch / 2, 1.3, 0.47), s: V(0.12, 0.22, 0.04) });
  }
  for (let i = 0; i <= n; i++) pillars.push({ p: V((i - n / 2) * pitch, wallH / 2, 0.25), s: V(0.8, wallH, 0.4) });
  g.add(back, boxes('LiftBands', bands, goldMat), boxes('LiftFrames', frames, goldMat),
    boxes('LiftPillars', pillars, pillarMat || new THREE.MeshStandardMaterial({ color: 0xece2cc, roughness: 0.35 })),
    boxes('LiftButtons', buttons.slice(0, n), new THREE.MeshStandardMaterial({ color: 0x3a3226, roughness: 0.4, metalness: 0.4 })));
  return g;
}

// floor with moving caustic light, strongest near the tank
function causticFloorMat(base, tint, radius) {
  return new THREE.ShaderMaterial({
    uniforms: { time: shared.time, base: { value: new THREE.Color(base) }, tint: { value: new THREE.Color(tint) }, radius: { value: radius } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float time; uniform vec3 base; uniform vec3 tint; uniform float radius; varying vec3 vW;
      void main(){
        vec2 p = vW.xz * 0.55;
        float c = pow(abs(sin(p.x * 3.0 + time + sin(p.y * 2.0 + time * 1.3)) * sin(p.y * 3.0 - time * 0.8 + sin(p.x * 2.2))), 6.0);
        float r = length(vW.xz);
        float fall = 1.0 - smoothstep(radius * 0.25, radius, r);
        vec3 col = base + tint * c * fall * 0.9 + tint * 0.08 * fall;
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

const dummy = new THREE.Object3D();
