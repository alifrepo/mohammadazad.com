// Page-only UI (works without WebGL): hero pause, references, Helipad Moments carousel, section rail, intro icon, card hints,
// the typed design credit in the footer.
'use strict';

// ================================================================ page-only UI (works even without WebGL)
const hero = document.querySelector('.ab-hero');
$('pauseHero').addEventListener('click', (e) => {
  const paused = hero.classList.toggle('ab-paused');
  e.currentTarget.setAttribute('aria-label', tr(paused ? 'Play background motion' : 'Pause background motion'));
  e.currentTarget.innerHTML = paused ? '<svg viewBox="0 0 12 12"><path d="M3 1l8 5-8 5z"/></svg>' : '<svg viewBox="0 0 12 12"><rect x="2" y="1" width="3" height="10"/><rect x="7" y="1" width="3" height="10"/></svg>';
});
if (reduceMotion) hero.classList.add('ab-paused');
$('refsLink').addEventListener('click', () => { $('refs').open = true; });

// helipad moments carousel
// HELIPAD MOMENTS — one object per carousel card.
//   year  : shown under the title    title : card heading     line : one-line summary
//   text  : body of the "Learn more" popup                    art  : key into ART (line drawing)
const momentsData = [
  { year: '2004', title: 'A tee shot into the Gulf', line: 'Tiger Woods drives from the pad', text: 'Before the Dubai Desert Classic, Tiger Woods stood on the helipad and drove golf balls out over the Gulf, more than 200 metres above the water.', art: 'golf' },
  { year: '2005', title: 'Tennis in the sky', line: 'Roger Federer and Andre Agassi rally 210 m up', text: 'Roger Federer and Andre Agassi played a friendly tennis match on the helipad. The photographs of the match travelled around the world.', art: 'tennis' },
  { year: '2013', title: 'Doughnuts at 210 m', line: 'David Coulthard spins a Formula One car', text: 'Former Formula One driver David Coulthard spun a Red Bull racing car in tight doughnuts on the pad, leaving tyre marks across the circle.', art: 'car' },
  { year: '2021', title: 'A plane lands', line: 'Łukasz Czepiela touches down on the pad', text: 'Polish pilot Łukasz Czepiela landed a specially adapted light aircraft on the roughly 27-metre helipad, the first fixed-wing landing there.', art: 'plane' },
];
// Line drawings for the carousel (SVG path data inside a 320×260 viewBox). `pad` is drawn under every card.
const ART = {
  pad: '<ellipse cx="160" cy="160" rx="130" ry="30"/><ellipse cx="160" cy="160" rx="104" ry="22"/><path d="M60 170 L100 210 L220 210 L260 170"/><path d="M118 210 L160 248 L202 210"/>',
  golf: '<path d="M150 158 L120 70"/><path d="M120 70 l-10 -6"/><path d="M146 156 l14 2 l-2 6 z"/><circle cx="168" cy="152" r="3"/><path d="M170 150 C 210 80 260 60 300 90" stroke-dasharray="4 6"/><path d="M160 156 v6"/>',
  tennis: '<path d="M60 150 L260 150" stroke-dasharray="3 4"/><path d="M160 120 L160 166"/><ellipse cx="96" cy="112" rx="14" ry="20" transform="rotate(-25 96 112)"/><path d="M104 128 L112 148"/><ellipse cx="226" cy="108" rx="14" ry="20" transform="rotate(25 226 108)"/><path d="M218 124 L210 146"/><circle cx="160" cy="92" r="4"/><path d="M110 104 C 130 80 150 80 158 90" stroke-dasharray="3 5"/>',
  car: '<path d="M92 156 c40 -30 120 -30 160 0" stroke-dasharray="2 5"/><path d="M80 150 c50 22 130 22 170 -2" stroke-dasharray="2 5"/><path d="M118 132 h88 l14 8 h-116 z"/><path d="M150 132 l8 -12 h12 l4 12"/><circle cx="124" cy="142" r="7"/><circle cx="200" cy="142" r="7"/><path d="M100 140 h-12 M228 140 h14"/>',
  plane: '<path d="M60 40 L150 140" stroke-dasharray="4 6"/><path d="M168 118 l60 -8 l-56 -6 z"/><path d="M150 112 l58 -4"/><path d="M120 116 h70 l14 6 h-90 z"/><path d="M118 116 l-8 -12 h8 l8 12"/><path d="M150 122 v14 M180 122 v14"/><circle cx="150" cy="138" r="3"/><circle cx="180" cy="138" r="3"/>',
};
// OUTLINE BUTTONS: every .ab-btn-outline is built into one framed design from Bootstrap and alfuix classes: corner brackets,
// a clipped 1px border with a notch at the bottom (al-clip-border, al-b-clip-x), a small tab in the notch
// (al-trapezoid-*) and the label above it. toneButtons() picks the tone from the colour behind each button and runs
// again when the mode changes (Cyber is dark everywhere): on a dark background ('light' tone) the outline, label and
// tab are white; on a light background ('dark' tone) the outline and tab are the orange highlight (Bootstrap's primary,
// set to the site orange in css/base.css) and the label is dark. On the button: data-frame="..." replaces the frame's
// d-inline-flex (e.g. the Explore "Back" button, which has its own position and display rules), data-solid gives it its
// own background (it floats over the 3D scene), data-tone="light|dark" fixes the tone.
const BTN_TONES = {
  light: { corner: 'border-white', btn: 'al-border-white-50 al-hover-bg-white-10 text-white', solid: 'bg-black bg-opacity-75', tab: 'text-white' },
  dark: { corner: 'border-primary', btn: 'al-border-primary-75 al-hover-bg-primary-10 text-dark', solid: 'bg-white', tab: 'text-primary' },
};
const BTN_ALL_TONES = Object.values(BTN_TONES).flatMap((t) => Object.values(t).join(' ').split(' '));
const BTN_CLASS = 'btn btn-lg px-5 border-0 rounded-0 al-clip-border al-border-1 al-b-clip-x al-extend-b-35 al-b-7 fw-bold al-h-50';
function frameButton(btn) {
  const frame = document.createElement('div');
  frame.className = `ab-btn-frame position-relative ${btn.dataset.frame ?? 'd-inline-flex'}`;
  btn.before(frame);
  const corner = (at, open) => `<span class="ab-btn-corner position-absolute z-1 ${at} al-size-8 border border-2 border-opacity-75 ${open} pe-none"></span>`;
  const label = document.createElement('span');
  label.className = 'd-inline-flex align-items-center al-gap-8 pb-2 fw-normal al-fs-16';
  label.append(...btn.childNodes);
  btn.append(label);
  btn.classList.add(...BTN_CLASS.split(' '));
  frame.insertAdjacentHTML('beforeend', corner('top-0 start-0', 'border-end-0 border-bottom-0') + corner('top-0 end-0', 'border-start-0 border-bottom-0'));
  frame.append(btn);
  frame.insertAdjacentHTML('beforeend', '<span class="ab-btn-tab al-trapezoid-t-4 al-trapezoid-w-64px position-absolute bottom-0 start-50 translate-middle-x"></span>'
    + corner('bottom-0 start-0', 'border-end-0 border-top-0') + corner('bottom-0 end-0', 'border-start-0 border-top-0'));
}
// 'light' (white) or 'dark' for the first solid-ish background behind el
function toneBehind(el) {
  for (let e = el.parentElement; e; e = e.parentElement) {
    const m = getComputedStyle(e).backgroundColor.match(/[\d.]+/g);
    if (!m || (m.length > 3 && +m[3] < 0.5)) continue;
    const [r, g, b] = m.map(Number);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b < 128 ? 'light' : 'dark';
  }
  return 'light';
}
function toneButtons() {
  const cy = document.body.classList.contains('ab-cyber');
  document.querySelectorAll('.ab-btn-frame').forEach((frame) => {
    const btn = frame.querySelector('.ab-btn-outline');
    const tone = btn.dataset.solid !== undefined ? (cy ? 'light' : 'dark') : btn.dataset.tone || toneBehind(frame);
    const t = BTN_TONES[tone];
    frame.querySelectorAll('.ab-btn-corner, .ab-btn-tab, .ab-btn-outline').forEach((el) => el.classList.remove(...BTN_ALL_TONES));
    frame.querySelectorAll('.ab-btn-corner').forEach((el) => el.classList.add(t.corner));
    frame.querySelector('.ab-btn-tab').classList.add(t.tab);
    btn.classList.add(...t.btn.split(' '), ...(btn.dataset.solid !== undefined ? t.solid.split(' ') : []));
  });
}

