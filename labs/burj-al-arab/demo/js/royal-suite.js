"use strict";

const suite = new THREE.Group;

suite.name = "RoyalSuiteInterior";

const suiteAnim = {};

const suiteAnchors = {};

const TV_URL = "https://mohammadazad.com/";

const suiteTV = {
  hole: null,
  width: 4,
  page: null
};

{
  const UY = 4.5, RH = 4.2, HALL_H = 9, UPC = UY + 4.2;
  const add = (...o) => suite.add(...o);
  const flat = (w, d, mat, x, y, z, down = false) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    m.rotation.x = down ? Math.PI / 2 : -Math.PI / 2;
    m.position.set(x, y, z);
    return m;
  };
  const tex = (t, rx, ry) => {
    const c = t.clone();
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return c;
  };
  const partition = (axis, at, from, to, y0, y1, gap, matPos, matNeg) => {
    const rects = gap ? [ [ from, gap[0], y0, y1 ], [ gap[1], to, y0, y1 ], [ gap[0], gap[1], y0 + gap[2], y1 ] ] : [ [ from, to, y0, y1 ] ];
    for (const [u0, u1, v0, v1] of rects) {
      if (u1 - u0 < .01 || v1 - v0 < .01) continue;
      for (const [s, mat] of [ [ 1, matPos ], [ -1, matNeg ] ]) {
        if (!mat) continue;
        const m = new THREE.Mesh(new THREE.PlaneGeometry(u1 - u0, v1 - v0), mat);
        const u = (u0 + u1) / 2, v = (v0 + v1) / 2;
        if (axis === "x") {
          m.position.set(at + s * .06, v, u);
          m.rotation.y = s * Math.PI / 2;
        } else {
          m.position.set(u, v, at + s * .06);
          m.rotation.y = s > 0 ? 0 : Math.PI;
        }
        add(m);
      }
    }
  };
  const marbleTex = canvasTex(512, 512, (g => {
    const r = seeded(13);
    g.fillStyle = "#f4f0e8";
    g.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 14; k++) {
      g.strokeStyle = `rgba(120,110,100,${.06 + r() * .12})`;
      g.lineWidth = 1 + r() * 2.5;
      let x = r() * 512, y = -10;
      g.beginPath();
      g.moveTo(x, y);
      for (let s = 0; s < 9; s++) {
        x += (r() - .5) * 110;
        y += 66;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    g.strokeStyle = "rgba(150,140,125,0.4)";
    g.lineWidth = 2;
    g.strokeRect(1, 1, 510, 510);
  }));
  const keyBand = (fg, bg) => canvasTex(512, 64, ((g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    const n = Math.round(w / (h * .75)), s = w / n, k = h * .62, y0 = (h - k) / 2;
    g.strokeStyle = fg;
    g.lineWidth = k / 6;
    g.lineCap = "square";
    for (let i = 0; i < n; i++) {
      const x0 = i * s;
      g.beginPath();
      g.moveTo(x0, y0 + k);
      g.lineTo(x0 + s, y0 + k);
      g.moveTo(x0 + s * .12, y0 + k);
      g.lineTo(x0 + s * .12, y0);
      g.lineTo(x0 + s * .88, y0);
      g.lineTo(x0 + s * .88, y0 + k * .72);
      g.lineTo(x0 + s * .45, y0 + k * .72);
      g.lineTo(x0 + s * .45, y0 + k * .36);
      g.stroke();
    }
    g.fillStyle = fg;
    g.fillRect(0, 0, w, h * .07);
    g.fillRect(0, h * .93, w, h * .07);
  }));
  const compassTex = canvasTex(1024, 1024, ((g, S) => {
    const c = S / 2, R = c * .98;
    const disc = (r, fill) => {
      g.beginPath();
      g.arc(c, c, r, 0, TAU);
      g.fillStyle = fill;
      g.fill();
    };
    g.fillStyle = "#f4f0e8";
    g.fillRect(0, 0, S, S);
    disc(R, "#1a1714");
    disc(R * .93, "#f4f0e8");
    disc(R * .9, "#1a1714");
    disc(R * .885, "#efe9de");
    g.strokeStyle = "#f4f0e8";
    g.lineWidth = 6;
    for (let i = 0; i < 72; i++) {
      const a = i / 72 * TAU;
      g.beginPath();
      g.moveTo(c + Math.cos(a) * R * .94, c + Math.sin(a) * R * .94);
      g.lineTo(c + Math.cos(a) * R * .975, c + Math.sin(a) * R * .975);
      g.stroke();
    }
    const point = (a, len, wd, light, dark) => {
      const P = (aa, rr) => [ c + Math.cos(aa) * rr, c + Math.sin(aa) * rr ];
      g.beginPath();
      g.moveTo(c, c);
      g.lineTo(...P(a - wd, R * .14));
      g.lineTo(...P(a, len));
      g.closePath();
      g.fillStyle = dark;
      g.fill();
      g.beginPath();
      g.moveTo(c, c);
      g.lineTo(...P(a + wd, R * .14));
      g.lineTo(...P(a, len));
      g.closePath();
      g.fillStyle = light;
      g.fill();
    };
    for (let i = 0; i < 8; i++) point(i / 8 * TAU + TAU / 16, R * .5, .32, "#c9c6cf", "#7d7a86");
    for (let i = 0; i < 4; i++) point(i / 4 * TAU + TAU / 8, R * .66, .36, "#f0ece4", "#5c5a66");
    for (let i = 0; i < 4; i++) point(i / 4 * TAU, R * .86, .4, "#e2c068", "#a8842e");
    disc(R * .06, "#c9a23a");
  }));
  const doorTex = canvasTex(256, 512, ((g, w, h) => {
    const r = seeded(17);
    g.fillStyle = "#8a4a22";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      g.strokeStyle = `rgba(${r() < .5 ? "60,25,8" : "170,100,50"},${.15 + r() * .2})`;
      g.lineWidth = 1 + r() * 2;
      const x = r() * w;
      g.beginPath();
      g.moveTo(x, 0);
      g.bezierCurveTo(x + (r() - .5) * 40, h * .3, x + (r() - .5) * 40, h * .7, x + (r() - .5) * 30, h);
      g.stroke();
    }
    const panel = (x, y, pw, ph) => {
      g.strokeStyle = "rgba(255,210,150,0.55)";
      g.lineWidth = 4;
      g.strokeRect(x, y, pw, ph);
      g.strokeStyle = "rgba(40,15,5,0.6)";
      g.strokeRect(x + 6, y + 6, pw - 12, ph - 12);
    };
    panel(22, 22, w - 44, 90);
    panel(22, 130, w - 44, 250);
    panel(22, 400, w - 44, 90);
    panel(64, 190, w - 128, 130);
    g.strokeStyle = "#3a1a08";
    g.lineWidth = 4;
    for (const y of [ 52, 430 ]) for (let x = 40; x < w - 50; x += 30) {
      g.beginPath();
      g.moveTo(x, y + 14);
      g.lineTo(x, y);
      g.lineTo(x + 22, y);
      g.lineTo(x + 22, y + 10);
      g.lineTo(x + 10, y + 10);
      g.stroke();
    }
    g.fillStyle = "#d9b44a";
    g.beginPath();
    g.arc(w * .5, 255, 7, 0, TAU);
    g.fill();
  }));
  const circlesTex = canvasTex(256, 256, ((g, w) => {
    g.fillStyle = "#9a7a32";
    g.fillRect(0, 0, w, w);
    for (let y = 0; y <= w; y += 64) for (let x = -64; x <= w + 64; x += 64) {
      const cx = x + (y / 64 % 2 ? 32 : 0);
      [ [ 30, "#e6c76a" ], [ 22, "#6e5420" ], [ 14, "#d9b44a" ], [ 6, "#2b2210" ] ].forEach((([rr, col]) => {
        g.beginPath();
        g.arc(cx, y, rr, 0, TAU);
        g.fillStyle = col;
        g.fill();
      }));
    }
  }));
  const silkTex = canvasTex(256, 256, ((g, w, h) => {
    g.fillStyle = "#a3122a";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#8c0f22";
    for (let x = 0; x < w; x += 64) g.fillRect(x + 36, 0, 22, h);
    g.fillStyle = "#d8a440";
    for (let x = 0; x < w; x += 64) {
      g.fillRect(x + 6, 0, 4, h);
      g.fillRect(x + 22, 0, 4, h);
      for (let y = 8; y < h; y += 32) {
        g.beginPath();
        g.moveTo(x + 16, y);
        g.lineTo(x + 21, y + 8);
        g.lineTo(x + 16, y + 16);
        g.lineTo(x + 11, y + 8);
        g.fill();
      }
    }
  }));
  const pleatTex = (a, b) => canvasTex(256, 64, ((g, w, h) => {
    for (let x = 0; x < w; x += 32) {
      const gr = g.createLinearGradient(x, 0, x + 32, 0);
      gr.addColorStop(0, a);
      gr.addColorStop(.5, b);
      gr.addColorStop(1, a);
      g.fillStyle = gr;
      g.fillRect(x, 0, 32, h);
    }
  }));
  const sofaTex = canvasTex(256, 256, ((g, w, h) => {
    const bands = [ [ "#c0262c", 30 ], [ "#f2c64a", 14 ], [ "#e8892a", 20 ], [ "#c0262c", 10 ], [ "#f3e2b0", 12 ], [ "#9c1a22", 24 ], [ "#f2c64a", 8 ], [ "#e8892a", 18 ] ];
    let x = 0, i = 0;
    while (x < w) {
      const [c, bw] = bands[i++ % bands.length];
      g.fillStyle = c;
      g.fillRect(x, 0, bw, h);
      x += bw;
    }
  }));
  const rugTex = canvasTex(256, 256, ((g, w) => {
    g.fillStyle = "#a3141f";
    g.fillRect(0, 0, w, w);
    for (let y = 0; y <= w; y += 64) for (let x = -64; x <= w + 64; x += 64) {
      const cx = x + (y / 64 % 2 ? 32 : 0);
      g.strokeStyle = "#5a0a10";
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(cx - 24, y);
      g.lineTo(cx + 24, y);
      g.moveTo(cx, y - 24);
      g.lineTo(cx, y + 24);
      g.stroke();
      g.strokeStyle = "#f0c75a";
      g.lineWidth = 4;
      g.beginPath();
      g.arc(cx, y, 16, 0, TAU);
      g.stroke();
      g.fillStyle = "#f6e7c1";
      g.beginPath();
      g.arc(cx, y, 6, 0, TAU);
      g.fill();
    }
  }));
  const roundRugTex = canvasTex(1024, 1024, ((g, S) => {
    const c = S / 2, R = c * .98, P = (aa, rr) => [ c + Math.cos(aa) * rr, c + Math.sin(aa) * rr ];
    g.fillStyle = "#e7c13a";
    g.fillRect(0, 0, S, S);
    g.beginPath();
    g.arc(c, c, R, 0, TAU);
    g.fillStyle = "#8e1420";
    g.fill();
    for (let i = 0; i < 48; i++) {
      const a = i / 48 * TAU;
      g.beginPath();
      g.moveTo(...P(a, R * .8));
      g.lineTo(...P(a + TAU / 96, R * .95));
      g.lineTo(...P(a + TAU / 48, R * .8));
      g.closePath();
      g.fillStyle = i % 2 ? "#f6f1e6" : "#1a1410";
      g.fill();
    }
    g.beginPath();
    g.arc(c, c, R * .78, 0, TAU);
    g.fillStyle = "#f0cf4a";
    g.fill();
    const r = seeded(19);
    for (let i = 0; i < 60; i++) {
      const a = r() * TAU, rr = r() * R * .7, x = c + Math.cos(a) * rr, y = c + Math.sin(a) * rr;
      g.beginPath();
      for (let t = 0; t <= 2.4 * Math.PI; t += .25) {
        const q = 2 + t * 4;
        g.lineTo(x + Math.cos(t + a) * q, y + Math.sin(t + a) * q);
      }
      g.strokeStyle = r() < .5 ? "#b3202a" : "#2a1a10";
      g.lineWidth = 5;
      g.stroke();
    }
    for (let i = 0; i < 40; i++) {
      const a = r() * TAU, rr = r() * R * .7;
      g.beginPath();
      g.ellipse(c + Math.cos(a) * rr, c + Math.sin(a) * rr, 14, 6, a, 0, TAU);
      g.fillStyle = "#4a7a2a";
      g.fill();
    }
  }));
  const bedTex = canvasTex(256, 256, ((g, w) => {
    g.fillStyle = "#a3122a";
    g.fillRect(0, 0, w, w);
    g.fillStyle = "#e2b84a";
    for (let y = 16; y < w; y += 32) for (let x = y / 32 % 2 ? 32 : 16; x < w; x += 32) {
      g.beginPath();
      g.arc(x, y, 4, 0, TAU);
      g.fill();
    }
  }));
  const redMarbleTex = canvasTex(512, 512, (g => {
    const r = seeded(23);
    g.fillStyle = "#5a1414";
    g.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 24; k++) {
      g.strokeStyle = r() < .6 ? `rgba(220,170,150,${.15 + r() * .25})` : `rgba(255,255,255,${.1 + r() * .2})`;
      g.lineWidth = 1 + r() * 3;
      let x = r() * 512, y = r() * 512;
      g.beginPath();
      g.moveTo(x, y);
      for (let s = 0; s < 6; s++) {
        x += (r() - .5) * 160;
        y += (r() - .5) * 160;
        g.lineTo(x, y);
      }
      g.stroke();
    }
  }));
  const starRugTex = canvasTex(256, 256, ((g, w) => {
    g.fillStyle = "#6e0d18";
    g.fillRect(0, 0, w, w);
    g.fillStyle = "#d9a94a";
    for (let y = 32; y < w; y += 64) for (let x = y / 64 % 2 ? 0 : 32; x <= w; x += 64) {
      g.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * TAU, rr = i % 2 ? 4 : 10;
        g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      g.fill();
    }
  }));
  const keyRingTex = canvasTex(1024, 1024, ((g, S) => {
    const c = S / 2, R = c * .98;
    g.fillStyle = "#efe7dc";
    g.fillRect(0, 0, S, S);
    g.beginPath();
    g.arc(c, c, R, 0, TAU);
    g.fillStyle = "#16130f";
    g.fill();
    g.beginPath();
    g.arc(c, c, R * .8, 0, TAU);
    g.fillStyle = "#d9b44a";
    g.fill();
    g.beginPath();
    g.arc(c, c, R * .78, 0, TAU);
    g.fillStyle = "#efe7dc";
    g.fill();
    g.strokeStyle = "#d9b44a";
    g.lineWidth = 7;
    g.lineCap = "square";
    const n = 40, r0 = R * .83, r1 = R * .95, s = TAU * R * .89 / n;
    const P = (u, v) => [ r0 + v * (r1 - r0), (u - .5) * s ];
    for (let i = 0; i < n; i++) {
      g.save();
      g.translate(c, c);
      g.rotate(i / n * TAU);
      g.beginPath();
      g.moveTo(...P(0, 0));
      g.lineTo(...P(1, 0));
      g.moveTo(...P(.12, 0));
      g.lineTo(...P(.12, 1));
      g.lineTo(...P(.88, 1));
      g.lineTo(...P(.88, .28));
      g.lineTo(...P(.45, .28));
      g.lineTo(...P(.45, .64));
      g.stroke();
      g.restore();
    }
  }));
  const hallWall = std(16777215, {
    map: tex(silkTex, 6, 4),
    roughness: .6
  });
  const cream = std(15257498, {
    roughness: .5
  });
  const corridorWall = std(16777215, {
    map: tex(silkTex, 8, 1.6),
    roughness: .6
  });
  const redSilk = std(10165284, {
    roughness: .7
  });
  const dinWall = std(14068562, {
    roughness: .45,
    metalness: .15
  });
  const silkWall = std(16777215, {
    map: tex(silkTex, 7, 2),
    roughness: .6
  });
  const bathWall = std(16777215, {
    map: tex(redMarbleTex, 3, 1),
    roughness: .18
  });
  const wood = std(7222551, {
    roughness: .35
  });
  const lacquer = std(789259, {
    roughness: .15,
    metalness: .2
  });
  const whiteMarble = std(15390644, {
    roughness: .25
  });
  const redMarbleCol = std(16777215, {
    map: tex(redMarbleTex, 1, 2),
    roughness: .15
  });
  const carved = std(16777215, {
    map: doorTex,
    roughness: .35
  });
  const crystalMat = new THREE.MeshBasicMaterial({
    color: 16773583
  });
  const viewMat = new THREE.ShaderMaterial({
    uniforms: {
      time: shared.time,
      cyberOn: shared.cyberOn
    },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float time, cyberOn; varying vec2 vUv;\n      void main(){\n        float hz = 0.36;\n        vec3 sky = mix(vec3(0.93, 0.95, 0.96), vec3(0.42, 0.68, 0.88), smoothstep(hz, 1.0, vUv.y));\n        vec3 sea = mix(vec3(0.05, 0.36, 0.47), vec3(0.24, 0.6, 0.68), smoothstep(0.0, hz, vUv.y));\n        float glint = pow(max(0.0, sin(vUv.x * 160.0 + time * 1.5) * sin(vUv.y * 90.0 - time)), 12.0) * smoothstep(0.1, hz, vUv.y);\n        vec3 col = vUv.y > hz ? sky : sea + glint * 0.6;\n        col = mix(col, vec3(0.95), (1.0 - smoothstep(0.0, 0.03, abs(vUv.y - hz))) * 0.5);\n        if (cyberOn > 0.5) {\n          // colours below are sRGB (as written in CSS), turned linear with pow 2.2 since the output step converts back\n          vec3 cSky = pow(mix(vec3(0.05, 0.16, 0.26), vec3(0.02, 0.07, 0.13), smoothstep(hz, 1.0, vUv.y)), vec3(2.2));\n          // particles on the sea: rows packed closer towards the horizon, each dot brighter on a passing wave crest\n          float depth = 1.0 / max(hz - vUv.y + 0.02, 0.02);\n          vec2 cell = vec2(vUv.x * 60.0 * (0.4 + 0.02 * depth), depth * 2.2);\n          vec2 id = floor(cell), f = fract(cell) - 0.5;\n          float h = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5453);\n          float crest = smoothstep(0.3, 1.0, sin(id.y * 0.35 + id.x * 0.05 - time * 1.2));\n          float pt = (1.0 - smoothstep(0.1, 0.3, length(f))) * step(0.55, h) * (0.15 + 0.85 * crest);\n          vec3 cSea = pow(mix(vec3(0.02, 0.07, 0.12), vec3(0.04, 0.15, 0.25), smoothstep(0.0, hz, vUv.y)), vec3(2.2)) + vec3(0.25, 0.84, 1.0) * pt * 0.3;\n          col = vUv.y > hz ? cSky : cSea;\n          col += vec3(0.25, 0.84, 1.0) * (1.0 - smoothstep(0.0, 0.012, abs(vUv.y - hz))) * 0.25;\n        }\n        gl_FragColor = vec4(col, 1.0);\n        #include <colorspace_fragment>\n      }`
  });
  const skyDomeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec3 vP;\n      void main(){\n        vec3 d = normalize(vP);\n        vec2 p = d.xz * 3.0;\n        float n = sin(p.x * 2.1 + sin(p.y * 1.7)) * sin(p.y * 2.4 + sin(p.x * 1.3)) + 0.5 * sin(p.x * 4.7 - p.y * 3.9);\n        vec3 sky = mix(vec3(0.78, 0.5, 0.2), vec3(0.95, 0.8, 0.52), 1.0 - d.y);\n        vec3 col = mix(sky, vec3(1.0, 0.93, 0.78), smoothstep(0.2, 0.9, n) * 0.85);\n        gl_FragColor = vec4(col, 1.0);\n        #include <colorspace_fragment>\n      }`
  });
  const chandelier = (x, y, z, scale, seed) => {
    const g = new THREE.Group;
    g.position.set(x, y, z);
    g.scale.setScalar(scale);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 2.4, 6), goldMat);
    rod.position.y = 1.3;
    g.add(rod);
    const drops = [], candles = [], cr = seeded(seed);
    [ [ .95, 0, 18 ], [ .65, .45, 12 ], [ .35, .85, 8 ] ].forEach((([r, h, n]) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, .035, 6, 32), goldMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = h;
      g.add(ring);
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU;
        drops.push(V(Math.cos(a) * r, h - .15 - cr() * .25, Math.sin(a) * r));
        candles.push(V(Math.cos(a) * r, h + .12, Math.sin(a) * r));
      }
    }));
    for (let i = 0; i < 26; i++) drops.push(V((cr() - .5) * .5, -.35 - cr() * .6, (cr() - .5) * .5));
    const dIM = new THREE.InstancedMesh(new THREE.SphereGeometry(.06, 8, 6), crystalMat, drops.length);
    drops.forEach(((p, i) => dIM.setMatrixAt(i, (new THREE.Matrix4).makeTranslation(p.x, p.y, p.z))));
    const cIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(.025, .025, .2, 6), crystalMat, candles.length);
    candles.forEach(((p, i) => cIM.setMatrixAt(i, (new THREE.Matrix4).makeTranslation(p.x, p.y, p.z))));
    dIM.computeBoundingSphere();
    cIM.computeBoundingSphere();
    g.add(dIM, cIM);
    return g;
  };
  const twisted = (r, h) => {
    const g = new THREE.CylinderGeometry(r, r, h, 20, 40);
    const P = g.attributes.position, v = new THREE.Vector3;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i);
      const rr = Math.hypot(v.x, v.z);
      if (rr < 1e-4) continue;
      const a = Math.atan2(v.x, v.z), k = rr * (1 + .16 * Math.sin(4 * a + v.y * 5));
      P.setXYZ(i, Math.sin(a) * k, v.y, Math.cos(a) * k);
    }
    g.computeVertexNormals();
    return g;
  };
  const sofaGeo = mergeGeometries([ [ 1, .5, .95, 0, .45, 0 ], [ 1, .8, .25, 0, .95, -.36 ] ].map((([a, b, c, x, y, z]) => new THREE.BoxGeometry(a, b, c).translate(x, y, z))));
  const armGeo = new THREE.BoxGeometry(.25, .62, .95).translate(0, .6, 0);
  const sofa = (x, z, len, ry, mat) => {
    const g = new THREE.Group;
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    const body = new THREE.Mesh(sofaGeo, mat);
    body.scale.x = len;
    const armL = new THREE.Mesh(armGeo, mat), armR = new THREE.Mesh(armGeo, mat);
    armL.position.x = -len / 2;
    armR.position.x = len / 2;
    const n = Math.round(len / .8);
    const cushions = boxes("SuiteCushions", Array.from({
      length: n
    }, ((_, i) => ({
      p: V(-len / 2 + (i + .5) * (len / n), .95, -.15),
      s: V(.5, .45, .14),
      rz: .15,
      c: [ 10230306, 1709072, 14263360 ][i % 3]
    }))), std(16777215, {
      roughness: .8
    }), true);
    g.add(body, armL, armR, cushions);
    return g;
  };
  const doubleDoor = (x, y, z, ry, hw, h, open) => {
    const g = new THREE.Group;
    g.position.set(x, y, z);
    g.rotation.y = ry;
    const faceMat = std(16777215, {
      map: doorTex,
      roughness: .35
    });
    const leaves = [];
    for (const sz of [ -1, 1 ]) {
      const leaf = new THREE.Group;
      leaf.position.set(sz * hw, 0, 0);
      leaf.rotation.y = -sz * (Array.isArray(open) ? open[sz > 0 ? 1 : 0] : open);
      leaves.push([ leaf, leaf.rotation.y ]);
      const lw = hw - .015;
      const panel = new THREE.Mesh(new THREE.BoxGeometry(lw, h - .01, .07), [ wood, wood, wood, wood, faceMat, faceMat ]);
      panel.position.set(-sz * (lw / 2), h / 2, 0);
      leaf.add(panel);
      if (sz > 0) {
        const astragal = new THREE.Mesh(new THREE.BoxGeometry(.09, h - .01, .03), wood);
        astragal.position.set(-hw, h / 2, .05);
        leaf.add(astragal);
      }
      g.add(leaf);
    }
    g.add(boxes("SuiteDoorFrame", [ {
      p: V(-hw - .12, h / 2 + .06, 0),
      s: V(.24, h + .12, .5)
    }, {
      p: V(hw + .12, h / 2 + .06, 0),
      s: V(.24, h + .12, .5)
    }, {
      p: V(0, h + .12, 0),
      s: V(2 * hw + .48, .24, .5)
    } ], wood));
    g.userData.setOpen = f => leaves.forEach((([leaf, a]) => {
      leaf.rotation.y = a * f;
    }));
    return g;
  };
  const CZ0 = 14, CZ1 = 30, CW = 2.6, CH = 3.6, DOORW = 1.6, DOORH = 3.4;
  add(flat(2 * CW, CZ1 - CZ0, std(16777215, {
    map: tex(rugTex, 2, 6),
    roughness: .95
  }), 0, .005, (CZ0 + CZ1) / 2), flat(2 * CW, CZ1 - CZ0, cream, 0, CH, (CZ0 + CZ1) / 2, true));
  add(flat(2 * DOORW, .5, std(16777215, {
    map: tex(keyBand("#16130f", "#f2ede2"), 3, 1),
    roughness: .3
  }), 0, .012, CZ0 + .3));
  partition("x", -CW, CZ0, CZ1, 0, CH, null, corridorWall, null);
  partition("x", CW, CZ0, CZ1, 0, CH, null, null, corridorWall);
  partition("z", CZ1, -CW, CW, 0, CH, null, null, corridorWall);
  partition("z", CZ0, -CW, CW, 0, CH, [ -DOORW, DOORW, DOORH ], std(16777215, {
    map: tex(circlesTex, 1, 3.6),
    roughness: .3,
    metalness: .45
  }), null);
  const dado = [], panelling = [], downlights = [];
  for (const s of [ -1, 1 ]) {
    panelling.push({
      p: V(s * (CW - .12), .5, (CZ0 + CZ1) / 2),
      s: V(.1, 1, CZ1 - CZ0)
    });
    dado.push({
      p: V(s * (CW - .15), 1.03, (CZ0 + CZ1) / 2),
      s: V(.1, .08, CZ1 - CZ0)
    }, {
      p: V(s * (CW - .12), CH - .15, (CZ0 + CZ1) / 2),
      s: V(.08, .12, CZ1 - CZ0)
    });
  }
  for (let z = CZ0 + 3; z < CZ1; z += 4) downlights.push({
    p: V(0, CH - .01, z),
    s: V(.35, .02, .35)
  });
  add(boxes("CorridorPanelling", panelling, wood), boxes("CorridorDado", dado, goldMat), boxes("CorridorLights", downlights, crystalMat));
  const frontDoors = doubleDoor(0, 0, CZ0, 0, DOORW, DOORH, 1.62);
  add(frontDoors);
  swingDoors.push({
    stop: "suiteDoor",
    door: frontDoors,
    f: 0
  });
  add(flat(12, 12, std(15916206, {
    map: tex(marbleTex, 5, 5),
    roughness: .12
  }), 0, .003, 8));
  const compass = new THREE.Mesh(new THREE.CircleGeometry(2.6, 64), std(16777215, {
    map: compassTex,
    roughness: .15
  }));
  compass.rotation.x = -Math.PI / 2;
  compass.position.set(0, .01, 8.6);
  add(compass, flat(12, 12, std(15257498, {
    roughness: .5
  }), 0, HALL_H, 8, true));
  partition("z", CZ0, -6, 6, 0, HALL_H, [ -DOORW, DOORW, DOORH ], null, hallWall);
  partition("x", -6, 2, 14, 0, HALL_H, [ 4.5, 13.2, 3.3 ], hallWall, null);
  partition("x", 6, 2, 14, 0, HALL_H, [ 10.4, 13.6, 3.3 ], null, hallWall);
  partition("z", 2, -6, 6, 0, UY, null, wood, null);
  const wains = [], rails = [];
  for (const [z0w, z1w] of [ [ 2, 4.5 ], [ 13.2, 14 ] ]) {
    wains.push({
      p: V(-5.9, .6, (z0w + z1w) / 2),
      s: V(.1, 1.2, z1w - z0w)
    });
    rails.push({
      p: V(-5.86, 1.24, (z0w + z1w) / 2),
      s: V(.08, .08, z1w - z0w)
    });
  }
  for (const [z0w, z1w] of [ [ 2, 10.4 ], [ 13.6, 14 ] ]) {
    wains.push({
      p: V(5.9, .6, (z0w + z1w) / 2),
      s: V(.1, 1.2, z1w - z0w)
    });
    rails.push({
      p: V(5.86, 1.24, (z0w + z1w) / 2),
      s: V(.08, .08, z1w - z0w)
    });
  }
  for (const [x0w, x1w] of [ [ -6, -DOORW ], [ DOORW, 6 ] ]) {
    wains.push({
      p: V((x0w + x1w) / 2, .6, 13.9),
      s: V(x1w - x0w, 1.2, .1)
    });
    rails.push({
      p: V((x0w + x1w) / 2, 1.24, 13.86),
      s: V(x1w - x0w, .08, .08)
    });
  }
  add(boxes("HallWainscot", wains, wood), boxes("HallWainscotRail", rails, goldMat));
  const coffers = [];
  for (const c of [ -4, 0, 4 ]) coffers.push({
    p: V(c, HALL_H - .06, 8),
    s: V(.16, .12, 12)
  }, {
    p: V(0, HALL_H - .06, 8 + c),
    s: V(12, .12, .16)
  });
  const ceilRing = new THREE.Mesh(new THREE.TorusGeometry(2.2, .08, 8, 64), goldMat);
  ceilRing.rotation.x = Math.PI / 2;
  ceilRing.position.set(0, HALL_H - .05, 8.6);
  add(ceilRing, boxes("HallCoffers", coffers, goldMat), chandelier(0, 6.2, 8.6, 1.3, 31));
  const studs = [];
  for (let x = -5.7; x <= 5.7; x += .6) studs.push({
    p: V(x, UY - .2, 2.1),
    s: V(.07, .07, .04)
  });
  for (let z = 2.4; z <= 13.6; z += .6) {
    studs.push({
      p: V(-5.92, HALL_H - .5, z),
      s: V(.04, .07, .07)
    }, {
      p: V(5.92, HALL_H - .5, z),
      s: V(.04, .07, .07)
    });
  }
  add(boxes("HallStuds", studs, goldMat), boxes("HallBands", [ {
    p: V(0, UY - .05, 2.08),
    s: V(12, .1, .06)
  }, {
    p: V(-5.95, HALL_H - .3, 8),
    s: V(.06, .1, 12)
  }, {
    p: V(5.95, HALL_H - .3, 8),
    s: V(.06, .1, 12)
  } ], goldMat));
  const lift = liftBank(1, 1.4, 2.6, 3.4, redMarbleCol);
  lift.position.set(1, 0, 2.1);
  add(lift);
  suiteAnchors.lift = V(1, 2, 2.5);
  const colGeo = new THREE.CylinderGeometry(.22, .25, 3.3, 20);
  const cols = [ [ -5.6, 4.1 ], [ -5.6, 13.5 ], [ 5.6, 10 ], [ 5.6, 13.9 ] ];
  const hallCols = new THREE.InstancedMesh(colGeo, redMarbleCol, cols.length), caps = new THREE.InstancedMesh(new THREE.CylinderGeometry(.34, .24, .3, 20), goldMat, cols.length);
  cols.forEach((([x, z], i) => {
    hallCols.setMatrixAt(i, (new THREE.Matrix4).makeTranslation(x, 1.65, z));
    caps.setMatrixAt(i, (new THREE.Matrix4).makeTranslation(x, 3.42, z));
  }));
  hallCols.computeBoundingSphere();
  caps.computeBoundingSphere();
  add(hallCols, caps);
  const ST = 16, SZ0 = 10, SZ1 = 2.4, SW = 2.6;
  const xc = t => 4.6 - .8 * Math.sin(Math.PI * t);
  const treads = [], runner = [], borders = [], balusters = [], railPts = [], wallRail = [];
  for (let k = 0; k < ST; k++) {
    const t = (k + .5) / ST, z = SZ0 - (SZ0 - SZ1) * t, top = (k + 1) * UY / ST, d = (SZ0 - SZ1) / ST + .04, x = xc(t);
    treads.push({
      p: V(x, top - .15, z),
      s: V(SW, .3, d)
    });
    runner.push({
      p: V(x, top + .01, z),
      s: V(1.7, .02, d)
    });
    borders.push({
      p: V(x - .9, top + .012, z),
      s: V(.1, .02, d)
    }, {
      p: V(x + .9, top + .012, z),
      s: V(.1, .02, d)
    });
    balusters.push({
      p: V(x - SW / 2 + .08, top + .5, z),
      s: V(.05, 1, .05)
    });
    railPts.push(V(x - SW / 2 + .08, top + 1.02, z));
    wallRail.push(V(x + SW / 2 - .08, top + .9, z));
  }
  add(boxes("StairTreads", treads, whiteMarble), boxes("StairRunner", runner, std(9311264, {
    roughness: .95
  })), boxes("StairRunnerBorders", borders, goldMat), boxes("StairBalusters", balusters, goldMat));
  const railWood = std(8011288, {
    roughness: .3
  });
  add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 64, .05, 8), railWood), new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wallRail), 64, .04, 8), railWood));
  add(new THREE.Mesh(surface(ST, 1, ((v, u, p) => {
    const t = v, top = t * UY;
    p.set(xc(t) - SW / 2, top - .3 - u * .5, SZ0 - (SZ0 - SZ1) * t);
  })), std(7222551, {
    roughness: .35,
    side: THREE.DoubleSide
  })));
  const gal = [];
  for (let x = -5.9; x < 2.9; x += .3) gal.push({
    p: V(x, UY + .5, 2.05),
    s: V(.05, 1, .05)
  });
  add(boxes("GalleryBalusters", gal, goldMat), boxes("GalleryRail", [ {
    p: V(-1.5, UY + 1.04, 2.05),
    s: V(8.8, .09, .12)
  } ], railWood));
  const MX0 = -16, MX1 = -6, MXC = -11, MZC = 8;
  add(flat(10, 12, std(16777215, {
    map: tex(rugTex, 4, 5),
    roughness: .95
  }), MXC, .004, MZC));
  partition("x", -6, 2, 14, 0, RH, [ 4.5, 13.2, 3.3 ], null, redSilk);
  partition("x", MX0, 2, 14, 0, RH, null, redSilk, null);
  partition("z", 2, MX0, MX1, 0, RH, null, redSilk, null);
  partition("z", 14, MX0, MX1, 0, RH, null, null, redSilk);
  const TR8 = 4.2;
  const mCeil = new THREE.Shape;
  mCeil.moveTo(MX0, -2);
  mCeil.lineTo(MX1, -2);
  mCeil.lineTo(MX1, -14);
  mCeil.lineTo(MX0, -14);
  mCeil.closePath();
  const oct = new THREE.Path;
  for (let k = 0; k <= 8; k++) {
    const a = k / 8 * TAU, px = MXC + Math.sin(a) * TR8, pz = MZC + Math.cos(a) * TR8;
    if (k) oct.lineTo(px, -pz); else oct.moveTo(px, -pz);
  }
  mCeil.holes.push(oct);
  const mCeilGeo = new THREE.ShapeGeometry(mCeil);
  mCeilGeo.rotateX(-Math.PI / 2);
  mCeilGeo.translate(0, RH, 0);
  const tent = new THREE.Mesh(new THREE.ConeGeometry(TR8, 1.6, 8, 1, true), std(16777215, {
    map: tex(pleatTex("#7d101b", "#c42634"), 8, 1),
    roughness: .8,
    side: THREE.DoubleSide
  }));
  tent.position.set(MXC, RH + .8, MZC);
  add(new THREE.Mesh(mCeilGeo, std(15257498, {
    roughness: .5,
    side: THREE.DoubleSide
  })), tent);
  const octRim = [];
  for (let k = 0; k < 8; k++) {
    const a0 = k / 8 * TAU, a1 = (k + 1) / 8 * TAU;
    const A = V(MXC + Math.sin(a0) * TR8, RH - .06, MZC + Math.cos(a0) * TR8), B = V(MXC + Math.sin(a1) * TR8, RH - .06, MZC + Math.cos(a1) * TR8);
    octRim.push({
      p: A.clone().add(B).multiplyScalar(.5),
      s: V(A.distanceTo(B) + .12, .14, .18),
      ry: Math.atan2(-(B.z - A.z), B.x - A.x)
    });
  }
  octRim.push({
    p: V(MXC, RH - .08, 2.08),
    s: V(10, .16, .08)
  }, {
    p: V(MX0 + .08, RH - .08, MZC),
    s: V(.08, .16, 12)
  });
  add(boxes("MajlisCornice", octRim, goldMat));
  const stripes = std(16777215, {
    map: sofaTex,
    roughness: .75
  });
  add(sofa(MXC, 2.85, 4.6, 0, stripes), sofa(MXC, 12.95, 4.6, Math.PI, stripes));
  add(boxes("MajlisTableTops", [ {
    p: V(MXC - 1.1, .5, MZC),
    s: V(1.9, .06, 1.3)
  }, {
    p: V(MXC + 1.1, .5, MZC),
    s: V(1.9, .06, 1.3)
  } ], std(657932, {
    roughness: .05,
    metalness: .3
  })), boxes("MajlisTableFrames", [ -1.1, 1.1 ].flatMap((dx => [ [ -.85, -.55 ], [ .85, -.55 ], [ -.85, .55 ], [ .85, .55 ] ].map((([fx, fz]) => ({
    p: V(MXC + dx + fx, .24, MZC + fz),
    s: V(.12, .48, .12)
  }))))), goldMat));
  const TV_W = 4, TV_H = TV_W * 9 / 16, TV_Y = 2.35;
  add(boxes("MajlisCabinet", [ {
    p: V(MX0 + .42, .45, MZC),
    s: V(.7, .9, 4.6)
  }, {
    p: V(MX0 + .3, 3.9, MZC),
    s: V(.5, .22, 5.8)
  } ], wood), boxes("MajlisTVBezel", [ {
    p: V(MX0 + .12, TV_Y, MZC),
    s: V(.08, TV_H + .2, TV_W + .2)
  } ], std(723725, {
    roughness: .2,
    metalness: .4
  })));
  const tvHole = new THREE.Mesh(new THREE.PlaneGeometry(TV_W, TV_H), new THREE.MeshBasicMaterial({
    color: 0,
    opacity: 0,
    blending: THREE.NoBlending
  }));
  tvHole.name = "MajlisTVScreen";
  tvHole.position.set(MX0 + .17, TV_Y, MZC);
  tvHole.rotation.y = Math.PI / 2;
  suiteTV.hole = tvHole;
  suiteTV.width = TV_W;
  const twist = new THREE.InstancedMesh(twisted(.13, 3.7), goldMat, 4);
  [ MZC - 2.45, MZC - 2.75, MZC + 2.45, MZC + 2.75 ].forEach(((z, i) => twist.setMatrixAt(i, (new THREE.Matrix4).makeTranslation(MX0 + .45, 1.85, z))));
  twist.computeBoundingSphere();
  add(tvHole, twist);
  const mWin = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.2), viewMat);
  mWin.position.set(MXC, 2.05, 2.1);
  add(mWin, boxes("MajlisCurtains", [ {
    p: V(MXC - 2.45, 1.75, 2.2),
    s: V(.7, 3.4, .12)
  }, {
    p: V(MXC + 2.45, 1.75, 2.2),
    s: V(.7, 3.4, .12)
  } ], std(10687519, {
    roughness: .8
  })), boxes("MajlisBlind", [ {
    p: V(MXC, 3.35, 2.16),
    s: V(4.3, .55, .06)
  } ], stripes), boxes("MajlisRod", [ {
    p: V(MXC, 3.75, 2.25),
    s: V(6.2, .06, .06)
  } ], goldMat));
  const lampStems = boxes("MajlisLampStems", [ [ MX0 + .7, 3.3 ], [ MX0 + .7, 12.7 ] ].map((([x, z]) => ({
    p: V(x, .8, z),
    s: V(.06, 1.6, .06)
  }))), goldMat);
  const lampShades = new THREE.InstancedMesh(new THREE.CylinderGeometry(.22, .36, .38, 20, 1, true), std(16446434, {
    roughness: .8,
    emissive: 6969914,
    side: THREE.DoubleSide
  }), 2);
  [ [ MX0 + .7, 3.3 ], [ MX0 + .7, 12.7 ] ].forEach((([x, z], i) => lampShades.setMatrixAt(i, (new THREE.Matrix4).makeTranslation(x, 1.72, z))));
  lampShades.computeBoundingSphere();
  add(lampStems, lampShades);
  const DXC = 11, DZC = 8;
  add(flat(10, 12, std(15916206, {
    map: tex(marbleTex, 4, 5),
    roughness: .12
  }), DXC, .004, DZC));
  const rug = new THREE.Mesh(new THREE.CircleGeometry(3.8, 64), std(16777215, {
    map: roundRugTex,
    roughness: .95
  }));
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(DXC, .012, DZC);
  add(rug);
  partition("x", 6, 2, 14, 0, RH, [ 10.4, 13.6, 3.3 ], dinWall, null);
  partition("x", 16, 2, 14, 0, RH, null, null, dinWall);
  partition("z", 2, 6, 16, 0, RH, null, dinWall, null);
  partition("z", 14, 6, 16, 0, RH, null, null, dinWall);
  const pil = [];
  for (let z = 3; z < 14; z += 2.2) pil.push({
    p: V(15.9, RH / 2, z),
    s: V(.1, RH, .3)
  });
  for (let x = 7; x < 16; x += 2.2) pil.push({
    p: V(x, RH / 2, 2.1),
    s: V(.3, RH, .1)
  });
  const panels = [];
  for (let z = 4.1; z < 13; z += 2.2) panels.push({
    p: V(15.92, 1.9, z),
    s: V(.06, 2.4, 1.5)
  });
  for (let x = 8.1; x < 15; x += 2.2) panels.push({
    p: V(x, 1.9, 2.08),
    s: V(1.5, 2.4, .06)
  });
  add(boxes("DiningPilasters", pil, goldMat), boxes("DiningPanels", panels, std(9312808, {
    roughness: .7
  })));
  const dCeil = new THREE.Shape;
  dCeil.moveTo(6, -2);
  dCeil.lineTo(16, -2);
  dCeil.lineTo(16, -14);
  dCeil.lineTo(6, -14);
  dCeil.closePath();
  const hole = new THREE.Path;
  hole.absarc(DXC, -DZC, 3, 0, TAU, true);
  dCeil.holes.push(hole);
  const dCeilGeo = new THREE.ShapeGeometry(dCeil, 48);
  dCeilGeo.rotateX(-Math.PI / 2);
  dCeilGeo.translate(0, RH, 0);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(3, 48, 16, 0, TAU, 0, Math.PI / 2), skyDomeMat);
  dome.scale.y = .45;
  dome.position.set(DXC, RH, DZC);
  const domeRing = new THREE.Mesh(new THREE.TorusGeometry(3.05, .1, 8, 64), goldMat);
  domeRing.rotation.x = Math.PI / 2;
  domeRing.position.set(DXC, RH - .04, DZC);
  const battens = [];
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * TAU;
    battens.push({
      p: V(DXC + Math.cos(a) * 3.9, RH - .03, DZC + Math.sin(a) * 3.9),
      s: V(1.4, .04, .08),
      ry: -a
    });
  }
  add(new THREE.Mesh(dCeilGeo, std(15257498, {
    roughness: .5,
    side: THREE.DoubleSide
  })), dome, domeRing, boxes("DiningBattens", battens, goldMat), chandelier(DXC, 3, DZC, .7, 37));
  const top = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, .1, 48), std(7025686, {
    roughness: .22,
    metalness: .05
  }));
  top.position.set(DXC, .78, DZC);
  const ped = new THREE.Mesh(new THREE.LatheGeometry([ [ 0, 0 ], [ .7, 0 ], [ .7, .08 ], [ .3, .2 ], [ .2, .5 ], [ .32, .72 ], [ 0, .72 ] ].map((([r, h]) => new THREE.Vector2(r, h))), 32), goldMat);
  ped.position.set(DXC, 0, DZC);
  const chairGeo = mergeGeometries([ new THREE.BoxGeometry(.58, .1, .55).translate(0, .48, 0), new THREE.BoxGeometry(.58, 1.1, .08).translate(0, 1.05, -.26) ]);
  const chairs = new THREE.InstancedMesh(chairGeo, std(16777215, {
    roughness: .8
  }), 12);
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU;
    dummy.position.set(DXC + Math.cos(a) * 2.35, 0, DZC + Math.sin(a) * 2.35);
    dummy.rotation.set(0, -a - Math.PI / 2, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    chairs.setMatrixAt(i, dummy.matrix);
    chairs.setColorAt(i, new THREE.Color(i % 2 ? 13211450 : 10690602));
  }
  chairs.computeBoundingSphere();
  add(top, ped, chairs, boxes("DiningChairLegs", Array.from({
    length: 12
  }, ((_, i) => {
    const a = i / 12 * TAU;
    return {
      p: V(DXC + Math.cos(a) * 2.35, .22, DZC + Math.sin(a) * 2.35),
      s: V(.08, .44, .08)
    };
  })), goldMat));
  suiteAnchors.table = V(DXC, 1.6, DZC);
  const ddoors = doubleDoor(6, 0, 12, -Math.PI / 2, 1.6, 3.3, [ 3.06, Math.PI / 2 ]);
  add(ddoors);
  add(boxes("UpperSlab", [ {
    p: V(5, UY - .15, -5),
    s: V(22, .3, 14)
  } ], cream));
  add(flat(12, 14, std(16777215, {
    map: tex(starRugTex, 5, 6),
    roughness: .95
  }), 0, UY + .004, -5), flat(22, 14, cream, 5, UPC, -5, true));
  partition("x", -6, -12, 2, UY, UPC, null, silkWall, null);
  partition("z", -12, -6, 6, UY, UPC, null, silkWall, null);
  partition("x", 6, -12, 2, UY, UPC, [ -3.5, -.3, 3.3 ], null, silkWall);
  add(boxes("BedroomCornice", [ {
    p: V(0, UPC - .15, -11.92),
    s: V(12, .22, .12)
  }, {
    p: V(-5.92, UPC - .15, -5),
    s: V(.12, .22, 14)
  } ], goldMat));
  const bed = new THREE.Group;
  bed.position.set(0, UY, -8.2);
  const plat1 = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.3, .2, 64), wood);
  plat1.position.y = .1;
  const plat2 = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 2.85, .18, 64), std(9051436, {
    roughness: .95
  }));
  plat2.position.y = .29;
  const platRim = new THREE.Mesh(new THREE.TorusGeometry(3.3, .04, 6, 64), goldMat);
  platRim.rotation.x = Math.PI / 2;
  platRim.position.y = .2;
  const coverMat = std(16777215, {
    map: tex(bedTex, 2, 2),
    roughness: .6
  });
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.6, .6, 3), coverMat);
  mattress.position.set(0, .68, .1);
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.3, .16), [ wood, wood, wood, wood, carved, carved ]);
  headboard.position.set(0, 1, -1.45);
  const pedShape = new THREE.Shape;
  pedShape.moveTo(-1.45, 0);
  pedShape.lineTo(1.45, 0);
  pedShape.lineTo(0, .55);
  pedShape.closePath();
  const pediment = new THREE.Mesh(new THREE.ExtrudeGeometry(pedShape, {
    depth: .18,
    bevelEnabled: false
  }), wood);
  pediment.position.set(0, 1.65, -1.54);
  const pedEdge = new THREE.Mesh(new THREE.ExtrudeGeometry(pedShape, {
    depth: .12,
    bevelEnabled: false
  }), goldMat);
  pedEdge.scale.set(1.05, 1.12, 1);
  pedEdge.position.set(0, 1.62, -1.51);
  const pillows = boxes("BedPillows", [ [ -.85, 10687018 ], [ 0, 14858314 ], [ .85, 10687018 ], [ -.45, 14858314 ], [ .45, 9178914 ] ].map((([x, c], i) => ({
    p: V(x, i < 3 ? 1.12 : 1.05, i < 3 ? -1.15 : -.85),
    s: V(.75, .42, .18),
    rx: -.25,
    c: c
  }))), std(16777215, {
    roughness: .7
  }), true);
  const postsIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(.09, .1, 3.5, 16), lacquer, 4);
  const bands = [];
  [ [ -1.45, -1.65 ], [ 1.45, -1.65 ], [ -1.45, 1.75 ], [ 1.45, 1.75 ] ].forEach((([x, z], i) => {
    postsIM.setMatrixAt(i, (new THREE.Matrix4).makeTranslation(x, .38 + 1.75, z));
    for (const y of [ .5, 1.3, 2.6, 3 ]) bands.push({
      p: V(x, y, z),
      s: V(.24, .06, .24)
    });
  }));
  postsIM.computeBoundingSphere();
  const valance = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, .55, 64, 1, true), std(10687018, {
    roughness: .7,
    side: THREE.DoubleSide
  }));
  valance.position.y = 3.4;
  const crown = new THREE.Mesh(new THREE.ConeGeometry(2.3, .5, 48, 1, true), std(16777215, {
    map: tex(pleatTex("#a8701e", "#e8b44c"), 12, 1),
    roughness: .6,
    side: THREE.DoubleSide
  }));
  crown.position.y = 3.9;
  const valRim = new THREE.Mesh(new THREE.TorusGeometry(2.31, .035, 6, 64), goldMat);
  valRim.rotation.x = Math.PI / 2;
  valRim.position.y = 3.13;
  const tassels = new THREE.InstancedMesh(new THREE.ConeGeometry(.06, .28, 8), goldMat, 24);
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * TAU;
    dummy.position.set(Math.cos(a) * 2.32, 2.97, Math.sin(a) * 2.32);
    dummy.rotation.set(Math.PI, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    tassels.setMatrixAt(i, dummy.matrix);
  }
  tassels.computeBoundingSphere();
  const drapes = boxes("BedDrapes", [ [ -1.45, -1.65 ], [ 1.45, -1.65 ] ].map((([x, z]) => ({
    p: V(x + Math.sign(x) * .25, 1.9, z - .1),
    s: V(.5, 2.9, .08)
  }))), std(16777215, {
    map: tex(silkTex, 1, 2),
    roughness: .7
  }));
  bed.add(plat1, plat2, platRim, mattress, headboard, pediment, pedEdge, pillows, postsIM, boxes("BedPostBands", bands, goldMat), valance, crown, valRim, tassels, drapes);
  add(bed);
  suiteAnim.bed = time => {
    bed.rotation.y = reduceMotion ? .5 : time * .12;
  };
  suiteAnchors.bed = V(0, UY + 3.3, -8.2);
  const urnLamp = new THREE.LatheGeometry([ [ 0, 0 ], [ .18, 0 ], [ .24, .3 ], [ .12, .6 ], [ .06, .95 ], [ 0, .95 ] ].map((([r, h]) => new THREE.Vector2(r, h))), 20);
  const lamps = new THREE.InstancedMesh(urnLamp, goldMat, 2), shades = new THREE.InstancedMesh(new THREE.CylinderGeometry(.2, .32, .36, 20, 1, true), std(14264650, {
    roughness: .6,
    emissive: 5913104,
    side: THREE.DoubleSide
  }), 2);
  [ -4.2, 4.2 ].forEach(((x, i) => {
    lamps.setMatrixAt(i, (new THREE.Matrix4).makeTranslation(x, UY + .75, -10.6));
    shades.setMatrixAt(i, (new THREE.Matrix4).makeTranslation(x, UY + 1.85, -10.6));
  }));
  lamps.computeBoundingSphere();
  shades.computeBoundingSphere();
  add(lamps, shades, boxes("BedsideTables", [ -4.2, 4.2 ].map((x => ({
    p: V(x, UY + .375, -10.6),
    s: V(.9, .75, .6)
  }))), wood));
  const BXC = 12, BZC = -7.5;
  add(flat(10, 14, std(15916206, {
    map: tex(marbleTex, 4, 5),
    roughness: .12
  }), 11, UY + .006, -5));
  const keyRing = new THREE.Mesh(new THREE.CircleGeometry(3.05, 64), std(16777215, {
    map: keyRingTex,
    roughness: .2
  }));
  keyRing.rotation.x = -Math.PI / 2;
  keyRing.position.set(BXC, UY + .012, BZC);
  add(keyRing);
  partition("x", 6, -12, 2, UY, UPC, [ -3.5, -.3, 3.3 ], bathWall, null);
  const bathDoors = doubleDoor(6, UY, -1.9, -Math.PI / 2, 1.6, 3.3, 2.9);
  add(bathDoors);
  swingDoors.push({
    stop: "suiteBathDoor",
    door: bathDoors,
    f: 0
  });
  suiteAnchors.bathDoor = V(6, UY + 2.2, -1.9);
  partition("x", 16, -12, 2, UY, UPC, null, null, bathWall);
  partition("z", -12, 6, 16, UY, UPC, null, bathWall, null);
  partition("z", 2, 6, 16, UY, UPC, null, null, bathWall);
  const redMarble = std(16777215, {
    map: tex(redMarbleTex, 3, 1),
    roughness: .15
  });
  const TUB_R = 1.6, RIM_Y = UY + .9, WATER_Y = UY + .8;
  const surround = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.2, .9, 64, 1, true), redMarble);
  surround.position.set(BXC, UY + .45, BZC);
  const rimGeo = new THREE.RingGeometry(TUB_R, 2.1, 64, 1);
  rimGeo.rotateX(-Math.PI / 2);
  const rim = new THREE.Mesh(rimGeo, redMarble);
  rim.position.set(BXC, RIM_Y, BZC);
  const bowlMat = std(14282738, {
    roughness: .25
  });
  const tub = new THREE.Mesh(new THREE.CylinderGeometry(TUB_R, TUB_R - .2, .75, 48, 1, true), new THREE.MeshStandardMaterial({
    color: 14282738,
    roughness: .25,
    side: THREE.BackSide
  }));
  tub.position.set(BXC, UY + .15 + .375, BZC);
  const bowlFloorGeo = new THREE.CircleGeometry(TUB_R - .2, 48);
  bowlFloorGeo.rotateX(-Math.PI / 2);
  const bowlFloor = new THREE.Mesh(bowlFloorGeo, bowlMat);
  bowlFloor.position.set(BXC, UY + .15, BZC);
  const tubWaterMat = new THREE.ShaderMaterial({
    uniforms: {
      time: shared.time,
      centre: {
        value: new THREE.Vector2(BXC, BZC)
      }
    },
    transparent: true,
    depthWrite: false,
    vertexShader: "varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform float time; uniform vec2 centre; varying vec3 vW;\n      void main(){\n        vec2 p = vW.xz - centre;\n        float r = length(p);\n        // caustic network over the pale bowl\n        float c1 = sin(p.x * 7.0 + time * 1.6 + sin(p.y * 5.0 + time * 1.1));\n        float c2 = sin(p.y * 6.3 - time * 1.3 + sin(p.x * 4.7 - time * 0.9));\n        float caus = pow(1.0 - abs(c1 * c2), 6.0);\n        vec3 col = mix(vec3(0.04, 0.46, 0.56), vec3(0.45, 0.84, 0.88), 0.35 + 0.45 * (1.0 - r / 1.6));\n        col += vec3(0.85, 1.0, 1.0) * caus * 0.32;\n        // six jets round the side: foam that swirls and churns where they enter\n        float jets = 0.0;\n        for (int i = 0; i < 6; i++) {\n          float ja = float(i) * 1.0472 + 0.3 + time * 0.15;\n          vec2 jp = vec2(cos(ja), sin(ja)) * 1.3;\n          float d = length(p - jp);\n          jets += exp(-d * d * 7.0);\n        }\n        float churn = 0.6 + 0.4 * sin(p.x * 23.0 + time * 5.0) * sin(p.y * 21.0 - time * 4.3) + 0.25 * sin((p.x + p.y) * 31.0 + time * 6.0);\n        float foam = smoothstep(0.3, 0.85, jets * churn);\n        col = mix(col, vec3(0.95, 0.98, 1.0), foam * 0.85);\n        // glints of light on the moving surface\n        float spec = pow(clamp(sin(p.x * 9.0 + time * 2.2) * sin(p.y * 8.0 - time * 1.9) * 0.5 + 0.5, 0.0, 1.0), 14.0);\n        col += spec * 0.4;\n        gl_FragColor = vec4(col, 0.8 + foam * 0.18);\n        #include <colorspace_fragment>\n      }`
  });
  const tubWaterGeo = new THREE.CircleGeometry(TUB_R, 64);
  tubWaterGeo.rotateX(-Math.PI / 2);
  const tubWater = new THREE.Mesh(tubWaterGeo, tubWaterMat);
  tubWater.position.set(BXC, WATER_Y, BZC);
  add(surround, rim, tub, bowlFloor, tubWater);
  const bathCols = new THREE.InstancedMesh(new THREE.CylinderGeometry(.2, .22, 3, 20), goldMat, 6);
  const bathCaps = new THREE.InstancedMesh(new THREE.CylinderGeometry(.32, .22, .3, 20), goldMat, 12);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU + .26, x = BXC + Math.cos(a) * 2.75, z = BZC + Math.sin(a) * 2.75;
    bathCols.setMatrixAt(i, (new THREE.Matrix4).makeTranslation(x, UY + 1.65, z));
    bathCaps.setMatrixAt(i * 2, (new THREE.Matrix4).makeTranslation(x, UY + 3.3, z));
    bathCaps.setMatrixAt(i * 2 + 1, (new THREE.Matrix4).makeRotationX(Math.PI).setPosition(x, UY + .15, z));
  }
  bathCols.computeBoundingSphere();
  bathCaps.computeBoundingSphere();
  const ringWall = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.1, .45, 64, 1, true), std(10165284, {
    roughness: .6,
    side: THREE.DoubleSide
  }));
  ringWall.position.set(BXC, UY + 3.67, BZC);
  const ringBand = new THREE.Mesh(new THREE.TorusGeometry(3.12, .05, 6, 64), goldMat);
  ringBand.rotation.x = Math.PI / 2;
  ringBand.position.set(BXC, UY + 3.5, BZC);
  const bathDome = new THREE.Mesh(new THREE.SphereGeometry(3.05, 48, 12, 0, TAU, 0, Math.PI / 2), std(15255946, {
    roughness: .4,
    metalness: .4,
    side: THREE.BackSide
  }));
  bathDome.scale.y = .15;
  bathDome.position.set(BXC, UY + 3.6, BZC);
  add(bathCols, bathCaps, ringWall, ringBand, bathDome);
  add(boxes("BathVanity", [ {
    p: V(11, UY + .45, -11.6),
    s: V(6, .9, .7)
  } ], std(16777215, {
    map: tex(redMarbleTex, 2, 1),
    roughness: .15
  })), boxes("BathMirrorFrames", [ 9.4, 12.6 ].map((x => ({
    p: V(x, UY + 2.1, -11.93),
    s: V(1.5, 1.8, .06)
  }))), goldMat), boxes("BathMirrors", [ 9.4, 12.6 ].map((x => ({
    p: V(x, UY + 2.1, -11.88),
    s: V(1.25, 1.55, .02)
  }))), std(14673642, {
    roughness: .02,
    metalness: .9
  })));
  const bWin = new THREE.Mesh(new THREE.PlaneGeometry(8, 3), viewMat);
  bWin.position.set(15.9, UY + 1.9, -5);
  bWin.rotation.y = -Math.PI / 2;
  add(bWin, boxes("BathBlinds", [ {
    p: V(15.86, UY + 3.65, -5),
    s: V(.06, .6, 8.2)
  } ], std(14201920, {
    roughness: .6
  })), boxes("BathMullions", [ -8.5, -6.2, -3.8, -1.5 ].map((z => ({
    p: V(15.84, UY + 1.9, z),
    s: V(.08, 3, .1)
  }))), goldMat));
  suiteAnchors.tub = V(BXC, UY + 1.3, BZC);
  const sHemi = new THREE.HemisphereLight(16773596, 3810328, .9);
  add(sHemi);
  [ [ 0, 2.9, 22, .8, 12 ], [ 0, 7.2, 8.6, 1.2, 16 ], [ MXC, 3.6, MZC, 1, 10 ], [ DXC, 3.4, DZC, 1, 10 ], [ 0, UPC - .6, -5.5, 1, 12 ], [ BXC, UPC - .6, -6, 1, 12 ] ].forEach((([x, y, z, i, r]) => {
    const l = new THREE.PointLight(16766362, i, r, 0);
    l.position.set(x, y, z);
    add(l);
  }));
}