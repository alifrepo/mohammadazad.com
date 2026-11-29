"use strict";

const PLANT = {
  carpet: [ 6078255, 7130938, 5221930, 8377928, 5814330 ],
  hair: [ 7321660, 8833354, 5940790 ],
  red: 12589099,
  pink: 14248271,
  lime: 9225791,
  green: 5217839,
  dark: 3111468,
  olive: 10928970
};

function paint(g, fn) {
  const P = g.attributes.position, c = new THREE.Color, col = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    fn(P.getX(i), P.getY(i), P.getZ(i), c, i);
    c.toArray(col, i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return g;
}

const FC = hex => new THREE.Color(hex);

const FP = {
  red: FC(13836331),
  olive: FC(9411196),
  flank: FC(13160644),
  belly: FC(15659500),
  black: FC(1184790),
  white: FC(15987695),
  blue: FC(2279679).multiplyScalar(1.8),
  cardRed: FC(14685739),
  cardBack: FC(5200483),
  orange: FC(16737304),
  emberBack: FC(13193242),
  emberBelly: FC(16753246),
  copper: FC(15112818),
  copperBack: FC(12023386),
  copperBelly: FC(15910573)
};

const glassy = (c, yn, back) => c.copy(FP.flank).lerp(back, smooth((yn - .1) / .6)).lerp(FP.belly, smooth((-yn - .2) / .5));

const FISH = {
  rummynose: {
    depth: 1,
    fin: FC(14278101),
    body: (x, yn, c) => {
      glassy(c, yn, FP.olive);
      c.lerp(FP.black, smooth((-.18 - x) / .08) * (1 - smooth((Math.abs(yn) - .35) / .3)));
      c.lerp(FP.red, smooth((x + .06) / .26) * (.75 + .25 * smooth((x - .15) / .1)));
    },
    tail: (a, c) => c.copy(a < .2 || a > .46 && a < .74 ? FP.black : FP.white)
  },
  cardinal: {
    depth: .95,
    fin: FC(14081245),
    body: (x, yn, c) => {
      glassy(c, yn, FP.cardBack);
      c.lerp(FP.cardRed, smooth((-.05 - yn) / .15) * smooth((.42 - x) / .06));
      c.lerp(FP.blue, smooth((yn + .05) / .08) * smooth((.6 - yn) / .08) * smooth((x + .26) / .05) * smooth((.42 - x) / .04));
    },
    tail: (a, c) => c.set(14081245)
  },
  ember: {
    depth: 1.05,
    fin: FC(16747082),
    body: (x, yn, c) => c.copy(FP.orange).lerp(FP.emberBack, smooth((yn - .3) / .5)).lerp(FP.emberBelly, smooth((-yn - .3) / .5)),
    tail: (a, c) => c.copy(FP.orange).lerp(FP.white, smooth((a - .6) / .4) * .6)
  },
  harlequin: {
    depth: 1.25,
    fin: FC(15242090),
    body: (x, yn, c) => {
      c.copy(FP.copper).lerp(FP.copperBack, smooth((yn - .35) / .5)).lerp(FP.copperBelly, smooth((-yn - .3) / .5));
      const k = (x + .26) / .38;
      if (k > 0) c.lerp(FP.black, (1 - smooth((Math.abs(yn - .1) - (.08 + k * .62)) / .08)) * (1 - smooth((x - .12) / .03)));
    },
    tail: (a, c) => c.set(14710858).lerp(FP.black, smooth((a - .7) / .2) * .5)
  }
};

const fishGeos = {};

function fishGeoFor(kind) {
  if (fishGeos[kind]) return fishGeos[kind];
  const sp = FISH[kind];
  const X = [ -.32, -.2, 0, .16, .32, .44, .5 ], HH = [ .03, .058, .098, .104, .084, .05, .006 ];
  const hh = x => {
    let i = 0;
    while (i < X.length - 2 && x > X[i + 1]) i++;
    return sp.depth * (HH[i] + (HH[i + 1] - HH[i]) * smooth((x - X[i]) / (X[i + 1] - X[i])));
  };
  const body = paint(surface(18, 14, ((v, u, p) => {
    const x = -.32 + v * .82, h = hh(x), a = u * TAU;
    p.set(x, Math.sin(a) * h, Math.cos(a) * h * .46);
  })), ((x, y, z, c) => sp.body(x, y / Math.max(hh(x), .001), c)));
  const TC = 16;
  const tail = paint(surface(6, TC, ((v, u, p) => {
    const yn = u * 2 - 1, L = .2 - .1 * (1 - Math.abs(yn)) ** 2;
    p.set(-.3 - v * L, yn * (.028 + v * .115) * sp.depth, 0);
  })), ((x, y, z, c, i) => sp.tail(Math.abs(i % (TC + 1) / TC * 2 - 1), c)));
  const tri = pts => {
    const g = new THREE.BufferGeometry;
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts.flat(), 3));
    g.setIndex([ 0, 1, 2 ]);
    g.computeVertexNormals();
    return paint(g, ((x, y, z, c) => c.copy(sp.fin)));
  };
  const dorsal = tri([ [ .12, hh(.12) - .01, 0 ], [ -.04, hh(-.04) - .01, 0 ], [ -.03, hh(-.04) + .07, 0 ] ]);
  const anal = tri([ [ -.04, -hh(-.04) + .01, 0 ], [ -.2, -hh(-.2) + .01, 0 ], [ -.17, -hh(-.2) - .05, 0 ] ]);
  const parts = [ [ body, 0 ], [ tail, 1 ], [ dorsal, 1 ], [ anal, 1 ] ].map((([g, v]) => {
    g.setAttribute("holoFlat", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(v), 1));
    return g;
  }));
  return fishGeos[kind] = mergeGeometries(parts);
}

