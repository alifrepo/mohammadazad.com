/*!
 * Portfolio case studies - shared script for both formats (web and mobile)
 * Pages: portfolio/<project>/index.html, styles: portfolioWeb.css / portfolioMobile.css
 * Requires gsap.js + ScrollTrigger (3.12.2). Without them the page still reads top to bottom:
 * the screens stack, and the lightbox, design notes, filmstrip, role jumps and shape lab keep working
 *
 * © 2026 Mohammad Azad
 */
(function () {
  'use strict';

  const root = document.documentElement;
  const unhideIntro = () => root.classList.remove('pf-preload');

  // -------------------------
  // Page loader (same as index.html / main.js, on pages that have #fui-global-loader): shown for at least 1.5s,
  // capped at 4s. The hero intro waits for it, so it plays as the loader fades out
  // -------------------------
  const LOADER_MIN_TIME = 1500;
  const LOADER_MAX_TIME = 4000;
  const loaderStart = Date.now();
  const loaderQueue = [];
  let loaderGone = !document.getElementById('fui-global-loader');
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

  if (!loaderGone) {
    const onPageLoad = () => setTimeout(hideLoader, Math.max(0, LOADER_MIN_TIME - (Date.now() - loaderStart)));
    if (document.readyState === 'complete') onPageLoad();
    else window.addEventListener('load', onPageLoad);
    setTimeout(hideLoader, LOADER_MAX_TIME); // a slow image never keeps the page covered
  }

  // -------------------------
  // Helpers
  // -------------------------
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const pad = (n, len = 2) => String(n).padStart(len, '0');

  const hasGsap = typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';
  const motionOK = () => window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
  const scrollToY = (y) => window.scrollTo({ top: Math.ceil(y), behavior: motionOK() ? 'smooth' : 'auto' });

  const header = $('[data-pf-header]');
  const headerH = () => (header ? header.offsetHeight : 0);

  // the pinned stage fills the screen under the sticky header. The header can grow once fonts load,
  // so watch its height and re-measure the scroll triggers when it changes
  let lastHeaderH = headerH();
  const syncHeader = () => root.style.setProperty('--pf-header-h', headerH() + 'px');
  syncHeader();
  if (header && 'ResizeObserver' in window) {
    new ResizeObserver(() => {
      if (headerH() === lastHeaderH) return;
      lastHeaderH = headerH();
      syncHeader();
      if (hasGsap) ScrollTrigger.refresh();
    }).observe(header);
  } else {
    window.addEventListener('resize', syncHeader);
  }

  // -------------------------
  // Cards: a pool of light follows the pointer
  // -------------------------
  $$('[data-pf-glow]').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--pf-gx', e.clientX - r.left + 'px');
      card.style.setProperty('--pf-gy', e.clientY - r.top + 'px');
    });
  });

  // -------------------------
  // Design notes on the screens: the note opens away from the nearest edge; a tap pins it open
  // -------------------------
  const spots = $$('.pf-spot');
  const closeSpots = (except) => spots.forEach((s) => s !== except && s.classList.remove('is-open'));

  spots.forEach((spot) => {
    if (parseFloat(spot.style.getPropertyValue('--x')) > 55) spot.classList.add('is-left');
    spot.addEventListener('click', (e) => {
      e.stopPropagation(); // a note is not a request to zoom
      closeSpots(spot);
      spot.classList.toggle('is-open');
    });
  });
  document.addEventListener('click', () => closeSpots());
  document.addEventListener('keydown', (e) => e.key === 'Escape' && closeSpots());

  // -------------------------
  // Tour data: one entry per screen, read from the captions and screens (used by the lightbox and filmstrip)
  // -------------------------
  const tour = $('[data-pf-tour]');
  const tourShots = tour ? $$('[data-pf-shot]', tour) : [];
  const tourCaps = tour ? $$('[data-pf-cap]', tour) : [];

  // the image that stands for a screen: a pop-up's own image, not its backdrop
  const shotImg = (shot) => (shot.matches('img') ? shot : $('.pf-shot-pop img', shot) || $('.pf-shot-img', shot) || $('img', shot));

  const gallery = tourShots.map((shot, i) => {
    const img = shotImg(shot);
    const cap = tourCaps[i];
    return {
      src: img ? img.getAttribute('src') : '',
      light: img ? img.dataset.pfLight || '' : '', // the light design, for projects made in both themes
      alt: img ? img.alt : '',
      w: img ? +img.getAttribute('width') || 0 : 0, // the screen's size, so lazy thumbnails reserve their space
      h: img ? +img.getAttribute('height') || 0 : 0,
      title: cap ? ($('h3', cap) || cap).textContent.trim() : '',
      role: cap ? cap.dataset.pfRole : '',
    };
  });

  // -------------------------
  // Lightbox gallery: every screen full size, with previous / next (arrow keys too)
  // -------------------------
  let lightbox = null;
  let lbIndex = 0;
  let lbItems = [];
  let lightScreens = false; // screens shown in their light design (see the theme switch below)
  const lbPhone = !!$('.pf-phone'); // phone projects show the full-size screen in the same phone frame

  function showLightboxItem(i, dir = 0) {
    lbIndex = (i + lbItems.length) % lbItems.length;
    const item = lbItems[lbIndex];
    const img = $('img', lightbox);
    img.src = (lightScreens && item.light) || item.src;
    img.alt = item.alt || '';
    const screen = $('.pf-lb-screen', lightbox);
    if (screen) screen.scrollTop = 0;
    // the new screen (in its phone, on phone projects) slides in from the side it came from
    const mover = $('.pf-lb-phone', lightbox) || img;
    if (dir && motionOK() && mover.animate) {
      mover.animate([{ opacity: 0, transform: 'translateX(' + dir * 48 + 'px)' }, { opacity: 1, transform: 'none' }], {
        duration: 420,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
      });
    }
    // a page much taller than the window (a long web page) opens at full width and scrolls, so it can be read
    const body = $('.pf-lightbox-body', lightbox);
    const fit = () => {
      if (lbPhone || !img.naturalWidth) return;
      const room = (window.innerHeight - 168) / Math.max(1, window.innerWidth - 168);
      lightbox.classList.toggle('is-long', img.naturalHeight / img.naturalWidth > room * 1.6);
    };
    lightbox.classList.remove('is-long');
    body.scrollTop = 0;
    if (img.complete) fit();
    else img.addEventListener('load', fit, { once: true });
    $('[data-pf-lb-title]', lightbox).textContent = item.title || '';
    $('[data-pf-lb-count]', lightbox).textContent = lbItems.length > 1 ? pad(lbIndex + 1) + ' / ' + pad(lbItems.length) : '';
    $$('[data-pf-lb="prev"], [data-pf-lb="next"]', lightbox).forEach((b) => (b.hidden = lbItems.length < 2));
    $('.pf-lightbox-body', lightbox).scrollLeft = 0;
  }

  function openLightbox(items, start) {
    if (!lightbox) {
      const btn = (name, icon, label) =>
        '<button type="button" class="pf-lightbox-btn al-corner al-border al-corner-all-8 al-border-1 al-border-white-10" data-pf-lb="' +
        name + '" aria-label="' + label + '"><i class="bi ' + icon + '"></i></button>';
      lightbox = document.createElement('dialog');
      lightbox.className = 'pf-lightbox';
      lightbox.setAttribute('aria-label', 'Screens, full size');
      lightbox.innerHTML =
        btn('close', 'bi-x-lg', 'Close') + btn('prev', 'bi-arrow-left', 'Previous screen') + btn('next', 'bi-arrow-right', 'Next screen') +
        '<div class="pf-lightbox-body">' +
        (lbPhone
          ? '<div class="pf-phone pf-lb-phone"><div class="pf-phone-body"><span class="pf-phone-island"></span><div class="pf-screen pf-lb-screen"><img alt=""></div></div></div>'
          : '<img alt="">') +
        '</div>' +
        '<div class="pf-lightbox-caption"><span data-pf-lb-count></span><b data-pf-lb-title></b></div>';
      document.body.appendChild(lightbox);
      const step = (dir) => lbItems.length > 1 && showLightboxItem(lbIndex + dir, dir);
      $('[data-pf-lb="close"]', lightbox).addEventListener('click', () => lightbox.close());
      $('[data-pf-lb="prev"]', lightbox).addEventListener('click', () => step(-1));
      $('[data-pf-lb="next"]', lightbox).addEventListener('click', () => step(1));
      lightbox.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') step(-1);
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') step(1);
      });

      // the wheel turns the screens (one per gesture) and never scrolls the page behind
      let wheelLock = 0;
      let wheelSum = 0;
      lightbox.addEventListener(
        'wheel',
        (e) => {
          // a long screen scrolls inside its phone first
          const sc = (e.target.closest && e.target.closest('.pf-lb-screen')) || (lightbox.classList.contains('is-long') && $('.pf-lightbox-body', lightbox));
          if (sc && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
            const room = e.deltaY > 0 ? sc.scrollHeight - sc.clientHeight - sc.scrollTop : sc.scrollTop;
            if (room > 1) return;
          }
          e.preventDefault();
          const now = performance.now();
          if (now < wheelLock) return;
          wheelSum += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
          if (Math.abs(wheelSum) < 40) return;
          step(wheelSum > 0 ? 1 : -1);
          wheelSum = 0;
          wheelLock = now + 550;
        },
        { passive: false }
      );

      // phones: a vertical swipe turns the screens (sideways is for panning the wide image)
      let touchY = null;
      lightbox.addEventListener('touchstart', (e) => {
        const sc = e.target.closest && e.target.closest('.pf-lb-screen');
        touchY = sc && sc.scrollHeight > sc.clientHeight + 1 ? null : e.touches[0].clientY; // a long screen scrolls instead
      }, { passive: true });
      lightbox.addEventListener('touchend', (e) => {
        if (touchY === null) return;
        const dy = e.changedTouches[0].clientY - touchY;
        touchY = null;
        if (Math.abs(dy) > 60) step(dy < 0 ? 1 : -1);
      });
      // a click outside the image (or its phone) closes it too
      $('.pf-lightbox-body', lightbox).addEventListener('click', (e) => {
        if (!e.target.closest('img, .pf-lb-phone')) lightbox.close();
      });
    }
    lbItems = items;
    showLightboxItem(start);
    lightbox.showModal();
  }

  // pinned tour: the screen showing now; stacked or hero: the one clicked. Opens inside the tour's gallery when it can
  function zoomFrom(screen, target) {
    const shots = $$('[data-pf-shot]', screen);
    const pinned = !!screen.closest('.pf-tour-ready');
    const shot = (pinned ? shots.find((s) => s.classList.contains('is-active')) : target && target.closest('[data-pf-shot]')) || shots[0];
    const img = shot && shotImg(shot);
    if (!img) return;
    const src = img.getAttribute('src');
    const i = gallery.findIndex((g) => g.src === src || g.light === src);
    if (i >= 0) openLightbox(gallery, i);
    else openLightbox([{ src, alt: img.alt, title: '' }], 0);
  }

  $$('[data-pf-zoom]').forEach((screen) => {
    screen.addEventListener('click', (e) => {
      // notes and controls inside the zoom area do their own thing
      if (!e.target.closest('.pf-spot, button, a, input, label')) zoomFrom(screen, e.target);
    });
    const btn = $('[data-pf-zoom-btn]', screen);
    if (btn) {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        zoomFrom(screen);
      });
    }
  });

  // -------------------------
  // Tour chapters and filmstrip (built here so each project only writes its captions and screens)
  // -------------------------
  let tourJump = null; // set while the tour is pinned: (index) => scroll there
  const tabs = tour ? $$('[data-pf-jump]', tour) : [];
  const roleOf = (i) => (tourCaps[i] ? tourCaps[i].dataset.pfRole : '');

  // one tick per screen in each chapter
  tabs.forEach((tab) => {
    const ticks = $('[data-pf-ticks]', tab);
    if (!ticks) return;
    ticks.innerHTML = gallery
      .map((g, i) => (g.role === tab.dataset.pfJump ? '<i data-pf-tick="' + i + '"></i>' : ''))
      .join('');
  });

  const strip = tour && $('[data-pf-strip]', tour);
  const thumbs = [];
  if (strip && gallery.length > 1) {
    gallery.forEach((g, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pf-thumb al-corner al-border al-corner-all-6 al-border-1 pf-role-' + g.role;
      b.setAttribute('aria-label', 'Screen ' + (i + 1) + ': ' + g.title);
      const size = g.w && g.h ? ' width="' + g.w + '" height="' + g.h + '" style="aspect-ratio: ' + g.w + ' / ' + g.h + ';"' : '';
      b.innerHTML = '<img src="' + g.src + '" alt="" loading="' + (size ? 'lazy' : 'eager') + '"' + size + '>';
      b.addEventListener('click', () => goToScreen(i));
      strip.appendChild(b);
      thumbs.push(b);
    });
  }

  function goToScreen(i) {
    if (tourJump) return tourJump(i);
    const shot = tourShots[i];
    if (shot) scrollToY(shot.getBoundingClientRect().top + window.scrollY - headerH() - 24);
  }

  // the tour's tabs and any other "see screens" button go to that role's first screen
  $$('[data-pf-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const i = tourCaps.findIndex((c) => c.dataset.pfRole === btn.dataset.pfJump);
      if (i >= 0) goToScreen(i);
    });
  });

  // -------------------------
  // Shape lab: resize the live CSS shape and x-ray how it's built
  // -------------------------
  const labs = $$('[data-pf-lab]').map((lab) => {
    const range = $('[data-pf-lab-range]', lab);
    const out = $('[data-pf-lab-out]', lab);
    const stage = $('[data-pf-lab-stage]', lab);
    const shape = stage && stage.firstElementChild;
    const xray = $('[data-pf-lab-xray]', lab);
    if (!range || !shape) return null;

    const apply = (value) => {
      stage.style.setProperty('--pf-lab-w', value + '%');
      if (out) out.textContent = Math.round(shape.offsetWidth) + 'px';
    };
    range.addEventListener('input', () => apply(range.value));
    window.addEventListener('resize', () => apply(range.value));
    apply(range.value);

    if (xray) xray.addEventListener('change', () => lab.classList.toggle('is-xray', xray.checked));

    return { stage, range, apply };
  }).filter(Boolean);

  // -------------------------
  // Screen theme (projects designed in dark and light): every img[data-pf-light] swaps to its light design.
  // The switch waits for the new images, then wipes them in from the button (View Transitions where supported)
  // -------------------------
  const themeImgs = $$('img[data-pf-light]');
  const themeBtns = $$('[data-pf-theme-set]');
  themeImgs.forEach((img) => (img.dataset.pfDark = img.getAttribute('src')));
  const preload = (src) =>
    new Promise((done) => {
      const img = new Image();
      img.onload = img.onerror = done;
      img.src = src;
    });

  async function setTheme(light, from) {
    if (light === lightScreens) return;
    lightScreens = light;
    document.body.classList.toggle('pf-screens-light', light);
    themeBtns.forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.pfThemeSet === 'light') === light)));
    const key = light ? 'pfLight' : 'pfDark';
    await Promise.all(themeImgs.map((img) => preload(img.dataset[key])));
    if (lightScreens !== light) return; // switched back while loading
    const swap = () => themeImgs.forEach((img) => (img.src = img.dataset[key]));
    if (from && document.startViewTransition && motionOK()) {
      const r = from.getBoundingClientRect();
      root.style.setProperty('--pf-vt-x', Math.round(r.left + r.width / 2) + 'px');
      root.style.setProperty('--pf-vt-y', Math.round(r.top + r.height / 2) + 'px');
      document.startViewTransition(swap);
    } else swap();
  }
  themeBtns.forEach((b) => b.addEventListener('click', () => setTheme(b.dataset.pfThemeSet === 'light', b)));

  // -------------------------
  // Theme compare: drag across the phone to wipe between the dark and light designs (the hidden range keeps
  // it usable from the keyboard); the picks (the screen strip) choose which screen is compared
  // -------------------------
  const compares = $$('[data-pf-compare]').map((cmp) => {
    const scope = cmp.closest('section') || document;
    const screen = $('.pf-screen', cmp);
    const range = $('[data-pf-compare-range]', cmp);
    const dark = $('[data-pf-compare-dark]', cmp);
    const light = $('[data-pf-compare-light]', cmp);
    const inspector = initInspector(scope, cmp, dark, light);
    const set = (v) => {
      const pos = Math.max(0, Math.min(100, v));
      cmp.style.setProperty('--pf-pos', pos + '%');
      if (range) range.value = pos;
    };
    const fromPointer = (e) => {
      const r = screen.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100];
    };
    let dragging = false;
    screen.addEventListener('pointerdown', (e) => {
      dragging = true;
      screen.setPointerCapture(e.pointerId);
      const [x, y] = fromPointer(e);
      set(x);
      if (inspector) inspector.point(x, y);
    });
    // a mouse inspects wherever it points; a finger inspects where it drags
    screen.addEventListener('pointermove', (e) => {
      const [x, y] = fromPointer(e);
      if (dragging) set(x);
      if (inspector && (dragging || e.pointerType === 'mouse')) inspector.point(x, y);
    });
    screen.addEventListener('pointerup', () => (dragging = false));
    screen.addEventListener('pointercancel', () => (dragging = false));
    screen.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && cmp.classList.add('is-pointing'));
    screen.addEventListener('pointerleave', () => {
      cmp.classList.remove('is-pointing');
      if (inspector) inspector.release();
    });
    if (range) range.addEventListener('input', () => set(Number(range.value)));

    // a new screen wipes in from the right, back to where the handle was
    const reveal = () => {
      if (!motionOK()) return;
      const to = range ? Number(range.value) : 50;
      const t0 = performance.now();
      const tick = (now) => {
        const k = Math.min(1, (now - t0) / 750);
        set(100 - (100 - to) * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    const picks = $$('[data-pf-compare-pick]', scope);
    picks.forEach((pick) => {
      pick.addEventListener('click', () => {
        if (pick.getAttribute('aria-pressed') === 'true') return;
        picks.forEach((p) => p.setAttribute('aria-pressed', String(p === pick)));
        dark.src = pick.dataset.pfDarkSrc;
        light.src = pick.dataset.pfLightSrc;
        dark.alt = pick.dataset.pfAlt + ', dark theme';
        light.alt = pick.dataset.pfAlt + ', light theme';
        if (inspector) inspector.load(pick);
        reveal();
      });
    });

    set(range ? Number(range.value) : 50);
    if (inspector) inspector.load(picks.find((p) => p.getAttribute('aria-pressed') === 'true') || picks[0]);
    return { cmp, screen, set };
  });

  // -------------------------
  // Theme inspector (data-pf-inspect, next to a compare): two loupes magnify the same spot on the dark and the
  // light design and read its colour from each, then say whether it's the same, tuned (same hue, new tone) or
  // flipped (dark to light). It tours the screen's colour roles on its own (data-pf-spots on the pick: "x,y;..."
  // in % of the screen, one per [data-pf-token]) and follows the pointer on the phone
  // -------------------------
  function initInspector(scope, cmp, dark, light) {
    const box = $('[data-pf-inspect]', scope);
    if (!box || !dark || !light) return null;
    const views = { dark: $('[data-pf-loupe="dark"]', box), light: $('[data-pf-loupe="light"]', box) };
    const hexes = { dark: $('[data-pf-hex="dark"]', box), light: $('[data-pf-hex="light"]', box) };
    const chips = { dark: $('[data-pf-chip="dark"]', box), light: $('[data-pf-chip="light"]', box) };
    const xy = $('[data-pf-inspect-xy]', box);
    const verdict = $('[data-pf-verdict]', box);
    const verdictText = $('[data-pf-verdict-text]', box);
    const tokens = $$('[data-pf-token]', box);
    const ZOOM = 1.6; // loupe pixels per pixel of the design
    const TOUR_MS = 2800;
    const LABEL = { same: 'Same', tuned: 'Tuned', flipped: 'Flipped' };
    const SIGN = { same: '= ', tuned: '≈ ', flipped: '⇄ ' };
    const reads = { dark: null, light: null };
    const cur = { x: 50, y: 50 };
    const goal = { x: 50, y: 50 };
    let spots = [];
    let ease = 0.12;
    let raf = 0;
    let index = 0;
    let holdUntil = 0;
    let timer = 0;
    let visible = false;
    box.style.setProperty('--pf-tour-ms', TOUR_MS + 'ms');

    // the design drawn once into a canvas, to read colours from (null if the browser won't allow it)
    const reader = (img) => {
      try {
        const c = document.createElement('canvas');
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0);
        ctx.getImageData(0, 0, 1, 1);
        return ctx;
      } catch (err) {
        return null;
      }
    };
    const pixel = (ctx, x, y) => {
      if (!ctx) return null;
      const { width, height } = ctx.canvas;
      const px = Math.max(0, Math.min(width - 1, Math.round((x / 100) * width)));
      const py = Math.max(0, Math.min(height - 1, Math.round((y / 100) * height)));
      return Array.from(ctx.getImageData(px, py, 1, 1).data.slice(0, 3));
    };
    const hex = (c) => '#' + c.map((v) => pad(v.toString(16))).join('').toUpperCase();
    const judge = (a, b) => {
      if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 36) return 'same';
      const lightness = (c) => (Math.max(...c) + Math.min(...c)) / 510;
      return Math.abs(lightness(a) - lightness(b)) > 0.42 ? 'flipped' : 'tuned';
    };

    function render() {
      cmp.style.setProperty('--pf-ix', cur.x.toFixed(2) + '%');
      cmp.style.setProperty('--pf-iy', cur.y.toFixed(2) + '%');
      const w = dark.naturalWidth || 440;
      const h = dark.naturalHeight || 956;
      const px = (cur.x / 100) * w;
      const py = (cur.y / 100) * h;
      if (xy) xy.textContent = 'x ' + Math.round(px) + ' · y ' + Math.round(py);
      ['dark', 'light'].forEach((k) => {
        const v = views[k];
        if (!v) return;
        const half = v.offsetWidth / 2;
        v.style.backgroundSize = w * ZOOM + 'px ' + h * ZOOM + 'px';
        v.style.backgroundPosition = (half - px * ZOOM).toFixed(1) + 'px ' + (v.offsetHeight / 2 - py * ZOOM).toFixed(1) + 'px';
      });
      const d = pixel(reads.dark, cur.x, cur.y);
      const l = pixel(reads.light, cur.x, cur.y);
      if (!d || !l) return;
      [['dark', d], ['light', l]].forEach(([k, c]) => {
        if (hexes[k]) hexes[k].textContent = hex(c);
        if (chips[k]) chips[k].style.background = hex(c);
      });
      const v = judge(d, l);
      if (verdict) verdict.dataset.pfVerdict = v;
      if (verdictText) verdictText.textContent = SIGN[v] + LABEL[v];
    }

    // glide to the goal (the loupes pan with it), or jump there without motion
    function step() {
      cur.x += (goal.x - cur.x) * ease;
      cur.y += (goal.y - cur.y) * ease;
      const done = Math.abs(goal.x - cur.x) + Math.abs(goal.y - cur.y) < 0.05;
      if (done) Object.assign(cur, goal);
      render();
      raf = done ? 0 : requestAnimationFrame(step);
    }
    function moveTo(x, y) {
      goal.x = Math.max(0, Math.min(100, x));
      goal.y = Math.max(0, Math.min(100, y));
      if (!motionOK()) {
        Object.assign(cur, goal);
        render();
      } else if (!raf) raf = requestAnimationFrame(step);
    }

    function showToken(i, timed) {
      if (!spots[i]) return;
      index = i;
      tokens.forEach((t, n) => {
        t.classList.toggle('is-active', n === i);
        t.classList.remove('is-timing');
      });
      if (timed) {
        void tokens[i].offsetWidth; // restart the bar
        tokens[i].classList.add('is-timing');
      }
      ease = 0.1;
      moveTo(spots[i][0], spots[i][1]);
    }

    // the tour moves on every few seconds while in view; a hand on the phone or a role holds it a while
    function tour() {
      clearTimeout(timer);
      if (!visible || !motionOK() || !spots.length) return;
      timer = setTimeout(() => {
        if (performance.now() >= holdUntil) showToken((index + 1) % Math.min(tokens.length, spots.length), true);
        tour();
      }, performance.now() < holdUntil ? holdUntil - performance.now() : TOUR_MS);
    }
    function hold(ms) {
      holdUntil = performance.now() + ms;
      tokens.forEach((t) => t.classList.remove('is-timing'));
      tour();
    }

    tokens.forEach((t, i) => {
      const pick = () => {
        hold(5000);
        showToken(i);
      };
      t.addEventListener('click', pick);
      t.addEventListener('mouseenter', pick);
      t.addEventListener('focus', pick);
    });

    // a new screen: wait for both designs, then read the colour of every role for its swatch and verdict
    function load(pick) {
      if (!pick) return;
      spots = (pick.dataset.pfSpots || '').split(';').filter(Boolean).map((s) => s.split(',').map(Number));
      const ready = () => {
        if (!dark.complete || !light.complete || !dark.naturalWidth || !light.naturalWidth) return;
        reads.dark = reader(dark);
        reads.light = reader(light);
        views.dark.style.backgroundImage = 'url("' + (dark.currentSrc || dark.src) + '")';
        views.light.style.backgroundImage = 'url("' + (light.currentSrc || light.src) + '")';
        tokens.forEach((t, i) => {
          const d = spots[i] && pixel(reads.dark, spots[i][0], spots[i][1]);
          const l = spots[i] && pixel(reads.light, spots[i][0], spots[i][1]);
          if (!d || !l) return;
          t.style.setProperty('--d', hex(d));
          t.style.setProperty('--l', hex(l));
          const small = $('small', t);
          if (small) small.textContent = LABEL[judge(d, l)];
        });
        showToken(Math.min(index, spots.length - 1), visible && motionOK());
        render();
      };
      [dark, light].forEach((img) => {
        if (!img.complete || !img.naturalWidth) img.addEventListener('load', ready, { once: true });
      });
      ready();
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) tour();
        else clearTimeout(timer);
      }).observe(box.closest('.pf-duo') || box);
    }
    window.addEventListener('resize', render);

    return {
      load,
      point(x, y) {
        hold(3000);
        tokens.forEach((t) => t.classList.remove('is-active'));
        ease = 0.35;
        moveTo(x, y);
      },
      release() {
        hold(2200);
      },
    };
  }

  // a section that plays on its own while in view: moves on every `ms`, held for a while by a hand on it
  function autoplay(el, ms, next) {
    let timer = 0;
    let holdUntil = 0;
    let visible = false;
    const run = () => {
      clearTimeout(timer);
      if (!visible || !motionOK()) return;
      const wait = Math.max(ms, holdUntil - performance.now());
      timer = setTimeout(() => {
        if (performance.now() >= holdUntil) next();
        run();
      }, wait);
    };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) run();
        else clearTimeout(timer);
      }, { threshold: 0.35 }).observe(el);
    }
    return {
      hold(t) {
        holdUntil = performance.now() + t;
        run();
      },
      get playing() {
        return visible && motionOK() && performance.now() >= holdUntil;
      },
    };
  }

  // -------------------------
  // Lifecycle (data-pf-life): the steps sit on two lanes (--x / --y in % of the track); a path runs through them
  // and a token walks it. The path fills up to the step on show, and a step that can send work back
  // (data-pf-back: the index of the step it returns to) draws its return. It plays through the steps while in
  // view; a tap on a step holds it there
  // -------------------------
  $$('[data-pf-life]').forEach((life) => {
    const svgNS = 'http://www.w3.org/2000/svg';
    const steps = $$('[data-pf-life-step]', life);
    const scroller = $('[data-pf-life-scroll]', life);
    const base = $('[data-pf-life-base]', life);
    const done = $('[data-pf-life-done]', life);
    const back = $('[data-pf-life-back]', life);
    const token = $('[data-pf-life-token]', life);
    const out = {
      num: $('[data-pf-life-num]', life),
      title: $('[data-pf-life-title]', life),
      text: $('[data-pf-life-text]', life),
      who: $('[data-pf-life-who]', life),
      ret: $('[data-pf-life-ret]', life),
    };
    if (!steps.length || !base) return;
    const W = 1000;
    const H = 260;
    const pts = steps.map((s) => [parseFloat(s.style.getPropertyValue('--x')) * (W / 100), parseFloat(s.style.getPropertyValue('--y')) * (H / 100)]);

    // an S-curve from each step to the next; the length along the path at each step, for the token
    let d = 'M' + pts[0][0] + ' ' + pts[0][1];
    const at = [0];
    const probe = document.createElementNS(svgNS, 'path');
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      const mid = (x0 + x1) / 2;
      d += ' C' + mid + ' ' + y0 + ' ' + mid + ' ' + y1 + ' ' + x1 + ' ' + y1;
      probe.setAttribute('d', d);
      at.push(probe.getTotalLength());
    }
    base.setAttribute('d', d);

    const place = (len) => {
      const p = base.getPointAtLength(len);
      token.style.left = (p.x / W) * 100 + '%';
      token.style.top = (p.y / H) * 100 + '%';
      // the filled part of the path, sampled up to the token
      let fill = 'M' + pts[0][0] + ' ' + pts[0][1];
      for (let l = 6; l < len; l += 6) {
        const q = base.getPointAtLength(l);
        fill += ' L' + q.x.toFixed(1) + ' ' + q.y.toFixed(1);
      }
      done.setAttribute('d', fill + ' L' + p.x.toFixed(1) + ' ' + p.y.toFixed(1));
    };

    // a return curves over the top lane, or under the bottom one when it goes back to the department
    const returnPath = (i, j) => {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[j];
      const edge = y1 > H / 2 ? H - 6 : 6;
      return 'M' + x0 + ' ' + y0 + ' C' + x0 + ' ' + edge + ' ' + x1 + ' ' + edge + ' ' + x1 + ' ' + y1;
    };

    let index = 0;
    let len = 0;
    let raf = 0;
    function show(i) {
      const from = len;
      const to = at[i];
      index = i;
      const step = steps[i];
      const target = step.dataset.pfBack !== undefined ? Number(step.dataset.pfBack) : -1;
      steps.forEach((s, n) => {
        s.classList.toggle('is-active', n === i);
        s.classList.toggle('is-done', n < i);
        s.classList.toggle('is-target', n === target);
        s.setAttribute('aria-pressed', String(n === i));
      });
      out.num.textContent = pad(i + 1);
      out.title.textContent = $('b', step).textContent;
      out.text.textContent = step.dataset.pfText || '';
      out.who.textContent = step.dataset.pfWho || '';
      out.ret.hidden = target < 0;
      if (target >= 0) {
        $('span', out.ret).textContent = step.dataset.pfBackText || '';
        back.setAttribute('d', returnPath(i, target));
      }
      back.classList.toggle('is-on', target >= 0);

      cancelAnimationFrame(raf);
      if (!motionOK()) {
        len = to;
        place(len);
      } else {
        const t0 = performance.now();
        const dur = Math.min(600, 220 + Math.abs(to - from) * 1.4);
        const tick = (now) => {
          const k = Math.min(1, (now - t0) / dur);
          len = from + (to - from) * (1 - Math.pow(1 - k, 3));
          place(len);
          if (k < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      }
      // on a narrow screen the track scrolls: keep the step in view (only while it plays on its own)
      if (scroller && scroller.scrollWidth > scroller.clientWidth + 4 && play.playing) {
        scroller.scrollTo({ left: step.offsetLeft - scroller.clientWidth / 2, behavior: 'smooth' });
      }
    }

    const play = autoplay(life, 1800, () => show((index + 1) % steps.length));
    steps.forEach((s, i) =>
      s.addEventListener('click', () => {
        play.hold(8000);
        show(i);
      })
    );
    if (scroller) scroller.addEventListener('pointerdown', () => play.hold(8000));
    life.classList.add('is-ready');
    show(0);
  });

  // -------------------------
  // Role switcher (data-pf-roleview="<product>"): each role shows its own dashboard; a scan line wipes it in.
  // Plays through the roles while in view, and a pick holds it
  // -------------------------
  $$('[data-pf-roleview]').forEach((box) => {
    const MS = 4200;
    const picks = $$('[data-pf-role-pick]', box);
    const img = $('[data-pf-roleview-img]', box);
    const title = $('[data-pf-roleview-title]', box);
    const scope = $('[data-pf-roleview-scope]', box);
    const scan = $('.pf-roleview-scan', box);
    const prefix = box.dataset.pfRoleview ? box.dataset.pfRoleview + ' · ' : '';
    if (!picks.length || !img) return;
    box.style.setProperty('--pf-role-ms', MS + 'ms');
    let index = 0;

    function show(i, timed) {
      index = i;
      const pick = picks[i];
      const name = $('b', pick).textContent;
      picks.forEach((p, n) => {
        p.setAttribute('aria-pressed', String(n === i));
        p.classList.remove('is-timing');
      });
      if (timed) {
        void pick.offsetWidth; // restart the bar
        pick.classList.add('is-timing');
      }
      const swap = () => {
        img.src = pick.dataset.pfSrc;
        img.alt = name + ' dashboard';
        if (title) title.textContent = prefix + name;
        if (scope) scope.textContent = pick.dataset.pfScope || '';
        if (scan && motionOK()) {
          scan.classList.remove('is-on');
          void scan.offsetWidth;
          scan.classList.add('is-on');
        }
      };
      // swap once the next dashboard is ready, so the frame never shows a half-loaded image
      const next = new Image();
      next.src = pick.dataset.pfSrc;
      (next.decode ? next.decode() : Promise.resolve()).catch(() => {}).then(swap);
    }

    const play = autoplay(box, MS, () => show((index + 1) % picks.length, true));
    picks.forEach((p, i) =>
      p.addEventListener('click', () => {
        play.hold(9000);
        if (i !== index) show(i);
      })
    );
  });

  // -------------------------
  // Scoring engine (data-pf-engine): Σ(weight × score) / Σweight over its control rows, kept at full precision and
  // rounded once for display. The gauge and every "mirror" (the same score on other screens) read the one result
  // -------------------------
  $$('[data-pf-engine]').forEach((box) => {
    const LEVEL = ['#ff5c5c', '#ff7a45', '#ffb347', '#38bdf8', '#2fd4c4', '#2fe38c'];
    const rows = $$('[data-pf-engine-row]', box);
    const gauge = $('[data-pf-gauge]', box);
    const scoreEl = $('[data-pf-engine-score]', box);
    const formula = $('[data-pf-engine-formula]', box);
    const precise = $('[data-pf-engine-precise]', box);
    const mirrors = $$('[data-pf-engine-mirror]', box);
    const num = (n) => String(Math.round(n * 100) / 100);
    let shown = 0;
    let raf = 0;

    function calc(flash) {
      let sumW = 0;
      let sumWS = 0;
      const parts = rows.map((r) => {
        const w = Number(r.dataset.pfW);
        const s = Number(r.dataset.pfS);
        sumW += w;
        sumWS += w * s;
        return num(w * s);
      });
      const score = sumW ? sumWS / sumW : 0;
      if (formula) formula.textContent = '(' + parts.join(' + ') + ') / ' + num(sumW);
      if (precise) {
        const full = score.toFixed(6).replace(/0+$/, '').replace(/\.$/, '');
        precise.textContent = full.length > 6 ? full.slice(0, 6) + '…' : full;
      }
      if (gauge) {
        gauge.style.setProperty('--v', (score / 5).toFixed(4));
        gauge.style.setProperty('--pf-gauge-c', LEVEL[Math.min(5, Math.round(score))]);
      }
      mirrors.forEach((m) => {
        m.textContent = score.toFixed(2);
        if (flash && motionOK()) {
          m.parentElement.classList.remove('is-flash');
          void m.offsetWidth;
          m.parentElement.classList.add('is-flash');
        }
      });
      // the big number counts to its new value
      cancelAnimationFrame(raf);
      const from = shown;
      if (!flash || !motionOK()) {
        shown = score;
        scoreEl.textContent = score.toFixed(2);
        return;
      }
      const t0 = performance.now();
      const tick = (now) => {
        const k = Math.min(1, (now - t0) / 450);
        shown = from + (score - from) * (1 - Math.pow(1 - k, 3));
        scoreEl.textContent = shown.toFixed(2);
        if (k < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }

    // each row's 0 to 5 as radio buttons (one tab stop per row; the arrow keys move between scores)
    rows.forEach((row) => {
      const group = $('.pf-engine-score', row);
      const buttons = [];
      const select = (s, focus) => {
        row.dataset.pfS = s;
        buttons.forEach((b, n) => {
          b.setAttribute('aria-checked', String(n === s));
          b.tabIndex = n === s ? 0 : -1;
        });
        if (focus) buttons[s].focus();
      };
      for (let s = 0; s <= 5; s++) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = s;
        b.setAttribute('role', 'radio');
        b.setAttribute('aria-label', 'Score ' + s);
        b.style.setProperty('--c', LEVEL[s]);
        b.addEventListener('click', () => {
          select(s);
          calc(true);
        });
        buttons.push(b);
        group.append(b);
      }
      group.addEventListener('keydown', (e) => {
        const dir = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
        if (!dir) return;
        e.preventDefault();
        select(Math.max(0, Math.min(5, Number(row.dataset.pfS) + dir)), true);
        calc(true);
      });
      select(Number(row.dataset.pfS));
    });
    calc(false);
  });

  // -------------------------
  // Partial return (data-pf-reopen): rows you flag reopen; once anything is flagged, the rest show as frozen.
  // The first time it comes into view it flags two rows by itself, to show how it works
  // -------------------------
  $$('[data-pf-reopen]').forEach((box) => {
    const rows = $$('[data-pf-reopen-row]', box);
    const sum = $('[data-pf-reopen-sum]', box);
    const timers = [];
    const flagged = (r) => r.getAttribute('aria-pressed') === 'true';
    const update = () => {
      const n = rows.filter(flagged).length;
      box.classList.toggle('is-frozen', n > 0);
      rows.forEach((r) => ($('em', r).textContent = flagged(r) ? 'Reopened' : n ? 'Frozen' : 'Validated'));
      if (sum) {
        sum.innerHTML = n
          ? '<b>' + n + ' reopen</b> for changes. The other ' + (rows.length - n) + ' stay frozen, as approved.'
          : 'Nothing flagged. Every item stays validated.';
      }
    };
    rows.forEach((r) =>
      r.addEventListener('click', () => {
        timers.forEach(clearTimeout);
        r.setAttribute('aria-pressed', String(!flagged(r)));
        update();
      })
    );
    update();
    if (motionOK() && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        [1, 4].forEach((n, k) =>
          timers.push(
            setTimeout(() => {
              if (!rows[n]) return;
              rows[n].setAttribute('aria-pressed', 'true');
              update();
            }, 700 + k * 700)
          )
        );
      }, { threshold: 0.5 });
      io.observe(box);
    }
  });

  // -------------------------
  // Home builder (data-pf-builder): each switch shows or hides a widget on the phone's home. A widget switched on
  // grows in, the home scrolls to it inside the phone and it flashes. The mandi prices tick while it's in view, and
  // the first time it comes into view it switches one more widget on by itself, to show how it works
  // -------------------------
  $$('[data-pf-builder]').forEach((box) => {
    const app = $('.pf-app', box);
    const body = $('[data-pf-app-body]', box);
    const count = $('[data-pf-builder-count]', box);
    const toggles = $$('[data-pf-widget-toggle]', box);
    const widget = (name) => $('[data-pf-widget="' + name + '"]', box);
    let touched = false;
    let visible = false;
    let tick = 0;

    const update = () => {
      const n = toggles.filter((t) => t.checked).length;
      if (count) count.textContent = n;
      if (app) app.classList.toggle('is-empty', n === 0);
    };
    const show = (t, reveal) => {
      const w = widget(t.dataset.pfWidgetToggle);
      if (!w) return;
      w.classList.toggle('is-off', !t.checked);
      if (!t.checked || !reveal) return;
      w.classList.remove('is-new');
      void w.offsetWidth; // restart the flash
      w.classList.add('is-new');
      // bring it into view inside the phone (the page itself doesn't move), once it has grown to full height
      const bring = () => body && body.scrollTo({ top: Math.max(0, w.offsetTop - 12), behavior: motionOK() ? 'smooth' : 'auto' });
      if (!motionOK()) return bring();
      const grown = (e) => {
        if (e.target !== w || e.propertyName !== 'grid-template-rows') return;
        w.removeEventListener('transitionend', grown);
        bring();
      };
      w.addEventListener('transitionend', grown);
    };
    toggles.forEach((t) => {
      show(t, false);
      t.addEventListener('change', () => {
        touched = true;
        show(t, true);
        update();
      });
    });
    update();

    // mandi live: each price walks a few rupees up or down from the day's opening price
    const prices = $$('[data-pf-price]', box).map((li) => ({
      li,
      v: $('[data-pf-price-v]', li),
      d: $('[data-pf-price-d]', li),
      price: Number(li.dataset.pfPrice),
      open: Number(li.dataset.pfOpen),
    }));
    const paint = (r, dir) => {
      const diff = r.price - r.open;
      r.v.textContent = r.price;
      r.d.textContent = (diff >= 0 ? '+' : '-') + Math.abs(diff).toFixed(2);
      r.li.classList.toggle('is-up', diff >= 0);
      r.li.classList.toggle('is-down', diff < 0);
      if (!dir) return;
      r.li.classList.remove('is-tick-up', 'is-tick-down');
      void r.li.offsetWidth;
      r.li.classList.add(dir > 0 ? 'is-tick-up' : 'is-tick-down');
    };
    prices.forEach((r) => paint(r, 0));
    const run = () => {
      clearInterval(tick);
      if (!visible || !motionOK() || !prices.length) return;
      tick = setInterval(() => {
        prices.forEach((r) => {
          if (Math.random() < 0.4) return;
          const step = (1 + Math.floor(Math.random() * 8)) * 5 * (Math.random() < 0.5 ? -1 : 1);
          r.price = Math.max(100, r.price + step);
          paint(r, step);
        });
      }, 2400);
    };

    if ('IntersectionObserver' in window) {
      let demoed = false;
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        run();
        if (!visible || demoed || !motionOK()) return;
        demoed = true;
        setTimeout(() => {
          const t = toggles.find((x) => x.dataset.pfWidgetToggle === 'advisory');
          if (touched || !t || t.checked) return;
          t.checked = true;
          show(t, true);
          update();
        }, 1000);
      }, { threshold: 0.45 }).observe(box);
    }
  });

  // -------------------------
  // Route planner (data-pf-route): each switch takes or drops an order. The phone shows the app's route screen:
  // the best order to ride them in (every order tried, it's never more than four), the route along the streets,
  // the stops lettered in that order with time and distance, and the totals. Beside it, one route against one
  // order per trip (back to the pickup after each drop). The first time it comes into view it takes one more
  // order by itself, to show how it works
  // -------------------------
  $$('[data-pf-route]').forEach((box) => {
    const app = $('.pf-rt', box);
    const map = $('[data-pf-rt-map]', box);
    const lines = $$('[data-pf-rt-line]', box);
    const list = $('[data-pf-rt-list]', box);
    const out = (name) => $('[data-pf-rt-' + name + ']', box);
    const toggles = $$('[data-pf-order]', box);
    const KM = Number(map.dataset.pfKm) || 0.02; // km per map unit
    const MIN_KM = 2.6; // minutes a km in the city
    const MIN_STOP = 3; // minutes at each drop
    const me = { x: Number(map.dataset.pfMeX), y: Number(map.dataset.pfMeY) };
    const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
    const orders = toggles.map((t) => ({
      t,
      key: t.dataset.pfOrder,
      x: Number(t.dataset.pfX),
      y: Number(t.dataset.pfY),
      addr: t.dataset.pfAddr,
      fare: Number(t.dataset.pfFare),
      pin: $('[data-pf-pin="' + t.dataset.pfOrder + '"]', box),
    }));
    let touched = false;

    // every order of the stops, keep the shortest
    const best = (stops) => {
      let top = { len: Infinity, seq: [] };
      const walk = (seq, left, at, len) => {
        if (len >= top.len) return;
        if (!left.length) {
          top = { len, seq };
          return;
        }
        left.forEach((s, k) => walk(seq.concat(s), left.filter((_, j) => j !== k), s, len + dist(at, s)));
      };
      walk([], stops, me, 0);
      return top;
    };
    const km = (units) => (units * KM).toFixed(1);
    const mins = (units, stops) => Math.round(units * KM * MIN_KM + stops * MIN_STOP);

    function update(fresh) {
      const on = orders.filter((o) => o.t.checked);
      const { len, seq } = best(on);
      const path = seq.length
        ? seq.reduce((d, s, k) => {
            const at = k ? seq[k - 1] : me;
            return d + ' L' + s.x + ' ' + at.y + ' L' + s.x + ' ' + s.y; // along the street, then across
          }, 'M' + me.x + ' ' + me.y)
        : '';
      lines.forEach((l) => l.setAttribute('d', path));

      // pins: lettered in riding order when they're on the route
      orders.forEach((o) => {
        const k = seq.indexOf(o);
        o.pin.classList.toggle('is-on', k >= 0);
        $('text', o.pin).textContent = k >= 0 ? String.fromCharCode(65 + k) : '';
        if (fresh === o && k >= 0) {
          o.pin.classList.remove('is-new');
          void o.pin.getBoundingClientRect();
          o.pin.classList.add('is-new');
        }
      });

      // the stops, with the time and distance to each from where you start
      let run = 0;
      list.innerHTML = seq
        .map((s, k) => {
          run += dist(k ? seq[k - 1] : me, s);
          return (
            '<li class="pf-rt-stop" style="--k: ' + k + ';"><span>' + String.fromCharCode(65 + k) + '</span>' +
            '<div><b>' + s.addr + '</b><small>' + mins(run, k) + ' mins</small></div><em>' + km(run) + ' km</em></li>'
          );
        })
        .join('');
      if (!seq.length) list.innerHTML = '<li class="pf-rt-empty"><i class="bi bi-box-seam"></i>Take an order to plan your route.</li>';
      app.classList.toggle('is-empty', !seq.length);

      const fare = on.reduce((s, o) => s + o.fare, 0);
      const perTrip = on.reduce((s, o) => s + dist(me, o) * 2, 0); // there and back to the pickup, one by one
      out('count').textContent = on.length;
      out('km').textContent = km(len);
      out('min').textContent = mins(len, on.length);
      out('fare').textContent = '$' + fare.toFixed(2);
      out('trip-km').textContent = km(perTrip) + ' km';
      out('one-km').textContent = km(len) + ' km';
      const top = Math.max(perTrip, 1);
      out('trip-bar').style.setProperty('--w', (perTrip / top) * 100 + '%');
      out('one-bar').style.setProperty('--w', (len / top) * 100 + '%');
      out('saved').textContent = km(Math.max(0, perTrip - len)) + ' km';
      out('saved-min').textContent = Math.max(0, mins(perTrip, on.length) - mins(len, on.length));
    }

    toggles.forEach((t) =>
      t.addEventListener('change', () => {
        touched = true;
        update(orders.find((o) => o.t === t));
      })
    );
    update();

    if ('IntersectionObserver' in window) {
      let demoed = false;
      new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting || demoed || !motionOK()) return;
        demoed = true;
        setTimeout(() => {
          const t = toggles.find((x) => 'pfDemo' in x.dataset);
          if (touched || !t || t.checked) return;
          t.checked = true;
          update(orders.find((o) => o.t === t));
        }, 1000);
      }, { threshold: 0.45 }).observe(box);
    }
  });

  // -------------------------
  // Case tracker (data-pf-case): one case, pushed through the whole process by the role that holds it. Each state
  // offers only that role's actions; every action lands in the action log with who, when and what, the status
  // ribbon and the stage line follow, and the SLA counts down while the team investigates. Plays a typical case
  // (with a return) while in view; any click hands it to you
  // -------------------------
  $$('[data-pf-case]').forEach((box) => {
    const $in = (sel) => $(sel, box);
    const steps = $$('[data-pf-case-step]', box);
    const log = $in('[data-pf-case-log]');
    const actions = $in('[data-pf-case-actions]');
    const note = $in('[data-pf-case-note]');
    const statusEl = $in('[data-pf-case-status]');
    const whoEl = $in('[data-pf-case-who]');
    const slaEl = $in('[data-pf-case-sla]');
    const slaBox = $in('[data-pf-case-sla-box]');
    const dateEl = $in('[data-pf-case-date]');
    const count = (k) => $in('[data-pf-case-count="' + k + '"]');
    if (!log || !actions) return;

    const ROLE = {
      intake: ['Admin office', 'bi-inbox'],
      decide: ['Section manager', 'bi-person-badge'],
      investigate: ['Investigation team', 'bi-search'],
    };
    // status: [label, Arabic label as on the card, rgb]
    const STATUS = {
      draft: ['Draft', 'مسودة', '148, 163, 184'],
      new: ['New report', 'بلاغ جديد', '125, 211, 252'],
      progress: ['In progress', 'قيد الإجراء', '9, 166, 255'],
      returned: ['Returned', 'مُرجع', '255, 157, 28'],
      final: ['Final report', 'تقرير نهائي', '167, 139, 250'],
      reopened: ['Re-opened', 'إعادة فتح', '251, 191, 36'],
      closed: ['Closed', 'مغلق', '47, 211, 120'],
      archived: ['Archived', 'مؤرشف', '148, 163, 184'],
    };
    // states: the stage it shows, who holds it, its status and the actions that role has
    const STATES = {
      draft: { step: 0, who: 'intake', status: 'draft', acts: ['forward'], hint: 'The admin office records the report: what happened, where, both sides and the files.' },
      backToIntake: { step: 0, who: 'intake', status: 'returned', acts: ['resend'], hint: 'Returned with a note: the admin office completes it and sends it again.' },
      new: { step: 1, who: 'decide', status: 'new', acts: ['assign', 'returnIntake'], hint: 'The section manager picks a team and a deadline, or returns the report.' },
      progress: { step: 2, who: 'investigate', status: 'progress', acts: ['interview', 'submit'], hint: 'The team interviews both sides, searches and visits, then submits its report.' },
      returned: { step: 2, who: 'investigate', status: 'returned', acts: ['interview', 'submit'], hint: 'Back with the team, with the manager’s note on what is missing.' },
      reopened: { step: 2, who: 'investigate', status: 'reopened', acts: ['interview', 'submit'], hint: 'Re-opened: the same team picks it up again, with its history intact.' },
      final: { step: 3, who: 'decide', status: 'final', acts: ['close', 'returnTeam'], hint: 'The section manager reads the report and the interviews, then closes or returns it.' },
      closed: { step: 4, who: 'intake', status: 'closed', acts: ['recommend', 'archive', 'reopen'], hint: 'Closed. The admin office adds recommendations, archives it or re-opens it.' },
      archived: { step: 5, who: 'intake', status: 'archived', acts: ['restart'], hint: 'Archived, with every step on record. Searchable, and never lost in an inbox again.' },
    };
    const PEOPLE = ['the reporter', 'the reported employee', 'a witness', 'the line manager', 'a second witness'];
    // actions: [label, icon, kind, what it does]
    const ACTS = {
      forward: ['Send to the section manager', 'bi-forward', 'main', () => go('new', 'intake', 'Recorded the report and sent it to the section manager', 'Bribery · Confidential · Important · 1 reporter, 2 reported, 3 files')],
      resend: ['Complete and resend', 'bi-check2-square', 'main', () => go('new', 'intake', 'Added the missing details and sent it again', 'The reporter’s contact details and a second file')],
      returnIntake: ['Return to the admin office', 'bi-arrow-return-left', 'back', () => go('backToIntake', 'decide', 'Returned the report to the admin office', 'Note: the reporter’s contact details are missing')],
      assign: ['Assign a team', 'bi-people', 'main', () => {
        c.sla = 10;
        go('progress', 'decide', 'Assigned Team 3 (9 members) to investigate', 'Deadline 07-03-2024 · SLA 10 days');
      }],
      interview: ['Add an interview', 'bi-mic', 'step', () => {
        const who = PEOPLE[c.interviews % PEOPLE.length];
        c.interviews += 1;
        c.files += 1;
        c.sla = Math.max(1, c.sla - 2 - (c.interviews % 2));
        go(c.state, 'investigate', 'Interviewed ' + who, (c.interviews % 2 ? 'Internal' : 'External') + ' · ' + (5 + c.interviews) + ' questions and answers · 1 file');
      }],
      submit: ['Submit the final report', 'bi-file-earmark-check', 'main', () => go('final', 'investigate', 'Submitted the final report', c.interviews + ' interviews · 13 digital searches · 23 field visits')],
      returnTeam: ['Return to the team', 'bi-arrow-return-left', 'back', () => go('returned', 'decide', 'Returned the report to the team', 'Note: interview the second reported employee')],
      close: ['Close the case', 'bi-check2-circle', 'main', () => {
        c.recs += 1;
        go('closed', 'decide', 'Closed the case', 'Reason: proven · Recommendation: disciplinary action');
      }],
      recommend: ['Add a recommendation', 'bi-lightbulb', 'step', () => {
        c.recs += 1;
        go('closed', 'intake', 'Added a recommendation', c.recs % 2 ? 'Review how badges and access cards are issued' : 'Revoke the access card while the action is taken');
      }],
      reopen: ['Re-open', 'bi-arrow-counterclockwise', 'back', () => {
        c.sla = 6;
        go('reopened', 'intake', 'Re-opened the case', 'New evidence from a field visit');
      }],
      archive: ['Archive', 'bi-archive', 'main', () => go('archived', 'intake', 'Archived the case', 'Final report, ' + c.interviews + ' interviews and ' + c.recs + ' recommendations kept on record')],
      restart: ['Follow a new case', 'bi-arrow-repeat', 'main', () => reset(true)],
    };
    // a typical case for the autoplay, with one return to the team on the way
    const SCRIPT = ['forward', 'assign', 'interview', 'interview', 'submit', 'returnTeam', 'interview', 'submit', 'close', 'recommend', 'archive', 'restart'];
    let c;
    let played = 0;

    const pad = (n) => String(n).padStart(2, '0');
    const stamp = () => pad(c.date.getDate()) + '-' + pad(c.date.getMonth() + 1) + '-' + c.date.getFullYear() + ', ' + pad(c.date.getHours()) + ':' + pad(c.date.getMinutes());

    function reset(announce) {
      c = { state: 'draft', interviews: 0, files: 3, recs: 0, sla: 0, date: new Date(2024, 0, 29, 9, 10) };
      log.innerHTML = '';
      played = 0;
      add('intake', 'Opened a new report', 'Received 29-01-2024 · Source: the corporate control office', true);
      render();
      if (announce) box.classList.add('is-fresh');
    }

    function go(state, role, what, detail) {
      c.state = state;
      // time moves on between actions, a few hours to a couple of days
      c.date = new Date(c.date.getTime() + (3 + Math.floor(Math.random() * 40)) * 3600000);
      add(role, what, detail);
      render();
    }

    function add(role, what, detail, quiet) {
      const li = document.createElement('li');
      li.className = 'pf-case-entry pf-role-' + role + (quiet ? '' : ' is-new');
      li.innerHTML =
        '<span class="pf-case-dot"><i class="bi ' + ROLE[role][1] + '" aria-hidden="true"></i></span>' +
        '<div class="al-corner al-border al-corner-all-6 al-border-1"><small><b>' + ROLE[role][0] + '</b> · ' + stamp() + '</small><strong>' + what + '</strong><span>' + detail + '</span></div>';
      log.prepend(li);
      // the whole history stays (it scrolls), back to the top for the newest
      $$('.pf-case-entry', log).slice(40).forEach((el) => el.remove());
      log.scrollTo({ top: 0, behavior: motionOK() ? 'smooth' : 'auto' });
    }

    function render() {
      const s = STATES[c.state];
      const [label, ar, rgb] = STATUS[s.status];
      box.style.setProperty('--pf-case-rgb', rgb);
      box.style.setProperty('--pf-case-p', String(s.step / (steps.length - 1)));
      steps.forEach((el, i) => {
        el.classList.toggle('is-done', i < s.step);
        el.classList.toggle('is-now', i === s.step);
        if (i === s.step) el.setAttribute('aria-current', 'step');
        else el.removeAttribute('aria-current');
      });
      if (statusEl) statusEl.innerHTML = label + ' <span lang="ar" dir="rtl">' + ar + '</span>';
      if (whoEl) {
        whoEl.className = 'pf-role pf-role-' + s.who;
        whoEl.textContent = ROLE[s.who][0];
      }
      if (slaBox) slaBox.hidden = !c.sla || s.step > 3;
      if (slaEl) slaEl.textContent = c.sla;
      if (slaBox) slaBox.classList.toggle('is-low', c.sla <= 3);
      if (dateEl) dateEl.textContent = stamp();
      [['interviews', c.interviews], ['files', c.files], ['recs', c.recs]].forEach(([k, v]) => {
        const el = count(k);
        if (el) el.textContent = v;
      });
      if (note) note.textContent = s.hint;
      actions.innerHTML = '';
      s.acts.forEach((key) => {
        const [text, icon, kind] = ACTS[key];
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'pf-case-act is-' + kind + ' al-corner al-border al-corner-all-6 al-border-1';
        b.dataset.pfAct = key;
        b.innerHTML = '<i class="bi ' + icon + '" aria-hidden="true"></i>' + text;
        // the report goes up only once both sides have been heard
        if (key === 'submit' && c.interviews < 2) {
          b.disabled = true;
          b.title = 'Interview both sides first';
        }
        actions.appendChild(b);
      });
    }

    function run(key, auto) {
      if (!auto) play.hold(1e9); // yours from the first click
      ACTS[key][3]();
      if (auto) {
        const b = $('[data-pf-act="' + SCRIPT[played % SCRIPT.length] + '"]', actions);
        if (b) b.classList.add('is-next');
      }
    }

    // the stages are tabs: the case jumps there, replaying the usual path so the log tells how it got there
    const PATHS = [
      [],
      ['forward'],
      ['forward', 'assign'],
      ['forward', 'assign', 'interview', 'interview', 'submit'],
      ['forward', 'assign', 'interview', 'interview', 'submit', 'close'],
      ['forward', 'assign', 'interview', 'interview', 'submit', 'close', 'recommend', 'archive'],
    ];
    steps.forEach((el, i) => {
      const tab = $('button', el);
      if (!tab) return;
      tab.addEventListener('click', () => {
        play.hold(1e9);
        if (STATES[c.state].step === i) return;
        reset(false);
        PATHS[i].forEach((key) => ACTS[key][3]());
      });
    });

    actions.addEventListener('click', (e) => {
      const b = e.target.closest('[data-pf-act]');
      if (b && !b.disabled) run(b.dataset.pfAct, false);
    });

    reset(false);
    const play = autoplay(box, 2600, () => {
      const key = SCRIPT[played % SCRIPT.length];
      played += 1;
      // only what the current role can do; if the script and the state disagree, start over
      if (!STATES[c.state].acts.includes(key)) {
        reset(false);
        return;
      }
      $$('.is-next', actions).forEach((b) => b.classList.remove('is-next'));
      run(key, true);
      if (key === 'restart') played = 0;
    });
  });

  // -------------------------
  // Access simulator (data-pf-gate): grant a person access (facilities and rules), then stand at a turnstile at
  // a day and time and tap their badge. The gate checks the saved permission (not the unsaved form): no
  // permission, wrong facility, weekend, outside working hours or a one-time pass already used means no entry,
  // with the reason on the turnstile's screen. Every tap and every authorisation lands in the gate log. Plays a
  // short demo while in view; any click hands it to you
  // -------------------------
  $$('[data-pf-gate]').forEach((box) => {
    const $in = (s) => $(s, box);
    const whoBtns = $$('[data-pf-gate-who]', box);
    const facBtns = $$('[data-pf-gate-fac]', box);
    const ruleBtns = $$('[data-pf-gate-rule]', box);
    const atBtns = $$('[data-pf-gate-at]', box);
    const dayBtns = $$('[data-pf-gate-day]', box);
    const clock = $in('[data-pf-gate-clock]');
    const timeOut = $in('[data-pf-gate-time]');
    const authBtn = $in('[data-pf-gate-authorize]');
    const tapBtn = $in('[data-pf-gate-tap]');
    const stage = $in('[data-pf-gate-stage]');
    const verdict = $in('[data-pf-gate-verdict]');
    const reason = $in('[data-pf-gate-reason]');
    const walker = $in('[data-pf-gate-walker]');
    const log = $in('[data-pf-gate-log]');
    const statusEl = $in('[data-pf-gate-status]');
    if (!tapBtn || !log) return;

    const FACS = ['Head Office', 'Al Quoz Bus Depot', 'Airport Tunnel Control Room'];
    const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const WEEKEND = [0, 6]; // Saturday and Sunday
    const HOURS = [7 * 60 + 30, 15 * 60 + 30]; // standard working hours
    const GUARDS = ['Shahab Al Muhrimi', 'Anas Mohammed', 'Ahmed Al Kaabi'];
    const PEOPLE = {
      staff: { name: 'Abu Bilal Azad', role: 'UI/UX Designer · Staff', ini: 'AB' },
      contractor: { name: 'Hassan Al Mousa', role: 'Maintenance · Contractor', ini: 'HM' },
      visitor: { name: 'Sara Al Kathiri', role: 'Meeting at Head Office · Visitor', ini: 'SK' },
    };
    const blank = () => ({ facs: [], weekends: false, once: false, hours: true });
    const perm = {};
    Object.keys(PEOPLE).forEach((k) => (perm[k] = { draft: blank(), saved: null, used: [] }));
    const s = { who: 'staff', at: 0, day: 1, min: 10 * 60 + 40 };
    let busy = 0;

    const fmt = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
    const same = (a, b) => !!a && !!b && a.weekends === b.weekends && a.once === b.once && a.hours === b.hours && a.facs.slice().sort().join() === b.facs.slice().sort().join();
    const copy = (p) => ({ facs: p.facs.slice(), weekends: p.weekends, once: p.once, hours: p.hours });

    function render() {
      const p = perm[s.who];
      const d = p.draft;
      const who = PEOPLE[s.who];
      whoBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pfGateWho === s.who)));
      box.dataset.who = s.who;
      $$('[data-pf-gate-name]', box).forEach((el) => (el.textContent = who.name));
      $$('[data-pf-gate-role]', box).forEach((el) => (el.textContent = who.role));
      $$('[data-pf-gate-av]', box).forEach((el) => (el.textContent = who.ini));
      facBtns.forEach((b) => b.setAttribute('aria-pressed', String(d.facs.includes(+b.dataset.pfGateFac))));
      ruleBtns.forEach((b) => b.setAttribute('aria-checked', String(!!d[b.dataset.pfGateRule])));
      const state = !p.saved ? 'none' : same(p.saved, d) ? 'active' : 'changed';
      if (statusEl) {
        statusEl.dataset.state = state;
        statusEl.textContent = state === 'none' ? 'Not authorized' : state === 'active' ? 'Active' : 'Unsaved changes';
      }
      if (authBtn) authBtn.disabled = state === 'active' || !d.facs.length;
      atBtns.forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.pfGateAt === s.at)));
      dayBtns.forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.pfGateDay === s.day)));
      if (clock) clock.value = s.min;
      if (timeOut) timeOut.textContent = DAYS[s.day] + ' ' + fmt(s.min);
    }

    function entry(kind, title, detail) {
      const li = document.createElement('li');
      li.className = 'pf-gate-entry is-' + kind;
      const icon = kind === 'ok' ? 'bi-check2-circle' : kind === 'no' ? 'bi-x-octagon' : 'bi-shield-check';
      li.innerHTML =
        '<span class="pf-gate-dot"><i class="bi ' + icon + '" aria-hidden="true"></i></span>' +
        '<div class="al-corner al-border al-corner-all-6 al-border-1"><small>' + DAYS[s.day] + ' ' + fmt(s.min) + ' · ' + FACS[s.at] + '</small><strong>' + title + '</strong><span>' + detail + '</span></div>';
      log.prepend(li);
      $$('.pf-gate-entry', log).slice(30).forEach((el) => el.remove());
      log.scrollTo({ top: 0, behavior: motionOK() ? 'smooth' : 'auto' });
    }

    function authorize() {
      const p = perm[s.who];
      if (!p.draft.facs.length) return;
      p.saved = copy(p.draft);
      p.used = [];
      const d = p.saved;
      const rules = [d.weekends ? 'weekends' : 'weekdays only', d.hours ? '07:30–15:30' : 'any time', d.once ? 'one time' : 'every day'];
      entry('info', 'Access granted to ' + PEOPLE[s.who].name, d.facs.map((f) => FACS[f]).join(', ') + ' · ' + rules.join(' · ') + ' · by ' + GUARDS[0]);
      render();
    }

    // the turnstile's check, in the order the gate makes it
    function check() {
      const p = perm[s.who];
      const d = p.saved;
      if (!d) return 'No permission on file';
      if (!d.facs.includes(s.at)) return 'Not allowed in this facility';
      if (WEEKEND.includes(s.day) && !d.weekends) return 'No weekend access';
      if (d.hours && (s.min < HOURS[0] || s.min > HOURS[1])) return 'Outside working hours (07:30–15:30)';
      if (d.once && p.used.includes(s.at)) return 'One-time access already used';
      return '';
    }

    function tap() {
      const no = check();
      const p = perm[s.who];
      const who = PEOPLE[s.who];
      if (!no && p.saved.once) p.used.push(s.at);
      stage.classList.remove('is-ok', 'is-no', 'is-go');
      void stage.offsetWidth;
      stage.classList.add(no ? 'is-no' : 'is-ok', 'is-go');
      if (walker) walker.textContent = who.ini;
      verdict.textContent = no ? 'Access denied' : 'Access granted';
      reason.textContent = no || 'Welcome, ' + who.name.split(' ')[0] + '. Verified by ' + GUARDS[s.at] + '.';
      entry(no ? 'no' : 'ok', who.name + (no ? ' was turned back' : ' entered'), no || PEOPLE[s.who].role + ' · verified by ' + GUARDS[s.at]);
      clearTimeout(busy);
      busy = setTimeout(() => stage.classList.remove('is-go'), 1600);
    }

    // controls
    const take = () => play.hold(1e9);
    whoBtns.forEach((b) => b.addEventListener('click', () => {
      take();
      s.who = b.dataset.pfGateWho;
      render();
    }));
    facBtns.forEach((b) => b.addEventListener('click', () => {
      take();
      const d = perm[s.who].draft;
      const f = +b.dataset.pfGateFac;
      d.facs = d.facs.includes(f) ? d.facs.filter((x) => x !== f) : d.facs.concat(f);
      render();
    }));
    ruleBtns.forEach((b) => b.addEventListener('click', () => {
      take();
      const d = perm[s.who].draft;
      d[b.dataset.pfGateRule] = !d[b.dataset.pfGateRule];
      render();
    }));
    atBtns.forEach((b) => b.addEventListener('click', () => {
      take();
      s.at = +b.dataset.pfGateAt;
      render();
    }));
    dayBtns.forEach((b) => b.addEventListener('click', () => {
      take();
      s.day = +b.dataset.pfGateDay;
      render();
    }));
    if (clock) clock.addEventListener('input', () => {
      take();
      s.min = +clock.value;
      render();
    });
    if (authBtn) authBtn.addEventListener('click', () => {
      take();
      authorize();
    });
    tapBtn.addEventListener('click', () => {
      take();
      tap();
    });

    // the demo: each step, then what it shows
    const reset = () => {
      Object.keys(PEOPLE).forEach((k) => (perm[k] = { draft: blank(), saved: null, used: [] }));
      Object.assign(s, { who: 'staff', at: 0, day: 1, min: 10 * 60 + 40 });
      log.innerHTML = '';
      render();
    };
    const SCRIPT = [
      () => tap(), // nobody has given access yet
      () => {
        perm.staff.draft.facs = [0];
        render();
      },
      () => authorize(),
      () => tap(), // Head Office, Monday morning: in
      () => {
        s.at = 1;
        render();
      },
      () => tap(), // a facility they don't have
      () => {
        s.at = 0;
        s.day = 6;
        render();
      },
      () => tap(), // Saturday, no weekends
      () => {
        perm.staff.draft.weekends = true;
        render();
      },
      () => authorize(),
      () => tap(),
      () => {
        s.min = 19 * 60;
        render();
      },
      () => tap(), // outside working hours
      () => {
        s.who = 'visitor';
        s.day = 2;
        s.min = 11 * 60;
        perm.visitor.draft = { facs: [0], weekends: false, once: true, hours: true };
        render();
      },
      () => authorize(),
      () => tap(), // a visitor, once
      () => tap(), // and not twice
      () => reset(),
    ];
    let step = 0;
    reset();
    const play = autoplay(box, 1900, () => {
      SCRIPT[step % SCRIPT.length]();
      step += 1;
    });
  });

  // -------------------------
  // Command desk (data-pf-cmd): alerts arrive around the clock; pick one and work it the way the control room
  // does: acknowledge, check the cameras nearby, dispatch the nearest patrol (distance and ETA), notify the
  // buses, taxis and buildings around it, then resolve. Every step lands in the response log, and the counters
  // keep score (open, resolved, average response). Plays on its own while in view; a click hands it to you
  // -------------------------
  $$('[data-pf-cmd]').forEach((box) => {
    const $in = (s) => $(s, box);
    const queue = $in('[data-pf-cmd-queue]');
    const map = $in('[data-pf-cmd-map]');
    const lines = $in('[data-pf-cmd-lines]');
    const steps = $$('[data-pf-cmd-step]', box);
    const act = $in('[data-pf-cmd-act]');
    const title = $in('[data-pf-cmd-title]');
    const sub = $in('[data-pf-cmd-sub]');
    const icon = $in('[data-pf-cmd-icon]');
    const cams = $in('[data-pf-cmd-cams]');
    const log = $in('[data-pf-cmd-log]');
    const kOpen = $in('[data-pf-cmd-open]');
    const kDone = $in('[data-pf-cmd-done]');
    const kAvg = $in('[data-pf-cmd-avg]');
    // camera frames from the real video wall (comma-separated)
    const camSrc = (box.dataset.pfCmdCams || '').split(',').filter(Boolean);
    if (!queue || !act || !log) return;

    // [type, icon, rgb, priority]
    const TYPES = [
      ['Fire', 'bi-exclamation-octagon-fill', '255, 77, 109', 'Critical'],
      ['Accident', 'bi-exclamation-triangle', '255, 150, 60', 'Critical'],
      ['ANPR hit', 'bi-card-heading', '255, 214, 10', 'Important'],
      ['BOLO', 'bi-person-bounding-box', '255, 77, 109', 'Important'],
      ['User alert', 'bi-person-x', '125, 211, 252', 'Normal'],
    ];
    const PLACES = [
      ['Bus depot', 'Al Quoz'],
      ['Metro station', 'Business Bay'],
      ['Marine station', 'Al Ghubaiba'],
      ['Head office', 'Umm Ramool'],
      ['Taxi stand', 'Deira City Centre'],
      ['Tunnel', 'Airport Road'],
      ['Bus station', 'Al Rigga'],
    ];
    const NOTIFY = [
      ['buses', 'bi-truck', 'Buses nearby', 'Buses'],
      ['taxis', 'bi-signpost-2', 'Taxis nearby', 'Taxis'],
      ['building', 'bi-building', 'Building management', 'Building'],
    ];
    const DONE = ['Acknowledged', 'Cameras on', 'Dispatched', 'Notified', 'Resolved'];
    const pad = (n) => String(n).padStart(2, '0');
    let clock = new Date(2023, 9, 12, 13, 0);
    let seq = 4211;
    let incidents = [];
    let current = null;
    let resolved = 0;
    let total = 0;

    const stamp = () => pad(clock.getHours()) + ':' + pad(clock.getMinutes());
    const tick = (min) => (clock = new Date(clock.getTime() + min * 60000));

    const off = new Set();
    const FLEET = Array.from({ length: 18 }, (_, i) => ({ x: 4 + Math.random() * 68, y: 8 + Math.random() * 84, bus: i % 3 === 0 }));
    $$('[data-pf-cmd-layer]', box).forEach((b) =>
      b.addEventListener('click', () => {
        take();
        const k = b.dataset.pfCmdLayer;
        if (off.has(k)) off.delete(k);
        else off.add(k);
        b.setAttribute('aria-pressed', String(!off.has(k)));
        map.classList.toggle('is-off-' + k, off.has(k));
      })
    );
    steps.forEach((el, i) => {
      const tab = $('button', el);
      if (tab) tab.addEventListener('click', () => {
        take();
        jump(current, i);
      });
    });

    function make() {
      const t = TYPES[Math.floor(Math.random() * TYPES.length)];
      const p = PLACES[Math.floor(Math.random() * PLACES.length)];
      seq += 1 + Math.floor(Math.random() * 9);
      tick(1 + Math.floor(Math.random() * 6));
      // where it is on the little map, and three patrols around it
      const x = 12 + Math.random() * 50;
      const y = 20 + Math.random() * 58;
      // three patrols around it, a third of a turn apart so their pins never sit on each other
      const turn = Math.random() * Math.PI * 2;
      const patrols = [0, 1, 2]
        .map((i) => {
          const a = turn + (i * Math.PI * 2) / 3 + (Math.random() - 0.5) * 0.8;
          const d = 14 + Math.random() * 26;
          const px = Math.max(5, Math.min(70, x + Math.cos(a) * d));
          const py = Math.max(8, Math.min(92, y + Math.sin(a) * d * 0.8));
          const km = Math.hypot(px - x, (py - y) * 0.8) / 9;
          return { id: 'Patrol ' + pad(1 + ((seq + i * 7) % 24)), x: px, y: py, km: km.toFixed(1), min: Math.max(3, Math.round(km * 3.2)) };
        })
        .sort((a, b) => a.km - b.km);
      return { id: '#' + seq, type: t, place: p, x, y, patrols, at: stamp(), t0: clock.getTime(), step: 0, patrol: null, notified: [] };
    }

    function arrive(quiet) {
      const inc = make();
      incidents.unshift(inc);
      total += 1;
      // the queue holds the latest few open ones
      incidents = incidents.filter((i, k) => i.step < 5 || i === current).slice(0, 6);
      if (!quiet) entry(inc, 'New alert: ' + inc.type[0], inc.place[0] + ', ' + inc.place[1] + ' · ' + inc.type[3], 'new');
      if (!current) current = inc;
      render();
    }

    function entry(inc, what, detail, kind) {
      const li = document.createElement('li');
      li.className = 'pf-cmd-entry is-' + (kind || 'step');
      li.innerHTML =
        '<span class="pf-cmd-time">' + stamp() + '</span>' +
        '<div class="al-corner al-border al-corner-all-6 al-border-1"><small>' + inc.id + ' · ' + inc.type[0] + '</small><strong>' + what + '</strong><span>' + detail + '</span></div>';
      log.prepend(li);
      $$('.pf-cmd-entry', log).slice(40).forEach((el) => el.remove());
      log.scrollTo({ top: 0, behavior: motionOK() ? 'smooth' : 'auto' });
    }

    function render() {
      // the queue
      queue.innerHTML = '';
      incidents.forEach((inc) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'pf-cmd-alert al-corner al-border al-corner-all-8 al-border-1' + (inc === current ? ' is-on' : '') + (inc.step >= 5 ? ' is-done' : '');
        b.style.setProperty('--a', inc.type[2]);
        b.innerHTML =
          '<i class="bi ' + (inc.step >= 5 ? 'bi-check2-circle' : inc.type[1]) + '" aria-hidden="true"></i>' +
          '<span><b>' + inc.type[0] + ' <small>' + inc.id + '</small></b><small>' + inc.place[0] + ' · ' + inc.place[1] + '</small></span>' +
          '<em>' + (inc.step ? DONE[inc.step - 1] : inc.type[3]) + '</em>';
        b.setAttribute('aria-pressed', String(inc === current));
        b.addEventListener('click', () => {
          take();
          current = inc;
          render();
        });
        queue.appendChild(b);
      });
      const open = incidents.filter((i) => i.step < 5).length;
      if (kOpen) kOpen.textContent = open;
      if (kDone) kDone.textContent = 128 + resolved;
      if (!current) return;
      const inc = current;

      // the incident
      box.style.setProperty('--pf-cmd-rgb', inc.step >= 5 ? '47, 211, 120' : inc.type[2]);
      if (icon) icon.className = 'bi ' + (inc.step >= 5 ? 'bi-check2-circle' : inc.type[1]);
      if (title) title.textContent = inc.type[0] + ' · ' + inc.place[0];
      if (sub) sub.textContent = inc.id + ' · ' + inc.place[1] + ' · reported ' + inc.at + ' · ' + inc.type[3];
      steps.forEach((el, i) => {
        el.classList.toggle('is-done', i < inc.step);
        el.classList.toggle('is-now', i === inc.step);
        const tab = $('button', el);
        if (tab) {
          if (i === Math.min(inc.step, 4)) tab.setAttribute('aria-current', 'step');
          else tab.removeAttribute('aria-current');
        }
      });

      // the map: the alert, the patrols (the chosen one on its way), the lines
      $$('.pf-cmd-pin', map).forEach((el) => el.remove());
      const pin = (cls, x, y, html) => {
        const el = document.createElement('span');
        el.className = 'pf-cmd-pin ' + cls;
        el.style.left = x + '%';
        el.style.top = y + '%';
        el.innerHTML = html || '';
        map.appendChild(el);
        return el;
      };
      map.style.setProperty('--pf-cmd-x', inc.x + '%');
      map.style.setProperty('--pf-cmd-y', inc.y + '%');
      // layers: the fleet, the other alerts (click one to take it), the cameras around this one
      FLEET.forEach((f) => pin('is-fleet' + (f.bus ? ' is-bus' : ''), f.x, f.y));
      incidents.forEach((o) => {
        if (o === inc || o.step >= 5) return;
        const el = pin('is-other', o.x, o.y);
        el.style.setProperty('--a', o.type[2]);
        el.title = o.type[0] + ' · ' + o.place[0];
        el.addEventListener('click', () => {
          take();
          current = o;
          render();
        });
      });
      [[-9, -11], [10, -9], [-3, 13]].forEach(([dx, dy], i) => pin('is-cam' + (inc.step >= 2 && inc.step < 5 ? ' is-live' : ''), Math.max(3, inc.x + dx), Math.max(6, inc.y + dy), '<i class="bi bi-camera-video"></i>'));
      pin('is-alert' + (inc.step >= 5 ? ' is-done' : ''), inc.x, inc.y, '<i class="bi ' + (inc.step >= 5 ? 'bi-check2' : 'bi-exclamation') + '"></i>');
      let svg = '';
      inc.patrols.forEach((p, i) => {
        const chosen = inc.patrol === p;
        const at = chosen && inc.step >= 4 ? { x: inc.x + 4, y: inc.y + 5 } : p;
        pin('is-patrol' + (chosen ? ' is-chosen' : '') + (inc.step === 2 ? ' is-pick' : ''), at.x, at.y, '<b>' + p.km + ' km</b>');
        if (inc.step >= 2 && (inc.step === 2 || chosen)) svg += '<line x1="' + p.x + '" y1="' + p.y + '" x2="' + inc.x + '" y2="' + inc.y + '" class="' + (chosen ? 'is-chosen' : '') + '"/>';
      });
      if (inc.step >= 4) inc.notified.forEach((n, i) => pin('is-asset', inc.x + [-12, 13, 2][i], inc.y + [-14, -6, 15][i], '<i class="bi ' + NOTIFY.find((x) => x[0] === n)[1] + '"></i>'));
      if (lines) lines.innerHTML = svg;

      // the cameras near it
      if (cams) {
        cams.hidden = inc.step < 2;
        cams.innerHTML = '<b>Cameras nearby · live</b>' + [0, 1, 2]
          .map((i) => '<span class="al-corner al-corner-all-6" style="background-image: url(\'' + camSrc[(i + Math.round(inc.x)) % camSrc.length] + '\');"><i>CAM ' + pad(((Number(inc.id.slice(1)) + i * 3) % 40) + 1) + '</i></span>')
          .join('');
      }

      // what can be done now
      act.innerHTML = '';
      const add = (label, ic, kind, fn, extra) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'pf-cmd-btn is-' + kind + ' al-corner al-border al-corner-all-6 al-border-1';
        b.innerHTML = '<i class="bi ' + ic + '" aria-hidden="true"></i><span>' + label + '</span>' + (extra || '');
        b.addEventListener('click', () => {
          take();
          fn();
        });
        act.appendChild(b);
        return b;
      };
      if (inc.step === 0) add('Acknowledge', 'bi-hand-index-thumb', 'main', () => DO[0](inc));
      if (inc.step === 1) add('Open the cameras nearby', 'bi-camera-video', 'main', () => DO[1](inc));
      if (inc.step === 2)
        inc.patrols.forEach((p, i) =>
          add(p.id, 'bi-shield-check', i ? 'step' : 'main', () => DO[2](inc, p), '<em>' + p.min + ' min</em>')
        );
      if (inc.step === 3) {
        NOTIFY.forEach(([k, ic, , short]) => {
          const b = add(short, ic, 'toggle', () => {
            inc.notified = inc.notified.includes(k) ? inc.notified.filter((x) => x !== k) : inc.notified.concat(k);
            render();
          });
          b.setAttribute('aria-pressed', String(inc.notified.includes(k)));
        });
        add('Send', 'bi-broadcast', 'main', () => DO[3](inc));
      }
      if (inc.step === 4) add('Resolve', 'bi-check2-circle', 'ok', () => DO[4](inc));
      if (inc.step >= 5) {
        const next = incidents.find((i) => i.step < 5);
        add(next ? 'Next alert' : 'Waiting for alerts', 'bi-arrow-right-circle', 'step', () => {
          if (next) current = next;
          render();
        });
      }
      if (kAvg) kAvg.textContent = (times.reduce((a, b) => a + b, 0) / times.length).toFixed(0);
    }

    const times = [9, 12, 7];
    const DO = [
      (inc) => go(inc, 1, 'Acknowledged', 'By the control room operator on duty'),
      (inc) => go(inc, 2, 'Checked the cameras', '3 cameras within 300 m, live'),
      (inc, p) => {
        inc.patrol = p || inc.patrols[0];
        go(inc, 3, 'Dispatched ' + inc.patrol.id, inc.patrol.km + ' km away · ETA ' + inc.patrol.min + ' min');
      },
      (inc) => {
        if (!inc.notified.length) inc.notified = ['buses', 'building'];
        go(inc, 4, 'Notified ' + inc.notified.length + (inc.notified.length > 1 ? ' groups' : ' group'), inc.notified.map((n) => NOTIFY.find((x) => x[0] === n)[2]).join(', ') + ', in real time');
      },
      (inc) => {
        resolved += 1;
        const mins = Math.max(4, Math.round((clock.getTime() - inc.t0) / 60000));
        times.push(mins);
        go(inc, 5, 'Resolved', inc.patrol.id + ' on site · response ' + mins + ' min');
      },
    ];
    const STEPNAME = ['Acknowledge', 'Cameras', 'Dispatch', 'Notify', 'Resolve'];

    // a tab: forward, the steps between are done the usual way (nearest patrol, buses and the building warned);
    // back, the response steps back to that point, and the log says so
    function jump(inc, i) {
      if (!inc) return;
      if (i > inc.step) {
        while (inc.step < i) DO[inc.step](inc);
        return;
      }
      if (i === inc.step) return;
      if (inc.step >= 5) resolved -= 1;
      inc.step = i;
      if (i <= 2) inc.patrol = null;
      if (i <= 3) inc.notified = [];
      entry(inc, 'Back to ' + STEPNAME[i].toLowerCase(), 'Reopened by the operator', 'new');
      render();
    }
    function go(inc, step, what, detail) {
      tick(1 + Math.floor(Math.random() * 4));
      inc.step = step;
      entry(inc, what, detail, step >= 5 ? 'ok' : 'step');
      render();
    }

    // the demo: works the current alert step by step, picks the nearest patrol, and new alerts keep coming
    let user = false;
    const take = () => {
      if (!user) play.hold(1e9);
      user = true;
    };
    let beat = 0;
    const play = autoplay(box, 1700, () => {
      beat += 1;
      if (beat % 4 === 0) arrive(false);
      let inc = current;
      if (!inc || inc.step >= 5) {
        inc = incidents.find((i) => i.step < 5);
        if (!inc) return arrive(false);
        current = inc;
        return render();
      }
      const b = $('.pf-cmd-btn.is-main', act) || $('.pf-cmd-btn', act);
      if (b) b.click();
      user = false;
      play.hold(0);
    });
    // a fresh alert now and then even when it's yours: the room never sleeps
    setInterval(() => {
      if (user && document.visibilityState === 'visible' && box.getBoundingClientRect().top < innerHeight) arrive(false);
    }, 14000);

    arrive(true);
    arrive(true);
    arrive(true);
    current = incidents[0];
    entry(current, 'New alert: ' + current.type[0], current.place[0] + ', ' + current.place[1] + ' · ' + current.type[3], 'new');
    render();
  });

  // -------------------------
  // Raise your hand (data-pf-hand): both sides of the app at once. The customer (left) sees the vendors near
  // them by category and distance, opens one (its items, schedule and reviews), picks what they want and raises
  // a hand. The vendor (right) gets it on their phone with the distance and the list, and accepts or says not
  // now. On the map (middle) the vendor drives over and stops at the customer's spot. Plays on its own while in
  // view; any click hands it to you
  // -------------------------
  $$('[data-pf-hand]').forEach((box) => {
    const $in = (s) => $(s, box);
    const chips = $$('[data-pf-hand-cat]', box);
    const list = $in('[data-pf-hand-list]');
    const det = $in('[data-pf-hand-detail]');
    const map = $in('[data-pf-hand-map]');
    const route = $in('[data-pf-hand-route]');
    const phone = $in('[data-pf-hand-vendor]');
    const log = $in('[data-pf-hand-log]');
    if (!list || !det || !map || !phone) return;

    const SCHEDULE = [['Al Nadha 1', '01:00 PM'], ['Al Nadha 2', '11:00 AM'], ['Al Qusais 1', '10:00 AM']];
    const REVIEWS = [
      ['Mohammad', 5, 'Fresh every morning, and he stops right outside our building.'],
      ['Abu Bilal', 4, 'Good prices. I raise my hand from the balcony and he waits.'],
      ['Yusuf Shams', 5, 'Knowing his schedule means I never miss him on Fridays.'],
    ];
    // [id, name, kind, category, rating, metres, initials, colour, items [name, price]]
    const VENDORS = [
      ['vf', 'Veg Farmer', 'Kart', 'veg', 4.3, 67, 'VF', '63, 178, 72', [['Tomato', '$1.2 / kg'], ['Beans', '$1.2 / kg'], ['Broccoli', '$1.2 / kg'], ['Onion', '$1.2 / kg'], ['Potato', '$1.2 / kg'], ['Ladyfinger', '$1.2 / kg']]],
      ['ve', 'Vegease', 'Kart', 'veg', 4.5, 220, 'VE', '120, 200, 90', [['Broccoli', '$1.7 / kg'], ['Tomato', '$1.3 / kg'], ['Carrot', '$1.1 / kg'], ['Cucumber', '$1.0 / kg']]],
      ['nf', 'Nivi Fresh', 'Kart', 'fruit', 4.8, 245, 'NF', '255, 168, 30', [['Mango', '$2.4 / kg'], ['Banana', '$1.1 / kg'], ['Apple', '$1.8 / kg'], ['Orange', '$1.4 / kg']]],
      ['bc', 'Burgers & co.', 'Truck', 'food', 4.9, 220, 'BC', '255, 48, 72', [['Classic burger', '$4.5'], ['Chicken burger', '$4.0'], ['Fries', '$1.5'], ['Lemonade', '$1.2']]],
      ['fc', 'Fish & Chips', 'Truck', 'food', 4.7, 230, 'FC', '56, 160, 255', [['Fish & chips', '$5.0'], ['Calamari', '$4.5'], ['Coleslaw', '$1.2']]],
      ['ta', 'Tacos', 'Truck', 'food', 4.6, 241, 'TA', '255, 199, 0', [['Beef tacos', '$3.5'], ['Chicken tacos', '$3.2'], ['Nachos', '$2.5']]],
    ].map(([id, name, kind, cat, rate, m, ini, rgb, items], i) => {
      // on the map: around the customer, as far as they really are (the ring is 300 m)
      const a = -2.2 + i * 1.05;
      const r = (m / 300) * 34;
      return { id, name, kind, cat, rate, m, ini, rgb, items, x: 50 + Math.cos(a) * r, y: 54 + Math.sin(a) * r * 0.8, moving: i % 3 !== 2 };
    });
    // a raised hand, as on the product's yellow button
    const HAND = '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path fill="currentColor" d="M8.5 3.5a1.3 1.3 0 0 1 2.6 0V10h.6V2.6a1.3 1.3 0 0 1 2.6 0V10h.6V3.8a1.3 1.3 0 0 1 2.6 0V11h.5V6.6a1.3 1.3 0 0 1 2.6 0v7.9c0 4.2-2.9 7.5-7 7.5-2.6 0-4.4-1.2-5.8-3.3L4 13.9a1.4 1.4 0 0 1 2.2-1.7l2.3 2.6V3.5z"/></svg>';
    const ME = { x: 50, y: 54, name: 'Abu Bilal Azad' };
    const s = { cat: 'all', sel: null, tab: 'items', picks: [], state: 'idle', vx: 0, vy: 0 };
    let user = false;
    let timers = [];
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    const clear = () => {
      timers.forEach(clearTimeout);
      timers = [];
    };
    const stars = (n) => '<span class="pf-hand-stars" aria-label="' + n + ' out of 5">' + '★★★★★'.slice(0, Math.round(n)) + '<i>' + '★★★★★'.slice(Math.round(n)) + '</i></span>';
    const av = (v) => '<span class="pf-hand-av" style="--c: ' + v.rgb + ';">' + v.ini + '</span>';
    const vend = () => VENDORS.find((v) => v.id === s.sel);

    function entry(icon, what, detail, kind) {
      if (!log) return;
      const li = document.createElement('li');
      li.className = 'pf-hand-entry is-' + kind;
      li.innerHTML = '<i class="bi ' + icon + '" aria-hidden="true"></i><div><b>' + what + '</b><span>' + detail + '</span></div>';
      log.prepend(li);
      $$('li', log).slice(3).forEach((el) => el.remove()); // the latest three: the phone never needs to scroll
    }

    function render() {
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.pfHandCat === s.cat)));
      const v = vend();

      // near you: by distance, in the chosen category
      list.innerHTML = '';
      // every vendor stays listed, closest first; the ones outside the category step back
      VENDORS.slice()
        .sort((a, b) => (s.cat === 'all' || a.cat === s.cat ? 0 : 1) - (s.cat === 'all' || b.cat === s.cat ? 0 : 1) || a.m - b.m)
        .forEach((x) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'pf-hand-row al-corner al-border al-corner-all-6 al-border-1' + (x.id === s.sel ? ' is-on' : '') + (s.cat === 'all' || x.cat === s.cat ? '' : ' is-dim');
          b.innerHTML = av(x) + '<span><b>' + x.name + '</b><small>' + stars(x.rate) + ' ' + x.rate + ' · ' + x.kind + '</small></span><em><i class="bi bi-geo-alt"></i>' + x.m + ' m</em>';
          b.setAttribute('aria-pressed', String(x.id === s.sel));
          b.addEventListener('click', () => {
            take();
            pick(x.id);
          });
          list.appendChild(b);
        });

      // the vendor's page: items, schedule, reviews, and the hand
      if (!v) {
        det.innerHTML = '<p class="pf-hand-empty">' + HAND + 'Pick a vendor near you, then raise your hand.</p>';
      } else {
        const tabs = [['items', 'Items list'], ['schedule', 'Schedule'], ['review', 'Review']]
          .map(([k, l]) => '<button type="button" data-tab="' + k + '" aria-pressed="' + (s.tab === k) + '">' + l + '</button>')
          .join('');
        let body = '';
        if (s.tab === 'items')
          body = '<ul class="pf-hand-items">' + v.items.map(([n, p]) => '<li><button type="button" data-item="' + n + '" aria-pressed="' + s.picks.includes(n) + '"><span>' + n + '</span><small>' + p + '</small><i aria-hidden="true"></i></button></li>').join('') + '</ul>';
        if (s.tab === 'schedule')
          body = '<ul class="pf-hand-sched">' + SCHEDULE.map(([p, t], i) => '<li' + (i ? '' : ' class="is-now"') + '><i aria-hidden="true"></i><span>' + p + '</span><b>' + t + '</b></li>').join('') + '</ul>';
        if (s.tab === 'review')
          body = '<ul class="pf-hand-rev">' + REVIEWS.map(([n, k, t]) => '<li><b>' + n + ' ' + stars(k) + '</b><span>' + t + '</span></li>').join('') + '</ul>';
        const up = s.state === 'raised' || s.state === 'coming';
        const label = s.state === 'raised' ? 'Hand raised · waiting' : s.state === 'coming' ? 'On the way to you' : s.state === 'here' ? 'Stopped at your spot' : 'Raise your hand';
        det.innerHTML =
          '<div class="pf-hand-head">' + av(v) + '<span><b>' + v.name + '</b><small>' + stars(v.rate) + ' ' + v.rate + ' · ' + v.m + ' m</small></span><em class="' + (v.moving ? 'is-moving' : '') + '">' + (v.moving ? 'Moving' : 'Parked') + '</em></div>' +
          '<div class="pf-hand-tabs" role="group" aria-label="Vendor">' + tabs + '</div>' +
          '<div class="pf-hand-body">' + body + '</div>' +
          '<button type="button" class="pf-hand-raise al-corner al-corner-all-6' + (up ? ' is-up' : '') + (s.state === 'here' ? ' is-here' : '') + '" data-raise' + (s.state !== 'idle' && s.state !== 'here' ? ' disabled' : '') + '>' + HAND + label + (s.state === 'idle' && s.picks.length ? '<small>' + s.picks.length + ' item' + (s.picks.length > 1 ? 's' : '') + '</small>' : '') + '</button>';
        $$('[data-tab]', det).forEach((b) => b.addEventListener('click', () => {
          take();
          s.tab = b.dataset.tab;
          render();
        }));
        $$('[data-item]', det).forEach((b) => b.addEventListener('click', () => {
          take();
          toggle(b.dataset.item);
        }));
        const r = $('[data-raise]', det);
        if (r) r.addEventListener('click', () => {
          take();
          raise();
        });
      }

      // the map: the pins are made once and moved, so a vendor drives over on a CSS transition
      VENDORS.forEach((x) => {
        if (!x.pin) {
          x.pin = document.createElement('span');
          x.pin.className = 'pf-hand-pin is-vendor';
          x.pin.style.setProperty('--c', x.rgb);
          x.pin.innerHTML = av(x) + '<span class="pf-hand-tag"><b>' + x.name + '</b><small>★ ' + x.rate + ' · ' + x.m + ' m</small></span>';
          x.pin.addEventListener('click', () => {
            take();
            pick(x.id);
          });
          map.appendChild(x.pin);
        }
        const sel = x.id === s.sel;
        const shown = s.cat === 'all' || x.cat === s.cat;
        const at = sel && s.state !== 'idle' ? { x: s.vx, y: s.vy } : x;
        x.pin.classList.toggle('is-on', sel);
        x.pin.classList.toggle('is-dim', !shown);
        x.pin.style.left = at.x + '%';
        x.pin.style.top = at.y + '%';
      });
      if (!ME.pin) {
        ME.pin = document.createElement('span');
        ME.pin.className = 'pf-hand-pin is-me';
        ME.pin.style.left = ME.x + '%';
        ME.pin.style.top = ME.y + '%';
        ME.pin.innerHTML = '<i class="bi bi-geo-alt-fill" aria-hidden="true"></i><span class="pf-hand-hand" aria-hidden="true">' + HAND + '</span>';
        map.appendChild(ME.pin);
      }
      ME.pin.classList.toggle('is-up', s.state === 'raised' || s.state === 'coming');
      if (route) route.innerHTML = v && (s.state === 'coming' || s.state === 'raised') ? '<line x1="' + v.x + '" y1="' + v.y + '" x2="' + ME.x + '" y2="' + ME.y + '" class="' + (s.state === 'coming' ? 'is-go' : '') + '"/>' : '';

      // the vendor's phone
      const n = $('[data-pf-hand-note]', phone);
      const st = $('[data-pf-hand-status]', phone);
      const who = $('[data-pf-hand-who]', phone);
      if (who) who.textContent = v ? v.name : 'Veg Farmer';
      if (n) {
        if (s.state === 'raised') {
          n.hidden = false;
          n.innerHTML =
            '<div class="pf-hand-noti"><span class="pf-hand-av" style="--c: 255, 48, 72;">AB</span><span><b>' + ME.name + ' raised a hand</b><small>' + v.m + ' m away · Al Nadha 2</small></span></div>' +
            '<p>' + (s.picks.length ? 'Wants: ' + s.picks.join(', ') : 'Wants to see what you have') + '</p>' +
            '<div class="pf-hand-acts"><button type="button" data-accept class="al-corner al-corner-all-6"><i class="bi bi-check2"></i>On my way</button><button type="button" data-decline class="al-corner al-corner-all-6">Not now</button></div>';
          $('[data-accept]', n).addEventListener('click', () => {
            take();
            accept();
          });
          $('[data-decline]', n).addEventListener('click', () => {
            take();
            decline();
          });
        } else n.hidden = true;
      }
      if (st) {
        st.dataset.state = s.state;
        st.textContent = s.state === 'coming' ? 'Driving to ' + ME.name.split(' ')[0] + ' · ' + Math.max(1, Math.round(v.m / 70)) + ' min' : s.state === 'here' ? 'Stopped · selling' : s.state === 'raised' ? 'A hand is up nearby' : 'Moving · waiting for hands';
      }
    }

    function pick(id) {
      if (s.state === 'raised' || s.state === 'coming') return;
      s.sel = id;
      s.picks = [];
      s.tab = 'items';
      s.state = 'idle';
      render();
    }

    function toggle(item) {
      if (s.state === 'raised' || s.state === 'coming') return;
      s.picks = s.picks.includes(item) ? s.picks.filter((x) => x !== item) : s.picks.concat(item);
      if (s.state === 'here') s.state = 'idle';
      render();
    }

    function raise() {
      const v = vend();
      if (!v) return;
      s.state = 'raised';
      s.vx = v.x;
      s.vy = v.y;
      entry('bi-hand-index-thumb', 'Hand raised for ' + v.name, (s.picks.length ? s.picks.join(', ') : 'Anything fresh') + ' · ' + v.m + ' m away', 'up');
      render();
    }

    function accept() {
      const v = vend();
      s.state = 'coming';
      entry('bi-truck', v.name + ' is on the way', 'About ' + Math.max(1, Math.round(v.m / 70)) + ' min · stopping at your spot', 'go');
      render();
      // drive over: the pin moves on a CSS transition
      requestAnimationFrame(() => {
        // pull up just to the right of the customer's pin, so both stay in view
        s.vx = ME.x + 9;
        s.vy = ME.y + 2;
        render();
      });
      later(() => {
        s.state = 'here';
        entry('bi-geo-alt-fill', v.name + ' stopped at your spot', 'Pay on the spot · rate them after', 'here');
        render();
      }, 2600);
    }

    function decline() {
      const v = vend();
      const next = VENDORS.filter((x) => x.cat === v.cat && x.id !== v.id).sort((a, b) => a.m - b.m)[0];
      s.state = 'idle';
      entry('bi-x-circle', v.name + ' can’t stop now', next ? 'Try ' + next.name + ', ' + next.m + ' m away' : 'Check the schedule for later today', 'no');
      render();
    }

    chips.forEach((c) => c.addEventListener('click', () => {
      take();
      if (s.state === 'raised' || s.state === 'coming') return;
      s.cat = c.dataset.pfHandCat;
      const v = vend();
      if (v && s.cat !== 'all' && v.cat !== s.cat) {
        s.sel = null;
        s.state = 'idle';
      }
      render();
    }));

    const take = () => {
      if (user) return;
      user = true;
      play.hold(1e9);
    };

    // the demo
    const SCRIPT = [
      () => {
        s.cat = 'veg';
        render();
      },
      () => pick('vf'),
      () => toggle('Tomato'),
      () => toggle('Onion'),
      () => raise(),
      () => accept(),
      () => {},
      () => {
        s.tab = 'schedule';
        render();
      },
      () => {
        s.tab = 'review';
        render();
      },
      () => {
        Object.assign(s, { cat: 'all', sel: null, tab: 'items', picks: [], state: 'idle' });
        render();
      },
    ];
    let step = 0;
    render();
    const play = autoplay(box, 1800, () => {
      if (user) return;
      const fn = SCRIPT[step % SCRIPT.length];
      step += 1;
      fn();
      user = false;
    });
  });

  // -------------------------
  // Widgets and builder (data-pf-wbx): two tabs in one card, the widget builder and the page-builder steps.
  // Arrow keys move between tabs; a hidden pane's autoplay pauses on its own (it is out of view)
  // -------------------------
  $$('[data-pf-wbx]').forEach((box) => {
    const tabs = $$('[data-pf-wbx-tab]', box);
    const pane = (t) => document.getElementById(t.getAttribute('aria-controls'));
    function select(tab, focus) {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        const p = pane(t);
        if (!p) return;
        p.hidden = !on;
        p.classList.remove('is-in');
        if (on) {
          void p.offsetWidth;
          p.classList.add('is-in');
        }
      });
      if (focus) tab.focus();
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    }
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(tab));
      tab.addEventListener('keydown', (e) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        select(tabs[(i + d + tabs.length) % tabs.length], true);
      });
    });
    $$('[data-pf-wbx-go]', box).forEach((go) =>
      go.addEventListener('click', () => {
        const tab = tabs.find((t) => t.dataset.pfWbxTab === go.dataset.pfWbxGo);
        if (!tab) return;
        select(tab, true);
        box.scrollIntoView({ behavior: motionOK() ? 'smooth' : 'auto', block: 'start' });
      })
    );
  });

  // -------------------------
  // Widget builder (data-pf-wb): a working copy of the drag-and-drop builder behind My Space and personal pages.
  // A widget from the panel goes onto the page with a click, or dragged to where it should sit; a widget on the
  // page drags to a new place, and its x takes it off. The columns switch between one, two and three, and preview
  // hides the builder's handles. The first time it comes into view it adds one widget by itself, to show how it works
  // -------------------------
  $$('[data-pf-wb]').forEach((box) => {
    const grid = $('[data-pf-wb-grid]', box);
    const count = $('[data-pf-wb-count]', box);
    const tools = $$('[data-pf-wb-add]', box);
    const tpl = (name) => $('template[data-pf-wb-tpl="' + name + '"]', box);
    const label = (name) => (tools.find((t) => t.dataset.pfWbAdd === name) || { textContent: name }).textContent.trim();
    if (!grid) return;
    let dragging = null; // the widget being moved, or the name of the one being added
    let touched = false;
    const mark = document.createElement('div');
    mark.className = 'pf-wb-mark';

    const update = () => {
      const n = $$('.pf-wb-item', grid).length;
      if (count) count.textContent = n;
      box.classList.toggle('is-empty', n === 0);
      tools.forEach((t) => t.classList.toggle('is-used', !!$('.pf-wb-item[data-pf-wb-name="' + t.dataset.pfWbAdd + '"]', grid)));
    };

    // a widget on the page: a bar with its handle, name and x, then the widget itself
    function make(name) {
      const t = tpl(name);
      if (!t) return null;
      const item = document.createElement('div');
      item.className = 'pf-wb-item';
      item.dataset.pfWbName = name;
      item.draggable = true;
      item.innerHTML =
        '<div class="pf-wb-bar"><i class="bi bi-grip-vertical" aria-hidden="true"></i><span>' + label(name) +
        '</span><button type="button" class="pf-wb-x" aria-label="Remove ' + label(name) + '"><i class="bi bi-x"></i></button></div>';
      item.appendChild(t.content.cloneNode(true));
      $('.pf-wb-x', item).addEventListener('click', () => {
        touched = true;
        item.classList.add('is-leaving');
        const gone = () => {
          item.remove();
          update();
        };
        if (motionOK()) setTimeout(gone, 260);
        else gone();
      });
      item.addEventListener('dragstart', (e) => {
        dragging = item;
        item.classList.add('is-dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', name);
      });
      item.addEventListener('dragend', () => {
        item.classList.remove('is-dragging');
        dragging = null;
        mark.remove();
      });
      return item;
    }

    function add(name, before, scroll) {
      const item = make(name);
      if (!item) return;
      grid.insertBefore(item, before || null);
      if (motionOK()) {
        item.classList.add('is-new');
        setTimeout(() => item.classList.remove('is-new'), 1400);
      }
      update();
      // bring it into view inside the page (the page itself doesn't move)
      const page = grid.closest('.pf-wb-page');
      if (scroll && page) page.scrollTo({ top: Math.max(0, item.offsetTop - 60), behavior: motionOK() ? 'smooth' : 'auto' });
      // on a phone the panel sits above the page: bring the page into view to show what was added
      if (scroll && page && window.innerWidth < 992 && page.getBoundingClientRect().top > window.innerHeight * 0.5) {
        page.closest('.pf-wb-frame').scrollIntoView({ behavior: motionOK() ? 'smooth' : 'auto', block: 'start' });
      }
    }

    // where a drop lands: before the widget nearest the pointer
    const target = (x, y) => {
      let best = null;
      let bestD = Infinity;
      $$('.pf-wb-item', grid).forEach((it) => {
        if (it === dragging) return;
        const r = it.getBoundingClientRect();
        const d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
        if (d < bestD) {
          bestD = d;
          best = it;
        }
      });
      if (!best) return null;
      const r = best.getBoundingClientRect();
      const after = grid.dataset.cols === '1' ? y > r.top + r.height / 2 : x > r.left + r.width / 2;
      return after ? best.nextElementSibling : best;
    };

    tools.forEach((t) => {
      t.addEventListener('click', () => {
        touched = true;
        add(t.dataset.pfWbAdd, null, true);
      });
      t.addEventListener('dragstart', (e) => {
        dragging = t.dataset.pfWbAdd;
        e.dataTransfer.effectAllowed = 'copy';
        e.dataTransfer.setData('text/plain', dragging);
        box.classList.add('is-dropping');
      });
      t.addEventListener('dragend', () => {
        dragging = null;
        box.classList.remove('is-dropping');
        mark.remove();
      });
    });

    grid.addEventListener('dragover', (e) => {
      if (!dragging) return;
      e.preventDefault();
      const before = target(e.clientX, e.clientY);
      if (before !== mark) grid.insertBefore(mark, before);
    });
    grid.addEventListener('dragleave', (e) => {
      if (!grid.contains(e.relatedTarget)) mark.remove();
    });
    grid.addEventListener('drop', (e) => {
      if (!dragging) return;
      e.preventDefault();
      touched = true;
      const before = mark.parentNode ? mark.nextElementSibling : null;
      mark.remove();
      if (typeof dragging === 'string') add(dragging, before, false);
      else {
        grid.insertBefore(dragging, before);
        dragging.classList.add('is-new');
        const it = dragging;
        setTimeout(() => it.classList.remove('is-new'), 900);
      }
      box.classList.remove('is-dropping');
    });

    // columns and preview
    $$('[data-pf-wb-cols]', box).forEach((b) =>
      b.addEventListener('click', () => {
        touched = true;
        grid.dataset.cols = b.dataset.pfWbCols;
        $$('[data-pf-wb-cols]', box).forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
      })
    );
    $$('[data-pf-wb-mode]', box).forEach((b) =>
      b.addEventListener('click', () => {
        touched = true;
        box.classList.toggle('is-preview', b.dataset.pfWbMode === 'preview');
        $$('[data-pf-wb-mode]', box).forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
      })
    );

    // the page starts with what an employee's space usually has
    (grid.dataset.pfWbStart || '').split(',').filter(Boolean).forEach((n) => add(n.trim(), null, false));
    update();

    if ('IntersectionObserver' in window) {
      let demoed = false;
      new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting || demoed || !motionOK()) return;
        demoed = true;
        setTimeout(() => {
          const t = tools.find((x) => 'pfWbDemo' in x.dataset);
          if (touched || !t) return;
          t.classList.add('is-pressed');
          setTimeout(() => t.classList.remove('is-pressed'), 500);
          add(t.dataset.pfWbAdd, null, true);
        }, 1200);
      }, { threshold: 0.4 }).observe(box);
    }
  });

  // -------------------------
  // Space themes (data-pf-themer): each swatch dresses the profile banner on the real My Space screen in that
  // theme (the banner's own export, laid over the screen where the banner sits). The new banner wipes in from
  // the side. Plays through the themes while in view; a pick holds it
  // -------------------------
  $$('[data-pf-themer]').forEach((box) => {
    const picks = $$('[data-pf-theme-pick]', box);
    const layer = $('[data-pf-theme-layer]', box);
    const name = $('[data-pf-theme-name]', box);
    const tag = $('[data-pf-theme-tag]', box);
    if (!picks.length || !layer) return;
    let i = Math.max(0, picks.findIndex((p) => p.getAttribute('aria-pressed') === 'true'));
    let held = false;
    let timer = 0;

    const show = (k, wipe) => {
      i = (k + picks.length) % picks.length;
      const p = picks[i];
      picks.forEach((b) => b.setAttribute('aria-pressed', String(b === p)));
      box.style.setProperty('--pf-theme', p.dataset.pfThemeColor || 'var(--pf-accent)');
      if (name) name.textContent = p.dataset.pfThemeName;
      if (tag) tag.textContent = p.dataset.pfThemeName;
      const next = new Image();
      next.onload = () => {
        layer.src = p.dataset.pfThemeSrc;
        layer.alt = 'Profile banner in the ' + p.dataset.pfThemeName + ' theme';
        if (!wipe || !motionOK() || !layer.animate) return;
        layer.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 700, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
      };
      next.src = p.dataset.pfThemeSrc;
    };

    // inside the widget builder, the banner sits at the top of a page that scrolls: bring it back into view
    const page = $('.pf-wb-page', box);
    picks.forEach((p, k) =>
      p.addEventListener('click', () => {
        held = true;
        clearInterval(timer);
        show(k, true);
        if (page && page.scrollTop > 0) page.scrollTo({ top: 0, behavior: motionOK() ? 'smooth' : 'auto' });
      })
    );
    show(i, false);

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        clearInterval(timer);
        if (!entry.isIntersecting || held || !motionOK()) return;
        timer = setInterval(() => show(i + 1, true), 2600);
      }, { threshold: 0.4 }).observe(box);
    }
  });

  // -------------------------
  // Asset field (hero canvas): inventory boxes drift at three depths. The pointer is a scanner: boxes near it
  // light up in their status colour and the nearest one shows its tag; a click sends a scan pulse that ticks off
  // every box it crosses. Without a pointer (touch), a scan line sweeps the field now and then.
  // Statuses and the tag prefix come from data-pf-field-labels / data-pf-field-prefix
  // -------------------------
  function initField(canvas) {
    const ctx = canvas.getContext('2d');
    const host = canvas.parentElement;
    const labels = (canvas.dataset.pfFieldLabels || 'In store|In use|Damaged|Expired').split('|');
    const prefix = canvas.dataset.pfFieldPrefix || 'AS-';
    const colors = ['79, 142, 247', '47, 227, 140', '255, 107, 107', '246, 194, 62'];
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    const SCAN_R = 150;
    const still = !motionOK();
    const pointer = { x: 0, y: 0, active: false, t: 0 };
    const pulses = [];
    const sweep = { y: -1, start: 0, next: performance.now() + 1800 };
    let w = 0;
    let h = 0;
    let boxes = [];
    let raf = 0;
    let visible = false;

    function build() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(120, (w * h) / 14000));
      boxes = Array.from({ length: count }, () => {
        const z = [0.45, 0.7, 1][Math.floor(Math.random() * 3)];
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          z,
          r: (6 + Math.random() * 7) * z,
          vx: (Math.random() - 0.5) * 0.08 * z,
          vy: -(0.08 + Math.random() * 0.14) * z,
          s: Math.floor(Math.random() * labels.length),
          id: prefix + (1000 + Math.floor(Math.random() * 9000)),
          glow: 0,
          check: 0,
        };
      });
    }

    const corner = (b, deg) => [b.x + Math.cos((deg * Math.PI) / 180) * b.r, b.y + Math.sin((deg * Math.PI) / 180) * b.r];

    // an isometric box: hexagon outline, top face, and the three inner edges
    function drawBox(b) {
      const c = colors[b.s % colors.length];
      const lit = b.glow;
      const top = corner(b, -90);
      const tr = corner(b, -30);
      const tl = corner(b, 210);
      ctx.beginPath();
      [-90, -30, 30, 90, 150, 210].forEach((deg, k) => {
        const p = corner(b, deg);
        k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]);
      });
      ctx.closePath();
      ctx.lineWidth = 1;
      ctx.strokeStyle = lit > 0.02 ? 'rgba(' + c + ',' + (0.3 + lit * 0.7) + ')' : 'rgba(255, 255, 255,' + (0.05 + b.z * 0.09) + ')';
      ctx.stroke();
      if (lit > 0.02) {
        ctx.beginPath();
        ctx.moveTo(top[0], top[1]);
        ctx.lineTo(tr[0], tr[1]);
        ctx.lineTo(b.x, b.y);
        ctx.lineTo(tl[0], tl[1]);
        ctx.closePath();
        ctx.fillStyle = 'rgba(' + c + ',' + lit * 0.35 + ')';
        ctx.fill();
      }
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x, b.y + b.r);
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(tr[0], tr[1]);
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(tl[0], tl[1]);
      ctx.stroke();
      // ticked off by a scan pulse
      if (b.check > 0.02) {
        ctx.beginPath();
        ctx.moveTo(b.x + b.r * 0.9, b.y - b.r * 1.3);
        ctx.lineTo(b.x + b.r * 1.25, b.y - b.r * 0.95);
        ctx.lineTo(b.x + b.r * 1.9, b.y - b.r * 1.75);
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = 'rgba(47, 227, 140,' + b.check + ')';
        ctx.stroke();
      }
    }

    // the asset tag beside the box the scanner is on: id and status, on a cut-corner plate
    function drawTag(b) {
      const c = colors[b.s % colors.length];
      const text = b.id + '  ·  ' + labels[b.s % labels.length].toUpperCase();
      ctx.font = '10px ' + mono;
      const tw = ctx.measureText(text).width + 18;
      const x = b.x + b.r + 14;
      const y = b.y - b.r - 22;
      const k = 4;
      ctx.beginPath();
      ctx.moveTo(x + k, y);
      ctx.lineTo(x + tw - k, y);
      ctx.lineTo(x + tw, y + k);
      ctx.lineTo(x + tw, y + 20 - k);
      ctx.lineTo(x + tw - k, y + 20);
      ctx.lineTo(x + k, y + 20);
      ctx.lineTo(x, y + 20 - k);
      ctx.lineTo(x, y + k);
      ctx.closePath();
      ctx.fillStyle = 'rgba(6, 18, 42, 0.92)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(' + c + ', 0.8)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(b.x + b.r * 0.7, b.y - b.r * 0.7);
      ctx.lineTo(x, y + 10);
      ctx.stroke();
      ctx.fillStyle = 'rgb(' + c + ')';
      ctx.fillText(text, x + 9, y + 14);
    }

    function drawPulse(p, now) {
      const t = (now - p.t0) / 1100;
      if (t >= 1) return false;
      const r = 20 + t * 300;
      const k = r * 0.22;
      ctx.beginPath();
      ctx.moveTo(p.x - r + k, p.y - r);
      ctx.lineTo(p.x + r - k, p.y - r);
      ctx.lineTo(p.x + r, p.y - r + k);
      ctx.lineTo(p.x + r, p.y + r - k);
      ctx.lineTo(p.x + r - k, p.y + r);
      ctx.lineTo(p.x - r + k, p.y + r);
      ctx.lineTo(p.x - r, p.y + r - k);
      ctx.lineTo(p.x - r, p.y - r + k);
      ctx.closePath();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(' + getComputedStyle(host).getPropertyValue('--pf-accent-rgb') + ',' + (1 - t) * 0.8 + ')';
      ctx.stroke();
      // the ring is a square: a box is crossed when its larger offset matches the ring's half-size
      boxes.forEach((b) => {
        const d = Math.max(Math.abs(b.x - p.x), Math.abs(b.y - p.y));
        if (Math.abs(d - r) < 10) {
          b.check = 1;
          b.glow = 1;
        }
      });
      return true;
    }

    function frame(now) {
      raf = visible && !still ? requestAnimationFrame(frame) : 0;
      ctx.clearRect(0, 0, w, h);

      // idle sweep when nobody is pointing: a line passes down the field every few seconds
      const idle = !pointer.active || now - pointer.t > 3000;
      if (idle && sweep.y < 0 && now > sweep.next) sweep.start = now;
      sweep.y = idle && now >= sweep.start && now - sweep.start < 4200 ? ((now - sweep.start) / 4200) * (h + 80) - 40 : -1;
      if (sweep.y < 0 && now - sweep.start >= 4200 && sweep.next <= sweep.start) sweep.next = now + 3500;
      if (sweep.y >= 0) {
        const g = ctx.createLinearGradient(0, 0, w, 0);
        g.addColorStop(0, 'rgba(61, 139, 255, 0)');
        g.addColorStop(0.5, 'rgba(61, 139, 255, 0.35)');
        g.addColorStop(1, 'rgba(61, 139, 255, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, sweep.y, w, 1);
      }

      let nearest = null;
      let nearestD = Infinity;
      boxes.forEach((b) => {
        if (!still) {
          b.x += b.vx;
          b.y += b.vy;
          if (b.y < -20) {
            b.y = h + 20;
            b.x = Math.random() * w;
          }
          if (b.x < -20) b.x = w + 20;
          if (b.x > w + 20) b.x = -20;
        }
        let target = 0;
        if (pointer.active) {
          const d = Math.hypot(b.x - pointer.x, b.y - pointer.y);
          if (d < SCAN_R) target = 1 - d / SCAN_R;
          if (d < nearestD && b.z > 0.6) {
            nearestD = d;
            nearest = b;
          }
        }
        if (sweep.y >= 0) {
          const d = Math.abs(b.y - sweep.y);
          if (d < 36) target = Math.max(target, (1 - d / 36) * 0.9);
        }
        b.glow += (target - b.glow) * 0.14;
        b.check = Math.max(0, b.check - 0.01);
        drawBox(b);
      });

      for (let i = pulses.length - 1; i >= 0; i--) if (!drawPulse(pulses[i], now)) pulses.splice(i, 1);
      if (nearest && nearestD < SCAN_R * 0.55) drawTag(nearest);
    }

    const start = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      // over a button or link the cursor scans that instead, so the field steps back
      pointer.active = !e.target.closest('a, button, label, input');
      pointer.t = performance.now();
    });
    host.addEventListener('pointerleave', () => (pointer.active = false));
    host.addEventListener('pointerdown', (e) => {
      if (still || e.target.closest('a, button, [data-pf-zoom]')) return;
      const r = host.getBoundingClientRect();
      pulses.push({ x: e.clientX - r.left, y: e.clientY - r.top, t0: performance.now() });
    });

    build();
    if (still) frame(performance.now());
    let resizeRaf = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        build();
        if (still) frame(performance.now());
      });
    }).observe(host);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    }).observe(host);
  }

  // -------------------------
  // Day field (hero canvas, data-pf-field="days"): the background is a wall of calendars, one dot per day, months
  // laid out in weeks. The pointer reads the days near it: they light up in their status colour and the nearest
  // shows its date and status. A click punches in: a ripple marks the days it crosses present and stamps the time.
  // Without a pointer (touch), a "now" line sweeps across now and then
  // -------------------------
  function initDays(canvas) {
    const ctx = canvas.getContext('2d');
    const host = canvas.parentElement;
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    const STATUS = [
      { rgb: '47, 227, 140', text: (d) => 'IN 08:' + (40 + (d.seed % 20)) },
      { rgb: '255, 179, 71', text: (d) => 'LATE ' + (5 + (d.seed % 40)) + ' MIN' },
      { rgb: '255, 92, 92', text: () => 'ABSENT' },
      { rgb: '124, 132, 255', text: (d) => '+' + (1 + (d.seed % 3)) + '.' + (d.seed % 10) + 'H OVERTIME' },
    ];
    const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
    const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    const GAP = 26; // between days
    const MONTH_GAP = 30; // extra air between months
    const READ_R = 130;
    const still = !motionOK();
    const pointer = { x: 0, y: 0, active: false, t: 0 };
    const punches = [];
    const sweep = { x: -1, start: 0, next: performance.now() + 1500 };
    let w = 0;
    let h = 0;
    let days = [];
    let raf = 0;
    let visible = false;

    // months as real calendars (Monday first), tiled from the top left; weekends are rest days with no status
    function build() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      days = [];
      const mw = 7 * GAP + MONTH_GAP;
      const mh = 6 * GAP + MONTH_GAP;
      const cols = Math.ceil(w / mw) + 1;
      const rows = Math.ceil(h / mh) + 1;
      for (let my = 0; my < rows; my++) {
        for (let mx = 0; mx < cols; mx++) {
          const month = (my * cols + mx) % 12;
          const first = (new Date(2026, month, 1).getDay() + 6) % 7; // 0 = Monday
          const count = new Date(2026, month + 1, 0).getDate();
          for (let n = 0; n < count; n++) {
            const cell = first + n;
            const weekday = cell % 7;
            const seed = Math.floor(Math.random() * 1000);
            const roll = seed % 100;
            days.push({
              x: 16 + mx * mw + weekday * GAP,
              y: 16 + my * mh + Math.floor(cell / 7) * GAP,
              rest: weekday > 4,
              s: roll < 70 ? 0 : roll < 82 ? 1 : roll < 88 ? 2 : 3,
              label: DAYS[(weekday + 1) % 7] + ' ' + (n + 1) + ' ' + MONTHS[month],
              seed,
              glow: 0,
              mark: 0,
            });
          }
        }
      }
    }

    // a cut-corner plate with a line of mono text
    function plate(x, y, text, rgb) {
      ctx.font = '10px ' + mono;
      const tw = ctx.measureText(text).width + 18;
      const k = 4;
      ctx.beginPath();
      ctx.moveTo(x + k, y);
      ctx.lineTo(x + tw - k, y);
      ctx.lineTo(x + tw, y + k);
      ctx.lineTo(x + tw, y + 20 - k);
      ctx.lineTo(x + tw - k, y + 20);
      ctx.lineTo(x + k, y + 20);
      ctx.lineTo(x, y + 20 - k);
      ctx.lineTo(x, y + k);
      ctx.closePath();
      ctx.fillStyle = 'rgba(6, 10, 34, 0.92)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(' + rgb + ', 0.8)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = 'rgb(' + rgb + ')';
      ctx.fillText(text, x + 9, y + 14);
    }

    function drawDay(d) {
      const c = STATUS[d.s].rgb;
      const lit = d.glow;
      if (d.rest) {
        ctx.beginPath();
        ctx.arc(d.x, d.y, 1.6, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 1;
        ctx.stroke();
        return;
      }
      ctx.beginPath();
      ctx.arc(d.x, d.y, 1.4 + lit * 2.8, 0, Math.PI * 2);
      ctx.fillStyle = lit > 0.02 ? 'rgba(' + c + ',' + (0.3 + lit * 0.7) + ')' : 'rgba(255, 255, 255, 0.11)';
      ctx.fill();
      // just punched: a ring that fades
      if (d.mark > 0.02) {
        ctx.beginPath();
        ctx.arc(d.x, d.y, 6 + (1 - d.mark) * 6, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(47, 227, 140,' + d.mark * 0.8 + ')';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // a punch: three rings like a fingerprint pressed into the page, and the time stamped where it landed
    function drawPunch(p, now) {
      const t = (now - p.t0) / 1400;
      if (t >= 1) return false;
      const accent = getComputedStyle(host).getPropertyValue('--pf-accent-rgb');
      for (let k = 0; k < 3; k++) {
        const r = Math.max(0, t * 320 - k * 16);
        if (!r) continue;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(' + (k ? accent : '47, 227, 140') + ',' + (1 - t) * (0.7 - k * 0.2) + ')';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      const r0 = t * 320;
      days.forEach((d) => {
        if (d.rest) return;
        if (Math.abs(Math.hypot(d.x - p.x, d.y - p.y) - r0) < 9) {
          d.s = 0;
          d.glow = 1;
          d.mark = 1;
        }
      });
      ctx.globalAlpha = Math.min(1, (1 - t) * 3);
      plate(p.x + 14, p.y - 30, 'PUNCHED IN · ' + p.time, '47, 227, 140');
      ctx.globalAlpha = 1;
      return true;
    }

    function frame(now) {
      raf = visible && !still ? requestAnimationFrame(frame) : 0;
      ctx.clearRect(0, 0, w, h);

      // idle: a "now" line passes across the calendars every few seconds
      const idle = !pointer.active || now - pointer.t > 3000;
      if (idle && sweep.x < 0 && now > sweep.next) sweep.start = now;
      sweep.x = idle && now >= sweep.start && now - sweep.start < 5000 ? ((now - sweep.start) / 5000) * (w + 80) - 40 : -1;
      if (sweep.x < 0 && now - sweep.start >= 5000 && sweep.next <= sweep.start) sweep.next = now + 3500;
      if (sweep.x >= 0) {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, 'rgba(124, 132, 255, 0)');
        g.addColorStop(0.5, 'rgba(124, 132, 255, 0.35)');
        g.addColorStop(1, 'rgba(124, 132, 255, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(sweep.x, 0, 1, h);
      }

      let nearest = null;
      let nearestD = Infinity;
      days.forEach((d) => {
        let target = 0;
        if (!d.rest && pointer.active) {
          const dist = Math.hypot(d.x - pointer.x, d.y - pointer.y);
          if (dist < READ_R) target = 1 - dist / READ_R;
          if (dist < nearestD) {
            nearestD = dist;
            nearest = d;
          }
        }
        if (!d.rest && sweep.x >= 0) {
          const dist = Math.abs(d.x - sweep.x);
          if (dist < 30) target = Math.max(target, (1 - dist / 30) * 0.9);
        }
        d.glow += (target - d.glow) * 0.14;
        d.mark = Math.max(0, d.mark - 0.012);
        drawDay(d);
      });

      for (let i = punches.length - 1; i >= 0; i--) if (!drawPunch(punches[i], now)) punches.splice(i, 1);
      if (nearest && nearestD < READ_R * 0.4) {
        const st = STATUS[nearest.s];
        ctx.beginPath();
        ctx.moveTo(nearest.x + 4, nearest.y - 4);
        ctx.lineTo(nearest.x + 14, nearest.y - 18);
        ctx.strokeStyle = 'rgba(' + st.rgb + ', 0.8)';
        ctx.lineWidth = 1;
        ctx.stroke();
        plate(nearest.x + 14, nearest.y - 30, nearest.label + '  ·  ' + st.text(nearest), st.rgb);
      }
    }

    const start = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      // over a button or link the cursor scans that instead, so the field steps back
      pointer.active = !e.target.closest('a, button, label, input');
      pointer.t = performance.now();
    });
    host.addEventListener('pointerleave', () => (pointer.active = false));
    host.addEventListener('pointerdown', (e) => {
      if (still || e.target.closest('a, button, [data-pf-zoom]')) return;
      const r = host.getBoundingClientRect();
      const now = new Date();
      const time = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
      punches.push({ x: e.clientX - r.left, y: e.clientY - r.top, t0: performance.now(), time });
    });

    build();
    if (still) frame(performance.now());
    let resizeRaf = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        build();
        if (still) frame(performance.now());
      });
    }).observe(host);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    }).observe(host);
  }

  // -------------------------
  // Control heatmap (hero canvas, data-pf-field="controls"): a honeycomb of controls, each scored 0 to 5 in one of
  // four domains. The pointer is the auditor's lens: controls inside it show their score's colour, and the nearest
  // gives its id, score and status. A click validates: a pulse runs out and every control it crosses is checked.
  // Without a pointer (touch), a scan line sweeps across now and then
  // -------------------------
  function initControls(canvas) {
    const ctx = canvas.getContext('2d');
    const host = canvas.parentElement;
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    const LEVELS = ['255, 92, 92', '255, 122, 69', '255, 179, 71', '56, 189, 248', '47, 212, 196', '47, 227, 140']; // 0 to 5
    const DOMAINS = ['ITS', 'OTS', 'FRC', 'PHS'];
    const STATUSES = ['VALIDATED', 'VALIDATED', 'VALIDATED', 'SUBMITTED', 'SENT BACK'];
    const R = 13; // hexagon radius
    const STEP_X = Math.sqrt(3) * R + 3;
    const STEP_Y = 1.5 * R + 3;
    const READ_R = 140;
    const still = !motionOK();
    const pointer = { x: 0, y: 0, active: false, t: 0 };
    const pulses = [];
    const sweep = { x: -1, start: 0, next: performance.now() + 1500 };
    const grid = document.createElement('canvas'); // the resting honeycomb, drawn once per size
    let w = 0;
    let h = 0;
    let cells = [];
    let raf = 0;
    let visible = false;

    const hexPath = (c, x, y, r) => {
      c.beginPath();
      for (let k = 0; k < 6; k++) {
        const t = Math.PI / 6 + (k * Math.PI) / 3;
        c[k ? 'lineTo' : 'moveTo'](x + Math.cos(t) * r, y + Math.sin(t) * r);
      }
      c.closePath();
    };

    // rows of hexagons; each column band is a domain, and most controls sit around "defined"
    function build() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      [canvas, grid].forEach((c) => {
        c.width = Math.round(w * dpr);
        c.height = Math.round(h * dpr);
      });
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const g = grid.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.strokeStyle = 'rgba(255, 255, 255, 0.04)';
      g.lineWidth = 1;
      cells = [];
      const cols = Math.ceil(w / STEP_X) + 1;
      const rows = Math.ceil(h / STEP_Y) + 1;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * STEP_X + (r % 2 ? STEP_X / 2 : 0);
          const y = r * STEP_Y;
          const d = Math.min(3, Math.floor((c / cols) * 4));
          const roll = Math.random();
          const s = roll < 0.06 ? 0 : roll < 0.14 ? 1 : roll < 0.3 ? 2 : roll < 0.62 ? 3 : roll < 0.86 ? 4 : 5;
          cells.push({
            x,
            y,
            s,
            id: DOMAINS[d] + '-' + (1 + (r % 6)) + '.' + (1 + (c % 4)) + '.' + (1 + ((r + c) % 9)),
            status: STATUSES[Math.floor(Math.random() * STATUSES.length)],
            glow: 0,
            mark: 0,
          });
          hexPath(g, x, y, R);
          g.stroke();
        }
      }
    }

    // a cut-corner plate with a line of mono text
    function plate(x, y, text, rgb) {
      ctx.font = '10px ' + mono;
      const tw = ctx.measureText(text).width + 18;
      const k = 4;
      if (x + tw > w - 8) x -= tw + 28; // keep it on screen
      ctx.beginPath();
      ctx.moveTo(x + k, y);
      ctx.lineTo(x + tw - k, y);
      ctx.lineTo(x + tw, y + k);
      ctx.lineTo(x + tw, y + 20 - k);
      ctx.lineTo(x + tw - k, y + 20);
      ctx.lineTo(x + k, y + 20);
      ctx.lineTo(x, y + 20 - k);
      ctx.lineTo(x, y + k);
      ctx.closePath();
      ctx.fillStyle = 'rgba(6, 10, 34, 0.92)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(' + rgb + ', 0.8)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = 'rgb(' + rgb + ')';
      ctx.fillText(text, x + 9, y + 14);
    }

    // a validation pulse: two rings run out, and the controls they cross are checked
    function drawPulse(p, now) {
      const t = (now - p.t0) / 1500;
      if (t >= 1) return false;
      for (let k = 0; k < 2; k++) {
        const r = Math.max(0, t * 340 - k * 18);
        if (!r) continue;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(' + (k ? '56, 189, 248' : '47, 227, 140') + ',' + (1 - t) * (0.7 - k * 0.25) + ')';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      const r0 = t * 340;
      cells.forEach((c) => {
        if (c.status !== 'VALIDATED*' && Math.abs(Math.hypot(c.x - p.x, c.y - p.y) - r0) < 10) {
          c.status = 'VALIDATED*';
          c.glow = 1;
          c.mark = 1;
          p.count++;
        }
      });
      ctx.globalAlpha = Math.min(1, (1 - t) * 3);
      plate(p.x + 16, p.y - 32, 'VALIDATED · ' + p.count + ' CONTROLS', '47, 227, 140');
      ctx.globalAlpha = 1;
      return true;
    }

    function frame(now) {
      raf = visible && !still ? requestAnimationFrame(frame) : 0;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(grid, 0, 0, w, h);

      // idle: a scan line passes across the honeycomb every few seconds
      const idle = !pointer.active || now - pointer.t > 3000;
      if (idle && sweep.x < 0 && now > sweep.next) sweep.start = now;
      sweep.x = idle && now >= sweep.start && now - sweep.start < 5000 ? ((now - sweep.start) / 5000) * (w + 80) - 40 : -1;
      if (sweep.x < 0 && now - sweep.start >= 5000 && sweep.next <= sweep.start) sweep.next = now + 3500;
      if (sweep.x >= 0) {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, 'rgba(56, 189, 248, 0)');
        g.addColorStop(0.5, 'rgba(56, 189, 248, 0.35)');
        g.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(sweep.x, 0, 1, h);
      }

      // the lens
      if (pointer.active) {
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, READ_R * 0.92, 0, Math.PI * 2);
        ctx.setLineDash([3, 6]);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.setLineDash([]);
      }

      let nearest = null;
      let nearestD = Infinity;
      cells.forEach((c) => {
        let target = 0;
        if (pointer.active) {
          const dist = Math.hypot(c.x - pointer.x, c.y - pointer.y);
          if (dist < READ_R) target = 1 - dist / READ_R;
          if (dist < nearestD) {
            nearestD = dist;
            nearest = c;
          }
        }
        if (sweep.x >= 0) {
          const dist = Math.abs(c.x - sweep.x);
          if (dist < 34) target = Math.max(target, (1 - dist / 34) * 0.8);
        }
        c.glow += (target - c.glow) * 0.14;
        c.mark = Math.max(0, c.mark - 0.01);
        if (c.glow < 0.02 && c.mark < 0.02) return;
        const rgb = LEVELS[c.s];
        hexPath(ctx, c.x, c.y, R - 1);
        ctx.fillStyle = 'rgba(' + rgb + ',' + c.glow * 0.5 + ')';
        ctx.fill();
        ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.2 + c.glow * 0.7) + ')';
        ctx.lineWidth = 1;
        ctx.stroke();
        // just validated: a tick that fades
        if (c.mark > 0.02) {
          ctx.beginPath();
          ctx.moveTo(c.x - 4, c.y);
          ctx.lineTo(c.x - 1, c.y + 3);
          ctx.lineTo(c.x + 4, c.y - 3);
          ctx.strokeStyle = 'rgba(255, 255, 255,' + c.mark + ')';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      });

      for (let i = pulses.length - 1; i >= 0; i--) if (!drawPulse(pulses[i], now)) pulses.splice(i, 1);
      if (nearest && nearestD < R * 1.2) {
        const rgb = LEVELS[nearest.s];
        hexPath(ctx, nearest.x, nearest.y, R + 2);
        ctx.strokeStyle = 'rgb(' + rgb + ')';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(nearest.x + 8, nearest.y - 8);
        ctx.lineTo(nearest.x + 16, nearest.y - 20);
        ctx.strokeStyle = 'rgba(' + rgb + ', 0.8)';
        ctx.lineWidth = 1;
        ctx.stroke();
        plate(nearest.x + 16, nearest.y - 32, nearest.id + '  ·  SCORE ' + nearest.s + '  ·  ' + nearest.status.replace('*', ''), rgb);
      }
    }

    const start = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      // over a button or link the cursor scans that instead, so the lens steps back
      pointer.active = !e.target.closest('a, button, label, input, [data-pf-zoom]');
      pointer.t = performance.now();
    });
    host.addEventListener('pointerleave', () => (pointer.active = false));
    host.addEventListener('pointerdown', (e) => {
      if (still || e.target.closest('a, button, [data-pf-zoom]')) return;
      const r = host.getBoundingClientRect();
      pulses.push({ x: e.clientX - r.left, y: e.clientY - r.top, t0: performance.now(), count: 0 });
    });

    build();
    if (still) frame(performance.now());
    let resizeRaf = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        build();
        if (still) frame(performance.now());
      });
    }).observe(host);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    }).observe(host);
  }

  // -------------------------
  // Farmers' field (hero canvas, data-pf-field="network"): rows of young crops sway in the wind, and some of the
  // sprouts are farmers. The pointer is you: farmers near it link to you and the nearest says who they are. A click
  // posts: the post travels farmer to farmer, one hop at a time, and everyone it reaches likes it. Left alone, a
  // gust runs along the rows and now and then a farmer posts on their own
  // -------------------------
  function initNetwork(canvas) {
    const ctx = canvas.getContext('2d');
    const host = canvas.parentElement;
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    const NAMES = ['SUNIL PATIL', 'AYUB SHAIKH', 'KAVITA MORE', 'FARIDA PATHAN', 'RAMESH JADHAV', 'SALIM MULLA', 'VIJAY PAWAR', 'ZAINAB TAMBOLI', 'SUNITA GAIKWAD', 'JAVED SAYYED', 'ANIL SHINDE', 'NASREEN INAMDAR', 'MEENA CHAVAN', 'IMRAN BAGWAN', 'GANESH KALE', 'RUKSANA ATTAR', 'POOJA DESHMUKH', 'YUSUF KHAN', 'SURESH YADAV', 'RAJESH WAGH', 'ASHA BHOSALE'];
    const CROPS = ['ONION', 'SUGARCANE', 'SOYBEAN', 'COTTON', 'PADDY', 'TUR', 'GRAPES', 'CHICKPEA', 'WHEAT', 'POMEGRANATE'];
    const PLACES = ['NASHIK', 'AKLUJ', 'LATUR', 'SATARA', 'SOLAPUR', 'AKOLA', 'BEED', 'NARSINGHPUR', 'INDORE', 'JALGAON'];
    const GREEN = '61, 220, 90';
    const GOLD = '245, 197, 66';
    const ROW = 30; // between crop rows
    const STEP = 18; // between plants in a row
    const LINK_R = 160; // how far you reach
    const EDGE_R = 110; // farmers this close know each other
    const HOP_MS = 120;
    const still = !motionOK();
    const pointer = { x: 0, y: 0, active: false, t: 0 };
    const posts = [];
    const gust = { x: -1, start: 0, next: performance.now() + 1200 };
    const pick = (list) => list[Math.floor(Math.random() * list.length)];
    let nextAuto = performance.now() + 2600;
    let w = 0;
    let h = 0;
    let plants = [];
    let farmers = [];
    let raf = 0;
    let visible = false;

    // gently curved rows, a plant every few pixels; about one in twelve is a farmer
    function build() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      plants = [];
      farmers = [];
      posts.length = 0;
      const rows = Math.ceil(h / ROW) + 1;
      for (let r = 0; r < rows; r++) {
        for (let x = (r % 2) * (STEP / 2); x < w + STEP; x += STEP) {
          const p = { x, y: r * ROW + 12 + Math.sin(x * 0.006 + r * 0.7) * 9, phase: Math.random() * Math.PI * 2, glow: 0 };
          if (Math.random() < 0.08) {
            Object.assign(p, { farmer: true, name: pick(NAMES), crop: pick(CROPS), place: pick(PLACES), links: [], liked: 0 });
            farmers.push(p);
          }
          plants.push(p);
        }
      }
      // who knows whom
      farmers.forEach((a, i) => {
        for (let j = i + 1; j < farmers.length; j++) {
          const b = farmers[j];
          if (Math.hypot(a.x - b.x, a.y - b.y) < EDGE_R) {
            a.links.push(b);
            b.links.push(a);
          }
        }
      });
    }

    // a post spreads breadth first from the farmer who posted; an automatic one goes three hops
    function post(from, auto) {
      const hops = new Map([[from, 0]]);
      const queue = [from];
      const edges = [];
      const maxHop = auto ? 3 : 8;
      let far = 0;
      while (queue.length) {
        const f = queue.shift();
        const d = hops.get(f);
        if (d >= maxHop) continue;
        f.links.forEach((n) => {
          if (hops.has(n)) return;
          hops.set(n, d + 1);
          far = Math.max(far, d + 1);
          edges.push([f, n, d]);
          queue.push(n);
        });
      }
      posts.push({ from, hops: [...hops], edges, far, t0: performance.now(), auto, count: 0, seen: new Set() });
    }

    // a cut-corner plate with a line of mono text, kept inside the canvas
    function plate(x, y, text, rgb) {
      ctx.font = '10px ' + mono;
      const tw = ctx.measureText(text).width + 18;
      const k = 4;
      if (x + tw > w - 8) x -= tw + 24;
      ctx.beginPath();
      ctx.moveTo(x + k, y);
      ctx.lineTo(x + tw - k, y);
      ctx.lineTo(x + tw, y + k);
      ctx.lineTo(x + tw, y + 20 - k);
      ctx.lineTo(x + tw - k, y + 20);
      ctx.lineTo(x + k, y + 20);
      ctx.lineTo(x, y + 20 - k);
      ctx.lineTo(x, y + k);
      ctx.closePath();
      ctx.fillStyle = 'rgba(6, 18, 14, 0.92)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(' + rgb + ', 0.8)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = 'rgb(' + rgb + ')';
      ctx.fillText(text, x + 9, y + 14);
    }

    function heart(x, y, s) {
      ctx.beginPath();
      ctx.moveTo(x, y + s * 0.9);
      ctx.bezierCurveTo(x - s * 1.6, y - s * 0.2, x - s * 0.6, y - s * 1.4, x, y - s * 0.5);
      ctx.bezierCurveTo(x + s * 0.6, y - s * 1.4, x + s * 1.6, y - s * 0.2, x, y + s * 0.9);
      ctx.fill();
    }

    // the post's path so far; farmers it reaches light up and like it
    function drawPost(p, now) {
      const hp = (now - p.t0) / HOP_MS;
      const end = p.far + 1;
      const fade = hp > end ? Math.max(0, 1 - (hp - end) / 12) : 1;
      if (fade <= 0) return false;
      p.edges.forEach(([a, b, d]) => {
        if (hp <= d) return;
        const k = Math.min(1, hp - d);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k);
        ctx.strokeStyle = 'rgba(' + GREEN + ',' + (0.55 * fade * (1 - d / (p.far + 2))).toFixed(3) + ')';
        ctx.lineWidth = 1;
        ctx.stroke();
      });
      p.hops.forEach(([f, d]) => {
        if (hp < d || p.seen.has(f)) return;
        p.seen.add(f);
        f.glow = 1;
        if (f !== p.from) {
          f.liked = now;
          p.count++;
        }
      });
      if (!p.auto) {
        ctx.globalAlpha = fade;
        plate(p.from.x + 14, p.from.y - 32, 'POSTED · ' + p.count + ' FARMERS REACHED', GREEN);
        ctx.globalAlpha = 1;
      }
      return true;
    }

    function frame(now) {
      raf = visible && !still ? requestAnimationFrame(frame) : 0;
      ctx.clearRect(0, 0, w, h);

      // idle: a gust runs along the rows every few seconds, and now and then someone posts
      const idle = !pointer.active || now - pointer.t > 3000;
      if (idle && gust.x < 0 && now > gust.next) gust.start = now;
      gust.x = idle && now >= gust.start && now - gust.start < 4200 ? ((now - gust.start) / 4200) * (w + 200) - 100 : -1;
      if (gust.x < 0 && now - gust.start >= 4200 && gust.next <= gust.start) gust.next = now + 3200;
      if (idle && !still && now > nextAuto && !posts.length && farmers.length) {
        post(pick(farmers), true);
        nextAuto = now + 5200 + Math.random() * 2400;
      }

      // you, and the farmers you reach
      let nearest = null;
      let nearestD = Infinity;
      if (pointer.active) {
        farmers.forEach((f) => {
          const d = Math.hypot(f.x - pointer.x, f.y - pointer.y);
          if (d < nearestD) {
            nearestD = d;
            nearest = f;
          }
          if (d >= LINK_R) return;
          ctx.beginPath();
          ctx.moveTo(pointer.x, pointer.y);
          ctx.lineTo(f.x, f.y);
          ctx.strokeStyle = 'rgba(' + GREEN + ',' + ((1 - d / LINK_R) * 0.5).toFixed(3) + ')';
          ctx.lineWidth = 1;
          ctx.stroke();
        });
      }

      // the plants: the quiet ones in one path, the lit ones one by one
      const quiet = new Path2D();
      const lit = [];
      const t = now * 0.0015;
      plants.forEach((p) => {
        let a = Math.sin(t + p.x * 0.01 + p.phase * 0.2) * 0.18;
        let target = 0;
        if (gust.x >= 0) {
          const g = Math.exp(-(((p.x - gust.x) / 70) ** 2));
          a += g * 0.8;
          target = g * 0.55;
        }
        if (pointer.active) {
          const d = Math.hypot(p.x - pointer.x, p.y - pointer.y);
          if (d < LINK_R) target = Math.max(target, (1 - d / LINK_R) * (p.farmer ? 1 : 0.6));
        }
        p.glow += (target - p.glow) * 0.12;
        p.a = a;
        if (p.farmer) return;
        const tipX = Math.sin(a) * 5;
        const path = p.glow > 0.03 ? new Path2D() : quiet;
        path.moveTo(p.x - 3 + tipX, p.y - 4);
        path.lineTo(p.x, p.y);
        path.lineTo(p.x + 3 + tipX, p.y - 4);
        if (path !== quiet) lit.push([path, p.glow]);
      });
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(' + GREEN + ', 0.13)';
      ctx.stroke(quiet);
      lit.forEach(([path, g]) => {
        ctx.strokeStyle = 'rgba(' + GREEN + ',' + (0.13 + g * 0.7).toFixed(3) + ')';
        ctx.stroke(path);
      });

      for (let i = posts.length - 1; i >= 0; i--) if (!drawPost(posts[i], now)) posts.splice(i, 1);

      // farmers: a gold dot with a ring, and a heart that floats up when they like a post
      farmers.forEach((f) => {
        ctx.beginPath();
        ctx.arc(f.x, f.y - 2, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + GOLD + ',' + (0.35 + f.glow * 0.65).toFixed(3) + ')';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(f.x, f.y - 2, 5.5 + f.glow * 2, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(' + GOLD + ',' + (0.12 + f.glow * 0.5).toFixed(3) + ')';
        ctx.stroke();
        const since = now - f.liked;
        if (f.liked && since < 1100) {
          const k = since / 1100;
          ctx.fillStyle = 'rgba(255, 92, 120,' + (1 - k).toFixed(3) + ')';
          heart(f.x, f.y - 12 - k * 16, 3);
        }
      });

      if (pointer.active) {
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 7, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(' + GREEN + ', 0.7)';
        ctx.stroke();
        if (nearest && nearestD < 70) {
          ctx.beginPath();
          ctx.moveTo(nearest.x + 5, nearest.y - 6);
          ctx.lineTo(nearest.x + 14, nearest.y - 18);
          ctx.strokeStyle = 'rgba(' + GOLD + ', 0.8)';
          ctx.stroke();
          plate(nearest.x + 14, nearest.y - 30, nearest.name + '  ·  ' + nearest.crop + '  ·  ' + nearest.place, GOLD);
        }
      }
    }

    const start = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      // over a button or link the cursor scans that instead, so you step back from the field
      pointer.active = !e.target.closest('a, button, label, input, [data-pf-zoom]');
      pointer.t = performance.now();
    });
    host.addEventListener('pointerleave', () => (pointer.active = false));
    host.addEventListener('pointerdown', (e) => {
      if (still || e.target.closest('a, button, [data-pf-zoom]')) return;
      const r = host.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      let from = null;
      let best = 220;
      farmers.forEach((f) => {
        const d = Math.hypot(f.x - x, f.y - y);
        if (d < best) {
          best = d;
          from = f;
        }
      });
      if (from) post(from, false);
    });

    build();
    if (still) frame(performance.now());
    let resizeRaf = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        build();
        if (still) frame(performance.now());
      });
    }).observe(host);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    }).observe(host);
  }

  // -------------------------
  // Dispatch map (hero canvas, data-pf-field="routes"): the city at night, as a live dispatch map. The street plan
  // sits at a slight angle (a map, not the page grid) with main roads, a creek and building blocks; riders are
  // light trails on the streets; pickup hubs glow, and orders wait as upright map pins that drop in and breathe.
  // Left alone, a hub sends a rider out every few seconds: the route draws in, the rider rides it and each pin
  // turns into a green tick. The pointer is you, a rider: pins near you link to you and the nearest shows its order,
  // distance, fare and area; a click takes the nearest orders and plans one route through them. The map fades
  // behind the hero copy so the headline stays clean
  // -------------------------
  function initRoutes(canvas) {
    const ctx = canvas.getContext('2d');
    const host = canvas.parentElement;
    const copy = $('.pf-hero-copy', host);
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    const AREAS = ['AL NAHDA-2', 'AL QUSAIS', 'DEIRA', 'KARAMA', 'AL BARSHA', 'JLT', 'BUR DUBAI', 'SATWA', 'JUMEIRAH', 'AL QUOZ', 'MIRDIF', 'BUSINESS BAY'];
    const HUBS = ['HUB · DEIRA', 'HUB · AL QUSAIS', 'HUB · KARAMA', 'HUB · AL QUOZ'];
    const YELLOW = '251, 213, 79';
    const ORANGE = '255, 138, 61';
    const GREEN = '47, 227, 140';
    const ANGLE = -0.2; // the street plan's tilt
    const COS = Math.cos(ANGLE);
    const SIN = Math.sin(ANGLE);
    const REACH = 170; // how far you can see orders
    const KM = 0.012; // km per px along the streets
    const TAKE = 3; // orders a click takes
    const RIDE = 0.11; // px per ms on a trip
    const DRAW_MS = 800; // a planned route drawing in
    const RADIUS = 9; // route corners
    const still = !motionOK();
    const pointer = { x: 0, y: 0, active: false, t: 0 };
    const pick = (list) => list[Math.floor(Math.random() * list.length)];
    const ease = (k) => 1 - Math.pow(1 - k, 3);
    const easeBack = (k) => 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);
    const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y); // along the streets, in the plan's own axes
    let nextId = 86700 + Math.floor(Math.random() * 200);
    let nextAuto = performance.now() + 900;
    let last = performance.now();
    let w = 0;
    let h = 0;
    let dpr = 1;
    let xs = [];
    let ys = [];
    let majorX = new Set();
    let majorY = new Set();
    let base = null; // the static map, drawn once per size
    let mask = null; // where the hero copy sits, the map steps back
    let riders = [];
    let hubs = [];
    let orders = [];
    let trips = [];
    let raf = 0;
    let visible = false;

    // the plan's axes are turned by ANGLE around the middle of the hero
    const toScreen = (p) => {
      const u = p.x;
      const v = p.y;
      return { x: w / 2 + u * COS - v * SIN, y: h / 2 + u * SIN + v * COS };
    };
    const toPlan = (x, y) => {
      const dx = x - w / 2;
      const dy = y - h / 2;
      return { x: dx * COS + dy * SIN, y: -dx * SIN + dy * COS };
    };
    const planTransform = () => ctx.setTransform(dpr * COS, dpr * SIN, -dpr * SIN, dpr * COS, (dpr * w) / 2, (dpr * h) / 2);
    const screenTransform = () => ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const node = (i, j) => ({ i, j, x: xs[i], y: ys[j] });
    const onScreen = (p, pad) => {
      const s = toScreen(p);
      return s.x > pad && s.x < w - pad && s.y > pad && s.y < h - pad;
    };
    const nearestNode = (p) => {
      let i = 0;
      let j = 0;
      xs.forEach((x, k) => Math.abs(x - p.x) < Math.abs(xs[i] - p.x) && (i = k));
      ys.forEach((y, k) => Math.abs(y - p.y) < Math.abs(ys[j] - p.y) && (j = k));
      return node(i, j);
    };
    // nodes in the open map: on screen and clear of the copy
    const inOpen = (n) => {
      if (!onScreen(n, 24)) return false;
      if (!mask) return true;
      const s = toScreen(n);
      return !(s.x > mask.l - 30 && s.x < mask.r + 30 && s.y > mask.t - 20 && s.y < mask.b + 20);
    };

    function newOrder() {
      for (let tries = 0; tries < 60; tries++) {
        const n = node(1 + Math.floor(Math.random() * (xs.length - 2)), 1 + Math.floor(Math.random() * (ys.length - 2)));
        if (!inOpen(n) || orders.some((o) => Math.abs(o.x - n.x) + Math.abs(o.y - n.y) < 60) || hubs.some((u) => u.x === n.x && u.y === n.y)) continue;
        return { ...n, id: '#' + nextId++, fare: (6 + Math.random() * 24).toFixed(2), area: pick(AREAS), born: performance.now(), glow: 0, taken: false, done: 0, phase: Math.random() * 6 };
      }
      return null;
    }

    function build() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);

      // where the copy is, so the map can step back there
      mask = null;
      if (copy) {
        const r = copy.getBoundingClientRect();
        const hr = host.getBoundingClientRect();
        mask = { l: r.left - hr.left, r: r.right - hr.left, t: r.top - hr.top, b: r.bottom - hr.top };
      }

      // streets in the plan's axes, wide enough to cover the turned screen; some are main roads
      const R = Math.hypot(w, h) / 2 + 80;
      const lines = (min, max) => {
        const out = [];
        for (let v = -R - Math.random() * min; v < R; v += min + Math.random() * (max - min)) out.push(Math.round(v));
        return out;
      };
      xs = lines(72, 128);
      ys = lines(62, 108);
      majorX = new Set(xs.map((_, k) => k).filter((k) => k % 3 === 1));
      majorY = new Set(ys.map((_, k) => k).filter((k) => k % 3 === 2));

      // the static map, drawn once into its own canvas
      base = document.createElement('canvas');
      base.width = canvas.width;
      base.height = canvas.height;
      const b = base.getContext('2d');

      // the creek: a soft band across the city, in screen space
      b.setTransform(dpr, 0, 0, dpr, 0, 0);
      const creek = new Path2D();
      creek.moveTo(-60, h * 0.12);
      creek.bezierCurveTo(w * 0.3, h * 0.02, w * 0.55, h * 0.42, w + 60, h * 0.22);
      b.lineCap = 'round';
      b.strokeStyle = 'rgba(64, 132, 214, 0.07)';
      b.lineWidth = 54;
      b.stroke(creek);
      b.strokeStyle = 'rgba(120, 180, 255, 0.06)';
      b.lineWidth = 1;
      b.setLineDash([2, 7]);
      b.stroke(creek);
      b.setLineDash([]);

      b.setTransform(dpr * COS, dpr * SIN, -dpr * SIN, dpr * COS, (dpr * w) / 2, (dpr * h) / 2);
      // blocks: buildings as faint filled footprints
      for (let i = 0; i < xs.length - 1; i++) {
        for (let j = 0; j < ys.length - 1; j++) {
          const x0 = xs[i] + 7;
          const y0 = ys[j] + 7;
          const bw = xs[i + 1] - xs[i] - 14;
          const bh = ys[j + 1] - ys[j] - 14;
          if (Math.random() < 0.1) continue; // a square or a park
          const parts = 1 + Math.floor(Math.random() * 3);
          let x = x0;
          for (let k = 0; k < parts; k++) {
            const pw = k === parts - 1 ? x0 + bw - x : (bw / parts) * (0.7 + Math.random() * 0.6) - 4;
            b.fillStyle = 'rgba(255, 255, 255, ' + (0.018 + Math.random() * 0.02).toFixed(3) + ')';
            b.fillRect(x, y0, Math.max(6, pw), bh);
            x += pw + 4;
          }
        }
      }
      // local streets, then main roads with a soft glow
      b.beginPath();
      xs.forEach((x, k) => !majorX.has(k) && (b.moveTo(x, -R), b.lineTo(x, R)));
      ys.forEach((y, k) => !majorY.has(k) && (b.moveTo(-R, y), b.lineTo(R, y)));
      b.strokeStyle = 'rgba(255, 255, 255, 0.045)';
      b.lineWidth = 1;
      b.stroke();
      b.beginPath();
      xs.forEach((x, k) => majorX.has(k) && (b.moveTo(x, -R), b.lineTo(x, R)));
      ys.forEach((y, k) => majorY.has(k) && (b.moveTo(-R, y), b.lineTo(R, y)));
      b.strokeStyle = 'rgba(' + YELLOW + ', 0.035)';
      b.lineWidth = 7;
      b.stroke();
      b.strokeStyle = 'rgba(' + YELLOW + ', 0.12)';
      b.lineWidth = 1.2;
      b.stroke();
      // crossings on the main roads
      b.fillStyle = 'rgba(' + YELLOW + ', 0.22)';
      xs.forEach((x, i) => ys.forEach((y, j) => (majorX.has(i) || majorY.has(j)) && b.fillRect(x - 1, y - 1, 2, 2)));

      // hubs: on main road crossings in the open map, spread apart
      hubs = [];
      const crossings = [];
      xs.forEach((_, i) => ys.forEach((_, j) => majorX.has(i) && majorY.has(j) && crossings.push(node(i, j))));
      crossings.sort(() => Math.random() - 0.5);
      crossings.forEach((n) => {
        if (hubs.length >= (w < 768 ? 2 : 3) || !inOpen(n) || hubs.some((u) => dist(u, n) < 260)) return;
        hubs.push({ ...n, name: HUBS[hubs.length % HUBS.length], pulse: 0 });
      });

      // riders keep to the streets, mostly the main roads
      riders = Array.from({ length: Math.max(7, Math.min(16, Math.round((w * h) / 80000))) }, () => {
        const i = pick([...majorX]);
        const n = node(i, Math.floor(Math.random() * ys.length));
        return { from: n, to: n, t: 1, v: 0.03 + Math.random() * 0.035, trail: [], white: Math.random() < 0.3 };
      });
      orders = [];
      trips = [];
      for (let k = w < 768 ? 4 : 7; k > 0; k--) {
        const o = newOrder();
        if (o) {
          o.born -= 600; // already there when the page opens
          orders.push(o);
        }
      }
    }

    // a rider at a crossing mostly rides on, sometimes turns
    function nextStreet(r) {
      const { i, j } = r.to;
      const di = r.to.i - r.from.i;
      const dj = r.to.j - r.from.j;
      const ahead = [i + di, j + dj];
      const ways = [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]].filter(
        ([a, b]) => a >= 0 && b >= 0 && a < xs.length && b < ys.length && !(a === r.from.i && b === r.from.j)
      );
      const straight = (di || dj) && ways.find(([a, b]) => a === ahead[0] && b === ahead[1]);
      const [a, b] = straight && Math.random() < 0.75 ? straight : pick(ways);
      r.from = r.to;
      r.to = node(a, b);
      r.t = 0;
    }

    // one route through the orders: nearest next, each leg along a street then across
    function plan(start, picked, mine) {
      const pts = [{ x: start.x, y: start.y }];
      const stops = [];
      let at = start;
      let len = 0;
      const left = picked.slice();
      while (left.length) {
        left.sort((a, b) => dist(at, a) - dist(at, b));
        const o = left.shift();
        o.taken = true;
        if (o.x !== at.x && o.y !== at.y) pts.push({ x: o.x, y: at.y });
        pts.push({ x: o.x, y: o.y });
        len += dist(at, o);
        stops.push({ o, at: len });
        at = o;
      }
      trips.push({ pts, stops, len, t0: performance.now(), mine, n: picked.length, done: 0, from: start });
    }

    // where the rider is after `d` px along the route
    function along(pts, d) {
      for (let k = 1; k < pts.length; k++) {
        const seg = dist(pts[k - 1], pts[k]);
        if (d <= seg) {
          const f = seg ? d / seg : 1;
          return { x: pts[k - 1].x + (pts[k].x - pts[k - 1].x) * f, y: pts[k - 1].y + (pts[k].y - pts[k - 1].y) * f };
        }
        d -= seg;
      }
      return pts[pts.length - 1];
    }

    // the route's first `d` px as a path, its corners rounded
    function routePath(pts, d) {
      const out = [pts[0]];
      let rest = d;
      for (let k = 1; k < pts.length && rest > 0; k++) {
        const seg = dist(pts[k - 1], pts[k]);
        out.push(rest >= seg ? pts[k] : along(pts, d));
        rest -= seg;
      }
      ctx.beginPath();
      ctx.moveTo(out[0].x, out[0].y);
      for (let k = 1; k < out.length - 1; k++) ctx.arcTo(out[k].x, out[k].y, out[k + 1].x, out[k + 1].y, RADIUS);
      ctx.lineTo(out[out.length - 1].x, out[out.length - 1].y);
    }

    // a cut-corner plate with a line of mono text, kept inside the canvas (screen space)
    function plate(x, y, text, rgb) {
      ctx.font = '10px ' + mono;
      const tw = ctx.measureText(text).width + 18;
      const k = 4;
      if (x + tw > w - 8) x -= tw + 24;
      if (y < 6) y = 6;
      ctx.beginPath();
      ctx.moveTo(x + k, y);
      ctx.lineTo(x + tw - k, y);
      ctx.lineTo(x + tw, y + k);
      ctx.lineTo(x + tw, y + 20 - k);
      ctx.lineTo(x + tw - k, y + 20);
      ctx.lineTo(x + k, y + 20);
      ctx.lineTo(x, y + 20 - k);
      ctx.lineTo(x, y + k);
      ctx.closePath();
      ctx.fillStyle = 'rgba(10, 12, 22, 0.92)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(' + rgb + ', 0.8)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = 'rgb(' + rgb + ')';
      ctx.fillText(text, x + 9, y + 14);
    }

    // a map pin, upright, its point on the spot; a tick inside once delivered
    function pin(s, rgb, a, scale, tick) {
      const r = 6.5 * scale;
      const cy = s.y - r * 1.9;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.bezierCurveTo(s.x - r * 0.35, s.y - r * 0.7, s.x - r, cy + r * 0.55, s.x - r, cy);
      ctx.arc(s.x, cy, r, Math.PI, 0);
      ctx.bezierCurveTo(s.x + r, cy + r * 0.55, s.x + r * 0.35, s.y - r * 0.7, s.x, s.y);
      ctx.closePath();
      ctx.fillStyle = 'rgba(' + rgb + ',' + a.toFixed(3) + ')';
      ctx.fill();
      ctx.beginPath();
      if (tick) {
        ctx.moveTo(s.x - r * 0.45, cy);
        ctx.lineTo(s.x - r * 0.1, cy + r * 0.35);
        ctx.lineTo(s.x + r * 0.5, cy - r * 0.35);
        ctx.strokeStyle = 'rgba(8, 20, 14,' + a.toFixed(3) + ')';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      } else {
        ctx.arc(s.x, cy, r * 0.38, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(14, 16, 26,' + a.toFixed(3) + ')';
        ctx.fill();
      }
      // its shadow on the street
      ctx.beginPath();
      ctx.ellipse(s.x, s.y + 1, r * 0.55, r * 0.2, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(' + rgb + ',' + (a * 0.25).toFixed(3) + ')';
      ctx.fill();
    }

    // a soft light: a rider's head or a scooter on its route
    function glow(s, r, rgb, a) {
      const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r);
      g.addColorStop(0, 'rgba(' + rgb + ',' + a.toFixed(3) + ')');
      g.addColorStop(1, 'rgba(' + rgb + ', 0)');
      ctx.fillStyle = g;
      ctx.fillRect(s.x - r, s.y - r, r * 2, r * 2);
    }

    function drawTrip(trip, now) {
      const age = still ? DRAW_MS * 0.6 + (trip.len / RIDE) * 0.55 : now - trip.t0;
      const drawn = ease(Math.min(1, age / DRAW_MS)); // the plan draws in first
      const d = Math.max(0, Math.min(trip.len, (age - DRAW_MS * 0.6) * RIDE));
      const end = DRAW_MS * 0.6 + trip.len / RIDE;
      const fade = age > end ? Math.max(0, 1 - (age - end) / 1600) : 1;
      if (fade <= 0) return false;
      const rgb = YELLOW;
      const strength = trip.mine ? 1 : 0.7;

      planTransform();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      // the plan: a soft wide line and a dashed one over it
      routePath(trip.pts, trip.len * drawn);
      ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.08 * fade * strength).toFixed(3) + ')';
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.setLineDash([3, 6]);
      ctx.lineDashOffset = -now * 0.015;
      ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.5 * fade * strength).toFixed(3) + ')';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.setLineDash([]);
      // the part ridden so far
      if (d > 0) {
        routePath(trip.pts, d);
        ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.95 * fade * strength).toFixed(3) + ')';
        ctx.lineWidth = trip.mine ? 2.6 : 2;
        ctx.stroke();
      }
      screenTransform();

      // drops reached are ticked off
      trip.stops.forEach((s) => {
        if (d >= s.at && !s.o.done) {
          s.o.done = now;
          trip.done++;
        }
      });
      // the rider, while on the way
      if (d > 0 && d < trip.len) {
        const head = toScreen(along(trip.pts, d));
        glow(head, trip.mine ? 22 : 16, rgb, 0.35 * strength);
        ctx.beginPath();
        ctx.arc(head.x, head.y, trip.mine ? 3.6 : 3, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(head.x, head.y, trip.mine ? 6 : 5, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(' + rgb + ', 0.9)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.lineWidth = 1;
      }
      if (trip.mine) {
        ctx.globalAlpha = fade;
        const s = toScreen(trip.pts[0]);
        const label = trip.done >= trip.n ? 'ALL ' + trip.n + ' DELIVERED' : trip.n + (trip.n > 1 ? ' ORDERS' : ' ORDER') + ' · ONE ROUTE · ' + (trip.len * KM).toFixed(1) + ' KM';
        plate(s.x + 14, s.y - 34, label, trip.done >= trip.n ? GREEN : YELLOW);
        ctx.globalAlpha = 1;
      }
      return true;
    }

    function frame(now) {
      raf = visible && !still ? requestAnimationFrame(frame) : 0;
      const dt = Math.min(50, now - last);
      last = now;
      screenTransform();
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(base, 0, 0, w, h);

      // where you are, the streets light up
      if (pointer.active) glow(pointer, REACH, YELLOW, 0.08);

      // left alone, a hub sends a rider out to the two or three orders nearest it
      const idle = !pointer.active || now - pointer.t > 2500;
      if (!still && idle && now > nextAuto && trips.filter((t) => !t.mine).length < 2 && hubs.length) {
        const hub = pick(hubs);
        const free = orders.filter((o) => !o.taken && !o.done && now - o.born > 600);
        if (free.length >= 2) {
          free.sort((a, b) => dist(hub, a) - dist(hub, b));
          plan(hub, free.slice(0, 2 + (Math.random() < 0.45 ? 1 : 0)), false);
          hub.pulse = now;
        }
        nextAuto = now + 2600 + Math.random() * 1800;
      }

      // riders: light trails along the streets
      planTransform();
      ctx.lineCap = 'round';
      riders.forEach((r) => {
        if (!still) {
          r.t += (r.v * dt) / Math.max(1, dist(r.from, r.to));
          if (r.t >= 1) nextStreet(r);
        }
        const p = { x: r.from.x + (r.to.x - r.from.x) * r.t, y: r.from.y + (r.to.y - r.from.y) * r.t };
        r.trail.push(p);
        if (r.trail.length > 34) r.trail.shift();
        const rgb = r.white ? '220, 230, 255' : YELLOW;
        for (let k = 1; k < r.trail.length; k++) {
          const a = r.trail[k - 1];
          const c = r.trail[k];
          if (Math.abs(a.x - c.x) + Math.abs(a.y - c.y) > 20) continue;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(c.x, c.y);
          ctx.strokeStyle = 'rgba(' + rgb + ',' + ((k / r.trail.length) * (r.white ? 0.22 : 0.45)).toFixed(3) + ')';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
        r.head = p;
      });
      screenTransform();
      riders.forEach((r) => {
        const s = toScreen(r.head);
        glow(s, 7, r.white ? '220, 230, 255' : YELLOW, r.white ? 0.35 : 0.6);
        ctx.beginPath();
        ctx.arc(s.x, s.y, 1.3, 0, Math.PI * 2);
        ctx.fillStyle = r.white ? 'rgba(235, 240, 255, 0.8)' : 'rgb(' + YELLOW + ')';
        ctx.fill();
      });

      for (let i = trips.length - 1; i >= 0; i--) if (!drawTrip(trips[i], now)) trips.splice(i, 1);

      // hubs: a rounded tile with a box, a ring when they send someone out
      hubs.forEach((u) => {
        const s = toScreen(u);
        glow(s, 26, YELLOW, 0.14);
        const since = now - u.pulse;
        if (u.pulse && since < 1400) {
          const k = since / 1400;
          ctx.beginPath();
          ctx.arc(s.x, s.y, 10 + k * 34, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(' + YELLOW + ',' + ((1 - k) * 0.6).toFixed(3) + ')';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(s.x - 8, s.y - 8, 16, 16, 4) : ctx.rect(s.x - 8, s.y - 8, 16, 16);
        ctx.fillStyle = 'rgba(14, 16, 26, 0.9)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(' + YELLOW + ', 0.85)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.strokeRect(s.x - 3.5, s.y - 3, 7, 6);
        ctx.beginPath();
        ctx.moveTo(s.x, s.y - 3);
        ctx.lineTo(s.x, s.y + 3);
        ctx.stroke();
        ctx.lineWidth = 1;
        ctx.font = '9px ' + mono;
        ctx.fillStyle = 'rgba(' + YELLOW + ', 0.55)';
        const tw = ctx.measureText(u.name).width;
        ctx.fillText(u.name, s.x + 14 + tw > w - 8 ? s.x - 14 - tw : s.x + 14, s.y + 3); // the label turns back at the edge
      });

      // orders: pins that drop in and breathe; near you they link to you
      let nearest = null;
      let nearestD = Infinity;
      for (let i = orders.length - 1; i >= 0; i--) {
        const o = orders[i];
        const s = toScreen(o);
        if (o.done) {
          // delivered: a green tick, a ring, then a new order somewhere else
          const k = (now - o.done) / 1500;
          if (k >= 1) {
            const n = newOrder();
            if (n) orders[i] = n;
            else orders.splice(i, 1);
            continue;
          }
          if (k < 0.5) {
            ctx.beginPath();
            ctx.arc(s.x, s.y - 12, 8 + k * 40, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(' + GREEN + ',' + ((0.5 - k) * 1.4).toFixed(3) + ')';
            ctx.lineWidth = 1.4;
            ctx.stroke();
            ctx.lineWidth = 1;
          }
          pin(s, GREEN, Math.min(1, (1 - k) * 1.6), 1.05, true);
          continue;
        }
        let target = 0;
        if (pointer.active && !o.taken) {
          const d = Math.hypot(s.x - pointer.x, s.y - pointer.y);
          if (d < nearestD) {
            nearestD = d;
            nearest = o;
          }
          if (d < REACH) {
            target = 1 - d / REACH;
            ctx.beginPath();
            ctx.moveTo(pointer.x, pointer.y);
            ctx.lineTo(s.x, s.y);
            ctx.setLineDash([2, 4]);
            ctx.strokeStyle = 'rgba(' + YELLOW + ',' + (target * 0.45).toFixed(3) + ')';
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }
        o.glow += (target - o.glow) * 0.12;
        // drop in from above, then a slow breath
        const born = Math.min(1, (now - o.born) / 650);
        const drop = still ? 0 : (1 - easeBack(born)) * -16;
        const breath = still ? 0 : Math.sin(now * 0.002 + o.phase) * 0.5 + 0.5;
        const at = { x: s.x, y: s.y + drop };
        if (!o.taken) {
          ctx.beginPath();
          ctx.ellipse(s.x, s.y + 1, 9 + breath * 5, 3 + breath * 1.6, 0, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(' + YELLOW + ',' + ((0.18 + (1 - breath) * 0.18) * born).toFixed(3) + ')';
          ctx.stroke();
        }
        glow({ x: s.x, y: at.y - 12 }, 18 + o.glow * 10, o.taken ? ORANGE : YELLOW, (0.12 + o.glow * 0.25) * born);
        pin(at, o.taken ? ORANGE : YELLOW, (o.taken ? 0.95 : 0.78 + o.glow * 0.22) * born, 1 + o.glow * 0.2, false);
      }

      if (pointer.active) {
        // you: a ring with a dot, like the rider's pin in the app
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 8, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(' + YELLOW + ', 0.75)';
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgb(' + YELLOW + ')';
        ctx.fill();
        if (nearest && nearestD < 80) {
          const s = toScreen(nearest);
          ctx.beginPath();
          ctx.moveTo(s.x + 6, s.y - 20);
          ctx.lineTo(s.x + 14, s.y - 30);
          ctx.strokeStyle = 'rgba(' + YELLOW + ', 0.8)';
          ctx.stroke();
          const p = toPlan(pointer.x, pointer.y);
          const km = (dist(p, nearest) * KM).toFixed(1);
          plate(s.x + 14, s.y - 42, nearest.id + '  ·  ' + km + ' KM  ·  $' + nearest.fare + '  ·  ' + nearest.area, YELLOW);
        }
      }

      // behind the copy the map steps back, so the headline stays clean
      if (mask) {
        ctx.globalCompositeOperation = 'destination-out';
        const cx = (mask.l + mask.r) / 2;
        const cy = (mask.t + mask.b) / 2;
        const rx = (mask.r - mask.l) / 2 + 60;
        const ry = (mask.b - mask.t) / 2 + 40;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(rx / ry, 1);
        const g = ctx.createRadialGradient(0, 0, ry * 0.35, 0, 0, ry * 1.05);
        g.addColorStop(0, 'rgba(0, 0, 0, 0.82)');
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(-ry * 1.1, -ry * 1.1, ry * 2.2, ry * 2.2);
        ctx.restore();
        ctx.globalCompositeOperation = 'source-over';
      }
    }

    const start = () => {
      last = performance.now();
      if (!raf) raf = requestAnimationFrame(frame);
    };

    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      // over a button or link the cursor scans that instead, so you step back from the map
      pointer.active = !e.target.closest('a, button, label, input, [data-pf-zoom]');
      pointer.t = performance.now();
    });
    host.addEventListener('pointerleave', () => (pointer.active = false));
    // a click takes the nearest free orders and plans one route through them
    host.addEventListener('pointerdown', (e) => {
      if (still || e.target.closest('a, button, [data-pf-zoom]')) return;
      const r = host.getBoundingClientRect();
      const from = nearestNode(toPlan(e.clientX - r.left, e.clientY - r.top));
      const free = orders.filter((o) => !o.taken && !o.done);
      free.sort((a, b) => dist(from, a) - dist(from, b));
      if (free.length) plan(from, free.slice(0, TAKE), true);
    });

    build();
    if (still) {
      // a still map: one route already planned from a hub
      const hub = hubs[0];
      const free = orders.slice();
      if (hub && free.length >= 2) {
        free.sort((a, b) => dist(hub, a) - dist(hub, b));
        plan(hub, free.slice(0, 2), false);
      }
      frame(performance.now());
    }
    let resizeRaf = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        build();
        if (still) frame(performance.now());
      });
    }).observe(host);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    }).observe(host);
  }

  // -------------------------
  // App orbit (hero canvas, data-pf-field="orbit"): the organisation's apps circle the hero screens (Bayt) on three
  // tilted orbits, each joined to the centre by a spoke. Sign-ins travel in along the spokes and posts travel out;
  // people drift around the edges. The pointer is you: apps near you link to you and the nearest says what it is.
  // A click shares a post: a ring runs out from you and every app it crosses lights up. Left alone, Bayt sends an
  // announcement out every few seconds. The map fades behind the hero copy so the headline stays clean
  // -------------------------
  function initOrbit(canvas) {
    const ctx = canvas.getContext('2d');
    const host = canvas.parentElement;
    const copy = $('.pf-hero-copy', host);
    const core = $('[data-pf-stack]', host);
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    // [label, short, what it is, family]
    const APPS = [
      ['PROJECTS', 'PR', 'PROJECT & TASK MANAGEMENT', 0], ['TASKS', 'TK', 'BOARDS, LISTS & CALENDAR', 0], ['TIME', 'TT', 'TIME TRACKING & TIMESHEETS', 0],
      ['REPORTS', 'RP', 'OPERATIONAL REPORTS', 0], ['ATTENDANCE', 'AT', 'PUNCH IN, SHIFTS & LEAVE', 1], ['HR', 'HR', 'PEOPLE & PROFILES', 1],
      ['PAYROLL', 'PY', 'SALARIES & PAYSLIPS', 1], ['RECRUIT', 'RC', 'HIRING & ONBOARDING', 1], ['TRAINING', 'TR', 'COURSES & CERTIFICATES', 1],
      ['ASSETS', 'AS', 'ASSET REQUESTS & STOCK', 2], ['PROCURE', 'PO', 'PURCHASE REQUESTS', 2], ['FLEET', 'FL', 'VEHICLES & DRIVERS', 2],
      ['FACILITIES', 'FC', 'ROOMS & MAINTENANCE', 2], ['VISITORS', 'VS', 'VISITOR MONITORING', 3], ['SECURITY', 'SC', 'SECURITY ASSESSMENT', 3],
      ['BADGES', 'BD', 'BADGE OFFICE', 3], ['RISK', 'RK', 'SECURITY RISK MANAGEMENT', 3], ['SUPPORT', 'SP', 'TICKETS & HELP CENTER', 4],
      ['MAJLIS', 'MJ', 'TEAM SPACES & POSTS', 4], ['PAGES', 'PG', 'PERSONAL PAGES & THEMES', 4], ['MOALWIN', 'AI', 'WORKSPACE COPILOT', 4],
      ['EVENTS', 'EV', 'EVENTS & ANNOUNCEMENTS', 4],
    ];
    const FAMILY = ['47, 123, 255', '167, 139, 250', '47, 212, 196', '56, 189, 248', '255, 179, 71'];
    const VIOLET = '124, 77, 255';
    const TILT = -0.2; // the orbits' tilt
    const FLAT = 0.66; // ellipse height / width: open enough that the apps pass above and below the screens
    const REACH = 150;
    const still = !motionOK();
    const pointer = { x: 0, y: 0, active: false, t: 0 };
    const pick = (list) => list[Math.floor(Math.random() * list.length)];
    let w = 0;
    let h = 0;
    let dpr = 1;
    let cx = 0;
    let cy = 0;
    let R = 200;
    let mask = null;
    let nodes = [];
    let people = [];
    let pulses = [];
    let rings = [];
    let nextPulse = 0;
    let nextAuto = performance.now() + 1800;
    let last = performance.now();
    let raf = 0;
    let visible = false;

    function build() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const hr = host.getBoundingClientRect();
      mask = null;
      if (copy) {
        const r = copy.getBoundingClientRect();
        mask = { l: r.left - hr.left, r: r.right - hr.left, t: r.top - hr.top, b: r.bottom - hr.top };
      }
      // Bayt is the centre: the middle of the hero screens
      if (core) {
        const r = core.getBoundingClientRect();
        cx = r.left - hr.left + r.width / 2;
        cy = r.top - hr.top + r.height / 2;
        R = Math.max(200, Math.min(r.width * 0.52, (h * 0.5) / FLAT / 1.05));
      } else {
        cx = w * 0.68;
        cy = h * 0.5;
        R = Math.min(w, h) * 0.42;
      }
      // three orbits, inner ones quicker; apps spread around each
      const orbits = [
        { r: R * 1.0, v: 0.00006, n: 6 },
        { r: R * 1.22, v: -0.000042, n: 8 },
        { r: R * 1.45, v: 0.00003, n: 8 },
      ];
      nodes = [];
      let k = 0;
      orbits.forEach((o, oi) => {
        for (let i = 0; i < o.n && k < APPS.length; i++, k++) {
          const [label, short, what, fam] = APPS[k];
          nodes.push({ label, short, what, rgb: FAMILY[fam], orbit: o, a: (i / o.n) * Math.PI * 2 + oi * 0.5, glow: 0, flash: 0 });
        }
      });
      people = Array.from({ length: Math.min(220, Math.round((w * h) / 6500)) }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.012,
        vy: (Math.random() - 0.5) * 0.012,
        flash: 0,
      }));
      pulses = [];
      rings = [];
    }

    // where an app is on its orbit now, and how near (depth 0 at the back, 1 at the front)
    function place(n) {
      const ex = Math.cos(n.a) * n.orbit.r;
      const ey = Math.sin(n.a) * n.orbit.r * FLAT;
      n.x = cx + ex * Math.cos(TILT) - ey * Math.sin(TILT);
      n.y = cy + ex * Math.sin(TILT) + ey * Math.cos(TILT);
      n.depth = (Math.sin(n.a) + 1) / 2;
    }

    // a cut-corner plate with a line of mono text, kept inside the canvas
    function plate(x, y, text, rgb) {
      ctx.font = '10px ' + mono;
      const tw = ctx.measureText(text).width + 18;
      const k = 4;
      if (x + tw > w - 8) x -= tw + 28;
      if (y < 6) y = 6;
      ctx.beginPath();
      ctx.moveTo(x + k, y);
      ctx.lineTo(x + tw - k, y);
      ctx.lineTo(x + tw, y + k);
      ctx.lineTo(x + tw, y + 20 - k);
      ctx.lineTo(x + tw - k, y + 20);
      ctx.lineTo(x + k, y + 20);
      ctx.lineTo(x, y + 20 - k);
      ctx.lineTo(x, y + k);
      ctx.closePath();
      ctx.fillStyle = 'rgba(10, 10, 26, 0.92)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(' + rgb + ', 0.8)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = 'rgb(' + rgb + ')';
      ctx.fillText(text, x + 9, y + 14);
    }

    function glow(x, y, r, rgb, a) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(' + rgb + ',' + a.toFixed(3) + ')');
      g.addColorStop(1, 'rgba(' + rgb + ', 0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    // an app tile: a rounded square in its family colour with its short name
    function tile(n, s, a) {
      const half = 13 * s;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(n.x - half, n.y - half, half * 2, half * 2, 5 * s);
      else ctx.rect(n.x - half, n.y - half, half * 2, half * 2);
      ctx.fillStyle = 'rgba(12, 12, 30,' + (0.85 * a + 0.1).toFixed(3) + ')';
      ctx.fill();
      ctx.strokeStyle = 'rgba(' + n.rgb + ',' + (0.35 + 0.6 * a).toFixed(3) + ')';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.font = Math.round(8 * s + 1) + 'px ' + mono;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(' + n.rgb + ',' + (0.45 + 0.55 * a).toFixed(3) + ')';
      ctx.fillText(n.short, n.x, n.y + 3 * s);
      ctx.textAlign = 'start';
      ctx.lineWidth = 1;
    }

    function share(x, y, auto) {
      rings.push({ x, y, t0: performance.now(), auto, hit: new Set(), max: Math.hypot(w, h) * (auto ? 0.6 : 0.75) });
    }

    function frame(now) {
      raf = visible && !still ? requestAnimationFrame(frame) : 0;
      const dt = Math.min(50, now - last);
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // people drifting around the edges of the company
      people.forEach((p) => {
        if (!still) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.x < 0 || p.x > w) p.vx *= -1;
          if (p.y < 0 || p.y > h) p.vy *= -1;
        }
        p.flash *= 0.96;
      });
      // colleagues near each other are connected: a faint social graph
      ctx.lineWidth = 1;
      for (let i = 0; i < people.length; i++) {
        const a = people[i];
        for (let j = i + 1; j < people.length; j++) {
          const b = people[j];
          const d = Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
          if (d > 96) continue;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = 'rgba(' + VIOLET + ',' + ((1 - d / 96) * (0.2 + Math.max(a.flash, b.flash) * 0.5)).toFixed(3) + ')';
          ctx.stroke();
        }
      }
      people.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.3 + p.flash * 1.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + VIOLET + ',' + (0.45 + p.flash * 0.55).toFixed(3) + ')';
        ctx.fill();
      });

      // the orbits: dashed ellipses that turn slowly
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(TILT);
      [1.0, 1.22, 1.45].forEach((f, i) => {
        ctx.beginPath();
        ctx.ellipse(0, 0, R * f, R * f * FLAT, 0, 0, Math.PI * 2);
        ctx.setLineDash([2, 6]);
        ctx.lineDashOffset = (i % 2 ? 1 : -1) * now * 0.004;
        ctx.strokeStyle = 'rgba(' + VIOLET + ',' + (0.4 - i * 0.07).toFixed(3) + ')';
        ctx.stroke();
      });
      ctx.setLineDash([]);
      ctx.restore();
      glow(cx, cy, R * 0.9, VIOLET, 0.12);

      nodes.forEach((n) => {
        if (!still) n.a += n.orbit.v * dt;
        place(n);
      });

      // left alone, Bayt sends an announcement out now and then
      const idle = !pointer.active || now - pointer.t > 2500;
      if (!still && idle && now > nextAuto) {
        share(cx, cy, true);
        nextAuto = now + 5200 + Math.random() * 2000;
      }

      // pulses: sign-ins in along the spokes, posts out
      if (!still && now > nextPulse) {
        const n = pick(nodes);
        pulses.push({ n, t0: now, dur: 900 + Math.random() * 700, out: Math.random() < 0.4 });
        nextPulse = now + 140 + Math.random() * 160;
      }

      // spokes, back apps first
      const order = nodes.slice().sort((a, b) => a.depth - b.depth);
      order.forEach((n) => {
        const a = 0.05 + n.depth * 0.08 + n.glow * 0.35;
        const g = ctx.createLinearGradient(n.x, n.y, cx, cy);
        g.addColorStop(0, 'rgba(' + n.rgb + ',' + a.toFixed(3) + ')');
        g.addColorStop(1, 'rgba(' + n.rgb + ', 0)');
        ctx.beginPath();
        ctx.moveTo(n.x, n.y);
        ctx.lineTo(cx, cy);
        ctx.strokeStyle = g;
        ctx.lineWidth = 1;
        ctx.stroke();
      });
      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i];
        const k = Math.max(0, now - p.t0) / p.dur;
        if (k >= 1) {
          pulses.splice(i, 1);
          continue;
        }
        const f = p.out ? k : 1 - k;
        const x = cx + (p.n.x - cx) * f;
        const y = cy + (p.n.y - cy) * f;
        const back = 0.08;
        const fb = p.out ? Math.max(0, k - back) : Math.min(1, 1 - k + back);
        ctx.beginPath();
        ctx.moveTo(cx + (p.n.x - cx) * fb, cy + (p.n.y - cy) * fb);
        ctx.lineTo(x, y);
        ctx.strokeStyle = 'rgba(' + p.n.rgb + ',' + (0.55 * Math.sin(k * Math.PI)).toFixed(3) + ')';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.lineWidth = 1;
      }

      // shares: a ring runs out; every app and person it crosses lights up
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        const rad = Math.max(0, now - r.t0) * (r.auto ? 0.32 : 0.45); // the first frame can run a hair before the click
        if (rad > r.max) {
          rings.splice(i, 1);
          continue;
        }
        const fade = 1 - rad / r.max;
        ctx.beginPath();
        ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(' + VIOLET + ',' + (fade * (r.auto ? 0.35 : 0.6)).toFixed(3) + ')';
        ctx.lineWidth = r.auto ? 1 : 1.6;
        ctx.stroke();
        ctx.lineWidth = 1;
        nodes.forEach((n) => {
          if (!r.hit.has(n) && Math.hypot(n.x - r.x, n.y - r.y) < rad) {
            r.hit.add(n);
            n.flash = 1;
          }
        });
        people.forEach((p) => {
          const d = Math.hypot(p.x - r.x, p.y - r.y);
          if (Math.abs(d - rad) < 6) p.flash = 1;
        });
        if (!r.auto) {
          ctx.globalAlpha = Math.min(1, fade * 2);
          plate(r.x + 14, r.y - 34, 'POST SHARED  ·  ' + r.hit.size + ' APPS NOTIFIED', VIOLET);
          ctx.globalAlpha = 1;
        }
      }

      // you: the apps near you link to you
      let nearest = null;
      let nearestD = Infinity;
      if (pointer.active) {
        glow(pointer.x, pointer.y, REACH, VIOLET, 0.08);
        nodes.forEach((n) => {
          const d = Math.hypot(n.x - pointer.x, n.y - pointer.y);
          if (d < nearestD) {
            nearestD = d;
            nearest = n;
          }
          if (d < REACH) {
            ctx.beginPath();
            ctx.moveTo(pointer.x, pointer.y);
            ctx.lineTo(n.x, n.y);
            ctx.setLineDash([2, 4]);
            ctx.strokeStyle = 'rgba(' + n.rgb + ',' + ((1 - d / REACH) * 0.5).toFixed(3) + ')';
            ctx.stroke();
            ctx.setLineDash([]);
          }
        });
      }

      // the apps, back to front, sized and lit by depth
      order.forEach((n) => {
        n.glow += ((n === nearest && nearestD < 70 ? 1 : 0) - n.glow) * 0.15;
        n.flash *= 0.95;
        const lit = Math.max(n.glow, n.flash);
        const s = 0.72 + n.depth * 0.38 + lit * 0.25;
        if (lit > 0.05) glow(n.x, n.y, 26 * s, n.rgb, 0.35 * lit);
        tile(n, s, 0.35 + n.depth * 0.45 + lit * 0.4);
        // the front apps carry their name
        if (n.depth > 0.62 || lit > 0.3) {
          ctx.font = '9px ' + mono;
          ctx.fillStyle = 'rgba(' + n.rgb + ',' + (0.25 + (n.depth - 0.62) * 0.9 + lit * 0.5).toFixed(3) + ')';
          ctx.fillText(n.label, n.x + 14 * s, n.y + 3);
        }
      });

      if (pointer.active) {
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 8, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(' + VIOLET + ', 0.8)';
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgb(' + VIOLET + ')';
        ctx.fill();
        if (nearest && nearestD < 70) {
          plate(nearest.x + 18, nearest.y - 32, nearest.label + '  ·  ' + nearest.what + '  ·  VIA BAYT', nearest.rgb);
        }
      }

      // behind the copy the map steps back, so the headline stays clean
      if (mask) {
        ctx.globalCompositeOperation = 'destination-out';
        const mx = (mask.l + mask.r) / 2;
        const my = (mask.t + mask.b) / 2;
        const rx = (mask.r - mask.l) / 2 + 60;
        const ry = (mask.b - mask.t) / 2 + 40;
        ctx.save();
        ctx.translate(mx, my);
        ctx.scale(rx / ry, 1);
        const g = ctx.createRadialGradient(0, 0, ry * 0.35, 0, 0, ry * 1.05);
        g.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(-ry * 1.1, -ry * 1.1, ry * 2.2, ry * 2.2);
        ctx.restore();
        ctx.globalCompositeOperation = 'source-over';
      }
    }

    const start = () => {
      last = performance.now();
      if (!raf) raf = requestAnimationFrame(frame);
    };

    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      // over a button, a link or the screens the cursor scans that instead, so you step back from the map
      pointer.active = !e.target.closest('a, button, label, input, [data-pf-zoom]');
      pointer.t = performance.now();
    });
    host.addEventListener('pointerleave', () => (pointer.active = false));
    host.addEventListener('pointerdown', (e) => {
      if (still || e.target.closest('a, button, [data-pf-zoom]')) return;
      const r = host.getBoundingClientRect();
      share(e.clientX - r.left, e.clientY - r.top, false);
    });

    build();
    if (still) frame(performance.now());
    let resizeRaf = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        build();
        if (still) frame(performance.now());
      });
    }).observe(host);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    }).observe(host);
  }

  // -------------------------
  // Closing panel stream (canvas data-pf-flow="dots" | "boxes" | "hex" | "leaf" | "parcel" | "tiles" | "files" | "badges" | "alerts" | "produce", in the project's shapes): the work drifts
  // on toward the next step. The pointer parts the stream, and pointing at the main button pulls it in at warp
  // speed. Every few idle seconds it surges toward the button once, to show where to go
  // -------------------------
  function initFlow(canvas) {
    const ctx = canvas.getContext('2d');
    const host = canvas.parentElement;
    const hex = canvas.dataset.pfFlow === 'hex';
    const leaf = canvas.dataset.pfFlow === 'leaf';
    const parcel = canvas.dataset.pfFlow === 'parcel';
    const tiles = canvas.dataset.pfFlow === 'tiles'; // app tiles: rounded squares with a mark inside
    const files = canvas.dataset.pfFlow === 'files'; // case files: a page with a folded corner
    const badges = canvas.dataset.pfFlow === 'badges'; // ID badges: a card with a photo and two lines
    const warn = canvas.dataset.pfFlow === 'alerts'; // live alerts: a triangle with a mark
    const produce = canvas.dataset.pfFlow === 'produce'; // fruit and vegetables: a round one with a leaf
    const cvs = canvas.dataset.pfFlow === 'cvs'; // candidates' profiles: a card with a head and lines
    const checks = canvas.dataset.pfFlow === 'checks'; // tasks: a box, some ticked
    const shields = canvas.dataset.pfFlow === 'shields'; // findings: a shield, some with a mark
    const pins = canvas.dataset.pfFlow === 'pins'; // visitors on the map: a location pin
    const chairs = canvas.dataset.pfFlow === 'chairs'; // furniture: a chair in profile
    const qr = canvas.dataset.pfFlow === 'qr'; // digital cards: a QR square
    const petals = canvas.dataset.pfFlow === 'petals'; // beauty: a petal
    const stubs = canvas.dataset.pfFlow === 'stubs'; // support tickets: a ticket stub
    const drops = canvas.dataset.pfFlow === 'drops'; // weather: a raindrop
    const bowls = canvas.dataset.pfFlow === 'bowls'; // home food: a bowl with steam
    const khatam = canvas.dataset.pfFlow === 'stars'; // Islamic pattern: an eight-pointed star
    const bubbles = canvas.dataset.pfFlow === 'bubbles'; // document chat: a chat bubble with a line or two
    const planes = canvas.dataset.pfFlow === 'planes'; // travel: a small plane
    const charts = canvas.dataset.pfFlow === 'charts'; // dashboards: a little bar chart in a tile
    const boxes = hex || parcel || tiles || files || badges || warn || cvs || checks || shields || pins || chairs || qr || petals || stubs || drops || bowls || khatam || bubbles || planes || charts || canvas.dataset.pfFlow === 'boxes'; // hexagons and parcels are outlined and sized like boxes
    const cta = $('.btn.bg-primary', host);
    const accent = getComputedStyle(document.body).getPropertyValue('--pf-accent-rgb').trim() || '89, 255, 192';
    // a few in the project's status colours: maturity levels for hexagons (controls), asset statuses for boxes,
    // attendance statuses for days; leaves are young green, wheat and soil; parcels are the rider's yellow, orange and delivered green
    const PALETTE = planes
      ? ['235, 35, 45', '255, 255, 255', '120, 160, 255', '255, 196, 61']
      : charts
      ? ['123, 31, 232', '31, 78, 168', '232, 36, 91', '20, 199, 138']
      : bubbles
      ? ['25, 194, 123', '138, 111, 224', '114, 222, 215', '255, 255, 255']
      : bowls
      ? ['226, 58, 75', '255, 255, 255', '63, 191, 106', '255, 181, 71']
      : khatam
      ? ['40, 168, 230', '244, 211, 58', '255, 255, 255', '90, 120, 200']
      : qr
      ? ['255, 255, 255', '214, 40, 74', '255, 196, 61', '47, 211, 120']
      : petals
      ? ['246, 168, 206', '212, 160, 238', '255, 214, 232', '231, 72, 155']
      : stubs
      ? ['26, 163, 245', '139, 92, 246', '45, 212, 191', '106, 200, 80']
      : drops
      ? ['139, 195, 74', '120, 170, 230', '255, 255, 255', '244, 123, 32']
      : chairs
      ? ['62, 143, 176', '242, 193, 46', '120, 160, 90', '255, 255, 255']
      : cvs
      ? ['215, 224, 33', '20, 199, 138', '138, 92, 246', '255, 84, 104']
      : checks
      ? ['47, 123, 255', '20, 199, 138', '255, 157, 28', '255, 84, 104']
      : shields
      ? ['111, 92, 255', '255, 84, 104', '255, 157, 28', '20, 199, 138']
      : pins
      ? ['56, 182, 255', '255, 59, 78', '20, 199, 138', '255, 214, 10']
      : produce
      ? ['240, 52, 62', '63, 178, 72', '255, 168, 30', '255, 205, 40']
      : warn
      ? ['34, 214, 255', '255, 77, 109', '255, 214, 10', '47, 211, 120']
      : badges
      ? ['242, 156, 79', '251, 191, 36', '26, 160, 255', '47, 211, 120']
      : files
      ? ['9, 166, 255', '255, 157, 28', '167, 139, 250', '47, 211, 120']
      : tiles
      ? ['47, 123, 255', '167, 139, 250', '47, 212, 196', '255, 179, 71']
      : parcel
      ? ['251, 213, 79', '255, 138, 61', '47, 227, 140', '248, 203, 51']
      : leaf
      ? ['132, 204, 22', '245, 197, 66', '176, 122, 72', '34, 197, 94']
      : hex
      ? ['255, 92, 92', '255, 179, 71', '47, 212, 196', '47, 227, 140']
      : boxes
        ? ['79, 142, 247', '47, 227, 140', '255, 107, 107', '246, 194, 62']
        : ['47, 227, 140', '255, 179, 71', '255, 92, 92', '124, 132, 255'];
    const PART_R = 110; // how far the pointer parts the stream
    const still = !motionOK();
    const pointer = { x: 0, y: 0, active: false, t: 0 };
    const goal = { x: 0, y: 0 };
    let w = 0;
    let h = 0;
    let parts = [];
    let warp = 0;
    let warpTo = 0;
    let hovering = false;
    let nextSurge = performance.now() + 4000;
    let raf = 0;
    let visible = false;

    const spawn = (x) => {
      const z = 0.3 + Math.random() * 0.7; // depth: nearer is bigger, brighter and faster
      const lane = Math.random() * h;
      return {
        x,
        y: lane,
        lane,
        z,
        v: 0.25 + z * 0.8,
        size: leaf ? 3.5 + z * 4.5 : parcel || tiles || cvs || pins || chairs || qr || stubs || bowls || khatam || bubbles || planes || charts ? 5 + z * 5 : petals || drops ? 4 + z * 5 : shields ? 4 + z * 5 : boxes ? 3 + z * 4 : 1.1 + z * 1.7,
        phase: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * (leaf ? 0.05 : 0.02), // leaves tumble
        rot: Math.random() * Math.PI,
        rgb: Math.random() < (leaf ? 0.5 : 0.22) ? PALETTE[Math.floor(Math.random() * PALETTE.length)] : accent,
        lit: 0,
      };
    };

    function build() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      parts = Array.from({ length: Math.round((w * h) / (boxes ? 6500 : leaf ? 5200 : 2600)) }, () => spawn(Math.random() * w));
      if (cta) {
        const r = cta.getBoundingClientRect();
        const hr = host.getBoundingClientRect();
        goal.x = r.left - hr.left + r.width / 2;
        goal.y = r.top - hr.top + r.height / 2;
      }
    }

    function frame(now) {
      raf = visible && !still ? requestAnimationFrame(frame) : 0;
      // idle: a short surge toward the button now and then
      if (!hovering && now > nextSurge) {
        warpTo = 0.55;
        if (now > nextSurge + 900) {
          warpTo = 0;
          nextSurge = now + 6500;
        }
      }
      warp += (warpTo - warp) * 0.06;
      ctx.clearRect(0, 0, w, h);

      // the button as a portal while the stream is pulled in
      if (cta && warp > 0.02) {
        for (let k = 0; k < 3; k++) {
          const t = ((now / 1400 + k / 3) % 1);
          ctx.beginPath();
          ctx.arc(goal.x, goal.y, 30 + t * 110, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(' + accent + ', ' + (warp * (1 - t) * 0.35).toFixed(3) + ')';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      parts.forEach((p) => {
        const speed = p.v * (1 + warp * 9);
        p.x += still ? 0 : speed;
        let ty = p.lane + Math.sin(now * 0.0005 + p.phase) * 12 * p.z;
        // warp: lanes bend in toward the button as they near it
        if (cta && warp > 0.01 && p.x < goal.x) {
          const k = Math.max(0, 1 - (goal.x - p.x) / (w * 0.7));
          ty += (goal.y - ty) * warp * k * k;
        }
        if (pointer.active) {
          const dx = p.x - pointer.x;
          const dy = ty - pointer.y;
          const d = Math.hypot(dx, dy);
          if (d < PART_R) {
            const f = 1 - d / PART_R;
            ty += (dy >= 0 ? 1 : -1) * f * f * 46;
            p.lit = Math.max(p.lit, f);
          }
        }
        p.y += (ty - p.y) * 0.1;
        p.lit *= 0.95;
        p.rot += p.spin * (1 + warp * 4);
        if (p.x > w + 24 || (cta && warp > 0.3 && Math.hypot(p.x - goal.x, p.y - goal.y) < 18)) Object.assign(p, spawn(-24));

        // fade in from the left edge and out past the right one
        const edge = Math.min(1, p.x / 90, (w - p.x) / 60);
        if (edge <= 0) return;
        const a = ((boxes ? 0.1 : 0.16) + p.z * (boxes ? 0.32 : 0.42) + p.lit * 0.55 + warp * 0.2) * edge;
        const rgb = p.lit > 0.25 ? '255, 255, 255' : p.rgb;
        ctx.strokeStyle = ctx.fillStyle = 'rgba(' + rgb + ', ' + Math.min(1, a).toFixed(3) + ')';

        if (warp > 0.08) {
          // at speed, a streak behind each one
          ctx.beginPath();
          ctx.moveTo(p.x - speed * (2 + warp * 5), p.y);
          ctx.lineTo(p.x, p.y);
          ctx.lineWidth = boxes ? 1 + p.z : 0.8 + p.z;
          ctx.stroke();
        }
        if (hex) {
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const t = p.rot + (k * Math.PI) / 3;
            ctx[k ? 'lineTo' : 'moveTo'](p.x + Math.cos(t) * p.size * 0.62, p.y + Math.sin(t) * p.size * 0.62);
          }
          ctx.closePath();
          ctx.lineWidth = 1;
          ctx.stroke();
        } else if (leaf) {
          // a leaf: two arcs meeting at the tips, turning as it drifts
          const s = p.size;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.beginPath();
          ctx.moveTo(-s, 0);
          ctx.quadraticCurveTo(0, -s * 0.75, s, 0);
          ctx.quadraticCurveTo(0, s * 0.75, -s, 0);
          ctx.fill();
          ctx.restore();
        } else if (boxes) {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.lineWidth = 1;
          if (warn) {
            // an alert, upright: a triangle and its mark
            const s = p.size * 0.62;
            ctx.rotate(-p.rot + Math.sin(p.rot) * 0.15);
            ctx.beginPath();
            ctx.moveTo(0, -s);
            ctx.lineTo(s * 0.95, s * 0.68);
            ctx.lineTo(-s * 0.95, s * 0.68);
            ctx.closePath();
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(0, -s * 0.3);
            ctx.lineTo(0, s * 0.22);
            ctx.stroke();
            ctx.fillRect(-0.7, s * 0.36, 1.4, 1.4);
            ctx.restore();
            return;
          }
          if (cvs) {
            // a candidate's profile, upright: a cut card, a head on the left and three lines
            const s = p.size;
            ctx.rotate(-p.rot + Math.sin(p.rot) * 0.2);
            ctx.beginPath();
            ctx.moveTo(-s * 0.55, -s * 0.36);
            ctx.lineTo(s * 0.45, -s * 0.36);
            ctx.lineTo(s * 0.55, -s * 0.26);
            ctx.lineTo(s * 0.55, s * 0.36);
            ctx.lineTo(-s * 0.45, s * 0.36);
            ctx.lineTo(-s * 0.55, s * 0.26);
            ctx.closePath();
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(-s * 0.25, -s * 0.06, s * 0.12, 0, Math.PI * 2);
            ctx.moveTo(-s * 0.4, s * 0.22);
            ctx.lineTo(-s * 0.1, s * 0.22);
            ctx.moveTo(s * 0.02, -s * 0.14);
            ctx.lineTo(s * 0.38, -s * 0.14);
            ctx.moveTo(s * 0.02, s * 0.02);
            ctx.lineTo(s * 0.3, s * 0.02);
            ctx.moveTo(s * 0.02, s * 0.18);
            ctx.lineTo(s * 0.36, s * 0.18);
            ctx.stroke();
            ctx.restore();
            return;
          }
          if (checks) {
            // a task: a box, and a tick in the ones that are done
            const s = p.size * 0.8;
            ctx.rotate(-p.rot * 0.3);
            ctx.strokeRect(-s / 2, -s / 2, s, s);
            if (p.rgb !== accent) {
              ctx.beginPath();
              ctx.moveTo(-s * 0.25, 0);
              ctx.lineTo(-s * 0.05, s * 0.22);
              ctx.lineTo(s * 0.28, -s * 0.22);
              ctx.stroke();
            }
            ctx.restore();
            return;
          }
          if (shields) {
            // a shield, upright, with a mark on the ones that are findings
            const s = p.size * 0.62;
            ctx.rotate(-p.rot + Math.sin(p.rot) * 0.15);
            ctx.beginPath();
            ctx.moveTo(0, -s);
            ctx.lineTo(s * 0.85, -s * 0.6);
            ctx.lineTo(s * 0.72, s * 0.3);
            ctx.lineTo(0, s);
            ctx.lineTo(-s * 0.72, s * 0.3);
            ctx.lineTo(-s * 0.85, -s * 0.6);
            ctx.closePath();
            ctx.stroke();
            if (p.rgb !== accent) {
              ctx.beginPath();
              ctx.moveTo(0, -s * 0.45);
              ctx.lineTo(0, s * 0.1);
              ctx.stroke();
              ctx.fillRect(-0.7, s * 0.28, 1.4, 1.4);
            }
            ctx.restore();
            return;
          }
          if (planes) {
            // a plane in silhouette, flying the way it drifts
            const s = p.size * 0.7;
            ctx.rotate(-p.rot);
            ctx.beginPath();
            ctx.moveTo(s, 0);
            ctx.lineTo(-s * 0.7, -s * 0.18);
            ctx.lineTo(-s * 0.7, s * 0.18);
            ctx.closePath();
            ctx.fill();
            ctx.fillRect(-s * 0.2, -s * 0.75, s * 0.32, s * 1.5);
            ctx.fillRect(-s * 0.8, -s * 0.35, s * 0.2, s * 0.7);
            ctx.restore();
            return;
          }
          if (charts) {
            // a tile with three bars
            const s = p.size * 0.7;
            ctx.rotate(-p.rot * 0.3);
            ctx.strokeRect(-s, -s * 0.8, s * 2, s * 1.6);
            ctx.fillRect(-s * 0.6, s * 0.1, s * 0.3, s * 0.45);
            ctx.fillRect(-s * 0.15, -s * 0.3, s * 0.3, s * 0.85);
            ctx.fillRect(s * 0.3, -s * 0.05, s * 0.3, s * 0.6);
            ctx.restore();
            return;
          }
          if (bubbles) {
            // a chat bubble, level, with its tail and two lines of text
            const s = p.size * 0.75;
            ctx.rotate(-p.rot);
            ctx.beginPath();
            ctx.moveTo(-s, -s * 0.6);
            ctx.lineTo(s, -s * 0.6);
            ctx.lineTo(s, s * 0.4);
            ctx.lineTo(-s * 0.2, s * 0.4);
            ctx.lineTo(-s * 0.6, s * 0.8);
            ctx.lineTo(-s * 0.55, s * 0.4);
            ctx.lineTo(-s, s * 0.4);
            ctx.closePath();
            ctx.stroke();
            ctx.fillRect(-s * 0.65, -s * 0.25, s * 1.2, 1.2);
            ctx.fillRect(-s * 0.65, s * 0.05, s * 0.8, 1.2);
            ctx.restore();
            return;
          }
          if (bowls) {
            // a bowl, level, with two curls of steam
            const s = p.size * 0.7;
            ctx.rotate(-p.rot);
            ctx.beginPath();
            ctx.moveTo(-s, -s * 0.1);
            ctx.lineTo(s, -s * 0.1);
            ctx.arc(0, -s * 0.1, s, 0, Math.PI);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(-s * 0.3, -s * 0.35);
            ctx.quadraticCurveTo(-s * 0.55, -s * 0.65, -s * 0.3, -s * 0.95);
            ctx.moveTo(s * 0.25, -s * 0.35);
            ctx.quadraticCurveTo(s * 0.5, -s * 0.65, s * 0.25, -s * 0.95);
            ctx.stroke();
            ctx.restore();
            return;
          }
          if (khatam) {
            // an eight-pointed star: two squares, one turned
            const s = p.size * 0.6;
            ctx.rotate(p.rot * 0.3);
            ctx.strokeRect(-s * 0.7, -s * 0.7, s * 1.4, s * 1.4);
            ctx.rotate(Math.PI / 4);
            ctx.strokeRect(-s * 0.7, -s * 0.7, s * 1.4, s * 1.4);
            ctx.restore();
            return;
          }
          if (qr) {
            // a QR square: three finder corners and a few modules
            const s = p.size * 0.9;
            ctx.rotate(-p.rot * 0.5);
            ctx.strokeRect(-s / 2, -s / 2, s, s);
            const m = s / 5;
            [[0, 0], [3, 0], [0, 3]].forEach(([i, j]) => ctx.fillRect(-s / 2 + i * m + 1, -s / 2 + j * m + 1, m * 1.6, m * 1.6));
            ctx.fillRect(-s / 2 + 3 * m + 1, -s / 2 + 3 * m + 1, m, m);
            ctx.restore();
            return;
          }
          if (petals) {
            // a petal, turning as it drifts
            const s = p.size * 0.6;
            ctx.beginPath();
            ctx.moveTo(0, -s);
            ctx.quadraticCurveTo(s * 0.9, 0, 0, s);
            ctx.quadraticCurveTo(-s * 0.9, 0, 0, -s);
            ctx.fill();
            ctx.restore();
            return;
          }
          if (stubs) {
            // a ticket stub, level
            const s = p.size * 0.7;
            ctx.rotate(-p.rot);
            ctx.beginPath();
            ctx.moveTo(-s, -s * 0.5);
            ctx.lineTo(s, -s * 0.5);
            ctx.arc(s, 0, s * 0.18, -Math.PI / 2, Math.PI / 2, true);
            ctx.lineTo(-s, s * 0.5);
            ctx.arc(-s, 0, s * 0.18, Math.PI / 2, -Math.PI / 2, true);
            ctx.closePath();
            ctx.stroke();
            ctx.restore();
            return;
          }
          if (drops) {
            // a raindrop, falling
            const s = p.size * 0.55;
            ctx.rotate(-p.rot);
            ctx.beginPath();
            ctx.moveTo(0, -s);
            ctx.quadraticCurveTo(s * 0.8, s * 0.3, 0, s * 0.8);
            ctx.quadraticCurveTo(-s * 0.8, s * 0.3, 0, -s);
            ctx.stroke();
            ctx.restore();
            return;
          }
          if (chairs) {
            // a chair in profile, upright: back, seat and two legs
            const s = p.size * 0.5;
            ctx.rotate(-p.rot + Math.sin(p.rot) * 0.12);
            ctx.beginPath();
            ctx.moveTo(-s * 0.5, -s);
            ctx.lineTo(-s * 0.5, s);
            ctx.moveTo(-s * 0.5, s * 0.1);
            ctx.lineTo(s * 0.55, s * 0.1);
            ctx.lineTo(s * 0.55, s);
            ctx.stroke();
            ctx.restore();
            return;
          }
          if (pins) {
            // a map pin, upright: round on top, pointed below, a hole in the middle
            const s = p.size * 0.5;
            ctx.rotate(-p.rot);
            ctx.beginPath();
            ctx.arc(0, -s * 0.35, s * 0.65, Math.PI * 0.82, Math.PI * 2.18);
            ctx.lineTo(0, s);
            ctx.closePath();
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(0, -s * 0.35, s * 0.22, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
            return;
          }
          if (badges) {
            // an ID badge, upright: the clip slot, a photo circle and two lines
            const s = p.size;
            ctx.rotate(-p.rot + Math.sin(p.rot) * 0.2);
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(-s * 0.36, -s / 2, s * 0.72, s, s * 0.12);
            else ctx.rect(-s * 0.36, -s / 2, s * 0.72, s);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(-s * 0.1, -s * 0.38);
            ctx.lineTo(s * 0.1, -s * 0.38);
            ctx.moveTo(-s * 0.2, s * 0.22);
            ctx.lineTo(s * 0.2, s * 0.22);
            ctx.moveTo(-s * 0.13, s * 0.34);
            ctx.lineTo(s * 0.13, s * 0.34);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(0, -s * 0.08, s * 0.14, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
            return;
          }
          if (files) {
            // a case file, upright: the folded corner and three lines of text
            const s = p.size;
            const k = s * 0.32;
            ctx.rotate(-p.rot + Math.sin(p.rot) * 0.25);
            ctx.beginPath();
            ctx.moveTo(-s * 0.4, -s / 2);
            ctx.lineTo(s * 0.4 - k, -s / 2);
            ctx.lineTo(s * 0.4, -s / 2 + k);
            ctx.lineTo(s * 0.4, s / 2);
            ctx.lineTo(-s * 0.4, s / 2);
            ctx.closePath();
            ctx.stroke();
            ctx.beginPath();
            for (let i = 0; i < 3; i++) {
              ctx.moveTo(-s * 0.22, -s * 0.05 + i * s * 0.17);
              ctx.lineTo(s * (i === 2 ? 0.05 : 0.22), -s * 0.05 + i * s * 0.17);
            }
            ctx.stroke();
            ctx.restore();
            return;
          }
          if (tiles) {
            // an app tile: a rounded square with a small mark in the middle
            const s = p.size;
            ctx.rotate(-p.rot);
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(-s / 2, -s / 2, s, s, s * 0.28);
            else ctx.rect(-s / 2, -s / 2, s, s);
            ctx.stroke();
            ctx.fillRect(-s * 0.14, -s * 0.14, s * 0.28, s * 0.28);
            ctx.restore();
            return;
          }
          ctx.strokeRect(-p.size / 2, -p.size / 2, p.size, p.size);
          if (parcel) {
            // the parcel's tape: down the middle and across the lid
            ctx.beginPath();
            ctx.moveTo(0, -p.size / 2);
            ctx.lineTo(0, p.size / 2);
            ctx.moveTo(-p.size / 2, -p.size * 0.15);
            ctx.lineTo(p.size / 2, -p.size * 0.15);
            ctx.stroke();
          }
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          if (produce && p.size > 1.6) {
            // a leaf on top, turning as it drifts
            ctx.save();
            ctx.translate(p.x, p.y - p.size);
            ctx.rotate(p.rot);
            ctx.fillStyle = 'rgba(80, 190, 90, ' + Math.min(1, a).toFixed(3) + ')';
            ctx.beginPath();
            ctx.ellipse(0, -p.size * 0.5, p.size * 0.35, p.size * 0.7, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      });
    }

    const start = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      pointer.active = !e.target.closest('a, button');
    });
    host.addEventListener('pointerleave', () => (pointer.active = false));
    if (cta) {
      const on = () => {
        hovering = true;
        warpTo = 1;
      };
      const off = () => {
        hovering = false;
        warpTo = 0;
        nextSurge = performance.now() + 6500;
      };
      cta.addEventListener('pointerenter', on);
      cta.addEventListener('focus', on);
      cta.addEventListener('pointerleave', off);
      cta.addEventListener('blur', off);
    }

    build();
    if (still) frame(performance.now());
    let resizeRaf = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        build();
        if (still) frame(performance.now());
      });
    }).observe(host);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    }).observe(host);
  }

  // -------------------------
  // Case board (data-pf-field="cases"): reported cases scattered like an evidence board, each a file with a thread
  // to the person who reported it and the person it is about (both sides of the story). An inspector's lens circles
  // the screens and magnifies what it passes over: the case number and where the case stands. The pointer steers
  // the lens; a click moves the nearest case on to its next status. Cases under the copy stay faint
  // -------------------------
  function initCases(canvas) {
    const ctx = canvas.getContext('2d');
    const host = canvas.parentElement;
    const copy = $('.pf-hero-copy', host);
    const core = $('[data-pf-stack]', host);
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    // the product's statuses, in order: [label, rgb]
    const STATUS = [
      ['NEW REPORT', '125, 211, 252'],
      ['IN PROGRESS', '9, 166, 255'],
      ['RETURNED', '255, 157, 28'],
      ['FINAL REPORT', '167, 139, 250'],
      ['CLOSED', '47, 211, 120'],
    ];
    const TYPES = ['BRIBERY', 'THEFT', 'HARASSMENT', 'FRAUD', 'ABUSE', 'MISCONDUCT', 'MISUSE OF ACCESS'];
    const REPORTER = '9, 166, 255';
    const REPORTED = '255, 120, 110';
    const MAG = 1.75; // the lens's magnification
    const still = !motionOK();
    const pointer = { x: 0, y: 0, active: false, t: 0 };
    let w = 0;
    let h = 0;
    let dpr = 1;
    let mask = null;
    let box = null; // the screens, which the lens circles
    let cases = [];
    let dust = [];
    let rings = [];
    const lens = { x: 0, y: 0, r: 96, a: 0 };
    let last = performance.now();
    let raf = 0;
    let visible = false;

    const inMask = (x, y, pad) => mask && x > mask.l - pad && x < mask.r + pad && y > mask.t - pad && y < mask.b + pad;

    function build() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const hr = host.getBoundingClientRect();
      mask = null;
      if (copy) {
        const r = copy.getBoundingClientRect();
        mask = { l: r.left - hr.left, r: r.right - hr.left, t: r.top - hr.top, b: r.bottom - hr.top };
      }
      if (core && core.offsetWidth) {
        const r = core.getBoundingClientRect();
        box = { l: r.left - hr.left, r: r.right - hr.left, t: r.top - hr.top, b: r.bottom - hr.top };
      } else {
        box = { l: w * 0.5, r: w * 0.95, t: h * 0.25, b: h * 0.8 };
      }
      lens.r = Math.max(52, Math.min(78, w * 0.052));

      // cases: denser around the screens, sparse under the copy; never two on top of each other
      const n = Math.max(12, Math.min(40, Math.round((w * h) / 30000)));
      cases = [];
      let tries = 0;
      while (cases.length < n && tries++ < n * 40) {
        const x = 24 + Math.random() * (w - 48);
        const y = 30 + Math.random() * (h - 60);
        if (inMask(x, y, 0) && Math.random() < 0.7) continue;
        if (cases.some((c) => Math.hypot(c.x - x, c.y - y) < 90)) continue;
        const side = Math.random() < 0.5 ? -1 : 1;
        const spread = 34 + Math.random() * 26;
        cases.push({
          x,
          y,
          ox: x,
          oy: y,
          ph: Math.random() * Math.PI * 2,
          s: Math.floor(Math.random() * 4), // never starts closed
          id: '#12202405' + String(Math.floor(10000 + Math.random() * 89999)),
          type: TYPES[Math.floor(Math.random() * TYPES.length)],
          // the two sides: the reporter on one, the reported on the other
          a: { dx: -side * spread, dy: (Math.random() - 0.5) * 40 },
          b: { dx: side * spread * (0.8 + Math.random() * 0.4), dy: (Math.random() - 0.5) * 44 },
          seen: 0, // how long the lens has been on it
          lit: 0,
          flash: 0,
        });
      }
      dust = Array.from({ length: Math.min(160, Math.round((w * h) / 9000)) }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.01,
        vy: (Math.random() - 0.5) * 0.01,
        z: Math.random(),
      }));
      rings = [];
      if (!lens.x) {
        lens.x = box.l - lens.r * 0.4;
        lens.y = box.t + (box.b - box.t) * 0.5;
      }
    }

    // where the lens goes when nobody steers it: a slow loop just outside the screens (through the gap beside the
    // copy, along the band above them, back along the band below), so it is always in view and never on the text
    function patrol(now) {
      const R = lens.r;
      const L = Math.max(mask ? mask.r + R * 0.75 : R, box.l - R * 1.05);
      const Rt = Math.min(w - R * 0.9, box.r + R * 0.6);
      const T = Math.max(R * 0.9, box.t - R * 1.05);
      const B = Math.min(h - R * 0.9, box.b + R * 1.05);
      // the loop's length, its corners rounded off by the easing below
      const sides = [Rt - L, B - T, Rt - L, B - T];
      const total = sides[0] + sides[1] + sides[2] + sides[3];
      let s = ((now * 0.035) % total + total) % total;
      const ease = (u) => u * u * (3 - 2 * u); // slows into each corner, so the lens seems to look around
      if (s < sides[0]) return { x: L + (Rt - L) * ease(s / sides[0]), y: T };
      s -= sides[0];
      if (s < sides[1]) return { x: Rt, y: T + (B - T) * ease(s / sides[1]) };
      s -= sides[1];
      if (s < sides[2]) return { x: Rt - (Rt - L) * ease(s / sides[2]), y: B };
      s -= sides[2];
      return { x: L, y: B - (B - T) * ease(s / sides[3]) };
    }

    // a case file: a page with a folded corner and three lines of text
    function file(x, y, s, rgb, a, fill) {
      const fw = 9 * s;
      const fh = 12 * s;
      const k = 3.4 * s;
      const l = x - fw / 2;
      const t = y - fh / 2;
      ctx.beginPath();
      ctx.moveTo(l, t);
      ctx.lineTo(l + fw - k, t);
      ctx.lineTo(l + fw, t + k);
      ctx.lineTo(l + fw, t + fh);
      ctx.lineTo(l, t + fh);
      ctx.closePath();
      if (fill) {
        ctx.fillStyle = 'rgba(' + rgb + ', ' + (a * 0.22).toFixed(3) + ')';
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(' + rgb + ', ' + a.toFixed(3) + ')';
      ctx.lineWidth = Math.max(1, s * 0.75);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(l + fw - k, t);
      ctx.lineTo(l + fw - k, t + k);
      ctx.lineTo(l + fw, t + k);
      for (let i = 0; i < 3; i++) {
        const ly = t + fh * (0.42 + i * 0.18);
        ctx.moveTo(l + fw * 0.22, ly);
        ctx.lineTo(l + fw * (i === 2 ? 0.55 : 0.78), ly);
      }
      ctx.lineWidth = Math.max(0.6, s * 0.5);
      ctx.stroke();
    }

    // a person: a head and shoulders, in the side's colour
    function person(x, y, s, rgb, a) {
      ctx.fillStyle = 'rgba(' + rgb + ', ' + a.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(x, y - 2.2 * s, 1.9 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y + 3.2 * s, 3.2 * s, Math.PI, 0);
      ctx.fill();
    }

    // one case: the threads first, then both sides, then the file
    function drawCase(c, s, boost) {
      const [, rgb] = STATUS[c.s];
      const faint = inMask(c.x, c.y, 24) ? 0.3 : 1;
      const a = Math.min(1, (0.2 + c.lit * 0.5 + c.flash * 0.6 + boost) * faint);
      const ax = c.x + c.a.dx * s * 0.6;
      const ay = c.y + c.a.dy * s * 0.6;
      const bx = c.x + c.b.dx * s * 0.6;
      const by = c.y + c.b.dy * s * 0.6;
      ctx.lineWidth = Math.max(0.6, s * 0.5);
      ctx.setLineDash(boost ? [] : [2, 3]);
      ctx.strokeStyle = 'rgba(' + REPORTER + ', ' + (a * 0.45).toFixed(3) + ')';
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.quadraticCurveTo((ax + c.x) / 2, Math.min(ay, c.y) - 10 * s, c.x, c.y);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(' + REPORTED + ', ' + (a * 0.45).toFixed(3) + ')';
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.quadraticCurveTo((bx + c.x) / 2, Math.max(by, c.y) + 10 * s, bx, by);
      ctx.stroke();
      ctx.setLineDash([]);
      person(ax, ay, s * 0.7, REPORTER, a * 0.8);
      person(bx, by, s * 0.7, REPORTED, a * 0.8);
      file(c.x, c.y, s, rgb, Math.min(1, a + 0.15), boost > 0 || c.flash > 0.1);
    }

    // a cut-corner plate with the case number, its type and status, beside the magnified file
    function plate(x, y, c) {
      const [label, rgb] = STATUS[c.s];
      ctx.font = '600 10px ' + mono;
      const t1 = c.id;
      const t2 = c.type + ' · ' + label;
      const tw = Math.max(ctx.measureText(t1).width, ctx.measureText(t2).width) + 22;
      const th = 36;
      const k = 5;
      if (x + tw > w - 6) x -= tw + 44;
      y = Math.max(6, Math.min(h - th - 6, y - th / 2));
      ctx.beginPath();
      ctx.moveTo(x + k, y);
      ctx.lineTo(x + tw - k, y);
      ctx.lineTo(x + tw, y + k);
      ctx.lineTo(x + tw, y + th - k);
      ctx.lineTo(x + tw - k, y + th);
      ctx.lineTo(x + k, y + th);
      ctx.lineTo(x, y + th - k);
      ctx.lineTo(x, y + k);
      ctx.closePath();
      ctx.fillStyle = 'rgba(4, 12, 28, 0.92)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(' + rgb + ', 0.75)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = 'rgb(' + rgb + ')';
      ctx.fillRect(x, y + 8, 2, th - 16);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.fillText(t1, x + 11, y + 15);
      ctx.fillStyle = 'rgba(' + rgb + ', 0.95)';
      ctx.font = '9px ' + mono;
      ctx.fillText(t2, x + 11, y + 28);
    }

    function advance(c, now) {
      c.s = (c.s + 1) % STATUS.length;
      c.flash = 1;
      c.seen = 0;
      rings.push({ x: c.x, y: c.y, t0: now, rgb: STATUS[c.s][1] });
    }

    function frame(now) {
      raf = 0;
      const dt = Math.min(48, now - last);
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // the lens: to the pointer while it's steering, otherwise around the screens
      const steer = pointer.active && now - pointer.t < 2600;
      const goal = steer ? { x: pointer.x, y: pointer.y } : patrol(now);
      const ease = still ? 1 : 1 - Math.pow(steer ? 0.86 : 0.97, dt / 16);
      lens.x += (goal.x - lens.x) * ease;
      lens.y += (goal.y - lens.y) * ease;
      lens.a = Math.min(1, lens.a + dt * 0.002);

      // dust
      dust.forEach((d) => {
        if (!still) {
          d.x = (d.x + d.vx * dt + w) % w;
          d.y = (d.y + d.vy * dt + h) % h;
        }
        const faint = inMask(d.x, d.y, 0) ? 0.35 : 1;
        ctx.fillStyle = 'rgba(160, 205, 255, ' + ((0.06 + d.z * 0.14) * faint).toFixed(3) + ')';
        ctx.fillRect(d.x, d.y, 1 + d.z, 1 + d.z);
      });

      // cases drift a little around where they were pinned; the lens notices the ones it passes over
      const found = [];
      cases.forEach((c) => {
        if (!still) {
          c.x = c.ox + Math.sin(now * 0.00031 + c.ph) * 5;
          c.y = c.oy + Math.cos(now * 0.00027 + c.ph) * 4;
        }
        const d = Math.hypot(c.x - lens.x, c.y - lens.y);
        const under = d < lens.r * 0.95;
        c.lit += ((under ? 1 : 0) - c.lit) * Math.min(1, dt * 0.006);
        c.flash *= Math.pow(0.97, dt / 16);
        if (under) {
          found.push(c);
          c.seen += dt;
          // the lens dwells long enough and the case moves on: the investigation goes on while you watch
          if (!still && c.seen > 3600 && !steer) advance(c, now);
        } else c.seen = 0;
        drawCase(c, 1, 0);
      });

      // a status change rings out in the new status's colour
      rings = rings.filter((r) => {
        const age = (now - r.t0) / 1100;
        if (age >= 1) return false;
        ctx.strokeStyle = 'rgba(' + r.rgb + ', ' + (0.7 * (1 - age)).toFixed(3) + ')';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(r.x, r.y, Math.max(0, 8 + age * 46), 0, Math.PI * 2);
        ctx.stroke();
        return true;
      });

      // the lens: everything under it again, magnified around its centre, clipped to the glass
      const R = lens.r;
      ctx.save();
      ctx.beginPath();
      ctx.arc(lens.x, lens.y, R, 0, Math.PI * 2);
      ctx.clip();
      const glass = ctx.createRadialGradient(lens.x - R * 0.3, lens.y - R * 0.35, R * 0.1, lens.x, lens.y, R);
      glass.addColorStop(0, 'rgba(9, 166, 255, 0.16)');
      glass.addColorStop(1, 'rgba(4, 14, 34, 0.86)');
      ctx.fillStyle = glass;
      ctx.fillRect(lens.x - R, lens.y - R, R * 2, R * 2);
      ctx.translate(lens.x, lens.y);
      ctx.scale(MAG, MAG);
      ctx.translate(-lens.x, -lens.y);
      // a fine grid on the glass, like a loupe's reticle
      ctx.strokeStyle = 'rgba(9, 166, 255, 0.08)';
      ctx.lineWidth = 0.5;
      for (let g = -R; g <= R; g += 12) {
        ctx.beginPath();
        ctx.moveTo(lens.x + g, lens.y - R);
        ctx.lineTo(lens.x + g, lens.y + R);
        ctx.moveTo(lens.x - R, lens.y + g);
        ctx.lineTo(lens.x + R, lens.y + g);
        ctx.stroke();
      }
      cases.forEach((c) => {
        if (Math.hypot(c.x - lens.x, c.y - lens.y) < R / MAG + 60) drawCase(c, 1, 0.55);
      });
      ctx.restore();

      // the rim, its ticks and the handle
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(9, 166, 255, ' + (0.85 * lens.a).toFixed(3) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(lens.x, lens.y, R, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, ' + (0.25 * lens.a).toFixed(3) + ')';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(lens.x, lens.y, R + 5, -Math.PI * 0.95, -Math.PI * 0.55);
      ctx.stroke();
      for (let k = 0; k < 24; k++) {
        const t = (k / 24) * Math.PI * 2 + now * (still ? 0 : 0.00005);
        const r1 = R - (k % 6 === 0 ? 9 : 5);
        ctx.strokeStyle = 'rgba(9, 166, 255, ' + ((k % 6 === 0 ? 0.6 : 0.3) * lens.a).toFixed(3) + ')';
        ctx.beginPath();
        ctx.moveTo(lens.x + Math.cos(t) * r1, lens.y + Math.sin(t) * r1);
        ctx.lineTo(lens.x + Math.cos(t) * (R - 1.5), lens.y + Math.sin(t) * (R - 1.5));
        ctx.stroke();
      }
      const hx = lens.x + Math.cos(Math.PI * 0.25) * R;
      const hy = lens.y + Math.sin(Math.PI * 0.25) * R;
      ctx.strokeStyle = 'rgba(9, 166, 255, ' + (0.7 * lens.a).toFixed(3) + ')';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(hx + 4, hy + 4);
      ctx.lineTo(hx + R * 0.42, hy + R * 0.42);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(4, 14, 34, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(hx + 10, hy + 10);
      ctx.lineTo(hx + R * 0.38, hy + R * 0.38);
      ctx.stroke();
      ctx.lineCap = 'butt';

      // what the lens has found: the nearest case gets its plate
      found.sort((p, q) => Math.hypot(p.x - lens.x, p.y - lens.y) - Math.hypot(q.x - lens.x, q.y - lens.y));
      found.slice(0, 1).forEach((c) => {
        const mx = lens.x + (c.x - lens.x) * MAG;
        const my = lens.y + (c.y - lens.y) * MAG;
        if (Math.hypot(mx - lens.x, my - lens.y) > R) return;
        ctx.globalAlpha = Math.min(1, c.lit * 1.4);
        plate(lens.x + R + 18, my, c);
        // a leader from the magnified file to its plate
        ctx.strokeStyle = 'rgba(' + STATUS[c.s][1] + ', 0.6)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(mx + 12, my);
        ctx.lineTo(lens.x + R + 18, Math.max(24, Math.min(h - 24, my)));
        ctx.stroke();
        ctx.globalAlpha = 1;
      });

      if (!still && visible) raf = requestAnimationFrame(frame);
    }

    const start = () => {
      last = performance.now();
      if (!raf) raf = requestAnimationFrame(frame);
    };

    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      // over the copy, a button or the screens the lens goes back to its round
      pointer.active = !e.target.closest('a, button, [data-pf-zoom], .pf-hero-copy');
      pointer.t = performance.now();
    });
    host.addEventListener('pointerleave', () => (pointer.active = false));
    host.addEventListener('pointerdown', (e) => {
      if (still || e.target.closest('a, button, [data-pf-zoom], .pf-hero-copy')) return;
      const r = host.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      let best = null;
      let bestD = 120;
      cases.forEach((c) => {
        const d = Math.hypot(c.x - x, c.y - y);
        if (d < bestD) {
          bestD = d;
          best = c;
        }
      });
      if (best) advance(best, performance.now());
    });

    build();
    if (still) frame(performance.now());
    let resizeRaf = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        build();
        if (still) frame(performance.now());
      });
    }).observe(host);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    }).observe(host);
  }

  // -------------------------
  // Gate field (data-pf-field="gates"): people stream across the hero in lanes and pass through turnstile light
  // curtains. Each gate checks them: green, they walk on and the gate's count goes up; red, they stop and turn
  // back. Guards patrol along the gates. Staff, contractors and visitors in their own colours. Point at a gate to
  // read it; click it to lock it (every one is turned back) and click again to open it. Faint under the copy
  // -------------------------
  function initGates(canvas) {
    const ctx = canvas.getContext('2d');
    const host = canvas.parentElement;
    const copy = $('.pf-hero-copy', host);
    const core = $('[data-pf-stack]', host);
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    // who walks: [label, rgb, share of the crowd, how often they have access]
    const KINDS = [
      ['STAFF', '242, 156, 79', 0.55, 0.94],
      ['CONTRACTOR', '251, 191, 36', 0.2, 0.86],
      ['VISITOR', '26, 160, 255', 0.25, 0.8],
    ];
    const OK = '47, 211, 120';
    const NO = '255, 92, 92';
    const GUARD = '125, 211, 252';
    const NAMES = ['HEAD OFFICE', 'AL QUOZ DEPOT', 'TUNNEL CONTROL'];
    const still = !motionOK();
    const pointer = { x: 0, y: 0, active: false };
    let w = 0;
    let h = 0;
    let dpr = 1;
    let mask = null;
    let lanes = [];
    let gates = [];
    let people = [];
    let marks = [];
    let last = performance.now();
    let raf = 0;
    let visible = false;

    const inMask = (x, y, pad) => mask && x > mask.l - pad && x < mask.r + pad && y > mask.t - pad && y < mask.b + pad;
    const pickKind = () => {
      let r = Math.random();
      for (const k of KINDS) {
        if ((r -= k[2]) <= 0) return k;
      }
      return KINDS[0];
    };

    function person(x, lane) {
      const kind = pickKind();
      return {
        x,
        lane,
        y: lanes[lane] + (Math.random() - 0.5) * 8,
        v: 0.022 + Math.random() * 0.03,
        kind,
        // decided at each gate as they reach it
        state: 'walk', // walk | stop | back
        t: 0,
        a: 1,
      };
    }

    function build() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const hr = host.getBoundingClientRect();
      mask = null;
      if (copy) {
        const r = copy.getBoundingClientRect();
        mask = { l: r.left - hr.left, r: r.right - hr.left, t: r.top - hr.top, b: r.bottom - hr.top };
      }
      let box = { l: w * 0.5, r: w * 0.95 };
      if (core && core.offsetWidth) {
        const r = core.getBoundingClientRect();
        box = { l: r.left - hr.left, r: r.right - hr.left };
      }
      // three gates: in the gap beside the copy, and two across the screens (seen above and below them)
      const gap = mask ? (mask.r + Math.max(mask.r + 30, box.l)) / 2 + 10 : w * 0.45;
      const xs = w < 768 ? [w * 0.3, w * 0.62, w * 0.88] : [Math.min(gap, box.l - 20), box.l + (box.r - box.l) * 0.38, Math.min(w - 36, box.l + (box.r - box.l) * 0.76)];
      const prev = gates;
      gates = xs.map((x, i) => ({
        x,
        name: NAMES[i],
        count: prev[i] ? prev[i].count : 80 + Math.floor(Math.random() * 260),
        locked: prev[i] ? prev[i].locked : 0,
        hot: 0,
        guard: { y: h * (0.3 + i * 0.2), dir: i % 2 ? 1 : -1 },
      }));
      lanes = [];
      for (let y = 46; y < h - 24; y += Math.max(30, Math.min(40, h / 22))) lanes.push(y);
      people = [];
      const n = Math.min(70, Math.round((w * h) / 22000));
      for (let i = 0; i < n; i++) people.push(person(Math.random() * w, Math.floor(Math.random() * lanes.length)));
      marks = [];
    }

    function plate(x, y, lines, rgb) {
      ctx.font = '600 10px ' + mono;
      const tw = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 20;
      const th = 12 + lines.length * 13;
      const k = 5;
      if (x + tw > w - 6) x -= tw + 24;
      y = Math.max(6, Math.min(h - th - 6, y));
      ctx.beginPath();
      ctx.moveTo(x + k, y);
      ctx.lineTo(x + tw - k, y);
      ctx.lineTo(x + tw, y + k);
      ctx.lineTo(x + tw, y + th - k);
      ctx.lineTo(x + tw - k, y + th);
      ctx.lineTo(x + k, y + th);
      ctx.lineTo(x, y + th - k);
      ctx.lineTo(x, y + k);
      ctx.closePath();
      ctx.fillStyle = 'rgba(8, 10, 22, 0.94)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(' + rgb + ', 0.75)';
      ctx.lineWidth = 1;
      ctx.stroke();
      lines.forEach((l, i) => {
        ctx.fillStyle = i ? 'rgba(' + rgb + ', 0.95)' : 'rgba(255, 255, 255, 0.92)';
        ctx.font = (i ? '' : '600 ') + '10px ' + mono;
        ctx.fillText(l, x + 10, y + 16 + i * 13);
      });
    }

    function frame(now) {
      raf = 0;
      const dt = Math.min(48, now - last);
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // the lanes: faint guides
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.025)';
      ctx.lineWidth = 1;
      lanes.forEach((y) => {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      });

      // the gates: a light curtain, posts at each lane, the arm that swings when someone passes
      const near = pointer.active ? gates.find((g) => Math.abs(g.x - pointer.x) < 36) : null;
      gates.forEach((g, gi) => {
        if (g.locked && now > g.locked) g.locked = 0;
        g.hot *= Math.pow(0.95, dt / 16);
        const lock = !!g.locked;
        const rgb = lock ? NO : g.hot > 0.05 ? OK : '255, 255, 255';
        const focus = g === near ? 1 : 0;
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        const a = lock ? 0.4 : 0.1 + g.hot * 0.25 + focus * 0.2;
        grad.addColorStop(0, 'rgba(' + rgb + ', 0)');
        grad.addColorStop(0.15, 'rgba(' + rgb + ', ' + a.toFixed(3) + ')');
        grad.addColorStop(0.85, 'rgba(' + rgb + ', ' + a.toFixed(3) + ')');
        grad.addColorStop(1, 'rgba(' + rgb + ', 0)');
        ctx.strokeStyle = grad;
        ctx.setLineDash(lock ? [] : [3, 5]);
        ctx.lineWidth = lock ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(g.x, 0);
        ctx.lineTo(g.x, h);
        ctx.stroke();
        ctx.setLineDash([]);
        lanes.forEach((y) => {
          ctx.fillStyle = 'rgba(' + (lock ? NO : '200, 215, 240') + ', ' + (lock ? 0.6 : 0.22 + focus * 0.3).toFixed(3) + ')';
          ctx.fillRect(g.x - 4, y - 7, 2, 14);
          ctx.fillRect(g.x + 2, y - 7, 2, 14);
        });
        // the gate's tag at the top: its name and today's count
        ctx.font = '600 9px ' + mono;
        ctx.fillStyle = 'rgba(' + (lock ? NO : '255, 255, 255') + ', ' + (0.45 + focus * 0.4).toFixed(3) + ')';
        const tag = 'GATE ' + String(gi + 1).padStart(2, '0') + (lock ? ' · LOCKED' : ' · ' + g.count + ' IN');
        ctx.fillText(tag, Math.min(w - ctx.measureText(tag).width - 6, g.x + 8), 22);

        // the guard on this gate: a shield walking the line
        const gd = g.guard;
        if (!still) {
          gd.y += gd.dir * dt * 0.02;
          if (gd.y < 60 || gd.y > h - 40) gd.dir *= -1;
        }
        const gx = g.x + 12;
        ctx.fillStyle = 'rgba(' + GUARD + ', 0.9)';
        ctx.beginPath();
        ctx.moveTo(gx, gd.y - 6);
        ctx.lineTo(gx + 5, gd.y - 3.5);
        ctx.lineTo(gx + 4.2, gd.y + 2.5);
        ctx.lineTo(gx, gd.y + 6);
        ctx.lineTo(gx - 4.2, gd.y + 2.5);
        ctx.lineTo(gx - 5, gd.y - 3.5);
        ctx.closePath();
        ctx.fill();
        const pr = ((now * 0.001 + gi * 0.4) % 1.6) / 1.6;
        ctx.strokeStyle = 'rgba(' + GUARD + ', ' + (0.5 * (1 - pr)).toFixed(3) + ')';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(gx, gd.y, Math.max(0, 6 + pr * 14), 0, Math.PI * 2);
        ctx.stroke();
      });

      // people
      people.forEach((p) => {
        const [, rgb, , ok] = p.kind;
        const nx = p.x + (p.state === 'walk' ? p.v * dt : p.state === 'back' ? -p.v * 1.4 * dt : 0);
        if (!still && p.state === 'walk') {
          // reaching a gate: the turnstile checks the badge
          const g = gates.find((q) => p.x < q.x - 6 && nx >= q.x - 6);
          if (g) {
            const pass = !g.locked && Math.random() < ok;
            marks.push({ x: g.x, y: p.y, t0: now, ok: pass });
            if (pass) {
              g.count += 1;
              g.hot = 1;
            } else {
              p.state = 'stop';
              p.t = now;
            }
          }
        }
        if (!still) {
          if (p.state === 'walk') p.x = nx;
          else if (p.state === 'stop' && now - p.t > 650) p.state = 'back';
          else if (p.state === 'back') {
            p.x = nx;
            p.a -= dt * 0.0012;
          }
        }
        if (p.x > w + 12 || p.a <= 0 || p.x < -14) Object.assign(p, person(-10 - Math.random() * 60, Math.floor(Math.random() * lanes.length)));
        const faint = inMask(p.x, p.y, 16) ? 0.25 : 1;
        const red = p.state !== 'walk';
        const col = red ? NO : rgb;
        const a = Math.max(0, p.a) * faint * 0.85;
        // a head and a body, walking (a small bob)
        const bob = still ? 0 : Math.sin(p.x * 0.35) * 0.8;
        ctx.fillStyle = 'rgba(' + col + ', ' + a.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(p.x, p.y - 4 + bob, 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(p.x - 1.8, p.y - 1 + bob, 3.6, 6);
        // a short trail behind the ones on the move
        if (p.state === 'walk') {
          ctx.strokeStyle = 'rgba(' + col + ', ' + (a * 0.3).toFixed(3) + ')';
          ctx.beginPath();
          ctx.moveTo(p.x - 4, p.y + 1);
          ctx.lineTo(p.x - 14 - p.v * 200, p.y + 1);
          ctx.stroke();
        }
      });

      // the gate's answer: a tick ring or a cross
      marks = marks.filter((m) => {
        const age = (now - m.t0) / 900;
        if (age >= 1) return false;
        const rgb = m.ok ? OK : NO;
        ctx.strokeStyle = 'rgba(' + rgb + ', ' + (0.8 * (1 - age)).toFixed(3) + ')';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(m.x, m.y - 1, Math.max(0, 5 + age * 14), 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        if (m.ok) {
          ctx.moveTo(m.x - 3, m.y - 1);
          ctx.lineTo(m.x - 1, m.y + 1.5);
          ctx.lineTo(m.x + 3.5, m.y - 3.5);
        } else {
          ctx.moveTo(m.x - 3, m.y - 4);
          ctx.lineTo(m.x + 3, m.y + 2);
          ctx.moveTo(m.x + 3, m.y - 4);
          ctx.lineTo(m.x - 3, m.y + 2);
        }
        ctx.stroke();
        return true;
      });

      // the gate under the pointer, read out
      if (near) {
        const lock = !!near.locked;
        plate(near.x + 18, pointer.y - 30, [
          'GATE ' + String(gates.indexOf(near) + 1).padStart(2, '0') + ' · ' + near.name,
          'TURNSTILE · ' + (lock ? 'LOCKED' : 'OPEN') + ' · ' + near.count + ' IN TODAY',
          lock ? 'CLICK TO OPEN' : 'CLICK TO LOCK',
        ], lock ? NO : OK);
      }

      if (!still && visible) raf = requestAnimationFrame(frame);
    }

    const start = () => {
      last = performance.now();
      if (!raf) raf = requestAnimationFrame(frame);
    };

    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      pointer.active = !e.target.closest('a, button, [data-pf-zoom], .pf-hero-copy');
    });
    host.addEventListener('pointerleave', () => (pointer.active = false));
    host.addEventListener('pointerdown', (e) => {
      if (still || e.target.closest('a, button, [data-pf-zoom], .pf-hero-copy')) return;
      const r = host.getBoundingClientRect();
      const x = e.clientX - r.left;
      const g = gates.find((q) => Math.abs(q.x - x) < 36);
      if (g) g.locked = g.locked ? 0 : performance.now() + 8000; // a lock lifts on its own after a while
    });

    build();
    if (still) frame(performance.now());
    let resizeRaf = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        build();
        if (still) frame(performance.now());
      });
    }).observe(host);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    }).observe(host);
  }

  // -------------------------
  // Command radar (data-pf-field="radar"): a radar sweeps a city grid from behind the screens. Assets (buses,
  // taxis, metro, boats, buildings) drift on the map and light up as the beam passes. Alerts (fire, accident,
  // ANPR, BOLO) pop up as pulsing triangles; the nearest patrol is dispatched along a dashed route with its
  // distance and ETA, and the alert turns green once it arrives. The pointer reads any asset; a click raises an
  // alert there. Faint under the copy
  // -------------------------
  function initRadar(canvas) {
    const ctx = canvas.getContext('2d');
    const host = canvas.parentElement;
    const copy = $('.pf-hero-copy', host);
    const core = $('[data-pf-stack]', host);
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    // [label, rgb, share]
    const KINDS = [
      ['BUS', '34, 214, 255', 0.3],
      ['TAXI', '255, 214, 10', 0.3],
      ['METRO', '167, 139, 250', 0.12],
      ['BOAT', '45, 212, 191', 0.1],
      ['BUILDING', '125, 211, 252', 0.18],
    ];
    const ALERTS = [
      ['FIRE', '255, 77, 109'],
      ['ACCIDENT', '255, 150, 60'],
      ['ANPR HIT', '255, 214, 10'],
      ['BOLO', '255, 77, 109'],
    ];
    const PATROL = '47, 211, 120';
    const AREAS = ['AL BARSHA', 'DEIRA', 'JUMEIRAH', 'AL QUOZ', 'KARAMA', 'BUSINESS BAY', 'AL NAHDA', 'MARINA'];
    const still = !motionOK();
    const pointer = { x: 0, y: 0, active: false };
    let w = 0;
    let h = 0;
    let dpr = 1;
    let mask = null;
    let cx = 0;
    let cy = 0;
    let R = 300;
    let roads = [];
    let assets = [];
    let patrols = [];
    let alerts = [];
    let nextAlert = performance.now() + 1400;
    let last = performance.now();
    let raf = 0;
    let visible = false;

    const inMask = (x, y, pad) => mask && x > mask.l - pad && x < mask.r + pad && y > mask.t - pad && y < mask.b + pad;
    const pickKind = () => {
      let r = Math.random();
      for (const k of KINDS) if ((r -= k[2]) <= 0) return k;
      return KINDS[0];
    };

    function build() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const hr = host.getBoundingClientRect();
      mask = null;
      if (copy) {
        const r = copy.getBoundingClientRect();
        mask = { l: r.left - hr.left, r: r.right - hr.left, t: r.top - hr.top, b: r.bottom - hr.top };
      }
      if (core && core.offsetWidth) {
        const r = core.getBoundingClientRect();
        cx = r.left - hr.left + r.width / 2;
        cy = r.top - hr.top + r.height / 2;
      } else {
        cx = w * 0.68;
        cy = h * 0.5;
      }
      R = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy));
      // a city grid: avenues and streets, slightly skewed, a few diagonals (the road map under the beam)
      roads = [];
      const step = Math.max(70, Math.min(110, w / 15));
      for (let x = -step; x < w + step; x += step * (0.8 + Math.random() * 0.5)) roads.push({ x1: x, y1: 0, x2: x + h * 0.12, y2: h, major: Math.random() < 0.25 });
      for (let y = step * 0.6; y < h; y += step * (0.7 + Math.random() * 0.5)) roads.push({ x1: 0, y1: y, x2: w, y2: y - w * 0.05, major: Math.random() < 0.25 });
      for (let i = 0; i < 3; i++) {
        const y = Math.random() * h;
        roads.push({ x1: 0, y1: y, x2: w, y2: y + (Math.random() < 0.5 ? -1 : 1) * h * 0.6, major: true });
      }
      const n = Math.min(90, Math.round((w * h) / 12000));
      assets = Array.from({ length: n }, () => {
        const k = pickKind();
        const moving = k[0] !== 'BUILDING';
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          vx: moving ? (Math.random() - 0.5) * 0.03 : 0,
          vy: moving ? (Math.random() - 0.5) * 0.03 : 0,
          kind: k,
          id: k[0] + ' ' + (k[0] === 'TAXI' ? 7000 + Math.floor(Math.random() * 999) : 10 + Math.floor(Math.random() * 89)),
          lit: 0,
        };
      });
      patrols = Array.from({ length: Math.max(4, Math.round(n / 14)) }, (_, i) => ({ x: Math.random() * w, y: Math.random() * h, id: 'PATROL ' + String(i + 1).padStart(2, '0'), job: null }));
      alerts = [];
    }

    function raise(x, y, now) {
      const [type, rgb] = ALERTS[Math.floor(Math.random() * ALERTS.length)];
      const a = { x, y, type, rgb, area: AREAS[Math.floor(Math.random() * AREAS.length)], t0: now, state: 'open', patrol: null };
      // dispatch the nearest free patrol
      let best = null;
      let bd = Infinity;
      patrols.forEach((p) => {
        if (p.job) return;
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < bd) {
          bd = d;
          best = p;
        }
      });
      if (best) {
        best.job = a;
        best.from = { x: best.x, y: best.y };
        best.t0 = now + 700;
        best.dur = Math.max(1800, bd * 9);
        a.patrol = best;
        a.km = (bd / 60).toFixed(1);
        a.min = Math.max(2, Math.round(bd / 18));
      }
      alerts.push(a);
      if (alerts.length > 6) alerts.shift();
    }

    function tri(x, y, s) {
      ctx.beginPath();
      ctx.moveTo(x, y - s);
      ctx.lineTo(x + s * 0.92, y + s * 0.62);
      ctx.lineTo(x - s * 0.92, y + s * 0.62);
      ctx.closePath();
    }

    function hex(x, y, s) {
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const t = (k * Math.PI) / 3 + Math.PI / 6;
        ctx[k ? 'lineTo' : 'moveTo'](x + Math.cos(t) * s, y + Math.sin(t) * s);
      }
      ctx.closePath();
    }

    function plate(x, y, lines, rgb) {
      ctx.font = '600 10px ' + mono;
      const tw = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 20;
      const th = 12 + lines.length * 13;
      const k = 5;
      if (x + tw > w - 6) x -= tw + 30;
      y = Math.max(6, Math.min(h - th - 6, y - th / 2));
      ctx.beginPath();
      ctx.moveTo(x + k, y);
      ctx.lineTo(x + tw - k, y);
      ctx.lineTo(x + tw, y + k);
      ctx.lineTo(x + tw, y + th - k);
      ctx.lineTo(x + tw - k, y + th);
      ctx.lineTo(x + k, y + th);
      ctx.lineTo(x, y + th - k);
      ctx.lineTo(x, y + k);
      ctx.closePath();
      ctx.fillStyle = 'rgba(5, 8, 36, 0.94)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(' + rgb + ', 0.8)';
      ctx.lineWidth = 1;
      ctx.stroke();
      lines.forEach((l, i) => {
        ctx.font = (i ? '' : '600 ') + '10px ' + mono;
        ctx.fillStyle = i ? 'rgba(' + rgb + ', 0.95)' : 'rgba(255, 255, 255, 0.92)';
        ctx.fillText(l, x + 10, y + 16 + i * 13);
      });
    }

    function frame(now) {
      raf = 0;
      const dt = Math.min(48, now - last);
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const sweep = still ? -0.6 : (now * 0.00042) % (Math.PI * 2);
      // how recently the beam passed a point (0 just now, 1 a full turn ago)
      const since = (x, y) => {
        let d = sweep - Math.atan2(y - cy, x - cx);
        d = ((d % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        return d / (Math.PI * 2);
      };

      // the road map
      roads.forEach((r) => {
        ctx.strokeStyle = 'rgba(34, 214, 255, ' + (r.major ? 0.07 : 0.035) + ')';
        ctx.lineWidth = r.major ? 1.4 : 1;
        ctx.beginPath();
        ctx.moveTo(r.x1, r.y1);
        ctx.lineTo(r.x2, r.y2);
        ctx.stroke();
      });

      // range rings and the beam
      ctx.strokeStyle = 'rgba(34, 214, 255, 0.09)';
      ctx.lineWidth = 1;
      for (let k = 1; k <= 4; k++) {
        ctx.beginPath();
        ctx.arc(cx, cy, (R * k) / 4, 0, Math.PI * 2);
        ctx.stroke();
      }
      const span = 0.9;
      const g = ctx.createConicGradient ? ctx.createConicGradient(sweep - span, cx, cy) : null;
      if (g) {
        g.addColorStop(0, 'rgba(34, 214, 255, 0)');
        g.addColorStop(span / (Math.PI * 2), 'rgba(34, 214, 255, 0.22)');
        g.addColorStop(span / (Math.PI * 2) + 0.0001, 'rgba(34, 214, 255, 0)');
        g.addColorStop(1, 'rgba(34, 214, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, R, sweep - span, sweep);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(34, 214, 255, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(sweep) * R, cy + Math.sin(sweep) * R);
      ctx.stroke();

      // assets: lit by the beam, fading over the turn
      let hover = null;
      let hd = 22;
      assets.forEach((a) => {
        if (!still) {
          a.x += a.vx * dt;
          a.y += a.vy * dt;
          if (a.x < -10) a.x = w + 10;
          if (a.x > w + 10) a.x = -10;
          if (a.y < -10) a.y = h + 10;
          if (a.y > h + 10) a.y = -10;
        }
        const s = since(a.x, a.y);
        const glow = Math.max(0, 1 - s * 2.2);
        const faint = inMask(a.x, a.y, 16) ? 0.25 : 1;
        const [k, rgb] = a.kind;
        const al = (0.18 + glow * 0.75) * faint;
        ctx.fillStyle = 'rgba(' + rgb + ', ' + al.toFixed(3) + ')';
        if (k === 'BUILDING') {
          ctx.fillRect(a.x - 3, a.y - 5, 6, 10);
        } else if (k === 'BOAT') {
          ctx.beginPath();
          ctx.moveTo(a.x - 4, a.y - 1);
          ctx.lineTo(a.x + 4, a.y - 1);
          ctx.lineTo(a.x + 2, a.y + 3);
          ctx.lineTo(a.x - 2, a.y + 3);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(a.x, a.y, k === 'BUS' || k === 'METRO' ? 2.6 : 2, 0, Math.PI * 2);
          ctx.fill();
        }
        if (glow > 0.6 && faint === 1) {
          ctx.strokeStyle = 'rgba(' + rgb + ', ' + ((glow - 0.6) * 1.2).toFixed(3) + ')';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(a.x, a.y, 7, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (pointer.active) {
          const d = Math.hypot(a.x - pointer.x, a.y - pointer.y);
          if (d < hd) {
            hd = d;
            hover = a;
          }
        }
      });

      // a new alert every few seconds, somewhere off the copy
      if (!still && now > nextAlert) {
        let x;
        let y;
        let tries = 0;
        do {
          x = 40 + Math.random() * (w - 80);
          y = 40 + Math.random() * (h - 80);
        } while (inMask(x, y, 40) && tries++ < 20);
        raise(x, y, now);
        nextAlert = now + 2600 + Math.random() * 2400;
      }

      // patrols: to their alert along a dashed route, then free again
      patrols.forEach((p) => {
        const a = p.job;
        if (a && !still) {
          const t = Math.min(1, Math.max(0, (now - p.t0) / p.dur));
          const e = t * t * (3 - 2 * t);
          p.x = p.from.x + (a.x - p.from.x) * e;
          p.y = p.from.y + (a.y - p.from.y) * e;
          if (t >= 1 && a.state === 'open') {
            a.state = 'done';
            a.t1 = now;
          }
          if (a.state === 'done' && now - a.t1 > 2400) p.job = null;
        }
        const faint = inMask(p.x, p.y, 16) ? 0.3 : 1;
        if (a && a.state === 'open') {
          ctx.setLineDash([4, 5]);
          ctx.strokeStyle = 'rgba(' + PATROL + ', ' + (0.55 * faint).toFixed(3) + ')';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(a.x, a.y);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        hex(p.x, p.y, 6);
        ctx.fillStyle = 'rgba(' + PATROL + ', ' + (0.9 * faint).toFixed(3) + ')';
        ctx.fill();
        ctx.fillStyle = 'rgba(5, 8, 36, 0.9)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
        ctx.fill();
      });

      // alerts: a pulsing triangle; its tag shows the type, the area and the patrol on the way
      alerts = alerts.filter((a) => {
        const done = a.state === 'done';
        const age = done ? (now - a.t1) / 3000 : 0;
        if (age >= 1) return false;
        const rgb = done ? PATROL : a.rgb;
        const faint = (inMask(a.x, a.y, 20) ? 0.35 : 1) * (1 - age);
        const pr = ((now - a.t0) % 1300) / 1300;
        if (!done) {
          ctx.strokeStyle = 'rgba(' + rgb + ', ' + (0.6 * (1 - pr) * faint).toFixed(3) + ')';
          ctx.lineWidth = 1.5;
          tri(a.x, a.y, 10 + pr * 22);
          ctx.stroke();
        }
        tri(a.x, a.y, 9);
        ctx.fillStyle = 'rgba(' + rgb + ', ' + (0.9 * faint).toFixed(3) + ')';
        ctx.fill();
        ctx.fillStyle = 'rgba(5, 8, 36, ' + faint.toFixed(3) + ')';
        ctx.font = '700 9px ' + mono;
        ctx.fillText(done ? '✓' : '!', a.x - (done ? 3.5 : 1.5), a.y + 4);
        if (faint > 0.5) {
          ctx.font = '600 9px ' + mono;
          ctx.fillStyle = 'rgba(' + rgb + ', ' + faint.toFixed(3) + ')';
          const tag = done ? a.type + ' · RESOLVED' : a.type + ' · ' + a.area + (a.patrol ? ' · ' + a.km + ' KM · ' + a.min + ' MIN' : '');
          ctx.fillText(tag, Math.min(w - ctx.measureText(tag).width - 6, a.x + 14), a.y - 8);
        }
        return true;
      });

      if (hover) {
        const s = since(hover.x, hover.y);
        plate(hover.x + 16, hover.y, [hover.id, 'LIVE · LAST SWEEP ' + Math.round(s * 15) + 's AGO', 'CLICK THE MAP TO RAISE AN ALERT'], hover.kind[1]);
      }

      if (!still && visible) raf = requestAnimationFrame(frame);
    }

    const start = () => {
      last = performance.now();
      if (!raf) raf = requestAnimationFrame(frame);
    };

    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      pointer.active = !e.target.closest('a, button, [data-pf-zoom], .pf-hero-copy');
    });
    host.addEventListener('pointerleave', () => (pointer.active = false));
    host.addEventListener('pointerdown', (e) => {
      if (still || e.target.closest('a, button, [data-pf-zoom], .pf-hero-copy')) return;
      const r = host.getBoundingClientRect();
      raise(e.clientX - r.left, e.clientY - r.top, performance.now());
    });

    build();
    if (still) frame(performance.now());
    let resizeRaf = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        build();
        if (still) frame(performance.now());
      });
    }).observe(host);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    }).observe(host);
  }

  // -------------------------
  // Street field (data-pf-field="wheels"): a neighbourhood of streets with food trucks and fruit and vegetable
  // karts driving them, fresh produce drifting off each one. The pointer is you: a 300 m ring follows it and the
  // vendors inside light up with their distance. A click raises your hand: the nearest vendor turns toward you,
  // stops at your spot and the produce gathers round. Neighbours raise hands too, now and then. Faint under the copy
  // -------------------------
  function initWheels(canvas) {
    const ctx = canvas.getContext('2d');
    const host = canvas.parentElement;
    const copy = $('.pf-hero-copy', host);
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    // produce, in its own colours: tomato, broccoli, carrot, lemon, aubergine, orange, grape
    const PRODUCE = ['240, 52, 62', '63, 178, 72', '255, 140, 40', '255, 205, 40', '150, 70, 190', '255, 168, 30', '120, 200, 90'];
    const RED = '255, 48, 72';
    const YEL = '255, 199, 0';
    const VENDORS = [
      ['VEG FARMER', 'kart', 4.3],
      ['BURGERS & CO.', 'truck', 4.9],
      ['NIVI FRESH', 'kart', 4.8],
      ['FISH & CHIPS', 'truck', 4.7],
      ['VEGEASE', 'kart', 4.5],
      ['TACOS', 'truck', 4.6],
      ['VEGE CART', 'kart', 3.9],
      ['CROKETAS', 'truck', 4.5],
    ];
    const RANGE = 150; // the ring: 300 m on the map
    const still = !motionOK();
    const me = { x: 0, y: 0, active: false };
    let w = 0;
    let h = 0;
    let dpr = 1;
    let mask = null;
    let rows = [];
    let cols = [];
    let vendors = [];
    let bits = [];
    let hands = [];
    let nextHand = performance.now() + 3500;
    let last = performance.now();
    let raf = 0;
    let visible = false;

    const inMask = (x, y, pad) => mask && x > mask.l - pad && x < mask.r + pad && y > mask.t - pad && y < mask.b + pad;

    function build() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const hr = host.getBoundingClientRect();
      mask = null;
      if (copy) {
        const r = copy.getBoundingClientRect();
        mask = { l: r.left - hr.left, r: r.right - hr.left, t: r.top - hr.top, b: r.bottom - hr.top };
      }
      // streets: a loose grid, the vendors drive along them
      rows = [];
      cols = [];
      for (let y = 70; y < h - 20; y += 110 + Math.random() * 60) rows.push(y);
      for (let x = 60; x < w - 20; x += 140 + Math.random() * 90) cols.push(x);
      vendors = VENDORS.slice(0, Math.max(4, Math.min(VENDORS.length, Math.round(w / 200)))).map(([name, kind, rate], i) => {
        const onRow = i % 2 === 0;
        const line = onRow ? rows[(i * 3) % rows.length] : cols[(i * 2) % cols.length];
        return {
          name,
          kind,
          rate,
          onRow,
          line,
          p: Math.random() * (onRow ? w : h),
          dir: Math.random() < 0.5 ? 1 : -1,
          v: kind === 'truck' ? 0.035 : 0.022,
          x: 0,
          y: 0,
          target: null,
          stopT: 0,
          lit: 0,
        };
      });
      bits = [];
      hands = [];
      if (!me.x) {
        me.x = w * 0.62;
        me.y = h * 0.55;
      }
    }

    // a vendor: a truck (long body, a hatch) or a kart (a basket on wheels)
    function drawVendor(v, a) {
      const s = v.kind === 'truck' ? 1.6 : 1.35;
      const ang = v.target ? Math.atan2(v.target.y - v.y, v.target.x - v.x) : v.onRow ? (v.dir > 0 ? 0 : Math.PI) : v.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      ctx.save();
      ctx.translate(v.x, v.y);
      ctx.rotate(ang);
      const flip = Math.cos(ang) < 0 ? -1 : 1;
      ctx.scale(1, flip);
      ctx.globalAlpha = a;
      const col = v.kind === 'truck' ? RED : YEL;
      ctx.fillStyle = 'rgba(' + col + ', 0.95)';
      if (v.kind === 'truck') {
        ctx.fillRect(-13 * s, -6 * s, 20 * s, 11 * s);
        ctx.fillRect(7 * s, -3 * s, 6 * s, 8 * s);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.fillRect(-9 * s, -3.5 * s, 11 * s, 3 * s); // the hatch
      } else {
        ctx.fillRect(-9 * s, -5 * s, 18 * s, 8 * s);
        ctx.fillStyle = 'rgba(' + PRODUCE[1] + ', 0.95)';
        ctx.beginPath();
        ctx.arc(-4 * s, -6 * s, 3 * s, 0, Math.PI * 2);
        ctx.arc(2 * s, -6.5 * s, 3 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(' + PRODUCE[0] + ', 0.95)';
        ctx.beginPath();
        ctx.arc(6 * s, -6 * s, 2.6 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(20, 20, 30, 0.95)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.lineWidth = 1;
      [-7 * s, 7 * s].forEach((wx) => {
        ctx.beginPath();
        ctx.arc(wx, 5.5 * s, 2.6 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      ctx.restore();
      ctx.globalAlpha = 1;
    }

    function plate(x, y, lines, rgb) {
      ctx.font = '600 10px ' + mono;
      const tw = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 18;
      const th = 10 + lines.length * 13;
      const k = 5;
      if (x + tw > w - 6) x -= tw + 36;
      y = Math.max(6, Math.min(h - th - 6, y - th / 2));
      ctx.beginPath();
      ctx.moveTo(x + k, y);
      ctx.lineTo(x + tw - k, y);
      ctx.lineTo(x + tw, y + k);
      ctx.lineTo(x + tw, y + th - k);
      ctx.lineTo(x + tw - k, y + th);
      ctx.lineTo(x + k, y + th);
      ctx.lineTo(x, y + th - k);
      ctx.lineTo(x, y + k);
      ctx.closePath();
      ctx.fillStyle = 'rgba(16, 10, 18, 0.92)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(' + rgb + ', 0.8)';
      ctx.lineWidth = 1;
      ctx.stroke();
      lines.forEach((l, i) => {
        ctx.font = (i ? '' : '600 ') + '10px ' + mono;
        ctx.fillStyle = i ? 'rgba(' + rgb + ', 0.95)' : 'rgba(255, 255, 255, 0.92)';
        ctx.fillText(l, x + 9, y + 15 + i * 13);
      });
    }

    // a hand goes up: the nearest free vendor turns toward it
    function raise(x, y, mine, now) {
      let best = null;
      let bd = Infinity;
      vendors.forEach((v) => {
        if (v.target) return;
        const d = Math.hypot(v.x - x, v.y - y);
        if (d < bd) {
          bd = d;
          best = v;
        }
      });
      const hand = { x, y, mine, t0: now, v: best, done: 0 };
      if (best) best.target = hand;
      hands.push(hand);
      if (hands.length > 5) hands.shift();
    }

    function frame(now) {
      raf = 0;
      const dt = Math.min(48, now - last);
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // the streets
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
      ctx.lineWidth = 9;
      rows.forEach((y) => {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      });
      cols.forEach((x) => {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      });
      ctx.setLineDash([6, 8]);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.lineWidth = 1;
      rows.forEach((y) => {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      });
      ctx.setLineDash([]);

      // neighbours raise hands now and then
      if (!still && now > nextHand) {
        const r = rows[Math.floor(Math.random() * rows.length)] || h / 2;
        let x = 60 + Math.random() * (w - 120);
        if (inMask(x, r, 30)) x = mask.r + 60 + Math.random() * Math.max(40, w - mask.r - 120);
        raise(x, r + (Math.random() < 0.5 ? -14 : 14), false, now);
        nextHand = now + 3800 + Math.random() * 3000;
      }

      // vendors: along their street, or to a raised hand, then a stop there
      vendors.forEach((v) => {
        if (!still) {
          if (v.target) {
            const t = v.target;
            const d = Math.hypot(t.x - v.x, t.y - v.y);
            if (d > 14) {
              const sp = v.v * 1.8 * dt;
              v.x += ((t.x - v.x) / d) * sp;
              v.y += ((t.y - v.y) / d) * sp;
            } else if (!v.stopT) {
              v.stopT = now;
              t.done = now;
            } else if (now - v.stopT > 2600) {
              // back to its street, from where it is now
              v.target = null;
              v.stopT = 0;
              v.p = v.onRow ? v.x : v.y;
            }
          } else {
            v.p += v.dir * v.v * dt;
            const max = v.onRow ? w + 30 : h + 30;
            if (v.p > max) v.p = -30;
            if (v.p < -30) v.p = max;
            const tx = v.onRow ? v.p : v.line + 5 * v.dir;
            const ty = v.onRow ? v.line + 5 * v.dir : v.p;
            // ease back onto the street after a stop
            v.x += (tx - v.x) * Math.min(1, dt * 0.004);
            v.y += (ty - v.y) * Math.min(1, dt * 0.004);
            if (Math.abs(tx - v.x) > 300) {
              v.x = tx;
              v.y = ty;
            }
          }
          // produce falls off behind it
          if (Math.random() < dt * (v.stopT ? 0.012 : 0.004)) {
            const a = Math.random() * Math.PI * 2;
            bits.push({ x: v.x, y: v.y, vx: Math.cos(a) * 0.02, vy: Math.sin(a) * 0.02 - 0.01, c: PRODUCE[Math.floor(Math.random() * PRODUCE.length)], r: 1.6 + Math.random() * 2, life: 1, leaf: Math.random() < 0.4, rot: a });
          }
        } else if (!v.x) {
          v.x = v.onRow ? v.p : v.line;
          v.y = v.onRow ? v.line : v.p;
        }
        const d = Math.hypot(v.x - me.x, v.y - me.y);
        const near = me.active && d < RANGE;
        v.lit += ((near ? 1 : 0) - v.lit) * Math.min(1, dt * 0.008);
      });

      // produce
      bits = bits.filter((b) => {
        b.life -= dt * 0.00035;
        if (b.life <= 0) return false;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.rot += 0.002 * dt;
        const a = Math.min(1, b.life * 1.6) * (inMask(b.x, b.y, 10) ? 0.3 : 0.85);
        ctx.fillStyle = 'rgba(' + b.c + ', ' + a.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        if (b.leaf) {
          ctx.fillStyle = 'rgba(80, 190, 90, ' + a.toFixed(3) + ')';
          ctx.save();
          ctx.translate(b.x, b.y - b.r);
          ctx.rotate(b.rot);
          ctx.beginPath();
          ctx.ellipse(0, -1.4, 0.9, 1.8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        return true;
      });
      if (bits.length > 260) bits.splice(0, bits.length - 260);

      // your ring
      if (me.active) {
        ctx.fillStyle = 'rgba(' + RED + ', 0.05)';
        ctx.strokeStyle = 'rgba(' + RED + ', 0.4)';
        ctx.setLineDash([4, 6]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(me.x, me.y, RANGE, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
        // you: a pin
        ctx.fillStyle = 'rgb(' + RED + ')';
        ctx.beginPath();
        ctx.arc(me.x, me.y - 10, 6, Math.PI, 0);
        ctx.lineTo(me.x, me.y);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(me.x, me.y - 10, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // raised hands: a yellow hand (a palm and four fingers) with its ring; done when the vendor is there
      hands = hands.filter((hd) => {
        const age = hd.done ? (now - hd.done) / 3000 : 0;
        if (age >= 1) return false;
        const a = (inMask(hd.x, hd.y, 20) ? 0.35 : 1) * (1 - age);
        const pr = ((now - hd.t0) % 1400) / 1400;
        if (!hd.done) {
          ctx.strokeStyle = 'rgba(' + YEL + ', ' + (0.6 * (1 - pr) * a).toFixed(3) + ')';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(hd.x, hd.y, Math.max(0, 8 + pr * 22), 0, Math.PI * 2);
          ctx.stroke();
          if (hd.v) {
            ctx.setLineDash([3, 5]);
            ctx.strokeStyle = 'rgba(' + YEL + ', ' + (0.35 * a).toFixed(3) + ')';
            ctx.beginPath();
            ctx.moveTo(hd.v.x, hd.v.y);
            ctx.lineTo(hd.x, hd.y);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }
        ctx.fillStyle = 'rgba(' + YEL + ', ' + a.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(hd.x, hd.y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(40, 24, 0, ' + a.toFixed(3) + ')';
        ctx.fillRect(hd.x - 3, hd.y - 1, 6, 4.5);
        for (let f = 0; f < 4; f++) ctx.fillRect(hd.x - 3 + f * 1.6, hd.y - 4.6 + (f === 0 || f === 3 ? 1 : 0), 1.1, 4);
        ctx.fillRect(hd.x + 3, hd.y + 0.2, 1.6, 2.4);
        if (a > 0.5 && hd.v) {
          ctx.font = '600 9px ' + mono;
          ctx.fillStyle = 'rgba(' + YEL + ', ' + a.toFixed(3) + ')';
          const d = Math.round(Math.hypot(hd.v.x - hd.x, hd.v.y - hd.y) * 2);
          const tag = hd.done ? hd.v.name + ' · STOPPED HERE' : (hd.mine ? 'YOUR HAND · ' : 'HAND RAISED · ') + hd.v.name + (d > 10 ? ' · ' + d + ' M' : '');
          ctx.fillText(tag, Math.min(w - ctx.measureText(tag).width - 6, hd.x + 12), hd.y - 12);
        }
        return true;
      });

      // the vendors on top, lit when they're in your ring
      vendors.forEach((v) => {
        const faint = inMask(v.x, v.y, 16) ? 0.3 : 1;
        drawVendor(v, faint * (0.65 + v.lit * 0.35));
      });
      // the nearest one in your ring gets its card
      if (me.active) {
        let best = null;
        let bd = RANGE;
        vendors.forEach((v) => {
          const d = Math.hypot(v.x - me.x, v.y - me.y);
          if (d < bd) {
            bd = d;
            best = v;
          }
        });
        if (best) {
          ctx.strokeStyle = 'rgba(' + RED + ', 0.6)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(me.x, me.y);
          ctx.lineTo(best.x, best.y);
          ctx.stroke();
          plate(best.x + 18, best.y, [best.name, '★ ' + best.rate + ' · ' + Math.round(bd * 2) + ' M · ' + (best.target ? 'ON ITS WAY' : 'MOVING'), 'CLICK TO RAISE YOUR HAND'], best.kind === 'truck' ? RED : YEL);
        } else {
          plate(me.x + 16, me.y - 10, ['NOBODY WITHIN 300 M', 'CLICK TO RAISE YOUR HAND'], RED);
        }
      }

      if (!still && visible) raf = requestAnimationFrame(frame);
    }

    const start = () => {
      last = performance.now();
      if (!raf) raf = requestAnimationFrame(frame);
    };

    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      me.x = e.clientX - r.left;
      me.y = e.clientY - r.top;
      me.active = !e.target.closest('a, button, [data-pf-zoom], .pf-hero-copy');
    });
    host.addEventListener('pointerleave', () => (me.active = false));
    host.addEventListener('pointerdown', (e) => {
      if (still || e.target.closest('a, button, [data-pf-zoom], .pf-hero-copy')) return;
      const r = host.getBoundingClientRect();
      raise(e.clientX - r.left, e.clientY - r.top, true, performance.now());
    });

    build();
    if (still) frame(performance.now());
    let resizeRaf = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        build();
        if (still) frame(performance.now());
      });
    }).observe(host);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    }).observe(host);
  }

  // -------------------------
  // Screen wipe (data-pf-wipe): two designs of one screen, B over A, cut at --pf-pos. Drag (or the arrow keys on
  // the hidden range) to wipe between them; the picks choose the pair and a new pair wipes in from the right.
  // While in view and untouched it moves on to the next pair now and then
  // -------------------------
  $$('[data-pf-wipe]').forEach((box) => {
    const screen = $('[data-pf-wipe-screen]', box);
    const a = $('[data-pf-wipe-a]', box);
    const b = $('[data-pf-wipe-b]', box);
    const range = $('[data-pf-wipe-range]', box);
    const tagA = $('[data-pf-wipe-tag-a]', box);
    const tagB = $('[data-pf-wipe-tag-b]', box);
    const title = $('[data-pf-wipe-title]', box);
    const picks = $$('[data-pf-wipe-pick]', box);
    const notes = $('[data-pf-wipe-notes]', box);
    const notesTitle = $('[data-pf-wipe-notes-title]', box);
    if (!screen || !a || !b) return;
    let pos = 50;
    const set = (v) => {
      pos = Math.max(0, Math.min(100, v));
      screen.style.setProperty('--pf-pos', pos + '%');
      if (range) range.value = Math.round(pos);
      // a tag hides once its side is wiped away
      if (tagA) tagA.style.opacity = pos < 12 ? 0 : 1;
      if (tagB) tagB.style.opacity = pos > 88 ? 0 : 1;
    };
    let anim = 0;
    const glide = (from, to, ms) => {
      cancelAnimationFrame(anim);
      if (!motionOK()) return set(to);
      const t0 = performance.now();
      const tick = (now) => {
        const k = Math.min(1, (now - t0) / ms);
        set(from + (to - from) * (1 - Math.pow(1 - k, 3)));
        if (k < 1) anim = requestAnimationFrame(tick);
      };
      anim = requestAnimationFrame(tick);
    };
    const load = (pick, wipe) => {
      picks.forEach((p) => p.setAttribute('aria-pressed', String(p === pick)));
      a.src = pick.dataset.pfA;
      b.src = pick.dataset.pfB;
      a.alt = pick.dataset.pfAlt + ', ' + pick.dataset.pfALabel.toLowerCase();
      b.alt = pick.dataset.pfAlt + ', ' + pick.dataset.pfBLabel.toLowerCase();
      if (tagA) tagA.textContent = pick.dataset.pfALabel;
      if (tagB) tagB.textContent = pick.dataset.pfBLabel;
      if (title) title.textContent = pick.dataset.pfTitle;
      // a notes panel, when the box has one, says what changed between the two
      if (notes && pick.dataset.pfNotes) {
        notes.innerHTML = pick.dataset.pfNotes.split('|').map((n, k) => '<li style="--k: ' + k + ';">' + n + '</li>').join('');
        if (notesTitle) notesTitle.textContent = pick.dataset.pfNotesTitle || '';
      }
      if (wipe) glide(100, 50, 900);
    };
    const play = autoplay(box, 6500, () => {
      const i = picks.findIndex((p) => p.getAttribute('aria-pressed') === 'true');
      if (picks.length > 1) load(picks[(i + 1) % picks.length], true);
      else glide(pos, pos > 50 ? 22 : 78, 1400);
    });
    const take = () => play.hold(12000);

    const fromPointer = (e) => {
      const r = screen.getBoundingClientRect();
      return ((e.clientX - r.left) / r.width) * 100;
    };
    let dragging = false;
    screen.addEventListener('pointerdown', (e) => {
      dragging = true;
      take();
      cancelAnimationFrame(anim);
      screen.setPointerCapture(e.pointerId);
      set(fromPointer(e));
    });
    screen.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      set(fromPointer(e));
    });
    const stop = () => (dragging = false);
    screen.addEventListener('pointerup', stop);
    screen.addEventListener('pointercancel', stop);
    if (range)
      range.addEventListener('input', () => {
        take();
        cancelAnimationFrame(anim);
        set(Number(range.value));
      });
    picks.forEach((p) =>
      p.addEventListener('click', () => {
        take();
        if (p.getAttribute('aria-pressed') !== 'true') load(p, true);
      })
    );
    const first = picks.find((p) => p.getAttribute('aria-pressed') === 'true') || picks[0];
    if (first) load(first, false);
    set(50);
  });

  // -------------------------
  // Approval chain (data-pf-vet, iRecruite): a hiring request climbs six levels. Each level approves, returns it
  // one level down with a reason, or is sent a reminder; security runs its four checks (watching list, banned list,
  // the police, other security entities), the panel schedules and scores the interview, and HR issues the permit.
  // The SLA counts down all the way. The levels are tabs (jump there); the inbox switches requests. Plays on its
  // own while in view; a click hands it to you
  // -------------------------
  $$('[data-pf-vet]').forEach((box) => {
    const $in = (s) => $(s, box);
    const chain = $in('[data-pf-vet-chain]');
    const act = $in('[data-pf-vet-act]');
    const checksEl = $in('[data-pf-vet-checks]');
    const log = $in('[data-pf-vet-log]');
    const inbox = $in('[data-pf-vet-inbox]');
    const types = $$('span', $in('[data-pf-vet-types]'));
    const sla = $in('[data-pf-vet-sla]');
    const f = (k) => $in('[data-pf-vet-' + k + ']');
    if (!chain || !act || !log) return;

    // [level, icon, who, what they do]
    const LEVELS = [
      ['Data entry', 'bi-person-plus', 'HR officer', 'Files the candidate'],
      ['Section head', 'bi-diagram-3', 'Section head', 'First approval'],
      ['Administration', 'bi-building', 'Director', 'Department approval'],
      ['Security check', 'bi-shield-check', 'Security', 'Lists, police, entities'],
      ['Interview', 'bi-people', 'Panel of three', 'Schedules and scores'],
      ['HR approval', 'bi-award', 'HR director', 'Issues the permit'],
    ];
    const SEC = 3;
    const INT = 4;
    // [check, icon]
    const CHECKS = [
      ['Watching list', 'bi-eye'],
      ['Banned list', 'bi-slash-circle'],
      ['Police record', 'bi-envelope'],
      ['Other security entities', 'bi-bank'],
    ];
    const TYPES = ['New, without visa', 'New, with visa', 'Resident', 'Citizen'];
    const REASONS = ['Family book missing', 'Passport copy unclear', 'Job description not attached', 'Salary not in the grade', 'Birth certificate missing'];
    const PEOPLE = [
      ['Kalimullah Amin Asghar', 'Bus driver', 'Drivers affairs', 'Pakistan', 'AY183297', 'E230504745', 1],
      ['Vijayanayaki Banda Modiansilaji', 'Bus driver', 'Drivers affairs', 'Sri Lanka', 'N8812043', 'E936904100', 0],
      ['Bhuta Singh Kuldip Singh', 'Mechanic', 'Maintenance', 'India', 'T5085421', 'E235507457', 1],
      ['Bahaa El Din Ater Ahmed Badry', 'Inspector', 'Operations', 'Egypt', 'E2208081', 'E230504114', 2, 'watch'],
      ['Evans Kenyango Kaggia', 'Bus driver', 'Drivers affairs', 'Kenya', 'BK440912', 'E760504261', 0],
      ['Muhammad Aslam Yusuf', 'Taxi driver', 'Transport', 'Pakistan', 'Y2208080', 'E553509125', 1],
    ];
    const pad = (n) => String(n).padStart(2, '0');
    const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    let clock = new Date(2023, 8, 4, 9, 10);
    const stamp = () => clock.getDate() + ' ' + MONTHS[clock.getMonth()] + ' · ' + pad(clock.getHours()) + ':' + pad(clock.getMinutes());
    const later = (days, mins) => (clock = new Date(clock.getTime() + (days * 24 * 60 + mins) * 60000));
    const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
    const pick = (a) => a[Math.floor(Math.random() * a.length)];

    let next = 0;
    const counts = { open: 12, ok: 15, back: 7, days: [9, 8, 11, 7, 10] };
    const make = () => {
      const p = PEOPLE[next++ % PEOPLE.length];
      return {
        p, level: 0, st: LEVELS.map((_, i) => (i ? 'wait' : 'now')), checks: CHECKS.map(() => 'wait'), check: 0,
        interview: 0, days: 30, total: 30, returned: false, reminders: 0, done: false, t0: 0, note: '',
      };
    };
    let reqs = [make(), make(), make()];
    reqs[0].level = 2;
    reqs[0].st = ['done', 'done', 'now', 'wait', 'wait', 'wait'];
    reqs[0].days = 24;
    reqs[1].level = 4;
    reqs[1].st = ['done', 'done', 'done', 'done', 'now', 'wait'];
    reqs[1].checks = CHECKS.map(() => 'ok');
    reqs[1].days = 6;
    reqs[2].level = 1;
    reqs[2].st = ['done', 'now', 'wait', 'wait', 'wait', 'wait'];
    reqs[2].days = 28;
    let cur = reqs[0];

    function entry(r, what, detail, kind) {
      const li = document.createElement('li');
      li.className = 'pf-vet-entry al-corner al-border al-corner-all-6 al-border-1 is-' + (kind || 'step');
      li.innerHTML = '<small>' + stamp() + ' · ' + r.p[5] + '</small><strong>' + what + '</strong><span>' + detail + '</span>';
      log.prepend(li);
      while (log.children.length > 6) log.lastElementChild.remove();
    }

    const spend = (r, a, b) => {
      const d = rnd(a, b);
      r.days -= d;
      later(d, rnd(10, 300));
    };

    // ---- what a level does
    function approve(r) {
      const L = r.level;
      if (L === SEC) return runCheck(r);
      if (L === INT) return interview(r);
      r.st[L] = 'done';
      if (r.st[L + 1] === 'back') r.st[L + 1] = 'wait';
      spend(r, 1, 3);
      if (L === LEVELS.length - 1) {
        r.done = true;
        counts.ok += 1;
        counts.open = Math.max(0, counts.open - 1);
        counts.days.push(Math.max(3, r.total - r.days));
        entry(r, 'Approved · work permit issued', r.p[0] + ' joins ' + r.p[2], 'ok');
        return;
      }
      entry(r, L === 0 ? 'Submitted' : 'Approved by ' + LEVELS[L][0].toLowerCase(), L === 0 ? TYPES[r.p[6]] + ' · 6 attachments' : 'On to ' + LEVELS[L + 1][0].toLowerCase(), L === 0 ? 'step' : 'ok');
      r.level = L + 1;
      r.st[r.level] = 'now';
    }

    function giveBack(r) {
      const L = r.level;
      if (L === 0 || r.done) return;
      const why = pick(REASONS);
      r.st[L] = 'back';
      r.level = L - 1;
      r.st[r.level] = 'now';
      r.returned = true;
      r.note = why;
      counts.back += 1;
      spend(r, 1, 2);
      entry(r, 'Returned by ' + LEVELS[L][0].toLowerCase(), why + ' · back to ' + LEVELS[L - 1][0].toLowerCase(), 'back');
    }

    function remind(r) {
      if (r.done) return;
      r.reminders += 1;
      later(0, rnd(20, 90));
      entry(r, 'Reminder sent', 'To ' + LEVELS[r.level][2].toLowerCase() + ' · reminder ' + r.reminders, 'step');
    }

    function runCheck(r) {
      const k = r.check;
      if (k >= CHECKS.length) {
        r.st[SEC] = 'done';
        r.level = INT;
        r.st[INT] = 'now';
        spend(r, 1, 2);
        entry(r, 'Cleared by security', r.note || 'All four checks clear', 'ok');
        r.note = '';
        return;
      }
      if (r.checks[k] === 'wait') {
        r.checks[k] = 'run';
        later(0, rnd(15, 120));
        if (k === 2) entry(r, 'Email to police', 'Record check requested', 'step');
        else if (k === 3) entry(r, 'Sent to other security entities', 'Waiting for their reply', 'step');
        return;
      }
      // the result
      const flagged = r.p[7] === 'watch' && k === 0;
      r.checks[k] = flagged ? 'hit' : 'ok';
      spend(r, 0, 1);
      if (flagged) {
        r.note = 'On the watching list · cleared with a note';
        entry(r, 'Match on the watching list', 'Watching till 12 Dec · security adds a note', 'back');
      } else entry(r, CHECKS[k][0] + ': clear', 'No record found', 'ok');
      r.check = k + 1;
    }

    function interview(r) {
      if (!r.interview) {
        r.interview = 1;
        later(2, 90);
        entry(r, 'Interview scheduled', 'Sun ' + clock.getDate() + ' ' + MONTHS[clock.getMonth()] + ', 10:30 · panel of three', 'step');
        return;
      }
      const score = (3.6 + Math.random() * 1.3).toFixed(1);
      r.st[INT] = 'done';
      r.level = INT + 1;
      r.st[r.level] = 'now';
      spend(r, 1, 2);
      entry(r, 'Interview passed', score + ' / 5 · recommended to HR', 'ok');
    }

    function reject(r) {
      r.st[r.level] = 'bad';
      r.done = true;
      r.rejected = true;
      counts.open = Math.max(0, counts.open - 1);
      entry(r, 'Rejected by ' + LEVELS[r.level][0].toLowerCase(), 'The candidate is told; the record stays', 'bad');
    }

    function reopen(r) {
      const L = r.rejected ? r.st.indexOf('bad') : LEVELS.length - 1;
      r.done = false;
      r.rejected = false;
      r.st[L] = 'now';
      r.level = L;
      counts.open += 1;
      entry(r, 'Re-opened', 'With a note: new documents attached', 'step');
    }

    function jump(r, i) {
      if (!r) return;
      r.done = false;
      r.rejected = false;
      r.level = i;
      r.st = LEVELS.map((_, k) => (k < i ? 'done' : k === i ? 'now' : 'wait'));
      r.checks = CHECKS.map(() => (i > SEC ? 'ok' : 'wait'));
      r.check = i > SEC ? CHECKS.length : 0;
      r.interview = 0;
    }

    // ---- the auto play: the request on show moves on; a finished one makes room for a new one
    function step() {
      const r = cur;
      if (r.done) {
        const k = reqs.indexOf(r);
        reqs[k] = make();
        reqs[k].st = ['done', 'now', 'wait', 'wait', 'wait', 'wait'];
        reqs[k].level = 1;
        reqs[k].days = 29;
        counts.open += 1;
        cur = reqs[k];
        entry(cur, 'New request', cur.p[0] + ' · ' + TYPES[cur.p[6]], 'step');
      } else if (r.level === SEC || r.level === INT) approve(r);
      else if (r.level > 0 && !r.returned && Math.random() < 0.28) giveBack(r);
      else if (Math.random() < 0.1) remind(r);
      else approve(r);
      // now and then the inbox moves on to another request
      if (!cur.done && Math.random() < 0.12) cur = pick(reqs.filter((q) => q !== cur && !q.done)) || cur;
      render();
    }

    const play = autoplay(box, 2000, step);
    const take = () => play.hold(10000);

    function buttons(r) {
      const B = [];
      if (r.done) {
        B.push(['next', r.rejected ? 'Next request' : 'Next request', 'is-main', 'bi-arrow-right']);
        B.push(['reopen', 'Re-open', 'is-step', 'bi-arrow-counterclockwise']);
        return B;
      }
      const L = r.level;
      if (L === 0) B.push(['approve', 'Submit', 'is-main', 'bi-arrow-up-circle']);
      else if (L === SEC) {
        const k = r.check;
        const label = k >= CHECKS.length ? 'Clear the request' : r.checks[k] === 'run' ? 'Record the reply' : k === 2 ? 'Email to police' : 'Check ' + CHECKS[k][0].toLowerCase();
        B.push(['approve', label, 'is-main', 'bi-shield-check']);
      } else if (L === INT) B.push(['approve', r.interview ? 'Score: passed' : 'Schedule interview', 'is-main', 'bi-calendar-check']);
      else B.push(['approve', L === LEVELS.length - 1 ? 'Approve & issue permit' : 'Approve', 'is-main', 'bi-check2']);
      if (L > 0) B.push(['back', 'Return', 'is-back', 'bi-arrow-return-left']);
      if (L === SEC || L === INT) B.push(['reject', 'Reject', 'is-bad', 'bi-x-lg']);
      else B.push(['remind', 'Remind', 'is-step', 'bi-bell']);
      return B;
    }

    function render() {
      const r = cur;
      // the request
      f('no').textContent = r.p[5];
      f('name').textContent = r.p[0];
      f('initials').textContent = r.p[0].split(' ').slice(0, 2).map((w) => w[0]).join('');
      f('role').textContent = r.p[1] + ' · ' + r.p[2];
      f('nat').textContent = r.p[3];
      f('pass').textContent = r.p[4];
      types.forEach((t, i) => t.classList.toggle('is-on', i === r.p[6]));
      const late = r.days < 0;
      sla.classList.toggle('is-late', late);
      f('days').textContent = Math.abs(r.days);
      f('sla-label').textContent = r.done ? (r.rejected ? 'Closed · rejected' : 'Closed · days to spare') : late ? 'Days over the SLA' : 'Days left on the SLA';
      sla.style.setProperty('--left', (late ? 100 : Math.max(4, (r.days / r.total) * 100)) + '%');

      // the chain
      chain.innerHTML = LEVELS.map((l, i) => {
        const s = r.st[i];
        const chip = s === 'done' ? '<em class="pf-chip is-ok">' + (i === SEC && r.checks[0] === 'hit' ? 'Noted' : 'Done') + '</em>'
          : s === 'now' ? '<em class="pf-chip">' + (r.done ? 'Done' : i === 0 && r.returned ? 'Fixing' : 'Reviewing') + '</em>'
          : s === 'back' ? '<em class="pf-chip is-back">Returned</em>'
          : s === 'bad' ? '<em class="pf-chip is-bad">Rejected</em>'
          : '<em class="pf-chip is-dim">Waiting</em>';
        const who = s === 'back' && r.note ? r.note : l[2] + ' · ' + l[3];
        return '<li class="is-' + s + '"><button type="button" data-k="' + i + '"' + (s === 'now' ? ' aria-current="step"' : '') + '><i class="bi ' + (s === 'done' ? 'bi-check2' : s === 'bad' ? 'bi-x-lg' : s === 'back' ? 'bi-arrow-return-left' : l[1]) + '" aria-hidden="true"></i><span><b>' + (i + 1) + ' · ' + l[0] + '</b><small>' + who + '</small></span>' + chip + '</button></li>';
      }).join('');

      // the checks
      checksEl.innerHTML = CHECKS.map((c, i) => {
        const s = r.checks[i];
        const chip = s === 'ok' ? '<em class="pf-chip is-ok">Clear</em>' : s === 'hit' ? '<em class="pf-chip is-back">Watching</em>' : s === 'run' ? '<em class="pf-chip">' + (i >= 2 ? 'Sent' : 'Checking') + '</em>' : '<em class="pf-chip is-dim">' + (r.level < SEC ? 'Later' : 'Next') + '</em>';
        return '<li class="' + (s === 'run' ? 'is-run' : '') + '"><i class="bi ' + (s === 'run' ? 'bi-arrow-repeat' : c[1]) + '" aria-hidden="true"></i><span>' + c[0] + '</span>' + chip + '</li>';
      }).join('');

      // the actions
      act.innerHTML = buttons(r).map(([k, label, cls, icon]) => '<button type="button" class="pf-sbtn ' + cls + ' al-corner al-border al-corner-all-6 al-border-1" data-act="' + k + '"><i class="bi ' + icon + '" aria-hidden="true"></i>' + label + '</button>').join('');

      // the inbox
      inbox.innerHTML = reqs.map((q, i) => {
        const late = q.days < 0;
        const chip = q.done ? '<em class="pf-chip ' + (q.rejected ? 'is-bad">Rejected' : 'is-ok">Approved') + '</em>' : '<em class="pf-chip ' + (late ? 'is-bad">' + -q.days + ' over' : q.days < 8 ? 'is-back">' + q.days + ' left' : '">' + q.days + ' left') + '</em>';
        return '<button type="button" class="pf-vet-req al-corner al-border al-corner-all-6 al-border-1' + (q === r ? ' is-on' : '') + '" data-q="' + i + '" aria-pressed="' + (q === r) + '"><span><b>' + q.p[0] + '</b><small>' + q.p[5] + ' · level ' + (q.level + 1) + ' of 6</small></span>' + chip + '</button>';
      }).join('');

      // the counters
      f('open').textContent = counts.open;
      f('ok').textContent = counts.ok;
      f('back').textContent = counts.back;
      const d = counts.days.slice(-8);
      f('avg').textContent = Math.round(d.reduce((a, b) => a + b, 0) / d.length);
    }

    chain.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-k]');
      if (!b) return;
      take();
      jump(cur, Number(b.dataset.k));
      render();
    });
    inbox.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-q]');
      if (!b) return;
      take();
      cur = reqs[Number(b.dataset.q)];
      render();
    });
    act.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-act]');
      if (!b) return;
      take();
      const r = cur;
      const k = b.dataset.act;
      if (k === 'approve') approve(r);
      else if (k === 'back') giveBack(r);
      else if (k === 'remind') remind(r);
      else if (k === 'reject') reject(r);
      else if (k === 'reopen') reopen(r);
      else if (k === 'next') {
        cur.done = true;
        step();
        return;
      }
      render();
      const again = $('[data-act="' + k + '"]', act) || $('button', act);
      if (again && document.activeElement === document.body) again.focus({ preventScroll: true });
    });

    entry(reqs[1], 'Cleared by security', 'All four checks clear', 'ok');
    entry(reqs[0], 'Approved by section head', 'On to administration', 'ok');
    render();
  });

  // -------------------------
  // Ticket to done (data-pf-pm, Projects): the help desk's tickets arrive with a priority and an SLA; planning one
  // puts it on the project's board as a task. Cards move across the board (a click moves one on), the timer follows
  // the newest work in progress (pause, or stop and log the time), and every task done moves the project and its
  // milestone on. Columns hold three cards each, so the board never changes height. Plays on its own while in
  // view; a click hands it to you
  // -------------------------
  $$('[data-pf-pm]').forEach((box) => {
    const $in = (s) => $(s, box);
    const tix = $in('[data-pf-pm-tickets]');
    const cols = $$('[data-pf-pm-col]', box).map((c) => ({ el: c, list: $('.pf-pm-cards', c), count: $('h4 b', c) }));
    const miles = $in('[data-pf-pm-miles]');
    const clockEl = $in('[data-pf-pm-clock]');
    const taskEl = $in('[data-pf-pm-task]');
    const stateEl = $in('[data-pf-pm-state]');
    const pauseBtn = $in('[data-pf-pm-pause]');
    const stopBtn = $in('[data-pf-pm-stop]');
    const mini = $('[data-pf-pm-mini]');
    const k = (n) => $in('[data-pf-pm-' + n + ']');
    if (!tix || cols.length !== 4) return;

    const PRI = { Critical: 'is-bad', High: 'is-back', Medium: '', Low: 'is-dim' };
    const PEOPLE = ['AB', 'UA', 'BA', 'MA', 'LV', 'SK'];
    const TICKETS = [
      ['Billing error on invoice #2401', 'Apex Labs', 'Critical'],
      ['Crash report in main analytics grid view', 'Vertex Labs', 'High'],
      ['Unable to connect OAuth API', 'Helios Inc', 'Critical'],
      ['Feature request: dark mode editor', 'Northstar', 'Medium'],
      ['Account lock after failed logins', 'Apex Corp', 'Low'],
      ['Webhooks failing with 403 Forbidden', 'Vertex Labs', 'High'],
      ['Refund query: upgrade mismatch', 'Helios Inc', 'Low'],
      ['SSO configuration validation error', 'Northstar', 'Medium'],
    ];
    const WORK = [
      'Define user flows', 'Low-fidelity wireframes', 'Design system foundations', 'Develop high-fidelity UI', 'Prototype interactions',
      'Usability test synthesis', 'Responsive QA and polish', 'Component documentation', 'Icon system clean-up', 'Navigation flow audit',
    ];
    const MILES = [
      ['Design system sign-off', 12, 12],
      ['Component library build', 14, 22],
      ['Core screens redesign', 0, 18],
      ['Developer handoff', 0, 9],
    ];
    const pick = (a) => a[Math.floor(Math.random() * a.length)];
    let seq = 1482;
    let tseq = 214;
    let tickets = [];
    let board = [[], [], [], []];
    let done = 22;
    let open = 40;
    let prog = 19;
    let hours = 148;
    let secs = 32 * 3600 + 40 * 60 + 10;
    let paused = false;
    let running = null;
    let mi = 1;
    let wi = 0;

    const ticket = () => {
      const t = TICKETS[(seq - 1482) % TICKETS.length];
      seq += 1;
      return { id: '#SD-' + seq, title: t[0], who: t[1], pri: t[2], sla: 20 + Math.floor(Math.random() * 220) };
    };
    const task = (title, pri, from) => ({ id: 'T-' + tseq++, title, pri, who: [pick(PEOPLE), pick(PEOPLE)], prog: 0, from });
    for (let i = 0; i < 3; i++) tickets.push(ticket());
    const seed = [[2, 0], [1, 1], [0, 2], [1, 3], [3, 0], [2, 2], [0, 3], [0, 3]];
    seed.forEach(([col, n]) => {
      const t = task(WORK[wi++ % WORK.length], ['High', 'Medium', 'Low'][n % 3]);
      t.prog = [10, 45, 80, 100][col];
      board[col].push(t);
    });
    running = board[1][board[1].length - 1];

    // a card moves one column on; a full column makes room by moving its oldest card on first
    function move(t, from) {
      if (from >= 3) return;
      const to = from + 1;
      if (to < 3 && board[to].length >= 3) move(board[to][0], to);
      board[from] = board[from].filter((x) => x !== t);
      board[to].push(t);
      t.prog = [10, 45, 80, 100][to];
      if (to === 1) running = t;
      if (to === 3) {
        done += 1;
        open = Math.max(0, open - 1);
        prog = Math.min(31, prog + 1);
        const m = MILES[mi];
        if (m) {
          m[1] = Math.min(m[2], m[1] + 1);
          if (m[1] >= m[2] && mi < MILES.length - 1) mi += 1;
        }
        if (running === t) running = board[1][board[1].length - 1] || null;
        board[3] = board[3].slice(-3);
      }
    }

    function plan(tk) {
      tickets = tickets.filter((x) => x !== tk);
      if (board[0].length >= 3) move(board[0][0], 0);
      board[0].push(task(tk.title, tk.pri, tk.id));
      open += 1;
    }

    function stopLog() {
      if (!running) return;
      hours += 1 + Math.floor(Math.random() * 3);
      secs = 0;
      running = board[1].find((x) => x !== running) || running;
    }

    function step() {
      const r = Math.random();
      tickets.forEach((t) => (t.sla = Math.max(0, t.sla - 7)));
      if (r < 0.2 && tickets.length < 3) tickets.push(ticket());
      else if (r < 0.38 && tickets.length) plan(tickets[0]);
      else {
        // move the work on: review first, then progress, then the backlog
        const from = board[2].length && Math.random() < 0.45 ? 2 : board[1].length && Math.random() < 0.6 ? 1 : board[0].length ? 0 : 1;
        if (board[from].length) move(board[from][0], from);
        if (tickets.length < 2) tickets.push(ticket());
      }
      render();
    }

    const play = autoplay(box, 1900, step);
    const take = () => play.hold(10000);

    const fmt = (s) => [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, '0')).join(':');
    // the timer runs on its own clock, in view or not (it's only text)
    setInterval(() => {
      if (paused || !running) return;
      secs += 1;
      clockEl.textContent = fmt(secs);
      if (mini) mini.textContent = fmt(secs);
    }, 1000);

    function render() {
      tix.innerHTML = tickets.map((t, i) => {
        const late = t.sla < 45;
        return '<button type="button" class="pf-pm-ticket al-corner al-border al-corner-all-6 al-border-1" data-t="' + i + '"><span class="pf-pm-ticket-top"><small>' + t.id + ' · ' + t.who + '</small><em class="pf-chip ' + PRI[t.pri] + '">' + t.pri + '</em></span><b>' + t.title + '</b><span class="pf-pm-ticket-sla' + (late ? ' is-late' : '') + '"><i class="bi bi-hourglass-split" aria-hidden="true"></i>' + (t.sla >= 60 ? Math.floor(t.sla / 60) + 'h ' : '') + (t.sla % 60) + 'm left<span>Plan it <i class="bi bi-arrow-right" aria-hidden="true"></i></span></span></button>';
      }).join('') + '<span class="pf-pm-empty"' + (tickets.length ? ' hidden' : '') + '><i class="bi bi-inbox" aria-hidden="true"></i>Queue clear</span>';

      cols.forEach((c, ci) => {
        const list = board[ci];
        c.count.textContent = ci === 3 ? done : list.length;
        c.list.innerHTML = list.map((t, i) => {
          const live = t === running && ci === 1;
          return '<button type="button" class="pf-pm-card al-corner al-border al-corner-all-6 al-border-1' + (live ? ' is-live' : '') + (ci === 3 ? ' is-done' : '') + '" data-c="' + ci + '" data-i="' + i + '"' + (ci === 3 ? ' disabled' : '') + '><span class="pf-pm-card-top"><em class="pf-chip ' + (PRI[t.pri] || '') + '">' + t.pri + '</em>' + (t.from ? '<small>' + t.from + '</small>' : '<small>' + t.id + '</small>') + '</span><b>' + t.title + '</b><span class="pf-pm-card-foot"><span class="pf-pm-who">' + t.who.map((w) => '<i>' + w + '</i>').join('') + '</span>' + (live ? '<span class="pf-pm-rec">' + (paused ? 'Paused' : 'Timing') + '</span>' : '') + '<span class="pf-pm-bar"><i style="width: ' + t.prog + '%;"></i></span></span></button>';
        }).join('');
      });

      miles.innerHTML = MILES.slice(0, 3 + (mi > 2 ? 1 : 0)).slice(-3).map((m) => {
        const st = m[1] >= m[2] ? 'is-ok' : m[1] > 0 ? '' : 'is-dim';
        return '<li class="' + (m[1] >= m[2] ? 'is-done' : '') + '"><i class="bi ' + (m[1] >= m[2] ? 'bi-check2-circle' : 'bi-flag') + '" aria-hidden="true"></i><span><b>' + m[0] + '</b><i><em style="width: ' + Math.round((m[1] / m[2]) * 100) + '%;"></em></i></span><em class="pf-chip ' + st + '">' + m[1] + '/' + m[2] + '</em></li>';
      }).join('');

      taskEl.textContent = running ? running.title : 'Nothing in progress';
      clockEl.textContent = fmt(secs);
      stateEl.textContent = !running ? 'Idle' : paused ? 'Paused' : 'Running now';
      stateEl.classList.toggle('is-paused', paused || !running);
      pauseBtn.setAttribute('aria-pressed', String(paused));
      $('span', pauseBtn).textContent = paused ? 'Resume' : 'Pause';
      $('i', pauseBtn).className = 'bi ' + (paused ? 'bi-play-fill' : 'bi-pause-fill');
      k('open').textContent = open;
      k('done').textContent = done;
      k('tix').textContent = tickets.length;
      k('hours').textContent = hours;
      k('prog').textContent = prog;
      k('bar').style.width = Math.round((prog / 31) * 100) + '%';
    }

    tix.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-t]');
      if (!b) return;
      take();
      plan(tickets[Number(b.dataset.t)]);
      render();
    });
    $in('[data-pf-pm-board]').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-c]');
      if (!b) return;
      take();
      const c = Number(b.dataset.c);
      const t = board[c][Number(b.dataset.i)];
      if (t) move(t, c);
      render();
    });
    pauseBtn.addEventListener('click', () => {
      take();
      paused = !paused;
      render();
    });
    stopBtn.addEventListener('click', () => {
      take();
      stopLog();
      render();
    });
    render();
  });

  // -------------------------
  // Where the fix is waiting (data-pf-sla, Security Risk): findings move open → assigned → in progress → resolved
  // → closed. Per risk level (each with its own SLA): the count in each stage, the days each step takes against its
  // target (the slowest one flagged), the stage on show with the findings it holds, and every team's record against
  // the SLA. New findings and hacking reports keep arriving in the live feed. The levels and the stages are tabs;
  // plays on its own while in view, a click hands it to you
  // -------------------------
  $$('[data-pf-sla]').forEach((box) => {
    const $in = (s) => $(s, box);
    const levelsEl = $in('[data-pf-sla-levels]');
    const pipe = $in('[data-pf-sla-pipe]');
    const stageEl = $in('[data-pf-sla-stage]');
    const teamsEl = $in('[data-pf-sla-teams]');
    const teamsFor = $in('[data-pf-sla-teams-for]');
    const feed = $in('[data-pf-sla-feed]');
    const split = $in('[data-pf-sla-split]');
    const totalEl = $in('[data-pf-sla-total]');
    const k = (n) => $in('[data-pf-sla-' + n + ']');
    if (!levelsEl || !pipe || !feed) return;

    const STAGES = ['Open', 'Assigned', 'In progress', 'Resolved', 'Closed'];
    const STEP = ['to assign', 'to start', 'to fix', 'to verify'];
    // [level, chip class, SLA days, step targets (days), counts per stage, step averages (days)]
    const LEVELS = [
      ['Critical', 'is-bad', 2, [0.2, 0.3, 1.1, 0.4], [4, 3, 6, 2, 31], [0.3, 0.2, 1.9, 0.4]],
      ['High', 'is-back', 5, [0.5, 0.7, 2.8, 1], [9, 7, 12, 5, 64], [0.6, 0.9, 3.4, 0.8]],
      ['Medium', '', 15, [1.5, 2, 8, 3.5], [14, 11, 18, 9, 120], [1.4, 4.1, 7.2, 3.1]],
      ['Low', 'is-dim', 30, [3, 5, 15, 7], [19, 8, 10, 6, 88], [2.8, 4.6, 12.5, 9.4]],
    ];
    // [team, icon, within-SLA % per level, open per level]
    const TEAMS = [
      ['Security operations', 'bi-broadcast', [94, 88, 91, 96], [3, 6, 9, 7]],
      ['Network', 'bi-hdd-network', [71, 64, 82, 90], [5, 9, 12, 8]],
      ['Application security', 'bi-code-slash', [86, 79, 74, 88], [4, 8, 14, 11]],
      ['Cloud', 'bi-cloud', [90, 84, 88, 93], [2, 5, 8, 9]],
      ['Identity & access', 'bi-key', [83, 92, 85, 80], [1, 5, 8, 8]],
    ];
    const FINDINGS = [
      ['Phishing domain posing as the portal', 'Threat intelligence'],
      ['Outdated TLS on a public API', 'External audit'],
      ['Admin panel open to the internet', 'Penetration test'],
      ['Credential stuffing on the login', 'SOC alert'],
      ['Unpatched VPN appliance', 'Vulnerability scan'],
      ['Excessive rights on a service account', 'Internal audit'],
      ['SQL injection in a search form', 'Bug report'],
      ['Ransomware indicator on an endpoint', 'EDR alert'],
      ['Weak password policy on a legacy app', 'Internal audit'],
      ['Exposed storage bucket', 'Cloud scan'],
    ];
    const REPORTS = ['Brute-force attempt on the mail gateway', 'DDoS on the public website', 'Phishing campaign against staff', 'Malware caught on a laptop', 'Defacement attempt on a subdomain'];
    const pick = (a) => a[Math.floor(Math.random() * a.length)];
    const pad = (n) => String(n).padStart(2, '0');
    let level = 1;
    let stage = 2;
    let seq = 1043;
    let clock = new Date(2023, 9, 12, 9, 4);
    let closedIn = 72;
    let ticks = 0;
    // a few named findings per level and stage, for the stage on show
    const held = LEVELS.map(() => STAGES.map(() => []));
    const makeFinding = (lv, st) => {
      const f = pick(FINDINGS);
      const t = pick(TEAMS);
      return { id: 'F-' + seq++, title: f[0], src: f[1], team: t[0], age: +(Math.random() * LEVELS[lv][2] * 1.4).toFixed(1) };
    };
    LEVELS.forEach((_, lv) => STAGES.forEach((_, st) => {
      if (st < 4) for (let i = 0; i < 3; i++) held[lv][st].push(makeFinding(lv, st));
    }));

    const fmtD = (d) => (d < 1 ? Math.round(d * 24) + ' h' : d.toFixed(1) + ' d');
    const slowest = (L) => {
      let best = 0;
      let r = 0;
      L[5].forEach((a, i) => {
        const x = a / L[3][i];
        if (x > best) {
          best = x;
          r = i;
        }
      });
      return best > 1 ? r : -1;
    };

    function event(kind, title, detail) {
      const li = document.createElement('li');
      li.className = 'pf-sla-event is-' + kind;
      clock = new Date(clock.getTime() + (3 + Math.floor(Math.random() * 25)) * 60000);
      li.innerHTML = '<i class="bi ' + (kind === 'new' ? 'bi-exclamation-diamond' : kind === 'report' ? 'bi-file-earmark-lock' : kind === 'ok' ? 'bi-check2-circle' : 'bi-arrow-right-circle') + '" aria-hidden="true"></i><span><b>' + title + '</b><small>' + pad(clock.getHours()) + ':' + pad(clock.getMinutes()) + ' · ' + detail + '</small></span>';
      feed.prepend(li);
      while (feed.children.length > 3) feed.lastElementChild.remove();
    }

    // one thing happens: a new finding, one moving on, one closed, or a hacking report
    function step() {
      ticks += 1;
      const lv = Math.random() < 0.55 ? level : Math.floor(Math.random() * 4);
      const L = LEVELS[lv];
      const r = Math.random();
      if (r < 0.24) {
        const f = makeFinding(lv, 0);
        L[4][0] += 1;
        held[lv][0].unshift(f);
        held[lv][0] = held[lv][0].slice(0, 3);
        event('new', 'New finding: ' + f.title, L[0] + ' · ' + f.src + ' → ' + f.team);
      } else if (r < 0.34) {
        const rep = pick(REPORTS);
        event('report', 'Hacking report filed', rep + ' · ' + L[0].toLowerCase());
      } else {
        // move one on, the further along the likelier
        const from = [3, 2, 2, 1, 0][Math.floor(Math.random() * 5)];
        if (L[4][from] > 0) {
          L[4][from] -= 1;
          L[4][from + 1] += 1;
          const f = held[lv][from].pop() || makeFinding(lv, from);
          if (from + 1 < 4) {
            held[lv][from + 1].unshift(f);
            held[lv][from + 1] = held[lv][from + 1].slice(0, 3);
          }
          // the step's average drifts with each one through it
          const took = Math.max(0.05, L[5][from] * (0.7 + Math.random() * 0.6));
          L[5][from] = +(L[5][from] * 0.85 + took * 0.15).toFixed(2);
          if (from === 3) {
            const total = L[5].reduce((a, b) => a + b, 0);
            const within = total * (0.7 + Math.random() * 0.6) <= L[2];
            closedIn = Math.round(closedIn * 0.9 + (within ? 100 : 0) * 0.1);
            event('ok', 'Closed ' + f.id, f.team + ' · ' + (within ? 'within the SLA' : 'over the SLA'));
          } else event('move', f.id + ' → ' + STAGES[from + 1].toLowerCase(), f.team + ' · ' + L[0].toLowerCase());
        }
      }
      // every so often the console moves to another level
      if (ticks % 6 === 0) {
        level = (level + 1) % 4;
        const s = slowest(LEVELS[level]);
        stage = s >= 0 ? s + 1 : 2;
      }
      render();
    }

    const play = autoplay(box, 1700, step);
    const take = () => play.hold(10000);

    function render() {
      const L = LEVELS[level];
      const slow = slowest(L);
      levelsEl.innerHTML = LEVELS.map((l, i) => '<button type="button" class="pf-sla-level al-corner al-border al-corner-all-6 al-border-1' + (i === level ? ' is-on' : '') + '" data-l="' + i + '" aria-pressed="' + (i === level) + '"><em class="pf-chip ' + l[1] + '">' + l[0] + '</em><span>SLA ' + l[2] + ' days</span><b>' + l[4].slice(0, 4).reduce((a, b) => a + b, 0) + '</b></button>').join('');

      pipe.innerHTML = STAGES.map((s, i) => {
        const arrow = i < 4 ? '<span class="pf-sla-arrow' + (i === slow ? ' is-slow' : '') + '" aria-hidden="true"><b>' + fmtD(L[5][i]) + '</b><i></i><small>' + (i === slow ? 'slowest' : 'target ' + fmtD(L[3][i])) + '</small></span>' : '';
        return '<li class="' + (i === stage ? 'is-on' : '') + (i === 4 ? ' is-done' : '') + (i > 0 && i - 1 === slow ? ' is-slow' : '') + '"><button type="button" data-s="' + i + '" aria-pressed="' + (i === stage) + '"><span class="pf-sla-hex">' + L[4][i] + '</span><small>' + s + '</small></button>' + arrow + '</li>';
      }).join('');

      // where the days go: the four steps as one bar, against the level's SLA
      const total = L[5].reduce((a, b) => a + b, 0);
      const scale = Math.max(total, L[2]) * 1.05;
      split.innerHTML = L[5].map((d, i) => '<span class="' + (i === slow ? 'is-slow' : '') + (i === stage - 1 ? ' is-on' : '') + '" style="width: ' + ((d / scale) * 100).toFixed(2) + '%;"><b>' + STEP[i] + '</b><small>' + fmtD(d) + '</small></span>').join('') + '<em style="left: ' + ((L[2] / scale) * 100).toFixed(2) + '%;"><small>SLA ' + L[2] + ' d</small></em>';
      totalEl.textContent = fmtD(total) + ' of ' + L[2] + ' days';
      totalEl.classList.toggle('is-late', total > L[2]);

      // the stage on show: how long the step into it takes, against its target, and what it holds
      const into = stage - 1;
      const avg = into >= 0 ? L[5][into] : 0;
      const tgt = into >= 0 ? L[3][into] : 0;
      const over = into >= 0 && avg > tgt;
      const list = (held[level][stage] || []).slice(0, 2);
      stageEl.classList.toggle('is-slow', over);
      stageEl.innerHTML =
        '<div class="pf-sla-stage-top"><b>' + STAGES[stage] + '</b><span>' + (into >= 0 ? 'Takes ' + fmtD(avg) + ' ' + STEP[into] + ' · target ' + fmtD(tgt) : 'Waiting to be assigned · ' + L[4][0] + ' findings') + '</span>' + (over ? '<em class="pf-chip is-bad">' + Math.round((avg / tgt - 1) * 100) + '% over</em>' : into >= 0 ? '<em class="pf-chip is-ok">On target</em>' : '<em class="pf-chip">New</em>') + '</div>' +
        '<span class="pf-sla-meter"><i style="width: ' + (into >= 0 ? Math.min(100, (avg / Math.max(avg, tgt * 1.6)) * 100) : 30) + '%;"></i><em style="left: ' + (into >= 0 ? (tgt / Math.max(avg, tgt * 1.6)) * 100 : 100) + '%;"></em></span>' +
        '<ul>' + (stage === 4 ? '<li><i class="bi bi-check2-circle" aria-hidden="true"></i><span><b>' + L[4][4] + ' closed at this level</b><small>' + closedIn + '% within the ' + L[2] + '-day SLA</small></span></li><li><i class="bi bi-file-earmark-bar-graph" aria-hidden="true"></i><span><b>Reported to the board</b><small>Closure rate and aging, by agency</small></span></li>' : list.map((f) => '<li><i class="bi bi-shield-exclamation" aria-hidden="true"></i><span><b>' + f.id + ' · ' + f.title + '</b><small>' + f.team + ' · ' + f.src + '</small></span><em class="pf-chip ' + (f.age > L[2] ? 'is-bad' : '') + '">' + fmtD(f.age) + '</em></li>').join('')) + '</ul>';

      teamsFor.textContent = L[0] + ' · SLA ' + L[2] + ' days';
      teamsEl.innerHTML = TEAMS.map((t) => {
        const p = t[2][level];
        const cls = p >= 88 ? 'is-ok' : p >= 78 ? 'is-back' : 'is-bad';
        return '<li class="' + cls + '"><i class="bi ' + t[1] + '" aria-hidden="true"></i><span><b>' + t[0] + '</b><i><em style="width: ' + p + '%;"></em></i></span><span class="pf-sla-team-n"><b>' + p + '%</b><small>' + t[3][level] + ' open</small></span></li>';
      }).join('');

      const open = LEVELS.reduce((a, l) => a + l[4].slice(0, 4).reduce((x, y) => x + y, 0), 0);
      k('open').textContent = open;
      k('late').textContent = LEVELS.reduce((a, l, i) => a + held[i].slice(0, 4).flat().filter((f) => f.age > l[2]).length, 0);
      k('mttr').textContent = (L[5].reduce((a, b) => a + b, 0)).toFixed(1);
      k('rate').textContent = closedIn;
    }

    levelsEl.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-l]');
      if (!b) return;
      take();
      level = Number(b.dataset.l);
      const s = slowest(LEVELS[level]);
      stage = s >= 0 ? s + 1 : stage;
      render();
    });
    pipe.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-s]');
      if (!b) return;
      take();
      stage = Number(b.dataset.s);
      render();
    });
    TEAMS.forEach((t) => (t[2] = t[2].map((p) => Math.min(99, Math.max(55, p)))));
    event('report', 'Hacking report filed', 'Phishing campaign against staff · high');
    event('new', 'New finding: Unpatched VPN appliance', 'High · vulnerability scan → Network');
    event('ok', 'Closed F-1041', 'Cloud · within the SLA');
    render();
  });

  // -------------------------
  // Command centre (data-pf-sentry, visitor monitoring): a site plan drawn live. People come in through the gates
  // (visitors, VIPs, service staff), walk to a zone and stay a while; cars come in to park; footsteps warm a heatmap.
  // Four kinds of emergency (fire, break-in attempt, repeated entry attempts, speeding vehicle) take over the plan
  // until they're handled, step by step. The threat level changes the whole room. Layers switch the heatmap,
  // people, vehicles and cameras. Plays on its own while in view; a click hands it to you
  // -------------------------
  $$('[data-pf-sentry]').forEach((box) => {
    const $in = (s) => $(s, box);
    const canvas = $in('[data-pf-sentry-canvas]');
    const plan = $in('[data-pf-sentry-plan]');
    const take = $in('[data-pf-sentry-take]');
    const takeAct = $in('[data-pf-sentry-take-act]');
    const logEl = $in('[data-pf-sentry-log]');
    const alertsEl = $in('[data-pf-sentry-alerts]');
    const levels = $$('[data-pf-sentry-levels] button', box);
    const k = (n) => $in('[data-pf-sentry-' + n + ']');
    if (!canvas || !plan) return;
    const ctx = canvas.getContext('2d');
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';

    // the site, in plan units (100 x 56)
    const PW = 100;
    const PH = 56;
    const ZONES = [
      { id: 'tower', name: 'MAIN TOWER', x: 36, y: 10, w: 28, h: 22 },
      { id: 'lobby', name: 'LOBBY', x: 40, y: 34, w: 20, h: 10 },
      { id: 'hall', name: 'DATA HALL · RESTRICTED', x: 68, y: 9, w: 24, h: 17, restricted: true },
      { id: 'vip', name: 'VIP LOUNGE', x: 12, y: 9, w: 20, h: 13 },
      { id: 'outer', name: 'OUTER FACILITIES', x: 8, y: 26, w: 24, h: 18 },
      { id: 'park', name: 'PARKING', x: 66, y: 31, w: 26, h: 15 },
    ];
    const GATES = [
      { id: 'G1', name: 'Gate 1', x: 50, y: 51 },
      { id: 'G2', name: 'Gate 2', x: 84, y: 51 },
      { id: 'G3', name: 'Gate 3', x: 4, y: 35 },
    ];
    const CAMS = [[36, 10], [64, 10], [68, 26], [92, 9], [12, 22], [32, 44], [66, 46], [50, 33], [8, 26]];
    const zone = (id) => ZONES.find((z) => z.id === id);
    // [type, icon, where (zone), what each step says, rgb]
    const ALERTS = [
      { id: 'fire', type: 'Fire', icon: 'bi-exclamation-octagon', zone: 'outer', rgb: '255, 59, 78', steps: ['Smoke detected', 'Civil defence contacted', 'Zone evacuated', 'All clear'] },
      { id: 'break', type: 'Break-in attempt', icon: 'bi-door-closed', zone: 'hall', rgb: '255, 140, 40', steps: ['Forced door', 'Investigating', 'Guard on the door', 'Secured'] },
      { id: 'entry', type: 'Repeated entry attempts', icon: 'bi-person-x', zone: 'G1', rgb: '255, 214, 10', steps: ['Badge refused 3 times', 'Sent to the registration officer', 'Identity confirmed', 'Registered'] },
      { id: 'speed', type: 'Speeding vehicle', icon: 'bi-speedometer2', zone: 'park', rgb: '215, 224, 33', steps: ['42 km/h in the car park', 'Waiting for a response', 'Driver stopped', 'Warning issued'] },
    ];
    const ACT = ['Acknowledge', 'Respond', 'Close the alert'];
    const LEVEL = ['Low', 'Medium', 'High'];
    const HOSTS = ['Facilities', 'IT', 'Finance', 'Executive office', 'Procurement', 'Security'];
    const PLATES = ['K 48213', 'B 11092', 'P 77310', 'C 20915', 'L 55021', 'F 90012'];
    const pad = (n) => String(n).padStart(2, '0');
    const rnd = (a, b) => a + Math.random() * (b - a);
    const pick = (a) => a[Math.floor(Math.random() * a.length)];
    let clock = new Date(2023, 8, 18, 9, 8);
    let level = 0;
    let people = [];
    let cars = [];
    let current = null; // the alert on the plan
    let w = 0;
    let h = 0;
    let dpr = 1;
    let raf = 0;
    let visible = false;
    let last = performance.now();
    let nextIn = 0;
    let nextCar = 0;
    const off = new Set();
    const state = {};
    ALERTS.forEach((a) => (state[a.id] = { step: 3, at: '—' }));
    const counts = { inside: 397, vip: 20, cars: 84 };

    // the heatmap: a small grid, smoothed when drawn
    const GW = 50;
    const GH = 28;
    const heat = new Float32Array(GW * GH);
    const heatCanvas = document.createElement('canvas');
    heatCanvas.width = GW;
    heatCanvas.height = GH;
    const hctx = heatCanvas.getContext('2d');
    const heatImg = hctx.createImageData(GW, GH);
    const RAMP = [[56, 182, 255], [255, 214, 10], [255, 140, 40], [255, 59, 78]];
    const ramp = (v) => {
      const t = Math.min(0.999, v) * (RAMP.length - 1);
      const i = Math.floor(t);
      const f = t - i;
      return RAMP[i].map((c, j) => c + (RAMP[i + 1][j] - c) * f);
    };
    // a warm start: the lobby, the tower and the car park
    const warm = (x, y, r, v) => {
      for (let gy = 0; gy < GH; gy++)
        for (let gx = 0; gx < GW; gx++) {
          const d = Math.hypot((gx / GW) * PW - x, (gy / GH) * PH - y);
          if (d < r) heat[gy * GW + gx] += v * (1 - d / r);
        }
    };
    warm(50, 39, 9, 1.2);
    warm(50, 20, 12, 0.85);
    warm(78, 40, 9, 0.6);
    warm(22, 16, 6, 0.55);
    warm(20, 36, 7, 0.45);

    const stamp = () => pad(clock.getHours()) + ':' + pad(clock.getMinutes());
    function gateLog(dir, who, gate, detail, kind) {
      clock = new Date(clock.getTime() + Math.floor(rnd(1, 4)) * 60000);
      const li = document.createElement('li');
      li.className = 'pf-gd-entry is-' + (kind || dir.toLowerCase());
      li.innerHTML = '<em>' + dir + '</em><span><b>' + who + '</b><small>' + gate + ' · ' + detail + '</small></span><time>' + stamp() + '</time>';
      logEl.prepend(li);
      while (logEl.children.length > 5) logEl.lastElementChild.remove();
    }

    // ---- people and cars
    function person(type) {
      const g = type === 'staff' && Math.random() < 0.6 ? GATES[2] : GATES[0];
      const target = type === 'vip' ? zone('vip') : type === 'staff' ? pick([zone('outer'), zone('tower'), zone('lobby')]) : pick([zone('tower'), zone('tower'), zone('lobby'), zone('outer')]);
      const tx = target.x + rnd(3, target.w - 3);
      const ty = target.y + rnd(3, target.h - 3);
      const path = g.id === 'G3' ? [[g.x, g.y], [g.x + 6, g.y], [tx, ty]] : [[g.x, g.y], [50, 47], [50, 39], [tx, ty]];
      people.push({ type, x: g.x, y: g.y, path, i: 1, stay: rnd(6, 16), leaving: false, gate: g, v: rnd(5, 8) });
      if (type !== 'staff') counts.inside += 1;
      if (type === 'vip') counts.vip += 1;
      const who = type === 'vip' ? 'VIP guest' : type === 'staff' ? 'Service staff' : 'Visitor';
      gateLog('IN', who, g.name, type === 'staff' ? pick(['Maintenance', 'Cleaning', 'Catering', 'Electrical']) : 'host: ' + pick(HOSTS) + (level === 2 ? ' · escorted' : ''));
    }

    function car() {
      const p = zone('park');
      const slot = [p.x + 2 + Math.floor(rnd(0, 8)) * 3, p.y + (Math.random() < 0.5 ? 3 : p.h - 4)];
      const plate = pick(PLATES);
      cars.push({ x: 84, y: 55, path: [[84, 55], [84, 47], [slot[0], 47], slot], i: 1, stay: rnd(14, 30), leaving: false, plate, v: rnd(9, 13) });
      counts.cars += 1;
      gateLog('IN', 'Car ' + plate, 'Gate 2', 'plate read' + (level ? ' · searched' : ''), 'car');
    }

    function walk(o, dt) {
      const [tx, ty] = o.path[o.i];
      const dx = tx - o.x;
      const dy = ty - o.y;
      const d = Math.hypot(dx, dy);
      const s = o.v * dt;
      if (d <= s) {
        o.x = tx;
        o.y = ty;
        if (o.i < o.path.length - 1) o.i += 1;
        else return true;
      } else {
        o.x += (dx / d) * s;
        o.y += (dy / d) * s;
      }
      return false;
    }

    // ---- alerts
    function raise(id) {
      const a = ALERTS.find((x) => x.id === id);
      state[id] = { step: 0, at: stamp() };
      current = a;
      if (a.id === 'break' || a.id === 'fire') setLevel(Math.max(level, a.id === 'fire' ? 2 : 1), true);
      // the culprit, on the plan
      if (a.id === 'break') people.push({ type: 'intruder', x: 70, y: 30, path: [[70, 30], [72, 25]], i: 1, stay: 6, leaving: false, gate: GATES[1], v: 4 });
      if (a.id === 'speed') cars.push({ x: 84, y: 55, path: [[84, 55], [84, 47], [70, 47], [68, 40]], i: 1, stay: 6, leaving: false, plate: 'X 00413', v: 26, fast: true });
      render();
    }

    function advance(id) {
      const s = state[id];
      if (s.step >= 3) return;
      s.step += 1;
      if (s.step >= 3) {
        if (current && current.id === id) current = null;
        // calm comes back once nothing is open
        if (!ALERTS.some((a) => state[a.id].step < 3) && level > userLevel) setLevel(userLevel, true);
      }
      render();
    }

    let userLevel = 0;
    function setLevel(lv, auto) {
      level = lv;
      if (!auto) userLevel = lv;
      box.classList.toggle('is-lv-1', lv === 1);
      box.classList.toggle('is-lv-2', lv === 2);
      levels.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.lv) === lv)));
    }

    // ---- drawing
    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = plan.clientWidth;
      h = plan.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const X = (x) => (x / PW) * w;
    const Y = (y) => (y / PH) * h;

    function draw(now) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const alarm = level === 2 ? '255, 59, 78' : level === 1 ? '255, 176, 32' : '56, 182, 255';
      const fs = Math.max(8, Math.min(11, w / 70));

      // the perimeter
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = 'rgba(' + alarm + ', 0.45)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(X(3), Y(4), X(94), Y(47));
      ctx.setLineDash([]);
      // roads in
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
      ctx.lineWidth = Y(3);
      ctx.beginPath();
      ctx.moveTo(X(84), Y(56));
      ctx.lineTo(X(84), Y(47));
      ctx.lineTo(X(64), Y(47));
      ctx.moveTo(X(50), Y(56));
      ctx.lineTo(X(50), Y(44));
      ctx.moveTo(X(0), Y(35));
      ctx.lineTo(X(10), Y(35));
      ctx.stroke();

      // the heatmap
      if (!off.has('heat')) {
        for (let i = 0; i < heat.length; i++) {
          heat[i] *= 0.998;
          const v = Math.min(1, heat[i]);
          const c = ramp(v);
          heatImg.data[i * 4] = c[0];
          heatImg.data[i * 4 + 1] = c[1];
          heatImg.data[i * 4 + 2] = c[2];
          heatImg.data[i * 4 + 3] = Math.min(200, v * 340);
        }
        hctx.putImageData(heatImg, 0, 0);
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.filter = 'blur(' + Math.round(w / 60) + 'px)';
        ctx.globalAlpha = 0.85;
        ctx.drawImage(heatCanvas, 0, 0, w, h);
        ctx.restore();
      }

      // zones
      ctx.font = fs + 'px ' + mono;
      ctx.textBaseline = 'top';
      ZONES.forEach((z) => {
        const hot = current && current.zone === z.id;
        ctx.fillStyle = z.restricted ? 'rgba(255, 59, 78, 0.06)' : 'rgba(255, 255, 255, 0.025)';
        ctx.fillRect(X(z.x), Y(z.y), X(z.w), Y(z.h));
        if (z.restricted) {
          // hatched
          ctx.save();
          ctx.beginPath();
          ctx.rect(X(z.x), Y(z.y), X(z.w), Y(z.h));
          ctx.clip();
          ctx.strokeStyle = 'rgba(255, 59, 78, 0.12)';
          ctx.lineWidth = 1;
          for (let s = -h; s < w; s += 9) {
            ctx.beginPath();
            ctx.moveTo(X(z.x) + s, Y(z.y));
            ctx.lineTo(X(z.x) + s + Y(z.h), Y(z.y + z.h));
            ctx.stroke();
          }
          ctx.restore();
        }
        const pulse = hot ? 0.5 + Math.sin(now / 160) * 0.4 : 0;
        ctx.strokeStyle = hot ? 'rgba(' + current.rgb + ', ' + (0.5 + pulse * 0.5).toFixed(3) + ')' : z.restricted ? 'rgba(255, 59, 78, 0.55)' : 'rgba(255, 255, 255, 0.22)';
        ctx.lineWidth = hot ? 2 : 1;
        ctx.strokeRect(X(z.x) + 0.5, Y(z.y) + 0.5, X(z.w), Y(z.h));
        ctx.fillStyle = z.restricted ? 'rgba(255, 120, 130, 0.9)' : 'rgba(255, 255, 255, 0.55)';
        ctx.fillText(z.name, X(z.x) + 5, Y(z.y) + 4);
      });

      // gates
      GATES.forEach((g) => {
        const hot = current && current.zone === g.id;
        ctx.fillStyle = hot ? 'rgba(' + current.rgb + ', 1)' : 'rgba(' + alarm + ', 0.9)';
        ctx.fillRect(X(g.x) - 9, Y(g.y) - 3, 18, 6);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.textBaseline = 'bottom';
        ctx.fillText(g.id, X(g.x) + 12, Y(g.y) + 4);
        ctx.textBaseline = 'top';
        if (hot) {
          ctx.beginPath();
          ctx.arc(X(g.x), Y(g.y), 12 + ((now / 25) % 22), 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(' + current.rgb + ', 0.6)';
          ctx.stroke();
        }
      });

      // cameras: a small cone each
      if (!off.has('cams'))
        CAMS.forEach(([cx, cy], i) => {
          const a = Math.atan2(28 - cy, 50 - cx) + Math.sin(now / 1800 + i) * 0.5;
          ctx.beginPath();
          ctx.moveTo(X(cx), Y(cy));
          ctx.arc(X(cx), Y(cy), Math.min(34, w / 22), a - 0.32, a + 0.32);
          ctx.closePath();
          ctx.fillStyle = 'rgba(56, 182, 255, 0.1)';
          ctx.fill();
          ctx.fillStyle = 'rgba(56, 182, 255, 0.9)';
          ctx.fillRect(X(cx) - 2, Y(cy) - 2, 4, 4);
        });

      // cars
      if (!off.has('cars'))
        cars.forEach((c) => {
          ctx.save();
          ctx.translate(X(c.x), Y(c.y));
          ctx.fillStyle = c.fast ? 'rgba(255, 59, 78, 0.95)' : 'rgba(255, 176, 32, 0.85)';
          ctx.fillRect(-5, -3, 10, 6);
          ctx.restore();
          if (c.fast) {
            ctx.fillStyle = 'rgba(255, 120, 130, 0.95)';
            ctx.fillText('42 KM/H', X(c.x) + 8, Y(c.y) - 12);
          }
        });

      // people
      if (!off.has('people'))
        people.forEach((p) => {
          const rgb = p.type === 'intruder' ? '255, 59, 78' : p.type === 'vip' ? '255, 214, 10' : p.type === 'staff' ? '56, 182, 255' : '255, 176, 32';
          ctx.beginPath();
          ctx.arc(X(p.x), Y(p.y), p.type === 'vip' ? 3.4 : 2.6, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(' + rgb + ', 0.95)';
          ctx.fill();
          if (p.type === 'intruder') {
            ctx.beginPath();
            ctx.arc(X(p.x), Y(p.y), 6 + ((now / 30) % 14), 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(255, 59, 78, 0.6)';
            ctx.stroke();
          }
        });

      // the alert on the plan: a ring where it is
      if (current) {
        const z = zone(current.zone) || GATES.find((g) => g.id === current.zone);
        const cx = z.w ? z.x + z.w / 2 : z.x;
        const cy = z.h ? z.y + z.h / 2 : z.y;
        for (let i = 0; i < 2; i++) {
          const t = ((now / 1200 + i / 2) % 1);
          ctx.beginPath();
          ctx.arc(X(cx), Y(cy), 10 + t * Math.min(70, w / 9), 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(' + current.rgb + ', ' + ((1 - t) * 0.7).toFixed(3) + ')';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }
    }

    function tick(now) {
      raf = visible ? requestAnimationFrame(tick) : 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const moving = motionOK();
      if (moving) {
        // arrivals: fewer, and escorted, as the level rises
        if (now > nextIn) {
          nextIn = now + rnd(900, 1800) * (1 + level * 0.8);
          if (people.length < 46) person(Math.random() < 0.08 ? 'vip' : Math.random() < 0.35 ? 'staff' : 'visitor');
        }
        if (now > nextCar) {
          nextCar = now + rnd(3500, 6500) * (1 + level * 0.6);
          if (cars.length < 12) car();
        }
        people.forEach((p) => {
          const there = walk(p, dt);
          if (there) {
            p.stay -= dt;
            if (p.stay <= 0 && !p.leaving) {
              p.leaving = true;
              p.path = p.path.slice().reverse();
              p.i = 1;
            } else if (p.leaving && p.stay <= 0) p.gone = true;
          }
          // footsteps warm the floor
          const gx = Math.floor((p.x / PW) * GW);
          const gy = Math.floor((p.y / PH) * GH);
          if (gx >= 0 && gx < GW && gy >= 0 && gy < GH) heat[gy * GW + gx] += dt * (there ? 0.9 : 0.45);
        });
        people = people.filter((p) => {
          if (!p.gone) return true;
          if (p.type !== 'staff' && p.type !== 'intruder') {
            counts.inside = Math.max(0, counts.inside - 1);
            if (p.type === 'vip') counts.vip = Math.max(0, counts.vip - 1);
            if (Math.random() < 0.5) gateLog('OUT', p.type === 'vip' ? 'VIP guest' : 'Visitor', p.gate.name, 'badge returned');
          }
          return false;
        });
        cars.forEach((c) => {
          const there = walk(c, dt);
          if (there) {
            c.stay -= dt;
            if (c.stay <= 0 && !c.leaving) {
              c.leaving = true;
              c.path = c.path.slice().reverse();
              c.i = 1;
            } else if (c.leaving && c.stay <= 0) c.gone = true;
          }
        });
        cars = cars.filter((c) => {
          if (!c.gone) return true;
          counts.cars = Math.max(0, counts.cars - 1);
          if (!c.fast) gateLog('OUT', 'Car ' + c.plate, 'Gate 2', 'left', 'out');
          return false;
        });
      }
      draw(now);
      k('in').textContent = counts.inside;
      k('cars').textContent = counts.cars;
      k('vip').textContent = counts.vip;
    }

    // ---- the side: alerts list and the take-over
    function render() {
      const open = ALERTS.filter((a) => state[a.id].step < 3).length;
      k('open').textContent = open;
      alertsEl.innerHTML = ALERTS.map((a) => {
        const s = state[a.id];
        const chip = s.step >= 3 ? '<em class="pf-chip is-dim">Clear</em>' : s.step === 0 ? '<em class="pf-chip is-bad">New</em>' : '<em class="pf-chip is-back">' + (s.step === 1 ? 'Acknowledged' : 'Responding') + '</em>';
        return '<button type="button" class="pf-gd-alert al-corner al-border al-corner-all-6 al-border-1' + (s.step < 3 ? ' is-open' : '') + (current === a ? ' is-on' : '') + '" style="--a: ' + a.rgb + ';" data-a="' + a.id + '"><i class="bi ' + a.icon + '" aria-hidden="true"></i><span><b>' + a.type + '</b><small>' + (s.step < 3 ? a.steps[s.step] + ' · ' + s.at : 'Last: ' + s.at) + '</small></span>' + chip + '</button>';
      }).join('');
      if (current && state[current.id].step < 3) {
        const s = state[current.id];
        const z = zone(current.zone) || GATES.find((g) => g.id === current.zone);
        take.hidden = false;
        take.style.setProperty('--a', current.rgb);
        k('take-type').textContent = current.type;
        k('take-where').textContent = z.name ? z.name.charAt(0) + z.name.slice(1).toLowerCase().replace(' · restricted', ' (restricted)') : z.name;
        k('take-what').textContent = current.steps[s.step];
        takeAct.innerHTML = '<button type="button" class="pf-sbtn is-main al-corner al-border al-corner-all-6 al-border-1" data-step="' + current.id + '">' + ACT[s.step] + '</button><button type="button" class="pf-sbtn is-step al-corner al-border al-corner-all-6 al-border-1" data-hide>Minimise</button>';
      } else take.hidden = true;
    }

    // the auto play: an alert now and then, worked through; the level follows
    let since = 0;
    const play = autoplay(box, 2300, () => {
      since += 1;
      const waiting = ALERTS.find((a) => state[a.id].step < 3);
      if (current && state[current.id].step < 3) advance(current.id);
      else if (waiting) {
        current = waiting;
        render();
      } else if (since > 3) {
        since = 0;
        const quiet = ALERTS.filter((a) => state[a.id].step >= 3);
        if (quiet.length) raise(pick(quiet).id);
      }
    });
    const hold = () => play.hold(12000);

    levels.forEach((b) =>
      b.addEventListener('click', () => {
        hold();
        setLevel(Number(b.dataset.lv), false);
        gateLog('LEVEL', 'Threat level: ' + LEVEL[level], 'All gates', level === 2 ? 'visitors escorted, cars searched' : level === 1 ? 'IDs checked twice' : 'normal checks', level ? 'lv' : 'in');
      })
    );
    $$('.pf-gd-layers button', box).forEach((b) =>
      b.addEventListener('click', () => {
        hold();
        const id = b.dataset.layer;
        if (off.has(id)) off.delete(id);
        else off.add(id);
        b.setAttribute('aria-pressed', String(!off.has(id)));
        if (!motionOK()) draw(performance.now());
      })
    );
    alertsEl.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-a]');
      if (!b) return;
      hold();
      const id = b.dataset.a;
      if (state[id].step >= 3) raise(id);
      else {
        current = ALERTS.find((a) => a.id === id);
        render();
      }
    });
    takeAct.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      hold();
      if (b.hasAttribute('data-hide')) {
        current = null;
        render();
      } else advance(b.dataset.step);
    });

    size();
    new ResizeObserver(() => {
      size();
      if (!motionOK()) draw(performance.now());
    }).observe(plan);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    }).observe(plan);
    // a morning's worth of arrivals already in the log
    for (let i = 0; i < 5; i++) gateLog('IN', i % 3 ? 'Visitor' : 'Car ' + pick(PLATES), i % 3 ? 'Gate 1' : 'Gate 2', i % 3 ? 'host: ' + pick(HOSTS) : 'plate read', i % 3 ? 'in' : 'car');
    for (let i = 0; i < 14; i++) person(Math.random() < 0.1 ? 'vip' : Math.random() < 0.35 ? 'staff' : 'visitor');
    people.forEach((p) => {
      // already inside: at their zone
      const [tx, ty] = p.path[p.path.length - 1];
      p.x = tx;
      p.y = ty;
      p.i = p.path.length - 1;
      p.stay = rnd(2, 14);
    });
    counts.inside = 397;
    counts.vip = 20;
    for (let i = 0; i < 6; i++) car();
    cars.forEach((c) => {
      const [tx, ty] = c.path[c.path.length - 1];
      c.x = tx;
      c.y = ty;
      c.i = c.path.length - 1;
      c.stay = rnd(4, 30);
    });
    counts.cars = 84;
    state.fire = { step: 3, at: '08:42' };
    state.entry = { step: 1, at: '09:02' };
    render();
  });

  // -------------------------
  // Shop the store (data-pf-shop, Indija): the path from browsing to the door. Filter the chairs and pick one;
  // choose its size, material (which moves the price) and colour, and the quantity; add it to the cart. In the
  // cart: a coupon, three ways to ship and the total, then place the order and follow it through five steps to
  // delivered, and rate it. The four steps across the top are tabs. Every list has fixed room, so the console
  // never changes height. It shops on its own while in view; a click hands it to you
  // -------------------------
  $$('[data-pf-shop]').forEach((box) => {
    const $in = (s) => $(s, box);
    const k = (n) => $in('[data-pf-shop-' + n + ']');
    const itemsEl = k('items');
    const lines = k('lines');
    const cartEl = k('cart');
    const trackEl = k('track');
    const timeline = k('timeline');
    const steps = $$('[data-pf-shop-steps] button', box);
    const filters = $$('.pf-shop-filters button', box);
    const opts = { size: $$('[data-pf-shop-opt="size"] button', box), mat: $$('[data-pf-shop-opt="mat"] button', box), col: $$('[data-pf-shop-opt="col"] button', box) };
    const shipBtns = $$('[data-pf-shop-ship] button', box);
    const coupon = k('coupon');
    const rateBtns = $$('[data-pf-shop-rate-stars] button', box);
    if (!itemsEl || !lines) return;

    // [name, image, price, was, kind, stars]
    const P = [
      ['Nordic swivel chair', 'img/shop-1.webp', 79, 120, 'lounge', 4],
      ['Rococo armchair', 'img/shop-2.webp', 129, 180, 'classic', 5],
      ['Sunny lounge chair', 'img/shop-3.webp', 89, 120, 'lounge', 4],
      ['Olive dining chair', 'img/shop-4.webp', 65, 90, 'dining', 4],
      ['Teal wingback', 'img/shop-5.webp', 149, 199, 'lounge', 5],
      ['Oak study chair', 'img/shop-6.webp', 99, 199, 'dining', 4],
      ['Medallion stripe chair', 'img/shop-7.webp', 119, 160, 'classic', 4],
      ['Linen wing chair', 'img/shop-8.webp', 109, 150, 'lounge', 5],
      ['Frost tub chair', 'img/shop-9.webp', 59, 79, 'lounge', 3],
    ];
    const SIZES = ['S', 'M', 'L'];
    const MATS = [['Cotton', 0], ['Velvet', 15], ['Leather', 40]];
    const COLS = ['Charcoal', 'Red', 'Teal'];
    const SIZE_ADD = [-10, 0, 20];
    const SHIP = [['Free shipping', 0], ['Flat rate', 4], ['Local pickup', 0]];
    const TRACK = ['Order placed', 'Packed', 'Shipped', 'Out for delivery', 'Delivered'];
    const DAYS = ['Wed, Jan 12', 'Thu, Jan 13', 'Fri, Jan 14', 'Mon, Jan 17', 'Mon, Jan 17'];
    let filter = 'all';
    let cur = 5;
    let pick = { size: 1, mat: 0, col: 0 };
    let qty = 1;
    let wish = false;
    let cart = [];
    let couponOn = false;
    let ship = 0;
    let stage = 0; // 0 browse, 1 choose, 2 cart, 3 track
    let tracked = 0;
    let rating = 0;
    let orderNo = 676878;
    let script = 0;

    const price = () => P[cur][2] + SIZE_ADD[pick.size] + MATS[pick.mat][1];
    const totals = () => {
      const sub = cart.reduce((a, l) => a + l.price * l.qty, 0);
      const off = couponOn ? Math.round(sub * 0.1) : 0;
      return { sub, off, total: sub - off + (cart.length ? SHIP[ship][1] : 0) };
    };

    function add() {
      const same = cart.find((l) => l.p === cur && l.size === pick.size && l.mat === pick.mat && l.col === pick.col);
      if (same) same.qty = Math.min(9, same.qty + qty);
      else cart.unshift({ p: cur, size: pick.size, mat: pick.mat, col: pick.col, qty, price: price() });
      cart = cart.slice(0, 3);
      stage = 2;
    }

    function place() {
      if (!cart.length) return;
      stage = 3;
      tracked = 0;
      rating = 0;
      orderNo += 1 + Math.floor(Math.random() * 40);
    }

    function again() {
      cart = [];
      couponOn = false;
      ship = 0;
      stage = 0;
      tracked = 0;
      rating = 0;
    }

    // ---- the auto play: a shopper's afternoon, step by step
    const SCRIPT = [
      () => { stage = 0; filter = 'lounge'; },
      () => { cur = 2; stage = 1; pick = { size: 1, mat: 1, col: 0 }; qty = 1; },
      () => { pick.col = 2; },
      () => add(),
      () => { stage = 0; filter = 'dining'; },
      () => { cur = 5; stage = 1; pick = { size: 1, mat: 0, col: 0 }; qty = 2; },
      () => add(),
      () => { couponOn = true; },
      () => { ship = 1; },
      () => { ship = 0; },
      () => place(),
      () => { tracked = 1; },
      () => { tracked = 2; },
      () => { tracked = 3; },
      () => { tracked = 4; },
      () => { rating = 5; },
      () => { again(); filter = 'all'; cur = 4; },
    ];
    function step() {
      SCRIPT[script % SCRIPT.length]();
      script += 1;
      render();
    }
    const play = autoplay(box, 1800, step);
    const take = () => play.hold(12000);

    function render() {
      // steps
      steps.forEach((b, i) => {
        b.parentElement.classList.toggle('is-done', i < stage);
        b.parentElement.classList.toggle('is-now', i === stage);
        b.setAttribute('aria-current', i === stage ? 'step' : 'false');
      });
      box.dataset.stage = stage;

      // the catalogue: every product keeps its place; the filter dims the rest
      filters.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.f === filter)));
      const n = P.filter((p) => filter === 'all' || p[4] === filter).length;
      k('count').textContent = n + ' product' + (n === 1 ? '' : 's');
      itemsEl.innerHTML = P.map((p, i) => {
        const on = filter === 'all' || p[4] === filter;
        return '<button type="button" class="pf-shop-item' + (on ? '' : ' is-off') + (i === cur ? ' is-on' : '') + '" data-i="' + i + '" aria-pressed="' + (i === cur) + '"' + (on ? '' : ' tabindex="-1"') + '><img src="' + p[1] + '" width="400" height="400" alt=""><span><b>' + p[0] + '</b><small>$' + p[2] + ' <s>$' + p[3] + '</s></small></span></button>';
      }).join('');

      // the product
      const p = P[cur];
      const img = k('img');
      if (img.getAttribute('src') !== p[1]) {
        img.src = p[1];
        img.alt = p[0];
      }
      k('name').textContent = p[0];
      k('stars').innerHTML = '<i class="bi bi-star-fill"></i>'.repeat(p[5]) + '<i class="bi bi-star"></i>'.repeat(5 - p[5]);
      k('price').textContent = '$' + price();
      k('was').textContent = '$' + (p[3] + SIZE_ADD[pick.size] + MATS[pick.mat][1]);
      Object.keys(opts).forEach((o) => opts[o].forEach((b, i) => b.setAttribute('aria-pressed', String(i === pick[o]))));
      k('qty').textContent = qty;
      const w = k('wish');
      w.setAttribute('aria-pressed', String(wish));
      $('i', w).className = 'bi ' + (wish ? 'bi-heart-fill' : 'bi-heart');

      // the cart, or the order on its way
      cartEl.hidden = stage === 3;
      trackEl.hidden = stage !== 3;
      const count = cart.reduce((a, l) => a + l.qty, 0);
      k('items-n').textContent = count + ' item' + (count === 1 ? '' : 's');
      lines.innerHTML = cart.length
        ? cart.map((l, i) => '<li><img src="' + P[l.p][1] + '" width="400" height="400" alt=""><span><b>' + P[l.p][0] + '</b><small>' + SIZES[l.size] + ' · ' + MATS[l.mat][0] + ' · ' + COLS[l.col] + '</small></span><span class="pf-shop-line-r"><b>$' + l.price * l.qty + '</b><small>' + l.qty + ' × $' + l.price + '</small></span><button type="button" data-rm="' + i + '" aria-label="Remove ' + P[l.p][0] + '"><i class="bi bi-x" aria-hidden="true"></i></button></li>').join('')
        : '<li class="is-empty"><i class="bi bi-bag" aria-hidden="true"></i>Your cart is empty</li>';
      coupon.setAttribute('aria-pressed', String(couponOn));
      coupon.textContent = couponOn ? 'Applied' : 'Apply';
      shipBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === ship)));
      const t = totals();
      k('sub').textContent = '$' + t.sub;
      k('off').textContent = '−$' + t.off;
      k('total').textContent = '$' + t.total;
      k('order').disabled = !cart.length;

      k('no').textContent = '#' + orderNo;
      k('eta').textContent = tracked >= 4 ? 'Delivered ' + DAYS[4] : 'Arrives ' + DAYS[3];
      timeline.innerHTML = TRACK.map((s, i) => '<li class="' + (i < tracked ? 'is-done' : i === tracked ? 'is-now' : '') + '"><i class="bi ' + (i <= tracked ? 'bi-check-lg' : 'bi-circle') + '" aria-hidden="true"></i><span><b>' + s + '</b><small>' + (i <= tracked ? DAYS[i] : 'Expected ' + DAYS[i]) + '</small></span></li>').join('');
      k('rate').classList.toggle('is-ready', tracked >= 4);
      rateBtns.forEach((b, i) => {
        b.setAttribute('aria-pressed', String(i < rating));
        b.disabled = tracked < 4;
      });
    }

    steps.forEach((b) =>
      b.addEventListener('click', () => {
        take();
        const s = Number(b.dataset.step);
        if (s === 3 && stage !== 3) {
          if (!cart.length) add();
          place();
        } else if (s < 3) {
          if (stage === 3) again();
          stage = s === 2 && !cart.length ? 1 : s;
        }
        render();
      })
    );
    filters.forEach((b) =>
      b.addEventListener('click', () => {
        take();
        filter = b.dataset.f;
        if (stage === 3) again();
        stage = 0;
        render();
      })
    );
    itemsEl.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-i]');
      if (!b || b.classList.contains('is-off')) return;
      take();
      cur = Number(b.dataset.i);
      qty = 1;
      if (stage === 3) again();
      stage = 1;
      render();
    });
    Object.keys(opts).forEach((o) =>
      opts[o].forEach((b, i) =>
        b.addEventListener('click', () => {
          take();
          pick[o] = i;
          if (stage !== 3) stage = 1;
          render();
        })
      )
    );
    $$('[data-q]', box).forEach((b) =>
      b.addEventListener('click', () => {
        take();
        qty = Math.max(1, Math.min(9, qty + Number(b.dataset.q)));
        render();
      })
    );
    k('wish').addEventListener('click', () => {
      take();
      wish = !wish;
      render();
    });
    k('add').addEventListener('click', () => {
      take();
      if (stage === 3) again();
      add();
      render();
    });
    lines.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-rm]');
      if (!b) return;
      take();
      cart.splice(Number(b.dataset.rm), 1);
      render();
    });
    coupon.addEventListener('click', () => {
      take();
      couponOn = !couponOn;
      render();
    });
    shipBtns.forEach((b, i) =>
      b.addEventListener('click', () => {
        take();
        ship = i;
        render();
      })
    );
    k('order').addEventListener('click', () => {
      take();
      place();
      render();
    });
    timeline.addEventListener('click', () => {
      take();
      tracked = Math.min(4, tracked + 1);
      render();
    });
    rateBtns.forEach((b, i) =>
      b.addEventListener('click', () => {
        take();
        rating = i + 1;
        render();
      })
    );
    k('again').addEventListener('click', () => {
      take();
      again();
      render();
    });
    render();
  });

  // -------------------------
  // vCard studio (data-pf-vcard, beDigital): design a digital business card and hand it over. Pick a design, the
  // details it shows and how to share it (QR, phone handshake or a link); people who receive it land in the
  // contacts list, grouped, and a reminder can be set for each. The phone keeps one size whatever is on show.
  // It plays on its own while in view; a click hands it to you
  // -------------------------
  $$('[data-pf-vcard]').forEach((box) => {
    const $in = (s) => $(s, box);
    const card = $in('[data-pf-vcard-card]');
    const fieldsEl = $in('[data-pf-vcard-fields]');
    const share = $in('[data-pf-vcard-share]');
    const people = $in('[data-pf-vcard-people]');
    const designs = $$('[data-pf-vcard-design] button', box);
    const toggles = $$('[data-pf-vcard-toggle] button', box);
    const ways = $$('[data-pf-vcard-way] button', box);
    const count = $in('[data-pf-vcard-count]');
    if (!card || !people) return;

    const DESIGNS = ['is-crimson', 'is-sun', 'is-ink', 'is-mint'];
    const FIELDS = [
      ['phone', 'bi-telephone', '+971 56 521 2344'],
      ['email', 'bi-envelope', 'abu.bilal@example.com'],
      ['web', 'bi-globe2', 'amsoftech.com'],
      ['whatsapp', 'bi-whatsapp', 'Chat on WhatsApp'],
      ['linkedin', 'bi-linkedin', 'in/abu-bilal'],
    ];
    const WAYS = ['qr', 'handshake', 'link'];
    const NAMES = [['Mohammad Azad', 'UX Designer', 'Business'], ['Sana Qureshi', 'Brand Manager', 'Business'], ['Rahul Mehta', 'Sales Lead', 'Friends'], ['Fatima Noor', 'Architect', 'Business'], ['Imran Sheikh', 'Founder', 'Family'], ['Priya Nair', 'Product Manager', 'Business']];
    let design = 0;
    let on = new Set(['phone', 'email', 'web']);
    let way = 0;
    let got = [];
    let n = 0;
    let shared = 1284;
    let tick = 0;

    function receive() {
      const p = NAMES[n++ % NAMES.length];
      got.unshift({ p, via: WAYS[way], remind: false });
      got = got.slice(0, 4);
      shared += 1;
    }

    function render() {
      designs.forEach((b, i) => b.setAttribute('aria-pressed', String(i === design)));
      toggles.forEach((b) => b.setAttribute('aria-pressed', String(on.has(b.dataset.f))));
      ways.forEach((b, i) => b.setAttribute('aria-pressed', String(i === way)));
      card.className = 'pf-vcard-card ' + DESIGNS[design];
      fieldsEl.innerHTML = FIELDS.map((f) => '<li class="' + (on.has(f[0]) ? '' : 'is-off') + '"><i class="bi ' + f[1] + '" aria-hidden="true"></i><span>' + f[2] + '</span></li>').join('');
      share.dataset.way = WAYS[way];
      $('[data-pf-vcard-way-label]', share).textContent = way === 0 ? 'Scan to save my card' : way === 1 ? 'Hold phones together' : 'bedigital.app/abu-bilal';
      count.textContent = shared.toLocaleString('en-US');
      people.innerHTML = [0, 1, 2, 3].map((i) => {
        const g = got[i];
        if (!g) return '<li class="is-empty"></li>';
        return '<li><span class="pf-vcard-ava">' + g.p[0].split(' ').map((w) => w[0]).join('') + '</span><span><b>' + g.p[0] + '</b><small>' + g.p[1] + ' · ' + g.p[2] + '</small></span><em class="pf-chip">' + (g.via === 'qr' ? 'QR' : g.via === 'handshake' ? 'Handshake' : 'Link') + '</em><button type="button" data-r="' + i + '" aria-pressed="' + g.remind + '" aria-label="Reminder for ' + g.p[0] + '"><i class="bi ' + (g.remind ? 'bi-bell-fill' : 'bi-bell') + '" aria-hidden="true"></i></button></li>';
      }).join('');
    }

    function step() {
      tick += 1;
      const r = tick % 7;
      if (r === 1) design = (design + 1) % DESIGNS.length;
      else if (r === 2) {
        const f = FIELDS[(tick >> 1) % FIELDS.length][0];
        if (on.has(f) && on.size > 2) on.delete(f);
        else on.add(f);
      } else if (r === 3) way = (way + 1) % WAYS.length;
      else if (r === 5 && got[0]) got[0].remind = true;
      else receive();
      render();
    }
    const play = autoplay(box, 1800, step);
    const take = () => play.hold(10000);

    designs.forEach((b, i) => b.addEventListener('click', () => { take(); design = i; render(); }));
    toggles.forEach((b) =>
      b.addEventListener('click', () => {
        take();
        const f = b.dataset.f;
        if (on.has(f)) on.delete(f);
        else on.add(f);
        render();
      })
    );
    ways.forEach((b, i) => b.addEventListener('click', () => { take(); way = i; render(); }));
    $in('[data-pf-vcard-send]').addEventListener('click', () => { take(); receive(); render(); });
    people.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-r]');
      if (!b) return;
      take();
      const g = got[Number(b.dataset.r)];
      if (g) g.remind = !g.remind;
      render();
    });
    receive();
    receive();
    render();
  });

  // -------------------------
  // Home picker (data-pf-homes, Butterfly): the template's home pages side by side. The picks choose one; it
  // scrolls top to bottom inside the frame and its sections are listed beside it. The next one comes up on its own
  // while in view; a click holds the one you picked
  // -------------------------
  $$('[data-pf-homes]').forEach((box) => {
    const img = $('[data-pf-homes-img]', box);
    const view = $('[data-pf-homes-view]', box);
    const name = $('[data-pf-homes-name]', box);
    const parts = $('[data-pf-homes-parts]', box);
    const picks = $$('[data-pf-homes-pick]', box);
    if (!img || !picks.length) return;
    let cur = 0;
    function load(i) {
      cur = i;
      const p = picks[i];
      picks.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
      img.classList.remove('is-panning');
      img.src = p.dataset.src;
      img.alt = p.dataset.title;
      name.textContent = p.dataset.title;
      parts.innerHTML = p.dataset.parts.split('|').map((s, k) => '<li style="--k: ' + k + ';">' + s + '</li>').join('');
      const go = () => {
        const ratio = img.naturalHeight / img.naturalWidth;
        const frame = view.clientHeight / view.clientWidth;
        img.style.setProperty('--pan', (-(1 - frame / ratio) * 100).toFixed(1) + '%');
        img.style.setProperty('--d', Math.max(8, Math.min(20, (ratio / frame) * 2.4)).toFixed(1) + 's');
        void img.offsetWidth;
        img.classList.add('is-panning');
      };
      if (img.complete && img.naturalWidth) go();
      else img.addEventListener('load', go, { once: true });
    }
    const play = autoplay(box, 9000, () => load((cur + 1) % picks.length));
    picks.forEach((b, i) => b.addEventListener('click', () => { play.hold(20000); load(i); }));
    load(0);
  });

  // -------------------------
  // Ticket desk (data-pf-tix, Tickly): raise a ticket in three steps (category and sub category, building and
  // floor, details and attachments), see it land in the inbox, open it and complete it or forward it to another
  // team. The folders count what's in them and the team activity logs every move. Fixed rows everywhere, so the
  // desk never changes height. It works on its own while in view; a click hands it to you
  // -------------------------
  $$('[data-pf-tix]').forEach((box) => {
    const $in = (s) => $(s, box);
    const k = (n) => $in('[data-pf-tix-' + n + ']');
    const stepsEl = k('steps');
    const choices = k('choices');
    const nextBtn = k('next');
    const list = k('list');
    const log = k('log');
    const folders = $$('[data-pf-tix-folder]', box);
    if (!stepsEl || !list) return;

    const CATS = [['Network', ['Wi-Fi', 'LAN port', 'VPN']], ['Access control', ['Card reader', 'Turnstile', 'Door lock']], ['Applications', ['Himaya', 'ERP', 'Email']], ['IT services', ['Laptop', 'Printer', 'Software install']], ['CCTV', ['Camera offline', 'Recording', 'Playback']]];
    const PLACES = [['Airport Tunnel', ['Ground', 'Floor 1']], ['Al Ghubaiba Station', ['Ground', 'Floor 2']], ['Al Quoz Depot', ['Ground', 'Floor 1', 'Floor 3']], ['Head office', ['Floor 2', 'Floor 4', 'Floor 6']]];
    const TEAMS = ['Application support', 'Network team', 'Facilities', 'IT services'];
    const PEOPLE = ['Malik Ayman Othman', 'Sara Al-Kathiri', 'Yousef Saeed', 'Layla Al Yamahi', 'Jad Omar'];
    const pad = (n) => String(n).padStart(2, '0');
    let draft = { step: 0, cat: -1, sub: -1, place: -1, floor: -1 };
    let tickets = [];
    let seq = 354436;
    let open = null;
    let counts = { inbox: 31, outbox: 31, review: 31, archive: 31 };
    let clock = new Date(2025, 6, 29, 11, 39);
    let tick = 0;

    const stamp = () => pad(clock.getHours()) + ':' + pad(clock.getMinutes());
    function event(who, what, kind) {
      clock = new Date(clock.getTime() + (2 + Math.floor(Math.random() * 15)) * 60000);
      const li = document.createElement('li');
      li.className = 'pf-tix-event is-' + kind;
      li.innerHTML = '<span class="pf-tix-ava">' + who.split(' ').slice(0, 2).map((w) => w[0]).join('') + '</span><span><b>' + who + '</b><small>' + what + '</small></span><time>' + stamp() + '</time>';
      log.prepend(li);
      while (log.children.length > 4) log.lastElementChild.remove();
    }

    function submit() {
      const c = CATS[draft.cat];
      const p = PLACES[draft.place];
      const t = { id: 'TK' + seq++, title: c[1][draft.sub] + ' · ' + c[0], where: p[0] + ', ' + p[1][draft.floor], by: PEOPLE[tickets.length % PEOPLE.length], status: 'new', team: null };
      tickets.unshift(t);
      tickets = tickets.slice(0, 4);
      counts.inbox += 1;
      counts.outbox += 1;
      open = t;
      event(t.by, 'Created ' + t.id + ' · ' + t.title, 'new');
      draft = { step: 0, cat: -1, sub: -1, place: -1, floor: -1 };
    }

    function act(kind) {
      const t = open;
      if (!t || t.status === 'done') return;
      if (kind === 'forward') {
        t.team = TEAMS[(TEAMS.indexOf(t.team) + 1) % TEAMS.length];
        t.status = 'fwd';
        counts.review += 1;
        event(PEOPLE[(seq + 1) % PEOPLE.length], 'Forwarded ' + t.id + ' to ' + t.team.toLowerCase(), 'fwd');
      } else {
        t.status = 'done';
        counts.archive += 1;
        counts.inbox = Math.max(0, counts.inbox - 1);
        event(PEOPLE[(seq + 2) % PEOPLE.length], 'Completed ' + t.id + ' · findings and action recorded', 'done');
      }
    }

    function render() {
      // the wizard
      const S = ['Category', 'Building', 'Details'];
      stepsEl.innerHTML = S.map((s, i) => '<li class="' + (i < draft.step ? 'is-done' : i === draft.step ? 'is-now' : '') + '"><span>' + (i + 1) + '</span>' + s + '</li>').join('');
      let html = '';
      if (draft.step === 0) {
        html = '<div class="pf-tix-col"><small>Category</small>' + CATS.map((c, i) => '<button type="button" data-c="' + i + '" aria-pressed="' + (i === draft.cat) + '">' + c[0] + '</button>').join('') + '</div>' +
          '<div class="pf-tix-col"><small>Sub category</small>' + (draft.cat < 0 ? '<span class="pf-tix-hint">Pick a category first</span>' : CATS[draft.cat][1].map((s, i) => '<button type="button" data-s="' + i + '" aria-pressed="' + (i === draft.sub) + '">' + s + '</button>').join('')) + '</div>';
      } else if (draft.step === 1) {
        html = '<div class="pf-tix-col"><small>Building</small>' + PLACES.map((c, i) => '<button type="button" data-p="' + i + '" aria-pressed="' + (i === draft.place) + '">' + c[0] + '</button>').join('') + '</div>' +
          '<div class="pf-tix-col"><small>Floor</small>' + (draft.place < 0 ? '<span class="pf-tix-hint">Pick a building first</span>' : PLACES[draft.place][1].map((s, i) => '<button type="button" data-f="' + i + '" aria-pressed="' + (i === draft.floor) + '">' + s + '</button>').join('')) + '</div>';
      } else {
        const c = CATS[draft.cat];
        const p = PLACES[draft.place];
        html = '<div class="pf-tix-sum"><small>Summary</small><b>' + c[1][draft.sub] + ' · ' + c[0] + '</b><span><i class="bi bi-geo-alt" aria-hidden="true"></i>' + p[0] + ', ' + p[1][draft.floor] + '</span><span><i class="bi bi-calendar-event" aria-hidden="true"></i>Today, ' + stamp() + '</span><div class="pf-tix-files"><i class="bi bi-file-earmark-image"></i><i class="bi bi-file-earmark-pdf"></i><i class="bi bi-plus-lg"></i></div></div>';
      }
      choices.innerHTML = html;
      const ready = draft.step === 0 ? draft.sub >= 0 : draft.step === 1 ? draft.floor >= 0 : true;
      nextBtn.disabled = !ready;
      nextBtn.innerHTML = draft.step === 2 ? '<i class="bi bi-check2" aria-hidden="true"></i>Submit' : 'Next<i class="bi bi-arrow-right" aria-hidden="true"></i>';

      // the inbox
      list.innerHTML = [0, 1, 2, 3].map((i) => {
        const t = tickets[i];
        if (!t) return '<li class="is-empty"></li>';
        const st = t.status === 'done' ? '<em class="pf-chip is-ok">Resolved</em>' : t.status === 'fwd' ? '<em class="pf-chip is-back">Forwarded</em>' : '<em class="pf-chip">In progress</em>';
        return '<li><button type="button" data-t="' + i + '" class="' + (t === open ? 'is-on' : '') + '" aria-pressed="' + (t === open) + '"><span class="pf-tix-ava">' + t.by.split(' ').slice(0, 2).map((w) => w[0]).join('') + '</span><span><b>' + t.title + '</b><small>' + t.id + ' · ' + t.where + '</small></span>' + st + '</button></li>';
      }).join('');
      const can = open && open.status !== 'done';
      k('complete').disabled = !can;
      k('forward').disabled = !can;
      k('open').textContent = open ? open.id + (open.team ? ' · with ' + open.team.toLowerCase() : '') : 'Pick a ticket';
      folders.forEach((f) => ($('b', f).textContent = counts[f.dataset.pfTixFolder]));
    }

    function step() {
      tick += 1;
      if (draft.step === 0 && draft.cat < 0) draft.cat = tick % CATS.length;
      else if (draft.step === 0) { draft.sub = tick % CATS[draft.cat][1].length; draft.step = 1; }
      else if (draft.step === 1 && draft.place < 0) draft.place = tick % PLACES.length;
      else if (draft.step === 1) { draft.floor = tick % PLACES[draft.place][1].length; draft.step = 2; }
      else if (draft.step === 2 && !(open && open.status === 'new' && tick % 3)) submit();
      if (open && open.status !== 'done' && tick % 4 === 0) act(tick % 8 === 0 ? 'forward' : 'complete');
      render();
    }
    const play = autoplay(box, 1700, step);
    const take = () => play.hold(12000);

    choices.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      take();
      if (b.dataset.c) { draft.cat = Number(b.dataset.c); draft.sub = -1; }
      if (b.dataset.s) draft.sub = Number(b.dataset.s);
      if (b.dataset.p) { draft.place = Number(b.dataset.p); draft.floor = -1; }
      if (b.dataset.f) draft.floor = Number(b.dataset.f);
      render();
    });
    nextBtn.addEventListener('click', () => {
      take();
      if (draft.step < 2) draft.step += 1;
      else submit();
      render();
    });
    k('back').addEventListener('click', () => {
      take();
      draft.step = Math.max(0, draft.step - 1);
      render();
    });
    list.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-t]');
      if (!b) return;
      take();
      open = tickets[Number(b.dataset.t)];
      render();
    });
    k('complete').addEventListener('click', () => { take(); act('complete'); render(); });
    k('forward').addEventListener('click', () => { take(); act('forward'); render(); });

    // a morning already under way
    draft = { step: 2, cat: 2, sub: 0, place: 3, floor: 0 };
    submit();
    tickets[0].status = 'done';
    draft = { step: 2, cat: 0, sub: 1, place: 0, floor: 1 };
    submit();
    tickets[0].status = 'fwd';
    tickets[0].team = 'Network team';
    draft = { step: 2, cat: 4, sub: 0, place: 2, floor: 2 };
    submit();
    draft = { step: 0, cat: -1, sub: -1, place: -1, floor: -1 };
    render();
  });

  // -------------------------
  // Station network (data-pf-aws, Mahavedh): every automatic weather station on the map, coloured by the reading
  // chosen (temperature, rainfall, humidity, wind). Pick a station for its live reading and the next three days;
  // the use tabs say what each kind of client takes from it (crop advisory, logistics, insurance payouts, the
  // API). Stations report in pulses. Fixed panels, so nothing changes height. Plays on its own while in view
  // -------------------------
  $$('[data-pf-aws]').forEach((box) => {
    const $in = (s) => $(s, box);
    const canvas = $in('[data-pf-aws-canvas]');
    const mapEl = $in('[data-pf-aws-map]');
    const params = $$('[data-pf-aws-param] button', box);
    const uses = $$('[data-pf-aws-use] button', box);
    const k = (n) => $in('[data-pf-aws-' + n + ']');
    if (!canvas || !mapEl) return;
    const ctx = canvas.getContext('2d');
    let pts = [];
    try {
      pts = JSON.parse(box.dataset.pfAwsPoints || '[]');
    } catch (e) {
      pts = [];
    }
    const PLACES = ['Pimpri', 'Baramati', 'Nashik Road', 'Latur', 'Akola', 'Wardha', 'Satara', 'Jalna', 'Kolhapur', 'Nanded', 'Ratnagiri', 'Amravati', 'Dhule', 'Solapur', 'Sangli', 'Beed'];
    // a smooth field over the map so neighbouring stations read alike: [name, unit, colour ramp, base, spread]
    const P = [
      ['Temperature', '°C', [[59, 130, 246], [250, 204, 21], [239, 68, 68]], 24, 9],
      ['Rainfall', 'mm', [[230, 238, 245], [56, 189, 248], [29, 78, 216]], 6, 14],
      ['Humidity', '%', [[250, 230, 160], [124, 179, 66], [20, 120, 90]], 70, 25],
      ['Wind', 'km/h', [[200, 240, 220], [45, 212, 191], [14, 116, 144]], 12, 18],
    ];
    const field = (x, y, p, t) => {
      const v = Math.sin(x * 0.07 + p * 1.7 + t * 0.15) * 0.5 + Math.cos(y * 0.09 - p + t * 0.11) * 0.35 + Math.sin((x + y) * 0.04 + p * 2.3) * 0.15;
      return Math.max(0, Math.min(1, 0.5 + v * 0.55));
    };
    const ramp = (r, v) => {
      const s = v * (r.length - 1);
      const i = Math.min(r.length - 2, Math.floor(s));
      const f = s - i;
      return r[i].map((c, j) => Math.round(c + (r[i + 1][j] - c) * f)).join(', ');
    };
    let param = 0;
    let use = 0;
    let sel = Math.floor(pts.length * 0.45);
    let t = 0;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let pulses = [];
    let raf = 0;
    let visible = false;
    let last = performance.now();
    let hover = -1;

    const reading = (i, p, tt) => {
      const [x, y] = pts[i];
      const v = field(x, y, p, tt ?? t);
      const P_ = P[p];
      return { v, val: p === 1 ? Math.round(v * v * P_[4] * 10) / 10 : Math.round((P_[3] + (v - 0.5) * P_[4]) * 10) / 10 };
    };

    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = mapEl.clientWidth;
      h = mapEl.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }

    function draw(now) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const r = Math.max(2.2, Math.min(4, w / 260));
      pts.forEach(([x, y], i) => {
        const c = ramp(P[param][2], reading(i, param).v);
        ctx.fillStyle = 'rgba(' + c + ', 0.92)';
        ctx.beginPath();
        ctx.arc((x / 100) * w, (y / 100) * h, i === hover ? r * 1.8 : r, 0, Math.PI * 2);
        ctx.fill();
      });
      pulses = pulses.filter((p) => {
        const a = (now - p.t0) / 1400;
        if (a > 1) return false;
        ctx.beginPath();
        ctx.arc((pts[p.i][0] / 100) * w, (pts[p.i][1] / 100) * h, r + a * 18, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, ' + ((1 - a) * 0.7).toFixed(3) + ')';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        return true;
      });
      // the station picked
      if (pts[sel]) {
        const x = (pts[sel][0] / 100) * w;
        const y = (pts[sel][1] / 100) * h;
        ctx.beginPath();
        ctx.arc(x, y, r * 2.4 + Math.sin(now / 300) * 1.5, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    function frame(now) {
      raf = visible ? requestAnimationFrame(frame) : 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (motionOK()) {
        t += dt * 0.25;
        if (Math.random() < dt * 6 && pts.length) pulses.push({ i: Math.floor(Math.random() * pts.length), t0: now });
      }
      draw(now);
    }

    function panel() {
      params.forEach((b, i) => b.setAttribute('aria-pressed', String(i === param)));
      uses.forEach((b, i) => b.setAttribute('aria-pressed', String(i === use)));
      const name = PLACES[sel % PLACES.length];
      k('name').textContent = name;
      k('id').textContent = 'ATWS-' + String(20000 + sel * 37).slice(-5);
      const rows = P.map((p, i) => {
        const r = reading(sel, i);
        return '<li class="' + (i === param ? 'is-on' : '') + '"><span>' + p[0] + '</span><b>' + r.val + ' ' + p[1] + '</b><i><em style="width: ' + Math.round(r.v * 100) + '%; background: rgb(' + ramp(p[2], r.v) + ');"></em></i></li>';
      }).join('');
      k('read').innerHTML = rows;
      const DAYS = ['Tomorrow', 'Saturday', 'Sunday'];
      k('days').innerHTML = DAYS.map((d, i) => {
        const tv = reading(sel, 0, t + (i + 1) * 3).val;
        const rv = reading(sel, 1, t + (i + 1) * 3).val;
        const icon = rv > 6 ? 'bi-cloud-rain' : rv > 2 ? 'bi-cloud-sun' : 'bi-sun';
        return '<li><i class="bi ' + icon + '" aria-hidden="true"></i><b>' + d + '</b><span>' + Math.round(tv + 4) + '° / ' + Math.round(tv - 5) + '°</span><small>' + rv + ' mm</small></li>';
      }).join('');
      const temp = reading(sel, 0).val;
      const rain = reading(sel, 1).val;
      const wind = reading(sel, 3).val;
      const U = [
        ['Crop advisory', rain > 5 ? 'Hold spraying for 24 hours: ' + rain + ' mm expected at ' + name + '.' : 'Good window to spray: dry, wind ' + wind + ' km/h.'],
        ['Logistics', rain > 8 ? 'Reroute: heavy rain on the ' + name + ' corridor; allow 40 minutes more.' : 'Routes clear around ' + name + '; no delay expected.'],
        ['Insurance', rain > 10 ? 'Trigger met: rainfall ' + rain + ' mm beat the threshold; claims open.' : 'Below the payout threshold this week at ' + name + '.'],
        ['Weather API', '{ "station": "' + k('id').textContent + '", "temp": ' + temp + ', "rain_mm": ' + rain + ' }'],
      ];
      k('use-title').textContent = U[use][0];
      k('use-text').textContent = U[use][1];
      k('use-text').classList.toggle('is-code', use === 3);
    }

    const play = autoplay(box, 2600, () => {
      if (Math.random() < 0.3) param = (param + 1) % P.length;
      else if (Math.random() < 0.5) use = (use + 1) % 4;
      else sel = Math.floor(Math.random() * pts.length);
      panel();
      if (!motionOK()) draw(performance.now());
    });
    const take = () => play.hold(12000);

    params.forEach((b, i) => b.addEventListener('click', () => { take(); param = i; panel(); if (!motionOK()) draw(performance.now()); }));
    uses.forEach((b, i) => b.addEventListener('click', () => { take(); use = i; panel(); }));
    const nearest = (e) => {
      const r = mapEl.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 100;
      const y = ((e.clientY - r.top) / r.height) * 100;
      let best = -1;
      let d = 4;
      pts.forEach(([px, py], i) => {
        const dd = Math.hypot(px - x, (py - y) * (h / w));
        if (dd < d) { d = dd; best = i; }
      });
      return best;
    };
    mapEl.addEventListener('pointermove', (e) => (hover = nearest(e)));
    mapEl.addEventListener('pointerleave', () => (hover = -1));
    mapEl.addEventListener('click', (e) => {
      const i = nearest(e);
      if (i < 0) return;
      take();
      sel = i;
      panel();
    });

    size();
    new ResizeObserver(() => { size(); draw(performance.now()); }).observe(mapEl);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    }).observe(mapEl);
    panel();
    draw(performance.now());
  });

  // -------------------------
  // The building (data-pf-hq, iMonitor): the headquarters in 3D. Pick the building, a floor (the floors open up
  // and the one picked is outlined) or the ground floor's plan, where every door, camera and alarm is a control:
  // lock or open a door, bring up a camera, arm the alarm. People badge in and out at the gates and each floor
  // keeps its head count. Fixed panels, so nothing changes height. Plays on its own while in view
  // -------------------------
  $$('[data-pf-hq]').forEach((box) => {
    const $in = (s) => $(s, box);
    const k = (n) => $in('[data-pf-hq-' + n + ']');
    const img = k('img');
    const floorsEl = k('floors');
    const pins = k('pins');
    const band = k('band');
    const log = k('log');
    const viewBtns = $$('[data-pf-hq-view] button', box);
    if (!img || !floorsEl) return;
    const SRC = box.dataset.pfHqSrc.split(',');
    // bands of the opened-up floors, in % of the image (bottom to top)
    const BANDS = [[77, 94.4], [61.6, 77], [48.7, 62.6], [35.9, 50.3], [22.5, 36.9], [2, 22.5]];
    const FLOORS = ['Ground', 'First', 'Second', 'Third', 'Fourth', 'Fifth'];
    const count = [23, 10, 45, 89, 56, 94];
    // ground floor devices: [kind, x %, y %, label]
    const DEV = [
      ['door', 51.7, 64.6, 'Main entrance'], ['door', 17.4, 52.3, 'Lobby west'], ['door', 82.6, 40, 'Service door'],
      ['cam', 26, 33.8, 'CCTV · offices'], ['cam', 48.3, 26.7, 'CCTV · auditorium'], ['cam', 72.3, 47.2, 'CCTV · east wing'],
      ['alarm', 58.6, 46.2, 'Fire & intrusion'], ['alarm', 32, 44.6, 'Server room'],
    ];
    const state = DEV.map((d) => (d[0] === 'door' ? 'locked' : d[0] === 'cam' ? 'live' : 'armed'));
    const PEOPLE = [['Bhim Kumar', 'HRD 2'], ['Aisha Rahman', 'Finance'], ['Omar Haddad', 'IT'], ['Nadia Sami', 'Security'], ['Karan Mehta', 'Projects'], ['Lina Farouk', 'Legal']];
    let view = 0; // 0 building, 1 floors, 2 ground plan
    let floor = 0;
    let dev = 0;
    let visited = 999;
    let n = 0;
    const pad = (x) => String(x).padStart(2, '0');
    let clock = new Date(2025, 2, 4, 12, 39);

    function badge() {
      const p = PEOPLE[n++ % PEOPLE.length];
      const inn = Math.random() < 0.65;
      const f = Math.floor(Math.random() * 6);
      count[f] = Math.max(0, count[f] + (inn ? 1 : -1));
      if (inn) visited += 1;
      clock = new Date(clock.getTime() + (1 + Math.floor(Math.random() * 4)) * 60000);
      const li = document.createElement('li');
      li.className = inn ? 'is-in' : 'is-out';
      li.innerHTML = '<span class="pf-hq-ava">' + p[0].split(' ').map((w) => w[0]).join('') + '</span><span><b>' + p[0] + '</b><small>' + p[1] + ' · card ' + (568600 + n * 7) + ' · ' + FLOORS[f].toLowerCase() + ' floor</small></span><em>' + (inn ? 'In' : 'Out') + '</em><time>' + pad(clock.getHours()) + ':' + pad(clock.getMinutes()) + '</time>';
      log.prepend(li);
      while (log.children.length > 5) log.lastElementChild.remove();
    }

    function render() {
      viewBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === view)));
      const src = SRC[view];
      if (img.getAttribute('src') !== src) img.src = src;
      box.dataset.view = view;
      floorsEl.innerHTML = FLOORS.map((f, i) => '<li><button type="button" data-f="' + i + '" aria-pressed="' + (view >= 1 && i === floor) + '"><i class="bi bi-layers" aria-hidden="true"></i><span><b>' + f + ' floor</b><small>' + count[i] + ' people</small></span><i class="pf-hq-bar"><em style="width: ' + Math.min(100, count[i]) + '%;"></em></i></button></li>').join('');
      const b = BANDS[floor];
      band.style.setProperty('--t', b[0] + '%');
      band.style.setProperty('--b', 100 - b[1] + '%');
      band.hidden = view !== 1;
      pins.hidden = view !== 2;
      pins.innerHTML = DEV.map((d, i) => '<button type="button" class="pf-hq-pin is-' + d[0] + ' is-' + state[i] + (i === dev ? ' is-on' : '') + '" style="--x: ' + d[1] + '%; --y: ' + d[2] + '%;" data-d="' + i + '" aria-label="' + d[3] + '"><i class="bi ' + (d[0] === 'door' ? (state[i] === 'locked' ? 'bi-door-closed' : 'bi-door-open') : d[0] === 'cam' ? 'bi-camera-video' : 'bi-shield-exclamation') + '" aria-hidden="true"></i></button>').join('');
      const d = DEV[dev];
      const s = state[dev];
      k('dev-name').textContent = d[3];
      k('dev-state').textContent = s === 'locked' ? 'Locked' : s === 'open' ? 'Open' : s === 'live' ? 'Live' : s === 'off' ? 'Offline' : s === 'armed' ? 'Armed' : 'Disarmed';
      k('dev-state').className = 'pf-chip ' + (s === 'open' || s === 'off' || s === 'disarmed' ? 'is-back' : 'is-ok');
      k('dev-act').textContent = d[0] === 'door' ? (s === 'locked' ? 'Open door' : 'Lock door') : d[0] === 'cam' ? (s === 'live' ? 'Take offline' : 'Bring live') : s === 'armed' ? 'Disarm' : 'Arm';
      k('dev-icon').className = 'bi ' + (d[0] === 'door' ? 'bi-door-closed' : d[0] === 'cam' ? 'bi-camera-video' : 'bi-shield-check');
      const sys = k('sys');
      if (sys) {
        const n = (kind, s) => DEV.filter((d, i) => d[0] === kind && state[i] === s).length;
        const of = (kind) => DEV.filter((d) => d[0] === kind).length;
        sys.innerHTML = [
          ['bi-door-closed', 'Doors locked', n('door', 'locked'), of('door')],
          ['bi-camera-video', 'Cameras live', n('cam', 'live'), of('cam')],
          ['bi-shield-check', 'Alarms armed', n('alarm', 'armed'), of('alarm')],
        ].map((r) => '<li class="' + (r[2] < r[3] ? 'is-back' : 'is-ok') + '"><i class="bi ' + r[0] + '" aria-hidden="true"></i><span>' + r[1] + '</span><b>' + r[2] + ' / ' + r[3] + '</b></li>').join('');
      }
      k('visited').textContent = visited;
      k('inside').textContent = count.reduce((a, c) => a + c, 0);
      k('where').textContent = view === 0 ? 'HQ · the building' : view === 1 ? 'HQ · ' + FLOORS[floor].toLowerCase() + ' floor' : 'HQ · ground floor plan';
    }

    function toggle(i) {
      const kind = DEV[i][0];
      const s = state[i];
      state[i] = kind === 'door' ? (s === 'locked' ? 'open' : 'locked') : kind === 'cam' ? (s === 'live' ? 'off' : 'live') : s === 'armed' ? 'disarmed' : 'armed';
    }

    let tick = 0;
    const play = autoplay(box, 2200, () => {
      tick += 1;
      if (tick % 6 === 0) view = (view + 1) % 3;
      else if (view === 1) floor = (floor + 1) % 6;
      else if (view === 2 && tick % 2) { dev = (dev + 1) % DEV.length; if (Math.random() < 0.5) toggle(dev); }
      badge();
      render();
    });
    const take = () => play.hold(12000);

    viewBtns.forEach((b, i) => b.addEventListener('click', () => { take(); view = i; render(); }));
    floorsEl.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-f]');
      if (!b) return;
      take();
      floor = Number(b.dataset.f);
      view = floor === 0 && view === 1 ? 1 : view === 0 ? 1 : view;
      render();
    });
    pins.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-d]');
      if (!b) return;
      take();
      dev = Number(b.dataset.d);
      render();
    });
    k('dev-act').addEventListener('click', () => {
      take();
      toggle(dev);
      render();
    });
    for (let i = 0; i < 3; i++) badge();
    render();
  });

  // -------------------------
  // One order, three phones (data-pf-trio, Jaye): the customer, the home cook and the delivery rider each have
  // their own app, and one order moves between them. Each step shows the real screen every role is looking at;
  // the phone whose turn it is comes forward. The steps are tabs. Phones keep their size, captions their lines.
  // Plays on its own while in view; a click hands it to you
  // -------------------------
  $$('[data-pf-trio]').forEach((box) => {
    const steps = $$('[data-pf-trio-step]', box);
    const phones = $$('[data-pf-trio-phone]', box);
    const status = $('[data-pf-trio-status]', box);
    const bar = $('[data-pf-trio-bar]', box);
    if (!steps.length || phones.length !== 3) return;
    const ROLES = ['customer', 'cook', 'driver'];
    // per step: the screen on each phone, whose turn it is, what each one sees, and the order's status
    const S = [
      { img: ['c03', 's02', 'd02'], on: [0], say: ['Picks a home cook nearby and adds four dishes to the cart.', 'Waiting on the dashboard, today&rsquo;s takings up top.', 'Online, waiting for orders close by.'], st: 'Browsing' },
      { img: ['c11', 's02', 'd02'], on: [0], say: ['Checks out: part from the Jaye wallet, the rest by card or cash.', 'Nothing yet.', 'Nothing yet.'], st: 'Paid' },
      { img: ['c13', 's06', 'd02'], on: [1], say: ['Sees the order confirmed, with an OTP for the hand-over.', 'Order #56343 comes in: kebab, biryani, fish fry, mutton. Confirms it.', 'Nothing yet.'], st: 'Confirmed' },
      { img: ['c13', 's04', 'd03'], on: [1, 2], say: ['Follows along: preparing.', 'Cooking. Marks it ready when it&rsquo;s packed.', 'Takes the order: 1.3 km, 29 minutes to deliver.'], st: 'Preparing' },
      { img: ['c14', 's07', 'd05'], on: [2], say: ['Watches the rider come: 10 minutes away.', 'Tracks the rider leaving the kitchen.', 'Picks up from the cook and follows the route.'], st: 'On the way' },
      { img: ['c12', 's13', 'd08'], on: [0, 1, 2], say: ['Delivered. Rates the meal, orders again.', 'Paid into the wallet, ready to withdraw.', 'Paid per delivery, into the wallet.'], st: 'Delivered' },
    ];
    // preload every screen once
    const src = (n) => 'img/app-' + n + '.webp';
    [...new Set(S.flatMap((s) => s.img))].forEach((n) => {
      const im = new Image();
      im.src = src(n);
    });
    let step = 0;
    function show(i) {
      step = i;
      const s = S[i];
      steps.forEach((b, k) => {
        b.setAttribute('aria-selected', String(k === i));
        b.classList.toggle('is-done', k < i);
      });
      phones.forEach((ph, k) => {
        const img = $('img', ph);
        const want = src(s.img[k]);
        if (!img.getAttribute('src') || !img.getAttribute('src').endsWith(want)) {
          img.classList.remove('is-in');
          void img.offsetWidth;
          img.src = want;
          img.classList.add('is-in');
        }
        ph.classList.toggle('is-on', s.on.includes(k));
        // on a phone screen only one phone shows: the first whose turn it is
        ph.classList.toggle('is-focus', k === s.on[0]);
        $('[data-pf-trio-say]', ph).innerHTML = s.say[k];
      });
      if (status) status.textContent = s.st;
      if (bar) bar.style.setProperty('--p', ((i + 1) / S.length) * 100 + '%');
      box.dataset.step = ROLES[s.on[0]];
    }
    const play = autoplay(box, 3200, () => show((step + 1) % S.length));
    steps.forEach((b, k) =>
      b.addEventListener('click', () => {
        play.hold(12000);
        show(k);
      })
    );
    // arrow keys move along the tabs
    box.addEventListener('keydown', (e) => {
      if (!e.target.matches('[data-pf-trio-step]') || !/Arrow(Left|Right)/.test(e.key)) return;
      e.preventDefault();
      const k = (step + (e.key === 'ArrowRight' ? 1 : S.length - 1)) % S.length;
      play.hold(12000);
      show(k);
      steps[k].focus();
    });
    show(0);
  });

  // -------------------------
  // Ask a document (data-pf-ask, AI Document Chat): a sample handbook is checked topic by topic in the status
  // column while you chat with it. Pick a question and the answer streams in with numbered citations; hover or tap
  // a citation and its passage lights up in the source. The light/dark switch follows the product's two themes.
  // The chat keeps a fixed window (newest at the bottom), so nothing changes height. Plays on its own while in view
  // -------------------------
  $$('[data-pf-ask]').forEach((box) => {
    const $in = (s) => $(s, box);
    const log = $in('[data-pf-ask-log]');
    const qs = $$('[data-pf-ask-q]', box);
    const checks = $in('[data-pf-ask-checks]');
    const count = $in('[data-pf-ask-count]');
    const src = $in('[data-pf-ask-src]');
    const theme = $in('[data-pf-ask-theme]');
    const input = $in('[data-pf-ask-input]');
    if (!log || !qs.length || !checks || !src) return;
    // the sample document's passages, cited by number
    const P = [
      'Full-time employees receive 24 working days of paid annual leave each calendar year, in addition to public holidays.',
      'Up to 5 unused leave days may be carried over to the next year; they must be taken by 31 March.',
      'Employees may work remotely up to two days a week with their manager&rsquo;s approval.',
      'Remote work must use a company laptop and the VPN; personal devices may not hold company data.',
      'Expenses are reimbursed within 14 days of an approved claim, with receipts attached.',
      'Claims over 500 need a second approval from the finance team.',
    ];
    const A = [
      ['How much annual leave do I get?', 'You get <b>24 working days</b> of paid leave a year, on top of public holidays <a data-c="0">1</a>. Up to 5 unused days carry over, to be taken by 31 March <a data-c="1">2</a>.', [0]],
      ['Can I work from home?', 'Yes, up to <b>two days a week</b> with your manager&rsquo;s approval <a data-c="2">1</a>, on a company laptop over the VPN <a data-c="3">2</a>.', [1, 3]],
      ['How fast are expenses paid?', 'Within <b>14 days</b> of an approved claim with receipts <a data-c="4">1</a>. Claims over 500 also need finance&rsquo;s approval <a data-c="5">2</a>.', [2]],
    ];
    // the handbook checked against a list of topics: covered, needs attention, or not yet checked
    const T = [['Annual leave', 'ok'], ['Remote work', 'ok'], ['Expenses', 'ok'], ['Data security', 'ok'], ['Code of conduct', 'warn'], ['Probation', 'ok'], ['Overtime', 'warn'], ['Exit process', 'ok']];
    const state = T.map(() => 'wait');
    src.innerHTML = P.map((p, i) => '<p data-p="' + i + '"><span>' + (i + 1) + '</span>' + p + '</p>').join('');
    const pad = (x) => String(x).padStart(2, '0');
    let clock = 9 * 60 + 41;
    const stamp = () => {
      clock += 1;
      return pad(Math.floor(clock / 60) % 24) + ':' + pad(clock % 60);
    };

    function renderChecks() {
      checks.innerHTML = T.map((t, i) => '<li class="is-' + state[i] + '"><span>' + (i + 1) + '. ' + t[0] + '</span><i class="bi ' + (state[i] === 'ok' ? 'bi-check-circle-fill' : state[i] === 'warn' ? 'bi-exclamation-triangle' : 'bi-circle') + '" aria-label="' + (state[i] === 'ok' ? 'Covered' : state[i] === 'warn' ? 'Needs attention' : 'Not checked yet') + '"></i></li>').join('');
      if (count) count.textContent = state.filter((s) => s !== 'wait').length + '/' + T.length;
    }

    function light(i) {
      $$('p', src).forEach((p) => p.classList.toggle('is-on', Number(p.dataset.p) === i));
      const p = $('[data-p="' + i + '"]', src);
      if (p) src.scrollTo({ top: p.offsetTop - src.offsetTop - 8, behavior: motionOK() ? 'smooth' : 'auto' });
    }

    let typing = 0;
    let finish = null;
    function ask(k) {
      // an answer still streaming is finished at once, never left cut off
      if (finish) finish();
      qs.forEach((b, i) => b.setAttribute('aria-pressed', String(i === k)));
      const [q, a, topics] = A[k];
      if (input) input.textContent = q;
      const you = document.createElement('li');
      you.className = 'is-you';
      you.innerHTML = '<span class="pf-ask-ava">AB</span><div><small>You &middot; ' + stamp() + '</small><p>' + q + '</p></div>';
      const me = document.createElement('li');
      me.className = 'is-ai';
      me.innerHTML = '<span class="pf-ask-ava is-ai"><i class="bi bi-stars"></i></span><div><small>Response &middot; ' + stamp() + '</small><p class="is-typing"></p><span class="pf-ask-tools" aria-hidden="true"><i class="bi bi-arrow-repeat"></i><i class="bi bi-clipboard"></i><i class="bi bi-hand-thumbs-up"></i></span></div>';
      log.append(you, me);
      while (log.children.length > 6) log.firstElementChild.remove();
      log.scrollTop = log.scrollHeight;
      const out = $('p', me);
      // stream the answer in by words, tags kept whole
      const parts = a.match(/<a[^>]*>.*?<\/a>|<b>.*?<\/b>|[^<\s]+\s*|\s+/g) || [a];
      let n = 0;
      const step = () => {
        n += 1;
        out.innerHTML = parts.slice(0, n).join('');
        log.scrollTop = log.scrollHeight;
        if (n >= parts.length) {
          clearInterval(typing);
          finish = null;
          out.classList.remove('is-typing');
          topics.forEach((t) => (state[t] = T[t][1]));
          renderChecks();
          light(Number($('a', out).dataset.c));
        }
      };
      finish = () => {
        n = parts.length - 1;
        step();
      };
      if (motionOK()) typing = setInterval(step, 45);
      else {
        n = parts.length - 1;
        step();
      }
    }

    // a citation lights its passage
    log.addEventListener('pointerover', (e) => {
      const c = e.target.closest('a[data-c]');
      if (c) light(Number(c.dataset.c));
    });
    log.addEventListener('click', (e) => {
      const c = e.target.closest('a[data-c]');
      if (!c) return;
      play.hold(12000);
      light(Number(c.dataset.c));
    });

    let k = 0;
    let checked = 0;
    const play = autoplay(box, 4200, () => {
      // first finish the checks the questions don't cover, one each turn, then keep asking
      const left = state.findIndex((s, i) => s === 'wait' && ![0, 1, 2, 3].includes(i));
      if (left >= 0 && checked % 2) {
        state[left] = T[left][1];
        renderChecks();
      } else {
        k = (k + 1) % A.length;
        ask(k);
      }
      checked += 1;
    });
    qs.forEach((b, i) =>
      b.addEventListener('click', () => {
        play.hold(14000);
        k = i;
        ask(i);
      })
    );
    if (theme)
      theme.addEventListener('click', () => {
        const dark = box.classList.toggle('is-dark');
        theme.setAttribute('aria-pressed', String(dark));
      });
    renderChecks();
    ask(0);
  });

  // -------------------------
  // Trip search (data-pf-trip, Travel Engine): one search bar for five kinds of trip. Pick flights, hotels,
  // holidays, buses or cars and the fields and results change; the price slider filters; the eye switches to the
  // agent view, where every result shows its fare breakdown above it. Three result slots, always the same height.
  // Plays on its own while in view; a click hands it to you
  // -------------------------
  $$('[data-pf-trip]').forEach((box) => {
    const $in = (s) => $(s, box);
    const tabs = $$('[data-pf-trip-tab]', box);
    const fields = $in('[data-pf-trip-fields]');
    const list = $in('[data-pf-trip-list]');
    const range = $in('[data-pf-trip-range]');
    const rangeOut = $in('[data-pf-trip-max]');
    const count = $in('[data-pf-trip-count]');
    const eye = $in('[data-pf-trip-eye]');
    if (!tabs.length || !fields || !list) return;
    const rs = (n) => 'Rs ' + n.toLocaleString('en-IN');
    // fields and results per kind; prices from the screens, a few varied so the slider has something to do
    const K = [
      {
        f: [['Trip type', 'One way'], ['From', 'Delhi, India'], ['To', 'Dubai, UAE'], ['Depart', '05/07/2019'], ['Passengers & class', '1 Adult, Economy']],
        max: 60000,
        r: [
          { t: 'Qatar Airways', s: '10:00 New Delhi · 6H 10M · 1 stop · 07:30 Dublin', p: 44427, was: 49363, x: 'Non refundable', b: 'Book now', ico: 'bi-globe' },
          { t: 'Qatar Airways', s: '13:20 New Delhi · 9H 40M · 1 stop · 21:00 Dublin', p: 38910, was: 42100, x: 'Refundable', b: 'Book now', ico: 'bi-globe' },
          { t: 'Qatar Airways', s: '21:45 New Delhi · 12H 5M · 2 stops · 08:50 Dublin', p: 29875, was: 33400, x: 'Non refundable', b: 'Book now', ico: 'bi-globe' },
        ],
      },
      {
        f: [['City or hotel', 'Dublin'], ['Check-in', '05/07/2019'], ['Rooms', '1'], ['Guests', '2'], ['Rating', 'Any']],
        max: 60000,
        r: [
          { t: 'Dublin Central Inn', s: '★★★★★ · Dublin · Free cancellation · Free WiFi', p: 44427, x: 'For 3 nights', b: 'Book now', ico: 'bi-building' },
          { t: 'Double Room', s: '★★★★ · Dublin · Free cancellation', p: 44427, x: 'For 3 nights', b: 'Book now', ico: 'bi-building' },
          { t: 'Double Room, non-refundable', s: '★★★★ · Dublin · Breakfast', p: 45427, x: 'For 3 nights', b: 'Book now', ico: 'bi-building' },
        ],
      },
      {
        f: [['From', 'Delhi'], ['To', 'Bali'], ['Month', 'July'], ['Travellers', '2 Adults'], ['Theme', 'Beach']],
        max: 60000,
        r: [
          { t: '2 Nights Kuala Lumpur & 3 Nights Bali', s: '5 nights 6 days · hotels, flight, activities, transfer, visa', p: 44427, x: 'Price per person', b: 'View details', ico: 'bi-briefcase' },
          { t: '4 Nights Bali', s: '4 nights 5 days · hotels, flight, transfer', p: 36250, x: 'Price per person', b: 'View details', ico: 'bi-briefcase' },
          { t: '3 Nights Kuala Lumpur', s: '3 nights 4 days · hotels, activities, transfer', p: 27990, x: 'Price per person', b: 'View details', ico: 'bi-briefcase' },
        ],
      },
      {
        f: [['From', 'New Delhi'], ['To', 'Kanpur, Uttar Pradesh'], ['Date', '05/07/2019'], ['Seats', '1+ Adult'], ['Type', 'AC Sleeper']],
        max: 1500,
        r: [
          { t: 'Blueworld tourist private limited', s: '10:00 New Delhi · 6H 10M · 2 stops · 07:30 Kanpur', p: 699, was: 999, x: '36 seats left', b: 'Select seat', ico: 'bi-truck' },
          { t: 'Blueworld tourist private limited', s: '22:30 New Delhi · 7H 0M · 1 stop · 05:30 Kanpur', p: 849, was: 1099, x: '12 seats left', b: 'Select seat', ico: 'bi-truck' },
          { t: 'Blueworld tourist private limited', s: '06:15 New Delhi · 6H 40M · 2 stops · 12:55 Kanpur', p: 1190, was: 1399, x: '5 seats left', b: 'Select seat', ico: 'bi-truck' },
        ],
      },
      {
        f: [['Trip', 'One way'], ['From', 'Delhi'], ['To', 'Goa'], ['Pick-up', '11/19/2020 02:54 pm'], ['Car', 'Any']],
        max: 30000,
        r: [
          { t: 'Dzire, Etios or similar', s: 'Sedan · 4 seater · 2 luggage bags · AC', p: 14347, x: 'Inclusive of GST', b: 'Book now', ico: 'bi-signpost-2' },
          { t: 'Innova or similar', s: 'SUV · 6 seater · 3 luggage bags · AC', p: 19870, x: 'Inclusive of GST', b: 'Book now', ico: 'bi-signpost-2' },
          { t: 'Indica or similar', s: 'Hatchback · 4 seater · 1 luggage bag · AC', p: 11290, x: 'Inclusive of GST', b: 'Book now', ico: 'bi-signpost-2' },
        ],
      },
    ];
    let kind = 0;
    let agent = false;
    // the agent's breakdown, scaled to each fare so it adds up to it
    const breakdown = (p) => {
      const base = Math.round(p * 0.7);
      const tax = Math.round(p * 0.3);
      const inv = base + tax - Math.round(p * 0.02);
      return [['Base fare', base], ['Taxes & others', tax], ['Invoice price', inv], ['Total fare quote', inv + Math.round(p * 0.004)]];
    };
    function render() {
      const k = K[kind];
      tabs.forEach((b, i) => b.setAttribute('aria-selected', String(i === kind)));
      fields.innerHTML = k.f.map((f) => '<div class="pf-trip-field"><span>' + f[0] + '</span><b class="al-corner al-border al-corner-all-6 al-border-1">' + f[1] + '</b></div>').join('');
      if (range) {
        range.max = k.max;
        if (Number(range.value) > k.max || !range.dataset.touched) range.value = k.max;
        rangeOut.textContent = rs(Number(range.value));
      }
      const cap = range ? Number(range.value) : Infinity;
      const shown = k.r.filter((r) => r.p <= cap);
      if (count) count.textContent = shown.length + ' of ' + k.r.length + ' results';
      // always three slots, so the list never changes height
      list.innerHTML = [0, 1, 2]
        .map((i) => {
          const r = shown[i];
          if (!r) return '<li class="is-empty al-corner al-border al-corner-all-10 al-border-1">' + (i === 0 ? '<i class="bi bi-funnel"></i>Nothing under ' + rs(cap) + '; raise the price' : '') + '</li>';
          return '<li class="al-corner al-border al-corner-all-10 al-border-1' + (agent ? ' is-agent' : '') + '" style="--k: ' + i + ';"><div class="pf-trip-row"><span class="pf-trip-ico al-corner al-border al-corner-all-8 al-border-1"><i class="bi ' + r.ico + '"></i></span><span class="pf-trip-what"><b>' + r.t + '</b><small class="pf-trip-sub">' + r.s + '</small><span class="pf-trip-fare">' + breakdown(r.p).map((b) => '<span><small>' + b[0] + '</small><b>' + b[1].toLocaleString('en-IN') + '</b></span>').join('') + '</span></span><span class="pf-trip-price">' + (r.was ? '<s>' + rs(r.was) + '</s>' : '<s aria-hidden="true"></s>') + '<b>' + rs(r.p) + '</b><small>' + r.x + '</small></span><button type="button" tabindex="-1" class="al-corner al-corner-all-6">' + r.b + '</button></div></li>';
        })
        .join('');
      if (eye) eye.setAttribute('aria-pressed', String(agent));
      box.classList.toggle('is-agent', agent);
    }
    let tick = 0;
    const play = autoplay(box, 2600, () => {
      tick += 1;
      if (tick % 3 === 0) agent = !agent;
      else kind = (kind + 1) % K.length;
      render();
    });
    const take = () => play.hold(12000);
    tabs.forEach((b, i) =>
      b.addEventListener('click', () => {
        take();
        kind = i;
        if (range) delete range.dataset.touched;
        render();
      })
    );
    if (range)
      range.addEventListener('input', () => {
        take();
        range.dataset.touched = '1';
        render();
      });
    if (eye)
      eye.addEventListener('click', () => {
        take();
        agent = !agent;
        render();
      });
    render();
  });

  // -------------------------
  // One admin, many platforms (data-pf-admin, aConic Admin): the same shell runs an online store, a learning
  // platform and a hospital. Switch platform and the menu, the three headline cards, the chart and the side list
  // change; the legend switches series on and off; the role decides which menu items are open. Fixed rows and a
  // fixed chart box, so nothing changes height. Plays on its own while in view
  // -------------------------
  $$('[data-pf-admin]').forEach((box) => {
    const $in = (s) => $(s, box);
    const tabs = $$('[data-pf-admin-tab]', box);
    const roles = $$('[data-pf-admin-role]', box);
    const nav = $in('[data-pf-admin-nav]');
    const kpis = $in('[data-pf-admin-kpis]');
    const chart = $in('[data-pf-admin-chart]');
    const legend = $in('[data-pf-admin-legend]');
    const side = $in('[data-pf-admin-side]');
    const sideTitle = $in('[data-pf-admin-side-title]');
    const hello = $in('[data-pf-admin-hello]');
    if (!tabs.length || !nav || !chart) return;
    const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const A = [12, 15, 36, 52, 20, 31, 32, 55, 65, 66, 100, 12];
    const B = [10, 12, 30, 50, 20, 30, 31, 50, 60, 62, 92, 10];
    const C = [3, 3, 4, 5, 3, 4, 4, 5, 5, 6, 8, 3];
    const D = [16, 18, 35, 52, 22, 32, 32, 55, 65, 66, 100, 13, 16, 35, 52, 22, 32, 32, 55, 65, 66, 100, 13, 16, 35, 52, 22, 32, 32, 55];
    const COUNTRIES = (k) => [['Germany', k[0], k[1], '65.2%', 1], ['Australia', k[2], k[3], '14.30%', 1], ['Japan', k[4], k[5], '3.2%', 0], ['Spain', k[6], k[7], '43.01%', 1], ['USA', k[8], k[9], '14.30%', 0]];
    // per platform: menu, which items each role may open (by index), the cards, the chart and the side list
    const P = [
      {
        where: 'store',
        nav: [['bi-speedometer2', 'Dashboard'], ['bi-bag', 'Orders'], ['bi-box', 'Products'], ['bi-tag', 'Coupons'], ['bi-share', 'Affiliates'], ['bi-currency-dollar', 'Commission'], ['bi-chat', 'Chat'], ['bi-envelope', 'Inbox']],
        lock: { admin: [], manager: [5], viewer: [3, 4, 5] },
        kpi: [['bi-shop', 'Website sales', '$76,694.42', '12%', 1, '5k orders'], ['bi-people', 'Customer', '33,455', '12%', 0, '50 users'], ['bi-share', 'Affiliate', '$6,694.31', '12%', 1, '150 orders']],
        series: [['Orders', A, 'a'], ['Items sold', C, 'b'], ['Refunds', B, 'c']],
        labels: M,
        sideTitle: 'Sales by top countries',
        side: COUNTRIES(['8689', '$875,675', '9164589', '$975,675', '7563', '$543,635', '9389', '$2,335,675', '864589', '$975,675']),
        sideHead: ['Orders', 'Purchases'],
      },
      {
        where: 'LMS',
        nav: [['bi-speedometer2', 'Dashboard'], ['bi-book', 'Courses'], ['bi-easel', 'Instructors'], ['bi-person', 'Student'], ['bi-pencil', 'Enrolment'], ['bi-tag', 'Coupons'], ['bi-chat', 'Chat'], ['bi-envelope', 'Inbox']],
        lock: { admin: [], manager: [5], viewer: [2, 4, 5] },
        kpi: [['bi-people', 'Students enrolment', '7,694', '12%', 1, 'vs. last month'], ['bi-currency-dollar', 'Total sales', '$33,455.00', '12%', 0, 'vs. last month'], ['bi-currency-dollar', 'This week so far', '$6,694.31', '12%', 1, 'vs. last week']],
        series: [['Enrolment', A, 'a'], ['Sales', C, 'b'], ['Refunds', B, 'c']],
        labels: M,
        sideTitle: 'Sales by top countries',
        side: COUNTRIES(['689', '$5,675', '489', '$2,675', '763', '$535', '389', '$2,675', '889', '$7,675']),
        sideHead: ['Enrolment', 'Purchases'],
      },
      {
        where: 'Hospital',
        nav: [['bi-speedometer2', 'Dashboard'], ['bi-calendar2-check', 'Appointment'], ['bi-person-badge', 'Patient'], ['bi-people', 'Doctors / Nurses'], ['bi-pencil', 'Finance'], ['bi-tag', 'Monitor Hospital'], ['bi-chat', 'Misc Pages'], ['bi-envelope', 'Inbox']],
        lock: { admin: [], manager: [4], viewer: [2, 4, 5] },
        kpi: [['bi-currency-dollar', 'IPD income', '$7,694', '12%', 1, 'vs. last week'], ['bi-currency-dollar', 'OPD income', '$13,455.00', '14%', 0, 'vs. last week'], ['bi-currency-dollar', 'Laboratory income', '$32,694.31', '27%', 1, 'vs. last week']],
        series: [['Total revenue', D, 'a']],
        labels: D.map((_, i) => String(i + 1)),
        sideTitle: 'Hospital statistics',
        stats: [["Today's appointment", '131', 72, '13.40%', 0], ['Patients', '345', 34, '14.40%', 1], ['Doctors', '43', 52], ['Nurses', '73', 43], ['Department', '12', 60]],
      },
    ];
    let plat = 0;
    let role = 'admin';
    let off = new Set();
    const arrow = (up) => '<i class="bi ' + (up ? 'bi-arrow-up-right is-up' : 'bi-arrow-down-right is-down') + '"></i>';
    function render() {
      const p = P[plat];
      tabs.forEach((b, i) => b.setAttribute('aria-selected', String(i === plat)));
      roles.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pfAdminRole === role)));
      if (hello) hello.textContent = 'Here’s what’s happening with your ' + p.where + ' today.';
      const locked = p.lock[role];
      nav.innerHTML = p.nav.map((n, i) => '<li class="' + (i === 0 ? 'is-on' : '') + (locked.includes(i) ? ' is-locked' : '') + '"><i class="bi ' + n[0] + '"></i><span>' + n[1] + '</span>' + (locked.includes(i) ? '<i class="bi bi-lock-fill pf-admin-lock" aria-label="No access"></i>' : '') + '</li>').join('');
      kpis.innerHTML = p.kpi.map((k, i) => '<li style="--k: ' + i + ';"><span class="pf-admin-kico"><i class="bi ' + k[0] + '"></i></span><span><small>' + k[1] + '</small><b>' + k[2] + '</b></span><em class="' + (k[4] ? 'is-up' : 'is-down') + '">' + k[3] + ' ' + arrow(k[4]) + '<small>' + k[5] + '</small></em></li>').join('');
      legend.innerHTML = p.series.map((s, i) => '<button type="button" class="is-' + s[2] + '" aria-pressed="' + !off.has(i) + '" data-s="' + i + '"><i></i>' + s[0] + '</button>').join('');
      const n = p.labels.length;
      const on = p.series.map((s, i) => (off.has(i) ? null : s)).filter(Boolean);
      chart.style.setProperty('--n', n);
      chart.innerHTML = p.labels
        .map((l, j) => '<div class="pf-admin-col"><span class="pf-admin-bars">' + on.map((s) => '<i class="is-' + s[2] + '" style="--v: ' + s[1][j] + ';"></i>').join('') + '</span><small>' + (n > 12 && j % 2 ? '' : l) + '</small></div>')
        .join('');
      sideTitle.textContent = p.sideTitle;
      if (p.stats) side.innerHTML = p.stats.map((s) => '<li class="is-stat"><span><b>' + s[0] + '</b><i class="pf-admin-meter"><em style="width: ' + s[2] + '%;"></em></i></span><span class="pf-admin-num">' + (s[3] ? '<small class="' + (s[4] ? 'is-up' : 'is-down') + '">' + s[3] + '</small>' : '') + '<b>' + s[1] + '</b></span></li>').join('');
      else side.innerHTML = p.side.map((c) => '<li><span><small>Country</small><b>' + c[0] + '</b></span><span><small>' + p.sideHead[0] + '</small><b>' + c[1] + '</b></span><span><small>' + p.sideHead[1] + '</small><b>' + c[2] + '</b></span><span class="pf-admin-num"><small>Change</small><b class="' + (c[4] ? 'is-up' : 'is-down') + '">' + c[3] + ' ' + arrow(c[4]) + '</b></span></li>').join('');
    }
    let tick = 0;
    const play = autoplay(box, 3000, () => {
      tick += 1;
      if (tick % 4 === 3) role = role === 'admin' ? 'manager' : role === 'manager' ? 'viewer' : 'admin';
      else {
        plat = (plat + 1) % P.length;
        off = new Set();
      }
      render();
    });
    const take = () => play.hold(12000);
    tabs.forEach((b, i) =>
      b.addEventListener('click', () => {
        take();
        plat = i;
        off = new Set();
        render();
      })
    );
    roles.forEach((b) =>
      b.addEventListener('click', () => {
        take();
        role = b.dataset.pfAdminRole;
        render();
      })
    );
    legend.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-s]');
      if (!b) return;
      take();
      const i = Number(b.dataset.s);
      // keep at least one series on
      if (off.has(i)) off.delete(i);
      else if (off.size < P[plat].series.length - 1) off.add(i);
      render();
    });
    render();
  });

  // -------------------------
  // Live preview (data-pf-live): the template itself, in a frame. It loads only when asked (a poster from the
  // screens until then), and the device buttons size the page as a desktop, a tablet or a phone would, scaled to
  // fit. The frame keeps one height whatever the device. "Open in a new tab" is always there
  // -------------------------
  $$('[data-pf-live]').forEach((box) => {
    const stage = $('[data-pf-live-stage]', box);
    const go = $('[data-pf-live-load]', box);
    const devs = $$('[data-pf-live-dev]', box);
    const url = box.dataset.pfLive;
    if (!stage || !go || !url) return;
    let frame = null;
    let width = 1440;
    const fit = () => {
      if (!frame) return;
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      const s = Math.min(1, w / width);
      frame.style.width = width + 'px';
      frame.style.height = h / s + 'px';
      frame.style.transform = 'translateX(-50%) scale(' + s + ')';
    };
    go.addEventListener('click', () => {
      if (frame) return;
      frame = document.createElement('iframe');
      frame.src = url;
      frame.title = box.dataset.pfLiveTitle || 'Live preview';
      frame.loading = 'lazy';
      frame.referrerPolicy = 'no-referrer';
      frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups');
      stage.append(frame);
      box.classList.add('is-live');
      fit();
    });
    devs.forEach((b) =>
      b.addEventListener('click', () => {
        devs.forEach((d) => d.setAttribute('aria-pressed', String(d === b)));
        width = Number(b.dataset.pfLiveDev);
        box.dataset.dev = b.dataset.pfLiveDev;
        fit();
      })
    );
    new ResizeObserver(fit).observe(stage);
  });

  // -------------------------
  // Approval ladder (data-pf-field="ladder", iRecruite): the organisation's hierarchy in six tiers, many desks at
  // the bottom and one at the top. Candidates (small ID cards with their SLA days) climb it desk by desk; a desk
  // ticks them through, now and then sends one back down a tier, and security's tier scans each one and pulls the
  // odd one aside to the watching list. At the top the permit is issued. The pointer lights the tier it's on and
  // names it; a click files a new candidate at the nearest desk below
  // -------------------------
  function initLadder(canvas) {
    const ctx = canvas.getContext('2d');
    const host = canvas.parentElement;
    const copy = $('.pf-hero-copy', host);
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    const accent = getComputedStyle(document.body).getPropertyValue('--pf-accent-rgb').trim() || '91, 120, 255';
    const LIME = '215, 224, 33';
    const OK = '20, 199, 138';
    const WARN = '255, 181, 71';
    const BAD = '255, 84, 104';
    const TIERS = ['DATA ENTRY', 'SECTION HEAD', 'ADMINISTRATION', 'SECURITY CHECK', 'INTERVIEW', 'HR APPROVAL'];
    const COUNT = [9, 8, 7, 6, 4, 1];
    const SEC = 3;
    const still = !motionOK();
    const me = { x: 0, y: 0, active: false };
    let w = 0;
    let h = 0;
    let dpr = 1;
    let mask = null;
    let tiers = [];
    let edges = [];
    let cards = [];
    let sparks = [];
    let nextCard = 0;
    let last = performance.now();
    let raf = 0;
    let visible = false;

    const inMask = (x, y, pad) => mask && x > mask.l - pad && x < mask.r + pad && y > mask.t - pad && y < mask.b + pad;
    const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

    function build() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const hr = host.getBoundingClientRect();
      mask = null;
      if (copy) {
        const r = copy.getBoundingClientRect();
        mask = { l: r.left - hr.left, r: r.right - hr.left, t: r.top - hr.top, b: r.bottom - hr.top };
      }
      // tiers from the bottom up; the desks of a tier spread around the middle, narrower as they climb
      const top = h * 0.12;
      const bottom = h * 0.9;
      const mid = w * 0.5;
      tiers = TIERS.map((name, t) => {
        const y = bottom - ((bottom - top) * t) / (TIERS.length - 1);
        const n = w < 576 ? Math.max(1, Math.ceil(COUNT[t] / 2)) : COUNT[t];
        const span = w * (0.98 - t * 0.1);
        const nodes = Array.from({ length: n }, (_, i) => ({
          x: n === 1 ? mid : mid - span / 2 + (span * (i + 0.5)) / n + (Math.random() - 0.5) * 18,
          y: y + (Math.random() - 0.5) * 10,
          t,
          pulse: 0,
          tone: accent,
          wait: 0,
        }));
        return { name, y, nodes, lit: 0 };
      });
      // every desk reports to one or two desks a tier up
      edges = [];
      tiers.forEach((tier, t) => {
        if (t === tiers.length - 1) return;
        const up = tiers[t + 1].nodes;
        tier.nodes.forEach((a) => {
          const near = up.slice().sort((p, q) => Math.abs(p.x - a.x) - Math.abs(q.x - a.x));
          a.up = near.slice(0, Math.min(2, near.length));
          a.up.forEach((b) => edges.push([a, b]));
        });
      });
      cards = [];
      sparks = [];
      for (let i = 0; i < Math.min(14, Math.round(w / 100)); i++) {
        const t = Math.floor(Math.random() * 5);
        const n = tiers[t].nodes[Math.floor(Math.random() * tiers[t].nodes.length)];
        cards.push(card(n, t, Math.random()));
      }
    }

    function card(node, tier, wait) {
      return { at: node, to: null, from: null, k: 0, tier, wait: wait * 1.6 + 0.4, days: 30 - tier * 4 - Math.floor(Math.random() * 5), tone: accent, back: false, flag: 0, gone: 0, scan: 0 };
    }

    function spawn(x) {
      const base = tiers[0].nodes.slice().sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
      if (base) cards.push(card(base, 0, 0.1));
    }

    // a card leaves its desk: up (most), back down a tier (now and then), or aside to the watching list
    function decide(c) {
      const n = c.at;
      n.pulse = 1;
      if (c.tier === SEC && !c.scanned) {
        // security scans first, and decides after
        c.scanned = true;
        c.scan = 1.6;
        c.willFlag = Math.random() < 0.14;
        n.pulse = 0;
        return;
      }
      if (c.willFlag) {
        c.flag = 1;
        n.tone = BAD;
        return;
      }
      if (c.tier === tiers.length - 1) {
        // the permit: a burst, and the card is done
        for (let i = 0; i < 18; i++) {
          const a = Math.random() * Math.PI * 2;
          const v = 30 + Math.random() * 60;
          sparks.push({ x: n.x, y: n.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1 });
        }
        c.gone = 1;
        return;
      }
      if (c.tier > 0 && !c.backed && Math.random() < 0.14) {
        // returned: down to a desk that reports here
        const below = tiers[c.tier - 1].nodes.filter((b) => b.up && b.up.includes(n));
        if (below.length) {
          c.from = n;
          c.to = below[Math.floor(Math.random() * below.length)];
          c.k = 0;
          c.back = true;
          c.tone = WARN;
          n.tone = WARN;
          c.days -= 2;
          return;
        }
      }
      c.from = n;
      c.to = n.up[Math.floor(Math.random() * n.up.length)];
      c.k = 0;
      c.tone = c.tier + 1 === tiers.length - 1 ? LIME : accent;
      n.tone = OK;
      c.days -= 1 + Math.floor(Math.random() * 3);
    }

    function drawCard(x, y, c, a) {
      const s = 1;
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = a;
      // the ID card: a cut-corner rectangle, a head and two lines
      ctx.beginPath();
      ctx.moveTo(-9 * s, -6 * s);
      ctx.lineTo(7 * s, -6 * s);
      ctx.lineTo(9 * s, -4 * s);
      ctx.lineTo(9 * s, 6 * s);
      ctx.lineTo(-7 * s, 6 * s);
      ctx.lineTo(-9 * s, 4 * s);
      ctx.closePath();
      ctx.fillStyle = 'rgba(6, 12, 40, 0.92)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(' + c.tone + ', 0.95)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = 'rgba(' + c.tone + ', 0.95)';
      ctx.beginPath();
      ctx.arc(-4.5, -1.5, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-7, 2.4, 5, 1.2);
      ctx.fillRect(0, -2.6, 6, 1.2);
      ctx.fillRect(0, 0.6, 4, 1.2);
      // the SLA, beside it
      ctx.font = '9px ' + mono;
      ctx.textBaseline = 'middle';
      ctx.fillStyle = c.days < 0 ? 'rgba(' + BAD + ', 0.95)' : 'rgba(255, 255, 255, 0.7)';
      ctx.fillText(c.days < 0 ? '+' + -c.days + 'D' : 'D-' + c.days, 12, 0);
      ctx.restore();
    }

    function frame(now) {
      raf = visible && !still ? requestAnimationFrame(frame) : 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // the tier the pointer is on
      let hot = -1;
      if (me.active) {
        let best = 40;
        tiers.forEach((t, i) => {
          const d = Math.abs(t.y - me.y);
          if (d < best) {
            best = d;
            hot = i;
          }
        });
      }

      // tiers: a dashed rule and the level's name
      ctx.font = '10px ' + mono;
      ctx.textBaseline = 'bottom';
      tiers.forEach((t, i) => {
        t.lit += ((i === hot ? 1 : 0) - t.lit) * 0.12;
        ctx.setLineDash([2, 7]);
        ctx.beginPath();
        ctx.moveTo(0, t.y);
        ctx.lineTo(w, t.y);
        ctx.strokeStyle = 'rgba(' + (i === SEC ? WARN : accent) + ', ' + (0.13 + t.lit * 0.3).toFixed(3) + ')';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.setLineDash([]);
        const label = String(i + 1).padStart(2, '0') + '  ' + t.name;
        const lx = w - 16 - ctx.measureText(label).width;
        if (!inMask(lx, t.y, 10)) {
          ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.28 + t.lit * 0.6).toFixed(3) + ')';
          ctx.fillText(label, lx, t.y - 5);
          if (t.lit > 0.2) {
            const waiting = cards.filter((c) => !c.to && c.tier === i && !c.gone).length;
            ctx.fillStyle = 'rgba(' + accent + ', ' + t.lit.toFixed(3) + ')';
            ctx.fillText(waiting + ' WAITING', lx, t.y + 16);
          }
        }
      });

      // reporting lines
      edges.forEach(([a, b]) => {
        const faint = inMask((a.x + b.x) / 2, (a.y + b.y) / 2, 20);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.bezierCurveTo(a.x, (a.y + b.y) / 2, b.x, (a.y + b.y) / 2, b.x, b.y);
        ctx.strokeStyle = 'rgba(' + accent + ', ' + (faint ? 0.05 : 0.2) + ')';
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      // desks
      tiers.forEach((t, i) =>
        t.nodes.forEach((n) => {
          n.pulse = Math.max(0, n.pulse - dt * 1.3);
          const faint = inMask(n.x, n.y, 16) ? 0.35 : 1;
          const r = i === tiers.length - 1 ? 9 : i === SEC ? 7 : 5;
          if (n.pulse > 0) {
            ctx.beginPath();
            ctx.arc(n.x, n.y, r + (1 - n.pulse) * 22, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(' + n.tone + ', ' + (n.pulse * 0.6 * faint).toFixed(3) + ')';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
          ctx.beginPath();
          if (i === SEC) {
            // security's desks are shields
            ctx.moveTo(n.x, n.y - r);
            ctx.lineTo(n.x + r * 0.85, n.y - r * 0.55);
            ctx.lineTo(n.x + r * 0.7, n.y + r * 0.35);
            ctx.lineTo(n.x, n.y + r);
            ctx.lineTo(n.x - r * 0.7, n.y + r * 0.35);
            ctx.lineTo(n.x - r * 0.85, n.y - r * 0.55);
            ctx.closePath();
          } else {
            for (let k = 0; k < 6; k++) {
              const a = Math.PI / 6 + (k * Math.PI) / 3;
              ctx[k ? 'lineTo' : 'moveTo'](n.x + Math.cos(a) * r, n.y + Math.sin(a) * r);
            }
            ctx.closePath();
          }
          ctx.fillStyle = 'rgba(6, 12, 40, 0.9)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(' + (i === SEC ? WARN : i === tiers.length - 1 ? LIME : accent) + ', ' + ((0.45 + t.lit * 0.4) * faint).toFixed(3) + ')';
          ctx.lineWidth = 1.3;
          ctx.stroke();
        })
      );

      // cards
      if (!still && now > nextCard) {
        nextCard = now + 600 + Math.random() * 800;
        if (cards.length < Math.min(22, Math.round(w / 65))) spawn(Math.random() * w);
      }
      cards.forEach((c) => {
        let x;
        let y;
        if (c.flag) {
          // aside to the watching list: it drifts off the tier, red, and fades
          c.flag += dt * 0.5;
          x = c.at.x + (c.flag - 1) * 60;
          y = c.at.y - (c.flag - 1) * 26;
          c.tone = BAD;
          const a = Math.max(0, 2.2 - c.flag);
          if (!inMask(x, y, 12)) {
            drawCard(x, y, c, Math.min(1, a));
            ctx.font = '9px ' + mono;
            ctx.fillStyle = 'rgba(' + BAD + ', ' + Math.min(0.9, a).toFixed(3) + ')';
            ctx.fillText('WATCHING LIST', x + 12, y + 12);
          }
          if (c.flag > 2.2) c.gone = 2;
          return;
        }
        if (c.gone) {
          c.gone += dt;
          const a = Math.max(0, 1.6 - c.gone);
          if (!inMask(c.at.x, c.at.y, 12) && a > 0) {
            ctx.font = '10px ' + mono;
            ctx.fillStyle = 'rgba(' + LIME + ', ' + a.toFixed(3) + ')';
            ctx.fillText('PERMIT ISSUED', c.at.x + 14, c.at.y - 8 - (c.gone - 1) * 12);
          }
          return;
        }
        if (c.to) {
          c.k += dt * (c.back ? 0.75 : 0.55);
          const e = ease(Math.min(1, c.k));
          const a = c.from;
          const b = c.to;
          const my = (a.y + b.y) / 2;
          // along the same curve as the line
          const u = 1 - e;
          x = u * u * u * a.x + 3 * u * u * e * a.x + 3 * u * e * e * b.x + e * e * e * b.x;
          y = u * u * u * a.y + 3 * u * u * e * my + 3 * u * e * e * my + e * e * e * b.y;
          if (c.k >= 1) {
            c.at = b;
            c.tier = b.t;
            c.to = null;
            c.wait = 0.8 + Math.random() * 1.4 + (c.tier === SEC ? 1 : 0);
            c.tone = c.back ? WARN : accent;
            b.pulse = 0.7;
            b.tone = c.back ? WARN : accent;
            if (c.back) c.backed = true;
            c.back = false;
          }
        } else {
          x = c.at.x;
          y = c.at.y - 13;
          c.wait -= dt;
          if (c.scan > 0) {
            // security's scan: a ring that sweeps round the card
            c.scan -= dt;
            ctx.beginPath();
            ctx.arc(c.at.x, c.at.y, 16, now / 160, now / 160 + Math.PI * 0.9);
            ctx.strokeStyle = 'rgba(' + WARN + ', 0.8)';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
          if (c.wait <= 0 && c.scan <= 0 && !still) decide(c);
        }
        if (!inMask(x, y, 14)) drawCard(x, y, c, 1);
      });
      cards = cards.filter((c) => !(c.gone > 1.6));

      // the permit bursts
      sparks.forEach((s) => {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 30 * dt;
        s.life -= dt * 0.9;
        if (s.life > 0 && !inMask(s.x, s.y, 4)) {
          ctx.fillStyle = 'rgba(' + LIME + ', ' + s.life.toFixed(3) + ')';
          ctx.fillRect(s.x - 1, s.y - 1, 2, 2);
        }
      });
      sparks = sparks.filter((s) => s.life > 0);
    }

    const start = () => {
      last = performance.now();
      if (!raf) raf = requestAnimationFrame(frame);
    };

    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      me.x = e.clientX - r.left;
      me.y = e.clientY - r.top;
      me.active = !e.target.closest('a, button, [data-pf-zoom], .pf-hero-copy');
    });
    host.addEventListener('pointerleave', () => (me.active = false));
    host.addEventListener('pointerdown', (e) => {
      if (still || e.target.closest('a, button, [data-pf-zoom], .pf-hero-copy')) return;
      const r = host.getBoundingClientRect();
      spawn(e.clientX - r.left);
    });

    build();
    if (still) frame(performance.now());
    let resizeRaf = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        build();
        if (still) frame(performance.now());
      });
    }).observe(host);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    }).observe(host);
  }

  // -------------------------
  // Live Gantt (data-pf-field="gantt", Projects): rows of work on a timeline that rolls left past today's line.
  // Each bar is a task with its owner and its progress; what crosses today fills up and is ticked done, new work
  // lands on the right with an elbow line from the task it depends on, and milestones go by as diamonds. The
  // pointer lifts the bar under it and names it; a click schedules a task on that row
  // -------------------------
  function initGantt(canvas) {
    const ctx = canvas.getContext('2d');
    const host = canvas.parentElement;
    const copy = $('.pf-hero-copy', host);
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    const COLORS = ['155, 108, 255', '47, 123, 255', '47, 212, 196', '255, 179, 71', '244, 114, 182'];
    const OK = '20, 199, 138';
    const NAMES = ['Discovery', 'User flows', 'Wireframes', 'Design system', 'Hi-fi UI', 'Prototype', 'Usability test', 'QA & polish', 'Handoff', 'Ticket #SD-1482', 'Ticket #SD-1479', 'Timesheets', 'Reports', 'Release'];
    const WHO = ['AB', 'UA', 'BA', 'MA', 'LV', 'SK', 'NA', 'RM'];
    const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
    const still = !motionOK();
    const me = { x: 0, y: 0, active: false };
    let w = 0;
    let h = 0;
    let dpr = 1;
    let mask = null;
    let rowH = 34;
    let dayW = 90;
    let rows = 0;
    let top = 0;
    let today = 0;
    let shift = 0; // how far the timeline has rolled, in px
    let bars = [];
    let miles = [];
    let last = performance.now();
    let raf = 0;
    let visible = false;
    let ids = 0;

    const inMask = (x, y, pad) => mask && x > mask.l - pad && x < mask.r + pad && y > mask.t - pad && y < mask.b + pad;
    const rowY = (r) => top + r * rowH;

    function addBar(row, x, len, after) {
      const b = {
        id: ids++, row, x, len, grow: still ? 1 : 0,
        rgb: COLORS[Math.floor(Math.random() * COLORS.length)],
        name: NAMES[Math.floor(Math.random() * NAMES.length)],
        who: WHO[Math.floor(Math.random() * WHO.length)],
        after, lift: 0,
      };
      bars.push(b);
      return b;
    }

    function build() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const hr = host.getBoundingClientRect();
      mask = null;
      if (copy) {
        const r = copy.getBoundingClientRect();
        mask = { l: r.left - hr.left, r: r.right - hr.left, t: r.top - hr.top, b: r.bottom - hr.top };
      }
      rowH = w < 576 ? 30 : 36;
      dayW = w < 576 ? 64 : 92;
      top = 64;
      rows = Math.max(4, Math.floor((h - top - 20) / rowH));
      today = w * (w > 992 ? 0.47 : 0.4);
      shift = 0;
      bars = [];
      miles = [];
      // fill the timeline: each row a chain of tasks, some linked to the row above
      for (let r = 0; r < rows; r++) {
        let x = -Math.random() * dayW * 2;
        let prev = null;
        while (x < w + dayW) {
          const len = dayW * (0.8 + Math.random() * 2.4);
          const b = addBar(r, x, len, prev && Math.random() < 0.6 ? prev : null);
          b.grow = 1;
          prev = b;
          x += len + dayW * (0.3 + Math.random() * 1.2);
        }
      }
      for (let i = 0; i < 4; i++) miles.push({ x: Math.random() * w, row: Math.floor(Math.random() * rows), label: ['SIGN-OFF', 'HANDOFF', 'RELEASE', 'REVIEW'][i] });
    }

    // a cut-corner bar, like the product's
    function barPath(x, y, bw, bh) {
      const c = Math.min(5, bw / 2);
      ctx.beginPath();
      ctx.moveTo(x + c, y);
      ctx.lineTo(x + bw - c, y);
      ctx.lineTo(x + bw, y + c);
      ctx.lineTo(x + bw, y + bh - c);
      ctx.lineTo(x + bw - c, y + bh);
      ctx.lineTo(x + c, y + bh);
      ctx.lineTo(x, y + bh - c);
      ctx.lineTo(x, y + c);
      ctx.closePath();
    }

    function frame(now) {
      raf = visible && !still ? requestAnimationFrame(frame) : 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const speed = still ? 0 : 14; // px a second
      const dx = speed * dt;
      shift += dx;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // day columns and their labels, rolling with the work
      const off = shift % dayW;
      const first = Math.floor(shift / dayW);
      ctx.font = '10px ' + mono;
      ctx.textBaseline = 'middle';
      for (let i = -1; i * dayW - off < w + dayW; i++) {
        const x = i * dayW - off;
        const d = first + i;
        const weekend = ((d % 7) + 7) % 7 >= 5;
        if (weekend) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.018)';
          ctx.fillRect(x, top - 14, dayW, rows * rowH + 14);
        }
        ctx.beginPath();
        ctx.moveTo(x, top - 14);
        ctx.lineTo(x, top + rows * rowH);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
        ctx.lineWidth = 1;
        ctx.stroke();
        if (!inMask(x + 8, top - 26, 6)) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
          ctx.fillText(DAYS[((d % 7) + 7) % 7] + ' ' + String(((d % 30) + 30) % 30 + 1).padStart(2, '0'), x + 8, top - 26);
        }
      }

      // the row under the pointer
      let hot = null;
      const hotRow = me.active ? Math.floor((me.y - top) / rowH) : -1;
      if (hotRow >= 0 && hotRow < rows) {
        ctx.fillStyle = 'rgba(155, 108, 255, 0.05)';
        ctx.fillRect(0, rowY(hotRow), w, rowH);
      }

      // bars roll left; past the left edge they go, new ones come in on the right
      bars.forEach((b) => {
        b.x -= dx;
        b.grow = Math.min(1, b.grow + dt * 1.4);
      });
      bars = bars.filter((b) => b.x + b.len > -40);
      for (let r = 0; r < rows; r++) {
        const inRow = bars.filter((b) => b.row === r);
        const end = inRow.reduce((m, b) => Math.max(m, b.x + b.len), -Infinity);
        if (end < w + dayW * 0.2) {
          const prev = inRow.find((b) => b.x + b.len === end);
          // the new task may depend on one in the row above
          const above = bars.filter((b) => b.row === r - 1 && b.x + b.len < w + dayW && b.x + b.len > w - dayW * 2);
          const dep = above.length && Math.random() < 0.5 ? above[above.length - 1] : prev && Math.random() < 0.5 ? prev : null;
          const start = Math.max(end + dayW * (0.3 + Math.random() * 0.9), dep ? dep.x + dep.len + 12 : 0);
          addBar(r, start, dayW * (0.8 + Math.random() * 2.4), dep);
        }
      }
      miles.forEach((m) => {
        m.x -= dx;
        if (m.x < -20) {
          m.x = w + Math.random() * dayW * 4;
          m.row = Math.floor(Math.random() * rows);
        }
      });

      // dependencies: an elbow from the end of one to the start of the next
      bars.forEach((b) => {
        if (!b.after || !bars.includes(b.after)) return;
        const a = b.after;
        const x1 = a.x + a.len;
        const y1 = rowY(a.row) + rowH / 2;
        const x2 = b.x;
        const y2 = rowY(b.row) + rowH / 2;
        if (inMask(x1, y1, 30) || inMask(x2, y2, 30)) return;
        const mx = Math.max(x1 + 8, Math.min(x2 - 8, x1 + 10));
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(mx, y1);
        ctx.lineTo(mx, y2);
        ctx.lineTo(x2 - 3, y2);
        ctx.strokeStyle = 'rgba(255, 255, 255, ' + (0.16 * b.grow).toFixed(3) + ')';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x2 - 5, y2 - 3);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x2 - 5, y2 + 3);
        ctx.stroke();
      });

      bars.forEach((b) => {
        const y = rowY(b.row) + 6;
        const bh = rowH - 12;
        const bw = b.len * b.grow;
        const under = me.active && b.row === hotRow && me.x > b.x && me.x < b.x + bw;
        if (under) hot = b;
        b.lift += ((under ? 1 : 0) - b.lift) * 0.2;
        if (b.x > w || b.x + bw < 0) return;
        // anything that touches the copy stays a faint outline, without its label
        const faint = mask && b.x < mask.r + 24 && b.x + bw > mask.l - 24 && y + bh > mask.t - 10 && y < mask.b + 10 ? 0.22 : 1;
        // progress: everything left of today is done, the bar on it is part done
        const p = Math.max(0, Math.min(1, (today - b.x) / b.len));
        const done = p >= 1;
        const rgb = done ? OK : b.rgb;
        const ly = y - b.lift * 3;
        barPath(b.x, ly, bw, bh);
        ctx.fillStyle = 'rgba(' + rgb + ', ' + ((0.1 + b.lift * 0.12) * faint).toFixed(3) + ')';
        ctx.fill();
        ctx.strokeStyle = 'rgba(' + rgb + ', ' + ((0.38 + b.lift * 0.5) * faint).toFixed(3) + ')';
        ctx.lineWidth = 1;
        ctx.stroke();
        if (p > 0 && !done) {
          ctx.save();
          barPath(b.x, ly, bw, bh);
          ctx.clip();
          ctx.fillStyle = 'rgba(' + rgb + ', ' + (0.35 * faint).toFixed(3) + ')';
          ctx.fillRect(b.x, ly, b.len * p, bh);
          ctx.restore();
        }
        if (bw > 70 && faint === 1) {
          // the owner and the task, and its progress or a tick
          ctx.beginPath();
          ctx.arc(b.x + 13, ly + bh / 2, 7, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(' + rgb + ', 0.85)';
          ctx.fill();
          ctx.font = '7px ' + mono;
          ctx.fillStyle = '#0a0b1c';
          ctx.textAlign = 'center';
          ctx.fillText(b.who, b.x + 13, ly + bh / 2 + 0.5);
          ctx.textAlign = 'left';
          ctx.font = '10px ' + mono;
          ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.6 + b.lift * 0.4).toFixed(3) + ')';
          const label = done ? '✓ ' + b.name : b.name + (p > 0 ? ' ' + Math.round(p * 100) + '%' : '');
          const max = bw - 32;
          let s = label;
          while (s.length > 3 && ctx.measureText(s).width > max) s = s.slice(0, -2);
          if (s !== label) s = s.slice(0, -1) + '…';
          ctx.fillText(s, b.x + 25, ly + bh / 2 + 0.5);
        }
      });

      // milestones
      miles.forEach((m) => {
        const y = rowY(m.row) + rowH / 2;
        if (inMask(m.x, y, 40)) return;
        ctx.save();
        ctx.translate(m.x, y);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = m.x < today ? 'rgba(' + OK + ', 0.9)' : 'rgba(255, 214, 10, 0.9)';
        ctx.fillRect(-5, -5, 10, 10);
        ctx.restore();
        ctx.font = '9px ' + mono;
        ctx.fillStyle = 'rgba(255, 214, 10, 0.6)';
        ctx.fillText(m.label, m.x + 10, y - 10);
      });

      // today
      if (!inMask(today, top, 0) || !inMask(today, top + rows * rowH, 0)) {
        ctx.beginPath();
        ctx.moveTo(today, top - 14);
        ctx.lineTo(today, top + rows * rowH);
        ctx.strokeStyle = 'rgba(155, 108, 255, 0.55)';
        ctx.setLineDash([3, 4]);
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.setLineDash([]);
        if (!inMask(today, top - 26, 20)) {
          ctx.fillStyle = 'rgba(155, 108, 255, 0.95)';
          ctx.fillRect(today - 26, top - 34, 52, 16);
          ctx.fillStyle = '#0a0b1c';
          ctx.font = '9px ' + mono;
          ctx.textAlign = 'center';
          ctx.fillText('TODAY', today, top - 26);
          ctx.textAlign = 'left';
        }
      }

      // the bar under the pointer, named
      if (hot) {
        const tx = Math.min(w - 170, me.x + 14);
        const ty = rowY(hot.row) - 30;
        const p = Math.max(0, Math.min(1, (today - hot.x) / hot.len));
        ctx.fillStyle = 'rgba(8, 10, 30, 0.92)';
        ctx.fillRect(tx, ty, 156, 24);
        ctx.strokeStyle = 'rgba(' + hot.rgb + ', 0.7)';
        ctx.strokeRect(tx + 0.5, ty + 0.5, 155, 23);
        ctx.font = '10px ' + mono;
        ctx.fillStyle = '#fff';
        ctx.fillText(hot.name + ' · ' + hot.who + ' · ' + Math.round(p * 100) + '%', tx + 8, ty + 12);
      }
    }

    const start = () => {
      last = performance.now();
      if (!raf) raf = requestAnimationFrame(frame);
    };

    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      me.x = e.clientX - r.left;
      me.y = e.clientY - r.top;
      me.active = !e.target.closest('a, button, [data-pf-zoom], .pf-hero-copy');
    });
    host.addEventListener('pointerleave', () => (me.active = false));
    host.addEventListener('pointerdown', (e) => {
      if (still || e.target.closest('a, button, [data-pf-zoom], .pf-hero-copy')) return;
      const r = host.getBoundingClientRect();
      const row = Math.floor((e.clientY - r.top - top) / rowH);
      if (row < 0 || row >= rows) return;
      const x = e.clientX - r.left;
      // the new task starts where you clicked; anything there makes way
      bars.forEach((b) => {
        if (b.row === row && b.x + b.len > x && b.x < x + dayW * 1.5) b.x += dayW * 1.6;
      });
      addBar(row, x, dayW * 1.4, null);
    });

    build();
    if (still) frame(performance.now());
    let resizeRaf = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        build();
        if (still) frame(performance.now());
      });
    }).observe(host);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    }).observe(host);
  }

  // -------------------------
  // Shield (data-pf-field="shield", Security Risk): a ring of hexagon cells round the screens. Threats fly in from
  // every edge, tagged with their kind and coloured by level; most are stopped on the shield (the cell flares),
  // the odd one gets through and becomes a finding inside, a team is sent to it and it closes with its time. The
  // pointer scans the cells it passes; a click sends a team to the nearest open finding
  // -------------------------
  function initShield(canvas) {
    const ctx = canvas.getContext('2d');
    const host = canvas.parentElement;
    const copy = $('.pf-hero-copy', host);
    const core = $('[data-pf-stack]', host);
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    const SHIELD = '255, 210, 63';
    const OK = '20, 199, 138';
    // [level, rgb, share]
    const LEVEL = [
      ['CRITICAL', '255, 84, 104', 0.18],
      ['HIGH', '255, 157, 28', 0.3],
      ['MEDIUM', '255, 214, 10', 0.3],
      ['LOW', '111, 160, 255', 0.22],
    ];
    const KIND = ['PHISHING', 'DDOS', 'SQLI', 'MALWARE', 'BRUTE FORCE', 'RANSOMWARE', 'XSS', 'C2 BEACON', 'PORT SCAN'];
    const TEAM = ['SOC', 'NETWORK', 'APPSEC', 'CLOUD', 'IAM'];
    const still = !motionOK();
    const me = { x: 0, y: 0, active: false };
    let w = 0;
    let h = 0;
    let dpr = 1;
    let mask = null;
    let cx = 0;
    let cy = 0;
    let rx = 300;
    let ry = 200;
    let cells = [];
    let threats = [];
    let findings = [];
    let teams = [];
    let nextThreat = 0;
    let seq = 1043;
    let last = performance.now();
    let raf = 0;
    let visible = false;

    const inMask = (x, y, pad) => mask && x > mask.l - pad && x < mask.r + pad && y > mask.t - pad && y < mask.b + pad;
    const pickLevel = () => {
      let r = Math.random();
      for (const l of LEVEL) if ((r -= l[2]) <= 0) return l;
      return LEVEL[0];
    };
    // the point on the shield's ellipse at angle a
    const onShield = (a) => [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];

    function build() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const hr = host.getBoundingClientRect();
      mask = null;
      if (copy) {
        const r = copy.getBoundingClientRect();
        mask = { l: r.left - hr.left, r: r.right - hr.left, t: r.top - hr.top, b: r.bottom - hr.top };
      }
      if (core && core.offsetWidth) {
        const r = core.getBoundingClientRect();
        cx = r.left - hr.left + r.width / 2;
        cy = r.top - hr.top + r.height / 2;
        rx = r.width * 0.68;
        ry = r.height * 0.78;
      } else {
        cx = w * 0.5;
        cy = h * 0.6;
        rx = w * 0.42;
        ry = h * 0.3;
      }
      // cells along the ellipse, two rows deep, sized to the ring
      cells = [];
      const R = w < 576 ? 9 : 13;
      [0, 1].forEach((row) => {
        const k = 1 + row * 0.07;
        const n = Math.round((Math.PI * (rx + ry) * k) / (R * 1.75));
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + (row ? Math.PI / n : 0);
          cells.push({ a, x: cx + Math.cos(a) * rx * k, y: cy + Math.sin(a) * ry * k, r: R, glow: 0, rgb: SHIELD, scan: 0 });
        }
      });
      threats = [];
      findings = [];
      teams = [];
    }

    function launch(now) {
      const L = pickLevel();
      // from a point on an edge, aimed at a point on the shield
      const side = Math.floor(Math.random() * 4);
      const x = side === 0 ? -20 : side === 1 ? w + 20 : Math.random() * w;
      const y = side === 2 ? -20 : side === 3 ? h + 20 : Math.random() * h;
      const a = Math.atan2(y - cy, x - cx) + (Math.random() - 0.5) * 0.5;
      const [tx, ty] = onShield(a);
      const through = Math.random() < (L[0] === 'CRITICAL' ? 0.22 : 0.12);
      threats.push({ x, y, sx: x, sy: y, tx, ty, a, k: 0, v: 0.22 + Math.random() * 0.18, L, kind: KIND[Math.floor(Math.random() * KIND.length)], through, t0: now });
    }

    function hit(t, now) {
      // the nearest cell flares
      let best = null;
      let d = Infinity;
      cells.forEach((c) => {
        const dd = Math.hypot(c.x - t.tx, c.y - t.ty);
        if (dd < d) {
          d = dd;
          best = c;
        }
      });
      if (best) {
        best.glow = 1;
        best.rgb = t.through ? t.L[1] : SHIELD;
      }
      if (t.through) {
        // inside: a finding where it landed, pulled a little toward the centre
        const fx = t.tx + (cx - t.tx) * (0.18 + Math.random() * 0.2);
        const fy = t.ty + (cy - t.ty) * (0.18 + Math.random() * 0.2);
        findings.push({ x: fx, y: fy, L: t.L, id: 'F-' + seq++, born: now, team: null, done: 0 });
      }
    }

    function dispatch(f, now) {
      if (!f || f.team) return;
      // a team comes in from the closest edge of the shield
      const a = Math.atan2(f.y - cy, f.x - cx);
      const [sx, sy] = onShield(a + Math.PI * 0.15);
      f.team = { x: sx, y: sy, sx, sy, k: 0, name: TEAM[Math.floor(Math.random() * TEAM.length)], t0: now };
    }

    function frame(now) {
      raf = visible && !still ? requestAnimationFrame(frame) : 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      if (!still && now > nextThreat) {
        nextThreat = now + 350 + Math.random() * 650;
        if (threats.length < 16) launch(now);
      }

      // the shield
      cells.forEach((c) => {
        c.glow = Math.max(0, c.glow - dt * 0.9);
        const near = me.active ? Math.max(0, 1 - Math.hypot(c.x - me.x, c.y - me.y) / 120) : 0;
        c.scan += (near - c.scan) * 0.2;
        if (inMask(c.x, c.y, 10)) return;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = Math.PI / 6 + (i * Math.PI) / 3;
          ctx[i ? 'lineTo' : 'moveTo'](c.x + Math.cos(a) * c.r * 0.86, c.y + Math.sin(a) * c.r * 0.86);
        }
        ctx.closePath();
        const g = Math.max(c.glow, c.scan * 0.7);
        if (g > 0.02) {
          ctx.fillStyle = 'rgba(' + (c.glow > c.scan ? c.rgb : SHIELD) + ', ' + (g * 0.35).toFixed(3) + ')';
          ctx.fill();
        }
        ctx.strokeStyle = 'rgba(' + (c.glow > 0.05 ? c.rgb : SHIELD) + ', ' + (0.12 + g * 0.7).toFixed(3) + ')';
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      // threats on their way in
      ctx.font = '9px ' + mono;
      ctx.textBaseline = 'middle';
      threats.forEach((t) => {
        t.k = Math.min(1, t.k + dt * t.v);
        const e = t.k;
        // a slight curve in
        const mx = (t.sx + t.tx) / 2 + Math.sin(t.a * 3) * 40;
        const my = (t.sy + t.ty) / 2 + Math.cos(t.a * 3) * 40;
        const u = 1 - e;
        t.x = u * u * t.sx + 2 * u * e * mx + e * e * t.tx;
        t.y = u * u * t.sy + 2 * u * e * my + e * e * t.ty;
        const back = Math.max(0, e - 0.08); // the tail
        const ub = 1 - back;
        const qx = ub * ub * t.sx + 2 * ub * back * mx + back * back * t.tx;
        const qy = ub * ub * t.sy + 2 * ub * back * my + back * back * t.ty;
        if (inMask(t.x, t.y, 8)) return;
        const grad = ctx.createLinearGradient(qx, qy, t.x, t.y);
        grad.addColorStop(0, 'rgba(' + t.L[1] + ', 0)');
        grad.addColorStop(1, 'rgba(' + t.L[1] + ', 0.8)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(qx, qy);
        ctx.lineTo(t.x, t.y);
        ctx.stroke();
        ctx.fillStyle = 'rgba(' + t.L[1] + ', 1)';
        ctx.beginPath();
        ctx.arc(t.x, t.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
        if (e < 0.75) {
          ctx.fillStyle = 'rgba(' + t.L[1] + ', ' + (0.75 - e * 0.6).toFixed(3) + ')';
          ctx.fillText(t.kind, t.x + 7, t.y - 7);
        }
      });
      threats.forEach((t) => t.k >= 1 && hit(t, now));
      threats = threats.filter((t) => t.k < 1);

      // findings inside, and the teams sent to them
      findings.forEach((f) => {
        if (!f.team && now - f.born > 1600 && !still) dispatch(f, now);
        if (f.team && f.team.k < 1) {
          f.team.k = Math.min(1, f.team.k + dt * 0.5);
          const e = f.team.k;
          f.team.x = f.team.sx + (f.x - f.team.sx) * e;
          f.team.y = f.team.sy + (f.y - f.team.sy) * e;
          if (e >= 1) f.done = 0.001;
        }
        if (f.done) f.done += dt * 0.45;
        const a = f.done ? Math.max(0, 1 - Math.max(0, f.done - 0.6)) : 1;
        if (inMask(f.x, f.y, 14) || a <= 0) return;
        const rgb = f.done ? OK : f.L[1];
        const pulse = 1 + Math.sin(now / 220) * 0.15;
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(Math.PI / 4);
        ctx.strokeStyle = 'rgba(' + rgb + ', ' + a.toFixed(3) + ')';
        ctx.lineWidth = 1.5;
        const s = f.done ? 5 : 5 * pulse;
        ctx.strokeRect(-s, -s, s * 2, s * 2);
        ctx.fillStyle = 'rgba(' + rgb + ', ' + (a * 0.3).toFixed(3) + ')';
        ctx.fillRect(-s, -s, s * 2, s * 2);
        ctx.restore();
        ctx.fillStyle = 'rgba(' + rgb + ', ' + (a * 0.9).toFixed(3) + ')';
        ctx.fillText(f.done ? f.id + ' CLOSED · ' + ((now - f.born) / 2400).toFixed(1) + 'D' : f.id + ' · ' + f.L[0], f.x + 11, f.y - 9);
        if (f.team && !f.done) {
          // the team: a green dot with a line back to where it came in
          ctx.beginPath();
          ctx.moveTo(f.team.sx, f.team.sy);
          ctx.lineTo(f.team.x, f.team.y);
          ctx.strokeStyle = 'rgba(' + OK + ', 0.35)';
          ctx.setLineDash([3, 4]);
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = 'rgba(' + OK + ', 1)';
          ctx.beginPath();
          ctx.arc(f.team.x, f.team.y, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillText(f.team.name, f.team.x + 6, f.team.y + 9);
        }
      });
      findings = findings.filter((f) => !(f.done > 1.6));
    }

    const start = () => {
      last = performance.now();
      if (!raf) raf = requestAnimationFrame(frame);
    };

    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      me.x = e.clientX - r.left;
      me.y = e.clientY - r.top;
      me.active = !e.target.closest('a, button, [data-pf-zoom], .pf-hero-copy');
    });
    host.addEventListener('pointerleave', () => (me.active = false));
    host.addEventListener('pointerdown', (e) => {
      if (still || e.target.closest('a, button, [data-pf-zoom], .pf-hero-copy')) return;
      const r = host.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const open = findings.filter((f) => !f.team).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
      if (open.length) dispatch(open[0], performance.now());
      else {
        // nothing open: a threat comes in where you clicked, and is stopped
        launch(performance.now());
        const t = threats[threats.length - 1];
        t.sx = x;
        t.sy = y;
        t.k = 0.3;
      }
    });

    build();
    if (still) frame(performance.now());
    let resizeRaf = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        build();
        if (still) frame(performance.now());
      });
    }).observe(host);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    }).observe(host);
  }

  // -------------------------
  // Footfall floor (data-pf-field="heat", visitor monitoring): the site's floor in isometric tiles, a few buildings
  // standing on it and one restricted block, hatched red. People come in through the gates and walk the floor; every
  // tile they cross warms up, blue to amber to red, so the floor becomes a heatmap. Cars roll along the road.
  // When someone gets too close to the restricted block it raises the alarm. The pointer lights the tile it's on
  // and counts who is near; a click raises an alert there
  // -------------------------
  function initHeat(canvas) {
    const ctx = canvas.getContext('2d');
    const host = canvas.parentElement;
    const copy = $('.pf-hero-copy', host);
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    const AMBER = '255, 176, 32';
    const SKY = '56, 182, 255';
    const RED = '255, 59, 78';
    const RAMP = [[56, 182, 255], [255, 214, 10], [255, 140, 40], [255, 59, 78]];
    const still = !motionOK();
    const me = { x: 0, y: 0, active: false };
    let w = 0;
    let h = 0;
    let dpr = 1;
    let mask = null;
    let tw = 40;
    let th = 20;
    let N = 24;
    let ox = 0;
    let oy = 0;
    let heat = [];
    let blocks = [];
    let gates = [];
    let spots = [];
    let people = [];
    let cars = [];
    let alarms = [];
    let nextIn = 0;
    let last = performance.now();
    let raf = 0;
    let visible = false;

    const inMask = (x, y, pad) => mask && x > mask.l - pad && x < mask.r + pad && y > mask.t - pad && y < mask.b + pad;
    const iso = (i, j) => [ox + ((i - j) * tw) / 2, oy + ((i + j) * th) / 2];
    const ramp = (v) => {
      const t = Math.min(0.999, v) * (RAMP.length - 1);
      const a = Math.floor(t);
      const f = t - a;
      return RAMP[a].map((c, k) => Math.round(c + (RAMP[a + 1][k] - c) * f)).join(', ');
    };
    const free = (i, j) => i >= 0 && j >= 0 && i < N && j < N && !blocks.some((b) => i >= b.i && i < b.i + b.n && j >= b.j && j < b.j + b.m);

    function build() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const hr = host.getBoundingClientRect();
      mask = null;
      if (copy) {
        const r = copy.getBoundingClientRect();
        mask = { l: r.left - hr.left, r: r.right - hr.left, t: r.top - hr.top, b: r.bottom - hr.top };
      }
      // a floor wide enough to run under the whole hero
      tw = Math.max(30, Math.min(48, w / 30));
      th = tw / 2;
      N = Math.ceil((w + h * 2) / tw) + 2;
      N = Math.min(N, 64);
      ox = w * (w > 992 ? 0.45 : 0.5);
      oy = h * 0.5 - (N * th) / 2;
      heat = Array.from({ length: N }, () => new Float32Array(N));
      // buildings and the restricted block, placed around the middle of the floor
      const c = Math.floor(N / 2);
      // in the open bands: above the screens, below them and between them and the copy
      blocks = [
        { i: c - 15, j: c - 13, n: 3, m: 3, hgt: 3.2 },
        { i: c - 9, j: c - 17, n: 3, m: 3, hgt: 2, restricted: true },
        { i: c - 18, j: c - 9, n: 2, m: 3, hgt: 1.2 },
        { i: c + 13, j: c + 15, n: 3, m: 2, hgt: 1.6 },
        { i: c + 17, j: c + 11, n: 2, m: 2, hgt: 0.9 },
        { i: c - 2, j: c + 6, n: 3, m: 2, hgt: 1.2 },
      ].filter((b) => b.i > 0 && b.j > 0 && b.i + b.n < N && b.j + b.m < N);
      gates = [[c - 19, c - 4], [c - 3, c - 20], [c + 11, c + 19]].filter(([i, j]) => i > 0 && j > 0 && i < N && j < N).map(([i, j], k) => ({ i, j, name: 'GATE ' + (k + 1) }));
      spots = blocks.map((b) => [b.i + Math.floor(b.n / 2), b.j + b.m]);
      people = [];
      cars = [];
      alarms = [];
      // the floor starts warm where people gather
      for (let i = 0; i < 260; i++) {
        const s = spots[i % spots.length] || [c, c];
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * 5;
        const ii = Math.round(s[0] + Math.cos(a) * r);
        const jj = Math.round(s[1] + Math.sin(a) * r);
        if (free(ii, jj)) heat[ii][jj] = Math.min(1, heat[ii][jj] + 0.18 + Math.random() * 0.2);
      }
      for (let i = 0; i < 14; i++) spawn(true);
    }

    function spawn(inside) {
      const g = gates[Math.floor(Math.random() * gates.length)];
      const goal = spots[Math.floor(Math.random() * spots.length)] || [N / 2, N / 2];
      const p = { i: g.i, j: g.j, ti: g.i, tj: g.j, k: 1, steps: 14 + Math.floor(Math.random() * 22), vip: Math.random() < 0.08, goal };
      if (inside) {
        const ii = goal[0] + Math.floor((Math.random() - 0.5) * 6);
        const jj = goal[1] + Math.floor((Math.random() - 0.5) * 6);
        if (free(ii, jj)) {
          p.i = p.ti = ii;
          p.j = p.tj = jj;
        }
      }
      people.push(p);
    }

    // a step to a neighbouring free tile, drawn toward the middle and now and then toward the restricted block
    function next(p) {
      const r = blocks.find((b) => b.restricted);
      const pull = r && Math.random() < 0.05 ? [r.i + 1, r.j + r.m] : p.goal;
      const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]]
        .map(([a, b]) => [p.i + a, p.j + b])
        .filter(([a, b]) => free(a, b));
      if (!opts.length) return;
      opts.sort((A, B) => Math.hypot(A[0] - pull[0], A[1] - pull[1]) - Math.hypot(B[0] - pull[0], B[1] - pull[1]));
      const pickIt = Math.random() < 0.55 ? opts[0] : opts[Math.floor(Math.random() * opts.length)];
      p.ti = pickIt[0];
      p.tj = pickIt[1];
      p.k = 0;
    }

    function alarm(x, y, label) {
      if (alarms.some((a) => a.t < 2.4 && Math.hypot(a.x - x, a.y - y) < 60)) return;
      alarms.push({ x, y, t: 0, label });
      if (alarms.length > 4) alarms.shift();
    }

    function box(b, now) {
      const [x0, y0] = iso(b.i, b.j);
      const [x1, y1] = iso(b.i + b.n, b.j);
      const [x2, y2] = iso(b.i + b.n, b.j + b.m);
      const [x3, y3] = iso(b.i, b.j + b.m);
      const H = b.hgt * th * 2;
      const faint = inMask((x0 + x2) / 2, (y0 + y2) / 2 - H / 2, 30) ? 0.25 : 1;
      const rgb = b.restricted ? RED : SKY;
      const hot = b.restricted && b.alert > 0 ? 0.5 + Math.sin(now / 140) * 0.5 : 0;
      // two walls and the roof
      ctx.beginPath();
      ctx.moveTo(x3, y3);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x2, y2 - H);
      ctx.lineTo(x3, y3 - H);
      ctx.closePath();
      ctx.fillStyle = 'rgba(' + rgb + ', ' + ((0.08 + hot * 0.15) * faint).toFixed(3) + ')';
      ctx.fill();
      ctx.strokeStyle = 'rgba(' + rgb + ', ' + ((0.4 + hot * 0.5) * faint).toFixed(3) + ')';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x2, y2 - H);
      ctx.lineTo(x1, y1 - H);
      ctx.closePath();
      ctx.fillStyle = 'rgba(' + rgb + ', ' + ((0.13 + hot * 0.15) * faint).toFixed(3) + ')';
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x0, y0 - H);
      ctx.lineTo(x1, y1 - H);
      ctx.lineTo(x2, y2 - H);
      ctx.lineTo(x3, y3 - H);
      ctx.closePath();
      ctx.fillStyle = 'rgba(' + rgb + ', ' + ((0.18 + hot * 0.2) * faint).toFixed(3) + ')';
      ctx.fill();
      ctx.stroke();
      // windows: a few lit rows on the tall ones
      if (!b.restricted && b.hgt > 1.5 && faint === 1) {
        for (let f = 1; f < b.hgt * 2; f++) {
          const y = (k) => k - (H * f) / (b.hgt * 2);
          ctx.beginPath();
          ctx.moveTo(x3, y(y3));
          ctx.lineTo(x2, y(y2));
          ctx.lineTo(x1, y(y1));
          ctx.strokeStyle = 'rgba(' + SKY + ', 0.16)';
          ctx.stroke();
        }
      }
      if (b.restricted && faint === 1) {
        ctx.font = '9px ' + mono;
        ctx.fillStyle = 'rgba(' + RED + ', ' + (0.7 + hot * 0.3).toFixed(3) + ')';
        ctx.fillText('RESTRICTED', x0 - 30, y0 - H - 8);
      }
    }

    function frame(now) {
      raf = visible && !still ? requestAnimationFrame(frame) : 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // the tile under the pointer
      let hi = -1;
      let hj = -1;
      if (me.active) {
        const a = (me.x - ox) / (tw / 2);
        const b = (me.y - oy) / (th / 2);
        hi = Math.floor((a + b) / 2);
        hj = Math.floor((b - a) / 2);
      }

      // the floor: every tile, coloured by its heat
      for (let i = 0; i < N; i++) {
        for (let j = 0; j < N; j++) {
          const [x, y] = iso(i, j);
          if (x < -tw || x > w + tw || y < -th || y > h + th) continue;
          const v = heat[i][j];
          heat[i][j] = v * (still ? 1 : 0.9992);
          const masked = inMask(x, y + th / 2, 8);
          const under = i === hi && j === hj;
          if (v < 0.04 && !under) {
            if ((i + j) % 2 === 0 && !masked) {
              ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
              ctx.fillRect(x - 0.6, y + th / 2 - 0.6, 1.2, 1.2);
            }
            continue;
          }
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + tw / 2, y + th / 2);
          ctx.lineTo(x, y + th);
          ctx.lineTo(x - tw / 2, y + th / 2);
          ctx.closePath();
          const a = (masked ? 0.18 : 0.55) * Math.min(1, v * 1.4);
          if (v >= 0.04) {
            ctx.fillStyle = 'rgba(' + ramp(v) + ', ' + a.toFixed(3) + ')';
            ctx.fill();
          }
          if (under) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
            ctx.lineWidth = 1.2;
            ctx.stroke();
          }
        }
      }

      // gates: a glowing arch on the floor's edge, with its name
      gates.forEach((g) => {
        const [x, y] = iso(g.i, g.j);
        if (inMask(x, y, 20)) return;
        ctx.beginPath();
        ctx.ellipse(x, y + th / 2, tw * 0.6, th * 0.6, 0, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(' + AMBER + ', 0.85)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.font = '9px ' + mono;
        ctx.fillStyle = 'rgba(' + AMBER + ', 0.8)';
        ctx.fillText(g.name, x + tw * 0.7, y + th);
      });

      // people walk the floor tile by tile
      if (!still && now > nextIn) {
        nextIn = now + 500 + Math.random() * 900;
        if (people.length < Math.min(40, w / 30)) spawn(false);
      }
      const restricted = blocks.find((b) => b.restricted);
      if (restricted) restricted.alert = Math.max(0, (restricted.alert || 0) - dt);
      // buildings and people drawn back to front
      const items = [];
      blocks.forEach((b) => items.push({ d: b.i + b.n + b.j + b.m - 0.5, draw: () => box(b, now) }));
      people.forEach((p) => {
        if (!still) {
          p.k = Math.min(1, p.k + dt * 1.6);
          if (p.k >= 1) {
            if (p.ti !== p.i || p.tj !== p.j) {
              p.i = p.ti;
              p.j = p.tj;
              heat[p.i][p.j] = Math.min(1, heat[p.i][p.j] + 0.08);
              p.steps -= 1;
              // too close to the restricted block
              const d = !restricted ? 9 : Math.max(restricted.i - p.i, p.i - (restricted.i + restricted.n - 1), restricted.j - p.j, p.j - (restricted.j + restricted.m - 1));
              if (d <= 1 && !p.flagged) {
                p.flagged = true;
                restricted.alert = 3;
                const [ax, ay] = iso(p.i, p.j);
                alarm(ax, ay, 'UNAUTHORISED APPROACH');
              }
            }
            if (p.steps <= 0) p.gone = true;
            else next(p);
          }
        }
        const e = p.k;
        const [x0, y0] = iso(p.i, p.j);
        const [x1, y1] = iso(p.ti, p.tj);
        const x = x0 + (x1 - x0) * e;
        const y = y0 + (y1 - y0) * e + th / 2;
        items.push({
          d: p.i + p.j + 1,
          draw: () => {
            if (inMask(x, y, 6)) return;
            const rgb = p.flagged ? RED : p.vip ? '255, 214, 10' : AMBER;
            // a small figure: a head over a body
            ctx.fillStyle = 'rgba(' + rgb + ', 0.95)';
            ctx.fillRect(x - 1.5, y - 9, 3, 6);
            ctx.beginPath();
            ctx.arc(x, y - 11, 2.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(' + rgb + ', 0.25)';
            ctx.beginPath();
            ctx.ellipse(x, y - 1, 4, 2, 0, 0, Math.PI * 2);
            ctx.fill();
          },
        });
      });
      people = people.filter((p) => !p.gone);
      items.sort((a, b) => a.d - b.d).forEach((it) => it.draw());

      // alarms: rings on the floor and a label
      alarms.forEach((a) => {
        a.t += dt;
        if (a.t > 3.2 || inMask(a.x, a.y, 20)) return;
        for (let k = 0; k < 2; k++) {
          const t = ((a.t * 0.8 + k / 2) % 1);
          ctx.beginPath();
          ctx.ellipse(a.x, a.y + th / 2, 8 + t * 46, (8 + t * 46) / 2, 0, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(' + RED + ', ' + ((1 - t) * 0.8).toFixed(3) + ')';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        ctx.font = '10px ' + mono;
        ctx.fillStyle = 'rgba(' + RED + ', ' + Math.min(1, 3.2 - a.t).toFixed(3) + ')';
        ctx.fillText(a.label, a.x + 14, a.y - 16);
      });
      alarms = alarms.filter((a) => a.t <= 3.2);

      // the tile under the pointer, read out
      if (hi >= 0 && hj >= 0 && hi < N && hj < N) {
        const [x, y] = iso(hi, hj);
        const near = people.filter((p) => Math.abs(p.i - hi) + Math.abs(p.j - hj) <= 3).length;
        ctx.font = '10px ' + mono;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.fillText('ZONE ' + String.fromCharCode(65 + (hi % 26)) + (hj + 1) + ' · ' + near + ' NEARBY · ' + Math.round(heat[hi][hj] * 100) + '%', x + tw * 0.6, y - 4);
      }
    }

    const start = () => {
      last = performance.now();
      if (!raf) raf = requestAnimationFrame(frame);
    };

    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      me.x = e.clientX - r.left;
      me.y = e.clientY - r.top;
      me.active = !e.target.closest('a, button, [data-pf-zoom], .pf-hero-copy');
    });
    host.addEventListener('pointerleave', () => (me.active = false));
    host.addEventListener('pointerdown', (e) => {
      if (still || e.target.closest('a, button, [data-pf-zoom], .pf-hero-copy')) return;
      const r = host.getBoundingClientRect();
      alarm(e.clientX - r.left, e.clientY - r.top - th / 2, 'ALERT RAISED · GUARD SENT');
    });

    build();
    if (still) frame(performance.now());
    let resizeRaf = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        build();
        if (still) frame(performance.now());
      });
    }).observe(host);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    }).observe(host);
  }

  // -------------------------
  // Sketched room (data-pf-field="sketch", Indija): pieces of furniture drawn line by line on a faint floor grid,
  // as a designer would: a chair, an armchair, a sofa, a table, a lamp, a plant, a shelf. Once drawn, each gets its
  // price tag; now and then one is picked and flies into the cart by the screens, whose count goes up, and a new
  // piece is sketched in its place. The pointer lifts a piece and names it; a click puts it in the cart
  // -------------------------
  function initSketch(canvas) {
    const ctx = canvas.getContext('2d');
    const host = canvas.parentElement;
    const copy = $('.pf-hero-copy', host);
    const core = $('[data-pf-stack]', host);
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    const accent = getComputedStyle(document.body).getPropertyValue('--pf-accent-rgb').trim() || '224, 169, 109';
    const TEAL = '62, 143, 176';
    const still = !motionOK();
    const me = { x: 0, y: 0, active: false };
    // each piece: strokes in a unit box (x right, y down, 0..1), its name and price
    const PIECES = [
      ['STUDY CHAIR', 99, [[[0.3, 0.05], [0.3, 0.55], [0.75, 0.55], [0.75, 1]], [[0.3, 0.55], [0.3, 1]], [[0.3, 0.05], [0.68, 0.05], [0.68, 0.55]], [[0.38, 0.15], [0.6, 0.15]]]],
      ['ARMCHAIR', 149, [[[0.12, 0.35], [0.12, 0.82], [0.88, 0.82], [0.88, 0.35]], [[0.2, 0.35], [0.2, 0.08], [0.8, 0.08], [0.8, 0.35]], [[0.2, 0.6], [0.8, 0.6]], [[0.2, 0.82], [0.2, 0.98]], [[0.8, 0.82], [0.8, 0.98]]]],
      ['SOFA SET', 329, [[[0.04, 0.4], [0.04, 0.82], [0.96, 0.82], [0.96, 0.4]], [[0.1, 0.4], [0.1, 0.18], [0.9, 0.18], [0.9, 0.4]], [[0.1, 0.6], [0.9, 0.6]], [[0.5, 0.6], [0.5, 0.82]], [[0.1, 0.82], [0.1, 0.95]], [[0.9, 0.82], [0.9, 0.95]]]],
      ['SIDE TABLE', 59, [[[0.15, 0.3], [0.85, 0.3]], [[0.2, 0.3], [0.25, 1]], [[0.8, 0.3], [0.75, 1]], [[0.24, 0.72], [0.76, 0.72]]]],
      ['FLOOR LAMP', 79, [[[0.3, 0.3], [0.5, 0.05], [0.7, 0.3], [0.3, 0.3]], [[0.5, 0.3], [0.5, 0.95]], [[0.32, 0.98], [0.68, 0.98]]]],
      ['PLANT', 29, [[[0.32, 0.6], [0.68, 0.6], [0.62, 1], [0.38, 1], [0.32, 0.6]], [[0.5, 0.6], [0.5, 0.25]], [[0.5, 0.42], [0.25, 0.15], [0.48, 0.3]], [[0.5, 0.35], [0.78, 0.08], [0.55, 0.32]]]],
      ['BOOKSHELF', 189, [[[0.15, 0.02], [0.85, 0.02], [0.85, 0.98], [0.15, 0.98], [0.15, 0.02]], [[0.15, 0.34], [0.85, 0.34]], [[0.15, 0.66], [0.85, 0.66]], [[0.28, 0.34], [0.28, 0.16]], [[0.36, 0.34], [0.36, 0.2]], [[0.6, 0.66], [0.72, 0.5]]]],
      ['BED', 499, [[[0.02, 0.5], [0.98, 0.5], [0.98, 0.85], [0.02, 0.85], [0.02, 0.5]], [[0.02, 0.5], [0.02, 0.15], [0.12, 0.15], [0.12, 0.5]], [[0.16, 0.42], [0.36, 0.42]], [[0.02, 0.85], [0.02, 0.97]], [[0.98, 0.85], [0.98, 0.97]]]],
    ];
    let w = 0;
    let h = 0;
    let dpr = 1;
    let mask = null;
    let stage = null; // the screens: pieces are sketched around them
    let cart = { x: 0, y: 0, n: 2, bump: 0 };
    let items = [];
    let fly = [];
    let nextPick = 0;
    let last = performance.now();
    let raf = 0;
    let visible = false;

    const inMask = (x, y, pad) => mask && x > mask.l - pad && x < mask.r + pad && y > mask.t - pad && y < mask.b + pad;
    const lengths = (strokes) => strokes.map((s) => s.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - s[i][0], p[1] - s[i][1]), 0));

    // a free spot, away from the copy and the screens, and from the other pieces
    function place(it) {
      for (let t = 0; t < 40; t++) {
        const x = Math.random() * (w - it.s);
        const y = 70 + Math.random() * (h - it.s - 90);
        const cx = x + it.s / 2;
        const cy = y + it.s / 2;
        if (inMask(cx, cy, it.s * 0.6)) continue;
        if (stage && t < 30 && cx > stage.l - 10 && cx < stage.r + 10 && cy > stage.t - 10 && cy < stage.b + 10) continue;
        if (items.some((o) => o !== it && Math.hypot(o.x + o.s / 2 - cx, o.y + o.s / 2 - cy) < (o.s + it.s) * 0.6)) continue;
        it.x = x;
        it.y = y;
        return true;
      }
      it.x = Math.random() * (w - it.s);
      it.y = 70 + Math.random() * (h - it.s - 90);
      return false;
    }

    function make(k) {
      const p = PIECES[k % PIECES.length];
      const s = (w < 576 ? 54 : 74) * (0.8 + Math.random() * 0.5) * (p[0] === 'SOFA SET' || p[0] === 'BED' ? 1.3 : 1);
      const it = { p, s, len: lengths(p[2]), draw: 0, speed: 0.35 + Math.random() * 0.2, lift: 0, tag: 0, rot: (Math.random() - 0.5) * 0.12 };
      it.total = it.len.reduce((a, b) => a + b, 0);
      place(it);
      return it;
    }

    function build() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const hr = host.getBoundingClientRect();
      mask = null;
      if (copy) {
        const r = copy.getBoundingClientRect();
        mask = { l: r.left - hr.left, r: r.right - hr.left, t: r.top - hr.top, b: r.bottom - hr.top };
      }
      if (core && core.offsetWidth) {
        const r = core.getBoundingClientRect();
        stage = { l: r.left - hr.left, r: r.right - hr.left, t: r.top - hr.top, b: r.bottom - hr.top };
        cart.x = r.right - hr.left - 40;
        cart.y = r.top - hr.top - 30;
      } else {
        cart.x = w - 60;
        cart.y = 90;
      }
      items = [];
      fly = [];
      const n = Math.min(12, Math.round(w / 120));
      for (let i = 0; i < n; i++) {
        const it = make(i);
        it.draw = still ? 1 : Math.random() * 0.9;
        items.push(it);
      }
    }

    function drawPiece(it, a) {
      const s = it.s;
      ctx.save();
      ctx.translate(it.x + s / 2, it.y + s / 2 - it.lift * 6);
      ctx.rotate(it.rot * (1 - it.lift));
      ctx.translate(-s / 2, -s / 2);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 1.6;
      // the line, drawn up to how far it has got
      let left = it.draw * it.total;
      it.p[2].forEach((st, i) => {
        if (left <= 0) return;
        ctx.beginPath();
        ctx.moveTo(st[0][0] * s, st[0][1] * s);
        for (let j = 1; j < st.length && left > 0; j++) {
          const [x0, y0] = st[j - 1];
          const [x1, y1] = st[j];
          const d = Math.hypot(x1 - x0, y1 - y0);
          const f = Math.min(1, left / d);
          ctx.lineTo((x0 + (x1 - x0) * f) * s, (y0 + (y1 - y0) * f) * s);
          left -= d;
        }
        ctx.strokeStyle = 'rgba(' + (i === 0 ? accent : '255, 255, 255') + ', ' + (a * (i === 0 ? 0.85 : 0.5)).toFixed(3) + ')';
        ctx.stroke();
      });
      // the pencil, while it draws
      if (it.draw < 1 && !still) {
        ctx.fillStyle = 'rgba(' + accent + ', ' + a.toFixed(3) + ')';
        ctx.beginPath();
        let l2 = it.draw * it.total;
        let px = 0;
        let py = 0;
        it.p[2].some((st) => {
          for (let j = 1; j < st.length; j++) {
            const d = Math.hypot(st[j][0] - st[j - 1][0], st[j][1] - st[j - 1][1]);
            if (l2 <= d) {
              const f = l2 / d;
              px = (st[j - 1][0] + (st[j][0] - st[j - 1][0]) * f) * s;
              py = (st[j - 1][1] + (st[j][1] - st[j - 1][1]) * f) * s;
              return true;
            }
            l2 -= d;
          }
          return false;
        });
        ctx.arc(px, py, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      // the tag
      if (it.tag > 0.02) {
        const ta = it.tag * a;
        const label = (it.lift > 0.3 ? it.p[0] + ' · ' : '') + '$' + it.p[1];
        ctx.font = '10px ' + mono;
        const tw = ctx.measureText(label).width + 12;
        const tx = it.x + it.s * 0.5 - tw / 2;
        const ty = it.y + it.s + 6 - it.lift * 6;
        ctx.fillStyle = 'rgba(' + (it.lift > 0.3 ? accent : '255, 255, 255') + ', ' + (ta * (it.lift > 0.3 ? 0.95 : 0.1)).toFixed(3) + ')';
        ctx.beginPath();
        ctx.moveTo(tx + 4, ty);
        ctx.lineTo(tx + tw - 4, ty);
        ctx.lineTo(tx + tw, ty + 4);
        ctx.lineTo(tx + tw, ty + 14);
        ctx.lineTo(tx + tw - 4, ty + 18);
        ctx.lineTo(tx + 4, ty + 18);
        ctx.lineTo(tx, ty + 14);
        ctx.lineTo(tx, ty + 4);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = it.lift > 0.3 ? 'rgba(29, 18, 6, ' + ta.toFixed(3) + ')' : 'rgba(255, 255, 255, ' + (ta * 0.75).toFixed(3) + ')';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, tx + 6, ty + 9.5);
      }
    }

    function buy(it, now) {
      items = items.filter((o) => o !== it);
      fly.push({ it, sx: it.x, sy: it.y, t0: now });
      const nw = make(Math.floor(Math.random() * PIECES.length));
      items.push(nw);
    }

    function frame(now) {
      raf = visible && !still ? requestAnimationFrame(frame) : 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // the floor: a faint grid of dots
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      for (let x = 20; x < w; x += 40) for (let y = 20; y < h; y += 40) if (!inMask(x, y, 0)) ctx.fillRect(x, y, 1, 1);

      let hot = null;
      items.forEach((it) => {
        if (!still) it.draw = Math.min(1, it.draw + dt * it.speed);
        const over = me.active && me.x > it.x - 6 && me.x < it.x + it.s + 6 && me.y > it.y - 6 && me.y < it.y + it.s + 24;
        if (over) hot = it;
        it.lift += ((over ? 1 : 0) - it.lift) * 0.15;
        it.tag += ((it.draw >= 1 ? 1 : 0) - it.tag) * 0.08;
        const a = inMask(it.x + it.s / 2, it.y + it.s / 2, it.s * 0.4) ? 0.2 : 1;
        drawPiece(it, a);
      });

      // now and then a finished piece goes into the cart
      if (!still && now > nextPick) {
        nextPick = now + 2600 + Math.random() * 2600;
        const ready = items.filter((it) => it.draw >= 1 && it !== hot);
        if (ready.length) buy(ready[Math.floor(Math.random() * ready.length)], now);
      }

      // pieces on their way to the cart: an arc, shrinking
      fly = fly.filter((f) => {
        const t = Math.min(1, (now - f.t0) / 900);
        const e = t * t * (3 - 2 * t);
        const it = f.it;
        it.x = f.sx + (cart.x - it.s / 2 - f.sx) * e;
        it.y = f.sy + (cart.y - it.s / 2 - f.sy) * e - Math.sin(e * Math.PI) * 80;
        const sc = 1 - e * 0.8;
        ctx.save();
        ctx.translate(it.x + it.s / 2, it.y + it.s / 2);
        ctx.scale(sc, sc);
        ctx.translate(-(it.x + it.s / 2), -(it.y + it.s / 2));
        it.tag = 0;
        drawPiece(it, 1 - e * 0.5);
        ctx.restore();
        if (t >= 1) {
          cart.n += 1;
          cart.bump = 1;
          return false;
        }
        return true;
      });

      // the cart, with its count
      cart.bump = Math.max(0, cart.bump - dt * 2.5);
      if (!inMask(cart.x, cart.y, 20)) {
        const b = 1 + cart.bump * 0.25;
        ctx.save();
        ctx.translate(cart.x, cart.y);
        ctx.scale(b, b);
        ctx.strokeStyle = 'rgba(' + TEAL + ', 0.95)';
        ctx.lineWidth = 1.8;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(-14, -8);
        ctx.lineTo(-9, -8);
        ctx.lineTo(-5, 7);
        ctx.lineTo(10, 7);
        ctx.lineTo(13, -3);
        ctx.lineTo(-7, -3);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-3, 11, 1.8, 0, Math.PI * 2);
        ctx.arc(9, 11, 1.8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(' + accent + ', 1)';
        ctx.beginPath();
        ctx.arc(14, -12, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1d1206';
        ctx.font = 'bold 9px ' + mono;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(cart.n), 14, -11.5);
        ctx.textAlign = 'left';
        ctx.restore();
      }
    }

    const start = () => {
      last = performance.now();
      if (!raf) raf = requestAnimationFrame(frame);
    };

    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      me.x = e.clientX - r.left;
      me.y = e.clientY - r.top;
      me.active = !e.target.closest('a, button, [data-pf-zoom], .pf-hero-copy');
    });
    host.addEventListener('pointerleave', () => (me.active = false));
    host.addEventListener('pointerdown', (e) => {
      if (still || e.target.closest('a, button, [data-pf-zoom], .pf-hero-copy')) return;
      const r = host.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const it = items.find((o) => x > o.x - 6 && x < o.x + o.s + 6 && y > o.y - 6 && y < o.y + o.s + 24);
      if (it) buy(it, performance.now());
    });

    build();
    if (still) frame(performance.now());
    let resizeRaf = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        build();
        if (still) frame(performance.now());
      });
    }).observe(host);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    }).observe(host);
  }

  // -------------------------
  // Shared by the four fields below: canvas sizing, the copy and screens to keep clear of, pointer, resize, view
  // -------------------------
  function fieldRig(canvas, build, frame, onDown) {
    const host = canvas.parentElement;
    const copy = $('.pf-hero-copy', host);
    const core = $('[data-pf-stack]', host);
    const rig = { ctx: canvas.getContext('2d'), w: 0, h: 0, dpr: 1, mask: null, stage: null, me: { x: 0, y: 0, active: false }, still: !motionOK() };
    rig.inMask = (x, y, pad) => rig.mask && x > rig.mask.l - pad && x < rig.mask.r + pad && y > rig.mask.t - pad && y < rig.mask.b + pad;
    let raf = 0;
    let visible = false;
    let last = performance.now();
    const size = () => {
      rig.dpr = Math.min(window.devicePixelRatio || 1, 2);
      rig.w = host.clientWidth;
      rig.h = host.clientHeight;
      canvas.width = Math.round(rig.w * rig.dpr);
      canvas.height = Math.round(rig.h * rig.dpr);
      const hr = host.getBoundingClientRect();
      const box = (el) => {
        if (!el || !el.offsetWidth) return null;
        const r = el.getBoundingClientRect();
        return { l: r.left - hr.left, r: r.right - hr.left, t: r.top - hr.top, b: r.bottom - hr.top };
      };
      rig.mask = box(copy);
      rig.stage = box(core);
      build(rig);
    };
    const tick = (now) => {
      raf = visible && !rig.still ? requestAnimationFrame(tick) : 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      rig.ctx.setTransform(rig.dpr, 0, 0, rig.dpr, 0, 0);
      rig.ctx.clearRect(0, 0, rig.w, rig.h);
      frame(rig, dt, now);
    };
    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      rig.me.x = e.clientX - r.left;
      rig.me.y = e.clientY - r.top;
      rig.me.active = !e.target.closest('a, button, [data-pf-zoom], .pf-hero-copy');
    });
    host.addEventListener('pointerleave', () => (rig.me.active = false));
    host.addEventListener('pointerdown', (e) => {
      if (rig.still || e.target.closest('a, button, [data-pf-zoom], .pf-hero-copy')) return;
      const r = host.getBoundingClientRect();
      onDown(rig, e.clientX - r.left, e.clientY - r.top);
    });
    size();
    if (rig.still) tick(performance.now());
    let rr = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(rr);
      rr = requestAnimationFrame(() => {
        size();
        if (rig.still) tick(performance.now());
      });
    }).observe(host);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    }).observe(host);
  }

  // -------------------------
  // Card exchange (data-pf-field="vcards", beDigital): business cards drift across the hero. Now and then two of
  // them meet: a line runs between them, a QR square travels it, and the one that receives it flips to "Saved".
  // The pointer lifts a card and names its owner; a click sends that card to the nearest one
  // -------------------------
  function initVcards(canvas) {
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    const accent = getComputedStyle(document.body).getPropertyValue('--pf-accent-rgb').trim() || '214, 40, 74';
    const NAMES = ['ABU BILAL', 'S. QURESHI', 'R. MEHTA', 'F. NOOR', 'I. SHEIKH', 'P. NAIR', 'M. AZAD', 'A. KHAN'];
    let cards = [];
    let links = [];
    let next = 0;
    const make = (r) => ({ x: Math.random() * r.w, y: 60 + Math.random() * (r.h - 120), vx: (Math.random() - 0.5) * 14, vy: (Math.random() - 0.5) * 10, a: (Math.random() - 0.5) * 0.4, name: NAMES[Math.floor(Math.random() * NAMES.length)], saved: 0, lift: 0, s: r.w < 576 ? 0.75 : 1 });
    const send = (r, a, b, now) => links.push({ a, b, t0: now });
    fieldRig(
      canvas,
      (r) => {
        cards = Array.from({ length: Math.min(14, Math.round(r.w / 110)) }, () => make(r));
        links = [];
      },
      (r, dt, now) => {
        const ctx = r.ctx;
        if (!r.still && now > next) {
          next = now + 1400 + Math.random() * 1400;
          const a = cards[Math.floor(Math.random() * cards.length)];
          const near = cards.filter((c) => c !== a).sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y))[0];
          if (near) send(r, a, near, now);
        }
        // links and the QR on its way
        links = links.filter((l) => {
          const t = (now - l.t0) / 1300;
          if (t > 1.4) return false;
          const ax = l.a.x;
          const ay = l.a.y;
          const bx = l.b.x;
          const by = l.b.y;
          if (r.inMask((ax + bx) / 2, (ay + by) / 2, 40)) return true;
          ctx.setLineDash([3, 5]);
          ctx.strokeStyle = 'rgba(' + accent + ', ' + (0.55 * Math.max(0, 1 - Math.max(0, t - 1) * 2.5)).toFixed(3) + ')';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.quadraticCurveTo((ax + bx) / 2, Math.min(ay, by) - 40, bx, by);
          ctx.stroke();
          ctx.setLineDash([]);
          if (t < 1) {
            const e = t;
            const qx = (1 - e) * (1 - e) * ax + 2 * (1 - e) * e * ((ax + bx) / 2) + e * e * bx;
            const qy = (1 - e) * (1 - e) * ay + 2 * (1 - e) * e * (Math.min(ay, by) - 40) + e * e * by;
            ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
            ctx.fillRect(qx - 6, qy - 6, 12, 12);
            ctx.fillStyle = 'rgba(' + accent + ', 1)';
            [[0, 0], [1, 0], [0, 1], [2, 2], [1, 2], [2, 0]].forEach(([i, j]) => ctx.fillRect(qx - 5 + i * 3.5, qy - 5 + j * 3.5, 2.6, 2.6));
          } else if (!l.done) {
            l.done = true;
            l.b.saved = 1;
          }
          return true;
        });
        cards.forEach((c) => {
          if (!r.still) {
            c.x += c.vx * dt;
            c.y += c.vy * dt;
            if (c.x < -40) c.x = r.w + 40;
            if (c.x > r.w + 40) c.x = -40;
            if (c.y < 50 || c.y > r.h - 40) c.vy *= -1;
            c.saved = Math.max(0, c.saved - dt * 0.4);
          }
          const over = r.me.active && Math.abs(r.me.x - c.x) < 34 * c.s && Math.abs(r.me.y - c.y) < 22 * c.s;
          c.lift += ((over ? 1 : 0) - c.lift) * 0.15;
          const faint = r.inMask(c.x, c.y, 30) ? 0.18 : 1;
          ctx.save();
          ctx.translate(c.x, c.y - c.lift * 6);
          ctx.rotate(c.a * (1 - c.lift));
          ctx.scale(c.s * (1 + c.lift * 0.15), c.s * (1 + c.lift * 0.15));
          const W = 64;
          const H = 38;
          // the card: a cut rectangle, a band across the top, the face and two lines
          ctx.beginPath();
          ctx.moveTo(-W / 2 + 5, -H / 2);
          ctx.lineTo(W / 2, -H / 2);
          ctx.lineTo(W / 2, H / 2 - 5);
          ctx.lineTo(W / 2 - 5, H / 2);
          ctx.lineTo(-W / 2, H / 2);
          ctx.lineTo(-W / 2, -H / 2 + 5);
          ctx.closePath();
          ctx.fillStyle = 'rgba(16, 10, 22, ' + (0.9 * faint).toFixed(3) + ')';
          ctx.fill();
          ctx.strokeStyle = 'rgba(' + (c.saved > 0.05 ? '47, 211, 120' : accent) + ', ' + ((0.55 + c.lift * 0.4) * faint).toFixed(3) + ')';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.fillStyle = 'rgba(' + accent + ', ' + (0.8 * faint).toFixed(3) + ')';
          ctx.fillRect(-W / 2 + 1, -H / 2 + 1, W - 2, 8);
          ctx.beginPath();
          ctx.arc(-W / 2 + 13, 4, 7, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.75 * faint).toFixed(3) + ')';
          ctx.fill();
          ctx.fillRect(-W / 2 + 25, -1, 30, 3);
          ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.4 * faint).toFixed(3) + ')';
          ctx.fillRect(-W / 2 + 25, 6, 22, 2);
          ctx.fillRect(-W / 2 + 25, 11, 26, 2);
          ctx.restore();
          if (faint === 1 && (c.lift > 0.3 || c.saved > 0.05)) {
            ctx.font = '10px ' + mono;
            ctx.fillStyle = c.saved > 0.05 ? 'rgba(47, 211, 120, ' + Math.min(1, c.saved * 2).toFixed(3) + ')' : 'rgba(255, 255, 255, 0.9)';
            ctx.fillText(c.saved > 0.05 ? 'SAVED ✓' : c.name, c.x - 30 * c.s, c.y + 34 * c.s);
          }
        });
      },
      (r, x, y) => {
        const a = cards.slice().sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y))[0];
        const b = cards.filter((c) => c !== a).sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y))[0];
        if (a && b) send(r, a, b, performance.now());
      }
    );
  }

  // -------------------------
  // Butterflies (data-pf-field="flutter", Butterfly): butterflies drift over the hero, wings beating, and petals
  // fall slowly behind them. The pointer draws the nearest butterflies to it; a click scatters a burst of petals
  // -------------------------
  function initFlutter(canvas) {
    const accent = getComputedStyle(document.body).getPropertyValue('--pf-accent-rgb').trim() || '231, 72, 155';
    const TONES = [accent, '246, 168, 206', '212, 160, 238', '255, 214, 232'];
    let flies = [];
    let petals = [];
    const petal = (r, x, y) => ({ x: x ?? Math.random() * r.w, y: y ?? -20 - Math.random() * r.h, vy: 12 + Math.random() * 20, vx: (Math.random() - 0.5) * 10, rot: Math.random() * 6, spin: (Math.random() - 0.5) * 2, s: 3 + Math.random() * 5, c: TONES[Math.floor(Math.random() * TONES.length)] });
    fieldRig(
      canvas,
      (r) => {
        flies = Array.from({ length: Math.min(12, Math.round(r.w / 130)) }, () => ({ x: Math.random() * r.w, y: 60 + Math.random() * (r.h - 120), a: Math.random() * 6, s: (r.w < 576 ? 7 : 10) * (0.7 + Math.random() * 0.6), ph: Math.random() * 6, c: TONES[Math.floor(Math.random() * TONES.length)], sp: 18 + Math.random() * 18 }));
        petals = Array.from({ length: Math.min(40, Math.round(r.w / 40)) }, () => petal(r, null, Math.random() * r.h));
      },
      (r, dt, now) => {
        const ctx = r.ctx;
        petals.forEach((p) => {
          if (!r.still) {
            p.y += p.vy * dt;
            p.x += (p.vx + Math.sin(now / 900 + p.rot) * 10) * dt;
            p.rot += p.spin * dt;
          }
          if (p.y > r.h + 20) Object.assign(p, petal(r, null, -20));
          if (r.inMask(p.x, p.y, 4)) return;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = 'rgba(' + p.c + ', 0.35)';
          ctx.beginPath();
          ctx.ellipse(0, 0, p.s, p.s * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
        flies.forEach((f) => {
          if (!r.still) {
            // wander, and come to the pointer when it's near
            f.a += (Math.sin(now / 1300 + f.ph) * 0.9) * dt;
            if (r.me.active && Math.hypot(r.me.x - f.x, r.me.y - f.y) < 260) {
              const want = Math.atan2(r.me.y - f.y, r.me.x - f.x);
              f.a += Math.atan2(Math.sin(want - f.a), Math.cos(want - f.a)) * dt * 2.5;
            }
            f.x += Math.cos(f.a) * f.sp * dt;
            f.y += Math.sin(f.a) * f.sp * dt;
            if (f.x < -30) f.x = r.w + 30;
            if (f.x > r.w + 30) f.x = -30;
            if (f.y < 40) f.a = Math.abs(f.a);
            if (f.y > r.h - 30) f.a = -Math.abs(f.a);
          }
          const faint = r.inMask(f.x, f.y, 20) ? 0.2 : 1;
          const flap = 0.35 + Math.abs(Math.sin(now / 90 + f.ph)) * 0.65;
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(f.a + Math.PI / 2);
          ctx.fillStyle = 'rgba(' + f.c + ', ' + (0.75 * faint).toFixed(3) + ')';
          [-1, 1].forEach((side) => {
            ctx.save();
            ctx.scale(side * flap, 1);
            ctx.beginPath();
            ctx.ellipse(f.s * 0.55, -f.s * 0.35, f.s * 0.6, f.s * 0.45, -0.5, 0, Math.PI * 2);
            ctx.ellipse(f.s * 0.42, f.s * 0.35, f.s * 0.38, f.s * 0.3, 0.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          });
          ctx.fillStyle = 'rgba(60, 20, 40, ' + (0.9 * faint).toFixed(3) + ')';
          ctx.fillRect(-1, -f.s * 0.6, 2, f.s * 1.2);
          ctx.restore();
        });
      },
      (r, x, y) => {
        for (let i = 0; i < 16; i++) {
          const p = petal(r, x, y);
          p.vy = -30 + Math.random() * 40;
          p.vx = (Math.random() - 0.5) * 90;
          petals.push(p);
        }
        petals = petals.slice(-90);
      }
    );
  }

  // -------------------------
  // Ticket lanes (data-pf-field="lanes", Tickly): ticket stubs run along lanes from the left and drop into the
  // product's coloured folders on the right (inbox, outbox, review, archive, team activity), whose counts go up.
  // The pointer reads a stub; a click raises a new ticket on that lane
  // -------------------------
  function initLanes(canvas) {
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    const BINS = [['INBOX', '26, 163, 245'], ['OUTBOX', '139, 92, 246'], ['REVIEW', '45, 212, 191'], ['ARCHIVE', '106, 200, 80'], ['TEAM', '99, 102, 241']];
    let lanes = [];
    let stubs = [];
    let next = 0;
    let seq = 2502252;
    const add = (r, lane) => stubs.push({ lane, x: -60, v: 50 + Math.random() * 40, id: 'TK' + seq++, lift: 0 });
    fieldRig(
      canvas,
      (r) => {
        const top = 90;
        const gap = (r.h - top - 50) / BINS.length;
        lanes = BINS.map((b, i) => ({ y: top + gap * (i + 0.5), bin: b, n: 31, bump: 0 }));
        stubs = [];
        for (let i = 0; i < 8; i++) {
          add(r, Math.floor(Math.random() * BINS.length));
          stubs[stubs.length - 1].x = Math.random() * r.w * 0.8;
        }
      },
      (r, dt, now) => {
        const ctx = r.ctx;
        const binX = r.w - (r.w < 576 ? 50 : 90);
        if (!r.still && now > next) {
          next = now + 600 + Math.random() * 900;
          add(r, Math.floor(Math.random() * BINS.length));
        }
        lanes.forEach((l) => {
          l.bump = Math.max(0, l.bump - dt * 2.5);
          if (!r.inMask(binX - 200, l.y, 0)) {
            ctx.setLineDash([2, 8]);
            ctx.strokeStyle = 'rgba(' + l.bin[1] + ', 0.18)';
            ctx.beginPath();
            ctx.moveTo(0, l.y);
            ctx.lineTo(binX - 24, l.y);
            ctx.stroke();
            ctx.setLineDash([]);
          }
          // the folder
          const s = 1 + l.bump * 0.15;
          ctx.save();
          ctx.translate(binX, l.y);
          ctx.scale(s, s);
          ctx.fillStyle = 'rgba(' + l.bin[1] + ', 0.85)';
          ctx.beginPath();
          ctx.moveTo(-22, -12);
          ctx.lineTo(-8, -12);
          ctx.lineTo(-4, -8);
          ctx.lineTo(22, -8);
          ctx.lineTo(22, 14);
          ctx.lineTo(-22, 14);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 10px ' + mono;
          ctx.textAlign = 'center';
          ctx.fillText(String(l.n), 0, 7);
          ctx.restore();
          ctx.textAlign = 'left';
          ctx.font = '9px ' + mono;
          ctx.fillStyle = 'rgba(' + l.bin[1] + ', 0.9)';
          if (r.w > 576) ctx.fillText(l.bin[0], binX + 30, l.y + 4);
        });
        stubs = stubs.filter((s) => {
          const l = lanes[s.lane];
          if (!r.still) s.x += s.v * dt;
          if (s.x > binX - 26) {
            l.n += 1;
            l.bump = 1;
            return false;
          }
          const over = r.me.active && Math.abs(r.me.x - s.x) < 30 && Math.abs(r.me.y - l.y) < 14;
          s.lift += ((over ? 1 : 0) - s.lift) * 0.2;
          if (r.inMask(s.x, l.y, 26)) return true;
          const y = l.y - s.lift * 5;
          // a ticket stub: notches either side, a perforation
          ctx.fillStyle = 'rgba(12, 22, 44, 0.92)';
          ctx.strokeStyle = 'rgba(' + l.bin[1] + ', ' + (0.7 + s.lift * 0.3).toFixed(3) + ')';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(s.x - 26, y - 11);
          ctx.lineTo(s.x + 26, y - 11);
          ctx.arc(s.x + 26, y, 4, -Math.PI / 2, Math.PI / 2, true);
          ctx.lineTo(s.x - 26, y + 11);
          ctx.arc(s.x - 26, y, 4, Math.PI / 2, -Math.PI / 2, true);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.setLineDash([2, 2]);
          ctx.beginPath();
          ctx.moveTo(s.x + 12, y - 9);
          ctx.lineTo(s.x + 12, y + 9);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.font = '8px ' + mono;
          ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.fillText(s.id.slice(-5), s.x - 22, y + 3);
          if (s.lift > 0.3) {
            ctx.font = '10px ' + mono;
            ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
            ctx.fillText(s.id + ' → ' + l.bin[0], s.x - 26, y - 18);
          }
          return true;
        });
      },
      (r, x, y) => {
        const l = lanes.reduce((a, b, i) => (Math.abs(b.y - y) < Math.abs(lanes[a].y - y) ? i : a), 0);
        add(r, l);
        stubs[stubs.length - 1].x = x;
      }
    );
  }

  // -------------------------
  // Weather field (data-pf-field="isobars", Skymet & Mahavedh): wind streams across the hero, bending around
  // pressure centres; weather stations sit on a loose grid and pulse as they report, the latest reading beside the
  // one that just reported. Rain falls where a low passes. The pointer reads the nearest station; a click sets a
  // new low there
  // -------------------------
  function initIsobars(canvas) {
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    const ORANGE = '244, 123, 32';
    const GREEN = '139, 195, 74';
    let parts = [];
    let stations = [];
    let lows = [];
    let drops = [];
    const flow = (x, y, t) => {
      let a = Math.sin(y * 0.006 + t * 0.2) * 0.4;
      let vx = Math.cos(a);
      let vy = Math.sin(a);
      lows.forEach((l) => {
        const dx = x - l.x;
        const dy = y - l.y;
        const d = Math.hypot(dx, dy) + 30;
        const f = (l.r * l.r) / (d * d);
        vx += (-dy / d) * f * 2;
        vy += (dx / d) * f * 2;
      });
      const m = Math.hypot(vx, vy) || 1;
      return [vx / m, vy / m];
    };
    fieldRig(
      canvas,
      (r) => {
        parts = Array.from({ length: Math.min(260, Math.round((r.w * r.h) / 4500)) }, () => ({ x: Math.random() * r.w, y: Math.random() * r.h, age: Math.random() * 4 }));
        stations = [];
        const step = r.w < 576 ? 70 : 95;
        for (let y = 80; y < r.h - 20; y += step) for (let x = 30; x < r.w; x += step) stations.push({ x: x + (Math.random() - 0.5) * 40, y: y + (Math.random() - 0.5) * 40, p: 0, t: Math.round(22 + Math.random() * 12), mh: Math.random() < 0.5 });
        lows = [{ x: r.w * 0.78, y: r.h * 0.35, r: 90 }, { x: r.w * 0.3, y: r.h * 0.8, r: 70 }];
        drops = [];
      },
      (r, dt, now) => {
        const ctx = r.ctx;
        const t = now / 1000;
        lows.forEach((l) => {
          if (!r.still) l.x -= dt * 8;
          if (l.x < -150) l.x = r.w + 150;
          // the low: rings, and rain under it
          for (let k = 1; k <= 3; k++) {
            ctx.beginPath();
            ctx.ellipse(l.x, l.y, l.r * k * 0.7, l.r * k * 0.5, 0, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(120, 170, 230, ' + (0.08 / k).toFixed(3) + ')';
            ctx.stroke();
          }
          if (!r.still && Math.random() < dt * 30) drops.push({ x: l.x + (Math.random() - 0.5) * l.r * 1.6, y: l.y - l.r * 0.3, v: 160 + Math.random() * 80 });
        });
        ctx.strokeStyle = 'rgba(140, 190, 255, 0.35)';
        ctx.lineWidth = 1;
        drops = drops.filter((d) => {
          d.y += d.v * dt;
          if (!r.inMask(d.x, d.y, 4)) {
            ctx.beginPath();
            ctx.moveTo(d.x, d.y);
            ctx.lineTo(d.x - 2, d.y + 7);
            ctx.stroke();
          }
          return d.y < r.h && drops.length < 300;
        });
        // wind
        parts.forEach((p) => {
          const [vx, vy] = flow(p.x, p.y, t);
          const sp = 40;
          const nx = p.x + vx * sp * dt;
          const ny = p.y + vy * sp * dt;
          if (!r.inMask(p.x, p.y, 6)) {
            ctx.strokeStyle = 'rgba(255, 255, 255, ' + (0.18 * Math.min(1, p.age)).toFixed(3) + ')';
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x - vx * 9, p.y - vy * 9);
            ctx.stroke();
          }
          if (!r.still) {
            p.x = nx;
            p.y = ny;
            p.age += dt;
          }
          if (p.x > r.w + 10 || p.x < -10 || p.y < -10 || p.y > r.h + 10 || p.age > 7) Object.assign(p, { x: Math.random() * r.w * 0.3, y: Math.random() * r.h, age: 0 });
        });
        // stations: orange for Skymet's public network, green for Mahavedh's ATWS
        let near = null;
        let nd = 50;
        stations.forEach((s) => {
          if (!r.still && Math.random() < dt * 0.25) s.p = 1;
          s.p = Math.max(0, s.p - dt * 0.8);
          if (r.inMask(s.x, s.y, 10)) return;
          const c = s.mh ? GREEN : ORANGE;
          if (r.me.active) {
            const d = Math.hypot(r.me.x - s.x, r.me.y - s.y);
            if (d < nd) { nd = d; near = s; }
          }
          ctx.fillStyle = 'rgba(' + c + ', 0.85)';
          ctx.beginPath();
          ctx.arc(s.x, s.y, 2.6, 0, Math.PI * 2);
          ctx.fill();
          if (s.p > 0) {
            ctx.strokeStyle = 'rgba(' + c + ', ' + s.p.toFixed(3) + ')';
            ctx.beginPath();
            ctx.arc(s.x, s.y, 3 + (1 - s.p) * 16, 0, Math.PI * 2);
            ctx.stroke();
            ctx.font = '9px ' + mono;
            ctx.fillStyle = 'rgba(' + c + ', ' + s.p.toFixed(3) + ')';
            ctx.fillText(s.t + '°', s.x + 6, s.y - 6);
          }
        });
        if (near) {
          const rain = lows.some((l) => Math.hypot(l.x - near.x, l.y - near.y) < l.r * 1.2);
          ctx.fillStyle = 'rgba(8, 14, 30, 0.9)';
          ctx.fillRect(near.x + 10, near.y - 30, 150, 24);
          ctx.font = '10px ' + mono;
          ctx.fillStyle = '#fff';
          ctx.fillText((near.mh ? 'ATWS ' : 'STATION ') + near.t + '°C · ' + (rain ? 'RAIN' : 'DRY'), near.x + 18, near.y - 14);
        }
      },
      (r, x, y) => {
        lows.push({ x, y, r: 70 + Math.random() * 40 });
        lows = lows.slice(-4);
      }
    );
  }

  // -------------------------
  // Home kitchens (data-pf-field="kitchens", Jaye): small homes across the hero, each a home cook with steam over
  // the roof, and neighbours as dots around them. Orders leave a kitchen on a rider: a dot runs a dashed curve to
  // a neighbour, who rings when it arrives. The pointer lifts a kitchen and names it; a click sends the nearest
  // kitchen's rider to where you clicked
  // -------------------------
  function initKitchens(canvas) {
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    const accent = getComputedStyle(document.body).getPropertyValue('--pf-accent-rgb').trim() || '226, 58, 75';
    const green = '63, 191, 106';
    const DISH = ['BIRYANI', 'KEBAB', 'MUTTON', 'FISH FRY', 'DAL', 'SALAD'];
    let homes = [];
    let diners = [];
    let trips = [];
    let rings = [];
    let next = 0;
    const away = (r, x, y) => !r.inMask(x, y, 30);
    const spot = (r, pad) => {
      for (let k = 0; k < 30; k++) {
        const x = pad + Math.random() * (r.w - pad * 2);
        const y = 70 + Math.random() * (r.h - 120);
        if (away(r, x, y)) return { x, y };
      }
      return { x: r.w * (0.6 + Math.random() * 0.35), y: 80 + Math.random() * (r.h - 140) };
    };
    const send = (now, h, d) => trips.push({ h, d, t0: now, dur: 2200 + Math.hypot(d.x - h.x, d.y - h.y) * 2.4, bend: (Math.random() - 0.5) * 120, dish: DISH[Math.floor(Math.random() * DISH.length)] });
    fieldRig(
      canvas,
      (r) => {
        const n = Math.max(4, Math.min(11, Math.round(r.w / 150)));
        homes = Array.from({ length: n }, () => ({ ...spot(r, 40), lift: 0, ph: Math.random() * 6, s: r.w < 576 ? 0.8 : 1 }));
        diners = Array.from({ length: n * 3 }, () => ({ ...spot(r, 20), ring: 0 }));
        trips = [];
        rings = [];
      },
      (r, dt, now) => {
        const ctx = r.ctx;
        if (!r.still && now > next && homes.length) {
          next = now + 900 + Math.random() * 900;
          const h = homes[Math.floor(Math.random() * homes.length)];
          const near = diners.slice().sort((p, q) => Math.hypot(p.x - h.x, p.y - h.y) - Math.hypot(q.x - h.x, q.y - h.y))[1 + Math.floor(Math.random() * 4)];
          if (near) send(now, h, near);
        }
        // neighbours
        diners.forEach((d) => {
          const faint = r.inMask(d.x, d.y, 20) ? 0.15 : 1;
          ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.28 * faint).toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(d.x, d.y, 2.2, 0, Math.PI * 2);
          ctx.fill();
        });
        // riders on their way
        trips = trips.filter((t) => {
          const k = r.still ? 0.6 : (now - t.t0) / t.dur;
          if (k > 1) {
            rings.push({ x: t.d.x, y: t.d.y, t0: now });
            return false;
          }
          const mx = (t.h.x + t.d.x) / 2 + t.bend;
          const my = (t.h.y + t.d.y) / 2 - Math.abs(t.bend) * 0.4;
          const faint = r.inMask(mx, my, 40) ? 0.2 : 1;
          ctx.setLineDash([2, 5]);
          ctx.strokeStyle = 'rgba(' + accent + ', ' + (0.5 * faint).toFixed(3) + ')';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(t.h.x, t.h.y);
          ctx.quadraticCurveTo(mx, my, t.d.x, t.d.y);
          ctx.stroke();
          ctx.setLineDash([]);
          const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          const x = (1 - e) * (1 - e) * t.h.x + 2 * (1 - e) * e * mx + e * e * t.d.x;
          const y = (1 - e) * (1 - e) * t.h.y + 2 * (1 - e) * e * my + e * e * t.d.y;
          const f2 = r.inMask(x, y, 10) ? 0.25 : 1;
          ctx.fillStyle = 'rgba(255, 255, 255, ' + f2 + ')';
          ctx.beginPath();
          ctx.arc(x, y, 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(' + green + ', ' + (0.8 * f2).toFixed(3) + ')';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(x, y, 6.5, 0, Math.PI * 2);
          ctx.stroke();
          if (f2 === 1 && r.w > 575) {
            ctx.font = '9px ' + mono;
            ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
            ctx.fillText(t.dish, x + 10, y - 8);
          }
          return true;
        });
        // a neighbour rings when the food arrives
        rings = rings.filter((g) => {
          const k = (now - g.t0) / 900;
          if (k > 1) return false;
          if (r.inMask(g.x, g.y, 10)) return true;
          ctx.strokeStyle = 'rgba(' + green + ', ' + (0.7 * (1 - k)).toFixed(3) + ')';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(g.x, g.y, 4 + k * 18, 0, Math.PI * 2);
          ctx.stroke();
          return true;
        });
        // the kitchens: a small home with steam rising
        homes.forEach((h, i) => {
          const over = r.me.active && Math.hypot(r.me.x - h.x, r.me.y - h.y) < 26;
          h.lift += ((over ? 1 : 0) - h.lift) * 0.15;
          const faint = r.inMask(h.x, h.y, 26) ? 0.18 : 1;
          const s = 13 * h.s * (1 + h.lift * 0.25);
          ctx.save();
          ctx.translate(h.x, h.y - h.lift * 4);
          ctx.globalAlpha = faint;
          ctx.fillStyle = 'rgba(' + accent + ', ' + (0.16 + h.lift * 0.2).toFixed(3) + ')';
          ctx.strokeStyle = 'rgba(' + accent + ', 0.9)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(-s, -s * 0.1);
          ctx.lineTo(0, -s);
          ctx.lineTo(s, -s * 0.1);
          ctx.lineTo(s * 0.78, -s * 0.1);
          ctx.lineTo(s * 0.78, s * 0.75);
          ctx.lineTo(-s * 0.78, s * 0.75);
          ctx.lineTo(-s * 0.78, -s * 0.1);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.strokeRect(-s * 0.2, s * 0.2, s * 0.4, s * 0.55);
          // steam
          const t = r.still ? 0 : now / 1000;
          ctx.strokeStyle = 'rgba(255, 255, 255, ' + (0.35 + h.lift * 0.3).toFixed(3) + ')';
          ctx.lineWidth = 1;
          for (let k = -1; k <= 1; k += 2) {
            ctx.beginPath();
            for (let j = 0; j <= 8; j++) {
              const yy = -s * 1.2 - j * 1.6;
              const xx = k * s * 0.3 + Math.sin(j * 0.8 + t * 2.4 + h.ph + k) * 2;
              j ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy);
            }
            ctx.stroke();
          }
          if (h.lift > 0.3) {
            ctx.globalAlpha = faint * h.lift;
            ctx.font = '10px ' + mono;
            ctx.fillStyle = '#fff';
            ctx.fillText('HOME COOK ' + String(i + 1).padStart(2, '0') + ' · ★ 4.' + ((i * 3) % 4 + 6), s + 6, -s * 0.4);
          }
          ctx.restore();
        });
      },
      (r, x, y) => {
        if (!homes.length) return;
        const h = homes.slice().sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y))[0];
        send(performance.now(), h, { x, y, ring: 0 });
      }
    );
  }

  // -------------------------
  // Star lattice (data-pf-field="girih", Alif): a field of eight-pointed stars, the khatam of Islamic pattern, laid
  // in a grid. A soft light sweeps across it; now and then a star lights gold like a lamp. The pointer brightens
  // the stars near it; a click sends a ring of light out through the pattern
  // -------------------------
  function initGirih(canvas) {
    const accent = getComputedStyle(document.body).getPropertyValue('--pf-accent-rgb').trim() || '40, 168, 230';
    const gold = '244, 211, 58';
    let stars = [];
    let waves = [];
    let next = 0;
    let gap = 120;
    const star = (ctx, x, y, s) => {
      ctx.beginPath();
      for (let k = 0; k < 16; k++) {
        const a = (k * Math.PI) / 8 - Math.PI / 2;
        const rr = k % 2 ? s * 0.62 : s;
        const px = x + Math.cos(a) * rr;
        const py = y + Math.sin(a) * rr;
        k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.closePath();
    };
    fieldRig(
      canvas,
      (r) => {
        gap = r.w < 576 ? 84 : 120;
        stars = [];
        for (let y = gap / 2; y < r.h + gap; y += gap * 0.5) {
          const odd = Math.round(y / (gap * 0.5)) % 2;
          for (let x = (odd ? gap / 2 : 0); x < r.w + gap; x += gap) stars.push({ x, y, lamp: 0, s: gap * (odd ? 0.2 : 0.3) });
        }
        waves = [];
      },
      (r, dt, now) => {
        const ctx = r.ctx;
        const t = r.still ? 0 : now / 1000;
        if (!r.still && now > next) {
          next = now + 500 + Math.random() * 700;
          const s = stars[Math.floor(Math.random() * stars.length)];
          if (s && !r.inMask(s.x, s.y, 20)) s.lamp = 1;
        }
        // the sweep: a band of light moving slowly left to right
        const sweep = ((t * 60) % (r.w + 600)) - 300;
        waves = waves.filter((w) => (now - w.t0) / 1000 < 2.2);
        ctx.lineWidth = 1;
        stars.forEach((s) => {
          let a = 0.06;
          const dx = s.x - sweep;
          a += Math.max(0, 1 - Math.abs(dx) / 260) * 0.12;
          if (r.me.active) a += Math.max(0, 1 - Math.hypot(r.me.x - s.x, r.me.y - s.y) / 170) * 0.5;
          waves.forEach((w) => {
            const rad = ((now - w.t0) / 1000) * 420;
            const d = Math.abs(Math.hypot(s.x - w.x, s.y - w.y) - rad);
            a += Math.max(0, 1 - d / 50) * 0.55 * Math.max(0, 1 - (now - w.t0) / 2200);
          });
          if (r.inMask(s.x, s.y, 10)) a *= 0.3;
          if (!r.still) s.lamp = Math.max(0, s.lamp - dt * 0.45);
          star(ctx, s.x, s.y, s.s);
          ctx.strokeStyle = 'rgba(' + accent + ', ' + Math.min(0.9, a).toFixed(3) + ')';
          ctx.stroke();
          if (s.lamp > 0.01) {
            const l = Math.sin(s.lamp * Math.PI) * (r.inMask(s.x, s.y, 10) ? 0.2 : 1);
            ctx.fillStyle = 'rgba(' + gold + ', ' + (l * 0.22).toFixed(3) + ')';
            ctx.fill();
            ctx.strokeStyle = 'rgba(' + gold + ', ' + (l * 0.85).toFixed(3) + ')';
            ctx.stroke();
          }
        });
      },
      (r, x, y) => waves.push({ x, y, t0: performance.now() })
    );
  }

  // -------------------------
  // Read and cite (data-pf-field="cite", AI Document Chat): document pages drift across the hero, lines of text on
  // each. Now and then one is read: a green band sweeps down it, one line lights up, and a numbered citation rises
  // from that line into a small answer bubble. The pointer lifts a page and names the file; a click reads the
  // nearest page
  // -------------------------
  function initCite(canvas) {
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    const accent = getComputedStyle(document.body).getPropertyValue('--pf-accent-rgb').trim() || '25, 194, 123';
    const FILES = ['HANDBOOK.PDF', 'CONTRACT.DOCX', 'POLICY.PDF', 'REPORT.PDF', 'RESUME.DOCX', 'MINUTES.PDF', 'BRIEF.DOCX'];
    let pages = [];
    let reads = [];
    let next = 0;
    let cite = 0;
    const make = (r, i) => ({
      x: Math.random() * r.w,
      y: 70 + Math.random() * (r.h - 140),
      vx: (Math.random() - 0.5) * 10,
      vy: (Math.random() - 0.5) * 6,
      a: (Math.random() - 0.5) * 0.3,
      s: (r.w < 576 ? 0.7 : 1) * (0.8 + Math.random() * 0.4),
      lines: Array.from({ length: 7 }, () => 0.45 + Math.random() * 0.5),
      name: FILES[i % FILES.length],
      lift: 0,
    });
    const read = (now, p) => reads.push({ p, t0: now, line: 1 + Math.floor(Math.random() * 6), n: (cite = (cite % 9) + 1) });
    fieldRig(
      canvas,
      (r) => {
        pages = Array.from({ length: Math.max(5, Math.min(12, Math.round(r.w / 130))) }, (_, i) => make(r, i));
        reads = [];
      },
      (r, dt, now) => {
        const ctx = r.ctx;
        if (!r.still && now > next && pages.length) {
          next = now + 1500 + Math.random() * 1200;
          const p = pages[Math.floor(Math.random() * pages.length)];
          if (!r.inMask(p.x, p.y, 40) && !reads.some((q) => q.p === p)) read(now, p);
        }
        pages.forEach((p) => {
          if (!r.still) {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            if (p.x < -50) p.x = r.w + 50;
            if (p.x > r.w + 50) p.x = -50;
            if (p.y < 60 || p.y > r.h - 50) p.vy *= -1;
          }
          const W = 34 * p.s;
          const H = 44 * p.s;
          const over = r.me.active && Math.abs(r.me.x - p.x) < W * 0.6 && Math.abs(r.me.y - p.y) < H * 0.6;
          p.lift += ((over ? 1 : 0) - p.lift) * 0.15;
          const rd = reads.find((q) => q.p === p);
          const faint = r.inMask(p.x, p.y, 30) ? 0.16 : 1;
          ctx.save();
          ctx.translate(p.x, p.y - p.lift * 5);
          ctx.rotate(p.a * (1 - p.lift));
          ctx.globalAlpha = faint;
          // the page with a folded corner
          ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.05 + p.lift * 0.08 + (rd ? 0.05 : 0)).toFixed(3) + ')';
          ctx.strokeStyle = rd || p.lift > 0.2 ? 'rgba(' + accent + ', 0.85)' : 'rgba(255, 255, 255, 0.28)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(-W / 2, -H / 2);
          ctx.lineTo(W / 2 - 8 * p.s, -H / 2);
          ctx.lineTo(W / 2, -H / 2 + 8 * p.s);
          ctx.lineTo(W / 2, H / 2);
          ctx.lineTo(-W / 2, H / 2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // its lines; the one being cited lights up
          p.lines.forEach((l, i) => {
            const y = -H / 2 + 9 * p.s + i * 4.8 * p.s;
            const lit = rd && rd.line === i && (now - rd.t0) / 1000 > 0.7;
            ctx.fillStyle = lit ? 'rgba(' + accent + ', 0.95)' : 'rgba(255, 255, 255, 0.22)';
            ctx.fillRect(-W / 2 + 6 * p.s, y, (W - 14 * p.s) * l, lit ? 2.4 : 1.6);
          });
          // the reading band, sweeping down
          if (rd) {
            const k = (now - rd.t0) / 700;
            if (k < 1) {
              const y = -H / 2 + k * H;
              const g = ctx.createLinearGradient(0, y - 8, 0, y);
              g.addColorStop(0, 'rgba(' + accent + ', 0)');
              g.addColorStop(1, 'rgba(' + accent + ', 0.45)');
              ctx.fillStyle = g;
              ctx.fillRect(-W / 2, y - 8, W, 8);
            }
          }
          if (p.lift > 0.3) {
            ctx.globalAlpha = faint * p.lift;
            ctx.font = '10px ' + mono;
            ctx.fillStyle = '#fff';
            ctx.fillText(p.name, W / 2 + 8, -H / 2 + 10);
          }
          ctx.restore();
        });
        // citations rising into a bubble
        reads = reads.filter((q) => {
          const t = r.still ? 1.6 : (now - q.t0) / 1000;
          if (t > 3.4) return false;
          if (t < 0.8) return true;
          const p = q.p;
          const sx = p.x + 20 * p.s;
          const sy = p.y - 22 * p.s + 9 * p.s + q.line * 4.8 * p.s;
          const bx = p.x + 54 * p.s;
          const by = p.y - 50 * p.s;
          const k = Math.min(1, (t - 0.8) / 0.6);
          const fade = t > 2.8 ? 1 - (t - 2.8) / 0.6 : 1;
          if (r.inMask(bx, by, 30)) return true;
          ctx.setLineDash([2, 3]);
          ctx.strokeStyle = 'rgba(' + accent + ', ' + (0.6 * fade).toFixed(3) + ')';
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + (bx - sx) * k, sy + (by - sy) * k);
          ctx.stroke();
          ctx.setLineDash([]);
          if (k >= 1) {
            // the answer bubble with its citation number
            ctx.globalAlpha = fade;
            ctx.fillStyle = 'rgba(' + accent + ', 0.18)';
            ctx.strokeStyle = 'rgba(' + accent + ', 0.9)';
            ctx.beginPath();
            ctx.moveTo(bx - 4, by + 9);
            ctx.lineTo(bx - 10, by + 15);
            ctx.lineTo(bx - 10, by + 9);
            ctx.lineTo(bx - 14, by + 9);
            ctx.lineTo(bx - 14, by - 9);
            ctx.lineTo(bx + 30, by - 9);
            ctx.lineTo(bx + 30, by + 9);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
            ctx.fillRect(bx - 9, by - 3, 18, 1.6);
            ctx.fillRect(bx - 9, by + 2, 12, 1.6);
            ctx.font = '9px ' + mono;
            ctx.fillStyle = 'rgba(' + accent + ', 1)';
            ctx.fillText('[' + q.n + ']', bx + 13, by + 3);
            ctx.globalAlpha = 1;
          }
          return true;
        });
      },
      (r, x, y) => {
        if (!pages.length) return;
        const p = pages.slice().sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
        reads = reads.filter((q) => q.p !== p);
        read(performance.now(), p);
      }
    );
  }

  // -------------------------
  // Routes (data-pf-field="routes", Travel Engine): cities as dots, joined by faint arcs. Planes fly the arcs and,
  // on landing, a fare tag rises from the city. The pointer names the city under it; a click sends a plane from
  // the nearest city to another
  // -------------------------
  function initRoutes(canvas) {
    const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';
    const accent = getComputedStyle(document.body).getPropertyValue('--pf-accent-rgb').trim() || '235, 35, 45';
    const sky = '120, 160, 255';
    const CODES = ['DEL', 'DXB', 'DUB', 'DOH', 'GOI', 'KNU', 'KUL', 'DPS', 'LHR', 'BOM', 'SIN', 'IST'];
    let cities = [];
    let flights = [];
    let tags = [];
    let next = 0;
    const arc = (a, b) => {
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2 - Math.hypot(b.x - a.x, b.y - a.y) * 0.28;
      return { mx, my };
    };
    const fly = (now, a, b) => flights.push({ a, b, t0: now, dur: 1800 + Math.hypot(b.x - a.x, b.y - a.y) * 3 });
    fieldRig(
      canvas,
      (r) => {
        const n = Math.max(6, Math.min(12, Math.round(r.w / 120)));
        cities = [];
        for (let i = 0; i < n * 4 && cities.length < n; i++) {
          const c = { x: 30 + Math.random() * (r.w - 60), y: 80 + Math.random() * (r.h - 140), code: CODES[cities.length % CODES.length] };
          if (cities.every((d) => Math.hypot(d.x - c.x, d.y - c.y) > 110)) cities.push(c);
        }
        flights = [];
        tags = [];
      },
      (r, dt, now) => {
        const ctx = r.ctx;
        if (!r.still && now > next && cities.length > 1) {
          next = now + 900 + Math.random() * 900;
          const a = cities[Math.floor(Math.random() * cities.length)];
          const b = cities.filter((c) => c !== a)[Math.floor(Math.random() * (cities.length - 1))];
          fly(now, a, b);
        }
        // the network
        ctx.lineWidth = 1;
        for (let i = 0; i < cities.length; i++) {
          const a = cities[i];
          const b = cities[(i + 1) % cities.length];
          const { mx, my } = arc(a, b);
          if (r.inMask(mx, my, 20)) continue;
          ctx.strokeStyle = 'rgba(' + sky + ', 0.1)';
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.quadraticCurveTo(mx, my, b.x, b.y);
          ctx.stroke();
        }
        flights = flights.filter((f) => {
          const k = r.still ? 0.55 : (now - f.t0) / f.dur;
          if (k > 1) {
            tags.push({ c: f.b, t0: now, fare: 'Rs ' + (2 + Math.floor(Math.random() * 45)) + ',' + String(Math.floor(Math.random() * 999)).padStart(3, '0') });
            return false;
          }
          const { mx, my } = arc(f.a, f.b);
          const faint = r.inMask(mx, my, 30) ? 0.2 : 1;
          ctx.setLineDash([3, 5]);
          ctx.strokeStyle = 'rgba(' + accent + ', ' + (0.55 * faint).toFixed(3) + ')';
          ctx.beginPath();
          ctx.moveTo(f.a.x, f.a.y);
          ctx.quadraticCurveTo(mx, my, f.b.x, f.b.y);
          ctx.stroke();
          ctx.setLineDash([]);
          const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          const x = (1 - e) * (1 - e) * f.a.x + 2 * (1 - e) * e * mx + e * e * f.b.x;
          const y = (1 - e) * (1 - e) * f.a.y + 2 * (1 - e) * e * my + e * e * f.b.y;
          const dx = 2 * (1 - e) * (mx - f.a.x) + 2 * e * (f.b.x - mx);
          const dy = 2 * (1 - e) * (my - f.a.y) + 2 * e * (f.b.y - my);
          if (r.inMask(x, y, 8)) return true;
          // a small plane, nose along its path
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(Math.atan2(dy, dx));
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.moveTo(8, 0);
          ctx.lineTo(-6, -2);
          ctx.lineTo(-6, 2);
          ctx.closePath();
          ctx.fill();
          ctx.fillRect(-2, -6, 3, 12);
          ctx.fillRect(-7, -3, 2, 6);
          ctx.restore();
          return true;
        });
        // cities
        cities.forEach((c) => {
          const faint = r.inMask(c.x, c.y, 16) ? 0.2 : 1;
          const over = r.me.active && Math.hypot(r.me.x - c.x, r.me.y - c.y) < 18;
          ctx.globalAlpha = faint;
          ctx.fillStyle = over ? 'rgba(' + accent + ', 1)' : 'rgba(' + sky + ', 0.7)';
          ctx.beginPath();
          ctx.arc(c.x, c.y, over ? 4.5 : 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(' + sky + ', 0.3)';
          ctx.beginPath();
          ctx.arc(c.x, c.y, 8, 0, Math.PI * 2);
          ctx.stroke();
          if (r.w > 575 || over) {
            ctx.font = '10px ' + mono;
            ctx.fillStyle = 'rgba(255, 255, 255, ' + (over ? 1 : 0.45) + ')';
            ctx.fillText(c.code, c.x + 11, c.y + 4);
          }
          ctx.globalAlpha = 1;
        });
        // fares rising from the city it landed in
        tags = tags.filter((g) => {
          const k = (now - g.t0) / 1600;
          if (k > 1) return false;
          if (r.inMask(g.c.x, g.c.y, 30)) return true;
          ctx.globalAlpha = Math.sin(k * Math.PI);
          ctx.font = '600 10px ' + mono;
          const w = ctx.measureText(g.fare).width + 12;
          const y = g.c.y - 18 - k * 14;
          ctx.fillStyle = 'rgba(' + accent + ', 0.9)';
          ctx.fillRect(g.c.x - w / 2, y - 11, w, 16);
          ctx.fillStyle = '#fff';
          ctx.fillText(g.fare, g.c.x - w / 2 + 6, y + 1);
          ctx.globalAlpha = 1;
          return true;
        });
      },
      (r, x, y) => {
        if (cities.length < 2) return;
        const s = cities.slice().sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
        fly(performance.now(), s[0], s[s.length - 1]);
      }
    );
  }

  // -------------------------
  // Widgets (data-pf-field="widgets", aConic Admin): a loose grid of dashboard tiles. Each holds a small widget
  // (bars, a line, a ring or a number) that keeps updating; now and then a tile swaps its widget, the way a
  // modular dashboard is rearranged. The pointer lifts a tile; a click reshuffles the tiles near it
  // -------------------------
  function initWidgets(canvas) {
    const accent = getComputedStyle(document.body).getPropertyValue('--pf-accent-rgb').trim() || '123, 31, 232';
    const blue = '31, 78, 168';
    const pink = '232, 36, 91';
    const TYPES = ['bars', 'line', 'ring', 'kpi'];
    let tiles = [];
    let next = 0;
    const make = (x, y, w, h) => ({ x, y, w, h, type: TYPES[Math.floor(Math.random() * 4)], seed: Math.random() * 10, flip: 0, lift: 0 });
    fieldRig(
      canvas,
      (r) => {
        const s = r.w < 576 ? 70 : 96;
        tiles = [];
        for (let y = 70; y < r.h - s * 0.6; y += s * 0.9 + 14) {
          for (let x = 16 + (Math.round(y / s) % 2) * s * 0.5; x < r.w - s; x += s * 1.25 + 14) {
            if (Math.random() < 0.72) tiles.push(make(x, y, s * 1.25, s * 0.9));
          }
        }
      },
      (r, dt, now) => {
        const ctx = r.ctx;
        const t = r.still ? 0 : now / 1000;
        if (!r.still && now > next && tiles.length) {
          next = now + 900;
          const k = tiles[Math.floor(Math.random() * tiles.length)];
          k.type = TYPES[(TYPES.indexOf(k.type) + 1) % 4];
          k.flip = 1;
        }
        tiles.forEach((k) => {
          const cx = k.x + k.w / 2;
          const cy = k.y + k.h / 2;
          if (r.inMask(cx, cy, k.w * 0.4)) return;
          const over = r.me.active && r.me.x > k.x && r.me.x < k.x + k.w && r.me.y > k.y && r.me.y < k.y + k.h;
          k.lift += ((over ? 1 : 0) - k.lift) * 0.15;
          if (!r.still) k.flip = Math.max(0, k.flip - dt * 2.5);
          const a = 0.55 + k.lift * 0.45;
          ctx.save();
          ctx.translate(0, -k.lift * 4);
          ctx.globalAlpha = a * (1 - k.flip * 0.7);
          ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.035 + k.lift * 0.04) + ')';
          ctx.strokeStyle = over ? 'rgba(' + accent + ', 0.7)' : 'rgba(255, 255, 255, 0.08)';
          ctx.lineWidth = 1;
          ctx.fillRect(k.x, k.y, k.w, k.h);
          ctx.strokeRect(k.x + 0.5, k.y + 0.5, k.w - 1, k.h - 1);
          const px = k.x + 10;
          const py = k.y + 10;
          const pw = k.w - 20;
          const ph = k.h - 20;
          if (k.type === 'bars') {
            const n = 7;
            for (let i = 0; i < n; i++) {
              const v = 0.25 + 0.7 * Math.abs(Math.sin(k.seed + i * 1.3 + t * 0.6));
              ctx.fillStyle = 'rgba(' + (i % 2 ? pink : blue) + ', 0.85)';
              const bw = pw / n - 3;
              ctx.fillRect(px + i * (pw / n), py + ph * (1 - v), bw, ph * v);
            }
          } else if (k.type === 'line') {
            ctx.strokeStyle = 'rgba(' + accent + ', 0.95)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            for (let i = 0; i <= 12; i++) {
              const v = 0.5 + 0.4 * Math.sin(k.seed + i * 0.8 + t * 0.8);
              const x = px + (pw * i) / 12;
              const y = py + ph * (1 - v);
              i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
            }
            ctx.stroke();
          } else if (k.type === 'ring') {
            const v = 0.3 + 0.6 * Math.abs(Math.sin(k.seed + t * 0.4));
            const rr = Math.min(pw, ph) / 2 - 2;
            ctx.lineWidth = 5;
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
            ctx.beginPath();
            ctx.arc(k.x + k.w / 2, k.y + k.h / 2, rr, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = 'rgba(' + accent + ', 0.95)';
            ctx.beginPath();
            ctx.arc(k.x + k.w / 2, k.y + k.h / 2, rr, -Math.PI / 2, -Math.PI / 2 + v * Math.PI * 2);
            ctx.stroke();
          } else {
            ctx.fillStyle = 'rgba(' + accent + ', 0.95)';
            ctx.beginPath();
            ctx.arc(px + 9, py + 9, 9, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
            ctx.fillRect(px + 24, py + 3, pw * 0.4, 3);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
            ctx.fillRect(px + 24, py + 11, pw * (0.35 + 0.2 * Math.abs(Math.sin(k.seed + t * 0.5))), 5);
            ctx.fillStyle = 'rgba(20, 199, 138, 0.8)';
            ctx.fillRect(px, py + ph - 4, pw * 0.25, 3);
          }
          ctx.restore();
        });
      },
      (r, x, y) => {
        tiles.forEach((k) => {
          if (Math.hypot(k.x + k.w / 2 - x, k.y + k.h / 2 - y) < 220) {
            k.type = TYPES[Math.floor(Math.random() * 4)];
            k.flip = 1;
          }
        });
      }
    );
  }

  if ('ResizeObserver' in window && 'IntersectionObserver' in window) {
    const FIELDS = { days: initDays, controls: initControls, network: initNetwork, routes: initRoutes, orbit: initOrbit, cases: initCases, gates: initGates, radar: initRadar, wheels: initWheels, ladder: initLadder, gantt: initGantt, shield: initShield, heat: initHeat, sketch: initSketch, vcards: initVcards, flutter: initFlutter, lanes: initLanes, isobars: initIsobars, kitchens: initKitchens, girih: initGirih, cite: initCite, routes: initRoutes, widgets: initWidgets };
    $$('[data-pf-field]').forEach((canvas) => (FIELDS[canvas.dataset.pfField] || initField)(canvas));
    $$('[data-pf-flow]').forEach(initFlow);
  }

  // -------------------------
  // Hero stack (moved by GSAP below) and the before / after switch
  // -------------------------
  const stack = $('[data-pf-stack]');

  // -------------------------
  // In-view plays: [data-pf-inview] gets .is-in once it's well on screen (the before/after rows, the role line,
  // the number bars). CSS only holds them back while .pf-inview-ready is on <html>, so without JS they show as-is
  // -------------------------
  const inview = $$('[data-pf-inview]');
  const revealAll = () => inview.forEach((el) => el.classList.add('is-in'));
  if (inview.length && 'IntersectionObserver' in window && motionOK()) {
    root.classList.add('pf-inview-ready');
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }),
      { threshold: 0.35 }
    );
    inview.forEach((el) => io.observe(el));
  }

  // -------------------------
  // Screen tour: one screen at a time, the next one comes in as you scroll
  // -------------------------
  function initTour() {
    const stage = $('[data-pf-stage]', tour);
    const count = $('[data-pf-count]', tour);
    const bar = $('[data-pf-bar]', tour);
    const title = $('[data-pf-frame-title]', tour);
    const shots = tourShots;
    const caps = tourCaps;
    const total = shots.length;
    if (!stage || total < 2 || caps.length !== total) return null;

    const move = motionOK(); // reduced motion: a plain cross-fade
    const rail = $('[data-pf-rail]', tour); // phones: a carousel instead of one frame
    let active = -1;

    function setActive(i) {
      if (i === active) return;
      active = i;
      const role = roleOf(i);
      caps.forEach((c, n) => c.classList.toggle('is-active', n === i));
      shots.forEach((s, n) => s.classList.toggle('is-active', n === i));
      // the phones beside the current one say where a click takes you
      if (rail) shots.forEach((s, n) => (n === i ? s.removeAttribute('data-pf-cursor') : (s.dataset.pfCursor = n > i ? 'Next' : 'Back')));
      thumbs.forEach((t, n) => t.classList.toggle('is-active', n === i));
      tabs.forEach((t) => t.setAttribute('aria-current', String(t.dataset.pfJump === role)));
      $$('[data-pf-tick]', tour).forEach((t) => {
        const n = Number(t.dataset.pfTick);
        t.classList.toggle('is-done', n < i);
        t.classList.toggle('is-current', n === i);
      });
      closeSpots();
      if (count) count.textContent = pad(i + 1);
      if (title && caps[i].dataset.pfTitle) title.textContent = caps[i].dataset.pfTitle;

      // keep the active tab and thumbnail in view when their rows scroll sideways
      const keepInView = (el) => {
        const row = el && el.parentElement;
        if (row && row.scrollWidth > row.clientWidth) row.scrollTo({ left: el.offsetLeft - row.clientWidth / 2 + el.offsetWidth / 2, behavior: 'smooth' });
      };
      keepInView(tabs.find((t) => t.dataset.pfJump === role));
      keepInView(thumbs[i]);
    }

    tour.classList.add('pf-tour-ready');

    const tl = gsap.timeline({ defaults: { ease: 'none', duration: 1 } });
    const offRail = [];
    if (rail) {
      // phones: all of them ride one carousel. p is the screen in the middle (fractions while moving); each phone
      // sits d = n - p places from it: further out it slides aside, shrinks, turns and fades
      const layout = (p) => {
        const step = shots[0].offsetWidth * 0.86;
        shots.forEach((s, n) => {
          const d = n - p;
          const a = Math.abs(d);
          if (!move) {
            s.style.opacity = a < 0.5 ? 1 : 0;
            s.style.visibility = a < 0.5 ? '' : 'hidden';
            return;
          }
          s.style.visibility = a > 3 ? 'hidden' : '';
          s.style.zIndex = String(50 - Math.round(a * 10));
          s.style.opacity = String(Math.max(0, 1 - a * 0.3));
          // phones far off wait just out of sight (never miles away, which would widen the page)
          const x = Math.max(-3.2, Math.min(3.2, d)) * step;
          s.style.transform =
            'translate3d(' + x.toFixed(1) + 'px, 0, ' + (-Math.min(a, 3.2) * 70).toFixed(1) + 'px) rotateY(' +
            (Math.max(-1, Math.min(1, d)) * -18).toFixed(2) + 'deg) scale(' + (1 - Math.min(a, 2) * 0.1).toFixed(3) + ')';
        });
      };
      const pos = { p: 0 };
      tl.to(pos, { p: total - 1, duration: total - 1, onUpdate: () => layout(pos.p) });
      layout(0);

      // a click on a phone beside the current one brings it to the middle (the current one opens full size)
      shots.forEach((s, n) => {
        const onClick = (e) => {
          if (n === active) return;
          e.stopPropagation();
          goToScreen(n);
        };
        s.addEventListener('click', onClick);
        offRail.push(() => s.removeEventListener('click', onClick));
      });
    } else {
      // one step per screen: the current one lifts away while the next rises in; pop-ups also grow into place
      gsap.set(shots.slice(1), { autoAlpha: 0 });
      shots.forEach((shot, i) => {
        if (!i) return;
        tl.to(shots[i - 1], { autoAlpha: 0, yPercent: move ? -6 : 0, scale: move ? 0.97 : 1 }, i - 1);
        tl.fromTo(shot, { autoAlpha: 0, yPercent: move ? 8 : 0, scale: 1 }, { autoAlpha: 1, yPercent: 0 }, i - 1);
        const pop = $('.pf-shot-pop', shot);
        if (pop && move) tl.fromTo(pop, { scale: 0.86 }, { scale: 1 }, i - 1);
      });
    }

    // pin the stage centred in the space between the header and the phone tab bar (top-aligned if it's taller)
    const tabbar = $('.pf-tabbar');
    const pinTop = () => {
      // the bar floats above the screen edge, so measure from its top
      const free = window.innerHeight - headerH() - (tabbar && tabbar.offsetHeight ? window.innerHeight - tabbar.getBoundingClientRect().top : 0);
      return Math.round(headerH() + Math.max(0, (free - stage.offsetHeight) / 2));
    };

    const trigger = ScrollTrigger.create({
      trigger: tour,
      start: () => 'top ' + pinTop(),
      end: () => '+=' + (total - 1) * window.innerHeight * 0.7,
      pin: stage,
      scrub: 0.5,
      animation: tl,
      invalidateOnRefresh: true,
      refreshPriority: 1, // measured first, so every trigger after it sees its pin spacing
      // nearest screen, ignoring flick speed, so a fast scroll never skips screens
      snap: { snapTo: 1 / (total - 1), inertia: false, duration: { min: 0.2, max: 0.6 }, delay: 0.05, ease: 'power2.inOut' },
      onUpdate: (self) => {
        setActive(Math.round(self.progress * (total - 1)));
        if (bar) bar.style.transform = 'scaleX(' + self.progress + ')';
      },
    });

    tourJump = (i) => scrollToY(trigger.start + (trigger.end - trigger.start) * (i / (total - 1)));

    setActive(0);

    // back to the stacked layout (when the screen gets too short to pin)
    return () => {
      tourJump = null;
      trigger.kill();
      tl.kill();
      offRail.forEach((off) => off());
      shots.forEach((s) => s.removeAttribute('data-pf-cursor'));
      gsap.set(shots.concat($$('.pf-shot-pop', tour)), { clearProps: 'opacity,visibility,transform,zIndex' });
      tour.classList.remove('pf-tour-ready');
      caps.concat(shots, thumbs).forEach((el) => el.classList.remove('is-active'));
      tabs.forEach((t) => t.removeAttribute('aria-current'));
      $$('[data-pf-tick]', tour).forEach((t) => t.classList.remove('is-done', 'is-current'));
      if (bar) bar.style.transform = '';
      active = -1;
    };
  }

  if (!hasGsap) {
    unhideIntro();
    revealAll();
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  const mm = gsap.matchMedia();

  // header progress line
  const progress = $('[data-pf-progress]');
  if (progress) {
    gsap.to(progress, {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: { start: 0, end: 'max', scrub: 0.3, refreshPriority: -1 },
    });
  }

  // the tour pins only when there's room for the caption and the frame together
  if (tour) {
    mm.add('(min-height: 520px)', () => {
      const undo = initTour();
      return () => undo && undo();
    });
  }

  // header nav and mobile tab bar follow the section on screen
  const navLinks = $$('[data-pf-nav]');
  const sections = [...new Set(navLinks.map((l) => l.getAttribute('href')))];
  sections.forEach((href) => {
    const section = $(href);
    if (!section) return;
    ScrollTrigger.create({
      trigger: section,
      start: 'top center',
      end: 'bottom center',
      onToggle: (self) => {
        if (self.isActive) navLinks.forEach((l) => l.classList.toggle('active', l.getAttribute('href') === href));
        else navLinks.forEach((l) => l.getAttribute('href') === href && l.classList.remove('active'));
      },
    });
  });

  // -------------------------
  // Motion (respects prefers-reduced-motion)
  // -------------------------
  // (no width condition here: crossing a breakpoint must not replay the intro or re-hide revealed blocks)
  mm.add('(prefers-reduced-motion: reduce)', () => {
    unhideIntro();
    revealAll();
  });

  mm.add('(prefers-reduced-motion: no-preference)', () => {
    // hero copy rises in on load
    const intro = $$('[data-pf-intro]');
    gsap.set(intro, { autoAlpha: 0, y: 28 });
    unhideIntro();
    afterLoader(() => gsap.to(intro, { autoAlpha: 1, y: 0, duration: 1, ease: 'expo.out', stagger: 0.08, delay: 0.1 }));

    // the hero stack fans out as you scroll away from it
    if (stack) {
      const fan = { v: 1 };
      gsap.to(fan, {
        v: 1.8,
        ease: 'none',
        onUpdate: () => stack.style.setProperty('--spread', fan.v.toFixed(3)),
        scrollTrigger: { trigger: stack, start: 'top 30%', end: 'bottom top', scrub: 0.6 },
      });
    }

    // numbers count up the first time they're seen
    $$('[data-pf-countup]').forEach((el) => {
      const to = Number(el.dataset.pfCountup);
      const n = { v: 0 };
      el.textContent = '0';
      ScrollTrigger.create({
        trigger: el,
        start: 'top bottom',
        once: true,
        onEnter: () =>
          gsap.to(n, { v: to, duration: 1.6, ease: 'power3.out', onUpdate: () => (el.textContent = Math.round(n.v).toLocaleString('en')) }),
      });
    });

    // blocks rise in as they reach the screen
    const rise = $$('[data-pf-rise]');
    gsap.set(rise, { autoAlpha: 0, y: 32 });
    ScrollTrigger.batch(rise, {
      start: 'top 88%',
      once: true,
      onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'expo.out', stagger: 0.08 }),
    });

    // the lab squeezes its shape once and lets go, so it's clear it's live (stops when the visitor takes over)
    labs.forEach(({ stage, range, apply }) => {
      const state = { w: Number(range.value) };
      const demo = gsap.to(state, {
        w: Number(range.min),
        duration: 1.4,
        ease: 'power2.inOut',
        yoyo: true,
        repeat: 1,
        paused: true,
        delay: 0.3,
        onUpdate: () => {
          range.value = state.w;
          apply(state.w);
        },
      });
      ScrollTrigger.create({ trigger: stage, start: 'top 75%', once: true, onEnter: () => demo.play() });
      range.addEventListener('pointerdown', () => demo.kill(), { once: true });
    });

    // the theme compare sweeps its handle across once, so it's clear it can be dragged
    compares.forEach(({ cmp, screen, set }) => {
      const state = { v: 50 };
      const demo = gsap
        .timeline({ paused: true, delay: 0.3, defaults: { duration: 0.9, ease: 'power2.inOut', onUpdate: () => set(state.v) } })
        .to(state, { v: 18 })
        .to(state, { v: 82, duration: 1.3 })
        .to(state, { v: 50 });
      ScrollTrigger.create({ trigger: cmp, start: 'top 70%', once: true, onEnter: () => demo.play() });
      screen.addEventListener('pointerdown', () => demo.kill(), { once: true });
    });
  });

  // lg and up with a mouse: the hero stack turns toward the pointer
  mm.add('(prefers-reduced-motion: no-preference) and (min-width: 992px) and (hover: hover)', () => {
    const stage = stack && stack.parentElement;
    if (!stage) return;
    // resting angle: data-pf-tilt="rx,ry" in degrees (phones stand straighter than browser screens)
    const [rx0, ry0] = (stack.dataset.pfTilt || '8,-16').split(',').map(Number);
    const turn = { rx: rx0, ry: ry0 };
    const apply = () => {
      stack.style.setProperty('--rx', turn.rx.toFixed(2) + 'deg');
      stack.style.setProperty('--ry', turn.ry.toFixed(2) + 'deg');
    };
    const onMove = (e) => {
      const r = stage.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      gsap.to(turn, { rx: rx0 - y * 10, ry: ry0 + x * 18, duration: 0.8, ease: 'power3', overwrite: true, onUpdate: apply });
    };
    const onLeave = () => gsap.to(turn, { rx: rx0, ry: ry0, duration: 1.2, ease: 'power3', overwrite: true, onUpdate: apply });
    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerleave', onLeave);
    return () => {
      stage.removeEventListener('pointermove', onMove);
      stage.removeEventListener('pointerleave', onLeave);
      stack.style.removeProperty('--rx');
      stack.style.removeProperty('--ry');
    };
  });

  // -------------------------
  // Scanner cursor (fine pointers, motion allowed; the native cursor stays visible): corner brackets follow the
  // pointer with a beam sweeping inside; over anything clickable they lock on, and data-pf-cursor sets the label
  // -------------------------
  mm.add('(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)', () => {
    const el = document.createElement('div');
    el.className = 'pf-cursor';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<span class="pf-cursor-label"></span>';
    document.body.appendChild(el);
    const label = el.firstChild;
    const toX = gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3' });
    const toY = gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3' });
    let first = true;
    const last = { x: 0, y: 0 };
    let wrapped = null; // the button or link the brackets are wrapped round, if any
    const PAD = 6;

    // wrapped: sit round the target (pulled a touch towards the pointer); otherwise follow the pointer
    const place = () => {
      if (wrapped) {
        const r = wrapped.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        el.style.width = r.width + PAD * 2 + 'px';
        el.style.height = r.height + PAD * 2 + 'px';
        el.style.margin = -(r.height / 2 + PAD) + 'px 0 0 ' + -(r.width / 2 + PAD) + 'px';
        toX(cx + (last.x - cx) * 0.06);
        toY(cy + (last.y - cy) * 0.06);
      } else {
        el.style.removeProperty('width');
        el.style.removeProperty('height');
        el.style.removeProperty('margin');
        toX(last.x);
        toY(last.y);
      }
    };

    // lock on to whatever clickable thing is under the pointer: buttons, links and tabs get the brackets wrapped
    // round them and a scan across; big targets (the screens) keep the brackets at the pointer with a label
    const aim = (target) => {
      const hit = target && target.closest && target.closest('a, button, label, input, [data-pf-zoom], [data-pf-cursor]');
      const r = hit && hit.getBoundingClientRect();
      const wrap = r && r.width > 0 && r.width <= 480 && r.height <= 200 ? hit : null;
      if (wrap !== wrapped) {
        el.classList.remove('is-wrap');
        if (wrap) {
          void el.offsetWidth; // restart the scan for each new target
          el.classList.add('is-wrap');
        }
        wrapped = wrap;
      }
      el.classList.toggle('is-lock', !!hit && !wrap);
      label.textContent = hit ? hit.dataset.pfCursor || (hit.matches('[data-pf-zoom]') ? 'Open' : '') : '';
      place();
    };
    const onMove = (e) => {
      if (first) {
        gsap.set(el, { x: e.clientX, y: e.clientY });
        first = false;
      }
      last.x = e.clientX;
      last.y = e.clientY;
      el.classList.add('is-on');
      aim(e.target);
    };
    // the page moves under a still pointer when it scrolls, so aim again
    const onScroll = () => !first && aim(document.elementFromPoint(last.x, last.y));
    window.addEventListener('scroll', onScroll, { passive: true });
    const onLeave = () => el.classList.remove('is-on');
    const onDown = () => el.classList.add('is-down');
    const onUp = () => el.classList.remove('is-down');
    window.addEventListener('pointermove', onMove);
    document.documentElement.addEventListener('pointerleave', onLeave);
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      el.remove();
    };
  });

  // images change the page height as they load
  window.addEventListener('load', () => ScrollTrigger.refresh());
  // when the page's height changes once the browser has settled (switching between phone and desktop views,
  // images or fonts arriving late), measure the pins again so the pinned tour never sits over other sections
  if ('ResizeObserver' in window) {
    const main = $('main') || document.body;
    let lastH = main.offsetHeight;
    let lastW = window.innerWidth;
    let settle = 0;
    new ResizeObserver(() => {
      clearTimeout(settle);
      settle = setTimeout(() => {
        const h = main.offsetHeight;
        if (Math.abs(h - lastH) < 4 && window.innerWidth === lastW) return;
        lastH = h;
        lastW = window.innerWidth;
        ScrollTrigger.refresh();
        lastH = main.offsetHeight;
      }, 350);
    }).observe(main);
  }
})();
