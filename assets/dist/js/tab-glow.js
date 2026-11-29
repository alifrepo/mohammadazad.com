/*!
 * Tab frame light (index.html)
 * Every few seconds one beam of light runs around the outline of the tab bar and the tab panel as a single
 * line: along the panel's top edge, up and over the tab bar, back down and on round the panel. The beam is a
 * gradient: a bright head with a tail that fades out. The outline follows the frames' Alfuix chamfered
 * corners (al-corner-all-26 on the bar, al-corner-all-12 on the panel). Reduced motion: no beam.
 *
 * © 2026 Mohammad Azad
 */
(function () {
  'use strict';
  if (!window.matchMedia('(prefers-reduced-motion: no-preference)').matches) return;
  const host = document.querySelector('.al-fui-tabs');
  const panel = document.getElementById('pills-tabContent');
  const bar = document.getElementById('desktopTab');
  if (!host || !panel) return;
  const rgb = (getComputedStyle(document.documentElement).getPropertyValue('--bs-primary-rgb') || '89, 255, 192').trim();

  const PAD = 16; // room for the glow outside the frame
  const CYCLE = 5; // seconds per lap (== RUN, so the beam runs continuously with no dead pause)
  const RUN = 5; // seconds one lap takes
  const TAIL = 0.16; // tail length, as a share of the outline

  const cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = `position:absolute;left:${-PAD}px;top:${-PAD}px;pointer-events:none;z-index:4;`;
  host.appendChild(cv);
  const ctx = cv.getContext('2d');
  let pts = [];
  let lens = [];
  let total = 1;
  let dpr = 1;

  // chamfered outline of a box, clockwise from the top-left, as points
  const chamfer = (x, y, w, h, c) => [
    [x + c, y], [x + w - c, y], [x + w, y + c], [x + w, y + h - c],
    [x + w - c, y + h], [x + c, y + h], [x, y + h - c], [x, y + c],
  ];
  // where the bar's left or right side crosses the line y (on its chamfers or its straight side)
  const sideAt = (b, c, y, left) => {
    const top = b.y + c;
    const bot = b.y + b.h - c;
    let off = 0;
    if (y < top) off = c - (y - b.y);
    else if (y > bot) off = y - bot;
    return left ? b.x + off : b.x + b.w - off;
  };

  const build = () => {
    const hr = host.getBoundingClientRect();
    const rel = (el) => { const r = el.getBoundingClientRect(); return { x: r.left - hr.left, y: r.top - hr.top, w: r.width, h: r.height }; };
    const p = rel(panel);
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    cv.width = Math.round((hr.width + PAD * 2) * dpr);
    cv.height = Math.round((hr.height + PAD * 2) * dpr);
    cv.style.width = `${hr.width + PAD * 2}px`;
    cv.style.height = `${hr.height + PAD * 2}px`;
    const i = 0.5; // on the 1px border
    const P = chamfer(p.x + i, p.y + i, p.w - 1, p.h - 1, 12);
    const b = bar && bar.offsetWidth ? rel(bar) : null;
    if (b && b.y < p.y && b.y + b.h > p.y) {
      // the panel's top edge, broken by the bar: go over the bar between the two crossing points
      const B = { x: b.x + i, y: b.y + i, w: b.w - 1, h: b.h - 1 };
      const c = Math.min(26, B.h / 2);
      const y = P[0][1];
      const xl = sideAt(B, c, y, true);
      const xr = sideAt(B, c, y, false);
      const over = [[xl, y]];
      if (y > B.y + c) over.push([B.x, Math.min(y, B.y + B.h - c)], [B.x, B.y + c]);
      over.push([B.x + c, B.y], [B.x + B.w - c, B.y]);
      if (y > B.y + c) over.push([B.x + B.w, B.y + c], [B.x + B.w, Math.min(y, B.y + B.h - c)]);
      over.push([xr, y]);
      pts = [P[0], ...over, ...P.slice(1), P[0]];
    } else {
      pts = [...P, P[0]];
    }
    lens = [];
    total = 0;
    for (let k = 0; k < pts.length - 1; k++) {
      const l = Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]);
      lens.push(l);
      total += l;
    }
    total = total || 1;
  };
  // point at a share u (0..1) of the way round
  const at = (u) => {
    let d = (((u % 1) + 1) % 1) * total;
    for (let k = 0; k < lens.length; k++) {
      if (d <= lens[k]) {
        const t = lens[k] ? d / lens[k] : 0;
        return [pts[k][0] + (pts[k + 1][0] - pts[k][0]) * t, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * t];
      }
      d -= lens[k];
    }
    return pts[pts.length - 1];
  };

  const STEPS = 60;
  let t0 = 0;
  let lastDpr = window.devicePixelRatio || 1;
  const frame = (now) => {
    if (!t0) t0 = now;
    // browser zoom changes devicePixelRatio: rebuild so the beam stays correctly sized, placed and animating at any zoom
    const curDpr = window.devicePixelRatio || 1;
    if (Math.abs(curDpr - lastDpr) > 0.01) { lastDpr = curDpr; build(); }
    const t = ((now - t0) / 1000) % CYCLE;
    ctx.setTransform(dpr, 0, 0, dpr, PAD * dpr, PAD * dpr);
    ctx.clearRect(-PAD, -PAD, cv.width, cv.height);
    if (t < RUN && pts.length) {
      const k = t / RUN;
      const head = k * (1 + TAIL); // the tail runs off the end too
      const fade = Math.min(1, t / 0.25, (RUN - t) / 0.25);
      ctx.lineCap = 'round';
      // tail to head: each step brighter and thicker, so the beam reads as a gradient
      for (let s = 0; s < STEPS; s++) {
        const a0 = head - TAIL + (TAIL * s) / STEPS;
        const a1 = head - TAIL + (TAIL * (s + 1)) / STEPS;
        if (a1 < 0 || a0 > 1) continue;
        const p0 = at(Math.max(0, a0));
        const p1 = at(Math.min(1, a1));
        const q = (s + 1) / STEPS;
        ctx.strokeStyle = `rgba(${rgb}, ${(q * q * fade).toFixed(3)})`;
        ctx.lineWidth = 0.8 + q * 1.4;
        ctx.shadowColor = `rgba(${rgb}, ${(q * fade).toFixed(3)})`;
        ctx.shadowBlur = 4 + q * 10;
        ctx.beginPath();
        ctx.moveTo(p0[0], p0[1]);
        ctx.lineTo(p1[0], p1[1]);
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
    }
    requestAnimationFrame(frame);
  };

  build();
  setTimeout(() => requestAnimationFrame(frame), 1500);
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(build);
    ro.observe(host);
    ro.observe(panel);
    if (bar) ro.observe(bar);
  }
  window.addEventListener('resize', build);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', build);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(build);
})();
