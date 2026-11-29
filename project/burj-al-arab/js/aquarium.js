// Planted aquariums and fish schools, used by the atrium tanks and Al Mahara.
'use strict';

// ================================================================ NATURE AQUARIUM (Amano-style aquascape)
// Every tank (the atrium aquariums and Al Mahara) is a planted nature aquarium: dark aqua soil seen through the
// glass, a bright green carpet, hairgrass, blue-grey Seiryu stones, a white sand path edged with pebbles and red /
// pink / green stem-plant bushes, with schools of rummy-nose tetras (red head, glassy body, striped tail).
// CUSTOMISE: fish species in FISH, plant colours in PLANT, layouts in the buildAquascape() calls per room.
const PLANT = {
  carpet: [0x5cbf2f, 0x6ccf3a, 0x4fae2a, 0x7fd648, 0x58b83a],
  hair: [0x6fb83c, 0x86c94a, 0x5aa636],
  red: 0xc0182b, pink: 0xd9694f, lime: 0x8cc63f, green: 0x4f9e2f, dark: 0x2f7a2c, olive: 0xa6c34a,
};

/** Write a per-vertex colour from fn(x, y, z, color, vertexIndex). */
function paint(g, fn) {
  const P = g.attributes.position, c = new THREE.Color(), col = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { fn(P.getX(i), P.getY(i), P.getZ(i), c, i); c.toArray(col, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

// FISH — one tetra-shaped body (1 unit long, facing +x: lofted body, forked tail, dorsal and anal fins), painted per
// vertex for each species. Each species is a separate InstancedMesh, so schools stay one colour like real ones.
//   depth ........ body height factor (1 = slim tetra)
//   body(x, yn, c)  body colour; x = -0.32 (tail stem) .. 0.5 (snout), yn = -1 (belly) .. 1 (back)
//   tail(a, c) .... tail colour; a = 0 on the centre line .. 1 at the lobe tips
//   fin ........... dorsal / anal fin colour
// CUSTOMISE: add a species to FISH, then use its key in makeSchool(...).
const FC = (hex) => new THREE.Color(hex);
const FP = {
  red: FC(0xd3202b), olive: FC(0x8f9a7c), flank: FC(0xc8d0c4), belly: FC(0xeef1ec), black: FC(0x121416), white: FC(0xf3f3ef),
  blue: FC(0x22c8ff).multiplyScalar(1.8), cardRed: FC(0xe0162b), cardBack: FC(0x4f5a63), orange: FC(0xff6418), emberBack: FC(0xc9501a),
  emberBelly: FC(0xffa25e), copper: FC(0xe69a72), copperBack: FC(0xb7765a), copperBelly: FC(0xf2c6ad),
};
const glassy = (c, yn, back) => c.copy(FP.flank).lerp(back, smooth((yn - 0.1) / 0.6)).lerp(FP.belly, smooth((-yn - 0.2) / 0.5));
const FISH = {
  // rummy-nose tetra: red head, glassy olive-silver body, black wedge on the tail stem, black-and-white striped tail
  rummynose: {
    depth: 1, fin: FC(0xd9ddd5),
    body: (x, yn, c) => {
      glassy(c, yn, FP.olive);
      c.lerp(FP.black, smooth((-0.18 - x) / 0.08) * (1 - smooth((Math.abs(yn) - 0.35) / 0.3)));
      c.lerp(FP.red, smooth((x + 0.06) / 0.26) * (0.75 + 0.25 * smooth((x - 0.15) / 0.1)));
    },
    tail: (a, c) => c.copy(a < 0.2 || (a > 0.46 && a < 0.74) ? FP.black : FP.white),
  },
  // cardinal tetra: electric-blue stripe from the eye to the tail stem, red along the whole lower half
  cardinal: {
    depth: 0.95, fin: FC(0xd6dcdd),
    body: (x, yn, c) => {
      glassy(c, yn, FP.cardBack);
      c.lerp(FP.cardRed, smooth((-0.05 - yn) / 0.15) * smooth((0.42 - x) / 0.06));
      // iridescent stripe: brighter than white on purpose (vertex colour > 1) so it glows in dim light
      c.lerp(FP.blue, smooth((yn + 0.05) / 0.08) * smooth((0.6 - yn) / 0.08) * smooth((x + 0.26) / 0.05) * smooth((0.42 - x) / 0.04));
    },
    tail: (a, c) => c.set(0xd6dcdd),
  },
  // ember tetra: small and bright orange all over, darker back, paler belly, orange fins
  ember: {
    depth: 1.05, fin: FC(0xff8a4a),
    body: (x, yn, c) => c.copy(FP.orange).lerp(FP.emberBack, smooth((yn - 0.3) / 0.5)).lerp(FP.emberBelly, smooth((-yn - 0.3) / 0.5)),
    tail: (a, c) => c.copy(FP.orange).lerp(FP.white, smooth((a - 0.6) / 0.4) * 0.6),
  },
  // harlequin rasbora: deeper copper-pink body with a black triangle on the rear half, orange tail with dark edges
  harlequin: {
    depth: 1.25, fin: FC(0xe8936a),
    body: (x, yn, c) => {
      c.copy(FP.copper).lerp(FP.copperBack, smooth((yn - 0.35) / 0.5)).lerp(FP.copperBelly, smooth((-yn - 0.3) / 0.5));
      const k = (x + 0.26) / 0.38;
      if (k > 0) c.lerp(FP.black, (1 - smooth((Math.abs(yn - 0.1) - (0.08 + k * 0.62)) / 0.08)) * (1 - smooth((x - 0.12) / 0.03)));
    },
    tail: (a, c) => c.set(0xe0784a).lerp(FP.black, smooth((a - 0.7) / 0.2) * 0.5),
  },
};
const fishGeos = {};
function fishGeoFor(kind) {
  if (fishGeos[kind]) return fishGeos[kind];
  const sp = FISH[kind];
  const X = [-0.32, -0.2, 0.0, 0.16, 0.32, 0.44, 0.5], HH = [0.03, 0.058, 0.098, 0.104, 0.084, 0.05, 0.006];
  const hh = (x) => { let i = 0; while (i < X.length - 2 && x > X[i + 1]) i++; return sp.depth * (HH[i] + (HH[i + 1] - HH[i]) * smooth((x - X[i]) / (X[i + 1] - X[i]))); };
  const body = paint(surface(18, 14, (v, u, p) => {
    const x = -0.32 + v * 0.82, h = hh(x), a = u * TAU;
    p.set(x, Math.sin(a) * h, Math.cos(a) * h * 0.46);
  }), (x, y, z, c) => sp.body(x, y / Math.max(hh(x), 1e-3), c));
  const TC = 16;
  const tail = paint(surface(6, TC, (v, u, p) => {
    const yn = u * 2 - 1, L = 0.2 - 0.1 * (1 - Math.abs(yn)) ** 2;
    p.set(-0.3 - v * L, yn * (0.028 + v * 0.115) * sp.depth, 0);
  }), (x, y, z, c, i) => sp.tail(Math.abs(((i % (TC + 1)) / TC) * 2 - 1), c));
  const tri = (pts) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3));
    g.setIndex([0, 1, 2]);
    g.computeVertexNormals();
    return paint(g, (x, y, z, c) => c.copy(sp.fin));
  };
  const dorsal = tri([[0.12, hh(0.12) - 0.01, 0], [-0.04, hh(-0.04) - 0.01, 0], [-0.03, hh(-0.04) + 0.07, 0]]);
  const anal = tri([[-0.04, -hh(-0.04) + 0.01, 0], [-0.2, -hh(-0.2) + 0.01, 0], [-0.17, -hh(-0.2) - 0.05, 0]]);
  // holoFlat marks the flat tail and fins (1) apart from the body (0), for the Cyber hologram's line pattern
  const parts = [[body, 0], [tail, 1], [dorsal, 1], [anal, 1]].map(([g, v]) => { g.setAttribute('holoFlat', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(v), 1)); return g; });
  return (fishGeos[kind] = mergeGeometries(parts));
}
// swimming: a travelling wave down the body, growing toward the tail; every fish has its own phase
const addSwim = (sh) => {
  sh.uniforms.time = shared.time;
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nuniform float time;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      { float ph = 0.0;
        #ifdef USE_INSTANCING
          ph = float(gl_InstanceID) * 2.399;
        #endif
        float tailW = smoothstep(0.3, -0.5, transformed.x);
        transformed.z += sin(transformed.x * 7.0 - time * 13.0 + ph) * 0.07 * tailW; }`);
};
const fishMat = std(0xffffff, { vertexColors: true, roughness: 0.38, metalness: 0.08, side: THREE.DoubleSide, emissive: 0x2a2220 });
fishMat.onBeforeCompile = addSwim;

/** `count` fish of species `kind` (a FISH key) split into `schools` groups. Each fish keeps a slot in a unit ball. */
function makeSchool(count, seed, scale, schools = 1, kind = 'rummynose') {
  const im = new THREE.InstancedMesh(fishGeoFor(kind), fishMat, count);
  im.frustumCulled = false;
  const rnd = seeded(seed);
  const data = [];
  for (let i = 0; i < count; i++) {
    let o;
    do { o = V(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1); } while (o.lengthSq() > 1);
    data.push({ school: i % schools, o, ph: [rnd() * TAU, rnd() * TAU, rnd() * TAU], s: scale * (0.85 + rnd() * 0.3) });
  }
  im.userData.fish = data;
  return im;
}
/**
 * Swim the schools of `im`: leaders[k](t) returns the centre of school k (a new Vector3), spread = [along, up,
 * across] half sizes in metres. Fish hold their slot (with a little wander) and face the way they move.
 * The school is laid out along its path; pass `axes` ({ T, U, S } unit vectors) to fix it to the tank instead
 * (a long, narrow tank, where a school turning round would otherwise swing out through the glass).
 */
const Y_UP = new THREE.Vector3(0, 1, 0), _fa = new THREE.Vector3(), _fb = new THREE.Vector3(), _fd = new THREE.Vector3();
function swimSchools(im, time, leaders, spread, axes = null) {
  const dt = 0.08;
  const frame = (a, b) => { const T = b.clone().sub(a).normalize(), S = T.clone().cross(Y_UP).normalize(); return { T, S, U: S.clone().cross(T) }; };
  const frames = leaders.map((L) => { const p0 = L(time), p1 = L(time + dt), p2 = L(time + 2 * dt); return [p0, axes || frame(p0, p1), p1, axes || frame(p1, p2)]; });
  im.userData.fish.forEach((f, i) => {
    const [p0, F0, p1, F1] = frames[f.school];
    const place = (out, p, F, t) => out.copy(p)
      .addScaledVector(F.T, (f.o.x + 0.2 * Math.sin(t * 0.6 + f.ph[0])) * spread[0])
      .addScaledVector(F.U, (f.o.y + 0.25 * Math.sin(t * 0.9 + f.ph[1])) * spread[1])
      .addScaledVector(F.S, (f.o.z + 0.2 * Math.sin(t * 0.75 + f.ph[2])) * spread[2]);
    place(_fa, p0, F0, time);
    _fd.subVectors(place(_fb, p1, F1, time + dt), _fa).normalize();
    dummy.position.copy(_fa);
    dummy.rotation.set(0, Math.atan2(-_fd.z, _fd.x), Math.asin(THREE.MathUtils.clamp(_fd.y, -1, 1)) * 0.7);
    dummy.scale.setScalar(f.s);
    dummy.updateMatrix();
    im.setMatrixAt(i, dummy.matrix);
  });
  im.instanceMatrix.needsUpdate = true;
}

/** Geometry built from diamond leaves (base, two sides, tip), base darker. leaf(origin, yaw, pitch, len, width, dark, shade). */
function leafGeo(addAll) {
  const pos = [], col = [], idx = [];
  const leaf = (o, yaw, pitch, len, wid, dark = 0.55, shade = 1) => {
    const cp = Math.cos(pitch), d = V(cp * Math.cos(yaw), Math.sin(pitch), cp * Math.sin(yaw)), s = V(-Math.sin(yaw), 0, Math.cos(yaw));
    const m = o.clone().addScaledVector(d, len * 0.42), n = pos.length / 3;
    [o, m.clone().addScaledVector(s, wid / 2), o.clone().addScaledVector(d, len), m.clone().addScaledVector(s, -wid / 2)].forEach((p, k) => {
      pos.push(p.x, p.y, p.z);
      const g = (k ? 1 : dark) * shade;
      col.push(g, g, g);
    });
    idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
  };
  addAll(leaf);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// carpet tuft (tiny round leaves in a low dome), hairgrass tuft, and a stem-plant sprig (unit height, leaf whorls
// crowding toward the tip; bushes are many sprigs)
const carpetGeo = leafGeo((leaf) => {
  const r = seeded(21);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU + r() * 0.5; leaf(V(Math.cos(a) * 0.025, 0.012 + r() * 0.04, Math.sin(a) * 0.025), a, 0.15 + r() * 0.5, 0.075 + r() * 0.03, 0.06); }
});
const hairGeo = leafGeo((leaf) => {
  const r = seeded(22);
  for (let k = 0; k < 11; k++) { const a = r() * TAU; leaf(V(Math.cos(a) * 0.03, 0, Math.sin(a) * 0.03), a, 1.15 + r() * 0.35, 0.4 + r() * 0.3, 0.014, 0.45); }
});
const stemGeo = leafGeo((leaf) => {
  leaf(V(0, 0, 0), 0, Math.PI / 2, 1, 0.03, 0.4, 0.6);
  for (let i = 0; i < 16; i++) {
    const t = 1 - Math.pow(1 - (i + 1) / 16, 1.3);
    for (let k = 0; k < 4; k++) leaf(V(0, t, 0), i * 0.7 + (k / 4) * TAU, 0.2 + t * 0.45, 0.22 * (1.1 - 0.45 * t), 0.075, 0.7, 0.6 + 0.4 * t);
  }
});
// plants sway gently in the current (more toward their tips)
const plantMat = std(0xffffff, { vertexColors: true, roughness: 0.72, side: THREE.DoubleSide });
plantMat.onBeforeCompile = (sh) => {
  sh.uniforms.time = shared.time;
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nuniform float time;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      { float ph = 0.0;
        #ifdef USE_INSTANCING
          ph = float(gl_InstanceID) * 0.61;
        #endif
        float k = transformed.y * transformed.y;
        transformed.x += sin(time * 0.9 + ph) * 0.035 * k;
        transformed.z += cos(time * 0.7 + ph * 1.3) * 0.025 * k; }`);
};

