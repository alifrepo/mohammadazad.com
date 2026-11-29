// Interior 3: the Royal Suite (corridor, hall, majlis and TV, dining, bedroom, bathroom and Jacuzzi).
'use strict';

// ================================================================ INTERIOR 3: the Royal Suite
// An interpretation after photographs of the suite (not its floor plan), laid out so the story walks through it in
// straight lines: a corridor (z 14..30) → carved wooden doors at z = 14 → the entrance hall (|x| < 6, z 2..14, two
// storeys, staircase on the right) → the majlis through the left opening (x -16..-6) → the dining room through
// wooden doors on the right (x 6..16) → up the stair to the bedroom (|x| < 6, z -12..2, upper floor at 4.5) → the
// bathroom beside it (x 6..16). All textures are drawn on canvases in code.
const suite = new THREE.Group();
suite.name = 'RoyalSuiteInterior';
const suiteAnim = {};
const suiteAnchors = {};
// the majlis TV: its screen-hole mesh and width (set in INTERIOR 3); the live page is loaded on first entry to the suite
// CUSTOMISE: the page shown on the TV
const TV_URL = 'https://mohammadazad.com/';
const suiteTV = { hole: null, width: 4, page: null };
{
  const UY = 4.5, RH = 4.2, HALL_H = 9, UPC = UY + 4.2;   // upper floor, ground-room ceiling, hall ceiling, upper ceiling
  const add = (...o) => suite.add(...o);
  const flat = (w, d, mat, x, y, z, down = false) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    m.rotation.x = down ? Math.PI / 2 : -Math.PI / 2;
    m.position.set(x, y, z);
    return m;
  };
  const tex = (t, rx, ry) => { const c = t.clone(); c.repeat.set(rx, ry); c.needsUpdate = true; return c; };
  // a wall on the plane x = at (axis 'x') or z = at (axis 'z'), from..to along it and y0..y1 high, with an optional
  // opening [g0, g1, height]; one face per side: matPos faces +axis, matNeg faces -axis (null = no face)
  const partition = (axis, at, from, to, y0, y1, gap, matPos, matNeg) => {
    const rects = gap ? [[from, gap[0], y0, y1], [gap[1], to, y0, y1], [gap[0], gap[1], y0 + gap[2], y1]] : [[from, to, y0, y1]];
    for (const [u0, u1, v0, v1] of rects) {
      if (u1 - u0 < 0.01 || v1 - v0 < 0.01) continue;
      for (const [s, mat] of [[1, matPos], [-1, matNeg]]) {
        if (!mat) continue;
        const m = new THREE.Mesh(new THREE.PlaneGeometry(u1 - u0, v1 - v0), mat);
        const u = (u0 + u1) / 2, v = (v0 + v1) / 2;
        if (axis === 'x') { m.position.set(at + s * 0.06, v, u); m.rotation.y = (s * Math.PI) / 2; }
        else { m.position.set(u, v, at + s * 0.06); m.rotation.y = s > 0 ? 0 : Math.PI; }
        add(m);
      }
    }
  };

  // ---- textures, drawn after the photographs
  const marbleTex = canvasTex(512, 512, (g) => {
    const r = seeded(13);
    g.fillStyle = '#f4f0e8'; g.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 14; k++) {
      g.strokeStyle = `rgba(120,110,100,${0.06 + r() * 0.12})`; g.lineWidth = 1 + r() * 2.5;
      let x = r() * 512, y = -10;
      g.beginPath(); g.moveTo(x, y);
      for (let s = 0; s < 9; s++) { x += (r() - 0.5) * 110; y += 66; g.lineTo(x, y); }
      g.stroke();
    }
    g.strokeStyle = 'rgba(150,140,125,0.4)'; g.lineWidth = 2; g.strokeRect(1, 1, 510, 510);
  });
  // Greek key (meander) band, tileable along its length
  const keyBand = (fg, bg) => canvasTex(512, 64, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    const n = Math.round(w / (h * 0.75)), s = w / n, k = h * 0.62, y0 = (h - k) / 2;
    g.strokeStyle = fg; g.lineWidth = k / 6; g.lineCap = 'square';
    for (let i = 0; i < n; i++) {
      const x0 = i * s;
      g.beginPath();
      g.moveTo(x0, y0 + k); g.lineTo(x0 + s, y0 + k);
      g.moveTo(x0 + s * 0.12, y0 + k); g.lineTo(x0 + s * 0.12, y0); g.lineTo(x0 + s * 0.88, y0);
      g.lineTo(x0 + s * 0.88, y0 + k * 0.72); g.lineTo(x0 + s * 0.45, y0 + k * 0.72); g.lineTo(x0 + s * 0.45, y0 + k * 0.36);
      g.stroke();
    }
    g.fillStyle = fg; g.fillRect(0, 0, w, h * 0.07); g.fillRect(0, h * 0.93, w, h * 0.07);
  });
  // marble compass star for the entrance hall floor
  const compassTex = canvasTex(1024, 1024, (g, S) => {
    const c = S / 2, R = c * 0.98;
    const disc = (r, fill) => { g.beginPath(); g.arc(c, c, r, 0, TAU); g.fillStyle = fill; g.fill(); };
    g.fillStyle = '#f4f0e8'; g.fillRect(0, 0, S, S);
    disc(R, '#1a1714'); disc(R * 0.93, '#f4f0e8'); disc(R * 0.9, '#1a1714'); disc(R * 0.885, '#efe9de');
    g.strokeStyle = '#f4f0e8'; g.lineWidth = 6;
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * TAU;
      g.beginPath(); g.moveTo(c + Math.cos(a) * R * 0.94, c + Math.sin(a) * R * 0.94); g.lineTo(c + Math.cos(a) * R * 0.975, c + Math.sin(a) * R * 0.975); g.stroke();
    }
    const point = (a, len, wd, light, dark) => {
      const P = (aa, rr) => [c + Math.cos(aa) * rr, c + Math.sin(aa) * rr];
      g.beginPath(); g.moveTo(c, c); g.lineTo(...P(a - wd, R * 0.14)); g.lineTo(...P(a, len)); g.closePath(); g.fillStyle = dark; g.fill();
      g.beginPath(); g.moveTo(c, c); g.lineTo(...P(a + wd, R * 0.14)); g.lineTo(...P(a, len)); g.closePath(); g.fillStyle = light; g.fill();
    };
    for (let i = 0; i < 8; i++) point((i / 8) * TAU + TAU / 16, R * 0.5, 0.32, '#c9c6cf', '#7d7a86');
    for (let i = 0; i < 4; i++) point((i / 4) * TAU + TAU / 8, R * 0.66, 0.36, '#f0ece4', '#5c5a66');
    for (let i = 0; i < 4; i++) point((i / 4) * TAU, R * 0.86, 0.4, '#e2c068', '#a8842e');
    disc(R * 0.06, '#c9a23a');
  });
  // carved wooden door leaf: grain, raised panels, Greek key inlays, a gold boss
  const doorTex = canvasTex(256, 512, (g, w, h) => {
    const r = seeded(17);
    g.fillStyle = '#8a4a22'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      g.strokeStyle = `rgba(${r() < 0.5 ? '60,25,8' : '170,100,50'},${0.15 + r() * 0.2})`; g.lineWidth = 1 + r() * 2;
      const x = r() * w;
      g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + (r() - 0.5) * 40, h * 0.3, x + (r() - 0.5) * 40, h * 0.7, x + (r() - 0.5) * 30, h); g.stroke();
    }
    const panel = (x, y, pw, ph) => { g.strokeStyle = 'rgba(255,210,150,0.55)'; g.lineWidth = 4; g.strokeRect(x, y, pw, ph); g.strokeStyle = 'rgba(40,15,5,0.6)'; g.strokeRect(x + 6, y + 6, pw - 12, ph - 12); };
    panel(22, 22, w - 44, 90); panel(22, 130, w - 44, 250); panel(22, 400, w - 44, 90); panel(64, 190, w - 128, 130);
    g.strokeStyle = '#3a1a08'; g.lineWidth = 4;
    for (const y of [52, 430]) for (let x = 40; x < w - 50; x += 30) { g.beginPath(); g.moveTo(x, y + 14); g.lineTo(x, y); g.lineTo(x + 22, y); g.lineTo(x + 22, y + 10); g.lineTo(x + 10, y + 10); g.stroke(); }
    g.fillStyle = '#d9b44a'; g.beginPath(); g.arc(w * 0.5, 255, 7, 0, TAU); g.fill();
  });
  // gold circles round the front door
  const circlesTex = canvasTex(256, 256, (g, w) => {
    g.fillStyle = '#9a7a32'; g.fillRect(0, 0, w, w);
    for (let y = 0; y <= w; y += 64) for (let x = -64; x <= w + 64; x += 64) {
      const cx = x + ((y / 64) % 2 ? 32 : 0);
      [[30, '#e6c76a'], [22, '#6e5420'], [14, '#d9b44a'], [6, '#2b2210']].forEach(([rr, col]) => { g.beginPath(); g.arc(cx, y, rr, 0, TAU); g.fillStyle = col; g.fill(); });
    }
  });
  // red silk with gold stripes (bedroom walls)
  const silkTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#a3122a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#8c0f22';
    for (let x = 0; x < w; x += 64) g.fillRect(x + 36, 0, 22, h);
    g.fillStyle = '#d8a440';
    for (let x = 0; x < w; x += 64) {
      g.fillRect(x + 6, 0, 4, h); g.fillRect(x + 22, 0, 4, h);
      for (let y = 8; y < h; y += 32) { g.beginPath(); g.moveTo(x + 16, y); g.lineTo(x + 21, y + 8); g.lineTo(x + 16, y + 16); g.lineTo(x + 11, y + 8); g.fill(); }
    }
  });
  // pleated fabric for tented ceilings (stripes run round a cone, so they read as pleats)
  const pleatTex = (a, b) => canvasTex(256, 64, (g, w, h) => {
    for (let x = 0; x < w; x += 32) { const gr = g.createLinearGradient(x, 0, x + 32, 0); gr.addColorStop(0, a); gr.addColorStop(0.5, b); gr.addColorStop(1, a); g.fillStyle = gr; g.fillRect(x, 0, 32, h); }
  });
  // striped sofa fabric in red, orange, yellow and cream
  const sofaTex = canvasTex(256, 256, (g, w, h) => {
    const bands = [['#c0262c', 30], ['#f2c64a', 14], ['#e8892a', 20], ['#c0262c', 10], ['#f3e2b0', 12], ['#9c1a22', 24], ['#f2c64a', 8], ['#e8892a', 18]];
    let x = 0, i = 0;
    while (x < w) { const [c, bw] = bands[i++ % bands.length]; g.fillStyle = c; g.fillRect(x, 0, bw, h); x += bw; }
  });
  // red majlis carpet with gold medallions
  const rugTex = canvasTex(256, 256, (g, w) => {
    g.fillStyle = '#a3141f'; g.fillRect(0, 0, w, w);
    for (let y = 0; y <= w; y += 64) for (let x = -64; x <= w + 64; x += 64) {
      const cx = x + ((y / 64) % 2 ? 32 : 0);
      g.strokeStyle = '#5a0a10'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 24, y); g.lineTo(cx + 24, y); g.moveTo(cx, y - 24); g.lineTo(cx, y + 24); g.stroke();
      g.strokeStyle = '#f0c75a'; g.lineWidth = 4; g.beginPath(); g.arc(cx, y, 16, 0, TAU); g.stroke();
      g.fillStyle = '#f6e7c1'; g.beginPath(); g.arc(cx, y, 6, 0, TAU); g.fill();
    }
  });
  // round dining carpet: deep red border with black and cream teeth, a golden field with red and dark curls
  const roundRugTex = canvasTex(1024, 1024, (g, S) => {
    const c = S / 2, R = c * 0.98, P = (aa, rr) => [c + Math.cos(aa) * rr, c + Math.sin(aa) * rr];
    g.fillStyle = '#e7c13a'; g.fillRect(0, 0, S, S);
    g.beginPath(); g.arc(c, c, R, 0, TAU); g.fillStyle = '#8e1420'; g.fill();
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * TAU;
      g.beginPath(); g.moveTo(...P(a, R * 0.8)); g.lineTo(...P(a + TAU / 96, R * 0.95)); g.lineTo(...P(a + TAU / 48, R * 0.8)); g.closePath();
      g.fillStyle = i % 2 ? '#f6f1e6' : '#1a1410'; g.fill();
    }
    g.beginPath(); g.arc(c, c, R * 0.78, 0, TAU); g.fillStyle = '#f0cf4a'; g.fill();
    const r = seeded(19);
    for (let i = 0; i < 60; i++) {
      const a = r() * TAU, rr = r() * R * 0.7, x = c + Math.cos(a) * rr, y = c + Math.sin(a) * rr;
      g.beginPath();
      for (let t = 0; t <= 2.4 * Math.PI; t += 0.25) { const q = 2 + t * 4; g.lineTo(x + Math.cos(t + a) * q, y + Math.sin(t + a) * q); }
      g.strokeStyle = r() < 0.5 ? '#b3202a' : '#2a1a10'; g.lineWidth = 5; g.stroke();
    }
    for (let i = 0; i < 40; i++) { const a = r() * TAU, rr = r() * R * 0.7; g.beginPath(); g.ellipse(c + Math.cos(a) * rr, c + Math.sin(a) * rr, 14, 6, a, 0, TAU); g.fillStyle = '#4a7a2a'; g.fill(); }
  });
  const bedTex = canvasTex(256, 256, (g, w) => {
    g.fillStyle = '#a3122a'; g.fillRect(0, 0, w, w);
    g.fillStyle = '#e2b84a';
    for (let y = 16; y < w; y += 32) for (let x = (y / 32) % 2 ? 32 : 16; x < w; x += 32) { g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); }
  });
  const redMarbleTex = canvasTex(512, 512, (g) => {
    const r = seeded(23);
    g.fillStyle = '#5a1414'; g.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 24; k++) {
      g.strokeStyle = r() < 0.6 ? `rgba(220,170,150,${0.15 + r() * 0.25})` : `rgba(255,255,255,${0.1 + r() * 0.2})`; g.lineWidth = 1 + r() * 3;
      let x = r() * 512, y = r() * 512;
      g.beginPath(); g.moveTo(x, y);
      for (let s = 0; s < 6; s++) { x += (r() - 0.5) * 160; y += (r() - 0.5) * 160; g.lineTo(x, y); }
      g.stroke();
    }
  });
  // deep red carpet with small gold stars (bedroom)
  const starRugTex = canvasTex(256, 256, (g, w) => {
    g.fillStyle = '#6e0d18'; g.fillRect(0, 0, w, w);
    g.fillStyle = '#d9a94a';
    for (let y = 32; y < w; y += 64) for (let x = (y / 64) % 2 ? 0 : 32; x <= w; x += 64) {
      g.beginPath();
      for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, rr = i % 2 ? 4 : 10; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
      g.fill();
    }
  });
  // bathroom floor: a black band with a gold Greek key running round it
  const keyRingTex = canvasTex(1024, 1024, (g, S) => {
    const c = S / 2, R = c * 0.98;
    g.fillStyle = '#efe7dc'; g.fillRect(0, 0, S, S);
    g.beginPath(); g.arc(c, c, R, 0, TAU); g.fillStyle = '#16130f'; g.fill();
    g.beginPath(); g.arc(c, c, R * 0.8, 0, TAU); g.fillStyle = '#d9b44a'; g.fill();
    g.beginPath(); g.arc(c, c, R * 0.78, 0, TAU); g.fillStyle = '#efe7dc'; g.fill();
    g.strokeStyle = '#d9b44a'; g.lineWidth = 7; g.lineCap = 'square';
    const n = 40, r0 = R * 0.83, r1 = R * 0.95, s = (TAU * R * 0.89) / n;
    const P = (u, v) => [r0 + v * (r1 - r0), (u - 0.5) * s];   // in a frame rotated to the unit: x outwards, y along the ring
    for (let i = 0; i < n; i++) {
      g.save(); g.translate(c, c); g.rotate((i / n) * TAU);
      g.beginPath();
      g.moveTo(...P(0, 0)); g.lineTo(...P(1, 0));
      g.moveTo(...P(0.12, 0)); g.lineTo(...P(0.12, 1)); g.lineTo(...P(0.88, 1)); g.lineTo(...P(0.88, 0.28)); g.lineTo(...P(0.45, 0.28)); g.lineTo(...P(0.45, 0.64));
      g.stroke();
      g.restore();
    }
  });

  // ---- materials: the whole suite keeps to red, gold and brown (silk, gilding, polished wood, red marble)
  const hallWall = std(0xffffff, { map: tex(silkTex, 6, 4), roughness: 0.6 });
  const cream = std(0xe8cf9a, { roughness: 0.5 });   // warm gold-cream ceilings
  const corridorWall = std(0xffffff, { map: tex(silkTex, 8, 1.6), roughness: 0.6 });
  const redSilk = std(0x9b1c24, { roughness: 0.7 });
  const dinWall = std(0xd6ab52, { roughness: 0.45, metalness: 0.15 });
  const silkWall = std(0xffffff, { map: tex(silkTex, 7, 2), roughness: 0.6 });
  const bathWall = std(0xffffff, { map: tex(redMarbleTex, 3, 1), roughness: 0.18 });
  const wood = std(0x6e3517, { roughness: 0.35 });
  const lacquer = std(0x0c0b0b, { roughness: 0.15, metalness: 0.2 });
  const whiteMarble = std(0xead7b4, { roughness: 0.25 });   // warm cream marble
  const redMarbleCol = std(0xffffff, { map: tex(redMarbleTex, 1, 2), roughness: 0.15 });
  const carved = std(0xffffff, { map: doorTex, roughness: 0.35 });   // carved wood panels (door leaves, headboard)
  const crystalMat = new THREE.MeshBasicMaterial({ color: 0xfff1cf });
  // a window onto the Gulf from the 25th floor. In Cyber mode (cyberOn) it shows the Cyber outside instead of
  // daylight: a deep sea blue sky and water, dim cyan particles rising and falling in waves on the sea (as the Cyber
  // ocean outside, js/cyber.js) and a faint cyan horizon
  const viewMat = new THREE.ShaderMaterial({
    uniforms: { time: shared.time, cyberOn: shared.cyberOn },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float time, cyberOn; varying vec2 vUv;
      void main(){
        float hz = 0.36;
        vec3 sky = mix(vec3(0.93, 0.95, 0.96), vec3(0.42, 0.68, 0.88), smoothstep(hz, 1.0, vUv.y));
        vec3 sea = mix(vec3(0.05, 0.36, 0.47), vec3(0.24, 0.6, 0.68), smoothstep(0.0, hz, vUv.y));
        float glint = pow(max(0.0, sin(vUv.x * 160.0 + time * 1.5) * sin(vUv.y * 90.0 - time)), 12.0) * smoothstep(0.1, hz, vUv.y);
        vec3 col = vUv.y > hz ? sky : sea + glint * 0.6;
        col = mix(col, vec3(0.95), (1.0 - smoothstep(0.0, 0.03, abs(vUv.y - hz))) * 0.5);
        if (cyberOn > 0.5) {
          // colours below are sRGB (as written in CSS), turned linear with pow 2.2 since the output step converts back
          vec3 cSky = pow(mix(vec3(0.05, 0.16, 0.26), vec3(0.02, 0.07, 0.13), smoothstep(hz, 1.0, vUv.y)), vec3(2.2));
          // particles on the sea: rows packed closer towards the horizon, each dot brighter on a passing wave crest
          float depth = 1.0 / max(hz - vUv.y + 0.02, 0.02);
          vec2 cell = vec2(vUv.x * 60.0 * (0.4 + 0.02 * depth), depth * 2.2);
          vec2 id = floor(cell), f = fract(cell) - 0.5;
          float h = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5453);
          float crest = smoothstep(0.3, 1.0, sin(id.y * 0.35 + id.x * 0.05 - time * 1.2));
          float pt = (1.0 - smoothstep(0.1, 0.3, length(f))) * step(0.55, h) * (0.15 + 0.85 * crest);
          vec3 cSea = pow(mix(vec3(0.02, 0.07, 0.12), vec3(0.04, 0.15, 0.25), smoothstep(0.0, hz, vUv.y)), vec3(2.2)) + vec3(0.25, 0.84, 1.0) * pt * 0.3;
          col = vUv.y > hz ? cSky : cSea;
          col += vec3(0.25, 0.84, 1.0) * (1.0 - smoothstep(0.0, 0.012, abs(vUv.y - hz))) * 0.25;
        }
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  // a painted golden sky for the dining room dome (kept to the suite's red and gold)
  const skyDomeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vP;
      void main(){
        vec3 d = normalize(vP);
        vec2 p = d.xz * 3.0;
        float n = sin(p.x * 2.1 + sin(p.y * 1.7)) * sin(p.y * 2.4 + sin(p.x * 1.3)) + 0.5 * sin(p.x * 4.7 - p.y * 3.9);
        vec3 sky = mix(vec3(0.78, 0.5, 0.2), vec3(0.95, 0.8, 0.52), 1.0 - d.y);
        vec3 col = mix(sky, vec3(1.0, 0.93, 0.78), smoothstep(0.2, 0.9, n) * 0.85);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });

  // ---- small builders
  const chandelier = (x, y, z, scale, seed) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 6), goldMat);
    rod.position.y = 1.3;
    g.add(rod);
    const drops = [], candles = [], cr = seeded(seed);
    [[0.95, 0, 18], [0.65, 0.45, 12], [0.35, 0.85, 8]].forEach(([r, h, n]) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.035, 6, 32), goldMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = h;
      g.add(ring);
      for (let i = 0; i < n; i++) { const a = (i / n) * TAU; drops.push(V(Math.cos(a) * r, h - 0.15 - cr() * 0.25, Math.sin(a) * r)); candles.push(V(Math.cos(a) * r, h + 0.12, Math.sin(a) * r)); }
    });
    for (let i = 0; i < 26; i++) drops.push(V((cr() - 0.5) * 0.5, -0.35 - cr() * 0.6, (cr() - 0.5) * 0.5));
    const dIM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 8, 6), crystalMat, drops.length);
    drops.forEach((p, i) => dIM.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p.x, p.y, p.z)));
    const cIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.025, 0.025, 0.2, 6), crystalMat, candles.length);
    candles.forEach((p, i) => cIM.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p.x, p.y, p.z)));
    dIM.computeBoundingSphere(); cIM.computeBoundingSphere();
    g.add(dIM, cIM);
    return g;
  };
  // barley-twist column (the majlis cabinet)
  const twisted = (r, h) => {
    const g = new THREE.CylinderGeometry(r, r, h, 20, 40);
    const P = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i);
      const rr = Math.hypot(v.x, v.z);
      if (rr < 1e-4) continue;
      const a = Math.atan2(v.x, v.z), k = rr * (1 + 0.16 * Math.sin(4 * a + v.y * 5));
      P.setXYZ(i, Math.sin(a) * k, v.y, Math.cos(a) * k);
    }
    g.computeVertexNormals();
    return g;
  };
  // sofa: seat, back and arms, 1 m long (scaled along x), front facing +z; keeps the boxes' UVs for the stripes
  const sofaGeo = mergeGeometries([[1, 0.5, 0.95, 0, 0.45, 0], [1, 0.8, 0.25, 0, 0.95, -0.36]]
    .map(([a, b, c, x, y, z]) => new THREE.BoxGeometry(a, b, c).translate(x, y, z)));
  const armGeo = new THREE.BoxGeometry(0.25, 0.62, 0.95).translate(0, 0.6, 0);
  const sofa = (x, z, len, ry, mat) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    const body = new THREE.Mesh(sofaGeo, mat);
    body.scale.x = len;
    const armL = new THREE.Mesh(armGeo, mat), armR = new THREE.Mesh(armGeo, mat);
    armL.position.x = -len / 2; armR.position.x = len / 2;
    const n = Math.round(len / 0.8);
    const cushions = boxes('SuiteCushions', Array.from({ length: n }, (_, i) => ({
      p: V(-len / 2 + (i + 0.5) * (len / n), 0.95, -0.15), s: V(0.5, 0.45, 0.14), rz: 0.15, c: [0x9c1a22, 0x1a1410, 0xd9a440][i % 3],
    })), std(0xffffff, { roughness: 0.8 }), true);
    g.add(body, armL, armR, cushions);
    return g;
  };
  // wooden double doors in a frame: leaves hinged at ±hw (along local x), swung open to -z by `open` radians
  // (one number for both, or [left, right] for the leaves at -hw and +hw)
  const doubleDoor = (x, y, z, ry, hw, h, open) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    const faceMat = std(0xffffff, { map: doorTex, roughness: 0.35 });
    const leaves = [];
    for (const sz of [-1, 1]) {
      const leaf = new THREE.Group();
      leaf.position.set(sz * hw, 0, 0);
      leaf.rotation.y = -sz * (Array.isArray(open) ? open[sz > 0 ? 1 : 0] : open);
      leaves.push([leaf, leaf.rotation.y]);
      // each leaf fills its half from the hinge to 1.5 cm short of the centre; the right leaf carries a wooden
      // astragal (the strip over the meeting edges), so no light shows between the leaves when they are shut
      const lw = hw - 0.015;
      const panel = new THREE.Mesh(new THREE.BoxGeometry(lw, h - 0.01, 0.07), [wood, wood, wood, wood, faceMat, faceMat]);
      panel.position.set(-sz * (lw / 2), h / 2, 0);
      leaf.add(panel);
      if (sz > 0) {
        const astragal = new THREE.Mesh(new THREE.BoxGeometry(0.09, h - 0.01, 0.03), wood);
        astragal.position.set(-hw, h / 2, 0.05);
        leaf.add(astragal);
      }
      g.add(leaf);
    }
    g.add(boxes('SuiteDoorFrame', [
      { p: V(-hw - 0.12, h / 2 + 0.06, 0), s: V(0.24, h + 0.12, 0.5) }, { p: V(hw + 0.12, h / 2 + 0.06, 0), s: V(0.24, h + 0.12, 0.5) },
      { p: V(0, h + 0.12, 0), s: V(2 * hw + 0.48, 0.24, 0.5) },
    ], wood));
    g.userData.setOpen = (f) => leaves.forEach(([leaf, a]) => { leaf.rotation.y = a * f; });   // 0 shut … 1 open
    return g;
  };

  // ================= the corridor outside the suite: red and gold silk over brown wood panelling with a gold dado rail,
  // a red carpet with gold medallions, and the door in a surround of gold circles
  const CZ0 = 14, CZ1 = 30, CW = 2.6, CH = 3.6, DOORW = 1.6, DOORH = 3.4;
  add(flat(2 * CW, CZ1 - CZ0, std(0xffffff, { map: tex(rugTex, 2, 6), roughness: 0.95 }), 0, 0.005, (CZ0 + CZ1) / 2), flat(2 * CW, CZ1 - CZ0, cream, 0, CH, (CZ0 + CZ1) / 2, true));
  add(flat(2 * DOORW, 0.5, std(0xffffff, { map: tex(keyBand('#16130f', '#f2ede2'), 3, 1), roughness: 0.3 }), 0, 0.012, CZ0 + 0.3));
  partition('x', -CW, CZ0, CZ1, 0, CH, null, corridorWall, null);
  partition('x', CW, CZ0, CZ1, 0, CH, null, null, corridorWall);
  partition('z', CZ1, -CW, CW, 0, CH, null, null, corridorWall);
  partition('z', CZ0, -CW, CW, 0, CH, [-DOORW, DOORW, DOORH], std(0xffffff, { map: tex(circlesTex, 1, 3.6), roughness: 0.3, metalness: 0.45 }), null);
  // the wall faces sit 0.06 in from ±CW, so the panelling and rails stand clear of them (a box face on the same
  // plane as a wall flickers)
  const dado = [], panelling = [], downlights = [];
  for (const s of [-1, 1]) {
    panelling.push({ p: V(s * (CW - 0.12), 0.5, (CZ0 + CZ1) / 2), s: V(0.1, 1.0, CZ1 - CZ0) });
    dado.push({ p: V(s * (CW - 0.15), 1.03, (CZ0 + CZ1) / 2), s: V(0.1, 0.08, CZ1 - CZ0) }, { p: V(s * (CW - 0.12), CH - 0.15, (CZ0 + CZ1) / 2), s: V(0.08, 0.12, CZ1 - CZ0) });
  }
  for (let z = CZ0 + 3; z < CZ1; z += 4) downlights.push({ p: V(0, CH - 0.01, z), s: V(0.35, 0.02, 0.35) });
  add(boxes('CorridorPanelling', panelling, wood), boxes('CorridorDado', dado, goldMat), boxes('CorridorLights', downlights, crystalMat));
  // the suite's carved double doors: shut at the "suiteDoor" stop, they swing back into the hall as you scroll on
  // (see swingDoors in the loop)
  const frontDoors = doubleDoor(0, 0, CZ0, 0, DOORW, DOORH, 1.62);
  add(frontDoors);
  swingDoors.push({ stop: 'suiteDoor', door: frontDoors, f: 0 });

  // ================= the entrance hall: two storeys of red and gold silk above brown wood panelling, warm marble with
  // a compass star, a golden coffered ceiling and a crystal chandelier, a sweeping staircase on the right, the
  // bedroom gallery over a wooden back wall, and the private lift
  add(flat(12, 12, std(0xf2dcae, { map: tex(marbleTex, 5, 5), roughness: 0.12 }), 0, 0.003, 8));
  const compass = new THREE.Mesh(new THREE.CircleGeometry(2.6, 64), std(0xffffff, { map: compassTex, roughness: 0.15 }));
  compass.rotation.x = -Math.PI / 2;
  compass.position.set(0, 0.01, 8.6);
  add(compass, flat(12, 12, std(0xe8cf9a, { roughness: 0.5 }), 0, HALL_H, 8, true));
  partition('z', CZ0, -6, 6, 0, HALL_H, [-DOORW, DOORW, DOORH], null, hallWall);
  partition('x', -6, 2, 14, 0, HALL_H, [4.5, 13.2, 3.3], hallWall, null);
  partition('x', 6, 2, 14, 0, HALL_H, [10.4, 13.6, 3.3], null, hallWall);
  partition('z', 2, -6, 6, 0, UY, null, wood, null);
  // brown wood wainscot 1.2 m high with a gold rail, round the hall's walls (not across the openings)
  const wains = [], rails = [];
  for (const [z0w, z1w] of [[2, 4.5], [13.2, 14]]) { wains.push({ p: V(-5.9, 0.6, (z0w + z1w) / 2), s: V(0.1, 1.2, z1w - z0w) }); rails.push({ p: V(-5.86, 1.24, (z0w + z1w) / 2), s: V(0.08, 0.08, z1w - z0w) }); }
  for (const [z0w, z1w] of [[2, 10.4], [13.6, 14]]) { wains.push({ p: V(5.9, 0.6, (z0w + z1w) / 2), s: V(0.1, 1.2, z1w - z0w) }); rails.push({ p: V(5.86, 1.24, (z0w + z1w) / 2), s: V(0.08, 0.08, z1w - z0w) }); }
  for (const [x0w, x1w] of [[-6, -DOORW], [DOORW, 6]]) { wains.push({ p: V((x0w + x1w) / 2, 0.6, 13.9), s: V(x1w - x0w, 1.2, 0.1) }); rails.push({ p: V((x0w + x1w) / 2, 1.24, 13.86), s: V(x1w - x0w, 0.08, 0.08) }); }
  add(boxes('HallWainscot', wains, wood), boxes('HallWainscotRail', rails, goldMat));
  // golden coffers on the ceiling round the chandelier
  const coffers = [];
  for (const c of [-4, 0, 4]) coffers.push({ p: V(c, HALL_H - 0.06, 8), s: V(0.16, 0.12, 12) }, { p: V(0, HALL_H - 0.06, 8 + c), s: V(12, 0.12, 0.16) });
  const ceilRing = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.08, 8, 64), goldMat);
  ceilRing.rotation.x = Math.PI / 2;
  ceilRing.position.set(0, HALL_H - 0.05, 8.6);
  add(ceilRing, boxes('HallCoffers', coffers, goldMat), chandelier(0, 6.2, 8.6, 1.3, 31));
  // gold studs along the gallery fascia and round the openings, as in the photographs
  const studs = [];
  for (let x = -5.7; x <= 5.7; x += 0.6) studs.push({ p: V(x, UY - 0.2, 2.1), s: V(0.07, 0.07, 0.04) });
  for (let z = 2.4; z <= 13.6; z += 0.6) { studs.push({ p: V(-5.92, HALL_H - 0.5, z), s: V(0.04, 0.07, 0.07) }, { p: V(5.92, HALL_H - 0.5, z), s: V(0.04, 0.07, 0.07) }); }
  add(boxes('HallStuds', studs, goldMat), boxes('HallBands', [
    { p: V(0, UY - 0.05, 2.08), s: V(12, 0.1, 0.06) }, { p: V(-5.95, HALL_H - 0.3, 8), s: V(0.06, 0.1, 12) }, { p: V(5.95, HALL_H - 0.3, 8), s: V(0.06, 0.1, 12) },
  ], goldMat));
  // the private lift on the back wall, in the hotel's lift style: patterned gold and black doors in a wall of gold
  // bands (see liftBank in INTERIOR helpers), between red marble pillars; it sits right of centre so the "royal" shot
  // shows it beside the text card
  const lift = liftBank(1, 1.4, 2.6, 3.4, redMarbleCol);
  lift.position.set(1.0, 0, 2.1);
  add(lift);
  suiteAnchors.lift = V(1.0, 2.0, 2.5);
  // red marble columns with gold capitals either side of the openings
  const colGeo = new THREE.CylinderGeometry(0.22, 0.25, 3.3, 20);
  const cols = [[-5.6, 4.1], [-5.6, 13.5], [5.6, 10.0], [5.6, 13.9]];
  const hallCols = new THREE.InstancedMesh(colGeo, redMarbleCol, cols.length), caps = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.34, 0.24, 0.3, 20), goldMat, cols.length);
  cols.forEach(([x, z], i) => { hallCols.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 1.65, z)); caps.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 3.42, z)); });
  hallCols.computeBoundingSphere(); caps.computeBoundingSphere();
  add(hallCols, caps);

  // the staircase: 16 cream marble treads curving up the right-hand side from z = 10 to the gallery at z = 2.4, a
  // red runner with gold borders, gold balusters, a wooden handrail on the open side and a wooden stringer
  // CUSTOMISE: the curve is xc(t) (centre line across the stair) — keep it in step with the walk to the bedroom
  const ST = 16, SZ0 = 10, SZ1 = 2.4, SW = 2.6;
  const xc = (t) => 4.6 - 0.8 * Math.sin(Math.PI * t);
  const treads = [], runner = [], borders = [], balusters = [], railPts = [], wallRail = [];
  for (let k = 0; k < ST; k++) {
    const t = (k + 0.5) / ST, z = SZ0 - (SZ0 - SZ1) * t, top = ((k + 1) * UY) / ST, d = (SZ0 - SZ1) / ST + 0.04, x = xc(t);
    treads.push({ p: V(x, top - 0.15, z), s: V(SW, 0.3, d) });
    runner.push({ p: V(x, top + 0.01, z), s: V(1.7, 0.02, d) });
    borders.push({ p: V(x - 0.9, top + 0.012, z), s: V(0.1, 0.02, d) }, { p: V(x + 0.9, top + 0.012, z), s: V(0.1, 0.02, d) });
    balusters.push({ p: V(x - SW / 2 + 0.08, top + 0.5, z), s: V(0.05, 1.0, 0.05) });
    railPts.push(V(x - SW / 2 + 0.08, top + 1.02, z));
    wallRail.push(V(x + SW / 2 - 0.08, top + 0.9, z));
  }
  add(boxes('StairTreads', treads, whiteMarble), boxes('StairRunner', runner, std(0x8e1420, { roughness: 0.95 })), boxes('StairRunnerBorders', borders, goldMat), boxes('StairBalusters', balusters, goldMat));
  const railWood = std(0x7a3e18, { roughness: 0.3 });
  add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 64, 0.05, 8), railWood), new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wallRail), 64, 0.04, 8), railWood));
  // wooden stringer under the open side, so the flight reads as one sweep
  add(new THREE.Mesh(surface(ST, 1, (v, u, p) => { const t = v, top = t * UY; p.set(xc(t) - SW / 2, top - 0.3 - u * 0.5, SZ0 - (SZ0 - SZ1) * t); }), std(0x6e3517, { roughness: 0.35, side: THREE.DoubleSide })));
  // the gallery: a balustrade along the bedroom's open edge, from the left wall to where the stair arrives
  const gal = [];
  for (let x = -5.9; x < 2.9; x += 0.3) gal.push({ p: V(x, UY + 0.5, 2.05), s: V(0.05, 1.0, 0.05) });
  add(boxes('GalleryBalusters', gal, goldMat), boxes('GalleryRail', [{ p: V(-1.5, UY + 1.04, 2.05), s: V(8.8, 0.09, 0.12) }], railWood));

  // ================= the majlis: red silk walls, a tented ceiling of gathered red silk, striped sofas facing across
  // gilded tables with black glass tops, a red carpet, and a cabinet between barley-twist gold columns
  const MX0 = -16, MX1 = -6, MXC = -11, MZC = 8;
  add(flat(10, 12, std(0xffffff, { map: tex(rugTex, 4, 5), roughness: 0.95 }), MXC, 0.004, MZC));
  partition('x', -6, 2, 14, 0, RH, [4.5, 13.2, 3.3], null, redSilk);
  partition('x', MX0, 2, 14, 0, RH, null, redSilk, null);
  partition('z', 2, MX0, MX1, 0, RH, null, redSilk, null);
  partition('z', 14, MX0, MX1, 0, RH, null, null, redSilk);
  // ceiling with an octagonal opening for the tent
  const TR8 = 4.2;
  const mCeil = new THREE.Shape();
  mCeil.moveTo(MX0, -2); mCeil.lineTo(MX1, -2); mCeil.lineTo(MX1, -14); mCeil.lineTo(MX0, -14); mCeil.closePath();   // (x, -z)
  const oct = new THREE.Path();
  for (let k = 0; k <= 8; k++) { const a = (k / 8) * TAU, px = MXC + Math.sin(a) * TR8, pz = MZC + Math.cos(a) * TR8; if (k) oct.lineTo(px, -pz); else oct.moveTo(px, -pz); }
  mCeil.holes.push(oct);
  const mCeilGeo = new THREE.ShapeGeometry(mCeil);
  mCeilGeo.rotateX(-Math.PI / 2);
  mCeilGeo.translate(0, RH, 0);
  const tent = new THREE.Mesh(new THREE.ConeGeometry(TR8, 1.6, 8, 1, true), std(0xffffff, { map: tex(pleatTex('#7d101b', '#c42634'), 8, 1), roughness: 0.8, side: THREE.DoubleSide }));
  tent.position.set(MXC, RH + 0.8, MZC);
  add(new THREE.Mesh(mCeilGeo, std(0xe8cf9a, { roughness: 0.5, side: THREE.DoubleSide })), tent);
  const octRim = [];
  for (let k = 0; k < 8; k++) {
    const a0 = (k / 8) * TAU, a1 = ((k + 1) / 8) * TAU;
    const A = V(MXC + Math.sin(a0) * TR8, RH - 0.06, MZC + Math.cos(a0) * TR8), B = V(MXC + Math.sin(a1) * TR8, RH - 0.06, MZC + Math.cos(a1) * TR8);
    octRim.push({ p: A.clone().add(B).multiplyScalar(0.5), s: V(A.distanceTo(B) + 0.12, 0.14, 0.18), ry: Math.atan2(-(B.z - A.z), B.x - A.x) });
  }
  octRim.push({ p: V(MXC, RH - 0.08, 2.08), s: V(10, 0.16, 0.08) }, { p: V(MX0 + 0.08, RH - 0.08, MZC), s: V(0.08, 0.16, 12) });
  add(boxes('MajlisCornice', octRim, goldMat));
  const stripes = std(0xffffff, { map: sofaTex, roughness: 0.75 });
  add(sofa(MXC, 2.85, 4.6, 0, stripes), sofa(MXC, 12.95, 4.6, Math.PI, stripes));
  // gilded tables with black glass tops
  add(boxes('MajlisTableTops', [{ p: V(MXC - 1.1, 0.5, MZC), s: V(1.9, 0.06, 1.3) }, { p: V(MXC + 1.1, 0.5, MZC), s: V(1.9, 0.06, 1.3) }], std(0x0a0a0c, { roughness: 0.05, metalness: 0.3 })),
    boxes('MajlisTableFrames', [-1.1, 1.1].flatMap((dx) => [[-0.85, -0.55], [0.85, -0.55], [-0.85, 0.55], [0.85, 0.55]].map(([fx, fz]) => ({ p: V(MXC + dx + fx, 0.24, MZC + fz), s: V(0.12, 0.48, 0.12) }))), goldMat));
  // a large TV on the left wall over a low wooden console, between twisted gold columns under a wooden header (the
  // suite also has its own cinema). The screen shows a live web page (TV_URL): the screen is a "hole" mesh that
  // writes transparent pixels, and the page sits behind the canvas in the CSS 3D layer (see cssRenderer).
  // CUSTOMISE: TV_URL, TV_W (screen width in metres; 16:9)
  const TV_W = 4.0, TV_H = (TV_W * 9) / 16, TV_Y = 2.35;
  add(boxes('MajlisCabinet', [{ p: V(MX0 + 0.42, 0.45, MZC), s: V(0.7, 0.9, 4.6) }, { p: V(MX0 + 0.3, 3.9, MZC), s: V(0.5, 0.22, 5.8) }], wood),
    boxes('MajlisTVBezel', [{ p: V(MX0 + 0.12, TV_Y, MZC), s: V(0.08, TV_H + 0.2, TV_W + 0.2) }], std(0x0b0b0d, { roughness: 0.2, metalness: 0.4 })));
  const tvHole = new THREE.Mesh(new THREE.PlaneGeometry(TV_W, TV_H), new THREE.MeshBasicMaterial({ color: 0x000000, opacity: 0, blending: THREE.NoBlending }));
  tvHole.name = 'MajlisTVScreen';
  tvHole.position.set(MX0 + 0.17, TV_Y, MZC);
  tvHole.rotation.y = Math.PI / 2;
  suiteTV.hole = tvHole;
  suiteTV.width = TV_W;
  const twist = new THREE.InstancedMesh(twisted(0.13, 3.7), goldMat, 4);
  [MZC - 2.45, MZC - 2.75, MZC + 2.45, MZC + 2.75].forEach((z, i) => twist.setMatrixAt(i, new THREE.Matrix4().makeTranslation(MX0 + 0.45, 1.85, z)));
  twist.computeBoundingSphere();
  add(tvHole, twist);
  // window on the back wall: the Gulf, a striped Roman blind and red curtains on a gold rod
  const mWin = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.2), viewMat);
  mWin.position.set(MXC, 2.05, 2.1);
  add(mWin, boxes('MajlisCurtains', [{ p: V(MXC - 2.45, 1.75, 2.2), s: V(0.7, 3.4, 0.12) }, { p: V(MXC + 2.45, 1.75, 2.2), s: V(0.7, 3.4, 0.12) }], std(0xa3141f, { roughness: 0.8 })),
    boxes('MajlisBlind', [{ p: V(MXC, 3.35, 2.16), s: V(4.3, 0.55, 0.06) }], stripes), boxes('MajlisRod', [{ p: V(MXC, 3.75, 2.25), s: V(6.2, 0.06, 0.06) }], goldMat));
  // floor lamps: gold stems, white shades
  const lampStems = boxes('MajlisLampStems', [[MX0 + 0.7, 3.3], [MX0 + 0.7, 12.7]].map(([x, z]) => ({ p: V(x, 0.8, z), s: V(0.06, 1.6, 0.06) })), goldMat);
  const lampShades = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.36, 0.38, 20, 1, true), std(0xfaf3e2, { roughness: 0.8, emissive: 0x6a5a3a, side: THREE.DoubleSide }), 2);
  [[MX0 + 0.7, 3.3], [MX0 + 0.7, 12.7]].forEach(([x, z], i) => lampShades.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 1.72, z)));
  lampShades.computeBoundingSphere();
  add(lampStems, lampShades);

  // ================= the dining room: gold walls with gilded pilasters and red panels, a painted golden-sky dome over a
  // round table for twelve, a crystal chandelier and a round carpet in red and gold; wooden doors from the hall
  const DXC = 11, DZC = 8;
  add(flat(10, 12, std(0xf2dcae, { map: tex(marbleTex, 4, 5), roughness: 0.12 }), DXC, 0.004, DZC));
  const rug = new THREE.Mesh(new THREE.CircleGeometry(3.8, 64), std(0xffffff, { map: roundRugTex, roughness: 0.95 }));
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(DXC, 0.012, DZC);
  add(rug);
  partition('x', 6, 2, 14, 0, RH, [10.4, 13.6, 3.3], dinWall, null);
  partition('x', 16, 2, 14, 0, RH, null, null, dinWall);
  partition('z', 2, 6, 16, 0, RH, null, dinWall, null);
  partition('z', 14, 6, 16, 0, RH, null, null, dinWall);
  const pil = [];
  for (let z = 3; z < 14; z += 2.2) pil.push({ p: V(15.9, RH / 2, z), s: V(0.1, RH, 0.3) });
  for (let x = 7; x < 16; x += 2.2) pil.push({ p: V(x, RH / 2, 2.1), s: V(0.3, RH, 0.1) });
  const panels = [];
  for (let z = 4.1; z < 13; z += 2.2) panels.push({ p: V(15.92, 1.9, z), s: V(0.06, 2.4, 1.5) });
  for (let x = 8.1; x < 15; x += 2.2) panels.push({ p: V(x, 1.9, 2.08), s: V(1.5, 2.4, 0.06) });
  add(boxes('DiningPilasters', pil, goldMat), boxes('DiningPanels', panels, std(0x8e1a28, { roughness: 0.7 })));
  // ceiling with a round opening and the painted dome above it, ringed in gold with radiating battens
  const dCeil = new THREE.Shape();
  dCeil.moveTo(6, -2); dCeil.lineTo(16, -2); dCeil.lineTo(16, -14); dCeil.lineTo(6, -14); dCeil.closePath();
  const hole = new THREE.Path();
  hole.absarc(DXC, -DZC, 3.0, 0, TAU, true);
  dCeil.holes.push(hole);
  const dCeilGeo = new THREE.ShapeGeometry(dCeil, 48);
  dCeilGeo.rotateX(-Math.PI / 2);
  dCeilGeo.translate(0, RH, 0);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(3.0, 48, 16, 0, TAU, 0, Math.PI / 2), skyDomeMat);
  dome.scale.y = 0.45;
  dome.position.set(DXC, RH, DZC);
  const domeRing = new THREE.Mesh(new THREE.TorusGeometry(3.05, 0.1, 8, 64), goldMat);
  domeRing.rotation.x = Math.PI / 2;
  domeRing.position.set(DXC, RH - 0.04, DZC);
  const battens = [];
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; battens.push({ p: V(DXC + Math.cos(a) * 3.9, RH - 0.03, DZC + Math.sin(a) * 3.9), s: V(1.4, 0.04, 0.08), ry: -a }); }
  add(new THREE.Mesh(dCeilGeo, std(0xe8cf9a, { roughness: 0.5, side: THREE.DoubleSide })), dome, domeRing, boxes('DiningBattens', battens, goldMat), chandelier(DXC, 3.0, DZC, 0.7, 37));
  // round table on a gold pedestal, twelve high-backed chairs in red and gold
  const top = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.1, 48), std(0x6b3416, { roughness: 0.22, metalness: 0.05 }));
  top.position.set(DXC, 0.78, DZC);
  const ped = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.7, 0], [0.7, 0.08], [0.3, 0.2], [0.2, 0.5], [0.32, 0.72], [0, 0.72]].map(([r, h]) => new THREE.Vector2(r, h)), 32), goldMat);
  ped.position.set(DXC, 0, DZC);
  const chairGeo = mergeGeometries([new THREE.BoxGeometry(0.58, 0.1, 0.55).translate(0, 0.48, 0), new THREE.BoxGeometry(0.58, 1.1, 0.08).translate(0, 1.05, -0.26)]);
  const chairs = new THREE.InstancedMesh(chairGeo, std(0xffffff, { roughness: 0.8 }), 12);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    dummy.position.set(DXC + Math.cos(a) * 2.35, 0, DZC + Math.sin(a) * 2.35);
    dummy.rotation.set(0, -a - Math.PI / 2, 0);   // facing the table
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    chairs.setMatrixAt(i, dummy.matrix);
    chairs.setColorAt(i, new THREE.Color(i % 2 ? 0xc9973a : 0xa3202a));
  }
  chairs.computeBoundingSphere();
  add(top, ped, chairs, boxes('DiningChairLegs', Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * TAU; return { p: V(DXC + Math.cos(a) * 2.35, 0.22, DZC + Math.sin(a) * 2.35), s: V(0.08, 0.44, 0.08) }; }), goldMat));
  suiteAnchors.table = V(DXC, 1.6, DZC);
  // the dining room's wooden doors: the leaf by the stair swung right back against the dining-room wall, the other
  // square to the doorway beside the camera (anything further round would leave the room)
  const ddoors = doubleDoor(6, 0, 12, -Math.PI / 2, 1.6, 3.3, [3.06, Math.PI / 2]);
  add(ddoors);

  // ================= the upper floor: bedroom and bathroom over the back of the suite
  add(boxes('UpperSlab', [{ p: V(5, UY - 0.15, -5), s: V(22, 0.3, 14) }], cream));
  add(flat(12, 14, std(0xffffff, { map: tex(starRugTex, 5, 6), roughness: 0.95 }), 0, UY + 0.004, -5), flat(22, 14, cream, 5, UPC, -5, true));
  // bedroom walls in red and gold striped silk
  partition('x', -6, -12, 2, UY, UPC, null, silkWall, null);
  partition('z', -12, -6, 6, UY, UPC, null, silkWall, null);
  partition('x', 6, -12, 2, UY, UPC, [-3.5, -0.3, 3.3], null, silkWall);
  add(boxes('BedroomCornice', [{ p: V(0, UPC - 0.15, -11.92), s: V(12, 0.22, 0.12) }, { p: V(-5.92, UPC - 0.15, -5), s: V(0.12, 0.22, 14) }], goldMat));
  // the revolving canopy bed on a round stepped platform
  const bed = new THREE.Group();
  bed.position.set(0, UY, -8.2);
  const plat1 = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.3, 0.2, 64), wood);
  plat1.position.y = 0.1;
  const plat2 = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 2.85, 0.18, 64), std(0x8a1d2c, { roughness: 0.95 }));
  plat2.position.y = 0.29;
  const platRim = new THREE.Mesh(new THREE.TorusGeometry(3.3, 0.04, 6, 64), goldMat);
  platRim.rotation.x = Math.PI / 2;
  platRim.position.y = 0.2;
  const coverMat = std(0xffffff, { map: tex(bedTex, 2, 2), roughness: 0.6 });
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.6, 3.0), coverMat);
  mattress.position.set(0, 0.68, 0.1);
  // carved brown wood headboard, panelled on both faces (the bed turns, so its back is seen too), under a wooden
  // pediment with a gold edge
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.3, 0.16), [wood, wood, wood, wood, carved, carved]);
  headboard.position.set(0, 1.0, -1.45);
  const pedShape = new THREE.Shape();
  pedShape.moveTo(-1.45, 0); pedShape.lineTo(1.45, 0); pedShape.lineTo(0, 0.55); pedShape.closePath();
  const pediment = new THREE.Mesh(new THREE.ExtrudeGeometry(pedShape, { depth: 0.18, bevelEnabled: false }), wood);
  pediment.position.set(0, 1.65, -1.54);
  const pedEdge = new THREE.Mesh(new THREE.ExtrudeGeometry(pedShape, { depth: 0.12, bevelEnabled: false }), goldMat);   // thinner and a little larger: a gold rim round the wood
  pedEdge.scale.set(1.05, 1.12, 1);
  pedEdge.position.set(0, 1.62, -1.51);
  const pillows = boxes('BedPillows', [[-0.85, 0xa3122a], [0, 0xe2b84a], [0.85, 0xa3122a], [-0.45, 0xe2b84a], [0.45, 0x8c0f22]].map(([x, c], i) => ({ p: V(x, i < 3 ? 1.12 : 1.05, i < 3 ? -1.15 : -0.85), s: V(0.75, 0.42, 0.18), rx: -0.25, c })), std(0xffffff, { roughness: 0.7 }), true);
  const postsIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.1, 3.5, 16), lacquer, 4);
  const bands = [];
  [[-1.45, -1.65], [1.45, -1.65], [-1.45, 1.75], [1.45, 1.75]].forEach(([x, z], i) => {
    postsIM.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0.38 + 1.75, z));
    for (const y of [0.5, 1.3, 2.6, 3.0]) bands.push({ p: V(x, y, z), s: V(0.24, 0.06, 0.24) });
  });
  postsIM.computeBoundingSphere();
  // round canopy: a red valance with a gold edge and tassels, a pleated gold crown inside (top 8.65, under the
  // 8.7 m ceiling)
  const valance = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 0.55, 64, 1, true), std(0xa3122a, { roughness: 0.7, side: THREE.DoubleSide }));
  valance.position.y = 3.4;
  const crown = new THREE.Mesh(new THREE.ConeGeometry(2.3, 0.5, 48, 1, true), std(0xffffff, { map: tex(pleatTex('#a8701e', '#e8b44c'), 12, 1), roughness: 0.6, side: THREE.DoubleSide }));
  crown.position.y = 3.9;
  const valRim = new THREE.Mesh(new THREE.TorusGeometry(2.31, 0.035, 6, 64), goldMat);
  valRim.rotation.x = Math.PI / 2;
  valRim.position.y = 3.13;
  const tassels = new THREE.InstancedMesh(new THREE.ConeGeometry(0.06, 0.28, 8), goldMat, 24);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; dummy.position.set(Math.cos(a) * 2.32, 2.97, Math.sin(a) * 2.32); dummy.rotation.set(Math.PI, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); tassels.setMatrixAt(i, dummy.matrix); }
  tassels.computeBoundingSphere();
  const drapes = boxes('BedDrapes', [[-1.45, -1.65], [1.45, -1.65]].map(([x, z]) => ({ p: V(x + Math.sign(x) * 0.25, 1.9, z - 0.1), s: V(0.5, 2.9, 0.08) })), std(0xffffff, { map: tex(silkTex, 1, 2), roughness: 0.7 }));
  bed.add(plat1, plat2, platRim, mattress, headboard, pediment, pedEdge, pillows, postsIM, boxes('BedPostBands', bands, goldMat), valance, crown, valRim, tassels, drapes);
  add(bed);
  suiteAnim.bed = (time) => { bed.rotation.y = reduceMotion ? 0.5 : time * 0.12; };
  suiteAnchors.bed = V(0, UY + 3.3, -8.2);
  // bedside lamps: gold urns with gold shades, either side of the platform
  const urnLamp = new THREE.LatheGeometry([[0, 0], [0.18, 0], [0.24, 0.3], [0.12, 0.6], [0.06, 0.95], [0, 0.95]].map(([r, h]) => new THREE.Vector2(r, h)), 20);
  const lamps = new THREE.InstancedMesh(urnLamp, goldMat, 2), shades = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.32, 0.36, 20, 1, true), std(0xd9a94a, { roughness: 0.6, emissive: 0x5a3a10, side: THREE.DoubleSide }), 2);
  [-4.2, 4.2].forEach((x, i) => {
    lamps.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, UY + 0.75, -10.6));
    shades.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, UY + 1.85, -10.6));
  });
  lamps.computeBoundingSphere(); shades.computeBoundingSphere();
  add(lamps, shades, boxes('BedsideTables', [-4.2, 4.2].map((x) => ({ p: V(x, UY + 0.375, -10.6), s: V(0.9, 0.75, 0.6) })), wood));

  // ================= the bathroom, through carved double doors from the bedroom: a round Jacuzzi in red marble ringed
  // by gilded columns under a red and gold canopy, a gold Greek key round it on the floor, red marble walls, a red
  // marble vanity under gold mirrors, and a window onto the Gulf
  const BXC = 12, BZC = -7.5;
  add(flat(10, 14, std(0xf2dcae, { map: tex(marbleTex, 4, 5), roughness: 0.12 }), 11, UY + 0.006, -5));
  const keyRing = new THREE.Mesh(new THREE.CircleGeometry(3.05, 64), std(0xffffff, { map: keyRingTex, roughness: 0.2 }));
  keyRing.rotation.x = -Math.PI / 2;
  keyRing.position.set(BXC, UY + 0.012, BZC);
  add(keyRing);
  partition('x', 6, -12, 2, UY, UPC, [-3.5, -0.3, 3.3], bathWall, null);
  // the bathroom's carved doors: shut at the "suiteBathDoor" stop, they swing into the bathroom as you scroll on, right
  // back towards the bathroom wall (2.9 rad) so the leaves don't fill the view as the camera walks through
  const bathDoors = doubleDoor(6, UY, -1.9, -Math.PI / 2, 1.6, 3.3, 2.9);
  add(bathDoors);
  swingDoors.push({ stop: 'suiteBathDoor', door: bathDoors, f: 0 });
  suiteAnchors.bathDoor = V(6, UY + 2.2, -1.9);
  partition('x', 16, -12, 2, UY, UPC, null, null, bathWall);
  partition('z', -12, 6, 16, UY, UPC, null, bathWall, null);
  partition('z', 2, 6, 16, UY, UPC, null, null, bathWall);
  const redMarble = std(0xffffff, { map: tex(redMarbleTex, 3, 1), roughness: 0.15 });
  // the tub: an open ring of red marble (outer wall and a flat rim, so the water shows), a pale tiled bowl inside, and
  // moving water like the aquariums': clear turquoise with caustic light, glints, and foam swirling from six jets
  const TUB_R = 1.6, RIM_Y = UY + 0.9, WATER_Y = UY + 0.8;
  const surround = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.2, 0.9, 64, 1, true), redMarble);
  surround.position.set(BXC, UY + 0.45, BZC);
  const rimGeo = new THREE.RingGeometry(TUB_R, 2.1, 64, 1);
  rimGeo.rotateX(-Math.PI / 2);
  const rim = new THREE.Mesh(rimGeo, redMarble);
  rim.position.set(BXC, RIM_Y, BZC);
  const bowlMat = std(0xd9eff2, { roughness: 0.25 });
  const tub = new THREE.Mesh(new THREE.CylinderGeometry(TUB_R, TUB_R - 0.2, 0.75, 48, 1, true), new THREE.MeshStandardMaterial({ color: 0xd9eff2, roughness: 0.25, side: THREE.BackSide }));
  tub.position.set(BXC, UY + 0.15 + 0.375, BZC);
  const bowlFloorGeo = new THREE.CircleGeometry(TUB_R - 0.2, 48);
  bowlFloorGeo.rotateX(-Math.PI / 2);
  const bowlFloor = new THREE.Mesh(bowlFloorGeo, bowlMat);
  bowlFloor.position.set(BXC, UY + 0.15, BZC);
  const tubWaterMat = new THREE.ShaderMaterial({
    uniforms: { time: shared.time, centre: { value: new THREE.Vector2(BXC, BZC) } }, transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float time; uniform vec2 centre; varying vec3 vW;
      void main(){
        vec2 p = vW.xz - centre;
        float r = length(p);
        // caustic network over the pale bowl
        float c1 = sin(p.x * 7.0 + time * 1.6 + sin(p.y * 5.0 + time * 1.1));
        float c2 = sin(p.y * 6.3 - time * 1.3 + sin(p.x * 4.7 - time * 0.9));
        float caus = pow(1.0 - abs(c1 * c2), 6.0);
        vec3 col = mix(vec3(0.04, 0.46, 0.56), vec3(0.45, 0.84, 0.88), 0.35 + 0.45 * (1.0 - r / 1.6));
        col += vec3(0.85, 1.0, 1.0) * caus * 0.32;
        // six jets round the side: foam that swirls and churns where they enter
        float jets = 0.0;
        for (int i = 0; i < 6; i++) {
          float ja = float(i) * 1.0472 + 0.3 + time * 0.15;
          vec2 jp = vec2(cos(ja), sin(ja)) * 1.3;
          float d = length(p - jp);
          jets += exp(-d * d * 7.0);
        }
        float churn = 0.6 + 0.4 * sin(p.x * 23.0 + time * 5.0) * sin(p.y * 21.0 - time * 4.3) + 0.25 * sin((p.x + p.y) * 31.0 + time * 6.0);
        float foam = smoothstep(0.3, 0.85, jets * churn);
        col = mix(col, vec3(0.95, 0.98, 1.0), foam * 0.85);
        // glints of light on the moving surface
        float spec = pow(clamp(sin(p.x * 9.0 + time * 2.2) * sin(p.y * 8.0 - time * 1.9) * 0.5 + 0.5, 0.0, 1.0), 14.0);
        col += spec * 0.4;
        gl_FragColor = vec4(col, 0.8 + foam * 0.18);
        #include <colorspace_fragment>
      }`,
  });
  const tubWaterGeo = new THREE.CircleGeometry(TUB_R, 64);
  tubWaterGeo.rotateX(-Math.PI / 2);
  const tubWater = new THREE.Mesh(tubWaterGeo, tubWaterMat);
  tubWater.position.set(BXC, WATER_Y, BZC);
  add(surround, rim, tub, bowlFloor, tubWater);
  const bathCols = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.22, 3.0, 20), goldMat, 6);
  const bathCaps = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.32, 0.22, 0.3, 20), goldMat, 12);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.26, x = BXC + Math.cos(a) * 2.75, z = BZC + Math.sin(a) * 2.75;
    bathCols.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, UY + 1.65, z));
    bathCaps.setMatrixAt(i * 2, new THREE.Matrix4().makeTranslation(x, UY + 3.3, z));
    bathCaps.setMatrixAt(i * 2 + 1, new THREE.Matrix4().makeRotationX(Math.PI).setPosition(x, UY + 0.15, z));
  }
  bathCols.computeBoundingSphere(); bathCaps.computeBoundingSphere();
  // a round canopy on the columns, red silk outside with a gold band, a gilded dome within
  const ringWall = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.1, 0.45, 64, 1, true), std(0x9b1c24, { roughness: 0.6, side: THREE.DoubleSide }));
  ringWall.position.set(BXC, UY + 3.67, BZC);
  const ringBand = new THREE.Mesh(new THREE.TorusGeometry(3.12, 0.05, 6, 64), goldMat);
  ringBand.rotation.x = Math.PI / 2;
  ringBand.position.set(BXC, UY + 3.5, BZC);
  const bathDome = new THREE.Mesh(new THREE.SphereGeometry(3.05, 48, 12, 0, TAU, 0, Math.PI / 2), std(0xe8c98a, { roughness: 0.4, metalness: 0.4, side: THREE.BackSide }));
  bathDome.scale.y = 0.15;   // rises to about 4.06 m above the floor, under the 4.2 m ceiling
  bathDome.position.set(BXC, UY + 3.6, BZC);
  add(bathCols, bathCaps, ringWall, ringBand, bathDome);
  // vanity under gold-framed mirrors on the back wall; window with gold blinds on the outer wall
  add(boxes('BathVanity', [{ p: V(11, UY + 0.45, -11.6), s: V(6, 0.9, 0.7) }], std(0xffffff, { map: tex(redMarbleTex, 2, 1), roughness: 0.15 })),
    boxes('BathMirrorFrames', [9.4, 12.6].map((x) => ({ p: V(x, UY + 2.1, -11.93), s: V(1.5, 1.8, 0.06) })), goldMat),
    boxes('BathMirrors', [9.4, 12.6].map((x) => ({ p: V(x, UY + 2.1, -11.88), s: V(1.25, 1.55, 0.02) })), std(0xdfe6ea, { roughness: 0.02, metalness: 0.9 })));
  const bWin = new THREE.Mesh(new THREE.PlaneGeometry(8, 3.0), viewMat);
  bWin.position.set(15.9, UY + 1.9, -5);
  bWin.rotation.y = -Math.PI / 2;
  add(bWin, boxes('BathBlinds', [{ p: V(15.86, UY + 3.65, -5), s: V(0.06, 0.6, 8.2) }], std(0xd8b440, { roughness: 0.6 })),
    boxes('BathMullions', [-8.5, -6.2, -3.8, -1.5].map((z) => ({ p: V(15.84, UY + 1.9, z), s: V(0.08, 3.0, 0.1) })), goldMat));
  suiteAnchors.tub = V(BXC, UY + 1.3, BZC);

  // ---- light: warm and soft, one lamp per room
  const sHemi = new THREE.HemisphereLight(0xfff1dc, 0x3a2418, 0.9);
  add(sHemi);
  [[0, 2.9, 22, 0.8, 12], [0, 7.2, 8.6, 1.2, 16], [MXC, 3.6, MZC, 1.0, 10], [DXC, 3.4, DZC, 1.0, 10], [0, UPC - 0.6, -5.5, 1.0, 12], [BXC, UPC - 0.6, -6, 1.0, 12]]
    .forEach(([x, y, z, i, r]) => { const l = new THREE.PointLight(0xffd59a, i, r, 0); l.position.set(x, y, z); add(l); });
}
