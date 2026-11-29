// The narrated guided tour.
'use strict';

// ================================================================ guided tour (narration)
const tourBar = $('tourbar'), tourText = $('tourtext');
const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
const introEl = $('intro');
// GUIDED TOUR — visits the intro and every chapter that has .ab-narr text, reading it aloud with the browser's
// speech engine (falls back to a timed pause if speech is unavailable).
const stops = [{ el: introEl, name: tr('Welcome'), go: () => introEl.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }) }]
  .concat(sections.map((s, i) => ({ el: s, name: s.dataset.nav, go: () => goTo(i) })))
  .filter((st) => st.el.querySelector('.ab-narr'));
let touring = false, tourIndex = 0, tourTimer = 0, tourToken = 0;
const narrationFor = (el) => [...el.querySelectorAll('.ab-narr')].map((n) => (n.innerText || n.textContent).replace(/\s+/g, ' ').trim().replace(/[.!?:]?$/, (m) => m || '.')).join(' ');
const sentences = (text) => text.match(/[^.!?]+[.!?]*/g)?.map((s) => s.trim()).filter(Boolean) || [text];
function speak(text, done) {
  const token = ++tourToken;
  const finish = () => { if (token === tourToken) done(); };
  const fallbackMs = Math.max(4000, text.split(/\s+/).length * 380);
  if (!synth) { tourTimer = setTimeout(finish, fallbackMs); return; }
  try {
    synth.cancel();
    const parts = sentences(text);
    let k = 0, started = false;
    const next = () => {
      if (token !== tourToken) return;
      if (k >= parts.length) { finish(); return; }
      const u = new SpeechSynthesisUtterance(parts[k++]);
      u.rate = 0.98; u.lang = LANG === 'ar' ? 'ar-SA' : 'en-GB';   // the Arabic page reads its Arabic text
      u.onstart = () => { started = true; };
      u.onend = next; u.onerror = next;
      synth.speak(u);
    };
    next();
    setTimeout(() => { if (!started && token === tourToken) { synth.cancel(); tourTimer = setTimeout(finish, fallbackMs); } }, 2500);
  } catch { tourTimer = setTimeout(finish, fallbackMs); }
}
function playStop(i) {
  if (!touring) return;
  if (i >= stops.length) { stopTour(); return; }
  tourIndex = i;
  stops[i].go();
  tourText.textContent = `${tr('Guided tour')} · ${i + 1} ${tr('of')} ${stops.length} · ${stops[i].name}`;
  tourBar.hidden = false;
  setTimeout(() => {
    if (!touring || tourIndex !== i) return;
    speak(narrationFor(stops[i].el), () => setTimeout(() => playStop(i + 1), 900 + (Number(stops[i].el.dataset.linger) || 0)));
  }, reduceMotion ? 200 : 1500);
}
function startTour(from = 0) { if (exploring) exitExplore(); touring = true; playStop(from); }
function stopTour() {
  if (!touring) return;
  touring = false; tourToken++;
  clearTimeout(tourTimer);
  try { synth?.cancel(); } catch {}
  tourBar.hidden = true;
}
$('tourLink').addEventListener('click', () => startTour(0));
$('replay').addEventListener('click', () => startTour(0));
$('tourstop').addEventListener('click', stopTour);
['wheel', 'touchmove'].forEach((ev) => window.addEventListener(ev, () => stopTour(), { passive: true }));
window.addEventListener('keydown', (e) => { if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ', 'Home', 'End'].includes(e.key)) stopTour(); });
