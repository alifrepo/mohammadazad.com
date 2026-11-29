"use strict";

const globeSpace = new THREE.Group;

globeSpace.name = "GlobeSpace";

const globe = new THREE.Group;

globeSpace.add(globe);

const GR = 100;

const ll = (lat, lon, r = GR) => {
  const phi = (90 - lat) * D2R, th = (lon + 180) * D2R;
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th));
};

const uaeFallback = [ [ 51.6, 24.25 ], [ 52.6, 24.2 ], [ 54, 24.1 ], [ 54.6, 24.6 ], [ 55.3, 25.3 ], [ 56, 25.9 ], [ 56.4, 24.9 ], [ 56, 24 ], [ 55.5, 23 ], [ 55.2, 22.7 ], [ 52.6, 22.9 ], [ 51.6, 24.25 ] ];

let uaeRing = uaeFallback;

{
  const W = 4096, H = 2048;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext("2d");
  const og = ctx.createLinearGradient(0, 0, 0, H);
  og.addColorStop(0, "#08162a");
  og.addColorStop(.28, "#0c2443");
  og.addColorStop(.5, "#0f2f57");
  og.addColorStop(.72, "#0c2443");
  og.addColorStop(1, "#08162a");
  ctx.fillStyle = og;
  ctx.fillRect(0, 0, W, H);
  const blob = (c, x, y, r, col) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const wrapBlob = (c, x, y, r, col) => {
    blob(c, x, y, r, col);
    if (x - r < 0) blob(c, x + W, y, r, col);
    if (x + r > W) blob(c, x - W, y, r, col);
  };
  for (let i = 0; i < 260; i++) wrapBlob(ctx, Math.random() * W, Math.random() * H, 60 + Math.random() * 180, "rgba(0,0,0,0.12)");
  const rings = [];
  const data = window.__worldMap;
  if (data && data.features) {
    const scale = data.UTF8Scale || 1024;
    const decode = (str, off) => {
      const out = [];
      let px = off[0], py = off[1];
      for (let i = 0; i < str.length; i += 2) {
        let x = str.charCodeAt(i) - 64, y = str.charCodeAt(i + 1) - 64;
        x = x >> 1 ^ -(x & 1);
        y = y >> 1 ^ -(y & 1);
        x += px;
        y += py;
        px = x;
        py = y;
        out.push([ x / scale, y / scale ]);
      }
      return out;
    };
    const enc = !!data.UTF8Encoding;
    for (const f of data.features) {
      const g = f.geometry, name = f.properties && f.properties.name || "";
      if (!g) continue;
      const polys = g.type === "Polygon" ? [ g.coordinates ] : g.type === "MultiPolygon" ? g.coordinates : [];
      const offs = g.type === "Polygon" ? [ g.encodeOffsets ] : g.encodeOffsets;
      polys.forEach(((poly, pi) => poly.forEach(((ring, ri) => {
        const pts = enc && typeof ring === "string" ? decode(ring, offs[pi][ri]) : ring;
        if (pts && pts.length > 2) rings.push({
          pts: pts,
          name: name,
          hole: ri > 0
        });
      }))));
    }
  }
  const X = lon => (lon + 180) / 360 * W, Y = lat => (90 - lat) / 180 * H;
  const tracePath = (c, pts, shift) => {
    c.beginPath();
    pts.forEach((([lon, lat], i) => {
      const x = X(lon) + shift, y = Y(lat);
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    }));
    c.closePath();
  };
  const fixWrap = pts => {
    const lons = pts.map((p => p[0]));
    if (Math.max(...lons) - Math.min(...lons) > 300) return pts.map((([lo, la]) => [ lo < 0 ? lo + 360 : lo, la ]));
    return pts;
  };
  if (rings.length) {
    const land = document.createElement("canvas");
    land.width = W;
    land.height = H;
    const lc = land.getContext("2d");
    lc.fillStyle = "#fff";
    for (const r of rings) {
      const pts = fixWrap(r.pts);
      lc.globalCompositeOperation = r.hole ? "destination-out" : "source-over";
      for (const sh of [ 0, -W ]) {
        tracePath(lc, pts, sh);
        lc.fill();
      }
    }
    lc.globalCompositeOperation = "source-in";
    const lg = lc.createLinearGradient(0, 0, 0, H);
    [ [ 90, "#cfd6d9" ], [ 74, "#b9c1c0" ], [ 66, "#46503d" ], [ 55, "#3b5131" ], [ 45, "#5a5f3d" ], [ 37, "#857451" ], [ 29, "#9c845c" ], [ 21, "#a08860" ], [ 14, "#786c45" ], [ 8, "#37532a" ], [ 0, "#2b4723" ], [ -10, "#37532b" ], [ -20, "#87734f" ], [ -30, "#766746" ], [ -42, "#515c3b" ], [ -60, "#cdd3d5" ], [ -90, "#dde1e3" ] ].forEach((([lat, c]) => lg.addColorStop((90 - lat) / 180, c)));
    lc.fillStyle = lg;
    lc.fillRect(0, 0, W, H);
    lc.globalCompositeOperation = "source-atop";
    for (let i = 0; i < 3200; i++) {
      const dark = Math.random() < .6;
      wrapBlob(lc, Math.random() * W, Math.random() * H, 12 + Math.random() * 70, dark ? `rgba(30,24,12,${.05 + Math.random() * .1})` : `rgba(255,240,210,${.03 + Math.random() * .06})`);
    }
    ctx.drawImage(land, 0, 0);
    ctx.strokeStyle = "rgba(255,255,255,0.38)";
    ctx.lineWidth = 1.4;
    for (const r of rings) {
      if (r.hole || !/arab emirates|saudi|oman|qatar|yemen|bahrain|kuwait/i.test(r.name)) continue;
      tracePath(ctx, fixWrap(r.pts), 0);
      ctx.stroke();
    }
    const uae = rings.filter((r => /arab emirates/i.test(r.name))).sort(((a, b) => b.pts.length - a.pts.length))[0];
    if (uae) uaeRing = uae.pts;
    {
      const LON0 = 52.5, LON1 = 57.5, LAT0 = 23, LAT1 = 27, PW = 2048, PH = 1640;
      const pc = document.createElement("canvas");
      pc.width = PW;
      pc.height = PH;
      const p = pc.getContext("2d");
      const px = lon => (lon - LON0) / (LON1 - LON0) * PW, py = lat => (LAT1 - lat) / (LAT1 - LAT0) * PH;
      const local = rings.filter((r => r.pts.some((([lo, la]) => lo > LON0 - 3 && lo < LON1 + 3 && la > LAT0 - 3 && la < LAT1 + 3))));
      const trace = (c, pts) => {
        c.beginPath();
        pts.forEach((([lo, la], i) => i ? c.lineTo(px(lo), py(la)) : c.moveTo(px(lo), py(la))));
        c.closePath();
      };
      p.fillStyle = "#0d2848";
      p.fillRect(0, 0, PW, PH);
      for (let i = 0; i < 90; i++) blob(p, Math.random() * PW, Math.random() * PH, 80 + Math.random() * 220, "rgba(0,0,0,0.1)");
      p.save();
      p.shadowColor = "rgba(52, 168, 172, 0.55)";
      p.shadowBlur = 70;
      p.strokeStyle = "rgba(52, 168, 172, 0.45)";
      p.lineWidth = 46;
      for (const r of local) {
        if (!r.hole) {
          trace(p, r.pts);
          p.stroke();
        }
      }
      p.restore();
      const lcv = document.createElement("canvas");
      lcv.width = PW;
      lcv.height = PH;
      const l = lcv.getContext("2d");
      l.fillStyle = "#fff";
      for (const r of local) {
        l.globalCompositeOperation = r.hole ? "destination-out" : "source-over";
        trace(l, r.pts);
        l.fill();
      }
      l.globalCompositeOperation = "source-in";
      l.fillStyle = "#9e865e";
      l.fillRect(0, 0, PW, PH);
      l.globalCompositeOperation = "source-atop";
      for (let i = 0; i < 900; i++) {
        const dark = Math.random() < .55;
        blob(l, Math.random() * PW, Math.random() * PH, 14 + Math.random() * 90, dark ? `rgba(60,40,15,${.05 + Math.random() * .1})` : `rgba(255,236,200,${.04 + Math.random() * .08})`);
      }
      p.drawImage(lcv, 0, 0);
      p.strokeStyle = "rgba(255,255,255,0.18)";
      p.lineWidth = 2;
      for (const r of local) {
        if (!r.hole) {
          trace(p, r.pts);
          p.stroke();
        }
      }
      p.globalCompositeOperation = "destination-out";
      const F = 220;
      [ [ 0, 0, F, 0, 0, 0, F, PH ], [ PW, 0, PW - F, 0, PW - F, 0, F, PH ], [ 0, 0, 0, F, 0, 0, PW, F ], [ 0, PH, 0, PH - F, 0, PH - F, PW, F ] ].forEach((([x0, y0, x1, y1, rx, ry, rw, rh]) => {
        const g = p.createLinearGradient(x0, y0, x1, y1);
        g.addColorStop(0, "rgba(0,0,0,1)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        p.fillStyle = g;
        p.fillRect(rx, ry, rw, rh);
      }));
      const ptex = new THREE.CanvasTexture(pc);
      ptex.colorSpace = THREE.SRGBColorSpace;
      ptex.anisotropy = 8;
      const tile = new THREE.Mesh(new THREE.SphereGeometry(GR * 1.0008, 64, 64, (LON0 + 180) * D2R, (LON1 - LON0) * D2R, (90 - LAT1) * D2R, (LAT1 - LAT0) * D2R), new THREE.MeshStandardMaterial({
        map: ptex,
        transparent: true,
        roughness: .85,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2
      }));
      tile.name = "UAETile";
      tile.material.userData.noCyber = true;
      globe.add(tile);
      const kc = document.createElement("canvas");
      kc.width = PW;
      kc.height = PH;
      const q = kc.getContext("2d");
      q.fillStyle = "#010710";
      q.fillRect(0, 0, PW, PH);
      q.strokeStyle = "rgba(0,229,255,0.12)";
      q.lineWidth = 1;
      for (let lo = Math.ceil(LON0 * 2) / 2; lo <= LON1; lo += .5) {
        q.beginPath();
        q.moveTo(px(lo), 0);
        q.lineTo(px(lo), PH);
        q.stroke();
      }
      for (let la = Math.ceil(LAT0 * 2) / 2; la <= LAT1; la += .5) {
        q.beginPath();
        q.moveTo(0, py(la));
        q.lineTo(PW, py(la));
        q.stroke();
      }
      q.fillStyle = "rgba(0,229,255,0.07)";
      for (const r of local) {
        if (!r.hole) {
          trace(q, r.pts);
          q.fill();
        }
      }
      q.save();
      q.strokeStyle = "rgba(0,229,255,0.22)";
      q.lineWidth = 6;
      q.shadowColor = "rgba(0,229,255,0.5)";
      q.shadowBlur = 10;
      for (const r of local) {
        if (!r.hole) {
          trace(q, r.pts);
          q.stroke();
        }
      }
      q.restore();
      q.strokeStyle = "rgba(150,245,255,0.95)";
      q.lineWidth = 2;
      for (const r of local) {
        if (!r.hole) {
          trace(q, r.pts);
          q.stroke();
        }
      }
      q.globalCompositeOperation = "destination-out";
      [ [ 0, 0, F, 0, 0, 0, F, PH ], [ PW, 0, PW - F, 0, PW - F, 0, F, PH ], [ 0, 0, 0, F, 0, 0, PW, F ], [ 0, PH, 0, PH - F, 0, PH - F, PW, F ] ].forEach((([x0, y0, x1, y1, rx, ry, rw, rh]) => {
        const g = q.createLinearGradient(x0, y0, x1, y1);
        g.addColorStop(0, "rgba(0,0,0,1)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        q.fillStyle = g;
        q.fillRect(rx, ry, rw, rh);
      }));
      const ktex = new THREE.CanvasTexture(kc);
      ktex.colorSpace = THREE.SRGBColorSpace;
      ktex.anisotropy = 8;
      const ctile = new THREE.Mesh(tile.geometry, new THREE.MeshBasicMaterial({
        map: ktex,
        transparent: true,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        toneMapped: false
      }));
      ctile.name = "UAETileCyber";
      ctile.material.userData.noCyber = true;
      ctile.visible = false;
      globe.add(ctile);
    }
  }
  {
    const CW = 4096, CH = 2048, cc2 = document.createElement("canvas");
    cc2.width = CW;
    cc2.height = CH;
    const k = cc2.getContext("2d");
    k.fillStyle = "#010710";
    k.fillRect(0, 0, CW, CH);
    k.strokeStyle = "rgba(0,229,255,0.14)";
    k.lineWidth = 1.5;
    for (let lon = -180; lon <= 180; lon += 10) {
      const x = (lon + 180) / 360 * CW;
      k.beginPath();
      k.moveTo(x, 0);
      k.lineTo(x, CH);
      k.stroke();
    }
    for (let lat = -80; lat <= 80; lat += 10) {
      const y = (90 - lat) / 180 * CH;
      k.beginPath();
      k.moveTo(0, y);
      k.lineTo(CW, y);
      k.stroke();
    }
    const cx = lon => (lon + 180) / 360 * CW, cy = lat => (90 - lat) / 180 * CH;
    const tr = (pts, sh) => {
      k.beginPath();
      pts.forEach((([lo, la], i) => i ? k.lineTo(cx(lo) + sh, cy(la)) : k.moveTo(cx(lo) + sh, cy(la))));
      k.closePath();
    };
    const wrap = pts => {
      const l = pts.map((q => q[0]));
      return Math.max(...l) - Math.min(...l) > 300 ? pts.map((([lo, la]) => [ lo < 0 ? lo + 360 : lo, la ])) : pts;
    };
    k.fillStyle = "rgba(0,229,255,0.09)";
    k.strokeStyle = "rgba(0,229,255,0.75)";
    k.lineWidth = 1.2;
    k.shadowColor = "rgba(0,229,255,0.45)";
    k.shadowBlur = 2;
    for (const r of rings) {
      if (r.hole) continue;
      const w = wrap(r.pts);
      for (const sh of [ 0, -CW ]) {
        tr(w, sh);
        k.fill();
        k.stroke();
      }
    }
    const ct = new THREE.CanvasTexture(cc2);
    ct.colorSpace = THREE.SRGBColorSpace;
    ct.anisotropy = 8;
    ct.wrapS = THREE.RepeatWrapping;
    globe.userData.cyberTex = ct;
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  globe.userData.baseTex = tex;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const earth = new THREE.Mesh(new THREE.SphereGeometry(GR, 96, 64), new THREE.MeshStandardMaterial({
    map: tex,
    roughness: .85,
    metalness: 0
  }));
  earth.name = "Earth";
  earth.material.userData.noCyber = true;
  globe.add(earth);
  const cc = document.createElement("canvas");
  cc.width = 1024;
  cc.height = 512;
  const c2 = cc.getContext("2d");
  for (let i = 0; i < 520; i++) {
    const x = Math.random() * 1024, y = 40 + Math.random() * 432, r = 6 + Math.random() * 22;
    const lon = x / 1024 * 360 - 180, lat = 90 - y / 512 * 180;
    if (lat > 12 && lat < 34 && lon > 38 && lon < 66) continue;
    const a = .08 + Math.random() * .2;
    for (const sh of [ -1024, 0, 1024 ]) {
      if (x + sh + r * 2.6 < 0 || x + sh - r * 2.6 > 1024) continue;
      c2.save();
      c2.translate(x + sh, y);
      c2.scale(2.6, 1);
      const g = c2.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, `rgba(255,255,255,${a})`);
      g.addColorStop(1, "rgba(255,255,255,0)");
      c2.fillStyle = g;
      c2.fillRect(-r, -r, r * 2, r * 2);
      c2.restore();
    }
  }
  const ctex = new THREE.CanvasTexture(cc);
  ctex.colorSpace = THREE.SRGBColorSpace;
  ctex.wrapS = THREE.RepeatWrapping;
  const clouds = new THREE.Mesh(new THREE.SphereGeometry(GR * 1.012, 64, 48), new THREE.MeshStandardMaterial({
    map: ctex,
    transparent: true,
    depthWrite: false,
    roughness: 1
  }));
  clouds.material.userData.noCyber = true;
  clouds.name = "Clouds";
  globe.add(clouds);
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(GR * 1.09, 64, 48), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "varying vec3 vN; varying vec3 vV; void main(){ float f = pow(clamp(1.0 - abs(dot(vN, vV)), 0.0, 1.0), 3.0); gl_FragColor = vec4(vec3(0.3, 0.55, 1.0) * f * 0.7, f); }"
  }));
  globeSpace.add(atmo);
  const pts = uaeRing.map((([lon, lat]) => ll(lat, lon, GR * 1.004)));
  const og2 = (new THREE.BufferGeometry).setFromPoints(pts);
  const outline = new THREE.Line(og2, new THREE.LineDashedMaterial({
    color: 16777215,
    dashSize: .28,
    gapSize: .22,
    transparent: true,
    opacity: 0
  }));
  outline.computeLineDistances();
  outline.name = "UAEOutline";
  globe.add(outline);
  const dubaiEmirate = [ [ 54.93, 24.92 ], [ 55.03, 25 ], [ 55.12, 25.06 ], [ 55.17, 25.12 ], [ 55.22, 25.17 ], [ 55.26, 25.21 ], [ 55.3, 25.25 ], [ 55.37, 25.3 ], [ 55.42, 25.27 ], [ 55.48, 25.22 ], [ 55.55, 25.15 ], [ 55.62, 25.05 ], [ 55.66, 24.95 ], [ 55.65, 24.8 ], [ 55.55, 24.64 ], [ 55.3, 24.7 ], [ 55.1, 24.8 ], [ 54.93, 24.92 ] ];
  const dg = (new THREE.BufferGeometry).setFromPoints(dubaiEmirate.map((([lon, lat]) => ll(lat, lon, GR * 1.0012))));
  const dline = new THREE.Line(dg, new THREE.LineDashedMaterial({
    color: 16777215,
    dashSize: .05,
    gapSize: .035,
    transparent: true,
    opacity: 0,
    depthTest: false
  }));
  dline.computeLineDistances();
  dline.renderOrder = 5;
  dline.name = "DubaiOutline";
  globe.add(dline);
  const gSun = new THREE.DirectionalLight(16774890, 2.1);
  gSun.position.set(-260, 220, 300);
  const gHemi = new THREE.HemisphereLight(10273535, 329740, .32);
  globeSpace.add(gSun, gHemi);
  const D = ll(25.2, 55.27);
  globe.rotation.order = "XYZ";
  globe.rotation.y = -Math.atan2(D.x, D.z);
  globe.rotation.x = (25.2 - 28) * D2R;
  globe.updateMatrixWorld(true);
}

