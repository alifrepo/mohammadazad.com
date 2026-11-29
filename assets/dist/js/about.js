/*!
 * About page interactions (about.html)
 * Requires gsap.js + ScrollTrigger (3.12.2). Without them the page reads top to bottom as plain content.
 *
 * Wide screens: every section is a full-screen panel in one pinned stage. Each scroll step (wheel, keys,
 * swipe, pager or the header links) brings the next panel in from the right, one section at a time.
 * A section with more content than the screen scrolls inside itself first.
 * Small screens and reduced motion: sections follow each other top to bottom.
 *
 * Every section has its own particle field, drawn from what the section is about:
 *   portrait (intro) · order (philosophy) · flow (approach) · stack (capabilities)
 *   globe (skills) · timeline (journey) · growth (education) · signal (contact)
 *
 * © 2026 Mohammad Azad
 */
(function () {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const motionOK = () => window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
  const fmt = (n) => Math.round(n).toLocaleString('en-US');
  const pad = (n) => String(n).padStart(2, '0');
  const primary = () => getComputedStyle(document.documentElement).getPropertyValue('--bs-primary-rgb').trim() || '89, 255, 192';
  // keep the field colour in step with the light / dark switch
  let primaryRgb = primary();
  window.addEventListener('themechange', () => { primaryRgb = primary(); });
  const mono = () => getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
  const ease = (k) => k * k * (3 - 2 * k);
  const clamp01 = (k) => Math.max(0, Math.min(1, k));

  // -------------------------
  // Cards: a pool of light follows the pointer
  // -------------------------
  $$('[data-am-spot]').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--am-x', `${e.clientX - r.left}px`);
      card.style.setProperty('--am-y', `${e.clientY - r.top}px`);
    });
  });

  // -------------------------
  // Role typer: types, pauses and deletes each role in turn (reduced motion keeps the first)
  // -------------------------
  $$('[data-am-typer]').forEach((el) => {
    if (!motionOK()) return;
    const words = el.dataset.amTyper.split('|');
    let i = 0;
    let len = words[0].length;
    let dir = -1;
    const step = () => {
      len += dir;
      el.textContent = words[i].slice(0, Math.max(0, len));
      let wait = dir < 0 ? 45 : 90;
      if (dir < 0 && len <= 0) {
        i = (i + 1) % words.length;
        dir = 1;
        wait = 300;
      } else if (dir > 0 && len >= words[i].length) {
        dir = -1;
        wait = 1800;
      }
      setTimeout(step, wait);
    };
    setTimeout(step, 2200);
  });

  // ==========================================================================
  // Particle fields
  // One small engine (size, pointer, run only while on screen) and one drawing per section.
  // A field can read the position of elements in its section (rect) to draw around the content.
  // ==========================================================================
  function runField(canvas, spec) {
    const host = canvas.closest('[data-am-panel]') || canvas.parentElement;
    const ctx = canvas.getContext('2d');
    const f = {
      ctx, host, w: 0, h: 0, rgb: primary(), font: mono(), still: !motionOK(),
      me: { x: -9999, y: -9999, on: false },
      // an element's box relative to the canvas
      rect(el) {
        const a = el.getBoundingClientRect();
        const b = canvas.getBoundingClientRect();
        const x = a.left - b.left;
        const y = a.top - b.top;
        return { x, y, w: a.width, h: a.height, cx: x + a.width / 2, cy: y + a.height / 2 };
      },
    };
    // glass cards in this panel: the particles behind them are softened on the canvas itself, because the
    // CSS backdrop blur cannot see this canvas (the panel body is its own backdrop root while it animates)
    const glass = $$('.am-blur-1, [data-am-float]', host);
    const buf = glass.length ? document.createElement('canvas') : null;
    const frost = () => {
      const b = canvas.getBoundingClientRect();
      const rects = [];
      glass.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (!r.width || r.right < b.left || r.left > b.right || r.bottom < b.top || r.top > b.bottom) return;
        rects.push([(r.left - b.left) * dpr, (r.top - b.top) * dpr, r.width * dpr, r.height * dpr]);
      });
      if (!rects.length) return;
      if (buf.width !== canvas.width || buf.height !== canvas.height) {
        buf.width = canvas.width;
        buf.height = canvas.height;
      }
      const bx = buf.getContext('2d');
      bx.clearRect(0, 0, buf.width, buf.height);
      bx.drawImage(canvas, 0, 0);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.beginPath();
      rects.forEach(([x, y, w, h]) => ctx.rect(x, y, w, h));
      ctx.clip();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.filter = `blur(${Math.max(1, Math.round(dpr))}px)`; // matches the cards' 1px backdrop blur
      ctx.globalAlpha = 0.85;
      ctx.drawImage(buf, 0, 0);
      ctx.restore();
    };
    let state = null;
    let raf = 0;
    let last = 0;
    let visible = false;
    let dpr = 1;
    let t0 = 0; // each field keeps its own clock, restarted when its panel comes into view

    const size = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      f.w = canvas.clientWidth;
      f.h = canvas.clientHeight;
      if (!f.w || !f.h) return false;
      canvas.width = Math.round(f.w * dpr);
      canvas.height = Math.round(f.h * dpr);
      f.rgb = primary();
      state = spec.build(f, state);
      return true;
    };
    const paint = (now) => {
      if (!state) return;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;
      if (!t0) t0 = now;
      f.t = (now - t0) / 1000;
      f.rgb = primaryRgb;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, f.w, f.h);
      // the fields stay quiet so the content leads
      ctx.globalAlpha = spec.alpha || 0.35;
      spec.draw(f, state, dt, now);
      ctx.globalAlpha = 1;
      if (buf) frost();
    };
    const tick = (now) => {
      raf = visible && !f.still ? requestAnimationFrame(tick) : 0;
      paint(now);
    };
    host.addEventListener('pointermove', (e) => {
      const b = canvas.getBoundingClientRect();
      f.me.x = e.clientX - b.left;
      f.me.y = e.clientY - b.top;
      f.me.on = true;
    });
    host.addEventListener('pointerleave', () => (f.me.on = false));
    if (spec.down) {
      host.addEventListener('pointerdown', (e) => {
        if (f.still || e.target.closest('a, button, [data-am-globe]')) return;
        const b = canvas.getBoundingClientRect();
        if (state) spec.down(f, state, e.clientX - b.left, e.clientY - b.top);
      });
    }

    if ('ResizeObserver' in window) {
      new ResizeObserver(() => {
        if (size() && f.still) paint(performance.now());
      }).observe(canvas);
    } else if (size()) paint(performance.now());

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting && !visible) t0 = 0;
        visible = entry.isIntersecting;
        if (visible && !raf && !f.still) {
          last = 0;
          raf = requestAnimationFrame(tick);
        }
      }).observe(canvas);
    }
    if (f.still) setTimeout(() => paint(performance.now()), 300);
  }

  // a point along a polyline, by distance
  const along = (pts, lens, total, d) => {
    let k = ((d % total) + total) % total;
    for (let i = 0; i < lens.length; i++) {
      if (k <= lens[i]) {
        const a = pts[i];
        const b = pts[i + 1];
        const u = lens[i] ? k / lens[i] : 0;
        return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, i, nx: -(b.y - a.y) / (lens[i] || 1), ny: (b.x - a.x) / (lens[i] || 1) };
      }
      k -= lens[i];
    }
    return { x: pts[pts.length - 1].x, y: pts[pts.length - 1].y, i: lens.length - 1, nx: 0, ny: 0 };
  };
  const polyline = (pts) => {
    const lens = [];
    let total = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const l = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
      lens.push(l);
      total += l;
    }
    return { lens, total: total || 1 };
  };

  const FIELDS = {
    // Intro portrait: a hologram projected around the photo. Fine dotted rings turn at their own pace,
    // two star outlines (drawn in dots, like the Alif hero) counter-rotate, motes rise through the light
    // and a scan band sweeps the lens. The lens is sized to stay inside the panel and clear of the text,
    // so nothing is ever clipped. The pointer pushes dots aside (they spring back); a click sends a ripple
    portrait: {
      alpha: 0.65,
      build(f, prev) {
        return {
          frame: $('[data-am-photo-frame]', f.host),
          text: $('.am-measure', f.host),
          rings: null, stars: null, motes: null, key: '',
          waves: prev ? prev.waves : [],
        };
      },
      draw(f, st, dt, now) {
        const { ctx, rgb, me } = f;
        if (!st.frame) return;
        const box = f.rect(st.frame);
        if (!box.w) return;
        const cx = box.cx;
        const cy = box.cy;
        const R0 = Math.max(box.w, box.h) * 0.5;
        // room for the lens: inside the canvas (below the header, above the pager) and clear of the text
        const top = (parseFloat(getComputedStyle(f.host).paddingTop) || 0) + 8;
        let Rmax = Math.min(cy - top, f.h - cy - 64, f.w - cx - 12, cx - 12);
        if (st.text) {
          const tx = f.rect(st.text);
          if (tx.x + tx.w < box.x) Rmax = Math.min(Rmax, cx - (tx.x + tx.w) - 28);
        }
        Rmax = Math.max(R0 + 40, Rmax);
        const key = `${Math.round(R0)}|${Math.round(Rmax)}`;
        if (st.key !== key) {
          st.key = key;
          // rings: from just inside the photo edge out to the edge of the room, outer ones fainter
          st.rings = [];
          const GAP = 13;
          const count = Math.max(4, Math.floor((Rmax - R0) / GAP) + 1);
          for (let k = 0; k < count; k++) {
            const r = R0 + k * GAP;
            const n = Math.round((Math.PI * 2 * r) / (7 + k * 0.35));
            const fade = 1 - k / count;
            const dir = k % 2 ? -1 : 1;
            const speed = dir * (0.018 + (k % 3) * 0.006);
            for (let i = 0; i < n; i++) {
              st.rings.push({ a: (i / n) * Math.PI * 2, r, fade, speed, ph: Math.random() * 6.283, ox: 0, oy: 0, vx: 0, vy: 0 });
            }
          }
          // two 8-point stars and a hexagon traced in dots
          const trace = (corners, step) => {
            const out = [];
            for (let i = 0; i < corners.length; i++) {
              const p = corners[i];
              const q = corners[(i + 1) % corners.length];
              const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / step));
              for (let j = 0; j < n; j++) out.push([p[0] + ((q[0] - p[0]) * j) / n, p[1] + ((q[1] - p[1]) * j) / n]);
            }
            return out;
          };
          const poly = (sides, r, rot = 0) => Array.from({ length: sides }, (_, i) => {
            const a = rot + (i / sides) * Math.PI * 2;
            return [Math.cos(a) * r, Math.sin(a) * r];
          });
          const rs = R0 + (Rmax - R0) * 0.45;
          st.stars = [
            { pts: trace(poly(4, rs), 6).concat(trace(poly(4, rs, Math.PI / 4), 6)), speed: 0.045, alpha: 0.42 },
            { pts: trace(poly(6, R0 + (Rmax - R0) * 0.8), 7), speed: -0.03, alpha: 0.26 },
          ];
          // motes rising through the projection
          const span = Rmax * 0.95;
          st.motes = Array.from({ length: Math.round(span * 0.22) }, () => ({
            x: (Math.random() * 2 - 1) * span, y: (Math.random() * 2 - 1) * span,
            v: 8 + Math.random() * 18, s: 0.6 + Math.random() * 1.1, ph: Math.random() * 6.283,
          }));
          st.span = span;
        }
        const t = f.still ? 0 : f.t;
        // soft light behind the photo
        const g = ctx.createRadialGradient(cx, cy, R0 * 0.4, cx, cy, Rmax);
        g.addColorStop(0, `rgba(${rgb}, 0.08)`);
        g.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, Rmax, 0, Math.PI * 2);
        ctx.fill();

        // the scan band sweeps the lens top to bottom
        const sweep = f.still ? -2 : ((t % 5.5) / 5.5) * 2 - 1;
        const bandY = cy + sweep * Rmax * 1.1;
        const lit = (y) => Math.max(0, 1 - Math.abs(y - bandY) / 26);

        // rings
        st.waves = st.waves.filter((w) => now - w.t0 < 1600);
        const PUSH = 90;
        st.rings.forEach((p) => {
          const a = p.a + p.speed * t;
          const hx = cx + Math.cos(a) * p.r;
          const hy = cy + Math.sin(a) * p.r;
          if (!f.still) {
            let fx = 0;
            let fy = 0;
            const px = hx + p.ox;
            const py = hy + p.oy;
            if (me.on) {
              const dx = px - me.x;
              const dy = py - me.y;
              const d = Math.hypot(dx, dy) || 1;
              if (d < PUSH) {
                const k = (1 - d / PUSH) * 2.2;
                fx += (dx / d) * k;
                fy += (dy / d) * k;
              }
            }
            st.waves.forEach((w) => {
              const rad = ((now - w.t0) / 1600) * Rmax * 2;
              const dx = px - w.x;
              const dy = py - w.y;
              const d = Math.hypot(dx, dy) || 1;
              const band = Math.abs(d - rad);
              if (band < 18) {
                const k = (1 - band / 18) * 1.5 * (1 - (now - w.t0) / 1600);
                fx += (dx / d) * k;
                fy += (dy / d) * k;
              }
            });
            p.vx = (p.vx + fx - p.ox * 0.06) * 0.82;
            p.vy = (p.vy + fy - p.oy * 0.06) * 0.82;
            p.ox += p.vx;
            p.oy += p.vy;
          }
          const x = hx + p.ox;
          const y = hy + p.oy;
          const moved = Math.min(1, Math.hypot(p.ox, p.oy) / 30);
          const twinkle = f.still ? 1 : 0.7 + 0.3 * Math.sin(t * 1.4 + p.ph);
          const al = Math.min(0.85, (0.08 + p.fade * 0.32) * twinkle + moved * 0.4 + lit(y) * 0.45);
          ctx.fillStyle = `rgba(${rgb}, ${al.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, 0.7 + p.fade * 0.5 + moved * 0.5, 0, Math.PI * 2);
          ctx.fill();
        });

        // star outlines, traced in dots
        st.stars.forEach((s) => {
          const rot = s.speed * t;
          const c = Math.cos(rot);
          const sn = Math.sin(rot);
          s.pts.forEach(([px, py], i) => {
            const x = cx + px * c - py * sn;
            const y = cy + px * sn + py * c;
            const flick = f.still ? 1 : 0.75 + 0.25 * Math.sin(t * 2 + i * 0.7);
            ctx.fillStyle = `rgba(${rgb}, ${Math.min(0.9, s.alpha * flick + lit(y) * 0.5).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(x, y, 0.9, 0, Math.PI * 2);
            ctx.fill();
          });
        });

        // motes drift up through the projection and fade at its edge
        const span = st.span;
        st.motes.forEach((m) => {
          if (!f.still) {
            m.y -= m.v * dt;
            if (m.y < -span) {
              m.y = span;
              m.x = (Math.random() * 2 - 1) * span;
            }
          }
          const d = Math.hypot(m.x, m.y) / span;
          if (d > 1) return;
          const al = (1 - d) * (0.35 + 0.35 * Math.sin(t * 1.8 + m.ph)) + lit(cy + m.y) * 0.3;
          if (al <= 0.02) return;
          ctx.fillStyle = `rgba(${rgb}, ${Math.min(0.8, al).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(cx + m.x, cy + m.y, m.s, 0, Math.PI * 2);
          ctx.fill();
        });
        // the projector base under the photo: a stacked pedestal with a glowing ring and a cone of light
        // rising into the portrait
        {
          ctx.save();
          ctx.globalAlpha = 1;
          const bx = cx;
          const rx = box.w * 0.46;
          const ry = rx * 0.17;
          const by = box.y + box.h - ry * 0.9; // centre of the top ring, tucked into the faded foot of the photo
          const pulse = f.still ? 1 : 0.85 + 0.15 * Math.sin(f.t * 2.4);
          // light cone: from the ring up past the top of the photo, widening as it rises
          const cone = ctx.createLinearGradient(0, by, 0, box.y - 20);
          cone.addColorStop(0, `rgba(${rgb}, ${(0.22 * pulse).toFixed(3)})`);
          cone.addColorStop(0.55, `rgba(${rgb}, 0.06)`);
          cone.addColorStop(1, `rgba(${rgb}, 0)`);
          ctx.fillStyle = cone;
          ctx.beginPath();
          ctx.moveTo(bx - rx, by);
          ctx.lineTo(bx - rx * 1.25, box.y - 20);
          ctx.lineTo(bx + rx * 1.25, box.y - 20);
          ctx.lineTo(bx + rx, by);
          ctx.closePath();
          ctx.fill();
          // pedestal: three stacked discs, darkest at the bottom
          const discs = 3;
          const gap = ry * 0.55;
          for (let k = discs - 1; k >= 0; k--) {
            const y = by + k * gap;
            const r = rx * (1 + k * 0.06);
            ctx.beginPath();
            ctx.ellipse(bx, y, r, ry * (1 + k * 0.06), 0, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(4, 18, 28, ${0.92 - k * 0.1})`;
            ctx.fill();
            ctx.lineWidth = 1;
            ctx.strokeStyle = `rgba(${rgb}, ${(0.35 - k * 0.08).toFixed(3)})`;
            ctx.stroke();
          }
          // the ring's face glows from the centre
          const face = ctx.createRadialGradient(bx, by, 0, bx, by, rx);
          face.addColorStop(0, `rgba(${rgb}, ${(0.35 * pulse).toFixed(3)})`);
          face.addColorStop(1, `rgba(${rgb}, 0.04)`);
          ctx.beginPath();
          ctx.ellipse(bx, by, rx * 0.92, ry * 0.92, 0, 0, Math.PI * 2);
          ctx.fillStyle = face;
          ctx.fill();
          // bright rim: a wide soft stroke under a thin sharp one
          ctx.beginPath();
          ctx.ellipse(bx, by, rx * 0.92, ry * 0.92, 0, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(${rgb}, ${(0.25 * pulse).toFixed(3)})`;
          ctx.lineWidth = 8;
          ctx.stroke();
          ctx.strokeStyle = `rgba(${rgb}, ${(0.95 * pulse).toFixed(3)})`;
          ctx.lineWidth = 2;
          ctx.stroke();
          // light rises off the ring into the figure
          if (!st.rise) st.rise = Array.from({ length: 34 }, () => ({ u: Math.random(), x: Math.random() * 2 - 1, v: 0.12 + Math.random() * 0.2, s: 0.6 + Math.random() * 1.2 }));
          st.rise.forEach((m) => {
            if (!f.still) m.u += m.v * dt;
            if (m.u > 1) { m.u = 0; m.x = Math.random() * 2 - 1; }
            const y = by - m.u * box.h * 0.75;
            const x = bx + m.x * rx * 0.85 * (1 + m.u * 0.2);
            ctx.fillStyle = `rgba(${rgb}, ${((1 - m.u) * 0.8).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(x, y, m.s, 0, Math.PI * 2);
            ctx.fill();
          });
          // a light point travels the rim
          if (!f.still) {
            const a = f.t * 1.4;
            ctx.fillStyle = `rgba(255, 255, 255, 0.9)`;
            ctx.beginPath();
            ctx.arc(bx + Math.cos(a) * rx * 0.92, by + Math.sin(a) * ry * 0.92, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      },
      down(f, st, x, y) {
        st.waves.push({ x, y, t0: performance.now() });
      },
    },

    // Philosophy: scattered, restless particles settle into a calm grid (complex to clear), hold, then let go
    order: {
      build(f) {
        const s = Math.max(38, Math.sqrt((f.w * f.h) / 220));
        const cols = Math.floor(f.w / s);
        const rows = Math.floor(f.h / s);
        const ox = (f.w - (cols - 1) * s) / 2;
        const oy = (f.h - (rows - 1) * s) / 2;
        const pts = [];
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            pts.push({ gx: ox + c * s, gy: oy + r * s, x: ox + c * s, y: oy + r * s, vx: 0, vy: 0, c, r });
          }
        }
        return { pts, cols, s };
      },
      draw(f, st) {
        const { ctx, rgb, me } = f;
        const T = 6;
        // the clock starts with the grid already formed, so it is there the moment the panel arrives;
        // the grid stays formed for most of the cycle, with only a short, quick dissolve-and-reform
        const ph = f.still ? 0.5 : ((f.t + 0.5 * T) % T) / T;
        const k = f.still ? 1 : ph < 0.12 ? ease(ph / 0.12) : ph < 0.85 ? 1 : 1 - ease((ph - 0.85) / 0.15);
        st.pts.forEach((p) => {
          if (!f.still) {
            const a = Math.sin(p.x * 0.004 + f.t * 0.5) * 2 + Math.cos(p.y * 0.005 - f.t * 0.4) * 2;
            p.vx = (p.vx + Math.cos(a) * 0.05) * 0.97;
            p.vy = (p.vy + Math.sin(a) * 0.05) * 0.97;
            p.x += p.vx * (1 - k);
            p.y += p.vy * (1 - k);
            p.x += (p.gx - p.x) * 0.16 * k;
            p.y += (p.gy - p.y) * 0.16 * k;
            if (me.on) {
              const d = Math.hypot(p.x - me.x, p.y - me.y);
              if (d < 110) {
                p.x += ((p.x - me.x) / (d || 1)) * (110 - d) * 0.06;
                p.y += ((p.y - me.y) / (d || 1)) * (110 - d) * 0.06;
              }
            }
            if (p.x < -10) p.x = f.w + 10;
            if (p.x > f.w + 10) p.x = -10;
            if (p.y < -10) p.y = f.h + 10;
            if (p.y > f.h + 10) p.y = -10;
          } else {
            p.x = p.gx;
            p.y = p.gy;
          }
        });
        if (k > 0.3) {
          ctx.lineWidth = 1;
          ctx.strokeStyle = `rgba(${rgb}, ${(0.1 * (k - 0.3) / 0.7).toFixed(3)})`;
          ctx.beginPath();
          st.pts.forEach((p, i) => {
            const right = st.pts[i + 1];
            const down = st.pts[i + st.cols];
            if (right && right.r === p.r) { ctx.moveTo(p.x, p.y); ctx.lineTo(right.x, right.y); }
            if (down) { ctx.moveTo(p.x, p.y); ctx.lineTo(down.x, down.y); }
          });
          ctx.stroke();
        }
        st.pts.forEach((p) => {
          const a = 0.18 + k * 0.32;
          ctx.fillStyle = k > 0.5 ? `rgba(${rgb}, ${a.toFixed(3)})` : `rgba(255, 255, 255, ${(a * 0.8).toFixed(3)})`;
          ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
        });
      },
    },

    // Approach: particles run the path through the eight steps, in order; the walked part of the path is lit
    flow: {
      build(f) {
        return { cards: $$('.am-step', f.host), dots: Array.from({ length: 90 }, () => ({ d: Math.random(), v: 0.03 + Math.random() * 0.05, o: (Math.random() - 0.5) * 2, p: Math.random() * 6.3 })) };
      },
      draw(f, st, dt) {
        const { ctx, rgb } = f;
        if (!st.cards.length) return;
        const pts = st.cards.map((c) => { const r = f.rect(c); return { x: r.cx, y: r.cy }; });
        pts.unshift({ x: -40, y: pts[0].y });
        pts.push({ x: f.w + 40, y: pts[pts.length - 1].y });
        const { lens, total } = polyline(pts);
        const lit = Number(f.host.dataset.amLit || 0);
        // the path itself
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 8]);
        ctx.strokeStyle = `rgba(${rgb}, 0.14)`;
        ctx.beginPath();
        pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
        ctx.stroke();
        ctx.setLineDash([]);
        if (lit) {
          ctx.strokeStyle = `rgba(${rgb}, 0.45)`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          for (let i = 0; i <= lit; i++) (i ? ctx.lineTo(pts[i].x, pts[i].y) : ctx.moveTo(pts[i].x, pts[i].y));
          ctx.stroke();
        }
        st.dots.forEach((q) => {
          if (!f.still) q.d = (q.d + q.v * dt * 0.25) % 1;
          const p = along(pts, lens, total, q.d * total);
          const wob = Math.sin(f.t * 2 + q.p) * 6 * q.o;
          const on = p.i < lit;
          ctx.fillStyle = on ? `rgba(${rgb}, 0.9)` : 'rgba(255, 255, 255, 0.35)';
          ctx.beginPath();
          ctx.arc(p.x + p.nx * wob, p.y + p.ny * wob, on ? 1.8 : 1.2, 0, Math.PI * 2);
          ctx.fill();
        });
      },
    },

    // Expertise ("Capability stack."): a clean, evenly-spaced grid of dots — the stack's layers. No wires.
    // A soft scan band drifts upward and gently lights the row it passes, so the stack reads as "assembling"
    // without any clutter. The whole field stays quiet behind the content; dots brighten near the cursor.
    stack: {
      alpha: 0.5,
      build(f) {
        const cols = Math.max(8, Math.round(f.w / 66));
        const rows = Math.max(4, Math.round(f.h / 54));
        const gx = f.w / cols, gy = f.h / rows;
        const dots = [];
        for (let r = 0; r < rows; r++)
          for (let c = 0; c < cols; c++)
            dots.push({ x: (c + 0.5) * gx, y: (r + 0.5) * gy, ph: c * 0.5 + r * 0.8 });
        return { dots };
      },
      draw(f, st, dt, now) {
        const { ctx, rgb, me } = f;
        const H = f.h;
        // the scan band rises slowly from the bottom and wraps round — lights whatever row it is crossing
        const band = f.still ? H * 0.5 : H + 70 - ((f.t * 46) % (H + 140));
        st.dots.forEach((p) => {
          const y = f.still ? p.y : p.y + Math.sin(f.t * 0.7 + p.ph) * 1.4; // a barely-there sway
          const near = Math.max(0, 1 - Math.abs(y - band) / 64);
          let a = 0.16 + near * 0.6;
          if (me.on) a += Math.max(0, 1 - Math.hypot(me.x - p.x, me.y - y) / 130) * 0.5;
          ctx.fillStyle = `rgba(${near > 0.8 ? '255, 255, 255' : rgb}, ${Math.min(1, a).toFixed(3)})`;
          const s = 1.6 + near * 1.6;
          ctx.beginPath(); ctx.arc(p.x, y, s / 2, 0, 6.2832); ctx.fill();
        });
      },
    },

    // AI: a small neural net, prompt in and product out; signals run through it layer by layer
    neural: {
      build(f) {
        const COUNTS = [4, 7, 8, 7, 4];
        const NAMES = ['PROMPT', 'PLAN', 'DESIGN', 'CODE', 'PRODUCT'];
        const layers = COUNTS.map((c, li) => {
          const x = f.w * (0.06 + li * 0.22);
          return Array.from({ length: c }, (_, k) => ({ x, y: f.h * (0.14 + ((k + 0.5) / c) * 0.72), glow: 0 }));
        });
        return { layers, NAMES, pulses: [], next: 0 };
      },
      draw(f, st, dt, now) {
        const { ctx, rgb, me } = f;
        const L = st.layers;
        ctx.lineWidth = 1;
        ctx.strokeStyle = `rgba(${rgb}, 0.035)`;
        ctx.beginPath();
        for (let li = 0; li < L.length - 1; li++) L[li].forEach((a) => L[li + 1].forEach((b) => { ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }));
        ctx.stroke();
        if (!f.still && now > st.next) {
          st.next = now + 220 + Math.random() * 260;
          st.pulses.push({ path: L.map((layer) => layer[Math.floor(Math.random() * layer.length)]), u: 0, v: 0.5 + Math.random() * 0.4 });
        }
        st.pulses = st.pulses.filter((p) => p.u < L.length - 1);
        st.pulses.forEach((p) => {
          p.u += p.v * dt;
          const seg = Math.floor(p.u);
          const k = p.u - seg;
          const a = p.path[seg];
          const b = p.path[seg + 1];
          if (!b) return;
          ctx.strokeStyle = `rgba(${rgb}, 0.18)`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k);
          ctx.stroke();
          ctx.fillStyle = `rgba(${rgb}, 0.95)`;
          ctx.beginPath();
          ctx.arc(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, 2, 0, Math.PI * 2);
          ctx.fill();
          if (k > 0.95) b.glow = 1;
        });
        ctx.font = '600 10px ' + f.font;
        L.forEach((layer, li) => {
          layer.forEach((n) => {
            if (me.on) n.glow = Math.max(n.glow, Math.max(0, 1 - Math.hypot(me.x - n.x, me.y - n.y) / 120));
            n.glow = Math.max(0, n.glow - dt * 1.2);
            ctx.strokeStyle = `rgba(${rgb}, ${(0.18 + n.glow * 0.6).toFixed(3)})`;
            ctx.fillStyle = `rgba(${rgb}, ${(0.08 + n.glow * 0.5).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(n.x, n.y, 5 + n.glow * 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          });
          ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
          ctx.fillText(st.NAMES[li], layer[0].x - ctx.measureText(st.NAMES[li]).width / 2, f.h * 0.93);
        });
      },
    },

    // AI: a neural network. Layers of nodes linked by faint weights; signals fire left to right (a forward
    // pass), light each node they reach and branch on. The pointer excites the nodes near it; a click fires
    // a burst from the nearest node
    compile: {
      alpha: 0.3,
      build(f) {
        const cols = Math.max(4, Math.min(9, Math.round(f.w / 210)));
        const layers = [];
        for (let c = 0; c < cols; c++) {
          const x = f.w * (0.06 + (0.88 * c) / (cols - 1));
          const n = Math.max(4, Math.round((f.h / 120) * (c === 0 || c === cols - 1 ? 0.7 : 1)));
          const col = [];
          for (let i = 0; i < n; i++) {
            const y = f.h * (0.1 + (0.8 * (i + 0.5)) / n) + (Math.random() - 0.5) * 30;
            col.push({ x: x + (Math.random() - 0.5) * 40, y, bx: 0, by: 0, ph: Math.random() * 6.283, act: 0, c, out: [] });
          }
          layers.push(col);
        }
        // each node links to its three nearest nodes in the next layer
        const edges = [];
        layers.forEach((col, c) => {
          if (c === layers.length - 1) return;
          col.forEach((p) => {
            layers[c + 1]
              .map((q) => ({ q, d: Math.abs(q.y - p.y) }))
              .sort((u, v) => u.d - v.d)
              .slice(0, 3)
              .forEach(({ q }) => {
                const e = { a: p, b: q, w: 0.3 + Math.random() * 0.7, heat: 0 };
                p.out.push(e);
                edges.push(e);
              });
          });
        });
        layers.flat().forEach((p) => { p.bx = p.x; p.by = p.y; });
        return { layers, edges, nodes: layers.flat(), pulses: [], next: 0 };
      },
      draw(f, st, dt, now) {
        const { ctx, rgb, me } = f;
        const t = f.still ? 0 : f.t;
        // nodes breathe a little in place
        st.nodes.forEach((p) => {
          p.x = p.bx + Math.sin(t * 0.6 + p.ph) * 4;
          p.y = p.by + Math.cos(t * 0.5 + p.ph) * 4;
          if (me.on) {
            const d = Math.hypot(p.x - me.x, p.y - me.y);
            if (d < 140) p.act = Math.max(p.act, (1 - d / 140) * 0.8);
          }
        });
        const fire = (p, k = 2) => {
          if (st.pulses.length > 140) return;
          p.out.slice().sort(() => Math.random() - 0.5).slice(0, k).forEach((e) => st.pulses.push({ e, u: 0, v: 0.6 + Math.random() * 0.5 }));
        };
        if (!f.still) {
          // new inputs arrive at the first layer
          st.next -= dt;
          if (st.next <= 0) {
            st.next = 0.35 + Math.random() * 0.5;
            const p = st.layers[0][Math.floor(Math.random() * st.layers[0].length)];
            p.act = 1;
            fire(p, 2);
          }
          // excited nodes near the pointer fire now and then
          if (me.on && Math.random() < 0.08) {
            const hot = st.nodes.filter((p) => p.act > 0.5 && p.out.length);
            if (hot.length) fire(hot[Math.floor(Math.random() * hot.length)], 1);
          }
          st.pulses.forEach((s) => {
            s.u += s.v * dt;
            s.e.heat = 1;
            if (s.u >= 1) {
              s.e.b.act = 1;
              if (Math.random() < 0.7) fire(s.e.b, Math.random() < 0.3 ? 2 : 1);
            }
          });
          st.pulses = st.pulses.filter((s) => s.u < 1);
        }
        // weights: faint, brighter where a signal has just passed
        ctx.lineWidth = 1;
        st.edges.forEach((e) => {
          const a = 0.035 + e.w * 0.03 + e.heat * 0.22;
          ctx.strokeStyle = `rgba(${rgb}, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(e.a.x, e.a.y);
          ctx.lineTo(e.b.x, e.b.y);
          ctx.stroke();
          e.heat *= 0.94;
        });
        // signals with a short tail
        st.pulses.forEach((s) => {
          const { a, b } = s.e;
          const x = a.x + (b.x - a.x) * s.u;
          const y = a.y + (b.y - a.y) * s.u;
          const u0 = Math.max(0, s.u - 0.12);
          const g = ctx.createLinearGradient(a.x + (b.x - a.x) * u0, a.y + (b.y - a.y) * u0, x, y);
          g.addColorStop(0, `rgba(${rgb}, 0)`);
          g.addColorStop(1, `rgba(${rgb}, 0.7)`);
          ctx.strokeStyle = g;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(a.x + (b.x - a.x) * u0, a.y + (b.y - a.y) * u0);
          ctx.lineTo(x, y);
          ctx.stroke();
          ctx.fillStyle = `rgba(${rgb}, 0.9)`;
          ctx.beginPath();
          ctx.arc(x, y, 1.6, 0, Math.PI * 2);
          ctx.fill();
        });
        // nodes: a ring that lights up as it activates
        st.nodes.forEach((p) => {
          const a = p.act;
          ctx.fillStyle = `rgba(${rgb}, ${(0.25 + a * 0.65).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 1.8 + a * 1.2, 0, Math.PI * 2);
          ctx.fill();
          if (a > 0.05) {
            ctx.strokeStyle = `rgba(${rgb}, ${(a * 0.35).toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 5 + (1 - a) * 8, 0, Math.PI * 2);
            ctx.stroke();
          }
          if (!f.still) p.act *= 0.95;
        });
      },
      down(f, st, x, y) {
        let best = null;
        let bd = Infinity;
        st.nodes.forEach((p) => {
          const d = Math.hypot(p.x - x, p.y - y);
          if (d < bd && p.out.length) { bd = d; best = p; }
        });
        if (best) {
          best.act = 1;
          best.out.forEach((e) => st.pulses.push({ e, u: 0, v: 0.8 }));
        }
      },
    },

    // Skills: the globe from the old templates tab, with skills on its surface and dust in orbit around it
    globe: {
      build(f, prev) {
        const anchor = $('[data-am-globe]', f.host);
        if (prev) return Object.assign(prev, { anchor });
        const N = 56;
        const phi = Math.PI * (3 - Math.sqrt(5));
        const nodes = [];
        for (let i = 0; i < N; i++) {
          const y = 1 - (i / (N - 1)) * 2;
          const r = Math.sqrt(1 - y * y);
          nodes.push({ x: Math.cos(phi * i) * r, y, z: Math.sin(phi * i) * r, p: Math.random() * 6.3 });
        }
        const edges = [];
        for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) if (Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y, nodes[i].z - nodes[j].z) < 0.62) edges.push([i, j]);
        const SKILLS = ['Figma', 'Antigravity', 'HTML5', 'Claude Code', 'SASS', 'Adobe XD', 'JavaScript', 'Figma AI', 'React', 'Design systems', 'Bootstrap', 'Gemini', 'Angular', 'Data viz', 'Tailwind', 'Alfuix', 'Photoshop', 'Ionic', 'Illustrator', 'Scrum', 'Salesforce LDS', 'WordPress', 'Azure', 'User research'];
        const layer = $('[data-am-globe-layer]', f.host);
        const chips = SKILLS.map((name, k) => {
          const el = document.createElement('span');
          el.className = 'am-globe-chip px-2 py-1 al-fs-12 al-corner al-corner-all-6 al-border al-border-1 al-border-primary-25 bg-body bg-opacity-75';
          el.textContent = name;
          if (layer) layer.appendChild(el);
          return { el, ni: Math.floor(((k + 0.5) * N) / SKILLS.length) % N, w: 0, h: 0 };
        });
        const dust = Array.from({ length: 160 }, () => ({ a: Math.random() * 6.3, r: 1.45 + Math.random() * 2.6, v: (0.02 + Math.random() * 0.05) * (Math.random() < 0.5 ? 1 : -1), tilt: 0.35 + Math.random() * 0.2, s: Math.random() < 0.15 ? 1.6 : 1 }));
        const st = { anchor, nodes, edges, chips, dust, rotY: 0, rotX: -0.25, vy: 0.12, vx: 0, drag: null, scan: 0, ring: 0 };
        if (anchor) {
          anchor.addEventListener('pointerdown', (e) => {
            st.drag = { x: e.clientX, y: e.clientY };
            anchor.setPointerCapture(e.pointerId);
          });
          anchor.addEventListener('pointermove', (e) => {
            if (!st.drag) return;
            st.vy = (e.clientX - st.drag.x) * 0.25;
            st.vx = (e.clientY - st.drag.y) * 0.25;
            st.rotY += (e.clientX - st.drag.x) * 0.006;
            st.rotX = Math.max(-1.2, Math.min(1.2, st.rotX + (e.clientY - st.drag.y) * 0.006));
            st.drag = { x: e.clientX, y: e.clientY };
          });
          const end = () => (st.drag = null);
          anchor.addEventListener('pointerup', end);
          anchor.addEventListener('pointercancel', end);
        }
        return st;
      },
      draw(f, st, dt) {
        const { ctx } = f;
        if (!st.anchor) return;
        // light theme: a deeper green and stronger lines so the globe reads on the pale page
        const light = document.documentElement.getAttribute('data-theme') === 'light';
        const rgb = light ? '0, 96, 72' : f.rgb;
        const k = light ? 2 : 1;
        const A = (a) => Math.min(1, a * k).toFixed(3);
        const box = f.rect(st.anchor);
        const cx = box.cx;
        const cy = box.cy;
        const R = box.w * 0.34;
        if (!f.still && !st.drag) {
          st.vy += (0.12 - st.vy) * 0.02;
          st.vx *= 0.92;
          st.rotY += st.vy * dt;
          st.rotX = Math.max(-1.2, Math.min(1.2, st.rotX + st.vx * dt * 0.2));
        }
        st.scan = (st.scan + dt * 0.25) % 1;
        st.ring += dt * 0.35;
        // orbit dust: spreads the globe out into the whole section
        st.dust.forEach((d) => {
          if (!f.still) d.a += d.v * dt;
          const x = cx + Math.cos(d.a) * R * d.r;
          const y = cy + Math.sin(d.a) * R * d.r * d.tilt;
          const a = 0.12 + (Math.sin(d.a * 3) + 1) * 0.1;
          ctx.fillStyle = `rgba(${rgb}, ${A(a)})`;
          ctx.fillRect(x, y, d.s * 1.4, d.s * 1.4);
        });
        // rings
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(st.ring);
        ctx.setLineDash([8, 40]);
        ctx.lineWidth = 2;
        ctx.strokeStyle = `rgba(${rgb}, ${A(0.2)})`;
        ctx.beginPath();
        ctx.arc(0, 0, R * 1.36, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.lineWidth = 1;
        ctx.strokeStyle = `rgba(${rgb}, ${A(0.28)})`;
        ctx.beginPath();
        ctx.arc(0, 0, R * 1.24, 0, Math.PI * 2);
        ctx.stroke();
        const da = -st.ring * 1.6;
        ctx.fillStyle = light ? `rgb(${rgb})` : '#fff';
        ctx.beginPath();
        ctx.arc(Math.cos(da) * R * 1.24, Math.sin(da) * R * 1.24, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        // the sphere
        const sy = Math.sin(st.rotY);
        const cyy = Math.cos(st.rotY);
        const sx = Math.sin(st.rotX);
        const cxx = Math.cos(st.rotX);
        const P = st.nodes.map((n) => {
          const x = n.x * cyy + n.z * sy;
          let z = -n.x * sy + n.z * cyy;
          const y = n.y * cxx - z * sx;
          z = n.y * sx + z * cxx;
          const s = 1.9 / (1.9 + z);
          return { x: cx + x * R * s, y: cy + y * R * s, z, n };
        });
        st.edges.forEach(([i, j]) => {
          const a = P[i];
          const b = P[j];
          const depth = Math.max(0, (1 - (a.z + b.z) / 2) / 2);
          let al = 0.05 + depth * 0.3;
          const band = Math.abs((((a.z + b.z) / 2 + 1) / 2) - st.scan);
          if (band < 0.06) al = Math.min(0.9, al + (0.06 - band) * 9);
          ctx.strokeStyle = `rgba(${rgb}, ${A(al)})`;
          ctx.lineWidth = 0.5 + depth * 0.7;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        });
        P.forEach((p) => {
          const depth = Math.max(0.15, (1 - p.z) / 2);
          const pulse = Math.sin(f.t * 1.6 + p.n.p) * 0.4 + 0.6;
          ctx.fillStyle = `rgba(${rgb}, ${A(0.3 + depth * 0.6)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, (1.1 + depth * 2) * (0.7 + pulse * 0.5), 0, Math.PI * 2);
          ctx.fill();
        });
        // chips ride their nodes; the far side fades back
        const ox = box.x;
        const oy = box.y;
        st.chips.forEach((c) => {
          const p = P[c.ni];
          const depth = (1 - p.z) / 2;
          if (!c.w) { c.w = c.el.offsetWidth; c.h = c.el.offsetHeight; }
          const s = 0.7 + depth * 0.35;
          c.el.style.transform = `translate(${(p.x - ox - c.w / 2).toFixed(1)}px, ${(p.y - oy - c.h / 2).toFixed(1)}px) scale(${s.toFixed(3)})`;
          c.el.style.opacity = (0.15 + Math.max(0, depth - 0.2) * 1.1).toFixed(3);
          c.el.style.zIndex = depth > 0.5 ? 4 : 1;
        });
      },
    },

    // Journey: time streams along the career line from role to role; the roles already reached pulse
    timeline: {
      build(f) {
        return {
          nodes: $$('[data-am-node]', f.host),
          dots: Array.from({ length: 70 }, () => ({ d: Math.random(), v: 0.05 + Math.random() * 0.08, o: (Math.random() - 0.5) * 2, p: Math.random() * 6.3 })),
          lanes: Array.from({ length: 6 }, (_, i) => ({ y: 0.08 + i * 0.17, dots: Array.from({ length: 14 }, () => Math.random()), v: 0.006 + Math.random() * 0.01 })),
        };
      },
      draw(f, st, dt) {
        const { ctx, rgb } = f;
        if (!st.nodes.length) return;
        // slow ambient lanes: the years going by
        st.lanes.forEach((l) => {
          l.dots = l.dots.map((x) => (f.still ? x : (x + l.v * dt) % 1));
          ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
          l.dots.forEach((x) => ctx.fillRect(x * f.w, l.y * f.h, 6, 1));
        });
        const pts = st.nodes.map((n) => { const r = f.rect(n); return { x: r.cx, y: r.cy }; });
        pts.unshift({ x: -40, y: pts[0].y });
        pts.push({ x: f.w + 40, y: pts[pts.length - 1].y });
        const { lens, total } = polyline(pts);
        const lit = Number(f.host.dataset.amLit || 0);
        st.dots.forEach((q) => {
          if (!f.still) q.d = (q.d + q.v * dt * 0.12) % 1;
          const p = along(pts, lens, total, q.d * total);
          const wob = Math.sin(f.t * 1.5 + q.p) * 10 * q.o;
          ctx.fillStyle = p.i <= lit ? `rgba(${rgb}, 0.75)` : 'rgba(255, 255, 255, 0.3)';
          ctx.fillRect(p.x + p.nx * wob - 1, p.y + p.ny * wob - 1, 2, 2);
        });
        pts.slice(1, -1).forEach((p, i) => {
          if (i >= lit) return;
          const k = ((f.t * 0.6 + i * 0.25) % 1);
          ctx.strokeStyle = `rgba(${rgb}, ${(0.5 * (1 - k)).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 26 + k * 50, 0, Math.PI * 2);
          ctx.stroke();
        });
        // the year each role started, right under its card
        ctx.font = '600 10px ' + f.font;
        const YEARS = [2013, 2021, 2023, 2026, '----']; // alfuix runs alongside, no start year
        pts.slice(1, -1).forEach((p, i) => {
          if (!YEARS[i]) return;
          ctx.fillStyle = `rgba(${rgb}, 0.35)`;
          ctx.fillRect(p.x, f.h - 34, 1, 10);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
          ctx.fillText(String(YEARS[i]), p.x - 12, f.h - 12);
        });
      },
    },

    // Education: a tree of knowledge grows branch by branch, its tips light up, then it fades for the next one
    growth: {
      build(f) {
        return { trees: [], next: 0 };
      },
      draw(f, st, dt, now) {
        const { ctx, rgb, me } = f;
        const seed = (x, y) => {
          const len = Math.min(f.h * 0.16, 110) * (0.7 + Math.random() * 0.5);
          st.trees.push({ b: [{ x, y, a: -Math.PI / 2 + (Math.random() - 0.5) * 0.4, len, grown: 0, depth: 0, done: false }], age: 0, fade: 1 });
        };
        if (f.still && !st.trees.length) {
          seed(f.w * 0.82, f.h);
          for (let k = 0; k < 400; k++) this.grow(st, 0.05);
        }
        if (!f.still && now > st.next && st.trees.length < 4) {
          st.next = now + 2600;
          seed(f.w * (0.05 + Math.random() * 0.9), f.h + 4);
        }
        if (!f.still) this.grow(st, dt);
        st.trees = st.trees.filter((t) => t.fade > 0);
        st.trees.forEach((t) => {
          ctx.lineWidth = 1;
          t.b.forEach((b) => {
            const ex = b.x + Math.cos(b.a) * b.len * b.grown;
            const ey = b.y + Math.sin(b.a) * b.len * b.grown;
            let a = (0.35 - b.depth * 0.035) * t.fade;
            if (me.on) a += Math.max(0, 1 - Math.hypot(me.x - ex, me.y - ey) / 140) * 0.4 * t.fade;
            ctx.strokeStyle = `rgba(${rgb}, ${a.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(b.x, b.y);
            ctx.lineTo(ex, ey);
            ctx.stroke();
            if (b.depth >= 4 && b.grown > 0.98) {
              ctx.fillStyle = `rgba(${rgb}, ${(0.8 * t.fade).toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(ex, ey, 2, 0, Math.PI * 2);
              ctx.fill();
            }
          });
        });
      },
      grow(st, dt) {
        st.trees.forEach((t) => {
          t.age += dt;
          if (t.age > 9) t.fade = Math.max(0, t.fade - dt * 0.5);
          t.b.slice().forEach((b) => {
            if (b.done) return;
            b.grown = Math.min(1, b.grown + (dt * 70) / b.len);
            if (b.grown >= 1) {
              b.done = true;
              if (b.depth < 6) {
                const ex = b.x + Math.cos(b.a) * b.len;
                const ey = b.y + Math.sin(b.a) * b.len;
                const kids = b.depth < 2 ? 2 : Math.random() < 0.75 ? 2 : 1;
                for (let k = 0; k < kids; k++) {
                  t.b.push({ x: ex, y: ey, a: b.a + (k ? 1 : -1) * (0.3 + Math.random() * 0.35), len: b.len * (0.68 + Math.random() * 0.12), grown: 0, depth: b.depth + 1, done: false });
                }
              }
            }
          });
        });
      },
    },

    // Awards: golden sparks rise up the panel like a trophy shelf being lit, with a slow spotlight behind the
    // awards. Pointing at an award (or tapping it) sends a burst of confetti stars and hexagons out of it
    laurels: {
      alpha: 1, // the field dims its own ambient sparks; the confetti bursts play at full strength
      build(f, prev) {
        const st = prev || { sparks: [], bursts: [], next: 0 };
        st.cards = $$('[data-am-award]', f.host);
        st.cards.forEach((el) => {
          if (el.dataset.amBurst) return;
          el.dataset.amBurst = '1';
          const go = () => { if (!f.still) st.pending = el; };
          el.addEventListener('pointerenter', go);
          el.addEventListener('click', go);
        });
        return st;
      },
      draw(f, st, dt, now) {
        const { ctx, rgb } = f;
        const light = document.documentElement.getAttribute('data-theme') === 'light';
        const gold = light ? '176, 128, 20' : '212, 184, 114';
        const ink = light ? '0, 120, 90' : rgb;
        const k = light ? 1.5 : 1;
        const A = (a) => Math.min(1, a * k).toFixed(3);
        const Q = (a) => A(a * 0.38); // ambient: as quiet as the other panels' fields
        const star = (x, y, r, rot) => {
          ctx.beginPath();
          for (let i = 0; i < 8; i++) {
            const rr = i % 2 ? r * 0.38 : r;
            const a = rot + (i * Math.PI) / 4;
            ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
          }
          ctx.closePath();
          ctx.fill();
        };
        const hex = (x, y, r, rot) => {
          ctx.beginPath();
          for (let i = 0; i < 6; i++) { const a = rot + i * 1.0472; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
          ctx.closePath();
          ctx.fill();
        };

        // spotlight: slow turning rays behind the first award
        const lead = st.cards[0] ? f.rect(st.cards[0]) : null;
        if (lead) {
          const cx = lead.x + Math.min(lead.w * 0.18, 120);
          const cy = lead.cy;
          const R = Math.max(lead.w, lead.h) * 0.9;
          const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
          g.addColorStop(0, `rgba(${gold}, ${Q(light ? 0.08 : 0.2)})`); // light theme: softer rays (40% of dark)
          g.addColorStop(1, `rgba(${gold}, 0)`);
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(f.t * 0.06);
          ctx.fillStyle = g;
          for (let i = 0; i < 10; i++) {
            ctx.rotate((Math.PI * 2) / 10);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, R, -0.07, 0.07);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }

        // rising sparks
        if (!f.still && now > st.next && st.sparks.length < 90) {
          st.next = now + 70;
          st.sparks.push({ x: Math.random() * f.w, y: f.h + 6, v: 18 + Math.random() * 34, sway: Math.random() * 6.3, s: 1 + Math.random() * 2.2, gold: Math.random() < 0.65, star: Math.random() < 0.3, life: 0 });
        }
        if (f.still && !st.sparks.length) {
          for (let i = 0; i < 60; i++) st.sparks.push({ x: Math.random() * f.w, y: Math.random() * f.h, v: 0, sway: Math.random() * 6.3, s: 1 + Math.random() * 2, gold: Math.random() < 0.65, star: Math.random() < 0.3, life: 0 });
        }
        st.sparks = st.sparks.filter((p) => p.y > -10);
        st.sparks.forEach((p) => {
          p.life += dt;
          p.y -= p.v * dt;
          const x = p.x + Math.sin(p.sway + p.life * 1.3) * 10;
          const up = 1 - p.y / f.h; // fades as it climbs
          const tw = 0.55 + Math.sin(p.life * 4 + p.sway) * 0.45;
          ctx.fillStyle = `rgba(${p.gold ? gold : ink}, ${Q((0.15 + (1 - up) * 0.45) * tw)})`;
          if (p.star) star(x, p.y, p.s * 2.2, p.life);
          else hex(x, p.y, p.s, p.life);
        });

        // confetti bursts from an award that was pointed at
        if (st.pending) {
          const r = f.rect(st.pending);
          st.pending = null;
          for (let i = 0; i < 46; i++) {
            const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
            const v = 120 + Math.random() * 200;
            st.bursts.push({ x: r.x + Math.random() * r.w, y: r.y + 4, vx: Math.cos(a) * v * 0.6, vy: Math.sin(a) * v, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10, s: 2 + Math.random() * 3, gold: Math.random() < 0.6, star: Math.random() < 0.45, life: 0, max: 1.2 + Math.random() * 0.8 });
          }
        }
        st.bursts = st.bursts.filter((b) => b.life < b.max);
        st.bursts.forEach((b) => {
          b.life += dt;
          b.vy += 300 * dt; // gravity
          b.vx *= Math.pow(0.4, dt);
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.rot += b.vr * dt;
          const fade = 1 - b.life / b.max;
          ctx.fillStyle = `rgba(${b.gold ? gold : ink}, ${A(0.9 * fade)})`;
          if (b.star) star(b.x, b.y, b.s * 1.6, b.rot);
          else hex(b.x, b.y, b.s, b.rot);
        });
      },
    },

    // Contact: messages travel in to the card while signal rings go out. Hovering "Get In Touch" or one of
    // the two path cards draws the messages to it, faster; a click sends a ripple
    signal: {
      build(f, prev) {
        const st = {
          anchor: $('[data-am-signal]', f.host), btn: $('[data-am-mail]', f.host), rings: prev ? prev.rings : [], next: 0, boost: 0,
          msgs: Array.from({ length: 80 }, () => ({ a: Math.random() * 6.3, r: Math.random(), v: 0.06 + Math.random() * 0.08, w: (Math.random() - 0.5) * 0.6 })),
        };
        // hovering the button or a path card draws the signals to it
        [st.btn, ...$$('.am-path', f.host)].forEach((el) => {
          if (!el || el.dataset.amSig) return;
          el.dataset.amSig = '1';
          el.addEventListener('pointerenter', () => { f.host.dataset.amHot = '1'; f.host.amTarget = el; });
          el.addEventListener('pointerleave', () => delete f.host.dataset.amHot);
        });
        return st;
      },
      draw(f, st, dt, now) {
        const { ctx, rgb } = f;
        const hot = f.host.dataset.amHot === '1';
        st.boost += ((hot ? 1 : 0) - st.boost) * 0.08;
        const card = st.anchor ? f.rect(st.anchor) : { cx: f.w / 2, cy: f.h / 2 };
        const tgt = f.host.amTarget || st.btn;
        const b = tgt ? f.rect(tgt) : card;
        // the target slides from the card to the button while it is hovered
        const cx = card.cx + (b.cx - card.cx) * st.boost;
        const cy = card.cy + (b.cy - card.cy) * st.boost;
        const max = Math.hypot(f.w, f.h) * 0.6;
        if (!f.still && now > st.next) {
          st.next = now + (hot ? 700 : 1700);
          st.rings.push({ x: cx, y: cy, t0: now });
        }
        st.rings = st.rings.filter((r) => now - r.t0 < 5200);
        ctx.lineWidth = 1;
        st.rings.forEach((r) => {
          if (now < r.t0) return;
          const k = (now - r.t0) / (r.small ? 1600 : 5200);
          if (k > 1) return;
          ctx.strokeStyle = `rgba(${rgb}, ${((r.small ? 0.6 : 0.35) * (1 - k)).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(r.x, r.y, (r.small ? 10 : 40) + k * (r.small ? 220 : max), 0, Math.PI * 2);
          ctx.stroke();
        });
        if (f.still) {
          [0.2, 0.45, 0.7].forEach((k) => {
            ctx.strokeStyle = `rgba(${rgb}, ${(0.3 * (1 - k)).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(cx, cy, 40 + k * max, 0, Math.PI * 2);
            ctx.stroke();
          });
        }
        const speed = 1 + st.boost * 2.5;
        st.msgs.forEach((m) => {
          if (!f.still) {
            m.r -= m.v * dt * speed;
            m.a += m.w * dt;
            if (m.r < 0.03) { m.r = 1; m.a = Math.random() * 6.3; }
          }
          const rr = 30 + m.r * max;
          const x = cx + Math.cos(m.a) * rr;
          const y = cy + Math.sin(m.a) * rr * 0.75;
          const tail = 18 + st.boost * 30;
          const tx = cx + Math.cos(m.a - m.w * 0.15) * (rr + tail);
          const ty = cy + Math.sin(m.a - m.w * 0.15) * (rr + tail) * 0.75;
          const a = Math.min(0.8, (1 - m.r) * (0.9 + st.boost * 0.4));
          ctx.strokeStyle = `rgba(${rgb}, ${(a * 0.5).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(x, y);
          ctx.stroke();
          ctx.fillStyle = `rgba(${rgb}, ${a.toFixed(3)})`;
          ctx.fillRect(x - 1, y - 1, 2, 2);
        });
      },
      down(f, st, x, y) {
        st.rings.push({ x, y, t0: performance.now(), small: true });
      },
    },
  };

  $$('[data-am-field]').forEach((canvas) => {
    const spec = FIELDS[canvas.dataset.amField];
    if (spec) runField(canvas, spec);
  });

  // -------------------------
  // Contact path cards: on hover, particles fly in and build a picture of the card in its empty corner.
  // Hiring builds a resume page that prints its lines and a download arrow; Working together builds a team
  // of linked nodes with signals running between them. Leaving scatters them again
  // -------------------------
  $$('[data-am-path]').forEach((card) => {
    const cv = $('[data-am-path-fx]', card);
    if (!cv || !motionOK()) return;
    const ctx = cv.getContext('2d');
    const rgb = primary();
    const kind = card.dataset.amPath;
    let pts = [];
    let links = [];
    let w = 0;
    let h = 0;
    let dpr = 1;
    let on = 0;
    let target = 0;
    let raf = 0;
    let t0 = 0;

    // target points for the picture, in a box at the card's top-right corner
    const shape = () => {
      const S = Math.min(kind === 'resume' ? 70 : 92, w * 0.24);
      const ox = w - S - 18;
      const oy = 14;
      const out = [];
      const line = (x1, y1, x2, y2, step = 5, tag = 0) => {
        const n = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / step));
        for (let i = 0; i <= n; i++) out.push({ x: ox + x1 + ((x2 - x1) * i) / n, y: oy + y1 + ((y2 - y1) * i) / n, tag });
      };
      const ring = (cx, cy, r, step = 5, tag = 0) => {
        const n = Math.max(6, Math.round((Math.PI * 2 * r) / step));
        for (let i = 0; i < n; i++) out.push({ x: ox + cx + Math.cos((i / n) * 6.283) * r, y: oy + cy + Math.sin((i / n) * 6.283) * r, tag });
      };
      links = [];
      if (kind === 'resume') {
        const pw = S * 0.62;
        const ph = S * 0.8;
        const px = S * 0.19;
        // page with a folded corner
        line(px, 0, px + pw - 14, 0); line(px + pw - 14, 0, px + pw, 14); line(px + pw, 14, px + pw, ph);
        line(px + pw, ph, px, ph); line(px, ph, px, 0); line(px + pw - 14, 0, px + pw - 14, 14, 4); line(px + pw - 14, 14, px + pw, 14, 4);
        // photo and text lines (tag 1..6 print in order)
        ring(px + 14, 16, 6, 4, 1);
        line(px + 26, 12, px + pw - 20, 12, 4, 1); line(px + 26, 20, px + pw - 30, 20, 4, 1);
        [34, 44, 54, 64].forEach((y, i) => line(px + 8, y * (ph / 80), px + pw - 8 - (i % 2) * 14, y * (ph / 80), 4, i + 2));
        // download arrow below the page
        line(px + pw / 2, ph + 5, px + pw / 2, ph + 15, 3.5, 7); line(px + pw / 2 - 5, ph + 10, px + pw / 2, ph + 15, 3.5, 7); line(px + pw / 2 + 5, ph + 10, px + pw / 2, ph + 15, 3.5, 7);
      } else {
        // a team: a centre node and five people around it, linked
        const c = { x: S / 2, y: S / 2 };
        const R = S * 0.38;
        ring(c.x, c.y, 9, 4, 1);
        for (let i = 0; i < 5; i++) {
          const a = -Math.PI / 2 + (i / 5) * 6.283;
          const nx = c.x + Math.cos(a) * R;
          const ny = c.y + Math.sin(a) * R;
          ring(nx, ny - 3, 4, 3, 2); // head
          ring(nx, ny + 7, 7, 4, 2); // shoulders (a small ring reads as a body at this size)
          links.push([ox + c.x, oy + c.y, ox + nx, oy + ny]);
          const b = -Math.PI / 2 + (((i + 1) % 5) / 5) * 6.283;
          links.push([ox + nx, oy + ny, ox + c.x + Math.cos(b) * R, oy + c.y + Math.sin(b) * R]);
        }
      }
      return out;
    };

    const build = () => {
      w = cv.clientWidth;
      h = cv.clientHeight;
      if (!w || !h) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      const goals = shape();
      pts = goals.map((g) => ({ gox: g.x, goy: g.y, tag: g.tag, sx: Math.random() * w, sy: Math.random() * h, d: Math.random() * 0.35 }));
    };

    let last = 0;
    const draw = (now) => {
      raf = 0;
      // time based, so the picture forms in about a second at any frame rate
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0.016;
      last = now;
      on += (target - on) * (1 - Math.exp(-dt * 4.5));
      if (Math.abs(target - on) < 0.01) on = target;
      const t = (now - t0) / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (on > 0.003) {
        // links and the signals on them (team)
        if (on > 0.6) {
          const k = (on - 0.6) / 0.4;
          ctx.lineWidth = 1;
          links.forEach(([x1, y1, x2, y2], i) => {
            ctx.strokeStyle = `rgba(${rgb}, ${(0.18 * k).toFixed(3)})`;
            ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
            const u = (t * 0.8 + i * 0.37) % 1;
            ctx.fillStyle = `rgba(${rgb}, ${(0.9 * k).toFixed(3)})`;
            ctx.beginPath(); ctx.arc(x1 + (x2 - x1) * u, y1 + (y2 - y1) * u, 1.6, 0, 6.283); ctx.fill();
          });
        }
        pts.forEach((p) => {
          // each dot flies in with its own delay
          const k = ease(clamp01((on - p.d) / (1 - p.d)));
          const dx = p.gox + (p.sx - p.gox) * (1 - k);
          const dy = p.goy + (p.sy - p.goy) * (1 - k);
          // resume lines "print" one after another once the page has formed
          let a = k * 0.7;
          if (kind === 'resume' && p.tag > 0) a *= clamp01((t * 1.6 - p.tag * 0.25) % 4);
          if (kind === 'resume' && p.tag === 7) a *= 0.6 + 0.4 * Math.sin(t * 4);
          if (a < 0.02) return;
          ctx.fillStyle = `rgba(${rgb}, ${a.toFixed(3)})`;
          ctx.fillRect(dx - 0.9, dy - 0.9, 1.8, 1.8);
        });
      }
      if (on !== target || target === 1) raf = requestAnimationFrame(draw);
      else last = 0;
    };
    const kick = () => { if (!raf) { last = 0; raf = requestAnimationFrame(draw); } };
    card.addEventListener('pointerenter', () => {
      if (!pts.length) build();
      pts.forEach((p) => { p.sx = Math.random() * w; p.sy = Math.random() * h; });
      t0 = performance.now();
      target = 1;
      kick();
    });
    card.addEventListener('pointerleave', () => { target = 0; kick(); });
    if ('ResizeObserver' in window) new ResizeObserver(() => { if (pts.length) build(); }).observe(cv);
  });

  // -------------------------
  // Contact: the buttons lean towards the pointer
  // -------------------------
  (() => {
    if (motionOK() && window.matchMedia('(hover: hover) and (pointer: fine)').matches && typeof gsap !== 'undefined') {
      $$('[data-am-magnet]').forEach((el) => {
        el.style.display = 'inline-flex';
        const x = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
        const y = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
        el.addEventListener('pointermove', (e) => {
          const r = el.getBoundingClientRect();
          x((e.clientX - (r.left + r.width / 2)) * 0.25);
          y((e.clientY - (r.top + r.height / 2)) * 0.35);
        });
        el.addEventListener('pointerleave', () => { x(0); y(0); });
      });
    }
  })();

  // ==========================================================================
  // Scroll and section motion
  // ==========================================================================
  if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
  gsap.registerPlugin(ScrollTrigger);

  const root = document.documentElement;
  const header = $('[data-am-header]');
  const stage = $('[data-am-stage]');
  const panels = $$('[data-am-panel]', stage);
  const N = panels.length;
  const navLinks = $$('[data-am-nav]');
  const pager = $('[data-am-pager]');
  const dotsBox = $('[data-am-dots]', pager);
  const setHead = () => root.style.setProperty('--am-head', `${header.offsetHeight}px`);

  // pager dots (one per section)
  const dots = panels.map((p, i) => {
    const d = document.createElement('i');
    d.title = p.dataset.amLabel;
    d.dataset.i = i;
    dotsBox.appendChild(d);
    return d;
  });
  $('[data-am-total]', pager).textContent = pad(N);

  // what a section shows when it arrives
  const items = (panel) => $$('[data-am-reveal], [data-am-stagger] > *, [data-am-skill], [data-am-flow] > li, [data-am-job], [data-am-globe]', panel);

  // counters in the intro
  let counted = false;
  const count = () => {
    if (counted || !motionOK()) return;
    counted = true;
    $$('[data-am-count]').forEach((el) => {
      const n = { v: 0 };
      gsap.to(n, { v: Number(el.dataset.amCount), duration: 2, ease: 'power3.out', delay: 0.4, onUpdate: () => (el.textContent = fmt(n.v)) });
    });
  };

  // Approach: the bars fill one after another; a step lights up when its bar is full
  const flowSection = $('#approach');
  const flowCount = $('[data-am-flow-count]');
  const lightStep = (li, i) => {
    if (!flowSection || !li) return;
    $('.am-step', li).classList.add('is-on');
    flowSection.dataset.amLit = Math.max(Number(flowSection.dataset.amLit || 0), i + 1);
    if (flowCount) flowCount.textContent = pad(flowSection.dataset.amLit);
  };
  const playFlow = (delay = 0.15) => {
    const tl = gsap.timeline({ delay });
    $$('[data-am-step]').forEach((li, i) => {
      tl.to($('[data-am-step-fill]', li), { scaleX: 1, duration: 0.18, ease: 'power1.inOut' }).add(() => lightStep(li, i));
    });
    return tl;
  };

  // Journey: the line fills node to node and each role lights up as it is reached
  const tlSection = $('#experience');
  const tlBox = $('[data-am-timeline]');
  const tlLine = $('[data-am-tl-line]');
  const jobs = $$('[data-am-job]');
  const fitLine = () => {
    const nodes = $$('[data-am-node]', tlBox);
    if (!nodes.length || !tlLine) return;
    const box = tlBox.getBoundingClientRect();
    const a = nodes[0].getBoundingClientRect();
    const b = nodes[nodes.length - 1].getBoundingClientRect();
    tlLine.style.top = `${a.top + a.height / 2 - box.top}px`;
    tlLine.style.left = `${a.left + a.width / 2 - box.left}px`;
    tlLine.style.width = `${Math.max(0, b.left + b.width / 2 - (a.left + a.width / 2))}px`;
  };
  const lightJob = (job, i) => {
    gsap.to($('[data-am-job-on]', job), { opacity: 1, scale: 1, duration: 0.3, ease: 'back.out(2)' });
    gsap.to($('.am-job', job), { opacity: 1, duration: 0.3 });
    tlSection.dataset.amLit = Math.max(Number(tlSection.dataset.amLit || 0), i + 1);
  };
  const playJobs = (delay = 0.15) => {
    fitLine();
    const each = 0.35; // seconds per role: the whole journey lights up in under two seconds
    const tl = gsap.timeline({ delay });
    tl.to('[data-am-tl-fill]', { scaleX: 1, duration: each * (jobs.length - 1), ease: 'none' }, 0);
    jobs.forEach((job, i) => tl.add(() => lightJob(job, i), i * each));
    return tl;
  };
  const resetSequences = () => {
    $$('.am-step.is-on').forEach((s) => s.classList.remove('is-on'));
    if (flowSection) delete flowSection.dataset.amLit;
    if (tlSection) delete tlSection.dataset.amLit;
    if (flowCount) flowCount.textContent = '00';
  };
  // everything lit, no motion
  const showAll = () => {
    $$('[data-am-step]').forEach((li, i) => { gsap.set($('[data-am-step-fill]', li), { scaleX: 1 }); lightStep(li, i); });
    fitLine();
    gsap.set('[data-am-tl-fill]', { scaleX: 1 });
    jobs.forEach((job, i) => {
      gsap.set($('[data-am-job-on]', job), { opacity: 1, scale: 1 });
      tlSection.dataset.amLit = i + 1;
    });
  };
  window.addEventListener('resize', fitLine);

  const mm = gsap.matchMedia();
  mm.add({ wide: '(min-width: 992px) and (min-height: 560px)', motion: '(prefers-reduced-motion: no-preference)' }, (mctx) => {
    const { wide, motion } = mctx.conditions;
    resetSequences();
    gsap.set('[data-am-job-on]', { opacity: 0, scale: 0.4 });
    return wide && motion ? setupWide() : setupStacked(motion);
  });

  // -------------------------
  // Wide: one pinned stage; each new panel slides in from the right over the one before
  // -------------------------
  function setupWide() {
    root.classList.add('am-h');
    root.style.scrollBehavior = 'auto';
    setHead();
    const shown = new WeakSet();
    const played = new Set();
    let cur = -1;
    let want = 0;
    let busy = false;
    let lastDone = 0;
    let lastWheel = 0;

    gsap.set($$('.am-job'), { opacity: 0.35 });
    panels.forEach((p, i) => { if (i) gsap.set(items(p), { autoAlpha: 0 }); });

    const tl = gsap.timeline({ defaults: { ease: 'none' } });
    for (let i = 1; i < N; i++) {
      const prev = panels[i - 1];
      tl.fromTo(panels[i], { xPercent: 100 }, { xPercent: 0, duration: 1 }, i - 1)
        .fromTo($('[data-am-inner]', panels[i]), { x: () => window.innerWidth * 0.12 }, { x: 0, duration: 1 }, i - 1)
        .to(prev, { xPercent: -28, duration: 1 }, i - 1)
        .to([$('[data-am-body]', prev), $('[data-am-field]', prev)], { opacity: 0.25, duration: 1 }, i - 1);
    }

    const reveal = (panel) => {
      if (shown.has(panel)) return;
      shown.add(panel);
      gsap.fromTo(items(panel), { x: 70, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.9, ease: 'expo.out', stagger: 0.05, overwrite: 'auto' });
      if (panel.id === 'intro') {
        gsap.from('[data-am-photo]', { scale: 0.92, autoAlpha: 0, duration: 1.4, ease: 'expo.out', delay: 0.2 });
        count();
      }
    };

    const activate = (i) => {
      cur = i;
      const panel = panels[i];
      navLinks.forEach((l) => l.classList.toggle('active', l.getAttribute('href') === `#${panel.id}`));
      dots.forEach((d, k) => d.classList.toggle('is-on', k === i));
      $('[data-am-index]', pager).textContent = pad(i + 1);
      $('[data-am-name]', pager).textContent = panel.dataset.amLabel;
      reveal(panel);
      if (!played.has(panel.id)) {
        if (panel.id === 'approach') { played.add(panel.id); playFlow(0.3); }
        if (panel.id === 'experience') { played.add(panel.id); playJobs(0.3); }
      }
    };

    const st = ScrollTrigger.create({
      trigger: stage,
      start: 'top top',
      end: () => `+=${window.innerHeight * (N - 1)}`,
      pin: true,
      scrub: 0.5,
      animation: tl,
      invalidateOnRefresh: true,
      // snap only settles a scrollbar drag on the nearest section (no momentum, never while a step is running)
      snap: { snapTo: () => (busy ? st.progress : Math.round(st.progress * (N - 1)) / (N - 1)), inertia: false, duration: { min: 0.3, max: 0.8 }, delay: 0.15, ease: 'power2.inOut' },
      onUpdate: (self) => {
        gsap.set('[data-am-progress]', { scaleX: self.progress });
        const i = Math.round(self.progress * (N - 1));
        if (i !== cur) activate(i);
        if (!busy) want = i;
      },
      onRefresh: setHead,
    });

    const yFor = (i) => st.start + ((st.end - st.start) * i) / (N - 1);
    const goTo = (i, now) => {
      i = Math.max(0, Math.min(N - 1, i));
      want = i;
      if (now) {
        window.scrollTo(0, yFor(i));
        return;
      }
      busy = true;
      const proxy = { y: window.scrollY };
      gsap.to(proxy, {
        y: yFor(i), duration: 1.05, ease: 'power3.inOut', overwrite: true,
        onUpdate: () => window.scrollTo(0, proxy.y),
        onComplete: () => { busy = false; lastDone = performance.now(); },
      });
    };

    // can this section's own content still scroll that way?
    const canScroll = (body, d) => body && (d > 0 ? body.scrollTop + body.clientHeight < body.scrollHeight - 2 : body.scrollTop > 2);
    const bodyOf = (el) => (el && el.closest ? el.closest('[data-am-body]') : null);

    const onWheel = (e) => {
      if (e.ctrlKey) return;
      const d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      const now = performance.now();
      const quiet = now - lastWheel > 200;
      lastWheel = now;
      // while a section is moving in, and for the tail of the swipe that moved it, nothing else scrolls
      if (busy || (!quiet && now - lastDone < 1000)) {
        e.preventDefault();
        return;
      }
      if (canScroll(bodyOf(e.target), d)) return;
      e.preventDefault();
      if (Math.abs(d) < 3) return;
      goTo(want + (d > 0 ? 1 : -1));
    };
    const onKey = (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]'))) return;
      const next = ['ArrowDown', 'PageDown', 'ArrowRight'].includes(e.key) || (e.key === ' ' && !e.shiftKey);
      const prev = ['ArrowUp', 'PageUp', 'ArrowLeft'].includes(e.key) || (e.key === ' ' && e.shiftKey);
      const body = $('[data-am-body]', panels[want]);
      if (next || prev) {
        if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && canScroll(body, next ? 1 : -1)) return;
        e.preventDefault();
        if (!busy) goTo(want + (next ? 1 : -1));
      } else if (e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        goTo(e.key === 'Home' ? 0 : N - 1);
      }
    };
    let touch = null;
    const onTouchStart = (e) => {
      const t = e.touches[0];
      touch = { x: t.clientX, y: t.clientY, body: bodyOf(e.target) };
    };
    const onTouchMove = (e) => {
      if (!touch) return;
      const dy = touch.y - e.touches[0].clientY;
      if (Math.abs(dy) > Math.abs(touch.x - e.touches[0].clientX) && canScroll(touch.body, dy)) return;
      if (e.cancelable) e.preventDefault();
    };
    const onTouchEnd = (e) => {
      if (!touch) return;
      const t = e.changedTouches[0];
      const dx = touch.x - t.clientX;
      const dy = touch.y - t.clientY;
      const d = Math.abs(dx) > Math.abs(dy) ? dx : dy;
      if (Math.abs(d) > 40 && !busy && !(Math.abs(dy) >= Math.abs(dx) && canScroll(touch.body, dy))) goTo(want + (d > 0 ? 1 : -1));
      touch = null;
    };
    const onNav = (e) => {
      const i = panels.findIndex((p) => `#${p.id}` === e.currentTarget.getAttribute('href'));
      if (i < 0) return;
      e.preventDefault();
      goTo(i);
    };
    const onPrev = () => !busy && goTo(want - 1);
    const onNext = () => !busy && goTo(want + 1);
    const onDot = (e) => e.target.dataset.i && goTo(Number(e.target.dataset.i));

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKey);
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd);
    navLinks.forEach((l) => l.addEventListener('click', onNav));
    $('[data-am-prev]', pager).addEventListener('click', onPrev);
    $('[data-am-next]', pager).addEventListener('click', onNext);
    dotsBox.addEventListener('click', onDot);

    // open on the section in the address bar, if any
    const start = panels.findIndex((p) => `#${p.id}` === window.location.hash);
    requestAnimationFrame(() => {
      ScrollTrigger.refresh();
      if (start > 0) goTo(start, true);
      else activate(Math.round(st.progress * (N - 1)));
    });

    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      navLinks.forEach((l) => l.removeEventListener('click', onNav));
      $('[data-am-prev]', pager).removeEventListener('click', onPrev);
      $('[data-am-next]', pager).removeEventListener('click', onNext);
      dotsBox.removeEventListener('click', onDot);
      root.classList.remove('am-h');
      root.style.scrollBehavior = '';
      resetSequences();
    };
  }

  // -------------------------
  // Stacked: sections follow each other; each one reveals as it scrolls in
  // -------------------------
  function setupStacked(motion) {
    gsap.to('[data-am-progress]', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });
    navLinks.forEach((link) => {
      const section = $(link.getAttribute('href'));
      if (!section) return;
      ScrollTrigger.create({ trigger: section, start: 'top 50%', end: 'bottom 50%', onToggle: (self) => link.classList.toggle('active', self.isActive) });
    });
    if (!motion) {
      showAll();
      gsap.set($$('.am-job'), { opacity: 1 });
      return () => resetSequences();
    }
    gsap.set($$('.am-job'), { opacity: 0.35 });
    gsap.from(items(panels[0]), { y: 30, autoAlpha: 0, duration: 1.1, ease: 'expo.out', stagger: 0.07, delay: 0.1 });
    gsap.from('[data-am-photo]', { scale: 0.92, autoAlpha: 0, duration: 1.4, ease: 'expo.out', delay: 0.2 });
    count();
    panels.slice(1).forEach((panel) => {
      items(panel).forEach((el) => {
        gsap.from(el, { y: 36, autoAlpha: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%', toggleActions: 'play none none none' } });
      });
    });
    $$('[data-am-step]').forEach((li, i) => {
      gsap.to($('[data-am-step-fill]', li), {
        scaleX: 1, duration: 0.6, ease: 'power1.inOut', delay: 0.3,
        scrollTrigger: { trigger: li, start: 'top 80%', toggleActions: 'play none none none' },
        onComplete: () => lightStep(li, i),
      });
    });
    ScrollTrigger.create({ trigger: tlBox, start: 'top 70%', once: true, onEnter: () => playJobs(0.2) });
    return () => resetSequences();
  }

  // -------------------------
  // Cards lean towards the pointer (fine pointers)
  // -------------------------
  if (motionOK() && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    $$('[data-am-tilt]').forEach((el) => {
      gsap.set(el, { transformPerspective: 900 });
      const rx = gsap.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3' });
      const ry = gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3' });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        ry(((e.clientX - r.left) / r.width - 0.5) * 6);
        rx(-((e.clientY - r.top) / r.height - 0.5) * 6);
      });
      el.addEventListener('pointerleave', () => { rx(0); ry(0); });
    });
  }

  // -------------------------
  // Jury card: the six judging criteria as a live scoring radar. A scan sweeps round and lights each score as it
  // passes, entries drift in from the edge to be judged, and pointing at the radar or at a criterion in the list
  // lights that axis and names it. Pointing at the card also sends a ring of sparks round the radar
  // -------------------------
  $$('[data-am-radar]').forEach((cv) => {
    const card = cv.closest('.am-jury');
    const ctx = cv.getContext('2d');
    const NAMES = ['Design & Visual', 'UX & Usability', 'Creativity', 'Content & Story', 'Technical', 'Overall'];
    const SCORE = [0.86, 0.86, 0.86, 0.86, 0.86, 0.86]; // even: the score shape stays a true hexagon
    const still = !motionOK();
    const shown = SCORE.map(() => 0); // scores grow in when the card is first seen
    const glow = SCORE.map(() => 0);  // each vertex lights as the scan passes it
    let w = 0, h = 0, dpr = 1, raf = 0, last = 0, t = 0, seen = false, visible = false;
    let hot = -1, hover = 0;
    const items = $$('[data-am-axis]', card);
    const setHot = (i) => {
      hot = i;
      items.forEach((li) => li.classList.toggle('is-hot', Number(li.dataset.amAxis) === i));
      if (still) draw(0);
    };
    const pings = [];
    const drift = Array.from({ length: 26 }, () => ({ a: Math.random() * 6.283, r: 1 + Math.random() * 0.5, v: 0.08 + Math.random() * 0.12, s: 0.8 + Math.random() * 1.2 }));
    const sparks = [];

    const size = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    };
    const colours = () => {
      const light = document.documentElement.getAttribute('data-theme') === 'light';
      return { light, ink: light ? '0, 120, 90' : primary(), gold: light ? '167, 122, 18' : '212, 184, 114', text: light ? '13, 27, 46' : '255, 255, 255' };
    };
    const axisPt = (i, r, cx, cy) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 3;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    };

    const draw = (dt) => {
      const C = colours();
      const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.36;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      t += dt;
      hover += ((hot >= 0 ? 1 : 0) - hover) * Math.min(1, dt * 8);

      // rings and axes
      ctx.lineWidth = 1;
      for (let k = 1; k <= 4; k++) {
        ctx.strokeStyle = `rgba(${C.ink}, ${k === 4 ? 0.35 : 0.14})`;
        ctx.setLineDash(k === 4 ? [] : [3, 4]);
        ctx.beginPath();
        for (let i = 0; i < 6; i++) { const [x, y] = axisPt(i, (R * k) / 4, cx, cy); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
        ctx.closePath(); ctx.stroke();
      }
      ctx.setLineDash([]);
      for (let i = 0; i < 6; i++) {
        const [x, y] = axisPt(i, R, cx, cy);
        ctx.strokeStyle = `rgba(${C.ink}, ${i === hot ? 0.85 : 0.18})`;
        ctx.lineWidth = i === hot ? 1.5 : 1;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.stroke();
      }

      // the scan: a turning wedge of light
      const sweep = still ? -Math.PI / 2 + 0.6 : (t * 0.9) % (Math.PI * 2) - Math.PI / 2;
      if (!still) {
        ctx.save();
        ctx.translate(cx, cy);
        for (let k = 0; k < 14; k++) {
          ctx.fillStyle = `rgba(${C.ink}, ${(0.12 * (1 - k / 14)).toFixed(3)})`;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, sweep - (k + 1) * 0.045, sweep - k * 0.045); ctx.closePath(); ctx.fill();
        }
        ctx.strokeStyle = `rgba(${C.ink}, 0.7)`;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(sweep) * R, Math.sin(sweep) * R); ctx.stroke();
        ctx.restore();
      }

      // scores grow in once, then breathe a little
      for (let i = 0; i < 6; i++) {
        if (seen) shown[i] += (SCORE[i] - shown[i]) * Math.min(1, dt * (2 + i * 0.4));
        const a = -Math.PI / 2 + (i * Math.PI) / 3;
        let d = Math.abs(((sweep - a) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2));
        if (!still && d < 0.08 && glow[i] < 0.5) { glow[i] = 1; const p = axisPt(i, R * shown[i], cx, cy); pings.push({ x: p[0], y: p[1], k: 0 }); }
        glow[i] = Math.max(0, glow[i] - dt * 1.2);
      }
      const breathe = 1 + (still ? 0 : Math.sin(t * 1.4) * 0.02); // the whole shape breathes, so it keeps its form
      const pts = shown.map((v, i) => axisPt(i, R * v * breathe, cx, cy));
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
      g.addColorStop(0, `rgba(${C.ink}, 0.06)`);
      g.addColorStop(1, `rgba(${C.ink}, ${(0.22 + hover * 0.08).toFixed(3)})`);
      ctx.fillStyle = g;
      ctx.strokeStyle = `rgba(${C.ink}, 0.9)`;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill(); ctx.stroke();

      // pings where the scan touches a score
      for (let j = pings.length - 1; j >= 0; j--) {
        const p = pings[j];
        p.k += dt * 1.6;
        if (p.k >= 1) { pings.splice(j, 1); continue; }
        ctx.strokeStyle = `rgba(${C.gold}, ${(0.8 * (1 - p.k)).toFixed(3)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(p.x, p.y, 3 + p.k * 14, 0, 6.283); ctx.stroke();
      }
      // score points: small hexagons, gold while lit
      pts.forEach(([x, y], i) => {
        const lit = Math.max(glow[i], i === hot ? 1 : 0);
        const r = 3.2 + lit * 2;
        ctx.fillStyle = lit > 0.05 ? `rgba(${C.gold}, ${(0.6 + lit * 0.4).toFixed(3)})` : `rgba(${C.ink}, 1)`;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) { const a = k * 1.0472; k ? ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : ctx.moveTo(x + r, y); }
        ctx.closePath(); ctx.fill();
      });

      // entries drifting in from the rim to be judged
      drift.forEach((p) => {
        if (!still) { p.r -= p.v * dt * 0.35; p.a += dt * 0.15; }
        if (p.r < 0.15) { p.r = 1.35 + Math.random() * 0.25; p.a = Math.random() * 6.283; }
        const x = cx + Math.cos(p.a) * R * p.r, y = cy + Math.sin(p.a) * R * p.r;
        const fade = Math.min(1, (1.6 - p.r) * 1.5) * Math.min(1, p.r * 3);
        ctx.fillStyle = `rgba(${C.ink}, ${(0.55 * fade).toFixed(3)})`;
        ctx.fillRect(x - p.s / 2, y - p.s / 2, p.s, p.s);
      });

      // sparks thrown round the radar when the card is pointed at
      for (let j = sparks.length - 1; j >= 0; j--) {
        const s = sparks[j];
        s.k += dt;
        if (s.k > s.max) { sparks.splice(j, 1); continue; }
        s.a += s.v * dt;
        const rr = R * (1.12 + s.k * 0.35);
        ctx.fillStyle = `rgba(${s.gold ? C.gold : C.ink}, ${(1 - s.k / s.max).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(cx + Math.cos(s.a) * rr, cy + Math.sin(s.a) * rr, s.s, 0, 6.283); ctx.fill();
      }

      // the name of the lit criterion beside its point
      if (hot >= 0) {
        const [x, y] = axisPt(hot, R + 16, cx, cy);
        const label = NAMES[hot];
        ctx.font = '600 11px Inter, system-ui, sans-serif';
        const tw = ctx.measureText(label).width + 14;
        const lx = Math.max(2, Math.min(w - tw - 2, x - tw / 2));
        const ly = Math.max(2, Math.min(h - 22, y - 10));
        ctx.globalAlpha = hover;
        ctx.fillStyle = `rgba(${C.ink}, 0.95)`;
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(lx, ly, tw, 20, 5) : ctx.rect(lx, ly, tw, 20); ctx.fill();
        ctx.fillStyle = C.light ? '#fff' : '#04130d';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, lx + 7, ly + 10.5);
        ctx.globalAlpha = 1;
      }
    };

    const loop = (now) => {
      raf = 0;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      draw(dt);
      if (visible && !still) raf = requestAnimationFrame(loop);
    };
    const kick = () => { if (!raf) { last = 0; raf = requestAnimationFrame(loop); } };

    size();
    if ('ResizeObserver' in window) new ResizeObserver(() => { size(); if (still || !visible) draw(0); }).observe(cv);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => es.forEach((e) => {
        visible = e.isIntersecting;
        if (visible) { if (!seen) { seen = true; if (still) SCORE.forEach((v, i) => (shown[i] = v)); } still ? draw(0) : kick(); }
      })).observe(cv);
    } else { seen = visible = true; kick(); }
    window.addEventListener('themechange', () => draw(0));

    // pointing at the radar lights the nearest axis
    cv.addEventListener('pointermove', (e) => {
      const r = cv.getBoundingClientRect();
      const dx = e.clientX - r.left - w / 2, dy = e.clientY - r.top - h / 2;
      if (Math.hypot(dx, dy) < 10) { setHot(-1); return; }
      const a = Math.atan2(dy, dx) + Math.PI / 2;
      setHot(((Math.round(a / (Math.PI / 3)) % 6) + 6) % 6);
    });
    cv.addEventListener('pointerleave', () => setHot(-1));
    // ... or at a criterion in the list
    items.forEach((li) => {
      const on = () => setHot(Number(li.dataset.amAxis));
      const off = () => setHot(-1);
      li.addEventListener('pointerenter', on); li.addEventListener('focus', on);
      li.addEventListener('pointerleave', off); li.addEventListener('blur', off);
    });
    // pointing at the card throws a ring of sparks round the radar
    if (card && !still) card.addEventListener('pointerenter', () => {
      for (let i = 0; i < 28; i++) sparks.push({ a: Math.random() * 6.283, v: (Math.random() < 0.5 ? -1 : 1) * (1.5 + Math.random() * 2), k: 0, max: 0.8 + Math.random() * 0.7, s: 1 + Math.random() * 1.6, gold: Math.random() < 0.5 });
    });
  });

  // the portrait leans towards the pointer
  if (motionOK() && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const frame = $('[data-am-photo-frame]');
    const zone = frame && frame.closest('[data-am-panel]');
    if (frame && zone) {
      gsap.set(frame, { transformPerspective: 900 });
      const rx = gsap.quickTo(frame, 'rotationX', { duration: 0.8, ease: 'power3' });
      const ry = gsap.quickTo(frame, 'rotationY', { duration: 0.8, ease: 'power3' });
      zone.addEventListener('pointermove', (e) => {
        const r = frame.getBoundingClientRect();
        ry(Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / 600)) * 10);
        rx(-Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / 600)) * 8);
      });
      zone.addEventListener('pointerleave', () => { rx(0); ry(0); });
    }
  }
  // the floating labels beside the portrait drift with the pointer, each at its own depth
  if (motionOK() && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const floats = $$('[data-am-float]');
    const zone = floats.length && floats[0].closest('[data-am-panel]');
    if (zone) {
      const movers = floats.map((el) => ({
        d: parseFloat(el.dataset.depth) || 1,
        x: gsap.quickTo(el, 'x', { duration: 0.9, ease: 'power3' }),
        y: gsap.quickTo(el, 'y', { duration: 0.9, ease: 'power3' }),
      }));
      zone.addEventListener('pointermove', (e) => {
        const nx = e.clientX / window.innerWidth - 0.5;
        const ny = e.clientY / window.innerHeight - 0.5;
        movers.forEach((m) => { m.x(nx * 18 * m.d); m.y(ny * 14 * m.d); });
      });
      zone.addEventListener('pointerleave', () => movers.forEach((m) => { m.x(0); m.y(0); }));
    }
  }
  // -------------------------
  // Photo hologram: by default the portrait is projected as a hologram in the brand colour: a tinted,
  // scan-lined image with a rim glow, a soft flicker, a scan band, a rare glitch and a light beam from below.
  // Pointing at it (or tapping on touch screens) shows the real photo; leaving brings the hologram back
  // -------------------------
  (() => {
    const frame = $('[data-am-photo-frame]');
    const img = frame && $('[data-am-photo-img]', frame);
    const cv = frame && $('[data-am-photo-dots]', frame);
    if (!cv || !cv.getContext) return;
    const ctx = cv.getContext('2d');
    const still = !motionOK();
    const rgb = primary().split(',').map((n) => parseInt(n, 10));
    let holo = null;
    let glow = null;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let real = 0;
    let target = 0;
    let raf = 0;
    let visible = true;
    let t0 = 0;
    let glitchAt = 2.5;

    // the photo sits at the bottom of the frame with room above the head (object-fit: contain, bottom)
    const place = (W, H) => {
      const sc = Math.min(W / img.naturalWidth, H / img.naturalHeight);
      const dw = img.naturalWidth * sc;
      const dh = img.naturalHeight * sc;
      return [(W - dw) / 2, H - dh, dw, dh];
    };

    // Built with canvas blend modes only (no pixel reads), so it also works when the page is opened from
    // disk (file://), where reading an image's pixels is blocked
    const build = () => {
      w = cv.clientWidth;
      h = cv.clientHeight;
      if (!w || !h || !img.naturalWidth) return false;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      const W = cv.width;
      const H = cv.height;
      const box = place(W, H);
      const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
      const col = `rgb(${rgb})`;
      holo = mk();
      const hx = holo.getContext('2d');
      // 1. the photo, lifted and with more contrast where filters are supported
      if ('filter' in hx) hx.filter = 'grayscale(1) contrast(1.25) brightness(1.15)';
      hx.drawImage(img, ...box);
      hx.filter = 'none';
      // 2. recolour: the brand hue with the photo's light and shade
      hx.globalCompositeOperation = 'color';
      hx.fillStyle = col;
      hx.fillRect(0, 0, W, H);
      // 3. lift the shadows a little so dark areas (hair, suit) still read as light
      hx.globalCompositeOperation = 'screen';
      hx.fillStyle = `rgba(${rgb}, 0.22)`;
      hx.fillRect(0, 0, W, H);
      // 4. keep only the person
      hx.globalCompositeOperation = 'destination-in';
      hx.drawImage(img, ...box);
      // 5. the lower part dissolves into the light, so the figure rises out of the base
      const fadeTop = box[1] + box[3] * 0.62;
      const fg = hx.createLinearGradient(0, fadeTop, 0, box[1] + box[3]);
      fg.addColorStop(0, 'rgba(0, 0, 0, 0)');
      fg.addColorStop(1, 'rgba(0, 0, 0, 1)');
      hx.globalCompositeOperation = 'destination-out';
      hx.fillStyle = fg;
      hx.fillRect(0, fadeTop, W, H - fadeTop);
      // 6. scan lines
      const pitch = Math.max(2, Math.round(1.5 * dpr));
      hx.globalCompositeOperation = 'destination-out';
      hx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      for (let y = 0; y < H; y += pitch * 2) hx.fillRect(0, y, W, pitch);
      hx.globalCompositeOperation = 'source-over';
      // a soft glow around the outline
      glow = mk();
      const gx = glow.getContext('2d');
      if ('filter' in gx) gx.filter = `blur(${Math.round(10 * dpr)}px)`;
      gx.drawImage(img, ...box);
      gx.filter = 'none';
      gx.globalCompositeOperation = 'source-in';
      gx.fillStyle = col;
      gx.fillRect(0, 0, W, H);
      if (!('filter' in gx)) { gx.globalCompositeOperation = 'destination-out'; gx.globalAlpha = 0.6; gx.fillRect(0, 0, W, H); }
      gx.globalCompositeOperation = 'destination-out';
      gx.globalAlpha = 1;
      const gg = gx.createLinearGradient(0, box[1] + box[3] * 0.55, 0, box[1] + box[3]);
      gg.addColorStop(0, 'rgba(0, 0, 0, 0)');
      gg.addColorStop(1, 'rgba(0, 0, 0, 1)');
      gx.fillStyle = gg;
      gx.fillRect(0, 0, W, H);
      return true;
    };

    const draw = (now) => {
      const W = cv.width;
      const H = cv.height;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const fade = 1 - real;
      if (!holo) return;
      if (fade < 0.005) { beam(1); return; }
      const t = still ? 0 : (now - t0) / 1000;
      // flicker: a gentle wobble with a rare dip
      let fl = still ? 1 : 0.9 + 0.06 * Math.sin(t * 9) + 0.04 * Math.sin(t * 23);
      if (!still && (t % 5.3) < 0.08) fl *= 0.55;
      ctx.globalAlpha = fade * fl;
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(holo, 0, 0);
      // now and then a few horizontal slices jump sideways (more while it hands over to the real photo)
      const glitching = !still && (t > glitchAt && t < glitchAt + 0.18);
      if (t > glitchAt + 0.18) glitchAt = t + 2.5 + Math.random() * 3;
      if (glitching || (real > 0.05 && real < 0.9)) {
        for (let k = 0; k < 3; k++) {
          const y = Math.random() * H;
          const sh = (6 + Math.random() * 18) * dpr;
          const off = (Math.random() - 0.5) * 16 * dpr;
          ctx.clearRect(0, y, W, sh);
          ctx.drawImage(holo, 0, y, W, sh, off, y, W, sh);
        }
      }
      // the scan band, lit only where the hologram is
      if (!still) {
        const by = ((t % 4.2) / 4.2) * (H + 160 * dpr) - 80 * dpr;
        const g = ctx.createLinearGradient(0, by - 40 * dpr, 0, by + 40 * dpr);
        g.addColorStop(0, `rgba(${rgb}, 0)`);
        g.addColorStop(0.5, `rgba(${rgb}, 0.55)`);
        g.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = g;
        ctx.fillRect(0, by - 40 * dpr, W, 80 * dpr);
      }
      // glow and the projector beam go behind
      ctx.globalCompositeOperation = 'destination-over';
      ctx.globalAlpha = fade * fl * 0.45;
      ctx.drawImage(glow, 0, 0);
      beam(1);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
    };
    // the projector beam stays on in both states (behind whatever is drawn)
    function beam(k) {
      const W = cv.width;
      const H = cv.height;
      ctx.globalCompositeOperation = 'destination-over';
      ctx.globalAlpha = 0.5 * k;
      const g = ctx.createLinearGradient(0, H, 0, 0);
      g.addColorStop(0, `rgba(${rgb}, 0.35)`);
      g.addColorStop(0.6, `rgba(${rgb}, 0.06)`);
      g.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(W * 0.12, H);
      ctx.lineTo(W * 0.88, H);
      ctx.lineTo(W * 0.98, 0);
      ctx.lineTo(W * 0.02, 0);
      ctx.closePath();
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
    }
    const loop = (now) => {
      raf = 0;
      real += (target - real) * (still ? 1 : 0.1);
      if (Math.abs(target - real) < 0.003) real = target;
      draw(now);
      const settled = real === target && (real === 1 || still);
      if (visible && !settled) raf = requestAnimationFrame(loop);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
    const setReal = (on) => {
      target = on ? 1 : 0;
      frame.classList.toggle('is-real', on);
      kick();
    };

    const start = () => {
      try {
        if (!build()) return;
      } catch (err) {
        return; // the real photo stays visible
      }
      t0 = performance.now();
      frame.classList.add('has-dots');
      kick();
    };
    if (img.complete && img.naturalWidth) start();
    else img.addEventListener('load', start, { once: true });

    frame.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') setReal(true); });
    frame.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') setReal(false); });
    frame.addEventListener('click', () => setReal(target === 0));
    let rz = 0;
    if ('ResizeObserver' in window) {
      new ResizeObserver(() => {
        clearTimeout(rz);
        rz = setTimeout(() => { if (frame.classList.contains('has-dots') && build()) kick(); }, 120);
      }).observe(cv);
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) kick(); }).observe(frame);
    }
  })();

  // phones: the "Open to" row slides on by itself, one label every 2.5 s, back to the start at the end.
  // It pauses while someone swipes it and picks up again a few seconds later
  (() => {
    const row = $('.am-floats');
    if (!row || !motionOK()) return;
    const mq = window.matchMedia('(max-width: 767.98px)');
    let timer = 0;
    let idleUntil = 0;
    let visible = true;
    const step = () => {
      if (!mq.matches || !visible || Date.now() < idleUntil) return;
      const chips = Array.from(row.children);
      const max = row.scrollWidth - row.clientWidth;
      if (max <= 2) return;
      if (row.scrollLeft >= max - 4) {
        row.scrollTo({ left: 0, behavior: 'smooth' });
        return;
      }
      const left = row.getBoundingClientRect().left;
      const next = chips.find((c) => c.getBoundingClientRect().left - left > 30); // past the row's own 20px padding
      row.scrollTo({ left: next ? Math.min(max, row.scrollLeft + next.getBoundingClientRect().left - left - 20) : max, behavior: 'smooth' });
    };
    const pause = () => { idleUntil = Date.now() + 4000; };
    row.addEventListener('touchstart', pause, { passive: true });
    row.addEventListener('pointerdown', pause);
    row.addEventListener('wheel', pause, { passive: true });
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(row);
    timer = setInterval(step, 2500);
  })();

  // the scan line travels the full height of the photo
  const setPhotoH = () => $$('[data-am-photo-frame]').forEach((el) => el.style.setProperty('--am-photo-h', `${el.offsetHeight}px`));
  setPhotoH();
  window.addEventListener('resize', setPhotoH);

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
})();

