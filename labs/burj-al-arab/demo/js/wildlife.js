"use strict";

const GULF_EXIT = [ -1, 53, 30, 18 ];

const wildlife = new THREE.Group;

wildlife.name = "Wildlife";

const wild = {};

{
  const P0 = surf(...GULF_EXIT), F = V(-.7, 0, -.7).normalize(), R = V(.7, 0, -.7).normalize(), UPV = V(0, 1, 0);
  const at = (f, r, u) => P0.clone().addScaledVector(F, f).addScaledVector(R, r).addScaledVector(UPV, u);
  const mixed = list => mergeGeometries(list);
  const gullBody = paint(mixed([ new THREE.SphereGeometry(1, 10, 8).scale(.085, .08, .26), new THREE.SphereGeometry(.06, 8, 6).translate(0, .045, .24), new THREE.ConeGeometry(.018, .09, 6).rotateX(Math.PI / 2).translate(0, .035, .33), new THREE.ConeGeometry(.075, .18, 4).rotateX(-Math.PI / 2).scale(1, .25, 1).translate(0, .01, -.3) ]), ((x, y, z, c) => c.setHex(z > .285 ? 15909424 : z < -.33 ? 10134443 : 16053489)));
  const wingShape = new THREE.Shape([ [ .04, .09 ], [ .35, .075 ], [ .62, 0 ], [ .8, -.13 ], [ .56, -.12 ], [ .3, -.13 ], [ .04, -.1 ] ].map((([x, z]) => new THREE.Vector2(x, z))));
  const wingL = paint(new THREE.ShapeGeometry(wingShape).rotateX(Math.PI / 2), ((x, y, z, c) => c.setHex(x > .6 ? 1974049 : 11121596)));
  const wingR = wingL.clone().scale(-1, 1, 1);
  const birdMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: .8,
    side: THREE.DoubleSide
  });
  const GULL_FLOCKS = [ [ 48, 14, 3, 15, 7, .55 ], [ 95, -22, 9, 26, 6, -.38 ], [ 200, 60, 24, 45, 6, .24 ] ];
  const gulls = [];
  GULL_FLOCKS.forEach((([f, r, u, rad, n, w], k) => {
    for (let i = 0; i < n; i++) gulls.push({
      c: at(f, r, u),
      rad: rad + i * 37 % 9 - 4,
      h: i * 53 % 7 - 3,
      w: w,
      ph: k * 2 + i / n * 2.2,
      fl: i * 1.7 + k
    });
  }));
  const gb = new THREE.InstancedMesh(gullBody, birdMat, gulls.length), gl = new THREE.InstancedMesh(wingL, birdMat, gulls.length), gr = new THREE.InstancedMesh(wingR, birdMat, gulls.length);
  gb.name = "Gulls";
  gl.name = gr.name = "GullWings";
  for (const m of [ gb, gl, gr ]) {
    m.frustumCulled = false;
    m.castShadow = true;
  }
  wildlife.add(gb, gl, gr);
  const DOL = [ [ 1.02, 0, 0, 0, -.03 ], [ .97, .03, .03, .025, -.03 ], [ .9, .045, .045, .04, -.02 ], [ .86, .07, .13, .06, 0 ], [ .78, .11, .17, .1, 0 ], [ .62, .16, .205, .15, 0 ], [ .4, .2, .235, .19, 0 ], [ .2, .215, .245, .21, 0 ], [ 0, .205, .235, .2, 0 ], [ -.25, .17, .2, .17, 0 ], [ -.5, .11, .15, .12, 0 ], [ -.7, .06, .1, .07, 0 ], [ -.86, .035, .06, .04, 0 ], [ -.92, 0, 0, 0, 0 ] ];
  const dolAt = z => {
    let i = 0;
    while (i < DOL.length - 2 && z < DOL[i + 1][0]) i++;
    const [z0, ...a] = DOL[i], [z1, ...b] = DOL[i + 1], k = smooth((z0 - z) / (z0 - z1));
    return a.map(((v, j) => v + (b[j] - v) * k));
  };
  const holoFlat = (g, v) => {
    g.setAttribute("holoFlat", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(v), 1));
    return g;
  };
  const shapeGeo = pts => {
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map((([a, b]) => new THREE.Vector2(a, b)))));
    g.deleteAttribute("uv");
    return holoFlat(g, 1);
  };
  const topAt = z => {
    const [, t, , y] = dolAt(z);
    return t + y;
  };
  const dolphinGeo = paint(mixed([ holoFlat(surface(40, 22, ((v, u, p) => {
    const z = 1.02 - v * 1.94, [w, t, b, y] = dolAt(z), a = u * TAU, c = Math.cos(a);
    p.set(Math.sin(a) * w, y + c * (c > 0 ? t : b), z);
  })), 0), shapeGeo([ [ .14, topAt(.14) - .01 ], [ .07, topAt(.07) + .1 ], [ -.03, topAt(-.03) + .22 ], [ -.2, topAt(-.2) + .33 ], [ -.15, topAt(-.15) + .2 ], [ -.17, topAt(-.17) - .01 ] ]).rotateY(-Math.PI / 2), shapeGeo([ [ 0, -.86 ], [ .18, -.92 ], [ .37, -1.07 ], [ .31, -1.12 ], [ .14, -1.04 ], [ 0, -1 ], [ -.14, -1.04 ], [ -.31, -1.12 ], [ -.37, -1.07 ], [ -.18, -.92 ] ]).rotateX(Math.PI / 2), shapeGeo([ [ .13, .52 ], [ .3, .4 ], [ .44, .22 ], [ .33, .27 ], [ .14, .38 ] ]).rotateX(Math.PI / 2).rotateZ(-.45).translate(0, -.12, 0), shapeGeo([ [ -.13, .52 ], [ -.3, .4 ], [ -.44, .22 ], [ -.33, .27 ], [ -.14, .38 ] ]).rotateX(Math.PI / 2).rotateZ(.45).translate(0, -.12, 0) ]), ((x, y, z, c) => c.setHex(8359065).lerp(new THREE.Color(15265007), smooth((.02 - y) / .1))));
  const DOLPHINS = [ [ 140, 6, 6.5, 24, 4, 0 ], [ 142, 11, 6.5, 24, 3.8, 0 ], [ 155, 32, 6, 26, 4.4, 1 ], [ 128, 22, 7, 22, 3.6, 0 ], [ 160, 48, 6, 28, 4.2, 0 ], [ 148, -8, 6.8, 25, 3.9, 1 ] ];
  const DOLPHIN_SIZE = 2.6, DK = Math.sqrt(DOLPHIN_SIZE);
  const dols = DOLPHINS.map((([f, lane, v, gap, H, spin], i) => ({
    base: at(f, lane, 0).setY(0),
    v: v * DK,
    gap: gap * DK,
    H: H * DK,
    spin: spin,
    o: i === 1 ? .6 * DK : i * 23,
    side: i === 3 || i === 5 ? -1 : 1,
    was: false
  })));
  const db = new THREE.InstancedMesh(dolphinGeo, new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: .35,
    metalness: .05,
    side: THREE.DoubleSide
  }), dols.length);
  db.name = "Dolphins";
  db.frustumCulled = false;
  db.castShadow = true;
  const NSP = 600, spPos = new Float32Array(NSP * 3).fill(-1e3), spVel = new Float32Array(NSP * 3), spLife = new Float32Array(NSP);
  const spGeo = new THREE.BufferGeometry;
  spGeo.setAttribute("position", new THREE.BufferAttribute(spPos, 3));
  const spray = new THREE.Points(spGeo, new THREE.PointsMaterial({
    color: 16777215,
    size: .8 * DK,
    transparent: true,
    opacity: .9,
    depthWrite: false
  }));
  spray.name = "DolphinSpray";
  spray.frustumCulled = false;
  const NTR = 1800, trPos = new Float32Array(NTR * 3).fill(-1e3), trVel = new Float32Array(NTR * 3), trLife = new Float32Array(NTR), trCol = new Float32Array(NTR * 3);
  const trGeo = new THREE.BufferGeometry;
  trGeo.setAttribute("position", new THREE.BufferAttribute(trPos, 3));
  trGeo.setAttribute("color", new THREE.BufferAttribute(trCol, 3));
  const dot = document.createElement("canvas");
  dot.width = dot.height = 32;
  {
    const g = dot.getContext("2d"), r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    r.addColorStop(0, "#fff");
    r.addColorStop(.4, "rgba(255,255,255,0.6)");
    r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 32, 32);
  }
  wild.dot = new THREE.CanvasTexture(dot);
  const trail = new THREE.Points(trGeo, new THREE.PointsMaterial({
    size: .45 * DK,
    map: wild.dot,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }));
  trail.name = "DolphinTrail";
  trail.frustumCulled = false;
  trail.visible = false;
  const TRAIL_RGB = [ .35, .6, 1 ], TRAIL_LIFE = 2.2;
  let trNext = 0;
  let spNext = 0;
  const splash = (p, n, up) => {
    for (let k = 0; k < n; k++) {
      const i = spNext;
      spNext = (spNext + 1) % NSP;
      const a = Math.random() * TAU, s = (.6 + Math.random() * 2.2) * DK, r = .4 * DOLPHIN_SIZE;
      spPos.set([ p.x + Math.cos(a) * r, .05, p.z + Math.sin(a) * r ], i * 3);
      spVel.set([ Math.cos(a) * s, up * DK * (.5 + Math.random() * .8), Math.sin(a) * s ], i * 3);
      spLife[i] = .8 + Math.random() * .7;
    }
  };
  wildlife.add(db, spray, trail);
  exterior.add(wildlife);
  const mBody = new THREE.Matrix4, mHinge = new THREE.Matrix4, mFlap = new THREE.Matrix4, q = new THREE.Quaternion, e = new THREE.Euler(0, 0, 0, "YXZ");
  const sc = V(1, 1, 1), dsc = V(1, 1, 1).multiplyScalar(1.8 * DOLPHIN_SIZE), pos = V(0, 0, 0);
  let last = null;
  wild.update = t => {
    const dt = last === null ? 0 : Math.min(.1, Math.max(0, t - last));
    last = t;
    gulls.forEach(((g, i) => {
      const th = g.ph + g.w * t, bob = Math.sin(t * .5 + g.fl) * 1.2;
      pos.set(g.c.x + Math.cos(th) * g.rad, g.c.y + g.h + bob, g.c.z + Math.sin(th) * g.rad);
      const vx = -Math.sin(th) * g.w, vz = Math.cos(th) * g.w, climb = Math.cos(t * .5 + g.fl) * .6 / (Math.abs(g.w) * g.rad + .001);
      e.set(-Math.atan(climb) * .6, Math.atan2(vx, vz), -Math.sign(g.w) * .35);
      mBody.compose(pos, q.setFromEuler(e), sc);
      gb.setMatrixAt(i, mBody);
      const flapping = smooth((Math.sin(t * .45 + g.fl) - .1) * 3), ang = .12 + flapping * .55 * Math.sin(t * 17.6 + g.fl * 3);
      for (const [m, sx] of [ [ gl, 1 ], [ gr, -1 ] ]) {
        mHinge.makeTranslation(sx * .05, .02, .02);
        mFlap.makeRotationZ(sx * ang);
        m.setMatrixAt(i, mFlap.premultiply(mHinge).premultiply(mBody));
      }
    }));
    gb.instanceMatrix.needsUpdate = gl.instanceMatrix.needsUpdate = gr.instanceMatrix.needsUpdate = true;
    dols.forEach(((d, i) => {
      const s = (t * d.v + d.o) % 110 - 55, js = (s % d.gap + d.gap) % d.gap, J = 9 * DK;
      const jumping = js < J && s - js + J < 53, u = js / J;
      pos.copy(d.base).addScaledVector(R, s * d.side).setY(jumping ? 4 * d.H * u * (1 - u) - .7 * DOLPHIN_SIZE : -3 * DOLPHIN_SIZE);
      const pitch = jumping ? Math.atan2(4 * d.H * (1 - 2 * u), J) : 0;
      e.set(-pitch, Math.atan2(R.x * d.side, R.z * d.side), d.spin && jumping ? u * TAU : Math.sin(t + i) * .1);
      mBody.compose(pos, q.setFromEuler(e), dsc);
      db.setMatrixAt(i, mBody);
      if (jumping !== d.was) {
        splash(pos.clone().setY(0), jumping ? 25 : 45, jumping ? 3.5 : 5.5);
        d.was = jumping;
      }
      if (cyber && dt > 0) {
        const back = V(0, 0, -.75 * dsc.z).applyQuaternion(q).add(pos);
        for (let k = 0; k < 3; k++) {
          const j = trNext;
          trNext = (trNext + 1) % NTR;
          trPos.set([ back.x + (Math.random() - .5) * .6 * DK, back.y + (Math.random() - .5) * .6 * DK, back.z + (Math.random() - .5) * .6 * DK ], j * 3);
          trVel.set([ (Math.random() - .5) * .8, (Math.random() - .5) * .8, (Math.random() - .5) * .8 ], j * 3);
          trLife[j] = TRAIL_LIFE * (.6 + Math.random() * .4);
        }
      }
    }));
    db.instanceMatrix.needsUpdate = true;
    trail.visible = cyber;
    if (cyber) {
      for (let i = 0; i < NTR; i++) {
        if (trLife[i] <= 0) continue;
        trLife[i] -= dt;
        for (let k = 0; k < 3; k++) {
          trPos[i * 3 + k] += trVel[i * 3 + k] * dt;
          trVel[i * 3 + k] *= 1 - .8 * dt;
        }
        const f = Math.max(0, trLife[i]) / TRAIL_LIFE;
        for (let k = 0; k < 3; k++) trCol[i * 3 + k] = TRAIL_RGB[k] * f;
        if (trLife[i] <= 0) trPos[i * 3 + 1] = -1e3;
      }
      trGeo.attributes.position.needsUpdate = trGeo.attributes.color.needsUpdate = true;
    }
    for (let i = 0; i < NSP; i++) {
      if (spLife[i] <= 0) continue;
      spLife[i] -= dt;
      spVel[i * 3 + 1] -= 9.8 * dt;
      for (let k = 0; k < 3; k++) spPos[i * 3 + k] += spVel[i * 3 + k] * dt;
      if (spLife[i] <= 0 || spPos[i * 3 + 1] < -.2) {
        spLife[i] = 0;
        spPos[i * 3 + 1] = -1e3;
      }
    }
    spGeo.attributes.position.needsUpdate = true;
  };
}