/*!
 * Hex particle cursor (home + about pages)
 * Fine pointers with motion allowed only; the native cursor stays visible.
 * - a small turning hexagon rides the pointer and leaves a short trail of fading hex particles
 * - over a link or button four corner brackets wrap round it and a scan beam sweeps across (as on the case study pages)
 * - a click scatters a burst of particles
 * Colours come from --bs-primary-rgb (with a few blue / gold sparks like the home page field), so the cursor
 * follows the light / dark theme: additive neon glow in the dark, crisp deeper ink in the light.
 */
(function () {
  if (!window.matchMedia) return;
  if (!matchMedia('(pointer: fine)').matches) return;
  if (!matchMedia('(prefers-reduced-motion: no-preference)').matches) return;

  var CLICKABLE = 'a, button, [role="button"], [role="tab"], summary, label, select, [data-bs-toggle], .al-cursor-pointer';
  var TEXT = 'input, textarea, [contenteditable="true"]';
  var MAX = 220;   // free particles on screen at most

  function start() {
    var root = document.documentElement;
    var canvas = document.createElement('canvas');
    canvas.className = 'px-cursor';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483647;';
    document.body.appendChild(canvas);
    var ctx = canvas.getContext('2d');

    var W = 0, H = 0, dpr = 1;
    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    size();
    window.addEventListener('resize', size);

    // theme colours, refreshed when the theme switch fires
    var light = false, main = '89, 255, 192', sparks = [];
    function readTheme() {
      light = root.getAttribute('data-theme') === 'light';
      var cs = getComputedStyle(root);
      main = light ? '0, 120, 90' : (cs.getPropertyValue('--bs-primary-rgb').trim() || '89, 255, 192');
      sparks = light ? ['0, 110, 170', '170, 120, 20'] : ['35, 166, 213', '212, 184, 114'];
    }
    readTheme();
    window.addEventListener('themechange', readTheme);
    function pickColour() { var r = Math.random(); return r < 0.1 ? sparks[0] : r < 0.17 ? sparks[1] : main; }

    var px = -100, py = -100, lx = -100, ly = -100, dx = -100, dy = -100;
    var visible = false, raf = 0, last = 0;
    var parts = [];
    var hoverEl = null;

    function spawn(x, y, vx, vy, life, s) {
      if (parts.length >= MAX) parts.shift();
      parts.push({ x: x, y: y, vx: vx, vy: vy, life: life, age: 0, s: s, c: pickColour() });
    }

    // hexagon helpers -------------------------------------------------------
    // flat-top hexagon (points left and right), like the site's hex buttons
    function hexPath(x, y, r, rot) {
      ctx.beginPath();
      for (var i = 0; i < 6; i++) {
        var a = rot + i * 1.0472;
        var hx = x + Math.cos(a) * r, hy = y + Math.sin(a) * r;
        if (i) ctx.lineTo(hx, hy); else ctx.moveTo(hx, hy);
      }
      ctx.closePath();
    }
    function hex(x, y, r, c, a, glow, rot) {
      if (glow) {
        var g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.6);
        g.addColorStop(0, 'rgba(' + c + ',' + (a * 0.5).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(' + c + ',0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, r * 3.6, 0, 6.2832); ctx.fill();
      }
      ctx.fillStyle = 'rgba(' + c + ',' + a.toFixed(3) + ')';
      hexPath(x, y, r, rot || 0); ctx.fill();
    }

    // scanner on links and buttons (the same four-corner scan as the case study pages): the corners wrap
    // round the item and a beam sweeps across it; the hexagon cursor carries on as normal
    var css = '' +
      '.mx-scan{--c:#fff;--g:var(--bs-primary-rgb,89,255,192);position:fixed;top:0;left:0;z-index:2147483646;width:34px;height:34px;margin:-17px 0 0 -17px;opacity:0;pointer-events:none;will-change:transform;' +
      'background:linear-gradient(var(--c),var(--c)) 0 0/9px 2px,linear-gradient(var(--c),var(--c)) 0 0/2px 9px,linear-gradient(var(--c),var(--c)) 100% 0/9px 2px,linear-gradient(var(--c),var(--c)) 100% 0/2px 9px,' +
      'linear-gradient(var(--c),var(--c)) 0 100%/9px 2px,linear-gradient(var(--c),var(--c)) 0 100%/2px 9px,linear-gradient(var(--c),var(--c)) 100% 100%/9px 2px,linear-gradient(var(--c),var(--c)) 100% 100%/2px 9px;' +
      'background-repeat:no-repeat;filter:drop-shadow(0 0 6px rgba(var(--g),.6));' +
      'transition:width .35s cubic-bezier(.16,1,.3,1),height .35s cubic-bezier(.16,1,.3,1),margin .35s cubic-bezier(.16,1,.3,1),opacity .25s,scale .2s}' +
      '.mx-scan.is-wrap{opacity:1}' +
      '.mx-scan::after{content:"";position:absolute;top:4px;bottom:4px;left:0;width:30%;opacity:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.2));box-shadow:inset -1.5px 0 0 var(--c)}' +
      '.mx-scan.is-wrap::after{animation:mx-scan 1.7s ease-in-out infinite}' +
      '.mx-scan.is-down{scale:.96}' +
      '@keyframes mx-scan{0%{left:0;opacity:0}10%{opacity:1}60%{left:70%;opacity:1}80%,100%{left:70%;opacity:0}}' +
      /* light theme: deep green ink, no glow */
      'html[data-theme="light"] .mx-scan{--c:rgb(0,110,82);filter:none}' +
      'html[data-theme="light"] .mx-scan::after{background:linear-gradient(90deg,transparent,rgba(0,140,105,.16))}';
    var style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
    var scan = document.createElement('div');
    scan.className = 'mx-scan';
    scan.setAttribute('aria-hidden', 'true');
    document.body.appendChild(scan);
    var PAD = 6, sx = -100, sy = -100, wrapped = null;

    function setHover(el) {
      if (el === hoverEl) return;
      hoverEl = el;
      var r = el && el.getBoundingClientRect();
      var wrap = r && r.width > 0 && r.width <= 480 && r.height <= 200 ? el : null; // big cards: trail only
      if (wrap === wrapped) return;
      scan.classList.remove('is-wrap');
      if (wrap) {
        if (!wrapped) { sx = r.left + r.width / 2; sy = r.top + r.height / 2; } // appear on the item, not fly in
        void scan.offsetWidth; // restart the scan for each new item
        scan.classList.add('is-wrap');
      }
      wrapped = wrap;
    }
    function placeScan(k) {
      if (!wrapped) return;
      if (!wrapped.isConnected) { setHover(null); return; }
      var r = wrapped.getBoundingClientRect();
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      scan.style.width = r.width + PAD * 2 + 'px';
      scan.style.height = r.height + PAD * 2 + 'px';
      scan.style.margin = -(r.height / 2 + PAD) + 'px 0 0 ' + -(r.width / 2 + PAD) + 'px';
      // centred on the item, pulled a touch towards the pointer
      sx += (cx + (px - cx) * 0.06 - sx) * k;
      sy += (cy + (py - cy) * 0.06 - sy) * k;
      scan.style.transform = 'translate3d(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px,0)';
    }

    var rot = 0;
    function frame(now) {
      raf = 0;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      var k = 1 - Math.pow(0.7, dt * 60);
      rot += dt * 0.9;

      // trail: little hexagons along the path travelled since the last frame
      if (visible) {
        var mx = px - lx, my = py - ly, dist = Math.hypot(mx, my);
        var n = Math.min(6, Math.floor(dist / 7));
        for (var i = 0; i < n; i++) {
          var f0 = (i + Math.random()) / n;
          spawn(lx + mx * f0, ly + my * f0, (Math.random() - 0.5) * 22 - mx * 0.6, (Math.random() - 0.5) * 22 - my * 0.6 + 8, 0.6 + Math.random() * 0.6, (light ? 1.2 : 1) + Math.random() * 1.8);
        }
        lx = px; ly = py;
        dx += (px - dx) * k; dy += (py - dy) * k;
      }

      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = light ? 'source-over' : 'lighter';

      for (var j = parts.length - 1; j >= 0; j--) {
        var p = parts[j];
        p.age += dt;
        if (p.age >= p.life) { parts.splice(j, 1); continue; }
        var drag = Math.pow(0.12, dt);
        p.vx *= drag; p.vy *= drag;
        p.x += p.vx * dt; p.y += p.vy * dt;
        var life = 1 - p.age / p.life;
        hex(p.x, p.y, p.s * (0.45 + life * 0.55), p.c, (light ? 0.75 : 0.85) * life, !light && p.s > 2, p.age * 2);
      }

      placeScan(k);

      // the cursor: a small turning hexagon
      if (visible) {
        var big = hoverEl ? 1.35 : 1;
        if (!light) {
          // tight glow, then a solid hexagon with a bright edge so the shape reads (the field is additive)
          var g2 = ctx.createRadialGradient(dx, dy, 0, dx, dy, 13 * big);
          g2.addColorStop(0, 'rgba(' + main + ',0.5)');
          g2.addColorStop(1, 'rgba(' + main + ',0)');
          ctx.fillStyle = g2;
          ctx.beginPath(); ctx.arc(dx, dy, 13 * big, 0, 6.2832); ctx.fill();
          ctx.fillStyle = 'rgba(' + main + ',0.9)';
          hexPath(dx, dy, 5.4 * big, rot); ctx.fill();
          ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,0.9)';
          hexPath(dx, dy, 5.4 * big, rot); ctx.stroke();
        } else {
          ctx.fillStyle = 'rgba(' + main + ',0.16)';
          hexPath(dx, dy, 11 * big, rot); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.92)'; // white rim keeps it readable over green buttons
          hexPath(dx, dy, 4.4 * big + 1.8, rot); ctx.fill();
          hex(dx, dy, 4.4 * big, main, 0.95, false, rot);
        }
      }
      ctx.globalCompositeOperation = 'source-over';

      if (visible || parts.length || wrapped) raf = requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, W, H);
    }
    function kick() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }

    document.addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      px = e.clientX; py = e.clientY;
      if (!visible) { visible = true; lx = dx = px; ly = dy = py; }
      var t = e.target && e.target.closest ? e.target : null;
      var text = t && t.closest(TEXT);
      var hit = !text && t && t.closest(CLICKABLE);
      if (hit && (hit.disabled || hit.getAttribute('aria-disabled') === 'true')) hit = null;
      setHover(hit || null);
      kick();
    }, { passive: true });

    // click: scatter a burst
    document.addEventListener('pointerup', function () { scan.classList.remove('is-down'); });
    document.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || !visible) return;
      scan.classList.add('is-down');
      for (var i = 0; i < 26; i++) {
        var a = Math.random() * 6.2832, v = 90 + Math.random() * 220;
        spawn(e.clientX, e.clientY, Math.cos(a) * v, Math.sin(a) * v, 0.5 + Math.random() * 0.6, 1 + Math.random() * 1.8);
      }
      kick();
    });

    window.addEventListener('scroll', function () {
      if (!visible) return;
      var t = document.elementFromPoint(px, py);
      var hit = t && !t.closest(TEXT) && t.closest(CLICKABLE);
      setHover(hit || null); kick();
    }, { passive: true });

    function hide() { visible = false; setHover(null); kick(); }
    root.addEventListener('pointerleave', hide);
    window.addEventListener('blur', hide);
    document.addEventListener('visibilitychange', function () { if (document.hidden) hide(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
