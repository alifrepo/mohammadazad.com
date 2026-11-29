(function() {
  const sec = document.getElementById("intro");
  if (!sec) return;
  const cv = document.createElement("canvas");
  cv.className = "ab-space-fx position-absolute w-100 h-100 pe-none";
  cv.setAttribute("aria-hidden", "true");
  sec.prepend(cv);
  const ctx = cv.getContext("2d");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const DENSITY = 3e3;
  const REACH = 130;
  let W = 0, H = 0, stars = [], shooters = [], visible = false, raf = 0, last = 0;
  const mouse = {
    x: -1e4,
    y: -1e4,
    sx: 0,
    sy: 0
  };
  const cyber = () => document.body.classList.contains("ab-cyber");
  function seed() {
    const n = Math.round(Math.min(480, W * H / DENSITY));
    stars = Array.from({
      length: n
    }, (() => {
      const z = Math.random(), k = Math.random();
      return {
        x: Math.random() * W,
        y: Math.random() * H,
        z: z,
        r: .35 + z * 1.5,
        ph: Math.random() * 6.28,
        sp: .6 + Math.random() * 1.6,
        ox: 0,
        oy: 0,
        tint: k < .14 ? "170,200,255" : k < .22 ? "255,226,184" : "255,255,255"
      };
    }));
  }
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = sec.clientWidth;
    H = sec.clientHeight;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed();
    if (reduce || !visible) draw(0, 0);
  }
  function shoot(x, y) {
    const a = Math.PI * (.78 + Math.random() * .12), v = 9 + Math.random() * 5;
    shooters.push({
      x: x ?? Math.random() * W * .8 + W * .2,
      y: y ?? Math.random() * H * .4,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: 1
    });
  }
  function draw(t, dt) {
    ctx.clearRect(0, 0, W, H);
    const cy = cyber();
    const scroll = Math.max(0, -sec.getBoundingClientRect().top);
    mouse.sx += ((mouse.x > -1e3 ? mouse.x - W / 2 : 0) - mouse.sx) * .04;
    mouse.sy += ((mouse.y > -1e3 ? mouse.y - H / 2 : 0) - mouse.sy) * .04;
    const near = [];
    for (const s of stars) {
      if (!reduce) {
        s.x -= (.02 + .1 * s.z) * dt;
        s.y -= (.01 + .04 * s.z) * dt;
      }
      let px = s.x - mouse.sx * .03 * s.z, py = s.y - mouse.sy * .03 * s.z - scroll * .25 * s.z;
      px = (px % W + W) % W;
      py = (py % H + H) % H;
      const dx = px - mouse.x, dy = py - mouse.y, d = Math.hypot(dx, dy);
      if (d < REACH && d > .1 && !reduce) {
        const f = (1 - d / REACH) * 2.2 * (.4 + s.z);
        s.ox += dx / d * f;
        s.oy += dy / d * f;
      }
      s.ox *= .9;
      s.oy *= .9;
      px += s.ox;
      py += s.oy;
      const tw = reduce ? .8 : .5 + .5 * Math.sin(t * .001 * s.sp + s.ph);
      const a = (.25 + .75 * tw) * (.35 + .65 * s.z);
      ctx.fillStyle = `rgba(${cy ? "120,240,255" : s.tint},${a})`;
      ctx.beginPath();
      ctx.arc(px, py, s.r * (.8 + .3 * tw), 0, 6.283);
      ctx.fill();
      if (s.z > .82) {
        ctx.fillStyle = `rgba(${cy ? "120,240,255" : s.tint},${a * .07})`;
        ctx.beginPath();
        ctx.arc(px, py, s.r * 3.2, 0, 6.283);
        ctx.fill();
      }
      if (d < REACH * 1.6 && s.z > .3) near.push({
        x: px,
        y: py,
        d: d
      });
    }
    near.sort(((p, q) => p.d - q.d));
    const pts = near.slice(0, 12);
    ctx.lineWidth = .7;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], al = .35 * (1 - p.d / (REACH * 1.6));
      ctx.strokeStyle = cy ? `rgba(0,229,255,${al})` : `rgba(255,255,255,${al})`;
      ctx.beginPath();
      ctx.moveTo(mouse.x, mouse.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      for (let j = i + 1; j < pts.length; j++) {
        const q = pts[j], dd = Math.hypot(p.x - q.x, p.y - q.y);
        if (dd < 90) {
          ctx.strokeStyle = cy ? `rgba(0,229,255,${.25 * (1 - dd / 90)})` : `rgba(255,255,255,${.2 * (1 - dd / 90)})`;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.stroke();
        }
      }
    }
    if (!reduce && Math.random() < .0035 * dt) shoot();
    shooters = shooters.filter((m => m.life > 0));
    for (const m of shooters) {
      m.x += m.vx * dt * .6;
      m.y += m.vy * dt * .6;
      m.life -= .012 * dt;
      const tx = m.x - m.vx * 9, ty = m.y - m.vy * 9;
      const g = ctx.createLinearGradient(m.x, m.y, tx, ty);
      g.addColorStop(0, cy ? `rgba(120,240,255,${m.life})` : `rgba(255,255,255,${m.life})`);
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
    }
  }
  function loop(now) {
    const dt = Math.min(3, (now - (last || now)) / 16.67);
    last = now;
    draw(now, dt);
    raf = visible ? requestAnimationFrame(loop) : 0;
  }
  sec.addEventListener("pointermove", (e => {
    const r = sec.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
  }), {
    passive: true
  });
  sec.addEventListener("pointerleave", (() => {
    mouse.x = mouse.y = -1e4;
  }));
  sec.addEventListener("click", (e => {
    if (e.target.closest("button, a")) return;
    const r = sec.getBoundingClientRect();
    shoot(e.clientX - r.left, e.clientY - r.top);
  }));
  new IntersectionObserver((([en]) => {
    visible = en.isIntersecting && !reduce;
    if (visible && !raf) {
      last = 0;
      raf = requestAnimationFrame(loop);
    }
  })).observe(sec);
  new ResizeObserver(resize).observe(sec);
  resize();
})();