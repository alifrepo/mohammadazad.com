/**
 * Section screens (workflow · your AI · local-first): the module icons, the queen and the AI model
 * cells show their real artwork on top of the particles — exactly like the hero:
 *   modules / queen → the original icon; hover → a particle halo + name (click → that module)
 *   AI cells        → the provider's real logo; hover → the flower in its brand colour + name
 * Overview screen (SECTION_LINKS): the Queen and the seven modules are wired together. Glowing packets
 * travel along the links; hovering a module lights up its connections (the rest dims) and shows what
 * it works with; clicking the Queen sends a pulse out to every module; clicking a module opens it.
 * With nobody hovering, the hive highlights one module after another by itself.
 * Loading: when a section screen comes up (page load or scrolling to it), its tiles and links assemble
 * from particles together with the left-hand content (pxreveal.js); the real tiles fade in once those
 * particles have settled.
 * Positions come from the particle scenes (SECTION_TILES) through the engine's projection, so the
 * tiles sit precisely on the particle shapes and fade in once those have arrived.
 */
import { SECTION_TILES, SECTION_LINKS, MODEL_HEX } from './scenes-app.js';
import { AI_LOGOS, REAL, getFlowerSprite, hexPath } from './hero-fx.js';
import { addRevealPainter } from '../modules/pxreveal.js';
// label shape: Alfuix-style clipped corners (no rounded pills anywhere on the page)
const chamferRect = (ctx, x, y, w, h, c) => {
  ctx.moveTo(x + c, y); ctx.lineTo(x + w - c, y); ctx.lineTo(x + w, y + c); ctx.lineTo(x + w, y + h - c);
  ctx.lineTo(x + w - c, y + h); ctx.lineTo(x + c, y + h); ctx.lineTo(x, y + h - c); ctx.lineTo(x, y + c); ctx.closePath();
};

const NAMES = { queen: 'KogBee', chat: 'Chat & Conversations', project: 'Projects', design: 'Design Studio', slides: 'Slides', image: 'Image Generator', video: 'Video Generator', compress: 'Image Tools' };
const SHORT = { chat: 'Chat', project: 'Projects', design: 'Design Studio', slides: 'Slides', image: 'Image Generator', video: 'Video', compress: 'Image Tools' };
const COLOURS = { queen: '#FFB800', chat: '#00B4FF', project: '#6366F1', design: '#A855F7', slides: '#FF5E4D', image: '#10B981', video: '#06B6D4', compress: '#F59E0B' };
// the six providers shown in the AI cells (by name, from the logo set)
const PROVIDERS = ['Claude', 'OpenAI', 'Gemini', 'Mistral', 'DeepSeek', 'Grok'].map((n) => AI_LOGOS.findIndex((l) => l.name === n)).map((i) => (i < 0 ? 0 : i));
const introReveal = (v) => { const t = Math.max(0, Math.min(1, (0.1 - v) / 0.1)); return t * t * (3 - 2 * t); };
const frac = (v) => v - Math.floor(v);

// Is the pointer over real page content? Buttons, links, cards and bars count by their box; headings and
// paragraphs only where their text actually is (a heading's box can span the whole width, over the tiles).
const range = typeof document !== 'undefined' ? document.createRange() : null;
function blockedAt(x, y) {
  const under = document.elementFromPoint(x, y);
  if (!under) return false;
  if (under.closest('a, button, input, .site-header, .modal, .ctx-menu, .mod-tabs, .step-card, .why-card, .byok-step, .byok-shot, .tourbar')) return true;
  const txt = under.closest('p, h1, h2, h3, h4, li, .eyebrow');
  if (!txt || !range) return false;
  range.selectNodeContents(txt);
  for (const r of range.getClientRects()) if (x >= r.left - 4 && x <= r.right + 4 && y >= r.top - 2 && y <= r.bottom + 2) return true;
  return false;
}

