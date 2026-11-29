import * as THREE from 'three';

/**
 * Procedurally builds a web-optimised Burj Al Arab from native three.js primitives.
 * Shapes follow the reference renders (front, side, back and aerial views) scaled to the published 321 m height.
 *
 * Units are metres. +Y is up, the fabric sail (and the beach / bridge) face +Z, the mast and Al Muntaha sit on -Z.
 * Returns a THREE.Group named "burjAlArab". Every mesh is named so it can be picked later
 * (e.g. group.getObjectByName('HelipadDeck')).
 *
 * group.userData.materials    -> shared material library (reuse / tweak at runtime)
 * group.userData.surfacePoint -> (side, y, z, offset) => Vector3 on a side wall, in Tower space
 * group.userData.anchors      -> handy world points (bridge, pool, revetment, entrance, fountain) for labels
 * group.userData.dispose()    -> frees every geometry and material created here
 *
 * WHAT IS WHERE (matches the reference renders)
 *   Island ........ shield-shaped island: honeycomb armour units on a sloped revetment, concrete curb, tan promenade,
 *                   lawn, grey entrance plaza with a stepped granite cascade fountain in a black basin and four black
 *                   pylons, kidney pool, sun loungers,
 *                   square umbrellas, palm trees, and the curving bridge that lands on the front of the island.
 *   MainSpine ..... white spine with a blue glass strip down its back, a glass drum and triangular canopy at its foot,
 *                   twin ladder columns above the roof and the spire.
 *   GlassCore ..... banded blue side walls, the forward-facing glass strips beside the sail, the roof deck with
 *                   raised terraces, and the blue glass crown drum under the helipad.
 *   FabricSail .... the white double-curved sail, its seams, and the glazed entrance with its curved canopy;
 *                   EntranceGate: a dark granite portal with gold-trimmed glass doors and a revolving door on a red
 *                   carpet, gold plaques on its piers, and a row of granite spheres along the glass.
 *   Exoskeleton ... two pointed white arches along the front corners, outriggers, three porthole crossbeams per
 *                   side and the diagonal trusses between them.
 *   Helipad ....... green pad with yellow ring and white H, safety rail, dish-shaped cone and struts.
 *   SkyviewRestaurant  T-shaped wing cantilevered off the back of the spine at roof level.
 *
 * CUSTOMISE
 *   • Colours / finishes ...... `materials` below (one shared material per finish)
 *   • Overall size ............ the options listed here
 *   • Building silhouette ..... `frontRaw` (sail profile), `halfW`, `sailW`, `backW` in "tower plan & elevation"
 *   • Arches .................. `archZ` / `archX` in section 5
 *   • Helipad / Al Muntaha .... constants at the top of sections 6 and 7
 *   • Island outline .......... `ISLAND` control points in section 1 (pool, plaza, bridge curve below it)
 *   • Entrance gate / fountain  `PW`, `PD`, `PH`, `PT` in section 4; `FB` ... `COURSES` in section 1
 *
 * @param {object} [options]
 * @param {number} [options.islandHeight=7]   deck height above sea level (y = 0)
 * @param {number} [options.roofHeight=195]   top of the glass walls, above the deck
 * @param {number} [options.archTop=259]      where the two arches meet the mast, above the deck
 * @param {number} [options.mastTop=321]      overall height above sea level (spire tip)
 * @param {number} [options.baseDepth=87]     mast -> sail leading edge at deck level
 * @param {number} [options.baseHalfWidth=34] half span of the plan (outer wing corners) at deck level
 * @param {number} [options.sailPanels=13]    tensioned fabric bays
 * @param {boolean}[options.props=true]       palms, loungers and umbrellas on the island (false = lighter model)
 * @param {number} [options.seed=1999]        seed for the palm / lounger scatter
 * @returns {THREE.Group}
 */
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
    ...options,
  };
  const ROOF = cfg.roofHeight;
  const ARCH = cfg.archTop;
  const DECK = cfg.islandHeight;
  const SPIRE = cfg.mastTop - DECK;
  const DS = cfg.baseDepth / 87; // depth scale relative to the photo-derived profile
  const TOWER_Z = -20;            // the tower sits a little behind the island centre
  const V3 = THREE.Vector3;

  // Every mesh reuses one of these shared materials, which keeps draw calls and shader switches low.
  // Change a colour here and every part using that finish updates.
  // ---------------------------------------------------------------- materials (shared)
  const std = (name, color, o = {}) => new THREE.MeshStandardMaterial({ name, color, roughness: 0.8, metalness: 0, ...o });
  const materials = {
    white: std('ArchitecturalWhite', 0xffffff, { roughness: 0.3 }),                       // arches, spine, bands
    sail: std('TeflonSailFabric', 0xffffff, { roughness: 0.3, side: THREE.DoubleSide }),  // sail, umbrellas
    glass: std('BlueGlass', 0x2f63b8, { transparent: true, opacity: 0.85, roughness: 0.1, metalness: 0.35, side: THREE.DoubleSide }),
    metal: std('IndustrialMetal', 0x777777, { metalness: 0.7, roughness: 0.4 }),          // footings, poles
    deck: std('SandAndRoofDeck', 0xe6d9bb, { roughness: 0.85 }),                          // beach, roof deck
    concrete: std('PrecastConcrete', 0xcbcac4, { roughness: 0.9 }),                       // armour units, curb, plaza, bridge piers
    rock: std('Stone', 0x8a8174, { roughness: 0.95, flatShading: true }),                 // revetment bed, fountain
    dark: std('DarkStoneAndGlass', 0x23282e, { roughness: 0.35, metalness: 0.2 }),        // portholes, pylons, armour holes
    grass: std('Lawn', 0x5f9a3c, { roughness: 1 }),
    paving: std('PromenadePaving', 0xc49d78, { roughness: 0.9 }),
    water: std('PoolWater', 0x5fd0d6, { roughness: 0.08, metalness: 0.1 }),
    wood: std('TeakAndTrunk', 0x8a5a35, { roughness: 0.8 }),                              // lounger frames, palm trunks
    foliage: std('PalmFronds', 0x3d7a2e, { roughness: 0.85, side: THREE.DoubleSide }),
    helipad: std('HelipadPaint', 0x3f6f5e, { roughness: 0.7 }),
    marking: std('MarkingYellow', 0xf0d23a, { roughness: 0.6 }),
    accent: std('MarkingRed', 0xd0302a, { roughness: 0.6 }),
  };

  // ---------------------------------------------------------------- shared geometry / helpers
  const unitStrut = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true);
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const UP = new V3(0, 1, 0);
  const _m = new THREE.Matrix4();
  const _q = new THREE.Quaternion();
  const _p = new V3();
  const _s = new V3();
  const _d = new V3();
  const _e = new THREE.Euler();

  const mesh = (name, geometry, material) => { const m = new THREE.Mesh(geometry, material); m.name = name; return m; };
  const group = (name, ...children) => { const g = new THREE.Group(); g.name = name; if (children.length) g.add(...children); return g; };
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp01 = (x) => Math.min(1, Math.max(0, x));
  const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };

  /** One InstancedMesh of cylinders spanning [a, b, radius] triples. */
  const strutInstances = (name, segments, material) => {
    const im = new THREE.InstancedMesh(unitStrut, material, segments.length);
    im.name = name;
    segments.forEach(([a, b, r], i) => {
      _d.subVectors(b, a);
      const len = _d.length() || 1e-3;
      _q.setFromUnitVectors(UP, _d.divideScalar(len));
      _p.addVectors(a, b).multiplyScalar(0.5);
      im.setMatrixAt(i, _m.compose(_p, _q, _s.set(r, len, r)));
    });
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    return im;
  };

  /**
   * One InstancedMesh of `geometry` from records {p, s?, q?, rx?, ry?, rz?}.
   * q (a Quaternion) wins over the Euler angles; s defaults to (1, 1, 1).
   */
  const instances = (name, geometry, material, list) => {
    const im = new THREE.InstancedMesh(geometry, material, list.length);
    im.name = name;
    list.forEach((b, i) => {
      if (b.q) _q.copy(b.q); else _q.setFromEuler(_e.set(b.rx || 0, b.ry || 0, b.rz || 0));
      im.setMatrixAt(i, _m.compose(b.p, _q, b.s || _s.set(1, 1, 1)));
    });
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    return im;
  };
  const boxInstances = (name, list, material) => instances(name, unitBox, material, list);
  /** A box record spanning a -> b (horizontal run), h tall, d thick, pushed `off` along n. */
  const spanBox = (a, b, h, d, n = null, off = 0) => ({
    p: a.clone().add(b).multiplyScalar(0.5).addScaledVector(n || UP, n ? off : 0),
    s: new V3(a.distanceTo(b), h, d),
    ry: Math.atan2(-(b.z - a.z), b.x - a.x),
  });

  /** Concatenate same-material geometries into one (fewer draw calls). Inputs are disposed. */
  const merge = (geos) => {
    const parts = geos.map((g) => (g.index ? g.toNonIndexed() : g));
    parts.forEach((g) => { if (!g.attributes.normal) g.computeVertexNormals(); });
    const n = parts.reduce((s, g) => s + g.attributes.position.count, 0);
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    let o = 0;
    parts.forEach((g) => {
      pos.set(g.attributes.position.array, o * 3);
      nor.set(g.attributes.normal.array, o * 3);
      if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
      o += g.attributes.position.count;
    });
    geos.forEach((g) => g.dispose());
    parts.forEach((g) => g.dispose());
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return out;
  };

  /** Indexed grid surface from fn(v, u, out). */
  const parametricSurface = (rows, cols, fn) => {
    const pos = new Float32Array((rows + 1) * (cols + 1) * 3);
    const uv = new Float32Array((rows + 1) * (cols + 1) * 2);
    const p = new V3();
    for (let i = 0, k = 0; i <= rows; i++) {
      for (let j = 0; j <= cols; j++, k++) {
        fn(i / rows, j / cols, p);
        pos.set([p.x, p.y, p.z], k * 3);
        uv.set([j / cols, i / rows], k * 2);
      }
    }
    const index = [];
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const a = i * (cols + 1) + j, b = a + cols + 1;
        index.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(index);
    g.computeVertexNormals();
    return g;
  };

  /** 1-D Catmull-Rom through [[x, value], ...] (x ascending). */
  const profile = (pts) => (x) => {
    const n = pts.length;
    if (x <= pts[0][0]) return pts[0][1];
    if (x >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0;
    while (x > pts[i + 1][0]) i++;
    const p0 = pts[Math.max(i - 1, 0)][1], p1 = pts[i][1], p2 = pts[i + 1][1], p3 = pts[Math.min(i + 2, n - 1)][1];
    const u = (x - pts[i][0]) / (pts[i + 1][0] - pts[i][0]);
    return 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);
  };

  /**
   * Closed outline in plan from [x, z] control points: n evenly spaced samples {x, z, nx, nz}
   * with outward normals. Samples are ordered so that sweeps built from them face outwards.
   */
  const outline = (ctrl, n) => {
    let pts = new THREE.CatmullRomCurve3(ctrl.map(([x, z]) => new V3(x, 0, z)), true, 'centripetal').getSpacedPoints(n).slice(0, n);
    let area2 = 0;
    pts.forEach((p, i) => { const q = pts[(i + 1) % n]; area2 += p.x * q.z - q.x * p.z; });
    if (area2 > 0) pts = pts.reverse();
    return pts.map((p, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
      const tx = b.x - a.x, tz = b.z - a.z, l = Math.hypot(tx, tz) || 1;
      return { x: p.x, z: p.z, nx: -tz / l, nz: tx / l };
    });
  };
  const offsetPts = (samples, d) => samples.map((s) => [s.x + s.nx * d, s.z + s.nz * d]);
  const insidePoly = (pts, x, z) => {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, zi] = pts[i], [xj, zj] = pts[j];
      if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
    }
    return inside;
  };
  /** Shape from plan points [x, z] (Shape space is (x, -z), so rotateX(-PI/2) maps it back onto XZ). */
  const planShape = (pts) => {
    const s = new THREE.Shape();
    pts.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
    s.closePath();
    return s;
  };
  /** Flat plan slab: shape extruded upwards from y0 by h. */
  const slabGeo = (shape, y0, h, bevel = 0) => {
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: h, curveSegments: 18, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2,
    });
    g.rotateX(-Math.PI / 2);
    g.translate(0, y0, 0);
    return g;
  };
  /** Sweep a 2-D profile [[outwardOffset, y], ...] around a closed outline (from `outline`). Faces outwards. */
  const sweepClosed = (samples, prof) => parametricSurface(samples.length, prof.length - 1, (v, u, p) => {
    const s = samples[Math.round(v * samples.length) % samples.length];
    const [o, y] = prof[Math.round(u * (prof.length - 1))];
    p.set(s.x + s.nx * o, y, s.z + s.nz * o);
  });

  // Seeded PRNG (mulberry32) so the model is identical on every load.
  let seed = cfg.seed >>> 0;
  const rand = () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // ---------------------------------------------------------------- tower plan & elevation
  // t = y / ROOF. Each floor plate (one half, x >= 0) runs:
  //   spine edge (backW, 0) -> side wall -> outer wing corner (halfW, frontZ)
  //   -> forward-facing glass strip -> strip inner edge (sailW, frontZ + stripD) -> sail bows forward to x = 0.
  // frontZ follows the front corner seen in the side elevation: it leans forward to mid-height, then sweeps back.
  // CUSTOMISE: [height fraction 0..1, depth in metres] pairs tracing the front corner from deck to roof.
  const frontRaw = profile([[0, 84], [0.22, 87], [0.45, 87.5], [0.61, 85], [0.765, 78], [0.89, 68], [0.97, 57], [1, 51]]);
  const frontZ = (t) => frontRaw(t) * DS;
  // CUSTOMISE: plan half-widths. In the front view the outer corners stay nearly vertical while the sail narrows.
  const halfW = (t) => cfg.baseHalfWidth * (1 - 0.14 * clamp01(t) ** 2);
  const backW = () => 9;                                         // spine half width
  const sailW = (t) => halfW(t) * (0.66 - 0.18 * clamp01(t) ** 2); // sail half width (between the glass strips)
  const stripD = (t) => 0.32 * (halfW(t) - sailW(t));             // how far the strip's inner edge sits forward
  const bowAt = (t) => 0.2 * sailW(t);                            // forward bow of the sail at its centre line
  const SAIL_BASE = 11;          // the sail starts above the glazed entrance
  const SAIL_TOP = ROOF - 6;     // ... and ends under the crown drum
  const SPINE_DEPTH = 14;        // the spine runs from z = 0 (back of the wings) to z = -SPINE_DEPTH

  /** Side wall point: u = 0 at the spine, u = 1 at the outer wing corner. */
  const wallPoint = (side, t, u, out = new V3()) =>
    out.set(side * (backW(t) + u * (halfW(t) - backW(t))), t * ROOF, u * frontZ(t));
  const wallXAtZ = (t, z) => backW(t) + (halfW(t) - backW(t)) * clamp01(z / frontZ(t));
  const wallNormal = (side, t, out = new V3()) => {
    const dw = halfW(t) - backW(t), f = frontZ(t), L = Math.hypot(dw, f);
    return out.set((side * f) / L, 0, -dw / L);
  };
  /** Point on (or `off` metres outside) a side wall at height y and depth z. */
  const surfacePoint = (side, y, z, off = 0, out = new V3()) => {
    const t = y / ROOF;
    return out.set(side * wallXAtZ(t, z), y, z).addScaledVector(wallNormal(side, t), off);
  };
  /** Forward-facing glass strip: u = 0 at the outer corner, u = 1 at the sail edge. */
  const stripPoint = (side, t, u, out = new V3()) =>
    out.set(side * lerp(halfW(t), sailW(t), u), t * ROOF, frontZ(t) + u * stripD(t));
  const stripNormal = (side, t, out = new V3()) => {
    const dx = sailW(t) - halfW(t), dz = stripD(t), L = Math.hypot(dx, dz);
    return out.set((side * dz) / L, 0, -dx / L);
  };
  /** Sail point: s in [-1, 1] across, t = y / ROOF. */
  const sailPoint = (s, t, extra = 0, out = new V3()) =>
    out.set(s * sailW(t), t * ROOF, frontZ(t) + stripD(t) + (1 - s * s) * (bowAt(t) + extra));

  const burjAlArab = group('burjAlArab');
  const tower = group('Tower');
  tower.position.set(0, DECK, TOWER_Z);
  const anchors = {};

  // ================================================================ 1. ARTIFICIAL ISLAND (+ bridge, beach)
  {
    // CUSTOMISE: island outline in plan (world x, z). Narrow rounded tip behind the spine, broad front facing the
    // beach. Points run down the right side; the left side is mirrored.
    const half = [[0, -96], [30, -88], [55, -62], [72, -25], [90, 22], [103, 72], [101, 112], [80, 134], [40, 143]];
    const ISLAND = [...half, [0, 145], ...half.slice(1).reverse().map(([x, z]) => [-x, z])];
    const edge = outline(ISLAND, 220);
    const edgePts = offsetPts(edge, 0);

    // deck body and its layers: concrete curb ring, tan promenade, lawn
    const deck = mesh('IslandDeck', slabGeo(planShape(edgePts), -4, DECK + 4), materials.concrete);
    const curb = mesh('IslandCurb', sweepClosed(edge, [[-0.9, DECK], [-0.9, DECK + 1.0], [0.25, DECK + 1.0], [0.25, DECK]]), materials.concrete);
    const promenadePts = offsetPts(edge, -0.9);
    const lawnPts = offsetPts(edge, -8.5);
    const promenade = mesh('IslandPromenade', slabGeo(planShape(promenadePts), DECK, 0.22), materials.paving);
    const lawn = mesh('IslandLawn', slabGeo(planShape(lawnPts), DECK, 0.38), materials.grass);

    // revetment: a sloped bed covered in honeycomb armour units (octagonal blocks with a round hole)
    const RUN = 17, TOE = -4.5;                           // horizontal run and toe depth of the slope
    const revetment = mesh('IslandRevetment', sweepClosed(edge, [[0.2, DECK - 0.1], [RUN, TOE]]), materials.rock);
    const slopeL = Math.hypot(RUN - 0.2, DECK - 0.1 - TOE);
    const slopeN = (nx, nz) => new V3(nx * (DECK - 0.1 - TOE), RUN - 0.2, nz * (DECK - 0.1 - TOE)).normalize();
    const edgeCurve = new THREE.CatmullRomCurve3(edge.map((s) => new V3(s.x, 0, s.z)), true);
    const P0 = edgeCurve.getLength();
    const units = [];
    const ROWS = Math.floor(slopeL / 2.0);
    for (let r = 0; r < ROWS; r++) {
      const f = (r + 0.5) / ROWS;
      const off = lerp(0.2, RUN, f), y = lerp(DECK - 0.1, TOE, f);
      const count = Math.floor((P0 + 2 * Math.PI * off) / 2.0);
      for (let k = 0; k < count; k++) {
        const u = (k + (r % 2) * 0.5) / count;
        const pt = edgeCurve.getPointAt(u), tg = edgeCurve.getTangentAt(u);
        let nx = -tg.z, nz = tg.x;
        if (nx * pt.x + nz * (pt.z - 20) < 0) { nx = -nx; nz = -nz; }   // point away from the island centre
        const n = slopeN(nx, nz);
        units.push({ p: new V3(pt.x + nx * off, y, pt.z + nz * off).addScaledVector(n, 0.2), q: new THREE.Quaternion().setFromUnitVectors(UP, n) });
      }
    }
    const unitGeo = new THREE.CylinderGeometry(0.98, 0.98, 0.7, 8);
    const holeGeo = new THREE.CircleGeometry(0.46, 10);
    holeGeo.rotateX(-Math.PI / 2);
    holeGeo.translate(0, 0.36, 0);
    const armour = instances('IslandBreakwaterRocks', unitGeo, materials.concrete, units);
    const armourHoles = instances('IslandArmourHoles', holeGeo, materials.dark, units);

    // entrance plaza (grey) in front of the sail, with a drive out to the bridge, plus a paved apron round the tower
    const PLAZA = new V3(0, 0, 100);
    const plazaPts = [];
    const tongue = Math.asin(7 / 29);
    for (let i = 0; i <= 48; i++) {
      const a = lerp(Math.PI / 2 + tongue, Math.PI / 2 + 2 * Math.PI - tongue, i / 48); // circle, open at the front
      plazaPts.push([PLAZA.x + Math.cos(a) * 29, PLAZA.z + Math.sin(a) * 29]);
    }
    plazaPts.push([7, 147], [-7, 147]);
    const apronLocal = [[-14, -17], [-(cfg.baseHalfWidth + 5), frontZ(0) + 1], [-sailW(0), frontZ(0) + stripD(0) + 6],
      [0, frontZ(0) + stripD(0) + bowAt(0) + 7], [sailW(0), frontZ(0) + stripD(0) + 6], [cfg.baseHalfWidth + 5, frontZ(0) + 1], [14, -17]];
    const apronPts = apronLocal.map(([x, z]) => [x, z + TOWER_Z]);
    const plaza = mesh('IslandPlaza', merge([
      slabGeo(planShape(plazaPts), DECK, 0.5),
      slabGeo(planShape(apronPts), DECK, 0.46),
    ]), materials.concrete);

    // the cascade fountain in front of the entrance (from photographs): a stepped cone of granite courses standing in
    // a round black granite basin (the page runs a sheet of water down the cone), and four black pylons by the drive
    // CUSTOMISE: basin radius and wall height, cone base / top radius, height and number of courses
    const FB = 7.8, FWALL = 1.0, CB = 5.6, CT = 3.4, CH = 4.6, COURSES = 9;
    const basin = mesh('IslandFountainBasin', new THREE.CylinderGeometry(FB, FB + 0.2, FWALL, 56), materials.dark);
    basin.position.set(PLAZA.x, DECK + 0.5 + FWALL / 2, PLAZA.z);
    const coneProfile = [];   // each course a short vertical face, then a narrow ledge in to the next
    for (let i = 0; i < COURSES; i++) {
      const r = CB - ((CB - CT) * i) / COURSES;
      coneProfile.push(new THREE.Vector2(r, (CH * i) / COURSES), new THREE.Vector2(r, (CH * (i + 1)) / COURSES));
    }
    coneProfile.push(new THREE.Vector2(0, CH));
    const coneGeo = new THREE.LatheGeometry(coneProfile, 48);
    coneGeo.translate(PLAZA.x, DECK + 0.5 + FWALL, PLAZA.z);
    const fountain = mesh('IslandFountain', coneGeo, materials.rock);
    const pondGeo = new THREE.CircleGeometry(FB - 0.5, 48);
    pondGeo.rotateX(-Math.PI / 2);
    pondGeo.translate(PLAZA.x, DECK + 0.5 + FWALL + 0.02, PLAZA.z);
    const pylons = boxInstances('IslandPylons', [[-17, 80], [17, 80], [-25, 116], [25, 116]].map(([x, z]) => ({
      p: new V3(x, DECK + 5, z), s: new V3(2.6, 9.5, 2.6),
    })), materials.dark);

    // kidney-shaped pool behind the tower, with a jacuzzi and a concrete coping
    // CUSTOMISE: pool centre, rotation and outline (local metres).
    const POOL = { x: 30, z: -58, rot: 0.55 };
    const poolLocal = [[-15, 0], [-12, -5.5], [-4, -6], [3, -3.2], [9, -6.5], [15, -3.5], [15.5, 3], [10, 6.5], [1, 5], [-7, 6.5], [-13.5, 4.5]];
    const cr = Math.cos(POOL.rot), sr = Math.sin(POOL.rot);
    const poolEdge = outline(poolLocal.map(([x, z]) => [POOL.x + x * cr - z * sr, POOL.z + x * sr + z * cr]), 90);
    const water = [slabGeo(planShape(offsetPts(poolEdge, 0)), DECK, 0.62)];
    const jac = new THREE.CircleGeometry(2.6, 24);
    jac.rotateX(-Math.PI / 2);
    jac.translate(POOL.x + 19 * cr, DECK + 0.75, POOL.z + 19 * sr);
    water.push(jac);
    const pool = mesh('IslandPool', merge(water), materials.water);
    const jacRing = new THREE.TorusGeometry(2.9, 0.35, 6, 28);
    jacRing.rotateX(Math.PI / 2);
    jacRing.translate(POOL.x + 19 * cr, DECK + 0.7, POOL.z + 19 * sr);
    const coping = mesh('IslandPoolCoping', merge([
      sweepClosed(poolEdge, [[0, DECK + 0.3], [0, DECK + 0.78], [1.3, DECK + 0.78], [1.3, DECK + 0.3]]), jacRing,
    ]), materials.concrete);

    // private curving bridge from the front of the island to Jumeirah Beach (~280 m away)
    // CUSTOMISE: control points (x, deck height, z) from the island to the beach.
    const bridgeCurve = new THREE.CatmullRomCurve3([
      new V3(0, DECK + 0.3, 140), new V3(-3, DECK + 0.4, 178), new V3(-28, DECK + 0.3, 232),
      new V3(-74, DECK, 292), new V3(-118, DECK - 0.5, 346), new V3(-136, DECK - 0.7, 372),
    ]);
    const SEG = 72, bridgeDeck = [], piers = [], rails = [];
    const side = new V3();
    for (let i = 0; i < SEG; i++) {
      const a = bridgeCurve.getPointAt(i / SEG), b = bridgeCurve.getPointAt((i + 1) / SEG);
      const mid = a.clone().add(b).multiplyScalar(0.5);
      bridgeDeck.push({ p: mid.clone().setY(mid.y - 1.0), s: new V3(a.distanceTo(b) + 0.3, 2.0, 10.5), ry: Math.atan2(-(b.z - a.z), b.x - a.x) });
      side.subVectors(b, a).setY(0).normalize();
      side.set(-side.z, 0, side.x);
      for (const sgn of [-1, 1]) {
        const ra = a.clone().addScaledVector(side, sgn * 4.9), rb = b.clone().addScaledVector(side, sgn * 4.9);
        rails.push([ra.clone().setY(a.y + 1.15), rb.clone().setY(b.y + 1.15), 0.08]);
        rails.push([ra.clone().setY(a.y + 0.6), rb.clone().setY(b.y + 0.6), 0.04]);
        rails.push([ra, ra.clone().setY(a.y + 1.15), 0.05]);
      }
      if (i % 7 === 3 && mid.z > 166) piers.push([new V3(mid.x, -3, mid.z), new V3(mid.x, mid.y - 2, mid.z), 1.5]);
    }
    const end = bridgeCurve.getPointAt(1);
    bridgeDeck.push({ p: new V3(end.x, end.y / 2 - 0.5, end.z + 4), s: new V3(14, end.y + 1, 10) }); // beach abutment
    const bridge = boxInstances('IslandBridge', bridgeDeck, materials.white);
    const bridgeRailing = strutInstances('IslandBridgeRailing', rails, materials.white);
    const bridgePiers = strutInstances('IslandBridgePiers', piers, materials.concrete);

    // Jumeirah Beach on the mainland, in front of the sail
    const beach = mesh('Beach', new THREE.PlaneGeometry(3200, 360), materials.deck);
    beach.rotation.x = -Math.PI / 2;
    beach.position.set(160, 0.7, 540);

    const island = group('Island', deck, curb, promenade, lawn, revetment, armour, armourHoles, plaza, basin, fountain,
      mesh('IslandFountainWater', pondGeo, materials.water), pylons, pool, coping, bridge, bridgeRailing, bridgePiers, beach);

    // ---- props: palms, sun loungers and umbrellas (seeded scatter)
    if (cfg.props) {
      const towerZone = (x, z, pad) => {
        const zl = z - TOWER_Z;
        if (zl < -16 - pad || zl > frontZ(0) + stripD(0) + bowAt(0) + pad) return false;
        const w = zl <= 0 ? backW(0) : wallXAtZ(0, Math.min(zl, frontZ(0)));
        return Math.abs(x) < w + pad;
      };
      const inPlaza = (x, z, pad) => Math.hypot(x - PLAZA.x, z - PLAZA.z) < 29 + pad || (Math.abs(x) < 7 + pad && z > 110);
      const nearPool = (x, z, pad) => Math.hypot(x - POOL.x, z - POOL.z) < 17 + pad;
      const lawnIn = offsetPts(edge, -11);
      const ok = (x, z, pad) => insidePoly(lawnIn, x, z) && !towerZone(x, z, pad) && !inPlaza(x, z, pad) && !nearPool(x, z, pad * 0.5);

      // palms: a ring along the lawn edge plus two groves either side of the plaza
      const palms = [];
      const ring = outline(ISLAND, 220).map((s) => [s.x - s.nx * 12, s.z - s.nz * 12]);
      let acc = 0, next = 0;
      ring.forEach((p, i) => {
        const q = ring[(i + 1) % ring.length];
        if (acc >= next && ok(p[0], p[1], 6)) { palms.push(p); next = acc + 13 + rand() * 5; }
        acc += Math.hypot(q[0] - p[0], q[1] - p[1]);
      });
      for (const sx of [-1, 1]) {
        for (let k = 0; k < 9; k++) {
          const a = rand() * Math.PI * 2, r = 3 + rand() * 9;
          const x = sx * 44 + Math.cos(a) * r, z = 104 + Math.sin(a) * r * 1.3;
          if (insidePoly(lawnIn, x, z)) palms.push([x, z]);
        }
      }
      const trunkGeo = new THREE.CylinderGeometry(0.26, 0.42, 1, 7);
      trunkGeo.translate(0, 0.5, 0);
      const crownGeo = (() => {
        const pos = [], idx = [];
        const F = 10, S = 5;
        for (let f = 0; f < F; f++) {
          const a = (f / F) * Math.PI * 2 + (f % 2) * 0.25, ca = Math.cos(a), sa = Math.sin(a);
          const droop = 0.45 + (f % 3) * 0.3, base = pos.length / 3;
          for (let k = 0; k <= S; k++) {
            const s = k / S, r = 0.3 + s * 4.4;
            const y = 1.9 * s - droop * 3.4 * s * s;
            const w = 0.85 * Math.sin(Math.PI * Math.min(1, s * 1.1 + 0.05)) + 0.04;
            pos.push(ca * r - sa * w, y, sa * r + ca * w, ca * r + sa * w, y, sa * r - ca * w);
          }
          for (let k = 0; k < S; k++) { const i0 = base + k * 2; idx.push(i0, i0 + 1, i0 + 2, i0 + 1, i0 + 3, i0 + 2); }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setIndex(idx);
        g.computeVertexNormals();
        return g;
      })();
      const trunks = [], crowns = [];
      palms.forEach(([x, z]) => {
        const h = 9 + rand() * 5, lx = (rand() - 0.5) * 0.12, lz = (rand() - 0.5) * 0.12;
        const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(lx, 0, lz));
        const base = new V3(x, DECK + 0.35, z);
        trunks.push({ p: base, q, s: new V3(1, h, 1) });
        crowns.push({ p: base.clone().addScaledVector(UP.clone().applyQuaternion(q), h), ry: rand() * 6.28, s: new V3(1, 1, 1).multiplyScalar(0.9 + rand() * 0.3) });
      });

      // sun loungers: along the promenade round the back half, and in rows on the back lawn
      const loungers = [], umbrellas = [];
      const prom = outline(ISLAND, 330).map((s) => ({ x: s.x - s.nx * 4.4, z: s.z - s.nz * 4.4, nx: s.nx, nz: s.nz }));
      prom.forEach((s, i) => {
        if (s.z > 30) return;
        if (towerZone(s.x, s.z, 4) || nearPool(s.x, s.z, -2)) return;
        loungers.push({ p: new V3(s.x, DECK + 0.22, s.z), ry: Math.atan2(s.nx, s.nz) });
        if (i % 4 === 0) umbrellas.push({ p: new V3(s.x - s.nx * 1.6, DECK + 0.22, s.z - s.nz * 1.6) });
      });
      for (let z = -88; z < 28; z += 8) {
        for (let x = -84; x <= 84; x += 6.5) {
          if (!ok(x, z, 4)) continue;
          const ry = Math.atan2(x, z - TOWER_Z);
          const c = Math.cos(ry), sn = Math.sin(ry);
          for (const o of [-0.65, 0.65]) loungers.push({ p: new V3(x + o * c, DECK + 0.38, z - o * sn), ry });
          umbrellas.push({ p: new V3(x - 1.4 * sn, DECK + 0.38, z - 1.4 * c) });
        }
      }
      const frameGeo = new THREE.BoxGeometry(0.74, 0.3, 2.0);
      frameGeo.translate(0, 0.15, 0);
      const pad = new THREE.BoxGeometry(0.66, 0.1, 1.3);
      pad.translate(0, 0.35, 0.33);
      const back = new THREE.BoxGeometry(0.66, 0.1, 0.78);
      back.rotateX(0.6);
      back.translate(0, 0.58, -0.6);
      const cushionGeo = merge([pad, back]);
      const canopyGeo = new THREE.ConeGeometry(2.3, 0.55, 4, 1, true);
      canopyGeo.rotateY(Math.PI / 4);
      canopyGeo.translate(0, 2.6, 0);
      const poleGeo = new THREE.CylinderGeometry(0.05, 0.05, 2.6, 5);
      poleGeo.translate(0, 1.3, 0);

      island.add(
        instances('IslandPalmTrunks', trunkGeo, materials.wood, trunks),
        instances('IslandPalmFronds', crownGeo, materials.foliage, crowns),
        instances('IslandLoungerFrames', frameGeo, materials.wood, loungers),
        instances('IslandLoungerCushions', cushionGeo, materials.white, loungers),
        instances('IslandUmbrellas', canopyGeo, materials.sail, umbrellas),
        instances('IslandUmbrellaPoles', poleGeo, materials.metal, umbrellas),
      );
    }
    burjAlArab.add(island);

    anchors.bridge = bridgeCurve.getPointAt(0.2).add(new V3(0, 3, 0));
    anchors.pool = new V3(POOL.x, DECK + 1.5, POOL.z);
    anchors.fountain = new V3(PLAZA.x, DECK + 5, PLAZA.z);
    const rv = edge.filter((s) => s.x > 0).reduce((best, s) => (Math.abs(s.z - 48) < Math.abs(best.z - 48) ? s : best));
    anchors.revetment = new V3(rv.x + rv.nx * 8, DECK - 4, rv.z + rv.nz * 8);
  }

  // ================================================================ 2. SPINE + MAST (rear)
  {
    const H = ROOF + 4;
    // white side slabs of the spine; between them a blue glass strip runs the full height of the back
    const D = SPINE_DEPTH;
    const lower = boxInstances('Spine', [-1, 1].map((sx) => ({ p: new V3(sx * 6.5, H / 2, -D / 2), s: new V3(5, H, D) })), materials.white);
    // glass: down the middle of the back face, and a narrow strip on each side face near the back
    const glassBox = (w, d, x, z) => { const g = new THREE.BoxGeometry(w, H, d); g.translate(x, H / 2, z); return g; };
    const strip = mesh('SpineGlass', merge([glassBox(8, D - 1.4, 0, -D / 2 - 0.1), glassBox(0.4, 6, -9.1, -D + 3.2), glassBox(0.4, 6, 9.1, -D + 3.2)]), materials.glass);

    // foot of the spine: sloping buttresses, a glass drum bulging out of the back, and a triangular canopy
    const butShape = new THREE.Shape();
    butShape.moveTo(D, 0); butShape.lineTo(D + 10, 0); butShape.lineTo(D, 28); butShape.closePath();
    const buttress = [-1, 1].map((sx) => {
      const g = new THREE.ExtrudeGeometry(butShape, { depth: 5, bevelEnabled: false });
      g.rotateY(Math.PI / 2);              // shape x -> -z, extrusion -> +x
      g.translate(sx > 0 ? 4 : -9, 0, 0);
      return g;
    });
    const buttresses = mesh('SpineButtresses', merge(buttress), materials.white);
    const drum = mesh('SpineBaseDrum', new THREE.CylinderGeometry(6.5, 6.5, 26, 36), materials.glass);
    drum.position.set(0, 13, -D + 1);
    const canopyPts = [[-22, -D + 4], [22, -D + 4], [4, -D - 34], [-4, -D - 34]];
    const canopy = mesh('SpineCanopy', slabGeo(planShape(canopyPts), 9.5, 0.7), materials.white);

    // above the roof: twin columns joined by ladder rungs, a head block where the arches meet, then the spire
    const colH = ARCH - ROOF + 3;
    const cols = [-1, 1].map((sx) => ({ p: new V3(sx * 6, ROOF + colH / 2, -D / 2), s: new V3(4.6, colH, D - 2) }));
    const rungs = [];
    for (let y = ROOF + 6; y < ARCH - 3; y += 6.5) rungs.push({ p: new V3(0, y, -D / 2), s: new V3(8, 1.1, D - 5) });
    const head = [{ p: new V3(0, ARCH, -D / 2), s: new V3(16, 5, D - 1) }];
    const upper = boxInstances('MastColumns', cols.concat(rungs, head), materials.white);

    const spireLen = SPIRE - ARCH - 2;
    const spire = mesh('Mast', new THREE.CylinderGeometry(0.45, 1.7, spireLen, 16, 1), materials.white);
    spire.position.set(0, ARCH + 2 + spireLen / 2, -D / 2);

    tower.add(group('MainSpine', lower, strip, buttresses, drum, canopy, upper, spire));
  }

  // ================================================================ 3. GLASS: side walls, front strips, bands, roof, crown drum
  {
    const rows = 40;
    const glassLeft = mesh('GlassCurtainWallLeft', parametricSurface(rows, 8, (v, u, p) => wallPoint(-1, v, u, p)), materials.glass);
    const glassRight = mesh('GlassCurtainWallRight', parametricSurface(rows, 8, (v, u, p) => wallPoint(1, v, u, p)), materials.glass);
    const stripLeft = mesh('GlassFrontStripLeft', parametricSurface(rows, 2, (v, u, p) => stripPoint(-1, v, u, p)), materials.glass);
    const stripRight = mesh('GlassFrontStripRight', parametricSurface(rows, 2, (v, u, p) => stripPoint(1, v, u, p)), materials.glass);

    // white bands: thin spandrels on the side walls, deeper ones on the front strips (one per duplex level)
    const bands = [];
    const a = new V3(), b = new V3(), n = new V3();
    for (let y = 4; y < ROOF - 1.5; y += 7.4) {
      const t = y / ROOF;
      for (const sd of [-1, 1]) {
        wallPoint(sd, t, 0, a); wallPoint(sd, t, 1, b); wallNormal(sd, t, n);
        bands.push(spanBox(a, b, 0.8, 0.6, n, 0.3));
        stripPoint(sd, t, 0, a); stripPoint(sd, t, 1, b); stripNormal(sd, t, n);
        bands.push(spanBox(a, b, 2.3, 0.5, n, 0.25));
      }
    }
    const bandMesh = boxInstances('GlassBands', bands, materials.white);

    // white edges up the outer wing corners and along both edges of each glass strip
    const edges = [];
    const N = 40;
    for (const sd of [-1, 1]) {
      for (let i = 0; i < N; i++) {
        const t0 = i / N, t1 = (i + 1) / N;
        edges.push([stripPoint(sd, t0, 0), stripPoint(sd, t1, 0), 1.0]);
        edges.push([stripPoint(sd, t0, 1), stripPoint(sd, t1, 1), 0.7]);
      }
    }
    const wingEdges = strutInstances('WingEdges', edges, materials.white);

    // crown drum: blue glass cylinder at the top of the sail, under the helipad
    const T = 1;
    const RD = 0.95 * sailW(T);
    const ZC = sailPoint(0, SAIL_TOP / ROOF).z - RD - 2;
    const crown = mesh('CrownDrum', new THREE.CylinderGeometry(RD, RD, 12.6, 40, 1, true), materials.glass);
    crown.position.set(0, ROOF - 12 + 6.3, ZC);
    const crownLid = mesh('CrownLid', new THREE.CylinderGeometry(RD + 0.4, RD + 0.4, 0.8, 40), materials.white);
    crownLid.position.set(0, ROOF + 0.6, ZC);

    // roof deck: the top floor plate with a concave cut where the crown drum rises through it
    const roofPts = [[-backW(T), 0], [-halfW(T), frontZ(T)], [-sailW(T), frontZ(T) + stripD(T)]];
    const rc = RD + 0.6;
    for (let i = 0; i <= 24; i++) {
      const phi = (i / 24) * Math.PI;
      roofPts.push([-rc * Math.cos(phi), ZC - rc * Math.sin(phi)]);
    }
    roofPts.push([sailW(T), frontZ(T) + stripD(T)], [halfW(T), frontZ(T)], [backW(T), 0]);
    const roof = mesh('Roof', slabGeo(planShape(roofPts), ROOF - 0.6, 1.2), materials.deck);

    // raised terraces and parapets on the roof, and the red line leading to the helipad
    const terr = [
      { p: new V3(0, ROOF + 1.2, 14), s: new V3(12, 1.2, 20) },
      { p: new V3(0, ROOF + 1.9, 12), s: new V3(7, 0.6, 13) },
      { p: new V3(-12, ROOF + 1.0, 21), s: new V3(7, 0.9, 15), ry: -0.28 },
      { p: new V3(12, ROOF + 1.0, 21), s: new V3(7, 0.9, 15), ry: 0.28 },
    ];
    for (const sd of [-1, 1]) {
      wallPoint(sd, T, 0, a); wallPoint(sd, T, 1, b);
      terr.push(spanBox(a.clone().setY(ROOF + 1.2), b.clone().setY(ROOF + 1.2), 1.6, 1.0));
      stripPoint(sd, T, 0, a); stripPoint(sd, T, 1, b);
      terr.push(spanBox(a.clone().setY(ROOF + 1.2), b.clone().setY(ROOF + 1.2), 1.6, 1.0));
    }
    const terraces = boxInstances('RoofTerraces', terr, materials.white);
    const lineA = new V3(-7, ROOF + 0.66, 10), lineB = new V3(0, ROOF + 0.66, ZC - RD);
    const redLine = boxInstances('RoofMarkingLine', [spanBox(lineA, lineB, 0.08, 0.7)], materials.accent);

    tower.add(group('GlassCore', glassLeft, glassRight, stripLeft, stripRight, bandMesh, wingEdges, roof, terraces, redLine, crown, crownLid));
    tower.userData.crown = { RD, ZC };
  }

  // ================================================================ 4. DOUBLE-CURVED FABRIC SAIL + ENTRANCE
  {
    const panels = cfg.sailPanels;
    const yAt = (v) => lerp(SAIL_BASE, SAIL_TOP, v);
    const sailGeo = parametricSurface(panels * 4, 24, (v, u, p) => {
      const s = u * 2 - 1, t = yAt(v) / ROOF;
      const scallop = 1.5 * (1 - 0.5 * v) * Math.abs(Math.sin(Math.PI * v * panels)); // bulging fabric bays
      sailPoint(s, t, scallop, p);
    });
    const sail = mesh('SailFabric', sailGeo, materials.sail);

    // thin horizontal ribs where the fabric bays meet
    const ribs = [];
    for (let k = 1; k < panels; k++) {
      const t = yAt(k / panels) / ROOF;
      const pts = [];
      for (let i = 0; i <= 16; i++) pts.push(sailPoint((i / 16) * 2 - 1, t).add(new V3(0, 0, 0.15)));
      for (let i = 0; i < 16; i++) ribs.push([pts[i], pts[i + 1], 0.28]);
    }
    const ribMesh = strutInstances('SailRibs', ribs, materials.white);

    // glazed entrance under the sail and its broad curved canopy
    const tb = SAIL_BASE / ROOF;
    const lobby = mesh('EntranceGlass', parametricSurface(2, 24, (v, u, p) => {
      sailPoint(u * 2 - 1, tb, -1.2, p);
      p.y = v * SAIL_BASE;
    }), materials.glass);
    const mullions = [];
    for (let i = 1; i < 12; i++) {
      const q = sailPoint((i / 12) * 2 - 1, tb, -1.2).add(new V3(0, 0, 0.3));
      mullions.push([q.clone().setY(0), q.clone().setY(SAIL_BASE), 0.16]);
    }
    const canopyPts = [];
    for (let i = 0; i <= 24; i++) {
      const s = (i / 24) * 2 - 1, q = sailPoint(s, tb);
      canopyPts.push([q.x * 1.08, q.z + 8.5 * (1 - 0.55 * s * s)]);
    }
    for (let i = 24; i >= 0; i--) { const q = sailPoint((i / 24) * 2 - 1, tb); canopyPts.push([q.x, q.z - 1.5]); }
    const canopy = mesh('EntranceCanopy', slabGeo(planShape(canopyPts), SAIL_BASE - 0.4, 0.8), materials.white);

    // the entrance gate (from photographs): a dark granite portal standing in front of the glass, under the canopy;
    // inside it gold-trimmed glass doors either side of a revolving door, on a red carpet; a gold plaque on each pier;
    // a row of polished granite spheres along the glass
    // CUSTOMISE: portal half-width (clear), depth, clear height and pier width
    const PW = 5.2, PD = 5.0, PH = 7.0, PT = 1.7;
    const g0 = sailPoint(0, tb, -1.2), pz = g0.z + PD / 2, doorZ = g0.z + 0.6;
    const slab = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
    const portal = mesh('EntrancePortal', merge([
      slab(PT, PH + 1.6, PD, -(PW + PT / 2), (PH + 1.6) / 2, pz), slab(PT, PH + 1.6, PD, PW + PT / 2, (PH + 1.6) / 2, pz),
      slab(2 * (PW + PT), 1.6, PD + 0.4, 0, PH + 0.8, pz + 0.2),
    ]), materials.dark);
    const doors = mesh('EntranceDoors', merge([
      new THREE.CylinderGeometry(1.5, 1.5, 3.4, 32, 1, true).translate(0, 1.7, doorZ + 0.9),   // revolving door drum
      ...[0, 1].map((k) => new THREE.BoxGeometry(2.9, 3.3, 0.05).rotateY(k * Math.PI / 2 + Math.PI / 4).translate(0, 1.65, doorZ + 0.9)),
      slab(1.9, 3.3, 0.08, -3.2, 1.65, doorZ), slab(1.9, 3.3, 0.08, 3.2, 1.65, doorZ),
      slab(2 * PW - 0.4, PH - 3.6, 0.08, 0, 3.6 + (PH - 3.6) / 2, doorZ),                       // glass above the doors
    ]), materials.glass);
    const trim = mesh('EntranceDoorTrim', merge([
      new THREE.CylinderGeometry(1.62, 1.62, 0.3, 32).translate(0, 3.55, doorZ + 0.9),
      ...[-1, 1].flatMap((s) => [slab(0.12, 3.3, 0.14, s * 2.25, 1.65, doorZ), slab(0.12, 3.3, 0.14, s * 4.15, 1.65, doorZ)]),
      slab(2 * PW - 0.4, 0.12, 0.14, 0, 3.42, doorZ),
      slab(1.0, 1.3, 0.06, -(PW + PT / 2), 3.4, pz + PD / 2 + 0.03), slab(1.0, 1.3, 0.06, PW + PT / 2, 3.4, pz + PD / 2 + 0.03),
    ]), materials.marking);
    const carpet = mesh('EntranceCarpet', slab(3.2, 0.04, PD + 7, 0, 0.5, g0.z + (PD + 7) / 2), materials.accent);
    const sw = sailW(tb), spheres = [];
    for (const s of [-1, 1]) {
      for (let x = PW + PT + 1.6; x < sw - 1.5; x += 1.7) {
        const q = sailPoint((s * x) / sw, tb, -1.2);
        spheres.push({ p: new V3(q.x, 0.98, q.z + 2.2) });
      }
    }
    const sphereRow = instances('EntranceSpheres', new THREE.SphereGeometry(0.5, 20, 14), materials.dark, spheres);
    anchors.entrance = new V3(0, DECK + PH * 0.6, TOWER_Z + g0.z + PD + 1);

    tower.add(group('FabricSail', sail, ribMesh, lobby, strutInstances('EntranceMullions', mullions, materials.white), canopy,
      group('EntranceGate', portal, doors, trim, carpet, sphereRow)));
  }

  // ================================================================ 5. EXOSKELETON: two pointed arches, outriggers, crossbeams, trusses
  {
    // CUSTOMISE: the arch's centreline, so that it reads as ONE frame from the island to the mast.
    // Side view (depth z against height y): up to y = 100 it runs just ahead of the outer wing corner (zLow); from there
    // to the mast it is one circular arc (CROWN, a cubic Bezier with circle-matching handles), so the bend is spread
    // evenly instead of bunching into a knee, meeting the mast about 28° above the horizontal. y values above 195 are
    // mapped onto ROOF..ARCH.
    const mapY = (y) => (y <= 195 ? (y * ROOF) / 195 : ROOF + ((y - 195) / 64) * (ARCH - ROOF));
    const zLow = profile([[0, 91], [60, 93], [100, 92]].map(([y, z]) => [mapY(y), z * DS]));
    const CROWN = [[100, 92], [166.3, 91.2], [227.6, 55.3], [259, -3]].map(([y, z]) => [mapY(y), z * DS]);
    const bez = (k, t) => { const s = 1 - t; return s * s * s * CROWN[0][k] + 3 * s * s * t * CROWN[1][k] + 3 * s * t * t * CROWN[2][k] + t * t * t * CROWN[3][k]; };
    const archZ = (y) => {
      if (y <= CROWN[0][0]) return zLow(y);
      let lo = 0, hi = 1;   // y(t) rises steadily along the crown: find t for this height by bisection
      for (let i = 0; i < 32; i++) { const m = (lo + hi) / 2; if (bez(0, m) < y) lo = m; else hi = m; }
      return bez(1, (lo + hi) / 2);
    };
    // Front view (half-width x against height y): widest at the base and tapering with the wings (xLow) up to y = 150,
    // then converging smoothly to the mast (x = 4.5) along a Hermite curve that starts with the taper's own slope, so
    // there is no step at the roof.
    const xLow = (y) => { const t = y / ROOF; return halfW(t) + 3 + 12 * Math.pow(Math.max(1 - t, 0), 1.2); };
    const XJ = mapY(150), XL = ARCH - XJ, X0 = xLow(XJ), XM0 = xLow(XJ + 0.5) - xLow(XJ - 0.5), XM1 = -0.9;
    const archX = (y) => {
      if (y <= XJ) return xLow(y);
      const s = Math.min(1, (y - XJ) / XL), s2 = s * s, s3 = s2 * s;
      return (2 * s3 - 3 * s2 + 1) * X0 + (s3 - 2 * s2 + s) * XL * XM0 + (-2 * s3 + 3 * s2) * 4.5 + (s3 - s2) * XL * XM1;
    };
    const archPoint = (side, y) => new V3(side * archX(y), y, archZ(y));

    /** Rectangular-section sweep (crisp faces); w across the arch, d in depth. Keeps `parameters.path`. */
    const sweepRect = (curve, segs, w, d) => {
      const ring = [[1, 1], [1, -1], [1, -1], [-1, -1], [-1, -1], [-1, 1], [-1, 1], [1, 1]];
      const pos = [], idx = [];
      const X = new V3(1, 0, 0), S = new V3(), Nn = new V3(), T = new V3(), P = new V3();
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
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      g.parameters = { path: curve };
      return g;
    };

    const exo = group('Exoskeleton');
    const struts = [], beams = [], portholes = [], trussMembers = [], footings = [];
    // CUSTOMISE: the three structural levels (fractions of the roof height) carrying the porthole crossbeams.
    const levels = [0.32, 0.62, 0.93].map((f) => f * ROOF);
    const holeGeo = new THREE.CylinderGeometry(1.15, 1.15, 0.3, 16);

    for (const side of [-1, 1]) {
      const label = side < 0 ? 'Left' : 'Right';
      // sampled every 8 m above y = 100 so the swept arch follows the smooth curve
      const ys = [0, 25, 50, 75, 100];
      for (let y = 108; y < ARCH - 4; y += 8) ys.push(y);
      ys.push(ARCH);
      const curve = new THREE.CatmullRomCurve3(ys.map((y) => archPoint(side, Math.min(y, ARCH))), false, 'centripetal');
      exo.add(mesh(`Exoskeleton${label}Arch`, sweepRect(curve, 140, 4.6, 3.6), materials.white));

      const n = new V3();
      levels.forEach((y, i) => {
        const t = y / ROOF;
        const A = archPoint(side, y);
        const W = stripPoint(side, t, 0);
        struts.push([A, W, 1.1]);                                               // outrigger to the wing corner
        struts.push([archPoint(side, y - 13), A.clone().lerp(W, 0.5), 0.6]);    // brace below it

        // deep crossbeam along the side wall, from the wing corner back to the spine, with round portholes
        wallNormal(side, t, n);
        const wa = wallPoint(side, t, 1), wb = wallPoint(side, t, 0.02);
        beams.push(spanBox(wa, wb, 5.6, 1.6, n, 0.8));
        for (let k = 0; k < 8; k++) {
          const u = 0.16 + (0.76 * k) / 7;
          portholes.push({ p: wallPoint(side, t, u).addScaledVector(n, 1.66), q: new THREE.Quaternion().setFromUnitVectors(UP, n) });
        }

        // diagonal Warren truss across the glass in the bay below this level: top-front down to bottom-back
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
          trussMembers.push([chordA[k], chordA[k + 1], 0.45], [chordB[k], chordB[k + 1], 0.45]);
          trussMembers.push(k % 2 ? [chordA[k], chordB[k + 1], 0.25] : [chordB[k], chordA[k + 1], 0.25]);
        }
      });
      footings.push(archPoint(side, 0));
    }

    exo.add(strutInstances('ExoskeletonOutriggers', struts, materials.white));
    exo.add(boxInstances('ExoskeletonCrossbeams', beams, materials.white));
    exo.add(instances('ExoskeletonPortholes', holeGeo, materials.dark, portholes));
    exo.add(strutInstances('ExoskeletonTrusses', trussMembers, materials.white));
    exo.add(boxInstances('ExoskeletonFootings', footings.map((p) => ({ p: new V3(p.x, 1.2, p.z), s: new V3(8, 2.4, 8) })), materials.metal));
    tower.add(exo);
  }

  // ================================================================ 6. HELIPAD: above the crown drum, cantilevered past the sail
  {
    const { RD, ZC } = tower.userData.crown;
    // CUSTOMISE: pad radius and centre (x, height, depth). 13.5 m radius ≈ the published 27 m diameter.
    const R = 13.5;
    const c = new V3(0, ROOF + 8.5, ZC + 6);

    // deck: green paint on top, white rim and underside
    const disc = mesh('HelipadDeck', new THREE.CylinderGeometry(R, R * 0.97, 1.2, 64), [materials.white, materials.helipad, materials.white]);
    disc.position.copy(c);
    const flat = (inner, outer, dy) => { const g = new THREE.RingGeometry(inner, outer, 64); g.rotateX(-Math.PI / 2); g.translate(c.x, c.y + dy, c.z); return g; };
    const ring = mesh('HelipadMarkingRing', flat(R * 0.36, R * 0.45, 0.62), materials.marking);
    const top = c.y + 0.64;
    const hParts = [[-2.2, 0.9, 5.6], [2.2, 0.9, 5.6], [0, 3.5, 0.9]].map(([dx, sx, sz]) => {
      const g = new THREE.BoxGeometry(sx, 0.06, sz); g.translate(c.x + dx, top, c.z); return g;
    });
    const hMark = mesh('HelipadMarkingH', merge([...hParts, flat(R * 0.9, R * 0.96, 0.62)]), materials.white);

    // dish-shaped cone under the pad, sitting on the crown drum
    const cone = mesh('HelipadCone', new THREE.ConeGeometry(R * 0.85, 7, 40, 1, true), materials.white);
    cone.rotation.x = Math.PI;
    cone.position.set(c.x, c.y - 0.6 - 3.5, c.z);

    // safety rail slightly below and outside the deck
    const railGeo = new THREE.TorusGeometry(R + 1.6, 0.14, 6, 72);
    railGeo.rotateX(Math.PI / 2);
    const rail = mesh('HelipadRailing', railGeo, materials.white);
    rail.position.set(c.x, c.y + 0.4, c.z);
    const posts = [];
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      posts.push([new V3(c.x + ca * (R - 0.3), c.y - 0.5, c.z + sa * (R - 0.3)), new V3(c.x + ca * (R + 1.6), c.y + 0.4, c.z + sa * (R + 1.6)), 0.08]);
    }
    const railPosts = strutInstances('HelipadRailPosts', posts, materials.white);

    const apex = new V3(c.x, c.y - 7.6, c.z);
    const supports = strutInstances('HelipadSupports', [
      [apex, new V3(-RD * 0.7, ROOF + 0.6, ZC - 3), 0.7],
      [apex, new V3(RD * 0.7, ROOF + 0.6, ZC - 3), 0.7],
      [new V3(c.x, c.y - 1, c.z - 9), new V3(0, ROOF + 1.2, ZC - RD - 6), 0.9],
    ], materials.white);

    tower.add(group('Helipad', disc, cone, rail, railPosts, ring, hMark, supports));
  }

  // ================================================================ 7. AL MUNTAHA / SKYVIEW: T-shaped wing off the back of the spine
  {
    // plan in Shape space (x, -z): from the spine back face (z0) to a gently convex back edge (z1), rounded corners
    const podShape = (hw, z0, z1, r, bulge) => {
      const y0 = -z0, y1 = -z1, s = new THREE.Shape();
      s.moveTo(-hw, y0);
      s.lineTo(hw, y0);
      s.lineTo(hw, y1 - r);
      s.quadraticCurveTo(hw, y1, hw - r, y1);
      s.quadraticCurveTo(0, y1 + bulge * 2, -(hw - r), y1);
      s.quadraticCurveTo(-hw, y1, -hw, y1 - r);
      s.closePath();
      return s;
    };
    // CUSTOMISE: pod height (just above the roof), half width and how far it cantilevers (27 m) behind the spine.
    const PY = ROOF + 1;
    const BACK = -SPINE_DEPTH, DEPTH = 27;
    const body = mesh('SkyviewPodBody', merge([
      slabGeo(podShape(25, BACK + 1, BACK - DEPTH, 8, 4), PY - 6.2, 4.5, 1.6),
      slabGeo(podShape(18, BACK + 1, BACK - DEPTH + 7, 6, 3), PY - 11, 3, 2.4),  // tapered keel underneath
    ]), materials.white);
    const glazing = mesh('SkyviewGlazing', slabGeo(podShape(25.9, BACK + 0.5, BACK - DEPTH - 0.9, 8.4, 4), PY - 1.6, 2.2), materials.glass);
    const roofCap = mesh('SkyviewRoof', slabGeo(podShape(25, BACK + 1, BACK - DEPTH, 8, 4), PY + 0.8, 0.9, 0.8), materials.white);

    const supports = strutInstances('SkyviewSupports', [-8, 8].map((x) => [
      new V3(x * 0.5, PY - 24, BACK - 0.6), new V3(x, PY - 10.5, BACK - 13), 0.8,
    ]), materials.white);

    tower.add(group('SkyviewRestaurant', body, glazing, roofCap, supports));
  }

  burjAlArab.add(tower);

  // ---------------------------------------------------------------- shadows + bookkeeping
  burjAlArab.traverse((o) => {
    if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
  });
  burjAlArab.getObjectByName('Beach').castShadow = false;
  delete tower.userData.crown;

  burjAlArab.userData.materials = materials;
  burjAlArab.userData.anchors = anchors;
  burjAlArab.userData.surfacePoint = (side, y, z, off = 0) => surfacePoint(side, y, z, off);
  burjAlArab.userData.dispose = () => {
    const geos = new Set();
    burjAlArab.traverse((o) => { if (o.isMesh) geos.add(o.geometry); });
    geos.forEach((g) => g.dispose());
    unitStrut.dispose();
    unitBox.dispose();
    Object.values(materials).forEach((m) => m.dispose());
  };

  return burjAlArab;
}
