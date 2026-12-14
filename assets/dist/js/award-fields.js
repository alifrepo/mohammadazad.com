/*!
 * Award-card fields — the real page effects, scoped to each award card.
 *   data-award-field="burj"      -> the Burj Al Arab sail, the same seeded sand + shader as labs/burj-al-arab
 *   data-award-field="ocean"     -> the Ocean Run fish school, the same instanced fish + shader as labs/ocean-run
 *   data-award-field="hologram"  -> the About-page portrait hologram (tinted scan-lined figure on a lit base)
 *
 * The WebGL fields import the same three.js build the project pages use. Everything is scoped to the host
 * card (no window-level pointer/resize side effects), pauses off-screen / on hidden tabs, and respects
 * reduced motion. The hologram is pure 2D canvas (blend modes, no pixel reads) so it also works on file://.
 */
(function () {
  var THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js";
  var REDUCED = window.matchMedia && !matchMedia("(prefers-reduced-motion: no-preference)").matches;
  var TAU = Math.PI * 2;

  function primaryRGB() {
    var v = getComputedStyle(document.documentElement).getPropertyValue("--bs-primary-rgb").trim();
    return v || "89,255,192";
  }
  function rgbArr() { return primaryRGB().split(",").map(function (n) { return parseInt(n, 10); }); }

  // shared visibility test for a host element
  function makeVisible(host, canvas) {
    return function () {
      if (document.hidden) return false;
      var pane = canvas.closest(".tab-pane");
      if (pane && !pane.classList.contains("active")) return false;
      var r = host.getBoundingClientRect();
      return r.width > 2 && r.bottom > -60 && r.top < (window.innerHeight + 60);
    };
  }

  /* =========================================================================
     BURJ AL ARAB — the sail, from the same seeded sand and shader as the page
     ========================================================================= */
  function burj(canvas) {
    var host = canvas.parentElement;
    import(THREE_URL).then(function (THREE) { buildBurj(THREE, canvas, host); }).catch(function () {});
  }
  function buildBurj(THREE, canvas, host) {
    var renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: false, powerPreference: "low-power" }); }
    catch (e) { return; }
    renderer.setClearColor(0x000000, 0);

    var N = 7000;
    var camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
    camera.position.set(0, 0, 6);
    var scene = new THREE.Scene();
    var group = new THREE.Group();
    scene.add(group);

    // ---- the project's seeded RNG, so the grain is identical ----
    var seed = 1999;
    var R = function () {
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    var jit = function (s) { return (R() - 0.5) * s; };
    var sail = new Float32Array(N * 4), rand = new Float32Array(N * 4);
    var put = function (arr, i, x, y, z, tone) { arr.set([x, y, z, tone], i * 4); };

    // ---- the project's exact sail geometry ----
    var Y_OFF = -0.17, BACK = -0.32;
    var bez = function (t, a, b, c) { return (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c; };
    var lead = function (t) { return [bez(t, 0.34, 0.37, BACK), bez(t, -1.0, 0.33, 0.465)]; };
    var arch = function (t) { return [bez(t, 0.5, 0.58, BACK), bez(t, -1.02, 0.52, 0.965)]; };
    var billow = function (s, t) { return Math.sin(Math.PI * s) * 0.15 * (1 - 0.6 * t); };
    function sailPoint(i) {
      var r = R(), p;
      if (r < 0.40) { var t = R(), s = R(), L = lead(t); p = [BACK + (L[0] - BACK) * s + jit(0.01), L[1] + jit(0.01), billow(s, t) + jit(0.015), 0.5]; }
      else if (r < 0.52) { var t2 = 0.03 + (Math.floor(R() * 15) / 15) * 0.94, s2 = R(), L2 = lead(t2); p = [BACK + (L2[0] - BACK) * s2, L2[1], billow(s2, t2) + 0.01, 0.95]; }
      else if (r < 0.66) { var t3 = R(), A = arch(t3), side = R() < 0.5 ? -1 : 1; p = [A[0] + jit(0.02), A[1] + jit(0.02), side * (0.22 * (1 - t3) + 0.025) + jit(0.012), 1.05]; }
      else if (r < 0.78) { var spire = R() < 0.3, y = spire ? 0.965 + R() * 0.415 : -1.0 + R() * 1.965; p = [BACK + jit(spire ? 0.012 : 0.05), y, jit(spire ? 0.012 : 0.07), spire ? 1.2 : 0.85]; }
      else if (r < 0.86) { if (R() < 0.7) { var a = R() * TAU, rr = Math.sqrt(R()) * 0.15; p = [-0.6 + Math.cos(a) * rr, 0.6 + jit(0.008), Math.sin(a) * rr, rr > 0.12 ? 1.2 : 0.7]; } else { p = [BACK - R() * 0.3, 0.48 + jit(0.03), jit(0.1), 0.9]; } }
      else if (r < 0.95) { var a2 = R() * TAU, rim = R() < 0.45, rr2 = rim ? 1 : Math.sqrt(R()); p = [0.02 + Math.cos(a2) * 0.85 * rr2, -1.03 + jit(0.02), Math.sin(a2) * 0.5 * rr2, rim ? 1.0 : 0.42]; }
      else { var a3 = R() * TAU, rr3 = 1.0 + Math.pow(R(), 0.6) * 1.3; p = [0.02 + Math.cos(a3) * rr3 * 1.15, -1.08, Math.sin(a3) * rr3 * 0.65, 0.22]; }
      put(sail, i, p[0], p[1] + Y_OFF, p[2], p[3]);
    }
    for (var i = 0; i < N; i++) { sailPoint(i); rand.set([R(), R(), R(), R()], i * 4); }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    geo.setAttribute("aSail", new THREE.BufferAttribute(sail, 4));
    geo.setAttribute("aRand", new THREE.BufferAttribute(rand, 4));

    var rgb = function (hex) { return new THREE.Vector3(((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255); };
    // page accent (amber on burj, the page's own primary elsewhere) for the bright grains
    var acc = rgbArr();
    var uniforms = {
      uTime: { value: 0 }, uSize: { value: 15 }, uPR: { value: 1 }, uChaos: { value: 1 }, uOpacity: { value: 1 },
      uA: { value: rgb(0xf3dfb5) }, uB: { value: rgb(0xffb347) }, uC: { value: rgb(0xfff6e6) },
      uAcc: { value: new THREE.Vector3(acc[0] / 255, acc[1] / 255, acc[2] / 255) }
    };
    var material = new THREE.ShaderMaterial({
      uniforms: uniforms, transparent: true, depthWrite: false, depthTest: false,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
      blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader:
        "uniform float uTime,uSize,uPR,uChaos;attribute vec4 aSail,aRand;varying float vTone,vMix;" +
        "void main(){vec3 p=aSail.xyz;float tone=aSail.w;vec3 drift=vec3(sin(uTime*0.7+aRand.x*6.2832),cos(uTime*0.6+aRand.y*6.2832),sin(uTime*0.5+aRand.z*6.2832));" +
        "p+=drift*(0.006+uChaos*(0.35+2.2*aRand.w));vec4 world=modelMatrix*vec4(p,1.0);vec4 mv=viewMatrix*world;gl_Position=projectionMatrix*mv;" +
        "gl_PointSize=uSize*uPR*(0.5+aRand.w)/-mv.z;vTone=tone;vMix=aRand.x;}",
      fragmentShader:
        "uniform float uOpacity;uniform vec3 uA,uB,uC,uAcc;varying float vTone,vMix;" +
        "void main(){float r=length(gl_PointCoord-0.5);if(r>0.5)discard;float soft=smoothstep(0.5,0.05,r);" +
        "float hi=clamp(vTone-0.7,0.0,1.0);vec3 warm=mix(mix(uA,uB,vMix),uC,hi);warm=mix(warm,uAcc,0.35);" +
        "gl_FragColor=vec4(warm,soft*uOpacity*clamp(0.16+vTone*0.6,0.0,1.2));}"
    });
    var points = new THREE.Points(geo, material);
    points.frustumCulled = false;
    group.add(points);

    var w = 0, h = 0;
    function resize() {
      var r = host.getBoundingClientRect(); w = r.width; h = r.height; if (!w || !h) return;
      var pr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
      uniforms.uPR.value = pr; uniforms.uSize.value = Math.max(7, Math.min(11, h / 22)); // finer grains, closer to the ocean card
      camera.aspect = w / h; camera.updateProjectionMatrix();
      // fit the sail to the card height and push it to the right empty area
      var viewH = 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360);
      var viewW = viewH * camera.aspect;
      var s = (viewH * 0.82) / 2.75; // sail model is ~2.75 units tall (a touch smaller)
      group.scale.setScalar(s);
      group.position.set(viewW * 0.32, viewH * 0.02, 0);
    }

    var clock = new THREE.Clock(), raf = 0, gathered = false, gatherT = 0;
    var visible = makeVisible(host, canvas);
    function frame() {
      raf = 0;
      var dt = Math.min(clock.getDelta(), 0.05);
      uniforms.uTime.value += dt;
      if (!REDUCED) {
        if (!gathered) { gatherT += dt; uniforms.uChaos.value = Math.max(0, 1 - gatherT / 2.4); if (gatherT > 2.6) gathered = true; }
        group.rotation.y = Math.sin(uniforms.uTime.value * 0.22) * 0.22;
      } else { uniforms.uChaos.value = 0; }
      renderer.render(scene, camera);
      if (!REDUCED && visible()) raf = requestAnimationFrame(frame);
    }
    function kick() { if (!w) resize(); if (!raf) { clock.getDelta(); raf = requestAnimationFrame(frame); } }

    resize();
    window.addEventListener("resize", resize);
    renderer.render(scene, camera);
    if (REDUCED) { uniforms.uChaos.value = 0; renderer.render(scene, camera); return; }
    wireLifecycle(host, canvas, kick, visible, function () { renderer.render(scene, camera); });
  }

  /* =========================================================================
     OCEAN RUN — the fish school, from the same instanced fish + shader
     ========================================================================= */
  function ocean(canvas) {
    var host = canvas.parentElement;
    import(THREE_URL).then(function (THREE) { buildOcean(THREE, canvas, host); }).catch(function () {});
  }
  function buildOcean(THREE, canvas, host) {
    var renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true, powerPreference: "low-power" }); }
    catch (e) { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setClearColor(0x000000, 0);
    var COUNT = 90, DIST = 40;
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
    camera.position.set(0, 0, DIST);
    var hw = 1, hh = 1, w = 1, h = 1;

    // ---- one fish: the project's exact geometry (body + forked tail + fins) ----
    var geo = (function () {
      var body = new THREE.SphereGeometry(0.5, 14, 10).toNonIndexed();
      body.scale(0.3, 0.4, 1);
      var pos = Array.from(body.attributes.position.array);
      var nor = Array.from(body.attributes.normal.array);
      var fin = new Array(pos.length / 3).fill(0);
      var a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
      var tri = function () {
        var v = Array.prototype.slice.call(arguments);
        a.fromArray(v, 0); b.fromArray(v, 3).sub(a); c.fromArray(v, 6).sub(a);
        var n = b.cross(c).normalize();
        pos.push.apply(pos, v); nor.push(n.x, n.y, n.z, n.x, n.y, n.z, n.x, n.y, n.z); fin.push(1, 1, 1);
      };
      tri(0, 0, -0.4, 0, 0.32, -0.8, 0, 0, -0.64);
      tri(0, 0, -0.4, 0, 0, -0.64, 0, -0.32, -0.8);
      tri(0, 0.17, 0.08, 0, 0.42, -0.14, 0, 0.15, -0.26);
      tri(0.12, -0.08, 0.15, 0.36, -0.2, -0.05, 0.12, -0.12, 0);
      tri(-0.12, -0.08, 0.15, -0.12, -0.12, 0, -0.36, -0.2, -0.05);
      var g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("aFin", new THREE.Float32BufferAttribute(fin, 1));
      return g;
    })();
    var seedA = new Float32Array(COUNT), goldA = new Float32Array(COUNT), beat = new Float32Array(COUNT);
    for (var i = 0; i < COUNT; i++) { seedA[i] = Math.random(); goldA[i] = Math.random() < 0.14 ? 1 : 0; }
    geo.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seedA, 1));
    geo.setAttribute("aGold", new THREE.InstancedBufferAttribute(goldA, 1));
    var beatAttr = new THREE.InstancedBufferAttribute(beat, 1); beatAttr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute("aBeat", beatAttr);

    var acc = rgbArr();
    var uni = {
      uT: { value: 0 }, uCyber: { value: 0 }, uDim: { value: 0 },
      uAccent: { value: new THREE.Color(acc[0] / 255, acc[1] / 255, acc[2] / 255) },
      uAccent3: { value: new THREE.Color(1.0, 0.72, 0.16) },
      uBg: { value: new THREE.Color("#000e23") }
    };
    // the project's exact fish shader (Classic countershading + gold + rim)
    var mat = new THREE.ShaderMaterial({
      uniforms: uni, side: THREE.DoubleSide,
      vertexShader:
        "uniform float uT;attribute float aSeed,aGold,aBeat,aFin;varying vec3 vN,vV;varying float vY,vGold,vFin,vFog;" +
        "void main(){vec3 p=position;float k=smoothstep(0.25,-0.8,p.z);p.x+=sin(p.z*5.0-uT*(7.0+aBeat*9.0)-aSeed*6.2832)*0.13*k;" +
        "mat4 mi=modelViewMatrix*instanceMatrix;vec4 mv=mi*vec4(p,1.0);vN=normalize(mat3(mi)*normal);vV=normalize(-mv.xyz);" +
        "vY=position.y;vGold=aGold;vFin=aFin;vFog=smoothstep(36.0,56.0,-mv.z);gl_Position=projectionMatrix*mv;}",
      fragmentShader:
        "uniform float uCyber,uDim;uniform vec3 uAccent,uAccent3,uBg;varying vec3 vN,vV;varying float vY,vGold,vFin,vFog;" +
        "void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;float fr=pow(1.0-abs(dot(n,normalize(vV))),2.0);" +
        "float light=0.5+0.6*clamp(n.y*0.7+0.45,0.0,1.0);vec3 back=mix(vec3(0.1,0.24,0.34),vec3(0.85,0.58,0.05),vGold);" +
        "vec3 belly=mix(vec3(0.84,0.91,0.95),vec3(1.0,0.88,0.42),vGold);vec3 c=mix(belly,back,smoothstep(-0.12,0.14,vY));" +
        "c=mix(c,back*1.3,vFin*0.55)*light+uAccent*fr*0.5;vec3 neon=mix(uAccent,uAccent3,vGold);" +
        "vec3 cy=vec3(0.01,0.02,0.05)+neon*(fr*1.7+0.1+vFin*0.35);c=mix(c,cy,uCyber);" +
        "c=mix(c,uBg,clamp(vFog*0.7+uDim*0.6,0.0,0.85));gl_FragColor=vec4(c,1.0-uDim*0.3);}"
    });
    var fish = new THREE.InstancedMesh(geo, mat, COUNT);
    fish.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    fish.frustumCulled = false;
    scene.add(fish);

    // marine snow, scaled down for a card
    var SNOW = 140, snowPos = new Float32Array(SNOW * 3);
    for (var s = 0; s < SNOW; s++) { snowPos[s * 3] = (Math.random() - 0.5) * 60; snowPos[s * 3 + 1] = (Math.random() - 0.5) * 36; snowPos[s * 3 + 2] = -22 + Math.random() * 36; }
    var snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPos, 3));
    var snow = new THREE.Points(snowGeo, new THREE.ShaderMaterial({
      uniforms: { uT: uni.uT, uAccent: uni.uAccent, uPR: { value: renderer.getPixelRatio() } },
      transparent: true, depthWrite: false,
      vertexShader:
        "uniform float uT,uPR;varying float vA,vR;void main(){vec3 p=position;float r=fract(sin(dot(p.xz,vec2(12.9898,78.233)))*43758.5453);" +
        "p.y=mod(p.y+20.0-uT*(0.25+r*0.5),40.0)-20.0;p.x+=sin(uT*0.3+r*30.0)*0.8;vec4 mv=modelViewMatrix*vec4(p,1.0);" +
        "vA=(0.16+0.3*r)*smoothstep(80.0,30.0,-mv.z);vR=r;gl_PointSize=(1.1+2.2*r)*uPR*34.0/-mv.z;gl_Position=projectionMatrix*mv;}",
      fragmentShader:
        "uniform vec3 uAccent;varying float vA,vR;void main(){float d=length(gl_PointCoord-0.5);if(d>0.5)discard;" +
        "vec3 c=mix(vec3(0.75,0.9,0.95),uAccent,0.25);gl_FragColor=vec4(c,vA*(1.0-d*2.0));}"
    }));
    snow.frustumCulled = false; scene.add(snow);

    // the swirl (bait-ball), confined to the card's right side
    var F = [];
    for (var j = 0; j < COUNT; j++) F.push({
      p: new THREE.Vector3((Math.random() - 0.5) * 40, (Math.random() - 0.5) * 26, (Math.random() - 0.5) * 16),
      v: new THREE.Vector3(), size: 0.8 + Math.random() * 0.6 + (goldA[j] ? 0.15 : 0),
      phase: Math.random() * TAU, orbit: 0.35 + Math.random() * 0.65, tilt: (Math.random() - 0.5) * 2,
      depth: -6 + Math.random() * 9, speed: 0.82 + Math.random() * 0.36
    });
    var center = new THREE.Vector3(), target = new THREE.Vector3(), tmp = new THREE.Vector3();
    var xAxisV = new THREE.Vector3(), yAxisV = new THREE.Vector3(), UP = new THREE.Vector3(0, 0.6, 0.8).normalize(), m = new THREE.Matrix4();

    function resize() {
      var r = host.getBoundingClientRect(); w = r.width; h = r.height; if (!w || !h) return;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
      hh = Math.tan(THREE.MathUtils.degToRad(20)) * DIST; hw = hh * camera.aspect;
    }

    var raf = 0, time = 0, last = performance.now();
    var visible = makeVisible(host, canvas);
    function step(dt) {
      time += dt;
      var view = Math.max(0.35, Math.min(1.15, hw / 24));
      center.set(hw * 0.5, 0, 0); // right side of the card
      for (var i2 = 0; i2 < COUNT; i2++) {
        var f = F[i2];
        var a = f.phase + time * 0.55 * f.speed, rr = (2.2 + f.orbit * 6) * view;
        target.set(center.x + Math.cos(a) * rr, center.y + Math.sin(a) * rr * 0.32 + f.tilt * 2.2 * view, Math.sin(a) * rr * 0.8 + f.depth * 0.3);
        tmp.copy(target).sub(f.p).multiplyScalar(2.2);
        var maxV = 14 * view; if (tmp.length() > maxV) tmp.setLength(maxV);
        f.v.lerp(tmp, Math.min(1, dt * 3.2));
        f.p.addScaledVector(f.v, dt);
        beat[i2] = 0.5 + 0.5 * Math.sin(time * 6 + f.phase);
        // orient along velocity, 3/4 view
        var dir = tmp.clone(); if (dir.lengthSq() < 1e-4) dir.set(0, 0, 1); dir.normalize();
        xAxisV.copy(UP).cross(dir).normalize(); yAxisV.copy(dir).cross(xAxisV).normalize();
        m.makeBasis(xAxisV, yAxisV, dir); m.scale(new THREE.Vector3(f.size, f.size, f.size)); m.setPosition(f.p);
        fish.setMatrixAt(i2, m);
      }
      fish.instanceMatrix.needsUpdate = true; beatAttr.needsUpdate = true;
      uni.uT.value = time;
    }
    function frame() {
      raf = 0;
      var now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!REDUCED) step(dt); else if (!F._once) { step(0.016); F._once = 1; }
      renderer.render(scene, camera);
      if (!REDUCED && visible()) raf = requestAnimationFrame(frame);
    }
    function kick() { if (hw === 1) resize(); if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }

    resize(); window.addEventListener("resize", resize);
    step(0.016); renderer.render(scene, camera);
    if (REDUCED) return;
    wireLifecycle(host, canvas, kick, visible, function () { renderer.render(scene, camera); });
  }

  /* =========================================================================
     HOLOGRAM — the About-page portrait: a tinted, scan-lined figure on a lit
     base with a projector beam. Pure 2D canvas (blend modes), file://-safe.
     ========================================================================= */
  function hologram(canvas) {
    var host = canvas.parentElement;
    var ctx = canvas.getContext("2d");
    var img = new Image();
    // Prefer the real photo (same as the intro hologram) — the hologram uses canvas blend modes only (no
    // pixel reads), so the full image works even on file://. Fall back to the embedded data URI.
    var src = canvas.dataset.awardImg || window.__AWARD_PORTRAIT;
    // no crossOrigin: setting it breaks a same-origin file:// load, and we never read pixels here
    var holo = null, glow = null, w = 0, h = 0, dpr = 1, box = null, raf = 0, t0 = 0, glitchAt = 2.5;
    var visible = makeVisible(host, canvas);
    var rgb = rgbArr();

    // the figure occupies the right ~42% of the card; the base sits under it
    function region() {
      var cw = canvas.width, ch = canvas.height;
      // a touch smaller, sitting low so the figure's feet meet the base near the card bottom
      var bw = Math.min(cw * 0.36, ch * 0.62), bh = ch * 0.84;
      var cx = cw * 0.76;
      return { x: cx - bw / 2, y: ch * 0.02, w: bw, h: bh };
    }
    function place(reg) {
      var sc = Math.min(reg.w / img.naturalWidth, (reg.h * 0.92) / img.naturalHeight);
      var dw = img.naturalWidth * sc, dh = img.naturalHeight * sc;
      return [reg.x + (reg.w - dw) / 2, reg.y + (reg.h - dh), dw, dh];
    }
    function build() {
      w = host.clientWidth; h = host.clientHeight;
      if (!w || !h || !img.naturalWidth) return false;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      var W = canvas.width, H = canvas.height, reg = region();
      box = place(reg);
      var col = "rgb(" + rgb + ")";
      var mk = function () { var c = document.createElement("canvas"); c.width = W; c.height = H; return c; };
      holo = mk(); var hx = holo.getContext("2d");
      if ("filter" in hx) hx.filter = "grayscale(1) contrast(1.25) brightness(1.15)";
      hx.drawImage(img, box[0], box[1], box[2], box[3]); hx.filter = "none";
      hx.globalCompositeOperation = "color"; hx.fillStyle = col; hx.fillRect(0, 0, W, H);
      hx.globalCompositeOperation = "screen"; hx.fillStyle = "rgba(" + rgb + ",0.22)"; hx.fillRect(0, 0, W, H);
      hx.globalCompositeOperation = "destination-in"; hx.drawImage(img, box[0], box[1], box[2], box[3]);
      // the lower half dissolves into the light, so the figure rises out of the base (not pasted on top of it)
      var fadeTop = box[1] + box[3] * 0.48;
      var fg = hx.createLinearGradient(0, fadeTop, 0, box[1] + box[3]);
      fg.addColorStop(0, "rgba(0,0,0,0)"); fg.addColorStop(1, "rgba(0,0,0,1)");
      hx.globalCompositeOperation = "destination-out"; hx.fillStyle = fg; hx.fillRect(0, fadeTop, W, H - fadeTop);
      var pitch = Math.max(2, Math.round(1.5 * dpr));
      hx.globalCompositeOperation = "destination-out"; hx.fillStyle = "rgba(0,0,0,0.55)";
      for (var y = 0; y < H; y += pitch * 2) hx.fillRect(0, y, W, pitch);
      hx.globalCompositeOperation = "source-over";
      glow = mk(); var gx = glow.getContext("2d");
      if ("filter" in gx) gx.filter = "blur(" + Math.round(9 * dpr) + "px)";
      gx.drawImage(img, box[0], box[1], box[2], box[3]); gx.filter = "none";
      gx.globalCompositeOperation = "source-in"; gx.fillStyle = col; gx.fillRect(0, 0, W, H);
      gx.globalCompositeOperation = "destination-out";
      var gg = gx.createLinearGradient(0, box[1] + box[3] * 0.45, 0, box[1] + box[3]);
      gg.addColorStop(0, "rgba(0,0,0,0)"); gg.addColorStop(1, "rgba(0,0,0,1)");
      gx.fillStyle = gg; gx.fillRect(0, 0, W, H);
      return true;
    }
    // ---- the full intro hologram field: dotted rings, traced star + hex, rising motes, lit scan band ----
    var rings = null, stars = null, motes = null, rkey = "", fspan = 0, rise = null, lastT = 0;
    function buildField(cx, cy, R0, Rmax) {
      var key = Math.round(R0) + "|" + Math.round(Rmax) + "|" + dpr;
      if (key === rkey) return; rkey = key;
      rings = [];
      var GAP = 11 * dpr;
      var count = Math.max(3, Math.floor((Rmax - R0) / GAP) + 1);
      for (var k = 0; k < count; k++) {
        var r = R0 + k * GAP;
        var n = Math.max(6, Math.round((TAU * r) / ((7 + k * 0.4) * dpr)));
        var fade = 1 - k / count, dir = k % 2 ? -1 : 1, speed = dir * (0.018 + (k % 3) * 0.006);
        for (var i = 0; i < n; i++) rings.push({ a: (i / n) * TAU, r: r, fade: fade, speed: speed, ph: Math.random() * TAU });
      }
      var trace = function (corners, step) {
        var out = [];
        for (var i = 0; i < corners.length; i++) {
          var pA = corners[i], pB = corners[(i + 1) % corners.length];
          var m = Math.max(1, Math.round(Math.hypot(pB[0] - pA[0], pB[1] - pA[1]) / step));
          for (var j = 0; j < m; j++) out.push([pA[0] + (pB[0] - pA[0]) * j / m, pA[1] + (pB[1] - pA[1]) * j / m]);
        }
        return out;
      };
      var poly = function (sides, r, rot) { var a = []; for (var i = 0; i < sides; i++) { var an = (rot || 0) + i / sides * TAU; a.push([Math.cos(an) * r, Math.sin(an) * r]); } return a; };
      var rs = R0 + (Rmax - R0) * 0.5;
      stars = [
        { pts: trace(poly(4, rs), 6 * dpr).concat(trace(poly(4, rs, Math.PI / 4), 6 * dpr)), speed: 0.045, alpha: 0.42 },
        { pts: trace(poly(6, R0 + (Rmax - R0) * 0.85), 7 * dpr), speed: -0.03, alpha: 0.26 }
      ];
      fspan = Rmax * 0.95;
      motes = [];
      var mn = Math.max(8, Math.round(fspan * 0.16));
      for (var mi = 0; mi < mn; mi++) motes.push({ x: (Math.random() * 2 - 1) * fspan, y: (Math.random() * 2 - 1) * fspan, v: (8 + Math.random() * 18) * dpr, s: (0.6 + Math.random() * 1.1) * dpr, ph: Math.random() * TAU });
    }
    function field(t, dt) {
      var W = canvas.width, H = canvas.height;
      var cx = box[0] + box[2] / 2, cy = box[1] + box[3] / 2;
      var R0 = Math.max(box[2], box[3]) * 0.5;
      var Rmax = Math.max(R0 + 16 * dpr, Math.min(cx - 6 * dpr, W - cx - 6 * dpr, cy - 6 * dpr, H - cy - 6 * dpr));
      buildField(cx, cy, R0, Rmax);
      var g = ctx.createRadialGradient(cx, cy, R0 * 0.4, cx, cy, Rmax);
      g.addColorStop(0, "rgba(" + rgb + ",0.08)"); g.addColorStop(1, "rgba(" + rgb + ",0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, Rmax, 0, TAU); ctx.fill();
      var sweep = REDUCED ? -2 : ((t % 5.5) / 5.5) * 2 - 1;
      var bandY = cy + sweep * Rmax * 1.1;
      var lit = function (y) { return Math.max(0, 1 - Math.abs(y - bandY) / (26 * dpr)); };
      rings.forEach(function (p) {
        var a = p.a + p.speed * t;
        var x = cx + Math.cos(a) * p.r, y = cy + Math.sin(a) * p.r;
        var tw = REDUCED ? 1 : 0.7 + 0.3 * Math.sin(t * 1.4 + p.ph);
        var al = Math.min(0.85, (0.08 + p.fade * 0.32) * tw + lit(y) * 0.45) * 0.5;
        ctx.fillStyle = "rgba(" + rgb + "," + al.toFixed(3) + ")";
        ctx.beginPath(); ctx.arc(x, y, (0.7 + p.fade * 0.5) * dpr, 0, TAU); ctx.fill();
      });
      stars.forEach(function (st2) {
        var rot = st2.speed * t, c = Math.cos(rot), sn = Math.sin(rot);
        st2.pts.forEach(function (pt, i) {
          var x = cx + pt[0] * c - pt[1] * sn, y = cy + pt[0] * sn + pt[1] * c;
          var flick = REDUCED ? 1 : 0.75 + 0.25 * Math.sin(t * 2 + i * 0.7);
          ctx.fillStyle = "rgba(" + rgb + "," + (Math.min(0.9, st2.alpha * flick + lit(y) * 0.5) * 0.5).toFixed(3) + ")";
          ctx.beginPath(); ctx.arc(x, y, 0.9 * dpr, 0, TAU); ctx.fill();
        });
      });
      motes.forEach(function (m) {
        if (!REDUCED) { m.y -= m.v * dt; if (m.y < -fspan) { m.y = fspan; m.x = (Math.random() * 2 - 1) * fspan; } }
        var d = Math.hypot(m.x, m.y) / fspan; if (d > 1) return;
        var al = (1 - d) * (0.35 + 0.35 * Math.sin(t * 1.8 + m.ph)) + lit(cy + m.y) * 0.3;
        if (al <= 0.02) return;
        ctx.fillStyle = "rgba(" + rgb + "," + Math.min(0.8, al).toFixed(3) + ")";
        ctx.beginPath(); ctx.arc(cx + m.x, cy + m.y, m.s, 0, TAU); ctx.fill();
      });
    }
    // ---- the projector pedestal (exact as the intro): cone, stacked discs, glowing ring, rising light ----
    function base(now, t) {
      var bx = box[0] + box[2] / 2;
      var rx = box[2] * 0.46, ry = rx * 0.17;
      var by = box[1] + box[3] - ry * 0.9;
      var pulse = REDUCED ? 1 : 0.85 + 0.15 * Math.sin(t * 2.4);
      var topY = box[1] - 20 * dpr;
      ctx.globalCompositeOperation = "lighter";
      var cone = ctx.createLinearGradient(0, by, 0, topY);
      cone.addColorStop(0, "rgba(" + rgb + "," + (0.22 * pulse).toFixed(3) + ")");
      cone.addColorStop(0.55, "rgba(" + rgb + ",0.06)"); cone.addColorStop(1, "rgba(" + rgb + ",0)");
      ctx.fillStyle = cone;
      ctx.beginPath(); ctx.moveTo(bx - rx, by); ctx.lineTo(bx - rx * 1.25, topY); ctx.lineTo(bx + rx * 1.25, topY); ctx.lineTo(bx + rx, by); ctx.closePath(); ctx.fill();
      ctx.globalCompositeOperation = "source-over";
      var gap = ry * 0.55;
      for (var k = 2; k >= 0; k--) {
        var y = by + k * gap, r = rx * (1 + k * 0.06);
        ctx.beginPath(); ctx.ellipse(bx, y, r, ry * (1 + k * 0.06), 0, 0, TAU);
        ctx.fillStyle = "rgba(4,18,28," + (0.92 - k * 0.1) + ")"; ctx.fill();
        ctx.lineWidth = 1 * dpr; ctx.strokeStyle = "rgba(" + rgb + "," + (0.35 - k * 0.08).toFixed(3) + ")"; ctx.stroke();
      }
      var face = ctx.createRadialGradient(bx, by, 0, bx, by, rx);
      face.addColorStop(0, "rgba(" + rgb + "," + (0.35 * pulse).toFixed(3) + ")"); face.addColorStop(1, "rgba(" + rgb + ",0.04)");
      ctx.beginPath(); ctx.ellipse(bx, by, rx * 0.92, ry * 0.92, 0, 0, TAU); ctx.fillStyle = face; ctx.fill();
      ctx.beginPath(); ctx.ellipse(bx, by, rx * 0.92, ry * 0.92, 0, 0, TAU);
      ctx.strokeStyle = "rgba(" + rgb + "," + (0.25 * pulse).toFixed(3) + ")"; ctx.lineWidth = 8 * dpr; ctx.stroke();
      ctx.strokeStyle = "rgba(" + rgb + "," + (0.95 * pulse).toFixed(3) + ")"; ctx.lineWidth = 2 * dpr; ctx.stroke();
      if (!rise) { rise = []; for (var ri = 0; ri < 30; ri++) rise.push({ u: Math.random(), x: Math.random() * 2 - 1, v: 0.12 + Math.random() * 0.2, s: (0.6 + Math.random() * 1.2) * dpr }); }
      ctx.globalCompositeOperation = "lighter";
      rise.forEach(function (m) {
        if (!REDUCED) { m.u += m.v * (1 / 60); if (m.u > 1) { m.u = 0; m.x = Math.random() * 2 - 1; } }
        var yy = by - m.u * box[3] * 0.75, xx = bx + m.x * rx * 0.85 * (1 + m.u * 0.2);
        ctx.fillStyle = "rgba(" + rgb + "," + ((1 - m.u) * 0.8).toFixed(3) + ")";
        ctx.beginPath(); ctx.arc(xx, yy, m.s, 0, TAU); ctx.fill();
      });
      if (!REDUCED) { var aa = t * 1.4; ctx.fillStyle = "rgba(255,255,255,0.9)"; ctx.beginPath(); ctx.arc(bx + Math.cos(aa) * rx * 0.92, by + Math.sin(aa) * ry * 0.92, 2.2 * dpr, 0, TAU); ctx.fill(); }
      ctx.globalCompositeOperation = "source-over";
    }
    function draw(now) {
      var W = canvas.width, H = canvas.height;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
      if (!holo) return;
      var t = REDUCED ? 0 : (now - t0) / 1000;
      var dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0.016; lastT = now;
      // 1. the hologram field behind the figure (additive glow)
      ctx.globalCompositeOperation = "lighter"; field(t, dt); ctx.globalCompositeOperation = "source-over";
      // 2. the figure, with flicker, a rare glitch and a scan band
      var fl = REDUCED ? 1 : 0.9 + 0.06 * Math.sin(t * 9) + 0.04 * Math.sin(t * 23);
      if (!REDUCED && (t % 5.3) < 0.08) fl *= 0.55;
      ctx.globalAlpha = fl; ctx.drawImage(holo, 0, 0);
      var glitching = !REDUCED && (t > glitchAt && t < glitchAt + 0.18);
      if (t > glitchAt + 0.18) glitchAt = t + 2.5 + Math.random() * 3;
      if (glitching) { for (var k = 0; k < 3; k++) { var y = Math.random() * H, sh = (6 + Math.random() * 18) * dpr, off = (Math.random() - 0.5) * 16 * dpr; ctx.clearRect(0, y, W, sh); ctx.drawImage(holo, 0, y, W, sh, off, y, W, sh); } }
      if (!REDUCED) {
        var byy = ((t % 4.2) / 4.2) * (H + 160 * dpr) - 80 * dpr;
        var g = ctx.createLinearGradient(0, byy - 40 * dpr, 0, byy + 40 * dpr);
        g.addColorStop(0, "rgba(" + rgb + ",0)"); g.addColorStop(0.5, "rgba(" + rgb + ",0.5)"); g.addColorStop(1, "rgba(" + rgb + ",0)");
        ctx.globalCompositeOperation = "source-atop"; ctx.fillStyle = g; ctx.fillRect(0, byy - 40 * dpr, W, 80 * dpr);
      }
      ctx.globalCompositeOperation = "destination-over"; ctx.globalAlpha = fl * 0.45; ctx.drawImage(glow, 0, 0);
      ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
      // 3. the projector pedestal on top (around the figure's foot)
      base(now, t); ctx.globalAlpha = 1;
    }
    function frame(now) { raf = 0; draw(now); if (!REDUCED && visible()) raf = requestAnimationFrame(frame); }
    function kick() { if (!holo) { if (!build()) return; t0 = performance.now(); } if (!raf) raf = requestAnimationFrame(frame); }

    function start() {
      t0 = performance.now();
      build(); // may fail while the tab is hidden (zero size); kick() rebuilds when it becomes visible
      wireLifecycle(host, canvas, kick, visible, function () { if (holo) draw(performance.now()); });
      if (visible()) kick();
    }
    img.onload = start;
    img.src = src;
    if (img.complete && img.naturalWidth) start();
    window.addEventListener("resize", function () { if (holo && build()) kick(); });
  }

  /* =========================================================================
     KOGBEE — a golden pollen + bee swarm orbiting a glowing hive core, in the
     product's amber/gold key. WebGL (same three build), scoped + lifecycle-managed.
     ========================================================================= */
  function kogbee(canvas) {
    var host = canvas.parentElement;
    import(THREE_URL).then(function (THREE) { buildKogbee(THREE, canvas, host); }).catch(function () {});
  }
  function buildKogbee(THREE, canvas, host) {
    var renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true, powerPreference: "low-power" }); }
    catch (e) { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(0, 0, 30);
    var group = new THREE.Group();
    scene.add(group);

    var GOLD = new THREE.Vector3(1.0, 0.72, 0.18);
    var CORE = new THREE.Vector3(1.0, 0.95, 0.72);
    var uT = { value: 0 }, uPR = { value: renderer.getPixelRatio() }, uChaos = { value: 1 };

    /* ---- 1) honeycomb grid + glowing hive core (one shader quad, additive) ---- */
    var hiveUni = { uT: uT, uGold: { value: GOLD }, uCore: { value: CORE } };
    var hiveMat = new THREE.ShaderMaterial({
      uniforms: hiveUni, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      vertexShader:
        "varying vec2 vW;void main(){vW=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
      fragmentShader:
        "precision highp float;uniform float uT;uniform vec3 uGold,uCore;varying vec2 vW;" +
        "vec4 getHex(vec2 p){vec2 s=vec2(1.0,1.7320508);vec4 hC=floor(vec4(p,p-vec2(0.5,1.0))/s.xyxy)+0.5;" +
        "vec4 h=vec4(p-hC.xy*s,p-(hC.zw+0.5)*s);" +
        "return dot(h.xy,h.xy)<dot(h.zw,h.zw)?vec4(h.xy,hC.xy):vec4(h.zw,hC.zw+vec2(0.5,1.0));}" +
        "float hexd(vec2 p){p=abs(p);return max(dot(p,vec2(0.5,0.8660254)),p.x);}" +
        "float hash(vec2 id){return fract(sin(dot(id,vec2(41.3,289.1)))*43758.5453);}" +
        "void main(){float freq=0.62;vec4 hx=getHex(vW*freq);float e=hexd(hx.xy);" +
        "float wall=smoothstep(0.42,0.5,e);vec2 id=hx.zw;" +
        "float tw=0.68+0.32*sin(uT*1.4+hash(id)*6.2831);" +
        "float d=length(vW);" +
        "float dadj=length(vec2(vW.x*0.5,vW.y));" +      // squash x so the grid reaches the right edge
        "float rad=smoothstep(26.0,1.0,dadj);" +         // honeycomb fills across to the right
        "float left=smoothstep(-9.0,-1.0,vW.x);" +       // fade out toward the card text
        "float cells=wall*tw*rad*left;" +
        "float fill=(1.0-wall)*rad*left*0.05;" +         // faint honey fill
        "float core=smoothstep(3.2,0.0,d);" +            // contained hive glow
        "float hh=hexd(vW/2.6);" +
        "float ring=smoothstep(0.045,0.0,abs(hh-0.5))*smoothstep(6.0,0.4,d);" + // crisp hive hexagon outline
        "vec3 col=uGold*(cells+fill)+mix(uGold,uCore,core)*core*1.35+uCore*ring*1.8;" +
        "float a=clamp(cells*0.95+fill+core*0.8+ring*0.95,0.0,1.0);" +
        "gl_FragColor=vec4(col,a);}"
    });
    var hivePlane = new THREE.Mesh(new THREE.PlaneGeometry(58, 26), hiveMat);
    hivePlane.frustumCulled = false; group.add(hivePlane);

    /* ---- 2) bees: textured sprites that flutter around the hive (alpha blend) ---- */
    function beeTexture() {
      var c = document.createElement("canvas"); c.width = c.height = 64; var x = c.getContext("2d");
      x.translate(32, 32);
      x.fillStyle = "rgba(255,255,255,0.32)"; // wings
      x.beginPath(); x.ellipse(-7, -11, 9, 6, -0.55, 0, TAU); x.fill();
      x.beginPath(); x.ellipse(7, -11, 9, 6, 0.55, 0, TAU); x.fill();
      var g = x.createLinearGradient(0, -12, 0, 22); // body
      g.addColorStop(0, "#ffd24a"); g.addColorStop(1, "#ef940a");
      x.fillStyle = g; x.beginPath(); x.ellipse(0, 3, 11, 16, 0, 0, TAU); x.fill();
      x.save(); x.beginPath(); x.ellipse(0, 3, 11, 16, 0, 0, TAU); x.clip(); // stripes clipped to body
      x.fillStyle = "rgba(34,20,3,0.92)";
      x.fillRect(-12, -7, 24, 3.4); x.fillRect(-12, 1, 24, 3.4); x.fillRect(-12, 9, 24, 3.4); x.restore();
      x.fillStyle = "#241603"; x.beginPath(); x.ellipse(0, -14, 5.5, 5, 0, 0, TAU); x.fill(); // head
      var t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; return t;
    }
    var BN = 74;
    var bpos = new Float32Array(BN * 3), brnd = new Float32Array(BN * 4), bsz = new Float32Array(BN);
    for (var j = 0; j < BN; j++) {
      var ba = Math.random() * TAU, br = 1.1 + Math.pow(Math.random(), 0.6) * 6.6;
      bpos[j * 3] = Math.cos(ba) * br * 1.7; bpos[j * 3 + 1] = Math.sin(ba) * br; bpos[j * 3 + 2] = (Math.random() - 0.5) * 2.4;
      brnd.set([Math.random(), Math.random(), Math.random(), Math.random()], j * 4);
      bsz[j] = 0.6 + Math.random() * 0.7;
    }
    var bgeo = new THREE.BufferGeometry();
    bgeo.setAttribute("position", new THREE.BufferAttribute(bpos, 3));
    bgeo.setAttribute("aRand", new THREE.BufferAttribute(brnd, 4));
    bgeo.setAttribute("aSize", new THREE.BufferAttribute(bsz, 1));
    var beeUni = { uT: uT, uPR: uPR, uChaos: uChaos, uTex: { value: beeTexture() } };
    var beeMat = new THREE.ShaderMaterial({
      uniforms: beeUni, transparent: true, depthWrite: false, depthTest: false, blending: THREE.NormalBlending,
      vertexShader:
        "uniform float uT,uPR,uChaos;attribute vec4 aRand;attribute float aSize;varying float vR;" +
        "void main(){vec3 p=position;float rad=length(p.xy);float base=atan(p.y,p.x);" +
        "float sp=0.10+aRand.x*0.32;float ang=base+uT*sp*(aRand.y>0.5?1.0:-1.0);" +
        "vec2 orb=vec2(cos(ang),sin(ang))*rad;float z=p.z+sin(uT*0.8+aRand.w*6.2832)*0.5;" +
        "vec3 q=vec3(orb,z);" +
        "q+=vec3(sin(uT*3.0+aRand.x*6.2832),cos(uT*2.6+aRand.y*6.2832),0.0)*(0.16+uChaos*4.2);" +
        "vec4 mv=modelViewMatrix*vec4(q,1.0);gl_Position=projectionMatrix*mv;" +
        "gl_PointSize=aSize*uPR*230.0/-mv.z;vR=aRand.z;}",
      fragmentShader:
        "uniform sampler2D uTex;varying float vR;" +
        "void main(){vec2 uv=gl_PointCoord;if(vR>0.5)uv.x=1.0-uv.x;vec4 t=texture2D(uTex,uv);" +
        "if(t.a<0.02)discard;gl_FragColor=vec4(t.rgb,t.a);}"
    });
    var bees = new THREE.Points(bgeo, beeMat); bees.frustumCulled = false; group.add(bees);

    /* ---- 3) light pollen dust for atmosphere (additive) ---- */
    var DN = 150;
    var dpos = new Float32Array(DN * 3), drnd = new Float32Array(DN * 4), dsz = new Float32Array(DN);
    for (var k = 0; k < DN; k++) {
      var da = Math.random() * TAU, dr = 0.6 + Math.pow(Math.random(), 0.7) * 7.2;
      dpos[k * 3] = Math.cos(da) * dr * 1.7; dpos[k * 3 + 1] = Math.sin(da) * dr; dpos[k * 3 + 2] = (Math.random() - 0.5) * 2.0;
      drnd.set([Math.random(), Math.random(), Math.random(), Math.random()], k * 4);
      dsz[k] = 0.3 + Math.random() * 0.6;
    }
    var dgeo = new THREE.BufferGeometry();
    dgeo.setAttribute("position", new THREE.BufferAttribute(dpos, 3));
    dgeo.setAttribute("aRand", new THREE.BufferAttribute(drnd, 4));
    dgeo.setAttribute("aSize", new THREE.BufferAttribute(dsz, 1));
    var dustUni = { uT: uT, uPR: uPR, uChaos: uChaos, uGold: { value: GOLD } };
    var dustMat = new THREE.ShaderMaterial({
      uniforms: dustUni, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      vertexShader:
        "uniform float uT,uPR,uChaos;attribute vec4 aRand;attribute float aSize;varying float vA;" +
        "void main(){vec3 p=position;float rad=length(p.xy);float base=atan(p.y,p.x);" +
        "float ang=base+uT*(0.06+aRand.x*0.18)*(aRand.y>0.5?1.0:-1.0);" +
        "vec2 orb=vec2(cos(ang),sin(ang))*rad;" +
        "vec3 q=vec3(orb,p.z)+vec3(sin(uT*1.6+aRand.x*6.28),cos(uT*1.4+aRand.y*6.28),0.0)*(0.2+uChaos*3.0);" +
        "vec4 mv=modelViewMatrix*vec4(q,1.0);gl_Position=projectionMatrix*mv;" +
        "gl_PointSize=aSize*uPR*70.0/-mv.z;vA=0.4+aRand.z*0.5;}",
      fragmentShader:
        "uniform vec3 uGold;varying float vA;" +
        "void main(){float d=length(gl_PointCoord-0.5);if(d>0.5)discard;float s=smoothstep(0.5,0.0,d);" +
        "gl_FragColor=vec4(uGold,s*vA*0.7);}"
    });
    var dust = new THREE.Points(dgeo, dustMat); dust.frustumCulled = false; group.add(dust);

    var w = 0, h = 0;
    function resize() {
      var r = host.getBoundingClientRect(); w = r.width; h = r.height; if (!w || !h) return;
      var pr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(pr); renderer.setSize(w, h, false); uPR.value = pr;
      camera.aspect = w / h; camera.updateProjectionMatrix();
      var viewH = 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360);
      var viewW = viewH * camera.aspect;
      var s = (viewH * 0.95) / 13; // hive composition ~13 units tall
      group.scale.setScalar(s);
      group.position.set(viewW * 0.17, 0, 0); // hive sits in the card's right area, grid fills to the edge
    }

    var clock = new THREE.Clock(), raf = 0, gathered = false, gatherT = 0;
    var visible = makeVisible(host, canvas);
    function frame() {
      raf = 0;
      var dt = Math.min(clock.getDelta(), 0.05);
      uT.value += dt;
      if (!REDUCED) {
        if (!gathered) { gatherT += dt; uChaos.value = Math.max(0, 1 - gatherT / 2.4); if (gatherT > 2.6) gathered = true; }
      } else { uChaos.value = 0; }
      renderer.render(scene, camera);
      if (!REDUCED && visible()) raf = requestAnimationFrame(frame);
    }
    function kick() { if (!w) resize(); if (!raf) { clock.getDelta(); raf = requestAnimationFrame(frame); } }

    resize(); window.addEventListener("resize", resize);
    renderer.render(scene, camera);
    if (REDUCED) { uChaos.value = 0; renderer.render(scene, camera); return; }
    wireLifecycle(host, canvas, kick, visible, function () { renderer.render(scene, camera); });
  }

  /* ---- shared lifecycle: play when the card is on screen / its tab is shown ---- */
  function wireLifecycle(host, canvas, kick, visible, paint) {
    document.addEventListener("visibilitychange", function () { if (!document.hidden) kick(); });
    var tab = document.querySelector('[data-bs-target="#pills-awards"]');
    if (tab) tab.addEventListener("shown.bs.tab", function () { setTimeout(kick, 60); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) kick(); }); }, { rootMargin: "100px" }).observe(host);
    }
    if (visible()) kick(); else paint && paint();
    setInterval(function () { if (visible()) kick(); }, 1800);
  }

  var MAKERS = { burj: burj, ocean: ocean, hologram: hologram, kogbee: kogbee };
  function init() {
    document.querySelectorAll("canvas[data-award-field]").forEach(function (c) {
      var m = MAKERS[c.dataset.awardField]; if (m) m(c);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