export function initSectionFx({ engine, reducedMotion }) {
  if (!engine) return;
  const canvas = document.createElement('canvas');
  canvas.id = 'section-fx';
  canvas.setAttribute('aria-hidden', 'true');
  document.getElementById('hero-fx')?.after(canvas) || document.getElementById('webgl-canvas').after(canvas);
  const ctx = canvas.getContext('2d');
  let dpr = 1, last = performance.now(), time = 0, running = true;
  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
    canvas.style.width = `${innerWidth}px`; canvas.style.height = `${innerHeight}px`;
  };
  resize(); window.addEventListener('resize', resize);

  // ---- reveal gate: hide a screen's tiles while its particle reveal runs, then fade them in
  let held = reducedMotion ? null : 'boot', shownAt = -10;
  const release = () => { held = null; shownAt = time; };
  window.addEventListener('kb:screen', (e) => {
    const sc = Number(e.detail?.screen?.dataset?.scene);
    if (reducedMotion || !SECTION_TILES[sc]) return;
    held = sc;
    setTimeout(() => { if (held === sc) release(); }, 3500); // safety net
  });
  window.addEventListener('kb:px-settled', (e) => {
    if (held === null) return;
    const roots = e.detail?.roots || [];
    if (held === 'boot' || roots.some((r) => Number(r?.dataset?.scene) === held)) release();
  });
  window.addEventListener('kb:loaded', () => setTimeout(() => { if (held === 'boot') release(); }, 5000));
  document.addEventListener('kb:nature-close', () => { if (held !== null) release(); });

  // images the reveal may read back (an image that can't be read would break the whole reveal)
  const readable = new WeakMap();
  const canRead = (img) => {
    if (!img || !img.complete || !img.naturalWidth) return false;
    if (readable.has(img)) return readable.get(img);
    let ok = true;
    try { const c = document.createElement('canvas'); c.width = c.height = 2; const x = c.getContext('2d'); x.drawImage(img, 0, 0, 2, 2); x.getImageData(0, 0, 1, 1); } catch { ok = false; }
    readable.set(img, ok); return ok;
  };
  // paint this screen's tiles + links into the particle reveal (same look as the real tiles)
  addRevealPainter((g, roots) => {
    if (innerWidth < 992 || document.body.classList.contains('nature-open')) return;
    roots.forEach((root) => {
      const sc = Number(root?.dataset?.scene), tiles = SECTION_TILES[sc];
      if (!tiles || !tiles.length) return;
      const pos = tiles.map((t) => {
        const p = engine.project(t.x, t.y), q = engine.project(t.x + 1, t.y);
        const unit = Math.abs(q.x - p.x) || 40;
        return { t, p, r: t.key ? unit * t.s * 0.5 : unit * t.s * (208 / 220) * 0.5, id: t.key || `ai${t.ai}` };
      });
      const at = Object.fromEntries(pos.map((o) => [o.id, o]));
      (SECTION_LINKS[sc] || []).forEach(([a, b]) => {
        const A = at[a], B = at[b]; if (!A || !B) return;
        const grad = g.createLinearGradient(A.p.x, A.p.y, B.p.x, B.p.y);
        grad.addColorStop(0, COLOURS[a]); grad.addColorStop(1, COLOURS[b]);
        g.strokeStyle = grad; g.lineWidth = 2; g.globalAlpha = 0.9;
        g.beginPath(); g.moveTo(A.p.x, A.p.y); g.lineTo(B.p.x, B.p.y); g.stroke();
      });
      g.globalAlpha = 1;
      pos.forEach(({ t, p, r }) => {
        if (t.key) {
          const img = REAL[t.key]?.img;
          g.fillStyle = 'rgb(8, 10, 16)'; hexPath(g, p.x, p.y, r); g.fill(); // keeps the links from showing through
          if (canRead(img)) { g.save(); hexPath(g, p.x, p.y, r); g.clip(); g.drawImage(img, p.x - r, p.y - r, r * 2, r * 2); g.restore(); }
          g.strokeStyle = COLOURS[t.key]; g.lineWidth = 2.5; hexPath(g, p.x, p.y, r); g.stroke();
        } else {
          const logo = AI_LOGOS[PROVIDERS[t.ai % PROVIDERS.length]];
          g.fillStyle = 'rgb(8, 10, 16)'; hexPath(g, p.x, p.y, r); g.fill();
          g.strokeStyle = logo.color; g.lineWidth = 2.5; hexPath(g, p.x, p.y, r); g.stroke();
          if (canRead(logo.img)) g.drawImage(logo.img, p.x - r / 2, p.y - r / 2, r, r);
        }
      });
    });
  });

  let mouse = null, hot = null, hits = [];
  const amt = new Map(); // hover amount per tile id
  window.addEventListener('pointermove', (e) => { mouse = e.pointerType === 'touch' ? null : { x: e.clientX, y: e.clientY }; }, { passive: true });
  document.addEventListener('pointerleave', () => { mouse = null; });
  let pulseAt = -10; // time of the last Queen click (a pulse runs out along every link)
  window.addEventListener('click', (e) => {
    if (!hot || !hot.key || e.target.closest('a, button, input, textarea, .modal')) return;
    if (hot.key === 'queen') { pulseAt = time; return; }
    const link = document.createElement('a'); link.href = `#m-${hot.key}`; link.style.display = 'none';
    document.body.appendChild(link); link.click(); link.remove();
  });

  function halo(x, y, r, col, e, seed, fade) {
    if (e <= 0.01) return;
    ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 4;
    for (let i = 0; i < 200; i++) {
      const h1 = frac(Math.sin(i * 91.7 + seed) * 43758.5), h2 = frac(Math.sin(i * 12.9 + seed * 3) * 9631.3);
      const ang = i * 2.39996 + time * (0.25 + h2 * 0.45) * (i % 2 ? 1 : -1);
      const rr = r * (1.03 + Math.pow(h1, 1.6) * 0.5 * e) + Math.sin(time * 2.2 + i) * r * 0.03;
      const sz = 1.1 + h2 * 1.9;
      ctx.globalAlpha = fade * e * (0.55 + 0.45 * (1 - h1)) * (0.7 + 0.3 * Math.sin(time * 4 + i * 1.7));
      ctx.fillStyle = h2 > 0.86 ? '#fff' : col;
      ctx.fillRect(x + Math.cos(ang) * rr - sz / 2, y + Math.sin(ang) * rr - sz / 2, sz, sz);
    }
    ctx.restore();
  }
  function pill(text, x, y, col, e, fade, fs) {
    ctx.font = `700 ${fs}px 'Inter Variable', sans-serif`;
    const tw = ctx.measureText(text).width + fs * 1.4, th = fs * 1.9;
    ctx.globalAlpha = fade * e;
    ctx.fillStyle = 'rgba(8, 10, 16, 0.92)'; ctx.strokeStyle = col; ctx.lineWidth = 1.2;
    ctx.beginPath(); chamferRect(ctx, x - tw / 2, y - th / 2, tw, th, (th) * 0.3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y + 0.5);
  }
  function moduleTile(t, p, unit, fade, e) {
    const col = COLOURS[t.key], size = unit * t.s * (1 + e * 0.06), img = REAL[t.key]?.img;
    halo(p.x, p.y, size * 0.5, col, e, t.key.length * 7.3, fade);
    ctx.save(); ctx.globalAlpha = fade;
    ctx.shadowColor = col; ctx.shadowBlur = 6 + 22 * e;
    hexPath(ctx, p.x, p.y, size * 0.5); ctx.fillStyle = 'rgba(6, 7, 11, 0.97)'; ctx.fill(); ctx.shadowBlur = 0;
    if (img && img.complete && img.naturalWidth) {
      ctx.save(); hexPath(ctx, p.x, p.y, size * 0.5); ctx.clip();
      ctx.drawImage(img, p.x - size / 2, p.y - size / 2, size, size); ctx.restore();
    }
    if (e > 0.01) { ctx.globalAlpha = fade * e; ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.shadowColor = col; ctx.shadowBlur = 16 * e; hexPath(ctx, p.x, p.y, size * 0.5); ctx.stroke(); }
    ctx.restore();
    if (e > 0.01) pill(NAMES[t.key], p.x, p.y - size * 0.5 - unit * 0.3 - 4 * (1 - e), col, e, fade, Math.max(11, unit * 0.17));
  }
  function aiTile(t, p, unit, fade, e) {
    const logo = AI_LOGOS[PROVIDERS[t.ai % PROVIDERS.length]], col = logo.color;
    const r = unit * t.s * (208 / 220) * 0.5 * (1 + e * 0.1);
    halo(p.x, p.y, r, col, e, t.ai * 13.1 + 5, fade);
    ctx.save(); ctx.globalAlpha = fade;
    ctx.shadowColor = col; ctx.shadowBlur = 8 + e * 22;
    hexPath(ctx, p.x, p.y, r); ctx.fillStyle = 'rgba(10, 12, 18, 0.96)'; ctx.fill();
    ctx.globalAlpha = fade * (0.7 + e * 0.3); ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();
    // default: the provider's logo · hover: the flower in its brand colour
    if (logo.img.complete && logo.img.naturalWidth && e < 0.99) {
      ctx.save(); ctx.globalAlpha = fade * (1 - e); ctx.drawImage(logo.img, p.x - r / 2, p.y - r / 2, r, r); ctx.restore();
    }
    if (e > 0.01) {
      ctx.save(); ctx.globalAlpha = fade * e; hexPath(ctx, p.x, p.y, r * 0.92); ctx.clip();
      const fh = r * 1.55, fl = getFlowerSprite(fh * dpr, col), fw = fh * fl.aspect;
      ctx.translate(p.x, p.y + r * 0.1); ctx.rotate(Math.sin(time * 0.9 + t.ai * 1.7) * 0.06);
      ctx.drawImage(fl.canvas, -fw / 2, -fh / 2, fw, fh); ctx.restore();
      // name above the cell (below it, it could slip behind a screenshot)
      pill(logo.name, p.x, p.y - r - unit * 0.25 - 4 * (1 - e), col, e, fade, Math.max(10, unit * 0.15));
    }
  }

  // ---------------------------------------------------------------- the hive network (overview screen)
  const hexRgb = (h) => { const v = parseInt(h.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };
  const rgba = (h, a) => { const [r, g, b] = hexRgb(h); return `rgba(${r},${g},${b},${a})`; };
  const ORDER = ['chat', 'project', 'design', 'slides', 'image', 'video', 'compress'];
  function network(links, placed, hotId, fade) {
    const at = Object.fromEntries(placed.map((o) => [o.id, o]));
    // who is in focus: the hovered tile, else a slow automatic tour of the modules
    const auto = ORDER[Math.floor(time / 2.6) % ORDER.length];
    const focus = hotId || auto, manual = !!hotId;
    const pulse = time - pulseAt; // seconds since the Queen was clicked
    ctx.save(); ctx.lineCap = 'round';
    links.forEach(([a, b], li) => {
      const A = at[a], B = at[b]; if (!A || !B) return;
      const dx = B.p.x - A.p.x, dy = B.p.y - A.p.y, len = Math.hypot(dx, dy); if (len < 1) return;
      const ux = dx / len, uy = dy / len;
      // start / end on the hexagon edges, not the centres
      const x1 = A.p.x + ux * A.r * 0.92, y1 = A.p.y + uy * A.r * 0.92, x2 = B.p.x - ux * B.r * 0.92, y2 = B.p.y - uy * B.r * 0.92;
      const seg = Math.hypot(x2 - x1, y2 - y1); if (seg < 4) return;
      const ca = COLOURS[a], cb = COLOURS[b];
      const on = a === focus || b === focus;
      const spoke = a === 'queen';
      const k = manual ? (on ? 1 : 0.18) : (on ? 0.8 : 0.42);
      // the link: a soft glow + a thin moving dashed line in the two modules' colours
      const g = ctx.createLinearGradient(x1, y1, x2, y2);
      g.addColorStop(0, rgba(ca, 0.9)); g.addColorStop(1, rgba(cb, 0.9));
      ctx.globalAlpha = fade * k * 0.35; ctx.strokeStyle = g; ctx.lineWidth = on ? 5 : 3; ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.globalAlpha = fade * k; ctx.lineWidth = on ? 1.6 : 1; ctx.setLineDash(spoke ? [2, 5] : [7, 6]);
      ctx.lineDashOffset = -time * (on ? 26 : 12) * (li % 2 ? 1 : -1);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.setLineDash([]);
      // packets: little hexagons of "honey" carrying work along the link
      const n = on ? 2 : 1, speed = (on ? 0.55 : 0.28) * (110 / Math.max(110, seg)) * 1.6;
      for (let j = 0; j < n; j++) {
        let t = frac(time * speed + j / n + li * 0.137);
        if (li % 2) t = 1 - t; // alternate directions
        const px = x1 + (x2 - x1) * t, py = y1 + (y2 - y1) * t, col = t < 0.5 ? ca : cb;
        ctx.globalAlpha = fade * k * Math.sin(t * Math.PI);
        ctx.shadowColor = col; ctx.shadowBlur = on ? 12 : 6; ctx.fillStyle = on ? '#fff' : col;
        hexPath(ctx, px, py, on ? 3.4 : 2.4); ctx.fill(); ctx.shadowBlur = 0;
      }
      // Queen pulse: a bright wave runs out along every spoke, then on across the ring
      if (pulse >= 0 && pulse < 2.2) {
        const t = spoke ? pulse / 0.9 : (pulse - 0.75) / 0.9;
        if (t > 0 && t < 1) {
          const px = x1 + (x2 - x1) * t, py = y1 + (y2 - y1) * t;
          ctx.globalAlpha = fade * (1 - t * 0.4); ctx.shadowColor = '#FFD66B'; ctx.shadowBlur = 22; ctx.fillStyle = '#FFF3C4';
          hexPath(ctx, px, py, 5.5); ctx.fill(); ctx.shadowBlur = 0;
          ctx.globalAlpha = fade * 0.9 * (1 - t); ctx.strokeStyle = '#FFD66B'; ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(px, py); ctx.stroke();
        }
      }
    });
    // Queen pulse: a hexagon ring expanding from her
    const Q = at.queen;
    if (Q && pulse >= 0 && pulse < 1.1) {
      const t = pulse / 1.1;
      ctx.globalAlpha = fade * (1 - t) * 0.9; ctx.strokeStyle = '#FFD66B'; ctx.lineWidth = 2; ctx.shadowColor = '#FFB800'; ctx.shadowBlur = 16;
      hexPath(ctx, Q.p.x, Q.p.y, Q.r * (1 + t * 1.6)); ctx.stroke(); ctx.shadowBlur = 0;
    }
    ctx.restore();
    // the focused module's partners, listed under it ("works with …")
    if (manual && hotId && hotId !== 'queen' && at[hotId]) {
      const partners = links.filter(([a, b]) => (a === hotId || b === hotId) && a !== 'queen').map(([a, b]) => SHORT[a === hotId ? b : a]);
      const o = at[hotId];
      if (partners.length) caption(`Works with ${partners.join(' · ')}`, o.p.x, o.p.y + o.r + o.unit * 0.28, COLOURS[hotId], fade, Math.max(10, o.unit * 0.13));
    }
    if (manual && hotId === 'queen' && at.queen) caption('KogBee Core · click to pulse the hive', at.queen.p.x, at.queen.p.y + at.queen.r + at.queen.unit * 0.3, '#FFB800', fade, Math.max(10, at.queen.unit * 0.13));
  }
  function caption(text, x, y, col, fade, fs) {
    ctx.save();
    ctx.font = `600 ${fs}px 'Inter Variable', sans-serif`;
    const tw = ctx.measureText(text).width + fs * 1.6, th = fs * 1.9, c = th * 0.3;
    // Alfuix-style clipped corners, like the rest of the page
    ctx.beginPath();
    ctx.moveTo(x - tw / 2 + c, y - th / 2); ctx.lineTo(x + tw / 2 - c, y - th / 2); ctx.lineTo(x + tw / 2, y - th / 2 + c);
    ctx.lineTo(x + tw / 2, y + th / 2 - c); ctx.lineTo(x + tw / 2 - c, y + th / 2); ctx.lineTo(x - tw / 2 + c, y + th / 2);
    ctx.lineTo(x - tw / 2, y + th / 2 - c); ctx.lineTo(x - tw / 2, y - th / 2 + c); ctx.closePath();
    ctx.globalAlpha = fade * 0.95; ctx.fillStyle = 'rgba(8, 10, 16, 0.92)'; ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = 'rgba(229, 231, 235, 0.92)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.05); last = now; time += reducedMotion ? 0 : dt;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
    hits = [];
    const list = engine.trackList || [];
    if (innerWidth < 992 || engine.current !== 'app' || document.body.classList.contains('nature-open') || !list.length) { setHot(null); return; }
    const pr = engine.progress, i = Math.round(pr);
    const tiles = SECTION_TILES[list[i]];
    // fade in once the particles have arrived at this screen's scene
    const near = Math.max(0, 1 - Math.abs(pr - i) * 5);
    // held while this screen's particle reveal runs, then a short fade-in
    const gv = held !== null ? 0 : Math.min(1, Math.max(0, (time - shownAt) / 0.45)), gate = gv * gv * (3 - 2 * gv);
    const fade = near * near * (3 - 2 * near) * introReveal(engine.intro) * engine.alpha * gate;
    if (!tiles || !tiles.length || fade < 0.01) { setHot(null); return; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const placed = tiles.map((t) => {
      const p = engine.project(t.x, t.y), q = engine.project(t.x + 1, t.y);
      const unit = Math.abs(q.x - p.x) || 40;
      const r = t.key ? unit * t.s * 0.5 : unit * t.s * 0.47;
      return { t, p, unit, r, id: t.key || `ai${t.ai}` };
    });
    // hover (ignored over page text and buttons)
    let h = null;
    if (mouse && fade > 0.5) {
      if (!blockedAt(mouse.x, mouse.y)) {
        // forgiving hover area (small cells too): the nearest tile within its radius + a margin
        let best = null, bd = Infinity;
        for (const o of placed) {
          const d = Math.hypot(mouse.x - o.p.x, mouse.y - o.p.y);
          if (d < Math.max(o.r * 1.25, 30) && d < bd) { best = o; bd = d; }
        }
        h = best;
      }
    }
    setHot(h ? h.t : null);
    const links = SECTION_LINKS[list[i]];
    if (links) network(links, placed, h ? h.id : null, fade);
    placed.forEach((o) => {
      const v = Math.max(0, Math.min(1, (amt.get(o.id) || 0) + (h === o ? dt * 5 : -dt * 4)));
      amt.set(o.id, v);
      const e = v * v * (3 - 2 * v);
      if (o.t.key) moduleTile(o.t, o.p, o.unit, fade, e); else aiTile(o.t, o.p, o.unit, fade, e);
    });
    ctx.globalAlpha = 1;
  }
  function setHot(t) {
    if (t === hot) return;
    hot = t;
    document.documentElement.classList.toggle('section-hot', !!t);
  }
  requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) running = false;
    else if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
  });
}