// After a mode switch, some browsers keep drawing an alfuix clip shape (al-corner, al-clip-border) with its old,
// unclipped state: the switch adds or removes a filter / backdrop-filter on those elements (Cyber's tinted photos, the
// Classic HUD's blur), and the browser doesn't rebuild the clip, so the cut corners turned square until a reload.
// Taking the clip off for a frame and putting it back makes the browser rebuild it (setCyber calls this). The timer
// puts it back even when no frame is drawn (a background tab).
function refreshClips() {
  const els = document.querySelectorAll('.al-corner, .al-clip-border');
  let back = false;
  const restore = () => { if (back) return; back = true; els.forEach((el) => el.style.removeProperty('clip-path')); };
  els.forEach((el) => el.style.setProperty('clip-path', 'none', 'important'));
  requestAnimationFrame(() => requestAnimationFrame(restore));
  setTimeout(restore, 250);
}

const track = $('track'), dotsEl = $('dots'), cards = [], dots = [];
const dlg = $('moment');
momentsData.forEach((m, i) => {
  const c = document.createElement('article');
  c.className = 'ab-moment-card d-grid al-gap-12';   // not .card: that is a Bootstrap component class
  c.innerHTML = `<svg viewBox="0 0 320 260" role="img" aria-label="${tr('Line drawing:')} ${tr(m.title)}"><g fill="none" stroke="#9c8c7a" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ART.pad}${ART[m.art]}</g></svg>
    <h3>${tr(m.title)}</h3><p>${tr(m.line)}<br>${m.year}</p>`;
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'ab-btn-outline';
  b.textContent = tr('Learn more');
  b.addEventListener('click', () => {
    $('momentyear').textContent = `${m.year} · ${tr('On the helipad')}`;
    $('momenttitle').textContent = tr(m.title);
    $('momenttext').textContent = tr(m.text);
    try { dlg.showModal(); } catch { dlg.setAttribute('open', ''); }
  });
  c.appendChild(b);
  track.appendChild(c);
  cards.push(c);
  const d = document.createElement('button');
  d.type = 'button';
  d.className = 'ab-dot rounded-circle p-0 al-cursor-pointer';
  d.setAttribute('aria-label', `${tr('Show')} ${tr(m.title)}`);
  d.addEventListener('click', () => showCard(i));
  dotsEl.appendChild(d);
  dots.push(d);
});
// frame every outline button on the page (the carousel's above, and those written in index.html), then colour them
document.querySelectorAll('.ab-btn-outline').forEach(frameButton);
toneButtons();

