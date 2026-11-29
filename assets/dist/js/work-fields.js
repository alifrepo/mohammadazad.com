/*!
 * Home page "My Work" cards: the case studies' own hero fields, running on each card's canvas
 * Each portfolio case study (portfolio/<project>/) draws a field behind its hero (data-pf-field in portfolio.js).
 * This file carries the same fields, so a card on the home page shows its project's real effect:
 * <canvas class="wk-field" data-wk-field="girih"> as a direct child of the card's .wk-live. The card's .wk-copy
 * (also .pf-hero-copy) and .wk-stage (data-pf-stack) are what the field keeps clear of, like on the page.
 * Generated from assets/dist/js/portfolio.js: when a field changes there, copy it here.
 *
 * © 2026 Mohammad Azad
 */
(function () {
  'use strict';

  // on the page, the pointer counts only over the background; on a card the whole card is one link, so only
  // something clickable inside it (not the card's own <a>) counts
  const wkHit = (e, sel) => {
    const hit = e.target.closest(sel);
    return !!hit && !hit.querySelector('.wk-live');
  };

  const $ = (sel, ctx = document) => ctx.querySelector(sel);

  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  const pad = (n, len = 2) => String(n).padStart(len, '0');

  const motionOK = () => window.matchMedia('(prefers-reduced-motion: no-preference)').matches;

  const spots = $$('.pf-spot');

  function initField(canvas) {
    const ctx = canvas.getContext('2d');
    const host = canvas.parentElement;
    const labels = (canvas.dataset.pfFieldLabels || 'In store|In use|Damaged|Expired').split('|');
    const prefix = canvas.dataset.pfFieldPrefix || 'AS-';
    const colors = ['79, 142, 247', '47, 227, 140', '255, 107, 107', '246, 194, 62'];
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    const SCAN_R = 150;
    const still = !motionOK();
    const pointer = { x: 0, y: 0, active: false, t: 0 };
    const pulses = [];
    const sweep = { y: -1, start: 0, next: performance.now() + 1800 };
    let w = 0;
    let h = 0;
    let boxes = [];
    let raf = 0;
    let visible = false;

    function build() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(120, (w * h) / 14000));
      boxes = Array.from({ length: count }, () => {
        const z = [0.45, 0.7, 1][Math.floor(Math.random() * 3)];
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          z,
          r: (6 + Math.random() * 7) * z,
          vx: (Math.random() - 0.5) * 0.08 * z,
          vy: -(0.08 + Math.random() * 0.14) * z,
          s: Math.floor(Math.random() * labels.length),
          id: prefix + (1000 + Math.floor(Math.random() * 9000)),
          glow: 0,
          check: 0,
        };
      });
    }

    const corner = (b, deg) => [b.x + Math.cos((deg * Math.PI) / 180) * b.r, b.y + Math.sin((deg * Math.PI) / 180) * b.r];

    // an isometric box: hexagon outline, top face, and the three inner edges
    function drawBox(b) {
      const c = colors[b.s % colors.length];
      const lit = b.glow;
      const top = corner(b, -90);
      const tr = corner(b, -30);
      const tl = corner(b, 210);
      ctx.beginPath();
      [-90, -30, 30, 90, 150, 210].forEach((deg, k) => {
        const p = corner(b, deg);
        k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]);
      });
      ctx.closePath();
      ctx.lineWidth = 1;
      ctx.strokeStyle = lit > 0.02 ? 'rgba(' + c + ',' + (0.3 + lit * 0.7) + ')' : 'rgba(255, 255, 255,' + (0.05 + b.z * 0.09) + ')';
      ctx.stroke();
      if (lit > 0.02) {
        ctx.beginPath();
        ctx.moveTo(top[0], top[1]);
        ctx.lineTo(tr[0], tr[1]);
        ctx.lineTo(b.x, b.y);
        ctx.lineTo(tl[0], tl[1]);
        ctx.closePath();
        ctx.fillStyle = 'rgba(' + c + ',' + lit * 0.35 + ')';
        ctx.fill();
      }
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x, b.y + b.r);
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(tr[0], tr[1]);
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(tl[0], tl[1]);
      ctx.stroke();
      // ticked off by a scan pulse
      if (b.check > 0.02) {
        ctx.beginPath();
        ctx.moveTo(b.x + b.r * 0.9, b.y - b.r * 1.3);
        ctx.lineTo(b.x + b.r * 1.25, b.y - b.r * 0.95);
        ctx.lineTo(b.x + b.r * 1.9, b.y - b.r * 1.75);
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = 'rgba(47, 227, 140,' + b.check + ')';
        ctx.stroke();
      }
    }

    // the asset tag beside the box the scanner is on: id and status, on a cut-corner plate
    function drawTag(b) {
      const c = colors[b.s % colors.length];
      const text = b.id + '  ·  ' + labels[b.s % labels.length].toUpperCase();
      ctx.font = '10px ' + mono;
      const tw = ctx.measureText(text).width + 18;
      const x = b.x + b.r + 14;
      const y = b.y - b.r - 22;
      const k = 4;
      ctx.beginPath();
      ctx.moveTo(x + k, y);
      ctx.lineTo(x + tw - k, y);
      ctx.lineTo(x + tw, y + k);
      ctx.lineTo(x + tw, y + 20 - k);
      ctx.lineTo(x + tw - k, y + 20);
      ctx.lineTo(x + k, y + 20);
      ctx.lineTo(x, y + 20 - k);
      ctx.lineTo(x, y + k);
      ctx.closePath();
      ctx.fillStyle = 'rgba(6, 18, 42, 0.92)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(' + c + ', 0.8)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(b.x + b.r * 0.7, b.y - b.r * 0.7);
      ctx.lineTo(x, y + 10);
      ctx.stroke();
      ctx.fillStyle = 'rgb(' + c + ')';
      ctx.fillText(text, x + 9, y + 14);
    }

    function drawPulse(p, now) {
      const t = (now - p.t0) / 1100;
      if (t >= 1) return false;
      const r = 20 + t * 300;
      const k = r * 0.22;
      ctx.beginPath();
      ctx.moveTo(p.x - r + k, p.y - r);
      ctx.lineTo(p.x + r - k, p.y - r);
      ctx.lineTo(p.x + r, p.y - r + k);
      ctx.lineTo(p.x + r, p.y + r - k);
      ctx.lineTo(p.x + r - k, p.y + r);
      ctx.lineTo(p.x - r + k, p.y + r);
      ctx.lineTo(p.x - r, p.y + r - k);
      ctx.lineTo(p.x - r, p.y - r + k);
      ctx.closePath();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(' + getComputedStyle(host).getPropertyValue('--pf-accent-rgb') + ',' + (1 - t) * 0.8 + ')';
      ctx.stroke();
      // the ring is a square: a box is crossed when its larger offset matches the ring's half-size
      boxes.forEach((b) => {
        const d = Math.max(Math.abs(b.x - p.x), Math.abs(b.y - p.y));
        if (Math.abs(d - r) < 10) {
          b.check = 1;
          b.glow = 1;
        }
      });
      return true;
    }

    function frame(now) {
      raf = visible && !still ? requestAnimationFrame(frame) : 0;
      ctx.clearRect(0, 0, w, h);

      // idle sweep when nobody is pointing: a line passes down the field every few seconds
      const idle = !pointer.active || now - pointer.t > 3000;
      if (idle && sweep.y < 0 && now > sweep.next) sweep.start = now;
      sweep.y = idle && now >= sweep.start && now - sweep.start < 4200 ? ((now - sweep.start) / 4200) * (h + 80) - 40 : -1;
      if (sweep.y < 0 && now - sweep.start >= 4200 && sweep.next <= sweep.start) sweep.next = now + 3500;
      if (sweep.y >= 0) {
        const g = ctx.createLinearGradient(0, 0, w, 0);
        g.addColorStop(0, 'rgba(61, 139, 255, 0)');
        g.addColorStop(0.5, 'rgba(61, 139, 255, 0.35)');
        g.addColorStop(1, 'rgba(61, 139, 255, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, sweep.y, w, 1);
      }

      let nearest = null;
      let nearestD = Infinity;
      boxes.forEach((b) => {
        if (!still) {
          b.x += b.vx;
          b.y += b.vy;
          if (b.y < -20) {
            b.y = h + 20;
            b.x = Math.random() * w;
          }
          if (b.x < -20) b.x = w + 20;
          if (b.x > w + 20) b.x = -20;
        }
        let target = 0;
        if (pointer.active) {
          const d = Math.hypot(b.x - pointer.x, b.y - pointer.y);
          if (d < SCAN_R) target = 1 - d / SCAN_R;
          if (d < nearestD && b.z > 0.6) {
            nearestD = d;
            nearest = b;
          }
        }
        if (sweep.y >= 0) {
          const d = Math.abs(b.y - sweep.y);
          if (d < 36) target = Math.max(target, (1 - d / 36) * 0.9);
        }
        b.glow += (target - b.glow) * 0.14;
        b.check = Math.max(0, b.check - 0.01);
        drawBox(b);
      });

      for (let i = pulses.length - 1; i >= 0; i--) if (!drawPulse(pulses[i], now)) pulses.splice(i, 1);
      if (nearest && nearestD < SCAN_R * 0.55) drawTag(nearest);
    }

    const start = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      // over a button or link the cursor scans that instead, so the field steps back
      pointer.active = !wkHit(e, 'a, button, label, input');
      pointer.t = performance.now();
    });
    host.addEventListener('pointerleave', () => (pointer.active = false));
    host.addEventListener('pointerdown', (e) => {
      if (still || wkHit(e, 'a, button, [data-pf-zoom]')) return;
      const r = host.getBoundingClientRect();
      pulses.push({ x: e.clientX - r.left, y: e.clientY - r.top, t0: performance.now() });
    });

    build();
    if (still) frame(performance.now());
    let resizeRaf = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        build();
        if (still) frame(performance.now());
      });
    }).observe(host);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    }).observe(host);
  }

  function initDays(canvas) {
    const ctx = canvas.getContext('2d');
    const host = canvas.parentElement;
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    const STATUS = [
      { rgb: '47, 227, 140', text: (d) => 'IN 08:' + (40 + (d.seed % 20)) },
      { rgb: '255, 179, 71', text: (d) => 'LATE ' + (5 + (d.seed % 40)) + ' MIN' },
      { rgb: '255, 92, 92', text: () => 'ABSENT' },
      { rgb: '124, 132, 255', text: (d) => '+' + (1 + (d.seed % 3)) + '.' + (d.seed % 10) + 'H OVERTIME' },
    ];
    const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
    const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    const GAP = 26; // between days
    const MONTH_GAP = 30; // extra air between months
    const READ_R = 130;
    const still = !motionOK();
    const pointer = { x: 0, y: 0, active: false, t: 0 };
    const punches = [];
    const sweep = { x: -1, start: 0, next: performance.now() + 1500 };
    let w = 0;
    let h = 0;
    let days = [];
    let raf = 0;
    let visible = false;

    // months as real calendars (Monday first), tiled from the top left; weekends are rest days with no status
    function build() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      days = [];
      const mw = 7 * GAP + MONTH_GAP;
      const mh = 6 * GAP + MONTH_GAP;
      const cols = Math.ceil(w / mw) + 1;
      const rows = Math.ceil(h / mh) + 1;
      for (let my = 0; my < rows; my++) {
        for (let mx = 0; mx < cols; mx++) {
          const month = (my * cols + mx) % 12;
          const first = (new Date(2026, month, 1).getDay() + 6) % 7; // 0 = Monday
          const count = new Date(2026, month + 1, 0).getDate();
          for (let n = 0; n < count; n++) {
            const cell = first + n;
            const weekday = cell % 7;
            const seed = Math.floor(Math.random() * 1000);
            const roll = seed % 100;
            days.push({
              x: 16 + mx * mw + weekday * GAP,
              y: 16 + my * mh + Math.floor(cell / 7) * GAP,
              rest: weekday > 4,
              s: roll < 70 ? 0 : roll < 82 ? 1 : roll < 88 ? 2 : 3,
              label: DAYS[(weekday + 1) % 7] + ' ' + (n + 1) + ' ' + MONTHS[month],
              seed,
              glow: 0,
              mark: 0,
            });
          }
        }
      }
    }

    // a cut-corner plate with a line of mono text
    function plate(x, y, text, rgb) {
      ctx.font = '10px ' + mono;
      const tw = ctx.measureText(text).width + 18;
      const k = 4;
      ctx.beginPath();
      ctx.moveTo(x + k, y);
      ctx.lineTo(x + tw - k, y);
      ctx.lineTo(x + tw, y + k);
      ctx.lineTo(x + tw, y + 20 - k);
      ctx.lineTo(x + tw - k, y + 20);
      ctx.lineTo(x + k, y + 20);
      ctx.lineTo(x, y + 20 - k);
      ctx.lineTo(x, y + k);
      ctx.closePath();
      ctx.fillStyle = 'rgba(6, 10, 34, 0.92)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(' + rgb + ', 0.8)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = 'rgb(' + rgb + ')';
      ctx.fillText(text, x + 9, y + 14);
    }

    function drawDay(d) {
      const c = STATUS[d.s].rgb;
      const lit = d.glow;
      if (d.rest) {
        ctx.beginPath();
        ctx.arc(d.x, d.y, 1.6, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 1;
        ctx.stroke();
        return;
      }
      ctx.beginPath();
      ctx.arc(d.x, d.y, 1.4 + lit * 2.8, 0, Math.PI * 2);
      ctx.fillStyle = lit > 0.02 ? 'rgba(' + c + ',' + (0.3 + lit * 0.7) + ')' : 'rgba(255, 255, 255, 0.11)';
      ctx.fill();
      // just punched: a ring that fades
      if (d.mark > 0.02) {
        ctx.beginPath();
        ctx.arc(d.x, d.y, 6 + (1 - d.mark) * 6, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(47, 227, 140,' + d.mark * 0.8 + ')';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // a punch: three rings like a fingerprint pressed into the page, and the time stamped where it landed
    function drawPunch(p, now) {
      const t = (now - p.t0) / 1400;
      if (t >= 1) return false;
      const accent = getComputedStyle(host).getPropertyValue('--pf-accent-rgb');
      for (let k = 0; k < 3; k++) {
        const r = Math.max(0, t * 320 - k * 16);
        if (!r) continue;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(' + (k ? accent : '47, 227, 140') + ',' + (1 - t) * (0.7 - k * 0.2) + ')';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      const r0 = t * 320;
      days.forEach((d) => {
        if (d.rest) return;
        if (Math.abs(Math.hypot(d.x - p.x, d.y - p.y) - r0) < 9) {
          d.s = 0;
          d.glow = 1;
          d.mark = 1;
        }
      });
      ctx.globalAlpha = Math.min(1, (1 - t) * 3);
      plate(p.x + 14, p.y - 30, 'PUNCHED IN · ' + p.time, '47, 227, 140');
      ctx.globalAlpha = 1;
      return true;
    }

    function frame(now) {
      raf = visible && !still ? requestAnimationFrame(frame) : 0;
      ctx.clearRect(0, 0, w, h);

      // idle: a "now" line passes across the calendars every few seconds
      const idle = !pointer.active || now - pointer.t > 3000;
      if (idle && sweep.x < 0 && now > sweep.next) sweep.start = now;
      sweep.x = idle && now >= sweep.start && now - sweep.start < 5000 ? ((now - sweep.start) / 5000) * (w + 80) - 40 : -1;
      if (sweep.x < 0 && now - sweep.start >= 5000 && sweep.next <= sweep.start) sweep.next = now + 3500;
      if (sweep.x >= 0) {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, 'rgba(124, 132, 255, 0)');
        g.addColorStop(0.5, 'rgba(124, 132, 255, 0.35)');
        g.addColorStop(1, 'rgba(124, 132, 255, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(sweep.x, 0, 1, h);
      }

      let nearest = null;
      let nearestD = Infinity;
      days.forEach((d) => {
        let target = 0;
        if (!d.rest && pointer.active) {
          const dist = Math.hypot(d.x - pointer.x, d.y - pointer.y);
          if (dist < READ_R) target = 1 - dist / READ_R;
          if (dist < nearestD) {
            nearestD = dist;
            nearest = d;
          }
        }
        if (!d.rest && sweep.x >= 0) {
          const dist = Math.abs(d.x - sweep.x);
          if (dist < 30) target = Math.max(target, (1 - dist / 30) * 0.9);
        }
        d.glow += (target - d.glow) * 0.14;
        d.mark = Math.max(0, d.mark - 0.012);
        drawDay(d);
      });

      for (let i = punches.length - 1; i >= 0; i--) if (!drawPunch(punches[i], now)) punches.splice(i, 1);
      if (nearest && nearestD < READ_R * 0.4) {
        const st = STATUS[nearest.s];
        ctx.beginPath();
        ctx.moveTo(nearest.x + 4, nearest.y - 4);
        ctx.lineTo(nearest.x + 14, nearest.y - 18);
        ctx.strokeStyle = 'rgba(' + st.rgb + ', 0.8)';
        ctx.lineWidth = 1;
        ctx.stroke();
        plate(nearest.x + 14, nearest.y - 30, nearest.label + '  ·  ' + st.text(nearest), st.rgb);
      }
    }

    const start = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      // over a button or link the cursor scans that instead, so the field steps back
      pointer.active = !wkHit(e, 'a, button, label, input');
      pointer.t = performance.now();
    });
    host.addEventListener('pointerleave', () => (pointer.active = false));
    host.addEventListener('pointerdown', (e) => {
      if (still || wkHit(e, 'a, button, [data-pf-zoom]')) return;
      const r = host.getBoundingClientRect();
      const now = new Date();
      const time = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
      punches.push({ x: e.clientX - r.left, y: e.clientY - r.top, t0: performance.now(), time });
    });

    build();
    if (still) frame(performance.now());
    let resizeRaf = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        build();
        if (still) frame(performance.now());
      });
    }).observe(host);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    }).observe(host);
  }

  function initControls(canvas) {
    const ctx = canvas.getContext('2d');
    const host = canvas.parentElement;
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    const LEVELS = ['255, 92, 92', '255, 122, 69', '255, 179, 71', '56, 189, 248', '47, 212, 196', '47, 227, 140']; // 0 to 5
    const DOMAINS = ['ITS', 'OTS', 'FRC', 'PHS'];
    const STATUSES = ['VALIDATED', 'VALIDATED', 'VALIDATED', 'SUBMITTED', 'SENT BACK'];
    const R = 13; // hexagon radius
    const STEP_X = Math.sqrt(3) * R + 3;
    const STEP_Y = 1.5 * R + 3;
    const READ_R = 140;
    const still = !motionOK();
    const pointer = { x: 0, y: 0, active: false, t: 0 };
    const pulses = [];
    const sweep = { x: -1, start: 0, next: performance.now() + 1500 };
    const grid = document.createElement('canvas'); // the resting honeycomb, drawn once per size
    let w = 0;
    let h = 0;
    let cells = [];
    let raf = 0;
    let visible = false;

    const hexPath = (c, x, y, r) => {
      c.beginPath();
      for (let k = 0; k < 6; k++) {
        const t = Math.PI / 6 + (k * Math.PI) / 3;
        c[k ? 'lineTo' : 'moveTo'](x + Math.cos(t) * r, y + Math.sin(t) * r);
      }
      c.closePath();
    };

    // rows of hexagons; each column band is a domain, and most controls sit around "defined"
    function build() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      [canvas, grid].forEach((c) => {
        c.width = Math.round(w * dpr);
        c.height = Math.round(h * dpr);
      });
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const g = grid.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.strokeStyle = 'rgba(255, 255, 255, 0.04)';
      g.lineWidth = 1;
      cells = [];
      const cols = Math.ceil(w / STEP_X) + 1;
      const rows = Math.ceil(h / STEP_Y) + 1;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * STEP_X + (r % 2 ? STEP_X / 2 : 0);
          const y = r * STEP_Y;
          const d = Math.min(3, Math.floor((c / cols) * 4));
          const roll = Math.random();
          const s = roll < 0.06 ? 0 : roll < 0.14 ? 1 : roll < 0.3 ? 2 : roll < 0.62 ? 3 : roll < 0.86 ? 4 : 5;
          cells.push({
            x,
            y,
            s,
            id: DOMAINS[d] + '-' + (1 + (r % 6)) + '.' + (1 + (c % 4)) + '.' + (1 + ((r + c) % 9)),
            status: STATUSES[Math.floor(Math.random() * STATUSES.length)],
            glow: 0,
            mark: 0,
          });
          hexPath(g, x, y, R);
          g.stroke();
        }
      }
    }

    // a cut-corner plate with a line of mono text
    function plate(x, y, text, rgb) {
      ctx.font = '10px ' + mono;
      const tw = ctx.measureText(text).width + 18;
      const k = 4;
      if (x + tw > w - 8) x -= tw + 28; // keep it on screen
      ctx.beginPath();
      ctx.moveTo(x + k, y);
      ctx.lineTo(x + tw - k, y);
      ctx.lineTo(x + tw, y + k);
      ctx.lineTo(x + tw, y + 20 - k);
      ctx.lineTo(x + tw - k, y + 20);
      ctx.lineTo(x + k, y + 20);
      ctx.lineTo(x, y + 20 - k);
      ctx.lineTo(x, y + k);
      ctx.closePath();
      ctx.fillStyle = 'rgba(6, 10, 34, 0.92)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(' + rgb + ', 0.8)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = 'rgb(' + rgb + ')';
      ctx.fillText(text, x + 9, y + 14);
    }

    // a validation pulse: two rings run out, and the controls they cross are checked
    function drawPulse(p, now) {
      const t = (now - p.t0) / 1500;
      if (t >= 1) return false;
      for (let k = 0; k < 2; k++) {
        const r = Math.max(0, t * 340 - k * 18);
        if (!r) continue;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(' + (k ? '56, 189, 248' : '47, 227, 140') + ',' + (1 - t) * (0.7 - k * 0.25) + ')';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      const r0 = t * 340;
      cells.forEach((c) => {
        if (c.status !== 'VALIDATED*' && Math.abs(Math.hypot(c.x - p.x, c.y - p.y) - r0) < 10) {
          c.status = 'VALIDATED*';
          c.glow = 1;
          c.mark = 1;
          p.count++;
        }
      });
      ctx.globalAlpha = Math.min(1, (1 - t) * 3);
      plate(p.x + 16, p.y - 32, 'VALIDATED · ' + p.count + ' CONTROLS', '47, 227, 140');
      ctx.globalAlpha = 1;
      return true;
    }

    function frame(now) {
      raf = visible && !still ? requestAnimationFrame(frame) : 0;
      ctx.clearRect(0, 0, w, h);
      if (grid.width && grid.height) ctx.drawImage(grid, 0, 0, w, h);

      // idle: a scan line passes across the honeycomb every few seconds
      const idle = !pointer.active || now - pointer.t > 3000;
      if (idle && sweep.x < 0 && now > sweep.next) sweep.start = now;
      sweep.x = idle && now >= sweep.start && now - sweep.start < 5000 ? ((now - sweep.start) / 5000) * (w + 80) - 40 : -1;
      if (sweep.x < 0 && now - sweep.start >= 5000 && sweep.next <= sweep.start) sweep.next = now + 3500;
      if (sweep.x >= 0) {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, 'rgba(56, 189, 248, 0)');
        g.addColorStop(0.5, 'rgba(56, 189, 248, 0.35)');
        g.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(sweep.x, 0, 1, h);
      }

      // the lens
      if (pointer.active) {
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, READ_R * 0.92, 0, Math.PI * 2);
        ctx.setLineDash([3, 6]);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.setLineDash([]);
      }

      let nearest = null;
      let nearestD = Infinity;
      cells.forEach((c) => {
        let target = 0;
        if (pointer.active) {
          const dist = Math.hypot(c.x - pointer.x, c.y - pointer.y);
          if (dist < READ_R) target = 1 - dist / READ_R;
          if (dist < nearestD) {
            nearestD = dist;
            nearest = c;
          }
        }
        if (sweep.x >= 0) {
          const dist = Math.abs(c.x - sweep.x);
          if (dist < 34) target = Math.max(target, (1 - dist / 34) * 0.8);
        }
        c.glow += (target - c.glow) * 0.14;
        c.mark = Math.max(0, c.mark - 0.01);
        if (c.glow < 0.02 && c.mark < 0.02) return;
        const rgb = LEVELS[c.s];
        hexPath(ctx, c.x, c.y, R - 1);
        ctx.fillStyle = 'rgba(' + rgb + ',' + c.glow * 0.5 + ')';
        ctx.fill();
        ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.2 + c.glow * 0.7) + ')';
        ctx.lineWidth = 1;
        ctx.stroke();
        // just validated: a tick that fades
        if (c.mark > 0.02) {
          ctx.beginPath();
          ctx.moveTo(c.x - 4, c.y);
          ctx.lineTo(c.x - 1, c.y + 3);
          ctx.lineTo(c.x + 4, c.y - 3);
          ctx.strokeStyle = 'rgba(255, 255, 255,' + c.mark + ')';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      });

      for (let i = pulses.length - 1; i >= 0; i--) if (!drawPulse(pulses[i], now)) pulses.splice(i, 1);
      if (nearest && nearestD < R * 1.2) {
        const rgb = LEVELS[nearest.s];
        hexPath(ctx, nearest.x, nearest.y, R + 2);
        ctx.strokeStyle = 'rgb(' + rgb + ')';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(nearest.x + 8, nearest.y - 8);
        ctx.lineTo(nearest.x + 16, nearest.y - 20);
        ctx.strokeStyle = 'rgba(' + rgb + ', 0.8)';
        ctx.lineWidth = 1;
        ctx.stroke();
        plate(nearest.x + 16, nearest.y - 32, nearest.id + '  ·  SCORE ' + nearest.s + '  ·  ' + nearest.status.replace('*', ''), rgb);
      }
    }

    const start = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      // over a button or link the cursor scans that instead, so the lens steps back
      pointer.active = !wkHit(e, 'a, button, label, input, [data-pf-zoom]');
      pointer.t = performance.now();
    });
    host.addEventListener('pointerleave', () => (pointer.active = false));
    host.addEventListener('pointerdown', (e) => {
      if (still || wkHit(e, 'a, button, [data-pf-zoom]')) return;
      const r = host.getBoundingClientRect();
      pulses.push({ x: e.clientX - r.left, y: e.clientY - r.top, t0: performance.now(), count: 0 });
    });

    build();
    if (still) frame(performance.now());
    let resizeRaf = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        build();
        if (still) frame(performance.now());
      });
    }).observe(host);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    }).observe(host);
  }

  function initNetwork(canvas) {
    const ctx = canvas.getContext('2d');
    const host = canvas.parentElement;
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    const NAMES = ['SUNIL PATIL', 'AYUB SHAIKH', 'KAVITA MORE', 'FARIDA PATHAN', 'RAMESH JADHAV', 'SALIM MULLA', 'VIJAY PAWAR', 'ZAINAB TAMBOLI', 'SUNITA GAIKWAD', 'JAVED SAYYED', 'ANIL SHINDE', 'NASREEN INAMDAR', 'MEENA CHAVAN', 'IMRAN BAGWAN', 'GANESH KALE', 'RUKSANA ATTAR', 'POOJA DESHMUKH', 'YUSUF KHAN', 'SURESH YADAV', 'RAJESH WAGH', 'ASHA BHOSALE'];
    const CROPS = ['ONION', 'SUGARCANE', 'SOYBEAN', 'COTTON', 'PADDY', 'TUR', 'GRAPES', 'CHICKPEA', 'WHEAT', 'POMEGRANATE'];
    const PLACES = ['NASHIK', 'AKLUJ', 'LATUR', 'SATARA', 'SOLAPUR', 'AKOLA', 'BEED', 'NARSINGHPUR', 'INDORE', 'JALGAON'];
    const GREEN = '61, 220, 90';
    const GOLD = '245, 197, 66';
    const ROW = 30; // between crop rows
    const STEP = 18; // between plants in a row
    const LINK_R = 160; // how far you reach
    const EDGE_R = 110; // farmers this close know each other
    const HOP_MS = 120;
    const still = !motionOK();
    const pointer = { x: 0, y: 0, active: false, t: 0 };
    const posts = [];
    const gust = { x: -1, start: 0, next: performance.now() + 1200 };
    const pick = (list) => list[Math.floor(Math.random() * list.length)];
    let nextAuto = performance.now() + 2600;
    let w = 0;
    let h = 0;
    let plants = [];
    let farmers = [];
    let raf = 0;
    let visible = false;

    // gently curved rows, a plant every few pixels; about one in twelve is a farmer
    function build() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      plants = [];
      farmers = [];
      posts.length = 0;
      const rows = Math.ceil(h / ROW) + 1;
      for (let r = 0; r < rows; r++) {
        for (let x = (r % 2) * (STEP / 2); x < w + STEP; x += STEP) {
          const p = { x, y: r * ROW + 12 + Math.sin(x * 0.006 + r * 0.7) * 9, phase: Math.random() * Math.PI * 2, glow: 0 };
          if (Math.random() < 0.08) {
            Object.assign(p, { farmer: true, name: pick(NAMES), crop: pick(CROPS), place: pick(PLACES), links: [], liked: 0 });
            farmers.push(p);
          }
          plants.push(p);
        }
      }
      // who knows whom
      farmers.forEach((a, i) => {
        for (let j = i + 1; j < farmers.length; j++) {
          const b = farmers[j];
          if (Math.hypot(a.x - b.x, a.y - b.y) < EDGE_R) {
            a.links.push(b);
            b.links.push(a);
          }
        }
      });
    }

    // a post spreads breadth first from the farmer who posted; an automatic one goes three hops
    function post(from, auto) {
      const hops = new Map([[from, 0]]);
      const queue = [from];
      const edges = [];
      const maxHop = auto ? 3 : 8;
      let far = 0;
      while (queue.length) {
        const f = queue.shift();
        const d = hops.get(f);
        if (d >= maxHop) continue;
        f.links.forEach((n) => {
          if (hops.has(n)) return;
          hops.set(n, d + 1);
          far = Math.max(far, d + 1);
          edges.push([f, n, d]);
          queue.push(n);
        });
      }
      posts.push({ from, hops: [...hops], edges, far, t0: performance.now(), auto, count: 0, seen: new Set() });
    }

    // a cut-corner plate with a line of mono text, kept inside the canvas
    function plate(x, y, text, rgb) {
      ctx.font = '10px ' + mono;
      const tw = ctx.measureText(text).width + 18;
      const k = 4;
      if (x + tw > w - 8) x -= tw + 24;
      ctx.beginPath();
      ctx.moveTo(x + k, y);
      ctx.lineTo(x + tw - k, y);
      ctx.lineTo(x + tw, y + k);
      ctx.lineTo(x + tw, y + 20 - k);
      ctx.lineTo(x + tw - k, y + 20);
      ctx.lineTo(x + k, y + 20);
      ctx.lineTo(x, y + 20 - k);
      ctx.lineTo(x, y + k);
      ctx.closePath();
      ctx.fillStyle = 'rgba(6, 18, 14, 0.92)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(' + rgb + ', 0.8)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = 'rgb(' + rgb + ')';
      ctx.fillText(text, x + 9, y + 14);
    }

    function heart(x, y, s) {
      ctx.beginPath();
      ctx.moveTo(x, y + s * 0.9);
      ctx.bezierCurveTo(x - s * 1.6, y - s * 0.2, x - s * 0.6, y - s * 1.4, x, y - s * 0.5);
      ctx.bezierCurveTo(x + s * 0.6, y - s * 1.4, x + s * 1.6, y - s * 0.2, x, y + s * 0.9);
      ctx.fill();
    }

    // the post's path so far; farmers it reaches light up and like it
    function drawPost(p, now) {
      const hp = (now - p.t0) / HOP_MS;
      const end = p.far + 1;
      const fade = hp > end ? Math.max(0, 1 - (hp - end) / 12) : 1;
      if (fade <= 0) return false;
      p.edges.forEach(([a, b, d]) => {
        if (hp <= d) return;
        const k = Math.min(1, hp - d);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k);
        ctx.strokeStyle = 'rgba(' + GREEN + ',' + (0.55 * fade * (1 - d / (p.far + 2))).toFixed(3) + ')';
        ctx.lineWidth = 1;
        ctx.stroke();
      });
      p.hops.forEach(([f, d]) => {
        if (hp < d || p.seen.has(f)) return;
        p.seen.add(f);
        f.glow = 1;
        if (f !== p.from) {
          f.liked = now;
          p.count++;
        }
      });
      if (!p.auto) {
        ctx.globalAlpha = fade;
        plate(p.from.x + 14, p.from.y - 32, 'POSTED · ' + p.count + ' FARMERS REACHED', GREEN);
        ctx.globalAlpha = 1;
      }
      return true;
    }

    function frame(now) {
      raf = visible && !still ? requestAnimationFrame(frame) : 0;
      ctx.clearRect(0, 0, w, h);

      // idle: a gust runs along the rows every few seconds, and now and then someone posts
      const idle = !pointer.active || now - pointer.t > 3000;
      if (idle && gust.x < 0 && now > gust.next) gust.start = now;
      gust.x = idle && now >= gust.start && now - gust.start < 4200 ? ((now - gust.start) / 4200) * (w + 200) - 100 : -1;
      if (gust.x < 0 && now - gust.start >= 4200 && gust.next <= gust.start) gust.next = now + 3200;
      if (idle && !still && now > nextAuto && !posts.length && farmers.length) {
        post(pick(farmers), true);
        nextAuto = now + 5200 + Math.random() * 2400;
      }

      // you, and the farmers you reach
      let nearest = null;
      let nearestD = Infinity;
      if (pointer.active) {
        farmers.forEach((f) => {
          const d = Math.hypot(f.x - pointer.x, f.y - pointer.y);
          if (d < nearestD) {
            nearestD = d;
            nearest = f;
          }
          if (d >= LINK_R) return;
          ctx.beginPath();
          ctx.moveTo(pointer.x, pointer.y);
          ctx.lineTo(f.x, f.y);
          ctx.strokeStyle = 'rgba(' + GREEN + ',' + ((1 - d / LINK_R) * 0.5).toFixed(3) + ')';
          ctx.lineWidth = 1;
          ctx.stroke();
        });
      }

      // the plants: the quiet ones in one path, the lit ones one by one
      const quiet = new Path2D();
      const lit = [];
      const t = now * 0.0015;
      plants.forEach((p) => {
        let a = Math.sin(t + p.x * 0.01 + p.phase * 0.2) * 0.18;
        let target = 0;
        if (gust.x >= 0) {
          const g = Math.exp(-(((p.x - gust.x) / 70) ** 2));
          a += g * 0.8;
          target = g * 0.55;
        }
        if (pointer.active) {
          const d = Math.hypot(p.x - pointer.x, p.y - pointer.y);
          if (d < LINK_R) target = Math.max(target, (1 - d / LINK_R) * (p.farmer ? 1 : 0.6));
        }
        p.glow += (target - p.glow) * 0.12;
        p.a = a;
        if (p.farmer) return;
        const tipX = Math.sin(a) * 5;
        const path = p.glow > 0.03 ? new Path2D() : quiet;
        path.moveTo(p.x - 3 + tipX, p.y - 4);
        path.lineTo(p.x, p.y);
        path.lineTo(p.x + 3 + tipX, p.y - 4);
        if (path !== quiet) lit.push([path, p.glow]);
      });
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(' + GREEN + ', 0.13)';
      ctx.stroke(quiet);
      lit.forEach(([path, g]) => {
        ctx.strokeStyle = 'rgba(' + GREEN + ',' + (0.13 + g * 0.7).toFixed(3) + ')';
        ctx.stroke(path);
      });

      for (let i = posts.length - 1; i >= 0; i--) if (!drawPost(posts[i], now)) posts.splice(i, 1);

      // farmers: a gold dot with a ring, and a heart that floats up when they like a post
      farmers.forEach((f) => {
        ctx.beginPath();
        ctx.arc(f.x, f.y - 2, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + GOLD + ',' + (0.35 + f.glow * 0.65).toFixed(3) + ')';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(f.x, f.y - 2, 5.5 + f.glow * 2, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(' + GOLD + ',' + (0.12 + f.glow * 0.5).toFixed(3) + ')';
        ctx.stroke();
        const since = now - f.liked;
        if (f.liked && since < 1100) {
          const k = since / 1100;
          ctx.fillStyle = 'rgba(255, 92, 120,' + (1 - k).toFixed(3) + ')';
          heart(f.x, f.y - 12 - k * 16, 3);
        }
      });

      if (pointer.active) {
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 7, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(' + GREEN + ', 0.7)';
        ctx.stroke();
        if (nearest && nearestD < 70) {
          ctx.beginPath();
          ctx.moveTo(nearest.x + 5, nearest.y - 6);
          ctx.lineTo(nearest.x + 14, nearest.y - 18);
          ctx.strokeStyle = 'rgba(' + GOLD + ', 0.8)';
          ctx.stroke();
          plate(nearest.x + 14, nearest.y - 30, nearest.name + '  ·  ' + nearest.crop + '  ·  ' + nearest.place, GOLD);
        }
      }
    }

    const start = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      // over a button or link the cursor scans that instead, so you step back from the field
      pointer.active = !wkHit(e, 'a, button, label, input, [data-pf-zoom]');
      pointer.t = performance.now();
    });
    host.addEventListener('pointerleave', () => (pointer.active = false));
    host.addEventListener('pointerdown', (e) => {
      if (still || wkHit(e, 'a, button, [data-pf-zoom]')) return;
      const r = host.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      let from = null;
      let best = 220;
      farmers.forEach((f) => {
        const d = Math.hypot(f.x - x, f.y - y);
        if (d < best) {
          best = d;
          from = f;
        }
      });
      if (from) post(from, false);
    });

    build();
    if (still) frame(performance.now());
    let resizeRaf = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        build();
        if (still) frame(performance.now());
      });
    }).observe(host);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    }).observe(host);
  }

  function initDispatch(canvas) {
    const ctx = canvas.getContext('2d');
    const host = canvas.parentElement;
    const copy = $('.pf-hero-copy', host);
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    const AREAS = ['AL NAHDA-2', 'AL QUSAIS', 'DEIRA', 'KARAMA', 'AL BARSHA', 'JLT', 'BUR DUBAI', 'SATWA', 'JUMEIRAH', 'AL QUOZ', 'MIRDIF', 'BUSINESS BAY'];
    const HUBS = ['HUB · DEIRA', 'HUB · AL QUSAIS', 'HUB · KARAMA', 'HUB · AL QUOZ'];
    const YELLOW = '251, 213, 79';
    const ORANGE = '255, 138, 61';
    const GREEN = '47, 227, 140';
    const ANGLE = -0.2; // the street plan's tilt
    const COS = Math.cos(ANGLE);
    const SIN = Math.sin(ANGLE);
    const REACH = 170; // how far you can see orders
    const KM = 0.012; // km per px along the streets
    const TAKE = 3; // orders a click takes
    const RIDE = 0.11; // px per ms on a trip
    const DRAW_MS = 800; // a planned route drawing in
    const RADIUS = 9; // route corners
    const still = !motionOK();
    const pointer = { x: 0, y: 0, active: false, t: 0 };
    const pick = (list) => list[Math.floor(Math.random() * list.length)];
    const ease = (k) => 1 - Math.pow(1 - k, 3);
    const easeBack = (k) => 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);
    const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y); // along the streets, in the plan's own axes
    let nextId = 86700 + Math.floor(Math.random() * 200);
    let nextAuto = performance.now() + 900;
    let last = performance.now();
    let w = 0;
    let h = 0;
    let dpr = 1;
    let xs = [];
    let ys = [];
    let majorX = new Set();
    let majorY = new Set();
    let base = null; // the static map, drawn once per size
    let mask = null; // where the hero copy sits, the map steps back
    let riders = [];
    let hubs = [];
    let orders = [];
    let trips = [];
    let raf = 0;
    let visible = false;

    // the plan's axes are turned by ANGLE around the middle of the hero
    const toScreen = (p) => {
      const u = p.x;
      const v = p.y;
      return { x: w / 2 + u * COS - v * SIN, y: h / 2 + u * SIN + v * COS };
    };
    const toPlan = (x, y) => {
      const dx = x - w / 2;
      const dy = y - h / 2;
      return { x: dx * COS + dy * SIN, y: -dx * SIN + dy * COS };
    };
    const planTransform = () => ctx.setTransform(dpr * COS, dpr * SIN, -dpr * SIN, dpr * COS, (dpr * w) / 2, (dpr * h) / 2);
    const screenTransform = () => ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const node = (i, j) => ({ i, j, x: xs[i], y: ys[j] });
    const onScreen = (p, pad) => {
      const s = toScreen(p);
      return s.x > pad && s.x < w - pad && s.y > pad && s.y < h - pad;
    };
    const nearestNode = (p) => {
      let i = 0;
      let j = 0;
      xs.forEach((x, k) => Math.abs(x - p.x) < Math.abs(xs[i] - p.x) && (i = k));
      ys.forEach((y, k) => Math.abs(y - p.y) < Math.abs(ys[j] - p.y) && (j = k));
      return node(i, j);
    };
    // nodes in the open map: on screen and clear of the copy
    const inOpen = (n) => {
      if (!onScreen(n, 24)) return false;
      if (!mask) return true;
      const s = toScreen(n);
      return !(s.x > mask.l - 30 && s.x < mask.r + 30 && s.y > mask.t - 20 && s.y < mask.b + 20);
    };

    function newOrder() {
      for (let tries = 0; tries < 60; tries++) {
        const n = node(1 + Math.floor(Math.random() * (xs.length - 2)), 1 + Math.floor(Math.random() * (ys.length - 2)));
        if (!inOpen(n) || orders.some((o) => Math.abs(o.x - n.x) + Math.abs(o.y - n.y) < 60) || hubs.some((u) => u.x === n.x && u.y === n.y)) continue;
        return { ...n, id: '#' + nextId++, fare: (6 + Math.random() * 24).toFixed(2), area: pick(AREAS), born: performance.now(), glow: 0, taken: false, done: 0, phase: Math.random() * 6 };
      }
      return null;
    }

    function build() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);

      // where the copy is, so the map can step back there
      mask = null;
      if (copy) {
        const r = copy.getBoundingClientRect();
        const hr = host.getBoundingClientRect();
        mask = { l: r.left - hr.left, r: r.right - hr.left, t: r.top - hr.top, b: r.bottom - hr.top };
      }

      // streets in the plan's axes, wide enough to cover the turned screen; some are main roads
      const R = Math.hypot(w, h) / 2 + 80;
      const lines = (min, max) => {
        const out = [];
        for (let v = -R - Math.random() * min; v < R; v += min + Math.random() * (max - min)) out.push(Math.round(v));
        return out;
      };
      xs = lines(72, 128);
      ys = lines(62, 108);
      majorX = new Set(xs.map((_, k) => k).filter((k) => k % 3 === 1));
      majorY = new Set(ys.map((_, k) => k).filter((k) => k % 3 === 2));

      // the static map, drawn once into its own canvas
      base = document.createElement('canvas');
      base.width = canvas.width;
      base.height = canvas.height;
      const b = base.getContext('2d');

      // the creek: a soft band across the city, in screen space
      b.setTransform(dpr, 0, 0, dpr, 0, 0);
      const creek = new Path2D();
      creek.moveTo(-60, h * 0.12);
      creek.bezierCurveTo(w * 0.3, h * 0.02, w * 0.55, h * 0.42, w + 60, h * 0.22);
      b.lineCap = 'round';
      b.strokeStyle = 'rgba(64, 132, 214, 0.07)';
      b.lineWidth = 54;
      b.stroke(creek);
      b.strokeStyle = 'rgba(120, 180, 255, 0.06)';
      b.lineWidth = 1;
      b.setLineDash([2, 7]);
      b.stroke(creek);
      b.setLineDash([]);

      b.setTransform(dpr * COS, dpr * SIN, -dpr * SIN, dpr * COS, (dpr * w) / 2, (dpr * h) / 2);
      // blocks: buildings as faint filled footprints
      for (let i = 0; i < xs.length - 1; i++) {
        for (let j = 0; j < ys.length - 1; j++) {
          const x0 = xs[i] + 7;
          const y0 = ys[j] + 7;
          const bw = xs[i + 1] - xs[i] - 14;
          const bh = ys[j + 1] - ys[j] - 14;
          if (Math.random() < 0.1) continue; // a square or a park
          const parts = 1 + Math.floor(Math.random() * 3);
          let x = x0;
          for (let k = 0; k < parts; k++) {
            const pw = k === parts - 1 ? x0 + bw - x : (bw / parts) * (0.7 + Math.random() * 0.6) - 4;
            b.fillStyle = 'rgba(255, 255, 255, ' + (0.018 + Math.random() * 0.02).toFixed(3) + ')';
            b.fillRect(x, y0, Math.max(6, pw), bh);
            x += pw + 4;
          }
        }
      }
      // local streets, then main roads with a soft glow
      b.beginPath();
      xs.forEach((x, k) => !majorX.has(k) && (b.moveTo(x, -R), b.lineTo(x, R)));
      ys.forEach((y, k) => !majorY.has(k) && (b.moveTo(-R, y), b.lineTo(R, y)));
      b.strokeStyle = 'rgba(255, 255, 255, 0.045)';
      b.lineWidth = 1;
      b.stroke();
      b.beginPath();
      xs.forEach((x, k) => majorX.has(k) && (b.moveTo(x, -R), b.lineTo(x, R)));
      ys.forEach((y, k) => majorY.has(k) && (b.moveTo(-R, y), b.lineTo(R, y)));
      b.strokeStyle = 'rgba(' + YELLOW + ', 0.035)';
      b.lineWidth = 7;
      b.stroke();
      b.strokeStyle = 'rgba(' + YELLOW + ', 0.12)';
      b.lineWidth = 1.2;
      b.stroke();
      // crossings on the main roads
      b.fillStyle = 'rgba(' + YELLOW + ', 0.22)';
      xs.forEach((x, i) => ys.forEach((y, j) => (majorX.has(i) || majorY.has(j)) && b.fillRect(x - 1, y - 1, 2, 2)));

      // hubs: on main road crossings in the open map, spread apart
      hubs = [];
      const crossings = [];
      xs.forEach((_, i) => ys.forEach((_, j) => majorX.has(i) && majorY.has(j) && crossings.push(node(i, j))));
      crossings.sort(() => Math.random() - 0.5);
      crossings.forEach((n) => {
        if (hubs.length >= (w < 768 ? 2 : 3) || !inOpen(n) || hubs.some((u) => dist(u, n) < 260)) return;
        hubs.push({ ...n, name: HUBS[hubs.length % HUBS.length], pulse: 0 });
      });

      // riders keep to the streets, mostly the main roads
      riders = Array.from({ length: Math.max(7, Math.min(16, Math.round((w * h) / 80000))) }, () => {
        const i = pick([...majorX]);
        const n = node(i, Math.floor(Math.random() * ys.length));
        return { from: n, to: n, t: 1, v: 0.03 + Math.random() * 0.035, trail: [], white: Math.random() < 0.3 };
      });
      orders = [];
      trips = [];
      for (let k = w < 768 ? 4 : 7; k > 0; k--) {
        const o = newOrder();
        if (o) {
          o.born -= 600; // already there when the page opens
          orders.push(o);
        }
      }
    }

    // a rider at a crossing mostly rides on, sometimes turns
    function nextStreet(r) {
      const { i, j } = r.to;
      const di = r.to.i - r.from.i;
      const dj = r.to.j - r.from.j;
      const ahead = [i + di, j + dj];
      const ways = [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]].filter(
        ([a, b]) => a >= 0 && b >= 0 && a < xs.length && b < ys.length && !(a === r.from.i && b === r.from.j)
      );
      const straight = (di || dj) && ways.find(([a, b]) => a === ahead[0] && b === ahead[1]);
      const [a, b] = straight && Math.random() < 0.75 ? straight : pick(ways);
      r.from = r.to;
      r.to = node(a, b);
      r.t = 0;
    }

    // one route through the orders: nearest next, each leg along a street then across
    function plan(start, picked, mine) {
      const pts = [{ x: start.x, y: start.y }];
      const stops = [];
      let at = start;
      let len = 0;
      const left = picked.slice();
      while (left.length) {
        left.sort((a, b) => dist(at, a) - dist(at, b));
        const o = left.shift();
        o.taken = true;
        if (o.x !== at.x && o.y !== at.y) pts.push({ x: o.x, y: at.y });
        pts.push({ x: o.x, y: o.y });
        len += dist(at, o);
        stops.push({ o, at: len });
        at = o;
      }
      trips.push({ pts, stops, len, t0: performance.now(), mine, n: picked.length, done: 0, from: start });
    }

    // where the rider is after `d` px along the route
    function along(pts, d) {
      for (let k = 1; k < pts.length; k++) {
        const seg = dist(pts[k - 1], pts[k]);
        if (d <= seg) {
          const f = seg ? d / seg : 1;
          return { x: pts[k - 1].x + (pts[k].x - pts[k - 1].x) * f, y: pts[k - 1].y + (pts[k].y - pts[k - 1].y) * f };
        }
        d -= seg;
      }
      return pts[pts.length - 1];
    }

    // the route's first `d` px as a path, its corners rounded
    function routePath(pts, d) {
      const out = [pts[0]];
      let rest = d;
      for (let k = 1; k < pts.length && rest > 0; k++) {
        const seg = dist(pts[k - 1], pts[k]);
        out.push(rest >= seg ? pts[k] : along(pts, d));
        rest -= seg;
      }
      ctx.beginPath();
      ctx.moveTo(out[0].x, out[0].y);
      for (let k = 1; k < out.length - 1; k++) ctx.arcTo(out[k].x, out[k].y, out[k + 1].x, out[k + 1].y, RADIUS);
      ctx.lineTo(out[out.length - 1].x, out[out.length - 1].y);
    }

    // a cut-corner plate with a line of mono text, kept inside the canvas (screen space)
    function plate(x, y, text, rgb) {
      ctx.font = '10px ' + mono;
      const tw = ctx.measureText(text).width + 18;
      const k = 4;
      if (x + tw > w - 8) x -= tw + 24;
      if (y < 6) y = 6;
      ctx.beginPath();
      ctx.moveTo(x + k, y);
      ctx.lineTo(x + tw - k, y);
      ctx.lineTo(x + tw, y + k);
      ctx.lineTo(x + tw, y + 20 - k);
      ctx.lineTo(x + tw - k, y + 20);
      ctx.lineTo(x + k, y + 20);
      ctx.lineTo(x, y + 20 - k);
      ctx.lineTo(x, y + k);
      ctx.closePath();
      ctx.fillStyle = 'rgba(10, 12, 22, 0.92)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(' + rgb + ', 0.8)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = 'rgb(' + rgb + ')';
      ctx.fillText(text, x + 9, y + 14);
    }

    // a map pin, upright, its point on the spot; a tick inside once delivered
    function pin(s, rgb, a, scale, tick) {
      const r = 6.5 * scale;
      const cy = s.y - r * 1.9;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.bezierCurveTo(s.x - r * 0.35, s.y - r * 0.7, s.x - r, cy + r * 0.55, s.x - r, cy);
      ctx.arc(s.x, cy, r, Math.PI, 0);
      ctx.bezierCurveTo(s.x + r, cy + r * 0.55, s.x + r * 0.35, s.y - r * 0.7, s.x, s.y);
      ctx.closePath();
      ctx.fillStyle = 'rgba(' + rgb + ',' + a.toFixed(3) + ')';
      ctx.fill();
      ctx.beginPath();
      if (tick) {
        ctx.moveTo(s.x - r * 0.45, cy);
        ctx.lineTo(s.x - r * 0.1, cy + r * 0.35);
        ctx.lineTo(s.x + r * 0.5, cy - r * 0.35);
        ctx.strokeStyle = 'rgba(8, 20, 14,' + a.toFixed(3) + ')';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      } else {
        ctx.arc(s.x, cy, r * 0.38, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(14, 16, 26,' + a.toFixed(3) + ')';
        ctx.fill();
      }
      // its shadow on the street
      ctx.beginPath();
      ctx.ellipse(s.x, s.y + 1, r * 0.55, r * 0.2, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(' + rgb + ',' + (a * 0.25).toFixed(3) + ')';
      ctx.fill();
    }

    // a soft light: a rider's head or a scooter on its route
    function glow(s, r, rgb, a) {
      const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r);
      g.addColorStop(0, 'rgba(' + rgb + ',' + a.toFixed(3) + ')');
      g.addColorStop(1, 'rgba(' + rgb + ', 0)');
      ctx.fillStyle = g;
      ctx.fillRect(s.x - r, s.y - r, r * 2, r * 2);
    }

    function drawTrip(trip, now) {
      const age = still ? DRAW_MS * 0.6 + (trip.len / RIDE) * 0.55 : now - trip.t0;
      const drawn = ease(Math.min(1, age / DRAW_MS)); // the plan draws in first
      const d = Math.max(0, Math.min(trip.len, (age - DRAW_MS * 0.6) * RIDE));
      const end = DRAW_MS * 0.6 + trip.len / RIDE;
      const fade = age > end ? Math.max(0, 1 - (age - end) / 1600) : 1;
      if (fade <= 0) return false;
      const rgb = YELLOW;
      const strength = trip.mine ? 1 : 0.7;

      planTransform();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      // the plan: a soft wide line and a dashed one over it
      routePath(trip.pts, trip.len * drawn);
      ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.08 * fade * strength).toFixed(3) + ')';
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.setLineDash([3, 6]);
      ctx.lineDashOffset = -now * 0.015;
      ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.5 * fade * strength).toFixed(3) + ')';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.setLineDash([]);
      // the part ridden so far
      if (d > 0) {
        routePath(trip.pts, d);
        ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.95 * fade * strength).toFixed(3) + ')';
        ctx.lineWidth = trip.mine ? 2.6 : 2;
        ctx.stroke();
      }
      screenTransform();

      // drops reached are ticked off
      trip.stops.forEach((s) => {
        if (d >= s.at && !s.o.done) {
          s.o.done = now;
          trip.done++;
        }
      });
      // the rider, while on the way
      if (d > 0 && d < trip.len) {
        const head = toScreen(along(trip.pts, d));
        glow(head, trip.mine ? 22 : 16, rgb, 0.35 * strength);
        ctx.beginPath();
        ctx.arc(head.x, head.y, trip.mine ? 3.6 : 3, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(head.x, head.y, trip.mine ? 6 : 5, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(' + rgb + ', 0.9)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.lineWidth = 1;
      }
      if (trip.mine) {
        ctx.globalAlpha = fade;
        const s = toScreen(trip.pts[0]);
        const label = trip.done >= trip.n ? 'ALL ' + trip.n + ' DELIVERED' : trip.n + (trip.n > 1 ? ' ORDERS' : ' ORDER') + ' · ONE ROUTE · ' + (trip.len * KM).toFixed(1) + ' KM';
        plate(s.x + 14, s.y - 34, label, trip.done >= trip.n ? GREEN : YELLOW);
        ctx.globalAlpha = 1;
      }
      return true;
    }

    function frame(now) {
      raf = visible && !still ? requestAnimationFrame(frame) : 0;
      const dt = Math.min(50, now - last);
      last = now;
      screenTransform();
      ctx.clearRect(0, 0, w, h);
      if (base.width && base.height) ctx.drawImage(base, 0, 0, w, h);

      // where you are, the streets light up
      if (pointer.active) glow(pointer, REACH, YELLOW, 0.08);

      // left alone, a hub sends a rider out to the two or three orders nearest it
      const idle = !pointer.active || now - pointer.t > 2500;
      if (!still && idle && now > nextAuto && trips.filter((t) => !t.mine).length < 2 && hubs.length) {
        const hub = pick(hubs);
        const free = orders.filter((o) => !o.taken && !o.done && now - o.born > 600);
        if (free.length >= 2) {
          free.sort((a, b) => dist(hub, a) - dist(hub, b));
          plan(hub, free.slice(0, 2 + (Math.random() < 0.45 ? 1 : 0)), false);
          hub.pulse = now;
        }
        nextAuto = now + 2600 + Math.random() * 1800;
      }

      // riders: light trails along the streets
      planTransform();
      ctx.lineCap = 'round';
      riders.forEach((r) => {
        if (!still) {
          r.t += (r.v * dt) / Math.max(1, dist(r.from, r.to));
          if (r.t >= 1) nextStreet(r);
        }
        const p = { x: r.from.x + (r.to.x - r.from.x) * r.t, y: r.from.y + (r.to.y - r.from.y) * r.t };
        r.trail.push(p);
        if (r.trail.length > 34) r.trail.shift();
        const rgb = r.white ? '220, 230, 255' : YELLOW;
        for (let k = 1; k < r.trail.length; k++) {
          const a = r.trail[k - 1];
          const c = r.trail[k];
          if (Math.abs(a.x - c.x) + Math.abs(a.y - c.y) > 20) continue;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(c.x, c.y);
          ctx.strokeStyle = 'rgba(' + rgb + ',' + ((k / r.trail.length) * (r.white ? 0.22 : 0.45)).toFixed(3) + ')';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
        r.head = p;
      });
      screenTransform();
      riders.forEach((r) => {
        const s = toScreen(r.head);
        glow(s, 7, r.white ? '220, 230, 255' : YELLOW, r.white ? 0.35 : 0.6);
        ctx.beginPath();
        ctx.arc(s.x, s.y, 1.3, 0, Math.PI * 2);
        ctx.fillStyle = r.white ? 'rgba(235, 240, 255, 0.8)' : 'rgb(' + YELLOW + ')';
        ctx.fill();
      });

      for (let i = trips.length - 1; i >= 0; i--) if (!drawTrip(trips[i], now)) trips.splice(i, 1);

      // hubs: a rounded tile with a box, a ring when they send someone out
      hubs.forEach((u) => {
        const s = toScreen(u);
        glow(s, 26, YELLOW, 0.14);
        const since = now - u.pulse;
        if (u.pulse && since < 1400) {
          const k = since / 1400;
          ctx.beginPath();
          ctx.arc(s.x, s.y, 10 + k * 34, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(' + YELLOW + ',' + ((1 - k) * 0.6).toFixed(3) + ')';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(s.x - 8, s.y - 8, 16, 16, 4) : ctx.rect(s.x - 8, s.y - 8, 16, 16);
        ctx.fillStyle = 'rgba(14, 16, 26, 0.9)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(' + YELLOW + ', 0.85)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.strokeRect(s.x - 3.5, s.y - 3, 7, 6);
        ctx.beginPath();
        ctx.moveTo(s.x, s.y - 3);
        ctx.lineTo(s.x, s.y + 3);
        ctx.stroke();
        ctx.lineWidth = 1;
        ctx.font = '9px ' + mono;
        ctx.fillStyle = 'rgba(' + YELLOW + ', 0.55)';
        const tw = ctx.measureText(u.name).width;
        ctx.fillText(u.name, s.x + 14 + tw > w - 8 ? s.x - 14 - tw : s.x + 14, s.y + 3); // the label turns back at the edge
      });

      // orders: pins that drop in and breathe; near you they link to you
      let nearest = null;
      let nearestD = Infinity;
      for (let i = orders.length - 1; i >= 0; i--) {
        const o = orders[i];
        const s = toScreen(o);
        if (o.done) {
          // delivered: a green tick, a ring, then a new order somewhere else
          const k = (now - o.done) / 1500;
          if (k >= 1) {
            const n = newOrder();
            if (n) orders[i] = n;
            else orders.splice(i, 1);
            continue;
          }
          if (k < 0.5) {
            ctx.beginPath();
            ctx.arc(s.x, s.y - 12, 8 + k * 40, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(' + GREEN + ',' + ((0.5 - k) * 1.4).toFixed(3) + ')';
            ctx.lineWidth = 1.4;
            ctx.stroke();
            ctx.lineWidth = 1;
          }
          pin(s, GREEN, Math.min(1, (1 - k) * 1.6), 1.05, true);
          continue;
        }
        let target = 0;
        if (pointer.active && !o.taken) {
          const d = Math.hypot(s.x - pointer.x, s.y - pointer.y);
          if (d < nearestD) {
            nearestD = d;
            nearest = o;
          }
          if (d < REACH) {
            target = 1 - d / REACH;
            ctx.beginPath();
            ctx.moveTo(pointer.x, pointer.y);
            ctx.lineTo(s.x, s.y);
            ctx.setLineDash([2, 4]);
            ctx.strokeStyle = 'rgba(' + YELLOW + ',' + (target * 0.45).toFixed(3) + ')';
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }
        o.glow += (target - o.glow) * 0.12;
        // drop in from above, then a slow breath
        const born = Math.min(1, (now - o.born) / 650);
        const drop = still ? 0 : (1 - easeBack(born)) * -16;
        const breath = still ? 0 : Math.sin(now * 0.002 + o.phase) * 0.5 + 0.5;
        const at = { x: s.x, y: s.y + drop };
        if (!o.taken) {
          ctx.beginPath();
          ctx.ellipse(s.x, s.y + 1, 9 + breath * 5, 3 + breath * 1.6, 0, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(' + YELLOW + ',' + ((0.18 + (1 - breath) * 0.18) * born).toFixed(3) + ')';
          ctx.stroke();
        }
        glow({ x: s.x, y: at.y - 12 }, 18 + o.glow * 10, o.taken ? ORANGE : YELLOW, (0.12 + o.glow * 0.25) * born);
        pin(at, o.taken ? ORANGE : YELLOW, (o.taken ? 0.95 : 0.78 + o.glow * 0.22) * born, 1 + o.glow * 0.2, false);
      }

      if (pointer.active) {
        // you: a ring with a dot, like the rider's pin in the app
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 8, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(' + YELLOW + ', 0.75)';
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgb(' + YELLOW + ')';
        ctx.fill();
        if (nearest && nearestD < 80) {
          const s = toScreen(nearest);
          ctx.beginPath();
          ctx.moveTo(s.x + 6, s.y - 20);
          ctx.lineTo(s.x + 14, s.y - 30);
          ctx.strokeStyle = 'rgba(' + YELLOW + ', 0.8)';
          ctx.stroke();
          const p = toPlan(pointer.x, pointer.y);
          const km = (dist(p, nearest) * KM).toFixed(1);
          plate(s.x + 14, s.y - 42, nearest.id + '  ·  ' + km + ' KM  ·  $' + nearest.fare + '  ·  ' + nearest.area, YELLOW);
        }
      }

      // behind the copy the map steps back, so the headline stays clean
      if (mask) {
        ctx.globalCompositeOperation = 'destination-out';
        const cx = (mask.l + mask.r) / 2;
        const cy = (mask.t + mask.b) / 2;
        const rx = (mask.r - mask.l) / 2 + 60;
        const ry = (mask.b - mask.t) / 2 + 40;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(rx / ry, 1);
        const g = ctx.createRadialGradient(0, 0, ry * 0.35, 0, 0, ry * 1.05);
        g.addColorStop(0, 'rgba(0, 0, 0, 0.82)');
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(-ry * 1.1, -ry * 1.1, ry * 2.2, ry * 2.2);
        ctx.restore();
        ctx.globalCompositeOperation = 'source-over';
      }
    }

    const start = () => {
      last = performance.now();
      if (!raf) raf = requestAnimationFrame(frame);
    };

    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      // over a button or link the cursor scans that instead, so you step back from the map
      pointer.active = !wkHit(e, 'a, button, label, input, [data-pf-zoom]');
      pointer.t = performance.now();
    });
    host.addEventListener('pointerleave', () => (pointer.active = false));
    // a click takes the nearest free orders and plans one route through them
    host.addEventListener('pointerdown', (e) => {
      if (still || wkHit(e, 'a, button, [data-pf-zoom]')) return;
      const r = host.getBoundingClientRect();
      const from = nearestNode(toPlan(e.clientX - r.left, e.clientY - r.top));
      const free = orders.filter((o) => !o.taken && !o.done);
      free.sort((a, b) => dist(from, a) - dist(from, b));
      if (free.length) plan(from, free.slice(0, TAKE), true);
    });

    build();
    if (still) {
      // a still map: one route already planned from a hub
      const hub = hubs[0];
      const free = orders.slice();
      if (hub && free.length >= 2) {
        free.sort((a, b) => dist(hub, a) - dist(hub, b));
        plan(hub, free.slice(0, 2), false);
      }
      frame(performance.now());
    }
    let resizeRaf = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        build();
        if (still) frame(performance.now());
      });
    }).observe(host);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    }).observe(host);
  }

  function initOrbit(canvas) {
    const ctx = canvas.getContext('2d');
    const host = canvas.parentElement;
    const copy = $('.pf-hero-copy', host);
    const core = $('[data-pf-stack]', host);
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    // [label, short, what it is, family]
    const APPS = [
      ['PROJECTS', 'PR', 'PROJECT & TASK MANAGEMENT', 0], ['TASKS', 'TK', 'BOARDS, LISTS & CALENDAR', 0], ['TIME', 'TT', 'TIME TRACKING & TIMESHEETS', 0],
      ['REPORTS', 'RP', 'OPERATIONAL REPORTS', 0], ['ATTENDANCE', 'AT', 'PUNCH IN, SHIFTS & LEAVE', 1], ['HR', 'HR', 'PEOPLE & PROFILES', 1],
      ['PAYROLL', 'PY', 'SALARIES & PAYSLIPS', 1], ['RECRUIT', 'RC', 'HIRING & ONBOARDING', 1], ['TRAINING', 'TR', 'COURSES & CERTIFICATES', 1],
      ['ASSETS', 'AS', 'ASSET REQUESTS & STOCK', 2], ['PROCURE', 'PO', 'PURCHASE REQUESTS', 2], ['FLEET', 'FL', 'VEHICLES & DRIVERS', 2],
      ['FACILITIES', 'FC', 'ROOMS & MAINTENANCE', 2], ['VISITORS', 'VS', 'VISITOR MONITORING', 3], ['SECURITY', 'SC', 'SECURITY ASSESSMENT', 3],
      ['BADGES', 'BD', 'BADGE OFFICE', 3], ['RISK', 'RK', 'SECURITY RISK MANAGEMENT', 3], ['SUPPORT', 'SP', 'TICKETS & HELP CENTER', 4],
      ['MAJLIS', 'MJ', 'TEAM SPACES & POSTS', 4], ['PAGES', 'PG', 'PERSONAL PAGES & THEMES', 4], ['MOALWIN', 'AI', 'WORKSPACE COPILOT', 4],
      ['EVENTS', 'EV', 'EVENTS & ANNOUNCEMENTS', 4],
    ];
    const FAMILY = ['47, 123, 255', '167, 139, 250', '47, 212, 196', '56, 189, 248', '255, 179, 71'];
    const VIOLET = '124, 77, 255';
    const TILT = -0.2; // the orbits' tilt
    const FLAT = 0.66; // ellipse height / width: open enough that the apps pass above and below the screens
    const REACH = 150;
    const still = !motionOK();
    const pointer = { x: 0, y: 0, active: false, t: 0 };
    const pick = (list) => list[Math.floor(Math.random() * list.length)];
    let w = 0;
    let h = 0;
    let dpr = 1;
    let cx = 0;
    let cy = 0;
    let R = 200;
    let mask = null;
    let nodes = [];
    let people = [];
    let pulses = [];
    let rings = [];
    let nextPulse = 0;
    let nextAuto = performance.now() + 1800;
    let last = performance.now();
    let raf = 0;
    let visible = false;

    function build() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const hr = host.getBoundingClientRect();
      mask = null;
      if (copy) {
        const r = copy.getBoundingClientRect();
        mask = { l: r.left - hr.left, r: r.right - hr.left, t: r.top - hr.top, b: r.bottom - hr.top };
      }
      // Bayt is the centre: the middle of the hero screens
      if (core) {
        const r = core.getBoundingClientRect();
        cx = r.left - hr.left + r.width / 2;
        cy = r.top - hr.top + r.height / 2;
        R = Math.max(200, Math.min(r.width * 0.52, (h * 0.5) / FLAT / 1.05));
      } else {
        cx = w * 0.68;
        cy = h * 0.5;
        R = Math.min(w, h) * 0.42;
      }
      // three orbits, inner ones quicker; apps spread around each
      const orbits = [
        { r: R * 1.0, v: 0.00006, n: 6 },
        { r: R * 1.22, v: -0.000042, n: 8 },
        { r: R * 1.45, v: 0.00003, n: 8 },
      ];
      nodes = [];
      let k = 0;
      orbits.forEach((o, oi) => {
        for (let i = 0; i < o.n && k < APPS.length; i++, k++) {
          const [label, short, what, fam] = APPS[k];
          nodes.push({ label, short, what, rgb: FAMILY[fam], orbit: o, a: (i / o.n) * Math.PI * 2 + oi * 0.5, glow: 0, flash: 0 });
        }
      });
      people = Array.from({ length: Math.min(220, Math.round((w * h) / 6500)) }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.012,
        vy: (Math.random() - 0.5) * 0.012,
        flash: 0,
      }));
      pulses = [];
      rings = [];
    }

    // where an app is on its orbit now, and how near (depth 0 at the back, 1 at the front)
    function place(n) {
      const ex = Math.cos(n.a) * n.orbit.r;
      const ey = Math.sin(n.a) * n.orbit.r * FLAT;
      n.x = cx + ex * Math.cos(TILT) - ey * Math.sin(TILT);
      n.y = cy + ex * Math.sin(TILT) + ey * Math.cos(TILT);
      n.depth = (Math.sin(n.a) + 1) / 2;
    }

    // a cut-corner plate with a line of mono text, kept inside the canvas
    function plate(x, y, text, rgb) {
      ctx.font = '10px ' + mono;
      const tw = ctx.measureText(text).width + 18;
      const k = 4;
      if (x + tw > w - 8) x -= tw + 28;
      if (y < 6) y = 6;
      ctx.beginPath();
      ctx.moveTo(x + k, y);
      ctx.lineTo(x + tw - k, y);
      ctx.lineTo(x + tw, y + k);
      ctx.lineTo(x + tw, y + 20 - k);
      ctx.lineTo(x + tw - k, y + 20);
      ctx.lineTo(x + k, y + 20);
      ctx.lineTo(x, y + 20 - k);
      ctx.lineTo(x, y + k);
      ctx.closePath();
      ctx.fillStyle = 'rgba(10, 10, 26, 0.92)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(' + rgb + ', 0.8)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = 'rgb(' + rgb + ')';
      ctx.fillText(text, x + 9, y + 14);
    }

    function glow(x, y, r, rgb, a) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(' + rgb + ',' + a.toFixed(3) + ')');
      g.addColorStop(1, 'rgba(' + rgb + ', 0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    // an app tile: a rounded square in its family colour with its short name
    function tile(n, s, a) {
      const half = 13 * s;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(n.x - half, n.y - half, half * 2, half * 2, 5 * s);
      else ctx.rect(n.x - half, n.y - half, half * 2, half * 2);
      ctx.fillStyle = 'rgba(12, 12, 30,' + (0.85 * a + 0.1).toFixed(3) + ')';
      ctx.fill();
      ctx.strokeStyle = 'rgba(' + n.rgb + ',' + (0.35 + 0.6 * a).toFixed(3) + ')';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.font = Math.round(8 * s + 1) + 'px ' + mono;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(' + n.rgb + ',' + (0.45 + 0.55 * a).toFixed(3) + ')';
      ctx.fillText(n.short, n.x, n.y + 3 * s);
      ctx.textAlign = 'start';
      ctx.lineWidth = 1;
    }

    function share(x, y, auto) {
      rings.push({ x, y, t0: performance.now(), auto, hit: new Set(), max: Math.hypot(w, h) * (auto ? 0.6 : 0.75) });
    }

    function frame(now) {
      raf = visible && !still ? requestAnimationFrame(frame) : 0;
      const dt = Math.min(50, now - last);
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // people drifting around the edges of the company
      people.forEach((p) => {
        if (!still) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.x < 0 || p.x > w) p.vx *= -1;
          if (p.y < 0 || p.y > h) p.vy *= -1;
        }
        p.flash *= 0.96;
      });
      // colleagues near each other are connected: a faint social graph
      ctx.lineWidth = 1;
      for (let i = 0; i < people.length; i++) {
        const a = people[i];
        for (let j = i + 1; j < people.length; j++) {
          const b = people[j];
          const d = Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
          if (d > 96) continue;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = 'rgba(' + VIOLET + ',' + ((1 - d / 96) * (0.2 + Math.max(a.flash, b.flash) * 0.5)).toFixed(3) + ')';
          ctx.stroke();
        }
      }
      people.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.3 + p.flash * 1.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + VIOLET + ',' + (0.45 + p.flash * 0.55).toFixed(3) + ')';
        ctx.fill();
      });

      // the orbits: dashed ellipses that turn slowly
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(TILT);
      [1.0, 1.22, 1.45].forEach((f, i) => {
        ctx.beginPath();
        ctx.ellipse(0, 0, R * f, R * f * FLAT, 0, 0, Math.PI * 2);
        ctx.setLineDash([2, 6]);
        ctx.lineDashOffset = (i % 2 ? 1 : -1) * now * 0.004;
        ctx.strokeStyle = 'rgba(' + VIOLET + ',' + (0.4 - i * 0.07).toFixed(3) + ')';
        ctx.stroke();
      });
      ctx.setLineDash([]);
      ctx.restore();
      glow(cx, cy, R * 0.9, VIOLET, 0.12);

      nodes.forEach((n) => {
        if (!still) n.a += n.orbit.v * dt;
        place(n);
      });

      // left alone, Bayt sends an announcement out now and then
      const idle = !pointer.active || now - pointer.t > 2500;
      if (!still && idle && now > nextAuto) {
        share(cx, cy, true);
        nextAuto = now + 5200 + Math.random() * 2000;
      }

      // pulses: sign-ins in along the spokes, posts out
      if (!still && now > nextPulse) {
        const n = pick(nodes);
        pulses.push({ n, t0: now, dur: 900 + Math.random() * 700, out: Math.random() < 0.4 });
        nextPulse = now + 140 + Math.random() * 160;
      }

      // spokes, back apps first
      const order = nodes.slice().sort((a, b) => a.depth - b.depth);
      order.forEach((n) => {
        const a = 0.05 + n.depth * 0.08 + n.glow * 0.35;
        const g = ctx.createLinearGradient(n.x, n.y, cx, cy);
        g.addColorStop(0, 'rgba(' + n.rgb + ',' + a.toFixed(3) + ')');
        g.addColorStop(1, 'rgba(' + n.rgb + ', 0)');
        ctx.beginPath();
        ctx.moveTo(n.x, n.y);
        ctx.lineTo(cx, cy);
        ctx.strokeStyle = g;
        ctx.lineWidth = 1;
        ctx.stroke();
      });
      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i];
        const k = Math.max(0, now - p.t0) / p.dur;
        if (k >= 1) {
          pulses.splice(i, 1);
          continue;
        }
        const f = p.out ? k : 1 - k;
        const x = cx + (p.n.x - cx) * f;
        const y = cy + (p.n.y - cy) * f;
        const back = 0.08;
        const fb = p.out ? Math.max(0, k - back) : Math.min(1, 1 - k + back);
        ctx.beginPath();
        ctx.moveTo(cx + (p.n.x - cx) * fb, cy + (p.n.y - cy) * fb);
        ctx.lineTo(x, y);
        ctx.strokeStyle = 'rgba(' + p.n.rgb + ',' + (0.55 * Math.sin(k * Math.PI)).toFixed(3) + ')';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.lineWidth = 1;
      }

      // shares: a ring runs out; every app and person it crosses lights up
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        const rad = Math.max(0, now - r.t0) * (r.auto ? 0.32 : 0.45); // the first frame can run a hair before the click
        if (rad > r.max) {
          rings.splice(i, 1);
          continue;
        }
        const fade = 1 - rad / r.max;
        ctx.beginPath();
        ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(' + VIOLET + ',' + (fade * (r.auto ? 0.35 : 0.6)).toFixed(3) + ')';
        ctx.lineWidth = r.auto ? 1 : 1.6;
        ctx.stroke();
        ctx.lineWidth = 1;
        nodes.forEach((n) => {
          if (!r.hit.has(n) && Math.hypot(n.x - r.x, n.y - r.y) < rad) {
            r.hit.add(n);
            n.flash = 1;
          }
        });
        people.forEach((p) => {
          const d = Math.hypot(p.x - r.x, p.y - r.y);
          if (Math.abs(d - rad) < 6) p.flash = 1;
        });
        if (!r.auto) {
          ctx.globalAlpha = Math.min(1, fade * 2);
          plate(r.x + 14, r.y - 34, 'POST SHARED  ·  ' + r.hit.size + ' APPS NOTIFIED', VIOLET);
          ctx.globalAlpha = 1;
        }
      }

      // you: the apps near you link to you
      let nearest = null;
      let nearestD = Infinity;
      if (pointer.active) {
        glow(pointer.x, pointer.y, REACH, VIOLET, 0.08);
        nodes.forEach((n) => {
          const d = Math.hypot(n.x - pointer.x, n.y - pointer.y);
          if (d < nearestD) {
            nearestD = d;
            nearest = n;
          }
          if (d < REACH) {
            ctx.beginPath();
            ctx.moveTo(pointer.x, pointer.y);
            ctx.lineTo(n.x, n.y);
            ctx.setLineDash([2, 4]);
            ctx.strokeStyle = 'rgba(' + n.rgb + ',' + ((1 - d / REACH) * 0.5).toFixed(3) + ')';
            ctx.stroke();
            ctx.setLineDash([]);
          }
        });
      }

      // the apps, back to front, sized and lit by depth
      order.forEach((n) => {
        n.glow += ((n === nearest && nearestD < 70 ? 1 : 0) - n.glow) * 0.15;
        n.flash *= 0.95;
        const lit = Math.max(n.glow, n.flash);
        const s = 0.72 + n.depth * 0.38 + lit * 0.25;
        if (lit > 0.05) glow(n.x, n.y, 26 * s, n.rgb, 0.35 * lit);
        tile(n, s, 0.35 + n.depth * 0.45 + lit * 0.4);
        // the front apps carry their name
        if (n.depth > 0.62 || lit > 0.3) {
          ctx.font = '9px ' + mono;
          ctx.fillStyle = 'rgba(' + n.rgb + ',' + (0.25 + (n.depth - 0.62) * 0.9 + lit * 0.5).toFixed(3) + ')';
          ctx.fillText(n.label, n.x + 14 * s, n.y + 3);
        }
      });

      if (pointer.active) {
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 8, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(' + VIOLET + ', 0.8)';
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgb(' + VIOLET + ')';
        ctx.fill();
        if (nearest && nearestD < 70) {
          plate(nearest.x + 18, nearest.y - 32, nearest.label + '  ·  ' + nearest.what + '  ·  VIA BAYT', nearest.rgb);
        }
      }

      // behind the copy the map steps back, so the headline stays clean
      if (mask) {
        ctx.globalCompositeOperation = 'destination-out';
        const mx = (mask.l + mask.r) / 2;
        const my = (mask.t + mask.b) / 2;
        const rx = (mask.r - mask.l) / 2 + 60;
        const ry = (mask.b - mask.t) / 2 + 40;
        ctx.save();
        ctx.translate(mx, my);
        ctx.scale(rx / ry, 1);
        const g = ctx.createRadialGradient(0, 0, ry * 0.35, 0, 0, ry * 1.05);
        g.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(-ry * 1.1, -ry * 1.1, ry * 2.2, ry * 2.2);
        ctx.restore();
        ctx.globalCompositeOperation = 'source-over';
      }
    }

    const start = () => {
      last = performance.now();
      if (!raf) raf = requestAnimationFrame(frame);
    };

    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      // over a button, a link or the screens the cursor scans that instead, so you step back from the map
      pointer.active = !wkHit(e, 'a, button, label, input, [data-pf-zoom]');
      pointer.t = performance.now();
    });
    host.addEventListener('pointerleave', () => (pointer.active = false));
    host.addEventListener('pointerdown', (e) => {
      if (still || wkHit(e, 'a, button, [data-pf-zoom]')) return;
      const r = host.getBoundingClientRect();
      share(e.clientX - r.left, e.clientY - r.top, false);
    });

    build();
    if (still) frame(performance.now());
    let resizeRaf = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        build();
        if (still) frame(performance.now());
      });
    }).observe(host);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    }).observe(host);
  }

  function initCases(canvas) {
    const ctx = canvas.getContext('2d');
    const host = canvas.parentElement;
    const copy = $('.pf-hero-copy', host);
    const core = $('[data-pf-stack]', host);
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    // the product's statuses, in order: [label, rgb]
    const STATUS = [
      ['NEW REPORT', '125, 211, 252'],
      ['IN PROGRESS', '9, 166, 255'],
      ['RETURNED', '255, 157, 28'],
      ['FINAL REPORT', '167, 139, 250'],
      ['CLOSED', '47, 211, 120'],
    ];
    const TYPES = ['BRIBERY', 'THEFT', 'HARASSMENT', 'FRAUD', 'ABUSE', 'MISCONDUCT', 'MISUSE OF ACCESS'];
    const REPORTER = '9, 166, 255';
    const REPORTED = '255, 120, 110';
    const MAG = 1.75; // the lens's magnification
    const still = !motionOK();
    const pointer = { x: 0, y: 0, active: false, t: 0 };
    let w = 0;
    let h = 0;
    let dpr = 1;
    let mask = null;
    let box = null; // the screens, which the lens circles
    let cases = [];
    let dust = [];
    let rings = [];
    const lens = { x: 0, y: 0, r: 96, a: 0 };
    let last = performance.now();
    let raf = 0;
    let visible = false;

    const inMask = (x, y, pad) => mask && x > mask.l - pad && x < mask.r + pad && y > mask.t - pad && y < mask.b + pad;

    function build() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const hr = host.getBoundingClientRect();
      mask = null;
      if (copy) {
        const r = copy.getBoundingClientRect();
        mask = { l: r.left - hr.left, r: r.right - hr.left, t: r.top - hr.top, b: r.bottom - hr.top };
      }
      if (core && core.offsetWidth) {
        const r = core.getBoundingClientRect();
        box = { l: r.left - hr.left, r: r.right - hr.left, t: r.top - hr.top, b: r.bottom - hr.top };
      } else {
        box = { l: w * 0.5, r: w * 0.95, t: h * 0.25, b: h * 0.8 };
      }
      lens.r = Math.max(52, Math.min(78, w * 0.052));

      // cases: denser around the screens, sparse under the copy; never two on top of each other
      const n = Math.max(12, Math.min(40, Math.round((w * h) / 30000)));
      cases = [];
      let tries = 0;
      while (cases.length < n && tries++ < n * 40) {
        const x = 24 + Math.random() * (w - 48);
        const y = 30 + Math.random() * (h - 60);
        if (inMask(x, y, 0) && Math.random() < 0.7) continue;
        if (cases.some((c) => Math.hypot(c.x - x, c.y - y) < 90)) continue;
        const side = Math.random() < 0.5 ? -1 : 1;
        const spread = 34 + Math.random() * 26;
        cases.push({
          x,
          y,
          ox: x,
          oy: y,
          ph: Math.random() * Math.PI * 2,
          s: Math.floor(Math.random() * 4), // never starts closed
          id: '#12202405' + String(Math.floor(10000 + Math.random() * 89999)),
          type: TYPES[Math.floor(Math.random() * TYPES.length)],
          // the two sides: the reporter on one, the reported on the other
          a: { dx: -side * spread, dy: (Math.random() - 0.5) * 40 },
          b: { dx: side * spread * (0.8 + Math.random() * 0.4), dy: (Math.random() - 0.5) * 44 },
          seen: 0, // how long the lens has been on it
          lit: 0,
          flash: 0,
        });
      }
      dust = Array.from({ length: Math.min(160, Math.round((w * h) / 9000)) }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.01,
        vy: (Math.random() - 0.5) * 0.01,
        z: Math.random(),
      }));
      rings = [];
      if (!lens.x) {
        lens.x = box.l - lens.r * 0.4;
        lens.y = box.t + (box.b - box.t) * 0.5;
      }
    }

    // where the lens goes when nobody steers it: a slow loop just outside the screens (through the gap beside the
    // copy, along the band above them, back along the band below), so it is always in view and never on the text
    function patrol(now) {
      const R = lens.r;
      const L = Math.max(mask ? mask.r + R * 0.75 : R, box.l - R * 1.05);
      const Rt = Math.min(w - R * 0.9, box.r + R * 0.6);
      const T = Math.max(R * 0.9, box.t - R * 1.05);
      const B = Math.min(h - R * 0.9, box.b + R * 1.05);
      // the loop's length, its corners rounded off by the easing below
      const sides = [Rt - L, B - T, Rt - L, B - T];
      const total = sides[0] + sides[1] + sides[2] + sides[3];
      let s = ((now * 0.035) % total + total) % total;
      const ease = (u) => u * u * (3 - 2 * u); // slows into each corner, so the lens seems to look around
      if (s < sides[0]) return { x: L + (Rt - L) * ease(s / sides[0]), y: T };
      s -= sides[0];
      if (s < sides[1]) return { x: Rt, y: T + (B - T) * ease(s / sides[1]) };
      s -= sides[1];
      if (s < sides[2]) return { x: Rt - (Rt - L) * ease(s / sides[2]), y: B };
      s -= sides[2];
      return { x: L, y: B - (B - T) * ease(s / sides[3]) };
    }

    // a case file: a page with a folded corner and three lines of text
    function file(x, y, s, rgb, a, fill) {
      const fw = 9 * s;
      const fh = 12 * s;
      const k = 3.4 * s;
      const l = x - fw / 2;
      const t = y - fh / 2;
      ctx.beginPath();
      ctx.moveTo(l, t);
      ctx.lineTo(l + fw - k, t);
      ctx.lineTo(l + fw, t + k);
      ctx.lineTo(l + fw, t + fh);
      ctx.lineTo(l, t + fh);
      ctx.closePath();
      if (fill) {
        ctx.fillStyle = 'rgba(' + rgb + ', ' + (a * 0.22).toFixed(3) + ')';
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(' + rgb + ', ' + a.toFixed(3) + ')';
      ctx.lineWidth = Math.max(1, s * 0.75);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(l + fw - k, t);
      ctx.lineTo(l + fw - k, t + k);
      ctx.lineTo(l + fw, t + k);
      for (let i = 0; i < 3; i++) {
        const ly = t + fh * (0.42 + i * 0.18);
        ctx.moveTo(l + fw * 0.22, ly);
        ctx.lineTo(l + fw * (i === 2 ? 0.55 : 0.78), ly);
      }
      ctx.lineWidth = Math.max(0.6, s * 0.5);
      ctx.stroke();
    }

    // a person: a head and shoulders, in the side's colour
    function person(x, y, s, rgb, a) {
      ctx.fillStyle = 'rgba(' + rgb + ', ' + a.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(x, y - 2.2 * s, 1.9 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y + 3.2 * s, 3.2 * s, Math.PI, 0);
      ctx.fill();
    }

    // one case: the threads first, then both sides, then the file
    function drawCase(c, s, boost) {
      const [, rgb] = STATUS[c.s];
      const faint = inMask(c.x, c.y, 24) ? 0.3 : 1;
      const a = Math.min(1, (0.2 + c.lit * 0.5 + c.flash * 0.6 + boost) * faint);
      const ax = c.x + c.a.dx * s * 0.6;
      const ay = c.y + c.a.dy * s * 0.6;
      const bx = c.x + c.b.dx * s * 0.6;
      const by = c.y + c.b.dy * s * 0.6;
      ctx.lineWidth = Math.max(0.6, s * 0.5);
      ctx.setLineDash(boost ? [] : [2, 3]);
      ctx.strokeStyle = 'rgba(' + REPORTER + ', ' + (a * 0.45).toFixed(3) + ')';
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.quadraticCurveTo((ax + c.x) / 2, Math.min(ay, c.y) - 10 * s, c.x, c.y);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(' + REPORTED + ', ' + (a * 0.45).toFixed(3) + ')';
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.quadraticCurveTo((bx + c.x) / 2, Math.max(by, c.y) + 10 * s, bx, by);
      ctx.stroke();
      ctx.setLineDash([]);
      person(ax, ay, s * 0.7, REPORTER, a * 0.8);
      person(bx, by, s * 0.7, REPORTED, a * 0.8);
      file(c.x, c.y, s, rgb, Math.min(1, a + 0.15), boost > 0 || c.flash > 0.1);
    }

    // a cut-corner plate with the case number, its type and status, beside the magnified file
    function plate(x, y, c) {
      const [label, rgb] = STATUS[c.s];
      ctx.font = '600 10px ' + mono;
      const t1 = c.id;
      const t2 = c.type + ' · ' + label;
      const tw = Math.max(ctx.measureText(t1).width, ctx.measureText(t2).width) + 22;
      const th = 36;
      const k = 5;
      if (x + tw > w - 6) x -= tw + 44;
      y = Math.max(6, Math.min(h - th - 6, y - th / 2));
      ctx.beginPath();
      ctx.moveTo(x + k, y);
      ctx.lineTo(x + tw - k, y);
      ctx.lineTo(x + tw, y + k);
      ctx.lineTo(x + tw, y + th - k);
      ctx.lineTo(x + tw - k, y + th);
      ctx.lineTo(x + k, y + th);
      ctx.lineTo(x, y + th - k);
      ctx.lineTo(x, y + k);
      ctx.closePath();
      ctx.fillStyle = 'rgba(4, 12, 28, 0.92)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(' + rgb + ', 0.75)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = 'rgb(' + rgb + ')';
      ctx.fillRect(x, y + 8, 2, th - 16);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.fillText(t1, x + 11, y + 15);
      ctx.fillStyle = 'rgba(' + rgb + ', 0.95)';
      ctx.font = '9px ' + mono;
      ctx.fillText(t2, x + 11, y + 28);
    }

    function advance(c, now) {
      c.s = (c.s + 1) % STATUS.length;
      c.flash = 1;
      c.seen = 0;
      rings.push({ x: c.x, y: c.y, t0: now, rgb: STATUS[c.s][1] });
    }

    function frame(now) {
      raf = 0;
      const dt = Math.min(48, now - last);
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // the lens: to the pointer while it's steering, otherwise around the screens
      const steer = pointer.active && now - pointer.t < 2600;
      const goal = steer ? { x: pointer.x, y: pointer.y } : patrol(now);
      const ease = still ? 1 : 1 - Math.pow(steer ? 0.86 : 0.97, dt / 16);
      lens.x += (goal.x - lens.x) * ease;
      lens.y += (goal.y - lens.y) * ease;
      lens.a = Math.min(1, lens.a + dt * 0.002);

      // dust
      dust.forEach((d) => {
        if (!still) {
          d.x = (d.x + d.vx * dt + w) % w;
          d.y = (d.y + d.vy * dt + h) % h;
        }
        const faint = inMask(d.x, d.y, 0) ? 0.35 : 1;
        ctx.fillStyle = 'rgba(160, 205, 255, ' + ((0.06 + d.z * 0.14) * faint).toFixed(3) + ')';
        ctx.fillRect(d.x, d.y, 1 + d.z, 1 + d.z);
      });

      // cases drift a little around where they were pinned; the lens notices the ones it passes over
      const found = [];
      cases.forEach((c) => {
        if (!still) {
          c.x = c.ox + Math.sin(now * 0.00031 + c.ph) * 5;
          c.y = c.oy + Math.cos(now * 0.00027 + c.ph) * 4;
        }
        const d = Math.hypot(c.x - lens.x, c.y - lens.y);
        const under = d < lens.r * 0.95;
        c.lit += ((under ? 1 : 0) - c.lit) * Math.min(1, dt * 0.006);
        c.flash *= Math.pow(0.97, dt / 16);
        if (under) {
          found.push(c);
          c.seen += dt;
          // the lens dwells long enough and the case moves on: the investigation goes on while you watch
          if (!still && c.seen > 3600 && !steer) advance(c, now);
        } else c.seen = 0;
        drawCase(c, 1, 0);
      });

      // a status change rings out in the new status's colour
      rings = rings.filter((r) => {
        const age = (now - r.t0) / 1100;
        if (age >= 1) return false;
        ctx.strokeStyle = 'rgba(' + r.rgb + ', ' + (0.7 * (1 - age)).toFixed(3) + ')';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(r.x, r.y, Math.max(0, 8 + age * 46), 0, Math.PI * 2);
        ctx.stroke();
        return true;
      });

      // the lens: everything under it again, magnified around its centre, clipped to the glass
      const R = lens.r;
      ctx.save();
      ctx.beginPath();
      ctx.arc(lens.x, lens.y, R, 0, Math.PI * 2);
      ctx.clip();
      const glass = ctx.createRadialGradient(lens.x - R * 0.3, lens.y - R * 0.35, R * 0.1, lens.x, lens.y, R);
      glass.addColorStop(0, 'rgba(9, 166, 255, 0.16)');
      glass.addColorStop(1, 'rgba(4, 14, 34, 0.86)');
      ctx.fillStyle = glass;
      ctx.fillRect(lens.x - R, lens.y - R, R * 2, R * 2);
      ctx.translate(lens.x, lens.y);
      ctx.scale(MAG, MAG);
      ctx.translate(-lens.x, -lens.y);
      // a fine grid on the glass, like a loupe's reticle
      ctx.strokeStyle = 'rgba(9, 166, 255, 0.08)';
      ctx.lineWidth = 0.5;
      for (let g = -R; g <= R; g += 12) {
        ctx.beginPath();
        ctx.moveTo(lens.x + g, lens.y - R);
        ctx.lineTo(lens.x + g, lens.y + R);
        ctx.moveTo(lens.x - R, lens.y + g);
        ctx.lineTo(lens.x + R, lens.y + g);
        ctx.stroke();
      }
      cases.forEach((c) => {
        if (Math.hypot(c.x - lens.x, c.y - lens.y) < R / MAG + 60) drawCase(c, 1, 0.55);
      });
      ctx.restore();

      // the rim, its ticks and the handle
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(9, 166, 255, ' + (0.85 * lens.a).toFixed(3) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(lens.x, lens.y, R, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, ' + (0.25 * lens.a).toFixed(3) + ')';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(lens.x, lens.y, R + 5, -Math.PI * 0.95, -Math.PI * 0.55);
      ctx.stroke();
      for (let k = 0; k < 24; k++) {
        const t = (k / 24) * Math.PI * 2 + now * (still ? 0 : 0.00005);
        const r1 = R - (k % 6 === 0 ? 9 : 5);
        ctx.strokeStyle = 'rgba(9, 166, 255, ' + ((k % 6 === 0 ? 0.6 : 0.3) * lens.a).toFixed(3) + ')';
        ctx.beginPath();
        ctx.moveTo(lens.x + Math.cos(t) * r1, lens.y + Math.sin(t) * r1);
        ctx.lineTo(lens.x + Math.cos(t) * (R - 1.5), lens.y + Math.sin(t) * (R - 1.5));
        ctx.stroke();
      }
      const hx = lens.x + Math.cos(Math.PI * 0.25) * R;
      const hy = lens.y + Math.sin(Math.PI * 0.25) * R;
      ctx.strokeStyle = 'rgba(9, 166, 255, ' + (0.7 * lens.a).toFixed(3) + ')';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(hx + 4, hy + 4);
      ctx.lineTo(hx + R * 0.42, hy + R * 0.42);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(4, 14, 34, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(hx + 10, hy + 10);
      ctx.lineTo(hx + R * 0.38, hy + R * 0.38);
      ctx.stroke();
      ctx.lineCap = 'butt';

      // what the lens has found: the nearest case gets its plate
      found.sort((p, q) => Math.hypot(p.x - lens.x, p.y - lens.y) - Math.hypot(q.x - lens.x, q.y - lens.y));
      found.slice(0, 1).forEach((c) => {
        const mx = lens.x + (c.x - lens.x) * MAG;
        const my = lens.y + (c.y - lens.y) * MAG;
        if (Math.hypot(mx - lens.x, my - lens.y) > R) return;
        ctx.globalAlpha = Math.min(1, c.lit * 1.4);
        plate(lens.x + R + 18, my, c);
        // a leader from the magnified file to its plate
        ctx.strokeStyle = 'rgba(' + STATUS[c.s][1] + ', 0.6)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(mx + 12, my);
        ctx.lineTo(lens.x + R + 18, Math.max(24, Math.min(h - 24, my)));
        ctx.stroke();
        ctx.globalAlpha = 1;
      });

      if (!still && visible) raf = requestAnimationFrame(frame);
    }

    const start = () => {
      last = performance.now();
      if (!raf) raf = requestAnimationFrame(frame);
    };

    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      // over the copy, a button or the screens the lens goes back to its round
      pointer.active = !wkHit(e, 'a, button, [data-pf-zoom], .pf-hero-copy');
      pointer.t = performance.now();
    });
    host.addEventListener('pointerleave', () => (pointer.active = false));
    host.addEventListener('pointerdown', (e) => {
      if (still || wkHit(e, 'a, button, [data-pf-zoom], .pf-hero-copy')) return;
      const r = host.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      let best = null;
      let bestD = 120;
      cases.forEach((c) => {
        const d = Math.hypot(c.x - x, c.y - y);
        if (d < bestD) {
          bestD = d;
          best = c;
        }
      });
      if (best) advance(best, performance.now());
    });

    build();
    if (still) frame(performance.now());
    let resizeRaf = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        build();
        if (still) frame(performance.now());
      });
    }).observe(host);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    }).observe(host);
  }

  function initGates(canvas) {
    const ctx = canvas.getContext('2d');
    const host = canvas.parentElement;
    const copy = $('.pf-hero-copy', host);
    const core = $('[data-pf-stack]', host);
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    // who walks: [label, rgb, share of the crowd, how often they have access]
    const KINDS = [
      ['STAFF', '242, 156, 79', 0.55, 0.94],
      ['CONTRACTOR', '251, 191, 36', 0.2, 0.86],
      ['VISITOR', '26, 160, 255', 0.25, 0.8],
    ];
    const OK = '47, 211, 120';
    const NO = '255, 92, 92';
    const GUARD = '125, 211, 252';
    const NAMES = ['HEAD OFFICE', 'AL QUOZ DEPOT', 'TUNNEL CONTROL'];
    const still = !motionOK();
    const pointer = { x: 0, y: 0, active: false };
    let w = 0;
    let h = 0;
    let dpr = 1;
    let mask = null;
    let lanes = [];
    let gates = [];
    let people = [];
    let marks = [];
    let last = performance.now();
    let raf = 0;
    let visible = false;

    const inMask = (x, y, pad) => mask && x > mask.l - pad && x < mask.r + pad && y > mask.t - pad && y < mask.b + pad;
    const pickKind = () => {
      let r = Math.random();
      for (const k of KINDS) {
        if ((r -= k[2]) <= 0) return k;
      }
      return KINDS[0];
    };

    function person(x, lane) {
      const kind = pickKind();
      return {
        x,
        lane,
        y: lanes[lane] + (Math.random() - 0.5) * 8,
        v: 0.022 + Math.random() * 0.03,
        kind,
        // decided at each gate as they reach it
        state: 'walk', // walk | stop | back
        t: 0,
        a: 1,
      };
    }

    function build() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const hr = host.getBoundingClientRect();
      mask = null;
      if (copy) {
        const r = copy.getBoundingClientRect();
        mask = { l: r.left - hr.left, r: r.right - hr.left, t: r.top - hr.top, b: r.bottom - hr.top };
      }
      let box = { l: w * 0.5, r: w * 0.95 };
      if (core && core.offsetWidth) {
        const r = core.getBoundingClientRect();
        box = { l: r.left - hr.left, r: r.right - hr.left };
      }
      // three gates: in the gap beside the copy, and two across the screens (seen above and below them)
      const gap = mask ? (mask.r + Math.max(mask.r + 30, box.l)) / 2 + 10 : w * 0.45;
      const xs = w < 768 ? [w * 0.3, w * 0.62, w * 0.88] : [Math.min(gap, box.l - 20), box.l + (box.r - box.l) * 0.38, Math.min(w - 36, box.l + (box.r - box.l) * 0.76)];
      const prev = gates;
      gates = xs.map((x, i) => ({
        x,
        name: NAMES[i],
        count: prev[i] ? prev[i].count : 80 + Math.floor(Math.random() * 260),
        locked: prev[i] ? prev[i].locked : 0,
        hot: 0,
        guard: { y: h * (0.3 + i * 0.2), dir: i % 2 ? 1 : -1 },
      }));
      lanes = [];
      for (let y = 46; y < h - 24; y += Math.max(30, Math.min(40, h / 22))) lanes.push(y);
      people = [];
      const n = Math.min(70, Math.round((w * h) / 22000));
      for (let i = 0; i < n; i++) people.push(person(Math.random() * w, Math.floor(Math.random() * lanes.length)));
      marks = [];
    }

    function plate(x, y, lines, rgb) {
      ctx.font = '600 10px ' + mono;
      const tw = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 20;
      const th = 12 + lines.length * 13;
      const k = 5;
      if (x + tw > w - 6) x -= tw + 24;
      y = Math.max(6, Math.min(h - th - 6, y));
      ctx.beginPath();
      ctx.moveTo(x + k, y);
      ctx.lineTo(x + tw - k, y);
      ctx.lineTo(x + tw, y + k);
      ctx.lineTo(x + tw, y + th - k);
      ctx.lineTo(x + tw - k, y + th);
      ctx.lineTo(x + k, y + th);
      ctx.lineTo(x, y + th - k);
      ctx.lineTo(x, y + k);
      ctx.closePath();
      ctx.fillStyle = 'rgba(8, 10, 22, 0.94)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(' + rgb + ', 0.75)';
      ctx.lineWidth = 1;
      ctx.stroke();
      lines.forEach((l, i) => {
        ctx.fillStyle = i ? 'rgba(' + rgb + ', 0.95)' : 'rgba(255, 255, 255, 0.92)';
        ctx.font = (i ? '' : '600 ') + '10px ' + mono;
        ctx.fillText(l, x + 10, y + 16 + i * 13);
      });
    }

    function frame(now) {
      raf = 0;
      const dt = Math.min(48, now - last);
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // the lanes: faint guides
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.025)';
      ctx.lineWidth = 1;
      lanes.forEach((y) => {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      });

      // the gates: a light curtain, posts at each lane, the arm that swings when someone passes
      const near = pointer.active ? gates.find((g) => Math.abs(g.x - pointer.x) < 36) : null;
      gates.forEach((g, gi) => {
        if (g.locked && now > g.locked) g.locked = 0;
        g.hot *= Math.pow(0.95, dt / 16);
        const lock = !!g.locked;
        const rgb = lock ? NO : g.hot > 0.05 ? OK : '255, 255, 255';
        const focus = g === near ? 1 : 0;
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        const a = lock ? 0.4 : 0.1 + g.hot * 0.25 + focus * 0.2;
        grad.addColorStop(0, 'rgba(' + rgb + ', 0)');
        grad.addColorStop(0.15, 'rgba(' + rgb + ', ' + a.toFixed(3) + ')');
        grad.addColorStop(0.85, 'rgba(' + rgb + ', ' + a.toFixed(3) + ')');
        grad.addColorStop(1, 'rgba(' + rgb + ', 0)');
        ctx.strokeStyle = grad;
        ctx.setLineDash(lock ? [] : [3, 5]);
        ctx.lineWidth = lock ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(g.x, 0);
        ctx.lineTo(g.x, h);
        ctx.stroke();
        ctx.setLineDash([]);
        lanes.forEach((y) => {
          ctx.fillStyle = 'rgba(' + (lock ? NO : '200, 215, 240') + ', ' + (lock ? 0.6 : 0.22 + focus * 0.3).toFixed(3) + ')';
          ctx.fillRect(g.x - 4, y - 7, 2, 14);
          ctx.fillRect(g.x + 2, y - 7, 2, 14);
        });
        // the gate's tag at the top: its name and today's count
        ctx.font = '600 9px ' + mono;
        ctx.fillStyle = 'rgba(' + (lock ? NO : '255, 255, 255') + ', ' + (0.45 + focus * 0.4).toFixed(3) + ')';
        const tag = 'GATE ' + String(gi + 1).padStart(2, '0') + (lock ? ' · LOCKED' : ' · ' + g.count + ' IN');
        ctx.fillText(tag, Math.min(w - ctx.measureText(tag).width - 6, g.x + 8), 22);

        // the guard on this gate: a shield walking the line
        const gd = g.guard;
        if (!still) {
          gd.y += gd.dir * dt * 0.02;
          if (gd.y < 60 || gd.y > h - 40) gd.dir *= -1;
        }
        const gx = g.x + 12;
        ctx.fillStyle = 'rgba(' + GUARD + ', 0.9)';
        ctx.beginPath();
        ctx.moveTo(gx, gd.y - 6);
        ctx.lineTo(gx + 5, gd.y - 3.5);
        ctx.lineTo(gx + 4.2, gd.y + 2.5);
        ctx.lineTo(gx, gd.y + 6);
        ctx.lineTo(gx - 4.2, gd.y + 2.5);
        ctx.lineTo(gx - 5, gd.y - 3.5);
        ctx.closePath();
        ctx.fill();
        const pr = ((now * 0.001 + gi * 0.4) % 1.6) / 1.6;
        ctx.strokeStyle = 'rgba(' + GUARD + ', ' + (0.5 * (1 - pr)).toFixed(3) + ')';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(gx, gd.y, Math.max(0, 6 + pr * 14), 0, Math.PI * 2);
        ctx.stroke();
      });

      // people
      people.forEach((p) => {
        const [, rgb, , ok] = p.kind;
        const nx = p.x + (p.state === 'walk' ? p.v * dt : p.state === 'back' ? -p.v * 1.4 * dt : 0);
        if (!still && p.state === 'walk') {
          // reaching a gate: the turnstile checks the badge
          const g = gates.find((q) => p.x < q.x - 6 && nx >= q.x - 6);
          if (g) {
            const pass = !g.locked && Math.random() < ok;
            marks.push({ x: g.x, y: p.y, t0: now, ok: pass });
            if (pass) {
              g.count += 1;
              g.hot = 1;
            } else {
              p.state = 'stop';
              p.t = now;
            }
          }
        }
        if (!still) {
          if (p.state === 'walk') p.x = nx;
          else if (p.state === 'stop' && now - p.t > 650) p.state = 'back';
          else if (p.state === 'back') {
            p.x = nx;
            p.a -= dt * 0.0012;
          }
        }
        if (p.x > w + 12 || p.a <= 0 || p.x < -14) Object.assign(p, person(-10 - Math.random() * 60, Math.floor(Math.random() * lanes.length)));
        const faint = inMask(p.x, p.y, 16) ? 0.25 : 1;
        const red = p.state !== 'walk';
        const col = red ? NO : rgb;
        const a = Math.max(0, p.a) * faint * 0.85;
        // a head and a body, walking (a small bob)
        const bob = still ? 0 : Math.sin(p.x * 0.35) * 0.8;
        ctx.fillStyle = 'rgba(' + col + ', ' + a.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(p.x, p.y - 4 + bob, 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(p.x - 1.8, p.y - 1 + bob, 3.6, 6);
        // a short trail behind the ones on the move
        if (p.state === 'walk') {
          ctx.strokeStyle = 'rgba(' + col + ', ' + (a * 0.3).toFixed(3) + ')';
          ctx.beginPath();
          ctx.moveTo(p.x - 4, p.y + 1);
          ctx.lineTo(p.x - 14 - p.v * 200, p.y + 1);
          ctx.stroke();
        }
      });

      // the gate's answer: a tick ring or a cross
      marks = marks.filter((m) => {
        const age = (now - m.t0) / 900;
        if (age >= 1) return false;
        const rgb = m.ok ? OK : NO;
        ctx.strokeStyle = 'rgba(' + rgb + ', ' + (0.8 * (1 - age)).toFixed(3) + ')';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(m.x, m.y - 1, Math.max(0, 5 + age * 14), 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        if (m.ok) {
          ctx.moveTo(m.x - 3, m.y - 1);
          ctx.lineTo(m.x - 1, m.y + 1.5);
          ctx.lineTo(m.x + 3.5, m.y - 3.5);
        } else {
          ctx.moveTo(m.x - 3, m.y - 4);
          ctx.lineTo(m.x + 3, m.y + 2);
          ctx.moveTo(m.x + 3, m.y - 4);
          ctx.lineTo(m.x - 3, m.y + 2);
        }
        ctx.stroke();
        return true;
      });

      // the gate under the pointer, read out
      if (near) {
        const lock = !!near.locked;
        plate(near.x + 18, pointer.y - 30, [
          'GATE ' + String(gates.indexOf(near) + 1).padStart(2, '0') + ' · ' + near.name,
          'TURNSTILE · ' + (lock ? 'LOCKED' : 'OPEN') + ' · ' + near.count + ' IN TODAY',
          lock ? 'CLICK TO OPEN' : 'CLICK TO LOCK',
        ], lock ? NO : OK);
      }

      if (!still && visible) raf = requestAnimationFrame(frame);
    }

    const start = () => {
      last = performance.now();
      if (!raf) raf = requestAnimationFrame(frame);
    };

    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      pointer.active = !wkHit(e, 'a, button, [data-pf-zoom], .pf-hero-copy');
    });
    host.addEventListener('pointerleave', () => (pointer.active = false));
    host.addEventListener('pointerdown', (e) => {
      if (still || wkHit(e, 'a, button, [data-pf-zoom], .pf-hero-copy')) return;
      const r = host.getBoundingClientRect();
      const x = e.clientX - r.left;
      const g = gates.find((q) => Math.abs(q.x - x) < 36);
      if (g) g.locked = g.locked ? 0 : performance.now() + 8000; // a lock lifts on its own after a while
    });

    build();
    if (still) frame(performance.now());
    let resizeRaf = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        build();
        if (still) frame(performance.now());
      });
    }).observe(host);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    }).observe(host);
  }

  function initRadar(canvas) {
    const ctx = canvas.getContext('2d');
    const host = canvas.parentElement;
    const copy = $('.pf-hero-copy', host);
    const core = $('[data-pf-stack]', host);
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    // [label, rgb, share]
    const KINDS = [
      ['BUS', '34, 214, 255', 0.3],
      ['TAXI', '255, 214, 10', 0.3],
      ['METRO', '167, 139, 250', 0.12],
      ['BOAT', '45, 212, 191', 0.1],
      ['BUILDING', '125, 211, 252', 0.18],
    ];
    const ALERTS = [
      ['FIRE', '255, 77, 109'],
      ['ACCIDENT', '255, 150, 60'],
      ['ANPR HIT', '255, 214, 10'],
      ['BOLO', '255, 77, 109'],
    ];
    const PATROL = '47, 211, 120';
    const AREAS = ['AL BARSHA', 'DEIRA', 'JUMEIRAH', 'AL QUOZ', 'KARAMA', 'BUSINESS BAY', 'AL NAHDA', 'MARINA'];
    const still = !motionOK();
    const pointer = { x: 0, y: 0, active: false };
    let w = 0;
    let h = 0;
    let dpr = 1;
    let mask = null;
    let cx = 0;
    let cy = 0;
    let R = 300;
    let roads = [];
    let assets = [];
    let patrols = [];
    let alerts = [];
    let nextAlert = performance.now() + 1400;
    let last = performance.now();
    let raf = 0;
    let visible = false;

    const inMask = (x, y, pad) => mask && x > mask.l - pad && x < mask.r + pad && y > mask.t - pad && y < mask.b + pad;
    const pickKind = () => {
      let r = Math.random();
      for (const k of KINDS) if ((r -= k[2]) <= 0) return k;
      return KINDS[0];
    };

    function build() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const hr = host.getBoundingClientRect();
      mask = null;
      if (copy) {
        const r = copy.getBoundingClientRect();
        mask = { l: r.left - hr.left, r: r.right - hr.left, t: r.top - hr.top, b: r.bottom - hr.top };
      }
      if (core && core.offsetWidth) {
        const r = core.getBoundingClientRect();
        cx = r.left - hr.left + r.width / 2;
        cy = r.top - hr.top + r.height / 2;
      } else {
        cx = w * 0.68;
        cy = h * 0.5;
      }
      R = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy));
      // a city grid: avenues and streets, slightly skewed, a few diagonals (the road map under the beam)
      roads = [];
      const step = Math.max(70, Math.min(110, w / 15));
      for (let x = -step; x < w + step; x += step * (0.8 + Math.random() * 0.5)) roads.push({ x1: x, y1: 0, x2: x + h * 0.12, y2: h, major: Math.random() < 0.25 });
      for (let y = step * 0.6; y < h; y += step * (0.7 + Math.random() * 0.5)) roads.push({ x1: 0, y1: y, x2: w, y2: y - w * 0.05, major: Math.random() < 0.25 });
      for (let i = 0; i < 3; i++) {
        const y = Math.random() * h;
        roads.push({ x1: 0, y1: y, x2: w, y2: y + (Math.random() < 0.5 ? -1 : 1) * h * 0.6, major: true });
      }
      const n = Math.min(90, Math.round((w * h) / 12000));
      assets = Array.from({ length: n }, () => {
        const k = pickKind();
        const moving = k[0] !== 'BUILDING';
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          vx: moving ? (Math.random() - 0.5) * 0.03 : 0,
          vy: moving ? (Math.random() - 0.5) * 0.03 : 0,
          kind: k,
          id: k[0] + ' ' + (k[0] === 'TAXI' ? 7000 + Math.floor(Math.random() * 999) : 10 + Math.floor(Math.random() * 89)),
          lit: 0,
        };
      });
      patrols = Array.from({ length: Math.max(4, Math.round(n / 14)) }, (_, i) => ({ x: Math.random() * w, y: Math.random() * h, id: 'PATROL ' + String(i + 1).padStart(2, '0'), job: null }));
      alerts = [];
    }

    function raise(x, y, now) {
      const [type, rgb] = ALERTS[Math.floor(Math.random() * ALERTS.length)];
      const a = { x, y, type, rgb, area: AREAS[Math.floor(Math.random() * AREAS.length)], t0: now, state: 'open', patrol: null };
      // dispatch the nearest free patrol
      let best = null;
      let bd = Infinity;
      patrols.forEach((p) => {
        if (p.job) return;
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < bd) {
          bd = d;
          best = p;
        }
      });
      if (best) {
        best.job = a;
        best.from = { x: best.x, y: best.y };
        best.t0 = now + 700;
        best.dur = Math.max(1800, bd * 9);
        a.patrol = best;
        a.km = (bd / 60).toFixed(1);
        a.min = Math.max(2, Math.round(bd / 18));
      }
      alerts.push(a);
      if (alerts.length > 6) alerts.shift();
    }

    function tri(x, y, s) {
      ctx.beginPath();
      ctx.moveTo(x, y - s);
      ctx.lineTo(x + s * 0.92, y + s * 0.62);
      ctx.lineTo(x - s * 0.92, y + s * 0.62);
      ctx.closePath();
    }

    function hex(x, y, s) {
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const t = (k * Math.PI) / 3 + Math.PI / 6;
        ctx[k ? 'lineTo' : 'moveTo'](x + Math.cos(t) * s, y + Math.sin(t) * s);
      }
      ctx.closePath();
    }

    function plate(x, y, lines, rgb) {
      ctx.font = '600 10px ' + mono;
      const tw = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 20;
      const th = 12 + lines.length * 13;
      const k = 5;
      if (x + tw > w - 6) x -= tw + 30;
      y = Math.max(6, Math.min(h - th - 6, y - th / 2));
      ctx.beginPath();
      ctx.moveTo(x + k, y);
      ctx.lineTo(x + tw - k, y);
      ctx.lineTo(x + tw, y + k);
      ctx.lineTo(x + tw, y + th - k);
      ctx.lineTo(x + tw - k, y + th);
      ctx.lineTo(x + k, y + th);
      ctx.lineTo(x, y + th - k);
      ctx.lineTo(x, y + k);
      ctx.closePath();
      ctx.fillStyle = 'rgba(5, 8, 36, 0.94)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(' + rgb + ', 0.8)';
      ctx.lineWidth = 1;
      ctx.stroke();
      lines.forEach((l, i) => {
        ctx.font = (i ? '' : '600 ') + '10px ' + mono;
        ctx.fillStyle = i ? 'rgba(' + rgb + ', 0.95)' : 'rgba(255, 255, 255, 0.92)';
        ctx.fillText(l, x + 10, y + 16 + i * 13);
      });
    }

    function frame(now) {
      raf = 0;
      const dt = Math.min(48, now - last);
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const sweep = still ? -0.6 : (now * 0.00042) % (Math.PI * 2);
      // how recently the beam passed a point (0 just now, 1 a full turn ago)
      const since = (x, y) => {
        let d = sweep - Math.atan2(y - cy, x - cx);
        d = ((d % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        return d / (Math.PI * 2);
      };

      // the road map
      roads.forEach((r) => {
        ctx.strokeStyle = 'rgba(34, 214, 255, ' + (r.major ? 0.07 : 0.035) + ')';
        ctx.lineWidth = r.major ? 1.4 : 1;
        ctx.beginPath();
        ctx.moveTo(r.x1, r.y1);
        ctx.lineTo(r.x2, r.y2);
        ctx.stroke();
      });

      // range rings and the beam
      ctx.strokeStyle = 'rgba(34, 214, 255, 0.09)';
      ctx.lineWidth = 1;
      for (let k = 1; k <= 4; k++) {
        ctx.beginPath();
        ctx.arc(cx, cy, (R * k) / 4, 0, Math.PI * 2);
        ctx.stroke();
      }
      const span = 0.9;
      const g = ctx.createConicGradient ? ctx.createConicGradient(sweep - span, cx, cy) : null;
      if (g) {
        g.addColorStop(0, 'rgba(34, 214, 255, 0)');
        g.addColorStop(span / (Math.PI * 2), 'rgba(34, 214, 255, 0.22)');
        g.addColorStop(span / (Math.PI * 2) + 0.0001, 'rgba(34, 214, 255, 0)');
        g.addColorStop(1, 'rgba(34, 214, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, R, sweep - span, sweep);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(34, 214, 255, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(sweep) * R, cy + Math.sin(sweep) * R);
      ctx.stroke();

      // assets: lit by the beam, fading over the turn
      let hover = null;
      let hd = 22;
      assets.forEach((a) => {
        if (!still) {
          a.x += a.vx * dt;
          a.y += a.vy * dt;
          if (a.x < -10) a.x = w + 10;
          if (a.x > w + 10) a.x = -10;
          if (a.y < -10) a.y = h + 10;
          if (a.y > h + 10) a.y = -10;
        }
        const s = since(a.x, a.y);
        const glow = Math.max(0, 1 - s * 2.2);
        const faint = inMask(a.x, a.y, 16) ? 0.25 : 1;
        const [k, rgb] = a.kind;
        const al = (0.18 + glow * 0.75) * faint;
        ctx.fillStyle = 'rgba(' + rgb + ', ' + al.toFixed(3) + ')';
        if (k === 'BUILDING') {
          ctx.fillRect(a.x - 3, a.y - 5, 6, 10);
        } else if (k === 'BOAT') {
          ctx.beginPath();
          ctx.moveTo(a.x - 4, a.y - 1);
          ctx.lineTo(a.x + 4, a.y - 1);
          ctx.lineTo(a.x + 2, a.y + 3);
          ctx.lineTo(a.x - 2, a.y + 3);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(a.x, a.y, k === 'BUS' || k === 'METRO' ? 2.6 : 2, 0, Math.PI * 2);
          ctx.fill();
        }
        if (glow > 0.6 && faint === 1) {
          ctx.strokeStyle = 'rgba(' + rgb + ', ' + ((glow - 0.6) * 1.2).toFixed(3) + ')';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(a.x, a.y, 7, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (pointer.active) {
          const d = Math.hypot(a.x - pointer.x, a.y - pointer.y);
          if (d < hd) {
            hd = d;
            hover = a;
          }
        }
      });

      // a new alert every few seconds, somewhere off the copy
      if (!still && now > nextAlert) {
        let x;
        let y;
        let tries = 0;
        do {
          x = 40 + Math.random() * (w - 80);
          y = 40 + Math.random() * (h - 80);
        } while (inMask(x, y, 40) && tries++ < 20);
        raise(x, y, now);
        nextAlert = now + 2600 + Math.random() * 2400;
      }

      // patrols: to their alert along a dashed route, then free again
      patrols.forEach((p) => {
        const a = p.job;
        if (a && !still) {
          const t = Math.min(1, Math.max(0, (now - p.t0) / p.dur));
          const e = t * t * (3 - 2 * t);
          p.x = p.from.x + (a.x - p.from.x) * e;
          p.y = p.from.y + (a.y - p.from.y) * e;
          if (t >= 1 && a.state === 'open') {
            a.state = 'done';
            a.t1 = now;
          }
          if (a.state === 'done' && now - a.t1 > 2400) p.job = null;
        }
        const faint = inMask(p.x, p.y, 16) ? 0.3 : 1;
        if (a && a.state === 'open') {
          ctx.setLineDash([4, 5]);
          ctx.strokeStyle = 'rgba(' + PATROL + ', ' + (0.55 * faint).toFixed(3) + ')';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(a.x, a.y);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        hex(p.x, p.y, 6);
        ctx.fillStyle = 'rgba(' + PATROL + ', ' + (0.9 * faint).toFixed(3) + ')';
        ctx.fill();
        ctx.fillStyle = 'rgba(5, 8, 36, 0.9)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
        ctx.fill();
      });

      // alerts: a pulsing triangle; its tag shows the type, the area and the patrol on the way
      alerts = alerts.filter((a) => {
        const done = a.state === 'done';
        const age = done ? (now - a.t1) / 3000 : 0;
        if (age >= 1) return false;
        const rgb = done ? PATROL : a.rgb;
        const faint = (inMask(a.x, a.y, 20) ? 0.35 : 1) * (1 - age);
        const pr = ((now - a.t0) % 1300) / 1300;
        if (!done) {
          ctx.strokeStyle = 'rgba(' + rgb + ', ' + (0.6 * (1 - pr) * faint).toFixed(3) + ')';
          ctx.lineWidth = 1.5;
          tri(a.x, a.y, 10 + pr * 22);
          ctx.stroke();
        }
        tri(a.x, a.y, 9);
        ctx.fillStyle = 'rgba(' + rgb + ', ' + (0.9 * faint).toFixed(3) + ')';
        ctx.fill();
        ctx.fillStyle = 'rgba(5, 8, 36, ' + faint.toFixed(3) + ')';
        ctx.font = '700 9px ' + mono;
        ctx.fillText(done ? '✓' : '!', a.x - (done ? 3.5 : 1.5), a.y + 4);
        if (faint > 0.5) {
          ctx.font = '600 9px ' + mono;
          ctx.fillStyle = 'rgba(' + rgb + ', ' + faint.toFixed(3) + ')';
          const tag = done ? a.type + ' · RESOLVED' : a.type + ' · ' + a.area + (a.patrol ? ' · ' + a.km + ' KM · ' + a.min + ' MIN' : '');
          ctx.fillText(tag, Math.min(w - ctx.measureText(tag).width - 6, a.x + 14), a.y - 8);
        }
        return true;
      });

      if (hover) {
        const s = since(hover.x, hover.y);
        plate(hover.x + 16, hover.y, [hover.id, 'LIVE · LAST SWEEP ' + Math.round(s * 15) + 's AGO', 'CLICK THE MAP TO RAISE AN ALERT'], hover.kind[1]);
      }

      if (!still && visible) raf = requestAnimationFrame(frame);
    }

    const start = () => {
      last = performance.now();
      if (!raf) raf = requestAnimationFrame(frame);
    };

    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      pointer.active = !wkHit(e, 'a, button, [data-pf-zoom], .pf-hero-copy');
    });
    host.addEventListener('pointerleave', () => (pointer.active = false));
    host.addEventListener('pointerdown', (e) => {
      if (still || wkHit(e, 'a, button, [data-pf-zoom], .pf-hero-copy')) return;
      const r = host.getBoundingClientRect();
      raise(e.clientX - r.left, e.clientY - r.top, performance.now());
    });

    build();
    if (still) frame(performance.now());
    let resizeRaf = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        build();
        if (still) frame(performance.now());
      });
    }).observe(host);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    }).observe(host);
  }

  function initWheels(canvas) {
    const ctx = canvas.getContext('2d');
    const host = canvas.parentElement;
    const copy = $('.pf-hero-copy', host);
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    // produce, in its own colours: tomato, broccoli, carrot, lemon, aubergine, orange, grape
    const PRODUCE = ['240, 52, 62', '63, 178, 72', '255, 140, 40', '255, 205, 40', '150, 70, 190', '255, 168, 30', '120, 200, 90'];
    const RED = '255, 48, 72';
    const YEL = '255, 199, 0';
    const VENDORS = [
      ['VEG FARMER', 'kart', 4.3],
      ['BURGERS & CO.', 'truck', 4.9],
      ['NIVI FRESH', 'kart', 4.8],
      ['FISH & CHIPS', 'truck', 4.7],
      ['VEGEASE', 'kart', 4.5],
      ['TACOS', 'truck', 4.6],
      ['VEGE CART', 'kart', 3.9],
      ['CROKETAS', 'truck', 4.5],
    ];
    const RANGE = 150; // the ring: 300 m on the map
    const still = !motionOK();
    const me = { x: 0, y: 0, active: false };
    let w = 0;
    let h = 0;
    let dpr = 1;
    let mask = null;
    let rows = [];
    let cols = [];
    let vendors = [];
    let bits = [];
    let hands = [];
    let nextHand = performance.now() + 3500;
    let last = performance.now();
    let raf = 0;
    let visible = false;

    const inMask = (x, y, pad) => mask && x > mask.l - pad && x < mask.r + pad && y > mask.t - pad && y < mask.b + pad;

    function build() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const hr = host.getBoundingClientRect();
      mask = null;
      if (copy) {
        const r = copy.getBoundingClientRect();
        mask = { l: r.left - hr.left, r: r.right - hr.left, t: r.top - hr.top, b: r.bottom - hr.top };
      }
      // streets: a loose grid, the vendors drive along them
      rows = [];
      cols = [];
      for (let y = 70; y < h - 20; y += 110 + Math.random() * 60) rows.push(y);
      for (let x = 60; x < w - 20; x += 140 + Math.random() * 90) cols.push(x);
      vendors = VENDORS.slice(0, Math.max(4, Math.min(VENDORS.length, Math.round(w / 200)))).map(([name, kind, rate], i) => {
        const onRow = i % 2 === 0;
        const line = onRow ? rows[(i * 3) % rows.length] : cols[(i * 2) % cols.length];
        return {
          name,
          kind,
          rate,
          onRow,
          line,
          p: Math.random() * (onRow ? w : h),
          dir: Math.random() < 0.5 ? 1 : -1,
          v: kind === 'truck' ? 0.035 : 0.022,
          x: 0,
          y: 0,
          target: null,
          stopT: 0,
          lit: 0,
        };
      });
      bits = [];
      hands = [];
      if (!me.x) {
        me.x = w * 0.62;
        me.y = h * 0.55;
      }
    }

    // a vendor: a truck (long body, a hatch) or a kart (a basket on wheels)
    function drawVendor(v, a) {
      const s = v.kind === 'truck' ? 1.6 : 1.35;
      const ang = v.target ? Math.atan2(v.target.y - v.y, v.target.x - v.x) : v.onRow ? (v.dir > 0 ? 0 : Math.PI) : v.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      ctx.save();
      ctx.translate(v.x, v.y);
      ctx.rotate(ang);
      const flip = Math.cos(ang) < 0 ? -1 : 1;
      ctx.scale(1, flip);
      ctx.globalAlpha = a;
      const col = v.kind === 'truck' ? RED : YEL;
      ctx.fillStyle = 'rgba(' + col + ', 0.95)';
      if (v.kind === 'truck') {
        ctx.fillRect(-13 * s, -6 * s, 20 * s, 11 * s);
        ctx.fillRect(7 * s, -3 * s, 6 * s, 8 * s);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.fillRect(-9 * s, -3.5 * s, 11 * s, 3 * s); // the hatch
      } else {
        ctx.fillRect(-9 * s, -5 * s, 18 * s, 8 * s);
        ctx.fillStyle = 'rgba(' + PRODUCE[1] + ', 0.95)';
        ctx.beginPath();
        ctx.arc(-4 * s, -6 * s, 3 * s, 0, Math.PI * 2);
        ctx.arc(2 * s, -6.5 * s, 3 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(' + PRODUCE[0] + ', 0.95)';
        ctx.beginPath();
        ctx.arc(6 * s, -6 * s, 2.6 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(20, 20, 30, 0.95)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.lineWidth = 1;
      [-7 * s, 7 * s].forEach((wx) => {
        ctx.beginPath();
        ctx.arc(wx, 5.5 * s, 2.6 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      ctx.restore();
      ctx.globalAlpha = 1;
    }

    function plate(x, y, lines, rgb) {
      ctx.font = '600 10px ' + mono;
      const tw = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 18;
      const th = 10 + lines.length * 13;
      const k = 5;
      if (x + tw > w - 6) x -= tw + 36;
      y = Math.max(6, Math.min(h - th - 6, y - th / 2));
      ctx.beginPath();
      ctx.moveTo(x + k, y);
      ctx.lineTo(x + tw - k, y);
      ctx.lineTo(x + tw, y + k);
      ctx.lineTo(x + tw, y + th - k);
      ctx.lineTo(x + tw - k, y + th);
      ctx.lineTo(x + k, y + th);
      ctx.lineTo(x, y + th - k);
      ctx.lineTo(x, y + k);
      ctx.closePath();
      ctx.fillStyle = 'rgba(16, 10, 18, 0.92)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(' + rgb + ', 0.8)';
      ctx.lineWidth = 1;
      ctx.stroke();
      lines.forEach((l, i) => {
        ctx.font = (i ? '' : '600 ') + '10px ' + mono;
        ctx.fillStyle = i ? 'rgba(' + rgb + ', 0.95)' : 'rgba(255, 255, 255, 0.92)';
        ctx.fillText(l, x + 9, y + 15 + i * 13);
      });
    }

    // a hand goes up: the nearest free vendor turns toward it
    function raise(x, y, mine, now) {
      let best = null;
      let bd = Infinity;
      vendors.forEach((v) => {
        if (v.target) return;
        const d = Math.hypot(v.x - x, v.y - y);
        if (d < bd) {
          bd = d;
          best = v;
        }
      });
      const hand = { x, y, mine, t0: now, v: best, done: 0 };
      if (best) best.target = hand;
      hands.push(hand);
      if (hands.length > 5) hands.shift();
    }

    function frame(now) {
      raf = 0;
      const dt = Math.min(48, now - last);
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // the streets
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
      ctx.lineWidth = 9;
      rows.forEach((y) => {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      });
      cols.forEach((x) => {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      });
      ctx.setLineDash([6, 8]);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.lineWidth = 1;
      rows.forEach((y) => {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      });
      ctx.setLineDash([]);

      // neighbours raise hands now and then
      if (!still && now > nextHand) {
        const r = rows[Math.floor(Math.random() * rows.length)] || h / 2;
        let x = 60 + Math.random() * (w - 120);
        if (inMask(x, r, 30)) x = mask.r + 60 + Math.random() * Math.max(40, w - mask.r - 120);
        raise(x, r + (Math.random() < 0.5 ? -14 : 14), false, now);
        nextHand = now + 3800 + Math.random() * 3000;
      }

      // vendors: along their street, or to a raised hand, then a stop there
      vendors.forEach((v) => {
        if (!still) {
          if (v.target) {
            const t = v.target;
            const d = Math.hypot(t.x - v.x, t.y - v.y);
            if (d > 14) {
              const sp = v.v * 1.8 * dt;
              v.x += ((t.x - v.x) / d) * sp;
              v.y += ((t.y - v.y) / d) * sp;
            } else if (!v.stopT) {
              v.stopT = now;
              t.done = now;
            } else if (now - v.stopT > 2600) {
              // back to its street, from where it is now
              v.target = null;
              v.stopT = 0;
              v.p = v.onRow ? v.x : v.y;
            }
          } else {
            v.p += v.dir * v.v * dt;
            const max = v.onRow ? w + 30 : h + 30;
            if (v.p > max) v.p = -30;
            if (v.p < -30) v.p = max;
            const tx = v.onRow ? v.p : v.line + 5 * v.dir;
            const ty = v.onRow ? v.line + 5 * v.dir : v.p;
            // ease back onto the street after a stop
            v.x += (tx - v.x) * Math.min(1, dt * 0.004);
            v.y += (ty - v.y) * Math.min(1, dt * 0.004);
            if (Math.abs(tx - v.x) > 300) {
              v.x = tx;
              v.y = ty;
            }
          }
          // produce falls off behind it
          if (Math.random() < dt * (v.stopT ? 0.012 : 0.004)) {
            const a = Math.random() * Math.PI * 2;
            bits.push({ x: v.x, y: v.y, vx: Math.cos(a) * 0.02, vy: Math.sin(a) * 0.02 - 0.01, c: PRODUCE[Math.floor(Math.random() * PRODUCE.length)], r: 1.6 + Math.random() * 2, life: 1, leaf: Math.random() < 0.4, rot: a });
          }
        } else if (!v.x) {
          v.x = v.onRow ? v.p : v.line;
          v.y = v.onRow ? v.line : v.p;
        }
        const d = Math.hypot(v.x - me.x, v.y - me.y);
        const near = me.active && d < RANGE;
        v.lit += ((near ? 1 : 0) - v.lit) * Math.min(1, dt * 0.008);
      });

      // produce
      bits = bits.filter((b) => {
        b.life -= dt * 0.00035;
        if (b.life <= 0) return false;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.rot += 0.002 * dt;
        const a = Math.min(1, b.life * 1.6) * (inMask(b.x, b.y, 10) ? 0.3 : 0.85);
        ctx.fillStyle = 'rgba(' + b.c + ', ' + a.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        if (b.leaf) {
          ctx.fillStyle = 'rgba(80, 190, 90, ' + a.toFixed(3) + ')';
          ctx.save();
          ctx.translate(b.x, b.y - b.r);
          ctx.rotate(b.rot);
          ctx.beginPath();
          ctx.ellipse(0, -1.4, 0.9, 1.8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        return true;
      });
      if (bits.length > 260) bits.splice(0, bits.length - 260);

      // your ring
      if (me.active) {
        ctx.fillStyle = 'rgba(' + RED + ', 0.05)';
        ctx.strokeStyle = 'rgba(' + RED + ', 0.4)';
        ctx.setLineDash([4, 6]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(me.x, me.y, RANGE, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
        // you: a pin
        ctx.fillStyle = 'rgb(' + RED + ')';
        ctx.beginPath();
        ctx.arc(me.x, me.y - 10, 6, Math.PI, 0);
        ctx.lineTo(me.x, me.y);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(me.x, me.y - 10, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // raised hands: a yellow hand (a palm and four fingers) with its ring; done when the vendor is there
      hands = hands.filter((hd) => {
        const age = hd.done ? (now - hd.done) / 3000 : 0;
        if (age >= 1) return false;
        const a = (inMask(hd.x, hd.y, 20) ? 0.35 : 1) * (1 - age);
        const pr = ((now - hd.t0) % 1400) / 1400;
        if (!hd.done) {
          ctx.strokeStyle = 'rgba(' + YEL + ', ' + (0.6 * (1 - pr) * a).toFixed(3) + ')';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(hd.x, hd.y, Math.max(0, 8 + pr * 22), 0, Math.PI * 2);
          ctx.stroke();
          if (hd.v) {
            ctx.setLineDash([3, 5]);
            ctx.strokeStyle = 'rgba(' + YEL + ', ' + (0.35 * a).toFixed(3) + ')';
            ctx.beginPath();
            ctx.moveTo(hd.v.x, hd.v.y);
            ctx.lineTo(hd.x, hd.y);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }
        ctx.fillStyle = 'rgba(' + YEL + ', ' + a.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(hd.x, hd.y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(40, 24, 0, ' + a.toFixed(3) + ')';
        ctx.fillRect(hd.x - 3, hd.y - 1, 6, 4.5);
        for (let f = 0; f < 4; f++) ctx.fillRect(hd.x - 3 + f * 1.6, hd.y - 4.6 + (f === 0 || f === 3 ? 1 : 0), 1.1, 4);
        ctx.fillRect(hd.x + 3, hd.y + 0.2, 1.6, 2.4);
        if (a > 0.5 && hd.v) {
          ctx.font = '600 9px ' + mono;
          ctx.fillStyle = 'rgba(' + YEL + ', ' + a.toFixed(3) + ')';
          const d = Math.round(Math.hypot(hd.v.x - hd.x, hd.v.y - hd.y) * 2);
          const tag = hd.done ? hd.v.name + ' · STOPPED HERE' : (hd.mine ? 'YOUR HAND · ' : 'HAND RAISED · ') + hd.v.name + (d > 10 ? ' · ' + d + ' M' : '');
          ctx.fillText(tag, Math.min(w - ctx.measureText(tag).width - 6, hd.x + 12), hd.y - 12);
        }
        return true;
      });

      // the vendors on top, lit when they're in your ring
      vendors.forEach((v) => {
        const faint = inMask(v.x, v.y, 16) ? 0.3 : 1;
        drawVendor(v, faint * (0.65 + v.lit * 0.35));
      });
      // the nearest one in your ring gets its card
      if (me.active) {
        let best = null;
        let bd = RANGE;
        vendors.forEach((v) => {
          const d = Math.hypot(v.x - me.x, v.y - me.y);
          if (d < bd) {
            bd = d;
            best = v;
          }
        });
        if (best) {
          ctx.strokeStyle = 'rgba(' + RED + ', 0.6)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(me.x, me.y);
          ctx.lineTo(best.x, best.y);
          ctx.stroke();
          plate(best.x + 18, best.y, [best.name, '★ ' + best.rate + ' · ' + Math.round(bd * 2) + ' M · ' + (best.target ? 'ON ITS WAY' : 'MOVING'), 'CLICK TO RAISE YOUR HAND'], best.kind === 'truck' ? RED : YEL);
        } else {
          plate(me.x + 16, me.y - 10, ['NOBODY WITHIN 300 M', 'CLICK TO RAISE YOUR HAND'], RED);
        }
      }

      if (!still && visible) raf = requestAnimationFrame(frame);
    }

    const start = () => {
      last = performance.now();
      if (!raf) raf = requestAnimationFrame(frame);
    };

    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      me.x = e.clientX - r.left;
      me.y = e.clientY - r.top;
      me.active = !wkHit(e, 'a, button, [data-pf-zoom], .pf-hero-copy');
    });
    host.addEventListener('pointerleave', () => (me.active = false));
    host.addEventListener('pointerdown', (e) => {
      if (still || wkHit(e, 'a, button, [data-pf-zoom], .pf-hero-copy')) return;
      const r = host.getBoundingClientRect();
      raise(e.clientX - r.left, e.clientY - r.top, true, performance.now());
    });

    build();
    if (still) frame(performance.now());
    let resizeRaf = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        build();
        if (still) frame(performance.now());
      });
    }).observe(host);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    }).observe(host);
  }

  function initLadder(canvas) {
    const ctx = canvas.getContext('2d');
    const host = canvas.parentElement;
    const copy = $('.pf-hero-copy', host);
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    const accent = getComputedStyle(canvas.parentElement).getPropertyValue('--pf-accent-rgb').trim() || '91, 120, 255';
    const LIME = '215, 224, 33';
    const OK = '20, 199, 138';
    const WARN = '255, 181, 71';
    const BAD = '255, 84, 104';
    const TIERS = ['DATA ENTRY', 'SECTION HEAD', 'ADMINISTRATION', 'SECURITY CHECK', 'INTERVIEW', 'HR APPROVAL'];
    const COUNT = [9, 8, 7, 6, 4, 1];
    const SEC = 3;
    const still = !motionOK();
    const me = { x: 0, y: 0, active: false };
    let w = 0;
    let h = 0;
    let dpr = 1;
    let mask = null;
    let tiers = [];
    let edges = [];
    let cards = [];
    let sparks = [];
    let nextCard = 0;
    let last = performance.now();
    let raf = 0;
    let visible = false;

    const inMask = (x, y, pad) => mask && x > mask.l - pad && x < mask.r + pad && y > mask.t - pad && y < mask.b + pad;
    const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

    function build() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const hr = host.getBoundingClientRect();
      mask = null;
      if (copy) {
        const r = copy.getBoundingClientRect();
        mask = { l: r.left - hr.left, r: r.right - hr.left, t: r.top - hr.top, b: r.bottom - hr.top };
      }
      // tiers from the bottom up; the desks of a tier spread around the middle, narrower as they climb
      const top = h * 0.12;
      const bottom = h * 0.9;
      const mid = w * 0.5;
      tiers = TIERS.map((name, t) => {
        const y = bottom - ((bottom - top) * t) / (TIERS.length - 1);
        const n = w < 576 ? Math.max(1, Math.ceil(COUNT[t] / 2)) : COUNT[t];
        const span = w * (0.98 - t * 0.1);
        const nodes = Array.from({ length: n }, (_, i) => ({
          x: n === 1 ? mid : mid - span / 2 + (span * (i + 0.5)) / n + (Math.random() - 0.5) * 18,
          y: y + (Math.random() - 0.5) * 10,
          t,
          pulse: 0,
          tone: accent,
          wait: 0,
        }));
        return { name, y, nodes, lit: 0 };
      });
      // every desk reports to one or two desks a tier up
      edges = [];
      tiers.forEach((tier, t) => {
        if (t === tiers.length - 1) return;
        const up = tiers[t + 1].nodes;
        tier.nodes.forEach((a) => {
          const near = up.slice().sort((p, q) => Math.abs(p.x - a.x) - Math.abs(q.x - a.x));
          a.up = near.slice(0, Math.min(2, near.length));
          a.up.forEach((b) => edges.push([a, b]));
        });
      });
      cards = [];
      sparks = [];
      for (let i = 0; i < Math.min(14, Math.round(w / 100)); i++) {
        const t = Math.floor(Math.random() * 5);
        const n = tiers[t].nodes[Math.floor(Math.random() * tiers[t].nodes.length)];
        cards.push(card(n, t, Math.random()));
      }
    }

    function card(node, tier, wait) {
      return { at: node, to: null, from: null, k: 0, tier, wait: wait * 1.6 + 0.4, days: 30 - tier * 4 - Math.floor(Math.random() * 5), tone: accent, back: false, flag: 0, gone: 0, scan: 0 };
    }

    function spawn(x) {
      const base = tiers[0].nodes.slice().sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
      if (base) cards.push(card(base, 0, 0.1));
    }

    // a card leaves its desk: up (most), back down a tier (now and then), or aside to the watching list
    function decide(c) {
      const n = c.at;
      n.pulse = 1;
      if (c.tier === SEC && !c.scanned) {
        // security scans first, and decides after
        c.scanned = true;
        c.scan = 1.6;
        c.willFlag = Math.random() < 0.14;
        n.pulse = 0;
        return;
      }
      if (c.willFlag) {
        c.flag = 1;
        n.tone = BAD;
        return;
      }
      if (c.tier === tiers.length - 1) {
        // the permit: a burst, and the card is done
        for (let i = 0; i < 18; i++) {
          const a = Math.random() * Math.PI * 2;
          const v = 30 + Math.random() * 60;
          sparks.push({ x: n.x, y: n.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1 });
        }
        c.gone = 1;
        return;
      }
      if (c.tier > 0 && !c.backed && Math.random() < 0.14) {
        // returned: down to a desk that reports here
        const below = tiers[c.tier - 1].nodes.filter((b) => b.up && b.up.includes(n));
        if (below.length) {
          c.from = n;
          c.to = below[Math.floor(Math.random() * below.length)];
          c.k = 0;
          c.back = true;
          c.tone = WARN;
          n.tone = WARN;
          c.days -= 2;
          return;
        }
      }
      c.from = n;
      c.to = n.up[Math.floor(Math.random() * n.up.length)];
      c.k = 0;
      c.tone = c.tier + 1 === tiers.length - 1 ? LIME : accent;
      n.tone = OK;
      c.days -= 1 + Math.floor(Math.random() * 3);
    }

    function drawCard(x, y, c, a) {
      const s = 1;
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = a;
      // the ID card: a cut-corner rectangle, a head and two lines
      ctx.beginPath();
      ctx.moveTo(-9 * s, -6 * s);
      ctx.lineTo(7 * s, -6 * s);
      ctx.lineTo(9 * s, -4 * s);
      ctx.lineTo(9 * s, 6 * s);
      ctx.lineTo(-7 * s, 6 * s);
      ctx.lineTo(-9 * s, 4 * s);
      ctx.closePath();
      ctx.fillStyle = 'rgba(6, 12, 40, 0.92)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(' + c.tone + ', 0.95)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = 'rgba(' + c.tone + ', 0.95)';
      ctx.beginPath();
      ctx.arc(-4.5, -1.5, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-7, 2.4, 5, 1.2);
      ctx.fillRect(0, -2.6, 6, 1.2);
      ctx.fillRect(0, 0.6, 4, 1.2);
      // the SLA, beside it
      ctx.font = '9px ' + mono;
      ctx.textBaseline = 'middle';
      ctx.fillStyle = c.days < 0 ? 'rgba(' + BAD + ', 0.95)' : 'rgba(255, 255, 255, 0.7)';
      ctx.fillText(c.days < 0 ? '+' + -c.days + 'D' : 'D-' + c.days, 12, 0);
      ctx.restore();
    }

    function frame(now) {
      raf = visible && !still ? requestAnimationFrame(frame) : 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // the tier the pointer is on
      let hot = -1;
      if (me.active) {
        let best = 40;
        tiers.forEach((t, i) => {
          const d = Math.abs(t.y - me.y);
          if (d < best) {
            best = d;
            hot = i;
          }
        });
      }

      // tiers: a dashed rule and the level's name
      ctx.font = '10px ' + mono;
      ctx.textBaseline = 'bottom';
      tiers.forEach((t, i) => {
        t.lit += ((i === hot ? 1 : 0) - t.lit) * 0.12;
        ctx.setLineDash([2, 7]);
        ctx.beginPath();
        ctx.moveTo(0, t.y);
        ctx.lineTo(w, t.y);
        ctx.strokeStyle = 'rgba(' + (i === SEC ? WARN : accent) + ', ' + (0.13 + t.lit * 0.3).toFixed(3) + ')';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.setLineDash([]);
        const label = String(i + 1).padStart(2, '0') + '  ' + t.name;
        const lx = w - 16 - ctx.measureText(label).width;
        if (!inMask(lx, t.y, 10)) {
          ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.28 + t.lit * 0.6).toFixed(3) + ')';
          ctx.fillText(label, lx, t.y - 5);
          if (t.lit > 0.2) {
            const waiting = cards.filter((c) => !c.to && c.tier === i && !c.gone).length;
            ctx.fillStyle = 'rgba(' + accent + ', ' + t.lit.toFixed(3) + ')';
            ctx.fillText(waiting + ' WAITING', lx, t.y + 16);
          }
        }
      });

      // reporting lines
      edges.forEach(([a, b]) => {
        const faint = inMask((a.x + b.x) / 2, (a.y + b.y) / 2, 20);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.bezierCurveTo(a.x, (a.y + b.y) / 2, b.x, (a.y + b.y) / 2, b.x, b.y);
        ctx.strokeStyle = 'rgba(' + accent + ', ' + (faint ? 0.05 : 0.2) + ')';
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      // desks
      tiers.forEach((t, i) =>
        t.nodes.forEach((n) => {
          n.pulse = Math.max(0, n.pulse - dt * 1.3);
          const faint = inMask(n.x, n.y, 16) ? 0.35 : 1;
          const r = i === tiers.length - 1 ? 9 : i === SEC ? 7 : 5;
          if (n.pulse > 0) {
            ctx.beginPath();
            ctx.arc(n.x, n.y, r + (1 - n.pulse) * 22, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(' + n.tone + ', ' + (n.pulse * 0.6 * faint).toFixed(3) + ')';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
          ctx.beginPath();
          if (i === SEC) {
            // security's desks are shields
            ctx.moveTo(n.x, n.y - r);
            ctx.lineTo(n.x + r * 0.85, n.y - r * 0.55);
            ctx.lineTo(n.x + r * 0.7, n.y + r * 0.35);
            ctx.lineTo(n.x, n.y + r);
            ctx.lineTo(n.x - r * 0.7, n.y + r * 0.35);
            ctx.lineTo(n.x - r * 0.85, n.y - r * 0.55);
            ctx.closePath();
          } else {
            for (let k = 0; k < 6; k++) {
              const a = Math.PI / 6 + (k * Math.PI) / 3;
              ctx[k ? 'lineTo' : 'moveTo'](n.x + Math.cos(a) * r, n.y + Math.sin(a) * r);
            }
            ctx.closePath();
          }
          ctx.fillStyle = 'rgba(6, 12, 40, 0.9)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(' + (i === SEC ? WARN : i === tiers.length - 1 ? LIME : accent) + ', ' + ((0.45 + t.lit * 0.4) * faint).toFixed(3) + ')';
          ctx.lineWidth = 1.3;
          ctx.stroke();
        })
      );

      // cards
      if (!still && now > nextCard) {
        nextCard = now + 600 + Math.random() * 800;
        if (cards.length < Math.min(22, Math.round(w / 65))) spawn(Math.random() * w);
      }
      cards.forEach((c) => {
        let x;
        let y;
        if (c.flag) {
          // aside to the watching list: it drifts off the tier, red, and fades
          c.flag += dt * 0.5;
          x = c.at.x + (c.flag - 1) * 60;
          y = c.at.y - (c.flag - 1) * 26;
          c.tone = BAD;
          const a = Math.max(0, 2.2 - c.flag);
          if (!inMask(x, y, 12)) {
            drawCard(x, y, c, Math.min(1, a));
            ctx.font = '9px ' + mono;
            ctx.fillStyle = 'rgba(' + BAD + ', ' + Math.min(0.9, a).toFixed(3) + ')';
            ctx.fillText('WATCHING LIST', x + 12, y + 12);
          }
          if (c.flag > 2.2) c.gone = 2;
          return;
        }
        if (c.gone) {
          c.gone += dt;
          const a = Math.max(0, 1.6 - c.gone);
          if (!inMask(c.at.x, c.at.y, 12) && a > 0) {
            ctx.font = '10px ' + mono;
            ctx.fillStyle = 'rgba(' + LIME + ', ' + a.toFixed(3) + ')';
            ctx.fillText('PERMIT ISSUED', c.at.x + 14, c.at.y - 8 - (c.gone - 1) * 12);
          }
          return;
        }
        if (c.to) {
          c.k += dt * (c.back ? 0.75 : 0.55);
          const e = ease(Math.min(1, c.k));
          const a = c.from;
          const b = c.to;
          const my = (a.y + b.y) / 2;
          // along the same curve as the line
          const u = 1 - e;
          x = u * u * u * a.x + 3 * u * u * e * a.x + 3 * u * e * e * b.x + e * e * e * b.x;
          y = u * u * u * a.y + 3 * u * u * e * my + 3 * u * e * e * my + e * e * e * b.y;
          if (c.k >= 1) {
            c.at = b;
            c.tier = b.t;
            c.to = null;
            c.wait = 0.8 + Math.random() * 1.4 + (c.tier === SEC ? 1 : 0);
            c.tone = c.back ? WARN : accent;
            b.pulse = 0.7;
            b.tone = c.back ? WARN : accent;
            if (c.back) c.backed = true;
            c.back = false;
          }
        } else {
          x = c.at.x;
          y = c.at.y - 13;
          c.wait -= dt;
          if (c.scan > 0) {
            // security's scan: a ring that sweeps round the card
            c.scan -= dt;
            ctx.beginPath();
            ctx.arc(c.at.x, c.at.y, 16, now / 160, now / 160 + Math.PI * 0.9);
            ctx.strokeStyle = 'rgba(' + WARN + ', 0.8)';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
          if (c.wait <= 0 && c.scan <= 0 && !still) decide(c);
        }
        if (!inMask(x, y, 14)) drawCard(x, y, c, 1);
      });
      cards = cards.filter((c) => !(c.gone > 1.6));

      // the permit bursts
      sparks.forEach((s) => {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 30 * dt;
        s.life -= dt * 0.9;
        if (s.life > 0 && !inMask(s.x, s.y, 4)) {
          ctx.fillStyle = 'rgba(' + LIME + ', ' + s.life.toFixed(3) + ')';
          ctx.fillRect(s.x - 1, s.y - 1, 2, 2);
        }
      });
      sparks = sparks.filter((s) => s.life > 0);
    }

    const start = () => {
      last = performance.now();
      if (!raf) raf = requestAnimationFrame(frame);
    };

    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      me.x = e.clientX - r.left;
      me.y = e.clientY - r.top;
      me.active = !wkHit(e, 'a, button, [data-pf-zoom], .pf-hero-copy');
    });
    host.addEventListener('pointerleave', () => (me.active = false));
    host.addEventListener('pointerdown', (e) => {
      if (still || wkHit(e, 'a, button, [data-pf-zoom], .pf-hero-copy')) return;
      const r = host.getBoundingClientRect();
      spawn(e.clientX - r.left);
    });

    build();
    if (still) frame(performance.now());
    let resizeRaf = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        build();
        if (still) frame(performance.now());
      });
    }).observe(host);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    }).observe(host);
  }

  function initGantt(canvas) {
    const ctx = canvas.getContext('2d');
    const host = canvas.parentElement;
    const copy = $('.pf-hero-copy', host);
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    const COLORS = ['155, 108, 255', '47, 123, 255', '47, 212, 196', '255, 179, 71', '244, 114, 182'];
    const OK = '20, 199, 138';
    const NAMES = ['Discovery', 'User flows', 'Wireframes', 'Design system', 'Hi-fi UI', 'Prototype', 'Usability test', 'QA & polish', 'Handoff', 'Ticket #SD-1482', 'Ticket #SD-1479', 'Timesheets', 'Reports', 'Release'];
    const WHO = ['AB', 'UA', 'BA', 'MA', 'LV', 'SK', 'NA', 'RM'];
    const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
    const still = !motionOK();
    const me = { x: 0, y: 0, active: false };
    let w = 0;
    let h = 0;
    let dpr = 1;
    let mask = null;
    let rowH = 34;
    let dayW = 90;
    let rows = 0;
    let top = 0;
    let today = 0;
    let shift = 0; // how far the timeline has rolled, in px
    let bars = [];
    let miles = [];
    let last = performance.now();
    let raf = 0;
    let visible = false;
    let ids = 0;

    const inMask = (x, y, pad) => mask && x > mask.l - pad && x < mask.r + pad && y > mask.t - pad && y < mask.b + pad;
    const rowY = (r) => top + r * rowH;

    function addBar(row, x, len, after) {
      const b = {
        id: ids++, row, x, len, grow: still ? 1 : 0,
        rgb: COLORS[Math.floor(Math.random() * COLORS.length)],
        name: NAMES[Math.floor(Math.random() * NAMES.length)],
        who: WHO[Math.floor(Math.random() * WHO.length)],
        after, lift: 0,
      };
      bars.push(b);
      return b;
    }

    function build() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const hr = host.getBoundingClientRect();
      mask = null;
      if (copy) {
        const r = copy.getBoundingClientRect();
        mask = { l: r.left - hr.left, r: r.right - hr.left, t: r.top - hr.top, b: r.bottom - hr.top };
      }
      rowH = w < 576 ? 30 : 36;
      dayW = w < 576 ? 64 : 92;
      top = 64;
      rows = Math.max(4, Math.floor((h - top - 20) / rowH));
      today = w * (w > 992 ? 0.47 : 0.4);
      shift = 0;
      bars = [];
      miles = [];
      // fill the timeline: each row a chain of tasks, some linked to the row above
      for (let r = 0; r < rows; r++) {
        let x = -Math.random() * dayW * 2;
        let prev = null;
        while (x < w + dayW) {
          const len = dayW * (0.8 + Math.random() * 2.4);
          const b = addBar(r, x, len, prev && Math.random() < 0.6 ? prev : null);
          b.grow = 1;
          prev = b;
          x += len + dayW * (0.3 + Math.random() * 1.2);
        }
      }
      for (let i = 0; i < 4; i++) miles.push({ x: Math.random() * w, row: Math.floor(Math.random() * rows), label: ['SIGN-OFF', 'HANDOFF', 'RELEASE', 'REVIEW'][i] });
    }

    // a cut-corner bar, like the product's
    function barPath(x, y, bw, bh) {
      const c = Math.min(5, bw / 2);
      ctx.beginPath();
      ctx.moveTo(x + c, y);
      ctx.lineTo(x + bw - c, y);
      ctx.lineTo(x + bw, y + c);
      ctx.lineTo(x + bw, y + bh - c);
      ctx.lineTo(x + bw - c, y + bh);
      ctx.lineTo(x + c, y + bh);
      ctx.lineTo(x, y + bh - c);
      ctx.lineTo(x, y + c);
      ctx.closePath();
    }

    function frame(now) {
      raf = visible && !still ? requestAnimationFrame(frame) : 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const speed = still ? 0 : 14; // px a second
      const dx = speed * dt;
      shift += dx;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // day columns and their labels, rolling with the work
      const off = shift % dayW;
      const first = Math.floor(shift / dayW);
      ctx.font = '10px ' + mono;
      ctx.textBaseline = 'middle';
      for (let i = -1; i * dayW - off < w + dayW; i++) {
        const x = i * dayW - off;
        const d = first + i;
        const weekend = ((d % 7) + 7) % 7 >= 5;
        if (weekend) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.018)';
          ctx.fillRect(x, top - 14, dayW, rows * rowH + 14);
        }
        ctx.beginPath();
        ctx.moveTo(x, top - 14);
        ctx.lineTo(x, top + rows * rowH);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
        ctx.lineWidth = 1;
        ctx.stroke();
        if (!inMask(x + 8, top - 26, 6)) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
          ctx.fillText(DAYS[((d % 7) + 7) % 7] + ' ' + String(((d % 30) + 30) % 30 + 1).padStart(2, '0'), x + 8, top - 26);
        }
      }

      // the row under the pointer
      let hot = null;
      const hotRow = me.active ? Math.floor((me.y - top) / rowH) : -1;
      if (hotRow >= 0 && hotRow < rows) {
        ctx.fillStyle = 'rgba(155, 108, 255, 0.05)';
        ctx.fillRect(0, rowY(hotRow), w, rowH);
      }

      // bars roll left; past the left edge they go, new ones come in on the right
      bars.forEach((b) => {
        b.x -= dx;
        b.grow = Math.min(1, b.grow + dt * 1.4);
      });
      bars = bars.filter((b) => b.x + b.len > -40);
      for (let r = 0; r < rows; r++) {
        const inRow = bars.filter((b) => b.row === r);
        const end = inRow.reduce((m, b) => Math.max(m, b.x + b.len), -Infinity);
        if (end < w + dayW * 0.2) {
          const prev = inRow.find((b) => b.x + b.len === end);
          // the new task may depend on one in the row above
          const above = bars.filter((b) => b.row === r - 1 && b.x + b.len < w + dayW && b.x + b.len > w - dayW * 2);
          const dep = above.length && Math.random() < 0.5 ? above[above.length - 1] : prev && Math.random() < 0.5 ? prev : null;
          const start = Math.max(end + dayW * (0.3 + Math.random() * 0.9), dep ? dep.x + dep.len + 12 : 0);
          addBar(r, start, dayW * (0.8 + Math.random() * 2.4), dep);
        }
      }
      miles.forEach((m) => {
        m.x -= dx;
        if (m.x < -20) {
          m.x = w + Math.random() * dayW * 4;
          m.row = Math.floor(Math.random() * rows);
        }
      });

      // dependencies: an elbow from the end of one to the start of the next
      bars.forEach((b) => {
        if (!b.after || !bars.includes(b.after)) return;
        const a = b.after;
        const x1 = a.x + a.len;
        const y1 = rowY(a.row) + rowH / 2;
        const x2 = b.x;
        const y2 = rowY(b.row) + rowH / 2;
        if (inMask(x1, y1, 30) || inMask(x2, y2, 30)) return;
        const mx = Math.max(x1 + 8, Math.min(x2 - 8, x1 + 10));
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(mx, y1);
        ctx.lineTo(mx, y2);
        ctx.lineTo(x2 - 3, y2);
        ctx.strokeStyle = 'rgba(255, 255, 255, ' + (0.16 * b.grow).toFixed(3) + ')';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x2 - 5, y2 - 3);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x2 - 5, y2 + 3);
        ctx.stroke();
      });

      bars.forEach((b) => {
        const y = rowY(b.row) + 6;
        const bh = rowH - 12;
        const bw = b.len * b.grow;
        const under = me.active && b.row === hotRow && me.x > b.x && me.x < b.x + bw;
        if (under) hot = b;
        b.lift += ((under ? 1 : 0) - b.lift) * 0.2;
        if (b.x > w || b.x + bw < 0) return;
        // anything that touches the copy stays a faint outline, without its label
        const faint = mask && b.x < mask.r + 24 && b.x + bw > mask.l - 24 && y + bh > mask.t - 10 && y < mask.b + 10 ? 0.22 : 1;
        // progress: everything left of today is done, the bar on it is part done
        const p = Math.max(0, Math.min(1, (today - b.x) / b.len));
        const done = p >= 1;
        const rgb = done ? OK : b.rgb;
        const ly = y - b.lift * 3;
        barPath(b.x, ly, bw, bh);
        ctx.fillStyle = 'rgba(' + rgb + ', ' + ((0.1 + b.lift * 0.12) * faint).toFixed(3) + ')';
        ctx.fill();
        ctx.strokeStyle = 'rgba(' + rgb + ', ' + ((0.38 + b.lift * 0.5) * faint).toFixed(3) + ')';
        ctx.lineWidth = 1;
        ctx.stroke();
        if (p > 0 && !done) {
          ctx.save();
          barPath(b.x, ly, bw, bh);
          ctx.clip();
          ctx.fillStyle = 'rgba(' + rgb + ', ' + (0.35 * faint).toFixed(3) + ')';
          ctx.fillRect(b.x, ly, b.len * p, bh);
          ctx.restore();
        }
        if (bw > 70 && faint === 1) {
          // the owner and the task, and its progress or a tick
          ctx.beginPath();
          ctx.arc(b.x + 13, ly + bh / 2, 7, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(' + rgb + ', 0.85)';
          ctx.fill();
          ctx.font = '7px ' + mono;
          ctx.fillStyle = '#0a0b1c';
          ctx.textAlign = 'center';
          ctx.fillText(b.who, b.x + 13, ly + bh / 2 + 0.5);
          ctx.textAlign = 'left';
          ctx.font = '10px ' + mono;
          ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.6 + b.lift * 0.4).toFixed(3) + ')';
          const label = done ? '✓ ' + b.name : b.name + (p > 0 ? ' ' + Math.round(p * 100) + '%' : '');
          const max = bw - 32;
          let s = label;
          while (s.length > 3 && ctx.measureText(s).width > max) s = s.slice(0, -2);
          if (s !== label) s = s.slice(0, -1) + '…';
          ctx.fillText(s, b.x + 25, ly + bh / 2 + 0.5);
        }
      });

      // milestones
      miles.forEach((m) => {
        const y = rowY(m.row) + rowH / 2;
        if (inMask(m.x, y, 40)) return;
        ctx.save();
        ctx.translate(m.x, y);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = m.x < today ? 'rgba(' + OK + ', 0.9)' : 'rgba(255, 214, 10, 0.9)';
        ctx.fillRect(-5, -5, 10, 10);
        ctx.restore();
        ctx.font = '9px ' + mono;
        ctx.fillStyle = 'rgba(255, 214, 10, 0.6)';
        ctx.fillText(m.label, m.x + 10, y - 10);
      });

      // today
      if (!inMask(today, top, 0) || !inMask(today, top + rows * rowH, 0)) {
        ctx.beginPath();
        ctx.moveTo(today, top - 14);
        ctx.lineTo(today, top + rows * rowH);
        ctx.strokeStyle = 'rgba(155, 108, 255, 0.55)';
        ctx.setLineDash([3, 4]);
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.setLineDash([]);
        if (!inMask(today, top - 26, 20)) {
          ctx.fillStyle = 'rgba(155, 108, 255, 0.95)';
          ctx.fillRect(today - 26, top - 34, 52, 16);
          ctx.fillStyle = '#0a0b1c';
          ctx.font = '9px ' + mono;
          ctx.textAlign = 'center';
          ctx.fillText('TODAY', today, top - 26);
          ctx.textAlign = 'left';
        }
      }

      // the bar under the pointer, named
      if (hot) {
        const tx = Math.min(w - 170, me.x + 14);
        const ty = rowY(hot.row) - 30;
        const p = Math.max(0, Math.min(1, (today - hot.x) / hot.len));
        ctx.fillStyle = 'rgba(8, 10, 30, 0.92)';
        ctx.fillRect(tx, ty, 156, 24);
        ctx.strokeStyle = 'rgba(' + hot.rgb + ', 0.7)';
        ctx.strokeRect(tx + 0.5, ty + 0.5, 155, 23);
        ctx.font = '10px ' + mono;
        ctx.fillStyle = '#fff';
        ctx.fillText(hot.name + ' · ' + hot.who + ' · ' + Math.round(p * 100) + '%', tx + 8, ty + 12);
      }
    }

    const start = () => {
      last = performance.now();
      if (!raf) raf = requestAnimationFrame(frame);
    };

    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      me.x = e.clientX - r.left;
      me.y = e.clientY - r.top;
      me.active = !wkHit(e, 'a, button, [data-pf-zoom], .pf-hero-copy');
    });
    host.addEventListener('pointerleave', () => (me.active = false));
    host.addEventListener('pointerdown', (e) => {
      if (still || wkHit(e, 'a, button, [data-pf-zoom], .pf-hero-copy')) return;
      const r = host.getBoundingClientRect();
      const row = Math.floor((e.clientY - r.top - top) / rowH);
      if (row < 0 || row >= rows) return;
      const x = e.clientX - r.left;
      // the new task starts where you clicked; anything there makes way
      bars.forEach((b) => {
        if (b.row === row && b.x + b.len > x && b.x < x + dayW * 1.5) b.x += dayW * 1.6;
      });
      addBar(row, x, dayW * 1.4, null);
    });

    build();
    if (still) frame(performance.now());
    let resizeRaf = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        build();
        if (still) frame(performance.now());
      });
    }).observe(host);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    }).observe(host);
  }

  function initShield(canvas) {
    const ctx = canvas.getContext('2d');
    const host = canvas.parentElement;
    const copy = $('.pf-hero-copy', host);
    const core = $('[data-pf-stack]', host);
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    const SHIELD = '255, 210, 63';
    const OK = '20, 199, 138';
    // [level, rgb, share]
    const LEVEL = [
      ['CRITICAL', '255, 84, 104', 0.18],
      ['HIGH', '255, 157, 28', 0.3],
      ['MEDIUM', '255, 214, 10', 0.3],
      ['LOW', '111, 160, 255', 0.22],
    ];
    const KIND = ['PHISHING', 'DDOS', 'SQLI', 'MALWARE', 'BRUTE FORCE', 'RANSOMWARE', 'XSS', 'C2 BEACON', 'PORT SCAN'];
    const TEAM = ['SOC', 'NETWORK', 'APPSEC', 'CLOUD', 'IAM'];
    const still = !motionOK();
    const me = { x: 0, y: 0, active: false };
    let w = 0;
    let h = 0;
    let dpr = 1;
    let mask = null;
    let cx = 0;
    let cy = 0;
    let rx = 300;
    let ry = 200;
    let cells = [];
    let threats = [];
    let findings = [];
    let teams = [];
    let nextThreat = 0;
    let seq = 1043;
    let last = performance.now();
    let raf = 0;
    let visible = false;

    const inMask = (x, y, pad) => mask && x > mask.l - pad && x < mask.r + pad && y > mask.t - pad && y < mask.b + pad;
    const pickLevel = () => {
      let r = Math.random();
      for (const l of LEVEL) if ((r -= l[2]) <= 0) return l;
      return LEVEL[0];
    };
    // the point on the shield's ellipse at angle a
    const onShield = (a) => [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];

    function build() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const hr = host.getBoundingClientRect();
      mask = null;
      if (copy) {
        const r = copy.getBoundingClientRect();
        mask = { l: r.left - hr.left, r: r.right - hr.left, t: r.top - hr.top, b: r.bottom - hr.top };
      }
      if (core && core.offsetWidth) {
        const r = core.getBoundingClientRect();
        cx = r.left - hr.left + r.width / 2;
        cy = r.top - hr.top + r.height / 2;
        rx = r.width * 0.68;
        ry = r.height * 0.78;
      } else {
        cx = w * 0.5;
        cy = h * 0.6;
        rx = w * 0.42;
        ry = h * 0.3;
      }
      // cells along the ellipse, two rows deep, sized to the ring
      cells = [];
      const R = w < 576 ? 9 : 13;
      [0, 1].forEach((row) => {
        const k = 1 + row * 0.07;
        const n = Math.round((Math.PI * (rx + ry) * k) / (R * 1.75));
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + (row ? Math.PI / n : 0);
          cells.push({ a, x: cx + Math.cos(a) * rx * k, y: cy + Math.sin(a) * ry * k, r: R, glow: 0, rgb: SHIELD, scan: 0 });
        }
      });
      threats = [];
      findings = [];
      teams = [];
    }

    function launch(now) {
      const L = pickLevel();
      // from a point on an edge, aimed at a point on the shield
      const side = Math.floor(Math.random() * 4);
      const x = side === 0 ? -20 : side === 1 ? w + 20 : Math.random() * w;
      const y = side === 2 ? -20 : side === 3 ? h + 20 : Math.random() * h;
      const a = Math.atan2(y - cy, x - cx) + (Math.random() - 0.5) * 0.5;
      const [tx, ty] = onShield(a);
      const through = Math.random() < (L[0] === 'CRITICAL' ? 0.22 : 0.12);
      threats.push({ x, y, sx: x, sy: y, tx, ty, a, k: 0, v: 0.22 + Math.random() * 0.18, L, kind: KIND[Math.floor(Math.random() * KIND.length)], through, t0: now });
    }

    function hit(t, now) {
      // the nearest cell flares
      let best = null;
      let d = Infinity;
      cells.forEach((c) => {
        const dd = Math.hypot(c.x - t.tx, c.y - t.ty);
        if (dd < d) {
          d = dd;
          best = c;
        }
      });
      if (best) {
        best.glow = 1;
        best.rgb = t.through ? t.L[1] : SHIELD;
      }
      if (t.through) {
        // inside: a finding where it landed, pulled a little toward the centre
        const fx = t.tx + (cx - t.tx) * (0.18 + Math.random() * 0.2);
        const fy = t.ty + (cy - t.ty) * (0.18 + Math.random() * 0.2);
        findings.push({ x: fx, y: fy, L: t.L, id: 'F-' + seq++, born: now, team: null, done: 0 });
      }
    }

    function dispatch(f, now) {
      if (!f || f.team) return;
      // a team comes in from the closest edge of the shield
      const a = Math.atan2(f.y - cy, f.x - cx);
      const [sx, sy] = onShield(a + Math.PI * 0.15);
      f.team = { x: sx, y: sy, sx, sy, k: 0, name: TEAM[Math.floor(Math.random() * TEAM.length)], t0: now };
    }

    function frame(now) {
      raf = visible && !still ? requestAnimationFrame(frame) : 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      if (!still && now > nextThreat) {
        nextThreat = now + 350 + Math.random() * 650;
        if (threats.length < 16) launch(now);
      }

      // the shield
      cells.forEach((c) => {
        c.glow = Math.max(0, c.glow - dt * 0.9);
        const near = me.active ? Math.max(0, 1 - Math.hypot(c.x - me.x, c.y - me.y) / 120) : 0;
        c.scan += (near - c.scan) * 0.2;
        if (inMask(c.x, c.y, 10)) return;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = Math.PI / 6 + (i * Math.PI) / 3;
          ctx[i ? 'lineTo' : 'moveTo'](c.x + Math.cos(a) * c.r * 0.86, c.y + Math.sin(a) * c.r * 0.86);
        }
        ctx.closePath();
        const g = Math.max(c.glow, c.scan * 0.7);
        if (g > 0.02) {
          ctx.fillStyle = 'rgba(' + (c.glow > c.scan ? c.rgb : SHIELD) + ', ' + (g * 0.35).toFixed(3) + ')';
          ctx.fill();
        }
        ctx.strokeStyle = 'rgba(' + (c.glow > 0.05 ? c.rgb : SHIELD) + ', ' + (0.12 + g * 0.7).toFixed(3) + ')';
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      // threats on their way in
      ctx.font = '9px ' + mono;
      ctx.textBaseline = 'middle';
      threats.forEach((t) => {
        t.k = Math.min(1, t.k + dt * t.v);
        const e = t.k;
        // a slight curve in
        const mx = (t.sx + t.tx) / 2 + Math.sin(t.a * 3) * 40;
        const my = (t.sy + t.ty) / 2 + Math.cos(t.a * 3) * 40;
        const u = 1 - e;
        t.x = u * u * t.sx + 2 * u * e * mx + e * e * t.tx;
        t.y = u * u * t.sy + 2 * u * e * my + e * e * t.ty;
        const back = Math.max(0, e - 0.08); // the tail
        const ub = 1 - back;
        const qx = ub * ub * t.sx + 2 * ub * back * mx + back * back * t.tx;
        const qy = ub * ub * t.sy + 2 * ub * back * my + back * back * t.ty;
        if (inMask(t.x, t.y, 8)) return;
        const grad = ctx.createLinearGradient(qx, qy, t.x, t.y);
        grad.addColorStop(0, 'rgba(' + t.L[1] + ', 0)');
        grad.addColorStop(1, 'rgba(' + t.L[1] + ', 0.8)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(qx, qy);
        ctx.lineTo(t.x, t.y);
        ctx.stroke();
        ctx.fillStyle = 'rgba(' + t.L[1] + ', 1)';
        ctx.beginPath();
        ctx.arc(t.x, t.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
        if (e < 0.75) {
          ctx.fillStyle = 'rgba(' + t.L[1] + ', ' + (0.75 - e * 0.6).toFixed(3) + ')';
          ctx.fillText(t.kind, t.x + 7, t.y - 7);
        }
      });
      threats.forEach((t) => t.k >= 1 && hit(t, now));
      threats = threats.filter((t) => t.k < 1);

      // findings inside, and the teams sent to them
      findings.forEach((f) => {
        if (!f.team && now - f.born > 1600 && !still) dispatch(f, now);
        if (f.team && f.team.k < 1) {
          f.team.k = Math.min(1, f.team.k + dt * 0.5);
          const e = f.team.k;
          f.team.x = f.team.sx + (f.x - f.team.sx) * e;
          f.team.y = f.team.sy + (f.y - f.team.sy) * e;
          if (e >= 1) f.done = 0.001;
        }
        if (f.done) f.done += dt * 0.45;
        const a = f.done ? Math.max(0, 1 - Math.max(0, f.done - 0.6)) : 1;
        if (inMask(f.x, f.y, 14) || a <= 0) return;
        const rgb = f.done ? OK : f.L[1];
        const pulse = 1 + Math.sin(now / 220) * 0.15;
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(Math.PI / 4);
        ctx.strokeStyle = 'rgba(' + rgb + ', ' + a.toFixed(3) + ')';
        ctx.lineWidth = 1.5;
        const s = f.done ? 5 : 5 * pulse;
        ctx.strokeRect(-s, -s, s * 2, s * 2);
        ctx.fillStyle = 'rgba(' + rgb + ', ' + (a * 0.3).toFixed(3) + ')';
        ctx.fillRect(-s, -s, s * 2, s * 2);
        ctx.restore();
        ctx.fillStyle = 'rgba(' + rgb + ', ' + (a * 0.9).toFixed(3) + ')';
        ctx.fillText(f.done ? f.id + ' CLOSED · ' + ((now - f.born) / 2400).toFixed(1) + 'D' : f.id + ' · ' + f.L[0], f.x + 11, f.y - 9);
        if (f.team && !f.done) {
          // the team: a green dot with a line back to where it came in
          ctx.beginPath();
          ctx.moveTo(f.team.sx, f.team.sy);
          ctx.lineTo(f.team.x, f.team.y);
          ctx.strokeStyle = 'rgba(' + OK + ', 0.35)';
          ctx.setLineDash([3, 4]);
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = 'rgba(' + OK + ', 1)';
          ctx.beginPath();
          ctx.arc(f.team.x, f.team.y, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillText(f.team.name, f.team.x + 6, f.team.y + 9);
        }
      });
      findings = findings.filter((f) => !(f.done > 1.6));
    }

    const start = () => {
      last = performance.now();
      if (!raf) raf = requestAnimationFrame(frame);
    };

    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      me.x = e.clientX - r.left;
      me.y = e.clientY - r.top;
      me.active = !wkHit(e, 'a, button, [data-pf-zoom], .pf-hero-copy');
    });
    host.addEventListener('pointerleave', () => (me.active = false));
    host.addEventListener('pointerdown', (e) => {
      if (still || wkHit(e, 'a, button, [data-pf-zoom], .pf-hero-copy')) return;
      const r = host.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const open = findings.filter((f) => !f.team).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
      if (open.length) dispatch(open[0], performance.now());
      else {
        // nothing open: a threat comes in where you clicked, and is stopped
        launch(performance.now());
        const t = threats[threats.length - 1];
        t.sx = x;
        t.sy = y;
        t.k = 0.3;
      }
    });

    build();
    if (still) frame(performance.now());
    let resizeRaf = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        build();
        if (still) frame(performance.now());
      });
    }).observe(host);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    }).observe(host);
  }

  function initHeat(canvas) {
    const ctx = canvas.getContext('2d');
    const host = canvas.parentElement;
    const copy = $('.pf-hero-copy', host);
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    const AMBER = '255, 176, 32';
    const SKY = '56, 182, 255';
    const RED = '255, 59, 78';
    const RAMP = [[56, 182, 255], [255, 214, 10], [255, 140, 40], [255, 59, 78]];
    const still = !motionOK();
    const me = { x: 0, y: 0, active: false };
    let w = 0;
    let h = 0;
    let dpr = 1;
    let mask = null;
    let tw = 40;
    let th = 20;
    let N = 24;
    let ox = 0;
    let oy = 0;
    let heat = [];
    let blocks = [];
    let gates = [];
    let spots = [];
    let people = [];
    let cars = [];
    let alarms = [];
    let nextIn = 0;
    let last = performance.now();
    let raf = 0;
    let visible = false;

    const inMask = (x, y, pad) => mask && x > mask.l - pad && x < mask.r + pad && y > mask.t - pad && y < mask.b + pad;
    const iso = (i, j) => [ox + ((i - j) * tw) / 2, oy + ((i + j) * th) / 2];
    const ramp = (v) => {
      const t = Math.min(0.999, v) * (RAMP.length - 1);
      const a = Math.floor(t);
      const f = t - a;
      return RAMP[a].map((c, k) => Math.round(c + (RAMP[a + 1][k] - c) * f)).join(', ');
    };
    const free = (i, j) => i >= 0 && j >= 0 && i < N && j < N && !blocks.some((b) => i >= b.i && i < b.i + b.n && j >= b.j && j < b.j + b.m);

    function build() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const hr = host.getBoundingClientRect();
      mask = null;
      if (copy) {
        const r = copy.getBoundingClientRect();
        mask = { l: r.left - hr.left, r: r.right - hr.left, t: r.top - hr.top, b: r.bottom - hr.top };
      }
      // a floor wide enough to run under the whole hero
      tw = Math.max(30, Math.min(48, w / 30));
      th = tw / 2;
      N = Math.ceil((w + h * 2) / tw) + 2;
      N = Math.min(N, 64);
      ox = w * (w > 992 ? 0.45 : 0.5);
      oy = h * 0.5 - (N * th) / 2;
      heat = Array.from({ length: N }, () => new Float32Array(N));
      // buildings and the restricted block, placed around the middle of the floor
      const c = Math.floor(N / 2);
      // in the open bands: above the screens, below them and between them and the copy
      blocks = [
        { i: c - 15, j: c - 13, n: 3, m: 3, hgt: 3.2 },
        { i: c - 9, j: c - 17, n: 3, m: 3, hgt: 2, restricted: true },
        { i: c - 18, j: c - 9, n: 2, m: 3, hgt: 1.2 },
        { i: c + 13, j: c + 15, n: 3, m: 2, hgt: 1.6 },
        { i: c + 17, j: c + 11, n: 2, m: 2, hgt: 0.9 },
        { i: c - 2, j: c + 6, n: 3, m: 2, hgt: 1.2 },
      ].filter((b) => b.i > 0 && b.j > 0 && b.i + b.n < N && b.j + b.m < N);
      gates = [[c - 19, c - 4], [c - 3, c - 20], [c + 11, c + 19]].filter(([i, j]) => i > 0 && j > 0 && i < N && j < N).map(([i, j], k) => ({ i, j, name: 'GATE ' + (k + 1) }));
      spots = blocks.map((b) => [b.i + Math.floor(b.n / 2), b.j + b.m]);
      people = [];
      cars = [];
      alarms = [];
      // the floor starts warm where people gather
      for (let i = 0; i < 260; i++) {
        const s = spots[i % spots.length] || [c, c];
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * 5;
        const ii = Math.round(s[0] + Math.cos(a) * r);
        const jj = Math.round(s[1] + Math.sin(a) * r);
        if (free(ii, jj)) heat[ii][jj] = Math.min(1, heat[ii][jj] + 0.18 + Math.random() * 0.2);
      }
      for (let i = 0; i < 14; i++) spawn(true);
    }

    function spawn(inside) {
      if (!gates.length || !spots.length) return; // a card in a hidden tab measures 0 wide: nothing to walk to yet
      const g = gates[Math.floor(Math.random() * gates.length)];
      const goal = spots[Math.floor(Math.random() * spots.length)] || [N / 2, N / 2];
      const p = { i: g.i, j: g.j, ti: g.i, tj: g.j, k: 1, steps: 14 + Math.floor(Math.random() * 22), vip: Math.random() < 0.08, goal };
      if (inside) {
        const ii = goal[0] + Math.floor((Math.random() - 0.5) * 6);
        const jj = goal[1] + Math.floor((Math.random() - 0.5) * 6);
        if (free(ii, jj)) {
          p.i = p.ti = ii;
          p.j = p.tj = jj;
        }
      }
      people.push(p);
    }

    // a step to a neighbouring free tile, drawn toward the middle and now and then toward the restricted block
    function next(p) {
      const r = blocks.find((b) => b.restricted);
      const pull = r && Math.random() < 0.05 ? [r.i + 1, r.j + r.m] : p.goal;
      const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]]
        .map(([a, b]) => [p.i + a, p.j + b])
        .filter(([a, b]) => free(a, b));
      if (!opts.length) return;
      opts.sort((A, B) => Math.hypot(A[0] - pull[0], A[1] - pull[1]) - Math.hypot(B[0] - pull[0], B[1] - pull[1]));
      const pickIt = Math.random() < 0.55 ? opts[0] : opts[Math.floor(Math.random() * opts.length)];
      p.ti = pickIt[0];
      p.tj = pickIt[1];
      p.k = 0;
    }

    function alarm(x, y, label) {
      if (alarms.some((a) => a.t < 2.4 && Math.hypot(a.x - x, a.y - y) < 60)) return;
      alarms.push({ x, y, t: 0, label });
      if (alarms.length > 4) alarms.shift();
    }

    function box(b, now) {
      const [x0, y0] = iso(b.i, b.j);
      const [x1, y1] = iso(b.i + b.n, b.j);
      const [x2, y2] = iso(b.i + b.n, b.j + b.m);
      const [x3, y3] = iso(b.i, b.j + b.m);
      const H = b.hgt * th * 2;
      const faint = inMask((x0 + x2) / 2, (y0 + y2) / 2 - H / 2, 30) ? 0.25 : 1;
      const rgb = b.restricted ? RED : SKY;
      const hot = b.restricted && b.alert > 0 ? 0.5 + Math.sin(now / 140) * 0.5 : 0;
      // two walls and the roof
      ctx.beginPath();
      ctx.moveTo(x3, y3);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x2, y2 - H);
      ctx.lineTo(x3, y3 - H);
      ctx.closePath();
      ctx.fillStyle = 'rgba(' + rgb + ', ' + ((0.08 + hot * 0.15) * faint).toFixed(3) + ')';
      ctx.fill();
      ctx.strokeStyle = 'rgba(' + rgb + ', ' + ((0.4 + hot * 0.5) * faint).toFixed(3) + ')';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x2, y2 - H);
      ctx.lineTo(x1, y1 - H);
      ctx.closePath();
      ctx.fillStyle = 'rgba(' + rgb + ', ' + ((0.13 + hot * 0.15) * faint).toFixed(3) + ')';
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x0, y0 - H);
      ctx.lineTo(x1, y1 - H);
      ctx.lineTo(x2, y2 - H);
      ctx.lineTo(x3, y3 - H);
      ctx.closePath();
      ctx.fillStyle = 'rgba(' + rgb + ', ' + ((0.18 + hot * 0.2) * faint).toFixed(3) + ')';
      ctx.fill();
      ctx.stroke();
      // windows: a few lit rows on the tall ones
      if (!b.restricted && b.hgt > 1.5 && faint === 1) {
        for (let f = 1; f < b.hgt * 2; f++) {
          const y = (k) => k - (H * f) / (b.hgt * 2);
          ctx.beginPath();
          ctx.moveTo(x3, y(y3));
          ctx.lineTo(x2, y(y2));
          ctx.lineTo(x1, y(y1));
          ctx.strokeStyle = 'rgba(' + SKY + ', 0.16)';
          ctx.stroke();
        }
      }
      if (b.restricted && faint === 1) {
        ctx.font = '9px ' + mono;
        ctx.fillStyle = 'rgba(' + RED + ', ' + (0.7 + hot * 0.3).toFixed(3) + ')';
        ctx.fillText('RESTRICTED', x0 - 30, y0 - H - 8);
      }
    }

    function frame(now) {
      raf = visible && !still ? requestAnimationFrame(frame) : 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // the tile under the pointer
      let hi = -1;
      let hj = -1;
      if (me.active) {
        const a = (me.x - ox) / (tw / 2);
        const b = (me.y - oy) / (th / 2);
        hi = Math.floor((a + b) / 2);
        hj = Math.floor((b - a) / 2);
      }

      // the floor: every tile, coloured by its heat
      for (let i = 0; i < N; i++) {
        for (let j = 0; j < N; j++) {
          const [x, y] = iso(i, j);
          if (x < -tw || x > w + tw || y < -th || y > h + th) continue;
          const v = heat[i][j];
          heat[i][j] = v * (still ? 1 : 0.9992);
          const masked = inMask(x, y + th / 2, 8);
          const under = i === hi && j === hj;
          if (v < 0.04 && !under) {
            if ((i + j) % 2 === 0 && !masked) {
              ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
              ctx.fillRect(x - 0.6, y + th / 2 - 0.6, 1.2, 1.2);
            }
            continue;
          }
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + tw / 2, y + th / 2);
          ctx.lineTo(x, y + th);
          ctx.lineTo(x - tw / 2, y + th / 2);
          ctx.closePath();
          const a = (masked ? 0.18 : 0.55) * Math.min(1, v * 1.4);
          if (v >= 0.04) {
            ctx.fillStyle = 'rgba(' + ramp(v) + ', ' + a.toFixed(3) + ')';
            ctx.fill();
          }
          if (under) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
            ctx.lineWidth = 1.2;
            ctx.stroke();
          }
        }
      }

      // gates: a glowing arch on the floor's edge, with its name
      gates.forEach((g) => {
        const [x, y] = iso(g.i, g.j);
        if (inMask(x, y, 20)) return;
        ctx.beginPath();
        ctx.ellipse(x, y + th / 2, tw * 0.6, th * 0.6, 0, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(' + AMBER + ', 0.85)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.font = '9px ' + mono;
        ctx.fillStyle = 'rgba(' + AMBER + ', 0.8)';
        ctx.fillText(g.name, x + tw * 0.7, y + th);
      });

      // people walk the floor tile by tile
      if (!still && now > nextIn) {
        nextIn = now + 500 + Math.random() * 900;
        if (people.length < Math.min(40, w / 30)) spawn(false);
      }
      const restricted = blocks.find((b) => b.restricted);
      if (restricted) restricted.alert = Math.max(0, (restricted.alert || 0) - dt);
      // buildings and people drawn back to front
      const items = [];
      blocks.forEach((b) => items.push({ d: b.i + b.n + b.j + b.m - 0.5, draw: () => box(b, now) }));
      people.forEach((p) => {
        if (!still) {
          p.k = Math.min(1, p.k + dt * 1.6);
          if (p.k >= 1) {
            if (p.ti !== p.i || p.tj !== p.j) {
              p.i = p.ti;
              p.j = p.tj;
              heat[p.i][p.j] = Math.min(1, heat[p.i][p.j] + 0.08);
              p.steps -= 1;
              // too close to the restricted block
              const d = !restricted ? 9 : Math.max(restricted.i - p.i, p.i - (restricted.i + restricted.n - 1), restricted.j - p.j, p.j - (restricted.j + restricted.m - 1));
              if (d <= 1 && !p.flagged) {
                p.flagged = true;
                restricted.alert = 3;
                const [ax, ay] = iso(p.i, p.j);
                alarm(ax, ay, 'UNAUTHORISED APPROACH');
              }
            }
            if (p.steps <= 0) p.gone = true;
            else next(p);
          }
        }
        const e = p.k;
        const [x0, y0] = iso(p.i, p.j);
        const [x1, y1] = iso(p.ti, p.tj);
        const x = x0 + (x1 - x0) * e;
        const y = y0 + (y1 - y0) * e + th / 2;
        items.push({
          d: p.i + p.j + 1,
          draw: () => {
            if (inMask(x, y, 6)) return;
            const rgb = p.flagged ? RED : p.vip ? '255, 214, 10' : AMBER;
            // a small figure: a head over a body
            ctx.fillStyle = 'rgba(' + rgb + ', 0.95)';
            ctx.fillRect(x - 1.5, y - 9, 3, 6);
            ctx.beginPath();
            ctx.arc(x, y - 11, 2.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(' + rgb + ', 0.25)';
            ctx.beginPath();
            ctx.ellipse(x, y - 1, 4, 2, 0, 0, Math.PI * 2);
            ctx.fill();
          },
        });
      });
      people = people.filter((p) => !p.gone);
      items.sort((a, b) => a.d - b.d).forEach((it) => it.draw());

      // alarms: rings on the floor and a label
      alarms.forEach((a) => {
        a.t += dt;
        if (a.t > 3.2 || inMask(a.x, a.y, 20)) return;
        for (let k = 0; k < 2; k++) {
          const t = ((a.t * 0.8 + k / 2) % 1);
          ctx.beginPath();
          ctx.ellipse(a.x, a.y + th / 2, 8 + t * 46, (8 + t * 46) / 2, 0, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(' + RED + ', ' + ((1 - t) * 0.8).toFixed(3) + ')';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        ctx.font = '10px ' + mono;
        ctx.fillStyle = 'rgba(' + RED + ', ' + Math.min(1, 3.2 - a.t).toFixed(3) + ')';
        ctx.fillText(a.label, a.x + 14, a.y - 16);
      });
      alarms = alarms.filter((a) => a.t <= 3.2);

      // the tile under the pointer, read out
      if (hi >= 0 && hj >= 0 && hi < N && hj < N) {
        const [x, y] = iso(hi, hj);
        const near = people.filter((p) => Math.abs(p.i - hi) + Math.abs(p.j - hj) <= 3).length;
        ctx.font = '10px ' + mono;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.fillText('ZONE ' + String.fromCharCode(65 + (hi % 26)) + (hj + 1) + ' · ' + near + ' NEARBY · ' + Math.round(heat[hi][hj] * 100) + '%', x + tw * 0.6, y - 4);
      }
    }

    const start = () => {
      last = performance.now();
      if (!raf) raf = requestAnimationFrame(frame);
    };

    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      me.x = e.clientX - r.left;
      me.y = e.clientY - r.top;
      me.active = !wkHit(e, 'a, button, [data-pf-zoom], .pf-hero-copy');
    });
    host.addEventListener('pointerleave', () => (me.active = false));
    host.addEventListener('pointerdown', (e) => {
      if (still || wkHit(e, 'a, button, [data-pf-zoom], .pf-hero-copy')) return;
      const r = host.getBoundingClientRect();
      alarm(e.clientX - r.left, e.clientY - r.top - th / 2, 'ALERT RAISED · GUARD SENT');
    });

    build();
    if (still) frame(performance.now());
    let resizeRaf = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        build();
        if (still) frame(performance.now());
      });
    }).observe(host);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    }).observe(host);
  }

  function initSketch(canvas) {
    const ctx = canvas.getContext('2d');
    const host = canvas.parentElement;
    const copy = $('.pf-hero-copy', host);
    const core = $('[data-pf-stack]', host);
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    const accent = getComputedStyle(canvas.parentElement).getPropertyValue('--pf-accent-rgb').trim() || '224, 169, 109';
    const TEAL = '62, 143, 176';
    const still = !motionOK();
    const me = { x: 0, y: 0, active: false };
    // each piece: strokes in a unit box (x right, y down, 0..1), its name and price
    const PIECES = [
      ['STUDY CHAIR', 99, [[[0.3, 0.05], [0.3, 0.55], [0.75, 0.55], [0.75, 1]], [[0.3, 0.55], [0.3, 1]], [[0.3, 0.05], [0.68, 0.05], [0.68, 0.55]], [[0.38, 0.15], [0.6, 0.15]]]],
      ['ARMCHAIR', 149, [[[0.12, 0.35], [0.12, 0.82], [0.88, 0.82], [0.88, 0.35]], [[0.2, 0.35], [0.2, 0.08], [0.8, 0.08], [0.8, 0.35]], [[0.2, 0.6], [0.8, 0.6]], [[0.2, 0.82], [0.2, 0.98]], [[0.8, 0.82], [0.8, 0.98]]]],
      ['SOFA SET', 329, [[[0.04, 0.4], [0.04, 0.82], [0.96, 0.82], [0.96, 0.4]], [[0.1, 0.4], [0.1, 0.18], [0.9, 0.18], [0.9, 0.4]], [[0.1, 0.6], [0.9, 0.6]], [[0.5, 0.6], [0.5, 0.82]], [[0.1, 0.82], [0.1, 0.95]], [[0.9, 0.82], [0.9, 0.95]]]],
      ['SIDE TABLE', 59, [[[0.15, 0.3], [0.85, 0.3]], [[0.2, 0.3], [0.25, 1]], [[0.8, 0.3], [0.75, 1]], [[0.24, 0.72], [0.76, 0.72]]]],
      ['FLOOR LAMP', 79, [[[0.3, 0.3], [0.5, 0.05], [0.7, 0.3], [0.3, 0.3]], [[0.5, 0.3], [0.5, 0.95]], [[0.32, 0.98], [0.68, 0.98]]]],
      ['PLANT', 29, [[[0.32, 0.6], [0.68, 0.6], [0.62, 1], [0.38, 1], [0.32, 0.6]], [[0.5, 0.6], [0.5, 0.25]], [[0.5, 0.42], [0.25, 0.15], [0.48, 0.3]], [[0.5, 0.35], [0.78, 0.08], [0.55, 0.32]]]],
      ['BOOKSHELF', 189, [[[0.15, 0.02], [0.85, 0.02], [0.85, 0.98], [0.15, 0.98], [0.15, 0.02]], [[0.15, 0.34], [0.85, 0.34]], [[0.15, 0.66], [0.85, 0.66]], [[0.28, 0.34], [0.28, 0.16]], [[0.36, 0.34], [0.36, 0.2]], [[0.6, 0.66], [0.72, 0.5]]]],
      ['BED', 499, [[[0.02, 0.5], [0.98, 0.5], [0.98, 0.85], [0.02, 0.85], [0.02, 0.5]], [[0.02, 0.5], [0.02, 0.15], [0.12, 0.15], [0.12, 0.5]], [[0.16, 0.42], [0.36, 0.42]], [[0.02, 0.85], [0.02, 0.97]], [[0.98, 0.85], [0.98, 0.97]]]],
    ];
    let w = 0;
    let h = 0;
    let dpr = 1;
    let mask = null;
    let stage = null; // the screens: pieces are sketched around them
    let cart = { x: 0, y: 0, n: 2, bump: 0 };
    let items = [];
    let fly = [];
    let nextPick = 0;
    let last = performance.now();
    let raf = 0;
    let visible = false;

    const inMask = (x, y, pad) => mask && x > mask.l - pad && x < mask.r + pad && y > mask.t - pad && y < mask.b + pad;
    const lengths = (strokes) => strokes.map((s) => s.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - s[i][0], p[1] - s[i][1]), 0));

    // a free spot, away from the copy and the screens, and from the other pieces
    function place(it) {
      for (let t = 0; t < 40; t++) {
        const x = Math.random() * (w - it.s);
        const y = 70 + Math.random() * (h - it.s - 90);
        const cx = x + it.s / 2;
        const cy = y + it.s / 2;
        if (inMask(cx, cy, it.s * 0.6)) continue;
        if (stage && t < 30 && cx > stage.l - 10 && cx < stage.r + 10 && cy > stage.t - 10 && cy < stage.b + 10) continue;
        if (items.some((o) => o !== it && Math.hypot(o.x + o.s / 2 - cx, o.y + o.s / 2 - cy) < (o.s + it.s) * 0.6)) continue;
        it.x = x;
        it.y = y;
        return true;
      }
      it.x = Math.random() * (w - it.s);
      it.y = 70 + Math.random() * (h - it.s - 90);
      return false;
    }

    function make(k) {
      const p = PIECES[k % PIECES.length];
      const s = (w < 576 ? 54 : 74) * (0.8 + Math.random() * 0.5) * (p[0] === 'SOFA SET' || p[0] === 'BED' ? 1.3 : 1);
      const it = { p, s, len: lengths(p[2]), draw: 0, speed: 0.35 + Math.random() * 0.2, lift: 0, tag: 0, rot: (Math.random() - 0.5) * 0.12 };
      it.total = it.len.reduce((a, b) => a + b, 0);
      place(it);
      return it;
    }

    function build() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const hr = host.getBoundingClientRect();
      mask = null;
      if (copy) {
        const r = copy.getBoundingClientRect();
        mask = { l: r.left - hr.left, r: r.right - hr.left, t: r.top - hr.top, b: r.bottom - hr.top };
      }
      if (core && core.offsetWidth) {
        const r = core.getBoundingClientRect();
        stage = { l: r.left - hr.left, r: r.right - hr.left, t: r.top - hr.top, b: r.bottom - hr.top };
        cart.x = r.right - hr.left - 40;
        cart.y = r.top - hr.top - 30;
      } else {
        cart.x = w - 60;
        cart.y = 90;
      }
      items = [];
      fly = [];
      const n = Math.min(12, Math.round(w / 120));
      for (let i = 0; i < n; i++) {
        const it = make(i);
        it.draw = still ? 1 : Math.random() * 0.9;
        items.push(it);
      }
    }

    function drawPiece(it, a) {
      const s = it.s;
      ctx.save();
      ctx.translate(it.x + s / 2, it.y + s / 2 - it.lift * 6);
      ctx.rotate(it.rot * (1 - it.lift));
      ctx.translate(-s / 2, -s / 2);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 1.6;
      // the line, drawn up to how far it has got
      let left = it.draw * it.total;
      it.p[2].forEach((st, i) => {
        if (left <= 0) return;
        ctx.beginPath();
        ctx.moveTo(st[0][0] * s, st[0][1] * s);
        for (let j = 1; j < st.length && left > 0; j++) {
          const [x0, y0] = st[j - 1];
          const [x1, y1] = st[j];
          const d = Math.hypot(x1 - x0, y1 - y0);
          const f = Math.min(1, left / d);
          ctx.lineTo((x0 + (x1 - x0) * f) * s, (y0 + (y1 - y0) * f) * s);
          left -= d;
        }
        ctx.strokeStyle = 'rgba(' + (i === 0 ? accent : '255, 255, 255') + ', ' + (a * (i === 0 ? 0.85 : 0.5)).toFixed(3) + ')';
        ctx.stroke();
      });
      // the pencil, while it draws
      if (it.draw < 1 && !still) {
        ctx.fillStyle = 'rgba(' + accent + ', ' + a.toFixed(3) + ')';
        ctx.beginPath();
        let l2 = it.draw * it.total;
        let px = 0;
        let py = 0;
        it.p[2].some((st) => {
          for (let j = 1; j < st.length; j++) {
            const d = Math.hypot(st[j][0] - st[j - 1][0], st[j][1] - st[j - 1][1]);
            if (l2 <= d) {
              const f = l2 / d;
              px = (st[j - 1][0] + (st[j][0] - st[j - 1][0]) * f) * s;
              py = (st[j - 1][1] + (st[j][1] - st[j - 1][1]) * f) * s;
              return true;
            }
            l2 -= d;
          }
          return false;
        });
        ctx.arc(px, py, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      // the tag
      if (it.tag > 0.02) {
        const ta = it.tag * a;
        const label = (it.lift > 0.3 ? it.p[0] + ' · ' : '') + '$' + it.p[1];
        ctx.font = '10px ' + mono;
        const tw = ctx.measureText(label).width + 12;
        const tx = it.x + it.s * 0.5 - tw / 2;
        const ty = it.y + it.s + 6 - it.lift * 6;
        ctx.fillStyle = 'rgba(' + (it.lift > 0.3 ? accent : '255, 255, 255') + ', ' + (ta * (it.lift > 0.3 ? 0.95 : 0.1)).toFixed(3) + ')';
        ctx.beginPath();
        ctx.moveTo(tx + 4, ty);
        ctx.lineTo(tx + tw - 4, ty);
        ctx.lineTo(tx + tw, ty + 4);
        ctx.lineTo(tx + tw, ty + 14);
        ctx.lineTo(tx + tw - 4, ty + 18);
        ctx.lineTo(tx + 4, ty + 18);
        ctx.lineTo(tx, ty + 14);
        ctx.lineTo(tx, ty + 4);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = it.lift > 0.3 ? 'rgba(29, 18, 6, ' + ta.toFixed(3) + ')' : 'rgba(255, 255, 255, ' + (ta * 0.75).toFixed(3) + ')';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, tx + 6, ty + 9.5);
      }
    }

    function buy(it, now) {
      items = items.filter((o) => o !== it);
      fly.push({ it, sx: it.x, sy: it.y, t0: now });
      const nw = make(Math.floor(Math.random() * PIECES.length));
      items.push(nw);
    }

    function frame(now) {
      raf = visible && !still ? requestAnimationFrame(frame) : 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // the floor: a faint grid of dots
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      for (let x = 20; x < w; x += 40) for (let y = 20; y < h; y += 40) if (!inMask(x, y, 0)) ctx.fillRect(x, y, 1, 1);

      let hot = null;
      items.forEach((it) => {
        if (!still) it.draw = Math.min(1, it.draw + dt * it.speed);
        const over = me.active && me.x > it.x - 6 && me.x < it.x + it.s + 6 && me.y > it.y - 6 && me.y < it.y + it.s + 24;
        if (over) hot = it;
        it.lift += ((over ? 1 : 0) - it.lift) * 0.15;
        it.tag += ((it.draw >= 1 ? 1 : 0) - it.tag) * 0.08;
        const a = inMask(it.x + it.s / 2, it.y + it.s / 2, it.s * 0.4) ? 0.2 : 1;
        drawPiece(it, a);
      });

      // now and then a finished piece goes into the cart
      if (!still && now > nextPick) {
        nextPick = now + 2600 + Math.random() * 2600;
        const ready = items.filter((it) => it.draw >= 1 && it !== hot);
        if (ready.length) buy(ready[Math.floor(Math.random() * ready.length)], now);
      }

      // pieces on their way to the cart: an arc, shrinking
      fly = fly.filter((f) => {
        const t = Math.min(1, (now - f.t0) / 900);
        const e = t * t * (3 - 2 * t);
        const it = f.it;
        it.x = f.sx + (cart.x - it.s / 2 - f.sx) * e;
        it.y = f.sy + (cart.y - it.s / 2 - f.sy) * e - Math.sin(e * Math.PI) * 80;
        const sc = 1 - e * 0.8;
        ctx.save();
        ctx.translate(it.x + it.s / 2, it.y + it.s / 2);
        ctx.scale(sc, sc);
        ctx.translate(-(it.x + it.s / 2), -(it.y + it.s / 2));
        it.tag = 0;
        drawPiece(it, 1 - e * 0.5);
        ctx.restore();
        if (t >= 1) {
          cart.n += 1;
          cart.bump = 1;
          return false;
        }
        return true;
      });

      // the cart, with its count
      cart.bump = Math.max(0, cart.bump - dt * 2.5);
      if (!inMask(cart.x, cart.y, 20)) {
        const b = 1 + cart.bump * 0.25;
        ctx.save();
        ctx.translate(cart.x, cart.y);
        ctx.scale(b, b);
        ctx.strokeStyle = 'rgba(' + TEAL + ', 0.95)';
        ctx.lineWidth = 1.8;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(-14, -8);
        ctx.lineTo(-9, -8);
        ctx.lineTo(-5, 7);
        ctx.lineTo(10, 7);
        ctx.lineTo(13, -3);
        ctx.lineTo(-7, -3);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-3, 11, 1.8, 0, Math.PI * 2);
        ctx.arc(9, 11, 1.8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(' + accent + ', 1)';
        ctx.beginPath();
        ctx.arc(14, -12, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1d1206';
        ctx.font = 'bold 9px ' + mono;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(cart.n), 14, -11.5);
        ctx.textAlign = 'left';
        ctx.restore();
      }
    }

    const start = () => {
      last = performance.now();
      if (!raf) raf = requestAnimationFrame(frame);
    };

    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      me.x = e.clientX - r.left;
      me.y = e.clientY - r.top;
      me.active = !wkHit(e, 'a, button, [data-pf-zoom], .pf-hero-copy');
    });
    host.addEventListener('pointerleave', () => (me.active = false));
    host.addEventListener('pointerdown', (e) => {
      if (still || wkHit(e, 'a, button, [data-pf-zoom], .pf-hero-copy')) return;
      const r = host.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const it = items.find((o) => x > o.x - 6 && x < o.x + o.s + 6 && y > o.y - 6 && y < o.y + o.s + 24);
      if (it) buy(it, performance.now());
    });

    build();
    if (still) frame(performance.now());
    let resizeRaf = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        build();
        if (still) frame(performance.now());
      });
    }).observe(host);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    }).observe(host);
  }

  function fieldRig(canvas, build, frame, onDown) {
    const host = canvas.parentElement;
    const copy = $('.pf-hero-copy', host);
    const core = $('[data-pf-stack]', host);
    const rig = { ctx: canvas.getContext('2d'), w: 0, h: 0, dpr: 1, mask: null, stage: null, me: { x: 0, y: 0, active: false }, still: !motionOK() };
    rig.inMask = (x, y, pad) => rig.mask && x > rig.mask.l - pad && x < rig.mask.r + pad && y > rig.mask.t - pad && y < rig.mask.b + pad;
    let raf = 0;
    let visible = false;
    let last = performance.now();
    const size = () => {
      rig.dpr = Math.min(window.devicePixelRatio || 1, 2);
      rig.w = host.clientWidth;
      rig.h = host.clientHeight;
      canvas.width = Math.round(rig.w * rig.dpr);
      canvas.height = Math.round(rig.h * rig.dpr);
      const hr = host.getBoundingClientRect();
      const box = (el) => {
        if (!el || !el.offsetWidth) return null;
        const r = el.getBoundingClientRect();
        return { l: r.left - hr.left, r: r.right - hr.left, t: r.top - hr.top, b: r.bottom - hr.top };
      };
      rig.mask = box(copy);
      rig.stage = box(core);
      build(rig);
    };
    const tick = (now) => {
      raf = visible && !rig.still ? requestAnimationFrame(tick) : 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      rig.ctx.setTransform(rig.dpr, 0, 0, rig.dpr, 0, 0);
      rig.ctx.clearRect(0, 0, rig.w, rig.h);
      frame(rig, dt, now);
    };
    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      rig.me.x = e.clientX - r.left;
      rig.me.y = e.clientY - r.top;
      rig.me.active = !wkHit(e, 'a, button, [data-pf-zoom], .pf-hero-copy');
    });
    host.addEventListener('pointerleave', () => (rig.me.active = false));
    host.addEventListener('pointerdown', (e) => {
      if (rig.still || wkHit(e, 'a, button, [data-pf-zoom], .pf-hero-copy')) return;
      const r = host.getBoundingClientRect();
      onDown(rig, e.clientX - r.left, e.clientY - r.top);
    });
    size();
    if (rig.still) tick(performance.now());
    let rr = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(rr);
      rr = requestAnimationFrame(() => {
        size();
        if (rig.still) tick(performance.now());
      });
    }).observe(host);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    }).observe(host);
  }

  function initVcards(canvas) {
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    const accent = getComputedStyle(canvas.parentElement).getPropertyValue('--pf-accent-rgb').trim() || '214, 40, 74';
    const NAMES = ['ABU BILAL', 'S. QURESHI', 'R. MEHTA', 'F. NOOR', 'I. SHEIKH', 'P. NAIR', 'M. AZAD', 'A. KHAN'];
    let cards = [];
    let links = [];
    let next = 0;
    const make = (r) => ({ x: Math.random() * r.w, y: 60 + Math.random() * (r.h - 120), vx: (Math.random() - 0.5) * 14, vy: (Math.random() - 0.5) * 10, a: (Math.random() - 0.5) * 0.4, name: NAMES[Math.floor(Math.random() * NAMES.length)], saved: 0, lift: 0, s: r.w < 576 ? 0.75 : 1 });
    const send = (r, a, b, now) => links.push({ a, b, t0: now });
    fieldRig(
      canvas,
      (r) => {
        cards = Array.from({ length: Math.min(14, Math.round(r.w / 110)) }, () => make(r));
        links = [];
      },
      (r, dt, now) => {
        const ctx = r.ctx;
        if (!r.still && now > next) {
          next = now + 1400 + Math.random() * 1400;
          const a = cards[Math.floor(Math.random() * cards.length)];
          const near = cards.filter((c) => c !== a).sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y))[0];
          if (near) send(r, a, near, now);
        }
        // links and the QR on its way
        links = links.filter((l) => {
          const t = (now - l.t0) / 1300;
          if (t > 1.4) return false;
          const ax = l.a.x;
          const ay = l.a.y;
          const bx = l.b.x;
          const by = l.b.y;
          if (r.inMask((ax + bx) / 2, (ay + by) / 2, 40)) return true;
          ctx.setLineDash([3, 5]);
          ctx.strokeStyle = 'rgba(' + accent + ', ' + (0.55 * Math.max(0, 1 - Math.max(0, t - 1) * 2.5)).toFixed(3) + ')';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.quadraticCurveTo((ax + bx) / 2, Math.min(ay, by) - 40, bx, by);
          ctx.stroke();
          ctx.setLineDash([]);
          if (t < 1) {
            const e = t;
            const qx = (1 - e) * (1 - e) * ax + 2 * (1 - e) * e * ((ax + bx) / 2) + e * e * bx;
            const qy = (1 - e) * (1 - e) * ay + 2 * (1 - e) * e * (Math.min(ay, by) - 40) + e * e * by;
            ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
            ctx.fillRect(qx - 6, qy - 6, 12, 12);
            ctx.fillStyle = 'rgba(' + accent + ', 1)';
            [[0, 0], [1, 0], [0, 1], [2, 2], [1, 2], [2, 0]].forEach(([i, j]) => ctx.fillRect(qx - 5 + i * 3.5, qy - 5 + j * 3.5, 2.6, 2.6));
          } else if (!l.done) {
            l.done = true;
            l.b.saved = 1;
          }
          return true;
        });
        cards.forEach((c) => {
          if (!r.still) {
            c.x += c.vx * dt;
            c.y += c.vy * dt;
            if (c.x < -40) c.x = r.w + 40;
            if (c.x > r.w + 40) c.x = -40;
            if (c.y < 50 || c.y > r.h - 40) c.vy *= -1;
            c.saved = Math.max(0, c.saved - dt * 0.4);
          }
          const over = r.me.active && Math.abs(r.me.x - c.x) < 34 * c.s && Math.abs(r.me.y - c.y) < 22 * c.s;
          c.lift += ((over ? 1 : 0) - c.lift) * 0.15;
          const faint = r.inMask(c.x, c.y, 30) ? 0.18 : 1;
          ctx.save();
          ctx.translate(c.x, c.y - c.lift * 6);
          ctx.rotate(c.a * (1 - c.lift));
          ctx.scale(c.s * (1 + c.lift * 0.15), c.s * (1 + c.lift * 0.15));
          const W = 64;
          const H = 38;
          // the card: a cut rectangle, a band across the top, the face and two lines
          ctx.beginPath();
          ctx.moveTo(-W / 2 + 5, -H / 2);
          ctx.lineTo(W / 2, -H / 2);
          ctx.lineTo(W / 2, H / 2 - 5);
          ctx.lineTo(W / 2 - 5, H / 2);
          ctx.lineTo(-W / 2, H / 2);
          ctx.lineTo(-W / 2, -H / 2 + 5);
          ctx.closePath();
          ctx.fillStyle = 'rgba(16, 10, 22, ' + (0.9 * faint).toFixed(3) + ')';
          ctx.fill();
          ctx.strokeStyle = 'rgba(' + (c.saved > 0.05 ? '47, 211, 120' : accent) + ', ' + ((0.55 + c.lift * 0.4) * faint).toFixed(3) + ')';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.fillStyle = 'rgba(' + accent + ', ' + (0.8 * faint).toFixed(3) + ')';
          ctx.fillRect(-W / 2 + 1, -H / 2 + 1, W - 2, 8);
          ctx.beginPath();
          ctx.arc(-W / 2 + 13, 4, 7, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.75 * faint).toFixed(3) + ')';
          ctx.fill();
          ctx.fillRect(-W / 2 + 25, -1, 30, 3);
          ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.4 * faint).toFixed(3) + ')';
          ctx.fillRect(-W / 2 + 25, 6, 22, 2);
          ctx.fillRect(-W / 2 + 25, 11, 26, 2);
          ctx.restore();
          if (faint === 1 && (c.lift > 0.3 || c.saved > 0.05)) {
            ctx.font = '10px ' + mono;
            ctx.fillStyle = c.saved > 0.05 ? 'rgba(47, 211, 120, ' + Math.min(1, c.saved * 2).toFixed(3) + ')' : 'rgba(255, 255, 255, 0.9)';
            ctx.fillText(c.saved > 0.05 ? 'SAVED ✓' : c.name, c.x - 30 * c.s, c.y + 34 * c.s);
          }
        });
      },
      (r, x, y) => {
        const a = cards.slice().sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y))[0];
        const b = cards.filter((c) => c !== a).sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y))[0];
        if (a && b) send(r, a, b, performance.now());
      }
    );
  }

  function initFlutter(canvas) {
    const accent = getComputedStyle(canvas.parentElement).getPropertyValue('--pf-accent-rgb').trim() || '231, 72, 155';
    const TONES = [accent, '246, 168, 206', '212, 160, 238', '255, 214, 232'];
    let flies = [];
    let petals = [];
    const petal = (r, x, y) => ({ x: x ?? Math.random() * r.w, y: y ?? -20 - Math.random() * r.h, vy: 12 + Math.random() * 20, vx: (Math.random() - 0.5) * 10, rot: Math.random() * 6, spin: (Math.random() - 0.5) * 2, s: 3 + Math.random() * 5, c: TONES[Math.floor(Math.random() * TONES.length)] });
    fieldRig(
      canvas,
      (r) => {
        flies = Array.from({ length: Math.min(12, Math.round(r.w / 130)) }, () => ({ x: Math.random() * r.w, y: 60 + Math.random() * (r.h - 120), a: Math.random() * 6, s: (r.w < 576 ? 7 : 10) * (0.7 + Math.random() * 0.6), ph: Math.random() * 6, c: TONES[Math.floor(Math.random() * TONES.length)], sp: 18 + Math.random() * 18 }));
        petals = Array.from({ length: Math.min(40, Math.round(r.w / 40)) }, () => petal(r, null, Math.random() * r.h));
      },
      (r, dt, now) => {
        const ctx = r.ctx;
        petals.forEach((p) => {
          if (!r.still) {
            p.y += p.vy * dt;
            p.x += (p.vx + Math.sin(now / 900 + p.rot) * 10) * dt;
            p.rot += p.spin * dt;
          }
          if (p.y > r.h + 20) Object.assign(p, petal(r, null, -20));
          if (r.inMask(p.x, p.y, 4)) return;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = 'rgba(' + p.c + ', 0.35)';
          ctx.beginPath();
          ctx.ellipse(0, 0, p.s, p.s * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
        flies.forEach((f) => {
          if (!r.still) {
            // wander, and come to the pointer when it's near
            f.a += (Math.sin(now / 1300 + f.ph) * 0.9) * dt;
            if (r.me.active && Math.hypot(r.me.x - f.x, r.me.y - f.y) < 260) {
              const want = Math.atan2(r.me.y - f.y, r.me.x - f.x);
              f.a += Math.atan2(Math.sin(want - f.a), Math.cos(want - f.a)) * dt * 2.5;
            }
            f.x += Math.cos(f.a) * f.sp * dt;
            f.y += Math.sin(f.a) * f.sp * dt;
            if (f.x < -30) f.x = r.w + 30;
            if (f.x > r.w + 30) f.x = -30;
            if (f.y < 40) f.a = Math.abs(f.a);
            if (f.y > r.h - 30) f.a = -Math.abs(f.a);
          }
          const faint = r.inMask(f.x, f.y, 20) ? 0.2 : 1;
          const flap = 0.35 + Math.abs(Math.sin(now / 90 + f.ph)) * 0.65;
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(f.a + Math.PI / 2);
          ctx.fillStyle = 'rgba(' + f.c + ', ' + (0.75 * faint).toFixed(3) + ')';
          [-1, 1].forEach((side) => {
            ctx.save();
            ctx.scale(side * flap, 1);
            ctx.beginPath();
            ctx.ellipse(f.s * 0.55, -f.s * 0.35, f.s * 0.6, f.s * 0.45, -0.5, 0, Math.PI * 2);
            ctx.ellipse(f.s * 0.42, f.s * 0.35, f.s * 0.38, f.s * 0.3, 0.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          });
          ctx.fillStyle = 'rgba(60, 20, 40, ' + (0.9 * faint).toFixed(3) + ')';
          ctx.fillRect(-1, -f.s * 0.6, 2, f.s * 1.2);
          ctx.restore();
        });
      },
      (r, x, y) => {
        for (let i = 0; i < 16; i++) {
          const p = petal(r, x, y);
          p.vy = -30 + Math.random() * 40;
          p.vx = (Math.random() - 0.5) * 90;
          petals.push(p);
        }
        petals = petals.slice(-90);
      }
    );
  }

  function initLanes(canvas) {
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    const BINS = [['INBOX', '26, 163, 245'], ['OUTBOX', '139, 92, 246'], ['REVIEW', '45, 212, 191'], ['ARCHIVE', '106, 200, 80'], ['TEAM', '99, 102, 241']];
    let lanes = [];
    let stubs = [];
    let next = 0;
    let seq = 2502252;
    const add = (r, lane) => stubs.push({ lane, x: -60, v: 50 + Math.random() * 40, id: 'TK' + seq++, lift: 0 });
    fieldRig(
      canvas,
      (r) => {
        const top = 90;
        const gap = (r.h - top - 50) / BINS.length;
        lanes = BINS.map((b, i) => ({ y: top + gap * (i + 0.5), bin: b, n: 31, bump: 0 }));
        stubs = [];
        for (let i = 0; i < 8; i++) {
          add(r, Math.floor(Math.random() * BINS.length));
          stubs[stubs.length - 1].x = Math.random() * r.w * 0.8;
        }
      },
      (r, dt, now) => {
        const ctx = r.ctx;
        const binX = r.w - (r.w < 576 ? 50 : 90);
        if (!r.still && now > next) {
          next = now + 600 + Math.random() * 900;
          add(r, Math.floor(Math.random() * BINS.length));
        }
        lanes.forEach((l) => {
          l.bump = Math.max(0, l.bump - dt * 2.5);
          if (!r.inMask(binX - 200, l.y, 0)) {
            ctx.setLineDash([2, 8]);
            ctx.strokeStyle = 'rgba(' + l.bin[1] + ', 0.18)';
            ctx.beginPath();
            ctx.moveTo(0, l.y);
            ctx.lineTo(binX - 24, l.y);
            ctx.stroke();
            ctx.setLineDash([]);
          }
          // the folder
          const s = 1 + l.bump * 0.15;
          ctx.save();
          ctx.translate(binX, l.y);
          ctx.scale(s, s);
          ctx.fillStyle = 'rgba(' + l.bin[1] + ', 0.85)';
          ctx.beginPath();
          ctx.moveTo(-22, -12);
          ctx.lineTo(-8, -12);
          ctx.lineTo(-4, -8);
          ctx.lineTo(22, -8);
          ctx.lineTo(22, 14);
          ctx.lineTo(-22, 14);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 10px ' + mono;
          ctx.textAlign = 'center';
          ctx.fillText(String(l.n), 0, 7);
          ctx.restore();
          ctx.textAlign = 'left';
          ctx.font = '9px ' + mono;
          ctx.fillStyle = 'rgba(' + l.bin[1] + ', 0.9)';
          if (r.w > 576) ctx.fillText(l.bin[0], binX + 30, l.y + 4);
        });
        stubs = stubs.filter((s) => {
          const l = lanes[s.lane];
          if (!r.still) s.x += s.v * dt;
          if (s.x > binX - 26) {
            l.n += 1;
            l.bump = 1;
            return false;
          }
          const over = r.me.active && Math.abs(r.me.x - s.x) < 30 && Math.abs(r.me.y - l.y) < 14;
          s.lift += ((over ? 1 : 0) - s.lift) * 0.2;
          if (r.inMask(s.x, l.y, 26)) return true;
          const y = l.y - s.lift * 5;
          // a ticket stub: notches either side, a perforation
          ctx.fillStyle = 'rgba(12, 22, 44, 0.92)';
          ctx.strokeStyle = 'rgba(' + l.bin[1] + ', ' + (0.7 + s.lift * 0.3).toFixed(3) + ')';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(s.x - 26, y - 11);
          ctx.lineTo(s.x + 26, y - 11);
          ctx.arc(s.x + 26, y, 4, -Math.PI / 2, Math.PI / 2, true);
          ctx.lineTo(s.x - 26, y + 11);
          ctx.arc(s.x - 26, y, 4, Math.PI / 2, -Math.PI / 2, true);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.setLineDash([2, 2]);
          ctx.beginPath();
          ctx.moveTo(s.x + 12, y - 9);
          ctx.lineTo(s.x + 12, y + 9);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.font = '8px ' + mono;
          ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.fillText(s.id.slice(-5), s.x - 22, y + 3);
          if (s.lift > 0.3) {
            ctx.font = '10px ' + mono;
            ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
            ctx.fillText(s.id + ' → ' + l.bin[0], s.x - 26, y - 18);
          }
          return true;
        });
      },
      (r, x, y) => {
        const l = lanes.reduce((a, b, i) => (Math.abs(b.y - y) < Math.abs(lanes[a].y - y) ? i : a), 0);
        add(r, l);
        stubs[stubs.length - 1].x = x;
      }
    );
  }

  function initIsobars(canvas) {
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    const ORANGE = '244, 123, 32';
    const GREEN = '139, 195, 74';
    let parts = [];
    let stations = [];
    let lows = [];
    let drops = [];
    const flow = (x, y, t) => {
      let a = Math.sin(y * 0.006 + t * 0.2) * 0.4;
      let vx = Math.cos(a);
      let vy = Math.sin(a);
      lows.forEach((l) => {
        const dx = x - l.x;
        const dy = y - l.y;
        const d = Math.hypot(dx, dy) + 30;
        const f = (l.r * l.r) / (d * d);
        vx += (-dy / d) * f * 2;
        vy += (dx / d) * f * 2;
      });
      const m = Math.hypot(vx, vy) || 1;
      return [vx / m, vy / m];
    };
    fieldRig(
      canvas,
      (r) => {
        parts = Array.from({ length: Math.min(260, Math.round((r.w * r.h) / 4500)) }, () => ({ x: Math.random() * r.w, y: Math.random() * r.h, age: Math.random() * 4 }));
        stations = [];
        const step = r.w < 576 ? 70 : 95;
        for (let y = 80; y < r.h - 20; y += step) for (let x = 30; x < r.w; x += step) stations.push({ x: x + (Math.random() - 0.5) * 40, y: y + (Math.random() - 0.5) * 40, p: 0, t: Math.round(22 + Math.random() * 12), mh: Math.random() < 0.5 });
        lows = [{ x: r.w * 0.78, y: r.h * 0.35, r: 90 }, { x: r.w * 0.3, y: r.h * 0.8, r: 70 }];
        drops = [];
      },
      (r, dt, now) => {
        const ctx = r.ctx;
        const t = now / 1000;
        lows.forEach((l) => {
          if (!r.still) l.x -= dt * 8;
          if (l.x < -150) l.x = r.w + 150;
          // the low: rings, and rain under it
          for (let k = 1; k <= 3; k++) {
            ctx.beginPath();
            ctx.ellipse(l.x, l.y, l.r * k * 0.7, l.r * k * 0.5, 0, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(120, 170, 230, ' + (0.08 / k).toFixed(3) + ')';
            ctx.stroke();
          }
          if (!r.still && Math.random() < dt * 30) drops.push({ x: l.x + (Math.random() - 0.5) * l.r * 1.6, y: l.y - l.r * 0.3, v: 160 + Math.random() * 80 });
        });
        ctx.strokeStyle = 'rgba(140, 190, 255, 0.35)';
        ctx.lineWidth = 1;
        drops = drops.filter((d) => {
          d.y += d.v * dt;
          if (!r.inMask(d.x, d.y, 4)) {
            ctx.beginPath();
            ctx.moveTo(d.x, d.y);
            ctx.lineTo(d.x - 2, d.y + 7);
            ctx.stroke();
          }
          return d.y < r.h && drops.length < 300;
        });
        // wind
        parts.forEach((p) => {
          const [vx, vy] = flow(p.x, p.y, t);
          const sp = 40;
          const nx = p.x + vx * sp * dt;
          const ny = p.y + vy * sp * dt;
          if (!r.inMask(p.x, p.y, 6)) {
            ctx.strokeStyle = 'rgba(255, 255, 255, ' + (0.18 * Math.min(1, p.age)).toFixed(3) + ')';
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x - vx * 9, p.y - vy * 9);
            ctx.stroke();
          }
          if (!r.still) {
            p.x = nx;
            p.y = ny;
            p.age += dt;
          }
          if (p.x > r.w + 10 || p.x < -10 || p.y < -10 || p.y > r.h + 10 || p.age > 7) Object.assign(p, { x: Math.random() * r.w * 0.3, y: Math.random() * r.h, age: 0 });
        });
        // stations: orange for Skymet's public network, green for Mahavedh's ATWS
        let near = null;
        let nd = 50;
        stations.forEach((s) => {
          if (!r.still && Math.random() < dt * 0.25) s.p = 1;
          s.p = Math.max(0, s.p - dt * 0.8);
          if (r.inMask(s.x, s.y, 10)) return;
          const c = s.mh ? GREEN : ORANGE;
          if (r.me.active) {
            const d = Math.hypot(r.me.x - s.x, r.me.y - s.y);
            if (d < nd) { nd = d; near = s; }
          }
          ctx.fillStyle = 'rgba(' + c + ', 0.85)';
          ctx.beginPath();
          ctx.arc(s.x, s.y, 2.6, 0, Math.PI * 2);
          ctx.fill();
          if (s.p > 0) {
            ctx.strokeStyle = 'rgba(' + c + ', ' + s.p.toFixed(3) + ')';
            ctx.beginPath();
            ctx.arc(s.x, s.y, 3 + (1 - s.p) * 16, 0, Math.PI * 2);
            ctx.stroke();
            ctx.font = '9px ' + mono;
            ctx.fillStyle = 'rgba(' + c + ', ' + s.p.toFixed(3) + ')';
            ctx.fillText(s.t + '°', s.x + 6, s.y - 6);
          }
        });
        if (near) {
          const rain = lows.some((l) => Math.hypot(l.x - near.x, l.y - near.y) < l.r * 1.2);
          ctx.fillStyle = 'rgba(8, 14, 30, 0.9)';
          ctx.fillRect(near.x + 10, near.y - 30, 150, 24);
          ctx.font = '10px ' + mono;
          ctx.fillStyle = '#fff';
          ctx.fillText((near.mh ? 'ATWS ' : 'STATION ') + near.t + '°C · ' + (rain ? 'RAIN' : 'DRY'), near.x + 18, near.y - 14);
        }
      },
      (r, x, y) => {
        lows.push({ x, y, r: 70 + Math.random() * 40 });
        lows = lows.slice(-4);
      }
    );
  }

  function initKitchens(canvas) {
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    const accent = getComputedStyle(canvas.parentElement).getPropertyValue('--pf-accent-rgb').trim() || '226, 58, 75';
    const green = '63, 191, 106';
    const DISH = ['BIRYANI', 'KEBAB', 'MUTTON', 'FISH FRY', 'DAL', 'SALAD'];
    let homes = [];
    let diners = [];
    let trips = [];
    let rings = [];
    let next = 0;
    const away = (r, x, y) => !r.inMask(x, y, 30);
    const spot = (r, pad) => {
      for (let k = 0; k < 30; k++) {
        const x = pad + Math.random() * (r.w - pad * 2);
        const y = 70 + Math.random() * (r.h - 120);
        if (away(r, x, y)) return { x, y };
      }
      return { x: r.w * (0.6 + Math.random() * 0.35), y: 80 + Math.random() * (r.h - 140) };
    };
    const send = (now, h, d) => trips.push({ h, d, t0: now, dur: 2200 + Math.hypot(d.x - h.x, d.y - h.y) * 2.4, bend: (Math.random() - 0.5) * 120, dish: DISH[Math.floor(Math.random() * DISH.length)] });
    fieldRig(
      canvas,
      (r) => {
        const n = Math.max(4, Math.min(11, Math.round(r.w / 150)));
        homes = Array.from({ length: n }, () => ({ ...spot(r, 40), lift: 0, ph: Math.random() * 6, s: r.w < 576 ? 0.8 : 1 }));
        diners = Array.from({ length: n * 3 }, () => ({ ...spot(r, 20), ring: 0 }));
        trips = [];
        rings = [];
      },
      (r, dt, now) => {
        const ctx = r.ctx;
        if (!r.still && now > next && homes.length) {
          next = now + 900 + Math.random() * 900;
          const h = homes[Math.floor(Math.random() * homes.length)];
          const near = diners.slice().sort((p, q) => Math.hypot(p.x - h.x, p.y - h.y) - Math.hypot(q.x - h.x, q.y - h.y))[1 + Math.floor(Math.random() * 4)];
          if (near) send(now, h, near);
        }
        // neighbours
        diners.forEach((d) => {
          const faint = r.inMask(d.x, d.y, 20) ? 0.15 : 1;
          ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.28 * faint).toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(d.x, d.y, 2.2, 0, Math.PI * 2);
          ctx.fill();
        });
        // riders on their way
        trips = trips.filter((t) => {
          const k = r.still ? 0.6 : (now - t.t0) / t.dur;
          if (k > 1) {
            rings.push({ x: t.d.x, y: t.d.y, t0: now });
            return false;
          }
          const mx = (t.h.x + t.d.x) / 2 + t.bend;
          const my = (t.h.y + t.d.y) / 2 - Math.abs(t.bend) * 0.4;
          const faint = r.inMask(mx, my, 40) ? 0.2 : 1;
          ctx.setLineDash([2, 5]);
          ctx.strokeStyle = 'rgba(' + accent + ', ' + (0.5 * faint).toFixed(3) + ')';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(t.h.x, t.h.y);
          ctx.quadraticCurveTo(mx, my, t.d.x, t.d.y);
          ctx.stroke();
          ctx.setLineDash([]);
          const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          const x = (1 - e) * (1 - e) * t.h.x + 2 * (1 - e) * e * mx + e * e * t.d.x;
          const y = (1 - e) * (1 - e) * t.h.y + 2 * (1 - e) * e * my + e * e * t.d.y;
          const f2 = r.inMask(x, y, 10) ? 0.25 : 1;
          ctx.fillStyle = 'rgba(255, 255, 255, ' + f2 + ')';
          ctx.beginPath();
          ctx.arc(x, y, 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(' + green + ', ' + (0.8 * f2).toFixed(3) + ')';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(x, y, 6.5, 0, Math.PI * 2);
          ctx.stroke();
          if (f2 === 1 && r.w > 575) {
            ctx.font = '9px ' + mono;
            ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
            ctx.fillText(t.dish, x + 10, y - 8);
          }
          return true;
        });
        // a neighbour rings when the food arrives
        rings = rings.filter((g) => {
          const k = (now - g.t0) / 900;
          if (k > 1) return false;
          if (r.inMask(g.x, g.y, 10)) return true;
          ctx.strokeStyle = 'rgba(' + green + ', ' + (0.7 * (1 - k)).toFixed(3) + ')';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(g.x, g.y, 4 + k * 18, 0, Math.PI * 2);
          ctx.stroke();
          return true;
        });
        // the kitchens: a small home with steam rising
        homes.forEach((h, i) => {
          const over = r.me.active && Math.hypot(r.me.x - h.x, r.me.y - h.y) < 26;
          h.lift += ((over ? 1 : 0) - h.lift) * 0.15;
          const faint = r.inMask(h.x, h.y, 26) ? 0.18 : 1;
          const s = 13 * h.s * (1 + h.lift * 0.25);
          ctx.save();
          ctx.translate(h.x, h.y - h.lift * 4);
          ctx.globalAlpha = faint;
          ctx.fillStyle = 'rgba(' + accent + ', ' + (0.16 + h.lift * 0.2).toFixed(3) + ')';
          ctx.strokeStyle = 'rgba(' + accent + ', 0.9)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(-s, -s * 0.1);
          ctx.lineTo(0, -s);
          ctx.lineTo(s, -s * 0.1);
          ctx.lineTo(s * 0.78, -s * 0.1);
          ctx.lineTo(s * 0.78, s * 0.75);
          ctx.lineTo(-s * 0.78, s * 0.75);
          ctx.lineTo(-s * 0.78, -s * 0.1);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.strokeRect(-s * 0.2, s * 0.2, s * 0.4, s * 0.55);
          // steam
          const t = r.still ? 0 : now / 1000;
          ctx.strokeStyle = 'rgba(255, 255, 255, ' + (0.35 + h.lift * 0.3).toFixed(3) + ')';
          ctx.lineWidth = 1;
          for (let k = -1; k <= 1; k += 2) {
            ctx.beginPath();
            for (let j = 0; j <= 8; j++) {
              const yy = -s * 1.2 - j * 1.6;
              const xx = k * s * 0.3 + Math.sin(j * 0.8 + t * 2.4 + h.ph + k) * 2;
              j ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy);
            }
            ctx.stroke();
          }
          if (h.lift > 0.3) {
            ctx.globalAlpha = faint * h.lift;
            ctx.font = '10px ' + mono;
            ctx.fillStyle = '#fff';
            ctx.fillText('HOME COOK ' + String(i + 1).padStart(2, '0') + ' · ★ 4.' + ((i * 3) % 4 + 6), s + 6, -s * 0.4);
          }
          ctx.restore();
        });
      },
      (r, x, y) => {
        if (!homes.length) return;
        const h = homes.slice().sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y))[0];
        send(performance.now(), h, { x, y, ring: 0 });
      }
    );
  }

  function initGirih(canvas) {
    const accent = getComputedStyle(canvas.parentElement).getPropertyValue('--pf-accent-rgb').trim() || '40, 168, 230';
    const gold = '244, 211, 58';
    let stars = [];
    let waves = [];
    let next = 0;
    let gap = 120;
    const star = (ctx, x, y, s) => {
      ctx.beginPath();
      for (let k = 0; k < 16; k++) {
        const a = (k * Math.PI) / 8 - Math.PI / 2;
        const rr = k % 2 ? s * 0.62 : s;
        const px = x + Math.cos(a) * rr;
        const py = y + Math.sin(a) * rr;
        k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.closePath();
    };
    fieldRig(
      canvas,
      (r) => {
        gap = r.w < 576 ? 84 : 120;
        stars = [];
        for (let y = gap / 2; y < r.h + gap; y += gap * 0.5) {
          const odd = Math.round(y / (gap * 0.5)) % 2;
          for (let x = (odd ? gap / 2 : 0); x < r.w + gap; x += gap) stars.push({ x, y, lamp: 0, s: gap * (odd ? 0.2 : 0.3) });
        }
        waves = [];
      },
      (r, dt, now) => {
        const ctx = r.ctx;
        const t = r.still ? 0 : now / 1000;
        if (!r.still && now > next) {
          next = now + 500 + Math.random() * 700;
          const s = stars[Math.floor(Math.random() * stars.length)];
          if (s && !r.inMask(s.x, s.y, 20)) s.lamp = 1;
        }
        // the sweep: a band of light moving slowly left to right
        const sweep = ((t * 60) % (r.w + 600)) - 300;
        waves = waves.filter((w) => (now - w.t0) / 1000 < 2.2);
        ctx.lineWidth = 1;
        stars.forEach((s) => {
          let a = 0.06;
          const dx = s.x - sweep;
          a += Math.max(0, 1 - Math.abs(dx) / 260) * 0.12;
          if (r.me.active) a += Math.max(0, 1 - Math.hypot(r.me.x - s.x, r.me.y - s.y) / 170) * 0.5;
          waves.forEach((w) => {
            const rad = ((now - w.t0) / 1000) * 420;
            const d = Math.abs(Math.hypot(s.x - w.x, s.y - w.y) - rad);
            a += Math.max(0, 1 - d / 50) * 0.55 * Math.max(0, 1 - (now - w.t0) / 2200);
          });
          if (r.inMask(s.x, s.y, 10)) a *= 0.3;
          if (!r.still) s.lamp = Math.max(0, s.lamp - dt * 0.45);
          star(ctx, s.x, s.y, s.s);
          ctx.strokeStyle = 'rgba(' + accent + ', ' + Math.min(0.9, a).toFixed(3) + ')';
          ctx.stroke();
          if (s.lamp > 0.01) {
            const l = Math.sin(s.lamp * Math.PI) * (r.inMask(s.x, s.y, 10) ? 0.2 : 1);
            ctx.fillStyle = 'rgba(' + gold + ', ' + (l * 0.22).toFixed(3) + ')';
            ctx.fill();
            ctx.strokeStyle = 'rgba(' + gold + ', ' + (l * 0.85).toFixed(3) + ')';
            ctx.stroke();
          }
        });
      },
      (r, x, y) => waves.push({ x, y, t0: performance.now() })
    );
  }

  function initCite(canvas) {
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    const accent = getComputedStyle(canvas.parentElement).getPropertyValue('--pf-accent-rgb').trim() || '25, 194, 123';
    const FILES = ['HANDBOOK.PDF', 'CONTRACT.DOCX', 'POLICY.PDF', 'REPORT.PDF', 'RESUME.DOCX', 'MINUTES.PDF', 'BRIEF.DOCX'];
    let pages = [];
    let reads = [];
    let next = 0;
    let cite = 0;
    const make = (r, i) => ({
      x: Math.random() * r.w,
      y: 70 + Math.random() * (r.h - 140),
      vx: (Math.random() - 0.5) * 10,
      vy: (Math.random() - 0.5) * 6,
      a: (Math.random() - 0.5) * 0.3,
      s: (r.w < 576 ? 0.7 : 1) * (0.8 + Math.random() * 0.4),
      lines: Array.from({ length: 7 }, () => 0.45 + Math.random() * 0.5),
      name: FILES[i % FILES.length],
      lift: 0,
    });
    const read = (now, p) => reads.push({ p, t0: now, line: 1 + Math.floor(Math.random() * 6), n: (cite = (cite % 9) + 1) });
    fieldRig(
      canvas,
      (r) => {
        pages = Array.from({ length: Math.max(5, Math.min(12, Math.round(r.w / 130))) }, (_, i) => make(r, i));
        reads = [];
      },
      (r, dt, now) => {
        const ctx = r.ctx;
        if (!r.still && now > next && pages.length) {
          next = now + 1500 + Math.random() * 1200;
          const p = pages[Math.floor(Math.random() * pages.length)];
          if (!r.inMask(p.x, p.y, 40) && !reads.some((q) => q.p === p)) read(now, p);
        }
        pages.forEach((p) => {
          if (!r.still) {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            if (p.x < -50) p.x = r.w + 50;
            if (p.x > r.w + 50) p.x = -50;
            if (p.y < 60 || p.y > r.h - 50) p.vy *= -1;
          }
          const W = 34 * p.s;
          const H = 44 * p.s;
          const over = r.me.active && Math.abs(r.me.x - p.x) < W * 0.6 && Math.abs(r.me.y - p.y) < H * 0.6;
          p.lift += ((over ? 1 : 0) - p.lift) * 0.15;
          const rd = reads.find((q) => q.p === p);
          const faint = r.inMask(p.x, p.y, 30) ? 0.16 : 1;
          ctx.save();
          ctx.translate(p.x, p.y - p.lift * 5);
          ctx.rotate(p.a * (1 - p.lift));
          ctx.globalAlpha = faint;
          // the page with a folded corner
          ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.05 + p.lift * 0.08 + (rd ? 0.05 : 0)).toFixed(3) + ')';
          ctx.strokeStyle = rd || p.lift > 0.2 ? 'rgba(' + accent + ', 0.85)' : 'rgba(255, 255, 255, 0.28)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(-W / 2, -H / 2);
          ctx.lineTo(W / 2 - 8 * p.s, -H / 2);
          ctx.lineTo(W / 2, -H / 2 + 8 * p.s);
          ctx.lineTo(W / 2, H / 2);
          ctx.lineTo(-W / 2, H / 2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // its lines; the one being cited lights up
          p.lines.forEach((l, i) => {
            const y = -H / 2 + 9 * p.s + i * 4.8 * p.s;
            const lit = rd && rd.line === i && (now - rd.t0) / 1000 > 0.7;
            ctx.fillStyle = lit ? 'rgba(' + accent + ', 0.95)' : 'rgba(255, 255, 255, 0.22)';
            ctx.fillRect(-W / 2 + 6 * p.s, y, (W - 14 * p.s) * l, lit ? 2.4 : 1.6);
          });
          // the reading band, sweeping down
          if (rd) {
            const k = (now - rd.t0) / 700;
            if (k < 1) {
              const y = -H / 2 + k * H;
              const g = ctx.createLinearGradient(0, y - 8, 0, y);
              g.addColorStop(0, 'rgba(' + accent + ', 0)');
              g.addColorStop(1, 'rgba(' + accent + ', 0.45)');
              ctx.fillStyle = g;
              ctx.fillRect(-W / 2, y - 8, W, 8);
            }
          }
          if (p.lift > 0.3) {
            ctx.globalAlpha = faint * p.lift;
            ctx.font = '10px ' + mono;
            ctx.fillStyle = '#fff';
            ctx.fillText(p.name, W / 2 + 8, -H / 2 + 10);
          }
          ctx.restore();
        });
        // citations rising into a bubble
        reads = reads.filter((q) => {
          const t = r.still ? 1.6 : (now - q.t0) / 1000;
          if (t > 3.4) return false;
          if (t < 0.8) return true;
          const p = q.p;
          const sx = p.x + 20 * p.s;
          const sy = p.y - 22 * p.s + 9 * p.s + q.line * 4.8 * p.s;
          const bx = p.x + 54 * p.s;
          const by = p.y - 50 * p.s;
          const k = Math.min(1, (t - 0.8) / 0.6);
          const fade = t > 2.8 ? 1 - (t - 2.8) / 0.6 : 1;
          if (r.inMask(bx, by, 30)) return true;
          ctx.setLineDash([2, 3]);
          ctx.strokeStyle = 'rgba(' + accent + ', ' + (0.6 * fade).toFixed(3) + ')';
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + (bx - sx) * k, sy + (by - sy) * k);
          ctx.stroke();
          ctx.setLineDash([]);
          if (k >= 1) {
            // the answer bubble with its citation number
            ctx.globalAlpha = fade;
            ctx.fillStyle = 'rgba(' + accent + ', 0.18)';
            ctx.strokeStyle = 'rgba(' + accent + ', 0.9)';
            ctx.beginPath();
            ctx.moveTo(bx - 4, by + 9);
            ctx.lineTo(bx - 10, by + 15);
            ctx.lineTo(bx - 10, by + 9);
            ctx.lineTo(bx - 14, by + 9);
            ctx.lineTo(bx - 14, by - 9);
            ctx.lineTo(bx + 30, by - 9);
            ctx.lineTo(bx + 30, by + 9);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
            ctx.fillRect(bx - 9, by - 3, 18, 1.6);
            ctx.fillRect(bx - 9, by + 2, 12, 1.6);
            ctx.font = '9px ' + mono;
            ctx.fillStyle = 'rgba(' + accent + ', 1)';
            ctx.fillText('[' + q.n + ']', bx + 13, by + 3);
            ctx.globalAlpha = 1;
          }
          return true;
        });
      },
      (r, x, y) => {
        if (!pages.length) return;
        const p = pages.slice().sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
        reads = reads.filter((q) => q.p !== p);
        read(performance.now(), p);
      }
    );
  }

  function initRoutes(canvas) {
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    const accent = getComputedStyle(canvas.parentElement).getPropertyValue('--pf-accent-rgb').trim() || '235, 35, 45';
    const sky = '120, 160, 255';
    const CODES = ['DEL', 'DXB', 'DUB', 'DOH', 'GOI', 'KNU', 'KUL', 'DPS', 'LHR', 'BOM', 'SIN', 'IST'];
    let cities = [];
    let flights = [];
    let tags = [];
    let next = 0;
    const arc = (a, b) => {
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2 - Math.hypot(b.x - a.x, b.y - a.y) * 0.28;
      return { mx, my };
    };
    const fly = (now, a, b) => flights.push({ a, b, t0: now, dur: 1800 + Math.hypot(b.x - a.x, b.y - a.y) * 3 });
    fieldRig(
      canvas,
      (r) => {
        const n = Math.max(6, Math.min(12, Math.round(r.w / 120)));
        cities = [];
        for (let i = 0; i < n * 4 && cities.length < n; i++) {
          const c = { x: 30 + Math.random() * (r.w - 60), y: 80 + Math.random() * (r.h - 140), code: CODES[cities.length % CODES.length] };
          if (cities.every((d) => Math.hypot(d.x - c.x, d.y - c.y) > 110)) cities.push(c);
        }
        flights = [];
        tags = [];
      },
      (r, dt, now) => {
        const ctx = r.ctx;
        if (!r.still && now > next && cities.length > 1) {
          next = now + 900 + Math.random() * 900;
          const a = cities[Math.floor(Math.random() * cities.length)];
          const b = cities.filter((c) => c !== a)[Math.floor(Math.random() * (cities.length - 1))];
          fly(now, a, b);
        }
        // the network
        ctx.lineWidth = 1;
        for (let i = 0; i < cities.length; i++) {
          const a = cities[i];
          const b = cities[(i + 1) % cities.length];
          const { mx, my } = arc(a, b);
          if (r.inMask(mx, my, 20)) continue;
          ctx.strokeStyle = 'rgba(' + sky + ', 0.1)';
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.quadraticCurveTo(mx, my, b.x, b.y);
          ctx.stroke();
        }
        flights = flights.filter((f) => {
          const k = r.still ? 0.55 : (now - f.t0) / f.dur;
          if (k > 1) {
            tags.push({ c: f.b, t0: now, fare: 'Rs ' + (2 + Math.floor(Math.random() * 45)) + ',' + String(Math.floor(Math.random() * 999)).padStart(3, '0') });
            return false;
          }
          const { mx, my } = arc(f.a, f.b);
          const faint = r.inMask(mx, my, 30) ? 0.2 : 1;
          ctx.setLineDash([3, 5]);
          ctx.strokeStyle = 'rgba(' + accent + ', ' + (0.55 * faint).toFixed(3) + ')';
          ctx.beginPath();
          ctx.moveTo(f.a.x, f.a.y);
          ctx.quadraticCurveTo(mx, my, f.b.x, f.b.y);
          ctx.stroke();
          ctx.setLineDash([]);
          const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          const x = (1 - e) * (1 - e) * f.a.x + 2 * (1 - e) * e * mx + e * e * f.b.x;
          const y = (1 - e) * (1 - e) * f.a.y + 2 * (1 - e) * e * my + e * e * f.b.y;
          const dx = 2 * (1 - e) * (mx - f.a.x) + 2 * e * (f.b.x - mx);
          const dy = 2 * (1 - e) * (my - f.a.y) + 2 * e * (f.b.y - my);
          if (r.inMask(x, y, 8)) return true;
          // a small plane, nose along its path
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(Math.atan2(dy, dx));
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.moveTo(8, 0);
          ctx.lineTo(-6, -2);
          ctx.lineTo(-6, 2);
          ctx.closePath();
          ctx.fill();
          ctx.fillRect(-2, -6, 3, 12);
          ctx.fillRect(-7, -3, 2, 6);
          ctx.restore();
          return true;
        });
        // cities
        cities.forEach((c) => {
          const faint = r.inMask(c.x, c.y, 16) ? 0.2 : 1;
          const over = r.me.active && Math.hypot(r.me.x - c.x, r.me.y - c.y) < 18;
          ctx.globalAlpha = faint;
          ctx.fillStyle = over ? 'rgba(' + accent + ', 1)' : 'rgba(' + sky + ', 0.7)';
          ctx.beginPath();
          ctx.arc(c.x, c.y, over ? 4.5 : 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(' + sky + ', 0.3)';
          ctx.beginPath();
          ctx.arc(c.x, c.y, 8, 0, Math.PI * 2);
          ctx.stroke();
          if (r.w > 575 || over) {
            ctx.font = '10px ' + mono;
            ctx.fillStyle = 'rgba(255, 255, 255, ' + (over ? 1 : 0.45) + ')';
            ctx.fillText(c.code, c.x + 11, c.y + 4);
          }
          ctx.globalAlpha = 1;
        });
        // fares rising from the city it landed in
        tags = tags.filter((g) => {
          const k = (now - g.t0) / 1600;
          if (k > 1) return false;
          if (r.inMask(g.c.x, g.c.y, 30)) return true;
          ctx.globalAlpha = Math.sin(k * Math.PI);
          ctx.font = '600 10px ' + mono;
          const w = ctx.measureText(g.fare).width + 12;
          const y = g.c.y - 18 - k * 14;
          ctx.fillStyle = 'rgba(' + accent + ', 0.9)';
          ctx.fillRect(g.c.x - w / 2, y - 11, w, 16);
          ctx.fillStyle = '#fff';
          ctx.fillText(g.fare, g.c.x - w / 2 + 6, y + 1);
          ctx.globalAlpha = 1;
          return true;
        });
      },
      (r, x, y) => {
        if (cities.length < 2) return;
        const s = cities.slice().sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
        fly(performance.now(), s[0], s[s.length - 1]);
      }
    );
  }

  function initWidgets(canvas) {
    const accent = getComputedStyle(canvas.parentElement).getPropertyValue('--pf-accent-rgb').trim() || '123, 31, 232';
    const blue = '31, 78, 168';
    const pink = '232, 36, 91';
    const TYPES = ['bars', 'line', 'ring', 'kpi'];
    let tiles = [];
    let next = 0;
    const make = (x, y, w, h) => ({ x, y, w, h, type: TYPES[Math.floor(Math.random() * 4)], seed: Math.random() * 10, flip: 0, lift: 0 });
    fieldRig(
      canvas,
      (r) => {
        const s = r.w < 576 ? 70 : 96;
        tiles = [];
        for (let y = 70; y < r.h - s * 0.6; y += s * 0.9 + 14) {
          for (let x = 16 + (Math.round(y / s) % 2) * s * 0.5; x < r.w - s; x += s * 1.25 + 14) {
            if (Math.random() < 0.72) tiles.push(make(x, y, s * 1.25, s * 0.9));
          }
        }
      },
      (r, dt, now) => {
        const ctx = r.ctx;
        const t = r.still ? 0 : now / 1000;
        if (!r.still && now > next && tiles.length) {
          next = now + 900;
          const k = tiles[Math.floor(Math.random() * tiles.length)];
          k.type = TYPES[(TYPES.indexOf(k.type) + 1) % 4];
          k.flip = 1;
        }
        tiles.forEach((k) => {
          const cx = k.x + k.w / 2;
          const cy = k.y + k.h / 2;
          if (r.inMask(cx, cy, k.w * 0.4)) return;
          const over = r.me.active && r.me.x > k.x && r.me.x < k.x + k.w && r.me.y > k.y && r.me.y < k.y + k.h;
          k.lift += ((over ? 1 : 0) - k.lift) * 0.15;
          if (!r.still) k.flip = Math.max(0, k.flip - dt * 2.5);
          const a = 0.55 + k.lift * 0.45;
          ctx.save();
          ctx.translate(0, -k.lift * 4);
          ctx.globalAlpha = a * (1 - k.flip * 0.7);
          ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.035 + k.lift * 0.04) + ')';
          ctx.strokeStyle = over ? 'rgba(' + accent + ', 0.7)' : 'rgba(255, 255, 255, 0.08)';
          ctx.lineWidth = 1;
          ctx.fillRect(k.x, k.y, k.w, k.h);
          ctx.strokeRect(k.x + 0.5, k.y + 0.5, k.w - 1, k.h - 1);
          const px = k.x + 10;
          const py = k.y + 10;
          const pw = k.w - 20;
          const ph = k.h - 20;
          if (k.type === 'bars') {
            const n = 7;
            for (let i = 0; i < n; i++) {
              const v = 0.25 + 0.7 * Math.abs(Math.sin(k.seed + i * 1.3 + t * 0.6));
              ctx.fillStyle = 'rgba(' + (i % 2 ? pink : blue) + ', 0.85)';
              const bw = pw / n - 3;
              ctx.fillRect(px + i * (pw / n), py + ph * (1 - v), bw, ph * v);
            }
          } else if (k.type === 'line') {
            ctx.strokeStyle = 'rgba(' + accent + ', 0.95)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            for (let i = 0; i <= 12; i++) {
              const v = 0.5 + 0.4 * Math.sin(k.seed + i * 0.8 + t * 0.8);
              const x = px + (pw * i) / 12;
              const y = py + ph * (1 - v);
              i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
            }
            ctx.stroke();
          } else if (k.type === 'ring') {
            const v = 0.3 + 0.6 * Math.abs(Math.sin(k.seed + t * 0.4));
            const rr = Math.min(pw, ph) / 2 - 2;
            ctx.lineWidth = 5;
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
            ctx.beginPath();
            ctx.arc(k.x + k.w / 2, k.y + k.h / 2, rr, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = 'rgba(' + accent + ', 0.95)';
            ctx.beginPath();
            ctx.arc(k.x + k.w / 2, k.y + k.h / 2, rr, -Math.PI / 2, -Math.PI / 2 + v * Math.PI * 2);
            ctx.stroke();
          } else {
            ctx.fillStyle = 'rgba(' + accent + ', 0.95)';
            ctx.beginPath();
            ctx.arc(px + 9, py + 9, 9, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
            ctx.fillRect(px + 24, py + 3, pw * 0.4, 3);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
            ctx.fillRect(px + 24, py + 11, pw * (0.35 + 0.2 * Math.abs(Math.sin(k.seed + t * 0.5))), 5);
            ctx.fillStyle = 'rgba(20, 199, 138, 0.8)';
            ctx.fillRect(px, py + ph - 4, pw * 0.25, 3);
          }
          ctx.restore();
        });
      },
      (r, x, y) => {
        tiles.forEach((k) => {
          if (Math.hypot(k.x + k.w / 2 - x, k.y + k.h / 2 - y) < 220) {
            k.type = TYPES[Math.floor(Math.random() * 4)];
            k.flip = 1;
          }
        });
      }
    );
  }

  // Iconic template: wireframe page tiles; one at a time swaps to another layout (classic, creative, personal)
  function initLayouts(canvas) {
    const accent = getComputedStyle(canvas.parentElement).getPropertyValue('--pf-accent-rgb').trim() || '214, 160, 38';
    let tiles = [];
    let next = 0;
    let waves = [];
    const page = (ctx, x, y, w, h, type) => {
      ctx.strokeRect(x, y, w, h);
      ctx.beginPath();
      ctx.moveTo(x, y + h * 0.14); ctx.lineTo(x + w, y + h * 0.14); // header bar
      if (type === 0) { // classic: hero band + three columns
        ctx.rect(x + w * 0.08, y + h * 0.24, w * 0.84, h * 0.3);
        for (let k = 0; k < 3; k++) ctx.rect(x + w * (0.08 + k * 0.29), y + h * 0.64, w * 0.25, h * 0.24);
      } else if (type === 1) { // creative: big split hero
        ctx.rect(x + w * 0.08, y + h * 0.24, w * 0.4, h * 0.64);
        for (let k = 0; k < 4; k++) { ctx.moveTo(x + w * 0.56, y + h * (0.3 + k * 0.14)); ctx.lineTo(x + w * (0.92 - (k % 2) * 0.12), y + h * (0.3 + k * 0.14)); }
      } else { // personal: portrait circle + text lines
        ctx.moveTo(x + w * 0.5 + h * 0.16, y + h * 0.42);
        ctx.arc(x + w * 0.5, y + h * 0.42, h * 0.16, 0, Math.PI * 2);
        for (let k = 0; k < 2; k++) { ctx.moveTo(x + w * (0.22 + k * 0.08), y + h * (0.72 + k * 0.1)); ctx.lineTo(x + w * (0.78 - k * 0.08), y + h * (0.72 + k * 0.1)); }
      }
      ctx.stroke();
    };
    fieldRig(
      canvas,
      (r) => {
        const tw = r.w < 576 ? 78 : 110;
        const th = tw * 0.72;
        const gx = tw * 0.35;
        tiles = [];
        for (let y = 18; y < r.h; y += th + gx) {
          for (let x = 18 + ((y / (th + gx)) % 2 ? tw * 0.5 : 0); x < r.w; x += tw + gx) tiles.push({ x, y, w: tw, h: th, type: Math.floor(Math.random() * 3), lamp: 0 });
        }
        waves = [];
      },
      (r, dt, now) => {
        const ctx = r.ctx;
        if (!r.still && now > next) {
          next = now + 600 + Math.random() * 800;
          const k = tiles[Math.floor(Math.random() * tiles.length)];
          if (k) { k.type = (k.type + 1) % 3; k.lamp = 1; }
        }
        waves = waves.filter((w) => now - w.t0 < 2000);
        ctx.lineWidth = 1;
        tiles.forEach((k) => {
          const cx = k.x + k.w / 2;
          const cy = k.y + k.h / 2;
          let a = 0.07 + k.lamp * 0.6;
          if (r.me.active) a += Math.max(0, 1 - Math.hypot(r.me.x - cx, r.me.y - cy) / 180) * 0.45;
          waves.forEach((w) => {
            const rad = ((now - w.t0) / 1000) * 380;
            a += Math.max(0, 1 - Math.abs(Math.hypot(cx - w.x, cy - w.y) - rad) / 60) * 0.5 * (1 - (now - w.t0) / 2000);
          });
          if (r.inMask(cx, cy, 10)) a *= 0.3;
          if (!r.still) k.lamp = Math.max(0, k.lamp - dt * 0.5);
          ctx.strokeStyle = 'rgba(' + accent + ', ' + Math.min(0.85, a).toFixed(3) + ')';
          page(ctx, k.x, k.y, k.w, k.h, k.type);
        });
      },
      (r, x, y) => waves.push({ x, y, t0: performance.now() })
    );
  }

  // Prayer app: the sun travels its arc through the five prayer times; stars come out at either end of the day
  function initPrayer(canvas) {
    const accent = getComputedStyle(canvas.parentElement).getPropertyValue('--pf-accent-rgb').trim() || '34, 168, 190';
    const gold = '244, 211, 58';
    const TIMES = [['FAJR', 0.04], ['DHUHR', 0.5], ['ASR', 0.68], ['MAGHRIB', 0.94], ['ISHA', 1]];
    let stars = [];
    let arc = null;
    let lit = [0, 0, 0, 0, 0];
    let pulses = [];
    const at = (u) => {
      const a = Math.PI + u * Math.PI; // left horizon to right horizon
      return { x: arc.cx + Math.cos(a) * arc.rx, y: arc.cy + Math.sin(a) * arc.ry };
    };
    fieldRig(
      canvas,
      (r) => {
        arc = { cx: r.w * 0.5, cy: r.h * 0.92, rx: r.w * 0.46, ry: r.h * 0.74 };
        stars = Array.from({ length: Math.round((r.w * r.h) / 9000) }, () => ({ x: Math.random() * r.w, y: Math.random() * r.h * 0.85, p: Math.random() * 6.3, s: 0.6 + Math.random() * 1.2 }));
        pulses = [];
      },
      (r, dt, now) => {
        const ctx = r.ctx;
        const t = r.still ? 0.3 : (now / 14000) % 1.25; // a day, then a short night
        const u = Math.min(1, t);
        const night = t > 1 ? 1 : Math.max(0, 1 - Math.min(u, 1 - u) * 8);
        stars.forEach((s) => {
          const a = (0.08 + night * 0.5) * (0.6 + Math.sin(now / 700 + s.p) * 0.4);
          ctx.fillStyle = 'rgba(255, 255, 255, ' + (r.inMask(s.x, s.y, 6) ? a * 0.3 : a).toFixed(3) + ')';
          ctx.fillRect(s.x, s.y, s.s, s.s);
        });
        // the path of the sun
        ctx.setLineDash([3, 7]);
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(' + accent + ', 0.22)';
        ctx.beginPath();
        ctx.ellipse(arc.cx, arc.cy, arc.rx, arc.ry, 0, Math.PI, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '600 10px ' + (getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace');
        TIMES.forEach(([name, v], i) => {
          const p = at(v);
          if (u >= v && !lit[i] && !r.still) { lit[i] = 1; pulses.push({ x: p.x, y: p.y, t0: now }); }
          if (t < 0.02) lit[i] = 0;
          const on = u >= v || r.still;
          ctx.fillStyle = 'rgba(' + (on ? gold : accent) + ', ' + (on ? 0.85 : 0.35) + ')';
          ctx.beginPath(); ctx.arc(p.x, p.y, on ? 3.5 : 2.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255, 255, 255, ' + (on ? 0.55 : 0.18) + ')';
          ctx.fillText(name, p.x + 8, p.y - 8);
        });
        pulses = pulses.filter((q) => now - q.t0 < 1600);
        pulses.forEach((q) => {
          const k = (now - q.t0) / 1600;
          ctx.strokeStyle = 'rgba(' + gold + ', ' + (0.6 * (1 - k)).toFixed(3) + ')';
          ctx.beginPath(); ctx.arc(q.x, q.y, 6 + k * 46, 0, Math.PI * 2); ctx.stroke();
        });
        if (t <= 1) {
          const p = at(u);
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 34);
          g.addColorStop(0, 'rgba(' + gold + ', 0.55)');
          g.addColorStop(1, 'rgba(' + gold + ', 0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(p.x, p.y, 34, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(' + gold + ', 0.95)';
          ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
        }
        if (r.me.active) {
          ctx.strokeStyle = 'rgba(' + accent + ', 0.35)';
          ctx.beginPath(); ctx.arc(r.me.x, r.me.y, 26, 0, Math.PI * 2); ctx.stroke();
        }
      },
      (r, x, y) => pulses.push({ x, y, t0: performance.now() })
    );
  }

  if (!('ResizeObserver' in window) || !('IntersectionObserver' in window)) return;
  const FIELDS = { assets: initField, days: initDays, controls: initControls, network: initNetwork, dispatch: initDispatch, routes: initRoutes, orbit: initOrbit, cases: initCases, gates: initGates, radar: initRadar, wheels: initWheels, ladder: initLadder, gantt: initGantt, shield: initShield, heat: initHeat, sketch: initSketch, vcards: initVcards, flutter: initFlutter, lanes: initLanes, isobars: initIsobars, kitchens: initKitchens, girih: initGirih, cite: initCite, widgets: initWidgets, layouts: initLayouts, prayer: initPrayer };
  $$('[data-wk-field]').forEach((canvas) => {
    const init = FIELDS[canvas.dataset.wkField];
    if (init) init(canvas);
  });
})();
