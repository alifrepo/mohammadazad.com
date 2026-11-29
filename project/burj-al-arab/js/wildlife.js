// Gulls and dolphins off the island, seen when the tour leaves the suite window.
'use strict';

// ---- wildlife off the island, seen as the tour comes out of the suite window (gulfView) and flies off: flocks of
// gulls circling in front of the left wing, and a pod of bottlenose dolphins leaping out over the Gulf with
// splashes. Positions are laid out from the window view (forward F, right R); animated in animateSpace.
// CUSTOMISE: GULL_FLOCKS [forward m, right m, up m, circle radius m, birds, turn speed rad/s] and DOLPHINS
// [forward m, lane m (right), speed m/s, distance between jumps m, jump height m, spins]
// where the tour comes out of the suite window: beside the left wing (side -1), 53 m up the tower (60 m above the
// sea, low enough for the dolphins to read), 30 m along the wall, 18 m out from the glass; used by `gulfView` too
const GULF_EXIT = [-1, 53, 30, 18];
const wildlife = new THREE.Group();
wildlife.name = 'Wildlife';
const wild = {};
{
  const P0 = surf(...GULF_EXIT), F = V(-0.7, 0, -0.7).normalize(), R = V(0.7, 0, -0.7).normalize(), UPV = V(0, 1, 0);
  const at = (f, r, u) => P0.clone().addScaledVector(F, f).addScaledVector(R, r).addScaledVector(UPV, u);
  const mixed = (list) => mergeGeometries(list);
  // gull: white body and head, yellow beak, grey wings with black tips; forward is +z, wings hinge at x = ±0.05
  const gullBody = paint(mixed([
    new THREE.SphereGeometry(1, 10, 8).scale(0.085, 0.08, 0.26),
    new THREE.SphereGeometry(0.06, 8, 6).translate(0, 0.045, 0.24),
    new THREE.ConeGeometry(0.018, 0.09, 6).rotateX(Math.PI / 2).translate(0, 0.035, 0.33),
    new THREE.ConeGeometry(0.075, 0.18, 4).rotateX(-Math.PI / 2).scale(1, 0.25, 1).translate(0, 0.01, -0.3),
  ]), (x, y, z, c) => c.setHex(z > 0.285 ? 0xf2c230 : z < -0.33 ? 0x9aa3ab : 0xf4f4f1));
  const wingShape = new THREE.Shape([[0.04, 0.09], [0.35, 0.075], [0.62, 0.0], [0.8, -0.13], [0.56, -0.12], [0.3, -0.13], [0.04, -0.1]].map(([x, z]) => new THREE.Vector2(x, z)));
  const wingL = paint(new THREE.ShapeGeometry(wingShape).rotateX(Math.PI / 2), (x, y, z, c) => c.setHex(x > 0.6 ? 0x1e1f21 : 0xa9b3bc));
  const wingR = wingL.clone().scale(-1, 1, 1);
  const birdMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide });
  const GULL_FLOCKS = [[48, 14, 3, 15, 7, 0.55], [95, -22, 9, 26, 6, -0.38], [200, 60, 24, 45, 6, 0.24]];
  const gulls = [];
  GULL_FLOCKS.forEach(([f, r, u, rad, n, w], k) => {
    for (let i = 0; i < n; i++) gulls.push({ c: at(f, r, u), rad: rad + ((i * 37) % 9) - 4, h: ((i * 53) % 7) - 3, w, ph: k * 2 + (i / n) * 2.2, fl: i * 1.7 + k });
  });
  const gb = new THREE.InstancedMesh(gullBody, birdMat, gulls.length), gl = new THREE.InstancedMesh(wingL, birdMat, gulls.length), gr = new THREE.InstancedMesh(wingR, birdMat, gulls.length);
  gb.name = 'Gulls'; gl.name = gr.name = 'GullWings';
  for (const m of [gb, gl, gr]) { m.frustumCulled = false; m.castShadow = true; }
  wildlife.add(gb, gl, gr);

  // dolphin, shaped after a bottlenose: a short beak set low, a rounded melon (forehead) rising behind it, a deep
  // body narrowing to a tall, slim tail stock, a curved (falcate) dorsal fin, pointed flippers angled down and back,
  // and wide swept-back flukes with a notch. The body is lofted through cross-sections (half-width, height above and
  // below the axis, axis height) so the forehead and the flat-sided tail stock read; dark grey-blue above, pale
  // below; forward is +z, about 2.1 m long before scaling
  //        z      half-width  above   below   axis y
  const DOL = [[1.02, 0, 0, 0, -0.03], [0.97, 0.03, 0.03, 0.025, -0.03], [0.9, 0.045, 0.045, 0.04, -0.02], [0.86, 0.07, 0.13, 0.06, 0],
    [0.78, 0.11, 0.17, 0.1, 0], [0.62, 0.16, 0.205, 0.15, 0], [0.4, 0.2, 0.235, 0.19, 0], [0.2, 0.215, 0.245, 0.21, 0], [0, 0.205, 0.235, 0.2, 0],
    [-0.25, 0.17, 0.2, 0.17, 0], [-0.5, 0.11, 0.15, 0.12, 0], [-0.7, 0.06, 0.1, 0.07, 0], [-0.86, 0.035, 0.06, 0.04, 0], [-0.92, 0, 0, 0, 0]];
  const dolAt = (z) => {
    let i = 0; while (i < DOL.length - 2 && z < DOL[i + 1][0]) i++;
    const [z0, ...a] = DOL[i], [z1, ...b] = DOL[i + 1], k = smooth((z0 - z) / (z0 - z1));
    return a.map((v, j) => v + (b[j] - v) * k);
  };
  // holoFlat marks the flat fins and flukes (1) apart from the body (0), for the Cyber hologram's line pattern
  const holoFlat = (g, v) => { g.setAttribute('holoFlat', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(v), 1)); return g; };
  const shapeGeo = (pts) => { const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)))); g.deleteAttribute('uv'); return holoFlat(g, 1); };
  const topAt = (z) => { const [, t, , y] = dolAt(z); return t + y; };
  const dolphinGeo = paint(mixed([
    holoFlat(surface(40, 22, (v, u, p) => {
      const z = 1.02 - v * 1.94, [w, t, b, y] = dolAt(z), a = u * TAU, c = Math.cos(a);
      p.set(Math.sin(a) * w, y + c * (c > 0 ? t : b), z);
    }), 0),
    // dorsal fin: leading edge curving up and back to a swept tip, concave trailing edge
    shapeGeo([[0.14, topAt(0.14) - 0.01], [0.07, topAt(0.07) + 0.1], [-0.03, topAt(-0.03) + 0.22], [-0.2, topAt(-0.2) + 0.33], [-0.15, topAt(-0.15) + 0.2], [-0.17, topAt(-0.17) - 0.01]]).rotateY(-Math.PI / 2),
    // flukes: a wide crescent with a notch in the middle of the trailing edge
    shapeGeo([[0, -0.86], [0.18, -0.92], [0.37, -1.07], [0.31, -1.12], [0.14, -1.04], [0, -1.0], [-0.14, -1.04], [-0.31, -1.12], [-0.37, -1.07], [-0.18, -0.92]]).rotateX(Math.PI / 2),
    // flippers: pointed, swept back and angled down
    shapeGeo([[0.13, 0.52], [0.3, 0.4], [0.44, 0.22], [0.33, 0.27], [0.14, 0.38]]).rotateX(Math.PI / 2).rotateZ(-0.45).translate(0, -0.12, 0),
    shapeGeo([[-0.13, 0.52], [-0.3, 0.4], [-0.44, 0.22], [-0.33, 0.27], [-0.14, 0.38]]).rotateX(Math.PI / 2).rotateZ(0.45).translate(0, -0.12, 0),
  ]), (x, y, z, c) => c.setHex(0x7f8c99).lerp(new THREE.Color(0xe8ecef), smooth((0.02 - y) / 0.1)));
  const DOLPHINS = [[140, 6, 6.5, 24, 4.0, 0], [142, 11, 6.5, 24, 3.8, 0], [155, 32, 6, 26, 4.4, 1], [128, 22, 7, 22, 3.6, 0], [160, 48, 6, 28, 4.2, 0], [148, -8, 6.8, 25, 3.9, 1]];
  // CUSTOMISE: DOLPHIN_SIZE scales the dolphins (1 = about 3.5 m long) and their leaps with them; they are drawn
  // larger than life (a bottlenose is 2-4 m) so they read clearly from 60 m up
  const DOLPHIN_SIZE = 2.6, DK = Math.sqrt(DOLPHIN_SIZE);
  // the first two swim and leap as a pair; two of the others travel the other way
  const dols = DOLPHINS.map(([f, lane, v, gap, H, spin], i) => ({ base: at(f, lane, 0).setY(0), v: v * DK, gap: gap * DK, H: H * DK, spin, o: i === 1 ? 0.6 * DK : i * 23, side: i === 3 || i === 5 ? -1 : 1, was: false }));
  const db = new THREE.InstancedMesh(dolphinGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.05, side: THREE.DoubleSide }), dols.length);
  db.name = 'Dolphins';
  db.frustumCulled = false;
  db.castShadow = true;
  // splashes: a pool of spray particles thrown up where a dolphin leaves and re-enters the water
  const NSP = 600, spPos = new Float32Array(NSP * 3).fill(-1000), spVel = new Float32Array(NSP * 3), spLife = new Float32Array(NSP);
  const spGeo = new THREE.BufferGeometry();
  spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
  const spray = new THREE.Points(spGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.8 * DK, transparent: true, opacity: 0.9, depthWrite: false }));
  spray.name = 'DolphinSpray';   // Cyber mode gives it round, glowing blue points (js/cyber.js)
  spray.frustumCulled = false;
  // Cyber mode only: a trail of glowing particles streaming off each dolphin's tail, like the scanned dolphin of the
  // reference (cyber-ocean.vercel.app); they drift, slow and fade over about two seconds. Colour fades to black, which
  // adds nothing (additive blending), so no per-particle opacity is needed
  const NTR = 1800, trPos = new Float32Array(NTR * 3).fill(-1000), trVel = new Float32Array(NTR * 3), trLife = new Float32Array(NTR), trCol = new Float32Array(NTR * 3);
  const trGeo = new THREE.BufferGeometry();
  trGeo.setAttribute('position', new THREE.BufferAttribute(trPos, 3));
  trGeo.setAttribute('color', new THREE.BufferAttribute(trCol, 3));
  const dot = document.createElement('canvas');
  dot.width = dot.height = 32;
  { const g = dot.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff'); r.addColorStop(0.4, 'rgba(255,255,255,0.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); }
  wild.dot = new THREE.CanvasTexture(dot);
  const trail = new THREE.Points(trGeo, new THREE.PointsMaterial({ size: 0.45 * DK, map: wild.dot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  trail.name = 'DolphinTrail';
  trail.frustumCulled = false;
  trail.visible = false;
  const TRAIL_RGB = [0.35, 0.6, 1.0], TRAIL_LIFE = 2.2;
  let trNext = 0;
  let spNext = 0;
  const splash = (p, n, up) => {
    for (let k = 0; k < n; k++) {
      const i = spNext; spNext = (spNext + 1) % NSP;
      const a = Math.random() * TAU, s = (0.6 + Math.random() * 2.2) * DK, r = 0.4 * DOLPHIN_SIZE;
      spPos.set([p.x + Math.cos(a) * r, 0.05, p.z + Math.sin(a) * r], i * 3);
      spVel.set([Math.cos(a) * s, up * DK * (0.5 + Math.random() * 0.8), Math.sin(a) * s], i * 3);
      spLife[i] = 0.8 + Math.random() * 0.7;
    }
  };
  wildlife.add(db, spray, trail);
  exterior.add(wildlife);

  const mBody = new THREE.Matrix4(), mHinge = new THREE.Matrix4(), mFlap = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
  // gulls about 1.65 m across the wings, dolphins about 3.5 m long at DOLPHIN_SIZE 1
  const sc = V(1.0, 1.0, 1.0), dsc = V(1, 1, 1).multiplyScalar(1.8 * DOLPHIN_SIZE), pos = V(0, 0, 0);
  let last = null;
  wild.update = (t) => {
    const dt = last === null ? 0 : Math.min(0.1, Math.max(0, t - last));
    last = t;
    gulls.forEach((g, i) => {
      const th = g.ph + g.w * t, bob = Math.sin(t * 0.5 + g.fl) * 1.2;
      pos.set(g.c.x + Math.cos(th) * g.rad, g.c.y + g.h + bob, g.c.z + Math.sin(th) * g.rad);
      const vx = -Math.sin(th) * g.w, vz = Math.cos(th) * g.w, climb = Math.cos(t * 0.5 + g.fl) * 0.6 / (Math.abs(g.w) * g.rad + 1e-3);
      e.set(-Math.atan(climb) * 0.6, Math.atan2(vx, vz), -Math.sign(g.w) * 0.35);
      mBody.compose(pos, q.setFromEuler(e), sc);
      gb.setMatrixAt(i, mBody);
      // flapping (about 2.8 beats a second) in bursts, gliding with wings slightly raised between them
      const flapping = smooth((Math.sin(t * 0.45 + g.fl) - 0.1) * 3), ang = 0.12 + flapping * 0.55 * Math.sin(t * 17.6 + g.fl * 3);
      for (const [m, sx] of [[gl, 1], [gr, -1]]) {
        mHinge.makeTranslation(sx * 0.05, 0.02, 0.02);
        mFlap.makeRotationZ(sx * ang);
        m.setMatrixAt(i, mFlap.premultiply(mHinge).premultiply(mBody));
      }
    });
    gb.instanceMatrix.needsUpdate = gl.instanceMatrix.needsUpdate = gr.instanceMatrix.needsUpdate = true;
    dols.forEach((d, i) => {
      // travel across the middle of the view and back round underwater (s wraps at ±55 m); leap every `gap` metres,
      // but only where the whole leap (9 m at DOLPHIN_SIZE 1) fits before the wrap
      const s = ((t * d.v + d.o) % 110) - 55, js = ((s % d.gap) + d.gap) % d.gap, J = 9 * DK;
      const jumping = js < J && s - js + J < 53, u = js / J;
      pos.copy(d.base).addScaledVector(R, s * d.side).setY(jumping ? 4 * d.H * u * (1 - u) - 0.7 * DOLPHIN_SIZE : -3 * DOLPHIN_SIZE);
      const pitch = jumping ? Math.atan2(4 * d.H * (1 - 2 * u), J) : 0;
      e.set(-pitch, Math.atan2(R.x * d.side, R.z * d.side), d.spin && jumping ? u * TAU : Math.sin(t + i) * 0.1);
      mBody.compose(pos, q.setFromEuler(e), dsc);
      db.setMatrixAt(i, mBody);
      if (jumping !== d.was) { splash(pos.clone().setY(0), jumping ? 25 : 45, jumping ? 3.5 : 5.5); d.was = jumping; }
      // Cyber trail: a few particles a frame from round the tail stock (0.75 of the body back from the centre)
      if (cyber && dt > 0) {
        const back = V(0, 0, -0.75 * dsc.z).applyQuaternion(q).add(pos);
        for (let k = 0; k < 3; k++) {
          const j = trNext; trNext = (trNext + 1) % NTR;
          trPos.set([back.x + (Math.random() - 0.5) * 0.6 * DK, back.y + (Math.random() - 0.5) * 0.6 * DK, back.z + (Math.random() - 0.5) * 0.6 * DK], j * 3);
          trVel.set([(Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.8], j * 3);
          trLife[j] = TRAIL_LIFE * (0.6 + Math.random() * 0.4);
        }
      }
    });
    db.instanceMatrix.needsUpdate = true;
    trail.visible = cyber;
    if (cyber) {
      for (let i = 0; i < NTR; i++) {
        if (trLife[i] <= 0) continue;
        trLife[i] -= dt;
        for (let k = 0; k < 3; k++) { trPos[i * 3 + k] += trVel[i * 3 + k] * dt; trVel[i * 3 + k] *= 1 - 0.8 * dt; }
        const f = Math.max(0, trLife[i]) / TRAIL_LIFE;
        for (let k = 0; k < 3; k++) trCol[i * 3 + k] = TRAIL_RGB[k] * f;
        if (trLife[i] <= 0) trPos[i * 3 + 1] = -1000;
      }
      trGeo.attributes.position.needsUpdate = trGeo.attributes.color.needsUpdate = true;
    }
    for (let i = 0; i < NSP; i++) {
      if (spLife[i] <= 0) continue;
      spLife[i] -= dt;
      spVel[i * 3 + 1] -= 9.8 * dt;
      for (let k = 0; k < 3; k++) spPos[i * 3 + k] += spVel[i * 3 + k] * dt;
      if (spLife[i] <= 0 || spPos[i * 3 + 1] < -0.2) { spLife[i] = 0; spPos[i * 3 + 1] = -1000; }
    }
    spGeo.attributes.position.needsUpdate = true;
  };
}
