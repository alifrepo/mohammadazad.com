/*!
 * Mizan - personal accountant app showcase page interactions (product/mizan/)
 * Requires gsap.js + ScrollTrigger (3.12.2); the simulators and phone screens also work without them
 *
 * © 2026 Mohammad Azad
 */
(function () {
  'use strict';

  const root = document.documentElement;
  const unhideHero = () => root.classList.remove('mz-preload');

  // -------------------------
  // Page loader (same as index.html / main.js): shown for at least 1.5s, capped at 4s
  // -------------------------
  const LOADER_MIN_TIME = 1500;
  const LOADER_MAX_TIME = 4000;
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
  setTimeout(hideLoader, LOADER_MAX_TIME); // a slow font never keeps the page covered

  // -------------------------
  // Helpers
  // -------------------------
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const money = (n, digits = 2) => `$${n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
  const pad = (n, len = 2) => String(n).padStart(len, '0');
  const headerH = () => ($('header') ? $('header').offsetHeight : 0);

  const hasGsap = typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';
  const motionOK = () => window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
  const animate = () => hasGsap && motionOK();

  // phones: groups of chips scroll sideways (data-mz-swipe); bring one to the middle of its row, if it scrolls
  function centerInRow(item, smooth = true) {
    const row = item && item.parentElement;
    if (!row || row.scrollWidth <= row.clientWidth) return;
    row.scrollTo({ left: item.offsetLeft - (row.clientWidth - item.offsetWidth) / 2, behavior: smooth && animate() ? 'smooth' : 'auto' });
  }
  $$('[data-mz-swipe]').forEach((row) => row.addEventListener('click', (e) => {
    centerInRow(Array.from(row.children).find((c) => c.contains(e.target)));
  }));

  // -------------------------
  // Cash-register reels: each character rolls up a strip of look-alike characters and lands on itself.
  // Screen readers get the final text at once; when the roll ends the element is plain text again
  // -------------------------
  const DIGITS = '0123456789';
  const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const LOWER = 'abcdefghijkmnopqrstuvwxyz';
  const lookAlikes = (ch) => {
    if (/\d/.test(ch)) return DIGITS;
    if (/[A-Z]/.test(ch)) return UPPER;
    return /[a-z]/.test(ch) ? LOWER : '';
  };
  const pick = (set) => set[Math.floor(Math.random() * set.length)];

  // builds the reels into el and returns their timeline; `from` keeps a prefix still (e.g. "MZ-")
  function reel(el, text, { charset = '', from = 0, rolls = 8, stagger = 0.06, duration = 1.1, onDone } = {}) {
    const done = () => {
      el.textContent = text;
      if (onDone) onDone();
    };
    if (!animate()) {
      done();
      return null;
    }
    const sr = document.createElement('span');
    sr.className = 'visually-hidden';
    sr.textContent = text;
    const shown = document.createElement('span');
    shown.className = 'mz-reel';
    shown.setAttribute('aria-hidden', 'true');
    const strips = [];

    Array.from(text).forEach((ch, i) => {
      const set = i < from ? '' : charset || lookAlikes(ch);
      if (!set) {
        shown.appendChild(document.createTextNode(ch));
        return;
      }
      const cell = document.createElement('span');
      cell.className = 'mz-reel-cell';
      const sizer = document.createElement('span');
      sizer.className = 'mz-reel-sizer';
      sizer.textContent = ch;
      const strip = document.createElement('span');
      strip.className = 'mz-reel-strip';
      const n = rolls + strips.length; // later characters roll a little longer, so they land left to right
      for (let k = 0; k < n; k++) {
        const s = document.createElement('span');
        s.textContent = pick(set);
        strip.appendChild(s);
      }
      const last = document.createElement('span');
      last.textContent = ch;
      strip.appendChild(last);
      cell.append(sizer, strip);
      shown.appendChild(cell);
      strips.push({ strip, n });
    });

    el.replaceChildren(sr, shown);
    const tl = gsap.timeline({ onComplete: done });
    strips.forEach(({ strip, n }, i) => {
      tl.fromTo(strip, { yPercent: 0 }, { yPercent: (-100 * n) / (n + 1), duration: duration + i * 0.03, ease: 'power3.out' }, i * stagger);
    });
    return tl;
  }

  // -------------------------
  // SVG balances (ledger tally + zakat): the beam turns about its knob and each pan turns back by the same
  // angle about its hook, so the pans always hang level. Negative angles drop the left pan
  // -------------------------
  function balance(svg) {
    const beam = $('[data-mz-tip-beam]', svg);
    const knob = $('.mz-weigh-knob', svg);
    const cx = Number(knob.getAttribute('cx'));
    const cy = Number(knob.getAttribute('cy'));
    const pans = $$('[data-mz-tip-pan]', svg).map((el) => ({ el, x: Number(el.dataset.x), y: Number(el.dataset.y) }));
    const state = { a: 0 };

    const draw = () => {
      beam.setAttribute('transform', `rotate(${state.a.toFixed(2)} ${cx} ${cy})`);
      pans.forEach((p) => p.el.setAttribute('transform', `rotate(${(-state.a).toFixed(2)} ${p.x} ${p.y})`));
    };
    const set = (a) => {
      if (hasGsap) gsap.killTweensOf(state);
      state.a = a;
      draw();
    };
    // a real balance overshoots and settles
    const tip = (a) => {
      if (!animate()) {
        set(a);
        return;
      }
      gsap.to(state, { a, duration: 1.8, ease: 'elastic.out(1, 0.4)', overwrite: true, onUpdate: draw });
    };
    return { set, tip };
  }

  // -------------------------
  // Hero phone: five real screens behind tabs (ARIA tabs, arrow keys move between them).
  // They advance by themselves while on screen, until the visitor picks one
  // -------------------------
  const phone = (function phoneScreens() {
    const tabs = $$('[data-mz-tab]');
    if (!tabs.length) return null;
    const screens = tabs.map((t) => $(`#${t.getAttribute('aria-controls')}`));
    const stage = $('[data-mz-stage]');
    const DWELL = 4.5; // seconds per screen
    const changed = [];
    let current = 0;
    let swap = null;
    let fill = null;
    let picked = false;
    let inView = false;
    let paused = false;

    // the balance's money pan shows the figure the current screen leads with; the value rolls in like the stats
    const chip = $('[data-mz-chip]'); // the first chip is the money pan's
    const chipLabel = chip && $('[data-mz-chip-label]', chip);
    const chipValue = chip && $('[data-mz-chip-value]', chip);
    let chipRoll = null;
    const setChip = (tab) => {
      if (!chipLabel || !chipValue || !tab.dataset.mzChipValue) return;
      chipLabel.textContent = tab.dataset.mzChipLabel;
      if (chipRoll) chipRoll.kill(); // a quick second switch must not land the first value over it
      chipRoll = reel(chipValue, tab.dataset.mzChipValue, { rolls: 6, stagger: 0.03, duration: 0.7, onDone: () => { chipRoll = null; } });
    };

    // hidden screenshots are lazy, so they'd only start loading when shown; fetch them once the page has settled
    const preload = () => screens.forEach((s) => {
      const img = $('img', s);
      if (img && img.loading === 'lazy') img.loading = 'eager';
    });
    if (document.readyState === 'complete') setTimeout(preload, 1200);
    else window.addEventListener('load', () => setTimeout(preload, 1200));

    function show(i, { focus = false } = {}) {
      if (i === current) return;
      if (swap) swap.progress(1); // a click mid-transition finishes the last one first
      const from = screens[current];
      const to = screens[i];
      tabs.forEach((t, k) => {
        t.setAttribute('aria-selected', String(k === i));
        t.tabIndex = k === i ? 0 : -1;
      });
      if (focus) tabs[i].focus();
      current = i;
      setChip(tabs[i]);
      changed.forEach((fn) => fn(i));

      if (!animate()) {
        from.hidden = true;
        to.hidden = false;
        return;
      }
      to.hidden = false;
      // the old screen sinks away; the new one prints down from the top
      swap = gsap.timeline({ onComplete: () => { swap = null; } })
        .to(from, {
          autoAlpha: 0, y: 14, duration: 0.25, ease: 'power2.in',
          onComplete: () => { from.hidden = true; gsap.set(from, { clearProps: 'opacity,visibility,transform' }); },
        }, 0)
        .fromTo(to, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.7, ease: 'power3.out', clearProps: 'clipPath' }, 0.12)
        .from(to.children, { y: -10, autoAlpha: 0, duration: 0.5, ease: 'power3.out', clearProps: 'opacity,visibility,transform' }, 0.18);
    }

    const stopAuto = () => {
      if (fill) fill.kill();
      fill = null;
      tabs.forEach((t) => t.style.removeProperty('--mz-fill'));
    };
    // the selected tab's underline fills; when it's full the next screen comes up
    const startAuto = () => {
      stopAuto();
      if (picked || !animate()) return;
      fill = gsap.fromTo(tabs[current], { '--mz-fill': 0 }, {
        '--mz-fill': 1, duration: DWELL, ease: 'none',
        onComplete: () => { show((current + 1) % tabs.length); startAuto(); },
      });
      if (!inView || paused) fill.pause();
    };
    const holdAuto = () => { if (fill) (inView && !paused ? fill.resume() : fill.pause()); };

    const pick = (i, focus) => {
      picked = true;
      stopAuto();
      show(i, { focus });
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => pick(i));
      tab.addEventListener('keydown', (e) => {
        const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        pick((to + tabs.length) % tabs.length, true);
      });
    });

    if (stage) {
      stage.addEventListener('pointerenter', () => { paused = true; holdAuto(); });
      stage.addEventListener('pointerleave', () => { paused = false; holdAuto(); });
      stage.addEventListener('focusin', () => { paused = true; holdAuto(); });
      stage.addEventListener('focusout', () => { paused = false; holdAuto(); });
      new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        holdAuto();
      }, { threshold: 0.3 }).observe(stage);
    }

    return { start: startAuto, stop: stopAuto, onChange: (fn) => changed.push(fn) };
  })();

  // -------------------------
  // Problems ledger: headaches weigh the left pan down; each row that resolves crosses its problem out,
  // stamps its solution and lifts the beam a little, until it's level
  // -------------------------
  const ledger = (function problemLedger() {
    const box = $('[data-mz-ledger]');
    if (!box) return null;
    const rows = $$('[data-mz-ledger-row]', box);
    const countEl = $('[data-mz-ledger-count]');
    const svg = $('[data-mz-ledger-scale]');
    const rig = svg ? balance(svg) : null;
    const HEAVY = -14;
    let solved = rows.length;

    const angle = () => HEAVY * (1 - solved / rows.length);
    const setCount = () => { if (countEl) countEl.textContent = solved; };

    return {
      rows,
      arm() {
        box.classList.add('is-armed');
        rows.forEach((r) => r.classList.remove('is-resolved'));
        solved = 0;
        setCount();
        if (rig) rig.set(angle());
      },
      resolve(row) {
        if (row.classList.contains('is-resolved')) return;
        row.classList.add('is-resolved');
        solved += 1;
        setCount();
        if (rig) rig.tip(angle());
      },
      settle() {
        box.classList.remove('is-armed');
        rows.forEach((r) => r.classList.add('is-resolved'));
        solved = rows.length;
        setCount();
        if (rig) rig.set(0);
      },
    };
  })();
  if (ledger) ledger.settle();

  // -------------------------
  // Zakat & Nisab: same maths as the app (2.5% of net wealth once it reaches the gold Nisab).
  // Your wealth and the Nisab sit on the two pans as coin stacks, and the beam tips towards the heavier one
  // -------------------------
  const NISAB = 5680;
  const zakat = (function zakatDemo() {
    const box = $('[data-mz-zakat]');
    if (!box) return null;
    const inputs = $$('[data-mz-z]', box);
    const netEl = $('[data-mz-z-net]', box);
    const dueEl = $('[data-mz-z-due]', box);
    const statusEl = $('[data-mz-z-status]', box);
    const liveEl = $('[data-mz-z-live]', box);
    const wealthEl = $('[data-mz-weigh-wealth]', box);
    const rig = balance($('[data-mz-weigh]', box));
    const stacks = { wealth: $('[data-mz-coins="wealth"]', box), nisab: $('[data-mz-coins="nisab"]', box) };
    const COIN = 1000; // dollars per coin
    const MAX_COINS = 9;
    const NS = 'http://www.w3.org/2000/svg';
    const shown = { net: 0, due: 0 };
    let target = 0;
    let liveTimer = null;

    // the stack grows or shrinks one coin at a time; new coins drop in and bounce
    function stack(group, value, drop) {
      const coins = $$('ellipse:not(.is-leaving)', group);
      const want = clamp(Math.round(value / COIN), 0, MAX_COINS);
      for (let k = coins.length; k < want; k++) {
        const c = document.createElementNS(NS, 'ellipse');
        c.setAttribute('class', 'mz-weigh-coin');
        c.setAttribute('cx', '0');
        c.setAttribute('cy', String(-2 - k * 5));
        c.setAttribute('rx', '13');
        c.setAttribute('ry', '4');
        group.appendChild(c);
        if (drop && animate()) gsap.from(c, { y: -34, opacity: 0, duration: 0.6, delay: (k - coins.length) * 0.06, ease: 'bounce.out' });
      }
      coins.slice(want).reverse().forEach((c, k) => {
        if (!animate()) {
          c.remove();
          return;
        }
        c.classList.add('is-leaving');
        gsap.to(c, { y: -16, opacity: 0, duration: 0.25, delay: k * 0.04, onComplete: () => c.remove() });
      });
    }

    const paint = () => {
      netEl.textContent = money(shown.net);
      dueEl.textContent = money(shown.due);
    };

    function calc(instant) {
      const v = {};
      inputs.forEach((input) => { v[input.dataset.mzZ] = Math.max(0, parseFloat(input.value) || 0); });
      const net = Math.max(0, v.cash + v.gold + v.trade - v.debt);
      const ok = net >= NISAB;
      const due = ok ? net * 0.025 : 0;

      statusEl.textContent = ok ? 'Qualifies for Zakat (Above $5,680)' : 'Below Nisab Benchmark (No Zakat Due)';
      statusEl.classList.toggle('is-ok', ok);
      wealthEl.textContent = money(net, 0);

      if (instant || !animate()) {
        shown.net = net;
        shown.due = due;
        paint();
      } else {
        gsap.to(shown, { net, due, duration: 0.7, ease: 'power3.out', overwrite: true, onUpdate: paint });
      }

      target = -clamp(((net - NISAB) / NISAB) * 18, -16, 16);
      if (instant) rig.set(target);
      else rig.tip(target);
      stack(stacks.wealth, net, !instant);

      clearTimeout(liveTimer);
      liveTimer = setTimeout(() => {
        liveEl.textContent = `Net eligible wealth ${money(net)}. ${statusEl.textContent}. Zakat due ${money(due)}.`;
      }, 800);
    }

    inputs.forEach((input) => input.addEventListener('input', () => calc(false)));
    stack(stacks.nisab, NISAB, false);
    calc(true);

    return {
      // played when the card scrolls in: the coins pour onto the pans and the beam finds its angle
      replay() {
        $$('ellipse', box).forEach((c) => c.remove());
        rig.set(0);
        stack(stacks.nisab, NISAB, true);
        stack(stacks.wealth, shown.net, true);
        gsap.delayedCall(0.35, () => rig.tip(target));
      },
    };
  })();

  // -------------------------
  // Paper key: 16 base-32 characters from the Web Crypto API, as in the app (no 0/O or 1/I to misread)
  // -------------------------
  const KEY_SET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

  function paperKey() {
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    const chars = Array.from(bytes, (b) => KEY_SET[b & 31]); // 256 is a multiple of 32, so every character is equally likely
    return `MZ-${[0, 4, 8, 12].map((i) => chars.slice(i, i + 4).join('')).join('-')}`;
  }

  (function keyDemo() {
    const box = $('[data-mz-key]');
    if (!box || !window.crypto || !window.crypto.getRandomValues) return;
    const out = $('[data-mz-key-out]', box);
    const paper = $('[data-mz-paper]', box);
    const btn = $('[data-mz-key-gen]', box);
    let busy = null;
    let rolling = null;

    btn.addEventListener('click', () => {
      const key = paperKey();
      if (!animate()) {
        out.textContent = key;
        return;
      }
      if (busy) busy.progress(1);
      // the slip feeds back into the slot and prints out again in steps, its characters rolling into place;
      // the live region stays quiet until the final key is in
      out.setAttribute('aria-live', 'off');
      busy = gsap.timeline({ onComplete: () => { busy = null; } })
        .to(paper, { yPercent: -104, duration: 0.35, ease: 'power2.in' })
        .add(() => {
          if (rolling) rolling.kill(); // an older roll must never land its key over this one
          rolling = reel(out, key, {
            charset: KEY_SET, from: 3, rolls: 6, stagger: 0.03, duration: 0.9,
            onDone: () => { rolling = null; out.setAttribute('aria-live', 'polite'); },
          });
        })
        .to(paper, { yPercent: 0, duration: 1, ease: 'steps(10)' });
    });
  })();

  // -------------------------
  // RTL demo: the transaction mirrors itself. Every piece is measured, the direction and language switch,
  // and each piece glides from where it was to its new place (a FLIP), so you see it cross over
  // -------------------------
  const RTL_TEXT = {
    ltr: { title: 'Monthly Groceries', cat: 'Al-Madina Hypermarket • Cash Wallet', budget: 'Category Budget Burn' },
    rtl: { title: 'البقالة الشهرية ومشتريات المنزل', cat: 'سوبرماركت المدينة • المحفظة النقدية', budget: 'معدل استهلاك الميزانية' },
  };
  const RTL_LABEL = { ltr: 'Flip to Arabic / Urdu (RTL)', rtl: 'Flip back to English (LTR)' };

  (function rtlDemo() {
    const tx = $('[data-mz-tx]');
    const btn = $('[data-mz-rtl-btn]');
    if (!tx || !btn) return;
    const label = $('[data-mz-rtl-label]', btn);
    const fields = $$('[data-mz-rtl]', tx);
    const parts = $$('[data-mz-flip]', tx);

    const apply = (dir) => {
      tx.dir = dir;
      fields.forEach((f) => {
        f.textContent = RTL_TEXT[dir][f.dataset.mzRtl];
        f.lang = dir === 'rtl' ? 'ar' : 'en';
        f.classList.toggle('mz-ar', dir === 'rtl');
      });
      label.textContent = RTL_LABEL[dir];
      btn.setAttribute('aria-pressed', String(dir === 'rtl'));
    };

    btn.addEventListener('click', () => {
      const dir = tx.dir === 'rtl' ? 'ltr' : 'rtl';
      if (!animate()) {
        apply(dir);
        return;
      }
      gsap.killTweensOf(parts);
      gsap.set(parts, { clearProps: 'transform' });
      const centre = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
      const before = parts.map((p) => centre(p.getBoundingClientRect()));
      apply(dir);
      parts.forEach((p, i) => {
        const now = centre(p.getBoundingClientRect());
        gsap.fromTo(p, { x: before[i].x - now.x, y: before[i].y - now.y }, {
          x: 0, y: 0, duration: 1, delay: i * 0.035, ease: 'expo.inOut', clearProps: 'transform',
        });
      });
      gsap.fromTo(fields, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, delay: 0.45 });
    });
  })();

  // -------------------------
  // Features rail: free swipe/scroll on phones (and wherever it isn't pinned); on desktop the motion block
  // pins the section and scrubs the cards sideways. The counter, bar and arrows work in both modes
  // -------------------------
  const rail = (function featureRail() {
    const el = $('[data-mz-rail]');
    if (!el) return null;
    const track = $('[data-mz-rail-track]', el);
    const cards = $$('[data-mz-tool]', el);
    const countEl = $('[data-mz-rail-count]');
    const bar = $('[data-mz-rail-bar]');
    const N = cards.length;
    let pin = null; // the pinned ScrollTrigger, while there is one

    const setProgress = (p) => {
      const i = Math.round(clamp(p, 0, 1) * (N - 1));
      if (countEl) countEl.textContent = `${pad(i + 1)} / ${pad(N)}`;
      if (bar) bar.style.transform = `scaleX(${(i + 1) / N})`;
    };

    el.addEventListener('scroll', () => {
      if (pin) return;
      const max = el.scrollWidth - el.clientWidth;
      setProgress(max > 0 ? el.scrollLeft / max : 0);
    }, { passive: true });

    const go = (dir) => {
      const behavior = motionOK() ? 'smooth' : 'auto';
      if (pin) {
        const step = (pin.end - pin.start) / (N - 1);
        const i = clamp(Math.round(pin.progress * (N - 1)) + dir, 0, N - 1);
        window.scrollTo({ top: pin.start + i * step, behavior });
      } else {
        const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
        el.scrollBy({ left: dir * (cards[0].offsetWidth + gap), behavior });
      }
    };
    const prev = $('[data-mz-rail-prev]');
    const next = $('[data-mz-rail-next]');
    if (prev) prev.addEventListener('click', () => go(-1));
    if (next) next.addEventListener('click', () => go(1));

    setProgress(0);
    return {
      el, track, cards, setProgress,
      setPin(trigger) {
        pin = trigger;
        el.classList.toggle('is-pinned', !!trigger);
        if (trigger) el.scrollLeft = 0;
      },
    };
  })();

  // -------------------------
  // Inside the app: the screen dial. Every screen stands on the rim of a big wheel in a Galaxy-style handset; the
  // one at the top faces you and the rest lean away round the rim, smaller and dimmer. Drag or swipe turns the
  // wheel (a flick carries on), arrows and keys step it, the chapter chips jump to a part of the app, and tapping
  // the front phone opens it whole in a <dialog>. A tick dial under the phones turns with them (a tick per
  // screen, gold where each part begins). Without JS it stays a plain swipeable row
  // -------------------------
  const dial = (function screenDial() {
    const stage = $('[data-mz-dial]');
    if (!stage) return null;
    const items = $$('[data-mz-dial-item]', stage);
    const N = items.length;
    if (!N) return null;
    const NS = 'http://www.w3.org/2000/svg';
    const rim = $('[data-mz-dial-rim]', stage);
    const ticks = $('[data-mz-dial-ticks]', stage);
    const pointer = $('[data-mz-dial-pointer]', stage);
    const chips = $$('[data-mz-dial-jump]');
    const cap = {
      box: $('[data-mz-dial-caption]'),
      group: $('[data-mz-dial-group]'),
      count: $('[data-mz-dial-count]'),
      title: $('[data-mz-dial-title]'),
      desc: $('[data-mz-dial-desc]'),
    };
    const toDeg = (r) => (r * 180) / Math.PI;
    const groupLabel = (key) => {
      const chip = chips.find((c) => c.dataset.mzDialJump === key);
      return chip ? Array.from(chip.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim() : '';
    };
    const state = { pos: 0 }; // index of the phone in front; fractional while turning
    let R = 1000; // wheel radius, px
    let step = 0.2; // angle between neighbouring phones, rad
    let cx = 0;
    let cy = 0; // centre of the front phone
    let devH = 500;
    let rimR = 0;
    let current = -1;
    let tween = null;
    let heading = 0; // the screen the wheel is turning to, so quick taps on the arrows add up
    let nums = [];
    let touched = false;

    stage.classList.add('is-ready');

    // ticks hang inwards from an arc just under the phones' bottom edges (every phone's bottom is the same
    // distance from the wheel's centre, so the arc clears them all)
    function buildRim() {
      const px = cx;
      const py = cy + R; // the wheel's centre, below the stage
      const parts = [];
      parts.push(`<circle class="mz-dial-arc" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${rimR.toFixed(1)}" />`);
      // four ticks to a screen; each screen's tick is numbered, gold where a part of the app begins
      for (let k = -4; k <= (N - 1) * 4 + 4; k++) {
        const i = k / 4;
        const a = i * step;
        const screen = k % 4 === 0 && i >= 0 && i <= N - 1;
        const group = screen && (i === 0 || items[i].dataset.group !== items[i - 1].dataset.group);
        const len = group ? 16 : screen ? 12 : k % 2 === 0 ? 7 : 4;
        const sin = Math.sin(a);
        const cos = Math.cos(a);
        const kind = group ? ' is-group' : screen ? ' is-screen' : '';
        parts.push(`<line class="mz-dial-tick${kind}" x1="${(px + rimR * sin).toFixed(1)}" y1="${(py - rimR * cos).toFixed(1)}" x2="${(px + (rimR - len) * sin).toFixed(1)}" y2="${(py - (rimR - len) * cos).toFixed(1)}" />`);
        if (screen) {
          const tr = rimR - len - 13;
          const tx = (px + tr * sin).toFixed(1);
          const ty = (py - tr * cos).toFixed(1);
          parts.push(`<text class="mz-dial-num${kind}" x="${tx}" y="${ty}" transform="rotate(${toDeg(a).toFixed(2)} ${tx} ${ty})">${pad(i + 1)}</text>`);
        }
      }
      ticks.innerHTML = parts.join('');
      nums = $$('.mz-dial-num', ticks);
      nums.forEach((n, k) => n.classList.toggle('is-on', k === current));
      const top = cy + devH / 2 + 7;
      pointer.setAttribute('d', `M${(cx - 7).toFixed(1)} ${top.toFixed(1)}h14l-7 10Z`);
    }

    function render() {
      items.forEach((item, i) => {
        const d = i - state.pos;
        const a = Math.abs(d);
        const th = d * step;
        const x = cx + R * Math.sin(th);
        const y = cy + R * (1 - Math.cos(th));
        const s = Math.max(0.6, 1 - a * 0.11);
        item.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${toDeg(th).toFixed(2)}deg) scale(${s.toFixed(3)})`;
        item.style.zIndex = String(100 - Math.round(a * 10));
        item.style.opacity = clamp(3.5 - a, 0, 1).toFixed(3); // three a side, the third fading out
        item.style.visibility = a < 3.5 ? 'visible' : 'hidden';
        item.style.setProperty('--mz-dim', Math.min(0.72, a * 0.32).toFixed(3)); // the side phones step back into the dark
      });
      ticks.setAttribute('transform', `rotate(${toDeg(-state.pos * step).toFixed(3)} ${cx.toFixed(1)} ${(cy + R).toFixed(1)})`);
      const front = Math.round(clamp(state.pos, 0, N - 1));
      if (front !== current) setFront(front);
    }

    function measure() {
      const w = stage.clientWidth;
      const devW = items[0].offsetWidth;
      devH = items[0].offsetHeight;
      R = Math.max(devW * 3.6, w * 0.75); // a gentle arc on wide screens, tighter on phones
      step = 2 * Math.asin(Math.min(0.9, (devW * 0.92) / (2 * R))); // neighbours' centres ~0.92 phone widths apart
      cx = w / 2;
      cy = devH / 2 + 24;
      rimR = R - devH / 2 - 22;
      const h = Math.round(devH + 24 + 22 + 58); // room under the phones for the rim and its numbers
      stage.style.height = `${h}px`;
      rim.setAttribute('viewBox', `0 0 ${w} ${h}`);
      buildRim();
      render();
    }

    // the caption, chapter chips and focus follow the phone in front
    function setFront(i) {
      const first = current < 0;
      const hadFocus = stage.contains(document.activeElement) && document.activeElement !== stage;
      current = i;
      items.forEach((item, k) => {
        const on = k === i;
        item.classList.toggle('is-front', on);
        item.setAttribute('aria-hidden', String(!on));
        $('button', item).tabIndex = on ? 0 : -1;
      });
      nums.forEach((n, k) => n.classList.toggle('is-on', k === i));
      if (hadFocus) $('button', items[i]).focus({ preventScroll: true });
      const item = items[i];
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.mzDialJump === item.dataset.group)));
      centerInRow(chips.find((c) => c.dataset.mzDialJump === item.dataset.group), !first);
      const swap = () => {
        cap.group.textContent = groupLabel(item.dataset.group);
        cap.count.textContent = `${pad(i + 1)} / ${pad(N)}`;
        cap.title.textContent = item.dataset.title;
        cap.desc.textContent = item.dataset.desc;
      };
      if (first || !animate()) {
        swap();
        return;
      }
      const lines = Array.from(cap.box.children);
      gsap.killTweensOf(lines);
      gsap.timeline()
        .to(lines, { autoAlpha: 0, y: -6, duration: 0.12, stagger: 0.02, ease: 'power2.in' })
        .add(swap)
        .to(lines, { autoAlpha: 1, y: 0, duration: 0.3, stagger: 0.04, ease: 'power3.out' });
    }

    function goTo(p, duration = 0.9, ease = 'power3.out') {
      heading = clamp(Math.round(p), 0, N - 1);
      if (tween) tween.kill();
      if (!animate()) {
        state.pos = heading;
        render();
        return;
      }
      tween = gsap.to(state, { pos: heading, duration, ease, onUpdate: render });
    }

    // drag or swipe turns the wheel; past either end it resists; on release a flick carries it on
    let press = null;
    let suppress = false;
    const chord = () => R * step; // px between neighbouring phones
    const onMove = (e) => {
      if (!press) return;
      const dx = e.clientX - press.x;
      if (!press.moved && Math.abs(dx) > 6) {
        press.moved = true;
        touched = true;
        stage.classList.add('is-dragging');
      }
      const now = performance.now();
      press.v = (e.clientX - press.lx) / Math.max(1, now - press.lt);
      press.lx = e.clientX;
      press.lt = now;
      let p = press.pos - dx / chord();
      if (p < 0) p *= 0.35;
      else if (p > N - 1) p = N - 1 + (p - (N - 1)) * 0.35;
      state.pos = p;
      render();
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      if (!press) return;
      const { moved, v } = press;
      press = null;
      stage.classList.remove('is-dragging');
      if (!moved) {
        goTo(state.pos, 0.4); // a press stopped it; settle on the nearest screen
        return;
      }
      suppress = true; // the click that ends a drag isn't a tap
      setTimeout(() => { suppress = false; }, 60);
      goTo(state.pos - (v * 260) / chord(), 0.9); // flick: ~260ms more travel at the release speed
    };
    stage.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      if (tween) tween.kill();
      press = { x: e.clientX, lx: e.clientX, lt: performance.now(), pos: state.pos, v: 0, moved: false };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    });

    // tap a side phone to bring it round; tap the front one to open it whole
    items.forEach((item, i) => $('button', item).addEventListener('click', () => {
      if (suppress) return;
      touched = true;
      if (i === current && Math.abs(state.pos - i) < 0.3) view(i);
      else goTo(i);
    }));
    stage.addEventListener('keydown', (e) => {
      const to = { ArrowRight: heading + 1, ArrowLeft: heading - 1, Home: 0, End: N - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      touched = true;
      goTo(to);
    });
    const prev = $('[data-mz-dial-prev]');
    const next = $('[data-mz-dial-next]');
    if (prev) prev.addEventListener('click', () => { touched = true; goTo(heading - 1); });
    if (next) next.addEventListener('click', () => { touched = true; goTo(heading + 1); });
    chips.forEach((c) => c.addEventListener('click', () => {
      touched = true;
      const first = items.findIndex((item) => item.dataset.group === c.dataset.mzDialJump);
      if (first >= 0) goTo(first, 1.1);
    }));

    // the full-size viewer: the screen in its handset (a magnifier follows the mouse over it; swipe on touch,
    // and with the magnifier off it tilts toward the mouse), its number, title and story, the other screens in
    // that part of the app, and a bar of all twenty. It steps through every screen, and the dial follows behind
    const dialog = $('[data-mz-lightbox]');
    const canView = dialog && typeof dialog.showModal === 'function';
    let view = () => {};
    if (canView) {
      const lb = (k) => $(`[data-mz-lb-${k}]`, dialog);
      const el = {
        body: lb('body'), stage: lb('stage'), phone: lb('phone'), view: lb('view'), img: lb('img'), lens: lb('lens'),
        num: lb('num'), of: lb('of'), group: lb('group'), title: lb('title'), desc: lb('desc'),
        thumbs: lb('thumbs'), bar: lb('bar'), chapters: lb('chapters'),
      };
      const attr = (t) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
      const srcOf = (item) => {
        const im = $('img', item);
        return im.currentSrc || im.src;
      };
      el.of.textContent = pad(N);
      // the chapter tabs and the bar of every screen, made once from the dial's own
      el.chapters.innerHTML = chips.map((c) => `<button type="button" class="mz-chip-btn" aria-pressed="false" data-mz-lb-jump="${c.dataset.mzDialJump}">${c.innerHTML}</button>`).join('');
      el.bar.innerHTML = items.map((item, i) => `<button type="button" class="mz-lightbox-pip${i && item.dataset.group !== items[i - 1].dataset.group ? ' is-start' : ''}" aria-label="Screen ${i + 1}: ${attr(item.dataset.title)}" data-mz-lb-pip="${i}"></button>`).join('');
      const jumps = $$('[data-mz-lb-jump]', el.chapters);
      const pips = $$('[data-mz-lb-pip]', el.bar);
      let viewing = 0;
      let rolling = null;
      let group = '';

      const fill = (i, roll) => {
        viewing = (i + N) % N;
        const item = items[viewing];
        const im = $('img', item);
        el.img.src = srcOf(item);
        el.img.alt = im.alt;
        el.img.classList.toggle('is-short', im.classList.contains('is-short'));
        el.title.textContent = item.dataset.title;
        el.desc.textContent = item.dataset.desc;
        el.group.textContent = groupLabel(item.dataset.group);
        if (rolling) rolling.kill();
        rolling = roll ? reel(el.num, pad(viewing + 1), { charset: '0123456789', rolls: 4, stagger: 0.05, duration: 0.5 }) : null;
        if (!roll) el.num.textContent = pad(viewing + 1);
        pips.forEach((p, k) => {
          p.classList.toggle('is-on', k === viewing);
          p.classList.toggle('is-seen', k < viewing);
          p.setAttribute('aria-current', String(k === viewing));
        });
        jumps.forEach((j) => j.setAttribute('aria-pressed', String(j.dataset.mzLbJump === item.dataset.group)));
        // the other screens in this part of the app (rebuilt when the part changes)
        if (group !== item.dataset.group) {
          group = item.dataset.group;
          el.thumbs.innerHTML = items.map((it, k) => (it.dataset.group === group ? `<button type="button" class="mz-lightbox-thumb" aria-label="${attr(it.dataset.title)}" data-mz-lb-thumb="${k}"><img src="${srcOf(it)}" alt="" /></button>` : '')).join('');
          if (roll && animate()) gsap.fromTo(el.thumbs.children, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.35, stagger: 0.04, delay: 0.1 });
        }
        $$('[data-mz-lb-thumb]', el.thumbs).forEach((t) => {
          const on = Number(t.dataset.mzLbThumb) === viewing;
          t.classList.toggle('is-on', on);
          t.setAttribute('aria-current', String(on));
          if (on) t.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        });
      };

      // the phone turns away and the next one turns in, from the side you're heading
      const go = (to, dir) => {
        if (to === viewing) return;
        const d = dir || Math.sign(to - viewing) || 1;
        if (!animate()) {
          fill(to, false);
          goTo(viewing);
          return;
        }
        gsap.timeline()
          .to(el.phone, { rotationY: -22 * d, x: -36 * d, autoAlpha: 0, duration: 0.18, ease: 'power2.in', overwrite: 'auto' })
          .to([el.title, el.desc], { autoAlpha: 0, y: -8, duration: 0.15, stagger: 0.03 }, 0)
          .add(() => { fill(to, true); goTo(viewing); })
          .fromTo(el.phone, { rotationY: 22 * d, x: 36 * d }, { rotationY: 0, rotationX: 0, x: 0, autoAlpha: 1, duration: 0.55, ease: 'power3.out' })
          .fromTo([el.title, el.desc], { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.05, ease: 'power3.out' }, '<0.05');
      };
      const stepView = (dir) => go((viewing + dir + N) % N, dir);

      // the magnifier: a lens over the screen at 2.4x (every screen is drawn full width from the top, so its
      // height on screen is the view's width times the image's own proportions)
      const Z = 2.4;
      const LENS = 150;
      let lensOn = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
      const setLens = (on) => {
        lensOn = on;
        el.lens.classList.remove('is-on');
        el.stage.classList.toggle('is-lens', on);
      };
      setLens(lensOn);
      el.view.addEventListener('pointermove', (e) => {
        if (!lensOn || e.pointerType !== 'mouse') return;
        const v = el.view.getBoundingClientRect();
        const s = el.stage.getBoundingClientRect();
        const x = e.clientX - v.left;
        const y = e.clientY - v.top;
        const h = v.width * ((el.img.naturalHeight / el.img.naturalWidth) || 2136 / 1080);
        el.lens.style.left = `${e.clientX - s.left - LENS / 2}px`;
        el.lens.style.top = `${e.clientY - s.top - LENS / 2}px`;
        el.lens.style.backgroundImage = `url("${el.img.currentSrc || el.img.src}")`;
        el.lens.style.backgroundSize = `${v.width * Z}px ${h * Z}px`;
        el.lens.style.backgroundPosition = `${LENS / 2 - x * Z}px ${LENS / 2 - y * Z}px`;
        el.lens.classList.add('is-on');
      });
      el.view.addEventListener('pointerleave', () => el.lens.classList.remove('is-on'));
      el.stage.addEventListener('pointermove', (e) => {
        if (lensOn || e.pointerType !== 'mouse' || !animate()) return;
        const r = el.stage.getBoundingClientRect();
        gsap.to(el.phone, { rotationY: ((e.clientX - r.left) / r.width - 0.5) * 16, rotationX: -((e.clientY - r.top) / r.height - 0.5) * 12, duration: 0.6, ease: 'power3.out', overwrite: 'auto' });
      });
      el.stage.addEventListener('pointerleave', () => {
        if (animate()) gsap.to(el.phone, { rotationY: 0, rotationX: 0, duration: 0.6, ease: 'power3.out', overwrite: 'auto' });
      });

      // swipe on touch
      let swipe = null;
      el.stage.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse') return;
        swipe = { x: e.clientX, y: e.clientY };
      });
      el.stage.addEventListener('pointerup', (e) => {
        if (!swipe) return;
        const dx = e.clientX - swipe.x;
        const dy = e.clientY - swipe.y;
        swipe = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) stepView(dx < 0 ? 1 : -1);
      });
      el.stage.addEventListener('pointercancel', () => { swipe = null; });

      view = (i) => {
        group = '';
        fill(i, false);
        dialog.showModal();
        root.classList.add('mz-lb-open');
        if (!animate()) return;
        gsap.fromTo(el.body, { autoAlpha: 0, scale: 0.95 }, { autoAlpha: 1, scale: 1, duration: 0.45, ease: 'back.out(1.5)', clearProps: 'transform' });
        gsap.fromTo(el.phone, { rotationY: -28, x: -40, autoAlpha: 0 }, { rotationY: 0, x: 0, autoAlpha: 1, duration: 0.8, ease: 'power3.out', delay: 0.05 });
        gsap.fromTo(el.thumbs.children, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.35, stagger: 0.04, delay: 0.25 });
      };
      // the scroll lock is lifted on every way out: the "close" event alone isn't reliable in every browser
      const unlock = () => root.classList.remove('mz-lb-open');
      const shut = () => {
        dialog.close();
        unlock();
      };
      $$('[data-mz-lb-step]', dialog).forEach((b) => b.addEventListener('click', () => stepView(Number(b.dataset.mzLbStep))));
      pips.forEach((p) => p.addEventListener('click', () => go(Number(p.dataset.mzLbPip))));
      jumps.forEach((j) => j.addEventListener('click', () => go(items.findIndex((item) => item.dataset.group === j.dataset.mzLbJump))));
      el.thumbs.addEventListener('click', (e) => {
        const t = e.target.closest('[data-mz-lb-thumb]');
        if (t) go(Number(t.dataset.mzLbThumb));
      });
      $('[data-mz-lb-close]', dialog).addEventListener('click', shut);
      dialog.addEventListener('click', (e) => { if (e.target === dialog) shut(); }); // a click on the backdrop
      dialog.addEventListener('keydown', (e) => {
        if (e.key === 'm' || e.key === 'M') {
          setLens(!lensOn);
          return;
        }
        const dir = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (!dir) return;
        e.preventDefault();
        stepView(dir);
      });
      dialog.addEventListener('cancel', unlock); // Esc
      dialog.addEventListener('close', unlock);
    }

    new ResizeObserver(measure).observe(stage);
    measure();

    return {
      stage,
      // the first time the dial comes into view the phones sweep in round the rim (unless it's been used)
      spinIn() {
        if (touched || !animate()) return;
        state.pos = -3;
        render();
        goTo(0, 1.8, 'expo.out');
      },
    };
  })();

  // -------------------------
  // Shared by Expense Guard, the Zakat manager and Notifications: dates (with the Hijri calendar where the
  // browser has it), reminder settings, a counter that rolls to its new value, and a chip that flies money
  // from where it was kept to where it's counted
  // -------------------------
  const DAY_MS = 86400000;
  const HAWL = 354; // days in a lunar year
  const HEADS = [30, 14, 7, 1]; // heads-up days before a Hawl completes
  const today = (() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  })();
  const dateAt = (day) => new Date(today.getTime() + Math.floor(day) * DAY_MS);
  const fmtDate = (d) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const fmtShort = (d) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const fmtMonth = (d) => d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
  const fmtLong = (d) => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const hijri = (() => {
    try {
      const full = new Intl.DateTimeFormat('en-GB-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' });
      const year = new Intl.DateTimeFormat('en-GB-u-ca-islamic-umalqura', { year: 'numeric' });
      if (!/AH/.test(year.format(today))) return null; // no Islamic calendar here, so it fell back to Gregorian
      return { date: (d) => full.format(d), year: (d) => year.format(d) };
    } catch (e) {
      return null;
    }
  })();
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const to12h = (value) => {
    const [h, m] = value.split(':').map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return '';
    return `${((h + 11) % 12) + 1}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`;
  };
  const minutesOf = (value) => {
    const [h, m] = value.split(':').map(Number);
    return h * 60 + m;
  };
  const fillRange = (input) => input.style.setProperty('--mz-fill', `${((input.value - input.min) / (input.max - input.min)) * 100}%`);

  // reminder settings: the Notifications section sets them, and its lock screen and the Zakat manager's
  // banners follow (a heads-up switched off there never arrives here either)
  const prefs = { zakat: true, heads: { 30: true, 14: true, 7: true, 1: true }, daily: true, time: '17:00' };
  const prefsWatchers = [];
  const watchPrefs = (fn) => prefsWatchers.push(fn);
  const setPrefs = (patch) => {
    Object.assign(prefs, patch);
    prefsWatchers.forEach((fn) => fn(patch));
  };
  const headOn = (days) => prefs.zakat && (days === 0 || prefs.heads[days]);

  const counting = new WeakMap();
  function countTo(el, to, format) {
    const from = Number(el.dataset.mzValue || 0);
    el.dataset.mzValue = to;
    if (counting.has(el)) counting.get(el).kill();
    if (!animate()) {
      el.textContent = format(to);
      return;
    }
    const o = { v: from };
    counting.set(el, gsap.to(o, { v: to, duration: 0.9, ease: 'power2.out', onUpdate: () => { el.textContent = format(o.v); } }));
  }

  function fly(from, to, text) {
    if (!animate()) return;
    const a = from.getBoundingClientRect();
    const b = to.getBoundingClientRect();
    const chip = document.createElement('span');
    chip.className = 'mz-fly';
    chip.setAttribute('aria-hidden', 'true');
    chip.textContent = text;
    document.body.appendChild(chip);
    const w = chip.offsetWidth;
    const h = chip.offsetHeight;
    gsap.timeline({ onComplete: () => chip.remove() })
      .fromTo(chip, { x: a.left + a.width / 2 - w / 2, y: a.top + a.height / 2 - h / 2, scale: 0.6, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.2 })
      .to(chip, { x: b.left + b.width / 2 - w / 2, duration: 0.8, ease: 'power1.inOut' }, '>')
      .to(chip, { y: b.top + b.height / 2 - h / 2, duration: 0.8, ease: 'back.in(1.4)' }, '<')
      .to(chip, { scale: 0.5, autoAlpha: 0, duration: 0.2 });
  }

  // -------------------------
  // Expense Guard: cancel a ghost subscription and its yearly cost is kept; put an impulse buy on a timer, let
  // the urge cool from red-hot to ice, then skip it and keep the money. What's kept can go to a Gullak goal
  // -------------------------
  (function expenseGuard() {
    const box = $('[data-mz-eg]');
    if (!box) return;
    const q = (k) => $(`[data-mz-eg-${k}]`, box);
    const el = {
      total: q('total'), free: q('free'), goals: q('goals'), send: q('send'), sendLabel: q('send-label'),
      drain: q('drain'), year: q('year'), empty: q('empty'),
    };
    const subs = $$('[data-mz-eg-sub]', box);
    const views = $$('[data-mz-eg-view]', box);
    const counts = { active: $('[data-mz-eg-count="active"]', box), cancelled: $('[data-mz-eg-count="cancelled"]', box) };
    const kept = { total: 0, sent: 0 };
    let view = 'active';
    const plus = (n) => `+${money(n)}`;
    const yearly = (sub) => Number(sub.dataset.price) * 12;

    const showKept = () => {
      countTo(el.total, kept.total, plus);
      countTo(el.free, kept.total - kept.sent, plus);
      countTo(el.goals, kept.sent, (n) => money(n));
      const free = kept.total - kept.sent;
      el.send.disabled = free < 0.005;
      el.sendLabel.textContent = el.send.disabled ? 'Send to a Gullak goal' : `Send ${money(free)} to Gullak`;
    };

    const showSubs = () => {
      const active = subs.filter((s) => !s.classList.contains('is-cancelled'));
      const monthly = active.reduce((t, s) => t + Number(s.dataset.price), 0);
      el.drain.textContent = money(monthly);
      el.year.textContent = money(monthly * 12);
      counts.active.textContent = active.length;
      counts.cancelled.textContent = subs.length - active.length;
      subs.forEach((s) => { s.hidden = s.classList.contains('is-cancelled') !== (view === 'cancelled'); });
      const none = subs.every((s) => s.hidden);
      el.empty.hidden = !none;
      el.empty.textContent = view === 'active' ? 'Nothing left draining: every subscription here is cancelled.' : 'Nothing cancelled yet. Cancel one to see what it saves.';
    };

    subs.forEach((sub) => {
      const btn = $('[data-mz-eg-cancel]', sub);
      const note = $('.mz-eg-sub-text span', sub);
      const name = $('.mz-eg-sub-text strong', sub).textContent;
      const usual = note.textContent;
      btn.addEventListener('click', () => {
        const cancel = !sub.classList.contains('is-cancelled');
        const amount = yearly(sub);
        if (cancel) {
          kept.total += amount;
          fly(btn, el.total, plus(amount));
        } else {
          kept.total = Math.max(0, kept.total - amount);
          kept.sent = Math.min(kept.sent, kept.total);
        }
        showKept();
        const flip = () => {
          sub.classList.toggle('is-cancelled', cancel);
          note.textContent = cancel ? `Cancelled: saves ${money(amount)} a year` : usual;
          btn.textContent = cancel ? 'Undo' : 'Cancel';
          btn.classList.toggle('is-undo', cancel);
          btn.setAttribute('aria-label', `${cancel ? 'Restore' : 'Cancel'} ${name.toLowerCase()}`);
          showSubs();
        };
        if (!animate()) {
          flip();
          return;
        }
        gsap.to(sub, { autoAlpha: 0, x: cancel ? 28 : -28, duration: 0.3, ease: 'power2.in', onComplete: () => { gsap.set(sub, { clearProps: 'opacity,visibility,transform' }); flip(); } });
      });
    });

    views.forEach((b) => b.addEventListener('click', () => {
      view = b.dataset.mzEgView;
      views.forEach((v) => v.setAttribute('aria-pressed', String(v === b)));
      showSubs();
      if (animate()) gsap.fromTo(subs.filter((s) => !s.hidden), { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.35, stagger: 0.05, clearProps: 'opacity,visibility,transform' });
    }));

    el.send.addEventListener('click', () => {
      const free = kept.total - kept.sent;
      if (free < 0.005) return;
      fly(el.free, el.goals, money(free));
      kept.sent = kept.total;
      showKept();
    });

    // impulse cooling-off
    const cool = $('[data-mz-eg-cool]', box);
    const items = $$('[data-mz-eg-item]', cool);
    const waits = $$('[data-mz-eg-wait]', cool);
    const c = {
      heat: q('heat'), urge: q('urge'), left: q('left'), startRow: q('start-row'), start: q('start'),
      decide: q('decide'), ask: q('ask'), skip: q('skip'), skipLabel: q('skip-label'), buy: q('buy'), done: q('done'),
    };
    const startLabel = c.start.innerHTML;
    const URGE = ['ice-cold', 'cool', 'cooling down', 'warm', 'hot', 'red-hot'];
    const st = { p: 0 }; // share of the wait gone by
    let timer = null;
    let later = null;
    const pick = () => {
      const it = items.find((i) => i.checked);
      return { name: it.dataset.name, price: Number(it.value) };
    };
    const hours = () => Number(waits.find((w) => w.checked).value);
    const fmtLeft = (h) => (h >= 48 ? `${Math.ceil(h / 24)} days left` : `${Math.floor(h)}h ${pad(Math.floor((h % 1) * 60))}m left`);
    const draw = () => {
      const heat = 1 - 0.94 * st.p;
      c.heat.style.setProperty('--mz-heat', heat.toFixed(3));
      cool.style.setProperty('--mz-heat', heat.toFixed(3));
      c.urge.textContent = URGE[Math.round(heat * (URGE.length - 1))];
      c.left.textContent = st.p >= 1 ? 'Time’s up' : fmtLeft(hours() * (1 - st.p));
    };
    const mode = (m) => {
      c.startRow.hidden = m === 'decide' || m === 'done';
      c.decide.hidden = m !== 'decide';
      c.done.hidden = m !== 'done';
      c.start.disabled = m === 'running';
      c.start.innerHTML = m === 'running' ? '<i class="bi bi-hourglass-split"></i>Cooling off…' : startLabel;
      [...items, ...waits].forEach((i) => { i.disabled = m !== 'idle'; });
    };
    const reheat = () => {
      if (animate()) gsap.to(st, { p: 0, duration: 0.6, ease: 'power2.out', onUpdate: draw });
      else {
        st.p = 0;
        draw();
      }
      mode('idle');
    };
    const finish = (html) => {
      c.done.innerHTML = html;
      mode('done');
      clearTimeout(later);
      later = setTimeout(reheat, 3200); // a new urge comes along
    };
    c.start.addEventListener('click', () => {
      if (timer) return;
      mode('running');
      const decide = () => {
        timer = null;
        const it = pick();
        c.ask.textContent = `Time’s up. Still want the ${it.name.toLowerCase()}?`;
        c.skipLabel.textContent = `Skip it, keep ${money(it.price, 0)}`;
        mode('decide');
      };
      if (!animate()) {
        st.p = 1;
        draw();
        decide();
        return;
      }
      timer = gsap.to(st, { p: 1, duration: 3.4, ease: 'power1.inOut', onUpdate: draw, onComplete: decide });
    });
    c.skip.addEventListener('click', () => {
      const it = pick();
      kept.total += it.price;
      fly(c.skip, el.total, plus(it.price));
      showKept();
      finish(`<i class="bi bi-check-circle-fill"></i>Skipped. ${money(it.price, 0)} stays yours, counted in kept &amp; saved.`);
    });
    c.buy.addEventListener('click', () => {
      finish('<i class="bi bi-receipt"></i>Bought, with a clear head. It’s logged in Wallets as an expense.');
    });
    [...items, ...waits].forEach((i) => i.addEventListener('change', draw));

    showSubs();
    draw();
  })();

  // -------------------------
  // Zakat manager: a board of every wealth, each on its own lunar Hawl. The demo calendar runs forward and
  // stops on each due day; a card turns due, is paid at today's price (and lands in the history), then starts
  // its next Hawl or is archived. Wealth below the Nisab waits until it reaches it. Heads-up and due banners
  // follow the Notifications settings
  // -------------------------
  const METAL = {
    gold: { label: 'Gold', nisab: 85, price: NISAB / 85, min: 50, max: 90, step: 0.05 },
    silver: { label: 'Silver', nisab: 595, price: 0.95, min: 0.6, max: 1.4, step: 0.01 },
  };

  (function zakatBoard() {
    const box = $('[data-mz-zb]');
    if (!box) return;
    const SPAN = HAWL * 2; // the demo runs two lunar years
    const SPEED = 45; // demo days per second when fast-forwarding
    const MAX = 8; // wealth on the board
    const q = (k) => $(`[data-mz-zb-${k}]`, box);
    const el = {
      date: q('date'), hijri: q('hijri'), play: q('play'), playIcon: q('play-icon'), playLabel: q('play-label'),
      skip: q('skip'), reset: q('reset'), fill: q('fill'), now: q('now'), marks: q('marks'),
      from: q('from'), mid: q('mid'), to: q('to'), list: q('list'), history: q('history'),
      tracked: q('tracked'), unpaid: q('unpaid'), total: q('total'),
      toast: q('toast'), toastTitle: q('toast-title'), toastText: q('toast-text'),
      add: q('add'), addOpen: q('add-open'), addCancel: q('add-cancel'),
      addName: q('add-name'), addType: q('add-type'), addOwner: q('add-owner'), addGrams: q('add-grams'),
    };
    const filters = $$('[data-mz-zb-filter]', box);
    const counts = Object.fromEntries($$('[data-mz-zb-n]', box).map((n) => [n.dataset.mzZbN, n]));
    const sample = () => ({
      day: 0,
      wealth: [
        { id: 1, name: 'Wedding jewellery', type: 'gold', owner: 'Wife', grams: 120, start: -314, cycle: 2 },
        { id: 2, name: 'Silver tea set', type: 'silver', owner: 'Me', grams: 900, start: -204, cycle: 1 },
        { id: 3, name: 'Gold coins', type: 'gold', owner: 'Me', grams: 95, start: -64, cycle: 2, coin: true },
        { id: 4, name: 'Gold chain', type: 'gold', owner: 'Son', grams: 30, start: null, cycle: 0 },
      ],
      paid: [
        { name: 'Gold coins', owner: 'Me', cycle: 1, amount: 147.49, day: -64 },
        { name: 'Wedding jewellery', owner: 'Wife', cycle: 1, amount: 175.2, day: -314 },
      ],
    });
    let S = sample();
    let nextId = 5;
    let filter = 'all';
    let paying = null; // the card showing its pay form
    let run = null;
    let sig = '';
    let fresh = null; // the payment just added, to flash in the history
    let refs = new Map();
    let lastDay = 0;

    const due = (w) => w.start + HAWL;
    const status = (w) => {
      if (w.archived) return 'archived';
      if (w.start === null) return 'below';
      if (w.paidCycle === w.cycle) return 'paid';
      return S.day >= due(w) ? 'due' : 'counting';
    };
    const shows = (st) => (filter === 'all' ? st !== 'archived' : st === filter);
    const signature = () => S.wealth.map((w) => `${w.id}:${status(w)}:${w.cycle}:${paying === w.id}`).join('|') + filter;
    const LABEL = { counting: 'Counting', due: 'Zakat due', paid: 'Paid', below: 'Below Nisab', archived: 'Archived' };

    function payForm(w) {
      const m = METAL[w.type];
      const price = w.price || m.price;
      const metal = m.label.toLowerCase();
      return `<div class="mz-zb-pay">
        <label class="mz-group d-block mb-0"><span class="mz-label d-flex justify-content-between"><span>Today&rsquo;s ${metal} price</span><output class="font-monospace text-white" data-mz-zb-price-out>${money(price)}/g</output></span>
        <input type="range" class="mz-range" min="${m.min}" max="${m.max}" step="${m.step}" value="${price.toFixed(2)}" aria-label="Today&rsquo;s ${metal} price per gram" data-mz-zb-price></label>
        <div class="mz-zb-pay-row"><span>${w.grams} g at today&rsquo;s price</span><strong data-mz-zb-worth>${money(w.grams * price)}</strong></div>
        <div class="mz-zb-pay-row is-due"><span>Zakat to pay (2.5%)</span><strong data-mz-zb-amount>${money(w.grams * price * 0.025)}</strong></div>
        <div class="mz-zb-act"><button type="button" class="mz-btn mz-btn-primary mz-btn-sm" data-mz-zb-act="pay"><i class="bi bi-check2"></i>Pay &amp; record</button><button type="button" class="mz-btn mz-btn-ghost mz-btn-sm" data-mz-zb-act="pay-cancel">Cancel</button></div>
      </div>`;
    }

    function cardHTML(w) {
      const m = METAL[w.type];
      const st = status(w);
      const top = `<div class="mz-zb-card-top"><span class="mz-coin mz-coin-sm${w.type === 'gold' ? ' mz-coin-gold' : ''}"><i class="bi ${w.coin ? 'bi-coin' : 'bi-gem'}"></i></span><div class="mz-zb-who"><h3 class="mz-zb-name">${esc(w.name)}</h3><p class="mz-zb-meta">${m.label} &middot; ${w.grams} g &middot; ${esc(w.owner)}</p></div><span class="mz-zb-status">${LABEL[st]}</span></div>`;
      let mid;
      if (st === 'below') {
        mid = `<p class="mz-zb-line">${w.grams} g of the ${m.nisab} g Nisab, so no Hawl yet. The day it reaches the Nisab, its Hawl starts.</p>`;
      } else {
        const end = dateAt(due(w));
        mid = `<div class="mz-zb-mid">
          <div class="mz-zb-dial"><svg viewBox="-40 -40 80 80" aria-hidden="true"><circle class="mz-zb-ring mz-zb-ring-track" r="32" /><circle class="mz-zb-ring mz-zb-ring-fill" r="32" pathLength="1" transform="rotate(-90)" data-mz-zb-ring /><circle class="mz-zb-moon" r="5" cx="0" cy="-32" data-mz-zb-moon /></svg>
          <div class="mz-zb-dial-num"><strong data-mz-zb-left></strong><span data-mz-zb-unit></span></div></div>
          <dl class="mz-zb-dates"><div><dt>Hawl ${w.cycle} began</dt><dd>${fmtDate(dateAt(w.start))}</dd></div><div><dt>${st === 'counting' ? 'Completes' : 'Completed'}</dt><dd>${fmtDate(end)}</dd></div>${hijri ? `<div><dt>Hijri</dt><dd>${hijri.date(end)}</dd></div>` : ''}</dl>
        </div>`;
      }
      let act = '';
      if (st === 'below') act = `<div class="mz-zb-act"><button type="button" class="mz-btn mz-btn-ghost mz-btn-sm" data-mz-zb-act="grow"><i class="bi bi-plus-lg"></i>It grew: add ${m.nisab - w.grams + 5} g</button></div>`;
      if (st === 'due') act = paying === w.id ? payForm(w) : `<div class="mz-zb-act"><button type="button" class="mz-btn mz-btn-primary mz-btn-sm" data-mz-zb-act="pay-open" data-mz-cursor="Pay"><i class="bi bi-currency-exchange"></i>Update price &amp; pay</button></div>`;
      if (st === 'paid') act = `<div class="mz-zb-act"><button type="button" class="mz-btn mz-btn-primary mz-btn-sm" data-mz-zb-act="again"><i class="bi bi-arrow-repeat"></i>Remind me next cycle</button><button type="button" class="mz-btn mz-btn-ghost mz-btn-sm" data-mz-zb-act="archive"><i class="bi bi-archive"></i>Archive</button></div>`;
      if (st === 'archived') act = '<div class="mz-zb-act"><button type="button" class="mz-btn mz-btn-ghost mz-btn-sm" data-mz-zb-act="restore"><i class="bi bi-arrow-counterclockwise"></i>Restore</button></div>';
      return `<li class="mz-zb-card is-${st}" data-mz-zb-id="${w.id}"${shows(st) ? '' : ' hidden'}>${top}${mid}${act}</li>`;
    }

    function renderHistory() {
      if (!S.paid.length) {
        el.history.innerHTML = '<p class="mz-zb-empty mb-0">Nothing paid yet.</p>';
        return;
      }
      const groups = new Map();
      [...S.paid].sort((a, b) => b.day - a.day).forEach((p) => {
        const d = dateAt(p.day);
        const y = hijri ? hijri.year(d) : String(d.getFullYear());
        if (!groups.has(y)) groups.set(y, []);
        groups.get(y).push(p);
      });
      el.history.innerHTML = [...groups].map(([y, rows]) => `<div class="mz-zb-year">
        <div class="mz-zb-year-head"><span class="font-monospace">${y}</span><span class="font-monospace">${money(rows.reduce((t, r) => t + r.amount, 0))}</span></div>
        <ol class="list-unstyled mb-0">${rows.map((r) => `<li${r === fresh ? ' class="is-new"' : ''}><span>${esc(r.name)} &middot; ${esc(r.owner)} &middot; Hawl ${r.cycle}</span><time class="font-monospace">${fmtDate(dateAt(r.day))}</time><strong class="font-monospace">${money(r.amount)}</strong></li>`).join('')}</ol>
      </div>`).join('');
      fresh = null;
    }

    function render() {
      el.list.innerHTML = S.wealth.map(cardHTML).join('');
      if (!S.wealth.some((w) => shows(status(w)))) el.list.insertAdjacentHTML('beforeend', '<li class="mz-zb-empty">Nothing here right now.</li>');
      refs = new Map(S.wealth.map((w) => {
        const card = $(`[data-mz-zb-id="${w.id}"]`, el.list);
        return [w.id, { ring: $('[data-mz-zb-ring]', card), moon: $('[data-mz-zb-moon]', card), left: $('[data-mz-zb-left]', card), unit: $('[data-mz-zb-unit]', card) }];
      }));
      $$('[data-mz-zb-price]', el.list).forEach(fillRange);
      const st = S.wealth.map(status);
      counts.all.textContent = st.filter((s) => s !== 'archived').length;
      counts.counting.textContent = st.filter((s) => s === 'counting').length;
      counts.due.textContent = st.filter((s) => s === 'due').length;
      counts.archived.textContent = st.filter((s) => s === 'archived').length;
      el.tracked.textContent = st.filter((s) => s !== 'archived').length;
      el.unpaid.textContent = st.filter((s) => s === 'due').length;
      el.total.textContent = money(S.paid.reduce((t, p) => t + p.amount, 0));
      el.addOpen.disabled = S.wealth.length >= MAX;
      // a dot on the timeline for each Hawl still running or waiting to be paid
      el.marks.innerHTML = S.wealth.filter((w) => ['counting', 'due'].includes(status(w)) && due(w) <= SPAN && due(w) >= 0)
        .map((w) => `<span class="mz-zb-mark${w.type === 'silver' ? ' is-silver' : ''}${due(w) <= S.day ? ' is-past' : ''}" style="left: ${((due(w) / SPAN) * 100).toFixed(2)}%"></span>`).join('');
      renderHistory();
      sig = signature();
      paint();
    }

    // every frame: the date, the timeline and each card's lunar clock
    function paint() {
      el.date.textContent = fmtDate(dateAt(S.day));
      if (hijri) el.hijri.textContent = hijri.date(dateAt(S.day));
      const at = `${((S.day / SPAN) * 100).toFixed(2)}%`;
      el.fill.style.width = at;
      el.now.style.left = at;
      el.play.disabled = !run && S.day >= SPAN;
      el.skip.disabled = S.day >= SPAN;
      S.wealth.forEach((w) => {
        const r = refs.get(w.id);
        if (!r || !r.ring) return;
        const st = status(w);
        const p = st === 'counting' ? clamp((S.day - w.start) / HAWL, 0, 1) : 1;
        r.ring.style.strokeDasharray = `${p.toFixed(4)} 1`;
        const a = -Math.PI / 2 + p * Math.PI * 2;
        r.moon.setAttribute('cx', (32 * Math.cos(a)).toFixed(2));
        r.moon.setAttribute('cy', (32 * Math.sin(a)).toFixed(2));
        if (st === 'counting') {
          r.left.textContent = Math.ceil(due(w) - S.day);
          r.unit.textContent = 'days left';
        } else if (st === 'due') {
          const late = Math.floor(S.day - due(w));
          r.left.textContent = late > 0 ? late : 'Due';
          r.unit.textContent = late > 0 ? (late === 1 ? 'day overdue' : 'days overdue') : 'today';
        } else {
          r.left.textContent = '✓';
          r.unit.textContent = st === 'archived' ? 'archived' : 'paid';
        }
      });
    }

    // heads-up and due banners for every reminder day passed since the last frame (the latest one shows)
    function crossings(from, to) {
      let last = null;
      S.wealth.forEach((w) => {
        if (status(w) === 'below' || w.archived || w.paidCycle === w.cycle) return;
        [...HEADS, 0].forEach((d) => {
          const day = due(w) - d;
          if (day > from && day <= to && headOn(d) && (!last || day >= last.day)) last = { w, d, day };
        });
      });
      if (!last) return;
      const { w, d } = last;
      const who = `${w.name} (${w.owner})`;
      if (d === 0) banner('Mizan · Zakat due', `Hawl complete for ${who}. Update today’s ${METAL[w.type].label.toLowerCase()} price, then pay.`);
      else banner('Mizan · Zakat Hawl', `${who}: ${d === 1 ? 'the Hawl completes tomorrow' : `${d} days until its lunar year completes`}.`);
    }

    function tick() {
      crossings(lastDay, S.day);
      lastDay = S.day;
      if (signature() !== sig) render();
      else paint();
    }

    let toastTimer = null;
    function banner(title, text) {
      el.toastTitle.textContent = title;
      el.toastText.textContent = text;
      el.toast.hidden = false;
      clearTimeout(toastTimer);
      if (animate()) gsap.fromTo(el.toast, { y: -16, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.45, ease: 'back.out(1.6)' });
      toastTimer = setTimeout(() => {
        if (!animate()) {
          el.toast.hidden = true;
          return;
        }
        gsap.to(el.toast, { y: -12, autoAlpha: 0, duration: 0.3, onComplete: () => { el.toast.hidden = true; } });
      }, 3600);
    }

    // time runs forward only: to the next due day (or the end of the demo), where it stops
    const setPlaying = (on) => {
      el.playIcon.className = `bi ${on ? 'bi-pause-fill' : 'bi-play-fill'}`;
      el.playLabel.textContent = on ? 'Pause' : 'Fast-forward';
    };
    const stop = () => {
      if (run) run.kill();
      run = null;
      setPlaying(false);
    };
    const nextStop = () => Math.min(SPAN, ...S.wealth.filter((w) => status(w) === 'counting').map(due).filter((d) => d > S.day));
    function runTo(target, duration, ease = 'none') {
      stop();
      if (!animate()) {
        S.day = target;
        tick();
        paint();
        return;
      }
      setPlaying(true);
      run = gsap.to(S, { day: target, duration, ease, onUpdate: tick, onComplete: () => { run = null; setPlaying(false); paint(); } });
    }
    el.play.addEventListener('click', () => {
      if (run) {
        stop();
        return;
      }
      const to = nextStop();
      if (to > S.day) runTo(to, Math.max(0.6, (to - S.day) / SPEED));
    });
    el.skip.addEventListener('click', () => {
      const to = nextStop();
      if (to > S.day) runTo(to, 1, 'power2.inOut');
    });
    el.reset.addEventListener('click', () => {
      stop();
      S = sample();
      lastDay = 0;
      paying = null;
      filter = 'all';
      filters.forEach((f) => f.setAttribute('aria-pressed', String(f.dataset.mzZbFilter === 'all')));
      render();
    });

    filters.forEach((f) => f.addEventListener('click', () => {
      filter = f.dataset.mzZbFilter;
      filters.forEach((g) => g.setAttribute('aria-pressed', String(g === f)));
      render();
      if (animate()) gsap.fromTo($$('.mz-zb-card:not([hidden])', el.list), { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.35, stagger: 0.05, clearProps: 'opacity,visibility,transform' });
    }));

    // the cards' own buttons
    el.list.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-mz-zb-act]');
      if (!btn) return;
      const card = btn.closest('[data-mz-zb-id]');
      const w = S.wealth.find((x) => x.id === Number(card.dataset.mzZbId));
      const act = btn.dataset.mzZbAct;
      if (act === 'grow') {
        w.grams = METAL[w.type].nisab + 5;
        w.start = Math.floor(S.day);
        w.cycle = 1;
      } else if (act === 'pay-open') {
        stop();
        paying = w.id;
      } else if (act === 'pay-cancel') {
        paying = null;
      } else if (act === 'pay') {
        const price = w.price || METAL[w.type].price;
        const amount = Math.round(w.grams * price * 0.025 * 100) / 100;
        fresh = { name: w.name, owner: w.owner, cycle: w.cycle, amount, day: Math.floor(S.day) };
        S.paid.push(fresh);
        w.paidCycle = w.cycle;
        paying = null;
        fly(btn, el.total, money(amount));
      } else if (act === 'again') {
        w.start = due(w); // the next Hawl runs on from the day this one completed
        w.cycle += 1;
        w.price = null;
      } else if (act === 'archive') {
        w.archived = true;
      } else if (act === 'restore') {
        w.archived = false;
      }
      render();
      const again = $(`[data-mz-zb-id="${w.id}"] [data-mz-zb-act], [data-mz-zb-id="${w.id}"] [data-mz-zb-price]`, el.list);
      if (again && act !== 'archive') again.focus({ preventScroll: true });
    });
    el.list.addEventListener('input', (e) => {
      if (!e.target.matches('[data-mz-zb-price]')) return;
      const card = e.target.closest('[data-mz-zb-id]');
      const w = S.wealth.find((x) => x.id === Number(card.dataset.mzZbId));
      w.price = Number(e.target.value);
      fillRange(e.target);
      $('[data-mz-zb-price-out]', card).textContent = `${money(w.price)}/g`;
      $('[data-mz-zb-worth]', card).textContent = money(w.grams * w.price);
      $('[data-mz-zb-amount]', card).textContent = money(w.grams * w.price * 0.025);
    });

    // add a wealth once: its Hawl starts on the demo's today if it reaches the Nisab
    const openAdd = (open) => {
      el.add.hidden = !open;
      el.addOpen.setAttribute('aria-expanded', String(open));
      if (open) el.addName.focus();
    };
    el.addOpen.addEventListener('click', () => openAdd(el.add.hidden));
    el.addCancel.addEventListener('click', () => openAdd(false));
    el.add.addEventListener('submit', (e) => {
      e.preventDefault();
      if (S.wealth.length >= MAX) return;
      const type = el.addType.value;
      const grams = clamp(Math.round(Number(el.addGrams.value) || 0), 1, 5000);
      const enough = grams >= METAL[type].nisab;
      const id = nextId++;
      S.wealth.unshift({
        id, name: el.addName.value.trim() || `${METAL[type].label} wealth`, type, owner: el.addOwner.value, grams,
        start: enough ? Math.floor(S.day) : null, cycle: enough ? 1 : 0,
      });
      el.add.reset();
      openAdd(false);
      filter = 'all';
      filters.forEach((f) => f.setAttribute('aria-pressed', String(f.dataset.mzZbFilter === 'all')));
      render();
      const card = $(`[data-mz-zb-id="${id}"]`, el.list);
      if (animate()) gsap.fromTo(card, { autoAlpha: 0, scale: 0.94 }, { autoAlpha: 1, scale: 1, duration: 0.5, ease: 'back.out(1.6)', clearProps: 'opacity,visibility,transform' });
    });

    el.from.textContent = fmtMonth(dateAt(0));
    el.mid.textContent = fmtMonth(dateAt(HAWL));
    el.to.textContent = fmtMonth(dateAt(SPAN));
    render();
  })();

  // -------------------------
  // Notifications: the settings switch each reminder on or off and set when it comes; the lock screen runs
  // through a day (the wallet reminder) or a lunar year (the Zakat ones). Drag the slider or press play: as the
  // time passes a reminder, it lands on the lock screen and the phone buzzes
  // -------------------------
  const reminders = (function notifications() {
    const settings = $('[data-mz-alerts]');
    const lock = $('[data-mz-lock]');
    if (!settings || !lock) return null;

    const switches = $$('[data-mz-channel-on]', settings);
    const heads = $$('[data-mz-head]', settings);
    const radios = $$('[data-mz-daily-time]', settings);
    const custom = $('[data-mz-daily-custom]', settings);
    const customBox = custom.parentElement;

    const q = (k) => $(`[data-mz-lock-${k}]`, lock);
    const phone = q('phone');
    const ripple = q('ripple');
    const time = q('time');
    const ampm = q('ampm');
    const date = q('date');
    const widget = q('widget');
    const widgetText = q('widget-text');
    const stack = q('stack');
    const modes = $$('[data-mz-tm-mode]', lock);
    const range = $('[data-mz-tm-range]', lock);
    const ticks = $('[data-mz-tm-ticks]', lock);
    const fromEl = $('[data-mz-tm-from]', lock);
    const toEl = $('[data-mz-tm-to]', lock);
    const playBtn = $('[data-mz-tm-play]', lock);
    const icon = $('[data-mz-tm-icon]', lock);
    const MODE = {
      day: { min: 360, max: 1439, label: 'Time of day', from: '6:00 AM', to: '11:59 PM', dur: 9 },
      year: { min: 0, max: HAWL, label: 'Day of the Hawl', from: 'Hawl begins', to: 'Hawl completes', dur: 8 },
    };
    const state = { mode: 'day', t: 990 };
    const shown = new Map(); // notification key > its element on the lock screen
    let prevT = state.t;
    let run = null;
    let touched = false;

    // what lands in this mode, and when
    function events() {
      if (state.mode === 'day') {
        if (!prefs.daily) return [];
        return [{ key: `daily-${prefs.time}`, at: minutesOf(prefs.time), title: 'Mizan · Daily tracker', text: 'Time to record today’s income and expenses.', stamp: to12h(prefs.time) }];
      }
      return [...HEADS, 0].filter(headOn).map((d) => ({
        key: `hawl-${d}`,
        at: HAWL - d,
        due: d === 0,
        title: d === 0 ? 'Mizan · Zakat due' : 'Mizan · Zakat Hawl',
        text: d === 0 ? 'Hawl complete for Gold Zakat. Update today’s gold price, then pay.' : d === 1 ? 'Gold Zakat: the Hawl completes tomorrow.' : `Gold Zakat: ${d} days until this lunar year completes.`,
        stamp: fmtShort(dateAt(HAWL - d)),
      }));
    }

    const note = (e) => {
      const li = document.createElement('li');
      li.className = `mz-note${e.due ? ' mz-note-due' : ''}`;
      li.innerHTML = '<img src="img/mizan-icon.svg" width="28" height="28" alt="" /><div class="mz-note-body"><div class="mz-note-head"><strong></strong><span></span></div><p class="mb-0"></p></div>';
      $('strong', li).textContent = e.title;
      $('span', li).textContent = e.stamp;
      $('p', li).textContent = e.text;
      return li;
    };
    const drop = (node) => {
      if (!animate()) {
        node.remove();
        return;
      }
      gsap.to(node, { autoAlpha: 0, x: 30, duration: 0.25, onComplete: () => node.remove() });
    };
    const clearStack = () => {
      shown.forEach((node) => node.remove());
      shown.clear();
    };

    function buzz() {
      if (!animate()) return;
      phone.classList.remove('is-buzz');
      ripple.classList.remove('is-on');
      void phone.offsetWidth; // restart the animations
      phone.classList.add('is-buzz');
      ripple.classList.add('is-on');
    }
    phone.addEventListener('animationend', () => phone.classList.remove('is-buzz'));
    ripple.addEventListener('animationend', () => ripple.classList.remove('is-on'));

    function paint(canBuzz) {
      const t = Math.floor(state.t);
      if (state.mode === 'day') {
        const h = Math.floor(t / 60);
        time.textContent = `${((h + 11) % 12) + 1}:${pad(t % 60)}`;
        ampm.textContent = h < 12 ? 'AM' : 'PM';
        date.textContent = fmtLong(today);
        widget.hidden = true;
      } else {
        time.textContent = '9:00';
        ampm.textContent = 'AM';
        date.textContent = fmtLong(dateAt(t));
        widget.hidden = false;
        widgetText.textContent = t < HAWL ? `Gold Zakat · ${HAWL - t} days left` : 'Gold Zakat · Hawl complete';
      }
      // everything whose time has come is on the lock screen, newest on top
      const live = events().filter((e) => e.at <= t);
      const keys = new Set(live.map((e) => e.key));
      shown.forEach((node, key) => {
        if (keys.has(key)) return;
        shown.delete(key);
        drop(node);
      });
      let landed = false;
      live.sort((a, b) => a.at - b.at).forEach((e) => {
        if (shown.has(e.key)) return;
        const node = note(e);
        stack.prepend(node);
        shown.set(e.key, node);
        if (canBuzz && e.at > prevT) landed = true;
        if (animate()) gsap.fromTo(node, { autoAlpha: 0, y: -14, scale: 0.96 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.5, ease: 'back.out(1.7)' });
      });
      if (landed) buzz();
      prevT = t;
    }

    function drawTicks() {
      const m = MODE[state.mode];
      ticks.innerHTML = events().map((e) => `<span class="mz-tm-tick${e.due ? ' is-due' : ''}" style="left: ${(((e.at - m.min) / (m.max - m.min)) * 100).toFixed(2)}%"></span>`).join('');
    }

    const sync = () => {
      range.value = state.t;
      fillRange(range);
    };
    const setPlay = (on) => {
      icon.className = `bi ${on ? 'bi-pause-fill' : 'bi-play-fill'}`;
      playBtn.setAttribute('aria-label', on ? 'Pause' : 'Play');
    };
    const stop = () => {
      if (run) run.kill();
      run = null;
      setPlay(false);
    };
    function playTo(to, duration) {
      stop();
      if (!animate()) {
        state.t = to;
        sync();
        paint(true);
        return;
      }
      setPlay(true);
      run = gsap.to(state, { t: to, duration, ease: 'none', onUpdate: () => { sync(); paint(true); }, onComplete: () => { run = null; setPlay(false); } });
    }
    // jump a little before a time, then run past it, so you see it land
    const preview = (at) => {
      const m = MODE[state.mode];
      state.t = Math.max(m.min, at - 45);
      prevT = state.t;
      sync();
      paint(false);
      playTo(Math.min(m.max, at + 20), 2);
    };

    function setMode(mode) {
      if (mode === state.mode) return;
      stop();
      state.mode = mode;
      const m = MODE[mode];
      modes.forEach((b) => {
        const on = b.dataset.mzTmMode === mode;
        b.setAttribute('aria-checked', String(on));
        b.tabIndex = on ? 0 : -1;
      });
      range.min = m.min;
      range.max = m.max;
      range.setAttribute('aria-label', m.label);
      fromEl.textContent = m.from;
      toEl.textContent = m.to;
      state.t = mode === 'day' ? 990 : 0;
      prevT = state.t;
      clearStack();
      sync();
      drawTicks();
      paint(false);
    }

    modes.forEach((b) => b.addEventListener('click', () => {
      touched = true;
      setMode(b.dataset.mzTmMode);
    }));
    lock.querySelector('[role="radiogroup"]').addEventListener('keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
      e.preventDefault();
      const next = state.mode === 'day' ? 'year' : 'day';
      setMode(next);
      modes.find((b) => b.dataset.mzTmMode === next).focus();
    });
    range.addEventListener('input', () => {
      touched = true;
      stop();
      state.t = Number(range.value);
      fillRange(range);
      paint(true);
    });
    playBtn.addEventListener('click', () => {
      touched = true;
      if (run) {
        stop();
        return;
      }
      const m = MODE[state.mode];
      if (state.t >= m.max) {
        state.t = m.min;
        prevT = m.min;
        sync();
        paint(false);
      }
      playTo(m.max, (m.dur * (m.max - state.t)) / (m.max - m.min));
    });

    // settings
    switches.forEach((sw) => sw.addEventListener('change', () => {
      touched = true;
      sw.closest('[data-mz-channel]').classList.toggle('is-off', !sw.checked);
      setPrefs({ [sw.dataset.mzChannelOn]: sw.checked });
    }));
    heads.forEach((b) => b.addEventListener('click', () => {
      touched = true;
      const on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', String(on));
      setPrefs({ heads: { ...prefs.heads, [b.dataset.mzHead]: on } });
    }));
    const pickTime = (value, isCustom) => {
      if (!to12h(value)) return;
      touched = true;
      customBox.classList.toggle('is-on', isCustom);
      if (isCustom) radios.forEach((r) => { r.checked = false; });
      setPrefs({ time: value });
    };
    radios.forEach((r) => r.addEventListener('change', () => pickTime(r.value, false)));
    custom.addEventListener('change', () => pickTime(custom.value, true));

    // the lock screen follows the settings; a new wallet time is shown landing, in a day
    watchPrefs((patch) => {
      if ('heads' in patch || 'zakat' in patch) setMode('year');
      if ('time' in patch || 'daily' in patch) setMode('day');
      drawTicks();
      paint(false);
      if ('time' in patch && prefs.daily) preview(minutesOf(prefs.time));
    });

    sync();
    drawTicks();
    paint(false);

    return {
      lock,
      // the first time it comes into view, the 5 PM reminder lands (unless the demo's been used)
      intro() {
        if (touched || !animate() || !prefs.daily || state.mode !== 'day') return;
        preview(minutesOf(prefs.time));
      },
    };
  })();

  // -------------------------
  // About me: one person, four roles. Each role's tab shows what it did on Mizan; they play through like
  // stories (the bar under the selected tab fills), pausing on hover, focus or off screen, and the role in the
  // signature types itself to match. Click or arrow keys pick one. Reduced motion: no autoplay, no typing
  // -------------------------
  (function aboutRoles() {
    const box = $('[data-mz-about]');
    if (!box) return;
    const tabs = $$('[data-mz-about-tab]', box);
    const panels = tabs.map((t) => $(`#${t.getAttribute('aria-controls')}`));
    const bars = tabs.map((t) => $('[data-mz-about-bar]', t));
    const typed = $('[data-mz-about-typed]', box);
    const HOLD = 5; // seconds per role
    let current = 0;
    let bar = null;
    let typing = null;
    let held = false; // hover or focus
    let seen = false; // on screen

    // backspace the old role, then type the new one
    const type = (text) => {
      if (typing) typing.kill();
      if (!animate()) {
        typed.textContent = text;
        return;
      }
      const old = typed.textContent;
      const o = { n: old.length };
      typing = gsap.timeline()
        .to(o, { n: 0, duration: old.length * 0.025, ease: 'none', onUpdate: () => { typed.textContent = old.slice(0, Math.round(o.n)); } })
        .to(o, { n: text.length, duration: text.length * 0.05, ease: 'none', onUpdate: () => { typed.textContent = text.slice(0, Math.round(o.n)); } });
    };

    const play = () => {
      if (bar) bar.kill();
      if (!animate()) {
        bars.forEach((b, k) => { b.style.transform = `scaleX(${k === current ? 1 : 0})`; });
        return;
      }
      bars.forEach((b, k) => { if (k !== current) gsap.set(b, { scaleX: 0 }); });
      bar = gsap.fromTo(bars[current], { scaleX: 0 }, { scaleX: 1, duration: HOLD, ease: 'none', paused: held || !seen, onComplete: () => select((current + 1) % tabs.length) });
    };

    function select(i, focus, first) {
      current = i;
      tabs.forEach((t, k) => {
        const on = k === i;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
      });
      panels.forEach((p, k) => { p.hidden = k !== i; });
      centerInRow(tabs[i], !first);
      if (focus) tabs[i].focus({ preventScroll: true });
      if (!first) {
        type(tabs[i].dataset.mzAboutRole);
        if (animate()) gsap.fromTo($$('li', panels[i]), { autoAlpha: 0, x: -10 }, { autoAlpha: 1, x: 0, duration: 0.4, stagger: 0.07, ease: 'power3.out' });
      }
      play();
    }

    tabs.forEach((t, k) => t.addEventListener('click', () => select(k)));
    $('[data-mz-about-tabs]', box).addEventListener('keydown', (e) => {
      const last = tabs.length - 1;
      const to = { ArrowRight: current + 1, ArrowDown: current + 1, ArrowLeft: current - 1, ArrowUp: current - 1, Home: 0, End: last }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      select((to + tabs.length) % tabs.length, true);
    });
    const hold = (on) => {
      held = on;
      if (!bar) return;
      if (on || !seen) bar.pause();
      else bar.play();
    };
    box.addEventListener('mouseenter', () => hold(true));
    box.addEventListener('mouseleave', () => hold(box.contains(document.activeElement)));
    box.addEventListener('focusin', () => hold(true));
    box.addEventListener('focusout', (e) => { if (!box.contains(e.relatedTarget)) hold(false); });
    new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      hold(held);
    }, { threshold: 0.4 }).observe(box);

    select(0, false, true);
  })();

  // -------------------------
  // Download: a banknote rosette, drawn from three hypotrochoids (the curves of a Spirograph), each repeated
  // a little smaller and turned, the way guilloche presses layer them
  // -------------------------
  (function rosette() {
    const svg = $('[data-mz-rosette]');
    if (!svg) return;
    const NS = 'http://www.w3.org/2000/svg';
    const gcd = (a, b) => (b ? gcd(b, a % b) : a);
    const FAMILIES = [
      { R: 96, r: 36, d: 50, size: 100, cls: 'a' },
      { R: 105, r: 45, d: 30, size: 80, cls: 'b' },
      { R: 80, r: 50, d: 40, size: 58, cls: 'c' },
    ];
    FAMILIES.forEach(({ R, r, d, size, cls }) => {
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', `mz-rosette-${cls}`);
      const k = (R - r) / r;
      const turns = r / gcd(R, r); // the curve closes after this many turns
      const steps = turns * 240;
      const norm = size / (R - r + d);
      [0, 1, 2].forEach((copy) => {
        const s = norm * (1 - copy * 0.045);
        const off = (copy * 3 * Math.PI) / 180;
        let path = '';
        for (let i = 0; i <= steps; i++) {
          const t = (i / steps) * turns * Math.PI * 2;
          const x = (R - r) * Math.cos(t) + d * Math.cos(k * t);
          const y = (R - r) * Math.sin(t) - d * Math.sin(k * t);
          const xr = (x * Math.cos(off) - y * Math.sin(off)) * s;
          const yr = (x * Math.sin(off) + y * Math.cos(off)) * s;
          path += `${i ? 'L' : 'M'}${xr.toFixed(2)} ${yr.toFixed(2)}`;
        }
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('d', `${path}Z`);
        g.appendChild(p);
      });
      svg.appendChild(g);
    });
  })();

  // -------------------------
  // Cards: the guilloche and light follow the pointer
  // -------------------------
  $$('[data-mz-glow]').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mz-x', `${e.clientX - r.left}px`);
      card.style.setProperty('--mz-y', `${e.clientY - r.top}px`);
    });
  });

  // buttons: the key's shine sits under the pointer
  document.addEventListener('pointermove', (e) => {
    const btn = e.target.closest && e.target.closest('.mz-btn');
    if (!btn) return;
    const r = btn.getBoundingClientRect();
    btn.style.setProperty('--mz-bx', `${e.clientX - r.left}px`);
    btn.style.setProperty('--mz-by', `${e.clientY - r.top}px`);
  }, { passive: true });

  // -------------------------
  // FAQ: details open and close with an eased height (native toggle when motion is off)
  // -------------------------
  $$('[data-mz-faq]').forEach((item) => {
    const summary = $('summary', item);
    const body = $('.mz-faq-body', item);
    summary.addEventListener('click', (e) => {
      if (!animate()) return;
      e.preventDefault();
      if (item.open) {
        gsap.to(body, {
          height: 0, duration: 0.45, ease: 'power3.inOut', overwrite: true,
          onComplete: () => {
            item.open = false;
            gsap.set(body, { clearProps: 'height' });
            ScrollTrigger.refresh();
          },
        });
      } else {
        item.open = true;
        gsap.fromTo(body, { height: 0 }, {
          height: 'auto', duration: 0.55, ease: 'power3.out', overwrite: true,
          onComplete: () => {
            gsap.set(body, { clearProps: 'height' });
            ScrollTrigger.refresh();
          },
        });
        gsap.from(body.children, { y: -8, autoAlpha: 0, duration: 0.5, delay: 0.1 });
      }
    });
  });

  const flowSteps = $$('[data-mz-flow-step]');
  const lightSteps = (progress) => flowSteps.forEach((s, i) => s.classList.toggle('is-lit', progress >= i / Math.max(1, flowSteps.length - 1) - 0.001));
  lightSteps(1);

  if (!hasGsap) {
    unhideHero();
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  root.classList.add('mz-gsap');

  // wraps each word, so the headline can drop in word by word
  // (the h1 keeps its sentence as an aria-label, so screen readers read it whole)
  function splitWords(el) {
    if (el.dataset.mzSplitDone) return $$('.mz-word', el);
    el.dataset.mzSplitDone = 'true';
    const heading = el.closest('h1, h2, h3');
    if (heading && !heading.hasAttribute('aria-label')) heading.setAttribute('aria-label', heading.textContent.replace(/\s+/g, ' ').trim());
    const words = el.textContent.trim().split(/\s+/);
    el.textContent = '';
    return words.map((w, i) => {
      const word = document.createElement('span');
      word.className = 'mz-word';
      word.textContent = w;
      el.appendChild(word);
      if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
      return word;
    });
  }

  // -------------------------
  // Motion (respects prefers-reduced-motion)
  // -------------------------
  const mm = gsap.matchMedia();

  mm.add(
    {
      motion: '(prefers-reduced-motion: no-preference)',
      desktop: '(min-width: 992px)',
      finePointer: '(hover: hover) and (pointer: fine)',
      tallish: '(min-height: 640px)',
    },
    (context) => {
      const { motion, desktop, finePointer, tallish } = context.conditions;
      const cleanups = [];
      const on = (el, type, fn, opts) => {
        el.addEventListener(type, fn, opts);
        cleanups.push(() => el.removeEventListener(type, fn, opts));
      };

      if (!motion) {
        unhideHero();
        return () => cleanups.forEach((fn) => fn());
      }

      // -------------------------
      // Hero beam: one angle made of four parts (intro settle, pointer, scroll, wobble on screen change)
      // -------------------------
      const beam = $('[data-mz-beam]');
      const tilt = { base: -12, ptr: 0, scroll: 0, wob: 0 };
      const applyTilt = () => {
        if (beam) beam.style.setProperty('--mz-tilt', `${(tilt.base + tilt.ptr + tilt.scroll + tilt.wob).toFixed(2)}deg`);
      };
      applyTilt();
      cleanups.push(() => { if (beam) beam.style.removeProperty('--mz-tilt'); });

      // -------------------------
      // Hero intro: the first two lines drop in like weights, the third settles level like a beam,
      // the phone rises and the balance finds its centre; the stats roll in like a cash register
      // -------------------------
      const words = $$('[data-mz-drop]').flatMap(splitWords);
      const beamLine = $('[data-mz-beam-line]');
      const intro = gsap.timeline({ paused: true, defaults: { ease: 'expo.out', duration: 1.2 } });
      intro
        .from(words, { y: -80, rotation: () => gsap.utils.random(-14, 14), autoAlpha: 0, duration: 1, stagger: 0.08, ease: 'back.out(1.7)' }, 0.1)
        .fromTo(beamLine, { autoAlpha: 0, y: -36, rotation: -6 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power2.out' }, 0.5)
        .to(beamLine, { rotation: 0, duration: 2, ease: 'elastic.out(1, 0.28)' }, 0.9)
        .from('[data-mz-hero]', { y: 24, autoAlpha: 0, stagger: 0.08, duration: 1 }, 0.4)
        .from('[data-mz-phone]', { yPercent: 16, autoAlpha: 0, duration: 1.4 }, 0.3) // yPercent: the scroll drift owns y
        .from('[data-mz-tabs], .mz-stage-hint', { y: 20, autoAlpha: 0, duration: 1, stagger: 0.1 }, 0.75)
        .from('[data-mz-scale]', { y: -30, autoAlpha: 0, duration: 1.1 }, 0.55)
        .to(tilt, { base: 0, duration: 2.4, ease: 'elastic.out(1, 0.25)', onUpdate: applyTilt }, 0.9)
        .from('[data-mz-chip]', { autoAlpha: 0, scale: 0.6, duration: 0.8, stagger: 0.15, ease: 'back.out(2)' }, 1.15)
        .from('[data-mz-tabbar]', { yPercent: 140, duration: 1, clearProps: 'transform' }, 0.9);

      // built now so they show their first random characters until they roll
      const reels = $$('[data-mz-reel]').map((el) => ({ el, text: el.textContent.trim() }));
      reels.forEach(({ el, text }, i) => {
        const tl = reel(el, text, { rolls: 10, stagger: 0.05, duration: 1.3 });
        if (tl) intro.add(tl, 1 + i * 0.12);
      });
      cleanups.push(() => reels.forEach(({ el, text }) => { el.textContent = text; }));

      unhideHero();
      let introLive = true; // a breakpoint change can revert this context before the loader lifts
      cleanups.push(() => { introLive = false; });
      afterLoader(() => {
        if (!introLive) return;
        intro.play();
        if (phone) gsap.delayedCall(1.6, () => introLive && phone.start());
      });
      cleanups.push(() => phone && phone.stop());

      // each new screen gives the beam a nudge, alternating sides
      let nudge = 1;
      if (phone) {
        phone.onChange(() => {
          if (!introLive) return;
          nudge = -nudge;
          gsap.fromTo(tilt, { wob: 5 * nudge }, { wob: 0, duration: 1.6, ease: 'elastic.out(1, 0.3)', overwrite: 'auto', onUpdate: applyTilt });
        });
      }

      // hero drifts apart as it scrolls away; the beam tips over
      gsap.timeline({
        scrollTrigger: { trigger: '[data-mz-hero-section]', start: 'top top', end: 'bottom top', scrub: 0.6 },
      })
        .to('[data-mz-phone]', { y: -50 }, 0)
        .to(tilt, { scroll: 9, onUpdate: applyTilt }, 0)
        .to('[data-mz-hero-copy]', { y: -50, autoAlpha: 0.3 }, 0);

      // pointer: the side you're on weighs that pan down; the aura follows
      if (finePointer && desktop) {
        const hero = $('[data-mz-hero-section]');
        const ptrTo = gsap.quickTo(tilt, 'ptr', { duration: 1.1, ease: 'power3', onUpdate: applyTilt });
        const aura = $('[data-mz-aura]');
        const auraX = gsap.quickTo(aura, 'x', { duration: 1.6, ease: 'power3' });
        const auraY = gsap.quickTo(aura, 'y', { duration: 1.6, ease: 'power3' });

        on(hero, 'pointermove', (e) => {
          const r = hero.getBoundingClientRect();
          const nx = (e.clientX - r.left) / r.width - 0.5;
          const ny = (e.clientY - r.top) / r.height - 0.5;
          ptrTo(nx * 14);
          auraX(nx * 160);
          auraY(ny * 120);
        });
        on(hero, 'pointerleave', () => { ptrTo(0); auraX(0); auraY(0); });
      }

      // currency glyphs drift through the hero
      const dust = $('[data-mz-dust]');
      if (dust) cleanups.push(dustField(dust, $('[data-mz-hero-section]'), on, finePointer));

      // -------------------------
      // Generic reveals
      // (play once via toggleActions, never `once: true`: a once-trigger kills itself the moment it's created
      // below the scroll position, and in ScrollTrigger 3.12.2 that mid-refresh kill throws)
      // -------------------------
      // headings rise out of a slot
      $$('[data-mz-reveal]').forEach((el) => {
        gsap.fromTo(el, { y: 36, clipPath: 'inset(100% 0% 0% 0%)' }, {
          y: 0, clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'expo.out', clearProps: 'clipPath,transform',
          scrollTrigger: { trigger: el, start: 'top 90%', toggleActions: 'play none none none' },
        });
      });

      // cards are dealt in, tipping onto the table (tipped left about their bottom-left corner, so a waiting
      // card never pokes past the right edge and lets phones pan sideways)
      $$('[data-mz-stagger]').forEach((group) => {
        gsap.from(group.children, {
          y: 60, rotation: -3, autoAlpha: 0, transformOrigin: '0% 100%', duration: 1.1, ease: 'expo.out', stagger: 0.1, clearProps: 'transform',
          scrollTrigger: { trigger: group, start: 'top 86%', toggleActions: 'play none none none' },
        });
      });

      // the first time the screen dial comes into view, its phones sweep in round the rim
      if (dial) {
        let spun = false;
        ScrollTrigger.create({
          trigger: dial.stage,
          start: 'top 80%',
          onEnter: () => {
            if (spun) return;
            spun = true;
            dial.spinIn();
          },
        });
      }

      // the first time the lock screen is well in view, the end-of-day reminder lands on it
      if (reminders) {
        let shown = false;
        ScrollTrigger.create({
          trigger: reminders.lock,
          start: 'top 65%',
          onEnter: () => {
            if (shown) return;
            shown = true;
            reminders.intro();
          },
        });
      }

      // receipts print top to bottom
      $$('[data-mz-print]').forEach((group) => {
        const slips = $$('.mz-receipt', group);
        gsap.fromTo(slips, { clipPath: 'inset(0% 0% 100% 0%)', y: -16 }, {
          clipPath: 'inset(0% 0% 0% 0%)', y: 0, duration: 1.4, ease: 'power2.inOut', stagger: 0.2, clearProps: 'clipPath,transform',
          scrollTrigger: { trigger: group, start: 'top 82%', toggleActions: 'play none none none' },
        });
      });

      // double underline drawn under the story line
      $$('[data-mz-mark]').forEach((el) => {
        gsap.fromTo(el, { '--mz-mark': '0%' }, {
          '--mz-mark': '100%', ease: 'none',
          scrollTrigger: { trigger: el, start: 'top 85%', end: 'top 50%', scrub: true },
        });
      });

      // -------------------------
      // Problems: rows resolve in order as they reach the screen (queued, so a fast scroll still plays
      // problem 1, 2, 3, 4 one after another rather than all at once)
      // -------------------------
      if (ledger) {
        ledger.arm();
        let nextAt = 0;
        ledger.rows.forEach((row) => {
          ScrollTrigger.create({
            trigger: row,
            start: 'top 78%',
            onEnter: () => {
              const now = performance.now();
              const at = Math.max(now, nextAt);
              nextAt = at + 550;
              gsap.delayedCall((at - now) / 1000, () => ledger.resolve(row));
            },
          });
        });
        cleanups.push(() => ledger.settle());
      }

      // -------------------------
      // Features: on desktop the section pins and the cards slide sideways as you scroll; each card is dealt
      // in as it arrives. If the section is taller than the screen it pins by its bottom edge, so the cards
      // stay in view
      // -------------------------
      if (rail && desktop && tallish) {
        const section = $('[data-mz-rail-section]');
        const distance = () => Math.max(0, rail.track.scrollWidth - rail.el.clientWidth);
        rail.setPin(null);
        rail.el.scrollLeft = 0;
        const slide = gsap.to(rail.track, {
          x: () => -distance(),
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: () => (section.offsetHeight > window.innerHeight - headerH() ? 'bottom bottom' : `top ${headerH()}px`),
            end: () => `+=${distance()}`,
            pin: true,
            scrub: 0.6,
            invalidateOnRefresh: true,
            refreshPriority: 1, // measured before the triggers below it, which its spacing pushes down
            onUpdate: (self) => rail.setProgress(self.progress),
          },
        });
        rail.setPin(slide.scrollTrigger);
        rail.cards.forEach((card) => {
          gsap.from(card, {
            rotation: 6, y: 50, transformOrigin: '0% 100%', ease: 'power2.out',
            scrollTrigger: { trigger: card, containerAnimation: slide, start: 'left 100%', end: 'left 70%', scrub: true },
          });
        });
        cleanups.push(() => { rail.setPin(null); rail.setProgress(0); });
      }

      // -------------------------
      // Simulators: the zakat coins pour onto the pans when the card arrives
      // -------------------------
      if (zakat) {
        ScrollTrigger.create({
          trigger: '[data-mz-weigh]',
          start: 'top 80%',
          toggleActions: 'play none none none',
          onEnter: () => zakat.replay(),
        });
      }

      // -------------------------
      // Solo build: the line fills as you read down; nodes light as it reaches them; a packet travels it
      // -------------------------
      const flow = $('[data-mz-flow]');
      if (flow) {
        const fill = $('[data-mz-flow-fill]', flow);
        const packet = $('[data-mz-flow-packet]', flow);
        lightSteps(0);
        gsap.fromTo(fill, { scaleX: 0 }, {
          scaleX: 1, ease: 'none',
          scrollTrigger: {
            trigger: flow, start: 'top 75%', end: 'top 30%', scrub: 0.5,
            onUpdate: (self) => lightSteps(self.progress),
          },
        });
        const run = gsap.timeline({ repeat: -1, repeatDelay: 0.5, paused: true })
          .fromTo(packet, { left: '0%' }, { left: '100%', duration: 2.6, ease: 'power1.inOut' }, 0)
          .fromTo(packet, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 }, 0)
          .to(packet, { autoAlpha: 0, duration: 0.3 }, 2.3);
        ScrollTrigger.create({
          trigger: flow, start: 'top bottom', end: 'bottom top',
          onToggle: (self) => (self.isActive ? run.play() : run.pause()),
        });
        cleanups.push(() => { run.kill(); lightSteps(1); });
      }

      // -------------------------
      // Download: the rosette's layers turn against each other, the icon floats
      // -------------------------
      $$('[data-mz-rosette] g').forEach((g, i) => gsap.to(g, { rotation: i % 2 ? -360 : 360, svgOrigin: '0 0', duration: 160 + i * 50, ease: 'none', repeat: -1 }));
      const portal = $('[data-mz-portal]');
      if (portal) {
        gsap.from(portal, {
          y: 80, scale: 0.96, autoAlpha: 0, duration: 1.3, ease: 'expo.out',
          scrollTrigger: { trigger: portal, start: 'top 85%', toggleActions: 'play none none none' },
        });
      }
      gsap.to('[data-mz-float]', { y: -10, rotation: 4, duration: 2.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });

      if (finePointer) cleanups.push(coinCursor(on));

      // a breakpoint change re-runs this block after the first sort below, so sort again here
      ScrollTrigger.sort();

      return () => cleanups.forEach((fn) => fn && fn());
    }
  );

  // -------------------------
  // Scroll progress + active nav
  // (refreshPriority -1: measured last, after the pinned rail has its spacing)
  // -------------------------
  gsap.to('[data-mz-progress]', {
    scaleX: 1,
    ease: 'none',
    scrollTrigger: { start: 0, end: 'max', scrub: 0.3, refreshPriority: -1 },
  });

  // one trigger per section drives both the header nav and the mobile tab bar
  const navLinks = $$('[data-mz-nav]');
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

  // web fonts (Cairo, Jura, Amiri) change line heights after first layout
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => ScrollTrigger.refresh());
  }

  $$('[data-mz-typer]').forEach(typer);

  // -------------------------
  // Typers (footer names, callout roles): type, pause on and delete each word in turn, only while on screen
  // (reduced motion keeps the first word, already in the HTML)
  // -------------------------
  function typer(el) {
    if (!motionOK()) return;
    const out = $('[data-mz-typer-text]', el);
    const words = el.dataset.mzTyper.split('|');
    let i = 0;
    let len = words[0].length; // first word starts fully typed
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
  // Currency dust (hero canvas): glyphs from the currencies Mizan's users hold drift upwards at three depths,
  // sway, shift a little with the pointer (nearer ones more) and step aside where it passes.
  // Runs only while the hero is on screen and the tab is visible
  // -------------------------
  function dustField(canvas, hero, on, finePointer) {
    const ctx = canvas.getContext('2d');
    if (!ctx || !hero) return null;
    const GLYPHS = ['$', '€', '£', '¥', '₹', '৳', '﷼', '₨', '%', '+'];
    const COLORS = ['192, 132, 252', '192, 132, 252', '212, 184, 114', '232, 121, 249'];
    const REACH = 130;
    const pointer = { x: -9999, y: -9999, nx: 0, ny: 0, tx: 0, ty: 0 };
    let parts = [];
    let w = 0;
    let h = 0;
    let raf = 0;
    let inView = false;

    const spawn = (p, anywhere) => {
      p.z = 0.25 + Math.random() * 0.75; // depth: near ones are bigger, brighter and faster
      p.x = Math.random() * w;
      p.y = anywhere ? Math.random() * h : h + 30;
      p.glyph = Math.random() < 0.2 ? null : pick(GLYPHS); // null draws a coin
      p.size = 9 + p.z * 16;
      p.vy = 0.12 + p.z * 0.4;
      p.sway = 4 + Math.random() * 10;
      p.freq = 0.4 + Math.random() * 0.8;
      p.phase = Math.random() * Math.PI * 2;
      p.rot = (Math.random() - 0.5) * 0.6;
      p.spin = (Math.random() - 0.5) * 0.004;
      p.color = pick(COLORS);
      p.dx = 0;
      p.dy = 0;
      return p;
    };

    function resize() {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = r.width;
      h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const want = Math.round(clamp((w * h) / 16000, 18, 64));
      while (parts.length < want) parts.push(spawn({}, true));
      parts.length = want;
    }

    function frame(time) {
      const t = time / 1000;
      pointer.nx += (pointer.tx - pointer.nx) * 0.05;
      pointer.ny += (pointer.ty - pointer.ny) * 0.05;
      ctx.clearRect(0, 0, w, h);
      parts.forEach((p) => {
        p.y -= p.vy;
        if (p.y < -30) spawn(p, false);
        p.rot += p.spin;
        let x = p.x + Math.sin(t * p.freq + p.phase) * p.sway - pointer.nx * 30 * p.z;
        let y = p.y - pointer.ny * 20 * p.z;

        // step aside for the pointer, and drift back once it's gone
        const ox = x - pointer.x;
        const oy = y - pointer.y;
        const d = Math.hypot(ox, oy);
        if (d < REACH && d > 0) {
          const push = (1 - d / REACH) * 34 * p.z;
          p.dx += ((ox / d) * push - p.dx) * 0.12;
          p.dy += ((oy / d) * push - p.dy) * 0.12;
        } else {
          p.dx *= 0.94;
          p.dy *= 0.94;
        }
        x += p.dx;
        y += p.dy;

        const alpha = 0.04 + p.z * 0.15; // kept in the background: at most ~0.2
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(p.rot);
        if (p.glyph) {
          ctx.font = `600 ${p.size.toFixed(1)}px "Amiri", "Cairo", system-ui, sans-serif`;
          ctx.fillStyle = `rgba(${p.color}, ${alpha.toFixed(3)})`;
          ctx.fillText(p.glyph, 0, 0);
        } else {
          ctx.strokeStyle = `rgba(${p.color}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.38, 0, Math.PI * 2);
          ctx.stroke();
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.24, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      });
      raf = requestAnimationFrame(frame);
    }

    const run = () => {
      const go = inView && !document.hidden;
      if (go && !raf) raf = requestAnimationFrame(frame);
      if (!go && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      run();
    });
    io.observe(hero);
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    on(document, 'visibilitychange', run);

    if (finePointer) {
      on(hero, 'pointermove', (e) => {
        const r = canvas.getBoundingClientRect();
        pointer.x = e.clientX - r.left;
        pointer.y = e.clientY - r.top;
        pointer.tx = pointer.x / r.width - 0.5;
        pointer.ty = pointer.y / r.height - 0.5;
      });
      on(hero, 'pointerleave', () => {
        pointer.x = -9999;
        pointer.y = -9999;
        pointer.tx = 0;
        pointer.ty = 0;
      });
    }

    resize();
    return () => {
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(raf);
      raf = 0;
      ctx.clearRect(0, 0, w, h);
    };
  }

  // -------------------------
  // Cursor (fine pointers, motion allowed; the native cursor stays visible):
  // - a gold dot, and a coin ring that trails it; the little beam inside the ring tips with the pointer's
  //   speed and swings back to level on a spring
  // - over anything clickable the ring grows a turning milled edge; data-mz-cursor adds a tag
  // - over text fields the ring steps aside; a click spills a few spinning coins
  // -------------------------
  function coinCursor(on) {
    const layer = document.createElement('div');
    layer.className = 'mz-cursor';
    layer.setAttribute('aria-hidden', 'true');
    const dot = document.createElement('span');
    dot.className = 'mz-cursor-dot';
    const ring = document.createElement('div');
    ring.className = 'mz-cursor-ring';
    const inner = document.createElement('span');
    inner.className = 'mz-cursor-inner';
    const edge = document.createElement('span');
    edge.className = 'mz-cursor-edge';
    const beam = document.createElement('span');
    beam.className = 'mz-cursor-beam';
    const label = document.createElement('span');
    label.className = 'mz-cursor-label al-ff-jura';
    inner.append(edge, beam);
    ring.append(inner, label);
    layer.append(ring, dot);
    document.body.appendChild(layer);

    const CLICKABLE = 'a, button, [role="button"], [role="tab"], summary, label, select';
    const TEXT = 'input, textarea, [contenteditable="true"]';
    const MAX_COINS = 30;
    const pointer = { x: -100, y: -100 };
    const ringPos = { x: -100, y: -100 };
    let lastX = -100;
    let angle = 0;
    let swing = 0;
    let visible = false;

    const place = (el, x, y) => { el.style.transform = `translate3d(${x}px, ${y}px, 0)`; };

    const tick = () => {
      if (!visible) return;
      place(dot, pointer.x, pointer.y);
      ringPos.x += (pointer.x - ringPos.x) * 0.2;
      ringPos.y += (pointer.y - ringPos.y) * 0.2;
      place(ring, ringPos.x, ringPos.y);
      // spring towards an angle set by the horizontal speed: it overshoots and settles like a balance
      const target = clamp((pointer.x - lastX) * 2.4, -40, 40);
      lastX = pointer.x;
      swing = (swing + (target - angle) * 0.09) * 0.8;
      angle += swing;
      beam.style.rotate = `${angle.toFixed(1)}deg`;
    };
    gsap.ticker.add(tick);

    function spill(x, y) {
      if (layer.querySelectorAll('.mz-cursor-coin').length > MAX_COINS) return;
      for (let i = 0; i < 6; i++) {
        const c = document.createElement('span');
        c.className = 'mz-cursor-coin';
        layer.appendChild(c);
        const up = 26 + Math.random() * 40;
        const fall = 70 + Math.random() * 70;
        gsap.set(c, { x, y });
        gsap.timeline({ onComplete: () => c.remove() })
          .to(c, { x: x + (Math.random() - 0.5) * 110, duration: 1, ease: 'power1.out' }, 0)
          .to(c, { y: y - up, duration: 0.32, ease: 'power2.out' }, 0)
          .to(c, { y: y + fall, duration: 0.6, ease: 'power2.in' }, 0.32)
          .to(c, { scaleX: 0.15, duration: 0.11, repeat: 8, yoyo: true, ease: 'sine.inOut' }, 0) // the coin spins
          .to(c, { autoAlpha: 0, duration: 0.28 }, 0.66);
      }
    }

    on(window, 'pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      if (!visible) {
        ringPos.x = pointer.x;
        ringPos.y = pointer.y;
        lastX = pointer.x;
        gsap.to(layer, { autoAlpha: 1, duration: 0.4 });
        visible = true;
      }
      layer.classList.toggle('is-flip', pointer.x > innerWidth - 180);
    });
    on(document, 'pointerover', (e) => {
      const target = e.target.closest(`[data-mz-cursor], ${CLICKABLE}`);
      const text = target && target.dataset.mzCursor;
      layer.classList.toggle('is-locked', !!target);
      layer.classList.toggle('is-labelled', !!text);
      layer.classList.toggle('is-text', !!e.target.closest(TEXT));
      if (text) label.textContent = text;
    });
    on(document.documentElement, 'pointerleave', () => {
      gsap.to(layer, { autoAlpha: 0, duration: 0.3 });
      visible = false;
    });
    on(window, 'pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      layer.classList.add('is-down');
      if (!e.target.closest(TEXT)) spill(e.clientX, e.clientY);
    });
    on(window, 'pointerup', () => layer.classList.remove('is-down'));

    return () => { gsap.ticker.remove(tick); layer.remove(); };
  }
})();
