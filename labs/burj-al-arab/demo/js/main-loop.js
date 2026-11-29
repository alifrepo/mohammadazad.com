"use strict";

let bootFrames = 0;

let storyShown = null;

renderer.setAnimationLoop((() => {
  if (bootFrames < 3 && ++bootFrames === 3) window.bootDone?.();
  const dt = Math.min(clock.getDelta(), .1);
  const time = clock.elapsedTime;
  shared.time.value = time;
  const sy = window.scrollY;
  const covered = !exploring && (sy + H < storyTop - 2 || sy > storyBottom + 2);
  const hudOn = exploring || sy + H * .5 >= storyTop && sy + H * .5 <= storyBottom;
  if (storyShown !== hudOn) document.body.classList.toggle("ab-story-on", storyShown = hudOn);
  if (covered) {
    labelsEl.style.visibility = annotSvg.style.visibility = pinsEl.style.visibility = "hidden";
    return;
  }
  labelsEl.style.visibility = annotSvg.style.visibility = pinsEl.style.visibility = "visible";
  let snap = first || reduceMotion;
  first = false;
  const s = storyState();
  for (const d of swingDoors) {
    const di = order.indexOf(d.stop);
    const goal = exploring || s.i > di ? 1 : s.i < di ? 0 : smooth((s.t - .04) / .3);
    d.f = snap ? goal : d.f + (goal - d.f) * (1 - Math.exp(-dt * 6));
    d.door.userData.setOpen(d.f);
  }
  let leftW = 0, centreW = 0;
  order.forEach(((id, idx) => {
    const c = chapters[id], w = chapterWeight(idx, s);
    if (c.layout === "left") leftW += w; else if (!c.space) centreW += w;
  }));
  const phone = W <= 760;
  const ef = exploring ? exploreFrame() : null;
  const tx = exploring ? ef.tx : phone ? 0 : -Math.min(260, W * .2) * leftW * (isRTL() ? -1 : 1);
  const ty = exploring ? ef.ty : (phone ? H * .2 * leftW : 0) - H * .12 * centreW;
  const kv = snap ? 1 : 1 - Math.exp(-dt * 3.2);
  view.x += (tx - view.x) * kv;
  view.y += (ty - view.y) * kv;
  camera.setViewOffset(W, H, view.x, view.y, W, H);
  if (exploring) {
    veilEl.style.opacity = "0";
    if (flyGoal) {
      const f = 1 - Math.exp(-dt * 4);
      camera.position.lerp(flyGoal.pos, f);
      controls.target.lerp(flyGoal.target, f);
      if (camera.position.distanceTo(flyGoal.pos) < .5) flyGoal = null;
    }
    controls.update(dt);
    if (curSpace === "out") mats.sail.emissiveIntensity = 0;
  } else {
    const f = storyFrame(s);
    const lastIdx = order.length - 1, setIdx = order.indexOf("setting");
    heli.on = setIdx >= 0 && (s.i === setIdx || s.i === setIdx - 1) && !exploring;
    if (heli.on) {
      const ih = window.innerHeight, restY = centers[setIdx] - ih / 2;
      const endY = window.scrollY + sections[setIdx].getBoundingClientRect().bottom - ih;
      const a = (window.scrollY - restY) / Math.max(1, endY - restY);
      const HELI_START = -.25, HELI_DOWN = .45;
      heli.goal = clamp01((a - HELI_START) / (HELI_DOWN - HELI_START));
      if (s.i === lastIdx && setIdx === lastIdx) {
        const q = smooth(a / HELI_DOWN);
        if (q > 0) {
          f.pose.target.lerp(HELI_LAND_VIEW.target, q);
          f.pose.dir.lerp(HELI_LAND_VIEW.dir, q).normalize();
          f.pose.dist = Math.exp(THREE.MathUtils.lerp(Math.log(f.pose.dist), Math.log(HELI_LAND_VIEW.dist), q));
        }
      }
    }
    if (setSpace(f.space)) snap = true;
    veilEl.style.opacity = String(f.veil);
    const veilCol = chapters[order[Math.min(s.i + 1, order.length - 1)]].veilColor;
    veilEl.style.background = f.veil > 0 && veilCol ? cyber ? `#${CYBER_OUT_BG.getHexString()}` : veilCol : "";
    const k = snap ? 1 : 1 - Math.exp(-dt * 3.2);
    let driftW = 0;
    order.forEach(((id, idx) => {
      if (chapters[id].drift || id === "overview") driftW += chapterWeight(idx, s);
    }));
    const drift = reduceMotion ? 0 : driftW * Math.sin(time * .12) * (curSpace === "globe" ? .1 : .4);
    const dir = f.pose.dir.clone().applyAxisAngle(UP, drift);
    curTarget.lerp(f.pose.target, k);
    camera.position.lerp(f.pose.target.clone().addScaledVector(dir, f.pose.dist), k);
    camera.lookAt(curTarget);
    if (curSpace === "out") {
      let n = 0, nm = 0, wc = 0, wd = 0, ws = 0;
      order.forEach(((id, idx) => {
        const w = chapterWeight(idx, s), c = chapters[id];
        if (!w || c.space && c.space !== "out") return;
        n += w * (c.night || 0);
        nm += w * (c.dayModel ? 0 : c.night || 0);
        if (c.bg === "cream") wc += w; else if (c.bg === "dark") wd += w; else ws += w;
      }));
      const tot = wc + wd + ws || 1;
      bgw.cream += (wc / tot - bgw.cream) * k;
      bgw.dark += (wd / tot - bgw.dark) * k;
      bgw.sky += (ws / tot - bgw.sky) * k;
      night += (n / tot - night) * k;
      modelNight += (nm / tot - modelNight) * k;
      applyLook(night, time, modelNight);
      let pw = 0;
      order.forEach(((id, idx) => {
        if (chapters[id].piles) pw += chapterWeight(idx, s);
      }));
      pileW += (pw - pileW) * k;
      if (pileW < .005) pileW = 0;
      foundation.visible = pileW > 0;
      wildlife.visible = pileW === 0;
      heli.group.visible = !!heli.on;
      if (heli.on) {
        heli.h = snap ? heli.goal : heli.h + (heli.goal - heli.h) * (1 - Math.exp(-dt * 3));
        if (Math.abs(heli.h - heli.goal) < 5e-4) heli.h = heli.goal;
        heli.update(heli.h, time, reduceMotion ? 0 : dt);
      }
      seabed.visible = pileW > 0 && camera.position.y > .5;
      foundation.scale.y = Math.max(pileW, .001);
      if (pileW > 0) {
        seaMat.opacity *= 1 - .92 * pileW;
        patchMat.opacity *= 1 - .92 * pileW;
      }
      seaMat.depthWrite = pileW === 0;
    } else if (curSpace === "globe") {
      stage.style.background = cyber ? "#02060d" : "#202124";
      let ow = 0;
      order.forEach(((id, idx) => {
        if (chapters[id].outline) ow += chapterWeight(idx, s);
      }));
      outline.material.opacity = ow;
      let dw = 0;
      order.forEach(((id, idx) => {
        if (chapters[id].dubaiOutline) dw += chapterWeight(idx, s);
      }));
      dubaiLine.material.opacity = dw;
    }
    if (s.active !== lastActive) {
      lastActive = s.active;
      const ch = chapters[order[s.active]];
      applyFocus(ch.space ? null : ch.focus || null, !!ch.xray);
      closePin();
    }
    pins.forEach((pin => {
      pin.live = pin.chapter === s.active && pin.space === curSpace && (s.e < .12 || s.e > .88);
    }));
  }
  animateSpace(time);
  if (cyber) cyberFrame();
  renderer.render(scene, camera);
  renderTV();
  updateHUD(dt, exploring ? null : storyState());
  for (const L of labelDefs) {
    let w = 0;
    if (!exploring && curSpace === "globe") order.forEach(((id, idx) => {
      const c = chapters[id];
      if (c.labels && c.labels.includes(L.key || L.text)) w += chapterWeight(idx, s);
    }));
    const normal = L.pos.clone().normalize(), toCam = camera.position.clone().sub(L.pos).normalize();
    const facing = normal.dot(toCam) > .15;
    const sp = toScreen(L.pos);
    const vis = w > .05 && facing && sp.ok;
    L.el.style.opacity = vis ? String(Math.min(1, w)) : "0";
    if (vis) L.el.style.transform = L.cls === "ab-poi" ? `translate(${sp.x - 8}px, ${sp.y}px) translate(0, -50%)` : `translate(${sp.x}px, ${sp.y}px) translate(-50%, -50%)`;
  }
  for (const A of annots) {
    const w = exploring || A.space !== curSpace ? 0 : chapterWeight(A.ci, s);
    const draw = smooth((w - .35) / .6);
    A.g.style.opacity = draw > .001 ? String(1 - (parseFloat(veilEl.style.opacity) || 0)) : "0";
    if (draw <= .001) continue;
    A.a.paths.forEach(((pts, j) => {
      let d = "";
      for (const p of pts) {
        const q = toScreen(p);
        d += `${d ? "L" : "M"}${q.x.toFixed(1)},${q.y.toFixed(1)}`;
      }
      A.paths[j].setAttribute("d", d);
      A.paths[j].setAttribute("stroke-dashoffset", String(1 - draw));
    }));
    [ [ A.t1, A.a.label ], [ A.t2, A.a.label2 ] ].forEach((([t, lab]) => {
      if (!t) return;
      const q = toScreen(lab.at);
      t.setAttribute("x", q.x.toFixed(1));
      t.setAttribute("y", q.y.toFixed(1));
      t.style.opacity = String(draw);
    }));
  }
  for (const pin of pins) {
    const show = exploring ? pin.space === curSpace && !pin.data.storyOnly : pin.live;
    const q = show ? toScreen(pin.pos) : null;
    const visible = show && q.ok && q.x > -20 && q.x < W + 20 && q.y > -20 && q.y < H + 20;
    pin.el.dataset.off = String(!visible);
    if (visible) pin.el.style.transform = `translate(${q.x}px, ${q.y}px)`;
  }
  if (openPinEl && openPinEl.dataset.off === "true") closePin();
  placeCard();
}));