const addSwim = sh => {
  sh.uniforms.time = shared.time;
  sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float time;").replace("#include <begin_vertex>", `#include <begin_vertex>\n      { float ph = 0.0;\n        #ifdef USE_INSTANCING\n          ph = float(gl_InstanceID) * 2.399;\n        #endif\n        float tailW = smoothstep(0.3, -0.5, transformed.x);\n        transformed.z += sin(transformed.x * 7.0 - time * 13.0 + ph) * 0.07 * tailW; }`);
};

const fishMat = std(16777215, {
  vertexColors: true,
  roughness: .38,
  metalness: .08,
  side: THREE.DoubleSide,
  emissive: 2761248
});

fishMat.onBeforeCompile = addSwim;

function makeSchool(count, seed, scale, schools = 1, kind = "rummynose") {
  const im = new THREE.InstancedMesh(fishGeoFor(kind), fishMat, count);
  im.frustumCulled = false;
  const rnd = seeded(seed);
  const data = [];
  for (let i = 0; i < count; i++) {
    let o;
    do {
      o = V(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1);
    } while (o.lengthSq() > 1);
    data.push({
      school: i % schools,
      o: o,
      ph: [ rnd() * TAU, rnd() * TAU, rnd() * TAU ],
      s: scale * (.85 + rnd() * .3)
    });
  }
  im.userData.fish = data;
  return im;
}

const Y_UP = new THREE.Vector3(0, 1, 0), _fa = new THREE.Vector3, _fb = new THREE.Vector3, _fd = new THREE.Vector3;

