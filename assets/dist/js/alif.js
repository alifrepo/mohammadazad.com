/*!
 * Alif - Islamic app showcase page interactions (alif.html)
 * Requires gsap.js + ScrollTrigger (3.12.2); the live demos also work without them
 *
 * © 2026 Mohammad Azad
 */
(function () {
  'use strict';

  const root = document.documentElement;
  const unhideHero = () => root.classList.remove('af-preload');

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
  setTimeout(hideLoader, LOADER_MAX_TIME); // a slow image never keeps the page covered

  // -------------------------
  // Helpers
  // -------------------------
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const fmt = (n) => Math.round(n).toLocaleString('en-US');
  const rad = (d) => (d * Math.PI) / 180;
  const deg = (r) => (r * 180) / Math.PI;

  const hasGsap = typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';
  const motionOK = () => window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
  const animate = () => hasGsap && motionOK();

  // -------------------------
  // Prayer times + Qibla, computed in the browser the way the app does it on the phone:
  // sun position and hour angles follow the classic PrayTimes approach. Times are worked out in UTC and
  // shown in each city's own time zone, so daylight saving is Intl's job
  // -------------------------
  const KAABA = { lat: 21.4225, lng: 39.8262 };
  const METHODS = {
    makkah: { name: 'Umm Al-Qura', fajr: 18.5, ishaMinutes: 90 },
    mwl: { name: 'MWL', fajr: 18, isha: 17 },
    isna: { name: 'ISNA', fajr: 15, isha: 15 },
    karachi: { name: 'Karachi', fajr: 18, isha: 18 },
  };
  const CITIES = {
    mecca: { lat: 21.3891, lng: 39.8579, tz: 'Asia/Riyadh', method: 'makkah' },
    medina: { lat: 24.4672, lng: 39.6111, tz: 'Asia/Riyadh', method: 'makkah' },
    dubai: { lat: 25.2048, lng: 55.2708, tz: 'Asia/Dubai', method: 'makkah' },
    london: { lat: 51.5074, lng: -0.1278, tz: 'Europe/London', method: 'mwl' },
    karachi: { lat: 24.8607, lng: 67.0011, tz: 'Asia/Karachi', method: 'karachi', hanafi: true },
    delhi: { lat: 28.6139, lng: 77.209, tz: 'Asia/Kolkata', method: 'karachi', hanafi: true },
    newyork: { lat: 40.7128, lng: -74.006, tz: 'America/New_York', method: 'isna' },
    jakarta: { lat: -6.2088, lng: 106.8456, tz: 'Asia/Jakarta', method: 'mwl' },
    cairo: { lat: 30.0444, lng: 31.2357, tz: 'Africa/Cairo', method: 'mwl' },
  };
  const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  const NAMES = { fajr: 'Fajr', sunrise: 'Sunrise', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' };
  const POINTS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];

  const fixAngle = (a) => a - 360 * Math.floor(a / 360);
  const fixHour = (h) => h - 24 * Math.floor(h / 24);
  const compassPoint = (b) => POINTS[Math.round(b / 22.5) % 16];

  // { y, m, d } of the calendar day in a time zone
  function localDate(tz, date = new Date()) {
    const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' })
      .format(date).split('-').map(Number);
    return { y, m, d };
  }

  // declination and equation of time for a Julian day
  function sunPosition(jd) {
    const D = jd - 2451545.0;
    const g = fixAngle(357.529 + 0.98560028 * D);
    const q = fixAngle(280.459 + 0.98564736 * D);
    const L = fixAngle(q + 1.915 * Math.sin(rad(g)) + 0.02 * Math.sin(rad(2 * g)));
    const e = 23.439 - 0.00000036 * D;
    const ra = deg(Math.atan2(Math.cos(rad(e)) * Math.sin(rad(L)), Math.cos(rad(L)))) / 15;
    return {
      decl: deg(Math.asin(Math.sin(rad(e)) * Math.sin(rad(L)))),
      eqt: q / 15 - fixHour(ra),
    };
  }

  // the six times (as Date instants) for a city on its local calendar day
  function prayerTimes(city, { y, m, d }) {
    const method = METHODS[city.method];
    const jd0 = Date.UTC(y, m - 1, d) / 86400000 + 2440587.5 - city.lng / (15 * 24);
    const sun = (h) => sunPosition(jd0 + h / 24);
    const noon = (h) => fixHour(12 - sun(h).eqt);

    // solar hours when the sun is `angle`° below the horizon (negative: above); NaN if it never gets there
    const angleTime = (angle, h, before) => {
      const { decl } = sun(h);
      const cos = (-Math.sin(rad(angle)) - Math.sin(rad(decl)) * Math.sin(rad(city.lat)))
        / (Math.cos(rad(decl)) * Math.cos(rad(city.lat)));
      const t = deg(Math.acos(cos)) / 15;
      return noon(h) + (before ? -t : t);
    };
    // Asr: shadow = factor x object + noon shadow (1 Shafi'i, 2 Hanafi)
    const asrTime = (factor, h) => {
      const { decl } = sun(h);
      return angleTime(-deg(Math.atan(1 / (factor + Math.tan(rad(Math.abs(city.lat - decl)))))), h);
    };

    const t = {
      fajr: angleTime(method.fajr, 5, true),
      sunrise: angleTime(0.833, 6, true),
      dhuhr: noon(12),
      asr: asrTime(city.hanafi ? 2 : 1, 13),
      maghrib: angleTime(0.833, 18),
    };
    t.isha = method.ishaMinutes ? t.maghrib + method.ishaMinutes / 60 : angleTime(method.isha, 18);

    // high latitudes in summer: the sun never reaches the twilight angle, so use that share of the night
    const night = 24 - (t.maghrib - t.sunrise);
    if (Number.isNaN(t.fajr)) t.fajr = t.sunrise - (method.fajr / 60) * night;
    if (Number.isNaN(t.isha)) t.isha = t.maghrib + (method.isha / 60) * night;

    const base = Date.UTC(y, m - 1, d);
    const out = {};
    Object.keys(t).forEach((k) => { out[k] = new Date(base + (t[k] - city.lng / 15) * 3600000); });
    return out;
  }

  // the next of the five prayers (tomorrow's Fajr once Isha has passed)
  function nextPrayer(city, now = new Date()) {
    const times = prayerTimes(city, localDate(city.tz, now));
    const name = PRAYERS.find((p) => times[p] > now);
    if (name) return { name, at: times[name], times };
    const tomorrow = localDate(city.tz, new Date(now.getTime() + 86400000));
    return { name: 'fajr', at: prayerTimes(city, tomorrow).fajr, times };
  }

  // great-circle bearing and distance to the Kaaba
  function qibla(lat, lng) {
    const p1 = rad(lat);
    const p2 = rad(KAABA.lat);
    const dl = rad(KAABA.lng - lng);
    const bearing = fixAngle(deg(Math.atan2(Math.sin(dl), Math.cos(p1) * Math.tan(p2) - Math.sin(p1) * Math.cos(dl))));
    const a = Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
    return { bearing, km: 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) };
  }

  function countdown(ms) {
    const mins = Math.max(0, Math.round(ms / 60000));
    const h = Math.floor(mins / 60);
    return h ? `${h}h ${mins % 60}m` : `${mins}m`;
  }

  function todayLine(tz) {
    const now = new Date();
    const greg = new Intl.DateTimeFormat('en-GB', { timeZone: tz, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(now);
    let hijri = '';
    try {
      hijri = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { timeZone: tz, day: 'numeric', month: 'long', year: 'numeric' }).format(now);
    } catch (err) {
      // browser without the Umm al-Qura calendar: Gregorian only
    }
    return hijri ? `Today: ${greg} · ${hijri}` : `Today: ${greg}`;
  }

  // -------------------------
  // Hero chip: next prayer in Dubai, the city on the home screen beside it
  // -------------------------
  (function heroNextPrayer() {
    const el = $('[data-af-hero-next]');
    if (!el) return;
    const tick = () => {
      const next = nextPrayer(CITIES.dubai);
      el.textContent = `${NAMES[next.name]} in ${countdown(next.at - Date.now())}`;
    };
    tick();
    setInterval(tick, 30000);
  })();

  // -------------------------
  // Prayer times & Qibla demo
  // -------------------------
  (function prayerDemo() {
    const box = $('[data-af-prayer]');
    if (!box) return;
    const select = $('[data-af-city]', box);
    const needle = $('[data-af-needle]', box);
    const nextEl = $('[data-af-next]', box);
    const rows = $$('[data-af-pt-row]', box);
    let city = CITIES.dubai;

    function renderNext() {
      const next = nextPrayer(city);
      nextEl.textContent = `${NAMES[next.name]} in ${countdown(next.at - Date.now())}`;
      rows.forEach((row) => row.classList.toggle('is-next', row.dataset.afPtRow === next.name));
    }

    function render() {
      city = CITIES[select.value] || CITIES.dubai;
      const { times } = nextPrayer(city);
      const clock = new Intl.DateTimeFormat('en-US', { timeZone: city.tz, hour: '2-digit', minute: '2-digit', hour12: true });
      Object.keys(NAMES).forEach((k) => {
        const el = $(`[data-af-pt="${k}"]`, box);
        if (el) el.textContent = clock.format(times[k]);
      });

      const q = qibla(city.lat, city.lng);
      const heading = Math.round(q.bearing);
      $('[data-af-qibla-deg]', box).textContent = `${heading}° ${compassPoint(q.bearing)}`;
      $('[data-af-qibla-km]', box).textContent = `Distance: ~${fmt(q.km)} km to the Holy Kaaba`;
      $('[data-af-method]', box).textContent = METHODS[city.method].name + (city.hanafi ? ' · Hanafi Asr' : '');
      $('[data-af-today]', box).textContent = todayLine(city.tz);

      // the needle swings the short way round and settles like a real compass
      if (animate()) {
        gsap.to(needle, { rotation: `${heading}_short`, svgOrigin: '0 0', duration: 1.8, ease: 'elastic.out(1, 0.4)', overwrite: true });
      } else {
        if (hasGsap) gsap.killTweensOf(needle);
        needle.setAttribute('transform', `rotate(${heading})`);
      }
      renderNext();
    }

    select.addEventListener('change', render);
    render();
    setInterval(renderNext, 30000);
  })();

  // -------------------------
  // Tasbih: 33 beads on a string light up towards the goal (33, 100 or free count)
  // -------------------------
  (function tasbihDemo() {
    const box = $('[data-af-tasbih]');
    if (!box) return;
    const btn = $('[data-af-tasbih-btn]', box);
    const countEl = $('[data-af-tasbih-count]', box);
    const arEl = $('[data-af-tasbih-ar]', box);
    const progressEl = $('[data-af-tasbih-progress]', box);
    const goalEl = $('[data-af-tasbih-goal]', box);
    const goalBtn = $('[data-af-tasbih-goal-btn]', box);
    const group = $('[data-af-beads]', box);
    const BEADS = 33;
    const GOALS = [33, 100, 0]; // 0 = free count
    let count = 0;
    let goal = 33;

    // the gold "imam" bead at the top, the 33 spread round the rest of the string
    const NS = 'http://www.w3.org/2000/svg';
    const bead = (x, y, r, cls) => {
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', x.toFixed(2));
      c.setAttribute('cy', y.toFixed(2));
      c.setAttribute('r', r);
      c.setAttribute('class', cls);
      group.appendChild(c);
      return c;
    };
    const imam = bead(0, -100, 8, 'af-bead af-bead-imam');
    const beads = Array.from({ length: BEADS }, (_, i) => {
      const a = -Math.PI / 2 + ((i + 1) / (BEADS + 1)) * Math.PI * 2;
      return bead(100 * Math.cos(a), 100 * Math.sin(a), 5.2, 'af-bead');
    });

    function render(pop) {
      countEl.textContent = count;
      let lit;
      if (goal) {
        const cycle = count % goal;
        const done = count > 0 && cycle === 0;
        const shown = done ? goal : cycle;
        progressEl.textContent = `${shown} / ${goal}`;
        lit = Math.round((shown / goal) * BEADS);
        imam.classList.toggle('is-lit', done);
      } else {
        progressEl.textContent = `${count} (free count)`;
        lit = count ? ((count - 1) % BEADS) + 1 : 0;
        imam.classList.toggle('is-lit', count > 0 && count % BEADS === 0);
      }
      beads.forEach((b, i) => b.classList.toggle('is-lit', i < lit));

      if (pop && animate()) {
        gsap.fromTo(countEl, { y: -6, scale: 1.18 }, { y: 0, scale: 1, duration: 0.45, ease: 'back.out(3)', overwrite: true });
        if (lit) gsap.fromTo(beads[lit - 1], { scale: 2.2 }, { scale: 1, transformOrigin: '50% 50%', duration: 0.5, ease: 'back.out(2)' });
      }
    }

    btn.addEventListener('click', () => {
      count += 1;
      const complete = goal && count % goal === 0;
      if (navigator.vibrate) navigator.vibrate(complete ? 80 : 8);
      render(true);
      if (complete && animate()) {
        gsap.fromTo([imam, ...beads], { opacity: 0.25 }, { opacity: 1, duration: 0.5, stagger: 0.012 });
      }
    });

    $('[data-af-tasbih-reset]', box).addEventListener('click', () => {
      count = 0;
      render();
    });

    goalBtn.addEventListener('click', () => {
      goal = GOALS[(GOALS.indexOf(goal) + 1) % GOALS.length];
      const label = goal ? String(goal) : '∞';
      goalEl.textContent = label;
      $('span', goalBtn).textContent = `Goal: ${label}`;
      render();
    });

    $$('[data-af-dhikr]', box).forEach((radio) => radio.addEventListener('change', () => {
      arEl.textContent = radio.value;
      if (animate()) gsap.fromTo(arEl, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.4 });
    }));

    render();
  })();

  // -------------------------
  // "I Am Feeling" duas
  // -------------------------
  const DUAS = {
    anxious: {
      ar: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْبُخْلِ وَالْجُبْنِ',
      tr: '“Allahumma inni a’udhu bika minal-hammi wal-hazan, wal-’ajzi wal-kasal...”',
      en: '“O Allah, I seek refuge in You from grief and sadness, from weakness and laziness, and from stinginess and cowardice.”',
      ref: 'Sahih al-Bukhari 2893',
    },
    grateful: {
      ar: 'الْحَمْدُ لِلَّهِ الَّذِي بِنِعْمَتِهِ تَتِمُّ الصَّالِحَاتُ',
      tr: '“Alhamdulillahil-ladhi bi ni’matihi tatimmus-salihat”',
      en: '“Praise be to Allah, by Whose grace good deeds are completed.”',
      ref: 'Sunan Ibn Majah 3803 (Sahih)',
    },
    forgiveness: {
      ar: 'رَبِّ إِنِّي ظَلَمْتُ نَفْسِي فَاغْفِرْ لِي',
      tr: '“Rabbi inni zalamtu nafsi faghfir li”',
      en: '“My Lord, indeed I have wronged myself, so forgive me.”',
      ref: 'Surah Al-Qasas [28:16]',
    },
    after_salah: {
      ar: 'أَسْتَغْفِرُ اللهَ، أَسْتَغْفِرُ اللهَ، أَسْتَغْفِرُ اللهَ، اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ',
      tr: '“Astaghfirullah (3x), Allahumma Antas-Salam wa minkas-salam, tabarakta ya Dhal-Jalali wal-Ikram”',
      en: '“I ask Allah for forgiveness (3x). O Allah, You are Peace and from You comes peace. Blessed are You, O Owner of majesty and honor.”',
      ref: 'Sahih Muslim 591 (Post-Salah Sunnah)',
    },
  };

  (function duaDemo() {
    const box = $('[data-af-duas]');
    if (!box) return;
    const card = $('[data-af-dua]', box);
    const els = {
      ar: $('[data-af-dua-ar]', box),
      tr: $('[data-af-dua-tr]', box),
      en: $('[data-af-dua-en]', box),
      ref: $('[data-af-dua-ref]', box),
    };
    const copyText = $('[data-af-dua-copy-text]', box);
    const COPY_LABEL = copyText.textContent;

    $$('[data-af-mood]', box).forEach((radio) => radio.addEventListener('change', () => {
      const dua = DUAS[radio.value];
      const swap = () => Object.keys(els).forEach((k) => { els[k].textContent = dua[k]; });
      if (!animate()) {
        swap();
        return;
      }
      gsap.timeline()
        .to(card.children, { autoAlpha: 0, y: -8, duration: 0.2, stagger: 0.03, ease: 'power2.in' })
        .add(swap)
        .to(card.children, { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.06, ease: 'power3.out' });
    }));

    $('[data-af-dua-copy]', box).addEventListener('click', () => {
      const text = `${els.ar.textContent}\n\n${els.tr.textContent}\n\n${els.en.textContent}\n\n[${els.ref.textContent} via Alif Islamic App]`;
      const say = (msg) => {
        copyText.textContent = msg;
        setTimeout(() => { copyText.textContent = COPY_LABEL; }, 2000);
      };
      if (!navigator.clipboard) {
        say('Copy failed: select the text instead');
        return;
      }
      navigator.clipboard.writeText(text).then(() => say('Copied to clipboard!'), () => say('Copy failed: select the text instead'));
    });
  })();

  // -------------------------
  // Ramadan quiz
  // -------------------------
  const QUIZ = [
    {
      q: 'In which Islamic month was the Holy Quran first revealed to the Prophet Muhammad (ﷺ)?',
      options: ['Rajab', 'Ramadan (Surah Al-Baqarah 2:185)', 'Sha’ban', 'Dhul-Hijjah'],
      answer: 1,
    },
    {
      q: 'Which Surah in the Quran does not begin with Bismillah?',
      options: ['Surah Al-Fatihah', 'Surah Al-Anfal', 'Surah At-Tawbah', 'Surah Al-Ikhlas'],
      answer: 2,
    },
  ];

  (function quizDemo() {
    const box = $('[data-af-quiz]');
    if (!box) return;
    const panel = $('.af-quiz', box);
    const stepEl = $('[data-af-quiz-step]', box);
    const qEl = $('[data-af-quiz-q]', box);
    const optsEl = $('[data-af-quiz-options]', box);
    const feedbackEl = $('[data-af-quiz-feedback]', box);
    const scoreEl = $('[data-af-quiz-score]', box);
    const nextBtn = $('[data-af-quiz-next]', box);
    const nextLabel = $('span', nextBtn);
    const shown = { v: 0 };
    let index = 0;
    let score = 0;
    let answered = false;

    const letter = (k) => String.fromCharCode(65 + k);

    function setScore() {
      if (!animate()) {
        shown.v = score;
        scoreEl.textContent = fmt(score);
        return;
      }
      gsap.to(shown, { v: score, duration: 0.8, ease: 'power2.out', overwrite: true, onUpdate: () => { scoreEl.textContent = fmt(shown.v); } });
    }

    // gold stars burst from the right answer
    function burst(from) {
      if (!animate()) return;
      const a = panel.getBoundingClientRect();
      const r = from.getBoundingClientRect();
      const x = r.right - a.left - 24;
      const y = r.top - a.top + r.height / 2;
      for (let i = 0; i < 12; i++) {
        const s = document.createElement('span');
        s.className = 'af-spark';
        panel.appendChild(s);
        const ang = (i / 12) * Math.PI * 2;
        const dist = 36 + Math.random() * 44;
        gsap.fromTo(s, { x, y, xPercent: -50, yPercent: -50, scale: 0.4, rotation: 0, opacity: 1 }, {
          x: x + Math.cos(ang) * dist, y: y + Math.sin(ang) * dist, scale: 1, rotation: 180, opacity: 0,
          duration: 0.9, ease: 'power3.out', onComplete: () => s.remove(),
        });
      }
    }

    function answer(k, clicked) {
      if (answered) return;
      answered = true;
      const item = QUIZ[index];
      $$('button', optsEl).forEach((b, j) => {
        b.disabled = true;
        const icon = $('i', b);
        if (j === item.answer) {
          b.classList.add('is-correct');
          icon.className = 'bi bi-check-circle-fill';
        } else if (j === k) {
          b.classList.add('is-wrong');
          icon.className = 'bi bi-x-circle-fill';
        } else {
          b.classList.add('is-dim');
        }
      });

      const right = k === item.answer;
      feedbackEl.textContent = right
        ? 'Correct! +100 Ramadan points added to your score.'
        : `Incorrect. The correct answer is ${letter(item.answer)}) ${item.options[item.answer]}.`;
      feedbackEl.classList.toggle('text-primary', right);
      feedbackEl.classList.toggle('af-text-rose', !right);

      if (right) {
        score += 100;
        setScore();
        burst(clicked);
      } else if (animate()) {
        gsap.fromTo(clicked, { x: -8 }, { x: 0, duration: 0.6, ease: 'elastic.out(1, 0.3)' });
      }
      nextLabel.textContent = index === QUIZ.length - 1 ? 'Play again' : 'Next question';
    }

    function show(i) {
      index = i;
      answered = false;
      const item = QUIZ[i];
      stepEl.textContent = `Question ${i + 1} of ${QUIZ.length}`;
      qEl.textContent = item.q;
      feedbackEl.textContent = '';
      nextLabel.textContent = 'Try another question';
      optsEl.replaceChildren(...item.options.map((label, k) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'af-quiz-opt';
        const text = document.createElement('span');
        text.textContent = `${letter(k)}) ${label}`;
        const icon = document.createElement('i');
        icon.className = 'bi bi-circle';
        icon.setAttribute('aria-hidden', 'true');
        b.append(text, icon);
        b.addEventListener('click', () => answer(k, b));
        return b;
      }));
      if (animate()) gsap.from(optsEl.children, { x: -16, autoAlpha: 0, duration: 0.4, stagger: 0.06, ease: 'power3.out' });
    }

    nextBtn.addEventListener('click', () => {
      // "Play again" after the last answer starts the score over
      if (answered && index === QUIZ.length - 1) {
        score = 0;
        setScore();
      }
      show((index + 1) % QUIZ.length);
    });

    show(0);
  })();

  // -------------------------
  // Difference cards: other apps on the front, Alif on the back
  // -------------------------
  const flips = (function flipCards() {
    const cards = $$('[data-af-flip]');
    const segBtns = $$('[data-af-flip-all]');
    let touched = false;

    // the hidden face is inert, so its button is out of the tab order and the screen reader reads what's shown
    const setFace = (card, back) => {
      card.classList.toggle('is-flipped', back);
      const [front, rear] = $$('.af-flip-face', card);
      front.inert = back;
      rear.inert = !back;
    };
    const syncSeg = () => {
      const backs = cards.filter((c) => c.classList.contains('is-flipped')).length;
      segBtns.forEach((b) => {
        const on = b.dataset.afFlipAll === 'back' ? backs === cards.length : backs === 0;
        b.setAttribute('aria-pressed', String(on));
      });
    };

    cards.forEach((card) => {
      setFace(card, false);
      card.addEventListener('click', (e) => {
        touched = true;
        const back = !card.classList.contains('is-flipped');
        setFace(card, back);
        syncSeg();
        // keyboard users keep their place: focus moves to the button on the face now showing
        if (e.target.closest('[data-af-flip-btn]')) $('[data-af-flip-btn]', $$('.af-flip-face', card)[back ? 1 : 0]).focus();
      });
    });

    segBtns.forEach((btn) => btn.addEventListener('click', () => {
      touched = true;
      const back = btn.dataset.afFlipAll === 'back';
      cards.forEach((card, i) => {
        $('.af-flip-inner', card).style.transitionDelay = animate() ? `${i * 0.1}s` : '';
        setFace(card, back);
      });
      syncSeg();
      setTimeout(() => cards.forEach((card) => { $('.af-flip-inner', card).style.transitionDelay = ''; }), 1600);
    }));

    return { cards, setFace, syncSeg, touched: () => touched };
  })();

  // -------------------------
  // Feature filter
  // -------------------------
  (function featureFilter() {
    const bento = $('[data-af-bento]');
    const btns = $$('[data-af-filter]');
    const cards = $$('[data-af-bento] > li');
    const wide = $('[data-af-wide]');
    const status = $('[data-af-filter-status]');
    if (!bento) return;

    // the quiz card (last) spans whatever the last row has left, or the whole row when the cards above
    // fill their rows exactly; re-run when the column count or the filtered set changes.
    // The old span is cleared before measuring: left in place, a desktop "span 4" would add implicit columns
    // on a phone, widen the grid past the screen and be read back as 4 columns
    function fitWide() {
      if (!wide || wide.hidden) return;
      wide.style.gridColumn = '';
      const cols = getComputedStyle(bento).gridTemplateColumns.split(' ').filter(Boolean).length;
      const rest = cards.filter((c) => c !== wide && !c.hidden).length % cols;
      wide.style.gridColumn = `span ${rest ? cols - rest : cols}`;
    }
    fitWide();
    // follows a width, not the window, so it catches every layout change (rotation, devtools, scrollbars).
    // It watches the filter row above the grid: same width, but its height never depends on the grid, so the
    // new span is applied straight away without feeding back into the observer
    new ResizeObserver(fitWide).observe($('.af-filter') || bento);

    btns.forEach((btn) => btn.addEventListener('click', () => {
      const cat = btn.dataset.afFilter;
      btns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      const show = cards.filter((c) => cat === 'all' || c.dataset.afCat === cat);
      const apply = () => {
        cards.forEach((c) => { c.hidden = !show.includes(c); });
        fitWide();
        if (status) status.textContent = `Showing ${show.length} of ${cards.length} features`;
        if (hasGsap) ScrollTrigger.refresh();
      };
      if (!animate()) {
        apply();
        return;
      }
      gsap.to(cards.filter((c) => !c.hidden), {
        autoAlpha: 0, y: 12, scale: 0.97, duration: 0.2, stagger: 0.015, ease: 'power2.in', overwrite: true,
        onComplete: () => {
          apply();
          gsap.fromTo(show, { autoAlpha: 0, y: 24, scale: 0.96 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.55, stagger: 0.05, ease: 'power3.out', overwrite: true });
        },
      });
    }));
  })();

  // -------------------------
  // Screens coverflow: every screen is placed by its distance from the front one, so the slider holds any
  // number of screens in the same width. Positions converge towards the edges (each step out covers less
  // ground), sizes shrink, side screens turn towards the centre and dim. It loops, and moves by drag/swipe,
  // a tap on a side screen, arrow keys or the buttons; it advances by itself while on screen and not hovered
  // -------------------------
  (function screenFlow() {
    const stage = $('[data-af-flow]');
    if (!stage) return;
    const items = $$('[data-af-flow-item]', stage);
    const N = items.length;
    if (!N) return;
    const countEl = $('[data-af-flow-count]');
    const titleEl = $('[data-af-flow-title]');
    const descEl = $('[data-af-flow-desc]');
    const bar = $('[data-af-flow-bar]');
    const VISIBLE = Math.min(N / 2, 6.5); // how many screens show on each side (the last one fades out)
    const state = { pos: 0 }; // index of the front screen; fractional while moving
    let spread = 0; // px from the centre that the furthest screens approach
    let dragStep = 0; // px of drag per screen
    let current = -1;
    let timer = null;
    let inView = false;
    let hovering = false;

    // signed distance of screen i from the front, wrapped into [-N/2, N/2) so the list loops
    const offset = (i) => {
      let d = (i - state.pos) % N;
      if (d < -N / 2) d += N;
      if (d >= N / 2) d -= N;
      return d;
    };
    const frontIndex = () => ((Math.round(state.pos) % N) + N) % N;

    function caption(i) {
      const digits = Math.max(2, String(N).length);
      const padN = (n) => String(n).padStart(digits, '0');
      countEl.textContent = `${padN(i + 1)} / ${padN(N)}`;
      titleEl.textContent = items[i].dataset.title || '';
      descEl.textContent = items[i].dataset.desc || '';
      if (bar) bar.style.transform = `scaleX(${(i + 1) / N})`;
      items.forEach((item, k) => {
        item.classList.toggle('is-front', k === i);
        item.setAttribute('aria-hidden', String(k !== i));
      });
    }

    function render() {
      items.forEach((item, i) => {
        const d = offset(i);
        const a = Math.abs(d);
        const s = Math.sign(d);
        const x = s * spread * (1 - 0.6 ** a);
        const scale = 0.34 + 0.66 * 0.72 ** a;
        const turn = -s * Math.min(a, 1) * 24;
        // perspective per screen (not a shared 3D scene), so z-index alone decides what's in front and a
        // turned side screen never cuts into the front one
        item.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0) perspective(1100px) rotateY(${turn.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
        item.style.zIndex = String(1000 - Math.round(a * 10));
        item.style.opacity = Math.max(0, Math.min(1, VISIBLE - a)).toFixed(3);
        item.style.visibility = a < VISIBLE ? 'visible' : 'hidden';
        item.style.setProperty('--af-dim', Math.min(0.62, a * 0.17).toFixed(3));
      });
      const front = frontIndex();
      if (front !== current) {
        current = front;
        caption(front);
      }
    }

    function measure() {
      const w = items[0].offsetWidth;
      spread = Math.max(w * 0.6, stage.clientWidth / 2 - w * 0.32);
      dragStep = w * 0.55;
      render();
    }

    function goTo(pos, duration = 0.8) {
      if (animate()) {
        gsap.to(state, { pos, duration, ease: 'power3.out', overwrite: true, onUpdate: render });
      } else {
        if (hasGsap) gsap.killTweensOf(state);
        state.pos = pos;
        render();
      }
    }
    const step = (dir) => goTo(Math.round(state.pos) + dir);
    // bring screen i to the front the short way round
    const bring = (i) => goTo(Math.round(state.pos) + Math.round(offset(i)));

    const stopAuto = () => { clearInterval(timer); timer = null; };
    const startAuto = () => {
      stopAuto();
      if (animate() && inView && !hovering) timer = setInterval(() => step(1), 3200);
    };

    // drag or swipe; a press that barely moves is a tap, which brings that screen forward
    let press = null;
    stage.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      press = { x: e.clientX, pos: state.pos, item: e.target.closest('[data-af-flow-item]'), moved: false };
      if (hasGsap) gsap.killTweensOf(state);
      stage.setPointerCapture(e.pointerId);
      stopAuto();
    });
    stage.addEventListener('pointermove', (e) => {
      if (!press) return;
      const dx = e.clientX - press.x;
      if (Math.abs(dx) > 5) press.moved = true;
      state.pos = press.pos - dx / dragStep;
      render();
    });
    const endPress = () => {
      if (!press) return;
      const { moved, item } = press;
      press = null;
      if (!moved && item) bring(items.indexOf(item));
      else goTo(Math.round(state.pos), 0.6);
      startAuto();
    };
    stage.addEventListener('pointerup', endPress);
    stage.addEventListener('pointercancel', endPress);

    stage.addEventListener('pointerenter', () => { hovering = true; stopAuto(); });
    stage.addEventListener('pointerleave', () => { hovering = false; startAuto(); });
    stage.addEventListener('keydown', (e) => {
      const dir = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!dir) return;
      e.preventDefault();
      stopAuto();
      step(dir);
    });
    $('[data-af-flow-prev]').addEventListener('click', () => { stopAuto(); step(-1); });
    $('[data-af-flow-next]').addEventListener('click', () => { stopAuto(); step(1); });

    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView) startAuto();
      else stopAuto();
    }, { threshold: 0.35 }).observe(stage);

    new ResizeObserver(measure).observe(stage);
    measure();
  })();

  // -------------------------
  // RTL demo: the player turns away, switches direction and language, and turns back
  // -------------------------
  const RTL_TEXT = {
    ltr: {
      title: 'Surah Al-Mulk (The Sovereignty)',
      desc: 'Meccan • 30 Verses • Mishary Rashid Alafasy',
      juz: 'Juz 29',
      audio: 'Audio playing: Verse 1 of 30',
    },
    rtl: {
      title: 'سورۃ الملک (تبارک الذی)',
      desc: 'مکی • ۳۰ آیات • قاری مشاری راشد العفاسی',
      juz: 'پارہ ۲۹',
      audio: 'تلاوت جاری ہے: آیت ۱ از ۳۰',
    },
  };

  (function rtlDemo() {
    const player = $('[data-af-player]');
    if (!player) return;
    const btns = $$('[data-af-dir]');
    const fields = $$('[data-af-rtl]', player);

    const apply = (dir) => {
      player.dir = dir;
      fields.forEach((f) => {
        f.textContent = RTL_TEXT[dir][f.dataset.afRtl];
        f.lang = dir === 'rtl' ? 'ur' : 'en';
        f.classList.toggle('af-ar', dir === 'rtl');
      });
      btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.afDir === dir)));
    };

    btns.forEach((btn) => btn.addEventListener('click', () => {
      const dir = btn.dataset.afDir;
      if (player.dir === dir) return;
      if (!animate()) {
        apply(dir);
        return;
      }
      const away = dir === 'rtl' ? 90 : -90;
      gsap.timeline({ defaults: { transformPerspective: 900 } })
        .to(player, { rotationY: away, duration: 0.3, ease: 'power2.in' })
        .add(() => apply(dir))
        .fromTo(player, { rotationY: -away }, { rotationY: 0, duration: 0.55, ease: 'power3.out', clearProps: 'transform' });
    }));
  })();

  // -------------------------
  // Engineering card 2: a noisy magnetometer trace and its low-pass (EMA) azimuth, drawn from real maths
  // -------------------------
  (function signalViz() {
    const raw = $('[data-af-signal-raw]');
    const smooth = $('[data-af-signal-smooth]');
    if (!raw || !smooth) return;
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // same jitter every load
    const pts = [];
    let ema = null;
    for (let i = 0; i <= 60; i++) {
      const x = 10 + i * 4;
      const y = 75 + Math.sin(i / 9) * 18 + (rnd() - 0.5) * 46;
      ema = ema === null ? y : ema + 0.18 * (y - ema);
      pts.push([x, y, ema]);
    }
    raw.setAttribute('points', pts.map(([x, y]) => `${x},${y.toFixed(1)}`).join(' '));
    smooth.setAttribute('points', pts.map(([x, , e]) => `${x},${e.toFixed(1)}`).join(' '));
  })();

  // -------------------------
  // Cards: the border light turns towards the cursor
  // -------------------------
  $$('[data-af-glow]').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      card.style.setProperty('--af-x', `${x}px`);
      card.style.setProperty('--af-y', `${y}px`);
      card.style.setProperty('--af-angle', `${deg(Math.atan2(x - r.width / 2, r.height / 2 - y))}deg`);
    });
  });

  // -------------------------
  // FAQ: details open and close with an eased height (native toggle when motion is off)
  // -------------------------
  $$('[data-af-faq]').forEach((item) => {
    const summary = $('summary', item);
    const body = $('.af-faq-body', item);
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

  if (!hasGsap) {
    unhideHero();
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  root.classList.add('af-gsap');

  // wraps each word, and each character inside it, so the headline can ink in letter by letter
  // (the h1 keeps its sentence as an aria-label, so screen readers don't spell it out)
  function splitChars(el) {
    if (el.dataset.afSplitDone) return $$('.af-char', el);
    el.dataset.afSplitDone = 'true';
    const heading = el.closest('h1, h2, h3');
    if (heading && !heading.hasAttribute('aria-label')) heading.setAttribute('aria-label', heading.textContent.replace(/\s+/g, ' ').trim());
    const words = el.textContent.trim().split(/\s+/);
    const chars = [];
    el.textContent = '';
    words.forEach((w, i) => {
      const word = document.createElement('span');
      word.className = 'af-word';
      Array.from(w).forEach((ch) => {
        const c = document.createElement('span');
        c.className = 'af-char';
        c.textContent = ch;
        word.appendChild(c);
        chars.push(c);
      });
      el.appendChild(word);
      if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
    });
    return chars;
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
      tallish: '(min-height: 700px)',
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
      // Hero intro: the star draws itself, the headline inks in, the home screen rises
      // -------------------------
      const chars = $$('[data-af-split]').flatMap(splitChars);
      const starLines = $$('[data-af-star] .af-star-line');
      const intro = gsap.timeline({ paused: true, defaults: { ease: 'expo.out', duration: 1.2 } });
      intro
        .from(chars, { yPercent: 70, autoAlpha: 0, filter: 'blur(8px)', duration: 0.9, stagger: 0.016, ease: 'power3.out' }, 0.1)
        .from('[data-af-hero]', { y: 24, autoAlpha: 0, stagger: 0.08, duration: 1 }, 0.35)
        .from('[data-af-star]', { scale: 0.7, autoAlpha: 0, duration: 1.8 }, 0.1)
        .fromTo(starLines, { strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 2.2, stagger: 0.25, ease: 'power2.inOut' }, 0.2)
        .from('[data-af-calli]', { autoAlpha: 0, scale: 0.85, duration: 1.8 }, 0.5)
        .from('[data-af-device]', { yPercent: 16, autoAlpha: 0, duration: 1.5 }, 0.35)
        .from('[data-af-chip]', { autoAlpha: 0, scale: 0.6, duration: 0.8, stagger: 0.12, ease: 'back.out(2)' }, 1.1)
        .from('[data-af-tabbar]', { yPercent: 140, duration: 1, clearProps: 'transform' }, 0.9);

      $$('[data-af-count]').forEach((el) => {
        const end = Number(el.dataset.afCount);
        const decimals = Number(el.dataset.afDecimals || 0);
        const counter = { v: Number(el.dataset.afFrom || 0) };
        const show = () => { el.textContent = decimals ? counter.v.toFixed(decimals) : fmt(counter.v); };
        show();
        intro.to(counter, { v: end, duration: 2, ease: 'power3.out', onUpdate: show }, 0.8);
      });

      unhideHero();
      let introLive = true; // a breakpoint change can revert this context before the loader lifts
      cleanups.push(() => { introLive = false; });
      afterLoader(() => introLive && intro.play());

      // the star keeps turning, slowly
      gsap.to('[data-af-star-spin]', { rotation: 360, svgOrigin: '0 0', duration: 140, ease: 'none', repeat: -1 });

      // hero drifts apart as it scrolls away
      gsap.timeline({
        scrollTrigger: { trigger: '[data-af-hero-section]', start: 'top top', end: 'bottom top', scrub: 0.6 },
      })
        .to('[data-af-device]', { y: -60 }, 0)
        .to('[data-af-calli]', { y: 80 }, 0)
        .to('[data-af-chips]', { y: -110 }, 0)
        .to('[data-af-hero-copy]', { y: -50, autoAlpha: 0.3 }, 0);

      // pointer: the phone leans, chips float at their own depth, the aura follows
      if (finePointer && desktop) {
        const hero = $('[data-af-hero-section]');
        const device = $('[data-af-device]');
        gsap.set(device, { transformPerspective: 1400 });
        const rotX = gsap.quickTo(device, 'rotationX', { duration: 0.9, ease: 'power3' });
        const rotY = gsap.quickTo(device, 'rotationY', { duration: 0.9, ease: 'power3' });
        const aura = $('[data-af-aura]');
        const auraX = gsap.quickTo(aura, 'x', { duration: 1.6, ease: 'power3' });
        const auraY = gsap.quickTo(aura, 'y', { duration: 1.6, ease: 'power3' });
        const chips = $$('[data-af-chip]').map((chip) => ({
          depth: Number(chip.dataset.depth || 1),
          x: gsap.quickTo(chip, 'x', { duration: 1, ease: 'power3' }),
          y: gsap.quickTo(chip, 'y', { duration: 1, ease: 'power3' }),
        }));

        on(hero, 'pointermove', (e) => {
          const r = hero.getBoundingClientRect();
          const nx = (e.clientX - r.left) / r.width - 0.5;
          const ny = (e.clientY - r.top) / r.height - 0.5;
          rotY(nx * 12);
          rotX(-ny * 8);
          auraX(nx * 160);
          auraY(ny * 120);
          chips.forEach((c) => { c.x(nx * 36 * c.depth); c.y(ny * 28 * c.depth); });
        });
        on(hero, 'pointerleave', () => {
          rotX(0); rotY(0); auraX(0); auraY(0);
          chips.forEach((c) => { c.x(0); c.y(0); });
        });
      }

      // -------------------------
      // Generic reveals
      // (play once via toggleActions, never `once: true`: a once-trigger kills itself the moment it's created
      // below the scroll position, and in ScrollTrigger 3.12.2 that mid-refresh kill throws)
      // -------------------------
      $$('[data-af-reveal]').forEach((el) => {
        gsap.from(el, {
          y: 40, autoAlpha: 0, duration: 1.1, ease: 'expo.out',
          scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: 'play none none none' },
        });
      });

      $$('[data-af-stagger]').forEach((group) => {
        gsap.from(group.children, {
          y: 60, autoAlpha: 0, duration: 1.1, ease: 'expo.out', stagger: 0.12,
          scrollTrigger: { trigger: group, start: 'top 85%', toggleActions: 'play none none none' },
        });
      });

      // feature cards rise in rows as they reach the screen
      const bento = $$('[data-af-bento] > li');
      gsap.set(bento, { autoAlpha: 0, y: 50 });
      ScrollTrigger.batch(bento, {
        start: 'top 92%',
        onEnter: (els) => gsap.to(els, { autoAlpha: 1, y: 0, duration: 1, ease: 'expo.out', stagger: 0.08, overwrite: true }),
      });

      // highlighter stroke under the philosophy line
      $$('[data-af-mark]').forEach((el) => {
        gsap.fromTo(el, { '--af-mark': '0%' }, {
          '--af-mark': '100%', ease: 'none',
          scrollTrigger: { trigger: el, start: 'top 85%', end: 'top 50%', scrub: true },
        });
      });

      // -------------------------
      // Difference: the cards turn to the Alif side one by one, unless the visitor got there first
      // -------------------------
      if (flips.cards.length) {
        let played = false;
        ScrollTrigger.create({
          trigger: flips.cards[0].parentElement.parentElement,
          start: 'top 55%',
          onEnter: () => {
            if (played || flips.touched()) return;
            played = true;
            flips.cards.forEach((card, i) => gsap.delayedCall(0.9 + i * 0.35, () => {
              if (flips.touched()) return;
              flips.setFace(card, true);
              flips.syncSeg();
            }));
          },
        });
      }

      // -------------------------
      // Engineering: each card fades and rises in as it arrives; on desktop, where the cards stick and stack,
      // a card fades out only while the next one is sliding over it, so the two cross-fade and nothing is left
      // dimmed underneath (the fade-in moves the inner card, the fade-out the sticky item, so they never fight)
      // -------------------------
      const stackItems = $$('[data-af-stack-item]');
      stackItems.forEach((item) => {
        gsap.fromTo($('.af-stack-card', item), { autoAlpha: 0, y: 60, scale: 0.96 }, {
          autoAlpha: 1, y: 0, scale: 1, ease: 'power2.out',
          scrollTrigger: { trigger: item, start: 'top 98%', end: 'top 70%', scrub: 0.6 },
        });
      });
      if (desktop && tallish) {
        const stickTop = (el) => parseFloat(getComputedStyle(el).top);
        stackItems.slice(0, -1).forEach((item, i) => {
          const next = stackItems[i + 1];
          gsap.to(item, {
            autoAlpha: 0, scale: 0.94, ease: 'none',
            scrollTrigger: {
              trigger: next,
              start: () => `top ${stickTop(item) + item.offsetHeight}px`,
              end: () => `top ${stickTop(next)}px`,
              scrub: 0.4,
            },
          });
        });
      }

      // card 1: the sun crosses the sky while it's on screen
      const sun = $('[data-af-sun]');
      if (sun) {
        const s = { t: 0 };
        const place = () => {
          const a = Math.PI * (1 - s.t);
          sun.setAttribute('cx', (130 + 100 * Math.cos(a)).toFixed(1));
          sun.setAttribute('cy', (120 - 100 * Math.sin(a)).toFixed(1));
        };
        const day = gsap.to(s, { t: 1, duration: 7, ease: 'sine.inOut', repeat: -1, yoyo: true, paused: true, onUpdate: place });
        ScrollTrigger.create({
          trigger: sun.ownerSVGElement, start: 'top bottom', end: 'bottom top',
          onToggle: (self) => (self.isActive ? day.play() : day.pause()),
        });
        cleanups.push(() => { day.kill(); s.t = 0; place(); });
      }

      // card 2: the filtered line draws over the noise
      const smooth = $('[data-af-signal-smooth]');
      if (smooth) {
        const len = smooth.getTotalLength();
        gsap.fromTo(smooth, { strokeDasharray: len, strokeDashoffset: len }, {
          strokeDashoffset: 0, ease: 'none',
          scrollTrigger: { trigger: smooth.ownerSVGElement, start: 'top 85%', end: 'top 35%', scrub: true },
        });
      }

      // -------------------------
      // Download: the portal's stars turn against each other, the icon floats
      // -------------------------
      const portalStars = $$('.af-portal-star path');
      portalStars.forEach((p, i) => gsap.to(p, { rotation: i ? '-=360' : '+=360', svgOrigin: '0 0', duration: 120 + i * 40, ease: 'none', repeat: -1 }));
      const portal = $('[data-af-portal]');
      if (portal) {
        gsap.from(portal, {
          y: 80, scale: 0.96, autoAlpha: 0, duration: 1.3, ease: 'expo.out',
          scrollTrigger: { trigger: portal, start: 'top 85%', toggleActions: 'play none none none' },
        });
      }
      gsap.to('[data-af-float]', { y: -10, rotation: -4, duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });

      if (finePointer) cleanups.push(cursorTrail(on));

      return () => cleanups.forEach((fn) => fn && fn());
    }
  );

  // -------------------------
  // Scroll progress + active nav
  // (refreshPriority -1: measured last, after the stacked cards have their spacing)
  // -------------------------
  gsap.to('[data-af-progress]', {
    scaleX: 1,
    ease: 'none',
    scrollTrigger: { start: 0, end: 'max', scrub: 0.3, refreshPriority: -1 },
  });

  // one trigger per section drives both the header nav and the mobile tab bar
  const navLinks = $$('[data-af-nav]');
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

  $$('[data-af-typer]').forEach(typer);

  // -------------------------
  // Typers (footer names, my role): type, pause on and delete each word in turn, only while on screen
  // (reduced motion keeps the first word, already in the HTML)
  // -------------------------
  function typer(el) {
    if (!motionOK()) return;
    const out = $('[data-af-typer-text]', el);
    const words = el.dataset.afTyper.split('|');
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
  // Cursor (fine pointers, motion allowed; the native cursor stays visible):
  // - a string of prayer beads trails the pointer, ending in the gold "imam" bead
  // - over anything clickable the ring grows and the beads circle it; data-af-cursor adds a tag
  // - the star lattice shows through a lens around the pointer
  // -------------------------
  function cursorTrail(on) {
    const BEADS = 9;
    const layer = document.createElement('div');
    layer.className = 'af-trail';
    layer.setAttribute('aria-hidden', 'true');
    const beads = Array.from({ length: BEADS }, (_, i) => {
      const b = document.createElement('span');
      b.className = i === BEADS - 1 ? 'af-trail-bead af-trail-bead-imam' : 'af-trail-bead';
      return b;
    });
    const head = document.createElement('div');
    head.className = 'af-trail-head';
    const label = document.createElement('span');
    label.className = 'af-trail-label al-ff-jura';
    head.appendChild(label);
    layer.append(...beads, head);
    const lens = document.createElement('div');
    lens.className = 'af-lens';
    lens.setAttribute('aria-hidden', 'true');
    document.body.append(lens, layer);

    const CLICKABLE = 'a, button, [role="button"], summary, label, select';
    const pointer = { x: -100, y: -100 };
    const headPos = { x: -100, y: -100 };
    const lensPos = { x: -100, y: -100 };
    const pos = beads.map(() => ({ x: -100, y: -100 }));
    let locked = false;
    let visible = false;
    let spin = 0;

    const place = (el, x, y, s = 1) => { el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${s})`; };

    const tick = () => {
      if (!visible) return;
      headPos.x += (pointer.x - headPos.x) * 0.35;
      headPos.y += (pointer.y - headPos.y) * 0.35;
      place(head, headPos.x, headPos.y);
      spin += 0.025;
      pos.forEach((p, i) => {
        let tx;
        let ty;
        if (locked) {
          // beads gather into a ring round the head and slowly turn, like counting dhikr
          const a = spin + (i / BEADS) * Math.PI * 2;
          tx = headPos.x + Math.cos(a) * 34;
          ty = headPos.y + Math.sin(a) * 34;
        } else {
          const prev = i ? pos[i - 1] : headPos;
          tx = prev.x;
          ty = prev.y;
        }
        const k = locked ? 0.2 : 0.42;
        p.x += (tx - p.x) * k;
        p.y += (ty - p.y) * k;
        place(beads[i], p.x, p.y, locked ? 1 : 1 - i * 0.05);
      });
      lensPos.x += (pointer.x - lensPos.x) * 0.16;
      lensPos.y += (pointer.y - lensPos.y) * 0.16;
      lens.style.setProperty('--af-mx', `${lensPos.x}px`);
      lens.style.setProperty('--af-my', `${lensPos.y}px`);
    };
    gsap.ticker.add(tick);

    on(window, 'pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      if (!visible) {
        [headPos, lensPos, ...pos].forEach((p) => { p.x = pointer.x; p.y = pointer.y; });
        gsap.to([layer, lens], { autoAlpha: 1, duration: 0.4 });
        visible = true;
      }
      layer.classList.toggle('is-flip', pointer.x > innerWidth - 180);
    });
    on(document, 'pointerover', (e) => {
      const target = e.target.closest(`[data-af-cursor], ${CLICKABLE}`);
      const text = target && target.dataset.afCursor;
      locked = !!target;
      layer.classList.toggle('is-locked', locked);
      layer.classList.toggle('is-labelled', !!text);
      if (text) label.textContent = text;
    });
    on(document.documentElement, 'pointerleave', () => {
      gsap.to([layer, lens], { autoAlpha: 0, duration: 0.3 });
      visible = false;
    });
    on(window, 'pointerdown', () => layer.classList.add('is-down'));
    on(window, 'pointerup', () => layer.classList.remove('is-down'));

    return () => { gsap.ticker.remove(tick); layer.remove(); lens.remove(); };
  }
})();
