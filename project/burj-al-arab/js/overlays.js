// Screen overlays on the 3D view: globe labels, hand-drawn notes and the numbered hotspots with their popups.
'use strict';

// ---------------------------------------------------------------- globe labels
const labelsEl = $('labels');
// GLOBE LABELS — text, latitude / longitude, optional style class (big | city | poi | small) and an
// optional key when two labels share the same text. Chapters list the keys/texts to show in `labels`.
const labelDefs = [
  { text: 'UAE', lat: 23.6, lon: 54.3, cls: 'ab-big' }, { text: 'DUBAI', lat: 25.2, lon: 55.27, cls: 'ab-city' },
  { key: 'DUBAI_CITY', text: 'DUBAI', lat: 25.0, lon: 55.4, cls: 'ab-big' }, { key: 'BURJ', text: 'BURJ AL ARAB', lat: 25.1412, lon: 55.1853, cls: 'ab-poi' },
].map((d) => {
  const el = document.createElement('div');
  el.className = `ab-glabel ${d.cls || ''}`;
  el.textContent = tr(d.text);
  el.style.opacity = '0';
  labelsEl.appendChild(el);
  return { ...d, el, pos: globeWorld(d.lat, d.lon, GR * 1.01) };
});

// ---------------------------------------------------------------- annotations (hand-drawn style overlay)
const annotSvg = $('annot');
const annots = [];
order.forEach((id, ci) => {
  const a = chapters[id].annot;
  if (!a) return;
  const g = document.createElementNS(SVGNS, 'g');
  const paths = a.paths.map(() => {
    const p = document.createElementNS(SVGNS, 'path');
    p.setAttribute('stroke', a.color);
    p.setAttribute('pathLength', '1');
    p.setAttribute('stroke-dasharray', '1');
    g.appendChild(p);
    return p;
  });
  const mk = (lab) => {
    if (!lab) return null;
    const t = document.createElementNS(SVGNS, 'text');
    t.setAttribute('fill', a.color);
    if (lab.small) t.setAttribute('style', 'font-size:22px');
    t.textContent = tr(lab.text);
    g.appendChild(t);
    return t;
  };
  const t1 = mk(a.label), t2 = mk(a.label2);
  g.style.opacity = '0';
  annotSvg.appendChild(g);
  annots.push({ ci, space: spaceOf(ci), a, g, paths, t1, t2 });
});

