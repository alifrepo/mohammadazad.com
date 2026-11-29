/*!
 * Alfuix - open-source toolkit showcase page interactions (alfuix.html)
 * Requires gsap.js + ScrollTrigger (3.12.2)
 *
 * Every shape that moves here is a real Alfuix class: the page registers the --al-* variables with
 * @property (alfuix.scss), so CSS transitions morph them. This script only picks presets, reads the
 * variables back to draw the 24 polygon points, and runs the canvas, cursor and scroll motion.
 *
 * © 2026 Mohammad Azad
 */
(function () {
  'use strict';

  const root = document.documentElement;
  const unhideHero = () => root.classList.remove('ax-preload');

  // -------------------------
  // Page loader (same as index.html / main.js): shown for at least 1.5s, capped at 8s
  // -------------------------
  const LOADER_MIN_TIME = 1500;
  const LOADER_MAX_TIME = 8000;
  const loaderStart = Date.now();
  const loaderQueue = [];
  let loaderGone = !document.getElementById('fui-global-loader');

  // runs fn as the loader starts fading out (or straight away once it's gone)
  const afterLoader = (fn) => (loaderGone ? fn() : loaderQueue.push(fn));

  function hideLoader() {
    if (loaderGone) return;
    loaderGone = true;
    const loader = document.getElementById('fui-global-loader');
    if (loader) {
      loader.setAttribute('aria-busy', 'false');
      loader.classList.add('fui-loaded');
      loader.addEventListener('transitionend', (e) => {
        if (e.propertyName === 'visibility') loader.remove();
      });
    }
    loaderQueue.splice(0).forEach((fn) => fn());
  }

  const onPageLoad = () => setTimeout(hideLoader, Math.max(0, LOADER_MIN_TIME - (Date.now() - loaderStart)));
  if (document.readyState === 'complete') onPageLoad();
  else window.addEventListener('load', onPageLoad);
  setTimeout(hideLoader, LOADER_MAX_TIME); // a slow asset never keeps the page covered

  if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') {
    unhideHero();
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  root.classList.add('ax-gsap');

  // -------------------------
  // Helpers
  // -------------------------
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const fmt = (n) => Math.round(n).toLocaleString('en-US');
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (min, max) => min + Math.random() * (max - min);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const TAU = Math.PI * 2;
  const SVGNS = 'http://www.w3.org/2000/svg';
  const motionOK = () => window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
  const finePointer = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const svgEl = (name, attrs = {}) => {
    const el = document.createElementNS(SVGNS, name);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    return el;
  };
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  // a class string as HTML that may wrap between classes but never at the hyphens inside one (al-t- / clip-x)
  const wholeClasses = (text) => text.split(/(\s+)/).map((t) => (!t || /^\s+$/.test(t) ? t : `<span class="ax-cls">${esc(t)}</span>`)).join('');
  $$('.ax-code-chip').forEach((chip) => { chip.innerHTML = wholeClasses(chip.textContent); });

  // runs fn every frame only while el is on screen and the tab is visible
  function whileVisible(el, fn) {
    let raf = 0;
    let onScreen = false;
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      fn(dt, now);
      raf = requestAnimationFrame(loop);
    };
    const sync = () => {
      const run = onScreen && !document.hidden;
      if (run && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      } else if (!run && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };
    new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    }).observe(el);
    document.addEventListener('visibilitychange', sync);
  }

  // text decodes out of noise (keeps spaces so the shape of the line stays readable)
  const NOISE = '<>/\\[]{}#*+=-_01';
  function scrambleTo(el, text, duration = 0.8) {
    if (!motionOK()) {
      el.textContent = text;
      return;
    }
    const state = { p: 0 };
    gsap.killTweensOf(state);
    gsap.to(state, {
      p: 1,
      duration,
      ease: 'none',
      onUpdate: () => {
        const solved = Math.floor(text.length * state.p);
        el.textContent = text.split('').map((ch, i) => (i < solved || ch === ' ' ? ch : NOISE[Math.floor(Math.random() * NOISE.length)])).join('');
      },
      onComplete: () => { el.textContent = text; },
    });
  }

  // -------------------------
  // Clip geometry: the 24 points of Alfuix's .al-clip polygon, in the same order as alfuix.css,
  // computed from its variables. Registered variables report their live (mid-transition) value,
  // so reading them every frame follows the morph exactly
  // -------------------------
  const CLIP_VARS = {
    ts: '--al-ts', te: '--al-te', be: '--al-be', bs: '--al-bs',
    t: '--al-t', e: '--al-e', b: '--al-b', s: '--al-s',
    xt: '--al-extend-t', xe: '--al-extend-e', xb: '--al-extend-b', xs: '--al-extend-s',
    ct: '--al-center-t', ce: '--al-center-e', cb: '--al-center-b', cs: '--al-center-s',
    border: '--al-border', inlay: '--al-inlay',
  };

  // "24px", "37.5%" or "calc(25% + 4px)" -> px along an edge of length `size`
  function toPx(value, size) {
    const v = value.trim();
    if (!v) return 0;
    let px = 0;
    const pct = v.match(/(-?[\d.]+)%/);
    const len = v.match(/(-?[\d.]+)px/);
    if (pct) px += (parseFloat(pct[1]) / 100) * size;
    if (len) px += parseFloat(len[1]);
    if (!pct && !len) px = parseFloat(v) || 0;
    return px;
  }

  function readClip(el, w, h) {
    const cs = getComputedStyle(el);
    const get = (k, size) => toPx(cs.getPropertyValue(CLIP_VARS[k]) || (k[0] === 'c' ? '50%' : '0px'), size);
    return {
      ts: get('ts', w), te: get('te', w), be: get('be', w), bs: get('bs', w),
      t: get('t', h), e: get('e', w), b: get('b', h), s: get('s', w),
      xt: get('xt', w), xe: get('xe', h), xb: get('xb', w), xs: get('xs', h),
      ct: get('ct', w), ce: get('ce', h), cb: get('cb', w), cs: get('cs', h),
      border: get('border', w), inlay: get('inlay', w),
    };
  }

  function clipPoints(c, w, h) {
    return [
      [0, c.ts], [c.ts, 0],
      [c.ct - c.xt, 0], [c.ct - c.xt + c.t, c.t], [c.ct + c.xt - c.t, c.t], [c.ct + c.xt, 0],
      [w - c.te, 0], [w, c.te],
      [w, c.ce - c.xe], [w - c.e, c.ce - c.xe + c.e], [w - c.e, c.ce + c.xe - c.e], [w, c.ce + c.xe],
      [w, h - c.be], [w - c.be, h],
      [c.cb + c.xb, h], [c.cb + c.xb - c.b, h - c.b], [c.cb - c.xb + c.b, h - c.b], [c.cb - c.xb, h],
      [c.bs, h], [0, h - c.bs],
      [0, c.cs + c.xs], [c.s, c.cs + c.xs - c.s], [c.s, c.cs - c.xs + c.s], [0, c.cs - c.xs],
    ];
  }

  // vertex overlay: a dashed outline, 24 squares and (optionally) their numbers, built once
  function pointsLayer(svg, { numbers = false, dot = 6 } = {}) {
    const line = svgEl('polygon', { class: 'ax-pt-line' });
    svg.append(line);
    const dots = [];
    const nums = [];
    for (let i = 0; i < 24; i++) {
      const d = svgEl('rect', { class: 'ax-pt', width: dot, height: dot });
      svg.append(d);
      dots.push(d);
      if (numbers) {
        const n = svgEl('text', { class: 'ax-pt-num', 'text-anchor': 'middle', 'dominant-baseline': 'middle' });
        n.textContent = i + 1;
        svg.append(n);
        nums.push(n);
      }
    }
    // ox/oy: where the shape's box starts inside the svg; hot: indexes to fill
    return function draw(pts, ox, oy, w, h, hot = null) {
      const box = svg.getBoundingClientRect();
      svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
      line.setAttribute('points', pts.map(([x, y]) => `${(x + ox).toFixed(1)},${(y + oy).toFixed(1)}`).join(' '));
      const cx = w / 2;
      const cy = h / 2;
      pts.forEach(([x, y], i) => {
        dots[i].setAttribute('x', (x + ox - dot / 2).toFixed(1));
        dots[i].setAttribute('y', (y + oy - dot / 2).toFixed(1));
        dots[i].classList.toggle('is-hot', !!hot && hot.has(i));
        if (!numbers) return;
        // number sits just outside the shape; a point resting on the one before it shows one number
        const [px, py] = pts[(i + 23) % 24];
        const twin = Math.hypot(x - px, y - py) < 4;
        const ang = Math.atan2(y - cy, x - cx);
        nums[i].setAttribute('x', (x + ox + Math.cos(ang) * 13).toFixed(1));
        nums[i].setAttribute('y', (y + oy + Math.sin(ang) * 13).toFixed(1));
        nums[i].style.opacity = twin ? 0 : 1;
      });
    };
  }

  // -------------------------
  // Copy to clipboard (+ toast)
  // -------------------------
  const toast = $('[data-ax-toast]');
  let toastTimer = null;
  function showToast(html) {
    if (!toast) return;
    $('[data-ax-toast-body]', toast).innerHTML = html;
    toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-on'), 1800);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (err) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.append(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
      return ok;
    }
  }

  document.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-ax-copy], [data-ax-copy-from]');
    if (!btn) return;
    const from = btn.dataset.axCopyFrom;
    const text = from ? (document.getElementById(from) || {}).textContent || '' : btn.dataset.axCopy;
    const ok = await copyText(text.trim());
    const short = text.trim().split('\n')[0];
    showToast(ok
      ? `<i class="bi bi-check2-circle text-warning"></i> Copied <code class="ax-code-inline">${esc(short.length > 46 ? `${short.slice(0, 46)}…` : short)}</code>`
      : '<i class="bi bi-exclamation-triangle text-warning"></i> Copy failed: select the text instead');
    if (!ok) return;
    const icon = $('i', btn);
    btn.classList.add('is-done');
    if (icon) icon.className = 'bi bi-check2';
    setTimeout(() => {
      btn.classList.remove('is-done');
      if (icon) icon.className = 'bi bi-clipboard';
    }, 1400);
  });

  // -------------------------
  // Hero forge: six presets of one al-clip-both panel. JS only flips data-shape; the registered
  // --al-* variables transition in CSS. The dock's fuse times the auto-play: it fills along the bottom
  // edge and moves on to the next preset, pausing while the panel or dock is hovered, off screen or in a
  // hidden tab. Picking a preset stops it, and it starts again after 9s without a pick
  // -------------------------
  const FORGE = [
    { name: 'Corner cut', code: 'al-clip al-corner-all-28' },
    { name: 'Top notch', code: 'al-clip al-corner-all-12 al-t-24 al-extend-t-90' },
    { name: 'Twin notch', code: 'al-clip al-ts-32 al-be-32 al-y-16 al-extend-y-60' },
    { name: 'Side ports', code: 'al-clip al-corner-all-20 al-x-14 al-extend-x-64' },
    { name: 'Off-centre notch', code: 'al-clip al-bs-48 al-t-32 al-extend-t-70 al-center-t-25' },
    { name: 'Every edge', code: 'al-clip al-corner-all-16 al-all-clip' },
  ];

  function heroForge() {
    const forge = $('[data-ax-forge]');
    if (!forge) return { start() {} };
    const name = $('[data-ax-forge-name]', forge);
    const index = $('[data-ax-forge-index]', forge);
    const code = $('[data-ax-forge-code]');
    const picks = $$('[data-ax-pick]');
    const fuseEl = $('[data-ax-forge-fuse]');
    const STEP = 3.2; // seconds per preset
    let current = 0;
    let fuse = null;
    let resume = null;
    let hovered = false;
    let onScreen = true;
    let typing = null;

    const typeCode = (text) => {
      if (!motionOK()) {
        code.innerHTML = wholeClasses(text);
        return;
      }
      clearInterval(typing);
      let n = 0;
      typing = setInterval(() => {
        n += 2;
        code.innerHTML = wholeClasses(text.slice(0, n));
        if (n >= text.length) clearInterval(typing);
      }, 18);
    };

    const show = (i) => {
      current = i;
      forge.dataset.shape = String(i + 1);
      index.textContent = String(i + 1).padStart(2, '0');
      scrambleTo(name, FORGE[i].name, 0.6);
      typeCode(FORGE[i].code);
      picks.forEach((p, k) => p.setAttribute('aria-pressed', String(k === i)));
    };

    const sync = () => {
      if (!fuse) return;
      if (onScreen && !hovered && !document.hidden) fuse.resume();
      else fuse.pause();
    };
    const stop = () => {
      if (fuse) fuse.kill();
      fuse = null;
      gsap.set(fuseEl, { scaleX: 0 });
    };
    const run = () => {
      resume = null;
      stop();
      if (!motionOK()) return;
      fuse = gsap.fromTo(fuseEl, { scaleX: 0 }, {
        scaleX: 1,
        duration: STEP,
        ease: 'none',
        paused: true,
        onComplete: () => {
          show((current + 1) % FORGE.length);
          run();
        },
      });
      sync();
    };

    picks.forEach((p, k) => p.addEventListener('click', () => {
      show(k);
      stop();
      clearTimeout(resume);
      resume = setTimeout(run, 9000);
    }));
    [forge, fuseEl.parentElement].forEach((el) => {
      el.addEventListener('pointerenter', () => { hovered = true; sync(); });
      el.addEventListener('pointerleave', () => { hovered = false; sync(); });
    });
    document.addEventListener('visibilitychange', sync);
    new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    }).observe(forge);

    // the intro starts it, unless a preset was already picked (then the 9s pause stands)
    return { start: () => { if (!resume) run(); } };
  }

  // -------------------------
  // X-ray lens: a blueprint of the forge's polygon (its 24 points, numbered) inside a circle that follows
  // the pointer; with no pointer over it, the lens wanders on its own. Reduced motion: a still lens
  // -------------------------
  function xrayLens() {
    const forge = $('[data-ax-forge]');
    const lens = $('[data-ax-lens]');
    if (!forge || !lens) return;
    const grid = $('.ax-xray-grid', lens);
    const svg = $('[data-ax-points]', lens);
    const tag = $('[data-ax-lens-tag]', lens);
    const draw = pointsLayer(svg, { numbers: true, dot: 5 });
    const ring = svgEl('circle', { class: 'ax-lens-ring' });
    const cross = svgEl('path', { class: 'ax-lens-cross' });
    svg.prepend(ring, cross);
    const PAD = 16; // the lens box is 16px larger than the forge on every side
    const lensState = { x: 0.68, y: 0.36, r: 0, tx: 0.68, ty: 0.36, tr: 92 };
    let pointer = null;
    let t = 0;

    forge.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const box = lens.getBoundingClientRect();
      pointer = { x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.height };
    });
    forge.addEventListener('pointerleave', () => { pointer = null; });

    const frame = (dt) => {
      const box = lens.getBoundingClientRect();
      const w = grid.offsetWidth;
      const h = grid.offsetHeight;
      t += dt;
      const fit = Math.min(1, w / 480); // a smaller lens on a phone-sized panel
      lensState.tr = (pointer ? 118 : 92) * fit;
      if (pointer) {
        lensState.tx = pointer.x;
        lensState.ty = pointer.y;
      } else if (motionOK()) {
        // a slow Lissajous loop around the panel
        lensState.tx = 0.5 + Math.sin(t * 0.42) * 0.34;
        lensState.ty = 0.5 + Math.sin(t * 0.61 + 1.2) * 0.3;
      }
      const k = motionOK() ? 1 - Math.pow(0.001, dt) : 1;
      lensState.x = lerp(lensState.x, lensState.tx, k);
      lensState.y = lerp(lensState.y, lensState.ty, k);
      lensState.r = lerp(lensState.r, lensState.tr, k * 0.6 + (motionOK() ? 0 : 0.4));

      const lx = lensState.x * box.width;
      const ly = lensState.y * box.height;
      lens.style.setProperty('--ax-lx', `${lx.toFixed(1)}px`);
      lens.style.setProperty('--ax-ly', `${ly.toFixed(1)}px`);
      lens.style.setProperty('--ax-lr', `${lensState.r.toFixed(1)}px`);
      ring.setAttribute('cx', lx.toFixed(1));
      ring.setAttribute('cy', ly.toFixed(1));
      ring.setAttribute('r', Math.max(0, lensState.r - 1.5).toFixed(1));
      cross.setAttribute('d', `M${lx - 8} ${ly}H${lx + 8}M${lx} ${ly - 8}V${ly + 8}`);
      draw(clipPoints(readClip(grid, w, h), w, h), PAD, PAD, w, h);
      if (tag) tag.style.opacity = lensState.r > 40 ? 1 : 0;
    };
    whileVisible(forge, frame);
  }

  // -------------------------
  // Shard field (hero canvas): Alfuix's own primitives (hexagons, triangles, notched panels, diamonds,
  // trapezoids) drift at three depths. Moving the pointer fast cuts the shards it crosses along the
  // stroke, a laser sweeps across now and then, and a click sends out a hexagonal shock wave.
  // Each cut shard is drawn twice, clipped to either side of the cut line, and heals after a moment.
  // Runs only while the hero is on screen and the tab is visible; reduced motion draws one still frame
  // -------------------------
  function shardField() {
    const canvas = $('[data-ax-shards]');
    const section = $('[data-ax-hero-section]');
    if (!canvas || !section) return;
    const ctx = canvas.getContext('2d');
    const BLUE = '16, 157, 244';
    const VOLT = '255, 247, 7';
    const SHAPES = {
      hex: [[1, 0], [0.5, 0.866], [-0.5, 0.866], [-1, 0], [-0.5, -0.866], [0.5, -0.866]],
      tri: [[0, -1], [0.866, 0.5], [-0.866, 0.5]],
      diamond: [[0, -1], [0.62, 0], [0, 1], [-0.62, 0]],
      trap: [[-1, 0.55], [1, 0.55], [0.55, -0.55], [-0.55, -0.55]],
      // a tiny al-clip panel: cut corners and a top notch
      notch: [[-1, -0.38], [-0.82, -0.6], [-0.36, -0.6], [-0.26, -0.44], [0.26, -0.44], [0.36, -0.6], [0.82, -0.6], [1, -0.38], [1, 0.6], [-0.82, 0.6], [-1, 0.42]],
    };
    const KINDS = Object.keys(SHAPES);
    let w = 0;
    let h = 0;
    let shards = [];
    const trail = []; // pointer laser: {x, y, life}
    const waves = []; // click shock waves: {x, y, r, life}
    const sweep = { active: false, p: 0, wait: 3 };
    const pointer = { x: 0, y: 0, px: 0, py: 0, seen: 0, inside: false };

    const make = (anywhere) => {
      const z = rand(0.35, 1);
      return {
        x: rand(0, w),
        y: anywhere ? rand(0, h) : rand(0, h),
        z,
        size: (rand(5, 15) + 4) * z,
        rot: rand(0, TAU),
        vr: rand(-0.25, 0.25),
        vx: rand(4, 16) * z,
        vy: rand(-3, 3) * z,
        kind: pick(KINDS),
        volt: Math.random() < 0.05,
        filled: Math.random() < 0.12,
        cut: 0, // 1 -> 0 while the halves part and heal
        cutAng: 0,
        ix: 0,
        iy: 0,
      };
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = clamp(Math.round((w * h) / 24000), 18, 64);
      shards = Array.from({ length: count }, () => make(true));
    };

    const path = (kind) => {
      const pts = SHAPES[kind];
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();
    };

    const paint = (s, color, alpha) => {
      path(s.kind);
      ctx.lineWidth = 1.2 / s.size;
      ctx.strokeStyle = `rgba(${color}, ${alpha})`;
      ctx.stroke();
      if (s.filled) {
        ctx.fillStyle = `rgba(${color}, ${alpha * 0.18})`;
        ctx.fill();
      }
    };

    const drawShard = (s) => {
      // faint by design, and fainter still behind the hero copy on the left, so text always reads first
      const quiet = clamp((s.x / w - 0.15) / 0.5, 0.3, 1);
      const alpha = (0.05 + s.z * 0.17) * quiet;
      const color = s.volt || s.cut > 0 ? VOLT : BLUE;
      if (s.cut <= 0) {
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        ctx.scale(s.size, s.size);
        paint(s, color, alpha);
        ctx.restore();
        return;
      }
      // parted halves: out fast, back slowly
      const p = 1 - s.cut;
      const gap = s.size * 0.85 * (p < 0.2 ? Math.sin((p / 0.2) * Math.PI / 2) : 1 - (p - 0.2) / 0.8);
      const R = s.size * 3;
      [-1, 1].forEach((side) => {
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.cutAng);
        ctx.beginPath();
        ctx.rect(-R, side < 0 ? -R : 0, R * 2, R);
        ctx.translate(side * gap * 0.15, side * gap);
        ctx.clip();
        ctx.rotate(s.rot - s.cutAng);
        ctx.scale(s.size, s.size);
        paint(s, color, Math.min(0.5, alpha * 2 + 0.08)); // a cut shard flares briefly
        ctx.restore();
      });
    };

    const cutShard = (s, ang) => {
      if (s.cut > 0.35) return;
      s.cut = 1;
      s.cutAng = ang;
    };

    // distance from point (x, y) to segment a-b
    const segDist = (x, y, ax, ay, bx, by) => {
      const dx = bx - ax;
      const dy = by - ay;
      const len2 = dx * dx + dy * dy || 1;
      const t = clamp(((x - ax) * dx + (y - ay) * dy) / len2, 0, 1);
      return Math.hypot(x - (ax + t * dx), y - (ay + t * dy));
    };

    const step = (dt) => {
      ctx.clearRect(0, 0, w, h);

      // pointer laser: fast strokes cut what they cross
      if (pointer.inside) {
        const dx = pointer.x - pointer.px;
        const dy = pointer.y - pointer.py;
        const speed = Math.hypot(dx, dy);
        if (speed > 6) {
          trail.push({ x: pointer.x, y: pointer.y, life: 1 });
          const ang = Math.atan2(dy, dx);
          shards.forEach((s) => {
            if (segDist(s.x, s.y, pointer.px, pointer.py, pointer.x, pointer.y) < s.size) cutShard(s, ang);
          });
        }
        pointer.px = pointer.x;
        pointer.py = pointer.y;
      }

      // auto sweep: a slanted laser crosses the hero when nobody is playing with it
      sweep.wait -= dt;
      if (!sweep.active && sweep.wait <= 0 && performance.now() - pointer.seen > 4000) {
        sweep.active = true;
        sweep.p = 0;
      }
      let sweepX = null;
      const SLANT = 0.35;
      if (sweep.active) {
        sweep.p += dt / 1.8;
        sweepX = lerp(-h * SLANT - 40, w + 40, sweep.p);
        if (sweep.p >= 1) {
          sweep.active = false;
          sweep.wait = rand(6, 9);
        }
      }

      shards.forEach((s) => {
        s.x += (s.vx + s.ix) * dt;
        s.y += (s.vy + s.iy) * dt + Math.sin((s.x + s.size * 40) * 0.004) * 0.08;
        s.rot += s.vr * dt;
        s.ix *= 0.94;
        s.iy *= 0.94;
        if (s.cut > 0) s.cut = Math.max(0, s.cut - dt / 1.8);
        if (sweepX !== null) {
          const lineX = sweepX + (h - s.y) * SLANT;
          if (Math.abs(s.x - lineX) < s.size * 0.6) cutShard(s, Math.atan2(-1, SLANT) + Math.PI / 2);
        }
        const m = s.size * 2;
        if (s.x > w + m) s.x = -m;
        if (s.x < -m) s.x = w + m;
        if (s.y > h + m) s.y = -m;
        if (s.y < -m) s.y = h + m;
        drawShard(s);
      });

      // sweep line
      if (sweepX !== null) {
        ctx.save();
        ctx.strokeStyle = `rgba(${VOLT}, 0.3)`;
        ctx.lineWidth = 1.5;
        ctx.shadowColor = `rgba(${VOLT}, 0.9)`;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.moveTo(sweepX + h * SLANT, 0);
        ctx.lineTo(sweepX, h);
        ctx.stroke();
        ctx.restore();
      }

      // pointer trail
      for (let i = trail.length - 1; i >= 0; i--) {
        trail[i].life -= dt * 3;
        if (trail[i].life <= 0) trail.splice(i, 1);
      }
      if (trail.length > 1) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.shadowColor = `rgba(${VOLT}, 0.9)`;
        ctx.shadowBlur = 10;
        for (let i = 1; i < trail.length; i++) {
          ctx.strokeStyle = `rgba(${VOLT}, ${trail[i].life * 0.55})`;
          ctx.lineWidth = 2 * trail[i].life;
          ctx.beginPath();
          ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
          ctx.lineTo(trail[i].x, trail[i].y);
          ctx.stroke();
        }
        ctx.restore();
      }

      // hexagonal shock waves
      for (let i = waves.length - 1; i >= 0; i--) {
        const wv = waves[i];
        wv.r += dt * 520;
        wv.life -= dt / 1.1;
        if (wv.life <= 0) {
          waves.splice(i, 1);
          continue;
        }
        shards.forEach((s) => {
          const d = Math.hypot(s.x - wv.x, s.y - wv.y);
          if (Math.abs(d - wv.r) < 18) {
            const a = Math.atan2(s.y - wv.y, s.x - wv.x);
            s.ix += Math.cos(a) * 160 * s.z * wv.life;
            s.iy += Math.sin(a) * 160 * s.z * wv.life;
            cutShard(s, a + Math.PI / 2);
          }
        });
        ctx.save();
        ctx.translate(wv.x, wv.y);
        ctx.scale(wv.r, wv.r);
        path('hex');
        ctx.restore();
        ctx.strokeStyle = `rgba(${VOLT}, ${wv.life * 0.4})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    };

    resize();
    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 150);
    });

    if (!motionOK()) {
      step(0);
      return;
    }

    const local = (e) => {
      const box = canvas.getBoundingClientRect();
      return { x: e.clientX - box.left, y: e.clientY - box.top };
    };
    section.addEventListener('pointermove', (e) => {
      const p = local(e);
      if (!pointer.inside) {
        pointer.px = p.x;
        pointer.py = p.y;
      }
      pointer.x = p.x;
      pointer.y = p.y;
      pointer.inside = true;
      pointer.seen = performance.now();
    });
    section.addEventListener('pointerleave', () => { pointer.inside = false; });
    section.addEventListener('pointerdown', (e) => {
      if (e.target.closest('a, button, input, label, [data-ax-forge]')) return;
      const p = local(e);
      waves.push({ x: p.x, y: p.y, r: 4, life: 1 });
      pointer.seen = performance.now();
    });

    whileVisible(section, step);
  }

  // -------------------------
  // Cards whose corners lean towards the pointer: the nearest corner cuts deeper, the far ones relax.
  // Writes the four --al-* corner variables inline; the CSS transition smooths it
  // -------------------------
  function reactCards() {
    if (!finePointer()) return;
    $$('[data-ax-react]').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const box = card.getBoundingClientRect();
        const x = (e.clientX - box.left) / box.width;
        const y = (e.clientY - box.top) / box.height;
        const cut = (cx, cy) => `${Math.round(4 + 26 * Math.max(0, 1 - Math.hypot(x - cx, y - cy) / 0.9))}px`;
        card.style.setProperty('--al-ts', cut(0, 0));
        card.style.setProperty('--al-te', cut(1, 0));
        card.style.setProperty('--al-be', cut(1, 1));
        card.style.setProperty('--al-bs', cut(0, 1));
      });
      card.addEventListener('pointerleave', () => {
        ['--al-ts', '--al-te', '--al-be', '--al-bs'].forEach((p) => card.style.removeProperty(p));
      });
    });
  }

  // -------------------------
  // Problems: a laser slices each headache card; the halves fall away to the fix underneath.
  // They cut themselves as they scroll in; click (or Enter / Space) to put one back together.
  // Hover shows the border lesson: a ring on each cut corner, a tag and a click hint. Before the slice the headache's
  // plain outline has a gap in every ring (clip-path cut it off); after it, al-clip-both's border runs
  // straight through them (the marks live on the button, outside both clipped cards)
  // -------------------------
  function slices() {
    const cards = $$('[data-ax-slice]');
    cards.forEach((card) => {
      const marks = document.createElement('span');
      marks.className = 'ax-slice-marks';
      marks.setAttribute('aria-hidden', 'true');
      marks.innerHTML = '<i></i><i></i><i></i><i></i><b class="ax-slice-tag al-ff-jura"></b><b class="ax-slice-hint al-ff-jura"><span class="bi bi-hand-index-thumb"></span><span class="ax-slice-hint-text"></span></b>';
      card.append(marks);
    });
    const set = (card, on) => {
      card.classList.toggle('is-cut', on);
      card.setAttribute('aria-pressed', String(on));
    };
    cards.forEach((card) => card.addEventListener('click', () => set(card, !card.classList.contains('is-cut'))));
    if (!motionOK()) {
      cards.forEach((card) => set(card, true));
      return;
    }
    ScrollTrigger.batch(cards, {
      start: 'top 72%',
      once: true,
      onEnter: (batch) => batch.forEach((card, i) => setTimeout(() => set(card, true), i * 260)),
    });
  }

  // -------------------------
  // Anatomy: one al-clip-both box steps from a plain rectangle to a sci-fi panel. Each step writes the
  // variables inline (CSS transitions them); the overlay reads them back every frame
  // -------------------------
  const CORNERS = { ts: 32, te: 12, be: 32, bs: 12 };
  const NOTCH = { ...CORNERS, t: 24, xt: 64 };
  const CENTRE = { ...NOTCH, ct: 75 };
  const SIDES = { ...CENTRE, e: 14, s: 14, xe: 60, xs: 60, b: 16, xb: 64 };
  const ANATOMY = {
    box: { shape: {}, title: 'The box', hot: [], vars: [] },
    corners: { shape: CORNERS, title: 'Corners', hot: [0, 1, 6, 7, 12, 13, 18, 19], vars: ['ts', 'te', 'be', 'bs'] },
    notch: { shape: NOTCH, title: 'Notches', hot: [2, 3, 4, 5], vars: ['t', 'xt'] },
    center: { shape: CENTRE, title: 'Centre', hot: [2, 3, 4, 5], vars: ['ct'] },
    sides: { shape: SIDES, title: 'Every edge', hot: [...range(8, 11), ...range(14, 17), ...range(20, 23)], vars: [] },
    frame: { shape: { ...SIDES, border: 2, inlay: 8 }, title: 'Border & inlay', hot: range(0, 23), vars: ['border'] },
  };
  const PERCENT_KEYS = ['ct', 'ce', 'cb', 'cs'];

  function writeShape(el, shape) {
    Object.entries(CLIP_VARS).forEach(([k, prop]) => {
      const pct = PERCENT_KEYS.includes(k);
      const v = shape[k] !== undefined ? shape[k] : pct ? 50 : 0;
      el.style.setProperty(prop, pct ? `${v}%` : `${v}px`);
    });
  }

  // built once; bind() adds the step triggers inside the current gsap.matchMedia context (desktop only),
  // so they are dropped and re-made whenever the breakpoint changes
  function anatomy() {
    const section = $('[data-ax-anatomy]');
    const stage = $('[data-ax-anatomy-stage]');
    if (!section || !stage) return { bind() {} };
    const shape = $('[data-ax-anatomy-shape]', stage);
    const title = $('[data-ax-anatomy-title]', stage);
    const draw = pointsLayer($('[data-ax-points]', stage), { numbers: true, dot: 7 });
    const outs = $$('[data-ax-var-out]');
    const steps = $$('[data-ax-step]');
    let hot = new Set();
    let active = null;

    const go = (key) => {
      if (key === active) return;
      active = key;
      const conf = ANATOMY[key];
      writeShape(shape, conf.shape);
      hot = new Set(conf.hot);
      scrambleTo(title, conf.title, 0.5);
      steps.forEach((s) => s.classList.toggle('is-active', s.dataset.axStep === key));
      outs.forEach((o) => o.classList.toggle('is-hot', conf.vars.includes(o.dataset.axVarOut)));
    };

    const bind = () => {
      steps.forEach((s) => ScrollTrigger.create({
        trigger: s,
        start: 'top 60%',
        end: 'bottom 60%',
        onToggle: (self) => { if (self.isActive) go(s.dataset.axStep); },
      }));
    };
    go('box');

    const stageOffset = () => {
      const a = stage.getBoundingClientRect();
      const b = shape.getBoundingClientRect();
      return [b.left - a.left, b.top - a.top];
    };
    whileVisible(stage, () => {
      const w = shape.offsetWidth;
      const h = shape.offsetHeight;
      const c = readClip(shape, w, h);
      const [ox, oy] = stageOffset();
      draw(clipPoints(c, w, h), ox, oy, w, h, hot);
      outs.forEach((o) => {
        const k = o.dataset.axVarOut;
        const b = $('b', o);
        b.textContent = k === 'ct' ? `${Math.round((c.ct / w) * 100)}%` : `${Math.round(c[k])}px`;
      });
    });
    return { bind };
  }

  // -------------------------
  // Shape library filter: tiles close like an iris (clip-path circle) and the chosen group opens
  // -------------------------
  function shapeFilter() {
    const buttons = $$('[data-ax-filter]');
    const tiles = $$('[data-ax-tile]');
    let busy = null;
    const apply = (group) => {
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.axFilter === group)));
      const show = (t) => group === 'all' || t.dataset.axTile === group;
      if (!motionOK()) {
        tiles.forEach((t) => { t.hidden = !show(t); });
        ScrollTrigger.refresh();
        return;
      }
      if (busy) busy.kill();
      const leaving = tiles.filter((t) => !t.hidden && !show(t));
      const entering = tiles.filter((t) => show(t));
      busy = gsap.timeline({ onComplete: () => ScrollTrigger.refresh() })
        .to(leaving, { clipPath: 'circle(0% at 50% 50%)', duration: 0.35, ease: 'power2.in', stagger: 0.03 })
        .add(() => {
          leaving.forEach((t) => { t.hidden = true; });
          entering.forEach((t) => { t.hidden = false; });
        })
        .fromTo(entering, { clipPath: 'circle(0% at 50% 50%)' }, {
          clipPath: 'circle(75% at 50% 50%)', duration: 0.55, ease: 'power3.out', stagger: 0.04, clearProps: 'clipPath',
        });
    };
    buttons.forEach((b) => b.addEventListener('click', () => apply(b.dataset.axFilter)));
  }

  // -------------------------
  // Playground: every slider steps through the values Alfuix ships (alfuix.css), so the generated
  // HTML is always real classes. The preview gets the same values as inline variables
  // -------------------------
  const SCALE = {
    corner: [...range(0, 16), 20, 24, 25, 26, 28, 30, 32, 34, 35, 36, 48, 50, 64],
    depth: [...range(0, 16), 20, 24, 25, 26, 30, 32, 34, 35, 36, 40, 45, 48], // al-t-* / al-b-*
    side: [...range(0, 16), 20, 24, 25, 26, 28, 30, 32, 34, 35, 36, 48], // al-x-* (and al-y-*)
    extend: [...range(0, 16), 20, 24, 25, 26, 30, 32, 34, 35, 36, 40, 45, 48, 50, 55, 60, 64, 65, 70, 75, 80, 85, 90, 95, 96, 100, 120, 150],
    center: [0, 10, 25, 50, 75, 90, 100],
    border: [...range(0, 16), 20, 24],
    inlay: [...range(0, 16), 20, 24, 25, 26, 28, 30, 32],
  };
  const PG_SCALES = {
    ts: 'corner', te: 'corner', be: 'corner', bs: 'corner',
    t: 'depth', xt: 'extend', ct: 'center',
    b: 'depth', xb: 'extend',
    x: 'side', xx: 'extend',
    border: 'border', inlay: 'inlay',
  };
  const PG_PRESETS = {
    panel: { ts: 24, te: 8, be: 24, bs: 8, t: 16, xt: 96, ct: 50, b: 0, xb: 0, x: 0, xx: 0, border: 2, inlay: 8, frame: 'al-clip-both', color: 'primary' },
    tab: { ts: 0, te: 0, be: 0, bs: 0, t: 0, xt: 0, ct: 50, b: 6, xb: 35, x: 0, xx: 0, border: 2, inlay: 0, frame: 'al-clip', color: 'primary' },
    ports: { ts: 16, te: 16, be: 16, bs: 16, t: 0, xt: 0, ct: 50, b: 0, xb: 0, x: 14, xx: 48, border: 2, inlay: 0, frame: 'al-clip-border', color: 'info' },
    blade: { ts: 48, te: 0, be: 48, bs: 0, t: 24, xt: 60, ct: 75, b: 0, xb: 0, x: 0, xx: 0, border: 1, inlay: 6, frame: 'al-clip-both', color: 'warning' },
  };
  const TINTS = { primary: '16, 157, 244', warning: '255, 247, 7', info: '144, 213, 255', white: '255, 255, 255' };
  const FRAMES = ['al-clip', 'al-clip-border', 'al-clip-inlay', 'al-clip-both'];
  const hasBorder = (f) => f === 'al-clip-border' || f === 'al-clip-both';
  const hasInlay = (f) => f === 'al-clip-inlay' || f === 'al-clip-both';

  // the shortest real class list for a state (shorthands where Alfuix has them)
  function pgClasses(st) {
    const c = [st.frame];
    const corners = [st.ts, st.te, st.be, st.bs];
    if (corners.every((v) => v === corners[0])) {
      if (corners[0]) c.push(`al-corner-all-${corners[0]}`);
    } else {
      ['ts', 'te', 'be', 'bs'].forEach((k) => { if (st[k]) c.push(`al-${k}-${st[k]}`); });
    }
    const top = st.t > 0 && st.xt > 0;
    const bottom = st.b > 0 && st.xb > 0;
    if (top && bottom && st.t === st.b && st.xt === st.xb && SCALE.side.includes(st.t)) {
      c.push(`al-y-${st.t}`, `al-extend-y-${st.xt}`);
    } else {
      if (top) c.push(...(st.t === 16 && st.xt === 50 ? ['al-t-clip-x'] : [`al-t-${st.t}`, `al-extend-t-${st.xt}`]));
      if (bottom) c.push(...(st.b === 16 && st.xb === 50 ? ['al-b-clip-x'] : [`al-b-${st.b}`, `al-extend-b-${st.xb}`]));
    }
    if (top && st.ct !== 50) c.push(`al-center-t-${st.ct}`);
    if (st.x > 0 && st.xx > 0) c.push(`al-x-${st.x}`, `al-extend-x-${st.xx}`);
    if (hasBorder(st.frame)) c.push(`al-border-${st.border}`, `al-border-${st.color}-75`);
    if (hasInlay(st.frame)) c.push(`al-inlay-${st.inlay}`, `al-inlay-bg-${st.color}-10`);
    c.push(`bg-${st.color}`, 'bg-opacity-10');
    return c;
  }

  function playground() {
    const box = $('[data-ax-playground]');
    if (!box) return;
    const shape = $('[data-ax-pg-shape]', box);
    const stage = $('[data-ax-pg-stage]', box);
    const svg = $('[data-ax-points]', stage);
    const codeEl = $('[data-ax-pg-code]', box);
    const countEl = $('[data-ax-pg-count]', box);
    const sizeEl = $('[data-ax-pg-size]', box);
    const xray = $('[data-ax-pg-xray]', box);
    const inputs = $$('[data-ax-range]', box);
    const frameBtns = $$('[data-ax-frame]', box);
    const colorBtns = $$('[data-ax-color]', box);
    const draw = pointsLayer(svg, { numbers: false, dot: 6 });
    const st = { ...PG_PRESETS.panel };

    inputs.forEach((input) => {
      const scale = SCALE[PG_SCALES[input.dataset.axRange]];
      input.min = 0;
      input.max = scale.length - 1;
      input.step = 1;
      input.addEventListener('input', () => {
        st[input.dataset.axRange] = scale[Number(input.value)];
        render();
      });
    });
    frameBtns.forEach((b) => b.addEventListener('click', () => { st.frame = b.dataset.axFrame; render(); }));
    colorBtns.forEach((b) => b.addEventListener('click', () => { st.color = b.dataset.axColor; render(); }));
    $$('[data-ax-preset]', box).forEach((b) => b.addEventListener('click', () => {
      Object.assign(st, PG_PRESETS[b.dataset.axPreset]);
      render();
    }));
    const dice = $('[data-ax-random]', box);
    if (dice) {
      dice.addEventListener('click', () => {
        const any = (name, max = Infinity) => pick(SCALE[name].filter((v) => v <= max));
        Object.assign(st, {
          ts: any('corner', 48), te: any('corner', 48), be: any('corner', 48), bs: any('corner', 48),
          t: Math.random() < 0.7 ? any('depth', 32) : 0, xt: any('extend', 120), ct: pick(SCALE.center),
          b: Math.random() < 0.5 ? any('depth', 24) : 0, xb: any('extend', 96),
          x: Math.random() < 0.4 ? any('side', 20) : 0, xx: any('extend', 64),
          border: pick([1, 2, 3]), inlay: pick([4, 6, 8, 10]), frame: pick(FRAMES), color: pick(Object.keys(TINTS)),
        });
        render();
      });
    }
    if (xray) xray.addEventListener('change', () => { svg.style.display = xray.checked ? '' : 'none'; });

    function render() {
      // inputs + outputs
      inputs.forEach((input) => {
        const key = input.dataset.axRange;
        const scale = SCALE[PG_SCALES[key]];
        const idx = Math.max(0, scale.indexOf(st[key]));
        input.value = idx;
        input.style.setProperty('--ax-fill', `${(idx / (scale.length - 1)) * 100}%`);
        const out = $(`[data-ax-range-out="${key}"]`, box);
        if (out) out.textContent = key === 'ct' ? `${st[key]}%` : `${st[key]}px`;
        const disabled = (key === 'border' && !hasBorder(st.frame)) || (key === 'inlay' && !hasInlay(st.frame));
        input.disabled = disabled;
        input.closest('.ax-range').style.opacity = disabled ? 0.35 : '';
      });
      frameBtns.forEach((b) => b.setAttribute('aria-checked', String(b.dataset.axFrame === st.frame)));
      colorBtns.forEach((b) => b.setAttribute('aria-checked', String(b.dataset.axColor === st.color)));

      // preview: frame class + inline variables
      FRAMES.forEach((f) => shape.classList.toggle(f, f === st.frame));
      writeShape(shape, {
        ts: st.ts, te: st.te, be: st.be, bs: st.bs,
        t: st.t, xt: st.t ? st.xt : 0, ct: st.ct,
        b: st.b, xb: st.b ? st.xb : 0,
        e: st.x, s: st.x, xe: st.x ? st.xx : 0, xs: st.x ? st.xx : 0,
        border: hasBorder(st.frame) ? st.border : 0,
        inlay: hasInlay(st.frame) ? st.inlay : 0,
      });
      shape.style.setProperty('--ax-tint-rgb', TINTS[st.color]);

      // code
      const classes = pgClasses(st);
      codeEl.innerHTML = `&lt;<span class="tk-k">div</span> <span class="tk-p">class</span>=<span class="tk-s">"${wholeClasses(classes.join(' '))}"</span>&gt;\n  …\n&lt;/<span class="tk-k">div</span>&gt;`;
      countEl.textContent = `${classes.length} classes · 0 lines of JS`;
    }

    render();
    whileVisible(stage, () => {
      const w = shape.offsetWidth;
      const h = shape.offsetHeight;
      sizeEl.textContent = `${w} × ${h}`;
      if (xray && !xray.checked) return;
      const a = stage.getBoundingClientRect();
      const b = shape.getBoundingClientRect();
      draw(clipPoints(readClip(shape, w, h), w, h), b.left - a.left, b.top - a.top, w, h);
    });
  }

  // -------------------------
  // Install tabs (ARIA tabs; arrow keys, Home / End). The panel cuts in with a diagonal wipe
  // -------------------------
  function installTabs() {
    const box = $('[data-ax-install]');
    if (!box) return;
    const tabs = $$('[data-ax-install-tab]', box);
    const panels = $$('[data-ax-install-panel]', box);
    let current = 0;
    const select = (i, focus) => {
      current = i;
      tabs.forEach((t, k) => {
        t.setAttribute('aria-selected', String(k === i));
        t.tabIndex = k === i ? 0 : -1;
      });
      panels.forEach((p, k) => { p.hidden = k !== i; });
      if (focus) tabs[i].focus();
      if (motionOK()) {
        gsap.fromTo(panels[i], { clipPath: 'polygon(0% 0%, 0% 0%, -10% 100%, -10% 100%)' }, {
          clipPath: 'polygon(0% 0%, 110% 0%, 100% 100%, -10% 100%)', duration: 0.5, ease: 'power3.out', clearProps: 'clipPath',
        });
      }
    };
    tabs.forEach((t, k) => t.addEventListener('click', () => select(k)));
    box.addEventListener('keydown', (e) => {
      if (!e.target.matches('[data-ax-install-tab]')) return;
      const keys = { ArrowRight: current + 1, ArrowLeft: current - 1, Home: 0, End: tabs.length - 1 };
      if (!(e.key in keys)) return;
      e.preventDefault();
      select((keys[e.key] + tabs.length) % tabs.length, true);
    });
  }

  // -------------------------
  // Typers (footer names, maker roles): type, pause on and delete each word in turn, only while on screen
  // (reduced motion keeps the first word, already in the HTML)
  // -------------------------
  function typer(el) {
    if (!motionOK()) return;
    const out = $('[data-ax-typer-text]', el);
    const words = el.dataset.axTyper.split('|');
    let i = 0;
    let len = words[0].length; // the first word starts fully typed
    let dir = -1;
    let timer = null;

    const tick = () => {
      len += dir;
      out.textContent = words[i].slice(0, Math.max(len, 0));
      let wait = dir < 0 ? 45 : 95;
      if (dir < 0 && len <= 0) {
        i = (i + 1) % words.length;
        dir = 1;
        wait = 350;
      } else if (dir > 0 && len >= words[i].length) {
        dir = -1;
        wait = 1800;
      }
      timer = setTimeout(tick, wait);
    };
    const start = () => { if (!timer) timer = setTimeout(tick, 1200); };
    const stop = () => { clearTimeout(timer); timer = null; };

    ScrollTrigger.create({
      trigger: el,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: (self) => (self.isActive ? start() : stop()),
    });
  }

  // -------------------------
  // Maker, four corners: each corner tab is a role. Picking one grows that corner's --al-* variable (the
  // card's CSS transition eases it), slides both notches away from it, moves the role panel to the far
  // side and cuts it in from that corner, while a label rides the cut with its value. It turns clockwise
  // on its own while on screen (a volt ring fills round the active hexagon), pausing on hover, until the
  // visitor picks a corner. Arrow keys, Home and End move between corners. Reduced motion: no rotation
  // -------------------------
  const CORNER_ORDER = ['ts', 'te', 'be', 'bs'];
  const CORNER_ROLE = { ts: 'UI/UX Designer', te: 'Product Designer', be: 'UI Developer', bs: 'UI Engineer' };
  const CORNER_AT = { ts: '0% 0%', te: '100% 0%', be: '100% 100%', bs: '0% 100%' };

  function makerCorners() {
    const box = $('[data-ax-maker]');
    if (!box) return;
    const card = $('[data-ax-maker-card]', box);
    const tabs = $$('[data-ax-corner]', box);
    const measure = $('[data-ax-maker-measure]', box);
    const roleOut = $('[data-ax-maker-role]');
    const ROTATE = 5; // seconds per corner
    let current = 'ts';
    let lean = null; // a corner previewed on hover
    let ring = null;
    let inView = false;
    let paused = false;
    let stopped = !motionOK();

    const tabOf = (k) => tabs.find((t) => t.dataset.axCorner === k);
    const bigCut = () => (window.innerWidth < 768
      ? 96
      : Math.round(clamp(Math.min(card.offsetWidth, card.offsetHeight) * 0.46, 150, 230)));

    // the four corners and both notch centres, then the measure label on the middle of the active cut
    const paint = () => {
      const L = bigCut();
      CORNER_ORDER.forEach((k) => {
        const v = k === current ? L : k === lean ? 40 : 14;
        card.style.setProperty(`--al-${k}`, `${v}px`);
      });
      card.style.setProperty('--al-center-t', { ts: '72%', te: '28%' }[current] || '50%');
      card.style.setProperty('--al-center-b', { be: '28%', bs: '72%' }[current] || '50%');
      const w = card.offsetWidth;
      const h = card.offsetHeight;
      const [x, y, turn] = {
        ts: [L / 2 + 9, L / 2 + 9, -45],
        te: [w - L / 2 - 9, L / 2 + 9, 45],
        be: [w - L / 2 - 9, h - L / 2 - 9, -45],
        bs: [L / 2 + 9, h - L / 2 - 9, 45],
      }[current];
      measure.textContent = `--al-${current}: ${L}px`;
      measure.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) rotate(${turn}deg)`;
    };

    const sync = () => {
      if (!ring) return;
      if (inView && !paused && !document.hidden) ring.resume();
      else ring.pause();
    };
    const restartRing = () => {
      if (ring) ring.kill();
      ring = null;
      tabs.forEach((t) => $('.ax-corner-ring', t).style.removeProperty('--ax-p'));
      const el = $('.ax-corner-ring', tabOf(current));
      if (stopped) {
        el.style.setProperty('--ax-p', 1);
        return;
      }
      const state = { p: 0 };
      ring = gsap.to(state, {
        p: 1,
        duration: ROTATE,
        ease: 'none',
        paused: true,
        onUpdate: () => el.style.setProperty('--ax-p', state.p.toFixed(3)),
        onComplete: () => select(CORNER_ORDER[(CORNER_ORDER.indexOf(current) + 1) % 4]),
      });
      sync();
    };

    function select(k, { focus = false, user = false } = {}) {
      const changed = k !== current;
      current = k;
      lean = null;
      if (user) stopped = true;
      box.dataset.corner = k;
      tabs.forEach((t) => {
        const on = t.dataset.axCorner === k;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
      });
      $$('[data-ax-corner-panel]', box).forEach((p) => p.setAttribute('aria-hidden', String(p.id !== `corner-${k}`)));
      if (focus) tabOf(k).focus();
      paint();
      if (changed) {
        if (roleOut) scrambleTo(roleOut, CORNER_ROLE[k], 0.5);
        if (motionOK()) {
          gsap.fromTo(`#corner-${k}`, { clipPath: `circle(0% at ${CORNER_AT[k]})` }, {
            clipPath: `circle(150% at ${CORNER_AT[k]})`, duration: 0.9, ease: 'power3.out', clearProps: 'clipPath',
          });
        }
      }
      restartRing();
    }

    tabs.forEach((t) => {
      t.addEventListener('click', () => select(t.dataset.axCorner, { user: true }));
      t.addEventListener('pointerenter', () => {
        if (t.dataset.axCorner === current) return;
        lean = t.dataset.axCorner;
        paint();
      });
      t.addEventListener('pointerleave', () => {
        lean = null;
        paint();
      });
    });
    $('[data-ax-corner-tabs]', box).addEventListener('keydown', (e) => {
      const i = CORNER_ORDER.indexOf(current);
      const next = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: 3 }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      select(CORNER_ORDER[(next + 4) % 4], { focus: true, user: true });
    });
    box.addEventListener('pointerenter', () => { paused = true; sync(); });
    box.addEventListener('pointerleave', () => { paused = false; sync(); });
    box.addEventListener('focusin', () => { paused = true; sync(); });
    box.addEventListener('focusout', () => { paused = false; sync(); });
    document.addEventListener('visibilitychange', sync);
    ScrollTrigger.create({
      trigger: box,
      start: 'top 80%',
      end: 'bottom 20%',
      onToggle: (self) => { inView = self.isActive; sync(); },
    });
    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(paint, 120);
    });
    select('ts');
  }

  // -------------------------
  // Story blades: one open at a time. The open blade widens (a flex-grow transition) over a panel that is
  // already laid out at its full width, so the chapter is revealed rather than reflowed. From md they
  // play through on their own while on screen (a fuse burns along the open blade), pausing on hover;
  // click or the arrow keys pick one. Phones stack them and never auto-play, so the page doesn't jump
  // -------------------------
  function blades() {
    const box = $('[data-ax-blades]');
    if (!box) return;
    const items = $$('[data-ax-blade]', box);
    const tabs = items.map((b) => $('[data-ax-blade-tab]', b));
    const panels = items.map((b) => $('[data-ax-blade-panel]', b));
    const fuses = items.map((b) => $('[data-ax-blade-fuse]', b));
    const CHAPTER = 6.5; // seconds per chapter
    const playing = () => motionOK() && window.innerWidth >= 768;
    let current = 0;
    let fuse = null;
    let inView = false;
    let hovered = false;

    const sync = () => {
      if (!fuse) return;
      if (inView && !hovered && !document.hidden) fuse.resume();
      else fuse.pause();
    };
    const select = (i, focus) => {
      const changed = i !== current;
      current = i;
      items.forEach((b, k) => b.classList.toggle('is-open', k === i));
      tabs.forEach((t, k) => {
        t.setAttribute('aria-selected', String(k === i));
        t.tabIndex = k === i ? 0 : -1;
      });
      // closed panels stay laid out on desktop (the blade reveals them), so keep them out of reach
      panels.forEach((p, k) => {
        p.inert = k !== i;
        p.setAttribute('aria-hidden', String(k !== i));
      });
      if (focus) tabs[i].focus();
      if (changed && motionOK() && window.innerWidth < 768) {
        gsap.fromTo(panels[i], { clipPath: 'inset(0% 0% 100% 0%)' }, {
          clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6, ease: 'power3.out', clearProps: 'clipPath',
        });
      }
      if (fuse) fuse.kill();
      fuse = null;
      fuses.forEach((f, k) => gsap.set(f, { scaleX: k === i && !playing() ? 1 : 0 }));
      if (!playing()) return;
      fuse = gsap.fromTo(fuses[i], { scaleX: 0 }, {
        scaleX: 1,
        duration: CHAPTER,
        ease: 'none',
        paused: true,
        onComplete: () => select((current + 1) % items.length),
      });
      sync();
    };

    tabs.forEach((t, k) => t.addEventListener('click', () => select(k)));
    box.addEventListener('keydown', (e) => {
      if (!e.target.matches('[data-ax-blade-tab]')) return;
      const next = { ArrowRight: current + 1, ArrowDown: current + 1, ArrowLeft: current - 1, ArrowUp: current - 1, Home: 0, End: items.length - 1 }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      select((next + items.length) % items.length, true);
    });
    box.addEventListener('pointerenter', () => { hovered = true; sync(); });
    box.addEventListener('pointerleave', () => { hovered = false; sync(); });
    document.addEventListener('visibilitychange', sync);
    ScrollTrigger.create({
      trigger: box,
      start: 'top 85%',
      end: 'bottom 15%',
      onToggle: (self) => { inView = self.isActive; sync(); },
    });
    select(0);
  }

  // -------------------------
  // Manifesto: split into words (once); each word is cut in by a laser line as the paragraph scrolls
  // through. bind() adds the scrub inside the motion context; reset() shows every word again
  // -------------------------
  function manifesto() {
    const el = $('[data-ax-words]');
    if (!el) return { bind() {}, reset() {} };
    let words = null;
    const W = 3; // each word takes three words' worth of scroll to cut in, overlapping its neighbours
    const walk = (node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) frag.append(document.createTextNode(part));
            else {
              const span = document.createElement('span');
              span.className = 'ax-word';
              span.textContent = part;
              frag.append(span);
            }
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1) walk(child);
      });
    };
    const paint = (progress) => {
      const head = progress * (words.length + W);
      words.forEach((word, i) => {
        const local = clamp((head - i) / W, 0, 1);
        word.style.setProperty('--ax-cut', `${((1 - local) * 100).toFixed(1)}%`);
        word.style.setProperty('--ax-laser', local > 0 && local < 1 ? 1 : 0);
      });
    };
    return {
      bind() {
        if (!words) {
          walk(el);
          words = $$('.ax-word', el);
        }
        const st = ScrollTrigger.create({
          trigger: el,
          start: 'top 82%',
          end: 'bottom 52%',
          onUpdate: (self) => paint(self.progress),
          onRefresh: (self) => paint(self.progress),
        });
        paint(st.progress);
      },
      reset() {
        if (!words) return;
        words.forEach((word) => {
          word.style.removeProperty('--ax-cut');
          word.style.removeProperty('--ax-laser');
        });
      },
    };
  }

  // -------------------------
  // Cursor (fine pointers, motion allowed; the native cursor stays visible): an eight-point polygon.
  // Idle it is a small cut-corner octagon turning slowly; over anything clickable it morphs into an
  // Alfuix frame around it (same eight points, so the polygon simply interpolates), with an optional tag
  // -------------------------
  function polyCursor(on) {
    if (!on) return;
    const svg = svgEl('svg', { class: 'ax-cursor', 'aria-hidden': 'true' });
    const poly = svgEl('polygon');
    svg.append(poly);
    const tag = document.createElement('span');
    tag.className = 'ax-cursor-tag';
    tag.setAttribute('aria-hidden', 'true');
    document.body.append(svg, tag);

    const TARGETS = 'a, button, [role="button"], [data-ax-cursor], input[type="range"], .form-check-input, [tabindex="0"]';
    const size = () => {
      svg.setAttribute('width', window.innerWidth);
      svg.setAttribute('height', window.innerHeight);
      svg.setAttribute('viewBox', `0 0 ${window.innerWidth} ${window.innerHeight}`);
    };
    size();
    window.addEventListener('resize', size);

    const mouse = { x: -100, y: -100, down: false, shown: false };
    let target = null;
    let spin = 0;
    const cur = new Array(16).fill(-100);

    // a cut-corner rectangle as eight points (cx, cy centre; half sizes; corner cut c; rotation r)
    const octagon = (cx, cy, hw, hh, c, r = 0) => {
      const pts = [[-hw + c, -hh], [hw - c, -hh], [hw, -hh + c], [hw, hh - c], [hw - c, hh], [-hw + c, hh], [-hw, hh - c], [-hw, -hh + c]];
      const cos = Math.cos(r);
      const sin = Math.sin(r);
      return pts.flatMap(([x, y]) => [cx + x * cos - y * sin, cy + x * sin + y * cos]);
    };

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      if (!mouse.shown) {
        mouse.shown = true;
        for (let i = 0; i < 16; i += 2) {
          cur[i] = mouse.x;
          cur[i + 1] = mouse.y;
        }
      }
      const hit = e.target.closest && e.target.closest(TARGETS);
      // the headache cards keep the small cursor: a frame round them would hide their corner rings
      target = hit && !hit.disabled && !hit.matches('[data-ax-slice]') ? hit : null;
    }, { passive: true });
    document.addEventListener('pointerdown', () => { mouse.down = true; });
    document.addEventListener('pointerup', () => { mouse.down = false; });
    document.addEventListener('mouseleave', () => { mouse.shown = false; target = null; });

    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      spin += dt * 0.9;
      let goal;
      let label = '';
      if (target && document.contains(target)) {
        const r = target.getBoundingClientRect();
        const pad = mouse.down ? 2 : 6;
        const c = Math.min(12, r.height / 3);
        goal = octagon(r.left + r.width / 2, r.top + r.height / 2, r.width / 2 + pad, r.height / 2 + pad, c);
        label = target.dataset.axCursor || '';
        svg.classList.add('is-locked');
        tag.style.transform = `translate(${Math.round(r.right - 8)}px, ${Math.round(r.bottom + 6)}px)`;
      } else {
        const s = mouse.down ? 7 : 11;
        goal = octagon(mouse.x, mouse.y, s, s, s * 0.42, spin);
        svg.classList.remove('is-locked');
      }
      tag.textContent = label;
      tag.classList.toggle('is-on', !!label);
      const k = 1 - Math.pow(0.0005, dt);
      for (let i = 0; i < 16; i++) cur[i] = lerp(cur[i], goal[i], k);
      let pts = '';
      for (let i = 0; i < 16; i += 2) pts += `${cur[i].toFixed(1)},${cur[i + 1].toFixed(1)} `;
      poly.setAttribute('points', pts);
      svg.style.opacity = mouse.shown ? 1 : 0;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  // -------------------------
  // Magnetic buttons: drift a little towards the pointer
  // -------------------------
  function magnets(on) {
    if (!on) return;
    $$('[data-ax-magnet]').forEach((el) => {
      const toX = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'power3.out' });
      const toY = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'power3.out' });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        toX(((e.clientX - r.left) / r.width - 0.5) * 14);
        toY(((e.clientY - r.top) / r.height - 0.5) * 10);
      });
      el.addEventListener('pointerleave', () => { toX(0); toY(0); });
    });
  }

  // chips drift with the pointer at their own depth
  function chipParallax(on) {
    const stage = $('[data-ax-stage]');
    if (!on || !stage) return;
    const chips = $$('[data-ax-chip]').map((chip) => ({
      depth: parseFloat(chip.dataset.depth) || 1,
      x: gsap.quickTo(chip, 'x', { duration: 0.8, ease: 'power3.out' }),
      y: gsap.quickTo(chip, 'y', { duration: 0.8, ease: 'power3.out' }),
    }));
    window.addEventListener('pointermove', (e) => {
      const dx = e.clientX / window.innerWidth - 0.5;
      const dy = e.clientY / window.innerHeight - 0.5;
      chips.forEach((c) => {
        c.x(dx * 18 * c.depth);
        c.y(dy * 14 * c.depth);
      });
    }, { passive: true });
  }

  // numbers count up (or down to zero) when they scroll in
  function counters() {
    $$('[data-ax-count], [data-ax-countup]').forEach((el) => {
      const to = parseFloat(el.dataset.axCount ?? el.dataset.axCountup);
      const from = parseFloat(el.dataset.axFrom || 0);
      if (!motionOK()) {
        el.textContent = fmt(to);
        return;
      }
      const state = { v: from };
      el.textContent = fmt(from);
      gsap.to(state, {
        v: to,
        duration: 1.6,
        ease: 'power2.out',
        onUpdate: () => { el.textContent = fmt(state.v); },
        scrollTrigger: { trigger: el, start: 'top 92%', once: true },
      });
    });
  }

  // -------------------------
  // Motion (respects prefers-reduced-motion)
  // -------------------------
  const forge = heroForge();
  shardField();
  xrayLens();
  slices();
  shapeFilter();
  playground();
  installTabs();
  reactCards();
  counters();
  $$('[data-ax-typer]').forEach(typer);
  makerCorners();
  blades();

  // the media-query callback below re-runs whenever a breakpoint changes (its tweens and triggers are
  // reverted first); anything that builds DOM or listeners is made once, outside it or behind first()
  const words = manifesto();
  const anatomyStage = anatomy();
  const done = new Set();
  const first = (key) => (done.has(key) ? false : (done.add(key), true));

  const mm = gsap.matchMedia();
  mm.add({
    motion: '(prefers-reduced-motion: no-preference)',
    desktop: '(min-width: 992px)',
  }, (context) => {
    const { motion, desktop } = context.conditions;

    if (desktop) anatomyStage.bind();

    if (!motion) {
      unhideHero();
      forge.start();
      return undefined;
    }

    // hero intro (once), after the loader: headline lines rise, the forge opens from a slit, chips pop in
    if (first('intro')) {
      gsap.set('[data-ax-line]', { yPercent: 110 });
      gsap.set('[data-ax-hero]', { autoAlpha: 0, y: 24 });
      gsap.set('[data-ax-forge]', { clipPath: 'inset(50% 0% 50% 0%)' });
      gsap.set('[data-ax-chip]', { autoAlpha: 0, scale: 0.6 }); // chips keep their own al-clip-border polygon, so they scale in
      unhideHero();
      afterLoader(() => {
        const scramble = $('[data-ax-scramble]');
        gsap.timeline({ defaults: { ease: 'power3.out' } })
          .to('[data-ax-hero]', { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.08, clearProps: 'opacity,visibility,transform' }, 0)
          .to('[data-ax-line]', { yPercent: 0, duration: 1, stagger: 0.12, clearProps: 'transform' }, 0.1)
          .add(() => scramble && scrambleTo(scramble, scramble.textContent, 1), 0.2)
          .to('[data-ax-forge]', { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'expo.inOut', clearProps: 'clipPath' }, 0.3)
          .to('[data-ax-chip]', { autoAlpha: 1, scale: 1, duration: 0.6, stagger: 0.12, ease: 'back.out(1.7)', clearProps: 'opacity,visibility' }, 1)
          .add(() => forge.start(), 1.2);
      });
    }

    // section reveals: copy is laser-cut in along a slanted edge (closed up front, so nothing flashes)
    gsap.set('[data-ax-cut]', { clipPath: 'polygon(0% 0%, 0% 0%, -12% 100%, -12% 100%)' });
    ScrollTrigger.batch('[data-ax-cut]', {
      start: 'top 88%',
      once: true,
      onEnter: (batch) => gsap.to(batch, {
        clipPath: 'polygon(0% 0%, 112% 0%, 100% 100%, -12% 100%)', duration: 0.9, ease: 'power3.out', stagger: 0.1, clearProps: 'clipPath',
      }),
    });

    // card grids unfold from a diamond into their full box
    $$('[data-ax-unfold]').forEach((grid) => {
      gsap.fromTo(grid.children, { clipPath: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)', autoAlpha: 0, scale: 0.92 }, {
        clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)',
        autoAlpha: 1,
        scale: 1,
        duration: 0.9,
        ease: 'expo.out',
        stagger: 0.08,
        clearProps: 'clipPath,transform',
        scrollTrigger: { trigger: grid, start: 'top 82%', once: true },
      });
    });

    // explicit fromTo everywhere: a re-run must never read an element mid-animation as its end state
    $$('[data-ax-stagger]').forEach((group) => {
      gsap.fromTo(group.children, { autoAlpha: 0, y: 28 }, {
        autoAlpha: 1,
        y: 0,
        duration: 0.7,
        ease: 'power3.out',
        stagger: 0.09,
        clearProps: 'opacity,visibility,transform',
        scrollTrigger: { trigger: group, start: 'top 85%', once: true },
      });
    });

    // honeycomb swatches pop in from the middle out (the cells, so the hexagons keep their hover transition)
    const combs = $$('[data-ax-honeycomb] > li');
    if (combs.length) {
      gsap.fromTo(combs, { scale: 0, autoAlpha: 0 }, {
        scale: 1,
        autoAlpha: 1,
        duration: 0.7,
        ease: 'back.out(1.6)',
        stagger: { each: 0.05, from: 'center' },
        clearProps: 'opacity,visibility,transform',
        scrollTrigger: { trigger: '[data-ax-honeycomb]', start: 'top 85%', once: true },
      });
    }

    words.bind();
    if (desktop && finePointer() && first('cursor')) polyCursor(true);
    if (finePointer() && first('magnets')) magnets(true);
    if (desktop && finePointer() && first('chips')) chipParallax(true);
    return () => words.reset();
  });

  // -------------------------
  // Scroll progress (notched bar, clip-path) + active nav
  // -------------------------
  const progress = $('[data-ax-progress]');
  if (progress) {
    ScrollTrigger.create({
      start: 0,
      end: 'max',
      refreshPriority: -1,
      onUpdate: (self) => progress.style.setProperty('--ax-p', `${(self.progress * 100).toFixed(2)}%`),
    });
  }

  // one trigger per section drives both the header nav and the mobile tab bar
  const navLinks = $$('[data-ax-nav]');
  [...new Set(navLinks.map((link) => link.getAttribute('href')))].forEach((href) => {
    const section = $(href);
    if (!section) return;
    const links = navLinks.filter((link) => link.getAttribute('href') === href);
    ScrollTrigger.create({
      trigger: section,
      start: 'top 50%',
      end: 'bottom 50%',
      refreshPriority: -1,
      onToggle: (self) => links.forEach((link) => {
        link.classList.toggle('active', self.isActive);
        if (self.isActive) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      }),
    });
  });

  ScrollTrigger.sort();

  // web fonts (Jura, Roboto) change line heights after first layout
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => ScrollTrigger.refresh());
  }
})();
