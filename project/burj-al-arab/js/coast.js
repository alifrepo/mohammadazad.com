// The coast behind the hotel: land, resorts, distant towers, and the shore details (Jumeirah Beach Hotel, marina, beach, boats).
'use strict';

// ---------------------------------------------------------------- COASTLINE BACKDROP
// A real-looking setting behind the hotel (like the aerial photograph): land behind Jumeirah Beach, turquoise
// shallows along the shore, low-rise resorts on the beach and hazy tower clusters in the distance (Dubai Marina
// to one side, more towers to the other). Positions below are written as if the beach edge ran along x ≈ -360;
// the whole group is then turned 90° so the shore lies in front of the sail (z ≈ +360), where the bridge lands.
// Distances are compressed so the skyline sits inside the fog. Tweak counts / heights in the arrays below.
const coast = new THREE.Group();
coast.name = 'Coastline';
coast.rotation.y = Math.PI / 2;   // maps the -x shore onto +z (in front of the sail, like the reference renders)
{
  const rnd = seeded(2024);
  const land = new THREE.Mesh(new THREE.PlaneGeometry(4200, 6400), std(0xc8bc9f, { roughness: 1 }));
  land.rotation.x = -Math.PI / 2;
  land.position.set(-2800, 0.5, 160);
  land.name = 'Land';
  // (the turquoise shallows and the surf along the beach are painted by the sea's shader: see "ocean swell")
  // buildings: [count, xMin, xMax, zMin, zMax, widthMin, widthMax, heightMin, heightMax, colour]
  const sets = [
    [210, -780, -540, -1400, 1700, 18, 55, 10, 42, 0xeae2d3],   // beachfront resorts (low-rise, sand/white), behind the beach
    [42, -980, -560, -1460, -1120, 22, 44, 110, 330, 0xb7c6d2], // Dubai Marina towers (far, hazy)
    [16, -900, -600, 1550, 1850, 22, 40, 70, 190, 0xc4cdd4],    // towers in the other direction
  ];
  const mats2 = {};
  const box = new THREE.BoxGeometry(1, 1, 1);
  box.translate(0, 0.5, 0); // grow from the ground up
  for (const [n, x0, x1, z0, z1, w0, w1, h0, h1, col] of sets) {
    const mat = mats2[col] || (mats2[col] = std(col, { roughness: col === 0xeae2d3 ? 0.8 : 0.35, metalness: col === 0xeae2d3 ? 0 : 0.25 }));
    const im = new THREE.InstancedMesh(box, mat, n);
    for (let i = 0; i < n; i++) {
      const w = w0 + rnd() * (w1 - w0), d = w0 + rnd() * (w1 - w0), h = h0 + Math.pow(rnd(), 1.6) * (h1 - h0);
      dummy.position.set(x0 + rnd() * (x1 - x0), 0.5, z0 + rnd() * (z1 - z0));
      dummy.rotation.set(0, (rnd() - 0.5) * 0.4, 0);
      // leave room (world x = local z) for the Jumeirah Beach Hotel and its gardens, and round the bridge's landing
      const wx = dummy.position.z, keepClear = (wx > 230 && wx < 820) || (wx > -300 && wx < -10);
      dummy.scale.set(w, keepClear && col === 0xeae2d3 ? 0.001 : h, d);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    }
    im.computeBoundingSphere();
    coast.add(im);
  }
  coast.add(land);
}
exterior.add(coast);
const landMesh = coast.getObjectByName('Land');

