/**
 * Interactive particles — pollen and worker bees.
 * Moving the pointer leaves a soft trail of golden pollen; a click releases a ring of
 * hexagon sparks and a little worker bee that flies off to gather more.
 * Drawn on its own small 2D canvas (behind the content, above the background), so the
 * WebGL scenes and the particle text reveals are untouched. Off for touch-only devices
 * and reduced motion, and it sleeps whenever nothing is moving.
 */
const TAU = Math.PI * 2;
const COLOURS = ['#FFD66B', '#FFB800', '#FDE68A', '#F0ABFC', '#7DD3FC'];
const MAX = 220;

export function initPollen({ reducedMotion }) {
  if (reducedMotion || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const canvas = document.createElement('canvas');
  canvas.id = 'kb-pollen';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1, raf = 0, last = 0;
  const dots = [], sparks = [], bees = [];
  let px = -1, py = -1;

  function size() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  size();
  window.addEventListener('resize', size);

  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const blocked = (el) => el?.closest?.('input, textarea, select, .modal, .lightbox, .ctx-menu, .tourbar');

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || document.hidden) return;
    const x = e.clientX, y = e.clientY;
    const d = px < 0 ? 0 : Math.hypot(x - px, y - py);
    px = x; py = y;
    // more pollen the faster you move (but never a flood)
    const n = Math.min(3, Math.floor(d / 14));
    for (let i = 0; i < n && dots.length < MAX; i++) {
      dots.push({
        x: x + (Math.random() - 0.5) * 6, y: y + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 0.35, vy: 0.15 + Math.random() * 0.35,
        r: 0.8 + Math.random() * 1.6, life: 1, decay: 0.012 + Math.random() * 0.012,
        c: COLOURS[(Math.random() * 3) | 0]
      });
    }
    if (n) wake();
  }, { passive: true });

  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || blocked(e.target)) return;
    if (document.body.classList.contains('nature-open')) return;
    const x = e.clientX, y = e.clientY;
    // ring of hexagon sparks
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + Math.random() * 0.2, sp = 1.6 + Math.random() * 1.8;
      sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 2.5 + Math.random() * 2.5, rot: Math.random() * TAU, life: 1, c: COLOURS[i % COLOURS.length] });
    }
    // a worker bee flies off (at most a few at a time)
    if (bees.length < 6) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
      bees.push({ x, y, a, sp: 2.2 + Math.random() * 1.2, t: 0, life: 1, wob: Math.random() * TAU });
    }
    wake();
  });

  function hex(x, y, r, rot) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) { const a = rot + i * Math.PI / 3; const qx = x + Math.cos(a) * r, qy = y + Math.sin(a) * r; i ? ctx.lineTo(qx, qy) : ctx.moveTo(qx, qy); }
    ctx.closePath();
  }
  function drawBee(b) {
    const s = 7;
    const dir = Math.atan2(Math.sin(b.a), Math.cos(b.a));
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(dir); ctx.globalAlpha = b.life;
    const f = 0.5 + Math.sin(b.t * 50) * 0.5;
    ctx.fillStyle = 'rgba(235, 245, 255, 0.85)';
    ctx.beginPath(); ctx.ellipse(-1, -s * 0.6, s * 0.55, s * 0.32 * f + 0.6, -0.4, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-1, s * 0.6, s * 0.55, s * 0.32 * f + 0.6, 0.4, 0, TAU); ctx.fill();
    ctx.shadowColor = '#FFB800'; ctx.shadowBlur = 8;
    ctx.fillStyle = '#FFC21A'; ctx.beginPath(); ctx.ellipse(0, 0, s, s * 0.55, 0, 0, TAU); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#1a1205'; ctx.fillRect(-s * 0.4, -s * 0.52, s * 0.22, s * 1.04); ctx.fillRect(s * 0.05, -s * 0.55, s * 0.22, s * 1.1);
    ctx.beginPath(); ctx.arc(s * 0.82, 0, s * 0.32, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function tick(now) {
    const dt = Math.min(3, (now - last) / 16.67); last = now;
    ctx.clearRect(0, 0, W, H);
    // pollen
    for (let i = dots.length - 1; i >= 0; i--) {
      const p = dots[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= p.decay * dt;
      if (p.life <= 0) { dots.splice(i, 1); continue; }
      ctx.globalAlpha = p.life * 0.85; ctx.fillStyle = p.c;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
    }
    // sparks
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 0.94; s.vy *= 0.94; s.rot += 0.05 * dt; s.life -= 0.022 * dt;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      ctx.globalAlpha = s.life; ctx.strokeStyle = s.c; ctx.lineWidth = 1.4;
      hex(s.x, s.y, s.r * (0.6 + s.life * 0.6), s.rot); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // bees: a wobbly flight that curves away, leaving pollen behind
    for (let i = bees.length - 1; i >= 0; i--) {
      const b = bees[i];
      b.t += dt / 60; b.a += Math.sin(b.t * 6 + b.wob) * 0.035 * dt;
      b.x += Math.cos(b.a) * b.sp * dt; b.y += Math.sin(b.a) * b.sp * dt;
      if (b.t > 1.2) b.life -= 0.03 * dt;
      if (b.life <= 0 || b.x < -40 || b.x > W + 40 || b.y < -40 || b.y > H + 40) { bees.splice(i, 1); continue; }
      if (dots.length < MAX && Math.random() < 0.5) dots.push({ x: b.x, y: b.y, vx: 0, vy: 0.2, r: 1, life: 0.7, decay: 0.03, c: '#FFD66B' });
      drawBee(b);
    }
    ctx.globalAlpha = 1;
    raf = (dots.length || sparks.length || bees.length) ? requestAnimationFrame(tick) : 0;
    if (!raf) ctx.clearRect(0, 0, W, H);
  }
}
