// Burj AI: one Concierge answers questions about the Burj Al Arab and steers the story.
// A port of the KogBee AI chat (see KOGBEE-AI-CHATBOT.md): a floating hexagon button (bottom-right) opens a small
// live-chat card above it; the ⛶ button turns it into a full-screen chat. The story is one subject, so unlike KogBee
// (a bee per module) there are no separate chat categories: the Concierge covers every topic. Phones always get the
// full screen. Pre-written answers only (js/bchat-data.js) plus the story's own chapter text, read from the page at
// load. No AI model, no server; the only thing stored is one localStorage flag (seen before).
//
// It uses the story's own functions (all defined by the scripts loaded before it): goTo() and sections
// (js/scroll-story.js, js/chapters.js), startTour() / stopTour() (js/tour.js), enterExplore() / exitExplore() and
// `exploring` (js/explore.js), and the #modeClassic / #modeCyber buttons. Load it last, after js/main-loop.js:
//   <link rel="stylesheet" href="css/chat.css">   ·   <script defer src="js/bchat-data.js"></script>
//   <script defer src="js/bchat.js"></script>
'use strict';

(() => {
  if (typeof BCHAT === 'undefined' || document.querySelector('.bchat')) return;
  const { HOME, GUIDES, INTENTS, FACTS, FALLBACKS, INTRO_FIRST, INTRO_BACK, INTRO_CHIPS, NAV_CHIPS } = BCHAT;
  // interface text: English here; the Arabic data file (js/bchat-data-ar.js, loaded by ar.html) overrides it via BCHAT.UI
  const T = Object.assign({
    dir: 'ltr', lang: 'en', fabOpen: 'Open Burj AI chat', fabClose: 'Close Burj AI chat', tip: 'Ask the <b>Concierge</b> 🛎️',
    dialog: 'Burj AI chat', brand: 'Burj AI', status: 'Concierge on duty', reset: 'Start over', full: 'Full screen', exitFull: 'Exit full screen',
    close: 'Close chat', closeShort: 'Close', prev: 'Previous suggestions', next: 'More suggestions', chips: 'Suggestions',
    placeholder: 'Ask the Concierge anything…', input: 'Message Burj AI', send: 'Send', footNote: 'Pre-written answers · no data stored',
    concierge: 'Concierge', you: 'You', typing: (n) => `${n} is typing…`,
    topicIntro: (g) => `Here's the **${g.name}** at a glance ${g.icon}`, showOnPage: 'Show me on the page', moreOn: (g) => `More on ${g.name}`,
    showChapter: '📍 Show me this chapter', factLabel: (n) => `Did you know? #${n}`,
    factLead: ['Ooh, here\'s a good one 💡', 'One of my favourites:', 'Did you know…'], factMore: { label: 'Another one 💡', ask: 'Another fun fact' },
    pickTopic: 'Pick a topic 🧭 I\'ll walk you through it:', cyberOn: 'Cyber mode on ⚡', classicOn: 'Classic mode on 🏛️',
    firstVisit: 'You checked in · Burj AI', backVisit: 'Welcome back · Burj AI', fresh: 'Fresh start · Burj AI',
    freshText: 'All tidied up! 🛎️ What would you like to know?', otherPage: 'ar.html',
  }, BCHAT.UI || {});
  const RTL = T.dir === 'rtl';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SEEN_KEY = 'burj-chat-seen';
  const isPhone = () => window.matchMedia('(max-width: 767.98px)').matches;
  const isCyber = () => document.body.classList.contains('ab-cyber');
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
  };
  const track = (name, params) => { try { window.bchatTrack?.(name, params); } catch { /* ignore */ } };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const has = (name) => { try { return typeof eval(name) !== 'undefined'; } catch { return false; } };   // the story's globals are `const`/`function` in classic scripts

  // ---------------------------------------------------------------- text helpers (the KogBee engine)
  // Arabic: no diacritics or tatweel, one alef, ى→ي, ة→ه, Arabic-Indic digits → 0-9; then letters and digits only
  const norm = (s) => ` ${String(s).toLowerCase().replace(/[’']/g, '')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replace(/[^\p{L}\p{N}.\s-]/gu, ' ').replace(/\.(\s|$)/g, ' ').replace(/\s+/g, ' ').trim()} `;
  const AR = /[\u0600-\u06FF]/;
  const stem = (w) => {
    if (AR.test(w)) {   // light Arabic stemming: the article and its joined prepositions, and the -ات plural
      w = w.replace(/^(وال|بال|كال|فال|لل|ال)(?=..)/, '');
      if (w.length >= 5) w = w.replace(/^[وبفلك](?=...)/, '');   // a joined و / ب / ف / ل / ك ("بمعلومة" → معلومة)
      if (w.length > 4 && w.endsWith('ات')) w = w.slice(0, -2);
      return w;
    }
    return w.length > 4 && w.endsWith('es') && !w.endsWith('ses') ? w.slice(0, -2) : w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w;
  };
  const STOP = new Set(BCHAT.STOP.map((w) => stem(norm(w).trim())));
  const WEAK = new Set('hotel burj arab al tell more about show me the story building tower dubai inside what where how much big'.split(' ').concat((BCHAT.WEAK || []).map((w) => stem(norm(w).trim()))));
  const tokensOf = (s) => norm(s).trim().split(' ').filter(Boolean);
  function lev1(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0, j = 0, e = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++e > 1) return false;
      if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
    }
    return e + (a.length - i) + (b.length - j) <= 1;
  }
  function scoreKeys(keys, text, toks) {
    let score = 0, strong = false;
    const tset = new Set(toks.map(stem)), seen = new Set();
    for (const key of keys) {
      const nk = norm(key).trim();
      if (nk.includes(' ')) { if (text.includes(` ${nk} `)) { score += 2 + nk.split(' ').length * 1.5; strong = true; } continue; }
      const k = stem(nk), w = WEAK.has(nk) || WEAK.has(k) ? 0.7 : 2;
      if (seen.has(k)) continue;   // "room" and "rooms" count once
      seen.add(k);
      if (tset.has(k)) { score += w; if (w > 1) strong = true; }
      else if (k.length >= 5 && toks.some((x) => x.length >= 4 && lev1(stem(x), k))) score += w * 0.6;
    }
    return { score, strong };
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function md(s) {
    const out = []; let list = false;
    for (const line of String(s).split('\n')) {
      const h = esc(line).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
      if (line.startsWith('• ')) { if (!list) { out.push('<ul>'); list = true; } out.push(`<li>${h.slice(2)}</li>`); continue; }
      if (list) { out.push('</ul>'); list = false; }
      out.push(h + '<br>');
    }
    if (list) out.push('</ul>');
    return out.join('').replace(/<br>$/, '');
  }
  const timeNow = () => new Date().toLocaleTimeString(RTL ? 'ar-AE-u-nu-latn' : [], { hour: '2-digit', minute: '2-digit' });

  // ---------------------------------------------------------------- the chapters, read from the page (like KogBee's FAQ)
  // each .ab-chapter: its id, heading and narration (.ab-narr); the Concierge answers from these when no intent fits
  const CHAPTERS = [...document.querySelectorAll('.ab-chapter')].map((s) => {
    const title = (s.querySelector('h2, h3')?.innerText || s.dataset.nav || '').replace(/\s+/g, ' ').trim();
    const text = [...s.querySelectorAll('.ab-narr')].map((n) => (n.textContent || '').replace(/\s+/g, ' ').trim()).join(' ');
    const tw = tokensOf(title).map(stem).filter((w) => !STOP.has(w) && w.length > 2);
    const bw = new Set(tokensOf(text).map(stem).filter((w) => !STOP.has(w) && w.length > 3));
    return { id: s.id, title, nav: s.dataset.nav || title, text, tw, bw };
  }).filter((c) => c.id && c.text);

  // ---------------------------------------------------------------- icons
  const BELL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5.2a1.6 1.6 0 1 1 0-3.2 1.6 1.6 0 0 1 0 3.2zM4 16.5a8 8 0 0 1 16 0z" fill="currentColor"/><rect x="2.5" y="17.6" width="19" height="2.2" rx="1.1" fill="currentColor"/><path d="M8.2 11.4a4.6 4.6 0 0 1 3-2.2" stroke="#fff" stroke-opacity=".55" stroke-width="1.2" fill="none" stroke-linecap="round"/></svg>';
  const HELI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5.5h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M10 5.5v2.5" stroke="currentColor" stroke-width="1.6"/><path d="M5 11.5c0-2.2 2-3.5 5-3.5h1.5c2.6 0 4.5 1.6 4.5 3.8 0 1.6-1.2 2.7-3 2.7H8c-1.8 0-3-1.2-3-3z" fill="currentColor"/><path d="M15.5 11h5.5l1-2.2" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M7 16.5h7M9 14.5v2M12.5 14.5v2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
  const ICON = {
    full: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 8V3h5M17 8V3h-5M3 12v5h5M17 12v5h-5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    shrink: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 3v5H3M12 3v5h5M8 17v-5H3M12 17v-5h5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    close: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" stroke-width="1.9"/></svg>',
    send: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10l14-6-5 14-2.4-5.6z" fill="currentColor"/></svg>',
    reset: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10a6 6 0 1 0 2-4.5M4 3.5V7h3.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  };
  // floating button: a concierge bell inside a chat bubble
  const FAB_ICON = `<svg viewBox="0 0 40 40" aria-hidden="true">
    <path d="M9 5h22a6 6 0 0 1 6 6v13a6 6 0 0 1-6 6H16.5l-6.8 5.6a.8.8 0 0 1-1.3-.7l.8-4.9H9a6 6 0 0 1-6-6V11a6 6 0 0 1 6-6z" fill="#14161a"/>
    <circle cx="20" cy="11.2" r="1.7" fill="#FFD9A0"/>
    <path d="M10.6 22.4a9.4 9.4 0 0 1 18.8 0z" fill="#FFD9A0"/>
    <path d="M14.2 18.2a6.2 6.2 0 0 1 3.4-3" stroke="#fff" stroke-opacity=".75" stroke-width="1.3" fill="none" stroke-linecap="round"/>
    <rect x="8.8" y="23.2" width="22.4" height="2.4" rx="1.2" fill="#FFD9A0"/>
  </svg>`;
  const ALL = [HOME, ...GUIDES];
  const guideById = (id) => ALL.find((g) => g.id === id);

  // ---------------------------------------------------------------- floating-button particles + a helicopter doing laps
  function createFabFx(canvas) {
    const ctx = canvas.getContext('2d');
    const S = 120, dpr = Math.min(2, window.devicePixelRatio || 1), TAU = Math.PI * 2;
    canvas.width = S * dpr; canvas.height = S * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    let t = 0, raf = 0, running = false, hot = 0, color = [232, 163, 61];
    const P = Array.from({ length: 34 }, (_, i) => ({ a: (i / 34) * TAU, r: 34 + Math.random() * 18, sp: 0.006 + Math.random() * 0.012, s: 0.6 + Math.random() * 1.4, ph: Math.random() * TAU }));
    const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
    function heli(x, y, dir) {   // a tiny helicopter: body, tail, skids and a spinning rotor
      ctx.save(); ctx.translate(x, y); ctx.scale(dir * 0.62, 0.62);
      ctx.fillStyle = rgba(color, 0.95); ctx.strokeStyle = rgba(color, 0.95); ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.ellipse(0, 0, 6.5, 4, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-5, -0.5); ctx.lineTo(-13, -1.5); ctx.lineTo(-14.5, -4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-4, 6); ctx.lineTo(5, 6); ctx.stroke();
      const w = Math.abs(Math.cos(t * 0.9)) * 10 + 2;
      ctx.beginPath(); ctx.moveTo(-w, -6.5); ctx.lineTo(w, -6.5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -6.5); ctx.lineTo(0, -3.5); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.ellipse(2.6, -0.8, 2.1, 1.6, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }
    function frame() {
      t++; ctx.clearRect(0, 0, S, S);
      const c = S / 2, k = 1 + hot * 0.9;
      for (const p of P) {
        p.a += p.sp * k;
        const r = p.r + Math.sin(t * 0.03 + p.ph) * 3 + hot * 6;
        ctx.fillStyle = rgba(color, (0.25 + 0.45 * (0.5 + 0.5 * Math.sin(t * 0.06 + p.ph))) * (0.7 + hot * 0.3));
        ctx.beginPath(); ctx.arc(c + Math.cos(p.a) * r, c + Math.sin(p.a) * r * 0.92, p.s, 0, TAU); ctx.fill();
      }
      const cyc = (t % 420) / 420;   // a lap every ~7 s (always while hovered)
      if (hot > 0.2 || cyc < 0.42) {
        const ang = (hot > 0.2 ? t * 0.045 : (cyc / 0.42) * TAU) - Math.PI / 2;
        heli(c + Math.cos(ang) * 50, c + Math.sin(ang) * 46, Math.cos(ang + Math.PI / 2) > 0 ? 1 : -1);
      }
      hot += ((canvas._hover ? 1 : 0) - hot) * 0.08;
      if (running) raf = requestAnimationFrame(frame);
    }
    return {
      start() { if (reduced) { frame(); return; } if (!running) { running = true; raf = requestAnimationFrame(frame); } },
      stop() { running = false; cancelAnimationFrame(raf); },
      hover(v) { canvas._hover = v; },
      setTheme(hex) { const n = parseInt(hex.slice(1), 16); color = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; },
    };
  }

  // ---------------------------------------------------------------- DOM
  const root = document.createElement('div');
  root.className = 'bchat';
  root.setAttribute('dir', T.dir); root.setAttribute('lang', T.lang);
  root.innerHTML = `
  <button type="button" class="bchat-fab" aria-label="${T.fabOpen}" aria-expanded="false" aria-controls="bchat-panel">
    <canvas class="bchat-fab__fx" aria-hidden="true"></canvas>
    <span class="bchat-fab__hex al-hexa al-hexa-border"><span class="bchat-fab__ico">${FAB_ICON}</span><span class="bchat-fab__x">${ICON.close}</span></span>
    <span class="bchat-fab__badge" aria-hidden="true">1</span>
    <span class="bchat-fab__tip al-clip al-corner-all-6 al-border al-border-1">${T.tip}</span>
  </button>
  <div class="bchat-backdrop" aria-hidden="true"></div>
  <section id="bchat-panel" class="bchat-panel al-clip al-corner-all-14 al-border al-border-2" role="dialog" aria-label="${T.dialog}" aria-modal="false" hidden>
    <header class="bchat-head">
      <span class="bchat-head__ava al-hexa al-hexa-border">${BELL}</span>
      <div class="bchat-head__txt">
        <strong class="bchat-head__name">${T.brand}</strong>
        <span class="bchat-head__sub"><i class="bchat-dot"></i><span data-bc-status>${T.status}</span></span>
      </div>
      <div class="bchat-head__btns">
        <button type="button" class="bchat-ibtn" data-bc="reset" aria-label="${T.reset}" title="${T.reset}">${ICON.reset}</button>
        <button type="button" class="bchat-ibtn bchat-ibtn--full" data-bc="full" aria-label="${T.full}" title="${T.full}">${ICON.full}</button>
        <button type="button" class="bchat-ibtn" data-bc="close" aria-label="${T.close}" title="${T.closeShort}">${ICON.close}</button>
      </div>
    </header>
    <div class="bchat-log" role="log" aria-live="polite"></div>
    <div class="bchat-chipbar">
      <button type="button" class="bchat-chipnav bchat-chipnav--prev" data-chipnav="-1" aria-label="${T.prev}" tabindex="-1"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>
      <div class="bchat-chips" role="group" aria-label="${T.chips}"></div>
      <button type="button" class="bchat-chipnav bchat-chipnav--next" data-chipnav="1" aria-label="${T.next}" tabindex="-1"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>
    </div>
    <form class="bchat-form al-clip al-corner-all-8 al-border al-border-1" autocomplete="off">
      <span class="bchat-form__prompt" aria-hidden="true">›</span>
      <input class="bchat-input" id="bchat-input" name="bchat-message" type="text" maxlength="300" placeholder="${T.placeholder}" aria-label="${T.input}" enterkeyhint="send">
      <button type="submit" class="bchat-send al-hexa" aria-label="${T.send}">${ICON.send}</button>
    </form>
    <div class="bchat-foot"><span data-bc-term dir="ltr">concierge@burj:~$ ready</span><span>${T.footNote}</span></div>
  </section>`;
  document.body.appendChild(root);

  const $ = (s) => root.querySelector(s);
  const fab = $('.bchat-fab'), panel = $('.bchat-panel'), log = $('.bchat-log'), chipsEl = $('.bchat-chips'), chipbar = $('.bchat-chipbar');
  const form = $('.bchat-form'), input = $('.bchat-input'), statusEl = $('[data-bc-status]'), termEl = $('[data-bc-term]');
  const fabFx = createFabFx($('.bchat-fab__fx'));

  let open = false, full = false, started = false, busy = false, guide = HOME, factIdx = Math.floor(Math.random() * FACTS.length);
  const queue = [];

  // keep the story's own scroll / swipe / key handling out of the chat: the guided tour stops on any wheel, swipe or
  // arrow key on the page, and Explore mode orbits on drag. Escape still reaches the page (it closes the chat below).
  ['wheel', 'touchstart', 'touchmove', 'touchend', 'keydown', 'pointerdown'].forEach((ev) =>
    panel.addEventListener(ev, (e) => { if (ev === 'keydown' && e.key === 'Escape') return; e.stopPropagation(); }, { passive: true }));

  // ---------------------------------------------------------------- theme (Classic or Cyber) / guide
  const col = (g) => (isCyber() ? [g.cy, g.cy2] : [g.c, g.c2]);
  function applyTheme(g) {
    const [c, c2] = col(g);
    root.style.setProperty('--c', c); root.style.setProperty('--c2', c2);
    log.querySelectorAll('.bc-row--bot').forEach((r) => r._g && paint(r, r._g));   // Classic <-> Cyber repaints the old rows
    fabFx.setTheme(col(HOME)[0]);
    statusEl.textContent = T.status;
    termEl.textContent = 'concierge@burj:~$ ready';
  }
  new MutationObserver(() => applyTheme(guide)).observe(document.body, { attributes: true, attributeFilter: ['class'] });

  // a topic: the Concierge shows that part of the hotel as a card, with its questions as suggestions
  function topic(id) {
    const g = guideById(id);
    if (!g || g === HOME) { act('guides'); return; }
    track('chat_topic', { topic: g.id });
    say({ from: 'concierge', text: [T.topicIntro(g)], card: g, chips: guideChips(g) });
  }
  const guideChips = (g) => [
    ...(BCHAT.TOPIC_QS?.[g.id] || []).map(([label, ask]) => ({ label, ask })),
    { label: `${g.icon} ${T.showOnPage}`, go: g.go },
    BCHAT.C.guides,
  ];

  // ---------------------------------------------------------------- rendering
  const scroll = () => log.scrollTo({ top: log.scrollHeight, behavior: reduced ? 'auto' : 'smooth' });
  function sys(text) { const el = document.createElement('div'); el.className = 'bc-sys'; el.textContent = `› ${text}`; log.appendChild(el); scroll(); }
  const who = (from, gd = guide) => (from === 'guide' && gd !== HOME
    ? { name: gd.guide, ico: `<span class="bc-emo">${gd.icon}</span>`, cls: 'is-guide', g: gd }
    : { name: T.concierge, ico: BELL, cls: 'is-concierge', g: HOME });
  const paint = (el, g) => { el._g = g; const [c, c2] = col(g); el.style.setProperty('--c', c); el.style.setProperty('--c2', c2); };
  function bubble(from, html, { extra = '', meta = true, g } = {}) {
    const w = who(from, g), row = document.createElement('div');
    row.className = `bc-row bc-row--bot ${w.cls}`; paint(row, w.g);
    row.innerHTML = `<span class="bc-ava al-hexa al-hexa-border">${w.ico}</span><div class="bc-stack"><div class="bc-bubble al-clip al-corner-all-8 al-border al-border-1 ${extra}">${html}</div>${meta ? `<span class="bc-meta">${esc(w.name)} · ${timeNow()}</span>` : ''}</div>`;
    log.appendChild(row); return row;
  }
  function userBubble(text) {
    const row = document.createElement('div'); row.className = 'bc-row bc-row--me';
    row.innerHTML = `<div class="bc-stack"><div class="bc-bubble al-clip al-corner-all-8">${esc(text)}</div><span class="bc-meta">${T.you} · ${timeNow()} <b class="bc-tick">✓</b></span></div>`;
    log.appendChild(row); scroll();
  }
  function typingRow(from, g) {
    const w = who(from, g), row = document.createElement('div');
    row.className = `bc-row bc-row--bot bc-typing ${w.cls}`; paint(row, w.g);
    row.innerHTML = `<span class="bc-ava al-hexa al-hexa-border">${w.ico}</span><div class="bc-stack"><div class="bc-bubble al-clip al-corner-all-8 al-border al-border-1"><i></i><i></i><i></i></div><span class="bc-meta">${esc(T.typing(w.name))}</span></div>`;
    log.appendChild(row); scroll(); return row;
  }
  const guideCards = () => `<div class="bc-guides">${GUIDES.map((g) => `<button type="button" class="bc-guidecard al-clip al-corner-all-6 al-border al-border-1" data-guide="${g.id}" style="--mc:${g.c};--mcy:${g.cy}"><span>${g.icon}</span><b>${esc(g.name)}</b><small>${esc(g.sub)}</small></button>`).join('')}</div>`;
  const guideCard = (g) => `<div class="bc-card al-clip al-corner-all-6 al-border al-border-1" style="--mc:${g.c};--mcy:${g.cy}">
      <div class="bc-card__top"><span>${g.icon}</span><div><b>${esc(g.name)}</b><small>${esc(g.tagline)}</small></div></div>
      <p>${esc(g.desc)}</p><ul>${g.features.map((f) => `<li>${esc(f)}</li>`).join('')}</ul></div>`;
  function factCard(text) {
    factIdx = (factIdx + 1) % FACTS.length;
    return `<div class="bc-fact"><span class="bc-fact__hex al-hexa">💡</span><div><small>${T.factLabel(factIdx + 1)}</small><p>${md(text)}</p></div></div>`;
  }
  function flyHeli(row) {   // a little helicopter flies across a happy reply (KogBee's bee)
    if (reduced) return;
    const b = document.createElement('span'); b.className = 'bc-flyheli'; b.innerHTML = HELI;
    b.addEventListener('animationend', () => b.remove());
    row.querySelector('.bc-bubble')?.appendChild(b);
  }
  function setChips(list = []) {
    chipsEl.innerHTML = '';
    list.forEach((c, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'bc-chip al-clip al-corner-all-5 al-border al-border-1';
      b.textContent = c.label; b.style.animationDelay = `${i * 60}ms`; b._chip = c;
      chipsEl.appendChild(b);
    });
    chipbar.classList.toggle('has-chips', list.length > 0);
    chipsEl.scrollLeft = 0;
    requestAnimationFrame(() => { chipEdges(); scroll(); });
    setTimeout(() => { chipEdges(); scroll(); }, 340);
  }

  // ---------------------------------------------------------------- conversation flow
  const wait = (ms) => new Promise((r) => setTimeout(r, reduced ? Math.min(ms, 120) : ms));
  async function say(reply) {
    reply.g = reply.g || guide;   // whoever was on duty when it was said, even if the visitor switches guides before it plays
    queue.push(reply);
    if (busy) return;
    busy = true;
    while (queue.length) await play(queue.shift());
    busy = false;
  }
  async function play(reply) {
    const parts = Array.isArray(reply.text) ? reply.text : [reply.text];
    setChips([]);
    log.querySelectorAll('.bc-row--me .bc-tick').forEach((t) => { t.textContent = '✓✓'; t.classList.add('is-seen'); });
    for (let i = 0; i < parts.length; i++) {
      const raw = parts[i], last = i === parts.length - 1;
      const typing = typingRow(reply.from, reply.g);
      termEl.textContent = `concierge@burj:~$ ${reply.from === 'guide' ? 'guide' : 'concierge'} --thinking`;
      await wait(Math.min(1700, 450 + (raw.startsWith('__') ? 60 : raw.length) * 11) + (i === 0 ? 250 : 0));
      typing.remove();
      let html, extra = '';
      if (raw === '__guidecards') { html = guideCards(); extra = 'bc-bubble--wide'; }
      else if (raw.startsWith('__fact:')) { html = factCard(raw.slice(7)); extra = 'bc-bubble--fact'; }
      else html = md(raw);
      const row = bubble(reply.from, html, { extra, meta: last, g: reply.g });
      if (last && reply.card) row.querySelector('.bc-stack').insertAdjacentHTML('beforeend', guideCard(reply.card));
      scroll();
      if (reply.fx === 'gold' && last) flyHeli(row);
      termEl.textContent = 'concierge@burj:~$ ready';
      if (!last) await wait(260);
    }
    if (reply.chips?.length) setChips(reply.chips);
  }

  // ---------------------------------------------------------------- understanding a message
  function answer(q) {
    const text = norm(q), toks = tokensOf(q);
    const emoji = /[\u{1F600}-\u{1F64F}\u{2764}\u{1F44D}\u{1F525}\u{1F60D}\u{1F389}\u{2728}\u{1F44F}\u{1F64C}]/u.test(q);

    // 1. general intents, every topic's answers, and the chapters on the page
    let best = null;
    for (const it of INTENTS) {
      const s = scoreKeys(it.k, text, toks);
      if (s.score > 0 && (!best || s.score > best.s || (s.score === best.s && s.strong && !best.strong))) best = { s: s.score, strong: s.strong, it };
    }
    let gq = null;   // a topic's answer ("tell me about the royal suite")
    for (const g of GUIDES) for (const qa of g.qa) { const s = scoreKeys(qa.k, text, toks); if (s.score >= (s.strong ? 2 : 1.2) && (!gq || s.score > gq.s)) gq = { s: s.score, qa, g }; }
    const qset = new Set(toks.map(stem).filter((w) => !STOP.has(w) && w.length > 2));
    let ch = null;   // a chapter by its own words
    if (qset.size) for (const c of CHAPTERS) {
      const th = c.tw.filter((w) => qset.has(w)).length, bh = [...qset].filter((w) => c.bw.has(w)).length;
      const s = th * 2 + bh;
      if ((th >= 1 && s >= 3) || bh >= 3) if (!ch || s > ch.s) ch = { s, c };
    }
    if (emoji && (!best || best.s < 2) && !gq) best = { s: 2, strong: true, it: INTENTS.find((i) => i.id === 'positive') };
    if (best && toks.length <= 4) { const pos = INTENTS.find((i) => i.id === 'positive'); const ps = scoreKeys(pos.k, text, toks).score; if (ps >= 2 && ps >= best.s - 0.7) best = { s: ps, strong: true, it: pos }; }
    const bs = best ? best.s : 0;
    if (gq && (gq.s > bs + 0.5 || (bs < 1.4 && gq.s >= 1.2)) && (!ch || gq.s >= ch.s - 1)) {
      return { from: 'concierge', text: [gq.qa.a], chips: (gq.qa.chips || []).concat({ label: `${gq.g.icon} ${T.moreOn(gq.g)}`, mod: gq.g.id }), id: `${gq.g.id}:qa` };
    }
    if (ch && ch.s > bs + 0.5) {
      return { from: 'concierge', text: [`**${ch.c.title}.** ${ch.c.text}`], chips: [{ label: T.showChapter, go: ch.c.id }, BCHAT.C.tour, BCHAT.C.guides], id: `chapter:${ch.c.id}` };
    }
    if (best && !best.strong && best.s < 1.4 && toks.length > 2) best = null;   // one weak word in a long question isn't enough
    if (best && best.s >= 0.7) {
      const it = best.it;
      const from = 'concierge';
      const out = it.fact ? [pick(T.factLead), `__fact:${FACTS[(factIdx + 1) % FACTS.length]}`] : it.r();
      return { from, text: out, chips: it.fact ? [T.factMore, ...NAV_CHIPS.slice(0, 3)] : (it.chips || []), fx: it.fx, positive: it.positive, id: it.id };
    }
    // 2. nobody knows: a friendly fallback with ways forward
    return { from: 'concierge', text: pick(FALLBACKS), chips: NAV_CHIPS, id: 'fallback' };
  }

  function send(text) {
    text = String(text || '').trim();
    if (!text) return;
    userBubble(text);
    const r = answer(text);
    track('chat_message', { intent: r.id || 'unknown' });
    say(r);
  }

  // ---------------------------------------------------------------- actions: they drive the story itself
  const leaveForPage = (fn, ms = 280) => {   // phones: close the chat first; desktop full screen: back to the card
    if (isPhone()) close(); else if (full) setFull(false);
    setTimeout(fn, isPhone() ? ms : 60);
  };
  function goChapter(id) {
    track('chat_action', { action: 'go', to: id });
    leaveForPage(() => {
      if (has('touring') && touring && has('stopTour')) stopTour();
      if (has('exploring') && exploring && has('exitExplore')) exitExplore();
      const i = has('sections') ? sections.findIndex((s) => s.id === id) : -1;
      if (i >= 0 && has('goTo')) goTo(i);
      else document.getElementById(id)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    });
  }
  function act(name) {
    track('chat_action', { action: name });
    if (name === 'guides') { say({ from: 'concierge', text: [T.pickTopic, '__guidecards'], chips: [BCHAT.C.tour, BCHAT.C.explore, BCHAT.C.fact] }); return; }
    if (name === 'tour') { close(); setTimeout(() => { if (has('startTour')) startTour(0); else document.getElementById('tourLink')?.click(); }, 300); return; }
    if (name === 'explore') { close(); setTimeout(() => { if (has('enterExplore')) enterExplore(); else document.getElementById('enterExplore')?.click(); }, 300); return; }
    if (name === 'cyber') { document.getElementById('modeCyber')?.click(); sys(T.cyberOn); return; }
    if (name === 'classic') { document.getElementById('modeClassic')?.click(); sys(T.classicOn); return; }
    if (name === 'mode') { act(isCyber() ? 'classic' : 'cyber'); return; }
    if (name === 'arabic' || name === 'english') { location.href = T.otherPage; return; }
  }
  function runChip(c) {
    if (c.guide || c.mod) { topic(c.guide || c.mod); return; }
    if (c.act === 'guides') { userBubble(c.label.replace(/^\S+\s/, '')); act('guides'); return; }
    if (c.ask) { send(c.ask); return; }
    if (c.go) { goChapter(c.go); return; }
    if (c.href) { track('chat_action', { action: 'link', to: c.href }); window.open(c.href, '_blank', 'noopener'); return; }
    if (c.act) act(c.act);
  }
  // suggestions: one row that slides sideways (arrows, mouse wheel, drag, touch)
  function chipEdges() {
    const max = chipsEl.scrollWidth - chipsEl.clientWidth;
    const pos = Math.abs(chipsEl.scrollLeft);   // right-to-left: scrollLeft runs from 0 to -max
    chipbar.classList.toggle('can-prev', pos > 2);
    chipbar.classList.toggle('can-next', pos < max - 2);
  }
  chipsEl.addEventListener('scroll', chipEdges, { passive: true });
  chipbar.addEventListener('click', (e) => { const n = e.target.closest('[data-chipnav]'); if (n) chipsEl.scrollBy({ left: (RTL ? -1 : 1) * Number(n.dataset.chipnav) * chipsEl.clientWidth * 0.7, behavior: reduced ? 'auto' : 'smooth' }); });
  chipsEl.addEventListener('wheel', (e) => {
    if (chipsEl.scrollWidth <= chipsEl.clientWidth) return;
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    e.preventDefault(); chipsEl.scrollLeft += RTL ? -d : d;
  }, { passive: false });
  let drag = null, suppressClick = false;
  chipsEl.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button === 0) drag = { x: e.clientX, left: chipsEl.scrollLeft, moved: false }; });
  window.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 5) { drag.moved = true; chipsEl.classList.add('is-dragging'); }
    if (drag.moved) chipsEl.scrollLeft = drag.left - dx;
  });
  window.addEventListener('pointerup', () => {
    if (drag?.moved) { suppressClick = true; setTimeout(() => { suppressClick = false; chipsEl.classList.remove('is-dragging'); }, 0); }
    drag = null;
  });
  new ResizeObserver(chipEdges).observe(chipsEl);   // also when the card goes full screen
  chipsEl.addEventListener('click', (e) => { if (suppressClick) return; const b = e.target.closest('.bc-chip'); if (b?._chip) runChip(b._chip); });
  log.addEventListener('click', (e) => { const c = e.target.closest('.bc-guidecard'); if (c) { const g = guideById(c.dataset.guide); userBubble(g.name); topic(g.id); } });
  form.addEventListener('submit', (e) => { e.preventDefault(); const v = input.value; input.value = ''; send(v); });

  // ---------------------------------------------------------------- open / close / full screen
  function intro() {
    started = true;
    const first = !store.get(SEEN_KEY);
    store.set(SEEN_KEY, '1');
    sys(first ? T.firstVisit : T.backVisit);
    say({ from: 'concierge', text: first ? INTRO_FIRST : INTRO_BACK, chips: INTRO_CHIPS, fx: first ? 'gold' : undefined });
  }
  function setFull(v) {
    full = v;
    panel.classList.toggle('is-full', v); root.classList.toggle('is-full', v);
    const b = $('[data-bc="full"]'); b.innerHTML = v ? ICON.shrink : ICON.full;
    b.setAttribute('aria-label', v ? T.exitFull : T.full); b.title = b.getAttribute('aria-label');
    panel.setAttribute('aria-modal', String(v || isPhone()));
    requestAnimationFrame(scroll);
  }
  function show() {
    if (open) return;
    open = true;
    panel.hidden = false;
    root.classList.add('is-open', 'was-opened');
    document.documentElement.classList.toggle('bchat-lock', isPhone());
    fab.setAttribute('aria-expanded', 'true'); fab.setAttribute('aria-label', T.fabClose);
    requestAnimationFrame(() => panel.classList.add('is-in'));
    if (isPhone()) setFull(true);
    if (!started) intro();
    if (!isPhone()) setTimeout(() => input.focus({ preventScroll: true }), 320);
    track('chat_open');
  }
  function close() {
    if (!open) return;
    open = false;
    panel.classList.remove('is-in'); root.classList.remove('is-open');
    document.documentElement.classList.remove('bchat-lock');
    fab.setAttribute('aria-expanded', 'false'); fab.setAttribute('aria-label', T.fabOpen);
    setTimeout(() => { if (!open) { panel.hidden = true; if (full && !isPhone()) setFull(false); } }, 260);
  }
  function reset() {
    log.innerHTML = ''; setChips([]); queue.length = 0;
    guide = HOME; applyTheme(HOME);
    sys(T.fresh);
    say({ from: 'concierge', text: [T.freshText], chips: INTRO_CHIPS });
  }
  fab.addEventListener('click', () => (open ? close() : show()));
  fab.addEventListener('pointerenter', () => fabFx.hover(true));
  fab.addEventListener('pointerleave', () => fabFx.hover(false));
  document.addEventListener('burj:chat-open', () => setTimeout(show, 60));
  $('.bchat-backdrop').addEventListener('click', () => setFull(false));
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('[data-bc]'); if (!b) return;
    if (b.dataset.bc === 'close') close(); else if (b.dataset.bc === 'full') setFull(!full); else if (b.dataset.bc === 'reset') reset();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !open || document.querySelector('dialog[open], .ab-photo-box.ab-open')) return;
    if (full && !isPhone()) setFull(false); else close();
  });
  window.matchMedia('(max-width: 767.98px)').addEventListener?.('change', (e) => {
    if (!open) return;
    document.documentElement.classList.toggle('bchat-lock', e.matches);
    setFull(e.matches);
  });

  // ---------------------------------------------------------------- stay clear of the story's own bottom bars
  // Cyber mode's status bar (#hudBar, full width at the bottom) and, on phones, the guided-tour bar (#tourbar)
  const hudBar = document.getElementById('hudBar'), tourBar = document.getElementById('tourbar');
  function lift() {
    let px = 0;
    if (hudBar && getComputedStyle(hudBar).display !== 'none' && getComputedStyle(hudBar).visibility !== 'hidden' && +getComputedStyle(hudBar).opacity > 0.1) px = hudBar.offsetHeight;
    if (tourBar && !tourBar.hidden && isPhone()) px = Math.max(px, tourBar.offsetHeight + 18);
    root.style.setProperty('--bc-lift', `${px}px`);
  }
  if (hudBar) { new ResizeObserver(lift).observe(hudBar); hudBar.addEventListener('transitionend', lift); }
  if (tourBar) new MutationObserver(lift).observe(tourBar, { attributes: true, attributeFilter: ['hidden'] });
  new MutationObserver(lift).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('resize', lift);

  // ---------------------------------------------------------------- start: after the loading screen has gone
  applyTheme(HOME);
  if (store.get(SEEN_KEY)) root.classList.add('was-opened');
  fabFx.start();
  const ready = () => { root.classList.add('is-ready'); lift(); };
  const waitBoot = () => {
    const boot = document.getElementById('boot'), cy = document.documentElement.classList.contains('ab-cyber-boot');
    if (!boot && !cy) ready(); else setTimeout(waitBoot, 300);
  };
  waitBoot();
  setTimeout(ready, 26000);   // the loader gives up at 25 s

  window.BurjChat = { open: show, close, send, topic, answer };
})();
