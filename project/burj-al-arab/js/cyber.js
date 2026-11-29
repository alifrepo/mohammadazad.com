// Cyber mode (materials, grid, switching and its loading screen) and the HUD readouts.
'use strict';

// ============================================================================================
// CYBER MODE — a second look for the whole story. Switched with the CLASSIC | CYBER buttons.
//   • 3D: objects become solid dark shapes with a thin neon rim and faint edge lines (cyan; gold → amber;
//     glass → blue; fish → wireframe holograms, a colour per species), the sea becomes the Cyber ocean (glowing
//     particle waves on deep blue water), the land a neon grid, and the globe gets a holographic map.
//   • Page: body.cyber switches the CSS tokens (see "CYBER MODE" in the styles) and shows the HUD.
//   • Loading screen: "establishing connection" (#loader) while the look switches, and as the page loader on a reload.
// Colours to tweak: CY (rim/edges), CY_AMBER (gold parts), CY_GLASS, CY_FISH (per species); body + rim settings below.
// ============================================================================================
const CY = 0x00e5ff, CY_AMBER = 0xffb300, CY_GLASS = 0x1a5cff;
const cyberGrid = new THREE.GridHelper(5000, 250, 0x00e5ff, 0x0b4250);
cyberGrid.material.transparent = true;
cyberGrid.material.opacity = 0.55;
cyberGrid.position.y = 0.6;
cyberGrid.visible = false;
exterior.add(cyberGrid);
// the grid stays on the land only (beyond the shore, world z > 340); the sea gets the Cyber ocean below
renderer.localClippingEnabled = true;
cyberGrid.material.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 0, 1), -340)];

