/* Ocean Run · renderer, track building, environment and post-processing for both themes. */
const renderer = new THREE.WebGLRenderer({antialias:false}), PR = Math.min(devicePixelRatio, 1.5);
renderer.setPixelRatio(PR); renderer.setSize(innerWidth, innerHeight); renderer.domElement.classList.add('stage'); document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(), U = {uT:{value:0}, uC1:{value:new THREE.Color()}, uC2:{value:new THREE.Color()},
  uFog:{value:new THREE.Color(0x0b3a4c)}, uFogD:{value:.008}, uSun:{value:new V3(.35,1,.25).normalize()}};
const rt = new THREE.WebGLRenderTarget(4, 4, {minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter});
function resize() { renderer.setSize(innerWidth, innerHeight); rt.setSize(innerWidth*PR|0, innerHeight*PR|0) }
addEventListener('resize', resize); resize();
const FOG = new THREE.FogExp2(0x0b3a4c, .008); // Classic only; matches fogF() in the custom shaders

// ---- shared GLSL ----
const HASH = 'float h(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}';
const GL_FOG = 'uniform vec3 uFog;uniform float uFogD;float fogF(float d){return 1.-exp(-d*d*uFogD*uFogD);}';
const GL_NOISE = `float hn(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float vnoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(mix(hn(i),hn(i+vec3(1,0,0)),f.x),mix(hn(i+vec3(0,1,0)),hn(i+vec3(1,1,0)),f.x),f.y),
mix(mix(hn(i+vec3(0,0,1)),hn(i+vec3(1,0,1)),f.x),mix(hn(i+vec3(0,1,1)),hn(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vnoise(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}`;
// animated cellular caustics: bright lines where two moving cells meet
const GL_CAUS = `vec2 ch2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
float cellE(vec2 p,float t){vec2 i=floor(p),f=fract(p);float d1=8.,d2=8.;
for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),o=ch2(i+g);o=.5+.45*sin(t+6.2831*o);float d=length(g+o-f);if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}
return d2-d1;}
float caus(vec2 p,float t){return pow(1.-smoothstep(0.,.32,cellE(p,t)),3.)*.65+pow(1.-smoothstep(0.,.26,cellE(p*1.9+4.3,t*1.4)),3.)*.45;}`;

// JS value noise for displacing rocks and coral
const jh = (x, y, z) => { const s = Math.sin(x*127.1 + y*311.7 + z*74.7) * 43758.5453; return s - Math.floor(s) };
function jnoise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), l = (a, b, t) => a + (b - a)*t, c = (i, j, k) => jh(X+i, Y+j, Z+k);
  let fx = x - X, fy = y - Y, fz = z - Z; fx = fx*fx*(3 - 2*fx); fy = fy*fy*(3 - 2*fy); fz = fz*fz*(3 - 2*fz);
  return l(l(l(c(0,0,0),c(1,0,0),fx),l(c(0,1,0),c(1,1,0),fx),fy),l(l(c(0,0,1),c(1,0,1),fx),l(c(0,1,1),c(1,1,1),fx),fy),fz);
}
// merge geometries into one non-indexed geometry (position, normal and, when every part has it, color)
function mergeGeos(gs) {
  const keys = ['position', 'normal'].concat(gs.every(g => g.attributes.color) ? ['color'] : []), out = {};
  keys.forEach(k => out[k] = []);
  gs.forEach(g => { g = g.index ? g.toNonIndexed() : g; keys.forEach(k => { const a = g.attributes[k].array; for (let i = 0; i < a.length; i++) out[k].push(a[i]) }) });
  const m = new THREE.BufferGeometry(); keys.forEach(k => m.setAttribute(k, new THREE.Float32BufferAttribute(out[k], 3))); return m;
}
function paint(g, fn) {
  g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, c = new Float32Array(p.count*3), v = new V3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.set(fn(v), i*3) }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
const mixv = (a, b, t) => (t = clamp(t, 0, 1), a.map((x, i) => x + (b[i] - x)*t));
// Standard material + sunlight caustics in world space (+ optional sway for sea grass)
function withCaustics(m, amt, sway) {
  m.customProgramCacheKey = () => 'caus' + amt + '_' + (sway || 0);
  m.onBeforeCompile = s => {
    s.uniforms.uT = U.uT;
    s.vertexShader = 'uniform float uT;varying vec3 vCW;\n' + s.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (sway ? `{vec4 ib=vec4(0.,0.,0.,1.);
#ifdef USE_INSTANCING
ib=instanceMatrix*ib;
#endif
float ph=ib.x*.21+ib.z*.17,yy=transformed.y*transformed.y;transformed.x+=sin(uT*1.6+ph)*yy*${sway};transformed.z+=cos(uT*1.3+ph)*yy*${sway};}` : ''))
      .replace('#include <project_vertex>', `#include <project_vertex>
{vec4 cw=vec4(transformed,1.);
#ifdef USE_INSTANCING
cw=instanceMatrix*cw;
#endif
vCW=(modelMatrix*cw).xyz;}`);
    s.fragmentShader = 'uniform float uT;varying vec3 vCW;\n' + GL_CAUS + '\n' + s.fragmentShader.replace('#include <fog_fragment>',
      `{vec3 wn=inverseTransformDirection(normal,viewMatrix);gl_FragColor.rgb+=diffuseColor.rgb*caus(vCW.xz*.11,uT*.9)*${amt}*clamp(wn.y*.8+.3,0.,1.);}
#include <fog_fragment>`);
  };
  return m;
}

