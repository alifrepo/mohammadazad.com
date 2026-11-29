"use strict";

let centers = [], storyTop = 0, storyBottom = 0;

function measure() {
  const phone = window.innerWidth <= 760, H = window.innerHeight;
  centers = sections.map((s => {
    const r = s.querySelector(".ab-copy").getBoundingClientRect();
    const top = window.scrollY + r.top;
    if (s.classList.contains("ab-layout-center")) return top + H * .37;
    return phone ? top - H * .02 : top + r.height / 2;
  }));
  const a = sections[0].getBoundingClientRect(), b = sections[sections.length - 1].getBoundingClientRect();
  storyTop = window.scrollY + a.top;
  storyBottom = window.scrollY + b.bottom;
}

new ResizeObserver(measure).observe(document.body);

window.addEventListener("load", measure);

measure();

function goTo(i, smoothScroll = !reduceMotion) {
  measure();
  window.scrollTo({
    top: Math.max(0, centers[i] - window.innerHeight / 2),
    behavior: smoothScroll ? "smooth" : "auto"
  });
}

function storyState() {
  const mid = window.scrollY + window.innerHeight / 2;
  let i = 0;
  while (i < centers.length - 1 && mid >= centers[i + 1]) i++;
  let t = 0;
  if (i < centers.length - 1 && mid > centers[i]) t = (mid - centers[i]) / (centers[i + 1] - centers[i]);
  const e = smooth((t - .25) / .5);
  return {
    i: i,
    e: e,
    t: t,
    active: e < .5 ? i : i + 1
  };
}

const pose = {
  target: new THREE.Vector3,
  dir: new THREE.Vector3,
  dist: 0
};

function distFor(i) {
  const id = order[i], c = chapters[id], fit = FIT[id];
  if (!fit) return poses[i].dist;
  const tv = Math.tan(18 * D2R), phone = W <= 760;
  let fv = tv, fh = tv * (W / H);
  if (c.layout === "left") {
    if (phone) fv *= .5; else fh *= .55;
  } else fv *= .72;
  return fit / Math.sin(Math.atan(Math.min(fv, fh))) * 1.05;
}

function blendPose(a, b, e, distScale = 1) {
  const A = poses[a], B = poses[b];
  pose.target.lerpVectors(A.target, B.target, e);
  pose.dir.lerpVectors(A.dir, B.dir, e).normalize();
  pose.dist = Math.exp(THREE.MathUtils.lerp(Math.log(distFor(a)), Math.log(distFor(b)), e)) * distScale;
  return pose;
}

const chapterWeight = (idx, s) => (s.i === idx ? 1 - s.e : 0) + (s.i + 1 === idx ? s.e : 0);

const _zp = new THREE.Vector3, _zt = new THREE.Vector3, _pa = new THREE.Vector3, _pb = new THREE.Vector3;

function zoomPose(a, b, e) {
  const A = poses[a], B = poses[b], D = B.target;
  const dA = distFor(a), dB = distFor(b);
  _pa.copy(A.target).addScaledVector(A.dir, dA);
  _pb.copy(B.target).addScaledVector(B.dir, dB);
  const k = Math.exp(Math.log(dB / dA) * e);
  _zp.copy(_pa).sub(D).multiplyScalar(k).add(D);
  _zt.copy(A.target).sub(D).multiplyScalar(k).add(D);
  const w = e * e * (3 - 2 * e);
  _zp.lerp(_pb, w);
  _zt.lerp(D, w);
  pose.target.copy(_zt);
  pose.dist = _zp.distanceTo(_zt);
  pose.dir.copy(_zp).sub(_zt).normalize();
  return pose;
}

const _wa = new THREE.Vector3, _wb = new THREE.Vector3;

function walkPose(a, b, e) {
  const A = poses[a], B = poses[b];
  _wa.copy(A.target).addScaledVector(A.dir, distFor(a));
  _wb.copy(B.target).addScaledVector(B.dir, distFor(b));
  _wa.lerp(_wb, e);
  pose.target.lerpVectors(A.target, B.target, chapters[order[b]].walk === "lead" ? 1 - (1 - e) ** 2 : e * e);
  pose.dir.copy(_wa).sub(pose.target);
  pose.dist = pose.dir.length();
  pose.dir.normalize();
  return pose;
}

const _tp = new THREE.Vector3;

function turnPose(a, b, e) {
  const A = poses[a], B = poses[b], dA = distFor(a), dB = distFor(b);
  _pa.copy(A.target).addScaledVector(A.dir, dA);
  _pb.copy(B.target).addScaledVector(B.dir, dB);
  _tp.lerpVectors(_pa, _pb, e);
  const ya = Math.atan2(-A.dir.x, -A.dir.z), yb = Math.atan2(-B.dir.x, -B.dir.z);
  let dy = yb - ya;
  while (dy > Math.PI) dy -= TAU;
  while (dy < -Math.PI) dy += TAU;
  const yaw = ya + dy * e, pitch = THREE.MathUtils.lerp(Math.asin(-A.dir.y), Math.asin(-B.dir.y), e);
  pose.dist = Math.exp(THREE.MathUtils.lerp(Math.log(dA), Math.log(dB), e));
  pose.dir.set(-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
  pose.target.copy(_tp).addScaledVector(pose.dir, -pose.dist);
  return pose;
}

function storyFrame(s) {
  const a = s.i, b = Math.min(s.i + 1, order.length - 1);
  const sa = spaceOf(a), sb = spaceOf(b);
  if (sa === sb && a !== b && chapters[order[b]].turn) return {
    space: sa,
    pose: turnPose(a, b, s.e),
    veil: 0
  };
  if (sa === sb && a !== b && chapters[order[b]].zoomIn) return {
    space: sa,
    pose: zoomPose(a, b, s.e),
    veil: 0
  };
  if (sa === sb && a !== b && chapters[order[b]].walk) return {
    space: sa,
    pose: walkPose(a, b, s.e),
    veil: 0
  };
  if (sa === sb) return {
    space: sa,
    pose: blendPose(a, b, s.e),
    veil: 0
  };
  const veil = clamp01(1 - Math.abs(s.e - .5) * 4);
  if (s.e < .5) return {
    space: sa,
    pose: blendPose(a, a, 0, 1 - .55 * smooth(s.e * 2)),
    veil: veil
  };
  return {
    space: sb,
    pose: blendPose(b, b, 0, 1 + .35 * smooth((1 - s.e) * 2)),
    veil: veil
  };
}