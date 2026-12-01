/**
 * Honey bee cursor.
 * A small precise dot marks the real pointer; a honey bee flies after it,
 * turns to face its flight direction, flaps its wings, hovers in place when
 * you stop, and leaves a faint trail of pollen. Over buttons it grows a little,
 * over screenshots it shows "View". Mouse / pen only; touch keeps the default.
 */
const BEE_SVG = `
<svg class="bee" viewBox="-50 -50 100 100" aria-hidden="true">
  <defs>
    <linearGradient id="beeBody" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFD54A"/><stop offset="1" stop-color="#F2A900"/>
    </linearGradient>
    <linearGradient id="beeWing" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FFFFFF" stop-opacity=".85"/><stop offset="1" stop-color="#BFDBFE" stop-opacity=".45"/>
    </linearGradient>
  </defs>
  <g class="bee__wings">
    <g class="bee__wing bee__wing--l"><ellipse cx="-17" cy="-6" rx="17" ry="9" transform="rotate(-25 -17 -6)" fill="url(#beeWing)" stroke="#fff" stroke-width="1.5"/><ellipse cx="-13" cy="6" rx="11" ry="6" transform="rotate(15 -13 6)" fill="url(#beeWing)" stroke="#fff" stroke-width="1.2"/></g>
    <g class="bee__wing bee__wing--r"><ellipse cx="17" cy="-6" rx="17" ry="9" transform="rotate(25 17 -6)" fill="url(#beeWing)" stroke="#fff" stroke-width="1.5"/><ellipse cx="13" cy="6" rx="11" ry="6" transform="rotate(-15 13 6)" fill="url(#beeWing)" stroke="#fff" stroke-width="1.2"/></g>
  </g>
  <ellipse cx="0" cy="12" rx="11" ry="17" fill="url(#beeBody)"/>
  <path d="M-10.5 6 Q0 9 10.5 6 L10 11 Q0 14 -10 11Z M-9.5 17 Q0 20 9.5 17 L8 22 Q0 25 -8 22Z" fill="#2A1B07"/>
  <path d="M0 29 L-2.5 25 L2.5 25Z" fill="#2A1B07"/>
  <circle cx="0" cy="-6" r="8.5" fill="#C98A12"/>
  <circle cx="0" cy="-17" r="7.5" fill="#2A1B07"/>
  <circle cx="-3.6" cy="-19" r="2.4" fill="#fff" opacity=".85"/><circle cx="3.6" cy="-19" r="2.4" fill="#fff" opacity=".85"/>
  <path d="M-3 -23 Q-8 -32 -12 -33 M3 -23 Q8 -32 12 -33" stroke="#2A1B07" stroke-width="1.8" fill="none" stroke-linecap="round"/>
</svg>`;

