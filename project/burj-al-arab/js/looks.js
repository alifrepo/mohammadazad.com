// Day and night looks for outside (sky, sea, fog, lights) and the focus / x-ray ghosting of model parts.
'use strict';

// ================================================================ exterior looks
// LOOKS — day and night lighting for outside. Chapters blend between them with `night: 0..1`.
// applyLook(n, time, m): n drives the sky, sea and fog; m (defaults to n) drives the lights and the hotel's
// materials (sail glow, lit glass). A chapter with `dayModel: true` keeps m at 0: its sky changes, the hotel doesn't.
const looks = {
  // day: deep blue sky, pale blue horizon haze (= fog), a clear mid ocean blue sea, light enough that the white hotel
  // still stands out against it (the shallows are painted in the sea shader; its `dayK` is scaled to this colour)
  day:   { top: new THREE.Color(0x2560b8), horizon: new THREE.Color(0xaccbe6), fog: new THREE.Color(0xaccbe6), sea: new THREE.Color(0x3889bb),
           sun: new THREE.Color(0xfff3dd), sunI: 3.0, sunPos: V(260, 420, 320), hs: new THREE.Color(0xdff2ff), hg: new THREE.Color(0x2a5a63), hI: 1.0, env: 0.55, exp: 1.0 },
  night: { top: new THREE.Color(0x0b1430), horizon: new THREE.Color(0xd8875a), fog: new THREE.Color(0x3a2f45), sea: new THREE.Color(0x0f2a3a),
           sun: new THREE.Color(0xffb27a), sunI: 0.9, sunPos: V(-300, 120, 200), hs: new THREE.Color(0x6a6aa6), hg: new THREE.Color(0x1a1418), hI: 0.45, env: 0.16, exp: 1.05 },
};
const sailGlow = new THREE.Color(), tmpC = new THREE.Color(), bgCol = new THREE.Color();
const bgw = { cream: 0, dark: 0, sky: 1 };
function applyLook(n, time, m = n) {
  const a = looks.day, b = looks.night;
  skyU.top.value.lerpColors(a.top, b.top, n);
  skyU.horizon.value.lerpColors(a.horizon, b.horizon, n);
  seaMat.color.lerpColors(a.sea, b.sea, n);
  patchMat.color.copy(seaMat.color);
  sun.color.lerpColors(a.sun, b.sun, m);
  sun.intensity = THREE.MathUtils.lerp(a.sunI, b.sunI, m);
  sun.position.lerpVectors(a.sunPos, b.sunPos, m);
  hemi.color.lerpColors(a.hs, b.hs, m);
  hemi.groundColor.lerpColors(a.hg, b.hg, m);
  hemi.intensity = THREE.MathUtils.lerp(a.hI, b.hI, m);
  scene.environmentIntensity = THREE.MathUtils.lerp(a.env, b.env, m);
  renderer.toneMappingExposure = THREE.MathUtils.lerp(a.exp, b.exp, m);
  sailGlow.setHSL((time * 0.035) % 1, 0.75, 0.55);
  mats.sail.emissive.copy(sailGlow);
  mats.sail.emissiveIntensity = m * 0.85;
  mats.glass.emissive.setHex(0xffc27a);
  mats.glass.emissiveIntensity = m * 0.45;
  // background: blend of cream, dark and sky
  bgCol.copy(CREAM).multiplyScalar(bgw.cream).add(tmpC.copy(DARK).multiplyScalar(bgw.dark));
  const flat = bgw.cream + bgw.dark;
  if (flat > 0.001) bgCol.multiplyScalar(1 / flat);
  skyU.bg.value.copy(bgCol);
  skyU.fade.value = flat;
  tmpC.lerpColors(a.fog, b.fog, n);
  fogOut.color.copy(tmpC).lerp(bgCol, flat);
  // the haze starts far out, so the sea stays deep blue most of the way to the horizon; at 4500 m (the sea's edge is
  // 4600 m) it is all fog, the sky's horizon colour, so sea and sky meet without a seam
  fogOut.near = THREE.MathUtils.lerp(2400, 650, flat);
  fogOut.far = THREE.MathUtils.lerp(4500, 2300, flat);
  seaMat.opacity = 1 - flat;
  patchMat.opacity = flat;
  sea.visible = seaMat.opacity > 0.01;
  patch.visible = patchMat.opacity > 0.01;
  beach.visible = coast.visible = flat < 0.98;
  skyU.sunDir.value.lerpVectors(a.sunPos, b.sunPos, n).normalize();   // the sky's sun glow follows the sky, not the hotel's light
  if (seaMat.normalMap) seaMat.normalMap.offset.set(time * 0.0018, time * 0.0011);
  if (!skyEnv && flat < 0.02 && n < 0.02) {   // bake the daytime sky into an environment map once, for reflections
    const envScene = new THREE.Scene(), m = sky.material.clone();
    m.uniforms.fade.value = 0;
    envScene.add(new THREE.Mesh(sky.geometry, m));
    skyEnv = pmrem.fromScene(envScene, 0, 1, 12000).texture;
  }
  if (skyEnv && curSpace === 'out') scene.environment = skyEnv;
  stage.style.background = flat > 0.5 ? `#${bgCol.getHexString()}` : '#aecbe4';
  if (cyber) {   // Cyber mode: a flat deep-sea-blue backdrop and fog (the Cyber ocean, in js/cyber.js)
    skyU.bg.value.copy(CYBER_OUT_BG); skyU.fade.value = 1;
    fogOut.color.copy(CYBER_OUT_BG); fogOut.near = 600; fogOut.far = 3000;
    stage.style.background = `#${CYBER_OUT_BG.getHexString()}`;
  }
}

let appliedFocusKey = '';
function applyFocus(list, xray = false) {
  const key = list ? list.join('|') + (xray ? '|xray' : '') : '';
  if (key === appliedFocusKey) return;
  appliedFocusKey = key;
  const keep = list ? new Set(list.map(get)) : null;
  for (const m of allMeshes) {
    const comp = componentOf(m);
    const solid = cyber && m.userData.cyberMat ? m.userData.cyberMat : m.userData.baseMat;
    m.material = !keep || keep.has(comp) ? solid : xray ? xrayMat : ghostMat;
    m.castShadow = !isGhost(m.material);
    // in x-ray, faded instanced props (armour units, palms, loungers...) and the island's thin top layers are hidden:
    // stacked faint copies add up to a haze. The island's body (deck and sloping revetment) stays as a faint outline.
    const hide = m.material === xrayMat && (m.isInstancedMesh || (comp === islandGroup && m.name !== 'IslandDeck' && m.name !== 'IslandRevetment'));
    if (hide) { m.visible = false; m.userData.xrayHidden = true; } else if (m.userData.xrayHidden) { m.visible = true; m.userData.xrayHidden = false; }
  }
}
