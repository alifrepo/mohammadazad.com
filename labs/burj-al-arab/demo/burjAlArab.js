import * as THREE from "three";

export function createBurjAlArab(options = {}) {
  const cfg = {
    islandHeight: 7,
    roofHeight: 195,
    archTop: 259,
    mastTop: 321,
    baseDepth: 87,
    baseHalfWidth: 34,
    sailPanels: 13,
    props: true,
    seed: 1999,
    ...options
  };
  const ROOF = cfg.roofHeight;
  const ARCH = cfg.archTop;
  const DECK = cfg.islandHeight;
  const SPIRE = cfg.mastTop - DECK;
  const DS = cfg.baseDepth / 87;
  const TOWER_Z = -20;
  const V3 = THREE.Vector3;
  const std = (name, color, o = {}) => new THREE.MeshStandardMaterial({
    name: name,
    color: color,
    roughness: .8,
    metalness: 0,
    ...o
  });
  const materials = {
    white: std("ArchitecturalWhite", 16777215, {
      roughness: .3
    }),
    sail: std("TeflonSailFabric", 16777215, {
      roughness: .3,
      side: THREE.DoubleSide
    }),
    glass: std("BlueGlass", 3105720, {
      transparent: true,
      opacity: .85,
      roughness: .1,
      metalness: .35,
      side: THREE.DoubleSide
    }),
    metal: std("IndustrialMetal", 7829367, {
      metalness: .7,
      roughness: .4
    }),
    deck: std("SandAndRoofDeck", 15129019, {
      roughness: .85
    }),
    concrete: std("PrecastConcrete", 13355716, {
      roughness: .9
    }),
    rock: std("Stone", 9077108, {
      roughness: .95,
      flatShading: true
    }),
    dark: std("DarkStoneAndGlass", 2304046, {
      roughness: .35,
      metalness: .2
    }),
    grass: std("Lawn", 6265404, {
      roughness: 1
    }),
    paving: std("PromenadePaving", 12885368, {
      roughness: .9
    }),
    water: std("PoolWater", 6279382, {
      roughness: .08,
      metalness: .1
    }),
    wood: std("TeakAndTrunk", 9067061, {
      roughness: .8
    }),
    foliage: std("PalmFronds", 4028974, {
      roughness: .85,
      side: THREE.DoubleSide
    }),
    helipad: std("HelipadPaint", 4157278, {
      roughness: .7
    }),
    marking: std("MarkingYellow", 15782458, {
      roughness: .6
    }),
    accent: std("MarkingRed", 13643818, {
      roughness: .6
    })
  };
  const unitStrut = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true);
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const UP = new V3(0, 1, 0);
  const _m = new THREE.Matrix4;
  const _q = new THREE.Quaternion;
  const _p = new V3;
  const _s = new V3;
  const _d = new V3;
  const _e = new THREE.Euler;
  const mesh = (name, geometry, material) => {
    const m = new THREE.Mesh(geometry, material);
    m.name = name;
    return m;
  };
  const group = (name, ...children) => {
    const g = new THREE.Group;
    g.name = name;
    if (children.length) g.add(...children);
    return g;
  };
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp01 = x => Math.min(1, Math.max(0, x));
  const smooth = x => {
    x = clamp01(x);
    return x * x * (3 - 2 * x);
  };
  const strutInstances = (name, segments, material) => {
    const im = new THREE.InstancedMesh(unitStrut, material, segments.length);
    im.name = name;
    segments.forEach((([a, b, r], i) => {
      _d.subVectors(b, a);
      const len = _d.length() || .001;
      _q.setFromUnitVectors(UP, _d.divideScalar(len));
      _p.addVectors(a, b).multiplyScalar(.5);
      im.setMatrixAt(i, _m.compose(_p, _q, _s.set(r, len, r)));
    }));
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    return im;
  };
  const instances = (name, geometry, material, list) => {
    const im = new THREE.InstancedMesh(geometry, material, list.length);
    im.name = name;
    list.forEach(((b, i) => {
      if (b.q) _q.copy(b.q); else _q.setFromEuler(_e.set(b.rx || 0, b.ry || 0, b.rz || 0));
      im.setMatrixAt(i, _m.compose(b.p, _q, b.s || _s.set(1, 1, 1)));
    }));
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    return im;
  };
  const boxInstances = (name, list, material) => instances(name, unitBox, material, list);
  const spanBox = (a, b, h, d, n = null, off = 0) => ({
    p: a.clone().add(b).multiplyScalar(.5).addScaledVector(n || UP, n ? off : 0),
    s: new V3(a.distanceTo(b), h, d),
    ry: Math.atan2(-(b.z - a.z), b.x - a.x)
  });
  const merge = geos => {
    const parts = geos.map((g => g.index ? g.toNonIndexed() : g));
    parts.forEach((g => {
      if (!g.attributes.normal) g.computeVertexNormals();
    }));
    const n = parts.reduce(((s, g) => s + g.attributes.position.count), 0);
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    let o = 0;
    parts.forEach((g => {
      pos.set(g.attributes.position.array, o * 3);
      nor.set(g.attributes.normal.array, o * 3);
      if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
      o += g.attributes.position.count;
    }));
    geos.forEach((g => g.dispose()));
    parts.forEach((g => g.dispose()));
    const out = new THREE.BufferGeometry;
    out.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    out.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    out.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    return out;
  };
  const parametricSurface = (rows, cols, fn) => {
    const pos = new Float32Array((rows + 1) * (cols + 1) * 3);
    const uv = new Float32Array((rows + 1) * (cols + 1) * 2);
    const p = new V3;
    for (let i = 0, k = 0; i <= rows; i++) {
      for (let j = 0; j <= cols; j++, k++) {
        fn(i / rows, j / cols, p);
        pos.set([ p.x, p.y, p.z ], k * 3);
        uv.set([ j / cols, i / rows ], k * 2);
      }
    }
    const index = [];
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const a = i * (cols + 1) + j, b = a + cols + 1;
        index.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
    const g = new THREE.BufferGeometry;
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.setIndex(index);
    g.computeVertexNormals();
    return g;
  };
  const profile = pts => x => {
    const n = pts.length;
    if (x <= pts[0][0]) return pts[0][1];
    if (x >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0;
    while (x > pts[i + 1][0]) i++;
    const p0 = pts[Math.max(i - 1, 0)][1], p1 = pts[i][1], p2 = pts[i + 1][1], p3 = pts[Math.min(i + 2, n - 1)][1];
    const u = (x - pts[i][0]) / (pts[i + 1][0] - pts[i][0]);
    return .5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);
  };
  const outline = (ctrl, n) => {
    let pts = new THREE.CatmullRomCurve3(ctrl.map((([x, z]) => new V3(x, 0, z))), true, "centripetal").getSpacedPoints(n).slice(0, n);
    let area2 = 0;
    pts.forEach(((p, i) => {
      const q = pts[(i + 1) % n];
      area2 += p.x * q.z - q.x * p.z;
    }));
    if (area2 > 0) pts = pts.reverse();
    return pts.map(((p, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
      const tx = b.x - a.x, tz = b.z - a.z, l = Math.hypot(tx, tz) || 1;
      return {
        x: p.x,
        z: p.z,
        nx: -tz / l,
        nz: tx / l
      };
    }));
  };
  const offsetPts = (samples, d) => samples.map((s => [ s.x + s.nx * d, s.z + s.nz * d ]));
  const insidePoly = (pts, x, z) => {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, zi] = pts[i], [xj, zj] = pts[j];
      if (zi > z !== zj > z && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
    }
    return inside;
  };
  const planShape = pts => {
    const s = new THREE.Shape;
    pts.forEach((([x, z], i) => i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
    s.closePath();
    return s;
  };
  const slabGeo = (shape, y0, h, bevel = 0) => {
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: h,
      curveSegments: 18,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2
    });
    g.rotateX(-Math.PI / 2);
    g.translate(0, y0, 0);
    return g;
  };
  const sweepClosed = (samples, prof) => parametricSurface(samples.length, prof.length - 1, ((v, u, p) => {
    const s = samples[Math.round(v * samples.length) % samples.length];
    const [o, y] = prof[Math.round(u * (prof.length - 1))];
    p.set(s.x + s.nx * o, y, s.z + s.nz * o);
  }));
  let seed = cfg.seed >>> 0;
  const rand = () => {
    seed = seed + 1831565813 >>> 0;
    let t = seed;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const frontRaw = profile([ [ 0, 84 ], [ .22, 87 ], [ .45, 87.5 ], [ .61, 85 ], [ .765, 78 ], [ .89, 68 ], [ .97, 57 ], [ 1, 51 ] ]);
  const frontZ = t => frontRaw(t) * DS;
  const halfW = t => cfg.baseHalfWidth * (1 - .14 * clamp01(t) ** 2);
  const backW = () => 9;
  const sailW = t => halfW(t) * (.66 - .18 * clamp01(t) ** 2);
  const stripD = t => .32 * (halfW(t) - sailW(t));
  const bowAt = t => .2 * sailW(t);
  const SAIL_BASE = 11;
  const SAIL_TOP = ROOF - 6;
  const SPINE_DEPTH = 14;
  const wallPoint = (side, t, u, out = new V3) => out.set(side * (backW(t) + u * (halfW(t) - backW(t))), t * ROOF, u * frontZ(t));
  const wallXAtZ = (t, z) => backW(t) + (halfW(t) - backW(t)) * clamp01(z / frontZ(t));
  const wallNormal = (side, t, out = new V3) => {
    const dw = halfW(t) - backW(t), f = frontZ(t), L = Math.hypot(dw, f);
    return out.set(side * f / L, 0, -dw / L);
  };
  const surfacePoint = (side, y, z, off = 0, out = new V3) => {
    const t = y / ROOF;
    return out.set(side * wallXAtZ(t, z), y, z).addScaledVector(wallNormal(side, t), off);
  };
  const stripPoint = (side, t, u, out = new V3) => out.set(side * lerp(halfW(t), sailW(t), u), t * ROOF, frontZ(t) + u * stripD(t));
  const stripNormal = (side, t, out = new V3) => {
    const dx = sailW(t) - halfW(t), dz = stripD(t), L = Math.hypot(dx, dz);
    return out.set(side * dz / L, 0, -dx / L);
  };
  const sailPoint = (s, t, extra = 0, out = new V3) => out.set(s * sailW(t), t * ROOF, frontZ(t) + stripD(t) + (1 - s * s) * (bowAt(t) + extra));
  const burjAlArab = group("burjAlArab");
  const tower = group("Tower");
  tower.position.set(0, DECK, TOWER_Z);
  const anchors = {};
  {
    const half = [ [ 0, -96 ], [ 30, -88 ], [ 55, -62 ], [ 72, -25 ], [ 90, 22 ], [ 103, 72 ], [ 101, 112 ], [ 80, 134 ], [ 40, 143 ] ];
    const ISLAND = [ ...half, [ 0, 145 ], ...half.slice(1).reverse().map((([x, z]) => [ -x, z ])) ];
    const edge = outline(ISLAND, 220);
    const edgePts = offsetPts(edge, 0);
    const deck = mesh("IslandDeck", slabGeo(planShape(edgePts), -4, DECK + 4), materials.concrete);
    const curb = mesh("IslandCurb", sweepClosed(edge, [ [ -.9, DECK ], [ -.9, DECK + 1 ], [ .25, DECK + 1 ], [ .25, DECK ] ]), materials.concrete);
    const promenadePts = offsetPts(edge, -.9);
    const lawnPts = offsetPts(edge, -8.5);
    const promenade = mesh("IslandPromenade", slabGeo(planShape(promenadePts), DECK, .22), materials.paving);
    const lawn = mesh("IslandLawn", slabGeo(planShape(lawnPts), DECK, .38), materials.grass);
    const RUN = 17, TOE = -4.5;
    const revetment = mesh("IslandRevetment", sweepClosed(edge, [ [ .2, DECK - .1 ], [ RUN, TOE ] ]), materials.rock);
    const slopeL = Math.hypot(RUN - .2, DECK - .1 - TOE);
    const slopeN = (nx, nz) => new V3(nx * (DECK - .1 - TOE), RUN - .2, nz * (DECK - .1 - TOE)).normalize();
    const edgeCurve = new THREE.CatmullRomCurve3(edge.map((s => new V3(s.x, 0, s.z))), true);
    const P0 = edgeCurve.getLength();
    const units = [];
    const ROWS = Math.floor(slopeL / 2);
    for (let r = 0; r < ROWS; r++) {
      const f = (r + .5) / ROWS;
      const off = lerp(.2, RUN, f), y = lerp(DECK - .1, TOE, f);
      const count = Math.floor((P0 + 2 * Math.PI * off) / 2);
      for (let k = 0; k < count; k++) {
        const u = (k + r % 2 * .5) / count;
        const pt = edgeCurve.getPointAt(u), tg = edgeCurve.getTangentAt(u);
        let nx = -tg.z, nz = tg.x;
        if (nx * pt.x + nz * (pt.z - 20) < 0) {
          nx = -nx;
          nz = -nz;
        }
        const n = slopeN(nx, nz);
        units.push({
          p: new V3(pt.x + nx * off, y, pt.z + nz * off).addScaledVector(n, .2),
          q: (new THREE.Quaternion).setFromUnitVectors(UP, n)
        });
      }
    }
    const unitGeo = new THREE.CylinderGeometry(.98, .98, .7, 8);
    const holeGeo = new THREE.CircleGeometry(.46, 10);
    holeGeo.rotateX(-Math.PI / 2);
    holeGeo.translate(0, .36, 0);
    const armour = instances("IslandBreakwaterRocks", unitGeo, materials.concrete, units);
    const armourHoles = instances("IslandArmourHoles", holeGeo, materials.dark, units);
    const PLAZA = new V3(0, 0, 100);
    const plazaPts = [];
    const tongue = Math.asin(7 / 29);
    for (let i = 0; i <= 48; i++) {
      const a = lerp(Math.PI / 2 + tongue, Math.PI / 2 + 2 * Math.PI - tongue, i / 48);
      plazaPts.push([ PLAZA.x + Math.cos(a) * 29, PLAZA.z + Math.sin(a) * 29 ]);
    }
    plazaPts.push([ 7, 147 ], [ -7, 147 ]);
    const apronLocal = [ [ -14, -17 ], [ -(cfg.baseHalfWidth + 5), frontZ(0) + 1 ], [ -sailW(0), frontZ(0) + stripD(0) + 6 ], [ 0, frontZ(0) + stripD(0) + bowAt(0) + 7 ], [ sailW(0), frontZ(0) + stripD(0) + 6 ], [ cfg.baseHalfWidth + 5, frontZ(0) + 1 ], [ 14, -17 ] ];
    const apronPts = apronLocal.map((([x, z]) => [ x, z + TOWER_Z ]));
    const plaza = mesh("IslandPlaza", merge([ slabGeo(planShape(plazaPts), DECK, .5), slabGeo(planShape(apronPts), DECK, .46) ]), materials.concrete);
    const FB = 7.8, FWALL = 1, CB = 5.6, CT = 3.4, CH = 4.6, COURSES = 9;
    const basin = mesh("IslandFountainBasin", new THREE.CylinderGeometry(FB, FB + .2, FWALL, 56), materials.dark);
    basin.position.set(PLAZA.x, DECK + .5 + FWALL / 2, PLAZA.z);
    const coneProfile = [];
    for (let i = 0; i < COURSES; i++) {
      const r = CB - (CB - CT) * i / COURSES;
      coneProfile.push(new THREE.Vector2(r, CH * i / COURSES), new THREE.Vector2(r, CH * (i + 1) / COURSES));
    }
    coneProfile.push(new THREE.Vector2(0, CH));
    const coneGeo = new THREE.LatheGeometry(coneProfile, 48);
    coneGeo.translate(PLAZA.x, DECK + .5 + FWALL, PLAZA.z);
    const fountain = mesh("IslandFountain", coneGeo, materials.rock);
    const pondGeo = new THREE.CircleGeometry(FB - .5, 48);
    pondGeo.rotateX(-Math.PI / 2);
    pondGeo.translate(PLAZA.x, DECK + .5 + FWALL + .02, PLAZA.z);
    const pylons = boxInstances("IslandPylons", [ [ -17, 80 ], [ 17, 80 ], [ -25, 116 ], [ 25, 116 ] ].map((([x, z]) => ({
      p: new V3(x, DECK + 5, z),
      s: new V3(2.6, 9.5, 2.6)
    }))), materials.dark);
    const POOL = {
      x: 30,
      z: -58,
      rot: .55
    };
    const poolLocal = [ [ -15, 0 ], [ -12, -5.5 ], [ -4, -6 ], [ 3, -3.2 ], [ 9, -6.5 ], [ 15, -3.5 ], [ 15.5, 3 ], [ 10, 6.5 ], [ 1, 5 ], [ -7, 6.5 ], [ -13.5, 4.5 ] ];
    const cr = Math.cos(POOL.rot), sr = Math.sin(POOL.rot);
    const poolEdge = outline(poolLocal.map((([x, z]) => [ POOL.x + x * cr - z * sr, POOL.z + x * sr + z * cr ])), 90);
    const water = [ slabGeo(planShape(offsetPts(poolEdge, 0)), DECK, .62) ];
    const jac = new THREE.CircleGeometry(2.6, 24);
    jac.rotateX(-Math.PI / 2);
    jac.translate(POOL.x + 19 * cr, DECK + .75, POOL.z + 19 * sr);
    water.push(jac);
    const pool = mesh("IslandPool", merge(water), materials.water);
    const jacRing = new THREE.TorusGeometry(2.9, .35, 6, 28);
    jacRing.rotateX(Math.PI / 2);
    jacRing.translate(POOL.x + 19 * cr, DECK + .7, POOL.z + 19 * sr);
    const coping = mesh("IslandPoolCoping", merge([ sweepClosed(poolEdge, [ [ 0, DECK + .3 ], [ 0, DECK + .78 ], [ 1.3, DECK + .78 ], [ 1.3, DECK + .3 ] ]), jacRing ]), materials.concrete);
    const bridgeCurve = new THREE.CatmullRomCurve3([ new V3(0, DECK + .3, 140), new V3(-3, DECK + .4, 178), new V3(-28, DECK + .3, 232), new V3(-74, DECK, 292), new V3(-118, DECK - .5, 346), new V3(-136, DECK - .7, 372) ]);
    const SEG = 72, bridgeDeck = [], piers = [], rails = [];
    const side = new V3;
    for (let i = 0; i < SEG; i++) {
      const a = bridgeCurve.getPointAt(i / SEG), b = bridgeCurve.getPointAt((i + 1) / SEG);
      const mid = a.clone().add(b).multiplyScalar(.5);
      bridgeDeck.push({
        p: mid.clone().setY(mid.y - 1),
        s: new V3(a.distanceTo(b) + .3, 2, 10.5),
        ry: Math.atan2(-(b.z - a.z), b.x - a.x)
      });
      side.subVectors(b, a).setY(0).normalize();
      side.set(-side.z, 0, side.x);
      for (const sgn of [ -1, 1 ]) {
        const ra = a.clone().addScaledVector(side, sgn * 4.9), rb = b.clone().addScaledVector(side, sgn * 4.9);
        rails.push([ ra.clone().setY(a.y + 1.15), rb.clone().setY(b.y + 1.15), .08 ]);
        rails.push([ ra.clone().setY(a.y + .6), rb.clone().setY(b.y + .6), .04 ]);
        rails.push([ ra, ra.clone().setY(a.y + 1.15), .05 ]);
      }
      if (i % 7 === 3 && mid.z > 166) piers.push([ new V3(mid.x, -3, mid.z), new V3(mid.x, mid.y - 2, mid.z), 1.5 ]);
    }
    const end = bridgeCurve.getPointAt(1);
    bridgeDeck.push({
      p: new V3(end.x, end.y / 2 - .5, end.z + 4),
      s: new V3(14, end.y + 1, 10)
    });
    const bridge = boxInstances("IslandBridge", bridgeDeck, materials.white);
    const bridgeRailing = strutInstances("IslandBridgeRailing", rails, materials.white);
    const bridgePiers = strutInstances("IslandBridgePiers", piers, materials.concrete);
    const beach = mesh("Beach", new THREE.PlaneGeometry(3200, 360), materials.deck);
    beach.rotation.x = -Math.PI / 2;
    beach.position.set(160, .7, 540);
    const island = group("Island", deck, curb, promenade, lawn, revetment, armour, armourHoles, plaza, basin, fountain, mesh("IslandFountainWater", pondGeo, materials.water), pylons, pool, coping, bridge, bridgeRailing, bridgePiers, beach);
    if (cfg.props) {
      const towerZone = (x, z, pad) => {
        const zl = z - TOWER_Z;
        if (zl < -16 - pad || zl > frontZ(0) + stripD(0) + bowAt(0) + pad) return false;
        const w = zl <= 0 ? backW(0) : wallXAtZ(0, Math.min(zl, frontZ(0)));
        return Math.abs(x) < w + pad;
      };
      const inPlaza = (x, z, pad) => Math.hypot(x - PLAZA.x, z - PLAZA.z) < 29 + pad || Math.abs(x) < 7 + pad && z > 110;
      const nearPool = (x, z, pad) => Math.hypot(x - POOL.x, z - POOL.z) < 17 + pad;
      const lawnIn = offsetPts(edge, -11);
      const ok = (x, z, pad) => insidePoly(lawnIn, x, z) && !towerZone(x, z, pad) && !inPlaza(x, z, pad) && !nearPool(x, z, pad * .5);
      const palms = [];
      const ring = outline(ISLAND, 220).map((s => [ s.x - s.nx * 12, s.z - s.nz * 12 ]));
      let acc = 0, next = 0;
      ring.forEach(((p, i) => {
        const q = ring[(i + 1) % ring.length];
        if (acc >= next && ok(p[0], p[1], 6)) {
          palms.push(p);
          next = acc + 13 + rand() * 5;
        }
        acc += Math.hypot(q[0] - p[0], q[1] - p[1]);
      }));
      for (const sx of [ -1, 1 ]) {
        for (let k = 0; k < 9; k++) {
          const a = rand() * Math.PI * 2, r = 3 + rand() * 9;
          const x = sx * 44 + Math.cos(a) * r, z = 104 + Math.sin(a) * r * 1.3;
          if (insidePoly(lawnIn, x, z)) palms.push([ x, z ]);
        }
      }
      const trunkGeo = new THREE.CylinderGeometry(.26, .42, 1, 7);
      trunkGeo.translate(0, .5, 0);
      const crownGeo = (() => {
        const pos = [], idx = [];
        const F = 10, S = 5;
        for (let f = 0; f < F; f++) {
          const a = f / F * Math.PI * 2 + f % 2 * .25, ca = Math.cos(a), sa = Math.sin(a);
          const droop = .45 + f % 3 * .3, base = pos.length / 3;
          for (let k = 0; k <= S; k++) {
            const s = k / S, r = .3 + s * 4.4;
            const y = 1.9 * s - droop * 3.4 * s * s;
            const w = .85 * Math.sin(Math.PI * Math.min(1, s * 1.1 + .05)) + .04;
            pos.push(ca * r - sa * w, y, sa * r + ca * w, ca * r + sa * w, y, sa * r - ca * w);
          }
          for (let k = 0; k < S; k++) {
            const i0 = base + k * 2;
            idx.push(i0, i0 + 1, i0 + 2, i0 + 1, i0 + 3, i0 + 2);
          }
        }
        const g = new THREE.BufferGeometry;
        g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
        g.setIndex(idx);
        g.computeVertexNormals();
        return g;
      })();
      const trunks = [], crowns = [];
      palms.forEach((([x, z]) => {
        const h = 9 + rand() * 5, lx = (rand() - .5) * .12, lz = (rand() - .5) * .12;
        const q = (new THREE.Quaternion).setFromEuler(new THREE.Euler(lx, 0, lz));
        const base = new V3(x, DECK + .35, z);
        trunks.push({
          p: base,
          q: q,
          s: new V3(1, h, 1)
        });
        crowns.push({
          p: base.clone().addScaledVector(UP.clone().applyQuaternion(q), h),
          ry: rand() * 6.28,
          s: new V3(1, 1, 1).multiplyScalar(.9 + rand() * .3)
        });
      }));
      const loungers = [], umbrellas = [];
      const prom = outline(ISLAND, 330).map((s => ({
        x: s.x - s.nx * 4.4,
        z: s.z - s.nz * 4.4,
        nx: s.nx,
        nz: s.nz
      })));
      prom.forEach(((s, i) => {
        if (s.z > 30) return;
        if (towerZone(s.x, s.z, 4) || nearPool(s.x, s.z, -2)) return;
        loungers.push({
          p: new V3(s.x, DECK + .22, s.z),
          ry: Math.atan2(s.nx, s.nz)
        });
        if (i % 4 === 0) umbrellas.push({
          p: new V3(s.x - s.nx * 1.6, DECK + .22, s.z - s.nz * 1.6)
        });
      }));
      for (let z = -88; z < 28; z += 8) {
        for (let x = -84; x <= 84; x += 6.5) {
          if (!ok(x, z, 4)) continue;
          const ry = Math.atan2(x, z - TOWER_Z);
          const c = Math.cos(ry), sn = Math.sin(ry);
          for (const o of [ -.65, .65 ]) loungers.push({
            p: new V3(x + o * c, DECK + .38, z - o * sn),
            ry: ry
          });
          umbrellas.push({
            p: new V3(x - 1.4 * sn, DECK + .38, z - 1.4 * c)
          });
        }
      }
      const frameGeo = new THREE.BoxGeometry(.74, .3, 2);
      frameGeo.translate(0, .15, 0);
      const pad = new THREE.BoxGeometry(.66, .1, 1.3);
      pad.translate(0, .35, .33);
      const back = new THREE.BoxGeometry(.66, .1, .78);
      back.rotateX(.6);
      back.translate(0, .58, -.6);
      const cushionGeo = merge([ pad, back ]);
      const canopyGeo = new THREE.ConeGeometry(2.3, .55, 4, 1, true);
      canopyGeo.rotateY(Math.PI / 4);
      canopyGeo.translate(0, 2.6, 0);
      const poleGeo = new THREE.CylinderGeometry(.05, .05, 2.6, 5);
      poleGeo.translate(0, 1.3, 0);
      island.add(instances("IslandPalmTrunks", trunkGeo, materials.wood, trunks), instances("IslandPalmFronds", crownGeo, materials.foliage, crowns), instances("IslandLoungerFrames", frameGeo, materials.wood, loungers), instances("IslandLoungerCushions", cushionGeo, materials.white, loungers), instances("IslandUmbrellas", canopyGeo, materials.sail, umbrellas), instances("IslandUmbrellaPoles", poleGeo, materials.metal, umbrellas));
    }
    burjAlArab.add(island);
    anchors.bridge = bridgeCurve.getPointAt(.2).add(new V3(0, 3, 0));
    anchors.pool = new V3(POOL.x, DECK + 1.5, POOL.z);
    anchors.fountain = new V3(PLAZA.x, DECK + 5, PLAZA.z);
    const rv = edge.filter((s => s.x > 0)).reduce(((best, s) => Math.abs(s.z - 48) < Math.abs(best.z - 48) ? s : best));
    anchors.revetment = new V3(rv.x + rv.nx * 8, DECK - 4, rv.z + rv.nz * 8);
  }
  {
    const H = ROOF + 4;
    const D = SPINE_DEPTH;
    const lower = boxInstances("Spine", [ -1, 1 ].map((sx => ({
      p: new V3(sx * 6.5, H / 2, -D / 2),
      s: new V3(5, H, D)
    }))), materials.white);
    const glassBox = (w, d, x, z) => {
      const g = new THREE.BoxGeometry(w, H, d);
      g.translate(x, H / 2, z);
      return g;
    };
    const strip = mesh("SpineGlass", merge([ glassBox(8, D - 1.4, 0, -D / 2 - .1), glassBox(.4, 6, -9.1, -D + 3.2), glassBox(.4, 6, 9.1, -D + 3.2) ]), materials.glass);
    const butShape = new THREE.Shape;
    butShape.moveTo(D, 0);
    butShape.lineTo(D + 10, 0);
    butShape.lineTo(D, 28);
    butShape.closePath();
    const buttress = [ -1, 1 ].map((sx => {
      const g = new THREE.ExtrudeGeometry(butShape, {
        depth: 5,
        bevelEnabled: false
      });
      g.rotateY(Math.PI / 2);
      g.translate(sx > 0 ? 4 : -9, 0, 0);
      return g;
    }));
    const buttresses = mesh("SpineButtresses", merge(buttress), materials.white);
    const drum = mesh("SpineBaseDrum", new THREE.CylinderGeometry(6.5, 6.5, 26, 36), materials.glass);
    drum.position.set(0, 13, -D + 1);
    const canopyPts = [ [ -22, -D + 4 ], [ 22, -D + 4 ], [ 4, -D - 34 ], [ -4, -D - 34 ] ];
    const canopy = mesh("SpineCanopy", slabGeo(planShape(canopyPts), 9.5, .7), materials.white);
    const colH = ARCH - ROOF + 3;
    const cols = [ -1, 1 ].map((sx => ({
      p: new V3(sx * 6, ROOF + colH / 2, -D / 2),
      s: new V3(4.6, colH, D - 2)
    })));
    const rungs = [];
    for (let y = ROOF + 6; y < ARCH - 3; y += 6.5) rungs.push({
      p: new V3(0, y, -D / 2),
      s: new V3(8, 1.1, D - 5)
    });
    const head = [ {
      p: new V3(0, ARCH, -D / 2),
      s: new V3(16, 5, D - 1)
    } ];
    const upper = boxInstances("MastColumns", cols.concat(rungs, head), materials.white);
    const spireLen = SPIRE - ARCH - 2;
    const spire = mesh("Mast", new THREE.CylinderGeometry(.45, 1.7, spireLen, 16, 1), materials.white);
    spire.position.set(0, ARCH + 2 + spireLen / 2, -D / 2);
    tower.add(group("MainSpine", lower, strip, buttresses, drum, canopy, upper, spire));
  }
  {
    const rows = 40;
    const glassLeft = mesh("GlassCurtainWallLeft", parametricSurface(rows, 8, ((v, u, p) => wallPoint(-1, v, u, p))), materials.glass);
    const glassRight = mesh("GlassCurtainWallRight", parametricSurface(rows, 8, ((v, u, p) => wallPoint(1, v, u, p))), materials.glass);
    const stripLeft = mesh("GlassFrontStripLeft", parametricSurface(rows, 2, ((v, u, p) => stripPoint(-1, v, u, p))), materials.glass);
    const stripRight = mesh("GlassFrontStripRight", parametricSurface(rows, 2, ((v, u, p) => stripPoint(1, v, u, p))), materials.glass);
    const bands = [];
    const a = new V3, b = new V3, n = new V3;
    for (let y = 4; y < ROOF - 1.5; y += 7.4) {
      const t = y / ROOF;
      for (const sd of [ -1, 1 ]) {
        wallPoint(sd, t, 0, a);
        wallPoint(sd, t, 1, b);
        wallNormal(sd, t, n);
        bands.push(spanBox(a, b, .8, .6, n, .3));
        stripPoint(sd, t, 0, a);
        stripPoint(sd, t, 1, b);
        stripNormal(sd, t, n);
        bands.push(spanBox(a, b, 2.3, .5, n, .25));
      }
    }
    const bandMesh = boxInstances("GlassBands", bands, materials.white);
    const edges = [];
    const N = 40;
    for (const sd of [ -1, 1 ]) {
      for (let i = 0; i < N; i++) {
        const t0 = i / N, t1 = (i + 1) / N;
        edges.push([ stripPoint(sd, t0, 0), stripPoint(sd, t1, 0), 1 ]);
        edges.push([ stripPoint(sd, t0, 1), stripPoint(sd, t1, 1), .7 ]);
      }
    }
    const wingEdges = strutInstances("WingEdges", edges, materials.white);
    const T = 1;
    const RD = .95 * sailW(T);
    const ZC = sailPoint(0, SAIL_TOP / ROOF).z - RD - 2;
    const crown = mesh("CrownDrum", new THREE.CylinderGeometry(RD, RD, 12.6, 40, 1, true), materials.glass);
    crown.position.set(0, ROOF - 12 + 6.3, ZC);
    const crownLid = mesh("CrownLid", new THREE.CylinderGeometry(RD + .4, RD + .4, .8, 40), materials.white);
    crownLid.position.set(0, ROOF + .6, ZC);
    const roofPts = [ [ -backW(T), 0 ], [ -halfW(T), frontZ(T) ], [ -sailW(T), frontZ(T) + stripD(T) ] ];
    const rc = RD + .6;
    for (let i = 0; i <= 24; i++) {
      const phi = i / 24 * Math.PI;
      roofPts.push([ -rc * Math.cos(phi), ZC - rc * Math.sin(phi) ]);
    }
    roofPts.push([ sailW(T), frontZ(T) + stripD(T) ], [ halfW(T), frontZ(T) ], [ backW(T), 0 ]);
    const roof = mesh("Roof", slabGeo(planShape(roofPts), ROOF - .6, 1.2), materials.deck);
    const terr = [ {
      p: new V3(0, ROOF + 1.2, 14),
      s: new V3(12, 1.2, 20)
    }, {
      p: new V3(0, ROOF + 1.9, 12),
      s: new V3(7, .6, 13)
    }, {
      p: new V3(-12, ROOF + 1, 21),
      s: new V3(7, .9, 15),
      ry: -.28
    }, {
      p: new V3(12, ROOF + 1, 21),
      s: new V3(7, .9, 15),
      ry: .28
    } ];
    for (const sd of [ -1, 1 ]) {
      wallPoint(sd, T, 0, a);
      wallPoint(sd, T, 1, b);
      terr.push(spanBox(a.clone().setY(ROOF + 1.2), b.clone().setY(ROOF + 1.2), 1.6, 1));
      stripPoint(sd, T, 0, a);
      stripPoint(sd, T, 1, b);
      terr.push(spanBox(a.clone().setY(ROOF + 1.2), b.clone().setY(ROOF + 1.2), 1.6, 1));
    }
    const terraces = boxInstances("RoofTerraces", terr, materials.white);
    const lineA = new V3(-7, ROOF + .66, 10), lineB = new V3(0, ROOF + .66, ZC - RD);
    const redLine = boxInstances("RoofMarkingLine", [ spanBox(lineA, lineB, .08, .7) ], materials.accent);
    tower.add(group("GlassCore", glassLeft, glassRight, stripLeft, stripRight, bandMesh, wingEdges, roof, terraces, redLine, crown, crownLid));
    tower.userData.crown = {
      RD: RD,
      ZC: ZC
    };
  }
  {
    const panels = cfg.sailPanels;
    const yAt = v => lerp(SAIL_BASE, SAIL_TOP, v);
    const sailGeo = parametricSurface(panels * 4, 24, ((v, u, p) => {
      const s = u * 2 - 1, t = yAt(v) / ROOF;
      const scallop = 1.5 * (1 - .5 * v) * Math.abs(Math.sin(Math.PI * v * panels));
      sailPoint(s, t, scallop, p);
    }));
    const sail = mesh("SailFabric", sailGeo, materials.sail);
    const ribs = [];
    for (let k = 1; k < panels; k++) {
      const t = yAt(k / panels) / ROOF;
      const pts = [];
      for (let i = 0; i <= 16; i++) pts.push(sailPoint(i / 16 * 2 - 1, t).add(new V3(0, 0, .15)));
      for (let i = 0; i < 16; i++) ribs.push([ pts[i], pts[i + 1], .28 ]);
    }
    const ribMesh = strutInstances("SailRibs", ribs, materials.white);
    const tb = SAIL_BASE / ROOF;
    const lobby = mesh("EntranceGlass", parametricSurface(2, 24, ((v, u, p) => {
      sailPoint(u * 2 - 1, tb, -1.2, p);
      p.y = v * SAIL_BASE;
    })), materials.glass);
    const mullions = [];
    for (let i = 1; i < 12; i++) {
      const q = sailPoint(i / 12 * 2 - 1, tb, -1.2).add(new V3(0, 0, .3));
      mullions.push([ q.clone().setY(0), q.clone().setY(SAIL_BASE), .16 ]);
    }
    const canopyPts = [];
    for (let i = 0; i <= 24; i++) {
      const s = i / 24 * 2 - 1, q = sailPoint(s, tb);
      canopyPts.push([ q.x * 1.08, q.z + 8.5 * (1 - .55 * s * s) ]);
    }
    for (let i = 24; i >= 0; i--) {
      const q = sailPoint(i / 24 * 2 - 1, tb);
      canopyPts.push([ q.x, q.z - 1.5 ]);
    }
    const canopy = mesh("EntranceCanopy", slabGeo(planShape(canopyPts), SAIL_BASE - .4, .8), materials.white);
    const PW = 5.2, PD = 5, PH = 7, PT = 1.7;
    const g0 = sailPoint(0, tb, -1.2), pz = g0.z + PD / 2, doorZ = g0.z + .6;
    const slab = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
    const portal = mesh("EntrancePortal", merge([ slab(PT, PH + 1.6, PD, -(PW + PT / 2), (PH + 1.6) / 2, pz), slab(PT, PH + 1.6, PD, PW + PT / 2, (PH + 1.6) / 2, pz), slab(2 * (PW + PT), 1.6, PD + .4, 0, PH + .8, pz + .2) ]), materials.dark);
    const doors = mesh("EntranceDoors", merge([ new THREE.CylinderGeometry(1.5, 1.5, 3.4, 32, 1, true).translate(0, 1.7, doorZ + .9), ...[ 0, 1 ].map((k => new THREE.BoxGeometry(2.9, 3.3, .05).rotateY(k * Math.PI / 2 + Math.PI / 4).translate(0, 1.65, doorZ + .9))), slab(1.9, 3.3, .08, -3.2, 1.65, doorZ), slab(1.9, 3.3, .08, 3.2, 1.65, doorZ), slab(2 * PW - .4, PH - 3.6, .08, 0, 3.6 + (PH - 3.6) / 2, doorZ) ]), materials.glass);
    const trim = mesh("EntranceDoorTrim", merge([ new THREE.CylinderGeometry(1.62, 1.62, .3, 32).translate(0, 3.55, doorZ + .9), ...[ -1, 1 ].flatMap((s => [ slab(.12, 3.3, .14, s * 2.25, 1.65, doorZ), slab(.12, 3.3, .14, s * 4.15, 1.65, doorZ) ])), slab(2 * PW - .4, .12, .14, 0, 3.42, doorZ), slab(1, 1.3, .06, -(PW + PT / 2), 3.4, pz + PD / 2 + .03), slab(1, 1.3, .06, PW + PT / 2, 3.4, pz + PD / 2 + .03) ]), materials.marking);
    const carpet = mesh("EntranceCarpet", slab(3.2, .04, PD + 7, 0, .5, g0.z + (PD + 7) / 2), materials.accent);
    const sw = sailW(tb), spheres = [];
    for (const s of [ -1, 1 ]) {
      for (let x = PW + PT + 1.6; x < sw - 1.5; x += 1.7) {
        const q = sailPoint(s * x / sw, tb, -1.2);
        spheres.push({
          p: new V3(q.x, .98, q.z + 2.2)
        });
      }
    }
    const sphereRow = instances("EntranceSpheres", new THREE.SphereGeometry(.5, 20, 14), materials.dark, spheres);
    anchors.entrance = new V3(0, DECK + PH * .6, TOWER_Z + g0.z + PD + 1);
    tower.add(group("FabricSail", sail, ribMesh, lobby, strutInstances("EntranceMullions", mullions, materials.white), canopy, group("EntranceGate", portal, doors, trim, carpet, sphereRow)));
  }
  {
    const mapY = y => y <= 195 ? y * ROOF / 195 : ROOF + (y - 195) / 64 * (ARCH - ROOF);
    const zLow = profile([ [ 0, 91 ], [ 60, 93 ], [ 100, 92 ] ].map((([y, z]) => [ mapY(y), z * DS ])));
    const CROWN = [ [ 100, 92 ], [ 166.3, 91.2 ], [ 227.6, 55.3 ], [ 259, -3 ] ].map((([y, z]) => [ mapY(y), z * DS ]));
    const bez = (k, t) => {
      const s = 1 - t;
      return s * s * s * CROWN[0][k] + 3 * s * s * t * CROWN[1][k] + 3 * s * t * t * CROWN[2][k] + t * t * t * CROWN[3][k];
    };
    const archZ = y => {
      if (y <= CROWN[0][0]) return zLow(y);
      let lo = 0, hi = 1;
      for (let i = 0; i < 32; i++) {
        const m = (lo + hi) / 2;
        if (bez(0, m) < y) lo = m; else hi = m;
      }
      return bez(1, (lo + hi) / 2);
    };
    const xLow = y => {
      const t = y / ROOF;
      return halfW(t) + 3 + 12 * Math.pow(Math.max(1 - t, 0), 1.2);
    };
    const XJ = mapY(150), XL = ARCH - XJ, X0 = xLow(XJ), XM0 = xLow(XJ + .5) - xLow(XJ - .5), XM1 = -.9;
    const archX = y => {
      if (y <= XJ) return xLow(y);
      const s = Math.min(1, (y - XJ) / XL), s2 = s * s, s3 = s2 * s;
      return (2 * s3 - 3 * s2 + 1) * X0 + (s3 - 2 * s2 + s) * XL * XM0 + (-2 * s3 + 3 * s2) * 4.5 + (s3 - s2) * XL * XM1;
    };
    const archPoint = (side, y) => new V3(side * archX(y), y, archZ(y));
    const sweepRect = (curve, segs, w, d) => {
      const ring = [ [ 1, 1 ], [ 1, -1 ], [ 1, -1 ], [ -1, -1 ], [ -1, -1 ], [ -1, 1 ], [ -1, 1 ], [ 1, 1 ] ];
      const pos = [], idx = [];
      const X = new V3(1, 0, 0), S = new V3, Nn = new V3, T = new V3, P = new V3;
      for (let i = 0; i <= segs; i++) {
        curve.getPointAt(i / segs, P);
        curve.getTangentAt(i / segs, T);
        S.copy(X).addScaledVector(T, -X.dot(T)).normalize();
        Nn.crossVectors(T, S);
        for (const [a, b] of ring) pos.push(P.x + S.x * a * w / 2 + Nn.x * b * d / 2, P.y + S.y * a * w / 2 + Nn.y * b * d / 2, P.z + S.z * a * w / 2 + Nn.z * b * d / 2);
      }
      for (let i = 0; i < segs; i++) {
        for (let f = 0; f < 4; f++) {
          const a0 = i * 8 + f * 2, a1 = a0 + 1, b0 = a0 + 8, b1 = a1 + 8;
          idx.push(a0, b0, a1, a1, b0, b1);
        }
      }
      const g = new THREE.BufferGeometry;
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      g.parameters = {
        path: curve
      };
      return g;
    };
    const exo = group("Exoskeleton");
    const struts = [], beams = [], portholes = [], trussMembers = [], footings = [];
    const levels = [ .32, .62, .93 ].map((f => f * ROOF));
    const holeGeo = new THREE.CylinderGeometry(1.15, 1.15, .3, 16);
    for (const side of [ -1, 1 ]) {
      const label = side < 0 ? "Left" : "Right";
      const ys = [ 0, 25, 50, 75, 100 ];
      for (let y = 108; y < ARCH - 4; y += 8) ys.push(y);
      ys.push(ARCH);
      const curve = new THREE.CatmullRomCurve3(ys.map((y => archPoint(side, Math.min(y, ARCH)))), false, "centripetal");
      exo.add(mesh(`Exoskeleton${label}Arch`, sweepRect(curve, 140, 4.6, 3.6), materials.white));
      const n = new V3;
      levels.forEach(((y, i) => {
        const t = y / ROOF;
        const A = archPoint(side, y);
        const W = stripPoint(side, t, 0);
        struts.push([ A, W, 1.1 ]);
        struts.push([ archPoint(side, y - 13), A.clone().lerp(W, .5), .6 ]);
        wallNormal(side, t, n);
        const wa = wallPoint(side, t, 1), wb = wallPoint(side, t, .02);
        beams.push(spanBox(wa, wb, 5.6, 1.6, n, .8));
        for (let k = 0; k < 8; k++) {
          const u = .16 + .76 * k / 7;
          portholes.push({
            p: wallPoint(side, t, u).addScaledVector(n, 1.66),
            q: (new THREE.Quaternion).setFromUnitVectors(UP, n)
          });
        }
        const yLow = i === 0 ? 4 : levels[i - 1] + 2.6;
        const top = y - 3.6, bot = yLow + 1.4;
        const zTop = frontZ(top / ROOF) - 7, zBot = 5;
        const NS = 12, chordA = [], chordB = [];
        for (let k = 0; k <= NS; k++) {
          const f = k / NS, yy = lerp(top, bot, f), zz = lerp(zTop, zBot, f);
          chordA.push(surfacePoint(side, yy + 1.2, zz, 1.8));
          chordB.push(surfacePoint(side, yy - 1.2, zz, 1.8));
        }
        for (let k = 0; k < NS; k++) {
          trussMembers.push([ chordA[k], chordA[k + 1], .45 ], [ chordB[k], chordB[k + 1], .45 ]);
          trussMembers.push(k % 2 ? [ chordA[k], chordB[k + 1], .25 ] : [ chordB[k], chordA[k + 1], .25 ]);
        }
      }));
      footings.push(archPoint(side, 0));
    }
    exo.add(strutInstances("ExoskeletonOutriggers", struts, materials.white));
    exo.add(boxInstances("ExoskeletonCrossbeams", beams, materials.white));
    exo.add(instances("ExoskeletonPortholes", holeGeo, materials.dark, portholes));
    exo.add(strutInstances("ExoskeletonTrusses", trussMembers, materials.white));
    exo.add(boxInstances("ExoskeletonFootings", footings.map((p => ({
      p: new V3(p.x, 1.2, p.z),
      s: new V3(8, 2.4, 8)
    }))), materials.metal));
    tower.add(exo);
  }
  {
    const {RD: RD, ZC: ZC} = tower.userData.crown;
    const R = 13.5;
    const c = new V3(0, ROOF + 8.5, ZC + 6);
    const disc = mesh("HelipadDeck", new THREE.CylinderGeometry(R, R * .97, 1.2, 64), [ materials.white, materials.helipad, materials.white ]);
    disc.position.copy(c);
    const flat = (inner, outer, dy) => {
      const g = new THREE.RingGeometry(inner, outer, 64);
      g.rotateX(-Math.PI / 2);
      g.translate(c.x, c.y + dy, c.z);
      return g;
    };
    const ring = mesh("HelipadMarkingRing", flat(R * .36, R * .45, .62), materials.marking);
    const top = c.y + .64;
    const hParts = [ [ -2.2, .9, 5.6 ], [ 2.2, .9, 5.6 ], [ 0, 3.5, .9 ] ].map((([dx, sx, sz]) => {
      const g = new THREE.BoxGeometry(sx, .06, sz);
      g.translate(c.x + dx, top, c.z);
      return g;
    }));
    const hMark = mesh("HelipadMarkingH", merge([ ...hParts, flat(R * .9, R * .96, .62) ]), materials.white);
    const cone = mesh("HelipadCone", new THREE.ConeGeometry(R * .85, 7, 40, 1, true), materials.white);
    cone.rotation.x = Math.PI;
    cone.position.set(c.x, c.y - .6 - 3.5, c.z);
    const railGeo = new THREE.TorusGeometry(R + 1.6, .14, 6, 72);
    railGeo.rotateX(Math.PI / 2);
    const rail = mesh("HelipadRailing", railGeo, materials.white);
    rail.position.set(c.x, c.y + .4, c.z);
    const posts = [];
    for (let i = 0; i < 36; i++) {
      const a = i / 36 * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      posts.push([ new V3(c.x + ca * (R - .3), c.y - .5, c.z + sa * (R - .3)), new V3(c.x + ca * (R + 1.6), c.y + .4, c.z + sa * (R + 1.6)), .08 ]);
    }
    const railPosts = strutInstances("HelipadRailPosts", posts, materials.white);
    const apex = new V3(c.x, c.y - 7.6, c.z);
    const supports = strutInstances("HelipadSupports", [ [ apex, new V3(-RD * .7, ROOF + .6, ZC - 3), .7 ], [ apex, new V3(RD * .7, ROOF + .6, ZC - 3), .7 ], [ new V3(c.x, c.y - 1, c.z - 9), new V3(0, ROOF + 1.2, ZC - RD - 6), .9 ] ], materials.white);
    tower.add(group("Helipad", disc, cone, rail, railPosts, ring, hMark, supports));
  }
  {
    const podShape = (hw, z0, z1, r, bulge) => {
      const y0 = -z0, y1 = -z1, s = new THREE.Shape;
      s.moveTo(-hw, y0);
      s.lineTo(hw, y0);
      s.lineTo(hw, y1 - r);
      s.quadraticCurveTo(hw, y1, hw - r, y1);
      s.quadraticCurveTo(0, y1 + bulge * 2, -(hw - r), y1);
      s.quadraticCurveTo(-hw, y1, -hw, y1 - r);
      s.closePath();
      return s;
    };
    const PY = ROOF + 1;
    const BACK = -SPINE_DEPTH, DEPTH = 27;
    const body = mesh("SkyviewPodBody", merge([ slabGeo(podShape(25, BACK + 1, BACK - DEPTH, 8, 4), PY - 6.2, 4.5, 1.6), slabGeo(podShape(18, BACK + 1, BACK - DEPTH + 7, 6, 3), PY - 11, 3, 2.4) ]), materials.white);
    const glazing = mesh("SkyviewGlazing", slabGeo(podShape(25.9, BACK + .5, BACK - DEPTH - .9, 8.4, 4), PY - 1.6, 2.2), materials.glass);
    const roofCap = mesh("SkyviewRoof", slabGeo(podShape(25, BACK + 1, BACK - DEPTH, 8, 4), PY + .8, .9, .8), materials.white);
    const supports = strutInstances("SkyviewSupports", [ -8, 8 ].map((x => [ new V3(x * .5, PY - 24, BACK - .6), new V3(x, PY - 10.5, BACK - 13), .8 ])), materials.white);
    tower.add(group("SkyviewRestaurant", body, glazing, roofCap, supports));
  }
  burjAlArab.add(tower);
  burjAlArab.traverse((o => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  }));
  burjAlArab.getObjectByName("Beach").castShadow = false;
  delete tower.userData.crown;
  burjAlArab.userData.materials = materials;
  burjAlArab.userData.anchors = anchors;
  burjAlArab.userData.surfacePoint = (side, y, z, off = 0) => surfacePoint(side, y, z, off);
  burjAlArab.userData.dispose = () => {
    const geos = new Set;
    burjAlArab.traverse((o => {
      if (o.isMesh) geos.add(o.geometry);
    }));
    geos.forEach((g => g.dispose()));
    unitStrut.dispose();
    unitBox.dispose();
    Object.values(materials).forEach((m => m.dispose()));
  };
  return burjAlArab;
}