// ---------------------------------------------------------------- hotspots
const pinsEl = $('pins');
const pinCard = $('pincard');
const pins = [];
// numbered per area in story order (outside, the lobby and atrium, Al Mahara, the Royal Suite each run 1, 2, 3 ...),
// so a number is never repeated within one place, also when Explore mode shows a whole area's hotspots at once
const pinCount = {};
order.forEach((id, ci) => {
  (chapters[id].pins || []).forEach((p) => {
    const sp = spaceOf(ci);
    pinCount[sp] = (pinCount[sp] || 0) + 1;
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'ab-pin position-absolute rounded-circle d-flex align-items-center justify-content-center p-0 al-cursor-pointer';
    el.textContent = String(pinCount[sp]);
    el.setAttribute('aria-label', tr(p.title));
    el.dataset.off = 'true';
    el.addEventListener('click', (e) => { e.stopPropagation(); openPin(p, el); });
    pinsEl.appendChild(el);
    pins.push({ el, pos: p.anchor(), chapter: ci, space: spaceOf(ci), data: p });
  });
});
let openPinEl = null;
// PIN_PHOTOS — a real photograph shown at the top of each hotspot popup, keyed by the hotspot title used in PI(...).
//   src     image path (keep images in media/)
//   pos     CSS object-position: which part of the photo to show in the 310 × 140 px strip ('x% y%')
//   alt     description for screen readers and the enlarged view
//   credit  photographer / agency shown on the photo
// Hotspots without an entry simply show text. Add or change entries here.
const SUPPLIED = 'Photo supplied by page owner';
const PIN_PHOTOS = {
  'The bridge': { src: 'media/burj-aerial.jpg', pos: '42% 92%', alt: 'Aerial view: the curving bridge from Jumeirah Beach to the island', credit: SUPPLIED },
  'Pool lawn': { src: 'media/burj-aerial.jpg', pos: '58% 90%', alt: 'Aerial view of the island and its pool deck', credit: SUPPLIED },
  'Wave breakers': { src: 'media/burj-aerial.jpg', pos: '50% 96%', alt: 'The island seen from above, ringed by its breakwater', credit: SUPPLIED },
  'The mast': { src: 'media/burj-side.jpg', pos: '55% 45%', alt: 'Side view: the concrete mast at the back of the hotel', credit: SUPPLIED },
  'The spire': { src: 'media/burj-side.jpg', pos: '60% 8%', alt: 'The spire rising above the arches', credit: SUPPLIED },
  'The arch': { src: 'media/burj-front.jpg', pos: '50% 35%', alt: 'Front view: the two white arches meeting above the roof', credit: SUPPLIED },
  'Outriggers': { src: 'media/burj-front.jpg', pos: '20% 50%', alt: 'Arch and outriggers tying it back to the building', credit: SUPPLIED },
  'Double fabric skin': { src: 'media/burj-front.jpg', pos: '50% 62%', alt: 'The white fabric sail between the glass wings', credit: SUPPLIED },
  'Glass walls': { src: 'media/burj-side.jpg', pos: '78% 60%', alt: 'Blue glass side wall banded in white', credit: SUPPLIED },
  'The cone': { src: 'media/helipad.jpg', pos: '45% 55%', alt: 'A helicopter above the helipad and its cone-shaped support', credit: SUPPLIED },
  'Al Muntaha': { src: 'media/burj-side.jpg', pos: '70% 40%', alt: 'Al Muntaha cantilevered from the top of the mast', credit: SUPPLIED },
  'Stepped fountain': { src: 'media/inside-fountain.jpg', pos: '50% 80%', alt: 'Black granite at the foot of the atrium below the gold columns', credit: 'Brooks Kraft / Getty Images' },
  'Gold columns': { src: 'media/inside-columns.jpg', pos: '50% 30%', alt: 'Gold-leaf columns and crescent arches in the atrium', credit: 'UniversalImagesGroup / Getty Images' },
  'Aquariums': { src: 'media/inside-aquarium.jpg', pos: '40% 50%', alt: 'An escalator running beside a floor-to-ceiling aquarium', credit: 'Brooks Kraft / Getty Images' },
  'Tableside view': { src: 'media/inside-mahara.jpg', pos: '45% 50%', alt: 'Al Mahara: red velvet chairs facing the aquarium', credit: 'Rodrigo Kristensen / 500px / Getty Images' },
  // Royal Suite: drop the photos into media/ with these names and they appear. Missing files are skipped quietly.
  'A revolving bed': { src: 'media/royal-bed.jpg', pos: '50% 50%', alt: 'The revolving canopy bed in the Royal Suite', credit: 'Add your credit here' },
  'Dining for 12': { src: 'media/royal-dining.jpg', pos: '50% 50%', alt: 'The Royal Suite dining room', credit: 'Add your credit here' },
};
const pinPhoto = $('pinphoto'), pinImg = $('pinimg');
// Photos are preloaded and the strip is only shown once the image has loaded, so a missing file (for example a
// Royal Suite photo not added yet) never flashes an empty strip. Files that failed once are remembered.
const photoState = new Map();   // src -> 'ok' | 'missing' | Promise
const loadPhoto = (src) => {
  if (!photoState.has(src)) {
    photoState.set(src, new Promise((res) => {
      const im = new Image();
      im.onload = () => { photoState.set(src, 'ok'); res('ok'); };
      im.onerror = () => { photoState.set(src, 'missing'); res('missing'); };
      im.src = src;
    }));
  }
  return Promise.resolve(photoState.get(src));
};
let openPinTitle = '';   // the open popup's English title (PIN_PHOTOS is keyed by it, whatever the page's language)
const enlargePin = () => { const ph = PIN_PHOTOS[openPinTitle]; if (ph && window.openPhotoBox) window.openPhotoBox(ph.src, tr(ph.alt), tr(ph.credit), pinPhoto); };
pinPhoto.addEventListener('click', enlargePin);
pinPhoto.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); enlargePin(); } });
function openPin(p, el) {
  openPinTitle = p.title;
  $('pintitle').textContent = tr(p.title); $('pintext').textContent = tr(p.text);
  const ph = PIN_PHOTOS[p.title];
  const showPhoto = (on) => { pinPhoto.hidden = !on; pinCard.classList.toggle('ab-has-photo', on); placeCard(); };
  if (ph && photoState.get(ph.src) === 'ok') pinImg.src = ph.src;
  showPhoto(!!ph && photoState.get(ph.src) === 'ok');
  if (ph) {
    pinImg.alt = tr(ph.alt); pinImg.style.objectPosition = ph.pos || '50% 50%'; $('pincredit').textContent = tr(ph.credit);
    loadPhoto(ph.src).then((st) => {
      if (openPinTitle !== p.title || pinCard.hidden) return;   // another popup opened meanwhile
      if (st === 'ok') { pinImg.src = ph.src; showPhoto(true); } else showPhoto(false);
    });
  }
  pinCard.hidden = false; openPinEl = el; placeCard();
}
function placeCard() {
  if (!openPinEl || pinCard.hidden) return;
  const r = openPinEl.getBoundingClientRect();
  const w = pinCard.offsetWidth, h = pinCard.offsetHeight;
  let x = r.right + 10, y = r.top - 8;
  if (x + w > innerWidth - 12) x = r.left - w - 10;
  x = Math.max(12, Math.min(x, innerWidth - w - 12));
  y = Math.max(16, Math.min(y, innerHeight - h - 12));
  pinCard.style.left = `${x}px`;
  pinCard.style.top = `${y}px`;
}
function closePin() { pinCard.hidden = true; openPinEl = null; }
$('pinclose').addEventListener('click', closePin);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !document.querySelector('.ab-photo-box.ab-open')) closePin(); });
// A click outside the popup closes it; a drag (orbiting in explore mode) does not.
let pinDown = null;
document.addEventListener('pointerdown', (e) => { pinDown = { x: e.clientX, y: e.clientY }; }, true);
document.addEventListener('click', (e) => {
  if (pinCard.hidden || pinCard.contains(e.target) || e.target.closest('.ab-pin, .ab-photo-box')) return;
  if (pinDown && Math.hypot(e.clientX - pinDown.x, e.clientY - pinDown.y) > 5) return;
  closePin();
});
