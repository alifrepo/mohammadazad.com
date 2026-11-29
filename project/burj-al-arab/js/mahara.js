// Interior 2: Al Mahara, its passage and doors, and the round aquarium.
'use strict';

// ================================================================ INTERIOR 2: Al Mahara
const mahara = new THREE.Group();
mahara.name = 'AlMaharaInterior';
const maharaAnim = {};
const tables = [];
const maharaAnchors = {};   // points in the aquascape for the "aquarium" chapter's hotspots
{
  const R = 20, H = 6.5, TR = 6.5;
  // CA: the side the story's camera looks from (angle in the x-z plane). The entrance passage comes in on this side
  // too, so the walk from the doors to the dining-room shot is a straight line.
  const CA = Math.atan2(0.51, 0.86);
  const HW = 2.0, HH = 4.2, DW = 1.3, DH = 3.6;   // CUSTOMISE: passage half-width and height, doorway half-width and height
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R, 72), causticFloorMat(0x1a1d18, 0x3fc7ff, 18));
  floor.rotation.x = -Math.PI / 2;
  mahara.add(floor);

  // the round wall, open where the passage meets it (a cylinder's angle runs from +z towards +x, hence atan2(x, z))
  const wallMat = std(0x6a4a20, { roughness: 0.35, metalness: 0.55, side: THREE.BackSide });
  const doorTheta = Math.atan2(Math.cos(CA), Math.sin(CA)), gap = (HW + 0.05) / R;
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 72, 1, true, doorTheta + gap, TAU - 2 * gap), wallMat);
  wall.position.y = H / 2;
  const overDoorMat = wallMat.clone();
  overDoorMat.side = THREE.DoubleSide;   // seen from the passage as well as from the restaurant
  const overDoor = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H - HH, 6, 1, true, doorTheta - gap, 2 * gap), overDoorMat);
  overDoor.position.y = HH + (H - HH) / 2;
  const ceilMat = causticFloorMat(0x0b2a6e, 0x6fd8ff, 24);
  ceilMat.side = THREE.DoubleSide;
  const ceil = new THREE.Mesh(new THREE.CircleGeometry(R, 72), ceilMat);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = H;
  mahara.add(wall, overDoor, ceil);

  // gold trim rings and a blue light cove
  [[R - 0.05, 0.12], [R - 0.05, H - 0.15]].forEach(([r, y]) => {
    const g = new THREE.TorusGeometry(r, 0.09, 6, 96);
    g.rotateX(Math.PI / 2);
    const t = new THREE.Mesh(g, goldMat);
    t.position.y = y;
    mahara.add(t);
  });
  const coveGeo = new THREE.TorusGeometry(14, 0.14, 6, 96);
  coveGeo.rotateX(Math.PI / 2);
  const cove = new THREE.Mesh(coveGeo, new THREE.MeshBasicMaterial({ color: 0x55d4ff }));
  cove.position.y = H - 0.25;
  mahara.add(cove);

  // ---- the way in: a gold-lined passage that ends at the restaurant's doors (an interpretation, not the real
  // route). Local frame: +x runs out from the doorway (at x = R) along direction CA, z across the passage.
  {
    const hall = new THREE.Group();
    hall.name = 'MaharaEntrance';
    hall.rotation.y = -CA;
    const X0 = R - 0.1, X1 = R + 14, L = X1 - X0, XC = (X0 + X1) / 2;
    const plane = (w, h, mat, x, y, z, rx = 0, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); return m; };
    // navy floor with a red runner edged in gold; deep-blue walls ribbed in gold; a gold barrel vault
    const navy = std(0x14204a, { roughness: 0.18, metalness: 0.1 });
    const wallBlue = std(0x0f1d3d, { roughness: 0.45, side: THREE.DoubleSide });
    hall.add(plane(L, 2 * HW, navy, XC, 0.005, 0, -Math.PI / 2), plane(L, 1.3, std(0x9c1d22, { roughness: 0.9 }), XC, 0.012, 0, -Math.PI / 2));
    hall.add(plane(L, HH, wallBlue, XC, HH / 2, -HW), plane(L, HH, wallBlue, XC, HH / 2, HW));
    hall.add(plane(2 * HW, HH + HW, wallBlue, X1, (HH + HW) / 2, 0, 0, -Math.PI / 2));   // closed far end
    const vaultGeo = new THREE.CylinderGeometry(HW, HW, L, 24, 1, true, 0, Math.PI);
    vaultGeo.rotateZ(Math.PI / 2);
    const goldVault = goldMat.clone();
    goldVault.side = THREE.DoubleSide;
    const vault = new THREE.Mesh(vaultGeo, goldVault);
    vault.position.set(XC, HH, 0);
    hall.add(vault);
    const trim = [{ p: V(XC, 0.02, 0.68), s: V(L, 0.02, 0.08) }, { p: V(XC, 0.02, -0.68), s: V(L, 0.02, 0.08) }];
    for (let x = X0 + 0.8; x < X1; x += 0.7) for (const z of [-HW + 0.06, HW - 0.06]) trim.push({ p: V(x, HH / 2, z), s: V(0.12, HH - 0.3, 0.1) });
    hall.add(boxes('PassageRibs', trim, goldMat));
    // round aquarium windows along both walls, glowing blue in gold rims, and warm sconces between them
    const portX = [XC - 4.5, XC, XC + 4.5];
    const ports = new THREE.InstancedMesh(new THREE.CircleGeometry(0.5, 32), new THREE.MeshBasicMaterial({ color: 0x2a9fd6 }), portX.length * 2);
    const portRims = new THREE.InstancedMesh(new THREE.TorusGeometry(0.55, 0.07, 8, 32), goldMat, portX.length * 2);
    portX.forEach((x, i) => [-1, 1].forEach((sz, k) => {
      dummy.position.set(x, 1.9, sz * (HW - 0.08)); dummy.rotation.set(0, sz > 0 ? Math.PI : 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
      ports.setMatrixAt(i * 2 + k, dummy.matrix); portRims.setMatrixAt(i * 2 + k, dummy.matrix);
    }));
    ports.computeBoundingSphere(); portRims.computeBoundingSphere();
    const sconces = boxes('PassageSconces', [XC - 2.25, XC + 2.25].flatMap((x) => [-1, 1].map((sz) => ({ p: V(x, 3.0, sz * (HW - 0.1)), s: V(0.32, 0.14, 0.08) }))), new THREE.MeshBasicMaterial({ color: 0xffc77a }));
    hall.add(ports, portRims, sconces);
    // the gate at the restaurant wall: dark panels either side of the doorway and above it, a ribbed gold frame,
    // gold-framed glass doors and a gold sign
    const gate = [
      { p: V(X0, HH / 2, -(DW + HW) / 2), s: V(0.3, HH, HW - DW) }, { p: V(X0, HH / 2, (DW + HW) / 2), s: V(0.3, HH, HW - DW) },
      { p: V(X0, (DH + HH) / 2, 0), s: V(0.3, HH - DH, 2 * DW) },
    ];
    hall.add(boxes('MaharaGateWall', gate, std(0x1a1410, { roughness: 0.4 })));
    const frame = [{ p: V(X0 + 0.2, DH / 2, -DW - 0.15), s: V(0.3, DH, 0.3) }, { p: V(X0 + 0.2, DH / 2, DW + 0.15), s: V(0.3, DH, 0.3) }, { p: V(X0 + 0.2, DH + 0.12, 0), s: V(0.3, 0.26, 2 * DW + 0.6) }];
    for (let y = 0.2; y < DH; y += 0.34) for (const z of [-DW - 0.15, DW + 0.15]) frame.push({ p: V(X0 + 0.26, y, z), s: V(0.3, 0.14, 0.42) });
    hall.add(boxes('MaharaGateFrame', frame, goldMat));
    // the doors: shut at the "maharaGate" stop, they swing into the restaurant (1.2 rad, towards -x) as you scroll on,
    // before the walk goes through (swingDoors). Each leaf fills the doorway from its hinge to the centre line and up
    // to the lintel: gold stiles and rails round tinted glass, so the shut doors read as doors with the aquarium's blue
    // glowing through, and the right leaf carries a gold strip over the meeting stiles on the passage side, so no light
    // shows between them
    const doorGlass = std(0x8fc4d6, { transparent: true, opacity: 0.42, roughness: 0.05, metalness: 0.4, side: THREE.DoubleSide, depthWrite: false });
    const gateDoors = new THREE.Group(), gateLeaves = [];
    const ST = 0.1, LH = DH - 0.01;   // stile width; leaf height (to 1 cm under the lintel)
    for (const sz of [-1, 1]) {
      const door = new THREE.Group();
      door.position.set(X0, 0, sz * DW);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.03, LH - 0.36, DW - 2 * ST), doorGlass);
      pane.position.set(0, 0.24 + (LH - 0.36) / 2, -sz * DW / 2);
      const frame = [
        { p: V(0, LH / 2, -sz * (ST / 2)), s: V(0.08, LH, ST) },              // hinge stile
        { p: V(0, LH / 2, -sz * (DW - ST / 2)), s: V(0.08, LH, ST) },         // meeting stile, right to the centre line
        { p: V(0, 0.12 + 0.005, -sz * DW / 2), s: V(0.08, 0.24, DW - 2 * ST) }, // kick rail
        { p: V(0, LH - 0.06, -sz * DW / 2), s: V(0.08, 0.12, DW - 2 * ST) },  // top rail
        { p: V(0, 1.15, -sz * DW / 2), s: V(0.08, 0.06, DW - 2 * ST) },       // mid rail
        { p: V(0.09, 1.15, -sz * (DW - 0.24)), s: V(0.04, 0.9, 0.04) },       // pull handle on the passage side
      ];
      if (sz > 0) frame.push({ p: V(0.055, LH / 2, -DW), s: V(0.03, LH, 0.1) });   // strip over the joint
      door.add(pane, boxes('MaharaDoorFrame', frame, goldMat));
      gateDoors.add(door);
      gateLeaves.push([door, sz * 1.2]);
    }
    gateDoors.userData.setOpen = (f) => gateLeaves.forEach(([door, a]) => { door.rotation.y = a * f; });
    hall.add(gateDoors);
    swingDoors.push({ stop: 'maharaGate', door: gateDoors, f: 0 });
    // the sign over the doorway: gold letters on a dark band (redrawn once the web fonts have loaded)
    const signCv = document.createElement('canvas');
    signCv.width = 1024; signCv.height = 160;
    const signTex = new THREE.CanvasTexture(signCv);
    signTex.colorSpace = THREE.SRGBColorSpace;
    const drawSign = () => {
      const g = signCv.getContext('2d');
      g.fillStyle = '#16110a'; g.fillRect(0, 0, 1024, 160);
      g.strokeStyle = '#d9b44a'; g.lineWidth = 6; g.strokeRect(10, 10, 1004, 140);
      g.fillStyle = '#e2bd57'; g.textBaseline = 'middle';
      g.font = '600 74px Jura, "Helvetica Neue", Arial, sans-serif'; g.textAlign = 'left';
      g.fillText('AL MAHARA', 60, 84);
      g.font = '700 80px "Aref Ruqaa", "Noto Naskh Arabic", serif'; g.textAlign = 'right';
      g.fillText('المحارة', 964, 76);
      signTex.needsUpdate = true;
    };
    drawSign();
    document.fonts?.ready.then(drawSign);
    hall.add(plane(2 * DW + 0.5, 0.42, std(0xffffff, { map: signTex, roughness: 0.35, metalness: 0.3 }), X0 + 0.17, DH + (HH - DH) / 2 + 0.05, 0, 0, Math.PI / 2));
    const warmA = new THREE.PointLight(0xffcf8a, 1.4, 10, 0), warmB = new THREE.PointLight(0xffcf8a, 1.1, 10, 0);
    warmA.position.set(X0 + 3, 3.4, 0); warmB.position.set(XC + 4, 3.4, 0);
    hall.add(warmA, warmB);
    mahara.add(hall);
    // for the "maharaGate" chapter: the doorway's centre and the direction out along the passage
    maharaAnchors.gate = V(Math.cos(CA) * R, 2.6, Math.sin(CA) * R);
    maharaAnchors.out = V(Math.cos(CA), 0, Math.sin(CA));
  }

  // the central floor-to-ceiling aquarium
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(TR, TR, H, 64, 1, true), waterMat);
  tank.position.y = H / 2;
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(TR + 0.05, TR + 0.05, H, 64, 1, true), tankGlass);
  glass.position.y = H / 2;
  mahara.add(tank, glass);

  // planted aquascape: a mound of stem-plant bushes in the middle ringed by Seiryu stones, a carpet out to the
  // glass, and a sand path winding in from the side the camera looks from (angle CA)
  const rnd = seeded(11);
  const at = (r, a) => [Math.cos(CA + a) * r, Math.sin(CA + a) * r];
  const soilY = (x, z) => 0.32 + 0.55 * (1 - smooth(Math.hypot(x, z) / TR)) + 0.05 * Math.sin(x * 1.3) * Math.sin(z * 1.1);
  const soilTop = new THREE.Mesh(surface(24, 96, (v, u, p) => { const r = v * (TR - 0.02), a = u * TAU; p.set(Math.cos(a) * r, 0, Math.sin(a) * r); p.y = soilY(p.x, p.z); }), soilTopMat);
  const soilBand = new THREE.Mesh(soilSpeckle(surface(4, 192, (v, u, p) => { const a = u * TAU, r = TR - 0.02; p.set(Math.cos(a) * r, 0, Math.sin(a) * r); p.y = v * soilY(p.x, p.z); })), soilMat);
  soilTop.name = soilBand.name = 'AquaSoil';
  mahara.add(soilTop, soilBand);
  buildAquascape(mahara, {
    seed: 47, tufts: 5600, tuftScale: 1.5,
    inside: (x, z) => Math.hypot(x, z) < TR - 0.12, bounds: [-TR, TR, -TR, TR], soilY,
    path: [at(6.4, 0.05), at(4.6, -0.12), at(3.2, 0.06), at(2.2, -0.02)], pathW: 0.9,
    rocks: [[...at(3.0, 0.42), 2.1, 0.3], [...at(2.9, -0.38), 2.5, 2.0], [...at(2.7, 1.2), 1.6, 4.1], [...at(2.8, -1.25), 1.8, 5.5],
      [...at(2.9, 2.4), 1.9, 1.4], [...at(2.8, -2.5), 1.7, 3.3], [...at(2.6, 3.3), 2.2, 0.7],
      [...at(4.6, 0.75), 0.7, 1], [...at(4.3, -0.6), 0.6, 2], [...at(5.3, 0.25), 0.45, 3], [...at(4.8, 1.7), 0.6, 4],
      [...at(4.9, -1.8), 0.55, 5], [...at(5.0, 2.8), 0.5, 6], [...at(4.5, -2.9), 0.65, 0.5], [...at(3.7, -0.2), 0.5, 2.5]],
    bushes: [[0, 0, 1.3, 3.3, PLANT.green], [...at(1.5, 1.4), 1.1, 3.0, PLANT.pink], [...at(1.5, -1.3), 1.1, 3.1, PLANT.red],
      [...at(1.6, 3.2), 1.2, 2.9, PLANT.lime], [...at(1.4, 2.2), 1.0, 2.6, PLANT.dark], [...at(1.5, -2.3), 1.0, 2.7, PLANT.olive],
      [...at(1.9, 0.75), 0.8, 2.2, PLANT.lime], [...at(1.9, -0.7), 0.8, 2.3, PLANT.red]],
    hair: [[...at(2.5, 0.1), 0.5, 25], [...at(3.6, 0.9), 0.6, 30], [...at(3.5, -0.9), 0.6, 30],
      [...at(3.4, 2.0), 0.6, 25], [...at(3.4, -2.0), 0.6, 25], [...at(3.3, 3.0), 0.6, 25]],
  });

  const [stoneX, stoneZ] = at(2.9, -0.38);   // the tallest stone, right of the path
  maharaAnchors.stone = V(stoneX, soilY(stoneX, stoneZ) + 1.9, stoneZ);
  maharaAnchors.bush = V(0, soilY(0, 0) + 2.9, 0);   // the central bush

  // four species, one school each, circling the bushes a quarter turn apart at their own heights (same speed, so
  // the schools never meet). School size grows with fish size, keeping about a body length between fish.
  // CUSTOMISE: [species, count, fish length in metres, swimming height]
  const maharaSchools = [['rummynose', 40, 0.72, 4.3], ['cardinal', 45, 0.64, 3.9], ['ember', 45, 0.5, 5.4], ['harlequin', 30, 0.78, 4.9]].map(([kind, n, size, y0], k) => {
    const im = makeSchool(n, 3 + k, size, 1, kind);
    im.name = 'MaharaFish';
    mahara.add(im);
    const leader = (t) => {
      const a = k * 1.57 + t * 0.1 + 0.25 * Math.sin(t * 0.21 + k);
      const r = 4.0 + 0.2 * Math.sin(t * 0.23 + k), y = y0 + 0.4 * Math.sin(t * 0.15 + 1.9 * k);
      return V(Math.cos(a) * r, y, Math.sin(a) * r);
    };
    return { im, leader, spread: [size * 2.6, size * 0.9, size * 1.6] };
  });
  maharaAnim.fish = (time) => maharaSchools.forEach((f) => swimSchools(f.im, time, [f.leader], f.spread));

  // rising bubbles
  const B = 140, bPos = new Float32Array(B * 3), bSeed = Array.from({ length: B }, () => [rnd(), rnd(), rnd()]);
  const bGeo = new THREE.BufferGeometry();
  bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
  const bubbles = new THREE.Points(bGeo, new THREE.PointsMaterial({ color: 0xe8fbff, size: 0.09, transparent: true, opacity: 0.8, depthWrite: false }));
  bubbles.frustumCulled = false;
  mahara.add(bubbles);
  maharaAnim.bubbles = (time) => {
    for (let i = 0; i < B; i++) {
      const [a, r, s] = bSeed[i];
      const y = ((time * (0.3 + s * 0.4) + a) % 1) * H;
      bPos[i * 3] = Math.cos(a * TAU) * r * (TR - 1) + Math.sin(time * 2 + i) * 0.05;
      bPos[i * 3 + 1] = y;
      bPos[i * 3 + 2] = Math.sin(a * TAU) * r * (TR - 1);
    }
    bGeo.attributes.position.needsUpdate = true;
  };

  // tables in a ring around the tank, with velvet chairs
  const tops = [], legs = [], chairs = [];
  const T = 10;
  for (let i = 0; i < T; i++) {
    const a = (i / T) * TAU + 0.15, tx = Math.cos(a) * 11.5, tz = Math.sin(a) * 11.5;
    tables.push(V(tx, 1.0, tz));
    for (let k = 0; k < 3; k++) {
      const ca = a + Math.PI + (k - 1) * 0.9 + Math.PI; // around the table, away from the tank side
      const cx = tx + Math.cos(ca) * 1.45, cz = tz + Math.sin(ca) * 1.45;
      chairs.push({ p: V(cx, 0.48, cz), s: V(0.75, 0.22, 0.75), ry: Math.PI / 2 - ca });
      chairs.push({ p: V(cx + Math.cos(ca) * 0.36, 1.25, cz + Math.sin(ca) * 0.36), s: V(0.75, 1.75, 0.16), ry: Math.PI / 2 - ca });
    }
    tops.push({ p: V(tx, 0.95, tz) });
    legs.push({ p: V(tx, 0.45, tz) });
  }
  const topIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.05, 1.05, 0.1, 28), std(0x3a1a0c, { roughness: 0.18, metalness: 0.1 }), T);
  const legIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.3, 0.9, 10), goldMat, T);
  tops.forEach((t, i) => { topIM.setMatrixAt(i, new THREE.Matrix4().makeTranslation(t.p.x, t.p.y, t.p.z)); legIM.setMatrixAt(i, new THREE.Matrix4().makeTranslation(legs[i].p.x, legs[i].p.y, legs[i].p.z)); });
  topIM.computeBoundingSphere(); legIM.computeBoundingSphere();
  mahara.add(topIM, legIM, boxes('MaharaChairs', chairs, std(0xb3141f, { roughness: 0.9 })));

  const mHemi = new THREE.HemisphereLight(0x2f6a9a, 0x05080f, 0.6);
  const mTank = new THREE.PointLight(0x56d6ff, 0.9, 26, 0);
  mTank.position.set(0, 4, 0);
  const mWarm = new THREE.PointLight(0xffb85c, 0.7, 30, 0);
  mWarm.position.set(0, 5.5, 0);
  // aquarium lamp: a white downlight over the tank, so the plants read green rather than restaurant-blue
  const mLamp = new THREE.SpotLight(0xf3fff0, 3.2, 0, 0.78, 0.5, 0);
  mLamp.position.set(0, H + 0.6, 0);
  mLamp.target.position.set(0, 0, 0);
  mahara.add(mHemi, mTank, mWarm, mLamp, mLamp.target);
}