function swimSchools(im, time, leaders, spread, axes = null) {
  const dt = .08;
  const frame = (a, b) => {
    const T = b.clone().sub(a).normalize(), S = T.clone().cross(Y_UP).normalize();
    return {
      T: T,
      S: S,
      U: S.clone().cross(T)
    };
  };
  const frames = leaders.map((L => {
    const p0 = L(time), p1 = L(time + dt), p2 = L(time + 2 * dt);
    return [ p0, axes || frame(p0, p1), p1, axes || frame(p1, p2) ];
  }));
  im.userData.fish.forEach(((f, i) => {
    const [p0, F0, p1, F1] = frames[f.school];
    const place = (out, p, F, t) => out.copy(p).addScaledVector(F.T, (f.o.x + .2 * Math.sin(t * .6 + f.ph[0])) * spread[0]).addScaledVector(F.U, (f.o.y + .25 * Math.sin(t * .9 + f.ph[1])) * spread[1]).addScaledVector(F.S, (f.o.z + .2 * Math.sin(t * .75 + f.ph[2])) * spread[2]);
    place(_fa, p0, F0, time);
    _fd.subVectors(place(_fb, p1, F1, time + dt), _fa).normalize();
    dummy.position.copy(_fa);
    dummy.rotation.set(0, Math.atan2(-_fd.z, _fd.x), Math.asin(THREE.MathUtils.clamp(_fd.y, -1, 1)) * .7);
    dummy.scale.setScalar(f.s);
    dummy.updateMatrix();
    im.setMatrixAt(i, dummy.matrix);
  }));
  im.instanceMatrix.needsUpdate = true;
}

function leafGeo(addAll) {
  const pos = [], col = [], idx = [];
  const leaf = (o, yaw, pitch, len, wid, dark = .55, shade = 1) => {
    const cp = Math.cos(pitch), d = V(cp * Math.cos(yaw), Math.sin(pitch), cp * Math.sin(yaw)), s = V(-Math.sin(yaw), 0, Math.cos(yaw));
    const m = o.clone().addScaledVector(d, len * .42), n = pos.length / 3;
    [ o, m.clone().addScaledVector(s, wid / 2), o.clone().addScaledVector(d, len), m.clone().addScaledVector(s, -wid / 2) ].forEach(((p, k) => {
      pos.push(p.x, p.y, p.z);
      const g = (k ? 1 : dark) * shade;
      col.push(g, g, g);
    }));
    idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
  };
  addAll(leaf);
  const g = new THREE.BufferGeometry;
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const carpetGeo = leafGeo((leaf => {
  const r = seeded(21);
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * TAU + r() * .5;
    leaf(V(Math.cos(a) * .025, .012 + r() * .04, Math.sin(a) * .025), a, .15 + r() * .5, .075 + r() * .03, .06);
  }
}));

const hairGeo = leafGeo((leaf => {
  const r = seeded(22);
  for (let k = 0; k < 11; k++) {
    const a = r() * TAU;
    leaf(V(Math.cos(a) * .03, 0, Math.sin(a) * .03), a, 1.15 + r() * .35, .4 + r() * .3, .014, .45);
  }
}));

const stemGeo = leafGeo((leaf => {
  leaf(V(0, 0, 0), 0, Math.PI / 2, 1, .03, .4, .6);
  for (let i = 0; i < 16; i++) {
    const t = 1 - Math.pow(1 - (i + 1) / 16, 1.3);
    for (let k = 0; k < 4; k++) leaf(V(0, t, 0), i * .7 + k / 4 * TAU, .2 + t * .45, .22 * (1.1 - .45 * t), .075, .7, .6 + .4 * t);
  }
}));

const plantMat = std(16777215, {
  vertexColors: true,
  roughness: .72,
  side: THREE.DoubleSide
});

plantMat.onBeforeCompile = sh => {
  sh.uniforms.time = shared.time;
  sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float time;").replace("#include <begin_vertex>", `#include <begin_vertex>\n      { float ph = 0.0;\n        #ifdef USE_INSTANCING\n          ph = float(gl_InstanceID) * 0.61;\n        #endif\n        float k = transformed.y * transformed.y;\n        transformed.x += sin(time * 0.9 + ph) * 0.035 * k;\n        transformed.z += cos(time * 0.7 + ph * 1.3) * 0.025 * k; }`);
};

const stoneMat = std(16777215, {
  vertexColors: true,
  flatShading: true,
  roughness: .82,
  metalness: .05
});

