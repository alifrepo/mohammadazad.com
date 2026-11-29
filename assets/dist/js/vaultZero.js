/*!
 * Vault Zero - app showcase page interactions (vaultZero.html)
 * Requires gsap.js + ScrollTrigger (3.12.2)
 *
 * © 2026 Mohammad Azad
 */
(function () {
  'use strict';

  const root = document.documentElement;
  const unhideHero = () => root.classList.remove('ab-preload');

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
  setTimeout(hideLoader, LOADER_MAX_TIME); // a slow image never keeps the page covered

  if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') {
    unhideHero();
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  root.classList.add('ab-gsap');

  // the vault field behind the page: the section on screen picks the shape the bits make
  const fieldCanvas = document.querySelector('[data-ab-field]');
  const field = fieldCanvas ? vaultField(fieldCanvas) : null;
  if (field) afterLoader(() => field.gather());

  // -------------------------
  // Helpers
  // -------------------------
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const fmt = (n) => Math.round(n).toLocaleString('en-US');

  const NOISE = '!<>-_\\/[]{}=+*^?#ABCDEF0123456789';

  function randomString(chars, length) {
    const values = new Uint32Array(length);
    crypto.getRandomValues(values);
    return Array.from(values, (v) => chars[v % chars.length]).join('');
  }

  // keeps spaces/dashes fixed so the shape of the text stays readable while it resolves
  function scrambleFrame(text, progress, chars = NOISE) {
    const settled = Math.floor(text.length * progress);
    let out = text.slice(0, settled);
    for (let i = settled; i < text.length; i++) {
      const ch = text[i];
      out += ch === ' ' || ch === '-' ? ch : chars[(Math.random() * chars.length) | 0];
    }
    return out;
  }

  function scrambleTo(el, text, duration = 1, chars) {
    const state = { p: 0 };
    return gsap.to(state, {
      p: 1,
      duration,
      ease: 'none',
      onUpdate: () => { el.textContent = scrambleFrame(text, state.p, chars); },
      onComplete: () => { el.textContent = text; },
    });
  }

  const motionOK = () => window.matchMedia('(prefers-reduced-motion: no-preference)').matches;

  // -------------------------
  // Cursor spotlight on cards (pointer only, no motion)
  // -------------------------
  $$('[data-ab-spot]').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--ab-x', `${e.clientX - r.left}px`);
      card.style.setProperty('--ab-y', `${e.clientY - r.top}px`);
    });
  });

  // -------------------------
  // Password generator demo (always on)
  // -------------------------
  (function generator() {
    const out = $('[data-ab-gen-out]');
    const btn = $('[data-ab-gen-btn]');
    const bitsEl = $('[data-ab-gen-bits]');
    const meter = $('[data-ab-gen-meter]');
    if (!out || !btn) return;

    const CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*-_=+?';
    const LENGTH = 18;
    const bits = Math.round(LENGTH * Math.log2(CHARSET.length));
    bitsEl.textContent = `≈ ${bits}-bit entropy`;

    function generate(animate) {
      const pwd = randomString(CHARSET, LENGTH);
      if (animate && motionOK()) {
        scrambleTo(out, pwd, 0.6, CHARSET);
        gsap.fromTo(meter, { scaleX: 0 }, { scaleX: 1, duration: 0.9, ease: 'expo.out' });
        gsap.fromTo(btn.querySelector('i'), { rotation: 0 }, { rotation: 360, duration: 0.6, ease: 'power2.out' });
      } else {
        out.textContent = pwd;
      }
    }

    generate(false);
    btn.addEventListener('click', () => generate(true));
  })();

  // -------------------------
  // Motion (respects prefers-reduced-motion)
  // -------------------------
  const mm = gsap.matchMedia();

  mm.add(
    {
      motion: '(prefers-reduced-motion: no-preference)',
      desktop: '(min-width: 992px)',
      finePointer: '(hover: hover) and (pointer: fine)',
      tall: '(min-height: 760px)',
    },
    (context) => {
      const { motion, desktop, finePointer, tall } = context.conditions;
      const cleanups = [];
      const on = (el, type, fn, opts) => {
        el.addEventListener(type, fn, opts);
        cleanups.push(() => el.removeEventListener(type, fn, opts));
      };

      const storyCleanup = featureStory(desktop, motion);
      if (storyCleanup) cleanups.push(storyCleanup);

      if (!motion) {
        unhideHero();
        return () => cleanups.forEach((fn) => fn());
      }

      // -------------------------
      // Hero intro
      // -------------------------
      const stack = $('[data-ab-stack]');
      const shots = {
        left: $('[data-ab-shot="left"]'),
        center: $('[data-ab-shot="center"]'),
        right: $('[data-ab-shot="right"]'),
      };
      const POSES = {
        left: { xPercent: -112, yPercent: -46, rotation: -8, scale: 0.86 },
        center: { xPercent: -50, yPercent: -50, rotation: 0, scale: 1 },
        right: { xPercent: 12, yPercent: -46, rotation: 8, scale: 0.86 },
      };
      // x/y reset: GSAP parses the CSS fallback translate into px, which would double the offset
      Object.keys(shots).forEach((k) => gsap.set(shots[k], { x: 0, y: 0, ...POSES[k] }));

      // paused until the loader lifts, so the intro isn't spent behind it
      const intro = gsap.timeline({ paused: true, defaults: { ease: 'expo.out', duration: 1.2 } });
      intro
        .from('[data-ab-line]', { yPercent: 115, stagger: 0.1 }, 0.1)
        .from('[data-ab-hero]', { y: 28, autoAlpha: 0, stagger: 0.08, duration: 1 }, 0.25)
        .from(shots.center, { yPercent: -30, autoAlpha: 0, scale: 0.92, duration: 1.4 }, 0.3)
        .from([shots.left, shots.right], {
          xPercent: -50, yPercent: -50, rotation: 0, scale: 0.92, autoAlpha: 0, duration: 1.4, stagger: 0.06,
        }, 0.55)
        .from('[data-ab-chip]', { autoAlpha: 0, scale: 0.6, duration: 0.8, stagger: 0.1, ease: 'back.out(2)' }, 1)
        .from('[data-ab-tabbar]', { yPercent: 140, duration: 1, clearProps: 'transform' }, 0.9);

      const eyebrow = $('[data-ab-scramble]');
      if (eyebrow) intro.add(scrambleTo(eyebrow, eyebrow.textContent.trim(), 1.2), 0.35);

      $$('[data-ab-count]').forEach((el) => {
        const end = Number(el.dataset.abCount);
        const counter = { v: Number(el.dataset.abFrom || 0) };
        el.textContent = fmt(counter.v);
        intro.to(counter, {
          v: end, duration: 2, ease: 'power3.out',
          onUpdate: () => { el.textContent = fmt(counter.v); },
        }, 0.7);
      });

      unhideHero();
      let introLive = true; // a breakpoint change can revert this context before the loader lifts
      cleanups.push(() => { introLive = false; });
      afterLoader(() => introLive && intro.play());

      // hero parallax as it scrolls away (x/y only, so it never fights the intro poses)
      gsap.timeline({
        scrollTrigger: { trigger: '[data-ab-hero-section]', start: 'top top', end: 'bottom top', scrub: 0.6 },
      })
        .to(shots.left, { x: -70, y: 50 }, 0)
        .to(shots.right, { x: 70, y: 50 }, 0)
        .to(shots.center, { y: -40 }, 0)
        .to('[data-ab-chips]', { y: -110 }, 0)
        .to('[data-ab-hero-copy]', { y: -50, autoAlpha: 0.3 }, 0);

      // pointer tilt + depth chips
      if (finePointer && desktop) {
        const hero = $('[data-ab-hero-section]');
        gsap.set(stack, { transformPerspective: 1400 });
        const rotX = gsap.quickTo(stack, 'rotationX', { duration: 0.9, ease: 'power3' });
        const rotY = gsap.quickTo(stack, 'rotationY', { duration: 0.9, ease: 'power3' });
        const glow = $('[data-ab-glow]');
        const glowX = gsap.quickTo(glow, 'x', { duration: 1.6, ease: 'power3' });
        const glowY = gsap.quickTo(glow, 'y', { duration: 1.6, ease: 'power3' });
        const chips = $$('[data-ab-chip]').map((chip) => ({
          depth: Number(chip.dataset.depth || 1),
          x: gsap.quickTo(chip, 'x', { duration: 1, ease: 'power3' }),
          y: gsap.quickTo(chip, 'y', { duration: 1, ease: 'power3' }),
        }));

        on(hero, 'pointermove', (e) => {
          const r = hero.getBoundingClientRect();
          const nx = (e.clientX - r.left) / r.width - 0.5;
          const ny = (e.clientY - r.top) / r.height - 0.5;
          rotY(nx * 14);
          rotX(-ny * 10);
          glowX(nx * 160);
          glowY(ny * 120);
          chips.forEach((c) => { c.x(nx * 36 * c.depth); c.y(ny * 28 * c.depth); });
        });
        on(hero, 'pointerleave', () => {
          rotX(0); rotY(0); glowX(0); glowY(0);
          chips.forEach((c) => { c.x(0); c.y(0); });
        });
      }

      // -------------------------
      // Marquee: loops, speeds up and skews with scroll velocity
      // -------------------------
      const track = $('[data-ab-marquee]');
      if (track) {
        const loop = gsap.to(track, { xPercent: -50, ease: 'none', duration: 38, repeat: -1 });
        const skew = gsap.quickTo(track.children, 'skewX', { duration: 0.5, ease: 'power3' });
        let settle;
        ScrollTrigger.create({
          start: 0,
          end: 'max',
          onUpdate: (self) => {
            const v = self.getVelocity();
            gsap.to(loop, {
              timeScale: 1 + Math.min(Math.abs(v) / 250, 6),
              duration: 0.2,
              overwrite: true,
              onComplete: () => gsap.to(loop, { timeScale: 1, duration: 1.2, ease: 'power2.out' }),
            });
            skew(gsap.utils.clamp(-10, 10, v / -220));
            if (settle) settle.kill();
            settle = gsap.delayedCall(0.15, () => skew(0));
          },
        });
      }

      // -------------------------
      // Generic reveals
      // (play once via toggleActions, never `once: true`: a once-trigger kills itself the moment it's created
      // below the scroll position - e.g. reloading near the bottom or crossing a breakpoint - and in
      // ScrollTrigger 3.12.2 that mid-refresh kill throws "reading 'pin'" and leaves the pin unspaced)
      // -------------------------
      $$('[data-ab-reveal]').forEach((el) => {
        gsap.from(el, {
          y: 40, autoAlpha: 0, duration: 1.1, ease: 'expo.out',
          scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: 'play none none none' },
        });
      });

      $$('[data-ab-stagger]').forEach((group) => {
        gsap.from(group.children, {
          y: 60, autoAlpha: 0, duration: 1.1, ease: 'expo.out', stagger: 0.12,
          scrollTrigger: { trigger: group, start: 'top 85%', toggleActions: 'play none none none' },
        });
      });

      // count-ups (maker stats) as they scroll in
      $$('[data-ab-countup]').forEach((el) => {
        const n = { v: 0 };
        el.textContent = '0';
        gsap.to(n, {
          v: Number(el.dataset.abCountup), duration: 1.6, ease: 'power3.out',
          onUpdate: () => { el.textContent = fmt(n.v); },
          scrollTrigger: { trigger: el, start: 'top 90%', toggleActions: 'play none none none' },
        });
      });

      // -------------------------
      // Manifesto: words light up as you read
      // -------------------------
      const manifesto = $('[data-ab-words]');
      if (manifesto) {
        const words = splitWords(manifesto);
        const read = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: manifesto, start: 'top 80%', end: 'bottom 45%', scrub: true },
        });
        read.fromTo(words, { opacity: 0.14 }, { opacity: 1, duration: 0.5, stagger: 0.1 }, 0);

        // each promise card floats in at the moment its word lights up, then drifts gently
        // (the drift uses yPercent so it never fights the scrubbed y)
        $$('[data-ab-promise]').forEach((card, i) => {
          const at = words.findIndex((w) => w.textContent === card.dataset.abPromise);
          if (at < 0) return;
          read.fromTo(card, { autoAlpha: 0, y: 48, scale: 0.94 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.6, ease: 'power2.out' }, at * 0.1);
          gsap.to(card, { yPercent: -10, duration: 2.6 + i * 0.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });
        });
      }

      // -------------------------
      // Problems -> solutions: each row plays its resolve once as it enters (not scrubbed, so a row is
      // never left half-faded): problem slides in, gets struck through, arrow pops, solution slides in.
      // Rows are queued so they resolve in order (problem 1, solution 1, problem 2...) even when several
      // enter together on a tall screen, and speed up once the reader scrolls past the list so it's
      // always complete before the next section
      // -------------------------
      const FIX_STEP = 0.45; // the next row starts once this row's solution is on its way in
      const FIX_CATCH_UP = 3; // speed for rows still waiting when the reader moves on
      const fixes = [];
      let fixQueue = Promise.resolve();
      let fixSpeed = 1;
      let fixStep = null;
      $$('[data-ab-fix]').forEach((row) => {
        const fix = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } })
          .from($('[data-ab-fix-problem]', row), { autoAlpha: 0, x: -40, duration: 0.4 }, 0)
          .to($('[data-ab-fix-strike]', row), { '--ab-strike': '100%', ease: 'power2.inOut', duration: 0.35 }, 0.25)
          .from($('[data-ab-fix-arrow]', row), { autoAlpha: 0, scale: 0.3, duration: 0.3, ease: 'back.out(3)' }, 0.35)
          .from($('[data-ab-fix-solution]', row), { autoAlpha: 0, x: -48, duration: 0.45 }, 0.4);
        fixes.push(fix);

        // a flag instead of once: true (see the note on reveals)
        let queued = false;
        ScrollTrigger.create({
          trigger: row,
          start: 'top 90%',
          onEnter: () => {
            if (queued) return;
            queued = true;
            fixQueue = fixQueue.then(() => new Promise((next) => {
              // rows already scrolled past (e.g. reloading lower down) resolve instantly
              if (row.getBoundingClientRect().bottom < 0) {
                fix.progress(1);
                next();
                return;
              }
              fix.timeScale(fixSpeed).play();
              fixStep = gsap.delayedCall(FIX_STEP / fixSpeed, next);
            }));
          },
        });
      });

      const fixList = fixes.length && $('[data-ab-fix]').parentElement;
      if (fixList) {
        ScrollTrigger.create({
          trigger: fixList,
          start: 'bottom 75%',
          // not isActive(): a row started on this same frame hasn't rendered yet and reports inactive
          onEnter: () => {
            fixSpeed = FIX_CATCH_UP;
            fixes.forEach((fix) => fix.timeScale(FIX_CATCH_UP));
            if (fixStep) fixStep.timeScale(FIX_CATCH_UP);
          },
        });
      }

      // -------------------------
      // Desktop app: the window tilts up out of the page as it scrolls in, chips drift at their own depth
      // -------------------------
      const deskWin = $('[data-ab-desk-window]');
      if (deskWin) {
        gsap.fromTo(deskWin, { rotationX: 26, y: 90, scale: 0.86, transformPerspective: 1600 }, {
          rotationX: 0, y: 0, scale: 1, ease: 'none',
          scrollTrigger: { trigger: deskWin, start: 'top 98%', end: 'top 30%', scrub: 0.8 },
        });
        const deskChips = $$('[data-ab-desk-chip]');
        gsap.from(deskChips, {
          autoAlpha: 0, scale: 0.6, duration: 0.8, ease: 'back.out(2)', stagger: 0.12,
          scrollTrigger: { trigger: deskWin, start: 'top 55%', toggleActions: 'play none none none' },
        });
        deskChips.forEach((chip) => {
          const d = Number(chip.dataset.depth || 1);
          gsap.fromTo(chip, { y: 50 * d }, {
            y: -50 * d, ease: 'none',
            scrollTrigger: { trigger: '[data-ab-desk]', start: 'top bottom', end: 'bottom top', scrub: true },
          });
        });
      }

      // -------------------------
      // Sync scene: the two devices slide in from either side, the link draws between them
      // -------------------------
      const syncBox = $('[data-ab-sync]');
      if (syncBox) {
        gsap.timeline({
          defaults: { duration: 1.1, ease: 'expo.out' },
          scrollTrigger: { trigger: syncBox, start: 'top 75%', toggleActions: 'play none none none' },
        })
          .from('[data-ab-sync-phone]', { x: desktop ? -120 : 0, y: desktop ? 0 : 40, autoAlpha: 0 }, 0)
          .from('[data-ab-sync-pc]', { x: desktop ? 120 : 0, y: desktop ? 0 : 40, autoAlpha: 0 }, 0.1)
          .from('[data-ab-sync-link] .ab-sync-track', { scaleX: desktop ? 0 : 1, scaleY: desktop ? 1 : 0, duration: 1.3 }, 0.3)
          .from('[data-ab-sync-hub]', { scale: 0, autoAlpha: 0, ease: 'back.out(2)', duration: 0.8 }, 0.6);
      }

      // -------------------------
      // Encryption pipeline
      // -------------------------
      cleanups.push(pipeline(desktop, tall));

      // -------------------------
      // Feature demos
      // -------------------------
      cleanups.push(keypadDemo());
      recoveryDemo(on);
      p2pDemo();
      languageRotator();

      // -------------------------
      // What's new timeline
      // -------------------------
      // same language as the security steps: the line fills node-centre to node-centre,
      // and each item lights up (hexagon + text) as the line reaches it
      const timeline = $('[data-ab-timeline]');
      if (timeline) {
        const items = $$('[data-ab-timeline-item]', timeline);
        const nodes = items.map((item) => $('[data-ab-timeline-on]', item).parentElement);

        gsap.fromTo('[data-ab-timeline-fill]', { scaleY: 0 }, {
          scaleY: 1, ease: 'none',
          scrollTrigger: {
            trigger: nodes[0], start: 'center 60%',
            endTrigger: nodes[nodes.length - 1], end: 'center 60%',
            scrub: 0.5,
          },
        });

        items.forEach((item, i) => {
          gsap.timeline({
            defaults: { ease: 'none' },
            scrollTrigger: { trigger: nodes[i], start: 'center 64%', end: 'center 56%', scrub: 0.5 },
          })
            .fromTo(item, { opacity: 0.3 }, { opacity: 1 }, 0)
            .fromTo($('[data-ab-timeline-on]', item), { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1 }, 0);
        });
      }

      // -------------------------
      // Download
      // -------------------------
      const cta = $('[data-ab-cta]');
      if (cta) {
        gsap.from(cta, {
          y: 80, scale: 0.96, autoAlpha: 0, duration: 1.3, ease: 'expo.out',
          scrollTrigger: { trigger: cta, start: 'top 85%', toggleActions: 'play none none none' },
        });
        gsap.from('[data-ab-checklist] > li', {
          x: 24, autoAlpha: 0, duration: 0.8, ease: 'expo.out', stagger: 0.06,
          scrollTrigger: { trigger: '[data-ab-checklist]', start: 'top 85%', toggleActions: 'play none none none' },
        });
      }
      gsap.to('[data-ab-float]', { y: -10, rotation: -3, duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });

      // -------------------------
      // Magnetic buttons
      // -------------------------
      if (finePointer) {
        $$('[data-ab-magnet]').forEach((el) => {
          const x = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3' });
          const y = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3' });
          on(el, 'pointermove', (e) => {
            const r = el.getBoundingClientRect();
            x((e.clientX - (r.left + r.width / 2)) * 0.3);
            y((e.clientY - (r.top + r.height / 2)) * 0.4);
          });
          on(el, 'pointerleave', () => { x(0); y(0); });
        });

        // cards lean toward the cursor
        $$('[data-ab-tilt]').forEach((el) => {
          gsap.set(el, { transformPerspective: 900 });
          const rx = gsap.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3' });
          const ry = gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3' });
          on(el, 'pointermove', (e) => {
            const r = el.getBoundingClientRect();
            ry(((e.clientX - r.left) / r.width - 0.5) * 8);
            rx(-((e.clientY - r.top) / r.height - 0.5) * 8);
          });
          on(el, 'pointerleave', () => { rx(0); ry(0); });
        });

        cleanups.push(cursorHud(on));
      }

      return () => cleanups.forEach((fn) => fn && fn());
    }
  );

  // -------------------------
  // Scroll progress + active nav
  // (refreshPriority -1: measured last, so section heights include the pipeline's pin spacing)
  // -------------------------
  gsap.to('[data-ab-progress]', {
    scaleX: 1,
    ease: 'none',
    scrollTrigger: { start: 0, end: 'max', scrub: 0.3, refreshPriority: -1 },
  });

  // one trigger per section drives both the header nav and the mobile tab bar
  const navLinks = $$('[data-ab-nav]');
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

  if (field) {
    Array.from(document.querySelectorAll('[data-ab-scene]')).forEach((el) => {
      ScrollTrigger.create({
        trigger: el,
        start: 'top 55%',
        end: 'bottom 55%',
        onToggle: (self) => self.isActive && field.setScene(el.dataset.abScene),
      });
    });
  }

  ScrollTrigger.sort();

  // step / timeline lines run hexagon-centre to hexagon-centre (the last item's text is taller than its node,
  // so a CSS bottom offset overshoots); re-measured before every refresh, e.g. on resize
  const fitLine = (fillSel, onSel) => {
    const fill = $(fillSel);
    const nodes = $$(onSel).map((on) => on.parentElement);
    if (!fill || nodes.length < 2) return;
    const line = fill.parentElement;
    const box = line.parentElement.getBoundingClientRect();
    const first = nodes[0].getBoundingClientRect();
    const last = nodes[nodes.length - 1].getBoundingClientRect();
    line.style.top = `${first.top + first.height / 2 - box.top}px`;
    line.style.bottom = `${box.bottom - (last.top + last.height / 2)}px`;
  };
  const fitLines = () => {
    fitLine('[data-ab-pipe-fill]', '[data-ab-step-on]');
    fitLine('[data-ab-timeline-fill]', '[data-ab-timeline-on]');
  };
  fitLines();
  ScrollTrigger.addEventListener('refreshInit', fitLines);

  // web fonts (Cairo, Jura) change line heights after first layout
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => ScrollTrigger.refresh());
  }

  $$('[data-ab-typer]').forEach(typer);
  makerTale();
  desktopShowcase();
  syncGuide();
  syncScene();

  // -------------------------
  // Typers (footer names, maker roles): type, pause on and delete each word in turn, only while on screen
  // (reduced motion keeps the first word, already in the HTML)
  // -------------------------
  function typer(el) {
    if (!motionOK()) return;
    const out = $('[data-ab-typer-text]', el);
    const names = el.dataset.abTyper.split('|');
    let i = 0;
    let len = names[0].length; // first name starts fully typed
    let dir = -1;
    let timer = null;

    const tick = () => {
      len += dir;
      out.textContent = names[i].slice(0, Math.max(len, 0));
      let wait = dir < 0 ? 45 : 95;
      if (dir < 0 && len <= 0) {
        i = (i + 1) % names.length;
        dir = 1;
        wait = 350;
      } else if (dir > 0 && len >= names[i].length) {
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
  // Maker story: tabs auto-advance like stories (bar fills under the active tab), pausing on hover or
  // off screen; click or arrow keys pick a chapter. Reduced motion: no autoplay, the active bar is full
  // -------------------------
  function makerTale() {
    const box = $('[data-ab-tale]');
    if (!box) return;
    const tabs = $$('[data-ab-tale-tab]', box);
    const panels = $$('[data-ab-tale-panel]', box);
    const bars = tabs.map((t) => $('[data-ab-tale-progress]', t));
    const auto = motionOK();
    const CHAPTER = 6; // seconds per chapter
    let current = 0;
    let bar = null;
    let inView = false;
    let hovered = false;

    const sync = () => {
      if (!bar) return;
      if (inView && !hovered) bar.resume();
      else bar.pause();
    };
    const select = (i, focus) => {
      current = i;
      tabs.forEach((t, k) => {
        t.setAttribute('aria-selected', String(k === i));
        t.tabIndex = k === i ? 0 : -1;
      });
      panels.forEach((p, k) => p.setAttribute('aria-hidden', String(k !== i)));
      if (focus) tabs[i].focus();
      if (bar) bar.kill();
      bar = null;
      if (!auto) {
        bars.forEach((b, k) => gsap.set(b, { scaleX: k === i ? 1 : 0 }));
        return;
      }
      bars.forEach((b, k) => gsap.set(b, { scaleX: k < i ? 1 : 0 }));
      gsap.fromTo(panels[i].children, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.06, ease: 'power3.out' });
      bar = gsap.fromTo(bars[i], { scaleX: 0 }, {
        scaleX: 1, duration: CHAPTER, ease: 'none', paused: true,
        onComplete: () => select((current + 1) % tabs.length),
      });
      sync();
    };

    tabs.forEach((t, k) => t.addEventListener('click', () => select(k)));
    $('[data-ab-tale-tabs]', box).addEventListener('keydown', (e) => {
      const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      select((current + step + tabs.length) % tabs.length, true);
    });
    box.addEventListener('pointerenter', () => { hovered = true; sync(); });
    box.addEventListener('pointerleave', () => { hovered = false; sync(); });
    ScrollTrigger.create({
      trigger: box, start: 'top 80%', end: 'bottom 20%',
      onToggle: (self) => { inView = self.isActive; sync(); },
    });
    select(0);
  }

  // -------------------------
  // Auto-playing tabs (desktop app screens, sync guide): each tab shows its screen and auto-advances like
  // stories (bar fills under the active tab), pausing on hover or off screen; click or arrow keys pick one.
  // Reduced motion: no autoplay, the active bar is full
  // -------------------------
  function autoTabs(box, { tab, shot, bar: barSel, tabs: tabsSel, seconds, onSelect }) {
    if (!box) return;
    const tabs = $$(tab, box);
    const shots = $$(shot, box);
    const bars = tabs.map((t) => $(barSel, t));
    const auto = motionOK();
    let current = 0;
    let bar = null;
    let inView = false;
    let hovered = false;

    const sync = () => {
      if (!bar) return;
      if (inView && !hovered) bar.resume();
      else bar.pause();
    };
    const select = (i, focus) => {
      const changed = i !== current;
      current = i;
      tabs.forEach((t, k) => {
        t.setAttribute('aria-selected', String(k === i));
        t.tabIndex = k === i ? 0 : -1;
      });
      shots.forEach((s, k) => s.classList.toggle('is-active', k === i));
      if (onSelect) onSelect(i, changed && auto);
      if (focus) tabs[i].focus();
      if (bar) bar.kill();
      bar = null;
      if (!auto) {
        bars.forEach((b, k) => gsap.set(b, { scaleX: k === i ? 1 : 0 }));
        return;
      }
      bars.forEach((b, k) => gsap.set(b, { scaleX: 0 }));
      bar = gsap.fromTo(bars[i], { scaleX: 0 }, {
        scaleX: 1, duration: seconds, ease: 'none', paused: true,
        onComplete: () => select((current + 1) % tabs.length),
      });
      sync();
    };

    tabs.forEach((t, k) => t.addEventListener('click', () => select(k)));
    $(tabsSel, box).addEventListener('keydown', (e) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      select((current + step + tabs.length) % tabs.length, true);
    });
    box.addEventListener('pointerenter', () => { hovered = true; sync(); });
    box.addEventListener('pointerleave', () => { hovered = false; sync(); });
    ScrollTrigger.create({
      trigger: box, start: 'top 75%', end: 'bottom 20%',
      onToggle: (self) => { inView = self.isActive; sync(); },
    });
    select(0);
  }

  // Desktop app window: a light sweep crosses the glass on every screen change
  function desktopShowcase() {
    const box = $('[data-ab-desk]');
    const sheen = box && $('.ab-desk-sheen', box);
    autoTabs(box, {
      tab: '[data-ab-desk-tab]', shot: '[data-ab-desk-shot]', bar: '[data-ab-desk-bar]', tabs: '[data-ab-desk-tabs]',
      seconds: 4.5,
      onSelect: (i, animate) => {
        if (animate && sheen) gsap.fromTo(sheen, { xPercent: -100 }, { xPercent: 100, duration: 1.1, ease: 'power2.inOut' });
      },
    });
  }

  // Sync guide: the phone steps through the app's "How to connect" screens
  function syncGuide() {
    const box = $('[data-ab-guide]');
    const count = box && $('[data-ab-guide-count]', box);
    autoTabs(box, {
      tab: '[data-ab-guide-tab]', shot: '[data-ab-guide-shot]', bar: '[data-ab-guide-bar]', tabs: '[data-ab-guide-tabs]',
      seconds: 5,
      onSelect: (i) => { if (count) count.textContent = String(i).padStart(2, '0'); },
    });
  }

  // -------------------------
  // Phone <-> PC sync scene: one loop of pair (QR scan) -> handshake -> encrypted transfer -> merged,
  // played only while on screen. The network switch flips the
  // scene to "public Wi-Fi", where the firewall blocks sync. Reduced motion: a still, synced state
  // -------------------------
  function syncScene() {
    const box = $('[data-ab-sync]');
    if (!box) return;
    const q = (sel) => $(sel, box);
    const qa = (sel) => $$(sel, box);
    const status = q('[data-ab-sync-status]');
    const itemsEl = q('[data-ab-sync-items]');
    const routeEl = q('[data-ab-sync-route]');
    const beam = q('[data-ab-sync-beam]');
    const hub = q('[data-ab-sync-hub]');
    const qr = q('[data-ab-sync-qr]');
    const qrLine = q('[data-ab-sync-qr-line]');
    const recv = q('[data-ab-sync-recv]');
    const oks = qa('[data-ab-sync-ok]');
    const packets = qa('[data-ab-sync-packet]');
    const shots = qa('[data-ab-sync-shot]');
    const netBtns = qa('[data-ab-sync-net]');
    const auto = motionOK();
    const TOTAL = 24;
    const TEXT = {
      pair: 'Waiting for the phone to scan…',
      shake: 'Phone found · checking 6-digit codes…',
      send: 'Syncing encrypted records…',
      done: 'Vault in sync · 0 bytes over the internet',
      blocked: 'Public network · sync blocked by firewall',
    };
    let net = 'private';
    let inView = false;

    const say = (key) => { status.textContent = TEXT[key]; };
    const count = { v: 0 };
    const showCount = () => { itemsEl.textContent = fmt(count.v); };

    const synced = () => {
      say('done');
      count.v = TOTAL; showCount();
      gsap.set(oks, { autoAlpha: 1, scale: 1 });
      gsap.set(beam, { autoAlpha: 0.35 });
    };

    let tl = null;
    if (auto) {
      tl = gsap.timeline({ repeat: -1, paused: true, defaults: { ease: 'power2.out' } });
      tl.add(() => { say('pair'); count.v = 0; showCount(); }, 0)
        .set(oks, { autoAlpha: 0, scale: 0.6 }, 0)
        .set([recv, beam], { autoAlpha: 0 }, 0)
        // 1. pair: scanner frame locks onto the QR code and sweeps it
        .fromTo(qr, { autoAlpha: 0, scale: 1.2 }, { autoAlpha: 1, scale: 1, duration: 0.4 }, 0.1)
        .fromTo(qrLine, { top: '0%' }, { top: '100%', duration: 0.65, ease: 'sine.inOut', repeat: 1, yoyo: true }, 0.3)
        // 2. handshake: the link lights up and the hub pulses
        .add(() => { say('shake'); }, 1.6)
        .to(qr, { autoAlpha: 0, scale: 0.9, duration: 0.3 }, 1.6)
        .fromTo(beam, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25, repeat: 3, yoyo: true }, 1.7)
        .fromTo(hub, { scale: 1 }, { scale: 1.18, duration: 0.25, repeat: 3, yoyo: true, ease: 'sine.inOut' }, 1.7)
        // 3. transfer: locked packets cross both ways, the counter climbs
        .add(() => { say('send'); }, 2.8)
        .to(beam, { autoAlpha: 0.5, duration: 0.3 }, 2.8)
        .to(count, { v: TOTAL, duration: 2.4, ease: 'none', onUpdate: showCount }, 2.8)
        .fromTo(recv, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, repeat: 7, yoyo: true }, 3)
        // 4. merged: both devices confirm
        .add(() => { say('done'); }, 5.3)
        .to(beam, { autoAlpha: 0.25, duration: 0.4 }, 5.3)
        .to(oks, { autoAlpha: 1, scale: 1, duration: 0.5, ease: 'back.out(2.5)', stagger: 0.12 }, 5.4)
        .to({}, { duration: 0.01 }, 7.3);

      [0, 1.15].forEach((wave) => {
        packets.forEach((p, i) => {
          const dir = Number(p.dataset.dir);
          const at = 2.8 + wave + i * 0.17;
          tl.fromTo(p, { '--p': dir > 0 ? 0 : 1 }, { '--p': dir > 0 ? 1 : 0, duration: 0.95, ease: 'power1.inOut' }, at)
            .fromTo(p, { autoAlpha: 0, scale: 0.5 }, { autoAlpha: 1, scale: 1, duration: 0.15 }, at)
            .to(p, { autoAlpha: 0, scale: 0.5, duration: 0.15 }, at + 0.8);
        });
      });
    } else {
      synced();
    }

    const sync = () => {
      if (!tl) return;
      if (inView && net === 'private') tl.resume();
      else tl.pause();
    };

    const setNet = (n) => {
      if (n === net) return;
      net = n;
      box.dataset.net = n;
      netBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.abSyncNet === n)));
      shots.forEach((s) => s.classList.toggle('is-active', s.dataset.abSyncShot === n));
      routeEl.textContent = n === 'private' ? 'Local Wi-Fi' : 'Blocked';

      if (n === 'public') {
        if (tl) tl.pause();
        gsap.set([...packets, ...oks, qr, beam, recv], { autoAlpha: 0 });
        count.v = 0; showCount();
        say('blocked');
        if (auto) gsap.fromTo(box, { x: -8 }, { x: 0, duration: 0.6, ease: 'elastic.out(1, 0.25)', clearProps: 'x' });
      } else if (tl) {
        tl.restart();
        sync();
      } else {
        synced();
      }
    };
    netBtns.forEach((b) => b.addEventListener('click', () => setNet(b.dataset.abSyncNet)));

    ScrollTrigger.create({
      trigger: box, start: 'top 80%', end: 'bottom 15%',
      onToggle: (self) => { inView = self.isActive; sync(); },
    });
  }

  // -------------------------
  // The vault field (three.js, one fixed canvas behind the page): thousands of encrypted "bits" that form the
  // Vault Zero shield, a padlock, a turning data sphere, or a phone and a PC with bits streaming between them,
  // to match the section on screen (data-ab-scene). Bits flicker like data being re-encrypted; the pointer
  // scans through them (they part and light up), and a click sends an encryption pulse that scrambles them.
  // Renders only while the tab is visible; with reduced motion the shapes hold still; if three.js or WebGL
  // isn't available the canvas simply goes
  // -------------------------
  function vaultField(canvas) {
    const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
    const state = { scene: 'shield', gathered: false };
    let impl = null;

    import(THREE_URL)
      .then((THREE) => {
        impl = buildVaultField(THREE, canvas, state);
        if (!impl) throw new Error('no WebGL');
      })
      .catch(() => canvas.remove());

    return {
      setScene(name) {
        state.scene = name;
        if (impl) impl.setScene(name);
      },
      // the intro: scattered bits gather into the shield
      gather() {
        state.gathered = true;
        if (impl) impl.gather();
      },
    };
  }

  function buildVaultField(THREE, canvas, state) {
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'low-power' });
    } catch (err) {
      return null;
    }
    renderer.setClearColor(0x000000, 0);

    const motion = () => motionOK();
    let running = false;

    const small = window.innerWidth < 768;
    const N = small ? 3600 : 7200;
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
    camera.position.set(0, 0, 6);
    const scene = new THREE.Scene();
    const group = new THREE.Group();
    scene.add(group);

    // seeded, so every visit draws the same shapes bit for bit
    let seed = 2026;
    const R = () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const jit = (s) => (R() - 0.5) * s;
    const TAU = Math.PI * 2;

    const shield = new Float32Array(N * 4);
    const lock = new Float32Array(N * 4);
    const sphere = new Float32Array(N * 4);
    const link = new Float32Array(N * 4);
    const rand = new Float32Array(N * 4);
    const put = (arr, i, x, y, z, tone) => arr.set([x, y, z, tone], i * 4);

    // ---- the shield: the Vault Zero logo's outline (two mirrored cubic curves), 1 unit = 100 logo px ----
    const cubic = (t, a, b, c, d) => {
      const u = 1 - t;
      return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
    };
    // right half, from the top point down to the bottom point (logo y grows downwards, so flip it)
    const half = (t) => {
      if (t < 0.5) {
        const k = t * 2;
        return [cubic(k, 0, 0.576, 0.96, 0.96), -cubic(k, -1.248, -1.12, -0.864, -0.192)];
      }
      const k = (t - 0.5) * 2;
      return [cubic(k, 0.96, 0.96, 0.416, 0), -cubic(k, -0.192, 0.576, 1.024, 1.248)];
    };
    const outline = [];
    for (let k = 0; k <= 120; k++) outline.push(half(k / 120));
    const halfWidthAt = (y) => {
      // widest x of the outline at height y
      let best = 0;
      for (let k = 1; k < outline.length; k++) {
        const [x0, y0] = outline[k - 1];
        const [x1, y1] = outline[k];
        if ((y0 - y) * (y1 - y) <= 0 && y0 !== y1) best = Math.max(best, x0 + ((y - y0) / (y1 - y0)) * (x1 - x0));
      }
      return best;
    };
    const bulge = (x, y) => 0.32 * Math.max(0, 1 - (x * x) / 1.1 - (y * y) / 1.9);
    function shieldPoint(i) {
      const r = R();
      const side = R() < 0.5 ? -1 : 1;
      if (r < 0.42) {
        // the rim: dense, slightly thick, bright
        const [x, y] = half(R());
        const inset = 1 - Math.abs(jit(0.06));
        put(shield, i, x * side * inset, y * inset, jit(0.14), 0.9 + R() * 0.5);
      } else if (r < 0.6) {
        // an inner rim, like the logo's stroke
        const [x, y] = half(R());
        put(shield, i, x * side * 0.8, y * 0.8 + 0.02, bulge(x * 0.8, y * 0.8) + jit(0.05), 0.65 + R() * 0.3);
      } else if (r < 0.92) {
        // the face: a gently domed fill
        const y = -1.2 + R() * 2.4;
        const w = halfWidthAt(y) * 0.95;
        const x = (R() * 2 - 1) * w;
        put(shield, i, x, y, bulge(x, y) + jit(0.04), 0.25 + R() * 0.35);
      } else {
        // a loose halo of bits around it
        const a = R() * TAU;
        const d = 1.5 + R() * 0.7;
        put(shield, i, Math.cos(a) * d * 0.85, Math.sin(a) * d, jit(1.2), 0.15 + R() * 0.3);
      }
    }

    // ---- the padlock: a rounded body, the shackle arch and a glowing keyhole ----
    function lockPoint(i) {
      const r = R();
      const BW = 0.78; // half width
      const BT = 0.12; // body top
      const BB = -1.05; // body bottom
      const D = 0.22; // half depth
      if (r < 0.34) {
        // the body's edges
        const e = R();
        let x;
        let y;
        if (e < 0.5) {
          x = (R() * 2 - 1) * BW;
          y = R() < 0.5 ? BT : BB;
        } else {
          x = R() < 0.5 ? -BW : BW;
          y = BB + R() * (BT - BB);
        }
        put(lock, i, x, y, (R() < 0.5 ? -D : D) + jit(0.04), 0.85 + R() * 0.4);
      } else if (r < 0.62) {
        // the front face
        put(lock, i, (R() * 2 - 1) * BW * 0.97, BB + R() * (BT - BB), D + jit(0.03), 0.22 + R() * 0.3);
      } else if (r < 0.86) {
        // the shackle: a half ring and its two legs, round in section
        const t = R();
        const tube = R() * TAU;
        const RS = 0.5;
        const rt = 0.09;
        let cx;
        let cy;
        let nx;
        let ny;
        if (t < 0.7) {
          const a = (t / 0.7) * Math.PI;
          nx = Math.cos(a);
          ny = Math.sin(a);
          cx = nx * RS;
          cy = 0.56 + ny * RS;
        } else {
          nx = R() < 0.5 ? -1 : 1;
          ny = 0;
          cx = nx * RS;
          cy = BT + ((t - 0.7) / 0.3) * (0.56 - BT);
        }
        put(lock, i, cx + nx * Math.cos(tube) * rt, cy + ny * Math.cos(tube) * rt, Math.sin(tube) * rt, 0.75 + R() * 0.45);
      } else if (r < 0.95) {
        // the keyhole: a circle and a slot, the brightest bits
        if (R() < 0.6) {
          const a = R() * TAU;
          const rr = 0.15 * Math.sqrt(R());
          put(lock, i, Math.cos(a) * rr, -0.34 + Math.sin(a) * rr, D + 0.02, 1.3 + R() * 0.4);
        } else {
          put(lock, i, jit(0.1), -0.42 - R() * 0.32, D + 0.02, 1.2 + R() * 0.4);
        }
      } else {
        const a = R() * TAU;
        const d = 1.55 + R() * 0.6;
        put(lock, i, Math.cos(a) * d * 0.8, Math.sin(a) * d - 0.2, jit(1.2), 0.15 + R() * 0.3);
      }
    }

    // ---- the data sphere: a lattice globe of bits inside three tilted orbits ----
    function spherePoint(i) {
      const r = R();
      if (r < 0.62) {
        // a Fibonacci lattice, so the bits sit in even rows
        const k = i % 1400;
        const y = 1 - (k / 1399) * 2;
        const rad = Math.sqrt(1 - y * y);
        const a = k * 2.39996;
        const s = 1.08 + jit(0.04);
        put(sphere, i, Math.cos(a) * rad * s, y * s, Math.sin(a) * rad * s, 0.35 + R() * 0.55);
      } else if (r < 0.92) {
        const ring = Math.floor(R() * 3);
        const a = R() * TAU;
        const tilt = [0.35, -0.6, 1.25][ring];
        const turn = [0.2, 1.1, -0.7][ring];
        const rr = 1.45 + ring * 0.12 + jit(0.03);
        let x = Math.cos(a) * rr;
        let y = 0;
        let z = Math.sin(a) * rr;
        // tilt about x, then turn about y
        [y, z] = [y * Math.cos(tilt) - z * Math.sin(tilt), y * Math.sin(tilt) + z * Math.cos(tilt)];
        [x, z] = [x * Math.cos(turn) + z * Math.sin(turn), -x * Math.sin(turn) + z * Math.cos(turn)];
        put(sphere, i, x, y, z, 0.7 + R() * 0.5);
      } else {
        // the core
        const a = R() * TAU;
        const b = Math.acos(2 * R() - 1);
        const rr = 0.35 * Math.cbrt(R());
        put(sphere, i, rr * Math.sin(b) * Math.cos(a), rr * Math.cos(b), rr * Math.sin(b) * Math.sin(a), 1.1 + R() * 0.4);
      }
    }

    // ---- the link: a phone and a PC, with bits streaming both ways between them ----
    // stream bits store their path position in w (2 + t), and the shader moves them along the beam
    const rectEdge = (cx, cy, hw, hh) => {
      const e = R() * 2 * (hw + hh);
      if (e < 2 * hw) return [cx - hw + e, R() < 0.5 ? cy - hh : cy + hh];
      return [R() < 0.5 ? cx - hw : cx + hw, cy - hh + (e - 2 * hw)];
    };
    function linkPoint(i) {
      const r = R();
      if (r < 0.2) {
        const [x, y] = rectEdge(-1.75, 0, 0.3, 0.6);
        put(link, i, x, y, jit(0.06), 0.85 + R() * 0.4);
      } else if (r < 0.28) {
        put(link, i, -1.75 + jit(0.5), jit(1.08), 0.02, 0.2 + R() * 0.25);
      } else if (r < 0.5) {
        const [x, y] = rectEdge(1.45, 0.12, 0.85, 0.52);
        put(link, i, x, y, jit(0.06), 0.85 + R() * 0.4);
      } else if (r < 0.6) {
        if (R() < 0.6) put(link, i, 1.45 + jit(1.62), 0.12 + jit(0.96), 0.02, 0.2 + R() * 0.25);
        else if (R() < 0.5) put(link, i, 1.45 + jit(0.06), -0.52 - R() * 0.3, jit(0.06), 0.6); // the stand
        else put(link, i, 1.45 + jit(0.7), -0.84 + jit(0.03), jit(0.1), 0.6); // the foot
      } else {
        // the stream: jitter in xyz, path position in w
        put(link, i, jit(0.16), jit(0.16), jit(0.16), 2 + R());
      }
    }

    for (let i = 0; i < N; i++) {
      shieldPoint(i);
      lockPoint(i);
      spherePoint(i);
      linkPoint(i);
      rand.set([R(), R(), R(), R()], i * 4);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    geo.setAttribute('aShield', new THREE.BufferAttribute(shield, 4));
    geo.setAttribute('aLock', new THREE.BufferAttribute(lock, 4));
    geo.setAttribute('aSphere', new THREE.BufferAttribute(sphere, 4));
    geo.setAttribute('aLink', new THREE.BufferAttribute(link, 4));
    geo.setAttribute('aRand', new THREE.BufferAttribute(rand, 4));

    const rgb = (hex) => new THREE.Color(hex);
    const uniforms = {
      uTime: { value: 0 },
      uSize: { value: small ? 26 : 30 },
      uPR: { value: 1 },
      uOpacity: { value: 1 },
      uChaos: { value: motion() ? 1 : 0 },
      uW: { value: new THREE.Vector4(1, 0, 0, 0) }, // weights: shield, lock, sphere, link
      uPtr: { value: new THREE.Vector3(0, 0, 0) }, // pointer (world x, y) and scan strength
      uPulse: { value: new THREE.Vector4(0, 0, 0, 0) }, // pulse centre (world x, y), radius, strength
      uA: { value: rgb(0x00d28d) }, // brand green
      uB: { value: rgb(0x23a6d5) }, // cipher cyan
      uC: { value: rgb(0xd9fff0) }, // the bright bits
    };

    const material = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.SrcAlphaFactor,
      blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.OneFactor,
      blendDstAlpha: THREE.OneFactor,
      vertexShader: `
        uniform float uTime, uSize, uPR, uChaos;
        uniform vec4 uW;
        uniform vec3 uPtr;
        uniform vec4 uPulse;
        attribute vec4 aShield, aLock, aSphere, aLink, aRand;
        varying float vTone;
        varying float vMix;
        varying float vFlip;

        vec3 rotY(vec3 p, float a) {
          float c = cos(a), s = sin(a);
          return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z);
        }
        float hash(float n) { return fract(sin(n) * 43758.5453); }

        void main() {
          vec4 w = uW / max(uW.x + uW.y + uW.z + uW.w, 1e-4);

          // the sphere turns slowly
          vec3 sp = rotY(aSphere.xyz, uTime * 0.18);

          // the link: frames hold still, stream bits run along the beam (half each way) with a little wave
          vec3 lp = aLink.xyz;
          float lt = aLink.w;
          if (aLink.w >= 2.0) {
            float dir = aRand.x < 0.5 ? 1.0 : -1.0;
            float t = fract(aLink.w - 2.0 + uTime * 0.16 * dir);
            vec3 a = vec3(-1.35, 0.0, 0.0);
            vec3 b = vec3(0.5, 0.06, 0.0);
            lp = mix(a, b, t) + aLink.xyz * (0.4 + sin(t * 3.1416) * 0.9);
            lp.y += sin(t * 9.0 + uTime * 2.0 + aRand.y * 6.28) * 0.05;
            lt = 0.7 + sin(t * 3.1416) * 0.7;
          }

          vec3 p = aShield.xyz * w.x + aLock.xyz * w.y + sp * w.z + lp * w.w;
          float tone = aShield.w * w.x + aLock.w * w.y + aSphere.w * w.z + lt * w.w;

          // bits lift off between shapes (and in the intro), then settle
          float loose = 1.0 - max(max(w.x, w.y), max(w.z, w.w)) + uChaos;
          vec3 drift = vec3(sin(uTime * 0.6 + aRand.x * 6.2832), cos(uTime * 0.5 + aRand.y * 6.2832), sin(uTime * 0.4 + aRand.z * 6.2832));
          p += drift * (0.003 + loose * (0.4 + 2.4 * aRand.w));
          vec4 world = modelMatrix * vec4(p, 1.0);

          // the scanner: bits near the pointer part a little and light up
          vec2 d = world.xy - uPtr.xy;
          float dist = length(d) + 1e-4;
          float scan = uPtr.z * smoothstep(0.75, 0.0, dist);
          world.xy += d / dist * scan * 0.12;

          // the encryption pulse: a ring runs out from a click and scrambles the bits it passes
          vec2 rd = world.xy - uPulse.xy;
          float rdist = length(rd) + 1e-4;
          float band = exp(-pow((rdist - uPulse.z) * 6.0, 2.0)) * uPulse.w;
          world.xyz += (vec3(hash(aRand.x * 91.0 + floor(uTime * 20.0)), hash(aRand.y * 57.0 + floor(uTime * 20.0)), 0.5) - 0.5) * band * 0.35;

          vec4 mv = viewMatrix * world;
          gl_Position = projectionMatrix * mv;
          gl_PointSize = uSize * uPR * (0.45 + aRand.w * 0.8) * (1.0 + band * 0.8) / -mv.z;

          // bits flip now and then, like data being re-encrypted
          float flip = step(0.965, hash(aRand.z * 113.0 + floor(uTime * (2.0 + aRand.y * 3.0))));
          vTone = tone + scan * 1.2 + band * 1.8 + flip * 0.9;
          vMix = aRand.x;
          vFlip = max(flip, band);
        }
      `,
      fragmentShader: `
        uniform float uOpacity;
        uniform vec3 uA, uB, uC;
        varying float vTone;
        varying float vMix;
        varying float vFlip;

        void main() {
          // a crisp square: a bit, not a grain of sand
          vec2 c = abs(gl_PointCoord - 0.5);
          float m = max(c.x, c.y);
          if (m > 0.5) discard;
          float soft = 1.0 - smoothstep(0.38, 0.5, m); // crisp edge, just enough to avoid jaggies
          float hi = clamp(vTone - 0.8, 0.0, 1.0);
          vec3 col = mix(mix(uA, uB, vMix * 0.6 + vFlip * 0.4), uC, hi);
          gl_FragColor = vec4(col, soft * uOpacity * clamp(0.12 + vTone * 0.55, 0.0, 1.2));
        }
      `,
    });

    const points = new THREE.Points(geo, material);
    points.frustumCulled = false; // the shader moves every bit, so the geometry's bounds mean nothing
    group.add(points);

    // where each shape sits, as fractions of the visible width/height at z = 0 (x right of centre, y up), its
    // scale and opacity. Phones put it in the middle, very faint: a texture behind the text
    const LAYOUT = {
      shield: { w: [1, 0, 0, 0], x: 0.25, y: 0.02, s: 1.15, o: 0.14 },
      'shield-far': { w: [1, 0, 0, 0], x: -0.36, y: -0.02, s: 0.8, o: 0.05 },
      lock: { w: [0, 1, 0, 0], x: 0.3, y: 0.06, s: 0.95, o: 0.09 },
      'lock-far': { w: [0, 1, 0, 0], x: 0.36, y: 0.04, s: 0.78, o: 0.06 },
      sphere: { w: [0, 0, 1, 0], x: 0.25, y: 0, s: 1, o: 0.09 },
      'sphere-far': { w: [0, 0, 1, 0], x: -0.36, y: -0.04, s: 0.82, o: 0.06 },
      'sphere-center': { w: [0, 0, 1, 0], x: 0, y: 0, s: 1.35, o: 0.05 },
      link: { w: [0, 0, 0, 1], x: 0, y: -0.02, s: 0.85, o: 0.07 },
    };
    const view = { w: 1, h: 1, phone: false };
    const target = (name) => {
      const L = LAYOUT[name] || LAYOUT.shield;
      if (!view.phone) return { ...L, x: L.x * view.w, y: L.y * view.h };
      return { ...L, x: 0, y: 0.02 * view.h, s: L.s * (L.w[3] ? 0.5 : 0.8), o: Math.max(0.025, L.o * 0.4) };
    };

    function place(name, instant) {
      const T = target(name);
      if (instant || !motion()) {
        gsap.killTweensOf([uniforms.uW.value, group.position, group.scale, uniforms.uOpacity]);
        uniforms.uW.value.set(...T.w);
        group.position.set(T.x, T.y, 0);
        group.scale.setScalar(T.s);
        uniforms.uOpacity.value = T.o;
        if (!running) draw();
        return;
      }
      const tw = { duration: 2, ease: 'power2.inOut', overwrite: 'auto' };
      gsap.to(uniforms.uW.value, { x: T.w[0], y: T.w[1], z: T.w[2], w: T.w[3], ...tw });
      gsap.to(group.position, { x: T.x, y: T.y, ...tw, ease: 'expo.inOut' });
      gsap.to(group.scale, { x: T.s, y: T.s, z: T.s, ...tw });
      gsap.to(uniforms.uOpacity, { value: T.o, ...tw });
    }

    function resize() {
      const pr = Math.min(window.devicePixelRatio || 1, 2); // full resolution up to 2x, so the bits stay sharp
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
    const scan = { x: 0, y: 0, z: 0, target: 0 };
    const tilt = { x: 0, y: 0 };

    const draw = () => renderer.render(scene, camera);

    const clock = new THREE.Clock();
    let raf = 0;
    function frame() {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(clock.getDelta(), 0.05);
      uniforms.uTime.value += dt;
      scan.z += (scan.target - scan.z) * 0.08;
      uniforms.uPtr.value.set(scan.x, scan.y, scan.z);
      // the camera leans towards the pointer; the shield and lock sway on their own
      camera.position.x += (tilt.x * 0.4 - camera.position.x) * 0.04;
      camera.position.y += (-tilt.y * 0.25 - camera.position.y) * 0.04;
      camera.lookAt(0, 0, 0);
      const W = uniforms.uW.value;
      group.rotation.y = Math.sin(uniforms.uTime.value * 0.25) * 0.28 * (W.x + W.y);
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
      [scan.x, scan.y] = toWorld(e.clientX, e.clientY);
      scan.target = 1;
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { scan.target = 0; });
    window.addEventListener('pointerdown', (e) => {
      if (!motion()) return;
      const [x, y] = toWorld(e.clientX, e.clientY);
      const p = uniforms.uPulse.value;
      p.x = x;
      p.y = y;
      gsap.fromTo(p, { z: 0, w: 1 }, { z: 2.6, w: 0, duration: 1.5, ease: 'power2.out', overwrite: true });
    });

    resize();
    draw();
    canvas.classList.add('is-ready');
    run();

    const gather = () => {
      if (!motion()) {
        uniforms.uChaos.value = 0;
        draw();
        return;
      }
      gsap.to(uniforms.uChaos, { value: 0, duration: 2.6, ease: 'expo.out' });
    };
    if (state.gathered) gather();

    return {
      setScene(name) {
        place(name, false);
      },
      gather,
    };
  }

  // -------------------------
  // Feature story: sticky device swaps screens per chapter (desktop)
  // -------------------------
  function featureStory(desktop, motion) {
    const chapters = $$('[data-ab-chapter]');
    const screens = $$('[data-ab-screen]');
    const count = $('[data-ab-story-count]');
    if (!chapters.length || !screens.length) return;

    if (!desktop) {
      if (motion) {
        chapters.forEach((ch) => {
          gsap.from(ch.children, {
            y: 40, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: 0.08,
            scrollTrigger: { trigger: ch, start: 'top 85%', toggleActions: 'play none none none' },
          });
        });
      }
      return;
    }

    const dur = motion ? 0.9 : 0;
    let current = 0;
    gsap.set(screens, { autoAlpha: 0, scale: 0.94, yPercent: 6 });
    gsap.set(screens[0], { autoAlpha: 1, scale: 1, yPercent: 0 });
    chapters[0].classList.add('ab-active');

    function show(index) {
      if (index === current) return;
      const dir = index > current ? 1 : -1;
      gsap.to(screens[current], { autoAlpha: 0, scale: 0.94, yPercent: -6 * dir, duration: dur, ease: 'expo.out', overwrite: true });
      gsap.fromTo(screens[index],
        { autoAlpha: 0, scale: 1.04, yPercent: 6 * dir },
        { autoAlpha: 1, scale: 1, yPercent: 0, duration: dur, ease: 'expo.out', overwrite: true });
      current = index;
      chapters.forEach((ch, i) => ch.classList.toggle('ab-active', i === index));
      if (count) count.textContent = String(index + 1).padStart(2, '0');
    }

    // chapters are one phone tall with text centred on the phone, so swapping when a chapter's edge passes
    // this line (phone centre + half the counter padding) lands exactly halfway between two chapters' text
    const visual = $('[data-ab-story-visual]');
    const screenBox = screens[0].parentElement;
    const swapLine = () => parseFloat(getComputedStyle(visual).top) + screenBox.offsetHeight / 2
      + parseFloat(getComputedStyle(chapters[0]).paddingBottom) / 2;

    chapters.forEach((ch, i) => {
      ScrollTrigger.create({
        trigger: ch,
        start: () => `top ${swapLine()}px`,
        end: () => `bottom ${swapLine()}px`,
        onToggle: (self) => self.isActive && show(i),
      });
    });

    gsap.fromTo('[data-ab-story-bar]', { scaleX: 0 }, {
      scaleX: 1, ease: 'none',
      scrollTrigger: {
        trigger: '[data-ab-chapters]', start: () => `top ${swapLine()}px`, end: () => `bottom ${swapLine()}px`, scrub: true,
      },
    });

    return () => chapters.forEach((ch) => ch.classList.remove('ab-active'));
  }

  // -------------------------
  // Encryption pipeline: pinned + scrubbed on desktop, simple reveal elsewhere
  // -------------------------
  function pipeline(desktop, tall) {
    const wrap = $('[data-ab-pipeline]');
    if (!wrap) return;
    const steps = $$('[data-ab-step]', wrap);
    const logs = $$('[data-ab-log]', wrap);
    const roundsEl = $('[data-ab-rounds]', wrap);
    const cipherEl = $('[data-ab-cipher]', wrap);
    const roundsText = roundsEl.textContent;
    const cipherText = cipherEl.textContent;
    const restore = () => { roundsEl.textContent = roundsText; cipherEl.textContent = cipherText; };

    if (!desktop) {
      gsap.from(logs, {
        x: -16, autoAlpha: 0, duration: 0.7, ease: 'expo.out', stagger: 0.12,
        scrollTrigger: { trigger: logs[0], start: 'top 85%', toggleActions: 'play none none none' },
      });
      return restore;
    }

    const rounds = { v: 0 };
    const cipher = { p: 0 };

    // heading + steps + console pin together, centred under the sticky header, when the whole block fits;
    // otherwise (short screens, or narrow lg where the steps wrap) it scrubs in place so nothing is cut off
    const header = $('header');
    const headerH = () => (header ? header.offsetHeight : 0);
    const pinTop = () => Math.max(headerH() + 16, (innerHeight + headerH() - wrap.offsetHeight) / 2);
    const pin = tall && wrap.offsetHeight + headerH() + 32 <= innerHeight;

    gsap.set(steps, { opacity: 0.3 });
    gsap.set(logs.slice(1), { autoAlpha: 0, y: 12 });

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: pin
        ? { trigger: wrap, start: () => `top ${pinTop()}px`, end: '+=1600', scrub: 0.8, pin: true, anticipatePin: 1 }
        : { trigger: wrap, start: 'top 65%', end: 'bottom 45%', scrub: 0.8 },
    });

    steps.forEach((step, i) => {
      const at = i * 1.2;
      tl.to(step, { opacity: 1, duration: 0.4 }, at)
        .fromTo($('[data-ab-step-on]', step), { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.4 }, at)
        .to(logs[i + 1], { autoAlpha: 1, y: 0, duration: 0.4 }, at + 0.1);

      if (i === 1) {
        tl.fromTo(rounds, { v: 0 }, {
          v: 100000, duration: 0.9,
          onUpdate: () => { roundsEl.textContent = fmt(rounds.v); },
        }, at + 0.2);
      }
      if (i === 2) {
        tl.fromTo(cipher, { p: 0 }, {
          p: 1, duration: 0.9,
          onUpdate: () => { cipherEl.textContent = scrambleFrame(cipherText, cipher.p, '0123456789abcdef'); },
        }, at + 0.2);
      }
    });

    tl.fromTo('[data-ab-pipe-fill]', { scaleY: 0 }, { scaleY: 1, duration: tl.duration() }, 0)
      .to({}, { duration: 0.6 });

    return restore;
  }

  // -------------------------
  // Cursor HUD (fine pointers, motion allowed; the native cursor stays visible):
  // - reticle: four corner brackets around the pointer that "lock on" to anything clickable, framing it
  //   (and following it, e.g. magnetic buttons); data-ab-cursor adds a tag such as "Install"
  // - scanner: the background grid lights up (violet) around the pointer
  // -------------------------
  function cursorHud(on) {
    const reticle = document.createElement('div');
    reticle.className = 'ab-reticle';
    reticle.setAttribute('aria-hidden', 'true');
    reticle.innerHTML = ['tl', 'tr', 'bl', 'br'].map((c) => `<span class="ab-reticle-c ab-reticle-${c}"></span>`).join('')
      + '<span class="ab-reticle-label al-ff-jura"></span>';
    const scan = document.createElement('div');
    scan.className = 'ab-scan al-pattern-grid-double';
    scan.setAttribute('aria-hidden', 'true');
    document.body.append(scan, reticle);
    const label = reticle.querySelector('.ab-reticle-label');

    const IDLE = 28;
    const PAD = 8;
    const box = {
      x: gsap.quickTo(reticle, 'x', { duration: 0.35, ease: 'power3' }),
      y: gsap.quickTo(reticle, 'y', { duration: 0.35, ease: 'power3' }),
      w: gsap.quickTo(reticle, 'width', { duration: 0.35, ease: 'power3' }),
      h: gsap.quickTo(reticle, 'height', { duration: 0.35, ease: 'power3' }),
    };
    const CLICKABLE = 'a, button, [role="button"]';
    const pointer = { x: -100, y: -100 };
    const lens = { x: -100, y: -100 };
    let target = null;
    let visible = false;

    // tag goes above the frame; if that's off screen, below, then right, then left, else inside the corner.
    // Above/below it also slides sideways to stay on screen
    const GAP = 6;
    const EDGE = 4;
    const placeLabel = (r) => {
      const now = reticle.getBoundingClientRect();
      const lw = label.offsetWidth;
      const lh = label.offsetHeight;
      const frame = { top: r.top - PAD, bottom: r.bottom + PAD, left: r.left - PAD, right: r.right + PAD };
      let x;
      let y;
      if (frame.top - GAP - lh >= EDGE) y = -lh - GAP;
      else if (frame.bottom + GAP + lh <= innerHeight - EDGE) y = now.height + GAP;

      if (y !== undefined) {
        x = Math.max(EDGE - now.left, Math.min(0, innerWidth - EDGE - lw - now.left));
      } else if (frame.right + GAP + lw <= innerWidth - EDGE) {
        x = now.width + GAP; y = (now.height - lh) / 2;
      } else if (frame.left - GAP - lw >= EDGE) {
        x = -lw - GAP; y = (now.height - lh) / 2;
      } else {
        x = 4; y = 4;
      }
      label.style.left = `${x}px`;
      label.style.top = `${y}px`;
    };

    // one loop: reticle frames the locked target (re-measured each frame) or sits on the pointer;
    // the scanner lens eases after the pointer
    const tick = () => {
      if (!visible) return;
      if (target && target.isConnected) {
        const r = target.getBoundingClientRect();
        box.x(r.left - PAD); box.y(r.top - PAD); box.w(r.width + PAD * 2); box.h(r.height + PAD * 2);
        if (label.textContent && reticle.classList.contains('ab-reticle-labelled')) placeLabel(r);
      } else {
        box.x(pointer.x - IDLE / 2); box.y(pointer.y - IDLE / 2); box.w(IDLE); box.h(IDLE);
      }
      lens.x += (pointer.x - lens.x) * 0.16;
      lens.y += (pointer.y - lens.y) * 0.16;
      scan.style.setProperty('--ab-mx', `${lens.x}px`);
      scan.style.setProperty('--ab-my', `${lens.y}px`);
    };
    gsap.ticker.add(tick);

    on(window, 'pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      if (!visible) {
        lens.x = pointer.x; lens.y = pointer.y;
        gsap.set(reticle, { x: pointer.x - IDLE / 2, y: pointer.y - IDLE / 2, width: IDLE, height: IDLE });
        gsap.to([reticle, scan], { autoAlpha: 1, duration: 0.4 });
        visible = true;
      }
    });
    on(document, 'pointerover', (e) => {
      target = e.target.closest(`[data-ab-cursor], ${CLICKABLE}`);
      const text = target && target.dataset.abCursor;
      reticle.classList.toggle('ab-reticle-locked', !!target);
      reticle.classList.toggle('ab-reticle-labelled', !!text);
      if (text) label.textContent = text;
    });
    on(document.documentElement, 'pointerleave', () => {
      gsap.to([reticle, scan], { autoAlpha: 0, duration: 0.3 });
      visible = false;
    });
    on(window, 'pointerdown', () => reticle.classList.add('ab-reticle-down'));
    on(window, 'pointerup', () => reticle.classList.remove('ab-reticle-down'));

    return () => { gsap.ticker.remove(tick); reticle.remove(); scan.remove(); };
  }

  // -------------------------
  // Shuffle PIN keypad: digits re-shuffle while the card is on screen
  // -------------------------
  function keypadDemo() {
    const pad = $('[data-ab-keypad]');
    if (!pad) return;
    const keys = $$('[data-ab-digit]', pad);
    let timer;

    function shuffle() {
      const order = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
      const rnd = new Uint32Array(order.length);
      crypto.getRandomValues(rnd);
      for (let i = order.length - 1; i > 0; i--) {
        const j = rnd[i] % (i + 1);
        [order[i], order[j]] = [order[j], order[i]];
      }
      gsap.timeline()
        .to(keys, { rotationX: 90, autoAlpha: 0.2, duration: 0.18, ease: 'power2.in', stagger: { each: 0.03, from: 'random' } })
        .add(() => keys.forEach((k, i) => { k.textContent = order[i]; }))
        .to(keys, { rotationX: 0, autoAlpha: 1, duration: 0.35, ease: 'back.out(2)', stagger: { each: 0.03, from: 'random' } });
    }

    ScrollTrigger.create({
      trigger: pad,
      start: 'top 90%',
      end: 'bottom 10%',
      onToggle: (self) => {
        if (timer) timer.kill();
        if (self.isActive) {
          shuffle();
          timer = gsap.delayedCall(2.6, function loop() { shuffle(); timer = gsap.delayedCall(2.6, loop); });
        }
      },
    });

    return () => timer && timer.kill();
  }

  // -------------------------
  // Recovery key: scrambles into a fresh example key when revealed or clicked
  // -------------------------
  function recoveryDemo(on) {
    const el = $('[data-ab-recovery]');
    if (!el) return;
    const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const newKey = () => randomString(CHARS, 16).match(/.{4}/g).join('-');

    // a flag instead of once: true (see the note on reveals): the trigger must not kill itself mid-refresh
    let shown = false;
    ScrollTrigger.create({
      trigger: el,
      start: 'top 85%',
      onEnter: () => {
        if (shown) return;
        shown = true;
        scrambleTo(el, newKey(), 1.4, CHARS);
      },
    });
    on(el.closest('[data-ab-spot]'), 'click', () => scrambleTo(el, newKey(), 0.9, CHARS));
  }

  // -------------------------
  // P2P transfer: packet travels between devices, code counts down
  // -------------------------
  function p2pDemo() {
    const packet = $('[data-ab-packet]');
    const countdown = $('[data-ab-countdown]');
    if (!packet) return;

    const travel = gsap.timeline({ repeat: -1, paused: true })
      .fromTo(packet, { left: '0%', autoAlpha: 0 }, { left: '100%', duration: 1.6, ease: 'power2.inOut' })
      .to(packet, { autoAlpha: 1, duration: 0.2 }, 0)
      .to(packet, { autoAlpha: 0, duration: 0.2 }, 1.4)
      .to({}, { duration: 0.5 });

    const secs = { v: 30 };
    const tick = gsap.to(secs, {
      v: 0, duration: 30, ease: 'none', repeat: -1, paused: true,
      onUpdate: () => { countdown.textContent = `00:${String(Math.ceil(secs.v)).padStart(2, '0')}`; },
    });

    ScrollTrigger.create({
      trigger: packet,
      start: 'top 95%',
      end: 'bottom 5%',
      onToggle: (self) => [travel, tick].forEach((t) => (self.isActive ? t.play() : t.pause())),
    });
  }

  // -------------------------
  // "Speaks ___": cycles through the 8 languages and highlights the matching chip
  // -------------------------
  function languageRotator() {
    const rotator = $('[data-ab-rotator]');
    if (!rotator) return;
    const words = $$('[data-ab-lang]', rotator);
    const chips = $$('[data-ab-lang-chip]');

    gsap.set(words, { yPercent: 100, autoAlpha: 0 });
    gsap.set(words[0], { yPercent: 0, autoAlpha: 1 });
    chips[0] && chips[0].classList.add('ab-active');

    const tl = gsap.timeline({ repeat: -1, paused: true });
    words.forEach((word, i) => {
      const next = words[(i + 1) % words.length];
      tl.to(word, { yPercent: -100, autoAlpha: 0, duration: 0.6, ease: 'expo.inOut' }, `+=1.4`)
        .fromTo(next, { yPercent: 100, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.6, ease: 'expo.inOut' }, '<')
        .add(() => chips.forEach((c, k) => c.classList.toggle('ab-active', k === (i + 1) % words.length)), '<');
    });

    ScrollTrigger.create({
      trigger: rotator.closest('section'),
      start: 'top 80%',
      end: 'bottom 20%',
      onToggle: (self) => (self.isActive ? tl.play() : tl.pause()),
    });
  }

  // wraps every word in a span so it can be animated on its own (keeps inner markup like .text-primary)
  function splitWords(el) {
    if (el.dataset.abSplit) return $$('.ab-word', el);
    el.dataset.abSplit = 'true';
    const words = [];
    const walk = (node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const span = document.createElement('span');
            span.className = 'ab-word';
            span.textContent = part;
            words.push(span);
            frag.appendChild(span);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === Node.ELEMENT_NODE) {
          walk(child);
        }
      });
    };
    walk(el);
    return words;
  }
})();