// ---- track tube materials ----
let curve, LEN, fr, OB = [], CO = [], CLU = [], TRK = 0, TRP = [], road = null; const TG = new THREE.Group(); scene.add(TG);
const tubeMatCyber = new THREE.ShaderMaterial({side:THREE.BackSide, transparent:true, depthWrite:false, uniforms:U,
vertexShader:'varying vec2 vUv;varying float vD;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(position,1.);vD=length(mv.xyz);gl_Position=projectionMatrix*mv;}',
fragmentShader:`varying vec2 vUv;varying float vD;uniform float uT;uniform vec3 uC1,uC2;
void main(){float f=fract(vUv.x*300.);float ring=smoothstep(.07,0.,min(f,1.-f));float g=fract(vUv.y*32.);float lg=smoothstep(.07,0.,min(g,1.-g));
// a faint tinted wall + fine grid close up, so the tube reads as a surface and its bends show far ahead
float f2=fract(vUv.x*1500.),g2=fract(vUv.y*96.),fine=max(smoothstep(.08,0.,min(f2,1.-f2)),smoothstep(.06,0.,min(g2,1.-g2)))*exp(-vD*.02);
float pulse=pow(.5+.5*sin(vUv.x*2000.-uT*6.),6.);vec3 tc=mix(uC1,uC2,.5+.5*sin(vUv.x*12.566+uT*.2));
vec3 col=tc*(.07+fine*.12+ring*.42+lg*.38+pulse*ring*.5)+vec3(0.,.02,.05);
float e=min(vUv.x,1.-vUv.x),fl=smoothstep(.0009,0.,e),ck=step(.5,fract(vUv.y*32.));col+=vec3(1.,.8,.25)*fl*(.25+.45*ck);
col+=vec3(0.,.5,.8)*pow(.5+.5*sin(vUv.x*500.+sin(vUv.y*25.+uT)*3.)*sin(vUv.y*40.-uT*.8),4.)*.1;float al=clamp(.3+fine*.12+max(ring,lg)*.6+pulse*ring*.4+fl*.5,0.,1.)*exp(-vD*.0045);gl_FragColor=vec4(col*exp(-vD*.0065),al);}`});
// Cyber Grand Race: a neon road on the tube floor (world-down, where Classic has its canyon floor) with edge lines, a dashed
// centre line and amber chevrons pointing into every bend sharper than ~170 m. aK = sharpest bend in the next 60 m (1/m, > 0 = right).
const roadMat = new THREE.ShaderMaterial({uniforms:U, transparent:true, depthWrite:false, side:THREE.DoubleSide,
vertexShader:'attribute float aK;varying vec2 vR;varying float vK,vD;void main(){vR=uv;vK=aK;vec4 mv=modelViewMatrix*vec4(position,1.);vD=length(mv.xyz);gl_Position=projectionMatrix*mv;}',
fragmentShader:`uniform float uT;uniform vec3 uC1,uC2;varying vec2 vR;varying float vK,vD;
void main(){float x=vR.y*2.-1.,e=smoothstep(.84,.93,abs(x))*(1.-smoothstep(.975,1.,abs(x))),c=(1.-smoothstep(.015,.035,abs(x)))*step(.5,fract(vR.x/9.));
float cb=fract(vR.x/6.),bar=(1.-smoothstep(.0,.035,min(cb,1.-cb)))*step(abs(x),.84);
float k=clamp(abs(vK)*170.-1.,0.,1.),py=mod(vR.x,10.)-5.,px=x*7.*sign(vK),xr=mod(px+1.75,3.5)-1.75;
float ch=(1.-smoothstep(.24,.4,abs(xr-.75+.65*abs(py))))*step(abs(py),2.3)*step(abs(x),.84)*k;
vec3 tc=mix(uC1,uC2,.5),o=tc*(.12+bar*.22+e*1.25)+vec3(.95)*c*.7+vec3(1.,.78,.25)*ch*(.9+.25*sin(uT*6.-vR.x*.4));
gl_FragColor=vec4(o*exp(-vD*.005),clamp(.42+bar*.2+e*.55+c*.45+ch*.8,0.,1.)*exp(-vD*.0035));}`});
const roadUI = () => { if (road) road.visible = FM == 1 };
// Classic: a rocky canyon. Floor and walls are opaque rock, sand and algae lit by caustics; the ceiling opens to the water above.
const tubeUC = {uT:U.uT, uFog:U.uFog, uFogD:U.uFogD, uRock:{value:new THREE.Color()}, uSand:{value:new THREE.Color()}, uMoss:{value:new THREE.Color()}};
const tubeMatClassic = new THREE.ShaderMaterial({side:THREE.BackSide, transparent:true, uniforms:tubeUC,
vertexShader:'varying vec3 vW,vN;varying float vD;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=-normalize(mat3(modelMatrix)*normal);vec4 mv=viewMatrix*w;vD=length(mv.xyz);gl_Position=projectionMatrix*mv;}',
fragmentShader:'uniform float uT;uniform vec3 uRock,uSand,uMoss;varying vec3 vW,vN;varying float vD;' + GL_FOG + GL_NOISE + GL_CAUS + `
void main(){vec3 n=normalize(vN);float up=n.y;vec3 p=vW*.085;float r=fbm(p),r2=fbm(p*3.1+5.);
float flo=smoothstep(.05,.75,up);
vec3 col=mix(uRock*(.62+.75*r2),uSand*(.85+.3*r2),flo*smoothstep(.36,.6,r));
col=mix(col,uMoss*(.7+.6*r2),smoothstep(.56,.74,r2)*(.3+.45*(1.-flo)));
col*=.86+.14*(sin(vW.y*.8+r*7.)*.5+.5)*(1.-flo);
col*=.5+.6*smoothstep(.12,.72,r);
float lit=.22+.78*clamp(up*.6+.45,0.,1.);
col=col*lit+vec3(.48,.82,.86)*caus(vW.xz*.11,uT*.9)*.42*smoothstep(-.1,.8,up)*lit;
col*=mix(.42,1.12,smoothstep(-170.,110.,vW.y));
col=mix(col,uFog,fogF(vD));
float rim=(r-.5)*.5,ceil=1.-smoothstep(-.6+rim,-.12+rim,up);
gl_FragColor=vec4(col,1.-ceil*.95);}`});
// flow particles inside the tube: Cyber neon sparks / Classic plankton and rising bubbles
const flowMat = new THREE.ShaderMaterial({uniforms:U, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
vertexShader:HASH+'uniform float uT;varying vec3 vC;void main(){vec3 p=position;p+=2.2*vec3(sin(p.y*.31+uT),sin(p.z*.27+uT*1.3),sin(p.x*.29+uT*.7));float r=h(position);vC=mix(vec3(0.,.9,1.),vec3(1.,.2,.9),r*r);vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=(1.5+2.*r)*60./-mv.z;gl_Position=projectionMatrix*mv;}',
fragmentShader:'varying vec3 vC;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(vC,(1.-d*2.)*.4);}'});
const plankMat = new THREE.ShaderMaterial({uniforms:{uT:U.uT, uFog:U.uFog, uFogD:U.uFogD}, transparent:true, depthWrite:false,
vertexShader:HASH+GL_FOG+`uniform float uT;varying float vA,vB;void main(){vec3 p=position;float r=h(position),k=fract(r*7.3);vB=step(.88,r);
float rise=mod(uT*(1.6+k*2.)+r*60.,24.);
p+=vec3(sin(uT*.3+r*40.),sin(uT*.25+r*30.),cos(uT*.2+r*20.))*1.1*(1.-vB);p.y+=vB*rise;p.x+=vB*sin(uT*2.+r*20.)*.25;
vec4 mv=modelViewMatrix*vec4(p,1.);float d=-mv.z;vA=(1.-fogF(d))*(vB>.5?(1.-rise/24.)*.8:.22+.3*k);
gl_PointSize=(vB>.5?2.+k*4.:1.+k*1.4)*60./max(d,1.);gl_Position=projectionMatrix*mv;}`,
fragmentShader:`varying float vA,vB;void main(){vec2 q=gl_PointCoord-.5;float d=length(q);if(d>.5)discard;
float a=vB>.5?(1.-smoothstep(.4,.5,d))*(smoothstep(.18,.44,d)*.85+.12)+(1.-smoothstep(.04,.16,length(q+vec2(.14,.14))))*.9:1.-d*2.;
gl_FragColor=vec4(vB>.5?vec3(.86,.97,1.):vec3(.78,.86,.78),a*vA);}`});

// ---- frames ----
// Cyber Run & Escape keeps the original Frenet frames. Classic needs "up" (B) to follow world up, otherwise the
// canyon floor would appear rolled sideways on screen; Grand Race uses it in both themes so bends read as left / right
// turns and drops as dives. The tracks never run vertical, so this is stable.
const _T = new V3, _N = new V3, _B = new V3, _P = new V3;
function frame(u) { u = ((u%1)+1)%1; curve.getPointAt(u, _P); curve.getTangentAt(u, _T);
  if (isClassic() || FM) { _B.set(0,1,0).addScaledVector(_T, -_T.y).normalize(); _N.crossVectors(_B, _T); return }
  const f = u*NS, i = f|0; _N.copy(fr.normals[i]).lerp(fr.normals[i+1], f-i); _N.addScaledVector(_T, -_N.dot(_T)).normalize(); _B.crossVectors(_T, _N) }

// ---- lights (used by the Lambert/Standard materials: coins, rocks, coral) ----
const AMB = new THREE.AmbientLight(0xffffff, .4), DIR = new THREE.DirectionalLight(0xffffff, .55), HEMI = new THREE.HemisphereLight(0x9fe3ee, 0x0b2228, 0);
scene.add(AMB, DIR, HEMI);

