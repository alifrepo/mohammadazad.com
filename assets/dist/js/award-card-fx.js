/*!
 * Award card ambient effects — a per-card canvas that fills the empty side of each award card
 * with a celebration themed to the project. Always running (not hover-triggered), so it does not
 * clash with the panel's hover confetti. Pauses off-screen / on hidden tabs; respects reduced motion.
 *
 *   data-award-fx="portrait"  -> the maker's photo built from drifting hexagon particles (+ sparks)
 *   data-award-fx="fireworks" -> a Burj Al Arab sail with fireworks bursting above it
 *   data-award-fx="fish"      -> a happy shoal of fish with rising celebration bubbles
 *
 * Colours follow the page accent (--bs-primary-rgb) with gold (Web Guru) highlights.
 */
(function () {
  var REDUCED = window.matchMedia && !matchMedia("(prefers-reduced-motion: no-preference)").matches;
  var TAU = Math.PI * 2;

  function accent() {
    var v = getComputedStyle(document.documentElement).getPropertyValue("--bs-primary-rgb").trim();
    return v || "89,255,192";
  }
  function hexPath(ctx, x, y, r, rot) {
    ctx.beginPath();
    for (var i = 0; i < 6; i++) { var a = (rot || 0) + i * 1.0472; var hx = x + Math.cos(a) * r, hy = y + Math.sin(a) * r; i ? ctx.lineTo(hx, hy) : ctx.moveTo(hx, hy); }
    ctx.closePath();
  }

  /* ---------------- Portrait: photo made of hexagons ---------------- */
  function portrait(canvas) {
    var pts = [], ready = false, t0 = 0, cx = 0, cyt = 0;
    // Prefer the inlined data URI (works on file://); fall back to the file path.
    var src = window.__AWARD_PORTRAIT || canvas.dataset.awardImg;
    var img = new Image();
    if (!window.__AWARD_PORTRAIT) img.crossOrigin = "anonymous";
    var W = 0, H = 0;
    function build(w, h) {
      W = w; H = h;
      if (!img.complete || !img.naturalWidth) return;
      // fit the photo into the right ~42% of the card
      var boxW = Math.min(w * 0.34, 165), boxH = h * 0.94;
      var scale = Math.min(boxW / img.naturalWidth, boxH / img.naturalHeight);
      var dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
      cx = w * 0.82 - dw / 2; cyt = (h - dh) / 2;
      var off = document.createElement("canvas");
      var sw = Math.max(1, Math.round(dw)), sh = Math.max(1, Math.round(dh));
      off.width = sw; off.height = sh;
      var o = off.getContext("2d");
      o.drawImage(img, 0, 0, sw, sh);
      var data;
      try { data = o.getImageData(0, 0, sw, sh).data; } catch (e) { return; }
      var step = 5;
      pts = [];
      for (var y = 0; y < sh; y += step) {
        for (var x = 0; x < sw; x += step) {
          var i = (y * sw + x) * 4;
          var al = data[i + 3];
          if (al < 70) continue;
          var lum = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114);
          pts.push({
            tx: cx + x, ty: cyt + y,
            x: cx + x + (Math.random() - 0.5) * w, y: cyt + y + (Math.random() - 0.5) * h,
            r: step * 0.42 + (lum / 255) * 1.2,
            col: data[i] + "," + data[i + 1] + "," + data[i + 2],
            a: Math.min(1, al / 255), ph: Math.random() * TAU, rot: Math.random() * TAU
          });
        }
      }
      ready = true;
    }
    img.onload = function () { build(W, H); };
    if (src) img.src = src;
    return {
      resize: build,
      frame: function (ctx, w, h, dt, now) {
        if (!ready) return;
        if (!t0) t0 = now;
        var assemble = REDUCED ? 1 : Math.min(1, (now - t0) / 1100);
        var acc = accent();
        for (var i = 0; i < pts.length; i++) {
          var p = pts[i];
          if (!REDUCED) {
            var k = 0.08 + 0.1 * assemble;
            // drift toward the target, plus a tiny steady float so it stays alive without blurring the face
            p.x += (p.tx + Math.sin(now / 1100 + p.ph) * 0.6 - p.x) * k;
            p.y += (p.ty + Math.cos(now / 1200 + p.ph) * 0.6 - p.y) * k;
            p.rot += dt * 0.25;
          } else { p.x = p.tx; p.y = p.ty; }
          var tw = 0.8 + Math.sin(now / 600 + p.ph) * 0.2;
          // most hexes carry the photo's own colour; a few glow in the accent for the "celebration"
          var useAcc = (i % 11 === 0);
          ctx.fillStyle = "rgba(" + (useAcc ? acc : p.col) + "," + (p.a * tw * (useAcc ? 1 : 0.92)).toFixed(3) + ")";
          hexPath(ctx, p.x, p.y, p.r, p.rot); ctx.fill();
        }
        // rising sparks of celebration
        if (!REDUCED) {
          for (var s = 0; s < 6; s++) {
            var sy = h - ((now / 12 + s * 90) % (h + 40)) + 20;
            var sx = cx + ((s * 53 + now / 40) % Math.min(w * 0.42, 190));
            ctx.fillStyle = "rgba(" + acc + "," + (0.12 + 0.1 * Math.sin(now / 300 + s)).toFixed(3) + ")";
            hexPath(ctx, sx, sy, 1.8, now / 400 + s); ctx.fill();
          }
        }
      }
    };
  }

  /* ---------------- Fireworks over the Burj Al Arab ----------------
     The sail is drawn as a field of fine particles (like the project page's
     dot-matrix sail) with fireworks bursting above it. */
  function fireworks(canvas) {
    var rockets = [], sparks = [], next = 0;
    var dots = null, DW = 0, DH = 0, bx = 0, byTip = 0;
    var GOLD = "212,184,114";

    // build a point cloud shaped like the Burj Al Arab sail, confined to the right of the card
    function buildSail(w, h) {
      DW = w; DH = h;
      var bh = Math.min(h * 0.72, 180), bw = bh * 0.46;
      var baseX = w * 0.80, baseY = h * 0.99;      // bottom of the mast
      bx = baseX; byTip = baseY - bh;
      // the sail is the area between the straight mast (left) and a billowing curve (right)
      function mastX() { return baseX - bw * 0.06; }
      function curveX(ty) {
        // ty 0 at tip (top) -> 1 at base (bottom); bezier-ish billow
        var t = ty;
        var c = 3 * (1 - t) * (1 - t) * t * (bw * 1.0) + 3 * (1 - t) * t * t * (bw * 0.95) + t * t * t * (bw * 0.28);
        return mastX() + c;
      }
      dots = [];
      var rows = 26;
      for (var r = 0; r <= rows; r++) {
        var ty = r / rows;
        var yy = byTip + ty * bh;
        var xL = mastX(), xR = curveX(ty);
        var span = xR - xL;
        var cols = Math.max(1, Math.round(span / 6));
        for (var c = 0; c <= cols; c++) {
          var xx = xL + (c / cols) * span;
          // thin the interior a little for a lighter, dotty look; keep edges denser
          var edge = (c === 0 || c === cols || r === rows);
          if (!edge && Math.random() < 0.28) continue;
          dots.push({ x: xx, y: yy, ph: Math.random() * TAU, edge: edge, up: 1 - ty });
        }
      }
    }
    function launch(w, h) {
      rockets.push({ x: bx + (Math.random() - 0.3) * w * 0.3, y: h, vy: -(h * 0.55 + Math.random() * h * 0.3), peak: (byTip) - h * (0.02 + Math.random() * 0.18) });
    }
    function burst(x, y, acc) {
      var n = 30 + (Math.random() * 16 | 0);
      var gold = Math.random() < 0.5;
      for (var i = 0; i < n; i++) {
        var a = (i / n) * TAU, sp = 40 + Math.random() * 95;
        sparks.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: 0.9 + Math.random() * 0.8, col: gold ? GOLD : acc, s: 1.2 + Math.random() * 1.5 });
      }
    }
    function drawSail(ctx, now, acc) {
      if (!dots) return;
      for (var i = 0; i < dots.length; i++) {
        var d = dots[i];
        var tw = 0.5 + Math.sin(now / 520 + d.ph) * 0.5;
        var a = (d.edge ? 0.6 : 0.3) * (0.4 + d.up * 0.6) * (0.5 + tw * 0.5);
        ctx.fillStyle = "rgba(" + (d.edge ? GOLD : acc) + "," + a.toFixed(3) + ")";
        var jx = REDUCED ? 0 : Math.sin(now / 900 + d.ph) * 0.5;
        ctx.beginPath(); ctx.arc(d.x + jx, d.y, d.edge ? 1.5 : 1.15, 0, TAU); ctx.fill();
      }
    }
    return {
      resize: buildSail,
      frame: function (ctx, w, h, dt, now) {
        if (!dots || DW !== w || DH !== h) buildSail(w, h);
        var acc = accent();
        drawSail(ctx, now, acc);
        if (REDUCED) {
          if (!sparks.length) { burst(bx, byTip - h * 0.1, acc); burst(bx + w * 0.08, byTip + h * 0.08, acc); }
        } else {
          if (now > next) { next = now + 600 + Math.random() * 650; launch(w, h); if (Math.random() < 0.5) burst(bx, byTip - 4, acc); }
          for (var r = rockets.length - 1; r >= 0; r--) {
            var k = rockets[r];
            k.vy += 120 * dt; k.y += k.vy * dt;
            ctx.fillStyle = "rgba(" + GOLD + ",0.9)"; ctx.beginPath(); ctx.arc(k.x, k.y, 1.6, 0, TAU); ctx.fill();
            if (k.vy >= 0 || k.y <= k.peak) { burst(k.x, k.y, acc); rockets.splice(r, 1); }
          }
        }
        for (var i = sparks.length - 1; i >= 0; i--) {
          var p = sparks[i];
          p.life += dt; if (p.life >= p.max) { sparks.splice(i, 1); continue; }
          if (!REDUCED) { p.vy += 60 * dt; p.vx *= Math.pow(0.5, dt); p.x += p.vx * dt; p.y += p.vy * dt; }
          var fade = 1 - p.life / p.max;
          ctx.fillStyle = "rgba(" + p.col + "," + (0.9 * fade).toFixed(3) + ")";
          ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, TAU); ctx.fill();
        }
      }
    };
  }

  /* ---------------- Happy shoal of fish ---------------- */
  function fish(canvas) {
    var school = [], bubbles = [], inited = false;
    function init(w, h) {
      school = []; bubbles = [];
      // the Ocean Run fish palette (the fifteen fish's Cyber colours)
      var cols = ["0,229,255", "58,123,255", "255,43,214", "182,255,0", "125,255,240", "255,106,43", "255,194,26", "255,51,68"];
      for (var i = 0; i < 14; i++) {
        var acc = Math.random() < 0.35;
        school.push({
          x: w * (0.56 + Math.random() * 0.42), y: h * (0.12 + Math.random() * 0.76),
          dir: Math.random() < 0.5 ? 1 : -1, v: 14 + Math.random() * 26, s: 5 + Math.random() * 7,
          ph: Math.random() * TAU, acc: acc, col: acc ? null : cols[i % cols.length], bob: 6 + Math.random() * 10
        });
      }
      for (var b = 0; b < 16; b++) bubbles.push({ x: w * (0.56 + Math.random() * 0.42), y: Math.random() * h, v: 10 + Math.random() * 20, r: 1 + Math.random() * 2.2, ph: Math.random() * TAU });
      inited = true;
    }
    function drawFish(ctx, f, now, acc) {
      var col = f.acc ? acc : f.col;
      var wig = Math.sin(now / 180 + f.ph) * 0.4;
      ctx.save();
      ctx.translate(f.x, f.y + Math.sin(now / 500 + f.ph) * 1.5);
      ctx.scale(f.dir, 1);
      ctx.fillStyle = "rgba(" + col + ",0.85)";
      // body
      ctx.beginPath();
      ctx.ellipse(0, 0, f.s, f.s * 0.55, 0, 0, TAU); ctx.fill();
      // tail
      ctx.beginPath();
      ctx.moveTo(-f.s * 0.8, 0);
      ctx.lineTo(-f.s * 1.5, -f.s * 0.5 + wig * f.s);
      ctx.lineTo(-f.s * 1.5, f.s * 0.5 + wig * f.s);
      ctx.closePath(); ctx.fill();
      // eye
      ctx.fillStyle = "rgba(4,19,34,0.9)";
      ctx.beginPath(); ctx.arc(f.s * 0.45, -f.s * 0.12, f.s * 0.12, 0, TAU); ctx.fill();
      ctx.restore();
    }
    return {
      resize: init,
      frame: function (ctx, w, h, dt, now) {
        if (!inited) init(w, h);
        var acc = accent();
        for (var b = 0; b < bubbles.length; b++) {
          var u = bubbles[b];
          if (!REDUCED) { u.y -= u.v * dt; if (u.y < -4) { u.y = h + 4; u.x = w * (0.56 + Math.random() * 0.42); } }
          var ux = u.x + Math.sin(now / 500 + u.ph) * 4;
          ctx.strokeStyle = "rgba(" + acc + ",0.3)"; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(ux, u.y, u.r, 0, TAU); ctx.stroke();
        }
        for (var i = 0; i < school.length; i++) {
          var f = school[i];
          if (!REDUCED) {
            f.x += f.dir * f.v * dt;
            if (f.dir > 0 && f.x > w * 1.02) { f.x = w * 0.54; f.y = h * (0.12 + Math.random() * 0.76); }
            if (f.dir < 0 && f.x < w * 0.52) { f.x = w; f.y = h * (0.12 + Math.random() * 0.76); }
          }
          drawFish(ctx, f, now, acc);
        }
      }
    };
  }

  var MAKERS = { portrait: portrait, fireworks: fireworks, fish: fish };

  function run(canvas) {
    var type = canvas.dataset.awardFx;
    var make = MAKERS[type];
    if (!make) return;
    var host = canvas.parentElement;
    var ctx = canvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2), w = 0, h = 0, raf = 0, last = 0;
    var eff = make(canvas);
    function size() {
      var r = host.getBoundingClientRect();
      w = r.width; h = r.height;
      if (!w || !h) return;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (eff.resize) eff.resize(w, h);
    }
    function visible() {
      if (document.hidden) return false;
      var pane = canvas.closest(".tab-pane");
      if (pane && !pane.classList.contains("active")) return false;
      var r = host.getBoundingClientRect();
      return r.width > 0 && r.bottom > -40 && r.top < innerHeight + 40;
    }
    function loop(now) {
      raf = 0;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now;
      ctx.clearRect(0, 0, w, h);
      eff.frame(ctx, w, h, dt, now);
      if (!REDUCED && visible()) raf = requestAnimationFrame(loop);
    }
    function kick() { if (!w) size(); if (!raf) { last = 0; raf = requestAnimationFrame(loop); } }

    size();
    if (REDUCED) { requestAnimationFrame(function (n) { ctx.clearRect(0, 0, w, h); eff.frame(ctx, w, h, 0.016, n); }); return; }
    window.addEventListener("resize", function () { size(); });
    document.addEventListener("visibilitychange", function () { if (!document.hidden) kick(); });
    var tab = document.querySelector('[data-bs-target="#pills-awards"]');
    if (tab) tab.addEventListener("shown.bs.tab", kick);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) kick(); }); }, { rootMargin: "80px" }).observe(host);
    }
    if (visible()) kick();
    setInterval(function () { if (visible() && !raf) kick(); }, 1600);
    window.addEventListener("themechange", function () { if (!raf) kick(); });
  }

  function init() { document.querySelectorAll("canvas[data-award-fx]").forEach(run); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
