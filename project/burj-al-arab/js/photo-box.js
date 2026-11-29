// The photo lightbox for the real photos in the cards (also opened from hotspot popups via window.openPhotoBox).
(function () {
  const box = document.getElementById('photoBox'), img = box.querySelector('img'), cap = box.querySelector('figcaption');
  let last = null;
  // window.openPhotoBox(src, alt, credit, returnFocusEl) is also used by the hotspot popups
  const show = (src, alt, credit, from) => {
    last = from || null;
    img.src = src; img.alt = alt;
    cap.textContent = alt + (credit ? ` · ${tr('Photo:')} ${credit}` : '');   // tr(): js/i18n.js (defined by the time a photo opens)
    box.classList.add('ab-open'); box.querySelector('button').focus();
  };
  window.openPhotoBox = show;
  const open = (f) => show(f.dataset.full, f.querySelector('img').alt, f.querySelector('.ab-cr').textContent, f);
  const close = () => { box.classList.remove('ab-open'); if (last) last.focus(); };
  document.querySelectorAll('.ab-real-photo').forEach((f) => {
    f.addEventListener('click', (e) => { e.stopPropagation(); open(f); });
    f.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(f); } });
  });
  box.addEventListener('click', (e) => { e.stopPropagation(); close(); });
  // capture phase so Escape closes only the photo, not the hotspot popup underneath it
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && box.classList.contains('ab-open')) { e.stopImmediatePropagation(); close(); } }, true);
})();
