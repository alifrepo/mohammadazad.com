// Languages: the English page (index.html) and the Arabic page (ar.html, right to left), linked by EN | عربي.
'use strict';

// ============================================================================================
// LANGUAGES — two pages share the same css/ and js/: index.html in English and ar.html in Arabic (lang="ar",
// dir="rtl"). ar.html is generated from index.html by tools/build-ar.mjs with the translations in i18n/ar.json, so
// edit the English page, then re-run the script (see the README). Text that the scripts write (hotspot popups, the
// Helipad Moments carousel, tooltips, HUD, 3D labels, the tour bar ...) goes through tr(), which looks it up in the
// I18N_AR dictionary of js/i18n-ar.js; only ar.html loads that file. In Arabic the layout mirrors (css/rtl.css) and
// the 3D view is framed on the other side of the cards (isRTL() in js/main-loop.js).
// ============================================================================================
const LANG = document.documentElement.lang === 'ar' ? 'ar' : 'en';
const isRTL = () => document.documentElement.dir === 'rtl';
const i18nNorm = (s) => String(s).replace(/\s+/g, ' ').trim();
// translate one string written by a script (anything not in the dictionary stays as it is)
const tr = (s) => (LANG === 'ar' && typeof I18N_AR !== 'undefined' && s && I18N_AR[i18nNorm(s)]) || s;

// the language links keep your place: they point at the section in the middle of the screen (both pages share ids)
document.querySelectorAll('.ab-langswitch a').forEach((a) => a.addEventListener('click', () => {
  const mid = window.innerHeight / 2;
  const sec = [...document.querySelectorAll('main [id], header[id], footer[id]')].find((el) => { const r = el.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; });
  if (sec) a.href = `${a.getAttribute('href').split('#')[0]}#${sec.id}`;
}));