/** Seiryu stone, 1 m tall, base at y = 0: a noisy, tapered, leaning icosahedron with vertical flutes. */
const stoneMat = std(0xffffff, { vertexColors: true, flatShading: true, roughness: 0.82, metalness: 0.05 });
function seiryuGeo(rnd, detail = 3) {
  const g = new THREE.IcosahedronGeometry(1, detail);   // non-indexed; shared corners get identical offsets
  const P = g.attributes.position, v = new THREE.Vector3();
  const waves = Array.from({ length: 6 }, () => [V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().multiplyScalar(2 + rnd() * 4), rnd() * TAU, 0.04 + rnd() * 0.07]);
  const lean = (rnd() - 0.5) * 0.6, flutes = 7 + Math.floor(rnd() * 6), fph = rnd() * TAU;
  const dent = new Float32Array(P.count);
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i);
    let d = 0;
    for (const [f, ph, a] of waves) d += Math.sin(v.dot(f) + ph) * a;
    d -= Math.pow(Math.abs(Math.sin(Math.atan2(v.z, v.x) * flutes * 0.5 + fph + v.y * 1.5)), 6) * 0.08;
    v.multiplyScalar(1 + d);
    const t = (v.y + 1) / 2, taper = 1 - 0.62 * Math.pow(Math.max(t, 0), 1.3);
    P.setXYZ(i, v.x * taper + lean * t * t, Math.max(v.y, -0.55), v.z * taper * 0.8);
    dent[i] = d;
  }
  g.computeBoundingBox();
  const bb = g.boundingBox;
  g.translate(0, -bb.min.y, 0);
  g.scale(1, 1 / (bb.max.y - bb.min.y), 1);
  g.computeVertexNormals();
  // blue-grey skin, pale weathered tops, dark slate in the grooves
  const base = new THREE.Color(0x6c767c), top = new THREE.Color(0xbfc4c2), groove = new THREE.Color(0x353c42), N = g.attributes.normal;
  return paint(g, (x, y, z, c, i) => {
    c.copy(base).lerp(top, smooth((N.getY(i) - 0.55) / 0.35)).lerp(groove, smooth((-0.02 - dent[i]) / 0.07));
    c.multiplyScalar(0.92 + 0.16 * ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) / 2);
  });
}