// ---------------------------------------------------------------- SHORE DETAILS (after aerial photographs)
// Along the beach in front of the hotel (the shore runs along z = 360, the sand to z = 720), in world coordinates:
// the Jumeirah Beach Hotel, a wave-shaped tower on the shore on the far side of the island from the bridge, with its
// marina behind a curved rock breakwater and yachts at pontoons; rows of thatched umbrellas and sun loungers; palms,
// gardens and pools behind the beach; the beach road; The World islands far out; speedboats with wakes.
// CUSTOMISE: the wave outline and JBH_AT, BREAKWATER points, UMBRELLA_ROWS, POOLS, BOATS
const shore = new THREE.Group();
shore.name = 'Shore';
const shoreAnim = {};
{
  const rnd = seeded(77), SAND_Y = 0.72;
  const flatAt = (geo, y) => geo.rotateX(-Math.PI / 2).translate(0, y, 0);

  // ---- the Jumeirah Beach Hotel: a wave in elevation (rising to a curling crest, 104 m), a gentle curve in plan,
  // blue glass with a white line at every floor, white edges
  const JBH_AT = V(330, SAND_Y, 520);
  const floorsTex = canvasTex(32, 32, (g, w, h) => {
    g.fillStyle = '#2c5ea6'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.92)'; g.fillRect(0, h - 6, w, 6);
    g.fillStyle = 'rgba(170,205,235,0.35)'; g.fillRect(w - 2, 0, 2, h - 6);
  });
  floorsTex.repeat.set(1 / 6, 1 / 3.6);
  const waveShape = new THREE.Shape();
  waveShape.moveTo(0, 0); waveShape.lineTo(0, 30);
  waveShape.bezierCurveTo(90, 36, 168, 66, 206, 104);
  waveShape.quadraticCurveTo(234, 114, 250, 92);
  waveShape.quadraticCurveTo(262, 70, 258, 42);
  waveShape.lineTo(250, 0);
  waveShape.closePath();
  const jbhGeo = new THREE.ExtrudeGeometry(waveShape, { depth: 30, bevelEnabled: false, curveSegments: 28 });
  const jp = jbhGeo.attributes.position;
  for (let i = 0; i < jp.count; i++) { const x = jp.getX(i); jp.setZ(i, jp.getZ(i) - 18 * (1 - ((x - 130) / 130) ** 2)); }   // bow towards the sea
  jbhGeo.computeVertexNormals();
  const jbh = new THREE.Mesh(jbhGeo, [std(0xffffff, { map: floorsTex, roughness: 0.22, metalness: 0.35 }), std(0xf2f1ec, { roughness: 0.5 })]);
  jbh.name = 'JumeirahBeachHotel';
  jbh.position.copy(JBH_AT);
  jbh.castShadow = jbh.receiveShadow = true;
  const cream = std(0xefe8da, { roughness: 0.7 });
  shore.add(jbh, boxes('JBHPodium', [{ p: V(JBH_AT.x + 130, SAND_Y + 6, JBH_AT.z + 48), s: V(270, 12, 34) }], cream));
  // the round building and tennis courts beside it
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(40, 42, 10, 48), [cream, std(0x86c4bb, { roughness: 0.4 }), cream]);
  drum.position.set(JBH_AT.x + 345, SAND_Y + 5, JBH_AT.z + 15);
  shore.add(drum, boxes('TennisCourts', [0, 1, 2].map((k) => ({ p: V(JBH_AT.x + 300 + k * 22, SAND_Y + 0.05, JBH_AT.z + 95), s: V(18, 0.1, 36) })), std(0x3d78b0, { roughness: 0.8 })));

  // ---- the marina: a rubble-mound breakwater curving out from the beach and round, ending in a round head with a
  // small lighthouse; a short jetty from the shore on the far side; pontoons with yachts in the basin
  const sweep = (pts, prof, mat) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z))), t = V(0, 0, 0), q = V(0, 0, 0);
    return new THREE.Mesh(surface(90, prof.length - 1, (v, u, p) => {
      curve.getPointAt(v, q); curve.getTangentAt(v, t);
      const [px, py] = prof[Math.round(u * (prof.length - 1))];
      p.set(q.x + t.z * px, py, q.z - t.x * px);
    }), mat);
  };
  const rockMat = std(0xb8b1a3, { roughness: 1, flatShading: true, side: THREE.DoubleSide });
  const mound = [[-8, -1], [-3.5, 3], [3.5, 3], [8, -1]];
  const BREAKWATER = [[292, 362], [268, 300], [280, 232], [330, 188], [420, 168], [510, 176], [568, 200]];
  const head = BREAKWATER[BREAKWATER.length - 1];
  const bwHead = new THREE.Mesh(new THREE.CylinderGeometry(9, 11, 4.5, 24), rockMat);
  bwHead.position.set(head[0], 1.2, head[1]);
  const lightHouse = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.6, 9, 12), std(0xf4f4f0, { roughness: 0.5 }));
  lightHouse.position.set(head[0], 8, head[1]);
  shore.add(sweep(BREAKWATER, mound, rockMat), sweep([[650, 362], [640, 300], [612, 262]], mound, rockMat), bwHead, lightHouse);
  // boulders along the breakwater's seaward face
  const bCurve = new THREE.CatmullRomCurve3(BREAKWATER.map(([x, z]) => V(x, 0, z))), boulders = [];
  for (let i = 0; i < 260; i++) {
    const v = rnd(), q = bCurve.getPointAt(v), t = bCurve.getTangentAt(v), off = -(6 + rnd() * 3.5), s = 0.8 + rnd() * 1.4;
    boulders.push({ p: V(q.x + t.z * off, rnd() * 0.8, q.z - t.x * off), ry: rnd() * TAU, s: V(s, s * 0.7, s * 1.1), c: new THREE.Color().setScalar(0.62 + rnd() * 0.18) });
  }
  const boulderIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), std(0xffffff, { roughness: 1, flatShading: true }), boulders.length);
  boulders.forEach((b, i) => { dummy.position.copy(b.p); dummy.rotation.set(rnd(), b.ry, rnd()); dummy.scale.copy(b.s); dummy.updateMatrix(); boulderIM.setMatrixAt(i, dummy.matrix); boulderIM.setColorAt(i, b.c); });
  boulderIM.computeBoundingSphere();
  // pontoons and yachts (white hulls, a cabin with dark glass); stern to the pontoon
  const PONTOONS = [370, 440, 510];
  shore.add(boxes('MarinaPontoons', PONTOONS.map((x) => ({ p: V(x, 0.4, 302), s: V(2.4, 0.5, 96) })), std(0xd8d2c4, { roughness: 0.8 })), boulderIM);
  const hullShape = new THREE.Shape([[-0.5, -0.15], [0.2, -0.15], [0.5, 0], [0.2, 0.15], [-0.5, 0.15]].map(([a, b]) => new THREE.Vector2(a, b)));
  const yachtGeo = paint(mergeGeometries([
    new THREE.ExtrudeGeometry(hullShape, { depth: 0.09, bevelEnabled: false }).rotateX(-Math.PI / 2),
    new THREE.BoxGeometry(0.42, 0.06, 0.2).translate(-0.08, 0.12, 0).toNonIndexed(),
    new THREE.BoxGeometry(0.43, 0.025, 0.205).translate(-0.08, 0.125, 0).toNonIndexed(),
  ].map((g) => { g.deleteAttribute('uv'); return g; })), (x, y, z, c) => c.setHex(y > 0.11 && y < 0.14 && Math.abs(z) > 0.095 ? 0x22303c : 0xf7f7f4));
  const yachts = [];
  PONTOONS.forEach((px) => { for (let z = 262; z < 348; z += 7.5) for (const side of [-1, 1]) if (rnd() < 0.8) { const L = 12 + rnd() * 12; yachts.push({ x: px + side * (1.6 + L / 2), z, L, ry: side > 0 ? Math.PI : 0 }); } });
  const yachtIM = new THREE.InstancedMesh(yachtGeo, std(0xffffff, { vertexColors: true, roughness: 0.35 }), yachts.length);
  yachts.forEach((y, i) => { dummy.position.set(y.x, 0.1, y.z); dummy.rotation.set(0, y.ry, 0); dummy.scale.set(y.L, y.L * 0.9, y.L); dummy.updateMatrix(); yachtIM.setMatrixAt(i, dummy.matrix); });
  yachtIM.computeBoundingSphere();
  shore.add(yachtIM);

  // ---- the beach: rows of thatched umbrellas, each with two white sun loungers facing the sea
  const umbrellaGeo = paint(mergeGeometries([new THREE.ConeGeometry(1.6, 0.9, 10).translate(0, 2.55, 0), new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6).translate(0, 1.2, 0)]),
    (x, y, z, c) => c.setHex(y > 2.05 ? 0xcfa86e : 0x6b4a2a));
  const UMBRELLA_ROWS = [[-40, 255, 384, 472], [-720, -235, 384, 462]];   // [xFrom, xTo, zFrom, zTo]
  const ums = [];
  UMBRELLA_ROWS.forEach(([x0, x1, z0, z1]) => { for (let z = z0; z <= z1; z += 7) for (let x = x0; x <= x1; x += 6.5) ums.push(V(x + (rnd() - 0.5) * 1.2, SAND_Y, z + (rnd() - 0.5) * 1.2)); });
  const umbIM = new THREE.InstancedMesh(umbrellaGeo, std(0xffffff, { vertexColors: true, roughness: 0.9 }), ums.length);
  const lounIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 0.3, 1.9).translate(0, 0.25, 0), std(0xf2efe6, { roughness: 0.7 }), ums.length * 2);
  ums.forEach((p, i) => {
    umbIM.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p.x, p.y, p.z));
    lounIM.setMatrixAt(i * 2, new THREE.Matrix4().makeTranslation(p.x - 0.8, p.y, p.z - 1.4));
    lounIM.setMatrixAt(i * 2 + 1, new THREE.Matrix4().makeTranslation(p.x + 0.8, p.y, p.z - 1.4));
  });
  umbIM.computeBoundingSphere(); lounIM.computeBoundingSphere();
  shore.add(umbIM, lounIM);

  // ---- behind the beach: gardens, pools with pale decks, palms, and the beach road with a road up from the bridge
  const lawnMat = std(0x6f9a48, { roughness: 1 }), deckMat = std(0xefe9dc, { roughness: 0.8 }), poolMat = std(0x3cc4d8, { roughness: 0.08, metalness: 0.1 });
  const blob = (x, z, rx, rz, y, mat) => { const m = new THREE.Mesh(flatAt(new THREE.CircleGeometry(1, 40), 0), mat); m.scale.set(rx, 1, rz); m.position.set(x, y, z); return m; };
  [[540, 610, 230, 40], [-160, 530, 120, 55], [120, 575, 110, 30], [-520, 560, 150, 40], [880, 600, 120, 50]].forEach(([x, z, rx, rz]) => shore.add(blob(x, z, rx, rz, SAND_Y + 0.02, lawnMat)));
  const POOLS = [[420, 600, 22, 9], [560, 612, 16, 7], [700, 600, 13, 13], [-180, 520, 17, 8], [-90, 560, 11, 11], [150, 570, 20, 7], [-520, 548, 15, 8]];
  POOLS.forEach(([x, z, rx, rz]) => shore.add(blob(x, z, rx + 5, rz + 5, SAND_Y + 0.04, deckMat), blob(x, z, rx, rz, SAND_Y + 0.06, poolMat)));
  shore.add(boxes('BeachRoad', [{ p: V(160, 0.78, 795), s: V(3200, 0.12, 22) }, { p: V(-136, 0.8, 600), s: V(12, 0.12, 400) }], std(0x5c5f64, { roughness: 0.9 })));
  // palms: a trunk scaled to its height and a crown of drooping fronds
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.34, 1, 7).translate(0, 0.5, 0);
  const crownGeo = mergeGeometries(Array.from({ length: 9 }, (_, k) => new THREE.BoxGeometry(0.55, 0.05, 4.2).translate(0, 0, 2.1).rotateX(0.45).rotateY((k / 9) * TAU)));
  const palmsAt = [];
  for (let x = -800; x <= 920; x += 11) if (!(x > -175 && x < -100)) palmsAt.push([x + (rnd() - 0.5) * 4, 478 + rnd() * 12]);
  for (let i = 0; i < 70; i++) palmsAt.push([300 + rnd() * 480, 565 + rnd() * 80]);
  for (let i = 0; i < 40; i++) palmsAt.push([-300 + rnd() * 260, 495 + rnd() * 90]);
  const trunks = new THREE.InstancedMesh(trunkGeo, std(0x8a6a48, { roughness: 0.9 }), palmsAt.length), crowns = new THREE.InstancedMesh(crownGeo, std(0x3f7d34, { roughness: 0.85 }), palmsAt.length);
  palmsAt.forEach(([x, z], i) => {
    const h = 9 + rnd() * 6;
    trunks.setMatrixAt(i, new THREE.Matrix4().makeScale(1, h, 1).setPosition(x, SAND_Y, z));
    dummy.position.set(x, SAND_Y + h, z); dummy.rotation.set(0, rnd() * TAU, 0); dummy.scale.setScalar(0.9 + rnd() * 0.3); dummy.updateMatrix();
    crowns.setMatrixAt(i, dummy.matrix);
  });
  trunks.computeBoundingSphere(); crowns.computeBoundingSphere();
  trunks.castShadow = crowns.castShadow = true;
  shore.add(trunks, crowns);

  // ---- The World: low sandy islands far out to sea, each in a ring of turquoise shallows
  const isles = [];
  for (let i = 0; i < 16; i++) isles.push([700 + rnd() * 1500, -1900 - rnd() * 1100, 40 + rnd() * 90, 0.5 + rnd() * 0.8]);
  const sandMat = std(0xe7dcc0, { roughness: 1 }), ringMat = std(0x56c9c4, { roughness: 0.3 });
  isles.forEach(([x, z, r, e]) => shore.add(blob(x, z, r * 1.7, r * e * 1.7, 0.2, ringMat), blob(x, z, r, r * e, 0.5, sandMat)));

  // ---- speedboats with white wakes, circling offshore
  // (the wake is narrow and white at the boat, the bottom of the canvas, widening and fading behind it)
  const wakeTex = canvasTex(64, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, h, 0, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(w / 2 - 3, h); g.lineTo(w / 2 + 3, h); g.lineTo(w, 0); g.lineTo(0, 0); g.closePath(); g.fill();
  });
  wakeTex.wrapS = wakeTex.wrapT = THREE.ClampToEdgeWrapping;
  const wakeGeo = new THREE.PlaneGeometry(16, 50).rotateX(-Math.PI / 2).translate(0, 0.25, -25);
  const BOATS = [[350, -150, 430, 220, 0.045], [-320, -380, 300, 190, -0.06], [950, 60, 520, 170, 0.035]];   // centre x, z, radii, turn speed
  const boatIM = new THREE.InstancedMesh(yachtGeo, std(0xffffff, { vertexColors: true, roughness: 0.35 }), BOATS.length);
  const wakes = BOATS.map(() => { const m = new THREE.Mesh(wakeGeo, new THREE.MeshBasicMaterial({ map: wakeTex, transparent: true, depthWrite: false })); m.renderOrder = 1; shore.add(m); return m; });
  boatIM.frustumCulled = false;
  shore.add(boatIM);
  const bm = new THREE.Matrix4(), bq = new THREE.Quaternion(), bs = V(9, 8, 9), bp = V(0, 0, 0), UPY = V(0, 1, 0);
  shoreAnim.update = (t) => {
    BOATS.forEach(([cx, cz, rx, rz, w], i) => {
      const a = t * w + i * 2.1, vx = -rx * Math.sin(a) * w, vz = rz * Math.cos(a) * w;
      bp.set(cx + Math.cos(a) * rx, 0.2, cz + Math.sin(a) * rz);
      bq.setFromAxisAngle(UPY, Math.atan2(-vz, vx));   // the hull's bow (+x) along the velocity
      boatIM.setMatrixAt(i, bm.compose(bp, bq, bs));
      wakes[i].position.set(bp.x, 0, bp.z);
      wakes[i].rotation.y = Math.atan2(vx, vz);        // the wake's length (-z) trailing behind
    });
    boatIM.instanceMatrix.needsUpdate = true;
  };
}
exterior.add(shore);
