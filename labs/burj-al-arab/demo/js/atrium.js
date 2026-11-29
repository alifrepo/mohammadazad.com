"use strict";

const atrium = new THREE.Group;

atrium.name = "AtriumInterior";

const atriumAnim = {};

const swingDoors = [];

const atriumAnchors = {};

{
  const z0 = -40, PLAT = 8;
  const w = y => 30 * Math.pow(Math.max(1 - y / 200, 0), .62);
  const d = y => 80 * Math.pow(Math.max(1 - Math.pow(y / 200, 2.4), 0), .55);
  const wall = (s, y, u, out) => out.set(s * u * w(y), y, z0 + u * d(y));
  const frontPt = (s, y, out) => out.set(s * w(y), y, z0 + d(y) + (1 - s * s) * .16 * w(y));
  const _v = new THREE.Vector3;
  const FH = 14, GATE_S = .095, DOOR_H = 7.2;
  const EXT = 12, GK = (d(0) + EXT) / d(0);
  const frontG = (s, y, out) => out.set(s * GK * w(y), y, z0 + GK * d(y) + (1 - s * s) * .16 * GK * w(y));
  const wallMat = std(15986404, {
    roughness: .55,
    side: THREE.DoubleSide
  });
  [ -1, 1 ].forEach((s => atrium.add(new THREE.Mesh(surface(40, 6, ((v, u, p) => wall(s, v * 198, u, p))), wallMat))));
  const sailMat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: "varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `varying vec3 vW;\n      void main(){\n        float seam = smoothstep(0.0, 0.18, abs(fract(vW.y / 6.6) - 0.5) * 2.0);\n        float bay = 0.94 + 0.06 * sin(fract(vW.y / 6.6) * 3.14159);          // each bay bulges slightly brighter\n        vec3 col = mix(vec3(0.80, 0.80, 0.78), vec3(0.99, 0.97, 0.93) * bay, seam);\n        gl_FragColor = vec4(col, 1.0);\n        #include <colorspace_fragment>\n      }`
  });
  atrium.add(new THREE.Mesh(surface(40, 24, ((v, u, p) => frontPt(u * 2 - 1, FH + v * (198 - FH), p))), sailMat));
  const frontPos = [], frontIdx = [], soffPos = [], soffCol = [], soffIdx = [], railPos = [], railIdx = [];
  const lights = [], cusps = [], windows = [];
  const cBlue = new THREE.Color(1916830), cTeal = new THREE.Color(2068398), cGreen = new THREE.Color(3448924), col = new THREE.Color;
  for (let y = 16; y < 186; y += 6.6) {
    const t = y / 186;
    col.copy(cBlue).lerp(cTeal, smooth(t * 1.8)).lerp(cGreen, smooth((t - .55) * 2.4));
    for (const s of [ -1, 1 ]) {
      const W = w(y), D = d(y), L = Math.hypot(W, D);
      const nx = -s * D / L, nz = W / L;
      const bays = Math.max(2, Math.round(L * .86 / 9));
      const N = bays * 8, u0 = .06, u1 = .95;
      const sb = soffPos.length / 3, fb = frontPos.length / 3, rb = railPos.length / 3;
      for (let k = 0; k <= N; k++) {
        const f = k / N, u = u0 + (u1 - u0) * f;
        const inset = 3.6 - 1.7 * Math.sin(Math.PI * (f * bays % 1));
        const wx = s * u * W, wz = z0 + u * D;
        const fx = wx + nx * inset, fz = wz + nz * inset;
        soffPos.push(wx, y - .75, wz, fx, y - .75, fz);
        soffCol.push(col.r, col.g, col.b, col.r, col.g, col.b);
        frontPos.push(fx, y - .85, fz, fx, y + .7, fz);
        railPos.push(fx + nx * .06, y + .68, fz + nz * .06, fx + nx * .06, y + .9, fz + nz * .06);
        if (k < N) {
          const a = sb + k * 2, b = fb + k * 2, r = rb + k * 2;
          soffIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
          frontIdx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
          railIdx.push(r, r + 2, r + 1, r + 1, r + 2, r + 3);
        }
        if (k % 8 === 0) cusps.push(new THREE.Vector3(fx, y + .8, fz));
        if (k % 8 === 4 || k % 8 === 1 || k % 8 === 7) lights.push(new THREE.Vector3(wx + nx * 1.6, y - .82, wz + nz * 1.6));
        if (k % 8 === 4 && y < 180) windows.push({
          p: V(wx + nx * .08, y + 3.3, wz + nz * .08),
          ry: Math.atan2(nx, nz),
          sc: THREE.MathUtils.clamp(W / 24, .45, 1)
        });
      }
    }
  }
  const frontGeo = new THREE.BufferGeometry;
  frontGeo.setAttribute("position", new THREE.Float32BufferAttribute(frontPos, 3));
  frontGeo.setIndex(frontIdx);
  frontGeo.computeVertexNormals();
  atrium.add(new THREE.Mesh(frontGeo, std(16777215, {
    roughness: .4,
    side: THREE.DoubleSide
  })));
  const soffGeo = new THREE.BufferGeometry;
  soffGeo.setAttribute("position", new THREE.Float32BufferAttribute(soffPos, 3));
  soffGeo.setAttribute("color", new THREE.Float32BufferAttribute(soffCol, 3));
  soffGeo.setIndex(soffIdx);
  soffGeo.computeVertexNormals();
  atrium.add(new THREE.Mesh(soffGeo, std(16777215, {
    vertexColors: true,
    roughness: .6,
    side: THREE.DoubleSide
  })));
  const dot = new THREE.InstancedMesh(new THREE.SphereGeometry(.16, 8, 6), new THREE.MeshBasicMaterial({
    color: 16773572
  }), lights.length);
  lights.forEach(((p, i) => dot.setMatrixAt(i, (new THREE.Matrix4).makeTranslation(p.x, p.y, p.z))));
  dot.computeBoundingSphere();
  const dome = new THREE.InstancedMesh(new THREE.SphereGeometry(.32, 10, 6, 0, TAU, 0, Math.PI / 2), std(14674414, {
    roughness: .08,
    metalness: .3
  }), cusps.length);
  cusps.forEach(((p, i) => dome.setMatrixAt(i, (new THREE.Matrix4).makeTranslation(p.x, p.y, p.z))));
  dome.computeBoundingSphere();
  const railGeo = new THREE.BufferGeometry;
  railGeo.setAttribute("position", new THREE.Float32BufferAttribute(railPos, 3));
  railGeo.setIndex(railIdx);
  railGeo.computeVertexNormals();
  const winShape = new THREE.Shape;
  winShape.moveTo(-1, -1.3);
  winShape.lineTo(1, -1.3);
  winShape.lineTo(1.6, 1.3);
  winShape.lineTo(-1.6, 1.3);
  winShape.closePath();
  const win = new THREE.InstancedMesh(new THREE.ShapeGeometry(winShape), std(1912726, {
    roughness: .3,
    emissive: 727658,
    emissiveIntensity: .6,
    side: THREE.DoubleSide
  }), windows.length);
  windows.forEach(((b, i) => {
    dummy.position.copy(b.p);
    dummy.rotation.set(0, b.ry, 0);
    dummy.scale.setScalar(b.sc);
    dummy.updateMatrix();
    win.setMatrixAt(i, dummy.matrix);
  }));
  win.computeBoundingSphere();
  const goldRail = goldMat.clone();
  goldRail.side = THREE.DoubleSide;
  atrium.add(dot, dome, new THREE.Mesh(railGeo, goldRail), win);
  const tileTex = (colors, grout) => canvasTex(512, 512, (g => {
    const r = seeded(9);
    colors.forEach(((c, i) => {
      const x = i % 2 * 256, y = Math.floor(i / 2) * 256;
      g.fillStyle = c;
      g.fillRect(x, y, 256, 256);
      g.fillStyle = `rgba(255,255,255,${.03 + r() * .05})`;
      g.fillRect(x, y, 256, 256);
      g.strokeStyle = "rgba(255,255,255,0.08)";
      g.lineWidth = 2;
      for (let k = 0; k < 5; k++) {
        g.beginPath();
        g.moveTo(x + r() * 256, y);
        g.bezierCurveTo(x + r() * 256, y + 90, x + r() * 256, y + 170, x + r() * 256, y + 256);
        g.stroke();
      }
    }));
    g.strokeStyle = grout;
    g.lineWidth = 4;
    g.beginPath();
    for (const q of [ 0, 256, 512 ]) {
      g.moveTo(q, 0);
      g.lineTo(q, 512);
      g.moveTo(0, q);
      g.lineTo(512, q);
    }
    g.stroke();
  }));
  const medallionTex = canvasTex(1024, 1024, ((g, S) => {
    const c = S / 2, R = c * .98;
    const disc = (r, fill, stroke, lw) => {
      g.beginPath();
      g.arc(c, c, r, 0, TAU);
      if (fill) {
        g.fillStyle = fill;
        g.fill();
      }
      if (stroke) {
        g.strokeStyle = stroke;
        g.lineWidth = lw;
        g.stroke();
      }
    };
    g.fillStyle = "#d6a420";
    g.fillRect(0, 0, S, S);
    disc(R, "#c9a23a");
    disc(R * .96, "#2d47b5");
    g.strokeStyle = "#dfe6ff";
    g.lineWidth = 7;
    for (let i = 0; i < 30; i++) {
      const a0 = i / 30 * TAU, cx = c + Math.cos(a0) * R * .875, cy = c + Math.sin(a0) * R * .875;
      g.beginPath();
      for (let t = 0; t <= 3.2 * Math.PI; t += .2) {
        const rr = 3 + t * 3.6;
        g.lineTo(cx + Math.cos(t + a0) * rr, cy + Math.sin(t + a0) * rr);
      }
      g.stroke();
    }
    disc(R * .79, "#ffffff", "#1d2a72", 10);
    [ [ .78, 30, "#3a5bd0", 0 ], [ .64, 24, "#cc3320", .5 ], [ .5, 18, "#ea7a1a", 0 ] ].forEach((([rr, n, col, off]) => {
      const pr = R * rr * Math.sin(Math.PI / n) * 1.25;
      for (let i = 0; i < n; i++) {
        const a = (i + off) / n * TAU, px = c + Math.cos(a) * (R * rr - pr), py = c + Math.sin(a) * (R * rr - pr);
        g.beginPath();
        g.arc(px, py, pr, 0, TAU);
        g.fillStyle = "#fbfaf5";
        g.fill();
        g.strokeStyle = col;
        g.lineWidth = 12;
        g.stroke();
      }
    }));
    disc(R * .36, "#fdf7e6", "#f2c21b", 14);
    g.fillStyle = "#e2b13a";
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * TAU, l = R * (i % 2 ? .27 : .34), b = R * .11, p = (aa, rr) => [ c + Math.cos(aa) * rr, c + Math.sin(aa) * rr ];
      g.beginPath();
      g.moveTo(...p(a - .13, b));
      g.quadraticCurveTo(...p(a + .12, l * .6), ...p(a, l));
      g.quadraticCurveTo(...p(a - .12, l * .6), ...p(a + .13, b));
      g.fill();
    }
    disc(R * .12, "#d4502a", "#2a3f9e", 12);
    disc(R * .03, "#2a3f9e");
    tesserae(g, S, S, 10);
  }));
  const waveTex = canvasTex(1024, 256, ((g, Wp, Hp) => {
    g.fillStyle = "#b3301f";
    g.fillRect(0, 0, Wp, Hp);
    const wave = (off, col, lw) => {
      g.beginPath();
      for (let x = -24; x <= Wp + 24; x += 8) g.lineTo(x, Hp / 2 + 62 * Math.sin(x / 512 * TAU + off));
      g.strokeStyle = col;
      g.lineWidth = lw;
      g.stroke();
    };
    [ [ -.3, "#16206b" ], [ 0, "#2f5fe0" ], [ .3, "#1c2a8c" ] ].forEach((([o, col]) => {
      wave(o, "#d8b34a", 30);
      wave(o, col, 22);
    }));
    const spiral = (cx, cy, turns, step, lw, col) => {
      g.beginPath();
      for (let t = 0; t <= turns * TAU; t += .15) {
        const r = 2 + t * step;
        g.lineTo(cx + Math.cos(t) * r, cy + Math.sin(t) * r);
      }
      g.strokeStyle = col;
      g.lineWidth = lw;
      g.stroke();
    };
    for (const [x, y] of [ [ 128, Hp / 2 + 62 ], [ 640, Hp / 2 + 62 ], [ 384, Hp / 2 - 62 ], [ 896, Hp / 2 - 62 ] ]) {
      spiral(x, y, 2.2, 3.8, 13, "#d8b34a");
      spiral(x, y, 2.2, 3.8, 7, "#ece06a");
    }
    for (const [x, y] of [ [ 256, 64 ], [ 768, 64 ], [ 0, 192 ], [ 512, 192 ], [ 1024, 192 ] ]) spiral(x, y, 1.6, 2.6, 5, "#d8b34a");
    g.fillStyle = "#d8b34a";
    g.fillRect(0, 0, Wp, 14);
    g.fillRect(0, Hp - 14, Wp, 14);
    tesserae(g, Wp, Hp, 8);
  }));
  const ornamentTex = canvasTex(512, 64, ((g, Wp, Hp) => {
    g.fillStyle = "#16120c";
    g.fillRect(0, 0, Wp, Hp);
    g.strokeStyle = "#d9b44a";
    g.lineWidth = 5;
    for (let x = 16; x < Wp + 32; x += 32) {
      g.beginPath();
      g.arc(x, Hp / 2, 20, 0, TAU);
      g.stroke();
    }
  }));
  const checker = tileTex([ "#d6a420", "#1c2b66", "#1c2b66", "#d6a420" ], "rgba(20,16,8,0.55)");
  checker.repeat.set(1 / 4.6, 1 / 4.6);
  checker.rotation = Math.PI / 4;
  const lobbyShape = new THREE.Shape;
  lobbyShape.moveTo(0, -z0);
  for (let i = 0; i <= 40; i++) {
    frontG(-1 + i / 20, 0, _v);
    lobbyShape.lineTo(_v.x, -_v.z);
  }
  lobbyShape.closePath();
  const lobbyGeo = new THREE.ShapeGeometry(lobbyShape);
  lobbyGeo.rotateX(-Math.PI / 2);
  const floor = new THREE.Mesh(lobbyGeo, std(16777215, {
    map: checker,
    roughness: .14,
    metalness: .05
  }));
  const paving = tileTex([ "#ddd6c8", "#d6cfc0", "#d9d2c3", "#e0d9cb" ], "rgba(120,110,95,0.6)");
  paving.repeat.set(1 / 3, 1 / 3);
  const yardShape = new THREE.Shape;
  yardShape.moveTo(-70, -40);
  for (let i = 0; i <= 40; i++) {
    frontG(-1 + i / 20, 0, _v);
    yardShape.lineTo(_v.x, -_v.z);
  }
  yardShape.lineTo(70, -40);
  yardShape.lineTo(70, -150);
  yardShape.lineTo(-70, -150);
  yardShape.closePath();
  const yardGeo = new THREE.ShapeGeometry(yardShape);
  yardGeo.rotateX(-Math.PI / 2);
  const forecourt = new THREE.Mesh(yardGeo, std(16777215, {
    map: paving,
    roughness: .6
  }));
  const goldTiles = tileTex([ "#d9a41d", "#d29c19", "#cf9a1a", "#d8a31e" ], "rgba(60,40,8,0.5)");
  goldTiles.repeat.set(62 / 4.6, 58 / 4.6);
  const platSide = std(15854818, {
    roughness: .35
  });
  const platform = new THREE.Mesh(new THREE.BoxGeometry(62, PLAT, 58), [ platSide, platSide, std(16777215, {
    map: goldTiles,
    roughness: .14,
    metalness: .05
  }), platSide, platSide, platSide ]);
  platform.position.set(0, PLAT / 2, -11);
  waveTex.repeat.set(62 / 6.4, 1);
  const frieze = new THREE.Mesh(new THREE.PlaneGeometry(62, 1.6), std(16777215, {
    map: waveTex,
    roughness: .3,
    metalness: .15
  }));
  frieze.position.set(0, PLAT - .95, 18.02);
  const medallion = new THREE.Mesh(new THREE.CircleGeometry(4.2, 72), std(16777215, {
    map: medallionTex,
    roughness: .2
  }));
  medallion.rotation.x = -Math.PI / 2;
  medallion.position.set(0, PLAT + .015, 12.8);
  atrium.add(floor, forecourt, platform, frieze, medallion);
  const granite = std(1381914, {
    roughness: .22,
    metalness: .25
  });
  const STEPS = 8, stepD = 2.5, zFront = 38, SW = 9.2;
  const POOL = [ 2060256, 1745096, 3125322, 10275114, 15909915, 15896604, 15226652, 13904414 ];
  const pools = [], rims = [], riserLights = [], films = [], poolAt = [];
  for (let k = 0; k < STEPS; k++) {
    const h = (k + 1) * (PLAT / STEPS), zc = zFront - stepD * k - stepD / 2;
    const step = new THREE.Mesh(new THREE.BoxGeometry(SW, h, stepD), granite);
    step.position.set(0, h / 2, zc);
    atrium.add(step);
    for (const px of [ -3, 0, 3 ]) {
      pools.push({
        p: V(px, h + .01, zc + .1),
        s: V(2.7, .04, 1.8),
        c: POOL[k]
      });
      poolAt.push({
        k: k,
        p: V(px, h + .05, zc + .1)
      });
    }
    for (const rx of [ -4.5, -1.5, 1.5, 4.5 ]) rims.push({
      p: V(rx, h + .06, zc),
      s: V(.2, .14, stepD)
    });
    rims.push({
      p: V(0, h + .06, zc + stepD / 2 - .1),
      s: V(SW, .14, .2)
    }, {
      p: V(0, h + .06, zc - stepD / 2 + .1),
      s: V(SW, .14, .2)
    });
    for (let i = 0; i < 9; i++) riserLights.push(V(-4 + i, h - .3, zc + stepD / 2 + .02));
    const film = new THREE.PlaneGeometry(SW - .4, 1.8);
    film.rotateX(-Math.PI / 2);
    film.translate(0, h + .05, zc + .1);
    films.push(film);
  }
  const poolIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({
    color: 16777215
  }), pools.length);
  pools.forEach(((b, i) => {
    dummy.position.copy(b.p);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.copy(b.s);
    dummy.updateMatrix();
    poolIM.setMatrixAt(i, dummy.matrix);
    poolIM.setColorAt(i, new THREE.Color(b.c).multiplyScalar(.85));
  }));
  poolIM.computeBoundingSphere();
  const riserIM = new THREE.InstancedMesh(new THREE.SphereGeometry(.06, 8, 6), new THREE.MeshBasicMaterial({
    color: 16767114
  }), riserLights.length);
  riserLights.forEach(((p, i) => riserIM.setMatrixAt(i, (new THREE.Matrix4).makeTranslation(p.x, p.y, p.z))));
  riserIM.computeBoundingSphere();
  const filmMat = new THREE.ShaderMaterial({
    uniforms: {
      time: shared.time
    },
    transparent: true,
    depthWrite: false,
    vertexShader: "varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform float time; varying vec3 vW;\n      void main(){\n        float h = sin(vW.x * 5.1 + time * 2.6) * sin(vW.z * 4.3 - time * 2.1) + 0.6 * sin((vW.x - vW.z) * 9.7 + time * 3.7);\n        float spec = pow(clamp(h * 0.4 + 0.5, 0.0, 1.0), 7.0);\n        gl_FragColor = vec4(vec3(1.0), 0.08 + 0.55 * spec);\n        #include <colorspace_fragment>\n      }`
  });
  atrium.add(poolIM, riserIM, boxes("FountainRims", rims, granite), new THREE.Mesh(mergeGeometries(films), filmMat));
  const jetMat = new THREE.ShaderMaterial({
    uniforms: {
      time: shared.time
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `attribute float aPhase; varying vec2 vUv; varying float vPh; varying vec3 vN; varying vec3 vV;\n      void main(){ vUv = uv; vPh = aPhase; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float time; varying vec2 vUv; varying float vPh; varying vec3 vN; varying vec3 vV;\n      void main(){\n        float fres = 1.0 - abs(dot(vN, vV));                          // bright edges, like a glass rod\n        float along = vPh < -1.5 ? vUv.y : vUv.x;\n        float on = 1.0;\n        if (vPh >= 0.0) {\n          float head = fract(time * 0.42 + vPh) * 1.7;\n          on = smoothstep(head - 0.75, head - 0.62, along) * (1.0 - smoothstep(head - 0.06, head, along));\n        }\n        float streak = 0.5 + 0.5 * sin(along * (vPh < -1.5 ? 18.0 : 60.0) - time * 14.0 + vPh * 40.0);\n        float a = on * (0.22 + 0.6 * fres + 0.18 * streak);\n        gl_FragColor = vec4(mix(vec3(0.78, 0.92, 1.0), vec3(1.0), fres), a);\n        #include <colorspace_fragment>\n      }`
  });
  const jetTube = (from, to, height, phase, radius = .045) => {
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      pts.push(from.clone().lerp(to, t).add(V(0, 4 * height * t * (1 - t), 0)));
    }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, radius, 6, false);
    g.setAttribute("aPhase", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(phase), 1));
    return g;
  };
  const jr = seeded(77), tubes = [];
  for (let i = 0; i < 30; i++) {
    const a = poolAt[Math.floor(jr() * poolAt.length)];
    const choices = poolAt.filter((b => Math.abs(b.k - a.k) >= 1 && Math.abs(b.k - a.k) <= 2 && Math.abs(b.p.x - a.p.x) <= 3));
    const b = choices[Math.floor(jr() * choices.length)];
    const off = () => V((jr() - .5) * 1.6, 0, (jr() - .5) * 1);
    tubes.push(jetTube(a.p.clone().add(off()), b.p.clone().add(off()), 1 + jr() * 1.1, jr()));
  }
  const fc = V(0, PLAT, 2), RB = 5, WATER_Y = PLAT + .82;
  const star = new THREE.Shape;
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * TAU, r = i % 2 ? 5.7 : 6.5;
    if (i) star.lineTo(Math.cos(a) * r, Math.sin(a) * r); else star.moveTo(r, 0);
  }
  star.closePath();
  const hole = new THREE.Path;
  hole.absarc(0, 0, RB, 0, TAU, true);
  star.holes.push(hole);
  const starGeo = new THREE.ExtrudeGeometry(star, {
    depth: 1,
    bevelEnabled: true,
    bevelThickness: .05,
    bevelSize: .05,
    bevelSegments: 1,
    curveSegments: 48
  });
  starGeo.rotateX(-Math.PI / 2);
  starGeo.translate(fc.x, fc.y, fc.z);
  const surfGeo = new THREE.CircleGeometry(RB, 64);
  surfGeo.rotateX(-Math.PI / 2);
  surfGeo.translate(fc.x, WATER_Y, fc.z);
  const surfMat = new THREE.ShaderMaterial({
    uniforms: {
      time: shared.time,
      centre: {
        value: new THREE.Vector2(fc.x, fc.z)
      }
    },
    vertexShader: "varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform float time; uniform vec2 centre; varying vec3 vW;\n      void main(){\n        vec2 p = vW.xz - centre;\n        float r = length(p), a = atan(p.y, p.x);\n        float pat = 0.5 + 0.5 * cos(a * 12.0) * smoothstep(0.5, 4.5, r);           // the star mosaic under the water\n        vec3 col = mix(vec3(0.02, 0.05, 0.07), vec3(0.09, 0.17, 0.21), pat * 0.7);\n        float ring = exp(-pow((r - 1.5) * 1.6, 2.0)) * (0.5 + 0.5 * sin(r * 22.0 - time * 6.0));   // where the rim jets land\n        float sh = pow(clamp(sin(p.x * 3.3 + time * 1.7) * sin(p.y * 2.9 - time * 1.3) * 0.5 + 0.5, 0.0, 1.0), 8.0);\n        col += vec3(0.75, 0.9, 1.0) * (ring * 0.35 + sh * 0.25);\n        gl_FragColor = vec4(col, 1.0);\n        #include <colorspace_fragment>\n      }`
  });
  atrium.add(new THREE.Mesh(starGeo, granite), new THREE.Mesh(surfGeo, surfMat));
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * TAU + .13;
    tubes.push(jetTube(V(fc.x + Math.cos(a) * 5.3, PLAT + 1.02, fc.z + Math.sin(a) * 5.3), V(fc.x + Math.cos(a) * 1.5, WATER_Y, fc.z + Math.sin(a) * 1.5), 2.3, -1, .05));
  }
  atrium.add(new THREE.Mesh(mergeGeometries(tubes), jetMat));
  const plumeGeo = new THREE.CylinderGeometry(.1, .3, 1, 16, 8, true);
  plumeGeo.translate(0, .5, 0);
  plumeGeo.setAttribute("aPhase", new THREE.Float32BufferAttribute(new Float32Array(plumeGeo.attributes.position.count).fill(-2), 1));
  const plume = new THREE.Mesh(plumeGeo, jetMat);
  plume.position.set(fc.x, WATER_Y, fc.z);
  plume.frustumCulled = false;
  const NS = 600, sPos = new Float32Array(NS * 3), sSize = new Float32Array(NS), sSeed = [];
  for (let i = 0; i < NS; i++) {
    sSeed.push([ jr(), jr(), jr() ]);
    sSize[i] = .12 + jr() * .2;
  }
  const sprayGeo = new THREE.BufferGeometry;
  sprayGeo.setAttribute("position", new THREE.BufferAttribute(sPos, 3));
  sprayGeo.setAttribute("aSize", new THREE.BufferAttribute(sSize, 1));
  const spray = new THREE.Points(sprayGeo, new THREE.ShaderMaterial({
    uniforms: {
      pr: {
        value: renderer.getPixelRatio()
      }
    },
    transparent: true,
    depthWrite: false,
    vertexShader: "uniform float pr; attribute float aSize; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aSize * pr * 260.0 / -mv.z; gl_Position = projectionMatrix * mv; }",
    fragmentShader: "void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(0.88, 0.96, 1.0, pow(1.0 - d * 2.0, 2.0) * 0.55); }"
  }));
  spray.frustumCulled = false;
  atrium.add(plume, spray);
  const plumeH = t => 3 + 39 * Math.pow(smooth(Math.sin(t * .32) * .5 + .5), 1.4);
  atriumAnim.fountain = time => {
    const top = plumeH(time);
    plume.scale.set(1, top, 1);
    for (let i = 0; i < NS; i++) {
      const [s1, s2, s3] = sSeed[i], tau = (time * .55 + s1) % 1, r = .15 + tau * (.8 + s2 * 3.2), a = s3 * TAU + tau * .3;
      sPos[i * 3] = fc.x + Math.cos(a) * r;
      sPos[i * 3 + 1] = WATER_Y + top * (1 - tau * tau) * (.85 + .15 * s2);
      sPos[i * 3 + 2] = fc.z + Math.sin(a) * r;
    }
    sprayGeo.attributes.position.needsUpdate = true;
  };
  const colH = 22;
  const colGeo = new THREE.LatheGeometry([ [ 0, 0 ], [ .35, .15 ], [ .5, 1 ], [ 1.1, 5 ], [ 1.85, 10 ], [ 2.15, 13.5 ], [ 1.85, 16.5 ], [ 1, 19.4 ], [ .42, 21 ], [ .62, 21.5 ], [ .95, 22 ] ].map((([r, h]) => new THREE.Vector2(r, h))), 28);
  const pedestal = new THREE.CylinderGeometry(.95, 1.05, .35, 28);
  const crescent = (L, H, T) => {
    const sh = new THREE.Shape, n = 28;
    sh.moveTo(0, 0);
    for (let i = 1; i <= n; i++) {
      const x = L * i / n;
      sh.lineTo(x, 4 * H * (x / L) * (1 - x / L));
    }
    for (let i = n - 1; i >= 1; i--) {
      const x = L * i / n;
      sh.lineTo(x, 4 * (H - T) * (x / L) * (1 - x / L));
    }
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: .7,
      bevelEnabled: false
    });
    g.translate(0, 0, -.35);
    return g;
  };
  const colMats = [], pedMats = [];
  [ -1, 1 ].forEach((s => {
    const W = w(0), D = d(0), L = Math.hypot(W, D);
    const tops = [ .38, .5, .62, .74, .86, .96 ].map((u => {
      const p = V(s * u * W, 0, z0 + u * D).add(V(-s * D / L * 4.5, 0, W / L * 4.5));
      p.y = p.z < 18 ? PLAT : 0;
      colMats.push((new THREE.Matrix4).makeTranslation(p.x, p.y, p.z));
      pedMats.push((new THREE.Matrix4).makeTranslation(p.x, p.y + .17, p.z));
      return p.clone().add(V(0, colH, 0));
    }));
    for (let i = 0; i < tops.length - 1; i++) {
      const a = tops[i], b = tops[i + 1];
      const L2 = Math.hypot(b.x - a.x, b.z - a.z);
      const arch = new THREE.Mesh(crescent(L2, 7 + (a.y - b.y) * .3, 1.5), goldMat);
      arch.position.copy(a);
      arch.rotation.set(0, Math.atan2(-(b.z - a.z), b.x - a.x), Math.atan2(b.y - a.y, L2));
      atrium.add(arch);
    }
  }));
  const cols = new THREE.InstancedMesh(colGeo, goldMat, colMats.length);
  colMats.forEach(((m, i) => cols.setMatrixAt(i, m)));
  cols.computeBoundingSphere();
  const peds = new THREE.InstancedMesh(pedestal, granite, pedMats.length);
  pedMats.forEach(((m, i) => peds.setMatrixAt(i, m)));
  peds.computeBoundingSphere();
  atrium.add(cols, peds);
  const rise = Math.atan2(PLAT, 20), runL = Math.hypot(20, PLAT);
  const ESC_N = 50, ESC_W = 1.1, escDz = 20 / ESC_N, escDy = PLAT / ESC_N;
  const nrm = V(0, 20, PLAT).normalize();
  const cleatTex = canvasTex(64, 8, ((g, w, h) => {
    g.fillStyle = "#9aa1a8";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#3c4146";
    for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 3, h);
  }));
  cleatTex.repeat.set(16, 1);
  const stepMat = std(16777215, {
    map: cleatTex,
    roughness: .35,
    metalness: .7
  });
  const escGlass = std(13624298, {
    transparent: true,
    opacity: .22,
    roughness: .05,
    metalness: .3,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const trussMat = std(2302759, {
    roughness: .4,
    metalness: .6
  });
  const handrailMat = std(1315860, {
    roughness: .45
  });
  const alongIncline = (ex, dx, off, sx, sy, mat, len = runL + .6) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, len), mat);
    m.position.set(ex + dx, PLAT / 2, 28).addScaledVector(nrm, off);
    m.rotation.x = rise;
    return m;
  };
  [ -1, 1 ].forEach((s => {
    const ex = s * 6.5, treads = [], risers = [], nosing = [], plates = [];
    for (let k = 0; k < ESC_N; k++) {
      const zf = 38 - k * escDz, top = (k + 1) * escDy;
      treads.push({
        p: V(ex, top - .03, zf - escDz / 2),
        s: V(ESC_W, .06, escDz - .012)
      });
      risers.push({
        p: V(ex, top - escDy / 2 - .03, zf - .01),
        s: V(ESC_W, escDy, .02)
      });
      nosing.push({
        p: V(ex, top + .003, zf - .03),
        s: V(ESC_W, .008, .05)
      }, {
        p: V(ex - ESC_W / 2 + .03, top + .003, zf - escDz / 2),
        s: V(.04, .008, escDz - .02)
      }, {
        p: V(ex + ESC_W / 2 - .03, top + .003, zf - escDz / 2),
        s: V(.04, .008, escDz - .02)
      });
    }
    plates.push({
      p: V(ex, .012, 38.6),
      s: V(ESC_W + .3, .024, 1.2)
    }, {
      p: V(ex, PLAT + .012, 17.4),
      s: V(ESC_W + .3, .024, 1.2)
    });
    atrium.add(boxes("EscalatorTreads", treads, stepMat), boxes("EscalatorRisers", risers, stepMat), boxes("EscalatorNosing", nosing, std(15909424, {
      roughness: .5
    })), boxes("EscalatorCombPlates", plates, std(12107460, {
      roughness: .3,
      metalness: .8
    })), alongIncline(ex, 0, -.32, ESC_W + .8, .6, trussMat, runL - .2));
    for (const side of [ -1, 1 ]) {
      const dx = side * (ESC_W / 2 + .12);
      atrium.add(alongIncline(ex, dx, -.15, .1, 1.1, goldMat), alongIncline(ex, dx, .55, .03, .7, escGlass));
      const hy = z => (z >= 38 ? 0 : z <= 18 ? PLAT : (38 - z) / 20 * PLAT) + 1;
      const pts = [ V(ex + dx, .8, 39.7), V(ex + dx, 1, 39.4), V(ex + dx, 1, 38.8) ];
      for (let z = 38; z >= 18; z -= 2) pts.push(V(ex + dx, hy(z), z));
      pts.push(V(ex + dx, PLAT + 1, 17.2), V(ex + dx, PLAT + 1, 16.6), V(ex + dx, PLAT + .8, 16.3));
      atrium.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 96, .05, 8), handrailMat));
    }
    const TZ = 25.5, TL = 21, TH = TL / 2 - .1, PB = .5;
    const tank = new THREE.Mesh(new THREE.BoxGeometry(3, 16 - PB, TL), waterMat);
    tank.position.set(s * 11, PB + (16 - PB) / 2, TZ);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(3.05, 16 - PB + .05, TL + .05), tankGlass);
    glass.position.copy(tank.position);
    atrium.add(tank, glass, boxes("AquariumPlinth", [ {
      p: V(s * 11, (PB - .01) / 2, TZ),
      s: V(3.3, PB - .01, TL + .5)
    } ], granite));
    const scape = new THREE.Group;
    scape.name = "AtriumAquascape";
    scape.position.set(s * 11, PB, TZ);
    scape.rotation.y = s > 0 ? 0 : Math.PI;
    const soilY = (x, z) => .75 + .65 * Math.pow(clamp01((x + 1.5) / 3), 1.2) + .05 * Math.sin(z * .7) * Math.sin(x * 2.1);
    const top = new THREE.Mesh(surface(12, 64, ((v, u, p) => {
      p.set(-1.48 + v * 2.96, 0, -(TL / 2 - .02) + u * (TL - .04));
      p.y = soilY(p.x, p.z);
    })), soilTopMat);
    const ZE = TL / 2 - .02;
    const band = new THREE.Mesh(soilSpeckle(mergeGeometries([ surface(4, 128, ((v, u, p) => {
      const z = -ZE + u * 2 * ZE;
      p.set(-1.48, v * soilY(-1.48, z), z);
    })), surface(4, 128, ((v, u, p) => {
      const z = -ZE + u * 2 * ZE;
      p.set(1.48, v * soilY(1.48, z), z);
    })), ...[ -1, 1 ].map((e => surface(4, 24, ((v, u, p) => {
      const x = -1.48 + u * 2.96;
      p.set(x, v * soilY(x, e * ZE), e * ZE);
    })))) ])), soilMat);
    top.name = band.name = "AquaSoil";
    scape.add(top, band);
    const col = [ PLANT.green, PLANT.pink, PLANT.lime, PLANT.red, PLANT.dark, PLANT.olive, PLANT.green, PLANT.red ];
    buildAquascape(scape, {
      seed: s > 0 ? 41 : 43,
      tufts: 2600,
      tuftScale: 1.35,
      inside: (x, z) => Math.abs(x) < 1.42 && Math.abs(z) < TH,
      bounds: [ -1.42, 1.42, -TH, TH ],
      soilY: soilY,
      path: [ [ -1.3, 1 ], [ -.7, .2 ], [ .1, .9 ], [ .75, .4 ] ],
      pathW: .6,
      rocks: [ [ -.2, -1.5, 1.4, .4 ], [ -.1, 2.4, 1.6, 2.2 ], [ 0, -4.6, 1.7, 1.1 ], [ -.2, 4.4, 1.9, 4 ], [ .3, -8.4, 1.3, 5.1 ], [ .2, 8.4, 1.5, .9 ], [ -.9, -6.5, .45, 1 ], [ -1, 6.2, .5, 2 ], [ -.7, -9.6, .4, 3 ], [ -.8, 9.6, .4, 4 ], [ -1, -2.9, .35, 5 ], [ -.9, 5, .38, 6 ] ],
      bushes: col.map(((c, i) => [ .85, -9.1 + i * 2.6, .95, 2.8 + i * 7 % 5 * .3, c ])),
      hair: [ [ .2, -3.6, .5, 22 ], [ 0, 3.4, .5, 22 ], [ .1, -7.4, .4, 16 ], [ .2, 8.6, .4, 16 ], [ -.1, -.4, .35, 12 ] ]
    });
    atrium.add(scape);
    const fx = s * 9.4;
    atrium.add(boxes("AquariumFrame", [ {
      p: V(fx, 16, TZ),
      s: V(.3, .45, TL + .4)
    }, {
      p: V(fx, (PB + .05) / 2, TZ),
      s: V(.3, PB + .05, TL + .4)
    }, {
      p: V(fx, 8, TZ - TL / 2),
      s: V(.3, 16, .45)
    }, {
      p: V(fx, 8, TZ + TL / 2),
      s: V(.3, 16, .45)
    } ], goldMat));
  }));
  const TANK_AXES = {
    T: V(0, 0, 1),
    U: V(0, 1, 0),
    S: V(1, 0, 0)
  };
  const LANES = [ [ "rummynose", .62 ], [ "cardinal", .56 ], [ "harlequin", .66 ], [ "ember", .46 ], [ "rummynose", .6 ] ];
  const LANE_Y = [ 5.6, 7.9, 10.2, 12.5, 14.6 ], FISH_PER_SCHOOL = 40;
  const atriumSchools = [];
  [ 1, -1 ].forEach((s => LANE_Y.forEach(((y, k) => {
    const [kind, size] = LANES[(k + (s > 0 ? 0 : 2)) % LANES.length], i = atriumSchools.length;
    const im = makeSchool(FISH_PER_SCHOOL, 7 + i, size, 1, kind);
    im.name = "AtriumFish";
    atrium.add(im);
    const xo = k % 2 ? .4 : -.4, speed = .024 + .004 * (k * 3 % 5);
    const leader = t => {
      const a = t * speed * TAU + k * 2.1 + (s > 0 ? 1.2 : 0);
      return V(s * (11 + xo + .3 * Math.cos(a)), y + .3 * Math.sin(t * .17 + k + s), 25.5 + 6.8 * Math.sin(a));
    };
    atriumSchools.push({
      im: im,
      leader: leader,
      spread: [ size * 4, size, .45 ]
    });
  }))));
  atriumAnim.fish = time => atriumSchools.forEach((f => swimSchools(f.im, time, [ f.leader ], f.spread, TANK_AXES)));
  const facadeGlass = std(11128797, {
    transparent: true,
    opacity: .28,
    roughness: .05,
    metalness: .4,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  atrium.add(new THREE.Mesh(surface(6, 20, ((v, u, p) => frontG(-1 + u * (1 - GATE_S), v * FH, p))), facadeGlass), new THREE.Mesh(surface(6, 20, ((v, u, p) => frontG(GATE_S + u * (1 - GATE_S), v * FH, p))), facadeGlass), new THREE.Mesh(surface(3, 4, ((v, u, p) => frontG(-GATE_S + u * 2 * GATE_S, DOOR_H + v * (FH - DOOR_H), p))), facadeGlass));
  [ -1, 1 ].forEach((s => atrium.add(new THREE.Mesh(surface(2, 4, ((v, u, p) => wall(s, v * FH, 1 + u * (GK - 1), p))), wallMat))));
  const annexShape = new THREE.Shape;
  for (let i = 0; i <= 40; i++) {
    frontPt(-1 + i / 20, FH, _v);
    if (i) annexShape.lineTo(_v.x, -_v.z); else annexShape.moveTo(_v.x, -_v.z);
  }
  for (let i = 40; i >= 0; i--) {
    frontG(-1 + i / 20, FH, _v);
    annexShape.lineTo(_v.x, -_v.z);
  }
  const annexGeo = new THREE.ShapeGeometry(annexShape);
  annexGeo.rotateX(-Math.PI / 2);
  annexGeo.translate(0, FH, 0);
  const downlights = [], WF = w(FH), DF = d(FH);
  const lineZ = (k, x) => z0 + k * DF + (1 - (x / (k * WF)) ** 2) * .16 * k * WF;
  for (let z = z0 + DF; z < lineZ(GK, 0); z += 3.2) {
    const half = WF * (z - z0) / DF - 2;
    for (let x = -Math.floor(half / 3.2) * 3.2; x <= half; x += 3.2) {
      if (z > lineZ(1, Math.min(Math.abs(x), WF)) + 1 && z < lineZ(GK, x) - 1) downlights.push((new THREE.Matrix4).makeTranslation(x, FH - .02, z));
    }
  }
  const lightGeo = new THREE.CircleGeometry(.28, 16);
  lightGeo.rotateX(Math.PI / 2);
  const lightIM = new THREE.InstancedMesh(lightGeo, new THREE.MeshBasicMaterial({
    color: 16773572
  }), downlights.length);
  downlights.forEach(((m, i) => lightIM.setMatrixAt(i, m)));
  lightIM.computeBoundingSphere();
  atrium.add(new THREE.Mesh(annexGeo, std(15985366, {
    roughness: .5,
    side: THREE.DoubleSide
  })), lightIM);
  const lobbyMedallion = new THREE.Mesh(new THREE.CircleGeometry(4.6, 72), std(16777215, {
    map: medallionTex,
    roughness: .2
  }));
  lobbyMedallion.rotation.x = -Math.PI / 2;
  lobbyMedallion.position.set(0, .012, z0 + d(0) + EXT / 2);
  atrium.add(lobbyMedallion);
  const gz = frontG(0, 0, _v).z, gx = GATE_S * GK * w(0);
  const facade = [];
  for (let i = 0; i <= 24; i++) {
    const s = -1 + i / 12;
    if (Math.abs(s) > GATE_S + .02) {
      frontG(s, FH / 2, _v);
      facade.push({
        p: _v.clone(),
        s: V(.22, FH, .3)
      });
    }
  }
  const transom = (fn, y) => {
    for (let i = 0; i < 40; i++) {
      const a = fn(-1 + i / 20, y, new THREE.Vector3), b = fn(-1 + (i + 1) / 20, y, new THREE.Vector3);
      facade.push({
        p: a.clone().add(b).multiplyScalar(.5),
        s: V(a.distanceTo(b) + .05, .35, .35),
        ry: Math.atan2(-(b.z - a.z), b.x - a.x)
      });
    }
  };
  for (const y of [ DOOR_H + .25, FH ]) transom(frontG, y);
  transom(frontPt, FH);
  facade.push({
    p: V(-gx - .2, DOOR_H / 2, gz),
    s: V(.4, DOOR_H, .7)
  }, {
    p: V(gx + .2, DOOR_H / 2, gz),
    s: V(.4, DOOR_H, .7)
  }, {
    p: V(0, DOOR_H + .25, gz),
    s: V(2 * gx + .8, .5, .7)
  });
  for (let y = .3; y < DOOR_H; y += .42) for (const sx of [ -1, 1 ]) facade.push({
    p: V(sx * (gx + .2), y, gz),
    s: V(.52, .2, .82)
  });
  for (let x = -gx; x <= gx + .01; x += .42) facade.push({
    p: V(x, DOOR_H + .25, gz),
    s: V(.2, .62, .82)
  });
  atrium.add(boxes("EntranceFrame", facade, goldMat));
  const entranceDoors = new THREE.Group, leaves = [];
  for (const sx of [ -1, 1 ]) {
    const door = new THREE.Group;
    door.position.set(sx * gx, 0, gz);
    const pw = gx - .03;
    const pane = new THREE.Mesh(new THREE.BoxGeometry(pw, DOOR_H - .2, .06), facadeGlass);
    pane.position.set(-sx * pw / 2, DOOR_H / 2, 0);
    const stile = new THREE.Mesh(new THREE.BoxGeometry(.14, DOOR_H - .2, .1), goldMat);
    stile.position.set(-sx * (gx - .07), DOOR_H / 2, 0);
    door.add(pane, stile);
    if (sx > 0) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(.1, DOOR_H - .2, .03), goldMat);
      strip.position.set(-gx, DOOR_H / 2, .065);
      door.add(strip);
    }
    entranceDoors.add(door);
    leaves.push([ door, -sx * 1.25 ]);
  }
  entranceDoors.userData.setOpen = f => leaves.forEach((([door, a]) => {
    door.rotation.y = a * f;
  }));
  atrium.add(entranceDoors);
  swingDoors.push({
    stop: "lobby",
    door: entranceDoors,
    f: 0
  });
  const urnGeo = new THREE.LatheGeometry([ [ 0, 0 ], [ .34, 0 ], [ .34, .12 ], [ .22, .2 ], [ .2, .95 ], [ .3, 1.02 ], [ .24, 1.1 ], [ .36, 1.35 ], [ .52, 1.8 ], [ .56, 1.9 ], [ .5, 1.92 ], [ 0, 1.92 ] ].map((([r, h]) => new THREE.Vector2(r, h))), 24);
  const palmGeo = leafGeo((leaf => {
    const r = seeded(61);
    for (let k = 0; k < 14; k++) {
      const a = k / 14 * TAU + r() * .3;
      leaf(V(0, 0, 0), a, .35 + r() * .9, 1 + r() * .6, .28, .5);
    }
    leaf(V(0, 0, 0), 0, 1.5, 1.3, .12, .5);
  }));
  const palmSpots = [ [ -4.3, 0, gz + 3.8 ], [ 4.3, 0, gz + 3.8 ], [ -4.9, PLAT, 15.2 ], [ 4.9, PLAT, 15.2 ], [ -22, 0, 41.2 ], [ 14.6, 0, 42.4 ], [ -15.85, 0, 20.4 ], [ 15.85, 0, 20.4 ] ];
  const urns = new THREE.InstancedMesh(urnGeo, goldMat, palmSpots.length);
  const palms = new THREE.InstancedMesh(palmGeo, plantMat, palmSpots.length);
  palmSpots.forEach((([x, y, z], i) => {
    urns.setMatrixAt(i, (new THREE.Matrix4).makeTranslation(x, y, z));
    dummy.position.set(x, y + 1.85, z);
    dummy.rotation.set(0, i * 1.3, 0);
    dummy.scale.setScalar(1.1);
    dummy.updateMatrix();
    palms.setMatrixAt(i, dummy.matrix);
    palms.setColorAt(i, new THREE.Color(4164152));
  }));
  urns.computeBoundingSphere();
  palms.computeBoundingSphere();
  atrium.add(urns, palms);
  const W0 = w(0), D0 = d(0), L0 = Math.hypot(W0, D0);
  const onWall = (s, u, off = 0) => {
    const nx = -s * D0 / L0, nz = W0 / L0;
    return {
      p: V(s * u * W0 + nx * off, 0, z0 + u * D0 + nz * off),
      n: V(nx, 0, nz),
      ry: Math.atan2(nx, nz)
    };
  };
  const lampShadeWhite = std(16446434, {
    roughness: .8,
    emissive: 6969914,
    side: THREE.DoubleSide
  });
  {
    const {p: p, n: n, ry: ry} = onWall(-1, .91, .05);
    const rec = new THREE.Group;
    rec.position.copy(p);
    rec.rotation.y = ry;
    const blue = new THREE.Mesh(new THREE.PlaneGeometry(11, 7.5), std(2307212, {
      roughness: .85
    }));
    blue.position.set(0, 3.75, .02);
    rec.add(blue);
    for (let k = 0; k < 5; k++) {
      const R = 3.4 - k * .42, sh = new THREE.Shape;
      sh.absarc(0, 0, R, 0, Math.PI, false);
      sh.absarc(0, 0, R - .42, Math.PI, 0, true);
      sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, {
        depth: .55,
        bevelEnabled: false,
        curveSegments: 48
      });
      g.translate(0, 0, 2.6 - (k + 1) * .5);
      rec.add(new THREE.Mesh(g, goldMat));
    }
    const glowShape = new THREE.Shape;
    glowShape.absarc(0, 0, 1.75, 0, Math.PI, false);
    glowShape.closePath();
    const glow = new THREE.Mesh(new THREE.ShapeGeometry(glowShape, 32), new THREE.MeshBasicMaterial({
      color: 14252074
    }));
    glow.position.z = .06;
    const desk = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 1.1, 40, 1, false, -Math.PI / 2, Math.PI), goldMat);
    desk.position.set(0, .55, 1.3);
    const deskTop = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.62, .06, 40, 1, false, -Math.PI / 2, Math.PI), std(2763310, {
      roughness: .2,
      metalness: .3
    }));
    deskTop.position.set(0, 1.13, 1.3);
    rec.add(glow, desk, deskTop);
    atrium.add(rec);
    atriumAnchors.reception = p.clone().addScaledVector(n, 2).setY(3);
  }
  {
    const swirlTex = canvasTex(512, 512, ((g, S) => {
      g.fillStyle = "#e39a2c";
      g.fillRect(0, 0, S, S);
      const r = seeded(29);
      for (let i = 0; i < 46; i++) {
        const x = r() * S, y = r() * S, a0 = r() * TAU;
        g.beginPath();
        for (let t = 0; t <= 2.8 * Math.PI; t += .2) {
          const q = 3 + t * 5;
          g.lineTo(x + Math.cos(t + a0) * q, y + Math.sin(t + a0) * q);
        }
        g.strokeStyle = r() < .7 ? "#b8232a" : "#f4d27a";
        g.lineWidth = 6;
        g.stroke();
      }
      g.strokeStyle = "#b8232a";
      g.lineWidth = 14;
      g.strokeRect(7, 7, S - 14, S - 14);
    }));
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 9), std(16777215, {
      map: swirlTex,
      roughness: .95
    }));
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(-17.75, .016, 30.5);
    const path = new THREE.CatmullRomCurve3([ V(-14.4, 0, 27), V(-16.2, 0, 29.4), V(-17.4, 0, 31.9), V(-19.8, 0, 33.9) ]);
    const prof = [ [ .55, .05 ], [ .55, .42 ], [ -.25, .48 ], [ -.35, 1 ], [ -.62, 1 ], [ -.62, .05 ], [ .55, .05 ] ];
    const sofaCurve = new THREE.Mesh(surface(48, prof.length - 1, ((v, u, q) => {
      const c = path.getPointAt(v), t = path.getTangentAt(v), [nOff, y] = prof[Math.round(u * (prof.length - 1))];
      q.set(c.x + t.z * nOff, y, c.z - t.x * nOff);
    })), std(11739178, {
      roughness: .5,
      side: THREE.DoubleSide
    }));
    const mid = path.getPointAt(.5), mt = path.getTangentAt(.5);
    const table = new THREE.Mesh(new THREE.CylinderGeometry(.7, .7, .05, 32), tankGlass);
    table.position.set(mid.x + mt.z * 1.7, .5, mid.z - mt.x * 1.7);
    const tableBase = new THREE.Mesh(new THREE.CylinderGeometry(.12, .3, .48, 16), goldMat);
    tableBase.position.set(table.position.x, .24, table.position.z);
    const lampAt = [ [ -13.6, 25.8 ], [ -21, 34.6 ], [ -15.4, 34.4 ] ];
    const poles = boxes("LoungeLampPoles", lampAt.map((([x, z]) => ({
      p: V(x, .9, z),
      s: V(.06, 1.8, .06)
    }))), goldMat);
    const shades = new THREE.InstancedMesh(new THREE.CylinderGeometry(.24, .4, .45, 20, 1, true), lampShadeWhite, lampAt.length);
    lampAt.forEach((([x, z], i) => shades.setMatrixAt(i, (new THREE.Matrix4).makeTranslation(x, 1.95, z))));
    shades.computeBoundingSphere();
    atrium.add(rug, sofaCurve, table, tableBase, poles, shades);
    atriumAnchors.lounge = mid.clone().setY(1.6);
  }
  {
    const CX = -17.6, CZ = 37.4, Y0 = 8.6;
    const ell = (a, b, n = 72) => Array.from({
      length: n
    }, ((_, i) => {
      const t = i / n * TAU;
      return new THREE.Vector2(CX + Math.cos(t) * a, CZ + Math.sin(t) * b);
    }));
    const annulus = (oa, ob, ia, ib) => {
      const s = new THREE.Shape(ell(oa, ob));
      s.holes.push(new THREE.Path(ell(ia, ib).reverse()));
      return s;
    };
    const down = (geo, y) => {
      geo.rotateX(Math.PI / 2);
      geo.translate(0, y, 0);
      return geo;
    };
    const soffitShape = new THREE.Shape([ new THREE.Vector2(-26, 31), new THREE.Vector2(-12.65, 31), new THREE.Vector2(-12.65, 41), new THREE.Vector2(-26, 41) ]);
    soffitShape.holes.push(new THREE.Path(ell(4.5, 3.5).reverse()));
    const swirlBand = canvasTex(256, 256, ((g, S) => {
      g.fillStyle = "#121010";
      g.fillRect(0, 0, S, S);
      g.strokeStyle = "#d9b44a";
      g.lineWidth = 4;
      for (const [x, y] of [ [ 64, 64 ], [ 192, 64 ], [ 64, 192 ], [ 192, 192 ], [ 128, 128 ], [ 0, 128 ], [ 256, 128 ], [ 128, 0 ], [ 128, 256 ] ]) {
        g.beginPath();
        for (let t = 0; t <= 3 * Math.PI; t += .15) {
          const q = 2 + t * 3.6;
          g.lineTo(x + Math.cos(t) * q, y + Math.sin(t) * q);
        }
        g.stroke();
      }
    }));
    swirlBand.repeat.set(1 / 1.2, 1 / 1.2);
    const crystalTex = canvasTex(256, 256, ((g, S) => {
      g.fillStyle = "#123a2c";
      g.fillRect(0, 0, S, S);
      const r = seeded(41);
      for (let i = 0; i < 260; i++) {
        g.fillStyle = `rgba(255,255,240,${.4 + r() * .6})`;
        g.beginPath();
        g.arc(r() * S, r() * S, 1 + r() * 2, 0, TAU);
        g.fill();
      }
    }));
    crystalTex.repeat.set(1 / 2, 1 / 2);
    const white = std(16184300, {
      roughness: .5,
      side: THREE.DoubleSide
    });
    atrium.add(new THREE.Mesh(down(new THREE.ShapeGeometry(soffitShape), Y0), white), new THREE.Mesh(down(new THREE.ShapeGeometry(annulus(4.5, 3.5, 4.05, 3.12)), Y0 - .02), std(16777215, {
      map: swirlBand,
      roughness: .4,
      metalness: .3,
      side: THREE.DoubleSide
    })), new THREE.Mesh(down(new THREE.ShapeGeometry(annulus(4.05, 3.12, 3.95, 3.04)), Y0 - .03), new THREE.MeshBasicMaterial({
      color: 16751164,
      side: THREE.DoubleSide
    })));
    const rings = [ [ 4, 3.1 ], [ 3.5, 2.7 ], [ 3, 2.3 ], [ 2.5, 1.9 ], [ 2, 1.5 ], [ 1.5, 1.1 ], [ 1, .75 ] ];
    for (let k = 0; k < rings.length - 1; k++) {
      const [oa, ob] = rings[k], [ia, ib] = rings[k + 1];
      const geo = new THREE.ExtrudeGeometry(annulus(oa, ob, ia, ib), {
        depth: .36,
        bevelEnabled: false,
        curveSegments: 12
      });
      atrium.add(new THREE.Mesh(down(geo, 8.75 + k * .2), k < 3 ? white : goldMat));
    }
    atrium.add(new THREE.Mesh(down(new THREE.ShapeGeometry(new THREE.Shape(ell(1, .75))), 9.74), new THREE.MeshBasicMaterial({
      map: crystalTex,
      side: THREE.DoubleSide
    })));
    const lamp = new THREE.PointLight(16766362, .9, 14, 0);
    lamp.position.set(CX, 7.4, CZ);
    atrium.add(lamp);
  }
  {
    const PCX = 17.2, PCZ = 29, PR = 3.4;
    const poolTex = canvasTex(1024, 1024, ((g, S) => {
      const c = S / 2;
      g.fillStyle = "#b8932f";
      g.fillRect(0, 0, S, S);
      const cols = [ "#2a8a7a", "#1f6e5e", "#3aa58a", "#2b7f9a", "#46b39c" ];
      for (let rr = .2; rr < .99; rr += .055) {
        const n = Math.round(TAU * rr / .06);
        for (let i = 0; i < n; i++) {
          const a = (i + Math.round(rr * 100) % 2 * .5) / n * TAU;
          g.beginPath();
          g.arc(c + Math.cos(a) * rr * c, c + Math.sin(a) * rr * c, c * .022, 0, TAU);
          g.fillStyle = cols[(i + Math.round(rr * 40)) % cols.length];
          g.fill();
        }
      }
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * TAU;
        g.beginPath();
        g.ellipse(c + Math.cos(a) * c * .1, c + Math.sin(a) * c * .1, c * .09, c * .04, a, 0, TAU);
        g.fillStyle = "#f1ead9";
        g.fill();
      }
      g.beginPath();
      g.arc(c, c, c * .05, 0, TAU);
      g.fillStyle = "#8a6a24";
      g.fill();
    }));
    const graniteDS = granite.clone();
    graniteDS.side = THREE.DoubleSide;
    const poolFloor = new THREE.Mesh(new THREE.CircleGeometry(PR, 64), std(16777215, {
      map: poolTex,
      roughness: .3
    }));
    poolFloor.rotation.x = -Math.PI / 2;
    poolFloor.position.set(PCX, .03, PCZ);
    const rimOut = new THREE.Mesh(new THREE.CylinderGeometry(PR + .45, PR + .5, .55, 72, 1, true), graniteDS);
    const rimIn = new THREE.Mesh(new THREE.CylinderGeometry(PR, PR, .55, 72, 1, true), graniteDS);
    rimOut.position.set(PCX, .275, PCZ);
    rimIn.position.copy(rimOut.position);
    const rimTop = new THREE.Mesh(new THREE.RingGeometry(PR, PR + .45, 72), graniteDS);
    rimTop.rotation.x = -Math.PI / 2;
    rimTop.position.set(PCX, .55, PCZ);
    const water = new THREE.Mesh(new THREE.CircleGeometry(PR, 64), filmMat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(PCX, .42, PCZ);
    const lights = new THREE.InstancedMesh(new THREE.CircleGeometry(.1, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({
      color: 16777215
    }), 12);
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU;
      lights.setMatrixAt(i, (new THREE.Matrix4).makeTranslation(PCX + Math.cos(a) * 1.5, .05, PCZ + Math.sin(a) * 1.5));
      lights.setColorAt(i, new THREE.Color(i % 2 ? 16746208 : 16774378));
    }
    lights.computeBoundingSphere();
    const arcs = [];
    for (let i = 0; i < 20; i++) {
      const a = i / 20 * TAU;
      arcs.push(jetTube(V(PCX + Math.cos(a) * (PR + .05), .62, PCZ + Math.sin(a) * (PR + .05)), V(PCX + Math.cos(a) * .7, .42, PCZ + Math.sin(a) * .7), 1.3, -1, .03));
    }
    atrium.add(poolFloor, rimOut, rimIn, rimTop, water, lights, new THREE.Mesh(mergeGeometries(arcs), jetMat));
    atriumAnchors.pool = V(PCX, 1.8, PCZ);
  }
  {
    const {p: p, n: n, ry: ry} = onWall(1, .91, .06);
    const bank = liftBank(2, 1.7, 3, 4.8);
    bank.position.copy(p);
    bank.rotation.y = ry;
    atrium.add(bank);
    atriumAnchors.lifts = p.clone().addScaledVector(n, .8).setY(2.4);
  }
  const shopGlow = new THREE.MeshBasicMaterial({
    color: 15781782
  });
  const ornament = std(16777215, {
    map: ornamentTex,
    roughness: .3,
    metalness: .5
  });
  ornamentTex.repeat.set(5.4 / 1.2, 1);
  for (const s of [ -1, 1 ]) {
    const nx = -s * D0 / L0, nz = W0 / L0;
    for (const u of [ .8 ]) {
      const shop = new THREE.Group;
      shop.position.set(s * u * W0 + nx * .05, 0, z0 + u * D0 + nz * .05);
      shop.rotation.y = Math.atan2(nx, nz);
      const inside = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.9), shopGlow);
      inside.position.set(0, 1.95, .02);
      const band = new THREE.Mesh(new THREE.PlaneGeometry(5.4, .6), ornament);
      band.position.set(0, 4.75, .05);
      const ribs = [ {
        p: V(-2.3, 2.1, .1),
        s: V(.4, 4.2, .2)
      }, {
        p: V(2.3, 2.1, .1),
        s: V(.4, 4.2, .2)
      }, {
        p: V(0, 4.2, .1),
        s: V(5, .4, .2)
      } ];
      for (let y = .25; y < 4.1; y += .36) for (const x of [ -2.3, 2.3 ]) ribs.push({
        p: V(x, y, .16),
        s: V(.5, .16, .2)
      });
      shop.add(inside, band, boxes("ShopFrame", ribs, goldMat));
      atrium.add(shop);
    }
  }
  const aHemi = new THREE.HemisphereLight(16774368, 3810324, 1.2);
  const aSun = new THREE.DirectionalLight(16774112, 1.5);
  aSun.position.set(0, 120, 120);
  aSun.target.position.set(0, 40, -20);
  const aGlow = new THREE.PointLight(16766362, 1.2, 50, 0);
  aGlow.position.set(0, 14, 24);
  atrium.add(aHemi, aSun, aSun.target, aGlow);
}