// CYBER OCEAN (outside), after the user's reference (cyber-ocean.vercel.app): deep blue water with soft lighter clouds
// and wisps, a field of particles over it that rise and fall in slow waves (brightest on the crests, kept dim so the
// hotel stays the brightest thing). Particles only on the sea, none in the sky. The backdrop and fog outside turn
// deep sea blue too (CYBER_OUT_BG in js/renderer.js).
// CUSTOMISE: CY_SEA_DEEP / CY_SEA_GLOW (water colours), OCEAN_R (particle field radius, m), OCEAN_N (particles),
// OCEAN_WAVE (wave height, m), OCEAN_GLOW (particle brightness)
const CY_SEA_DEEP = 0x0a3554, CY_SEA_GLOW = 0x3fd7ff;
const OCEAN_R = 2600, OCEAN_N = window.innerWidth <= 760 ? 100000 : 260000, OCEAN_WAVE = 7, OCEAN_GLOW = 0.05;
const cyberOcean = new THREE.Group();
cyberOcean.name = 'CyberOcean';
cyberOcean.visible = false;
exterior.add(cyberOcean);
const oceanU = { time: shared.time, scale: { value: 800 }, deep: { value: new THREE.Color(CY_SEA_DEEP) }, glow: { value: new THREE.Color(CY_SEA_GLOW) }, bg: { value: CYBER_OUT_BG } };
{
  // the water: a disc like the real sea's, coloured in its shader; the land side (z > 340) fades into the backdrop
  const noise = `
    float oh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float on(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(oh(i), oh(i + vec2(1.0, 0.0)), f.x), mix(oh(i + vec2(0.0, 1.0)), oh(i + vec2(1.0, 1.0)), f.x), f.y); }
    float ofbm(vec2 p) { float s = 0.0, a = 0.5; for (int k = 0; k < 5; k++) { s += a * on(p); p *= 2.03; a *= 0.5; } return s; }`;
  const water = new THREE.Mesh(new THREE.CircleGeometry(4600, 72), new THREE.ShaderMaterial({
    uniforms: oceanU, depthWrite: true,
    vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float time; uniform vec3 deep, glow, bg; varying vec3 vW; ${noise}
      void main() {
        vec2 p = vW.xz;
        float cloud = ofbm(p * 0.0011 + vec2(time * 0.004, -time * 0.003));
        vec2 q = vec2(p.x * 0.8 - p.y * 0.6, p.x * 0.6 + p.y * 0.8) * vec2(0.0009, 0.0035);
        float wisp = smoothstep(0.55, 0.85, ofbm(q * 2.0 + vec2(time * 0.01, 0.0)));
        vec3 col = mix(deep * 0.35, deep * 1.15, cloud) + glow * wisp * 0.12;
        col = mix(col, bg, smoothstep(2600.0, 5200.0, distance(vW, cameraPosition)));   // far enough that the high views keep their waves out to the beach
        col = mix(col, bg, smoothstep(300.0, 380.0, p.y));
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  water.rotation.x = -Math.PI / 2;
  water.position.y = -14;   // well below the surface, so the dolphins (about 8 m down between leaps) swim visibly in the particle layer
  water.raycast = () => {};
  // the particle field: random points over the sea side of a disc round the hotel, kept off the island
  const isl = new THREE.Box3().setFromObject(model.getObjectByName('Island')).expandByScalar(8);
  const rnd = seeded(77), pos = [], seed = [];
  while (seed.length < OCEAN_N) {
    const a = rnd() * Math.PI * 2, r = OCEAN_R * Math.sqrt(rnd()), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (z > 340 || (x > isl.min.x && x < isl.max.x && z > isl.min.z && z < isl.max.z)) continue;
    pos.push(x, 1.5, z);
    seed.push(rnd());
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 1));
  const pointFrag = `uniform vec3 glow; varying float vA; varying float vS;
    void main() { float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard;
      vec3 c = mix(glow, vec3(0.35, 0.55, 1.0), vS * 0.7);
      gl_FragColor = vec4(c * vA * (1.0 - d * 1.6), 1.0);
      #include <colorspace_fragment>
    }`;
  const field = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: oceanU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float time, scale; attribute float seed; varying float vA; varying float vS;
      void main() {
        vec3 p = position;
        float w = sin(p.x * 0.012 + p.z * 0.006 + time * 0.9) + 0.6 * sin(-p.x * 0.007 + p.z * 0.015 + time * 0.7)
          + 0.35 * sin((p.x + p.z) * 0.03 + time * 1.6);
        p.y += w * ${OCEAN_WAVE.toFixed(1)};
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(scale * (1.2 + seed) / -mv.z, 1.0, 3.5);
        float crest = smoothstep(0.2, 1.6, w);
        float edge = (1.0 - smoothstep(OCEAN_R_FADE, ${OCEAN_R.toFixed(1)}, length(position.xz))) * (1.0 - smoothstep(250.0, 340.0, position.z));
        // distant particles shrink to a pixel, so they glow a little more to keep the waves reading out to the beach
        float far = 1.0 + 2.0 * smoothstep(500.0, 2500.0, -mv.z);
        vA = ${OCEAN_GLOW.toFixed(2)} * (0.1 + 0.9 * crest) * (0.75 + 0.25 * sin(time * 3.0 + seed * 40.0)) * edge * far;
        vS = seed;
      }`.replace('OCEAN_R_FADE', (OCEAN_R * 0.7).toFixed(1)),
    fragmentShader: pointFrag,
  }));
  field.frustumCulled = false;
  field.raycast = () => {};
  cyberOcean.add(water, field);
}

// Cyber materials: each original material gets a solid, dark, lit twin with a thin neon rim on the silhouette
// (a fresnel term added to the emissive light), so shapes stay readable. Thin edge lines trace creases.
// CY_BODY = body colour, RIM_POWER = rim thickness (higher = thinner), RIM_STRENGTH = rim brightness,
// EDGE_OPACITY = brightness of the edge lines.
const CY_BODY = 0x0d222b, RIM_POWER = 3.2, RIM_STRENGTH = 0.85, EDGE_OPACITY = 0.32;
const cyberMatCache = new Map();
const edgeMats = {};
const edgeMat = (tint) => edgeMats[tint] || (edgeMats[tint] = new THREE.LineBasicMaterial({ color: tint, transparent: true, opacity: EDGE_OPACITY, depthWrite: false }));
function tintOf(m) {
  if (m === mats.glass || (m.transparent && m.opacity < 0.5)) return CY_GLASS;
  if (m.metalness >= 0.9) return CY_AMBER;
  return CY;
}
function cyberMatFor(m) {
  if (cyberMatCache.has(m)) return cyberMatCache.get(m);
  const tint = tintOf(m), glass = tint === CY_GLASS, gold = tint === CY_AMBER;
  const c = new THREE.MeshStandardMaterial({
    color: glass ? 0x07214a : gold ? 0x2b2008 : CY_BODY,
    roughness: glass ? 0.15 : 0.55, metalness: glass ? 0.45 : 0.3,
    transparent: glass, opacity: glass ? 0.6 : 1, side: m.side, flatShading: m.flatShading,
  });
  const rim = new THREE.Color(tint);
  c.onBeforeCompile = (sh) => {
    sh.uniforms.rimColor = { value: rim };
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 rimColor;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float rimF = 1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
          totalEmissiveRadiance += rimColor * pow(rimF, ${RIM_POWER.toFixed(2)}) * ${RIM_STRENGTH.toFixed(2)}; }`);
  };
  c.customProgramCacheKey = () => 'cyber-rim';
  c.userData.noCyber = true;
  c.userData.tint = tint;
  cyberMatCache.set(m, c);
  return c;
}
// Holograms (Cyber fish and dolphins), after the scanned dolphin of cyber-ocean.vercel.app: a dark body with a soft
// glow and a bright rim, a mesh of hairline light lines drawn over it (along the body, round it and one diagonal, so
// they make triangles; on a flat tail, along and up), and a sprinkle of twinkling points. Lines and points fade out
// when the animal is too small on screen for them to read, leaving a clean glowing silhouette.
//   axis   'xyz' for a body along x (fish), 'zxy' for one along z (dolphins)
//   mesh   [lines along per unit of length, lines round the body]; flat = where the flat tail starts (along the axis);
//          fins and flukes can also be marked flat with a `holoFlat` vertex attribute of 1 (js/aquarium.js, js/wildlife.js)
//   speck  points per unit of length; glow = how brightly the whole body glows; rim = [strength, sharpness] of the
//          bright edge; swim = the fish's tail wave
function holoMat(tint, o) {
  const rim = o.rim || [1.0, 2.5];
  const c = new THREE.MeshStandardMaterial({ color: tint.clone().multiplyScalar(0.04), roughness: 0.6, metalness: 0.2, side: THREE.DoubleSide });
  c.onBeforeCompile = (sh) => {
    if (o.swim) addSwim(sh);
    sh.uniforms.holoTint = { value: tint };
    if (!sh.uniforms.time) sh.uniforms.time = shared.time;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float holoFlat;\nvarying vec3 vHolo;\nvarying float vFlat;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvHolo = position.${o.axis};\nvFlat = holoFlat;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform vec3 holoTint; uniform float time; varying vec3 vHolo; varying float vFlat;
        float holoLine(float v) { float w = fwidth(v), d = abs(fract(v - 0.5) - 0.5);
          return (1.0 - smoothstep(0.0, w * 0.6, d)) * (1.0 - smoothstep(0.08, 0.16, w)); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float rimF = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));
          totalEmissiveRadiance += holoTint * (${o.glow.toFixed(2)} + pow(rimF, ${rim[1].toFixed(2)}) * ${rim[0].toFixed(2)});
          float flatTail = max(1.0 - smoothstep(${(o.flat - 0.01).toFixed(3)}, ${(o.flat + 0.01).toFixed(3)}, vHolo.x), step(0.5, vFlat));
          float la = vHolo.x * ${o.mesh[0].toFixed(1)};
          float lr = mix(atan(vHolo.y, vHolo.z) / 6.2832 * ${o.mesh[1].toFixed(1)}, (vHolo.y + vHolo.z) * 40.0, flatTail);
          float net = max(max(holoLine(la), holoLine(lr)), holoLine(la + lr) * (1.0 - flatTail));
          totalEmissiveRadiance += mix(holoTint, vec3(1.0), 0.6) * net * 0.7;
          vec3 spCell = vHolo * ${o.speck.toFixed(1)};
          float sp = fract(sin(dot(floor(spCell), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
          float spDot = 1.0 - smoothstep(0.12, 0.28, length(fract(spCell) - 0.5));   // a round point in its cell
          float spNear = 1.0 - smoothstep(0.3, 0.6, fwidth(vHolo.x * ${o.speck.toFixed(1)}));
          totalEmissiveRadiance += vec3(0.75, 0.9, 1.0) * step(0.975, sp) * spDot * (0.55 + 0.45 * sin(time * 4.0 + sp * 60.0)) * spNear * 1.2; }`);
  };
  const key = 'holo-' + [o.axis, o.mesh, o.flat, o.speck, o.glow, rim, !!o.swim].join('|');
  c.customProgramCacheKey = () => key;
  c.userData.noCyber = true;
  c.userData.tint = tint.getHex();
  return c;
}
// CUSTOMISE: CY_FISH = colour per species (the FISH keys in js/aquarium.js); FISH_MESH = [lines along the body,
// lines round it]; FISH_GLOW = how brightly the whole body glows. CY_DOLPHIN, DOLPHIN_MESH, DOLPHIN_GLOW the same for
// the dolphins out in the Gulf
const CY_FISH = { rummynose: 0xff3355, cardinal: 0x2f8cff, ember: 0xff8a1a, harlequin: 0xc94dff };
const FISH_MESH = [9, 12], FISH_GLOW = 0.3;
const CY_DOLPHIN = 0x3a7bff, DOLPHIN_MESH = [8, 14], DOLPHIN_GLOW = 0.06;
const cyberFishMats = {};
const fishKindOf = (g) => Object.keys(fishGeos).find((k) => fishGeos[k] === g);
function cyberFishMat(kind) {
  return cyberFishMats[kind] || (cyberFishMats[kind] = holoMat(new THREE.Color(CY_FISH[kind] ?? CY), { axis: 'xyz', mesh: FISH_MESH, flat: -0.3, speck: 45, glow: FISH_GLOW, swim: true }));
}
const cyberDolphinMat = holoMat(new THREE.Color(CY_DOLPHIN), { axis: 'zxy', mesh: DOLPHIN_MESH, flat: -0.9, speck: 25, glow: DOLPHIN_GLOW, rim: [0.6, 3.5] });
const cyberMeshes = [];
scene.traverse((o) => {
  if (!o.isMesh || o.isPoints) return;
  const list = Array.isArray(o.material) ? o.material : [o.material];
  if (list.some((m) => !m || !m.isMeshStandardMaterial || m.userData.noCyber || isGhost(m))) return;
  const base = o.userData.baseMat || o.material;
  const kind = base === fishMat && fishKindOf(o.geometry);
  const cy = kind ? cyberFishMat(kind) : o.name === 'Dolphins' ? cyberDolphinMat : Array.isArray(base) ? base.map(cyberMatFor) : cyberMatFor(base);
  o.userData.classicMat = base;
  o.userData.cyberMat = cy;
  let edges = null;
  const g = o.geometry;
  if (!o.isInstancedMesh && g.attributes.position.count < 40000) {
    edges = new THREE.LineSegments(new THREE.EdgesGeometry(g, 32), edgeMat(Array.isArray(cy) ? cy[0].userData.tint : cy.userData.tint));
    edges.visible = false;
    edges.raycast = () => {};
    o.add(edges);
  }
  cyberMeshes.push({ o, edges });
});
// the majlis TV's frame faces the camera square on, so the rim never lights it and (instanced, so no edge lines) it
// vanished into the dark wall: in Cyber it glows as a neon border round the screen instead
// TV_FRAME_GLOW = how bright the frame glows
const TV_FRAME_GLOW = 0.6;
const tvBezel = scene.getObjectByName('MajlisTVBezel');
if (tvBezel && tvBezel.userData.cyberMat) {
  const m = new THREE.MeshStandardMaterial({ color: CY_BODY, emissive: CY, emissiveIntensity: TV_FRAME_GLOW, roughness: 0.4, metalness: 0.3 });
  m.userData.noCyber = true;
  m.userData.tint = CY;
  tvBezel.userData.cyberMat = m;
}
// a neon body for parts that must stand out from the cyan scene: dark, glowing in its own colour, with a strong rim
const neonMat = (hex, glow) => {
  const tint = new THREE.Color(hex);
  const m = new THREE.MeshStandardMaterial({ color: tint.clone().multiplyScalar(0.12), emissive: tint, emissiveIntensity: glow, roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.rimColor = { value: tint };
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 rimColor;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float rimF = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));
          totalEmissiveRadiance += rimColor * pow(rimF, 2.0); }`);
  };
  m.customProgramCacheKey = () => 'cyber-neon';
  m.userData.noCyber = true;
  m.userData.tint = hex;
  return m;
};
// the foundation piles: in the shared Cyber look they were dark bars in a dark trench, so they glow orange (as in
// Classic). PILE_GLOW = how brightly
const CY_PILE = 0xff7a2a, PILE_GLOW = 0.5;
{
  const piles = cyberMeshes.find((e) => e.o.name === 'FoundationPiles');
  if (piles) piles.o.userData.cyberMat = neonMat(CY_PILE, PILE_GLOW);
}
// the dolphins' splashes: round, glowing blue points instead of white squares (the dot texture is from js/wildlife.js)
{
  const spray = scene.getObjectByName('DolphinSpray');
  if (spray) {
    spray.userData.classicMat = spray.material;
    spray.userData.cyberMat = new THREE.PointsMaterial({ color: 0x6fb4ff, size: spray.material.size * 0.8, map: wild.dot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    cyberMeshes.push({ o: spray, edges: null });
  }
}
// the helicopter of the last view: with the cyan rim and faint edges of everything else it was lost on the dark
// helipad, so in Cyber it glows amber instead, with a strong rim, bright amber edge lines and an amber rotor blur
// HELI_GLOW = how brightly its body glows
const HELI_GLOW = 0.45;
{
  const body = neonMat(CY_AMBER, HELI_GLOW);
  const lines = new THREE.LineBasicMaterial({ color: CY_AMBER, transparent: true, opacity: 0.9, depthWrite: false });
  for (const entry of cyberMeshes) {
    if (!heli.group.getObjectById(entry.o.id)) continue;
    entry.o.userData.cyberMat = body;
    if (entry.edges) entry.edges.material = lines;
  }
  // the rotor blur disc (a plain material, so not swapped above): amber in Cyber; heli.update still sets its opacity
  const disc = heli.group.children.find((c) => c.isMesh && c.material.isMeshBasicMaterial);
  if (disc) {
    disc.userData.classicMat = disc.material;
    disc.userData.cyberMat = disc.material.clone();
    disc.userData.cyberMat.color.set(CY_AMBER);
    cyberMeshes.push({ o: disc, edges: null });
  }
}

// switching modes
const earthMesh = globe.getObjectByName('Earth');
const cloudsMesh = globe.getObjectByName('Clouds');
const tileMesh = globe.getObjectByName('UAETile');
const tileCyber = globe.getObjectByName('UAETileCyber');
function setCyber(on) {
  cyber = on;
  shared.cyberOn.value = on ? 1 : 0;   // shaders with a Cyber look of their own (the suite windows' view)
  document.body.classList.toggle('ab-cyber', on);
  toneButtons();   // Cyber is dark everywhere: white outline buttons
  refreshClips();  // rebuild the alfuix corner cuts (some browsers drop them when the mode's filters change)
  $('modeClassic').setAttribute('aria-pressed', String(!on));
  $('modeCyber').setAttribute('aria-pressed', String(on));
  for (const { o, edges } of cyberMeshes) {
    if (!isGhost(o.material)) o.material = on ? o.userData.cyberMat : o.userData.classicMat;
    if (edges) edges.visible = on;
  }
  appliedFocusKey = '?';   // re-apply the chapter's focus/ghosting with the right material set
  lastActive = -1;
  if (earthMesh && globe.userData.cyberTex) { earthMesh.material.map = on ? globe.userData.cyberTex : globe.userData.baseTex; earthMesh.material.needsUpdate = true; }
  if (cloudsMesh) cloudsMesh.visible = !on;
  if (tileMesh) tileMesh.visible = !on;
  if (tileCyber) tileCyber.visible = on;
  if (curSpace && curSpace !== 'out') scene.background = on ? CYBER_BG : interiorBg[curSpace];
  if (!on) { cyberGrid.visible = cyberOcean.visible = false; landMesh.visible = true; }
  try { localStorage.setItem('burj-mode', on ? 'cyber' : 'classic'); } catch {}
}
// entering Cyber mode: the "establishing connection" screen (#loader) covers the page, the look switches behind it,
// and it fades once its drawing and progress bar have finished (loaderDrawn / hideLoader, in the script after #loader).
// On a reload in Cyber mode the same screen is already up as the page loader, so the look is just switched on.
function enterCyber() {
  const loader = $('loader');
  loader.classList.remove('ab-done');
  loader.classList.add('ab-on');
  setCyber(true);
  window.loaderDrawn(loader).then(() => window.hideLoader(loader));
}
$('modeCyber').addEventListener('click', () => { if (!cyber) enterCyber(); });
$('modeClassic').addEventListener('click', () => { if (cyber) setCyber(false); });
try { if (localStorage.getItem('burj-mode') === 'cyber') setCyber(true); } catch {}

// HUD readouts
const hud = { tSector: $('tSector'), tAlt: $('tAlt'), tAltLabel: $('tAltLabel'), tVel: $('tVel'), tTime: $('tTime'), bPos: $('bPos'), bFps: $('bFps'), bSpace: $('bSpace') };
const hudPrev = new THREE.Vector3();
let hudVel = 0, hudFps = 60, hudAcc = 0, hudFrames = 0;
const sessionStart = performance.now();
const spaceNames = { out: 'EXTERIOR', globe: 'ORBIT', atrium: 'ATRIUM', mahara: 'AL MAHARA', suite: 'ROYAL SUITE' };
function updateHUD(dt, s) {
  hudFrames++; hudAcc += dt;
  const v = dt > 0 ? camera.position.distanceTo(hudPrev) / dt : 0;
  hudPrev.copy(camera.position);
  hudVel += (Math.min(v, 9999) - hudVel) * 0.1;
  if (hudAcc < 0.25) return; // refresh text 4× a second
  hudFps = Math.round(hudFrames / hudAcc); hudFrames = 0; hudAcc = 0;
  const p = camera.position;
  if (curSpace === 'globe') {
    hud.tAltLabel.textContent = tr('ORBIT ALT');
    hud.tAlt.textContent = `${Math.max(0, Math.round(((p.length() - GR) / GR) * 6371)).toLocaleString()} ${tr('KM')}`;
    hud.tVel.textContent = `${Math.round((hudVel / GR) * 6371).toLocaleString()} ${tr('KM/S')}`;
  } else {
    hud.tAltLabel.textContent = tr('ALTITUDE');
    hud.tAlt.textContent = `${Math.round(p.y)} ${tr('M')}`;
    hud.tVel.textContent = `${hudVel.toFixed(1)} ${tr('M/S')}`;
  }
  const sec = Math.floor((performance.now() - sessionStart) / 1000);
  hud.tTime.textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
  hud.tSector.textContent = exploring ? tr('FREE ORBIT') : (sections[s ? s.active : 0].dataset.nav || '').toUpperCase();
  hud.bPos.textContent = `X:${Math.round(p.x)} Y:${Math.round(p.y)} Z:${Math.round(p.z)}`;
  hud.bFps.textContent = `FPS ${hudFps}`;
  hud.bSpace.textContent = `${tr('SPACE:')} ${tr(spaceNames[curSpace] || '—')}`;
}
// per-frame cyber overrides (applyLook re-shows the sea and beach every frame)
function cyberFrame() {
  const out = curSpace === 'out';
  if (out) {
    sea.visible = patch.visible = beach.visible = landMesh.visible = false;
    cyberGrid.visible = true;
    cyberOcean.visible = pileW === 0;   // the foundations cutaway drains the sea, as in Classic
    oceanU.scale.value = renderer.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  }
}