// ---- coins: small collectible fish (10 / 30 / 100 pts) ----
const csg = (() => { const parts = [new THREE.SphereGeometry(.5,10,8).scale(.5,.6,1.1), new THREE.ConeGeometry(.3,.7,4).rotateX(1.5708).scale(.15,1.4,1).translate(0,0,-.95), new THREE.ConeGeometry(.22,.5,3).scale(.15,1,1.6).translate(0,.55,0),
  new THREE.ConeGeometry(.15,.4,3).rotateZ(-1.5708).translate(.5,-.1,.2), new THREE.ConeGeometry(.15,.4,3).rotateZ(1.5708).translate(-.5,-.1,.2)], pos = [];
  parts.forEach(g => { const a = g.toNonIndexed().attributes.position.array; for (const x of a) pos.push(x) }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g })();
// Classic: a laterally flattened reef fish with forked tail, dorsal and anal fins and eyes (head = +z)
const csgC = (() => { const fin = (c, pts) => { const p = []; for (let i = 0; i < pts.length-1; i++) p.push(...c, ...pts[i], ...pts[i+1]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g },
  solid = c => () => c;
  return mergeGeos([paint(new THREE.SphereGeometry(.5,18,12).scale(.32,.7,1.05), solid([1,1,1])),
    paint(fin([0,0,-.42], [[0,.08,-.46],[0,.44,-.84],[0,.1,-.72],[0,0,-.66],[0,-.1,-.72],[0,-.44,-.84],[0,-.08,-.46]]), solid([.95,.82,.55])),
    paint(fin([0,.2,-.05], [[0,.3,.26],[0,.62,.02],[0,.58,-.22],[0,.26,-.38]]), solid([.95,.85,.6])),
    paint(fin([0,-.2,-.15], [[0,-.3,0],[0,-.55,-.2],[0,-.26,-.38]]), solid([.95,.85,.6])),
    paint(new THREE.SphereGeometry(.07,8,6).translate(.135,.12,.32), solid([.04,.04,.05])),
    paint(new THREE.SphereGeometry(.07,8,6).translate(-.135,.12,.32), solid([.04,.04,.05]))]) })();
const coinMatX = CT.map(t => new THREE.MeshLambertMaterial({color:t.c, emissive:0x000000, flatShading:true}));
const coinMatC = CTC.map((c, i) => withCaustics(new THREE.MeshStandardMaterial({color:c, vertexColors:true, roughness:.42, metalness:.12, side:THREE.DoubleSide, emissive:c, emissiveIntensity:i == 2 ? .32 : .14}), .35));
const CM = CT.map((t, i) => { const m = new THREE.InstancedMesh(csg, coinMatX[i], 300); m.frustumCulled = false; m.count = 0; scene.add(m); return m });
const _m = new THREE.Matrix4(), _s = new V3(), _q = new THREE.Quaternion(), _qa = new THREE.Quaternion(), Yv = new V3(0,1,0);
function coinsUpd(dt, t) { CO.forEach(c => { c.off = Math.max(0, c.off-dt); const k = c.off > 0 ? 0 : CT[c.ty].s*(1+.1*Math.sin(t*6+c.idx)); _qa.setFromAxisAngle(Yv, Math.sin(t*5+c.idx)*.5); _q.copy(c.q).multiply(_qa); CM[c.ty].setMatrixAt(c.idx, _m.compose(c.pos, _q, _s.set(k,k,k))) }); CM.forEach(m => m.instanceMatrix.needsUpdate = true) }

// ---- obstacle + decor kits (built once, shared by every track) ----
let XK = null, CK = null;
function cyberKit() { if (XK) return XK;
  // solid neon body: tinted facets lit from above plus a bright rim, so every obstacle reads as a 3D shape; edge lines on top
  const sm = c => new THREE.ShaderMaterial({uniforms:{uC:{value:new THREE.Color(c)}}, polygonOffset:true, polygonOffsetFactor:1, polygonOffsetUnits:1,
    vertexShader:'varying vec3 vN,vV;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
    fragmentShader:'uniform vec3 uC;varying vec3 vN,vV;void main(){vec3 n=normalize(vN);float l=max(dot(n,normalize(vec3(.35,.8,.45))),0.),f=pow(1.-abs(dot(n,normalize(vV))),2.2);gl_FragColor=vec4(uC*(.12+.4*l)+uC*f*.7,1.);}'});
  const lm = c => new THREE.LineBasicMaterial({color:c, transparent:true, opacity:.95, blending:THREE.AdditiveBlending, depthWrite:false}), edges = g => new THREE.EdgesGeometry(g, 20);
  const glow = c => new THREE.MeshBasicMaterial({color:c, transparent:true, opacity:.9, blending:THREE.AdditiveBlending, depthWrite:false});
  // neon mine: a spike on every corner of the core
  const ico = new THREE.IcosahedronGeometry(1,0), ip = ico.attributes.position, seen = new Set(), spikes = [];
  for (let i = 0; i < ip.count; i++) { const v = new V3().fromBufferAttribute(ip, i), key = v.toArray().map(x => x.toFixed(2)).join(); if (seen.has(key)) continue; seen.add(key);
    spikes.push(new THREE.ConeGeometry(.16,.7,4).translate(0,1.2,0).applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(Yv, v.normalize())))) }
  // hex barrier: additive hex grid drawn from the wall's local xy
  const hexMat = new THREE.ShaderMaterial({uniforms:{uT:U.uT}, transparent:true, depthWrite:false, side:THREE.DoubleSide, blending:THREE.AdditiveBlending,
    vertexShader:'varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform float uT;varying vec2 vP;const vec2 s=vec2(1.,1.7320508);float hx(vec2 p){p=abs(p);return max(dot(p,s*.5),p.x);}
void main(){vec2 p=vP*.45;vec4 c=floor(vec4(p,p-vec2(.5,1.))/s.xyxy)+.5;vec4 h=vec4(p-c.xy*s,p-(c.zw+.5)*s);vec2 g=dot(h.xy,h.xy)<dot(h.zw,h.zw)?h.xy:h.zw;
float e=smoothstep(.42,.5,hx(g)),pu=.5+.5*sin(uT*3.-length(vP)*.5);gl_FragColor=vec4(1.,.15,.4,.06+e*(.3+.45*pu));}`});
  const rg = new THREE.DodecahedronGeometry(1,0), pg = new THREE.CylinderGeometry(1.1,1.1,1,8,1), sg = mergeGeos(spikes);
  return XK = {rg, rS:sm(0xff2a2a), rE:edges(rg), rL:lm(0xff6a6a), pg, pS:sm(0x9a5cff), pE:edges(pg), pL:lm(0xc49cff),
    mg:ico, sg, mS:sm(0xff8a1a), mE:edges(ico), sE:edges(sg), mL:lm(0xffb460),
    eg:new THREE.TorusGeometry(1.1,.22,8,20).rotateX(Math.PI/2), eS:sm(0xff2a6a), bg:new THREE.CylinderGeometry(.42,.42,1,10,1,true).translate(0,.5,0),
    hexMat, okW:glow(0x39ff9a), ring:new THREE.TorusGeometry(TR-.25,.16,6,64), ringW:glow(0xff2a6a)} }
function classicKit() { if (CK) return CK;
  const lumpy = (g, amt, fq, sd) => { const p = g.attributes.position, v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i);
    const n = jnoise(v.x*fq+sd, v.y*fq, v.z*fq)*.65 + jnoise(v.x*fq*2.3, v.y*fq*2.3+sd, v.z*fq*2.3)*.35; v.multiplyScalar(1+(n-.5)*amt); p.setXYZ(i, v.x, v.y, v.z) } g.computeVertexNormals(); return g };
  // rock: grey-brown stone, algae on top, orange fire coral (the arches' dressing, the eel's burrow)
  const rockCol = v => { const n1 = jnoise(v.x*2.2+3, v.y*2.2, v.z*2.2), n2 = jnoise(v.x*1.4, v.y*1.4+11, v.z*1.4), n3 = jnoise(v.x*3.1+17, v.y*3.1, v.z*3.1);
    let c = [.42,.38,.33].map(x => x*(.7+.55*n1)); c = mixv(c, [.24,.33,.19], (n2-.6)/.2); return mixv(c, [.88,.4,.17], (n3-.68)/.12) };
  // spires jutting from the wall: thick at the wall (+y), tapering inwards
  const spire = new THREE.CylinderGeometry(1.5,1.05,1,16,16), sp = spire.attributes.position;
  for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i), a = Math.atan2(z, x),
    f = 1 + (jnoise(Math.cos(a)*1.6+3, y*9, Math.sin(a)*1.6)-.5)*.7 + (jnoise(Math.cos(a)*4, y*22+7, Math.sin(a)*4)-.5)*.25; sp.setXYZ(i, x*f, y, z*f) }
  spire.computeVertexNormals();
  const spireCol = v => { const n1 = jnoise(v.x*2+5, v.y*9, v.z*2), n2 = jnoise(v.x*3, v.y*14+3, v.z*3);
    let c = [.33,.31,.28].map(x => x*(.65+.6*n1)); c = mixv(c, [.27,.35,.21], (n2-.55)/.2); c = mixv(c, [.5,.33,.5], (jnoise(v.x*3+1, v.y*16, v.z*3)-.74)/.12); return mixv(c, [.86,.47,.22], (jnoise(v.x*4+9, v.y*20, v.z*4)-.74)/.1) };
  // decor: kelp ribbons, branching coral, brain coral, tube sponges, sea grass
  const kelpGeo = new THREE.PlaneGeometry(1,1,1,14).translate(0,.5,0);
  const parts = [], rec = (base, dir, len, r, d) => { const g = new THREE.CylinderGeometry(r*.7, r, len, 6, 1); g.translate(0, len/2, 0); g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(Yv, dir))); g.translate(base.x, base.y, base.z); parts.push(g);
    const end = base.clone().addScaledVector(dir, len);
    if (d < 3) { const n = d ? 2 : 3; for (let i = 0; i < n; i++) { const a = i/n*6.283 + d*1.3; rec(end, dir.clone().applyAxisAngle(new V3(Math.cos(a),0,Math.sin(a)), .55+.1*i).normalize(), len*.72, r*.7, d+1) } }
    else parts.push(new THREE.SphereGeometry(r*1.3,6,4).translate(end.x, end.y, end.z)) };
  rec(new V3(), new V3(0,1,0), .55, .13, 0);
  const brain = new THREE.SphereGeometry(.7,22,12,0,6.2832,0,Math.PI*.62), bp = brain.attributes.position;
  for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i), f = 1 + .06*Math.sin(x*14 + Math.sin(z*9)*2)*Math.cos(z*11); bp.setXYZ(i, x*f, y*f*.7 - .15, z*f) }
  brain.computeVertexNormals();
  const blades = []; for (let i = 0; i < 7; i++) { const g = new THREE.PlaneGeometry(.09,1,1,4).translate(0,.5,0), p = g.attributes.position;
    for (let j = 0; j < p.count; j++) { const y = p.getY(j); p.setX(j, p.getX(j)*(1-y*.8)); p.setZ(j, y*y*.25) }
    g.computeVertexNormals(); g.rotateY(i/7*6.283 + .3*i); g.translate(Math.cos(i*2.1)*.12, 0, Math.sin(i*2.1)*.12); g.scale(1, .7 + ((i*37)%10)/14, 1); blades.push(g) }
  const rockMat = withCaustics(new THREE.MeshStandardMaterial({vertexColors:true, roughness:.95, metalness:0, flatShading:true}), .5);
  // pufferfish, puffed up (the Classic "boulder": it hangs in open water, so a rock would float): a round sandy body
  // with dark spots and a pale belly, covered in spines, big eyes and a small mouth in front (+z), little fins and a
  // tail behind. Radius 1; the spines reach 1.3, a little outside the hit area so a near miss never counts as a hit
  const puff = new THREE.SphereGeometry(1, 28, 20).scale(.96, .92, 1.04),
    puffCol = v => { let c = mixv([.95,.92,.8], [.82,.66,.3], (v.y+.25)/.45).map(x => x*(.86+.24*jnoise(v.x*2+4, v.y*2, v.z*2)));
      return mixv(c, [.22,.15,.08], (jnoise(v.x*3.4+1, v.y*3.4+9, v.z*3.4)-.62)/.07*clamp(v.y+.35, 0, 1)) },
    spines = [], pu = new THREE.Quaternion(), pm = new THREE.Matrix4(), ps = new V3(1,1,1);
  for (let i = 0; i < 90; i++) { const y = 1-(i+.5)/90*2, r = Math.sqrt(1-y*y), a = i*2.39996, n = new V3(Math.cos(a)*r, y, Math.sin(a)*r);
    if (n.z > .72 && Math.abs(n.y) < .55) continue; // the face stays clear
    spines.push(paint(new THREE.ConeGeometry(.055, .32, 4).translate(0, .16, 0).applyMatrix4(pm.compose(n.clone().multiplyScalar(.97), pu.setFromUnitVectors(Yv, n), ps)), () => n.y > -.2 ? [.74,.6,.32] : [.9,.86,.74])) }
  const pEye = s => [paint(new THREE.SphereGeometry(.17,12,10).translate(s*.43,.3,.8), () => [.93,.82,.4]), paint(new THREE.SphereGeometry(.09,10,8).translate(s*.47,.32,.92), () => [.03,.03,.03])],
    pFin = (x, z, sx, ry) => paint(new THREE.CircleGeometry(.32, 12, 0, Math.PI).scale(sx, 1, 1).rotateY(ry).translate(x, 0, z), () => [.86,.7,.36]);
  const puffGeo = mergeGeos([paint(puff, puffCol), ...spines, ...pEye(1), ...pEye(-1),
    paint(new THREE.TorusGeometry(.1, .04, 6, 12).translate(0, -.1, 1.04), () => [.3,.18,.12]),           // mouth
    paint(new THREE.ConeGeometry(.42, .55, 4, 1, true).rotateX(-1.5708).scale(.2, 1, 1).translate(0, 0, -1.25), () => [.86,.7,.36]), // tail
    pFin(.96, .15, .6, 1.5708), pFin(-.96, .15, .6, -1.5708), paint(new THREE.CircleGeometry(.24, 10, 0, Math.PI).rotateY(1.5708).translate(0, .9, -.55), () => [.8,.64,.32])]);
  const puffMat = withCaustics(new THREE.MeshStandardMaterial({vertexColors:true, roughness:.55, metalness:0, side:THREE.DoubleSide, emissive:0x3a2a12, emissiveIntensity:.45}), .4);
  // sea nettle: striped amber bell with a scalloped rim, twisted oral arms and long tentacles hanging below
  const bell = new THREE.SphereGeometry(1,32,12,0,6.2832,0,Math.PI*.56), bl = bell.attributes.position;
  for (let i = 0; i < bl.count; i++) { const x = bl.getX(i), y = bl.getY(i), z = bl.getZ(i), rim = 1-clamp(y/.45, 0, 1), f = 1+.07*Math.sin(Math.atan2(z, x)*16)*rim*rim; bl.setXYZ(i, x*f, y*.72, z*f) }
  bell.computeVertexNormals();
  const strands = [];
  for (let i = 0; i < 4; i++) { const g = new THREE.PlaneGeometry(.42,3.4,1,16), p = g.attributes.position;
    for (let j = 0; j < p.count; j++) { const x = p.getX(j), y = p.getY(j)-1.7, tw = y*1.1+i; p.setXYZ(j, x*Math.cos(tw)*(1+.25*Math.sin(y*9)), y, x*Math.sin(tw)) }
    g.computeVertexNormals(); g.rotateY(i*1.5708).translate(Math.cos(i*1.5708)*.12, -.05, Math.sin(i*1.5708)*.12); strands.push(paint(g, () => [.93,.55,.42])) }
  for (let i = 0; i < 18; i++) { const a = i/18*6.2832, h = 4.6+((i*7)%5)*.35, g = new THREE.PlaneGeometry(.06,h,1,12).translate(0,-h/2,0).rotateY(a+1.5708).translate(Math.cos(a)*.88,-.1,Math.sin(a)*.88); strands.push(paint(g, () => [.98,.78,.5])) }
  // giant moray: laterally flattened green body along +y, snout tip at y = 0, tail hidden in the wall
  const eel = new THREE.CylinderGeometry(1,1,12,16,60), ep = eel.attributes.position;
  for (let i = 0; i < ep.count; i++) { const x = ep.getX(i), y = ep.getY(i), z = ep.getZ(i), t = y/12+.5,
    r = t < .3 ? .1+.52*Math.sqrt(t/.3) : t < .84 ? .62 : .62-.5*Math.pow((t-.84)/.16, 1.6); ep.setXYZ(i, x*r*.72+Math.sin(t*8.5)*.35*(1-t), y-6, z*r) }
  eel.computeVertexNormals();
  const eelCol = v => { let c = [.27,.34,.13].map(x => x*(.75+.4*jnoise(v.x*2+3, v.y*1.6, v.z*2))); c = mixv(c, [.09,.12,.05], (jnoise(v.x*4.5, v.y*3.4+5, v.z*4.5)-.62)/.1);
    return v.y > -1.3 && Math.abs(v.z) < .06 ? [.05,.04,.03] : c };
  const solid = c => () => c, eye = s => [paint(new THREE.SphereGeometry(.11,10,8).translate(s*.31,-.84,.2), solid([.86,.76,.22])), paint(new THREE.SphereGeometry(.055,8,6).translate(s*.4,-.84,.22), solid([.02,.02,.02]))];
  // reef arch dressing: small rocks and coral, and the arch's own rock colour
  const pebbleGeo = paint(lumpy(new THREE.DodecahedronGeometry(1,1), .45, 1.4, 3.3), rockCol);
  const archCol = v => { const n1 = jnoise(v.x*.22+2, v.y*.22, v.z*.3), n2 = jnoise(v.x*.4, v.y*.4+7, v.z*.5); let c = [.42,.38,.33].map(x => x*(.68+.45*n1));
    c = mixv(c, [.28,.35,.21], (n2-.6)/.16); return mixv(c, [.84,.44,.3], (jnoise(v.x*.9+9, v.y*.9, v.z)-.8)/.06) };
  return CK = {
    puffGeo, puffMat, spireGeo:paint(spire, spireCol), rockMat,
    bellGeo:paint(bell, v => mixv([.96,.66,.38], [.62,.2,.1], Math.pow(.5+.5*Math.cos(Math.atan2(v.z, v.x)*16), 6)*.8*clamp(v.y*1.6+.2, 0, 1))), strandGeo:mergeGeos(strands),
    bellMat:withCaustics(new THREE.MeshStandardMaterial({vertexColors:true, transparent:true, opacity:.72, roughness:.25, metalness:0, side:THREE.DoubleSide, depthWrite:false, emissive:0x7a3010, emissiveIntensity:.45}), .25),
    strandMat:withCaustics(new THREE.MeshStandardMaterial({vertexColors:true, transparent:true, opacity:.6, roughness:.4, metalness:0, side:THREE.DoubleSide, depthWrite:false, emissive:0x5a2410, emissiveIntensity:.35}), .15, .05),
    eelGeo:mergeGeos([paint(eel, eelCol), ...eye(1), ...eye(-1)]), eelMat:withCaustics(new THREE.MeshStandardMaterial({vertexColors:true, roughness:.42, metalness:.05}), .35),
    burrowGeo:paint(lumpy(new THREE.DodecahedronGeometry(1,2), .5, 1.2, 9.3).scale(2,.75,2).translate(0,-.35,0), v => rockCol(v).map(x => x*.8)), pebbleGeo, archCol,
    kelpGeo, branchGeo:mergeGeos(parts), brainGeo:brain, grassGeo:mergeGeos(blades),
    spongeGeo:mergeGeos([[0,0,.95],[.28,.12,.7],[-.22,.2,.55]].map(([x,z,h]) => new THREE.CylinderGeometry(.17,.2,h,12,1,true).translate(x,h/2,z))),
    coralMat:withCaustics(new THREE.MeshStandardMaterial({color:0xffffff, roughness:.85, metalness:0, flatShading:true, side:THREE.DoubleSide}), .45),
    grassMat:withCaustics(new THREE.MeshStandardMaterial({color:0xffffff, roughness:.9, metalness:0, side:THREE.DoubleSide}), .3, .12),
    kelpMat:new THREE.ShaderMaterial({side:THREE.DoubleSide, uniforms:{uT:U.uT, uFog:U.uFog, uFogD:U.uFogD},
      vertexShader:`uniform float uT;varying vec2 vUv;varying float vD;void main(){vUv=uv;vec4 b=instanceMatrix*vec4(0.,0.,0.,1.);float ph=b.x*.07+b.z*.05;
vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);float y=position.y,s=y*y;w.x+=sin(uT*.6+ph+y*2.6)*s*3.5;w.z+=cos(uT*.5+ph*1.3+y*2.1)*s*2.5;
vec4 mv=viewMatrix*w;vD=length(mv.xyz);gl_Position=projectionMatrix*mv;}`,
      fragmentShader:'varying vec2 vUv;varying float vD;' + GL_FOG + `void main(){float e=abs(vUv.x-.5)*2.,w=(.35+.65*(.6+.4*sin(vUv.y*40.)))*smoothstep(0.,.08,vUv.y)*(1.-vUv.y*.5);if(e>w)discard;
vec3 c=mix(vec3(.13,.17,.06),vec3(.52,.44,.16),vUv.y)*(.75+.25*(1.-e))+vec3(.35,.4,.12)*pow(vUv.y,3.)*.6;gl_FragColor=vec4(mix(c,uFog,fogF(vD)),1.);}`})};
}
// Classic seabed dressing: kelp forests beyond the canyon walls (seen through the open ceiling), coral and sea grass on the floor
function addDecor() { const K = classicKit(); let sd = 7; const rnd = () => (sd = (sd*16807)%2147483647)/2147483647,
  m = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), s = new V3(), pos = new V3(), dn = new V3(), side = new V3(), dir = new V3(), col = new THREE.Color();
  const floorDir = u => { frame(u); dn.set(0,-1,0).addScaledVector(_T, _T.y); if (dn.lengthSq() < .04) dn.copy(_N); return dn.normalize() };
  const kelp = new THREE.InstancedMesh(K.kelpGeo, K.kelpMat, 240); kelp.frustumCulled = false;
  for (let i = 0; i < 240; i++) { floorDir(rnd()); side.crossVectors(_T, dn).normalize(); const sg = rnd() < .5 ? -1 : 1;
    pos.copy(_P).addScaledVector(side, sg*(TR+3+rnd()*26)).addScaledVector(dn, TR*(.6+rnd()*.5));
    q.setFromAxisAngle(Yv, rnd()*6.283); s.set(1.6+rnd()*1.6, 26+rnd()*40, 1); kelp.setMatrixAt(i, m.compose(pos, q, s)) }
  TG.add(kelp);
  const PAL = [[.88,.45,.3],[.86,.42,.55],[.58,.38,.7],[.88,.72,.36],[.9,.86,.76],[.95,.55,.25]];
  [[K.branchGeo,K.coralMat,260,.9,1.9],[K.brainGeo,K.coralMat,200,.8,1.7],[K.spongeGeo,K.coralMat,140,.8,1.6],[K.grassGeo,K.grassMat,420,.9,1.8]].forEach(([g,mt,n,s0,s1], ti) => {
    const im = new THREE.InstancedMesh(g, mt, n); im.frustumCulled = false;
    for (let i = 0; i < n; i++) { floorDir(rnd()); const a = (rnd()-.5)*2.3, r = TR-.4-rnd()*1.2;
      dir.copy(dn).applyAxisAngle(_T, a); pos.copy(_P).addScaledVector(dir, r);
      q.setFromUnitVectors(Yv, dir.clone().negate()); q.multiply(q2.setFromAxisAngle(Yv, rnd()*6.283));
      const k = s0 + rnd()*(s1-s0); s.set(k, k*(ti == 3 ? 1+rnd() : 1), k); im.setMatrixAt(i, m.compose(pos, q, s));
      if (ti == 3) col.setRGB(.32+rnd()*.12, .42+rnd()*.12, .18); else { const c = PAL[(rnd()*PAL.length)|0]; col.setRGB(c[0], c[1], c[2]).multiplyScalar(.75+rnd()*.35) }
      im.setColorAt(i, col) }
    im.instanceColor.needsUpdate = true; TG.add(im) });
}

// ---- track (rebuilt per selected track and theme) ----
function buildTrack(ti) { TRK = ti; const TK = TRACKS[ti], C = isClassic();
while (TG.children.length) { const o = TG.children[0]; TG.remove(o); if (o.userData.own) o.geometry.dispose(); if (o.isInstancedMesh && o.dispose) o.dispose() }
U.uC1.value.fromArray(TK.c[0]); U.uC2.value.fromArray(TK.c[1]);
if (C) { tubeUC.uRock.value.fromArray(TK.cl.rock); tubeUC.uSand.value.fromArray(TK.cl.sand); tubeUC.uMoss.value.fromArray(TK.cl.moss);
  U.uFog.value.setHex(TK.cl.fog); U.uFogD.value = FOG.density = TK.cl.fogD; FOG.color.copy(U.uFog.value); scene.fog = FOG } else scene.fog = null;
curve = new THREE.CatmullRomCurve3(trackCtl(TK), true); curve.arcLengthDivisions = 2000; LEN = curve.getLength(); fr = curve.computeFrenetFrames(NS, true);
const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, NS, TR, 24, true), C ? tubeMatClassic : tubeMatCyber); tube.renderOrder = -1; tube.userData.own = 1; TG.add(tube);
// flow-field particles (3D, curl-ish sine field)
{const n = 6000, p = new Float32Array(n*3), q = new V3; for (let i = 0; i < n; i++) { const u = Math.random(), a = Math.random()*6.283, r = Math.random()*TR*.92, k = u*NS|0;
curve.getPointAt(u, q); const N = fr.normals[k], B = fr.binormals[k]; q.addScaledVector(N, Math.cos(a)*r).addScaledVector(B, Math.sin(a)*r); q.toArray(p, i*3) }
const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
const pt = new THREE.Points(g, C ? plankMat : flowMat); pt.userData.own = 1; TG.add(pt)}
// Cyber road strip: an arc of the tube floor ±0.55 rad wide (about ±7 m), sampled every ~1.2 m in world-up frames
road = null;
if (!C) { const S = Math.round(LEN/1.2), A = 10, pos = new Float32Array((S+1)*(A+1)*3), uv = new Float32Array((S+1)*(A+1)*2), ka = new Float32Array((S+1)*(A+1)), idx = [], K = new Float32Array(S+1), KA = new Float32Array(S+1);
  const P = new V3(), T = new V3(), T1 = new V3(), Bv = new V3(), Nv = new V3(), q = new V3(), d = 4/LEN, look = Math.round(60/1.2), fw = u => { curve.getTangentAt(u, T1); Bv.set(0,1,0).addScaledVector(T1, -T1.y).normalize(); Nv.crossVectors(Bv, T1) };
  for (let i = 0; i <= S; i++) { const u = (i/S)%1; curve.getTangentAt((u-d+1)%1, T); curve.getTangentAt((u+d)%1, q); q.sub(T).divideScalar(8); fw(u); K[i] = -q.dot(Nv) }
  for (let i = 0; i <= S; i++) { let b = 0; for (let j = 0; j <= look; j++) { const v = K[(i+j)%S]; if (Math.abs(v) > Math.abs(b)) b = v } KA[i] = b }
  for (let i = 0; i <= S; i++) { const u = (i/S)%1; curve.getPointAt(u, P); fw(u);
    for (let j = 0; j <= A; j++) { const th = (j/A-.5)*1.1, r = TR-.25, k = i*(A+1)+j; q.copy(P).addScaledVector(Nv, -Math.sin(th)*r).addScaledVector(Bv, -Math.cos(th)*r); q.toArray(pos, k*3); uv[k*2] = i/S*LEN; uv[k*2+1] = j/A; ka[k] = KA[i] } }
  for (let i = 0; i < S; i++) for (let j = 0; j < A; j++) { const a = i*(A+1)+j, b = a+A+1; idx.push(a, b, a+1, b, b+1, a+1) }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); rg.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); rg.setAttribute('aK', new THREE.BufferAttribute(ka, 1)); rg.setIndex(idx);
  road = new THREE.Mesh(rg, roadMat); road.userData.own = 1; road.frustumCulled = false; TG.add(road) }
roadUI();

// small fish: 44 trails round the lap (CLU keeps where each starts and ends, so obstacles stay out of them)
CM.forEach(m => m.count = 0); CO = []; CLU = []; {let sd = 3; const rnd = () => (sd = (sd*16807)%2147483647)/2147483647, fq = new THREE.Quaternion().setFromAxisAngle(new V3(0,1,0), Math.PI);
for (let i = 0; i < 44; i++) { const r0 = rnd(), ty = r0 < .7 ? 0 : r0 < .92 ? 1 : 2, n = ty == 2 ? 3 : 6, u0 = .012 + i/44*.97 + .006, cx = (rnd()-.5)*10, cy = (rnd()-.5)*10, amp = rnd()*3;
CLU.push({a:u0, b:u0+(n-1)*3.2/LEN});
for (let k = 0; k < n; k++) { const u = (u0 + k*3.2/LEN)%1; frame(u); const x = clamp(cx + Math.sin(k*.9)*amp, -7, 7), y = clamp(cy, -7, 7);
CO.push({ty, idx:CM[ty].count++, u, x, y, off:0, pos:_P.clone().addScaledVector(_N, -x).addScaledVector(_B, y), q:new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(_N, _B, _T)).multiply(fq)}) }}}
CO.forEach(c => c.home = c.pos.clone());
buildObstacles();
if (C) addDecor();
TRP = []; for (let i = 0; i <= 120; i++) TRP.push(curve.getPointAt(i/120)); }

// ---- obstacles: which kinds, how many and how big depend on the difficulty and the level (DF2, OBK; see OBSTACLES.md) ----
// Every obstacle keeps a capsule collider (a → b, radius rad) except gates, which test the gap when a fish crosses them.
const OG = new THREE.Group(); scene.add(OG);
function holeShape(R, lx, ly, hr) { const s = new THREE.Shape(), h = new THREE.Path(); s.absarc(0, 0, R, 0, Math.PI*2, false); h.absarc(lx, ly, hr, 0, Math.PI*2, true); s.holes.push(h); return s }
// Classic reef arch: a rock wall across the canyon with one gap, dressed with rocks and coral
// The wall is a polar grid around the gap (rings from the gap's rim out to beyond the canyon wall), so its faces can be
// displaced into lumpy rock; the rim is rounded and never closer to the gap's centre than hr + .25.
function archGeo(lx, ly, hr, sd) { const K = classicKit(), A = 72, S = 12, R = TR+2.5, pos = [], idx = [];
  for (const side of [-1, 1]) for (let j = 0; j <= S; j++) { const s = Math.pow(j/S, 1.5);
    for (let i = 0; i < A; i++) { const a = i/A*6.2832, dx = Math.cos(a), dy = Math.sin(a), b = lx*dx+ly*dy, out = -b+Math.sqrt(b*b-(lx*lx+ly*ly-R*R)),
      r0 = hr+.45+(jnoise(a*2.2+sd, sd, 1)-.5)*.4, r = r0+(out-r0)*s, x = lx+dx*r, y = ly+dy*r,
      bump = (jnoise(x*.32+sd, y*.32, sd*.7)-.45)*2.4+(jnoise(x*1.1, y*1.1+sd, 3)-.5)*.8, z = side*(j ? Math.max(.5, 1.3+bump*Math.min(1, j/2)) : .55);
      pos.push(x+(j ? 0 : dx*.15), y+(j ? 0 : dy*.15), z) } }
  const at = (f, j, i) => f*(S+1)*A + j*A + (i%A);
  for (let j = 0; j < S; j++) for (let i = 0; i < A; i++) {
    const a = at(0,j,i), b = at(0,j,i+1), c = at(0,j+1,i+1), d = at(0,j+1,i); idx.push(a, b, c, a, c, d);  // front faces -z (towards the fish)
    const e = at(1,j,i), f = at(1,j,i+1), g = at(1,j+1,i+1), h = at(1,j+1,i); idx.push(e, g, f, e, h, g) }
  for (let i = 0; i < A; i++) { const a = at(0,0,i), b = at(0,0,i+1), c = at(1,0,i+1), d = at(1,0,i); idx.push(a, c, b, a, d, c) }  // the gap's inner wall
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const w = g.toNonIndexed(); w.computeVertexNormals(); const parts = [paint(w, K.archCol)], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new V3(), v = new V3();
  let k = sd*7+1; const rnd = () => (k = (k*16807)%2147483647)/2147483647, put = (geo, sc) => { q.setFromEuler(e.set(rnd()*6, rnd()*6, rnd()*6)); parts.push(geo.clone().applyMatrix4(m.compose(v, q, s.setScalar(sc)))) };
  for (let i = 0; i < 10; i++) { const a = i/10*6.2832+rnd()*.4, rr = hr+1.6+rnd()*.6; v.set(lx+Math.cos(a)*rr, ly+Math.sin(a)*rr, (rnd() < .5 ? -1 : 1)*(1.1+rnd()*.5)); if (Math.hypot(v.x, v.y) < TR) put(K.pebbleGeo, .7+rnd()*.4) }
  for (let i = 0; i < 12; i++) { const a = rnd()*6.2832, rr = 3+rnd()*(TR-4); v.set(Math.cos(a)*rr, Math.sin(a)*rr, (rnd() < .5 ? -1 : 1)*(1.5+rnd()*.4)); if (Math.hypot(v.x-lx, v.y-ly) > hr+2) put(K.pebbleGeo, .9+rnd()*.9) }
  const PAL = [[.88,.45,.3],[.86,.42,.55],[.95,.55,.25]];
  for (let i = 0; i < 3; i++) { const a = rnd()*6.2832, rr = hr+2+rnd()*2, f = rnd() < .5 ? -1 : 1; v.set(lx+Math.cos(a)*rr, ly+Math.sin(a)*rr, f*1.6); if (Math.hypot(v.x, v.y) > TR-1) continue;
    q.setFromAxisAngle(new V3(1,0,0), -f*Math.PI/2); const c = PAL[i]; parts.push(paint(K.branchGeo.clone(), () => c).applyMatrix4(m.compose(v, q, s.setScalar(1.3+rnd()*.6)))) }
  return mergeGeos(parts) }

function buildObstacles() { const C = isClassic(), D = DF2[diff], L = obLv(), mix = D.mix[L], tot = mix.reduce((a, b) => a+b, 0), K = C ? classicKit() : null, X = C ? null : cyberKit();
while (OG.children.length) { const g = OG.children[0]; OG.remove(g); g.traverse(o => { if (o.userData.own) o.geometry.dispose(); if (o.userData.ownMat) o.material.dispose() }) }
OB = []; let sd = 11+TRK*101+diff*37+L*13, lastBig = -9; const rnd = () => (sd = (sd*16807)%2147483647)/2147483647;
// slots (metres round the lap): at least gm apart (Grand Race: rg), none in the first 220 m of a lap or its last 60;
// in Run & Escape only in the open water between two trails of small fish, 8 m clear of both, so a trail is never blocked
const S = [], gm = FM ? D.rg : D.gm[L], end = LEN-60; let at = 220;
if (FM) while (at < end) { S.push(at+rnd()*gm*.15); at += gm*1.15 }
else CLU.forEach((c, i) => { const a = c.b*LEN+8, b = (i+1 < CLU.length ? CLU[i+1].a : 1+CLU[0].a)*LEN-8;
  for (let m = Math.max(a, at); m <= b && m < end; m = Math.max(a, at)) { const p = m+rnd()*Math.min(6, b-m); S.push(p); at = p+gm } });
for (let i = 0; i < S.length; i++) { const u = S[i]/LEN; let w = rnd()*tot, ty = 0; while (ty < 4 && w >= mix[ty]) w -= mix[ty++]; while (!mix[ty]) ty--;
  // no strike or wall in the opening 400 m, and never two of them back to back
  if (ty >= 3 && (S[i] < 400 || i-lastBig < 3)) ty = mix[1] ? 1 : 0; if (ty >= 3) lastBig = i;
  // Grand Race racers keep to the canyon's middle depth, so its obstacles stand across that level (from the side walls,
  // or near the middle) and every one of them is something to steer round
  frame(u); const g = new THREE.Group(), o = {ty, u, g, k:0, on:false, pr:Math.min(.99, rnd()+ty*.04)}, a = FM ? (rnd() < .5 ? 0 : Math.PI)+(rnd()-.5)*.6 : rnd()*6.2832;
  if (ty == 0) { // boulder: a puffed-up pufferfish in Classic (upright and facing you, swaying and puffing, see obsUpd), a data block in Cyber
    const d = rnd()*7.5, sc = (1.5+rnd())*D.sz; g.position.copy(_P);
    if (FM) g.position.addScaledVector(_N, (rnd()-.5)*13).addScaledVector(_B, (rnd()-.5)*2); else g.position.addScaledVector(_N, Math.cos(a)*d).addScaledVector(_B, Math.sin(a)*d);
    g.scale.setScalar(sc);
    if (C) { g.quaternion.setFromRotationMatrix(_m.makeBasis(_N, _B, _T)); o.puf = new THREE.Mesh(K.puffGeo, K.puffMat); o.yaw = Math.PI+(rnd()-.5)*1.4; o.ph = rnd()*6.2832; g.add(o.puf) }
    else { g.rotation.set(rnd()*6, rnd()*6, 0); g.add(new THREE.Mesh(X.rg, X.rS), new THREE.LineSegments(X.rE, X.rL)) }
    Object.assign(o, {a:g.position, b:g.position, rad:sc*.95}) }
  else if (ty == 1) { // spire from the wall (never from the open Classic ceiling)
    const dir = _N.clone().multiplyScalar(Math.cos(a)).addScaledVector(_B, Math.sin(a)*(Math.sin(a) > .35 ? -1 : 1)), len = 2+(8+rnd()*3)*D.sz, A = _P.clone().addScaledVector(dir, TR), Bp = _P.clone().addScaledVector(dir, TR-len);
    C ? g.add(new THREE.Mesh(K.spireGeo, K.rockMat)) : g.add(new THREE.Mesh(X.pg, X.pS), new THREE.LineSegments(X.pE, X.pL));
    g.scale.set(1, len, 1); g.position.copy(A).add(Bp).multiplyScalar(.5); g.quaternion.setFromUnitVectors(Yv, dir); Object.assign(o, {a:A, b:Bp, rad:1.1}) }
  else if (ty == 2) { // drifter: circles across the canyon
    const sc = (1+rnd()*.35)*D.sz, R0 = 2+rnd()*2.5, cr = rnd()*(6.5-R0), ca = FM ? (rnd() < .5 ? 0 : Math.PI) : rnd()*6.2832;
    Object.assign(o, {P:_P.clone(), N:_N.clone(), B:_B.clone(), T:_T.clone(), cx:Math.cos(ca)*cr, cy:FM ? 0 : Math.sin(ca)*cr, R0, w:(.45+rnd()*.35)*D.mv*(rnd() < .5 ? -1 : 1), ph:rnd()*6.2832,
      a:new V3(), b:new V3(), rad:(C ? 1.05 : 1.4)*sc, len:C ? 2.4*sc : 0});
    g.quaternion.setFromRotationMatrix(_m.makeBasis(_N, _B, _T)); g.scale.setScalar(sc);
    if (C) { o.bell = new THREE.Mesh(K.bellGeo, K.bellMat); g.add(o.bell, new THREE.Mesh(K.strandGeo, K.strandMat)) }
    else { o.bell = new THREE.Group(); o.bell.add(new THREE.Mesh(X.mg, X.mS), new THREE.Mesh(X.sg, X.mS), new THREE.LineSegments(X.mE, X.mL), new THREE.LineSegments(X.sE, X.mL)); g.add(o.bell) } }
  else if (ty == 3) { // lunger: waits in the wall (lower half in Classic), strikes inwards, pulls back
    const dir = _N.clone().multiplyScalar(Math.cos(a)).addScaledVector(_B, Math.sin(a)*(Math.sin(a) > .1 ? -1 : 1)), A = _P.clone().addScaledVector(dir, TR-.2), din = dir.clone().negate();
    g.position.copy(A); g.quaternion.setFromUnitVectors(Yv, din);
    Object.assign(o, {a:A, b:A.clone(), din, ext:.9, mx:6.5+2.5*D.sz+rnd()*1.5, per:(3.4+rnd()*1.4)/D.mv, ph:rnd(), rad:C ? .75 : .55});
    if (C) { o.m = new THREE.Mesh(K.eelGeo, K.eelMat); g.add(new THREE.Mesh(K.burrowGeo, K.rockMat), o.m) }
    else { o.mat = new THREE.MeshBasicMaterial({color:0xff2050, transparent:true, opacity:.85, blending:THREE.AdditiveBlending, depthWrite:false}); o.m = new THREE.Mesh(X.bg, o.mat); o.m.userData.ownMat = 1; g.add(new THREE.Mesh(X.eg, X.eS), o.m) } }
  else { // gate: a wall across the canyon with one gap (local x = N, y = B, z = T; fish x runs along -N)
    const hr = D.gap+rnd()*.4, hd = rnd()*4.2, ha = FM ? (rnd() < .5 ? 0 : Math.PI) : rnd()*6.2832, lx = Math.cos(ha)*hd, ly = Math.sin(ha)*hd;
    g.position.copy(_P); g.quaternion.setFromRotationMatrix(_m.makeBasis(_N, _B, _T));
    Object.assign(o, {q0:g.quaternion.clone(), lx, ly, hr, hx:-lx, hy:ly, sp:D.spin*(rnd() < .5 ? -1 : 1)});
    if (C) { const m = new THREE.Mesh(archGeo(lx, ly, hr, i+1), K.rockMat); m.userData.own = 1; g.add(m) }
    else { const f = new THREE.Mesh(new THREE.ShapeGeometry(holeShape(TR, lx, ly, hr+.3), 48), X.hexMat), rim = new THREE.Mesh(new THREE.TorusGeometry(hr+.3,.14,6,48).translate(lx, ly, 0), X.okW);
      f.userData.own = rim.userData.own = 1; g.add(f, rim, new THREE.Mesh(X.ring, X.ringW)) } }
  o.bs = g.scale.clone(); o.p0 = o.pr; g.visible = false; OB.push(o); OG.add(g) } }
// ---- Grand Race nitro cells: pickups at the racers' depth that refill a nitro tank (rebuilt for every race) ----
// Cyber: a glowing cyan capsule inside a magenta hoop. Classic: a glowing golden pearl inside a gold ring.
const NG = new THREE.Group(); scene.add(NG); let NC = [], NK = {};
function nitroKit(C) { const key = C ? 'c' : 'x'; if (NK[key]) return NK[key];
  if (!NK.tex) { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); NK.tex = new THREE.CanvasTexture(cv) }
  const glow = (c, o) => new THREE.SpriteMaterial({map:NK.tex, color:c, opacity:o, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false});
  return NK[key] = C
    ? {core:new THREE.SphereGeometry(.55,24,16), coreMat:new THREE.MeshStandardMaterial({color:0xfff2d6, emissive:0xffc766, emissiveIntensity:.6, roughness:.2, metalness:.15}),
       ring:new THREE.TorusGeometry(1,.06,8,40), ringMat:new THREE.MeshStandardMaterial({color:0xd8b26a, emissive:0x8a6a2a, emissiveIntensity:.6, roughness:.3, metalness:.8}), glowMat:glow(0xffd88a, .45), gs:2.8}
    : {core:mergeGeos([new THREE.CylinderGeometry(.38,.38,1.1,14,1,true), new THREE.SphereGeometry(.38,14,8).translate(0,.55,0), new THREE.SphereGeometry(.38,14,8).translate(0,-.55,0)]),
       coreMat:new THREE.MeshBasicMaterial({color:0x7ff8ff}), ring:new THREE.TorusGeometry(1,.07,8,36), ringMat:new THREE.MeshBasicMaterial({color:0xff4fe0, transparent:true, opacity:.95, blending:THREE.AdditiveBlending, depthWrite:false}), glowMat:glow(0x33eaff, .8), gs:3.6} }
// a few cells per lap, rarer on harder settings (NITRO_N per difficulty), spread evenly round the lap,
// each somewhere in the swim area (within 7.2 m of the centre: high, low, left or right)
const NITRO_N = [4, 3, 2];
function buildNitro(on) { while (NG.children.length) NG.remove(NG.children[0]); NC = []; if (!on) return;
  const K = nitroKit(isClassic()), n = NITRO_N[diff]; let sd = 7+TRK*31; const rnd = () => (sd = (sd*16807)%2147483647)/2147483647;
  // at the racers' middle depth, clearly left or right of the line (2–6.5 m out), and never right at an obstacle (moved
  // on 25 m until clear)
  for (let i = 0; i < n; i++) { let u = (.12+i/n+rnd()*.08/n)%1; const x = (rnd() < .5 ? -1 : 1)*(2+rnd()*4.5), y = 0, g = new THREE.Group();
    for (let k = 0; k < 8 && OB.some(o => Math.abs(wrapS(o.u-u))*LEN < 16); k++) u = (u+25/LEN)%1; frame(u);
    g.position.copy(_P).addScaledVector(_N, -x).addScaledVector(_B, y); g.quaternion.setFromRotationMatrix(_m.makeBasis(_N, _B, _T));
    const core = new THREE.Mesh(K.core, K.coreMat), ring = new THREE.Mesh(K.ring, K.ringMat), glow = new THREE.Sprite(K.glowMat); glow.scale.setScalar(K.gs);
    g.add(glow, core, ring); NG.add(g); NC.push({u, x, y, g, core, ring, off:0}) } }
// route length of every track for the destination cards
TRACKS.forEach(t => t.len = new THREE.CatmullRomCurve3(trackCtl(t), true).getLength());

// ---- cameras + speed lines ----
const cams = [0,1].map(() => { const c = new THREE.PerspectiveCamera(70, 1, .1, 600); scene.add(c); return c });
const sl = cams.map(c => { const n = 450, p = [], e = []; for (let i = 0; i < n; i++) { const a = Math.random()*6.283, r = 4+Math.random()*9, z = Math.random()*80;
for (let k = 0; k < 2; k++) { p.push(Math.cos(a)*r, Math.sin(a)*r, z); e.push(k) } }
const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aE', new THREE.Float32BufferAttribute(e, 1));
const m = new THREE.LineSegments(g, new THREE.ShaderMaterial({uniforms:{uT:U.uT, uV:{value:0}, uCol:{value:new THREE.Color(.4,.95,1)}, uK:{value:.3}}, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
vertexShader:'uniform float uT,uV;attribute float aE;varying float vA;void main(){float z=mod(position.z+uT*(40.+uV*260.),80.);vec3 p=vec3(position.xy,-80.+z-aE*(1.+uV*9.));vA=smoothstep(0.,15.,z)*(1.-aE)*uV;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
fragmentShader:'uniform vec3 uCol;uniform float uK;varying float vA;void main(){gl_FragColor=vec4(uCol,vA*uK);}'}));
m.frustumCulled = false; c.add(m); return m });

// ---- ocean backdrop: Cyber deep void with light shafts / Classic sunlit water with Snell's window and god rays ----
const skyV = 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const skyCyber = new THREE.ShaderMaterial({side:THREE.BackSide, depthWrite:false, uniforms:U, vertexShader:skyV,
fragmentShader:`varying vec3 vD;uniform float uT;void main(){vec3 d=normalize(vD);float y=d.y*.5+.5,an=atan(d.x,d.z);
vec3 c=mix(vec3(0.,.008,.02),vec3(0.,.1,.17),pow(y,1.6));
float sh=pow(max(0.,sin(an*11.+sin(an*4.+uT*.15)*2.+uT*.1)),8.)*smoothstep(-.2,.9,d.y)*.22;
c+=vec3(0.,.7,.9)*sh+vec3(0.,.3,.4)*pow(1.-abs(d.y),6.)*.15;gl_FragColor=vec4(c,1.);}`});
const skyClassic = new THREE.ShaderMaterial({side:THREE.BackSide, depthWrite:false, uniforms:U, vertexShader:skyV,
fragmentShader:`varying vec3 vD;uniform float uT;uniform vec3 uFog;void main(){vec3 d=normalize(vD);float y=d.y,an=atan(d.x,d.z);
vec3 shallow=mix(uFog,vec3(.35,.75,.8),.55),c=mix(uFog*.18,uFog,smoothstep(-.75,.05,y));c=mix(c,shallow,smoothstep(.05,.8,y));
float rip=sin(an*12.+uT*.5)*.02+sin(an*31.-uT*.8)*.01,win=smoothstep(.84+rip,.95+rip,y);
c=mix(c,vec3(.75,.95,.97),win*.65);
float rays=pow(max(0.,sin(an*9.+sin(an*3.+uT*.2)*1.6+uT*.12)),5.)*.55+pow(max(0.,sin(an*21.-uT*.2+sin(an*5.)*2.)),10.)*.35;
c+=vec3(.45,.75,.8)*rays*smoothstep(-.05,.75,y)*(1.-win)*.28;gl_FragColor=vec4(c,1.);}`});
const sky = new THREE.Mesh(new THREE.SphereGeometry(450,32,16), skyCyber);
sky.renderOrder = -2; sky.frustumCulled = false; scene.add(sky);
const snowV = 'uniform float uT,uSp;varying float vA;void main(){float r=fract(sin((position.x+position.y*3.1)*91.7)*437.5);float z=mod(position.z+uT*uSp*(.6+r),90.);vec3 p=vec3(position.x+sin(uT*.6+r*30.)*.6,mod(position.y+14.+uT*(.8+r)*.7,28.)-14.,-90.+z);vA=smoothstep(0.,12.,z)*smoothstep(90.,70.,z)*(.25+.5*r);vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=(1.+2.5*r)*30./max(-mv.z,1.);gl_Position=projectionMatrix*mv;}';
const snowU = {uT:U.uT, uSp:{value:8}};
const snowCyber = new THREE.ShaderMaterial({uniforms:snowU, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, vertexShader:snowV,
fragmentShader:'varying float vA;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(.6,.95,1.,vA*(1.-d*2.));}'});
const snowClassic = new THREE.ShaderMaterial({uniforms:snowU, transparent:true, depthWrite:false, vertexShader:snowV,
fragmentShader:'varying float vA;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(.8,.85,.78,vA*.55*(1.-d*2.));}'});
const snow = (() => { const p = []; for (let i = 0; i < 1800; i++) p.push((Math.random()-.5)*40, (Math.random()-.5)*28, Math.random()*90);
const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
const m = new THREE.Points(g, snowCyber); m.frustumCulled = false; cams[0].add(m); return m })();

// ---- tool visuals: shield + laser beam ----
const shieldX = new THREE.MeshBasicMaterial({color:0x00f0ff, wireframe:true, transparent:true, opacity:.5, blending:THREE.AdditiveBlending, depthWrite:false});
const shieldC = new THREE.ShaderMaterial({transparent:true, depthWrite:false, uniforms:{uT:U.uT},
vertexShader:'varying vec3 vN,vV;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
fragmentShader:'uniform float uT;varying vec3 vN,vV;void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.2);vec3 c=mix(vec3(.7,.95,1.),vec3(1.,.85,.95),.5+.5*sin(f*9.+uT*2.));gl_FragColor=vec4(c,f*.7+.04);}'});
const shGeo = [new THREE.SphereGeometry(2.4,16,12), new THREE.SphereGeometry(2.4,32,20)];
const shMesh = new THREE.Mesh(shGeo[0], shieldX);
const beamX = new THREE.MeshBasicMaterial({color:0xff2bd6, transparent:true, opacity:.9, blending:THREE.AdditiveBlending, depthWrite:false});
const beamC = new THREE.MeshBasicMaterial({color:0xfff0c8, transparent:true, opacity:.75, blending:THREE.AdditiveBlending, depthWrite:false});
const beam = new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,1,6), beamX);
shMesh.visible = beam.visible = false; beam.frustumCulled = false; scene.add(beam);

// ---- post: Cyber = chromatic aberration, glow, grain, scanlines / Classic = soft bloom, water wobble, gentle grade ----
// uSplit = 1 for the two-player split screen: lens effects are centred on each half
const PU = {tD:{value:rt.texture}, uT:U.uT, uA:{value:0}, uMode:{value:0}, uSplit:{value:0}, uRes:{value:new THREE.Vector2()}}, pScene = new THREE.Scene(), pCam = new THREE.OrthographicCamera(-1,1,1,-1,0,1);
pScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2), new THREE.ShaderMaterial({uniforms:PU,
vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position,1.);}',
fragmentShader:`varying vec2 vUv;uniform sampler2D tD;uniform float uT,uA,uMode,uSplit;uniform vec2 uRes;
float hh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 q=vUv;if(uSplit>.5)q.x=fract(q.x*2.);vec2 d=q-.5,sx=vec2(1.-uSplit*.5,1.);float r=dot(d,d);vec3 c,g=vec3(0.);
if(uMode<.5){vec2 o=d*sx*(.0015+min(uA,1.6)*.0035)*(1.+r*2.);
c=vec3(texture2D(tD,vUv+o).r,texture2D(tD,vUv).g,texture2D(tD,vUv-o).b);
for(int i=0;i<12;i++){float a=float(i)*.5236;vec2 p=vec2(cos(a),sin(a));g+=max(texture2D(tD,vUv+p*.006).rgb-.5,0.)+max(texture2D(tD,vUv+p*.016).rgb-.5,0.);}
c+=g/12.*.6;c+=(hh(vUv*uRes+uT)-.5)*.09;c*=1.-r*1.7;c*=.96+.04*sin(vUv.y*uRes.y*1.5);}
else{vec2 uv=vUv+vec2(sin(vUv.y*28.+uT*1.2),cos(vUv.x*22.+uT))*.0011,o=d*sx*(.001+uA*.005);
c=vec3(texture2D(tD,uv+o).r,texture2D(tD,uv).g,texture2D(tD,uv-o).b);
for(int i=0;i<8;i++){float a=float(i)*.7854;vec2 p=vec2(cos(a),sin(a));g+=max(texture2D(tD,uv+p*.007).rgb-.5,0.)+max(texture2D(tD,uv+p*.018).rgb-.5,0.);}
c+=g/8.*.55;c=mix(c,c*vec3(.94,1.02,1.04),.6);c=(c-.5)*1.06+.5;c*=1.-r*1.25;c+=(hh(vUv*uRes+uT)-.5)*.02;}
gl_FragColor=vec4(c,1.);}`})));

// ---- switch every material that differs between the themes, then rebuild the track ----
function worldTheme() { const C = isClassic();
  sky.material = C ? skyClassic : skyCyber; snow.material = C ? snowClassic : snowCyber;
  sl.forEach(m => { m.material.uniforms.uCol.value.set(C ? 0xdff4f2 : 0x66f2ff); m.material.uniforms.uK.value = C ? .13 : .3 });
  CM.forEach((m, i) => { m.geometry = C ? csgC : csg; m.material = C ? coinMatC[i] : coinMatX[i] });
  AMB.color.set(C ? 0x7fb9c4 : 0xffffff); AMB.intensity = C ? .18 : .4; DIR.intensity = C ? 1.05 : .55; DIR.position.set(C ? .3 : 0, 1, C ? .25 : 0); HEMI.intensity = C ? .75 : 0;
  shMesh.geometry = shGeo[C ? 1 : 0]; shMesh.material = C ? shieldC : shieldX; beam.material = C ? beamC : beamX;
  PU.uMode.value = C ? 1 : 0; buildTrack(TRK);
}
