/*!
 * Inside the Burj Al Arab - interactive 3D story case study page (burjAlArab.html)
 * Requires gsap.js + ScrollTrigger (3.12.2); three.js (the particle sail) loads from jsDelivr.
 * The journey frame, code tabs, easing demo, compare slider and lesson cards also work without them
 *
 * © 2026 Mohammad Azad
 */
(function () {
  'use strict';

  const root = document.documentElement;
  const unhideHero = () => root.classList.remove('bj-preload');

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
  const pad = (n, len = 2) => String(n).padStart(len, '0');
  const TAU = Math.PI * 2;
  // the story's own easing: still for the first and last quarter, a smooth glide between
  const smooth = (x) => {
    x = clamp(x, 0, 1);
    return x * x * (3 - 2 * x);
  };
  const plateau = (t) => smooth((t - 0.25) / 0.5);

  const hasGsap = typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';
  const motionOK = () => window.matchMedia('(prefers-reduced-motion: no-preference)').matches;

  // -------------------------
  // Tabs (code excerpts): click, or arrow keys / Home / End. Panels named by aria-controls are shown for the
  // selected tab only
  // -------------------------
  function tabs(list, onSelect) {
    const items = $$('[role="tab"]', list);
    const panelOf = (tab) => document.getElementById(tab.getAttribute('aria-controls') || '');

    const select = (tab, focus) => {
      items.forEach((t) => {
        t.setAttribute('aria-selected', String(t === tab));
        t.tabIndex = t === tab ? 0 : -1;
        const panel = panelOf(t);
        if (panel) panel.hidden = true;
      });
      const panel = panelOf(tab);
      if (panel) panel.hidden = false;
      if (focus) tab.focus();
      if (onSelect) onSelect(tab);
    };

    items.forEach((t) => t.addEventListener('click', () => select(t)));
    list.addEventListener('keydown', (e) => {
      const i = items.indexOf(document.activeElement);
      if (i < 0) return;
      const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: items.length - 1 }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      select(items[(next + items.length) % items.length], true);
    });
  }

  const codeTabs = $('#build [data-bj-tabs]');
  if (codeTabs) tabs(codeTabs);

  // -------------------------
  // Journey: the step crossing the middle of the screen picks the frame, and the bar under it lights that part's
  // stops out of 43
  // -------------------------
  const TOTAL_STOPS = 43;

  function journey(el) {
    const steps = $$('[data-bj-step]', el);
    const shots = $$('[data-bj-shot]', el);
    const stopsText = $('[data-bj-frame-stops]', el);
    const fill = $('[data-bj-frame-fill]', el);
    let current = -1;

    const show = (i) => {
      if (i < 0 || i === current) return;
      current = i;
      steps.forEach((s, k) => s.classList.toggle('is-active', k === i));
      shots.forEach((s, k) => s.classList.toggle('is-active', k === i));
      const [from, to] = steps[i].dataset.bjStops.split('-').map(Number);
      if (stopsText) stopsText.textContent = `Stops ${pad(from)}–${pad(to)}`;
      if (fill) {
        fill.style.setProperty('--bj-from', `${(((from - 1) / TOTAL_STOPS) * 100).toFixed(2)}%`);
        fill.style.setProperty('--bj-to', `${((to / TOTAL_STOPS) * 100).toFixed(2)}%`);
      }
    };

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) show(steps.indexOf(entry.target));
      });
    }, { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach((s) => io.observe(s));
    show(0);
  }

  const journeyEl = $('[data-bj-journey]');
  if (journeyEl) journey(journeyEl);

  // -------------------------
  // Easing demo: drag t between two stops; the dot runs along e = smooth((t - 0.25) / 0.5) and the camera moves
  // by e. Until it's touched it plays by itself while on screen (motion allowed)
  // -------------------------
  function easingDemo(el) {
    const X0 = 20;
    const X1 = 280;
    const Y0 = 130;
    const Y1 = 10;
    const px = (t) => X0 + (X1 - X0) * t;
    const py = (e) => Y0 + (Y1 - Y0) * e;
    const curve = $('[data-bj-plateau-curve]', el);
    const dot = $('[data-bj-plateau-dot]', el);
    const guide = $('[data-bj-plateau-guide]', el);
    const cam = $('[data-bj-plateau-cam]', el);
    const input = $('[data-bj-plateau-input]', el);
    const outT = $('[data-bj-plateau-t]', el);
    const outE = $('[data-bj-plateau-e]', el);

    let d = '';
    for (let k = 0; k <= 64; k++) {
      const t = k / 64;
      d += `${k ? 'L' : 'M'}${px(t).toFixed(1)} ${py(plateau(t)).toFixed(1)}`;
    }
    curve.setAttribute('d', d);

    const set = (t) => {
      const e = plateau(t);
      const x = px(t).toFixed(1);
      const y = py(e).toFixed(1);
      dot.setAttribute('cx', x);
      dot.setAttribute('cy', y);
      guide.setAttribute('x1', x);
      guide.setAttribute('x2', x);
      guide.setAttribute('y2', y);
      cam.style.setProperty('--bj-e', e.toFixed(4));
      outT.textContent = t.toFixed(2);
      outE.textContent = e.toFixed(2);
    };

    let auto = null;
    const stopAuto = () => {
      if (auto) auto.kill();
      auto = null;
    };
    input.addEventListener('input', () => {
      stopAuto();
      set(input.value / 100);
    });
    ['pointerdown', 'keydown', 'focus'].forEach((type) => input.addEventListener(type, stopAuto));
    set(0);

    return {
      // a slow sweep there and back, paused off screen
      autoplay() {
        if (!hasGsap || !motionOK()) return null;
        const proxy = { t: 0 };
        auto = gsap.to(proxy, {
          t: 1, duration: 3.4, ease: 'none', yoyo: true, repeat: -1, repeatDelay: 0.7, paused: true,
          onUpdate: () => {
            input.value = Math.round(proxy.t * 100);
            set(proxy.t);
          },
        });
        return { play: () => auto && auto.play(), pause: () => auto && auto.pause(), kill: stopAuto };
      },
    };
  }

  const plateauEl = $('[data-bj-plateau]');
  const easing = plateauEl ? easingDemo(plateauEl) : null;

  // -------------------------
  // Classic | Cyber compare: the range over the image moves the split
  // -------------------------
  function compare(el) {
    const range = $('[data-bj-compare-range]', el);
    const split = (v) => el.style.setProperty('--bj-split', `${v}%`);
    let hint = null;
    let touched = false;

    range.addEventListener('input', () => {
      touched = true;
      if (hint) hint.kill();
      split(range.value);
    });

    return {
      // the split swings once each way, so it's clear the image can be dragged
      hint() {
        if (touched || !hasGsap || !motionOK()) return;
        const proxy = { v: Number(range.value) };
        const go = () => {
          range.value = Math.round(proxy.v);
          split(proxy.v.toFixed(1));
        };
        hint = gsap.timeline({ onUpdate: go })
          .to(proxy, { v: 24, duration: 0.9, ease: 'power2.inOut' })
          .to(proxy, { v: 76, duration: 1.1, ease: 'power2.inOut' })
          .to(proxy, { v: 50, duration: 0.8, ease: 'power2.out' });
      },
    };
  }

  const compareEl = $('[data-bj-compare]');
  const cmp = compareEl ? compare(compareEl) : null;

  // -------------------------
  // Lessons: each card turns over between its problem and its fix; the hidden face is hidden from screen readers
  // -------------------------
  $$('[data-bj-lesson]').forEach((card) => {
    const btn = $('[data-bj-lesson-btn]', card);
    const label = $('[data-bj-lesson-label]', card);
    const problem = $('[data-bj-lesson-face="problem"]', card);
    const fix = $('[data-bj-lesson-face="fix"]', card);
    if (!btn || !problem || !fix) return;

    const set = (flipped) => {
      card.classList.toggle('is-flipped', flipped);
      label.textContent = flipped ? 'Show the problem' : 'Show the fix';
      problem.setAttribute('aria-hidden', String(flipped));
      fix.setAttribute('aria-hidden', String(!flipped));
    };
    card.classList.add('is-armed');
    set(false);
    btn.addEventListener('click', () => set(!card.classList.contains('is-flipped')));
  });

  // -------------------------
  // Hero numbers you can play with
  // -------------------------
  // 43: the stops by their titles in the story (stops 2-4 are globe shots without one). Each tick is a stop,
  // coloured by its part of the story; hover, drag or use the arrow keys to read them, and leaving puts the
  // total back
  const STOPS = [
    'The United Arab Emirates', 'Dubai', 'Jumeirah', 'The Dubai coast',
    'The Sail on the Gulf', 'Explore it freely in 3D', 'The unique design',
    'An island for one building', 'Standing on sand', '40 metres down', 'A mast at the back', 'The white steel frame',
    'A wall made of fabric', 'Suites in the wings', 'A stage in the sky', 'Dinner, 200 metres up', 'The front of the hotel',
    'Arriving at the entrance', 'Inside the atrium', 'The lobby', 'Reception', 'The lounge', 'The gold columns',
    'The lobby fountain', 'The lifts', 'The aquariums', 'The stepped fountain', 'Atrium height and design',
    'On to Al Mahara', 'Dining beside the aquarium', 'A closer look at the tank',
    'The Royal Suite', 'The entrance hall', 'The majlis', 'On the big screen', 'Dining for twelve', 'The revolving bed',
    'To the bathroom', 'Marble and a Jacuzzi', 'A window on the Gulf',
    'Out over the Gulf', 'Back outside, at golden hour', 'From the air',
  ];
  const PARTS = [[1, 'Globe'], [5, 'The sail'], [8, 'Structure'], [18, 'Inside'], [32, 'Royal Suite'], [41, 'Finale']];
  const partOf = (n) => PARTS.reduce((k, [from], i) => (n >= from ? i : k), 0);

  function stopsTile(el) {
    const num = $('[data-bj-stops-num]', el);
    const label = $('[data-bj-stops-label]', el);
    const ticks = $('[data-bj-ticks]', el);
    const range = $('[data-bj-stops-range]', el);
    const restText = label.textContent;
    const bars = STOPS.map((_, i) => {
      const t = document.createElement('span');
      t.className = `bj-tick bj-tick-${partOf(i + 1)}`;
      if (i > 0 && partOf(i + 1) !== partOf(i)) t.classList.add('is-start');
      ticks.appendChild(t);
      return t;
    });
    let current = 0;

    const show = (n) => {
      if (n === current) return;
      current = n;
      el.classList.toggle('is-scrubbing', n > 0);
      bars.forEach((b, i) => {
        b.classList.toggle('is-lit', i < n);
        b.classList.toggle('is-on', i === n - 1);
      });
      if (!n) {
        num.textContent = String(TOTAL_STOPS);
        label.textContent = restText;
        range.setAttribute('aria-valuetext', `All ${TOTAL_STOPS} stops`);
        return;
      }
      const part = document.createElement('span');
      part.className = 'opacity-50';
      part.textContent = `${PARTS[partOf(n)][1]} · `;
      num.textContent = pad(n);
      label.replaceChildren(part, STOPS[n - 1]);
      range.setAttribute('aria-valuetext', `Stop ${n} of ${TOTAL_STOPS}: ${STOPS[n - 1]}`);
    };

    range.addEventListener('input', () => show(Number(range.value)));
    range.addEventListener('blur', () => show(0));
    range.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = range.getBoundingClientRect();
      const n = clamp(Math.ceil(((e.clientX - r.left) / r.width) * TOTAL_STOPS), 1, TOTAL_STOPS);
      range.value = n;
      show(n);
    });
    range.addEventListener('pointerleave', () => { if (document.activeElement !== range) show(0); });
  }

  // 0 files: the hotel comes together from code, one named part of the real model at a time (press or hover to
  // replay; reduced motion shows the end at once)
  const BUILD = ['Island', 'MainSpine', 'FabricSail', 'Exoskeleton', 'Helipad', 'SkyviewRestaurant'];

  function buildTile(el) {
    const log = $('[data-bj-build-log]', el);
    const bar = $('[data-bj-build-bar]', el);
    let timer = null;
    let step = -1;

    const render = () => {
      if (step < 0) log.textContent = 'createBurjAlArab()';
      else if (step < BUILD.length) log.textContent = `+ ${BUILD[step]}`;
      else log.textContent = '✓ built from code';
      bar.style.setProperty('--bj-p', String(clamp((step + 1) / BUILD.length, 0, 1)));
      el.classList.toggle('is-done', step >= BUILD.length);
    };

    const play = () => {
      if (timer) return;
      if (!motionOK()) {
        step = BUILD.length;
        render();
        return;
      }
      step = -1;
      render();
      const next = () => {
        step++;
        render();
        timer = step < BUILD.length ? setTimeout(next, 340) : null;
      };
      timer = setTimeout(next, 300);
    };

    el.addEventListener('click', play);
    el.addEventListener('mouseenter', play);
    return { play };
  }

  // 2 languages: the tile turns Arabic and mirrors itself right to left, number and all
  function langTile(el) {
    const num = $('[data-bj-lang-num]', el);
    const label = $('[data-bj-lang-label]', el);
    const btns = $$('[data-bj-lang-btn]', el);
    const english = Array.from(label.childNodes, (n) => n.cloneNode(true));

    btns.forEach((btn) => btn.addEventListener('click', () => {
      const ar = btn.dataset.bjLangBtn === 'ar';
      btns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      el.dir = ar ? 'rtl' : 'ltr';
      el.lang = ar ? 'ar' : 'en';
      num.textContent = ar ? '٢' : '2';
      if (ar) label.textContent = 'لغتان: الإنجليزية والعربية';
      else label.replaceChildren(...english.map((n) => n.cloneNode(true)));
    }));
  }

  const stopsEl = $('[data-bj-stops]');
  if (stopsEl) stopsTile(stopsEl);
  const buildEl = $('[data-bj-build]');
  const build = buildEl ? buildTile(buildEl) : null;
  const langEl = $('[data-bj-lang]');
  if (langEl) langTile(langEl);

  // -------------------------
  // About me: one person, four roles. Each role's tab shows what it did on the story; they play through like
  // stories (the bar under the selected tab fills), pausing on hover, focus or off screen, and the role in the
  // signature types itself to match. Click or arrow keys pick one. Reduced motion: no autoplay, no typing
  // -------------------------
  (function aboutRoles() {
    const box = $('[data-bj-about]');
    if (!box) return;
    const animate = () => hasGsap && motionOK();
    const tabs = $$('[data-bj-about-tab]', box);
    const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));
    const bars = tabs.map((t) => $('[data-bj-about-bar]', t));
    const typed = $('[data-bj-about-typed]', box);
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
      if (focus) tabs[i].focus({ preventScroll: true });
      if (!first) {
        type(tabs[i].dataset.bjAboutRole);
        if (animate()) gsap.fromTo($$('li', panels[i]), { autoAlpha: 0, x: -10 }, { autoAlpha: 1, x: 0, duration: 0.4, stagger: 0.07, ease: 'power3.out' });
      }
      play();
    }

    tabs.forEach((t, k) => t.addEventListener('click', () => select(k)));
    $('[data-bj-about-tabs]', box).addEventListener('keydown', (e) => {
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
  // Cards: the patch of sunlight follows the pointer
  // -------------------------
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const card = e.target.closest && e.target.closest('[data-bj-glow]');
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--bj-gx', `${(e.clientX - r.left).toFixed(0)}px`);
    card.style.setProperty('--bj-gy', `${(e.clientY - r.top).toFixed(0)}px`);
  }, { passive: true });

  // -------------------------
  // Particle field + Cyber switch
  // -------------------------
  const fieldCanvas = $('[data-bj-field]');
  const field = fieldCanvas ? particleField(fieldCanvas, $('[data-bj-annot]')) : null;
  let wake = null;

  // every Classic | Cyber switch (hero numbers, Modes) flips the page, and they stay in step
  const cyberSwitches = $$('[data-bj-cyber-switch]');
  cyberSwitches.forEach((sw) => sw.addEventListener('click', () => {
    const on = sw.getAttribute('aria-checked') !== 'true';
    cyberSwitches.forEach((s) => s.setAttribute('aria-checked', String(on)));
    root.classList.toggle('bj-cyber', on);
    if (field) field.setCyber(on);
    if (wake) wake.readAccent();
  }));

  if (!hasGsap) {
    unhideHero();
    return;
  }

  // the section on screen picks the shape the sand makes (measured with the rest, after layout)
  if (field) {
    $$('[data-bj-scene]').forEach((el) => {
      ScrollTrigger.create({
        trigger: el,
        start: 'top 55%',
        end: 'bottom 55%',
        onToggle: (self) => self.isActive && field.setScene(el.dataset.bjScene),
      });
    });
  }

  // -------------------------
  // Numbers that count like an altimeter (zero counts down to itself). Screen readers get the number at once;
  // when the count ends the element is plain text again
  // -------------------------
  function countUp(el) {
    const end = parseInt(el.textContent, 10);
    const sr = document.createElement('span');
    sr.className = 'visually-hidden';
    sr.textContent = end;
    const shown = document.createElement('span');
    shown.setAttribute('aria-hidden', 'true');
    const from = end === 0 ? 24 : 0;
    const o = { v: from };
    shown.textContent = pad(from);
    el.replaceChildren(sr, shown);
    return gsap.to(o, {
      v: end, duration: 1.8, ease: 'power3.out',
      onUpdate: () => { shown.textContent = pad(Math.round(o.v)); },
      onComplete: () => { el.textContent = end; },
    });
  }

  // -------------------------
  // Motion (respects prefers-reduced-motion)
  // -------------------------
  const mm = gsap.matchMedia();

  mm.add(
    {
      motion: '(prefers-reduced-motion: no-preference)',
      finePointer: '(hover: hover) and (pointer: fine)',
    },
    (context) => {
      const { motion, finePointer } = context.conditions;
      const cleanups = [];
      const on = (el, type, fn, opts) => {
        el.addEventListener(type, fn, opts);
        cleanups.push(() => el.removeEventListener(type, fn, opts));
      };

      if (!motion) {
        unhideHero();
        if (field) field.settle();
        return () => cleanups.forEach((fn) => fn());
      }

      // -------------------------
      // Hero intro: the title rises out of its slots, the Arabic name writes itself right to left, the sand
      // gathers into the sail and the numbers count in
      // -------------------------
      const counts = $$('[data-bj-count]').map((el) => ({ el, text: el.textContent.trim() }));
      const intro = gsap.timeline({ paused: true, defaults: { ease: 'expo.out', duration: 1.3 } });
      intro
        .from('[data-bj-rise]', { yPercent: 110, duration: 1.3, stagger: 0.12 }, 0.1)
        .fromTo('[data-bj-ar]', { clipPath: 'inset(-20% 0% -20% 100%)' }, { clipPath: 'inset(-20% 0% -20% 0%)', duration: 1.6, ease: 'power3.inOut', clearProps: 'clipPath' }, 0.45)
        .from('[data-bj-hero]', { y: 24, autoAlpha: 0, stagger: 0.08, duration: 1 }, 0.3)
        .from('[data-bj-tabbar]', { yPercent: 140, duration: 1, clearProps: 'transform' }, 0.9);
      counts.forEach(({ el }, i) => intro.add(countUp(el), 0.9 + i * 0.1));
      cleanups.push(() => counts.forEach(({ el, text }) => { el.textContent = text; }));

      unhideHero();
      let introLive = true; // a breakpoint change can revert this context before the loader lifts
      cleanups.push(() => { introLive = false; });
      afterLoader(() => {
        if (!introLive) return;
        intro.play();
        if (field) field.gather();
        // the build log runs once by itself after the numbers land, so it's clear the tiles do something
        if (build) gsap.delayedCall(2.6, () => introLive && build.play());
      });

      // the copy drifts up and fades as the hero scrolls away
      gsap.to('[data-bj-hero-copy]', {
        y: -40, autoAlpha: 0.35, ease: 'none',
        scrollTrigger: { trigger: '[data-bj-hero-section]', start: 'top top', end: 'bottom top', scrub: 0.6 },
      });

      // -------------------------
      // Generic reveals
      // (play once via toggleActions, never `once: true`: a once-trigger kills itself the moment it's created
      // below the scroll position, and in ScrollTrigger 3.12.2 that mid-refresh kill throws)
      // -------------------------
      // headings come into focus out of a heat haze
      $$('[data-bj-reveal]').forEach((el) => {
        gsap.fromTo(el, { y: 26, autoAlpha: 0, filter: 'blur(10px)' }, {
          y: 0, autoAlpha: 1, filter: 'blur(0px)', duration: 1.2, ease: 'expo.out', clearProps: 'filter,transform',
          scrollTrigger: { trigger: el, start: 'top 90%', toggleActions: 'play none none none' },
        });
      });

      // cards surface one after another
      $$('[data-bj-stagger]').forEach((group) => {
        gsap.from(group.children, {
          y: 50, scale: 0.97, autoAlpha: 0, duration: 1.1, ease: 'expo.out', stagger: 0.1, clearProps: 'transform',
          scrollTrigger: { trigger: group, start: 'top 86%', toggleActions: 'play none none none' },
        });
      });

      // the journey frame opens like a window
      const frame = $('[data-bj-frame]');
      if (frame) {
        gsap.from(frame, {
          clipPath: 'inset(8% 8% 8% 8% round 22px)', autoAlpha: 0, duration: 1.4, ease: 'expo.out', clearProps: 'clipPath',
          scrollTrigger: { trigger: frame, start: 'top 85%', toggleActions: 'play none none none' },
        });
      }

      // the easing demo plays while it's on screen, until someone takes over
      const demo = easing && easing.autoplay();
      if (demo) {
        ScrollTrigger.create({
          trigger: plateauEl, start: 'top bottom', end: 'bottom top',
          onToggle: (self) => (self.isActive ? demo.play() : demo.pause()),
        });
        cleanups.push(() => demo.kill());
      }

      // the compare split swings once, the first time it's well in view
      if (cmp) {
        let hinted = false;
        ScrollTrigger.create({
          trigger: compareEl, start: 'top 70%',
          onEnter: () => {
            if (hinted) return;
            hinted = true;
            cmp.hint();
          },
        });
      }

      // the sail glyph on the last card draws itself
      const glyph = $('[data-bj-draw]');
      if (glyph) {
        gsap.fromTo(glyph, { '--bj-dash': 60, '--bj-dash-off': 60 }, {
          '--bj-dash-off': 0, duration: 2.2, ease: 'power2.inOut',
          scrollTrigger: { trigger: glyph, start: 'top 85%', toggleActions: 'play none none none' },
        });
      }

      const portal = $('[data-bj-portal]');
      if (portal) {
        gsap.from(portal, {
          y: 70, autoAlpha: 0, duration: 1.3, ease: 'expo.out',
          scrollTrigger: { trigger: portal, start: 'top 85%', toggleActions: 'play none none none' },
        });
      }

      if (finePointer) {
        wake = wakeCursor(on, field);
        cleanups.push(() => {
          wake.destroy();
          wake = null;
        });
      }

      // a breakpoint change re-runs this block after the first sort below, so sort again here
      ScrollTrigger.sort();

      return () => cleanups.forEach((fn) => fn && fn());
    }
  );

  // -------------------------
  // Scroll progress + active nav
  // -------------------------
  gsap.to('[data-bj-progress]', {
    scaleX: 1,
    ease: 'none',
    scrollTrigger: { start: 0, end: 'max', scrub: 0.3, refreshPriority: -1 },
  });

  // one trigger per section drives both the header nav and the mobile tab bar
  const navLinks = $$('[data-bj-nav]');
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

  // web fonts (Jura, Cairo, Aref Ruqaa) change line heights after first layout
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => ScrollTrigger.refresh());
  }

  $$('[data-bj-typer]').forEach(typer);

  // -------------------------
  // Typer (footer names): type, pause on and delete each name in turn, only while on screen
  // (reduced motion keeps the first name, already in the HTML)
  // -------------------------
  function typer(el) {
    if (!motionOK()) return;
    const out = $('[data-bj-typer-text]', el);
    const words = el.dataset.bjTyper.split('|');
    let i = 0;
    let len = words[0].length; // first name starts fully typed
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
  // Particle field (three.js, one fixed canvas behind the page): grains of sand that make the sail, the globe or
  // the Gulf for the section on screen. Between shapes they lift off and drift, then settle into the next one;
  // the pointer blows through them like wind and a click sends a ripple out. It renders only while the tab is
  // visible, and once per change for reduced motion. If three.js can't load, the canvas simply goes
  // -------------------------
  function particleField(canvas, annot) {
    const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
    const state = { scene: 'sail', cyber: false, gathered: false, settled: false };
    let impl = null;

    import(THREE_URL)
      .then((THREE) => {
        impl = buildField(THREE, canvas, annot, state);
        if (!impl) throw new Error('no WebGL');
      })
      .catch(() => {
        canvas.remove();
        if (annot) annot.remove();
      });

    return {
      setScene(name) {
        state.scene = name;
        if (impl) impl.setScene(name);
      },
      setCyber(on) {
        state.cyber = on;
        if (impl) impl.setCyber(on);
      },
      // the intro: scattered sand gathers into the sail
      gather() {
        state.gathered = true;
        if (impl) impl.gather();
      },
      // reduced motion: shapes snap, nothing moves
      settle() {
        state.settled = true;
        if (impl) impl.settle();
      },
      wind(x, y, speed) {
        if (impl) impl.wind(x, y, speed);
      },
      ripple(x, y) {
        if (impl) impl.ripple(x, y);
      },
    };
  }

  function buildField(THREE, canvas, annot, state) {
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'low-power' });
    } catch (err) {
      return null;
    }
    renderer.setClearColor(0x000000, 0);

    // without GSAP, or with reduced motion, the sand holds still and shapes snap into place
    const motion = () => !state.settled && hasGsap && motionOK();
    let running = false;

    const small = window.innerWidth < 768;
    const N = small ? 5200 : 11000;
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
    camera.position.set(0, 0, 6);
    const scene = new THREE.Scene();
    const group = new THREE.Group();
    scene.add(group);

    // seeded (the model's own seed), so the sail is the same grain for grain on every visit
    let seed = 1999;
    const R = () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const jit = (s) => (R() - 0.5) * s;

    const sail = new Float32Array(N * 4);
    const globe = new Float32Array(N * 4);
    const sea = new Float32Array(N * 4);
    const rand = new Float32Array(N * 4);
    // xyz + brightness
    const put = (arr, i, x, y, z, tone) => arr.set([x, y, z, tone], i * 4);

    // The sail, side on: 1 unit ≈ 132 m, the sea at -1.05 and the spire tip at 1.38, then centred on 0. The glass
    // ends at the roof (≈200 m), the arches meet the mast at ≈266 m, the helipad hangs off the mast near the top
    const Y_OFF = -0.17;
    const BACK = -0.32; // the mast
    const bez = (t, a, b, c) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c;
    const lead = (t) => [bez(t, 0.34, 0.37, BACK), bez(t, -1.0, 0.33, 0.465)]; // the sail's leading edge
    const arch = (t) => [bez(t, 0.5, 0.58, BACK), bez(t, -1.02, 0.52, 0.965)]; // the exoskeleton's arches
    const billow = (s, t) => Math.sin(Math.PI * s) * 0.15 * (1 - 0.6 * t);

    function sailPoint(i) {
      const r = R();
      let p;
      if (r < 0.38) {
        // the fabric between the mast and the leading edge, billowing out
        const t = R();
        const s = R();
        const [fx, fy] = lead(t);
        p = [BACK + (fx - BACK) * s + jit(0.01), fy + jit(0.01), billow(s, t) + jit(0.015), 0.5];
      } else if (r < 0.5) {
        // floor lines across it
        const t = 0.03 + (Math.floor(R() * 15) / 15) * 0.94;
        const s = R();
        const [fx, fy] = lead(t);
        p = [BACK + (fx - BACK) * s, fy, billow(s, t) + 0.01, 0.95];
      } else if (r < 0.64) {
        // the two arches, either side of the sail
        const t = R();
        const [ax, ay] = arch(t);
        const side = R() < 0.5 ? -1 : 1;
        p = [ax + jit(0.02), ay + jit(0.02), side * (0.22 * (1 - t) + 0.025) + jit(0.012), 1.05];
      } else if (r < 0.74) {
        // the mast and the spire
        const spire = R() < 0.3;
        const y = spire ? 0.965 + R() * 0.415 : -1.0 + R() * 1.965;
        p = [BACK + jit(spire ? 0.012 : 0.05), y, jit(spire ? 0.012 : 0.07), spire ? 1.2 : 0.85];
      } else if (r < 0.8) {
        // the helipad's disc on its cantilever, and Al Muntaha's bar just under it
        if (R() < 0.7) {
          const a = R() * TAU;
          const rr = Math.sqrt(R()) * 0.15;
          p = [-0.6 + Math.cos(a) * rr, 0.6 + jit(0.008), Math.sin(a) * rr, rr > 0.12 ? 1.2 : 0.7];
        } else {
          p = [BACK - R() * 0.3, 0.48 + jit(0.03), jit(0.1), 0.9];
        }
      } else if (r < 0.92) {
        // the island, its breakwater a bright rim
        const a = R() * TAU;
        const rim = R() < 0.45;
        const rr = rim ? 1 : Math.sqrt(R());
        p = [0.02 + Math.cos(a) * 0.85 * rr, -1.03 + jit(0.02), Math.sin(a) * 0.5 * rr, rim ? 1.0 : 0.42];
      } else {
        // a sparkle of sea round it
        const a = R() * TAU;
        const rr = 1.0 + Math.pow(R(), 0.6) * 1.3;
        p = [0.02 + Math.cos(a) * rr * 1.15, -1.08, Math.sin(a) * rr * 0.65, 0.22];
      }
      put(sail, i, p[0], p[1] + Y_OFF, p[2], p[3]);
    }

    // The globe: a graticule, a light dusting, the orbit the story's camera comes in on, and Dubai glowing.
    // Turned so Dubai sits a little right of centre and tipped so it's seen from slightly above
    const LON0 = 40 * (Math.PI / 180);
    const TILT = 0.38;
    function globePoint(i) {
      const r = R();
      const G = 1.15;
      let lat;
      let lon;
      let rad = G;
      let tone;
      if (r < 0.5) {
        if (R() < 0.55) {
          lon = Math.floor(R() * 18) * 20;
          lat = (R() * 2 - 1) * 88;
        } else {
          lat = (Math.floor(R() * 8) - 3.5) * 20;
          lon = R() * 360;
        }
        tone = 0.72;
      } else if (r < 0.88) {
        lat = (Math.asin(R() * 2 - 1) * 180) / Math.PI;
        lon = R() * 360;
        tone = 0.28;
      } else if (r < 0.96) {
        // the orbit: a ring outside the globe, tipped well off edge-on so its ends don't pile up into a hot spot
        const a = R() * TAU;
        const x = Math.cos(a) * 1.6;
        const z = Math.sin(a) * 1.6;
        put(globe, i, x, z * 0.45 + jit(0.02), z * 0.89, 0.38);
        return;
      } else {
        lat = 25.2 + jit(3.5);
        lon = 55.3 + jit(3.5);
        rad = G * (1 + R() * 0.03);
        tone = 1.7;
      }
      const la = (lat * Math.PI) / 180;
      const lo = (lon * Math.PI) / 180 - LON0;
      const x = rad * Math.cos(la) * Math.sin(lo);
      const y0 = rad * Math.sin(la);
      const z0 = rad * Math.cos(la) * Math.cos(lo);
      put(globe, i, x, y0 * Math.cos(TILT) - z0 * Math.sin(TILT), y0 * Math.sin(TILT) + z0 * Math.cos(TILT), tone);
    }

    // The Gulf: a wide sheet of water below the middle of the screen (the shader adds the swell)
    function seaPoint(i) {
      put(sea, i, (R() - 0.5) * 7.4, -0.95, -3.2 + R() * 4.6, 0.3 + R() * 0.25);
    }

    for (let i = 0; i < N; i++) {
      sailPoint(i);
      globePoint(i);
      seaPoint(i);
      rand.set([R(), R(), R(), R()], i * 4);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); // unused: the shader places them
    geo.setAttribute('aSail', new THREE.BufferAttribute(sail, 4));
    geo.setAttribute('aGlobe', new THREE.BufferAttribute(globe, 4));
    geo.setAttribute('aSea', new THREE.BufferAttribute(sea, 4));
    geo.setAttribute('aRand', new THREE.BufferAttribute(rand, 4));

    // shader colours are written as they appear on screen (ShaderMaterial does no colour-space conversion)
    const rgb = (hex) => new THREE.Vector3(((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255);
    const uniforms = {
      uTime: { value: 0 },
      uSize: { value: small ? 13 : 15 },
      uPR: { value: 1 },
      uChaos: { value: motion() ? 1 : 0 },
      uOpacity: { value: 1 },
      uCyber: { value: state.cyber ? 1 : 0 },
      uW: { value: new THREE.Vector3(1, 0, 0) },
      uPtr: { value: new THREE.Vector3(0, 0, 0) },
      uRip: { value: new THREE.Vector4(0, 0, 0, 0) },
      uA: { value: rgb(0xf3dfb5) }, // sand
      uB: { value: rgb(0xffb347) }, // sunset amber
      uC: { value: rgb(0xfff6e6) }, // the bright grains
      uKa: { value: rgb(0x2ff3ff) }, // Cyber cyan
      uKb: { value: rgb(0x3b7bff) }, // Cyber azure
      uKc: { value: rgb(0xe2fdff) },
    };

    const material = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      // additive light on a transparent canvas: colour by alpha, alpha summed plainly so the page composites it right
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.SrcAlphaFactor,
      blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.OneFactor,
      blendDstAlpha: THREE.OneFactor,
      vertexShader: `
        uniform float uTime, uSize, uPR, uChaos;
        uniform vec3 uW;    // weights: sail, globe, sea
        uniform vec3 uPtr;  // pointer on the z = 0 plane (world x, y) and wind strength
        uniform vec4 uRip;  // ripple centre (world x, y), radius, strength
        attribute vec4 aSail, aGlobe, aSea, aRand;
        varying float vTone;
        varying float vMix;

        vec3 rotY(vec3 p, float a) {
          float c = cos(a), s = sin(a);
          return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z);
        }

        void main() {
          vec3 w = uW / max(uW.x + uW.y + uW.z, 1e-4);
          vec3 g = rotY(aGlobe.xyz, sin(uTime * 0.15) * 0.3);
          vec3 s = aSea.xyz;
          float swell = sin(s.x * 1.7 + uTime * 0.8) * 0.06 + sin(s.z * 2.6 - uTime * 0.6 + s.x * 0.5) * 0.045;
          s.y += swell;
          vec3 p = aSail.xyz * w.x + g * w.y + s * w.z;
          float tone = aSail.w * w.x + aGlobe.w * w.y + (aSea.w + swell * 4.0) * w.z;

          // grains lift off between shapes (and in the intro) and settle once one shape takes over
          float loose = 1.0 - max(max(w.x, w.y), w.z) + uChaos;
          vec3 drift = vec3(sin(uTime * 0.7 + aRand.x * 6.2832), cos(uTime * 0.6 + aRand.y * 6.2832), sin(uTime * 0.5 + aRand.z * 6.2832));
          p += drift * (0.006 + loose * (0.35 + 2.2 * aRand.w));
          vec4 world = modelMatrix * vec4(p, 1.0);

          // wind: grains near the pointer are pushed out and swirled round it
          vec2 d = world.xy - uPtr.xy;
          float dist = length(d) + 1e-4;
          float gust = uPtr.z * smoothstep(0.6, 0.0, dist);
          world.xy += d / dist * gust * 0.11 + vec2(-d.y, d.x) / dist * gust * 0.09;

          // a ring that runs outwards from a click
          vec2 rd = world.xy - uRip.xy;
          float rdist = length(rd) + 1e-4;
          float band = exp(-pow((rdist - uRip.z) * 7.0, 2.0)) * uRip.w;
          world.xy += rd / rdist * band * 0.14;

          vec4 mv = viewMatrix * world;
          gl_Position = projectionMatrix * mv;
          gl_PointSize = uSize * uPR * (0.5 + aRand.w) * (1.0 + band) / -mv.z;
          vTone = tone + band * 1.5 + gust * 0.5;
          vMix = aRand.x;
        }
      `,
      fragmentShader: `
        uniform float uCyber, uOpacity;
        uniform vec3 uA, uB, uC, uKa, uKb, uKc;
        varying float vTone;
        varying float vMix;

        void main() {
          float r = length(gl_PointCoord - 0.5);
          if (r > 0.5) discard;
          float soft = smoothstep(0.5, 0.05, r);
          float hi = clamp(vTone - 0.7, 0.0, 1.0);
          vec3 warm = mix(mix(uA, uB, vMix), uC, hi);
          vec3 neon = mix(mix(uKa, uKb, vMix), uKc, hi);
          gl_FragColor = vec4(mix(warm, neon, uCyber), soft * uOpacity * clamp(0.16 + vTone * 0.6, 0.0, 1.2));
        }
      `,
    });

    const points = new THREE.Points(geo, material);
    points.frustumCulled = false; // the shader moves every grain, so the geometry's bounds mean nothing
    group.add(points);

    // Where each shape sits, as fractions of the visible width/height at z = 0 (x right of centre, y up), its
    // scale and opacity. Phones put every shape in the middle behind the text, so they keep it very faint: a
    // texture, not something to read through
    const LAYOUT = {
      sail: { w: [1, 0, 0], x: 0.24, y: 0, s: 1, o: 1 },
      globe: { w: [0, 1, 0], x: 0.3, y: 0.06, s: 1, o: 0.55 },
      sea: { w: [0, 0, 1], x: 0, y: -0.1, s: 1, o: 0.42 },
      'sail-far': { w: [1, 0, 0], x: 0.4, y: 0.04, s: 0.78, o: 0.24 },
      'sail-side': { w: [1, 0, 0], x: 0.39, y: 0.02, s: 0.86, o: 0.42 },
      'globe-far': { w: [0, 1, 0], x: -0.42, y: -0.1, s: 0.92, o: 0.35 },
    };
    const view = { w: 1, h: 1, phone: false };
    const target = (name) => {
      const L = LAYOUT[name] || LAYOUT.sail;
      if (!view.phone) return { ...L, x: L.x * view.w, y: L.y * view.h };
      return { ...L, x: 0, y: L.w[2] ? -0.02 * view.h : 0.04 * view.h, s: L.s * 0.82, o: Math.max(0.07, L.o * 0.18) };
    };

    function place(name, instant) {
      const T = target(name);
      const [ws, wg, wa] = T.w;
      if (instant || !motion()) {
        if (hasGsap) gsap.killTweensOf([uniforms.uW.value, group.position, group.scale, uniforms.uOpacity]);
        uniforms.uW.value.set(ws, wg, wa);
        group.position.set(T.x, T.y, 0);
        group.scale.setScalar(T.s);
        uniforms.uOpacity.value = T.o;
        if (!running) draw();
        return;
      }
      const tw = { duration: 2.2, ease: 'power2.inOut', overwrite: 'auto' };
      gsap.to(uniforms.uW.value, { x: ws, y: wg, z: wa, ...tw });
      gsap.to(group.position, { x: T.x, y: T.y, ...tw, ease: 'expo.inOut' });
      gsap.to(group.scale, { x: T.s, y: T.s, z: T.s, ...tw });
      gsap.to(uniforms.uOpacity, { value: T.o, ...tw });
    }

    function resize() {
      const pr = Math.min(window.devicePixelRatio || 1, 1.5);
      renderer.setPixelRatio(pr);
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      uniforms.uPR.value = pr;
      camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
      camera.updateProjectionMatrix();
      view.h = 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360);
      view.w = view.h * camera.aspect;
      view.phone = window.innerWidth < 992;
      place(state.scene, true);
    }

    // the pointer's place on the z = 0 plane
    const ndc = new THREE.Vector3();
    const toWorld = (cx, cy) => {
      ndc.set((cx / window.innerWidth) * 2 - 1, -(cy / window.innerHeight) * 2 + 1, 0.5).unproject(camera).sub(camera.position).normalize();
      const k = -camera.position.z / ndc.z;
      return [camera.position.x + ndc.x * k, camera.position.y + ndc.y * k];
    };
    const wind = { x: 0, y: 0, z: 0, target: 0 };
    const tilt = { x: 0, y: 0 };

    // the sail's height beside it: a dimension line from the sea to the spire tip, placed from the projected model
    const lineTop = new THREE.Vector3();
    const lineBottom = new THREE.Vector3();
    let annotOn = false;
    function annotate() {
      if (!annot) return;
      const show = !view.phone && uniforms.uW.value.x > 0.97 && uniforms.uChaos.value < 0.05 && uniforms.uOpacity.value > 0.9;
      if (show !== annotOn) {
        annotOn = show;
        annot.classList.toggle('is-on', show);
      }
      if (!show) return;
      lineTop.set(0.98, 1.38 + Y_OFF, 0).applyMatrix4(points.matrixWorld).project(camera);
      lineBottom.set(0.98, -1.05 + Y_OFF, 0).applyMatrix4(points.matrixWorld).project(camera);
      const x = ((lineTop.x + 1) / 2) * window.innerWidth;
      const top = ((1 - lineTop.y) / 2) * window.innerHeight;
      const bottom = ((1 - lineBottom.y) / 2) * window.innerHeight;
      annot.style.setProperty('--bj-ax', `${x.toFixed(1)}px`);
      annot.style.setProperty('--bj-ay', `${top.toFixed(1)}px`);
      annot.style.setProperty('--bj-ah', `${(bottom - top).toFixed(1)}px`);
    }

    function draw() {
      renderer.render(scene, camera);
      annotate();
    }

    const clock = new THREE.Clock();
    let raf = 0;
    function frame() {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(clock.getDelta(), 0.05);
      uniforms.uTime.value += dt;
      // gusts fade when the pointer rests
      wind.z += (wind.target - wind.z) * 0.08;
      wind.target *= 0.9;
      uniforms.uPtr.value.set(wind.x, wind.y, wind.z);
      // the camera leans a little towards the pointer; the sail sways on its own
      camera.position.x += (tilt.x * 0.35 - camera.position.x) * 0.04;
      camera.position.y += (-tilt.y * 0.22 - camera.position.y) * 0.04;
      camera.lookAt(0, 0, 0);
      group.rotation.y = Math.sin(uniforms.uTime.value * 0.22) * 0.22 * uniforms.uW.value.x;
      draw();
    }

    const run = () => {
      const go = motion() && !document.hidden;
      if (go && !running) {
        running = true;
        clock.getDelta();
        raf = requestAnimationFrame(frame);
      } else if (!go && running) {
        running = false;
        cancelAnimationFrame(raf);
      }
    };

    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', run);
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      tilt.x = e.clientX / window.innerWidth - 0.5;
      tilt.y = e.clientY / window.innerHeight - 0.5;
    }, { passive: true });

    resize();
    draw();
    canvas.classList.add('is-ready');
    run();

    // the intro may already have asked for the sand to gather while three.js was loading
    const gather = () => {
      if (!motion()) {
        uniforms.uChaos.value = 0;
        draw();
        return;
      }
      gsap.to(uniforms.uChaos, { value: 0, duration: 2.8, ease: 'expo.out' });
    };
    if (state.gathered) gather();
    if (state.settled) uniforms.uChaos.value = 0;
    if (state.cyber) uniforms.uCyber.value = 1;

    return {
      setScene(name) {
        place(name, false);
      },
      setCyber(on) {
        if (motion()) gsap.to(uniforms.uCyber, { value: on ? 1 : 0, duration: 1.2, ease: 'power2.inOut' });
        else {
          uniforms.uCyber.value = on ? 1 : 0;
          draw();
        }
      },
      gather,
      settle() {
        uniforms.uChaos.value = 0;
        run();
        place(state.scene, true);
      },
      // px per frame of pointer speed → how hard the wind blows
      wind(cx, cy, speed) {
        [wind.x, wind.y] = toWorld(cx, cy);
        wind.target = Math.min(0.8, wind.target + speed / 120);
      },
      ripple(cx, cy) {
        if (!motion()) return;
        const [x, y] = toWorld(cx, cy);
        const rip = uniforms.uRip.value;
        rip.x = x;
        rip.y = y;
        gsap.fromTo(rip, { z: 0, w: 1 }, { z: 2.4, w: 0, duration: 1.7, ease: 'power2.out', overwrite: true });
      },
    };
  }

  // -------------------------
  // Cursor (fine pointers, motion allowed; the native cursor stays visible):
  // - a buoy ring trails the pointer; the bow mark on its rim turns to the way it's heading
  // - behind it a boat's wake opens out in a V and fades, drawn on a canvas; the wake also blows the sand
  // - over anything clickable the ring widens to a turning horizon; data-bj-cursor adds a tag
  // - a click drops a ripple, on the page and in the sand behind it
  // -------------------------
  function wakeCursor(on, sand) {
    const canvas = document.createElement('canvas');
    canvas.className = 'bj-wake';
    canvas.setAttribute('aria-hidden', 'true');
    const layer = document.createElement('div');
    layer.className = 'bj-buoy';
    layer.setAttribute('aria-hidden', 'true');
    layer.innerHTML = '<div class="bj-buoy-ring"><span class="bj-buoy-inner"><span class="bj-buoy-horizon"></span>'
      + '<span class="bj-buoy-heading"></span></span><span class="bj-buoy-label al-ff-jura al-corner al-corner-all-4"></span></div>';
    document.body.append(canvas, layer);
    const ring = $('.bj-buoy-ring', layer);
    const heading = $('.bj-buoy-heading', layer);
    const label = $('.bj-buoy-label', layer);
    const ctx = canvas.getContext('2d');

    const CLICKABLE = 'a, button, [role="button"], [role="tab"], [role="switch"], summary, label, select, input[type="range"]';
    const TEXT = 'input:not([type="range"]), textarea, [contenteditable="true"]';
    const LIFE = 700; // ms a point of the wake lasts
    const pointer = { x: -100, y: -100 };
    const pos = { x: -100, y: -100 };
    const trail = []; // the path, newest first: { x, y, t, s }
    const ripples = [];
    let angle = 0;
    let visible = false;
    let dirty = false;
    let accent = '255, 179, 71';
    let w = 0;
    let h = 0;

    const readAccent = () => {
      accent = getComputedStyle(root).getPropertyValue('--bj-accent-rgb').trim() || accent;
    };
    readAccent();

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    on(window, 'resize', resize);

    function paint(now) {
      ctx.clearRect(0, 0, w, h);
      ctx.lineCap = 'round';

      // two arms open out behind the buoy, wider the faster it went, fading with age
      for (let side = -1; side <= 1; side += 2) {
        for (let i = 2; i < trail.length; i++) {
          const a = trail[i - 1];
          const b = trail[i];
          const age = (now - b.t) / LIFE;
          if (age >= 1) break;
          let nx = -(a.y - b.y);
          let ny = a.x - b.x;
          const len = Math.hypot(nx, ny) || 1;
          nx /= len;
          ny /= len;
          const spreadA = ((now - a.t) / LIFE) * (10 + a.s * 1.3) * side;
          const spreadB = age * (10 + b.s * 1.3) * side;
          ctx.beginPath();
          ctx.moveTo(a.x + nx * spreadA, a.y + ny * spreadA);
          ctx.lineTo(b.x + nx * spreadB, b.y + ny * spreadB);
          ctx.strokeStyle = `rgba(${accent}, ${((1 - age) * 0.5).toFixed(3)})`;
          ctx.lineWidth = 1.6 * (1 - age) + 0.3;
          ctx.stroke();
        }
      }

      // foam along the middle of the path
      for (let i = 1; i < trail.length; i += 2) {
        const p = trail[i];
        const age = (now - p.t) / LIFE;
        if (age >= 1) break;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.4 * (1 - age) + 0.4, 0, TAU);
        ctx.fillStyle = `rgba(255, 255, 255, ${((1 - age) * 0.35).toFixed(3)})`;
        ctx.fill();
      }

      // ripples: three rings, flattened like water seen at an angle
      for (let k = ripples.length - 1; k >= 0; k--) {
        const age = (now - ripples[k].t) / 1000;
        if (age >= 1.3) {
          ripples.splice(k, 1);
          continue;
        }
        for (let j = 0; j < 3; j++) {
          const a = age - j * 0.15;
          if (a <= 0 || a >= 1) continue;
          const r = 6 + (1 - Math.pow(1 - a, 3)) * 48;
          ctx.beginPath();
          ctx.ellipse(ripples[k].x, ripples[k].y, r, r * 0.6, 0, 0, TAU);
          ctx.strokeStyle = `rgba(${accent}, ${((1 - a) * 0.6).toFixed(3)})`;
          ctx.lineWidth = 1.6 * (1 - a) + 0.3;
          ctx.stroke();
        }
      }
    }

    const tick = () => {
      const now = performance.now();
      if (visible) {
        const lastX = pos.x;
        const lastY = pos.y;
        pos.x += (pointer.x - pos.x) * 0.22;
        pos.y += (pointer.y - pos.y) * 0.22;
        ring.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0)`;
        const vx = pos.x - lastX;
        const vy = pos.y - lastY;
        const speed = Math.hypot(vx, vy);
        if (speed > 0.5) {
          // the bow turns the short way round to the heading
          let turn = ((Math.atan2(vy, vx) * 180) / Math.PI - angle) % 360;
          if (turn > 180) turn -= 360;
          if (turn < -180) turn += 360;
          angle += turn * 0.25;
          heading.style.rotate = `${angle.toFixed(1)}deg`;
          trail.unshift({ x: pos.x, y: pos.y, t: now, s: Math.min(speed, 40) });
          if (trail.length > 70) trail.length = 70;
          if (sand) sand.wind(pos.x, pos.y, speed);
        }
      }
      while (trail.length && now - trail[trail.length - 1].t > LIFE) trail.pop();
      if (trail.length || ripples.length) {
        paint(now);
        dirty = true;
      } else if (dirty) {
        ctx.clearRect(0, 0, w, h);
        dirty = false;
      }
    };
    gsap.ticker.add(tick);

    on(window, 'pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      if (!visible) {
        pos.x = pointer.x;
        pos.y = pointer.y;
        gsap.to(layer, { autoAlpha: 1, duration: 0.4 });
        visible = true;
      }
      layer.classList.toggle('is-flip', pointer.x > window.innerWidth - 180);
    });
    on(document, 'pointerover', (e) => {
      const target = e.target.closest(`[data-bj-cursor], ${CLICKABLE}`);
      const text = target && target.dataset.bjCursor;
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
      if (e.target.closest(TEXT)) return;
      ripples.push({ x: e.clientX, y: e.clientY, t: performance.now() });
      if (sand) sand.ripple(e.clientX, e.clientY);
    });
    on(window, 'pointerup', () => layer.classList.remove('is-down'));

    return {
      readAccent,
      destroy() {
        gsap.ticker.remove(tick);
        canvas.remove();
        layer.remove();
      },
    };
  }
})();
