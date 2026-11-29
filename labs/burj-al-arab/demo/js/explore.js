"use strict";

const controls = new OrbitControls(camera, renderer.domElement);

controls.enabled = false;

controls.enableDamping = true;

let exploring = false, flyGoal = null;

const highlight = new THREE.Box3Helper(new THREE.Box3, new THREE.Color(15690286));

highlight.visible = false;

scene.add(highlight);

const overviewPose = {
  target: V(0, 145, 10),
  dir: V(.75, .25, .6).normalize(),
  dist: 620
};

const parts = [ [ "Whole hotel", null ], [ "Island", "Island" ], [ "Mast", "MainSpine" ], [ "Frame", "Exoskeleton" ], [ "Sail", "FabricSail" ], [ "Glass", "GlassCore" ], [ "Helipad", "Helipad" ], [ "Al Muntaha", "SkyviewRestaurant" ] ];

const rooms = [ [ "Atrium", "atrium" ], [ "Al Mahara", "mahara" ], [ "Royal Suite", "royal" ] ];

const chipEls = [];

const chipsEl = $("chips");

chipsEl.insertAdjacentHTML("beforeend", `<span class="ab-group-label">${tr("Outside")}</span>`);

parts.forEach((([label, name]) => {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "ab-chip al-cursor-pointer py-2 al-px-12";
  b.textContent = tr(label);
  b.dataset.key = `part:${name}`;
  b.addEventListener("click", (() => selectPart(name ? get(name) : null)));
  chipsEl.appendChild(b);
  chipEls.push(b);
}));

chipsEl.insertAdjacentHTML("beforeend", `<span class="ab-group-label">${tr("Inside")}</span>`);

rooms.forEach((([label, id]) => {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "ab-chip al-cursor-pointer py-2 al-px-12";
  b.textContent = tr(label);
  b.dataset.key = `room:${id}`;
  b.addEventListener("click", (() => enterRoom(id)));
  chipsEl.appendChild(b);
  chipEls.push(b);
}));

const pressChip = key => chipEls.forEach((b => b.setAttribute("aria-pressed", String(b.dataset.key === key))));

function outsideLimits() {
  controls.minDistance = 30;
  controls.maxDistance = 1800;
  controls.maxPolarAngle = Math.PI * .495;
  controls.minPolarAngle = 0;
}

function snapCamera(target, dir, dist) {
  controls.target.copy(target);
  camera.position.copy(target).addScaledVector(dir, dist);
  flyGoal = null;
}

function goOutside() {
  setSpace("out");
  outsideLimits();
  bgw.cream = 0;
  bgw.dark = 0;
  bgw.sky = 1;
  applyLook(0, clock.elapsedTime);
  foundation.visible = seabed.visible = false;
  pileW = 0;
  seaMat.depthWrite = true;
  applyFocus(null);
}

const exploreUiEl = document.querySelector(".ab-explore-ui");

function exploreFrame() {
  const r = exploreUiEl.getBoundingClientRect();
  if (W <= 760) {
    const top = Math.min(Math.max(r.bottom, 0), H * .5);
    return {
      tx: 0,
      ty: -top / 2,
      w: W,
      h: H - top
    };
  }
  if (isRTL()) {
    const left = Math.max(Math.min(r.left, W), W * .45);
    return {
      tx: (W - left) / 2,
      ty: 0,
      w: left,
      h: H
    };
  }
  const right = Math.min(Math.max(r.right, 0), W * .55);
  return {
    tx: -right / 2,
    ty: 0,
    w: W - right,
    h: H
  };
}

function selectPart(obj) {
  pressChip(`part:${obj ? obj.name : null}`);
  if (curSpace !== "out") {
    goOutside();
    snapCamera(overviewPose.target, overviewPose.dir, overviewPose.dist);
  }
  if (obj) {
    highlight.box.setFromObject(obj);
    highlight.visible = true;
  } else highlight.visible = false;
  const sphere = (new THREE.Box3).setFromObject(obj || tower).getBoundingSphere(new THREE.Sphere);
  const dir = camera.position.clone().sub(controls.target).normalize();
  const fr = exploreFrame(), tv = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const half = Math.atan(Math.min(tv * fr.w / H, tv * fr.h / H));
  const dist = Math.max(sphere.radius / Math.sin(half) * 1.05, 45);
  flyGoal = {
    pos: sphere.center.clone().addScaledVector(dir, dist),
    target: sphere.center.clone()
  };
  if (reduceMotion) {
    camera.position.copy(flyGoal.pos);
    controls.target.copy(flyGoal.target);
    flyGoal = null;
  }
}

function enterRoom(id) {
  pressChip(`room:${id}`);
  const idx = order.indexOf(id);
  setSpace(spaceOf(idx));
  const p = poses[idx];
  controls.minDistance = 1;
  controls.maxDistance = id === "atrium" ? 140 : p.dist * 1.15;
  controls.minPolarAngle = 0;
  controls.maxPolarAngle = Math.PI * .98;
  snapCamera(p.target, p.dir, p.dist);
}

function enterExplore() {
  stopTour();
  closePin();
  exploring = true;
  document.body.classList.add("ab-exploring");
  document.documentElement.style.overflow = "hidden";
  veilEl.style.opacity = "0";
  controls.enabled = true;
  const room = curSpace && ![ "out", "globe" ].includes(curSpace) ? order.find((id => chapters[id].space === curSpace)) : null;
  if (room) enterRoom(room); else {
    goOutside();
    snapCamera(overviewPose.target, overviewPose.dir, overviewPose.dist);
    selectPart(null);
  }
}

function exitExplore() {
  exploring = false;
  flyGoal = null;
  controls.enabled = false;
  highlight.visible = false;
  closePin();
  document.body.classList.remove("ab-exploring");
  document.documentElement.style.overflow = "";
  curTarget.copy(controls.target);
  lastActive = -1;
  appliedFocusKey = "?";
}

$("enterExplore").addEventListener("click", enterExplore);

$("enterExplore2").addEventListener("click", enterExplore);

$("exitExplore").addEventListener("click", exitExplore);

const raycaster = new THREE.Raycaster;

const ndc = new THREE.Vector2;

let down = null;

renderer.domElement.addEventListener("pointerdown", (e => {
  down = {
    x: e.clientX,
    y: e.clientY
  };
}));

renderer.domElement.addEventListener("pointerup", (e => {
  if (!exploring || curSpace !== "out" || !down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return;
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const hit = raycaster.intersectObject(model, true).find((h => h.object.name !== "Beach"));
  selectPart(hit ? componentOf(hit.object) : null);
}));

controls.addEventListener("start", (() => {
  flyGoal = null;
}));