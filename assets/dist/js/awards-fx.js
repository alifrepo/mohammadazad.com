/*!
 * Awards laurels field — standalone version of the About page's "laurels" particle field,
 * for the home page Awards tab. Binds to <canvas data-awards-fx> and animates:
 *   - slow turning gold rays behind the first award card
 *   - gold / accent hexagons and stars rising up the panel
 *   - a confetti burst when an award card ([data-am-award]) is pointed at or clicked
 * Pauses when its tab is hidden; respects prefers-reduced-motion (a still scatter, no motion).
 */
(function () {
  function start(cv) {
    var host = cv.parentElement; // the awards wrap
    var ctx = cv.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = 0, h = 0, raf = 0, last = 0, t = 0;
    var sparks = [], bursts = [], pending = null, next = 0;
    var still = window.matchMedia && !matchMedia("(prefers-reduced-motion: no-preference)").matches;

    var cards = [];
    function bindCards() {
      // Keep the card list for the background rays, but do NOT attach hover/click
      // confetti here: on the home page the award cards carry their own ambient
      // per-card effects (award-card-fx.js). Hover confetti stays on the About page only.
      cards = Array.prototype.slice.call(host.querySelectorAll("[data-am-award]"));
    }

    function accent() {
      var light = document.documentElement.getAttribute("data-theme") === "light";
      var rgb = (getComputedStyle(document.documentElement).getPropertyValue("--bs-primary-rgb").trim()) || "89,255,192";
      return {
        light: light,
        gold: light ? "176, 128, 20" : "212, 184, 114",
        ink: light ? "0, 120, 90" : rgb,
        k: light ? 1.5 : 1
      };
    }

    function size() {
      var r = host.getBoundingClientRect();
      w = r.width; h = r.height;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function rectOf(el) {
      var a = el.getBoundingClientRect(), b = cv.getBoundingClientRect();
      var x = a.left - b.left, y = a.top - b.top;
      return { x: x, y: y, w: a.width, h: a.height, cx: x + a.width / 2, cy: y + a.height / 2 };
    }

    function hex(x, y, r, rot) {
      ctx.beginPath();
      for (var i = 0; i < 6; i++) { var a = rot + i * 1.0472; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
      ctx.closePath(); ctx.fill();
    }
    function star(x, y, r, rot) {
      ctx.beginPath();
      for (var i = 0; i < 8; i++) { var rr = i % 2 ? r * 0.38 : r; var a = rot + i * (Math.PI / 4); ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
      ctx.closePath(); ctx.fill();
    }

    function draw(now) {
      raf = 0;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now; t += dt;
      var C = accent();
      var A = function (a) { return Math.min(1, a * C.k).toFixed(3); };
      var Q = function (a) { return A(a * 0.38); };
      ctx.clearRect(0, 0, w, h);

      // slow turning rays behind the first award
      var lead = cards[0] && cards[0].isConnected ? rectOf(cards[0]) : null;
      if (lead) {
        var cx = lead.x + Math.min(lead.w * 0.18, 120), cy = lead.cy, R = Math.max(lead.w, lead.h) * 0.9;
        var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
        g.addColorStop(0, "rgba(" + C.gold + ", " + Q(C.light ? 0.08 : 0.2) + ")");
        g.addColorStop(1, "rgba(" + C.gold + ", 0)");
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 0.06); ctx.fillStyle = g;
        for (var i = 0; i < 10; i++) { ctx.rotate((Math.PI * 2) / 10); ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, -0.07, 0.07); ctx.closePath(); ctx.fill(); }
        ctx.restore();
      }

      // rising sparks
      if (!still && now > next && sparks.length < 90) {
        next = now + 70;
        sparks.push({ x: Math.random() * w, y: h + 6, v: 18 + Math.random() * 34, sway: Math.random() * 6.3, s: 1 + Math.random() * 2.2, gold: Math.random() < 0.65, star: Math.random() < 0.3, life: 0 });
      }
      if (still && !sparks.length) {
        for (var j = 0; j < 60; j++) sparks.push({ x: Math.random() * w, y: Math.random() * h, v: 0, sway: Math.random() * 6.3, s: 1 + Math.random() * 2, gold: Math.random() < 0.65, star: Math.random() < 0.3, life: 0 });
      }
      sparks = sparks.filter(function (p) { return p.y > -10; });
      sparks.forEach(function (p) {
        p.life += dt; p.y -= p.v * dt;
        var x = p.x + Math.sin(p.sway + p.life * 1.3) * 10;
        var up = 1 - p.y / h, tw = 0.55 + Math.sin(p.life * 4 + p.sway) * 0.45;
        ctx.fillStyle = "rgba(" + (p.gold ? C.gold : C.ink) + ", " + Q((0.15 + (1 - up) * 0.45) * tw) + ")";
        if (p.star) star(x, p.y, p.s * 2.2, p.life); else hex(x, p.y, p.s, p.life);
      });

      // confetti burst from a card that was pointed at
      if (pending && pending.isConnected) {
        var r = rectOf(pending); pending = null;
        for (var b = 0; b < 46; b++) {
          var ang = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, v = 120 + Math.random() * 200;
          bursts.push({ x: r.x + Math.random() * r.w, y: r.y + 4, vx: Math.cos(ang) * v * 0.6, vy: Math.sin(ang) * v, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10, s: 2 + Math.random() * 3, gold: Math.random() < 0.6, star: Math.random() < 0.45, life: 0, max: 1.2 + Math.random() * 0.8 });
        }
      }
      bursts = bursts.filter(function (b) { return b.life < b.max; });
      bursts.forEach(function (b) {
        b.life += dt; b.vy += 300 * dt; b.vx *= Math.pow(0.4, dt);
        b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vr * dt;
        var fade = 1 - b.life / b.max;
        ctx.fillStyle = "rgba(" + (b.gold ? C.gold : C.ink) + ", " + A(0.9 * fade) + ")";
        if (b.star) star(b.x, b.y, b.s * 1.6, b.rot); else hex(b.x, b.y, b.s, b.rot);
      });

      if (running()) raf = requestAnimationFrame(draw);
    }

    function visible() {
      if (document.hidden) return false;
      var pane = cv.closest(".tab-pane");
      if (pane && !pane.classList.contains("active")) return false;
      var r = host.getBoundingClientRect();
      return r.width > 0 && r.bottom > 0 && r.top < innerHeight;
    }
    function running() { return !still && visible(); }
    function kick() { bindCards(); size(); if (!raf) { last = 0; raf = requestAnimationFrame(draw); } }

    // start when the Awards tab is shown, pause when hidden
    size(); bindCards();
    if (still) { draw(performance.now()); }
    else {
      var tab = document.querySelector('[data-bs-target="#pills-awards"]');
      if (tab) tab.addEventListener("shown.bs.tab", kick);
      document.addEventListener("visibilitychange", function () { if (!document.hidden) kick(); });
      window.addEventListener("resize", function () { size(); });
      if (visible()) kick();
      // in case the pane is opened by other means, re-check periodically
      setInterval(function () { if (running() && !raf) kick(); }, 1500);
    }
    window.addEventListener("themechange", function () { if (still) { ctx.clearRect(0, 0, w, h); sparks = []; draw(performance.now()); } });
  }

  function init() {
    document.querySelectorAll("[data-awards-fx]").forEach(start);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
