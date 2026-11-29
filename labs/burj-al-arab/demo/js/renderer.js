"use strict";

const stage = $("stage");

let renderer;

try {
  renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true
  });
} catch (err) {
  stage.innerHTML = `<p style="position:absolute;inset:auto 16px 40% 16px;text-align:center;font-family:var(--mono);color:#5f6368">${tr("This browser could not start WebGL, so the 3D scenes cannot be shown. The story text still works.")}</p>`;
  throw err;
}

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

renderer.shadowMap.enabled = true;

renderer.shadowMap.type = THREE.PCFSoftShadowMap;

renderer.toneMapping = THREE.ACESFilmicToneMapping;

renderer.outputColorSpace = THREE.SRGBColorSpace;

stage.appendChild(renderer.domElement);

const cssRenderer = new CSS3DRenderer;

cssRenderer.domElement.style.cssText = "position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden;direction:ltr;";

renderer.domElement.style.position = "relative";

renderer.domElement.style.zIndex = "1";

stage.insertBefore(cssRenderer.domElement, renderer.domElement);

const cssScene = new THREE.Scene;

const scene = new THREE.Scene;

const pmrem = new THREE.PMREMGenerator(renderer);

const roomEnv = pmrem.fromScene(new RoomEnvironment, .04).texture;

let skyEnv = null;

scene.environment = roomEnv;

const camera = new THREE.PerspectiveCamera(36, 1, 1, 9e3);

camera.position.set(400, 230, 500);

const shared = {
  time: {
    value: 0
  },
  cyberOn: {
    value: 0
  }
};

const CREAM = new THREE.Color(16643820), DARK = new THREE.Color(2105636);

let cyber = false;

const CYBER_BG = new THREE.Color(132621);

const CYBER_OUT_BG = new THREE.Color(399916);