function seiryuGeo(rnd, detail = 3) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const P = g.attributes.position, v = new THREE.Vector3;
  const waves = Array.from({
    length: 6
  }, (() => [ V(rnd() - .5, rnd() - .5, rnd() - .5).normalize().multiplyScalar(2 + rnd() * 4), rnd() * TAU, .04 + rnd() * .07 ]));
  const lean = (rnd() - .5) * .6, flutes = 7 + Math.floor(rnd() * 6), fph = rnd() * TAU;
  const dent = new Float32Array(P.count);
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i);
    let d = 0;
    for (const [f, ph, a] of waves) d += Math.sin(v.dot(f) + ph) * a;
    d -= Math.pow(Math.abs(Math.sin(Math.atan2(v.z, v.x) * flutes * .5 + fph + v.y * 1.5)), 6) * .08;
    v.multiplyScalar(1 + d);
    const t = (v.y + 1) / 2, taper = 1 - .62 * Math.pow(Math.max(t, 0), 1.3);
    P.setXYZ(i, v.x * taper + lean * t * t, Math.max(v.y, -.55), v.z * taper * .8);
    dent[i] = d;
  }
  g.computeBoundingBox();
  const bb = g.boundingBox;
  g.translate(0, -bb.min.y, 0);
  g.scale(1, 1 / (bb.max.y - bb.min.y), 1);
  g.computeVertexNormals();
  const base = new THREE.Color(7108220), top = new THREE.Color(12567746), groove = new THREE.Color(3488834), N = g.attributes.normal;
  return paint(g, ((x, y, z, c, i) => {
    c.copy(base).lerp(top, smooth((N.getY(i) - .55) / .35)).lerp(groove, smooth((-.02 - dent[i]) / .07));
    c.multiplyScalar(.92 + .16 * (Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) / 2);
  }));
}