const STAR_LAYERS = [ [ 2600, 2600, 3600, 1.5, .25 ], [ 900, 1500, 2300, 2.3, .55 ], [ 180, 650, 1300, 3.4, 1 ] ];

const starfield = (() => {
  const group = new THREE.Group;
  group.name = "Starfield";
  const uniforms = {
    time: shared.time,
    pr: {
      value: renderer.getPixelRatio()
    },
    cyber: {
      value: 0
    }
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    vertexShader: `attribute float size; attribute float phase; attribute vec3 tint; uniform float time; uniform float pr;\n      varying float vA; varying vec3 vC;\n      void main() {\n        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n        float tw = 0.55 + 0.45 * sin(time * (0.6 + fract(phase * 7.3) * 1.8) + phase * 6.2831);   // twinkle\n        vA = tw; vC = tint;\n        gl_PointSize = size * pr * (0.75 + 0.5 * tw);\n      }`,
    fragmentShader: `uniform float cyber; varying float vA; varying vec3 vC;\n      void main() {\n        float r = length(gl_PointCoord - 0.5);\n        if (r > 0.5) discard;\n        float a = pow(smoothstep(0.5, 0.0, r), 1.8) * vA;\n        gl_FragColor = vec4(mix(vC, vec3(0.3, 0.95, 1.0), cyber), a);\n      }`
  });
  let sd = 7777;
  const rnd = () => {
    sd = sd * 16807 % 2147483647;
    return sd / 2147483647;
  };
  const layers = STAR_LAYERS.map((([n, r0, r1, sz, par]) => {
    const pos = new Float32Array(n * 3), size = new Float32Array(n), phase = new Float32Array(n), tint = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, s = Math.sqrt(1 - u * u), r = r0 + rnd() * (r1 - r0);
      pos.set([ Math.cos(a) * s * r, u * r, Math.sin(a) * s * r ], i * 3);
      size[i] = sz * (.5 + rnd() * .9);
      phase[i] = rnd();
      const k = rnd();
      tint.set(k < .14 ? [ .7, .82, 1 ] : k < .22 ? [ 1, .88, .72 ] : [ 1, 1, 1 ], i * 3);
    }
    const g = new THREE.BufferGeometry;
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("size", new THREE.BufferAttribute(size, 1));
    g.setAttribute("phase", new THREE.BufferAttribute(phase, 1));
    g.setAttribute("tint", new THREE.BufferAttribute(tint, 3));
    const pts = new THREE.Points(g, mat);
    pts.frustumCulled = false;
    pts.userData.par = par;
    group.add(pts);
    return pts;
  }));
  const target = {
    x: 0,
    y: 0
  }, cur = {
    x: 0,
    y: 0
  };
  window.addEventListener("pointermove", (e => {
    target.x = e.clientX / innerWidth * 2 - 1;
    target.y = e.clientY / innerHeight * 2 - 1;
  }), {
    passive: true
  });
  return {
    group: group,
    update(time) {
      cur.x += (target.x - cur.x) * .05;
      cur.y += (target.y - cur.y) * .05;
      const t = reduceMotion ? 0 : time, sc = window.scrollY * 5e-5;
      for (const L of layers) {
        const p = L.userData.par;
        L.rotation.y = t * .006 * p + cur.x * .14 * p + sc * p;
        L.rotation.x = cur.y * .09 * p;
      }
      uniforms.cyber.value += ((cyber ? 1 : 0) - uniforms.cyber.value) * .08;
    }
  };
})();

globeSpace.add(starfield.group);

const globeWorld = (lat, lon, r = GR) => globe.localToWorld(ll(lat, lon, r));

const DUBAI = globeWorld(25.2, 55.27);