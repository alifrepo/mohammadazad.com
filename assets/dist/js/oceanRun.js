/*!
 * Ocean Run - underwater racing game case study page (labs/ocean-run/)
 * Requires gsap.js + ScrollTrigger (3.12.2); three.js (the fish school) loads from jsDelivr.
 * The track and code tabs, compare slider, tools ladder and synth tile also work without them
 *
 * © 2026 Mohammad Azad
 */
(function () {
  'use strict';

  const root = document.documentElement;
  const unhideHero = () => root.classList.remove('or-preload');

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
  const TAU = Math.PI * 2;
  const cssVar = (name) => getComputedStyle(root).getPropertyValue(name).trim();
  const hexRgb = (hex) => {
    const n = parseInt(hex.replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };

  const hasGsap = typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';
  const motionOK = () => window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
  const finePointer = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  // -------------------------
  // The eight tracks, from the game's config.js: four equations, and four circuits traced from track maps as
  // control points [x, z, depth] in map pixels (circuit() scales them and centres them, as the game does). Each is
  // sampled once; the top view (x, z) is fitted into a box for the maps and the fish, the height (y) colours the
  // route. climb and bend (the tightest, measured in the game's RACING.md) are shown under the code
  // -------------------------
  const circuit = (s, P) => {
    const xs = P.map((p) => p[0]);
    const zs = P.map((p) => p[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const cz = (Math.min(...zs) + Math.max(...zs)) / 2;
    return P.map((p) => [(p[0] - cx) * s, p[2], (p[1] - cz) * s]);
  };
  const TRACKS = [
    { name: 'Coral Circuit', climb: '124 m', bend: '110 m', f: (t) => { const r = 300 + 55 * Math.sin(t * 3); return [Math.cos(t) * r, 40 * Math.sin(t * 2) + 25 * Math.cos(t * 3), Math.sin(t) * r]; } },
    { name: 'Twin Trench', climb: '140 m', bend: '101 m', f: (t) => { const k = 1 + Math.sin(t) ** 2; return [(380 * Math.cos(t)) / k, 70 * Math.sin(t), (440 * Math.sin(t) * Math.cos(t)) / k]; } },
    { name: 'Abyss Dive', climb: '280 m', bend: '82 m', f: (t) => { const r = 290 + 50 * Math.sin(t * 2); return [Math.cos(t) * r, 140 * Math.sin(t * 2), Math.sin(t) * r]; } },
    { name: 'Rapid Slalom', climb: '90 m', bend: '20 m', f: (t) => { const r = 270 + 80 * Math.sin(t * 5); return [Math.cos(t) * r, 45 * Math.sin(t * 3), Math.sin(t) * r]; } },
    { name: 'Manta Ridge', climb: '60 m', bend: '30 m', cp: circuit(6, [[150, 38, 0], [162, 30, 10], [160, 20, 22], [148, 17, 26], [125, 20, 22], [105, 24, 16], [92, 30, 10], [86, 40, 4], [72, 52, -6], [55, 66, -16], [38, 80, -26], [26, 92, -32], [30, 102, -34],
      [44, 104, -34], [58, 98, -30], [70, 100, -28], [84, 103, -26], [96, 101, -24], [101, 92, -20], [104, 80, -16], [112, 62, -10], [128, 50, -5]]) },
    { name: 'Shipwreck Bay', climb: '52 m', bend: '29 m', cp: circuit(5.6, [[96, 136, -18], [70, 140, -20], [40, 140, -20], [22, 136, -18], [16, 122, -12], [18, 100, -6], [24, 84, 0], [34, 72, 8], [30, 58, 18], [22, 46, 26], [24, 32, 30], [34, 20, 32], [50, 16, 30],
      [64, 22, 26], [78, 16, 28], [96, 14, 30], [106, 22, 28], [104, 38, 22], [96, 52, 8], [100, 64, -4], [106, 80, -8], [104, 100, -10], [106, 114, -12], [110, 126, -14], [104, 135, -16]]) },
    { name: 'Volcanic Vents', climb: '81 m', bend: '61 m', cp: circuit(5.6, [[75, 60, -40], [95, 72, -34], [118, 84, -22], [138, 82, -8], [146, 66, 0], [140, 46, 8], [128, 30, 16], [110, 22, 24], [92, 26, 32], [82, 42, 38], [70, 68, 40],
      [60, 82, 32], [46, 94, 20], [30, 98, 8], [16, 88, -4], [12, 68, -14], [20, 48, -22], [36, 40, -30], [50, 44, -35], [62, 52, -38]]) },
    { name: 'Pearl Strait', climb: '34 m', bend: '25 m', cp: circuit(7.5, [[30, 26, 0], [60, 20, 4], [90, 14, 8], [118, 10, 10], [134, 14, 12], [138, 26, 10], [128, 36, 4], [118, 45, -2], [118, 57, -8], [112, 67, -14], [100, 62, -18], [92, 52, -20],
      [80, 56, -22], [64, 58, -22], [48, 52, -18], [34, 56, -14], [18, 52, -10], [10, 42, -6], [16, 32, -3]]) },
  ];
  const SAMPLES = 360;
  const MAX_DEPTH = 140; // the deepest any track goes, so all eight share one depth scale

  // a traced circuit as the game draws it: a closed centripetal Catmull-Rom through its points (three.js's
  // CatmullRomCurve3 default), at u from 0 to 1
  function catmullRom(P, u) {
    const n = P.length;
    const f = (((u % 1) + 1) % 1) * n;
    const s = Math.floor(f);
    const t = f - s;
    const [p0, p1, p2, p3] = [-1, 0, 1, 2].map((k) => P[(s + k + n) % n]);
    const d = (a, b) => Math.max(1e-4, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) ** 0.5);
    const d0 = d(p0, p1);
    const d1 = d(p1, p2);
    const d2 = d(p2, p3);
    return [0, 1, 2].map((k) => {
      const t1 = ((p1[k] - p0[k]) / d0 - (p2[k] - p0[k]) / (d0 + d1) + (p2[k] - p1[k]) / d1) * d1;
      const t2 = ((p2[k] - p1[k]) / d1 - (p3[k] - p1[k]) / (d1 + d2) + (p3[k] - p2[k]) / d2) * d1;
      return p1[k] + t1 * t + (-3 * p1[k] + 3 * p2[k] - 2 * t1 - t2) * t * t + (2 * p1[k] - 2 * p2[k] + t1 + t2) * t * t * t;
    });
  }

  TRACKS.forEach((tr) => {
    tr.pts = Array.from({ length: SAMPLES }, (_, i) => (tr.cp ? catmullRom(tr.cp, i / SAMPLES) : tr.f((i / SAMPLES) * TAU)));
    tr.x0 = Math.min(...tr.pts.map((p) => p[0]));
    tr.x1 = Math.max(...tr.pts.map((p) => p[0]));
    tr.z0 = Math.min(...tr.pts.map((p) => p[2]));
    tr.z1 = Math.max(...tr.pts.map((p) => p[2]));
  });

  // a track's top view in a w × h box (CSS px): returns p => [x, y]
  function fitRoute(tr, w, h, pad) {
    const s = Math.min((w - pad * 2) / (tr.x1 - tr.x0), (h - pad * 2) / (tr.z1 - tr.z0));
    const cx = (tr.x0 + tr.x1) / 2;
    const cz = (tr.z0 + tr.z1) / 2;
    return (p) => [w / 2 + (p[0] - cx) * s, h / 2 + (p[2] - cz) * s];
  }
  const ROUTE_PAD = 40;

  // a point on the sampled route at u (0..1, wraps)
  function routeAt(tr, u) {
    const f = (((u % 1) + 1) % 1) * SAMPLES;
    const i = Math.floor(f);
    const a = tr.pts[i];
    const b = tr.pts[(i + 1) % SAMPLES];
    const k = f - i;
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  }

  // -------------------------
  // Tabs (tracks, code excerpts, the maker's hats): click, or arrow keys / Home / End. Panels named by aria-controls
  // are shown for the selected tab only. Returns select, for picking a tab from code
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
      const next = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: items.length - 1 }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      select(items[(next + items.length) % items.length], true);
    });
    return select;
  }

  const codeTabs = $('#build [data-or-tabs]');
  if (codeTabs) tabs(codeTabs);

  // -------------------------
  // The fifteen fish, from the game's config.js: name, scientific name, its kicker and blurb (FD), stats [speed,
  // acceleration, handling, attack], Cyber colour and ability [name, icon, what it does]. The race numbers follow
  // the game: top speed (55 + 5 × speed) × 0.68 m/s, shown × 4.4 as km/h; nitro reaches top × (1.45 + 0.04 × attack)
  // and a full tank lasts 2.6 + 0.2 × attack seconds
  // -------------------------
  const FISH = [
    ['sailfish', 'Sailfish', 'Istiophorus platypterus', 'Needle-bill sprinter', 'The fastest swimmer in the ocean. Blazing top speed, wide turning arcs. Best on smooth tracks.', [10, 6, 6, 5], '#00e5ff', ['Sail trim', 'bi-wind', 'After 1.2 s on a straight it raises its sail for +6% top speed, until the next bend.']],
    ['bluefin-tuna', 'Bluefin Tuna', 'Thunnus thynnus', 'Open-water cruiser', 'Balanced powerhouse with strong acceleration out of corners. Great all-rounder.', [8, 8, 5, 6], '#3a7bff', ['Warm blood', 'bi-thermometer-high', 'Nitro and boost drain 30% slower.']],
    ['mako-shark', 'Mako Shark', 'Isurus oxyrinchus', 'Apex hunter', 'Fast, with a huge boost kick for outrunning the shark. Long boost time.', [9, 7, 6, 7], '#ff2bd6', ['Hunter’s reach', 'bi-arrows-angle-expand', 'Grabs small fish and nitro cells from 60% further away.']],
    ['barracuda', 'Barracuda', 'Sphyraena barracuda', 'Lightning striker', 'Explosive acceleration and razor-sharp handling. Ideal for twisty tracks.', [7, 9, 8, 5], '#b6ff00', ['Lightning reflex', 'bi-activity', 'Steering answers twice as fast, for snap dodges.']],
    ['bottlenose-dolphin', 'Bottlenose Dolphin', 'Tursiops truncatus', 'Smart swimmer', 'The most agile fish in the sea. Dodges almost anything. Best for beginners.', [6, 7, 10, 6], '#7dfff0', ['Echolocation', 'bi-broadcast', 'Senses hazards up to 20 m ahead and nudges you clear of them, or towards the gap in a gate.']],
    ['great-white', 'Great White', 'Carcharodon carcharias', 'Mega predator', 'Slow to turn, but the longest and hardest boost. Hard to handle, big rewards.', [7, 5, 4, 10], '#ff6a2b', ['Apex fear', 'bi-exclamation-octagon-fill', 'Rivals within 10 m of it lose 5% top speed; in Run & Escape the Mega Shark swims 6% slower behind it.']],
    ['yellowtail-amberjack', 'Yellowtail Amberjack', 'Seriola lalandi', 'Reef powerhouse', 'A muscular reef racer that thrives where the current runs strongest. Strong all round, with a solid nitro.', [8, 7, 6, 7], '#ffc21a', ['Current rider', 'bi-tsunami', 'Bends pull it 25% less, and scraping the wall costs it no speed.']],
    ['tiger-shark', 'Tiger Shark', 'Galeocerdo cuvier', 'Deep-water muscle car', 'Raw power: a big top speed and the hardest nitro in the sea, but slow off the line and heavy in the bends.', [8, 4, 4, 10], '#ff3344', ['Iron jaws', 'bi-hammer', 'Bites straight through pufferfish and data blocks on contact, with no speed lost (+25 points).']],
    ['sturgeon', 'Sturgeon', 'Acipenser oxyrinchus', 'Armoured ancient', 'Armour-plated and older than the dinosaurs. Slow to get going, but its long nitro keeps it rolling.', [6, 4, 6, 9], '#8c8cff', ['Armour plates', 'bi-shield-fill', 'Impacts cost a third of the usual speed, and other racers can’t shove it.']],
    ['mahi-mahi', 'Mahi-Mahi', 'Coryphaena hippurus', 'Colour-flash dodger', 'Brilliantly coloured and lightning-fast at switching direction. Ideal for twisty tracks.', [8, 7, 9, 5], '#2bff7a', ['Colour flash', 'bi-lightning-charge-fill', 'A near miss makes it flash electric blue and gives a 1.5 s burst of +10% speed.']],
    ['bonefish', 'Bonefish', 'Albula vulpes', 'Flats sprinter', 'A shallow-water sprinter that reaches full speed almost instantly. Quick to recover after a hit.', [7, 10, 7, 4], '#e6f2ff', ['Flats sprint', 'bi-fast-forward-fill', 'After an impact it accelerates three times as hard for 2 s.']],
    ['spanish-mackerel', 'Spanish Mackerel', 'Scomberomorus maculatus', 'Pack weaver', 'Sleek, sharp and hyper-reactive. Quick in the bends and quick off the line. Great in a crowded race.', [8, 8, 8, 4], '#4fb4ff', ['Slipstream', 'bi-chevron-double-right', 'Tucked in behind another racer it gains 8% top speed, and its slim body slips past obstacles that clip others.']],
    ['squid', 'Squid', 'Loligo vulgaris', 'Jet-propelled rocket', 'Not a fish at all: a squid that blasts forward by jet propulsion. Huge top speed and nitro, but it turns poorly.', [10, 7, 3, 9], '#ff6fae', ['Ink jet', 'bi-droplet-fill', 'Nitro or boost leaves ink clouds behind: rivals that swim into one are slowed and blinded, and so is the shark.']],
    ['flounder', 'Flounder', 'Paralichthys dentatus', 'Seafloor ghost', 'A flat, camouflaged racer that hugs the seafloor. Nimble, with a strong nitro. A sly all-rounder.', [6, 7, 8, 7], '#d9a46c', ['Seafloor ghost', 'bi-eye-slash-fill', 'Low on the floor, hazards pass over it for up to 3 s (in Grand Race it dives there by itself when one is near); the camouflage recharges in 6 s.']],
    ['triggerfish', 'Triggerfish', 'Balistes vetula', 'Barrel-roll trickster', 'A tough little reef fish with locking fins and some of the sharpest turning in the sea. Ideal for twisty tracks.', [6, 8, 9, 5], '#a64dff', ['Barrel roll', 'bi-arrow-repeat', 'Rolls out of the way of an impact by itself, then recharges for 8 s.']],
  ].map(([slug, name, sci, kick, desc, s, c, ab]) => ({ slug, name, sci, kick, desc, s, c, ab }));
  const topMs = (s) => (55 + 5 * s[0]) * 0.68;
  const KMH = 4.4;
  const nitroMul = (s) => 1.45 + 0.04 * s[3];
  const nitroT = (s) => 2.6 + 0.2 * s[3];

  // the fish picked in The shoal (the race gauge reads it); set below once the roster is wired
  let pickFish = null;
  let gaugeFish = null;

  // -------------------------
  // Hero: the fifteen fish. Point at (or focus) a dot to read its name and ability; leaving puts the label back.
  // A click picks that fish in The shoal and goes there
  // -------------------------
  const fishTile = $('[data-or-fish]');
  if (fishTile) {
    const label = $('[data-or-fish-label]', fishTile);
    const rest = label.textContent;
    const dots = $$('[data-or-fish-dot]', fishTile);
    const show = (dot) => {
      dots.forEach((d) => d.classList.toggle('is-on', d === dot));
      const f = dot && FISH[Number(dot.dataset.orFishDot)];
      label.textContent = f ? `${f.name} · ${f.ab[0]}` : rest;
    };
    dots.forEach((d) => {
      d.addEventListener('pointerenter', () => show(d));
      d.addEventListener('focus', () => show(d));
      d.addEventListener('click', () => {
        show(d);
        if (!pickFish) return;
        pickFish(Number(d.dataset.orFishDot));
        const target = $('#fish');
        if (target) target.scrollIntoView({ behavior: motionOK() ? 'smooth' : 'auto' });
      });
    });
    fishTile.addEventListener('pointerleave', () => show(null));
    fishTile.addEventListener('focusout', (e) => {
      if (!fishTile.contains(e.relatedTarget)) show(null);
    });
  }

  // -------------------------
  // Hero: the eight tracks from above, each drawn from its own equation or traced points like the map further down.
  // They light up in turn with a fish swimming the lit one; pointing at (or focusing) a track lights it, names it and
  // holds the turn
  // -------------------------
  const routesTile = $('[data-or-routes]');
  if (routesTile) {
    const name = $('[data-or-routes-name]', routesTile);
    const btns = $$('[data-or-route]', routesTile);
    const W = 56;
    const H = 40;
    let index = 0;
    let hover = false;

    btns.forEach((b) => {
      const tr = TRACKS[+b.dataset.orRoute];
      const at = fitRoute(tr, W, H, 3);
      const d = tr.pts.filter((_, i) => i % 4 === 0).map((p, i) => {
        const [x, y] = at(p);
        return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
      }).join('') + 'Z';
      const fish = motionOK() ? `<circle r="2.4"><animateMotion dur="4.5s" repeatCount="indefinite" path="${d}" /></circle>` : '';
      b.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="${d}" />${fish}</svg>`;
    });

    const light = (i, named) => {
      index = i;
      btns.forEach((b, j) => b.classList.toggle('is-on', j === i));
      if (named) name.textContent = TRACKS[i].name;
    };
    light(0, false);

    btns.forEach((b, i) => {
      const pick = () => {
        hover = true;
        light(i, true);
      };
      b.addEventListener('pointerenter', pick);
      b.addEventListener('focus', pick);
      b.addEventListener('click', pick);
    });
    routesTile.addEventListener('pointerenter', () => (hover = true));
    routesTile.addEventListener('pointerleave', () => (hover = false));
    routesTile.addEventListener('focusout', (e) => {
      if (!routesTile.contains(e.relatedTarget)) hover = false;
    });

    if (motionOK()) {
      setTimeout(function next() {
        if (!hover && !document.hidden) light((index + 1) % TRACKS.length, true);
        setTimeout(next, 2400);
      }, 3200);
    }
  }

  // -------------------------
  // Hero: 0 sound files. Press to hear the game's ocean, made the way its audio.js makes it: one wave of surf (looped
  // brown noise through a low-pass that opens as it rolls in, with a fizz of foam at the crest) and a gull far off,
  // a "kee-ow" then two shorter "kyow"s (a sawtooth with a fast vibrato, through a band-pass). An analyser drives the
  // equaliser bars from the real sound
  // -------------------------
  const synthTile = $('[data-or-synth]');
  if (synthTile) {
    const bars = $$('[data-or-eq] i', synthTile);
    let ctx = null;
    let analyser = null;
    let master = null;
    let brown = null;
    let white = null;
    let until = 0;

    // 4 s of noise: brown (deep, the surf's body) or white (the foam)
    const noise = (deep) => {
      const n = ctx.sampleRate * 4;
      const b = ctx.createBuffer(1, n, ctx.sampleRate);
      const d = b.getChannelData(0);
      let l = 0;
      for (let i = 0; i < n; i++) {
        const w = Math.random() * 2 - 1;
        l = (l + 0.02 * w) / 1.02;
        d[i] = deep ? l * 3.5 : w * 0.3;
      }
      return b;
    };
    const filter = (type, f, q) => {
      const x = ctx.createBiquadFilter();
      x.type = type;
      x.frequency.value = f;
      x.Q.value = q;
      return x;
    };

    // the wave rolls in for 1.3 s, crests, and washes out by 3.2 s
    const wave = (t) => {
      const body = ctx.createBufferSource();
      const foam = ctx.createBufferSource();
      const lp = filter('lowpass', 260, 0.3);
      const g = ctx.createGain();
      const fg = ctx.createGain();
      body.buffer = brown;
      foam.buffer = white;
      lp.frequency.setValueAtTime(260, t);
      lp.frequency.exponentialRampToValueAtTime(1100, t + 1.3);
      lp.frequency.setValueAtTime(1100, t + 1.5);
      lp.frequency.exponentialRampToValueAtTime(260, t + 3.2);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.6, t + 1.3);
      g.gain.setValueAtTime(0.6, t + 1.5);
      g.gain.linearRampToValueAtTime(0.0001, t + 3.2);
      fg.gain.setValueAtTime(0, t + 1);
      fg.gain.linearRampToValueAtTime(0.2, t + 1.85);
      fg.gain.linearRampToValueAtTime(0, t + 2.9);
      body.connect(lp).connect(g).connect(master);
      foam.connect(filter('highpass', 2000, 0.7)).connect(filter('lowpass', 6500, 0.7)).connect(fg).connect(master);
      [body, foam].forEach((s) => {
        s.start(t);
        s.stop(t + 3.3);
      });
    };

    // one gull call: rises fast, falls, softened by distance
    const gull = (t0, d, first) => {
      const o = ctx.createOscillator();
      const vib = ctx.createOscillator();
      const depth = ctx.createGain();
      const g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(1100, t0);
      o.frequency.linearRampToValueAtTime(first ? 2050 : 1750, t0 + d * 0.25);
      o.frequency.exponentialRampToValueAtTime(first ? 1000 : 1250, t0 + d);
      vib.frequency.value = 30;
      depth.gain.value = 18;
      vib.connect(depth).connect(o.frequency);
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(0.35, t0 + 0.03);
      g.gain.setValueAtTime(0.35, t0 + d * 0.55);
      g.gain.linearRampToValueAtTime(0, t0 + d);
      o.connect(filter('bandpass', 1700, 1.4)).connect(g).connect(filter('lowpass', 3800, 0.5)).connect(master);
      [o, vib].forEach((s) => {
        s.start(t0);
        s.stop(t0 + d + 0.05);
      });
    };

    const meter = () => {
      if (performance.now() > until) {
        synthTile.classList.remove('is-playing');
        bars.forEach((b) => b.style.removeProperty('--or-h'));
        return;
      }
      const data = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(data);
      bars.forEach((b, i) => b.style.setProperty('--or-h', `${clamp((data[i * 2 + 2] / 255) * 110, 12, 100).toFixed(0)}%`));
      requestAnimationFrame(meter);
    };

    synthTile.addEventListener('click', () => {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!ctx) {
        ctx = new AC();
        analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        master = ctx.createGain();
        master.gain.value = 0.5;
        master.connect(analyser);
        analyser.connect(ctx.destination);
        brown = noise(true);
        white = noise(false);
      }
      if (ctx.state === 'suspended') ctx.resume();
      const t = ctx.currentTime + 0.02;
      wave(t);
      gull(t + 0.9, 0.42, true);
      gull(t + 1.42, 0.24, false);
      gull(t + 1.76, 0.22, false);
      const wasPlaying = performance.now() < until;
      until = performance.now() + 3300;
      synthTile.classList.add('is-playing');
      if (!wasPlaying) meter();
    });
  }

  // -------------------------
  // Classic | Cyber: every switch on the page flips the whole page (accent, fish, cursor). The compare stays where
  // it is: it shows both looks, and only dragging moves it
  // -------------------------
  const cyberSwitches = $$('[data-or-cyber-switch]');
  let field = null;
  let cursor = null;

  function setCyber(on) {
    root.classList.toggle('or-cyber', on);
    cyberSwitches.forEach((s) => s.setAttribute('aria-checked', String(on)));
    if (field) field.setCyber(on);
    if (cursor) cursor.refresh();
    if (trackMap) trackMap.redraw();
  }
  cyberSwitches.forEach((s) => s.addEventListener('click', () => setCyber(s.getAttribute('aria-checked') !== 'true')));

  // -------------------------
  // Tools ladder: drag the score, or let it count up once when the card arrives (until it's touched). The tools sit
  // evenly along the line, so the range is a position (0 to 100) and the points between two tools run linearly
  // from one's threshold to the next
  // -------------------------
  const toolsCard = $('[data-or-tools]');
  if (toolsCard) {
    const range = $('[data-or-tools-range]', toolsCard);
    const score = $('[data-or-tools-score]', toolsCard);
    const fill = $('[data-or-tools-fill]', toolsCard);
    const tools = $$('[data-or-tool]', toolsCard);
    const max = Number(range.max);
    const stops = [[0, 0], ...tools.map((t) => [parseFloat(t.style.getPropertyValue('--or-at')), Number(t.dataset.orTool)])];
    const points = (p) => {
      const i = Math.max(1, stops.findIndex(([at]) => at >= p));
      const [a0, s0] = stops[i - 1];
      const [a1, s1] = stops[i];
      return s0 + ((s1 - s0) * (p - a0)) / (a1 - a0);
    };
    let auto = null;

    const render = (p) => {
      const v = Math.round(points(p));
      score.textContent = v;
      fill.style.setProperty('--or-fill', `${p.toFixed(2)}%`);
      tools.forEach((t) => t.classList.toggle('is-on', v >= Number(t.dataset.orTool)));
      range.setAttribute('aria-valuetext', `${v} points, ${tools.filter((t) => v >= Number(t.dataset.orTool)).length} of 5 tools unlocked`);
    };
    const stopAuto = () => {
      if (auto) auto.kill();
      auto = null;
    };

    range.addEventListener('input', () => render(Number(range.value)));
    ['pointerdown', 'keydown'].forEach((t) => range.addEventListener(t, stopAuto));
    render(Number(range.value));

    // (a guard instead of `once: true`: a once-trigger created below the scroll position kills itself mid-refresh,
    // and in ScrollTrigger 3.12.2 that throws)
    if (hasGsap && motionOK()) {
      let played = false;
      ScrollTrigger.create({
        trigger: toolsCard,
        start: 'top 75%',
        onEnter() {
          if (played) return;
          played = true;
          const o = { v: Number(range.value) };
          auto = gsap.to(o, {
            v: max,
            duration: 3.6,
            ease: 'power1.inOut',
            onUpdate() {
              range.value = o.v;
              render(o.v);
            },
          });
        },
      });
    }
  }

  // -------------------------
  // Radio groups (the difficulty and HUD switches): click, or the arrow keys, with one stop in the tab order
  // -------------------------
  function radios(group, onPick) {
    const items = $$('[role="radio"]', group);
    const pick = (b, focus) => {
      items.forEach((x) => {
        x.setAttribute('aria-checked', String(x === b));
        x.tabIndex = x === b ? 0 : -1;
      });
      if (focus) b.focus();
      onPick(items.indexOf(b));
    };
    items.forEach((b) => b.addEventListener('click', () => pick(b)));
    group.addEventListener('keydown', (e) => {
      const i = items.indexOf(document.activeElement);
      const next = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1 }[e.key];
      if (i < 0 || next === undefined) return;
      e.preventDefault();
      pick(items[(next + items.length) % items.length], true);
    });
  }

  // -------------------------
  // Race gauge: Grand Race's own speed rules (race() in the game's game.js) for the fish picked in The shoal. Hold
  // Gas (pointer, or Space / Enter on the focused button) to climb to top speed; let go and the water drags you back
  // to a cruise at 35% of it; hold Slow to flare the fins and drop harder, down to 20%; hold Nitro to pass top speed
  // while the tank lasts (gas beats slow, nitro beats both); a nitro cell adds 40%. It runs only while it is on screen
  // and something is changing
  // -------------------------
  const throttleCard = $('[data-or-throttle]');
  if (throttleCard) {
    const vEl = $('[data-or-gauge-v]', throttleCard);
    const stateEl = $('[data-or-gauge-state]', throttleCard);
    const fishEl = $('[data-or-gauge-fish]', throttleCard);
    const fillEl = $('[data-or-gauge-fill]', throttleCard);
    const markEl = $('[data-or-gauge-mark]', throttleCard);
    const cells = $$('[data-or-gauge-cells] i', throttleCard);
    const tankEl = $('[data-or-gauge-tank]', throttleCard);
    const live = $('[data-or-gauge-live]', throttleCard);
    const IDLE = 0.35;
    const DRAG = (v) => 6 + v * 0.09;
    const SLOW = 14;
    const CRAWL = 0.2;
    const throttle = (ac, v, top) => ac * 0.45 * Math.max(0.2, 1 - (0.55 * v) / top);
    const hold = { gas: false, slow: false, nitro: false };
    let s = FISH[0].s;
    let v = 0;
    let tank = 1;
    let last = 0;
    let running = false;
    let visible = false;

    const render = () => {
      const top = topMs(s);
      const max = top * nitroMul(s);
      const nitroOn = hold.nitro && tank > 0;
      vEl.textContent = Math.round(v * KMH);
      fillEl.style.setProperty('--or-fill', `${((v / max) * 100).toFixed(2)}%`);
      markEl.style.setProperty('--or-at', `${((top / max) * 100).toFixed(2)}%`);
      cells.forEach((c, k) => c.classList.toggle('is-on', tank * 10 > k + 0.01));
      tankEl.textContent = `${Math.round(tank * 100)}%`;
      throttleCard.classList.toggle('is-nitro', nitroOn);
      stateEl.textContent = nitroOn ? '· nitro!' : hold.gas ? '· gas' : hold.slow ? '· slowing' : v > top * IDLE + 0.3 ? '· easing off' : '· cruising';
    };

    const step = (dt) => {
      const top = topMs(s);
      const ac = (20 + 6 * s[1]) * 0.7;
      const idle = top * IDLE;
      if (hold.nitro && tank > 0) {
        v = Math.min(top * nitroMul(s), v + ac * 2.2 * dt);
        const was = tank;
        tank = Math.max(0, tank - dt / nitroT(s));
        if (was > 0 && tank === 0) live.textContent = 'Nitro tank empty';
      } else if (hold.gas) v = v < top ? Math.min(top, v + throttle(ac, v, top) * dt) : Math.max(top, v - 18 * dt);
      else if (hold.slow) v = Math.max(Math.min(v, top * CRAWL), v - (DRAG(v) + SLOW) * dt);
      else v = v > idle ? Math.max(idle, v - DRAG(v) * dt) : Math.min(idle, v + ac * 0.3 * dt);
    };

    const settled = () => !hold.gas && !hold.slow && !hold.nitro && Math.abs(v - topMs(s) * IDLE) < 0.01;
    const tick = (now) => {
      step(Math.min(0.05, (now - last) / 1000));
      last = now;
      render();
      if (settled() || !visible) {
        running = false;
        return;
      }
      requestAnimationFrame(tick);
    };
    const run = () => {
      if (running || !visible) return;
      running = true;
      last = performance.now();
      requestAnimationFrame(tick);
    };

    $$('[data-or-pedal]', throttleCard).forEach((b) => {
      const k = b.dataset.orPedal;
      if (k === 'cell') {
        b.addEventListener('click', () => {
          tank = Math.min(1, tank + 0.4);
          live.textContent = `Nitro tank ${Math.round(tank * 100)}%`;
          render();
          run();
        });
        return;
      }
      const set = (on) => {
        if (hold[k] === on) return;
        hold[k] = on;
        b.setAttribute('aria-pressed', String(on));
        render();
        run();
      };
      b.addEventListener('pointerdown', (e) => {
        if (e.button) return;
        e.preventDefault();
        try {
          b.setPointerCapture(e.pointerId);
        } catch (_) {
          // a pointer the browser no longer tracks: the hold still works, it just isn't captured
        }
        set(true);
      });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => b.addEventListener(t, () => set(false)));
      b.addEventListener('keydown', (e) => {
        if (e.key !== ' ' && e.key !== 'Enter') return;
        e.preventDefault();
        set(true);
      });
      b.addEventListener('keyup', (e) => {
        if (e.key === ' ' || e.key === 'Enter') set(false);
      });
      b.addEventListener('blur', () => set(false));
      b.addEventListener('contextmenu', (e) => e.preventDefault());
    });

    gaugeFish = (i) => {
      s = FISH[i].s;
      fishEl.textContent = FISH[i].name;
      v = Math.min(v, topMs(s) * nitroMul(s));
      render();
      run();
    };

    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      run();
    }).observe(throttleCard);
    render();
  }

  // -------------------------
  // Hazards: the game's difficulty table (DF2 in its config.js). Each level's mix names the kinds that can come out;
  // a kind is new at the first level that has it (from level II on), and a race uses the level II set. Obstacles
  // stand in slots at least gm metres apart (rg in a race); the threat, the share of slots in use, climbs from s to
  // the level's cap (rc in a race) by the end of lap 2. Each chip carries both looks' names and CSS shows the one
  // for this page's look
  // -------------------------
  const hazards = $('[data-or-hazards]');
  if (hazards) {
    const KINDS = [
      ['Pufferfish', 'Data blocks', 'bi-octagon-fill', '#ff5a5a'],
      ['Rock spires', 'Pylons', 'bi-arrow-bar-up', '#b48cff'],
      ['Sea nettles', 'Neon mines', 'bi-asterisk', '#ffa040'],
      ['Moray eels', 'Laser lances', 'bi-lightning-fill', '#ff4f8a'],
      ['Reef arches', 'Hex barriers', 'bi-bullseye', '#45f0a0'],
    ];
    const DIFF = [
      { s: 0, cap: [35, 42, 50, 58], gm: [130, 120, 110, 100], rc: 45, rg: 150,
        mix: [[1, 0, 0, 0, 0], [1, 0.35, 0, 0, 0], [1, 0.35, 0.35, 0, 0], [1, 0.4, 0.4, 0, 0.25]], hit: '65%', size: '×0.8', move: '×0.6',
        note: 'Few, smaller obstacles, far apart, that build up slowly. Impacts cost less speed.' },
      { s: 8, cap: [45, 55, 65, 75], gm: [110, 100, 92, 85], rc: 65, rg: 120,
        mix: [[1, 0.5, 0, 0, 0], [1, 0.5, 0.4, 0, 0], [1, 0.5, 0.4, 0.35, 0], [1, 0.5, 0.4, 0.35, 0.3]], hit: '50%', size: '×1.0', move: '×1.0',
        note: 'The intended challenge: obstacles build up over the laps, and a new kind joins at every level.' },
      { s: 20, cap: [60, 72, 85, 95], gm: [92, 85, 78, 72], rc: 85, rg: 95,
        mix: [[1, 0.6, 0.5, 0, 0], [1, 0.6, 0.5, 0.45, 0], [1, 0.6, 0.5, 0.45, 0.35], [0.8, 0.6, 0.6, 0.55, 0.5]], hit: '40%', size: '×1.15', move: '×1.4',
        note: 'More, bigger and faster obstacles, some out from the start. Gate gaps turn and impacts cost more speed.' },
    ];
    const ROMAN = ['I', 'II', 'III', 'IV'];
    const ladder = $('[data-or-hz-ladder]', hazards);
    const note = $('[data-or-hz-note]', hazards);
    const start = $('[data-or-hz-start]', hazards);
    const hit = $('[data-or-hz-hit]', hazards);
    const size = $('[data-or-hz-size]', hazards);
    const move = $('[data-or-hz-move]', hazards);

    const chip = (k, isNew) => {
      const [classic, cyber, icon, colour] = KINDS[k];
      return `<span class="or-hz${isNew ? ' is-new' : ''}" style="--or-hz: ${colour}"><i class="bi ${icon}" aria-hidden="true"></i><span class="or-if-classic">${classic}</span><span class="or-if-cyber">${cyber}</span>${isNew ? '<span class="visually-hidden"> (new)</span>' : ''}</span>`;
    };
    const row = (D, L, race) => `<li${race ? ' class="is-race"' : ''}><span class="or-hz-lv font-monospace">${race ? 'Race' : `Level ${ROMAN[L]}`}</span>`
      + `<span class="or-hz-chips">${D.mix[L].map((w, k) => (w ? chip(k, !race && L > 0 && !D.mix[L - 1][k]) : '')).join('')}</span>`
      + `<span class="or-hz-n font-monospace">up to <b>${race ? D.rc : D.cap[L]}%</b> &middot; ${race ? D.rg : D.gm[L]} m apart</span></li>`;

    radios($('[data-or-hz-diff]', hazards), (d) => {
      const D = DIFF[d];
      ladder.innerHTML = [0, 1, 2, 3].map((L) => row(D, L, false)).join('') + row(D, 1, true);
      note.textContent = D.note;
      start.textContent = `${D.s}%`;
      hit.textContent = D.hit;
      size.textContent = D.size;
      move.textContent = D.move;
      if (motionOK()) {
        ladder.classList.remove('is-fresh');
        void ladder.offsetWidth;
        ladder.classList.add('is-fresh');
      }
    });
  }

  // -------------------------
  // Build: the HUD capture of either mode, with its caption
  // -------------------------
  const hud = $('[data-or-hud]');
  if (hud) {
    const panes = $$('[data-or-hud-pane]', hud);
    radios($('[data-or-hud-switch]', hud), (i) => panes.forEach((p) => (p.hidden = Number(p.dataset.orHudPane) !== i)));
  }

  // -------------------------
  // The shoal: the roster is a tablist over one card. Picking a fish fills the card (its portrait in both looks;
  // CSS shows the page's), its stats, race numbers and ability, swims the new portrait in, and hands the fish to
  // the race gauge
  // -------------------------
  const roster = $('[data-or-roster]');
  const fishPanel = $('[data-or-fish-panel]');
  if (roster && fishPanel) {
    const btns = $$('[role="tab"]', roster);
    const out = (k) => $(`[data-or-f="${k}"]`, fishPanel);
    const pics = $$('[data-or-fish-pic]', fishPanel);
    const stats = $$('[data-or-fish-stats] > div', fishPanel);

    const fill = (i) => {
      const f = FISH[i];
      fishPanel.style.setProperty('--or-fc', f.c);
      fishPanel.setAttribute('aria-labelledby', btns[i].id);
      pics.forEach((p) => {
        const look = p.dataset.orFishPic;
        p.src = `img/fish/${f.slug}-${look}.webp`;
        p.alt = look === 'cyber' ? `${f.name} in neon, side view` : `${f.name}, side view`;
      });
      out('no').textContent = `${String(i + 1).padStart(2, '0')} / ${FISH.length}`;
      out('kick').textContent = f.kick;
      out('name').textContent = f.name;
      out('sci').textContent = f.sci;
      out('desc').textContent = f.desc;
      out('icon').className = `bi ${f.ab[1]}`;
      out('ab').textContent = f.ab[0];
      out('abd').textContent = f.ab[2];
      stats.forEach((d, k) => {
        d.style.setProperty('--or-v', f.s[k]);
        $('b', d).textContent = f.s[k];
      });
      out('top').textContent = Math.round(topMs(f.s) * KMH);
      out('nitro').textContent = `+${Math.round((nitroMul(f.s) - 1) * 100)}`;
      out('tank').textContent = nitroT(f.s).toFixed(1);
      if (motionOK()) {
        fishPanel.classList.remove('is-fresh');
        void fishPanel.offsetWidth;
        fishPanel.classList.add('is-fresh');
      }
      if (gaugeFish) gaugeFish(i);
    };

    const select = tabs(roster, (tab) => fill(btns.indexOf(tab)));
    pickFish = (i) => select(btns[i]);
  }

  // -------------------------
  // Compare: starts half and half and the range sets the split; it sweeps once and back to 50% to show it can move
  // (motion allowed, until it's touched)
  // -------------------------
  const compare = $('[data-or-compare]');
  if (compare) {
    const range = $('[data-or-compare-range]', compare);
    let sweep = null;
    const set = (v) => {
      range.value = v;
      compare.style.setProperty('--or-split', `${v}%`);
    };
    const stop = () => {
      if (sweep) sweep.kill();
      sweep = null;
    };
    range.addEventListener('input', () => set(Number(range.value)));
    ['pointerdown', 'keydown'].forEach((t) => range.addEventListener(t, stop));

    if (hasGsap && motionOK()) {
      let hinted = false;
      ScrollTrigger.create({
        trigger: compare,
        start: 'top 70%',
        onEnter() {
          if (hinted || sweep) return;
          hinted = true;
          const o = { v: 50 };
          sweep = gsap.timeline({ onUpdate: () => set(o.v) })
            .to(o, { v: 22, duration: 0.9, ease: 'sine.inOut' })
            .to(o, { v: 78, duration: 1.3, ease: 'sine.inOut' })
            .to(o, { v: 50, duration: 0.9, ease: 'sine.inOut' });
        },
      });
    }
  }

  // -------------------------
  // Track map: the picked route from above, coloured by depth, traced on when picked. While the fish school
  // isn't there (no WebGL, reduced motion) one racer runs the line instead
  // -------------------------
  let trackMap = null;
  const stage = $('[data-or-track-stage]');

  function mapCanvas(canvas) {
    const g = canvas.getContext('2d');
    let index = 0;
    let drawn = 1;
    let w = 0;
    let h = 0;
    let racer = 0;
    let visible = false;

    const size = () => {
      const r = canvas.getBoundingClientRect();
      const d = Math.min(2, window.devicePixelRatio || 1);
      w = r.width;
      h = r.height;
      canvas.width = Math.max(1, Math.round(w * d));
      canvas.height = Math.max(1, Math.round(h * d));
      g.setTransform(d, 0, 0, d, 0, 0);
    };

    const draw = () => {
      const tr = TRACKS[index];
      const fit = fitRoute(tr, w, h, ROUTE_PAD);
      const deep = hexRgb(cssVar('--or-accent-2'));
      const mid = hexRgb(cssVar('--or-accent'));
      const high = hexRgb(cssVar('--or-accent-3'));
      const colour = (y) => {
        const k = clamp(y / MAX_DEPTH, -1, 1);
        const [a, b, t] = k < 0 ? [deep, mid, k + 1] : [mid, high, k];
        return a.map((c, i) => Math.round(c + (b[i] - c) * t));
      };
      g.clearRect(0, 0, w, h);
      g.lineCap = 'round';
      const n = Math.floor(SAMPLES * drawn);

      // a soft glow under the whole route, then the route in segments, each in the colour of its depth
      g.strokeStyle = `rgba(${mid.join(',')}, 0.07)`;
      g.lineWidth = 16;
      g.beginPath();
      for (let i = 0; i <= n; i++) {
        const [x, y] = fit(tr.pts[i % SAMPLES]);
        if (i) g.lineTo(x, y);
        else g.moveTo(x, y);
      }
      g.stroke();

      g.lineWidth = 2;
      for (let i = 0; i < n; i++) {
        const a = fit(tr.pts[i]);
        const b = fit(tr.pts[(i + 1) % SAMPLES]);
        g.strokeStyle = `rgba(${colour(tr.pts[i][1]).join(',')}, 0.85)`;
        g.beginPath();
        g.moveTo(a[0], a[1]);
        g.lineTo(b[0], b[1]);
        g.stroke();
      }

      // the start line: a short bar across the route at u = 0
      const s0 = fit(tr.pts[0]);
      const s1 = fit(tr.pts[2]);
      const ang = Math.atan2(s1[1] - s0[1], s1[0] - s0[0]) + Math.PI / 2;
      g.strokeStyle = '#fff';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(s0[0] - Math.cos(ang) * 9, s0[1] - Math.sin(ang) * 9);
      g.lineTo(s0[0] + Math.cos(ang) * 9, s0[1] + Math.sin(ang) * 9);
      g.stroke();

      if (!(field && field.ready) && drawn >= 1) {
        const [x, y] = fit(routeAt(tr, racer));
        g.fillStyle = `rgb(${high.join(',')})`;
        g.shadowColor = `rgb(${high.join(',')})`;
        g.shadowBlur = 12;
        g.beginPath();
        g.arc(x, y, 4.5, 0, TAU);
        g.fill();
        g.shadowBlur = 0;
      }
    };

    const tick = () => {
      if (!visible || (field && field.ready)) return;
      racer = (racer + 1 / 60 / 9) % 1;
      draw();
      requestAnimationFrame(tick);
    };

    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      if (visible && motionOK() && !(field && field.ready)) tick();
    }).observe(canvas);
    // the map runs as tall as the column beside it, so it refits whenever its own size changes
    const refit = () => {
      size();
      draw();
    };
    if (window.ResizeObserver) new ResizeObserver(refit).observe(canvas);
    else window.addEventListener('resize', refit);
    refit();

    return {
      set(i) {
        index = i;
        if (hasGsap && motionOK()) {
          const o = { k: 0 };
          gsap.to(o, { k: 1, duration: 1.2, ease: 'expo.out', onUpdate: () => { drawn = o.k; draw(); } });
        } else draw();
      },
      redraw: draw,
    };
  }

  // the picked track side on: its height over one lap against the deepest any track goes, morphing from the last
  function depthProfile(path) {
    const N = 96;
    const lines = TRACKS.map((tr) => Array.from({ length: N }, (_, j) => 30 - (routeAt(tr, j / (N - 1))[1] / MAX_DEPTH) * 26));
    let cur = lines[0].slice();
    const draw = () => path.setAttribute('d', cur.map((y, j) => `${j ? 'L' : 'M'}${((j / (N - 1)) * 300).toFixed(1)} ${y.toFixed(2)}`).join(''));
    draw();
    return (i) => {
      const from = cur.slice();
      const lerp = (k) => {
        cur = from.map((y, j) => y + (lines[i][j] - y) * k);
        draw();
      };
      if (hasGsap && motionOK()) {
        const o = { k: 0 };
        gsap.to(o, { k: 1, duration: 0.9, ease: 'expo.inOut', onUpdate: () => lerp(o.k) });
      } else lerp(1);
    };
  }

  if (stage) {
    trackMap = mapCanvas($('[data-or-track-map]', stage));
    const profilePath = $('[data-or-track-profile]');
    const profile = profilePath ? depthProfile(profilePath) : null;
    const list = $('[data-or-track-tabs]');
    const climb = $('[data-or-track-climb]');
    const bend = $('[data-or-track-bend]');
    tabs(list, (tab) => {
      const i = Number(tab.dataset.orTrack);
      climb.textContent = TRACKS[i].climb;
      if (bend) bend.textContent = TRACKS[i].bend;
      trackMap.set(i);
      if (profile) profile(i);
      if (field) field.setTrack(i);
    });
  }

  // -------------------------
  // Maker: the sonar. The sweep turns (once in 6 s, while the scope is on screen); a contact flares as it passes
  // and fades over the turn, and the readout follows the sweep from contact to contact. Picking one (click, or the
  // arrow keys) spins the sweep onto it and the readout holds it a while; pointing at the scope or the readout, or
  // focus on a contact, holds it too. A click also sounds a soft ping, so the page never makes a sound on its own
  // -------------------------
  const sonar = $('[data-or-sonar]');
  if (sonar) {
    const sweep = $('[data-or-sonar-sweep]', sonar);
    const list = $('[data-or-sonar-tabs]', sonar);
    const readout = $('[data-or-readout]');
    const blips = $$('[role="tab"]', list);
    const brg = blips.map((b) => parseFloat(b.style.getPropertyValue('--b')) || 0);
    const SPEED = 60; // degrees a second
    const HOLD = 7000;
    const sw = { a: motionOK() ? brg[0] - 50 : brg[0] };
    let drawn = sw.a;
    let hold = 0;
    let over = false;
    let focused = false;
    let spinning = false;
    let auto = false;
    let raf = 0;
    let last = 0;
    let audio = null;

    // the sweep reaches a contact: it pings and, unless something holds the readout, the readout moves to it
    const contact = (i) => {
      const b = blips[i];
      b.classList.remove('is-ping');
      void b.offsetWidth; // restart the ring
      b.classList.add('is-ping');
      if (spinning || over || focused || performance.now() < hold) return;
      auto = true;
      select(b);
      auto = false;
    };

    const draw = () => {
      sweep.style.transform = `rotate(${sw.a}deg)`;
      blips.forEach((b, i) => {
        const since = (((sw.a - brg[i]) % 360) + 360) % 360; // degrees since the sweep passed it
        b.style.setProperty('--or-glow', Math.max(0, 1 - since / 300).toFixed(3));
        if (Math.floor((sw.a - brg[i]) / 360) > Math.floor((drawn - brg[i]) / 360)) contact(i);
      });
      drawn = sw.a;
    };

    // a pick: the sweep spins forward onto the contact (pinging it as it arrives) and the readout holds it
    const lockOn = (i) => {
      hold = performance.now() + HOLD;
      const to = sw.a + ((((brg[i] - sw.a) % 360) + 360) % 360) + 0.5;
      if (!hasGsap || !motionOK()) {
        sw.a = to;
        draw();
        return;
      }
      spinning = true;
      gsap.killTweensOf(sw);
      gsap.to(sw, { a: to, duration: 0.9, ease: 'power3.out', onUpdate: draw, onComplete: () => (spinning = false) });
    };

    const select = tabs(list, (tab) => {
      if (!auto) lockOn(blips.indexOf(tab));
    });

    // a sonar ping and its echo, quiet
    const ping = () => {
      try {
        audio = audio || new (window.AudioContext || window.webkitAudioContext)();
        const t = audio.currentTime;
        [[0, 0.05], [0.34, 0.018]].forEach(([d, v]) => {
          const o = audio.createOscillator();
          const g = audio.createGain();
          o.type = 'sine';
          o.frequency.setValueAtTime(1480, t + d);
          o.frequency.exponentialRampToValueAtTime(1300, t + d + 0.7);
          g.gain.setValueAtTime(0.0001, t + d);
          g.gain.exponentialRampToValueAtTime(v, t + d + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.8);
          o.connect(g).connect(audio.destination);
          o.start(t + d);
          o.stop(t + d + 0.85);
        });
      } catch (err) {
        // no Web Audio: the pick is silent
      }
    };
    // detail is 0 when Enter or Space clicks the button
    blips.forEach((b) => b.addEventListener('click', (e) => e.detail && ping()));

    [sonar, readout].forEach((el) => {
      if (!el) return;
      el.addEventListener('pointerenter', () => (over = true));
      el.addEventListener('pointerleave', () => {
        over = false;
        hold = Math.max(hold, performance.now() + 1500);
      });
    });
    list.addEventListener('focusin', () => (focused = true));
    list.addEventListener('focusout', (e) => {
      if (!list.contains(e.relatedTarget)) focused = false;
    });

    draw();
    if (motionOK()) {
      const frame = (now) => {
        raf = requestAnimationFrame(frame);
        const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
        last = now;
        if (!spinning) sw.a += SPEED * dt;
        draw();
      };
      new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting && !raf) {
          last = 0;
          raf = requestAnimationFrame(frame);
        } else if (!entry.isIntersecting && raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      }).observe(sonar);
    }
  }

  // -------------------------
  // Cards: the pool of light follows the pointer
  // -------------------------
  $$('[data-or-glow]').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--or-gx', `${e.clientX - r.left}px`);
      card.style.setProperty('--or-gy', `${e.clientY - r.top}px`);
    });
  });

  // -------------------------
  // Nav: the section crossing the middle of the screen is lit in the header and the tab bar (none over the hero
  // or the launch card); the bar under the header fills as you scroll
  // -------------------------
  const navLinks = $$('[data-or-nav]');
  const navIO = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((a) => a.classList.toggle('active', !!entry.target.id && a.getAttribute('href') === `#${entry.target.id}`));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main > section').forEach((s) => navIO.observe(s));

  const progress = $('[data-or-progress]');
  if (progress) {
    if (hasGsap) {
      gsap.to(progress, { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });
    } else {
      const upd = () => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        progress.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
      };
      window.addEventListener('scroll', upd, { passive: true });
      upd();
    }
  }

  // -------------------------
  // Scroll reveals: headings, cards and frames rise in once (toggleActions, not `once: true`, as above); the
  // maker's numbers count up; the fin on the launch card draws itself
  // -------------------------
  if (hasGsap && motionOK()) {
    const PLAY = 'play none none none';
    $$('[data-or-reveal]').forEach((el) => {
      gsap.from(el, { autoAlpha: 0, y: 40, duration: 1.1, ease: 'expo.out', clearProps: 'transform', scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: PLAY } });
    });
    $$('[data-or-stagger]').forEach((el) => {
      gsap.from(el.children, { autoAlpha: 0, y: 50, duration: 1, ease: 'expo.out', stagger: 0.12, clearProps: 'transform', scrollTrigger: { trigger: el, start: 'top 85%', toggleActions: PLAY } });
    });
    $$('[data-or-tally]').forEach((el) => {
      const o = { v: 0 };
      let done = false;
      ScrollTrigger.create({
        trigger: el,
        start: 'top 90%',
        onEnter() {
          if (done) return;
          done = true;
          gsap.to(o, { v: Number(el.dataset.orTally), duration: 1.6, ease: 'power3.out', onUpdate: () => (el.textContent = Math.round(o.v).toLocaleString('en')) });
        },
      });
    });
    const glyph = $('[data-or-draw]');
    if (glyph) {
      glyph.style.setProperty('--or-dash', '70');
      glyph.style.setProperty('--or-dash-off', '70');
      const o = { v: 70 };
      gsap.to(o, { v: 0, duration: 2, ease: 'power2.inOut', scrollTrigger: { trigger: glyph, start: 'top 85%', toggleActions: PLAY }, onUpdate: () => glyph.style.setProperty('--or-dash-off', o.v.toFixed(2)) });
    }
  }

  // -------------------------
  // Hero intro: the headline rises out of its lines, the rest floats up, and the numbers count in (the 0 counts
  // down to it)
  // -------------------------
  function countUp() {
    $$('[data-or-count]').forEach((el, i) => {
      const end = Number(el.textContent);
      if (!hasGsap || !motionOK()) return;
      const o = { v: end === 0 ? 12 : 0 };
      gsap.to(o, { v: end, duration: 1.4, delay: i * 0.08, ease: 'power3.out', onUpdate: () => (el.textContent = Math.round(o.v)) });
    });
  }

  function heroIntro() {
    const rise = $$('[data-or-rise]');
    const items = $$('[data-or-hero]');
    if (field) field.gather();
    if (!hasGsap || !motionOK()) {
      unhideHero();
      return;
    }
    gsap.set(rise, { yPercent: 110 });
    gsap.set(items, { autoAlpha: 0, y: 24 });
    unhideHero();
    gsap.timeline({ defaults: { ease: 'expo.out' } })
      .to(rise, { yPercent: 0, duration: 1.4, stagger: 0.12 })
      .to(items, { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.1 }, 0.35)
      .add(countUp, 0.8);
  }

  // -------------------------
  // Footer typer: the names type in and out in turn (motion allowed)
  // -------------------------
  const typer = $('[data-or-typer]');
  if (typer && motionOK()) {
    const out = $('[data-or-typer-text]', typer);
    const names = typer.dataset.orTyper.split('|');
    let n = 0;
    let c = names[0].length;
    let dir = -1;
    setTimeout(function step() {
      const name = names[n];
      c += dir;
      out.textContent = name.slice(0, c);
      let wait = dir < 0 ? 45 : 85;
      if (dir < 0 && c <= 0) {
        n = (n + 1) % names.length;
        dir = 1;
        wait = 300;
      } else if (dir > 0 && c >= names[n].length) {
        dir = -1;
        wait = 2600;
      }
      setTimeout(step, wait);
    }, 3000);
  }

  // -------------------------
  // Fish school (three.js, one fixed canvas behind the page). Every fish steers towards a target of its own:
  // - swirl: a bait ball turning beside the section's copy; the ball leans towards the pointer
  // - flee / drift: a wide, lazy loop across the screen; the pointer is the shark, and fish near it bolt away
  // - track: a stream along the picked route, lined up with the map drawn in the Tracks frame
  // A click is a lunge: the fish around it scatter. It renders only while the tab is visible; if three.js
  // can't load, the canvas simply goes
  // -------------------------
  function fishSchool(canvas) {
    const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
    const state = { scene: 'swirl', el: null, track: 0, cyber: root.classList.contains('or-cyber'), gathered: false };
    const api = {
      ready: false,
      setScene(name, el) {
        state.scene = name;
        state.el = el;
      },
      setTrack(i) {
        state.track = i;
      },
      setCyber(on) {
        state.cyber = on;
        if (impl) impl.recolour();
      },
      lunge(x, y) {
        if (impl) impl.lunge(x, y);
      },
      gather() {
        state.gathered = true;
      },
    };
    let impl = null;

    import(THREE_URL)
      .then((THREE) => {
        impl = buildSchool(THREE, canvas, state);
        if (!impl) throw new Error('no WebGL');
        api.ready = true;
        if (trackMap) trackMap.redraw();
      })
      .catch(() => canvas.remove());

    return api;
  }

  function buildSchool(THREE, canvas, state) {
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    } catch (e) {
      return null;
    }
    const small = window.innerWidth < 768;
    const COUNT = small ? 150 : 320;
    const DIST = 40; // camera distance to the z = 0 plane the page is mapped onto
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setClearColor(0x000000, 0);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
    camera.position.set(0, 0, DIST);
    let W = 1;
    let H = 1;
    let hw = 1; // half the visible width / height at z = 0, in world units
    let hh = 1;

    const resize = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
      hh = Math.tan(THREE.MathUtils.degToRad(20)) * DIST;
      hw = hh * camera.aspect;
    };
    resize();
    window.addEventListener('resize', resize);

    // screen px -> world on the z = 0 plane; depth z keeps the same screen spot
    const toWorld = (x, y, z = 0, out = new THREE.Vector3()) => {
      const k = (DIST - z) / DIST;
      return out.set(((x / W) * 2 - 1) * hw * k, (1 - (y / H) * 2) * hh * k, z);
    };

    // ---- one fish: head along +z, about one unit long. A body, a forked tail and a dorsal fin ----
    const geo = (() => {
      // the body keeps the sphere's smooth normals; each fin is flat, with its face normal
      const body = new THREE.SphereGeometry(0.5, 14, 10).toNonIndexed();
      body.scale(0.3, 0.4, 1);
      const pos = Array.from(body.attributes.position.array);
      const nor = Array.from(body.attributes.normal.array);
      const fin = new Array(pos.length / 3).fill(0);
      const a = new THREE.Vector3();
      const b = new THREE.Vector3();
      const c = new THREE.Vector3();
      const tri = (...v) => {
        a.fromArray(v, 0);
        b.fromArray(v, 3).sub(a);
        c.fromArray(v, 6).sub(a);
        const n = b.cross(c).normalize();
        pos.push(...v);
        nor.push(n.x, n.y, n.z, n.x, n.y, n.z, n.x, n.y, n.z);
        fin.push(1, 1, 1);
      };
      tri(0, 0, -0.4, 0, 0.32, -0.8, 0, 0, -0.64);
      tri(0, 0, -0.4, 0, 0, -0.64, 0, -0.32, -0.8);
      tri(0, 0.17, 0.08, 0, 0.42, -0.14, 0, 0.15, -0.26);
      tri(0.12, -0.08, 0.15, 0.36, -0.2, -0.05, 0.12, -0.12, 0);
      tri(-0.12, -0.08, 0.15, -0.12, -0.12, 0, -0.36, -0.2, -0.05);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('aFin', new THREE.Float32BufferAttribute(fin, 1));
      return g;
    })();

    const seed = new Float32Array(COUNT);
    const gold = new Float32Array(COUNT);
    const beat = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i++) {
      seed[i] = Math.random();
      gold[i] = Math.random() < 0.14 ? 1 : 0;
    }
    geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 1));
    geo.setAttribute('aGold', new THREE.InstancedBufferAttribute(gold, 1));
    const beatAttr = new THREE.InstancedBufferAttribute(beat, 1);
    beatAttr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aBeat', beatAttr);

    const uni = {
      uT: { value: 0 },
      uCyber: { value: state.cyber ? 1 : 0 },
      uDim: { value: 0 },
      uAccent: { value: new THREE.Color() },
      uAccent3: { value: new THREE.Color() },
      uBg: { value: new THREE.Color('#000e23') },
    };

    // Classic: countershaded like a real fish (dark back, silver belly; one in seven golden) with a rim of light.
    // Cyber: a dark body with a neon rim in the page's two accents. Distant and dimmed fish fade into the water
    const mat = new THREE.ShaderMaterial({
      uniforms: uni,
      side: THREE.DoubleSide,
      vertexShader: `
        uniform float uT;
        attribute float aSeed, aGold, aBeat, aFin;
        varying vec3 vN, vV;
        varying float vY, vGold, vFin, vFog;
        void main() {
          vec3 p = position;
          float k = smoothstep(0.25, -0.8, p.z);
          p.x += sin(p.z * 5.0 - uT * (7.0 + aBeat * 9.0) - aSeed * 6.2832) * 0.13 * k;
          mat4 mi = modelViewMatrix * instanceMatrix;
          vec4 mv = mi * vec4(p, 1.0);
          vN = normalize(mat3(mi) * normal);
          vV = normalize(-mv.xyz);
          vY = position.y;
          vGold = aGold;
          vFin = aFin;
          vFog = smoothstep(36.0, 56.0, -mv.z);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform float uCyber, uDim;
        uniform vec3 uAccent, uAccent3, uBg;
        varying vec3 vN, vV;
        varying float vY, vGold, vFin, vFog;
        void main() {
          vec3 n = normalize(vN);
          if (!gl_FrontFacing) n = -n;
          float fr = pow(1.0 - abs(dot(n, normalize(vV))), 2.0);
          float light = 0.5 + 0.6 * clamp(n.y * 0.7 + 0.45, 0.0, 1.0);
          vec3 back = mix(vec3(0.1, 0.24, 0.34), vec3(0.85, 0.58, 0.05), vGold);
          vec3 belly = mix(vec3(0.84, 0.91, 0.95), vec3(1.0, 0.88, 0.42), vGold);
          vec3 c = mix(belly, back, smoothstep(-0.12, 0.14, vY));
          c = mix(c, back * 1.3, vFin * 0.55) * light + uAccent * fr * 0.5;
          vec3 neon = mix(uAccent, uAccent3, vGold);
          vec3 cy = vec3(0.01, 0.02, 0.05) + neon * (fr * 1.7 + 0.1 + vFin * 0.35);
          c = mix(c, cy, uCyber);
          c = mix(c, uBg, clamp(vFog * 0.7 + uDim * 0.6, 0.0, 0.85));
          gl_FragColor = vec4(c, 1.0 - uDim * 0.3);
        }`,
    });

    const fish = new THREE.InstancedMesh(geo, mat, COUNT);
    fish.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    fish.frustumCulled = false;
    scene.add(fish);

    // ---- marine snow: slow specks drifting down through the whole view, for depth ----
    const SNOW = small ? 260 : 520;
    const snowPos = new Float32Array(SNOW * 3);
    for (let i = 0; i < SNOW; i++) {
      snowPos[i * 3] = (Math.random() - 0.5) * 70;
      snowPos[i * 3 + 1] = (Math.random() - 0.5) * 40;
      snowPos[i * 3 + 2] = -25 + Math.random() * 40;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
    const snow = new THREE.Points(snowGeo, new THREE.ShaderMaterial({
      uniforms: { uT: uni.uT, uCyber: uni.uCyber, uAccent: uni.uAccent, uAccent3: uni.uAccent3, uPR: { value: renderer.getPixelRatio() } },
      transparent: true,
      depthWrite: false,
      vertexShader: `
        uniform float uT, uPR;
        varying float vA, vR;
        void main() {
          vec3 p = position;
          float r = fract(sin(dot(p.xz, vec2(12.9898, 78.233))) * 43758.5453);
          p.y = mod(p.y + 20.0 - uT * (0.25 + r * 0.5), 40.0) - 20.0;
          p.x += sin(uT * 0.3 + r * 30.0) * 0.8;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vA = (0.18 + 0.32 * r) * smoothstep(80.0, 30.0, -mv.z);
          vR = r;
          gl_PointSize = (1.2 + 2.4 * r) * uPR * 34.0 / -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform float uCyber;
        uniform vec3 uAccent, uAccent3;
        varying float vA, vR;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          vec3 c = mix(vec3(0.75, 0.9, 0.95), mix(uAccent, uAccent3, step(0.5, vR)), uCyber);
          gl_FragColor = vec4(c, vA * (1.0 - d * 2.0));
        }`,
    }));
    snow.frustumCulled = false;
    scene.add(snow);

    // ---- the school: per fish position, velocity, heading and its own orbit / lane / lap ----
    const F = Array.from({ length: COUNT }, (_, i) => ({
      p: new THREE.Vector3((Math.random() < 0.5 ? -1 : 1) * (30 + Math.random() * 20), (Math.random() - 0.5) * 30, -10 + Math.random() * 10),
      v: new THREE.Vector3(),
      dir: new THREE.Vector3(0, 0, 1),
      size: 0.7 + Math.random() * 0.6 + (gold[i] ? 0.15 : 0),
      phase: Math.random() * TAU,
      orbit: 0.35 + Math.random() * 0.65, // radius share of the bait ball / loop
      tilt: (Math.random() - 0.5) * 2,
      depth: -6 + Math.random() * 9,
      speed: 0.82 + Math.random() * 0.36,
      lane: (Math.random() - 0.5) * 2,
      agility: 2.2 + Math.random() * 1.6,
    }));

    const SCENES = {
      swirl: { dim: 0, scale: 1, flee: 0.35 },
      flee: { dim: 0.32, scale: 0.8, flee: 1 },
      drift: { dim: 0.7, scale: 0.75, flee: 0.45 },
      track: { dim: 0, scale: 0.52, flee: 0.25 },
    };
    const look = { dim: 0, scale: 1, flee: 0.35, cyber: uni.uCyber.value };
    const pointer = { x: -1e4, y: -1e4, active: false, w: new THREE.Vector3(1e4, 1e4, 0) };
    const center = new THREE.Vector3();
    const target = new THREE.Vector3();
    const tmp = new THREE.Vector3();
    const xAxis = new THREE.Vector3();
    const yAxis = new THREE.Vector3();
    const UP = new THREE.Vector3(0, 0.6, 0.8).normalize(); // a 3/4 view from above, and never parallel to a swim
    const m = new THREE.Matrix4();
    let time = 0;
    let last = performance.now();

    window.addEventListener('pointermove', (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    }, { passive: true });
    document.addEventListener('mouseout', (e) => {
      if (!e.relatedTarget) pointer.active = false;
    });

    // where the scene's school sits: a share of its section's box (data-or-anchor), centred on phones
    const anchor = (out) => {
      const el = state.el;
      if (!el) return out.set(hw * 0.5, 0, 0);
      const r = el.getBoundingClientRect();
      const [ax, ay] = (el.dataset.orAnchor || '0.76,0.45').split(',').map(Number);
      // phones and tablets have no free column: the ball sits small and dim up by the headline
      const x = window.innerWidth < 992 ? 0.66 : ax;
      const y = window.innerWidth < 992 ? 0.15 : ay;
      return toWorld(r.left + r.width * x, clamp(r.top + r.height * y, -H, H * 2), 0, out);
    };

    function step(dt) {
      time += dt;
      const sc = SCENES[state.scene] || SCENES.swirl;
      const k = Math.min(1, dt * 2);
      const behindText = W < 992 && state.scene === 'swirl' ? 0.45 : 0;
      look.dim += ((state.gathered ? sc.dim + behindText : 0.4) - look.dim) * k;
      look.scale += (sc.scale - look.scale) * k;
      look.flee += (sc.flee - look.flee) * k;
      look.cyber += ((state.cyber ? 1 : 0) - look.cyber) * Math.min(1, dt * 3);
      uni.uDim.value = look.dim;
      uni.uCyber.value = look.cyber;
      if (pointer.active) toWorld(pointer.x, pointer.y, 0, pointer.w);
      else pointer.w.set(1e4, 1e4, 0);

      const view = clamp(hw / 24, 0.35, 1.15); // the school shrinks with the screen
      const kind = state.scene === 'track' ? 'track' : state.scene === 'swirl' ? 'swirl' : 'loop';
      let fit = null;
      let sr = null;
      const tr = TRACKS[state.track];
      if (kind === 'track' && stage) {
        sr = stage.getBoundingClientRect();
        fit = fitRoute(tr, sr.width, sr.height, ROUTE_PAD);
      }
      if (kind === 'swirl') {
        anchor(center);
        // the ball leans towards a nearby pointer, curious
        tmp.copy(pointer.w).sub(center);
        const d = tmp.length();
        if (d < 14 * view) center.addScaledVector(tmp, 0.25 * (1 - d / (14 * view)));
      }

      for (let i = 0; i < COUNT; i++) {
        const f = F[i];
        if (kind === 'swirl') {
          const a = f.phase + time * 0.55 * f.speed;
          const r = (2.2 + f.orbit * 6) * view;
          target.set(center.x + Math.cos(a) * r, center.y + Math.sin(a) * r * 0.32 + f.tilt * 2.2 * view, Math.sin(a) * r * 0.8 + f.depth * 0.3);
        } else if (kind === 'track' && fit) {
          const u = f.phase / TAU + (time / 16) * f.speed;
          const p = routeAt(tr, u);
          const p2 = routeAt(tr, u + 0.004);
          const [x, y] = fit(p);
          const [x2, y2] = fit(p2);
          const nx = -(y2 - y);
          const ny = x2 - x;
          const nl = Math.hypot(nx, ny) || 1;
          const off = f.lane * 9;
          toWorld(sr.left + x + (nx / nl) * off, sr.top + y + (ny / nl) * off, (p[1] / MAX_DEPTH) * 2.5, target);
        } else {
          // behind text half the school sinks into the haze, and the loop leans right of the copy on wide screens
          const a = f.phase + time * 0.12 * f.speed * (state.scene === 'flee' ? 1.6 : 1);
          const deep = seed[i] > 0.5;
          const cx = W >= 992 ? hw * 0.22 : 0;
          target.set(cx + Math.cos(a) * hw * (0.2 + f.orbit * 0.65), Math.sin(a * 2 + f.phase) * hh * 0.18 + f.tilt * hh * 0.55, deep ? -24 + f.depth : f.depth - 2);
        }

        // steer: towards the target, away from the shark (the pointer), with each fish's own agility
        tmp.copy(target).sub(f.p).multiplyScalar(kind === 'track' ? 3.2 : 2.2);
        const maxV = (kind === 'track' ? 22 : 14) * view;
        if (tmp.length() > maxV) tmp.setLength(maxV);
        const dx = f.p.x - pointer.w.x;
        const dy = f.p.y - pointer.w.y;
        const dd = Math.hypot(dx, dy);
        const R = 7 * view;
        if (dd < R && look.flee > 0) {
          const push = ((R - dd) / R) * 46 * look.flee;
          tmp.x += (dx / (dd || 1)) * push;
          tmp.y += (dy / (dd || 1)) * push;
        }
        f.v.lerp(tmp, Math.min(1, dt * f.agility));
        f.p.addScaledVector(f.v, dt);

        // heading eases towards the way it's swimming; the tail beats faster with speed
        const sp = f.v.length();
        if (sp > 0.05) f.dir.lerp(tmp.copy(f.v).divideScalar(sp), Math.min(1, dt * 7)).normalize();
        beat[i] = clamp(sp / (10 * view), 0, 1.4);

        xAxis.crossVectors(UP, f.dir).normalize();
        yAxis.crossVectors(f.dir, xAxis);
        const s = f.size * look.scale * view;
        m.makeBasis(xAxis.multiplyScalar(s), yAxis.multiplyScalar(s), tmp.copy(f.dir).multiplyScalar(s));
        m.setPosition(f.p);
        fish.setMatrixAt(i, m);
      }
      fish.instanceMatrix.needsUpdate = true;
      beatAttr.needsUpdate = true;
    }

    function frame(now) {
      requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (document.hidden) return;
      uni.uT.value += dt;
      step(dt);
      renderer.render(scene, camera);
    }

    const recolour = () => {
      uni.uAccent.value.set(cssVar('--or-accent'));
      uni.uAccent3.value.set(cssVar('--or-accent-3'));
    };
    recolour();
    requestAnimationFrame(frame);
    requestAnimationFrame(() => canvas.classList.add('is-ready'));

    return {
      recolour,
      // fish within reach of the click bolt outwards
      lunge(x, y) {
        const c = toWorld(x, y);
        const R = 10;
        F.forEach((f) => {
          tmp.copy(f.p).sub(c);
          tmp.z = 0;
          const d = tmp.length();
          if (d < R) f.v.addScaledVector(tmp.normalize(), 60 * (1 - d / R));
        });
      },
    };
  }

  // -------------------------
  // Cursor (fine pointers, motion allowed; the native cursor stays visible):
  // - a glowing pearl trails the pointer and sheds bubbles as it moves; they rise, wobble, swell a little and pop
  // - over anything clickable the pearl opens into a porthole with rivets; data-or-cursor adds a word under it
  // - a click bursts a ring of bubbles, and the fish behind the page lunge away from it
  // -------------------------
  function bubbleCursor() {
    const canvas = document.createElement('canvas');
    canvas.className = 'or-bubbles';
    canvas.setAttribute('aria-hidden', 'true');
    const pearl = document.createElement('div');
    pearl.className = 'or-pearl';
    pearl.setAttribute('aria-hidden', 'true');
    pearl.innerHTML = '<span class="or-pearl-port"></span><span class="or-pearl-core"></span><span class="or-pearl-label al-ff-jura al-corner al-corner-all-4"></span>';
    document.body.append(canvas, pearl);
    const label = $('.or-pearl-label', pearl);
    const g = canvas.getContext('2d');

    const CLICKABLE = 'a, button, [role="button"], [role="tab"], [role="switch"], [role="radio"], summary, label, select, input[type="range"]';
    const MAX = 110;
    const pointer = { x: -100, y: -100 };
    const pos = { x: -100, y: -100 };
    const bubbles = [];
    let lastSpawn = { x: 0, y: 0 };
    let accent = '69, 211, 230';
    let running = false;
    let w = 0;
    let h = 0;

    const refresh = () => {
      accent = cssVar('--or-accent-rgb') || accent;
    };
    refresh();

    const resize = () => {
      const d = Math.min(2, window.devicePixelRatio || 1);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * d);
      canvas.height = Math.round(h * d);
      g.setTransform(d, 0, 0, d, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const spawn = (x, y, vx, vy, r) => {
      if (bubbles.length >= MAX) bubbles.shift();
      bubbles.push({ x, y, vx, vy, r, age: 0, life: 1.1 + Math.random() * 0.9, ph: Math.random() * TAU, pop: 0 });
    };

    const loop = (() => {
      let prev = performance.now();
      return function tick(now) {
        const dt = Math.min(0.05, (now - prev) / 1000);
        prev = now;
        pos.x += (pointer.x - pos.x) * Math.min(1, dt * 18);
        pos.y += (pointer.y - pos.y) * Math.min(1, dt * 18);
        pearl.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;

        g.clearRect(0, 0, w, h);
        for (let i = bubbles.length - 1; i >= 0; i--) {
          const b = bubbles[i];
          b.age += dt;
          if (b.pop) {
            // popping: a few short sparks for a moment, then gone
            b.pop += dt;
            const k = b.pop / 0.16;
            if (k >= 1) {
              bubbles.splice(i, 1);
              continue;
            }
            g.strokeStyle = `rgba(${accent}, ${0.7 * (1 - k)})`;
            g.lineWidth = 1;
            g.beginPath();
            for (let s = 0; s < 6; s++) {
              const a = (s / 6) * TAU + b.ph;
              g.moveTo(b.x + Math.cos(a) * b.r * (1 + k), b.y + Math.sin(a) * b.r * (1 + k));
              g.lineTo(b.x + Math.cos(a) * b.r * (1.6 + k * 1.4), b.y + Math.sin(a) * b.r * (1.6 + k * 1.4));
            }
            g.stroke();
            continue;
          }
          if (b.age >= b.life) {
            b.pop = 0.0001;
            continue;
          }
          b.vy -= 70 * dt; // buoyancy: they speed up as they rise
          b.vx *= 1 - dt * 2.5;
          b.x += (b.vx + Math.sin(b.age * 7 + b.ph) * 14) * dt;
          b.y += b.vy * dt;
          b.r += dt * 1.2;
          const a = Math.min(1, b.age * 6) * (1 - (b.age / b.life) * 0.5);
          g.strokeStyle = `rgba(${accent}, ${0.75 * a})`;
          g.lineWidth = 1.2;
          g.fillStyle = `rgba(${accent}, ${0.08 * a})`;
          g.beginPath();
          g.arc(b.x, b.y, b.r, 0, TAU);
          g.fill();
          g.stroke();
          // the glint on the top left of each bubble
          g.strokeStyle = `rgba(255, 255, 255, ${0.8 * a})`;
          g.beginPath();
          g.arc(b.x, b.y, b.r * 0.62, Math.PI * 1.1, Math.PI * 1.45);
          g.stroke();
        }

        const settled = Math.abs(pointer.x - pos.x) < 0.3 && Math.abs(pointer.y - pos.y) < 0.3;
        if (bubbles.length || !settled) requestAnimationFrame(tick);
        else running = false;
      };
    })();
    const wake = () => {
      if (running) return;
      running = true;
      requestAnimationFrame(loop);
    };

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pearl.classList.add('is-on');
      if (Math.hypot(pointer.x - lastSpawn.x, pointer.y - lastSpawn.y) > 16) {
        spawn(pointer.x + (Math.random() - 0.5) * 6, pointer.y + (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 20, -10 - Math.random() * 25, 1.6 + Math.random() * 3.4);
        lastSpawn = { x: pointer.x, y: pointer.y };
      }
      wake();
    }, { passive: true });

    document.addEventListener('mouseout', (e) => {
      if (!e.relatedTarget) pearl.classList.remove('is-on');
    });

    document.addEventListener('pointerover', (e) => {
      const target = e.target.closest && e.target.closest(`[data-or-cursor], ${CLICKABLE}`);
      const text = target && target.dataset.orCursor;
      pearl.classList.toggle('is-port', !!target);
      pearl.classList.toggle('has-label', !!text);
      if (text) label.textContent = text;
    });

    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse') return;
      pearl.classList.add('is-down');
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU + Math.random() * 0.3;
        const v = 60 + Math.random() * 80;
        spawn(e.clientX, e.clientY, Math.cos(a) * v, Math.sin(a) * v - 30, 1.5 + Math.random() * 4);
      }
      wake();
    });
    window.addEventListener('pointerup', () => pearl.classList.remove('is-down'));

    return { refresh };
  }

  // -------------------------
  // Boot: the school and the cursor need motion (and a fine pointer for the cursor); the scene follows the
  // section crossing the middle of the screen
  // -------------------------
  const fieldCanvas = $('[data-or-field]');
  if (fieldCanvas) {
    if (motionOK()) field = fishSchool(fieldCanvas);
    else fieldCanvas.remove();
  }
  if (motionOK() && finePointer()) cursor = bubbleCursor();

  if (field) {
    const scenes = $$('[data-or-scene]');
    const sceneIO = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) field.setScene(entry.target.dataset.orScene, entry.target);
      });
    }, { rootMargin: '-50% 0px -50% 0px' });
    scenes.forEach((s) => sceneIO.observe(s));
    field.setScene(scenes[0].dataset.orScene, scenes[0]);
    // a click anywhere (but on a control) is a lunge
    window.addEventListener('pointerdown', (e) => {
      if (e.target.closest && e.target.closest('a, button, input, label, [role="tab"]')) return;
      field.lunge(e.clientX, e.clientY);
    });
  }

  afterLoader(heroIntro);
})();
