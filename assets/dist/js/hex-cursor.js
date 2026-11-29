/*!
 * Hex cursor (home + about pages)
 * Fine pointers with motion allowed only; the native cursor stays visible.
 * - a small hexagon core sits on the pointer, a hex ring trails it and slowly turns
 * - over anything clickable the ring opens up, turns 30deg and fills; small controls lean towards the pointer
 * - a click sends out a hex shockwave
 * Colours come from --bs-primary-rgb, so the cursor follows the light / dark theme by itself.
 */
(function () {
  if (!window.matchMedia) return;
  if (!matchMedia('(pointer: fine)').matches) return;
  if (!matchMedia('(prefers-reduced-motion: no-preference)').matches) return;

  var CLICKABLE = 'a, button, [role="button"], [role="tab"], summary, label, select, [data-bs-toggle], .al-cursor-pointer';
  var TEXT = 'input, textarea, [contenteditable="true"]';
  var HEX = '50% 0%, 93.3% 25%, 93.3% 75%, 50% 100%, 6.7% 75%, 6.7% 25%';

  var css = '' +
    '.hx-cursor{position:fixed;inset:0;pointer-events:none;z-index:2147483000;--hx:var(--bs-primary-rgb,89,255,192)}' +
    '.hx-cursor>*{position:absolute;top:0;left:0;will-change:transform;opacity:0;transition:opacity .25s ease}' +
    '.hx-cursor.is-on>.hx-dot,.hx-cursor.is-on>.hx-ring{opacity:1}' +
    '.hx-dot{width:8px;height:8px;margin:-4px 0 0 -4px;background:rgb(var(--hx));clip-path:polygon(' + HEX + ')}' +
    '.hx-ring{width:36px;height:36px;margin:-18px 0 0 -18px}' +
    '.hx-ring svg{display:block;width:100%;height:100%;overflow:visible;transition:transform .35s cubic-bezier(.2,.8,.2,1)}' +
    '.hx-ring polygon{fill:rgba(var(--hx),0);stroke:rgba(var(--hx),.7);stroke-width:1.5;vector-effect:non-scaling-stroke;stroke-dasharray:4 3;transition:fill .3s ease,stroke .3s ease}' +
    '.hx-ring .hx-tick{fill:rgb(var(--hx))}' +
    '.hx-cursor.is-hover .hx-ring svg{transform:scale(1.65) rotate(30deg)}' +
    '.hx-cursor.is-hover .hx-ring polygon{fill:rgba(var(--hx),.12);stroke:rgba(var(--hx),.95);stroke-dasharray:none}' +
    '.hx-cursor.is-hover>.hx-dot{transform-origin:center}' +
    '.hx-cursor.is-text>.hx-ring{opacity:0}' +
    '.hx-cursor.is-down .hx-ring svg{transform:scale(1.25) rotate(30deg)}' +
    '.hx-pulse{width:24px;height:24px;margin:-12px 0 0 -12px;opacity:1;border:0;background:rgba(var(--hx),.55);clip-path:polygon(' + HEX + ');animation:hx-pulse .6s cubic-bezier(.2,.7,.3,1) forwards}' +
    '.hx-pulse::after{content:"";position:absolute;inset:2px;background:var(--bs-body-bg,#000e23);clip-path:polygon(' + HEX + ')}' +
    '@keyframes hx-pulse{from{scale:.4;opacity:.9}to{scale:3.4;opacity:0}}' +
    /* theme looks: a neon glow in the dark, crisp deeper ink in the light */
    'html:not([data-theme="light"]) .hx-dot,html:not([data-theme="light"]) .hx-ring svg{filter:drop-shadow(0 0 6px rgba(var(--hx),.7))}' +
    'html[data-theme="light"] .hx-ring polygon{stroke:rgba(var(--hx),.85)}' +
    'html[data-theme="light"] .hx-cursor.is-hover .hx-ring polygon{fill:rgba(var(--hx),.14)}' +
    'html[data-theme="light"] .hx-dot{box-shadow:none}';

  function start() {
    var style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);

    var layer = document.createElement('div');
    layer.className = 'hx-cursor';
    layer.setAttribute('aria-hidden', 'true');
    var ring = document.createElement('div');
    ring.className = 'hx-ring';
    ring.innerHTML = '<svg viewBox="0 0 36 36"><polygon points="18,1.5 32.3,9.75 32.3,26.25 18,34.5 3.7,26.25 3.7,9.75"/>' +
      '<rect class="hx-tick" x="17" y="-1" width="2" height="4"/></svg>';
    var svg = ring.firstChild;
    var dot = document.createElement('span');
    dot.className = 'hx-dot';
    layer.appendChild(ring);
    layer.appendChild(dot);
    document.body.appendChild(layer);

    var px = -100, py = -100, rx = -100, ry = -100, spin = 0, raf = 0, visible = false;
    var hoverEl = null, magnetEl = null;

    function place(el, x, y) { el.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)'; }

    function release() {
      if (!magnetEl) return;
      magnetEl.style.transition = 'translate .35s cubic-bezier(.2,.8,.2,1)';
      magnetEl.style.translate = '';
      magnetEl = null;
    }

    // small controls (header icons, tabs, buttons) lean a few pixels towards the pointer
    function magnet() {
      if (!hoverEl) return release();
      var r = hoverEl.getBoundingClientRect();
      if (r.width > 260 || r.height > 90) return release();
      if (magnetEl !== hoverEl) { release(); magnetEl = hoverEl; magnetEl.style.transition = 'translate .15s ease-out'; }
      var dx = (px - (r.left + r.width / 2)) * 0.18;
      var dy = (py - (r.top + r.height / 2)) * 0.28;
      dx = Math.max(-6, Math.min(6, dx));
      dy = Math.max(-4, Math.min(4, dy));
      magnetEl.style.translate = dx.toFixed(1) + 'px ' + dy.toFixed(1) + 'px';
    }

    function frame() {
      raf = 0;
      if (!visible) return;
      rx += (px - rx) * 0.2;
      ry += (py - ry) * 0.2;
      place(dot, px, py);
      place(ring, rx, ry);
      if (!hoverEl) {
        spin = (spin + 0.6) % 360;
        svg.style.rotate = spin.toFixed(1) + 'deg';
      }
      magnet();
      if (Math.abs(px - rx) > 0.1 || Math.abs(py - ry) > 0.1 || !hoverEl) raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }

    document.addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      px = e.clientX; py = e.clientY;
      if (!visible) { visible = true; rx = px; ry = py; layer.classList.add('is-on'); }
      var t = e.target && e.target.closest ? e.target : null;
      var text = t && t.closest(TEXT);
      var hit = !text && t && t.closest(CLICKABLE);
      if (hit && (hit.disabled || hit.getAttribute('aria-disabled') === 'true')) hit = null;
      hoverEl = hit || null;
      layer.classList.toggle('is-hover', !!hoverEl);
      layer.classList.toggle('is-text', !!text);
      if (hoverEl) svg.style.rotate = spin.toFixed(1) + 'deg';
      kick();
    }, { passive: true });

    document.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || !visible) return;
      layer.classList.add('is-down');
      var p = document.createElement('span');
      p.className = 'hx-pulse';
      place(p, e.clientX, e.clientY);
      layer.appendChild(p);
      p.addEventListener('animationend', function () { p.remove(); });
    });
    document.addEventListener('pointerup', function () { layer.classList.remove('is-down'); });

    function hide() { visible = false; layer.classList.remove('is-on', 'is-hover', 'is-text'); hoverEl = null; release(); }
    document.documentElement.addEventListener('pointerleave', hide);
    window.addEventListener('blur', hide);
    document.addEventListener('visibilitychange', function () { if (document.hidden) hide(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