function buildAquascape(group, o) {
  const rnd = seeded(o.seed), c = new THREE.Color;
  const sample = () => [ o.bounds[0] + (o.bounds[1] - o.bounds[0]) * rnd(), o.bounds[2] + (o.bounds[3] - o.bounds[2]) * rnd() ];
  const pick = list => c.set(list[Math.floor(rnd() * list.length)]).offsetHSL(0, 0, (rnd() - .5) * .08);
  const fill = (name, geo, list) => {
    const im = new THREE.InstancedMesh(geo, plantMat, list.length);
    im.name = name;
    list.forEach(((b, i) => {
      dummy.position.copy(b.p);
      dummy.rotation.set(0, b.ry, 0);
      dummy.scale.copy(b.s);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
      im.setColorAt(i, b.c);
    }));
    im.computeBoundingSphere();
    group.add(im);
  };
  const curve = new THREE.CatmullRomCurve3(o.path.map((([x, z]) => V(x, 0, z))));
  const pts = curve.getSpacedPoints(80);
  const halfW = v => o.pathW * (.5 - .18 * v);
  const edgeDist = (x, z) => {
    let best = Infinity, bi = 0;
    pts.forEach(((p, i) => {
      const d = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (d < best) {
        best = d;
        bi = i;
      }
    }));
    return Math.sqrt(best) - halfW(bi / 80);
  };
  const sandGeo = surface(80, 6, ((v, u, p) => {
    const q = curve.getPointAt(v), t = curve.getTangentAt(v), side = (u * 2 - 1) * halfW(v) * (1 + .12 * Math.sin(v * 23 + u * 3));
    p.set(q.x - t.z * side, 0, q.z + t.x * side);
    p.y = o.soilY(p.x, p.z) + .035;
  }));
  const sand = new THREE.Mesh(paint(sandGeo, ((x, y, z, col) => col.setScalar(.86 + rnd() * .14))), std(15459538, {
    vertexColors: true,
    roughness: .95,
    side: THREE.DoubleSide
  }));
  sand.name = "SandPath";
  const pebbles = [];
  for (let i = 0; i < 70; i++) {
    const v = rnd(), q = curve.getPointAt(v), t = curve.getTangentAt(v), side = (rnd() < .5 ? -1 : 1) * (halfW(v) + rnd() * .06);
    const x = q.x - t.z * side, z = q.z + t.x * side, s = .03 + rnd() * .05;
    pebbles.push({
      p: V(x, o.soilY(x, z) + s * .4, z),
      ry: rnd() * TAU,
      s: V(s, s * .7, s * 1.2),
      c: (new THREE.Color).setScalar(.12 + rnd() * .3)
    });
  }
  const pebbleIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), std(16777215, {
    roughness: .6,
    flatShading: true
  }), pebbles.length);
  pebbleIM.name = "PathPebbles";
  pebbles.forEach(((b, i) => {
    dummy.position.copy(b.p);
    dummy.rotation.set(0, b.ry, 0);
    dummy.scale.copy(b.s);
    dummy.updateMatrix();
    pebbleIM.setMatrixAt(i, dummy.matrix);
    pebbleIM.setColorAt(i, b.c);
  }));
  pebbleIM.computeBoundingSphere();
  group.add(sand, pebbleIM);
  const foot = [];
  o.rocks.forEach((([x, z, h, ry]) => {
    const m = new THREE.Mesh(seiryuGeo(rnd, h > 1 ? 5 : 3), stoneMat);
    m.name = "SeiryuStone";
    m.position.set(x, o.soilY(x, z) - .1 * h, z);
    m.rotation.y = ry;
    m.scale.set(h * .62, h, h * .5);
    group.add(m);
    foot.push([ x, z, h * .34 ]);
  }));
  const onRock = (x, z, pad = 0) => foot.some((([fx, fz, r]) => Math.hypot(x - fx, z - fz) < r + pad));
  const stems = [];
  o.bushes.forEach((([bx, bz, r, h, col]) => {
    const n = Math.round(r * r * 95);
    for (let k = 0; k < n; k++) {
      const a = rnd() * TAU, d = Math.sqrt(rnd()) * r, x = bx + Math.cos(a) * d, z = bz + Math.sin(a) * d;
      if (!o.inside(x, z)) continue;
      const sw = 1.2 + rnd() * .6, sh = h * (.55 + .45 * Math.sqrt(1 - (d / r) ** 2)) * (.85 + rnd() * .3);
      stems.push({
        p: V(x, o.soilY(x, z), z),
        ry: rnd() * TAU,
        s: V(sw, sh, sw),
        c: c.set(col).offsetHSL((rnd() - .5) * .03, 0, (rnd() - .5) * .1).clone()
      });
    }
  }));
  fill("AquascapeStems", stemGeo, stems);
  const hair = [];
  o.hair.forEach((([hx, hz, r, n]) => {
    for (let k = 0; k < n; k++) {
      const a = rnd() * TAU, d = Math.sqrt(rnd()) * r, x = hx + Math.cos(a) * d, z = hz + Math.sin(a) * d;
      if (!o.inside(x, z) || onRock(x, z) || edgeDist(x, z) < .05) continue;
      const s = .8 + rnd() * .5;
      hair.push({
        p: V(x, o.soilY(x, z), z),
        ry: rnd() * TAU,
        s: V(s, s, s),
        c: pick(PLANT.hair).clone()
      });
    }
  }));
  fill("AquascapeHairgrass", hairGeo, hair);
  const tufts = [];
  for (let guard = 0; tufts.length < o.tufts && guard < o.tufts * 6; guard++) {
    const [x, z] = sample();
    if (!o.inside(x, z) || onRock(x, z, -.05) || edgeDist(x, z) < .02) continue;
    const s = o.tuftScale * (.8 + rnd() * .5);
    tufts.push({
      p: V(x, o.soilY(x, z), z),
      ry: rnd() * TAU,
      s: V(s, s * (.8 + rnd() * .5), s),
      c: pick(PLANT.carpet).clone()
    });
  }
  fill("AquascapeCarpet", carpetGeo, tufts);
}

const soilTopMat = std(2377243, {
  roughness: 1,
  side: THREE.DoubleSide
});

const soilMat = std(16777215, {
  vertexColors: true,
  roughness: 1,
  side: THREE.DoubleSide
});

const soilSpeckle = g => {
  const r = seeded(31), brown = new THREE.Color(3877404);
  return paint(g, ((x, y, z, c) => c.copy(brown).multiplyScalar(.7 + r() * .5)));
};