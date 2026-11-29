"use strict";

const looks = {
  day: {
    top: new THREE.Color(2449592),
    horizon: new THREE.Color(11324390),
    fog: new THREE.Color(11324390),
    sea: new THREE.Color(3705275),
    sun: new THREE.Color(16774109),
    sunI: 3,
    sunPos: V(260, 420, 320),
    hs: new THREE.Color(14676735),
    hg: new THREE.Color(2775651),
    hI: 1,
    env: .55,
    exp: 1
  },
  night: {
    top: new THREE.Color(726064),
    horizon: new THREE.Color(14190426),
    fog: new THREE.Color(3813189),
    sea: new THREE.Color(993850),
    sun: new THREE.Color(16757370),
    sunI: .9,
    sunPos: V(-300, 120, 200),
    hs: new THREE.Color(6974118),
    hg: new THREE.Color(1709080),
    hI: .45,
    env: .16,
    exp: 1.05
  }
};

const sailGlow = new THREE.Color, tmpC = new THREE.Color, bgCol = new THREE.Color;

const bgw = {
  cream: 0,
  dark: 0,
  sky: 1
};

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
  sailGlow.setHSL(time * .035 % 1, .75, .55);
  mats.sail.emissive.copy(sailGlow);
  mats.sail.emissiveIntensity = m * .85;
  mats.glass.emissive.setHex(16761466);
  mats.glass.emissiveIntensity = m * .45;
  bgCol.copy(CREAM).multiplyScalar(bgw.cream).add(tmpC.copy(DARK).multiplyScalar(bgw.dark));
  const flat = bgw.cream + bgw.dark;
  if (flat > .001) bgCol.multiplyScalar(1 / flat);
  skyU.bg.value.copy(bgCol);
  skyU.fade.value = flat;
  tmpC.lerpColors(a.fog, b.fog, n);
  fogOut.color.copy(tmpC).lerp(bgCol, flat);
  fogOut.near = THREE.MathUtils.lerp(2400, 650, flat);
  fogOut.far = THREE.MathUtils.lerp(4500, 2300, flat);
  seaMat.opacity = 1 - flat;
  patchMat.opacity = flat;
  sea.visible = seaMat.opacity > .01;
  patch.visible = patchMat.opacity > .01;
  beach.visible = coast.visible = flat < .98;
  skyU.sunDir.value.lerpVectors(a.sunPos, b.sunPos, n).normalize();
  if (seaMat.normalMap) seaMat.normalMap.offset.set(time * .0018, time * .0011);
  if (!skyEnv && flat < .02 && n < .02) {
    const envScene = new THREE.Scene, m = sky.material.clone();
    m.uniforms.fade.value = 0;
    envScene.add(new THREE.Mesh(sky.geometry, m));
    skyEnv = pmrem.fromScene(envScene, 0, 1, 12e3).texture;
  }
  if (skyEnv && curSpace === "out") scene.environment = skyEnv;
  stage.style.background = flat > .5 ? `#${bgCol.getHexString()}` : "#aecbe4";
  if (cyber) {
    skyU.bg.value.copy(CYBER_OUT_BG);
    skyU.fade.value = 1;
    fogOut.color.copy(CYBER_OUT_BG);
    fogOut.near = 600;
    fogOut.far = 3e3;
    stage.style.background = `#${CYBER_OUT_BG.getHexString()}`;
  }
}

let appliedFocusKey = "";

function applyFocus(list, xray = false) {
  const key = list ? list.join("|") + (xray ? "|xray" : "") : "";
  if (key === appliedFocusKey) return;
  appliedFocusKey = key;
  const keep = list ? new Set(list.map(get)) : null;
  for (const m of allMeshes) {
    const comp = componentOf(m);
    const solid = cyber && m.userData.cyberMat ? m.userData.cyberMat : m.userData.baseMat;
    m.material = !keep || keep.has(comp) ? solid : xray ? xrayMat : ghostMat;
    m.castShadow = !isGhost(m.material);
    const hide = m.material === xrayMat && (m.isInstancedMesh || comp === islandGroup && m.name !== "IslandDeck" && m.name !== "IslandRevetment");
    if (hide) {
      m.visible = false;
      m.userData.xrayHidden = true;
    } else if (m.userData.xrayHidden) {
      m.visible = true;
      m.userData.xrayHidden = false;
    }
  }
}