/* Intro count cards: a small particle burst rises from a card when it is pointed at or focused.
   Self-contained (its own colour + reduced-motion check) so it does not depend on the module above. */
(function () {
  var cards = document.querySelectorAll("[data-am-count-card]");
  if (!cards.length) return;
  var REDUCED = window.matchMedia && !matchMedia("(prefers-reduced-motion: no-preference)").matches;
  var TAU = Math.PI * 2;
  function accent() { return getComputedStyle(document.documentElement).getPropertyValue("--bs-primary-rgb").trim() || "89,255,192"; }
  function hex(ctx, x, y, r, rot) { ctx.beginPath(); for (var i = 0; i < 6; i++) { var a = rot + i * 1.0472, hx = x + Math.cos(a) * r, hy = y + Math.sin(a) * r; i ? ctx.lineTo(hx, hy) : ctx.moveTo(hx, hy); } ctx.closePath(); ctx.fill(); }

  cards.forEach(function (card) {
    var cv = card.querySelector(".am-count-fx");
    if (!cv) return;
    var ctx = cv.getContext("2d"), dpr = Math.min(window.devicePixelRatio || 1, 2), w = 0, h = 0, raf = 0, parts = [], last = 0;
    function size() { var r = card.getBoundingClientRect(); w = r.width; h = r.height; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function spawn() {
      if (REDUCED) return;
      if (!w) size();
      var n = 26, acc = accent();
      for (var i = 0; i < n; i++) {
        var a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, sp = 50 + Math.random() * 150;
        parts.push({ x: w * (0.15 + Math.random() * 0.7), y: h + 6, vx: Math.cos(a) * sp * 0.55, vy: Math.sin(a) * sp, life: 0, max: 0.8 + Math.random() * 0.7, s: 1.6 + Math.random() * 2.4, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 8, star: Math.random() < 0.3 });
      }
      if (!raf) { last = 0; raf = requestAnimationFrame(frame); }
    }
    function frame(now) {
      raf = 0;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now;
      ctx.clearRect(0, 0, w, h);
      var acc = accent();
      for (var i = parts.length - 1; i >= 0; i--) {
        var p = parts[i];
        p.life += dt; if (p.life >= p.max) { parts.splice(i, 1); continue; }
        p.vy += 120 * dt; p.vx *= Math.pow(0.5, dt); p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        var fade = 1 - p.life / p.max;
        ctx.fillStyle = "rgba(" + acc + "," + (0.85 * fade).toFixed(3) + ")";
        hex(ctx, p.x, p.y, p.s, p.rot);
      }
      if (parts.length) raf = requestAnimationFrame(frame); else ctx.clearRect(0, 0, w, h);
    }
    window.addEventListener("resize", function () { size(); });
    card.addEventListener("pointerenter", spawn);
    card.addEventListener("focus", spawn);
    card.addEventListener("click", spawn);
  });
})();
