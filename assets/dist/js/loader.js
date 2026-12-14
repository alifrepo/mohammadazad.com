// Shared page loader — real, monotonic page-load progress with a live
// percentage (no fake looping). Each page keeps its own icon and accent
// colour via the loader markup / the --fui-accent custom property; only the
// behaviour is shared. Used by every internal page; index.html runs the same
// logic from main.js.
(function () {
  var loader = document.getElementById('fui-global-loader');
  if (!loader) return;

  var fill = loader.querySelector('.fui-small-fill');
  var pctEl = loader.querySelector('.fui-pct');
  var statusEl = loader.querySelector('.fui-status-text');

  // Apply this page's accent colour directly (cache-proof: inline styles win
  // over any stale/cached stylesheet). The icon keeps its own SVG colour.
  var accent = (loader.style.getPropertyValue('--fui-accent') || '').trim();
  if (accent) {
    if (fill) { fill.style.background = accent; fill.style.boxShadow = '0 0 8px ' + accent; }
    if (pctEl) { pctEl.style.color = accent; pctEl.style.textShadow = '0 0 6px ' + accent; }
    if (statusEl) { statusEl.style.color = accent; }
  }

  var prefersReduced =
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var target = 6;      // real target driven by load events
  var shown = 0;       // eased value actually displayed
  var pageDone = false;
  var dismissed = false;

  // Status text reflects the real phase of the load
  function statusFor(p) {
    if (p >= 99.5) return 'launch ready';
    if (p >= 75) return 'finalising experience';
    if (p >= 45) return 'rendering experience';
    if (p >= 15) return 'loading assets';
    return 'initialising systems';
  }

  // Recompute the real target from document readiness + image progress
  function recalc() {
    if (pageDone) { target = 100; return; } // page fully loaded -> go to 100%

    var base = 10;
    if (document.readyState === 'interactive') base = 40;
    if (document.readyState === 'complete') base = 92;

    var imgs = Array.prototype.slice.call(document.images);
    if (imgs.length) {
      var loaded = imgs.filter(function (i) { return i.complete; }).length;
      // images span the 40%..90% band of the bar
      base = Math.max(base, 40 + (loaded / imgs.length) * 50);
    }

    // don't claim 100% until window 'load' (or the safety net) fires
    target = Math.max(target, Math.min(95, base));
  }

  function dismiss() {
    if (dismissed) return;
    dismissed = true;
    if (fill) fill.style.width = '100%';
    if (pctEl) pctEl.textContent = '100%';
    if (statusEl) statusEl.textContent = 'launch ready';
    loader.setAttribute('aria-busy', 'false');
    loader.classList.add('fui-loaded');
    loader.addEventListener('transitionend', function (e) {
      if (e.propertyName === 'visibility' && loader.parentNode) loader.remove();
    });
    // safety fallback in case transitionend never fires
    setTimeout(function () { if (loader.parentNode) loader.remove(); }, 1400);
  }

  function render() {
    shown += (target - shown) * (prefersReduced ? 1 : 0.1);
    if (target - shown < 0.4) shown = target;

    var p = Math.min(100, shown);
    if (fill) fill.style.width = p + '%';
    if (pctEl) pctEl.textContent = Math.round(p) + '%';
    if (statusEl) statusEl.textContent = statusFor(p);

    if (pageDone && p >= 99.5) { dismiss(); return; }
    requestAnimationFrame(render);
  }

  // Wire real load signals
  Array.prototype.slice.call(document.images).forEach(function (img) {
    if (!img.complete) {
      img.addEventListener('load', recalc, { once: true });
      img.addEventListener('error', recalc, { once: true });
    }
  });
  document.addEventListener('readystatechange', recalc);
  window.addEventListener('load', function () { pageDone = true; recalc(); });

  // Safety net: never let a hung/blocked third-party resource trap the loader.
  setTimeout(function () { if (!pageDone) { pageDone = true; recalc(); } }, 8000);

  recalc();
  requestAnimationFrame(render);
})();
