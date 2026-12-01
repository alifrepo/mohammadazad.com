/*!
 * KogBee - product case study page interactions (product/kogbee/)
 * Loader, hero intro, scroll reveals, progress bar, section nav, tabs (modules, workflow, BYOK, local-first),
 * the swarm playground buttons, count-ups and the name typer. Uses gsap.js + ScrollTrigger (3.12.2) when present.
 * The particle swarm itself is the ES module product/kogbee/js/kogbee-swarm.js; the two talk through window events:
 *   kb:loader-done (here → swarm), kb:tab / kb:play / kb:burst (here → swarm), kb:section / kb:swarm (swarm → here).
 *
 * © 2026 Mohammad Azad
 */
(function () {
  'use strict';

  const root = document.documentElement;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';

  // -------------------------
  // Loader: shown for at least 1.5 s (as on the other product pages), and until the particle scenes are built,
  // capped at 8 s so a slow GPU never keeps the page covered
  // -------------------------
  const LOADER_MIN = 1500, LOADER_MAX = 8000, start = Date.now();
  let loaderGone = !document.getElementById('fui-global-loader');
  let swarmSettled = false, pageLoaded = document.readyState === 'complete';

  function hideLoader() {
    if (loaderGone) return;
    loaderGone = true;
    const loader = document.getElementById('fui-global-loader');
    if (loader) {
      loader.setAttribute('aria-busy', 'false');
      loader.classList.add('fui-loaded');
      loader.addEventListener('transitionend', (e) => { if (e.propertyName === 'visibility') loader.remove(); });
    }
    root.classList.remove('ab-preload');
    heroIntro();
    window.dispatchEvent(new Event('kb:loader-done'));
    window.dispatchEvent(new Event('kb:loaded'));   // section-fx.js shows its tiles after this
  }
  const tryHide = () => { if (pageLoaded && swarmSettled) setTimeout(hideLoader, Math.max(0, LOADER_MIN - (Date.now() - start))); };
  window.addEventListener('load', () => { pageLoaded = true; tryHide(); });
  window.addEventListener('kb:swarm', (e) => {
    swarmSettled = true;
    const n = e.detail && e.detail.total;
    $$('[data-kb-total]').forEach((el) => { el.textContent = n ? Math.round(n).toLocaleString('en-US') : 'off'; });
    tryHide();
  });
  setTimeout(() => { swarmSettled = true; tryHide(); }, 4500);  // the swarm is a bonus: never wait on it for long
  setTimeout(hideLoader, LOADER_MAX);

  // -------------------------
  // Hero intro + scroll reveals
  // -------------------------
  function heroIntro() {
    if (!hasGsap || reduced) return;
    gsap.from('[data-ab-line]', { yPercent: 110, duration: 1, ease: 'power4.out', stagger: 0.12 });
    gsap.from('[data-ab-hero]', { y: 24, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, delay: 0.25 });
  }

  if (hasGsap && !reduced) {
    gsap.registerPlugin(ScrollTrigger);
    root.classList.add('ab-gsap');
    $$('[data-ab-reveal]').forEach((el) => {
      gsap.to(el, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    });
    $$('[data-ab-stagger]').forEach((box) => {
      gsap.from(box.children, { opacity: 0, y: 28, duration: 0.8, ease: 'power3.out', stagger: 0.08, scrollTrigger: { trigger: box, start: 'top 85%', once: true } });
    });
  }

  // -------------------------
  // Scroll progress + section nav (header pills and the phone tab bar)
  // -------------------------
  const bar = $('[data-ab-progress]');
  const navLinks = $$('[data-ab-nav]');
  const navTargets = Array.from(new Set(navLinks.map((a) => a.getAttribute('href')))).map((h) => $(h)).filter(Boolean);
  function onScroll() {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    if (bar) bar.style.transform = `scaleX(${Math.min(1, window.scrollY / max)})`;
    const mid = window.innerHeight * 0.4;
    let current = null;
    navTargets.forEach((sec) => { if (sec.getBoundingClientRect().top <= mid) current = sec; });
    navLinks.forEach((a) => {
      const on = current && a.getAttribute('href') === '#' + current.id;
      a.classList.toggle('active', !!on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  // -------------------------
  // Tabs. <div data-kb-tabs [data-kb-auto="7"] [data-kb-scene-tabs]> with role="tab" buttons and role="tabpanel"s.
  // data-kb-auto: auto-advance every N seconds (pauses on hover, focus and off screen; stops after a click).
  // data-kb-scene-tabs: the chosen tab also picks the particle scene of the section (kb:tab).
  // -------------------------
  $$('[data-kb-tabs]').forEach((box) => {
    const tabs = $$('[role="tab"]', box);
    const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));
    const seconds = Number(box.dataset.kbAuto) || 0;
    const scenes = box.hasAttribute('data-kb-scene-tabs');
    const section = box.closest('[data-kb-scenes]');
    let index = Math.max(0, tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true'));
    let timer = null, tween = null, paused = false, stopped = false, onScreen = false;

    function select(i, focus) {
      index = (i + tabs.length) % tabs.length;
      tabs.forEach((t, k) => {
        const on = k === index;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        t.classList.toggle('active', on);
        if (panels[k]) panels[k].setAttribute('aria-hidden', String(!on));
        const p = $('[data-kb-progress]', t);
        if (p) p.style.transform = 'scaleX(0)';
      });
      if (focus) tabs[index].focus();
      // a sideways tab row (phones): bring the chosen tab into view without moving the page
      const list = tabs[index].parentElement;
      if (list && list.scrollWidth > list.clientWidth + 2) list.scrollTo({ left: list.scrollLeft + tabs[index].getBoundingClientRect().left - list.getBoundingClientRect().left - 8, behavior: reduced ? 'auto' : 'smooth' });
      if (box.dataset.kbColor !== undefined) box.style.setProperty('--mc', tabs[index].style.getPropertyValue('--mc') || '');
      if (scenes && section) window.dispatchEvent(new CustomEvent('kb:tab', { detail: { section, index } }));
      run();
    }
    function run() {
      clearTimeout(timer); if (tween) tween.kill?.();
      if (!seconds || stopped || paused || !onScreen || reduced) return;
      const p = $('[data-kb-progress]', tabs[index]);
      if (p && hasGsap) tween = gsap.fromTo(p, { scaleX: 0 }, { scaleX: 1, duration: seconds, ease: 'none' });
      timer = setTimeout(() => select(index + 1), seconds * 1000);
    }
    tabs.forEach((t, k) => {
      t.addEventListener('click', () => { stopped = true; select(k); });
      t.addEventListener('keydown', (e) => {
        const horizontal = box.dataset.kbOrient !== 'vertical';
        const next = horizontal ? 'ArrowRight' : 'ArrowDown', prev = horizontal ? 'ArrowLeft' : 'ArrowUp';
        if (e.key === next || e.key === prev || e.key === 'Home' || e.key === 'End') {
          e.preventDefault(); stopped = true;
          select(e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : index + (e.key === next ? 1 : -1), true);
        }
      });
    });
    box.addEventListener('pointerenter', () => { paused = true; run(); });
    box.addEventListener('pointerleave', () => { paused = false; run(); });
    box.addEventListener('focusin', () => { paused = true; run(); });
    box.addEventListener('focusout', () => { paused = false; run(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((en) => { onScreen = en[0].isIntersecting; run(); }, { threshold: 0.35 }).observe(box);
    }
    select(index);
  });

  // links that open a module in the explorer: <a href="#modules" data-kb-open-module="3">
  $$('[data-kb-open-module]').forEach((a) => a.addEventListener('click', () => {
    const tab = $$('#modules [role="tab"]')[Number(a.dataset.kbOpenModule)];
    if (tab) setTimeout(() => tab.click(), 350);
  }));

  // -------------------------
  // Swarm playground: buttons morph the particles to a scene; the burst button scatters them
  // -------------------------
  const playBtns = $$('[data-kb-play]');
  const playName = $('[data-kb-play-name]');
  playBtns.forEach((b) => b.addEventListener('click', () => {
    playBtns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    if (playName) playName.textContent = b.querySelector('b')?.textContent || '';
    window.dispatchEvent(new CustomEvent('kb:play', { detail: { scene: Number(b.dataset.kbPlay), theme: b.dataset.kbTheme } }));
  }));
  $$('[data-kb-burst]').forEach((b) => b.addEventListener('click', () => window.dispatchEvent(new Event('kb:burst'))));

  // -------------------------
  // Hero marquee: the highlights scroll sideways (GSAP; slows down on hover)
  // -------------------------
  $$('[data-kb-marquee]').forEach((track) => {
    if (!hasGsap || reduced) return;
    const loop = gsap.to(track, { xPercent: -50, duration: 38, ease: 'none', repeat: -1 });
    track.addEventListener('pointerenter', () => gsap.to(loop, { timeScale: 0.25, duration: 0.6 }));
    track.addEventListener('pointerleave', () => gsap.to(loop, { timeScale: 1, duration: 0.6 }));
  });

  // -------------------------
  // The hive and the section tiles link to a module (#m-chat … #m-compress): open it in the explorer
  // -------------------------
  const MOD_KEYS = ['chat', 'project', 'design', 'slides', 'image', 'video', 'compress'];
  function openFromHash() {
    const m = /^#m-(\w+)/.exec(location.hash);
    if (!m) return;
    const i = MOD_KEYS.indexOf(m[1]), tab = $$('#modules [role="tab"]')[i];
    $('#modules')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    if (tab) setTimeout(() => tab.click(), 350);
    history.replaceState(null, '', '#modules');
  }
  window.addEventListener('hashchange', openFromHash);
  openFromHash();

  // -------------------------
  // Scanner cursor (as on the Vault Zero page): a reticle sits on the pointer and locks onto links and buttons,
  // with a label from data-ab-cursor; a faint grid lens follows the pointer. Mouse only, motion allowed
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
  if (hasGsap && !reduced && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    cursorHud((el, ev, fn, opt) => el.addEventListener(ev, fn, opt));
  }

  // -------------------------
  // Count-ups (fire once when on screen)
  // -------------------------
  const countEls = $$('[data-ab-countup]');
  if (countEls.length && 'IntersectionObserver' in window && !reduced) {
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (!en.isIntersecting) return;
      io.unobserve(en.target);
      const el = en.target, to = Number(el.dataset.abCountup), t0 = performance.now(), dur = 1400;
      const step = (now) => {
        const k = Math.min(1, (now - t0) / dur), v = to * (1 - Math.pow(1 - k, 3));
        el.textContent = Math.round(v).toLocaleString('en-US');
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }), { threshold: 0.6 });
    countEls.forEach((el) => io.observe(el));
  }

  // -------------------------
  // Spotlight cards follow the pointer
  // -------------------------
  $$('[data-ab-spot]').forEach((el) => el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--ab-x', `${e.clientX - r.left}px`);
    el.style.setProperty('--ab-y', `${e.clientY - r.top}px`);
  }));

  // -------------------------
  // Name typer (footer and maker line): types each name in and out
  // -------------------------
  $$('[data-ab-typer]').forEach((box) => {
    const words = box.dataset.abTyper.split('|'), out = $('[data-ab-typer-text]', box);
    if (!out || reduced || words.length < 2) return;
    let w = 0, c = words[0].length, dir = -1;
    const tick = () => {
      c += dir;
      out.textContent = words[w].slice(0, Math.max(0, c));
      let wait = dir > 0 ? 70 : 40;
      if (dir > 0 && c >= words[w].length) { dir = -1; wait = 2200; }
      else if (dir < 0 && c <= 0) { dir = 1; w = (w + 1) % words.length; wait = 300; }
      setTimeout(tick, wait);
    };
    setTimeout(tick, 2400);
  });
})();