export function initCursor({ reducedMotion }) {
  // Turns on whenever a real mouse or pen moves (works on touch laptops too),
  // and steps aside as soon as a finger touches the screen.

  const dot = document.createElement('div');
  dot.className = 'cursor-dot';
  dot.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><polygon class="cursor-dot__ring" points="12,1.5 21.1,6.75 21.1,17.25 12,22.5 2.9,17.25 2.9,6.75"/><polygon class="cursor-dot__core" points="12,7.5 15.9,9.75 15.9,14.25 12,16.5 8.1,14.25 8.1,9.75"/></svg>';
  const bee = document.createElement('div');
  bee.className = 'cursor-bee';
  bee.innerHTML = `${BEE_SVG}<span class="cursor-bee__label al-clip al-corner-all-4">View</span>`;
  document.body.append(bee, dot);
  document.documentElement.classList.add('has-cursor');

  // Pollen trail (small pool of dots, reused)
  const pollen = Array.from({ length: 14 }, () => {
    const p = document.createElement('span');
    p.className = 'cursor-pollen';
    document.body.appendChild(p);
    return p;
  });
  let pollenIdx = 0, pollenClock = 0;

  const pos = { x: innerWidth / 2, y: innerHeight / 2 };
  const fly = { x: pos.x, y: pos.y };
  let hoverState = '';
  let angle = 0, visible = false, t = 0, last = performance.now(), wasFast = false;

  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') { visible = false; document.documentElement.classList.remove('cursor-on'); }
  }, { passive: true });
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    pos.x = e.clientX; pos.y = e.clientY;
    if (!visible) { visible = true; fly.x = pos.x; fly.y = pos.y; document.documentElement.classList.add('cursor-on'); }
    const el = e.target;
    const zoom = el.closest?.('[data-zoom]');
    const hot = el.closest?.('a, button, label, summary, [role="tab"], input[type="range"]');
    const text = el.closest?.('input:not([type="range"]):not([type="checkbox"]):not([type="radio"]), textarea, select');
    const state = (zoom ? 'z' : hot ? 'h' : '') + (text ? 't' : '');
    if (state !== hoverState) {
      hoverState = state;
      bee.classList.toggle('is-hot', !!hot && !zoom);
      bee.classList.toggle('is-zoom', !!zoom);
      bee.classList.toggle('is-text', !!text);
    }
  }, { passive: true });
  // Content moves under a still pointer while scrolling: drop hover states until it moves again
  window.addEventListener('scroll', () => {
    if (!hoverState) return;
    hoverState = '';
    bee.classList.remove('is-hot', 'is-zoom', 'is-text');
  }, { passive: true });
  document.addEventListener('pointerleave', () => { visible = false; document.documentElement.classList.remove('cursor-on'); });
  window.addEventListener('pointerdown', () => { bee.classList.add('is-down'); document.documentElement.classList.add('cursor-down'); });
  window.addEventListener('pointerup', () => { bee.classList.remove('is-down'); document.documentElement.classList.remove('cursor-down'); });

  (function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min((now - last) / 1000, 0.05) || 0.016; last = now; t += dt;

    // The bee flies a little behind the pointer, sitting just off its tip
    const tx = pos.x + 22, ty = pos.y + 22;
    const k = reducedMotion ? 1 : 1 - Math.exp(-dt * 9);
    const dx = tx - fly.x, dy = ty - fly.y;
    fly.x += dx * k; fly.y += dy * k;
    const speed = Math.hypot(dx, dy);

    // Face the flight direction when moving; drift back upright when hovering
    let target = speed > 2 ? Math.atan2(dy, dx) * 180 / Math.PI + 90 : Math.sin(t * 1.6) * 12;
    let diff = ((target - angle + 540) % 360) - 180;
    angle += diff * Math.min(1, dt * 8);

    // Hover bob
    const bobX = reducedMotion ? 0 : Math.sin(t * 3.1) * 2.2;
    const bobY = reducedMotion ? 0 : Math.cos(t * 4.3) * 2.6;
    dot.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
    bee.style.transform = `translate3d(${fly.x + bobX}px, ${fly.y + bobY}px, 0)`;
    bee.style.setProperty('--angle', `${angle}deg`);
    const fast = speed > 18;
    if (fast !== wasFast) { bee.classList.toggle('is-fast', fast); wasFast = fast; }

    // Drop pollen while flying
    pollenClock += dt;
    if (!reducedMotion && visible && speed > 6 && pollenClock > 0.045) {
      pollenClock = 0;
      const p = pollen[pollenIdx++ % pollen.length];
      const px = fly.x + Math.sin(angle * Math.PI / 180) * 14;
      const py = fly.y + Math.cos(angle * Math.PI / 180) * 14;
      // Web Animations API: restarting needs no layout reads (no forced reflow)
      p.animate(
        [
          { transform: `translate3d(${px}px, ${py}px, 0) scale(1)`, opacity: 0.9 },
          { transform: `translate3d(${px}px, ${py + 10}px, 0) scale(0.2)`, opacity: 0 }
        ],
        { duration: 900, easing: 'ease-out', fill: 'forwards' }
      );
    }
  })(performance.now());
}
