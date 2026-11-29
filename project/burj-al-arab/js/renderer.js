// The WebGL renderer, the CSS 3D layer for the majlis TV, the scene, camera and shared uniforms.
'use strict';

// --------------------------------------------------------------------------------------------
// 3D SET-UP: one renderer and one scene. Everything 3D is grouped into "spaces" (globe, outside,
// atrium, Al Mahara, Royal Suite) and only the current space is visible.
// --------------------------------------------------------------------------------------------
// ================================================================ renderer
const stage = $('stage');
let renderer;
try {
  // alpha: the canvas stays opaque everywhere (every space draws a background), except where a "screen hole" mesh
  // writes transparent pixels so the live web page behind the canvas shows through (the Royal Suite TV, cssRenderer)
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
} catch (err) {
  stage.innerHTML = `<p style="position:absolute;inset:auto 16px 40% 16px;text-align:center;font-family:var(--mono);color:#5f6368">${tr('This browser could not start WebGL, so the 3D scenes cannot be shown. The story text still works.')}</p>`;
  throw err;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
stage.appendChild(renderer.domElement);
// a CSS 3D layer behind the canvas for live web pages placed in the 3D scene (the majlis TV). It uses the same
// camera; the canvas sits on top and lets it show only through a screen-hole mesh, so furniture in front still hides
// it. Not interactive (pointer-events: none), so scrolling the story is never captured by the page.
const cssRenderer = new CSS3DRenderer();
// (always left to right: its 3D-placed elements are positioned from the left edge, and on the right-to-left Arabic
// page they would start from the right and miss the screen)
cssRenderer.domElement.style.cssText = 'position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden;direction:ltr;';
renderer.domElement.style.position = 'relative';
renderer.domElement.style.zIndex = '1';
stage.insertBefore(cssRenderer.domElement, renderer.domElement);
const cssScene = new THREE.Scene();

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
const roomEnv = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; // reflections for interiors / globe
let skyEnv = null;                                                         // reflections of the real sky outside (built on first use)
scene.environment = roomEnv;
const camera = new THREE.PerspectiveCamera(36, 1, 1, 9000);
camera.position.set(400, 230, 500);
const shared = { time: { value: 0 }, cyberOn: { value: 0 } };   // cyberOn: 1 in Cyber mode, for shaders that switch look
const CREAM = new THREE.Color(0xfdf6ec), DARK = new THREE.Color(0x202124);
let cyber = false;                               // true while Cyber mode is on (see CYBER MODE below)
const CYBER_BG = new THREE.Color(0x02060d);      // Cyber mode background colour for every 3D space
const CYBER_OUT_BG = new THREE.Color(0x061a2c);  // ... except outside, where the Cyber ocean's deep sea blue fills the sky and fog
