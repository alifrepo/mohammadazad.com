/*!
 * philosophy-fields.js — a small, content-matched particle field behind each Philosophy card.
 *   data-phi-field="clarity" (THINK CLEARLY)  — scattered motes drift into sharp focus and back out
 *   data-phi-field="grid"    (DESIGN CONSISTENTLY) — motes snap onto a regular lattice, then release
 *   data-phi-field="code"    (BUILD CONFIDENTLY)   — a soft column rain of code glyphs
 * Theme colour comes from --bs-primary-rgb, so it follows light/dark automatically. Paused when
 * off-screen, and rendered static when the viewer prefers reduced motion.
 */
(function () {
  "use strict";
  var nodes = document.querySelectorAll("canvas.phi-fx");
  if (!nodes.length) return;
  var REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var TAU = Math.PI * 2;

  function primaryRGB() {
    var v = getComputedStyle(document.documentElement).getPropertyValue("--bs-primary-rgb");
    v = (v || "").trim();
    return v || "77, 238, 165";
  }

  Array.prototype.forEach.call(nodes, function (canvas) { new Field(canvas); });

  function Field(canvas) {
    var ctx = canvas.getContext("2d");
    var host = canvas.parentElement;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var kind = canvas.dataset.phiField || "clarity";
    var W = 0, H = 0, raf = 0, visible = false, built = false, t0 = performance.now();
    var items = null, cols = null, rgb = primaryRGB();

    function resize() {
      var r = host.getBoundingClientRect();
      var w = Math.max(1, Math.round(r.width * dpr));
      var h = Math.max(1, Math.round(r.height * dpr));
      if (w === W && h === H) return;
      W = canvas.width = w; H = canvas.height = h;
      built = false;
    }

    function build() {
      rgb = primaryRGB();
      if (kind === "clarity") {
        var n = Math.max(26, Math.min(70, Math.round((W * H) / (6000 * dpr))));
        items = [];
        for (var i = 0; i < n; i++) {
          items.push({
            hx: Math.random() * W, hy: Math.random() * H,
            ox: (Math.random() * 2 - 1), oy: (Math.random() * 2 - 1),
            amp: (10 + Math.random() * 26) * dpr, ph: Math.random() * TAU,
            sp: 0.5 + Math.random() * 0.8, r: (0.8 + Math.random() * 1.1) * dpr
          });
        }
      } else if (kind === "grid") {
        var gap = 26 * dpr;
        var colsN = Math.max(3, Math.round(W / gap)), rowsN = Math.max(3, Math.round(H / gap));
        var ox = (W - (colsN - 1) * gap) / 2, oy = (H - (rowsN - 1) * gap) / 2;
        items = []; cols = { gap: gap, ox: ox, oy: oy, cols: colsN, rows: rowsN };
        for (var r2 = 0; r2 < rowsN; r2++) {
          for (var c = 0; c < colsN; c++) {
            items.push({
              gx: ox + c * gap, gy: oy + r2 * gap,
              sx: Math.random() * W, sy: Math.random() * H,
              ph: (c + r2) * 0.18, sz: (1 + Math.random() * 0.8) * dpr
            });
          }
        }
      } else { // code
        var colW = 15 * dpr;
        var nC = Math.max(4, Math.round(W / colW));
        cols = [];
        for (var k = 0; k < nC; k++) {
          cols.push({
            x: (k + 0.5) * (W / nC),
            y: Math.random() * H,
            sp: (26 + Math.random() * 44) * dpr,
            step: (13 + Math.random() * 4) * dpr,
            len: 5 + Math.floor(Math.random() * 6),
            glyph: []
          });
        }
      }
      built = true;
    }

    var GLYPHS = "01<>/{}=;()[]#$+*".split("");

    function draw(t, dt) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (!built) build();

      if (kind === "clarity") {
        // a slow "focus" pulse: 0 = scattered & soft, 1 = converged & sharp
        var focus = REDUCED ? 0.85 : 0.5 + 0.5 * Math.sin(t * 0.5);
        var ease = focus * focus * (3 - 2 * focus);
        for (var i = 0; i < items.length; i++) {
          var p = items[i];
          var wob = REDUCED ? 0 : (1 - ease) * p.amp;
          var x = p.hx + p.ox * wob + (REDUCED ? 0 : Math.cos(t * p.sp + p.ph) * wob * 0.3);
          var y = p.hy + p.oy * wob + (REDUCED ? 0 : Math.sin(t * p.sp + p.ph) * wob * 0.3);
          var rad = p.r * (1 + (1 - ease) * 1.6);
          var al = 0.12 + ease * 0.5;
          ctx.fillStyle = "rgba(" + rgb + "," + al.toFixed(3) + ")";
          ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.fill();
        }
        // a focus ring that tightens as things sharpen
        var cx = W / 2, cy = H / 2, R = Math.min(W, H) * (0.46 - ease * 0.12);
        ctx.strokeStyle = "rgba(" + rgb + "," + (0.05 + ease * 0.14).toFixed(3) + ")";
        ctx.lineWidth = 1 * dpr; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke();

      } else if (kind === "grid") {
        // snap onto the lattice, hold, release — "systems, not just screens"
        var a = REDUCED ? 0.9 : 0.5 + 0.5 * Math.sin(t * 0.45);
        var e = a * a * (3 - 2 * a);
        // faint lattice lines appear as things snap
        ctx.strokeStyle = "rgba(" + rgb + "," + (e * 0.10).toFixed(3) + ")";
        ctx.lineWidth = 1 * dpr;
        if (cols && e > 0.02) {
          for (var c = 0; c < cols.cols; c++) {
            var gx = cols.ox + c * cols.gap;
            ctx.beginPath(); ctx.moveTo(gx, cols.oy); ctx.lineTo(gx, cols.oy + (cols.rows - 1) * cols.gap); ctx.stroke();
          }
          for (var r3 = 0; r3 < cols.rows; r3++) {
            var gy = cols.oy + r3 * cols.gap;
            ctx.beginPath(); ctx.moveTo(cols.ox, gy); ctx.lineTo(cols.ox + (cols.cols - 1) * cols.gap, gy); ctx.stroke();
          }
        }
        for (var j = 0; j < items.length; j++) {
          var g = items[j];
          var le = Math.max(0, Math.min(1, e * 1.1 - 0 + 0)); // shared ease
          var jit = REDUCED ? 0 : (1 - le) * 2 * dpr * Math.sin(t * 1.3 + g.ph);
          var x2 = g.sx + (g.gx - g.sx) * le + jit;
          var y2 = g.sy + (g.gy - g.sy) * le + jit;
          var al2 = 0.14 + le * 0.5;
          ctx.fillStyle = "rgba(" + rgb + "," + al2.toFixed(3) + ")";
          ctx.fillRect(x2 - g.sz, y2 - g.sz, g.sz * 2, g.sz * 2);
        }

      } else { // code rain — "turn ideas into real products"
        ctx.font = (13 * dpr) + "px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        for (var k = 0; k < cols.length; k++) {
          var col = cols[k];
          if (!REDUCED) {
            col.y += col.sp * dt;
            if (col.y - col.len * col.step > H) { col.y = -Math.random() * H * 0.4; col.glyph = []; }
          }
          for (var s = 0; s < col.len; s++) {
            var gy2 = col.y - s * col.step;
            if (gy2 < -col.step || gy2 > H + col.step) continue;
            if (!col.glyph[s] || (!REDUCED && Math.random() < 0.04)) col.glyph[s] = GLYPHS[(Math.random() * GLYPHS.length) | 0];
            var head = s === 0;
            var al3 = head ? 0.85 : Math.max(0, 0.5 - s / col.len * 0.5);
            ctx.fillStyle = head ? "rgba(" + rgb + ",0.9)" : "rgba(" + rgb + "," + al3.toFixed(3) + ")";
            ctx.fillText(col.glyph[s], col.x, gy2);
          }
        }
      }
    }

    var last = t0;
    function frame(now) {
      raf = 0;
      var t = (now - t0) / 1000;
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      resize();
      draw(t, dt);
      if (visible && !REDUCED) loop();
    }
    function loop() { if (!raf) raf = requestAnimationFrame(frame); }

    var io = new IntersectionObserver(function (e) {
      visible = e[0].isIntersecting;
      if (visible) { if (REDUCED) { resize(); draw(0, 0); } else loop(); }
      else if (raf) { cancelAnimationFrame(raf); raf = 0; }
    }, { threshold: 0.03 });
    io.observe(host);

    if (window.ResizeObserver) { var ro = new ResizeObserver(function () { resize(); if (REDUCED && visible) draw(0, 0); }); ro.observe(host); }
    // re-read theme colour when the theme toggles
    new MutationObserver(function () { rgb = primaryRGB(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    resize();
  }
})();