let cardIdx = 0;
function showCard(i, behavior = reduceMotion ? 'auto' : 'smooth') {
  cardIdx = (i + cards.length) % cards.length;
  const c = cards[cardIdx];
  track.scrollTo({ left: c.offsetLeft - (track.clientWidth - c.clientWidth) / 2, behavior });
}
function markCard() {
  const mid = track.scrollLeft + track.clientWidth / 2;
  let best = 0, bd = Infinity;
  cards.forEach((c, i) => { const d = Math.abs(c.offsetLeft + c.clientWidth / 2 - mid); if (d < bd) { bd = d; best = i; } });
  cardIdx = best;
  cards.forEach((c, i) => c.classList.toggle('ab-on', i === best));
  dots.forEach((d, i) => d.setAttribute('aria-current', String(i === best)));
}
track.addEventListener('scroll', () => requestAnimationFrame(markCard), { passive: true });
$('prev').addEventListener('click', () => showCard(cardIdx - 1));
$('next').addEventListener('click', () => showCard(cardIdx + 1));
$('momentclose').addEventListener('click', () => dlg.close());
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
requestAnimationFrame(() => { showCard(0, 'auto'); markCard(); });

// section rail (grouped like the reference: a dot per part of the story)
// RIGHT-HAND RAIL — [data-group value, tooltip label]. Every section's data-group must match one of these keys.
const groupDefs = [['welcome', 'Welcome'], ['dubai', 'Dubai'], ['sail', 'The sail'], ['inside', 'Inside'], ['stories', 'Stories'], ['visit', 'Visit']];
const railEl = $('rail');
const allSecs = [...document.querySelectorAll('[data-group]')];
const railItems = groupDefs.map(([key, en]) => {
  const label = tr(en);
  const li = document.createElement('li');
  const b = document.createElement('button');
  b.type = 'button';
  b.setAttribute('aria-label', label);
  // the part's name in a Bootstrap tooltip with an arrow, to the left of the dot (right on the Arabic page: Bootstrap flips it) (styled as .ab-rail-tip in
  // css/components.css); a plain title if Bootstrap's script was blocked
  if (window.bootstrap) new bootstrap.Tooltip(b, { title: label, placement: 'left', offset: [0, 10], customClass: 'ab-rail-tip' });
  else b.title = label;
  b.addEventListener('click', () => {
    stopTour();
    const first = allSecs.find((s) => s.dataset.group === key);
    if (first) first.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  });
  li.appendChild(b);
  railEl.appendChild(li);
  return { key, li, b };
});
function updateRail() {
  const mid = window.innerHeight / 2;
  const cur = allSecs.find((s) => { const r = s.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; }) || allSecs[0];
  const gi = groupDefs.findIndex(([k]) => k === cur.dataset.group);
  railItems.forEach((it, i) => { it.b.setAttribute('aria-current', String(i === gi)); it.li.classList.toggle('ab-done', i < gi); });
  railEl.className = `ab-rail ${cur.dataset.rail === 'light' ? 'ab-on-light' : 'ab-on-dark'}`;
}
window.addEventListener('scroll', () => requestAnimationFrame(updateRail), { passive: true });
updateRail();

