/*!
 * error-field.js — interactive three.js particle field for the 404 / 500 pages.
 * The error code (e.g. "404") is sampled into a point cloud that drifts, breathes, glitches and
 * repels from the cursor. Colour comes from the canvas's data-error-rgb (the page theme accent).
 * Falls back to a static CSS number when WebGL is unavailable or the viewer prefers reduced motion.
 *
 * © 2026 Mohammad Azad
 */
(function () {
  "use strict";
  var REDUCED = !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: no-preference)").matches);
  var canvases = document.querySelectorAll("canvas.err-fx");
  if (!canvases.length) return;
  Array.prototype.forEach.call(canvases, function (c) { boot(c); });

  function fail() { document.documentElement.classList.add("err-no3d"); }

  function boot(canvas) {
    import("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js")
      .then(function (THREE) { run(THREE, canvas); })
      .catch(fail);
  }

  function run(THREE, canvas) {
    var code = (canvas.dataset.errorCode || "404").trim();
    var rgb = (canvas.dataset.errorRgb || "89,255,192").split(",").map(function (n) { return (+n) / 255; });
    var rgb2 = (canvas.dataset.errorRgb2 || canvas.dataset.errorRgb || "255,255,255").split(",").map(function (n) { return (+n) / 255; });

    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
    } catch (e) { fail(); return; }
    renderer.setClearColor(0x000000, 0);

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(60, 1, 0.1, 4000);
    camera.position.z = 620;

    var group = new THREE.Group();
    scene.add(group);

    var pts = null, geo = null, mat = null;
    var pos = null, home = null, vel = null, rnd = null, col = null, N = 0;

    // --- sample the code glyphs into target points ---
    function sample() {
      var off = document.createElement("canvas");
      var oc = off.getContext("2d");
      var FS = 320;                       // glyph pixel height used for sampling
      oc.font = "900 " + FS + "px 'Jura', 'Arial Black', system-ui, sans-serif";
      var tw = Math.ceil(oc.measureText(code).width);
      var pad = 40;
      off.width = tw + pad * 2;
      off.height = FS + pad * 2;
      oc.font = "900 " + FS + "px 'Jura', 'Arial Black', system-ui, sans-serif";
      oc.fillStyle = "#fff";
      oc.textBaseline = "middle";
      oc.textAlign = "center";
      oc.fillText(code, off.width / 2, off.height / 2);

      var W = off.width, H = off.height;
      var data = oc.getImageData(0, 0, W, H).data;
      var gap = 4;                        // sampling step -> density
      var list = [];
      for (var y = 0; y < H; y += gap) {
        for (var x = 0; x < W; x += gap) {
          if (data[(y * W + x) * 4 + 3] > 130) {
            // jitter a touch so the grid doesn't read as a mesh
            list.push([x + (Math.random() - 0.5) * gap, y + (Math.random() - 0.5) * gap]);
          }
        }
      }

      var SCALE = 1.2;                    // world units per sampled pixel-step
      var GLYPH = [];
      for (var i = 0; i < list.length; i++) {
        GLYPH.push([(list[i][0] - W / 2) * SCALE, (H / 2 - list[i][1]) * SCALE]);
      }

      var AMBIENT = Math.round(GLYPH.length * 0.22); // drifting motes around the glyphs
      N = GLYPH.length + AMBIENT;
      pos = new Float32Array(N * 3);
      home = new Float32Array(N * 3);
      vel = new Float32Array(N * 3);
      rnd = new Float32Array(N * 3);
      col = new Float32Array(N * 3);

      var spanX = W * SCALE, spanY = H * SCALE;
      for (var k = 0; k < N; k++) {
        var hx, hy, hz, glyph = k < GLYPH.length;
        if (glyph) { hx = GLYPH[k][0]; hy = GLYPH[k][1]; hz = (Math.random() - 0.5) * 36; }
        else {
          hx = (Math.random() - 0.5) * spanX * 1.5;
          hy = (Math.random() - 0.5) * spanY * 1.7;
          hz = (Math.random() - 0.5) * 420;
        }
        home[k * 3] = hx; home[k * 3 + 1] = hy; home[k * 3 + 2] = hz;
        // start scattered (assembles on load)
        pos[k * 3] = hx + (Math.random() - 0.5) * 1400;
        pos[k * 3 + 1] = hy + (Math.random() - 0.5) * 900;
        pos[k * 3 + 2] = hz + (Math.random() - 0.5) * 900;
        rnd[k * 3] = Math.random() * 6.283;
        rnd[k * 3 + 1] = 0.5 + Math.random();
        rnd[k * 3 + 2] = glyph ? 1 : 0;   // flag: is-glyph
        var mix = glyph ? Math.pow(Math.random(), 2) * 0.5 : 0.0; // some glyph points glow bright
        var amb = glyph ? 1 : 0.5 + Math.random() * 0.5;
        col[k * 3] = (rgb[0] + (rgb2[0] - rgb[0]) * mix) * amb;
        col[k * 3 + 1] = (rgb[1] + (rgb2[1] - rgb[1]) * mix) * amb;
        col[k * 3 + 2] = (rgb[2] + (rgb2[2] - rgb[2]) * mix) * amb;
      }

      if (geo) geo.dispose();
      geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
      if (!mat) {
        mat = new THREE.PointsMaterial({
          size: 3.4, vertexColors: true, transparent: true, opacity: 0.95,
          depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true
        });
      }
      if (pts) { group.remove(pts); }
      pts = new THREE.Points(geo, mat);
      group.add(pts);
      return { spanX: spanX, spanY: spanY };
    }

    var span = sample();

    // --- fit the camera so the glyphs fill ~78% of the viewport width ---
    function resize() {
      var r = canvas.getBoundingClientRect();
      var w = Math.max(1, r.width), h = Math.max(1, r.height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // choose camera distance so span.spanX maps to ~78% of the visible width
      var targetWorldW = span.spanX / 0.78;
      var visH, dist;
      var vFov = (camera.fov * Math.PI) / 180;
      // width-fit
      var distW = (targetWorldW / camera.aspect) / (2 * Math.tan(vFov / 2));
      // height-fit (don't let it overflow vertically on tall/narrow screens)
      var targetWorldH = span.spanY / 0.6;
      var distH = targetWorldH / (2 * Math.tan(vFov / 2));
      dist = Math.max(distW, distH);
      camera.position.z = Math.max(260, dist);
      camera.updateProjectionMatrix();
    }
    resize();

    // --- pointer -> world point on the z=0 plane ---
    var mouse = new THREE.Vector3(9999, 9999, 0);
    var haveMouse = false, mx = 0, my = 0;
    function toWorld(cx, cy) {
      var r = canvas.getBoundingClientRect();
      var ndcx = ((cx - r.left) / r.width) * 2 - 1;
      var ndcy = -(((cy - r.top) / r.height) * 2 - 1);
      mx = ndcx; my = ndcy;
      var v = new THREE.Vector3(ndcx, ndcy, 0.5).unproject(camera);
      var dir = v.sub(camera.position).normalize();
      var d = -camera.position.z / dir.z;
      return camera.position.clone().add(dir.multiplyScalar(d));
    }
    window.addEventListener("pointermove", function (e) {
      mouse.copy(toWorld(e.clientX, e.clientY)); haveMouse = true;
    }, { passive: true });
    window.addEventListener("pointerleave", function () { haveMouse = false; mouse.set(9999, 9999, 0); });

    var ro = ("ResizeObserver" in window) ? new ResizeObserver(function () { span = sample(); resize(); }) : null;
    if (ro) ro.observe(canvas); else window.addEventListener("resize", function () { span = sample(); resize(); });

    // --- animation ---
    var t = 0, raf = 0, last = performance.now();
    var REP = 150, REP2 = REP * REP;     // repel radius
    var glitchAt = 2.5;

    function frame(now) {
      raf = 0;
      var dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
      var arr = geo.attributes.position.array;
      var ease = REDUCED ? 1 : 0.06;
      var breathe = REDUCED ? 0 : 1;
      var glitch = (!REDUCED && t > glitchAt && t < glitchAt + 0.22);
      if (t > glitchAt + 0.22) glitchAt = t + 2 + Math.random() * 3.5;

      for (var k = 0; k < N; k++) {
        var i = k * 3;
        var tx = home[i], ty = home[i + 1], tz = home[i + 2];
        if (breathe) {
          var ph = rnd[i], sp = rnd[i + 1];
          tx += Math.sin(t * 0.6 * sp + ph) * 4;
          ty += Math.cos(t * 0.5 * sp + ph) * 4;
          tz += Math.sin(t * 0.8 * sp + ph) * (rnd[i + 2] > 0.5 ? 10 : 60);
        }
        // cursor repel (glyph points only, feels intentional)
        if (haveMouse && rnd[i + 2] > 0.5) {
          var dx = arr[i] - mouse.x, dy = arr[i + 1] - mouse.y;
          var d2 = dx * dx + dy * dy;
          if (d2 < REP2 && d2 > 0.01) {
            var f = (1 - d2 / REP2);
            var inv = f * 120 / Math.sqrt(d2);
            tx += dx * inv; ty += dy * inv;
          }
        }
        if (glitch && rnd[i + 2] > 0.5 && Math.random() < 0.06) tx += (Math.random() - 0.5) * 60;
        arr[i] += (tx - arr[i]) * ease;
        arr[i + 1] += (ty - arr[i + 1]) * ease;
        arr[i + 2] += (tz - arr[i + 2]) * ease;
      }
      geo.attributes.position.needsUpdate = true;
      if (!REDUCED) {
        group.rotation.y += ((mx * 0.22) - group.rotation.y) * 0.05;
        group.rotation.x += ((-my * 0.12) - group.rotation.x) * 0.05;
      }
      renderer.render(scene, camera);
      if (!REDUCED && !document.hidden) raf = requestAnimationFrame(frame);
    }

    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && !REDUCED && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    });

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { span = sample(); resize(); });
    }

    if (REDUCED) {
      // settle instantly and draw one static frame
      pos.set(home); geo.attributes.position.needsUpdate = true; renderer.render(scene, camera);
    } else {
      raf = requestAnimationFrame(frame);
    }
  }
})();
