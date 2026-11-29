// The intro starfield: drifting, twinkling stars behind the intro text that part round the cursor, link into a small
// constellation, move with the scroll and send a shooting star on a click. Runs only while the intro is on screen.
(function () {
  const sec = document.getElementById('intro');
  if (!sec) return;
  const cv = document.createElement('canvas');
  cv.className = 'ab-space-fx position-absolute w-100 h-100 pe-none';
  cv.setAttribute('aria-hidden', 'true');
  sec.prepend(cv);
  const ctx = cv.getContext('2d');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DENSITY = 3000;          // one star per this many px² (smaller = more stars)
  const REACH = 130;             // cursor radius (px) for the constellation lines and the push
  let W = 0, H = 0, stars = [], shooters = [], visible = false, raf = 0, last = 0;
  const mouse = { x: -1e4, y: -1e4, sx: 0, sy: 0 };
  const cyber = () => document.body.classList.contains('ab-cyber');

  function seed() {
    const n = Math.round(Math.min(480, (W * H) / DENSITY));
    stars = Array.from({ length: n }, () => {
      const z = Math.random(), k = Math.random();
      return { x: Math.random() * W, y: Math.random() * H, z, r: 0.35 + z * 1.5, ph: Math.random() * 6.28, sp: 0.6 + Math.random() * 1.6,
        ox: 0, oy: 0, tint: k < 0.14 ? '170,200,255' : k < 0.22 ? '255,226,184' : '255,255,255' };
    });
  }
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = sec.clientWidth; H = sec.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed();
    if (reduce || !visible) draw(0, 0);
  }
  function shoot(x, y) {
    const a = Math.PI * (0.78 + Math.random() * 0.12), v = 9 + Math.random() * 5;
    shooters.push({ x: x ?? Math.random() * W * 0.8 + W * 0.2, y: y ?? Math.random() * H * 0.4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1 });
  }
  function draw(t, dt) {
    ctx.clearRect(0, 0, W, H);
    const cy = cyber();
    const scroll = Math.max(0, -sec.getBoundingClientRect().top);         // px scrolled into the intro
    mouse.sx += ((mouse.x > -1e3 ? mouse.x - W / 2 : 0) - mouse.sx) * 0.04;  // smoothed for parallax
    mouse.sy += ((mouse.y > -1e3 ? mouse.y - H / 2 : 0) - mouse.sy) * 0.04;
    const near = [];
    for (const s of stars) {
      if (!reduce) { s.x -= (0.02 + 0.1 * s.z) * dt; s.y -= (0.01 + 0.04 * s.z) * dt; }     // slow drift
      let px = s.x - mouse.sx * 0.03 * s.z, py = s.y - mouse.sy * 0.03 * s.z - scroll * 0.25 * s.z;
      px = ((px % W) + W) % W; py = ((py % H) + H) % H;
      const dx = px - mouse.x, dy = py - mouse.y, d = Math.hypot(dx, dy);
      if (d < REACH && d > 0.1 && !reduce) { const f = (1 - d / REACH) * 2.2 * (0.4 + s.z); s.ox += (dx / d) * f; s.oy += (dy / d) * f; }
      s.ox *= 0.9; s.oy *= 0.9;
      px += s.ox; py += s.oy;
      const tw = reduce ? 0.8 : 0.5 + 0.5 * Math.sin(t * 0.001 * s.sp + s.ph);
      const a = (0.25 + 0.75 * tw) * (0.35 + 0.65 * s.z);
      ctx.fillStyle = `rgba(${cy ? '120,240,255' : s.tint},${a})`;
      ctx.beginPath(); ctx.arc(px, py, s.r * (0.8 + 0.3 * tw), 0, 6.283); ctx.fill();
      if (s.z > 0.82) { ctx.fillStyle = `rgba(${cy ? '120,240,255' : s.tint},${a * 0.07})`; ctx.beginPath(); ctx.arc(px, py, s.r * 3.2, 0, 6.283); ctx.fill(); }
      if (d < REACH * 1.6 && s.z > 0.3) near.push({ x: px, y: py, d });
    }
    // constellation: link the stars nearest the cursor to it and to each other
    near.sort((p, q) => p.d - q.d);
    const pts = near.slice(0, 12);
    ctx.lineWidth = 0.7;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], al = 0.35 * (1 - p.d / (REACH * 1.6));
      ctx.strokeStyle = cy ? `rgba(0,229,255,${al})` : `rgba(255,255,255,${al})`;
      ctx.beginPath(); ctx.moveTo(mouse.x, mouse.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      for (let j = i + 1; j < pts.length; j++) {
        const q = pts[j], dd = Math.hypot(p.x - q.x, p.y - q.y);
        if (dd < 90) { ctx.strokeStyle = cy ? `rgba(0,229,255,${0.25 * (1 - dd / 90)})` : `rgba(255,255,255,${0.2 * (1 - dd / 90)})`; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
      }
    }
    // shooting stars
    if (!reduce && Math.random() < 0.0035 * dt) shoot();
    shooters = shooters.filter((m) => m.life > 0);
    for (const m of shooters) {
      m.x += m.vx * dt * 0.6; m.y += m.vy * dt * 0.6; m.life -= 0.012 * dt;
      const tx = m.x - m.vx * 9, ty = m.y - m.vy * 9;
      const g = ctx.createLinearGradient(m.x, m.y, tx, ty);
      g.addColorStop(0, cy ? `rgba(120,240,255,${m.life})` : `rgba(255,255,255,${m.life})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = g; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(tx, ty); ctx.stroke();
    }
  }
  function loop(now) {
    const dt = Math.min(3, (now - (last || now)) / 16.67);
    last = now;
    draw(now, dt);
    raf = visible ? requestAnimationFrame(loop) : 0;
  }
  sec.addEventListener('pointermove', (e) => { const r = sec.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; }, { passive: true });
  sec.addEventListener('pointerleave', () => { mouse.x = mouse.y = -1e4; });
  sec.addEventListener('click', (e) => { if (e.target.closest('button, a')) return; const r = sec.getBoundingClientRect(); shoot(e.clientX - r.left, e.clientY - r.top); });
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting && !reduce;
    if (visible && !raf) { last = 0; raf = requestAnimationFrame(loop); }
  }).observe(sec);
  new ResizeObserver(resize).observe(sec);
  resize();
})();
