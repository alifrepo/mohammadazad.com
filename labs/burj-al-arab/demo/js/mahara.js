"use strict";

const mahara = new THREE.Group;

mahara.name = "AlMaharaInterior";

const maharaAnim = {};

const tables = [];

const maharaAnchors = {};

{
  const R = 20, H = 6.5, TR = 6.5;
  const CA = Math.atan2(.51, .86);
  const HW = 2, HH = 4.2, DW = 1.3, DH = 3.6;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R, 72), causticFloorMat(1711384, 4179967, 18));
  floor.rotation.x = -Math.PI / 2;
  mahara.add(floor);
  const wallMat = std(6965792, {
    roughness: .35,
    metalness: .55,
    side: THREE.BackSide
  });
  const doorTheta = Math.atan2(Math.cos(CA), Math.sin(CA)), gap = (HW + .05) / R;
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 72, 1, true, doorTheta + gap, TAU - 2 * gap), wallMat);
  wall.position.y = H / 2;
  const overDoorMat = wallMat.clone();
  overDoorMat.side = THREE.DoubleSide;
  const overDoor = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H - HH, 6, 1, true, doorTheta - gap, 2 * gap), overDoorMat);
  overDoor.position.y = HH + (H - HH) / 2;
  const ceilMat = causticFloorMat(731758, 7330047, 24);
  ceilMat.side = THREE.DoubleSide;
  const ceil = new THREE.Mesh(new THREE.CircleGeometry(R, 72), ceilMat);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = H;
  mahara.add(wall, overDoor, ceil);
  [ [ R - .05, .12 ], [ R - .05, H - .15 ] ].forEach((([r, y]) => {
    const g = new THREE.TorusGeometry(r, .09, 6, 96);
    g.rotateX(Math.PI / 2);
    const t = new THREE.Mesh(g, goldMat);
    t.position.y = y;
    mahara.add(t);
  }));
  const coveGeo = new THREE.TorusGeometry(14, .14, 6, 96);
  coveGeo.rotateX(Math.PI / 2);
  const cove = new THREE.Mesh(coveGeo, new THREE.MeshBasicMaterial({
    color: 5625087
  }));
  cove.position.y = H - .25;
  mahara.add(cove);
  {
    const hall = new THREE.Group;
    hall.name = "MaharaEntrance";
    hall.rotation.y = -CA;
    const X0 = R - .1, X1 = R + 14, L = X1 - X0, XC = (X0 + X1) / 2;
    const plane = (w, h, mat, x, y, z, rx = 0, ry = 0) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, 0);
      return m;
    };
    const navy = std(1318986, {
      roughness: .18,
      metalness: .1
    });
    const wallBlue = std(990525, {
      roughness: .45,
      side: THREE.DoubleSide
    });
    hall.add(plane(L, 2 * HW, navy, XC, .005, 0, -Math.PI / 2), plane(L, 1.3, std(10231074, {
      roughness: .9
    }), XC, .012, 0, -Math.PI / 2));
    hall.add(plane(L, HH, wallBlue, XC, HH / 2, -HW), plane(L, HH, wallBlue, XC, HH / 2, HW));
    hall.add(plane(2 * HW, HH + HW, wallBlue, X1, (HH + HW) / 2, 0, 0, -Math.PI / 2));
    const vaultGeo = new THREE.CylinderGeometry(HW, HW, L, 24, 1, true, 0, Math.PI);
    vaultGeo.rotateZ(Math.PI / 2);
    const goldVault = goldMat.clone();
    goldVault.side = THREE.DoubleSide;
    const vault = new THREE.Mesh(vaultGeo, goldVault);
    vault.position.set(XC, HH, 0);
    hall.add(vault);
    const trim = [ {
      p: V(XC, .02, .68),
      s: V(L, .02, .08)
    }, {
      p: V(XC, .02, -.68),
      s: V(L, .02, .08)
    } ];
    for (let x = X0 + .8; x < X1; x += .7) for (const z of [ -HW + .06, HW - .06 ]) trim.push({
      p: V(x, HH / 2, z),
      s: V(.12, HH - .3, .1)
    });
    hall.add(boxes("PassageRibs", trim, goldMat));
    const portX = [ XC - 4.5, XC, XC + 4.5 ];
    const ports = new THREE.InstancedMesh(new THREE.CircleGeometry(.5, 32), new THREE.MeshBasicMaterial({
      color: 2793430
    }), portX.length * 2);
    const portRims = new THREE.InstancedMesh(new THREE.TorusGeometry(.55, .07, 8, 32), goldMat, portX.length * 2);
    portX.forEach(((x, i) => [ -1, 1 ].forEach(((sz, k) => {
      dummy.position.set(x, 1.9, sz * (HW - .08));
      dummy.rotation.set(0, sz > 0 ? Math.PI : 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      ports.setMatrixAt(i * 2 + k, dummy.matrix);
      portRims.setMatrixAt(i * 2 + k, dummy.matrix);
    }))));
    ports.computeBoundingSphere();
    portRims.computeBoundingSphere();
    const sconces = boxes("PassageSconces", [ XC - 2.25, XC + 2.25 ].flatMap((x => [ -1, 1 ].map((sz => ({
      p: V(x, 3, sz * (HW - .1)),
      s: V(.32, .14, .08)
    }))))), new THREE.MeshBasicMaterial({
      color: 16762746
    }));
    hall.add(ports, portRims, sconces);
    const gate = [ {
      p: V(X0, HH / 2, -(DW + HW) / 2),
      s: V(.3, HH, HW - DW)
    }, {
      p: V(X0, HH / 2, (DW + HW) / 2),
      s: V(.3, HH, HW - DW)
    }, {
      p: V(X0, (DH + HH) / 2, 0),
      s: V(.3, HH - DH, 2 * DW)
    } ];
    hall.add(boxes("MaharaGateWall", gate, std(1709072, {
      roughness: .4
    })));
    const frame = [ {
      p: V(X0 + .2, DH / 2, -DW - .15),
      s: V(.3, DH, .3)
    }, {
      p: V(X0 + .2, DH / 2, DW + .15),
      s: V(.3, DH, .3)
    }, {
      p: V(X0 + .2, DH + .12, 0),
      s: V(.3, .26, 2 * DW + .6)
    } ];
    for (let y = .2; y < DH; y += .34) for (const z of [ -DW - .15, DW + .15 ]) frame.push({
      p: V(X0 + .26, y, z),
      s: V(.3, .14, .42)
    });
    hall.add(boxes("MaharaGateFrame", frame, goldMat));
    const doorGlass = std(9422038, {
      transparent: true,
      opacity: .42,
      roughness: .05,
      metalness: .4,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const gateDoors = new THREE.Group, gateLeaves = [];
    const ST = .1, LH = DH - .01;
    for (const sz of [ -1, 1 ]) {
      const door = new THREE.Group;
      door.position.set(X0, 0, sz * DW);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(.03, LH - .36, DW - 2 * ST), doorGlass);
      pane.position.set(0, .24 + (LH - .36) / 2, -sz * DW / 2);
      const frame = [ {
        p: V(0, LH / 2, -sz * (ST / 2)),
        s: V(.08, LH, ST)
      }, {
        p: V(0, LH / 2, -sz * (DW - ST / 2)),
        s: V(.08, LH, ST)
      }, {
        p: V(0, .12 + .005, -sz * DW / 2),
        s: V(.08, .24, DW - 2 * ST)
      }, {
        p: V(0, LH - .06, -sz * DW / 2),
        s: V(.08, .12, DW - 2 * ST)
      }, {
        p: V(0, 1.15, -sz * DW / 2),
        s: V(.08, .06, DW - 2 * ST)
      }, {
        p: V(.09, 1.15, -sz * (DW - .24)),
        s: V(.04, .9, .04)
      } ];
      if (sz > 0) frame.push({
        p: V(.055, LH / 2, -DW),
        s: V(.03, LH, .1)
      });
      door.add(pane, boxes("MaharaDoorFrame", frame, goldMat));
      gateDoors.add(door);
      gateLeaves.push([ door, sz * 1.2 ]);
    }
    gateDoors.userData.setOpen = f => gateLeaves.forEach((([door, a]) => {
      door.rotation.y = a * f;
    }));
    hall.add(gateDoors);
    swingDoors.push({
      stop: "maharaGate",
      door: gateDoors,
      f: 0
    });
    const signCv = document.createElement("canvas");
    signCv.width = 1024;
    signCv.height = 160;
    const signTex = new THREE.CanvasTexture(signCv);
    signTex.colorSpace = THREE.SRGBColorSpace;
    const drawSign = () => {
      const g = signCv.getContext("2d");
      g.fillStyle = "#16110a";
      g.fillRect(0, 0, 1024, 160);
      g.strokeStyle = "#d9b44a";
      g.lineWidth = 6;
      g.strokeRect(10, 10, 1004, 140);
      g.fillStyle = "#e2bd57";
      g.textBaseline = "middle";
      g.font = '600 74px Jura, "Helvetica Neue", Arial, sans-serif';
      g.textAlign = "left";
      g.fillText("AL MAHARA", 60, 84);
      g.font = '700 80px "Aref Ruqaa", "Noto Naskh Arabic", serif';
      g.textAlign = "right";
      g.fillText("المحارة", 964, 76);
      signTex.needsUpdate = true;
    };
    drawSign();
    document.fonts?.ready.then(drawSign);
    hall.add(plane(2 * DW + .5, .42, std(16777215, {
      map: signTex,
      roughness: .35,
      metalness: .3
    }), X0 + .17, DH + (HH - DH) / 2 + .05, 0, 0, Math.PI / 2));
    const warmA = new THREE.PointLight(16764810, 1.4, 10, 0), warmB = new THREE.PointLight(16764810, 1.1, 10, 0);
    warmA.position.set(X0 + 3, 3.4, 0);
    warmB.position.set(XC + 4, 3.4, 0);
    hall.add(warmA, warmB);
    mahara.add(hall);
    maharaAnchors.gate = V(Math.cos(CA) * R, 2.6, Math.sin(CA) * R);
    maharaAnchors.out = V(Math.cos(CA), 0, Math.sin(CA));
  }
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(TR, TR, H, 64, 1, true), waterMat);
  tank.position.y = H / 2;
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(TR + .05, TR + .05, H, 64, 1, true), tankGlass);
  glass.position.y = H / 2;
  mahara.add(tank, glass);
  const rnd = seeded(11);
  const at = (r, a) => [ Math.cos(CA + a) * r, Math.sin(CA + a) * r ];
  const soilY = (x, z) => .32 + .55 * (1 - smooth(Math.hypot(x, z) / TR)) + .05 * Math.sin(x * 1.3) * Math.sin(z * 1.1);
  const soilTop = new THREE.Mesh(surface(24, 96, ((v, u, p) => {
    const r = v * (TR - .02), a = u * TAU;
    p.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    p.y = soilY(p.x, p.z);
  })), soilTopMat);
  const soilBand = new THREE.Mesh(soilSpeckle(surface(4, 192, ((v, u, p) => {
    const a = u * TAU, r = TR - .02;
    p.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    p.y = v * soilY(p.x, p.z);
  }))), soilMat);
  soilTop.name = soilBand.name = "AquaSoil";
  mahara.add(soilTop, soilBand);
  buildAquascape(mahara, {
    seed: 47,
    tufts: 5600,
    tuftScale: 1.5,
    inside: (x, z) => Math.hypot(x, z) < TR - .12,
    bounds: [ -TR, TR, -TR, TR ],
    soilY: soilY,
    path: [ at(6.4, .05), at(4.6, -.12), at(3.2, .06), at(2.2, -.02) ],
    pathW: .9,
    rocks: [ [ ...at(3, .42), 2.1, .3 ], [ ...at(2.9, -.38), 2.5, 2 ], [ ...at(2.7, 1.2), 1.6, 4.1 ], [ ...at(2.8, -1.25), 1.8, 5.5 ], [ ...at(2.9, 2.4), 1.9, 1.4 ], [ ...at(2.8, -2.5), 1.7, 3.3 ], [ ...at(2.6, 3.3), 2.2, .7 ], [ ...at(4.6, .75), .7, 1 ], [ ...at(4.3, -.6), .6, 2 ], [ ...at(5.3, .25), .45, 3 ], [ ...at(4.8, 1.7), .6, 4 ], [ ...at(4.9, -1.8), .55, 5 ], [ ...at(5, 2.8), .5, 6 ], [ ...at(4.5, -2.9), .65, .5 ], [ ...at(3.7, -.2), .5, 2.5 ] ],
    bushes: [ [ 0, 0, 1.3, 3.3, PLANT.green ], [ ...at(1.5, 1.4), 1.1, 3, PLANT.pink ], [ ...at(1.5, -1.3), 1.1, 3.1, PLANT.red ], [ ...at(1.6, 3.2), 1.2, 2.9, PLANT.lime ], [ ...at(1.4, 2.2), 1, 2.6, PLANT.dark ], [ ...at(1.5, -2.3), 1, 2.7, PLANT.olive ], [ ...at(1.9, .75), .8, 2.2, PLANT.lime ], [ ...at(1.9, -.7), .8, 2.3, PLANT.red ] ],
    hair: [ [ ...at(2.5, .1), .5, 25 ], [ ...at(3.6, .9), .6, 30 ], [ ...at(3.5, -.9), .6, 30 ], [ ...at(3.4, 2), .6, 25 ], [ ...at(3.4, -2), .6, 25 ], [ ...at(3.3, 3), .6, 25 ] ]
  });
  const [stoneX, stoneZ] = at(2.9, -.38);
  maharaAnchors.stone = V(stoneX, soilY(stoneX, stoneZ) + 1.9, stoneZ);
  maharaAnchors.bush = V(0, soilY(0, 0) + 2.9, 0);
  const maharaSchools = [ [ "rummynose", 40, .72, 4.3 ], [ "cardinal", 45, .64, 3.9 ], [ "ember", 45, .5, 5.4 ], [ "harlequin", 30, .78, 4.9 ] ].map((([kind, n, size, y0], k) => {
    const im = makeSchool(n, 3 + k, size, 1, kind);
    im.name = "MaharaFish";
    mahara.add(im);
    const leader = t => {
      const a = k * 1.57 + t * .1 + .25 * Math.sin(t * .21 + k);
      const r = 4 + .2 * Math.sin(t * .23 + k), y = y0 + .4 * Math.sin(t * .15 + 1.9 * k);
      return V(Math.cos(a) * r, y, Math.sin(a) * r);
    };
    return {
      im: im,
      leader: leader,
      spread: [ size * 2.6, size * .9, size * 1.6 ]
    };
  }));
  maharaAnim.fish = time => maharaSchools.forEach((f => swimSchools(f.im, time, [ f.leader ], f.spread)));
  const B = 140, bPos = new Float32Array(B * 3), bSeed = Array.from({
    length: B
  }, (() => [ rnd(), rnd(), rnd() ]));
  const bGeo = new THREE.BufferGeometry;
  bGeo.setAttribute("position", new THREE.BufferAttribute(bPos, 3));
  const bubbles = new THREE.Points(bGeo, new THREE.PointsMaterial({
    color: 15268863,
    size: .09,
    transparent: true,
    opacity: .8,
    depthWrite: false
  }));
  bubbles.frustumCulled = false;
  mahara.add(bubbles);
  maharaAnim.bubbles = time => {
    for (let i = 0; i < B; i++) {
      const [a, r, s] = bSeed[i];
      const y = (time * (.3 + s * .4) + a) % 1 * H;
      bPos[i * 3] = Math.cos(a * TAU) * r * (TR - 1) + Math.sin(time * 2 + i) * .05;
      bPos[i * 3 + 1] = y;
      bPos[i * 3 + 2] = Math.sin(a * TAU) * r * (TR - 1);
    }
    bGeo.attributes.position.needsUpdate = true;
  };
  const tops = [], legs = [], chairs = [];
  const T = 10;
  for (let i = 0; i < T; i++) {
    const a = i / T * TAU + .15, tx = Math.cos(a) * 11.5, tz = Math.sin(a) * 11.5;
    tables.push(V(tx, 1, tz));
    for (let k = 0; k < 3; k++) {
      const ca = a + Math.PI + (k - 1) * .9 + Math.PI;
      const cx = tx + Math.cos(ca) * 1.45, cz = tz + Math.sin(ca) * 1.45;
      chairs.push({
        p: V(cx, .48, cz),
        s: V(.75, .22, .75),
        ry: Math.PI / 2 - ca
      });
      chairs.push({
        p: V(cx + Math.cos(ca) * .36, 1.25, cz + Math.sin(ca) * .36),
        s: V(.75, 1.75, .16),
        ry: Math.PI / 2 - ca
      });
    }
    tops.push({
      p: V(tx, .95, tz)
    });
    legs.push({
      p: V(tx, .45, tz)
    });
  }
  const topIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.05, 1.05, .1, 28), std(3807756, {
    roughness: .18,
    metalness: .1
  }), T);
  const legIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(.12, .3, .9, 10), goldMat, T);
  tops.forEach(((t, i) => {
    topIM.setMatrixAt(i, (new THREE.Matrix4).makeTranslation(t.p.x, t.p.y, t.p.z));
    legIM.setMatrixAt(i, (new THREE.Matrix4).makeTranslation(legs[i].p.x, legs[i].p.y, legs[i].p.z));
  }));
  topIM.computeBoundingSphere();
  legIM.computeBoundingSphere();
  mahara.add(topIM, legIM, boxes("MaharaChairs", chairs, std(11736095, {
    roughness: .9
  })));
  const mHemi = new THREE.HemisphereLight(3107482, 329743, .6);
  const mTank = new THREE.PointLight(5691135, .9, 26, 0);
  mTank.position.set(0, 4, 0);
  const mWarm = new THREE.PointLight(16758876, .7, 30, 0);
  mWarm.position.set(0, 5.5, 0);
  const mLamp = new THREE.SpotLight(15990768, 3.2, 0, .78, .5, 0);
  mLamp.position.set(0, H + .6, 0);
  mLamp.target.position.set(0, 0, 0);
  mahara.add(mHemi, mTank, mWarm, mLamp, mLamp.target);
}