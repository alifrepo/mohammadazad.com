// Resizing, frame set-up, the majlis TV page and per-space animation.
'use strict';

// ================================================================ resize
const view = { x: 0, y: 0 };
let W = 1, H = 1;
function resize() {
  W = stage.clientWidth; H = stage.clientHeight;
  renderer.setSize(W, H, false);
  cssRenderer.setSize(W, H);
  camera.aspect = W / H;
  camera.updateProjectionMatrix();
  annotSvg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  measure();
}
new ResizeObserver(resize).observe(stage);
resize();

// ================================================================ loop
const clock = new THREE.Clock();
const curTarget = new THREE.Vector3().copy(poses[0].target);
camera.position.copy(poses[0].target).addScaledVector(poses[0].dir, poses[0].dist);
for (const name of ['atrium', 'mahara', 'suite', 'out', 'globe']) { setSpace(name); try { renderer.compile(scene, camera); } catch {} }
let night = 0, modelNight = 0, pileW = 0, lastActive = -1, first = true;
const proj = new THREE.Vector3();
const veilEl = $('veil');
const UP = V(0, 1, 0);
const clouds = globe.getObjectByName('Clouds');
const outline = globe.getObjectByName('UAEOutline');
const dubaiLine = globe.getObjectByName('DubaiOutline');
const toScreen = (p) => { proj.copy(p).project(camera); return { x: ((proj.x + 1) / 2) * W, y: ((1 - proj.y) / 2) * H, ok: proj.z < 1 }; };

// the majlis TV's live page: an iframe in the CSS 3D layer, matched to the screen-hole mesh. Loaded the first time the
// Royal Suite is shown, rendered only while it is (hidden elsewhere, so it never shows through anything else).
function renderTV() {
  const on = curSpace === 'suite' && suiteTV.hole;
  cssRenderer.domElement.style.display = on ? '' : 'none';
  if (!on) return;
  if (!suiteTV.page) {
    const PX_W = 1600, PX_H = 900;   // the page is laid out at this size (a desktop layout), then scaled to the screen
    const frame = document.createElement('iframe');
    frame.src = TV_URL;
    frame.title = tr('Live website on the majlis TV');
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin');
    frame.setAttribute('aria-hidden', 'true');
    frame.tabIndex = -1;
    frame.style.cssText = `width:${PX_W}px;height:${PX_H}px;border:0;background:#000;pointer-events:none;`;
    suiteTV.page = new CSS3DObject(frame);
    suiteTV.hole.updateWorldMatrix(true, false);
    suiteTV.hole.matrixWorld.decompose(suiteTV.page.position, suiteTV.page.quaternion, new THREE.Vector3());
    suiteTV.page.scale.setScalar(suiteTV.width / PX_W);
    cssScene.add(suiteTV.page);
  }
  cssRenderer.render(cssScene, camera);
}

function animateSpace(time) {
  if (curSpace === 'atrium') { atriumAnim.fountain(time); atriumAnim.fish(time); }
  else if (curSpace === 'mahara') { maharaAnim.fish(time); maharaAnim.bubbles(time); }
  else if (curSpace === 'suite') suiteAnim.bed(time);
  else if (curSpace === 'out') {
    if (wildlife.visible) wild.update(reduceMotion ? 0 : time);
    shoreAnim.update(reduceMotion ? 0 : time);
  }
  else if (curSpace === 'globe') { if (!reduceMotion) clouds.rotation.y = time * 0.006; starfield.update(time); }
}