// the intro's Burj Al Arab icon (a copy of the loader's drawing): it builds itself when the intro scrolls into view
const introIcon = window.burjIcon?.();
if (introIcon) {
  $('intro').prepend(introIcon);
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return;
    introIcon.classList.add('ab-play');
    io.disconnect();
  }, { threshold: 0.6 }).observe(introIcon);
}

// card hints (phones and tablets; see "Card hints" in the CSS, which decides where they show): the story cards in the
// HINT_GROUPS parts of the story (data-group) get a More / Hide button, and their heading or first paragraph is marked
// as the hint shown while folded. A tap anywhere on a folded card opens it too.
const HINT_GROUPS = ['sail', 'inside', 'stories'];
const CHEVRON = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1.5 3.5 5 7l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
document.querySelectorAll('.ab-chapter .ab-copy.ab-text-card').forEach((card) => {
  if (!HINT_GROUPS.includes(card.closest('.ab-chapter').dataset.group)) return;
  card.classList.add('ab-has-hint');
  card.querySelector('h2, h3, p')?.classList.add('ab-hint-src');
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'ab-hint-btn';
  const paint = () => {
    const open = card.classList.contains('ab-open');
    btn.innerHTML = `${tr(open ? 'Hide' : 'More')}${CHEVRON}`;
    btn.setAttribute('aria-expanded', String(open));
  };
  btn.addEventListener('click', (e) => { e.stopPropagation(); card.classList.toggle('ab-open'); paint(); });
  card.addEventListener('click', () => {
    if (card.classList.contains('ab-open') || getComputedStyle(btn).display === 'none') return;
    card.classList.add('ab-open');
    paint();
  });
  paint();
  card.append(btn);
});

// design credit (footer): the names in data-names (separated by |) are typed out letter by letter, held, deleted and
// the next one typed, in a loop, while the footer is on screen; it starts from an empty line, so the first name is
// typed too. With reduced motion the names are simply listed. Letters are counted with Array.from, so Arabic works.
// CUSTOMISE: TYPE_MS (per letter typed), DELETE_MS (per letter deleted), HOLD_MS (how long a whole name stays)
const TYPE_MS = 85, DELETE_MS = 40, HOLD_MS = 1700;
document.querySelectorAll('.ab-typed').forEach((el) => {
  const names = el.dataset.names.split('|').map((s) => s.trim()).filter(Boolean);
  if (reduceMotion || names.length < 2) { el.textContent = names.join(' · '); return; }
  let k = 0, len = 0, deleting = false, timer = 0, started = false, running = false;
  const step = () => {
    const chars = Array.from(names[k]);
    if (!deleting && len < chars.length) { len++; el.textContent = chars.slice(0, len).join(''); timer = setTimeout(step, TYPE_MS); }
    else if (!deleting) { deleting = true; timer = setTimeout(step, HOLD_MS); }
    else if (len > 0) { len--; el.textContent = chars.slice(0, len).join(''); timer = setTimeout(step, DELETE_MS); }
    else { deleting = false; k = (k + 1) % names.length; timer = setTimeout(step, 350); }
  };
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !running) {
      running = true;
      if (!started) { started = true; el.textContent = ''; }
      timer = setTimeout(step, 250);
    } else if (!e.isIntersecting && running) { running = false; clearTimeout(timer); }
  }).observe(el);
});