/**
 * Plant a nature aquarium into `group` (local metres, y = 0 at the tank floor).
 *   inside(x, z), bounds [x0, x1, z0, z1], soilY(x, z) ... the tank floor and the soil height
 *   path [[x, z]...], pathW .............................. sand path centreline and width
 *   rocks [[x, z, height, yaw]] ........................... Seiryu stones
 *   bushes [[x, z, radius, height, colour]] ............... stem-plant bushes
 *   hair [[x, z, radius, count]] .......................... hairgrass patches
 *   tufts, tuftScale ...................................... carpet density and tuft size
 */
function buildAquascape(group, o) {
  const rnd = seeded(o.seed), c = new THREE.Color();
  const sample = () => [o.bounds[0] + (o.bounds[1] - o.bounds[0]) * rnd(), o.bounds[2] + (o.bounds[3] - o.bounds[2]) * rnd()];
  const pick = (list) => c.set(list[Math.floor(rnd() * list.length)]).offsetHSL(0, 0, (rnd() - 0.5) * 0.08);
  const fill = (name, geo, list) => {
    const im = new THREE.InstancedMesh(geo, plantMat, list.length);
    im.name = name;
    list.forEach((b, i) => {
      dummy.position.copy(b.p); dummy.rotation.set(0, b.ry, 0); dummy.scale.copy(b.s); dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
      im.setColorAt(i, b.c);
    });
    im.computeBoundingSphere();
    group.add(im);
  };

  // sand path: a ribbon that narrows toward the back, speckled, with dark pebbles along its edges
  const curve = new THREE.CatmullRomCurve3(o.path.map(([x, z]) => V(x, 0, z)));
  const pts = curve.getSpacedPoints(80);
  const halfW = (v) => o.pathW * (0.5 - 0.18 * v);
  const edgeDist = (x, z) => {
    let best = Infinity, bi = 0;
    pts.forEach((p, i) => { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < best) { best = d; bi = i; } });
    return Math.sqrt(best) - halfW(bi / 80);
  };
  const sandGeo = surface(80, 6, (v, u, p) => {
    const q = curve.getPointAt(v), t = curve.getTangentAt(v), side = (u * 2 - 1) * halfW(v) * (1 + 0.12 * Math.sin(v * 23 + u * 3));
    p.set(q.x - t.z * side, 0, q.z + t.x * side);
    p.y = o.soilY(p.x, p.z) + 0.035;
  });
  const sand = new THREE.Mesh(paint(sandGeo, (x, y, z, col) => col.setScalar(0.86 + rnd() * 0.14)), std(0xebe4d2, { vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }));
  sand.name = 'SandPath';
  const pebbles = [];
  for (let i = 0; i < 70; i++) {
    const v = rnd(), q = curve.getPointAt(v), t = curve.getTangentAt(v), side = (rnd() < 0.5 ? -1 : 1) * (halfW(v) + rnd() * 0.06);
    const x = q.x - t.z * side, z = q.z + t.x * side, s = 0.03 + rnd() * 0.05;
    pebbles.push({ p: V(x, o.soilY(x, z) + s * 0.4, z), ry: rnd() * TAU, s: V(s, s * 0.7, s * 1.2), c: new THREE.Color().setScalar(0.12 + rnd() * 0.3) });
  }
  const pebbleIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), std(0xffffff, { roughness: 0.6, flatShading: true }), pebbles.length);
  pebbleIM.name = 'PathPebbles';
  pebbles.forEach((b, i) => { dummy.position.copy(b.p); dummy.rotation.set(0, b.ry, 0); dummy.scale.copy(b.s); dummy.updateMatrix(); pebbleIM.setMatrixAt(i, dummy.matrix); pebbleIM.setColorAt(i, b.c); });
  pebbleIM.computeBoundingSphere();
  group.add(sand, pebbleIM);

  // Seiryu stones, sunk a little into the soil
  const foot = [];
  o.rocks.forEach(([x, z, h, ry]) => {
    const m = new THREE.Mesh(seiryuGeo(rnd, h > 1 ? 5 : 3), stoneMat);
    m.name = 'SeiryuStone';
    m.position.set(x, o.soilY(x, z) - 0.1 * h, z);
    m.rotation.y = ry;
    m.scale.set(h * 0.62, h, h * 0.5);
    group.add(m);
    foot.push([x, z, h * 0.34]);
  });
  const onRock = (x, z, pad = 0) => foot.some(([fx, fz, r]) => Math.hypot(x - fx, z - fz) < r + pad);

  // stem-plant bushes: sprigs in a dome (taller in the middle), one colour per bush
  const stems = [];
  o.bushes.forEach(([bx, bz, r, h, col]) => {
    const n = Math.round(r * r * 95);
    for (let k = 0; k < n; k++) {
      const a = rnd() * TAU, d = Math.sqrt(rnd()) * r, x = bx + Math.cos(a) * d, z = bz + Math.sin(a) * d;
      if (!o.inside(x, z)) continue;
      const sw = 1.2 + rnd() * 0.6, sh = h * (0.55 + 0.45 * Math.sqrt(1 - (d / r) ** 2)) * (0.85 + rnd() * 0.3);
      stems.push({ p: V(x, o.soilY(x, z), z), ry: rnd() * TAU, s: V(sw, sh, sw), c: c.set(col).offsetHSL((rnd() - 0.5) * 0.03, 0, (rnd() - 0.5) * 0.1).clone() });
    }
  });
  fill('AquascapeStems', stemGeo, stems);

  // hairgrass patches
  const hair = [];
  o.hair.forEach(([hx, hz, r, n]) => {
    for (let k = 0; k < n; k++) {
      const a = rnd() * TAU, d = Math.sqrt(rnd()) * r, x = hx + Math.cos(a) * d, z = hz + Math.sin(a) * d;
      if (!o.inside(x, z) || onRock(x, z) || edgeDist(x, z) < 0.05) continue;
      const s = 0.8 + rnd() * 0.5;
      hair.push({ p: V(x, o.soilY(x, z), z), ry: rnd() * TAU, s: V(s, s, s), c: pick(PLANT.hair).clone() });
    }
  });
  fill('AquascapeHairgrass', hairGeo, hair);

  // carpet: dense tufts everywhere except the path and the stones
  const tufts = [];
  for (let guard = 0; tufts.length < o.tufts && guard < o.tufts * 6; guard++) {
    const [x, z] = sample();
    if (!o.inside(x, z) || onRock(x, z, -0.05) || edgeDist(x, z) < 0.02) continue;
    const s = o.tuftScale * (0.8 + rnd() * 0.5);
    tufts.push({ p: V(x, o.soilY(x, z), z), ry: rnd() * TAU, s: V(s, s * (0.8 + rnd() * 0.5), s), c: pick(PLANT.carpet).clone() });
  }
  fill('AquascapeCarpet', carpetGeo, tufts);
}
// aqua soil: the top under the carpet is a dark leafy green; the band seen through the glass is brown
const soilTopMat = std(0x24461b, { roughness: 1, side: THREE.DoubleSide });
const soilMat = std(0xffffff, { vertexColors: true, roughness: 1, side: THREE.DoubleSide });
const soilSpeckle = (g) => { const r = seeded(31), brown = new THREE.Color(0x3b2a1c); return paint(g, (x, y, z, c) => c.copy(brown).multiplyScalar(0.7 + r() * 0.5)); };
