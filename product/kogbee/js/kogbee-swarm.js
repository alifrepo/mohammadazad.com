/**
 * KogBee case study: the particle swarm behind the page.
 * Uses KogBee's own particle engine and scenes, unchanged (engine.js, scenes-app.js and the art files in this folder,
 * copied from the KogBee landing; only the bundler image imports became plain URLs), so the particles are identical:
 * up to 160,000 points baked into float textures, morphing from scene to scene on the GPU, with the simplex-noise
 * flowfield, the pointer pushing them aside and a burst on click.
 *
 * Every <section data-kb-scenes="2,3,4"> in <main> is a scroll anchor. A section with tabs lists one scene per tab;
 * the tab on show (kb:tab event from assets/dist/js/kogbee.js) picks which. Scrolling between two anchors morphs the
 * particles from one scene to the next, as on kogbee.com. hero-fx.js and section-fx.js (also from KogBee) draw the
 * worker bees, AI logos and artwork tiles over the scenes; cursor.js and pollen.js add the honey bee cursor and the
 * pollen trail.
 *
 * Scenes (scenes-app.js): 0 hero honeycomb · 1 overview (queen + 7 modules) · 2 designers · 3 developers ·
 * 4 creators · 5 bring your own keys · 6 why BYOK · 7 local projects · 8 your choices · 9 desktop · 10 ambient
 */
import { createEngine } from './engine.js';
import { buildApp } from './scenes-app.js';
import { initHeroFx } from './hero-fx.js';
import { initSectionFx } from './section-fx.js';

const root = document.documentElement;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = document.querySelector('[data-kb-swarm]');
const small = window.innerWidth < 768;
const lowPower = (navigator.hardwareConcurrency || 8) <= 2;
const TOTAL = Math.round((small ? 32000 : 160000) * (lowPower ? 0.7 : 1));

const engine = canvas ? createEngine({ canvas, total: TOTAL, reducedMotion }) : null;
const ready = new Promise((resolve) => { window.addEventListener('kb:loader-done', resolve, { once: true }); setTimeout(resolve, 9000); });

const hexToRgb = (hex) => { const v = parseInt(hex.slice(1), 16); return { r: ((v >> 16) & 255) / 255, g: ((v >> 8) & 255) / 255, b: (v & 255) / 255 }; };

if (!engine) {
  root.classList.add('kb-no-webgl');
  window.dispatchEvent(new CustomEvent('kb:swarm', { detail: { ok: false } }));
} else {
  // KogBee's overlays on top of the particles: the hero hive network (worker bees carrying work between the hives
  // and out to the AI models, hover labels) and the section tiles (real artwork + links over the section scenes)
  initHeroFx({ engine, reducedMotion });
  initSectionFx({ engine, reducedMotion });

  // ------------------------------------------------------------ sections → track
  const sections = [...document.querySelectorAll('main [data-kb-scenes]')];
  const info = sections.map((el) => ({
    el,
    scenes: el.dataset.kbScenes.split(',').map(Number),
    themes: (el.dataset.kbThemes || el.dataset.kbTheme || '').split(',').filter(Boolean),
    offset: 0
  }));
  let track = [], base = [];
  const rebuild = () => {
    track = []; base = [];
    info.forEach((s) => { base.push(track.length); track.push(...s.scenes); });
    engine.setTrack(track);
  };
  rebuild();

  // anchor = scroll position where a section's middle meets the middle of the screen (kogbee.com's story.js)
  let anchors = [];
  const measure = () => {
    const y0 = window.scrollY, vh = window.innerHeight;
    anchors = sections.map((el, i) => {
      const r = el.getBoundingClientRect();
      return i === 0 ? 0 : Math.max(0, r.top + y0 + Math.min(r.height, vh) / 2 - vh / 2);
    });
  };
  const at = (k) => base[k] + info[k].offset;
  const progressAt = (y) => {
    if (y <= anchors[0]) return { p: at(0), k: 0 };
    for (let i = 0; i < anchors.length - 1; i++) {
      if (y < anchors[i + 1]) {
        const f = (y - anchors[i]) / Math.max(1, anchors[i + 1] - anchors[i]);
        return { p: at(i) + f * (at(i + 1) - at(i)), k: f < 0.5 ? i : i + 1 };
      }
    }
    const k = anchors.length - 1;
    return { p: at(k), k };
  };

  let active = -1, live = false;
  const tint = (k) => {
    const s = info[k], c = s.themes[Math.min(s.offset, s.themes.length - 1)] || '#FFB800';
    root.style.setProperty('--kb-accent', c);
    engine.setTint(hexToRgb(c), s.themes.length ? 0.85 : 0);
  };
  const update = (jump = false) => {
    if (!live) return;
    const { p, k } = progressAt(window.scrollY);
    engine.setProgress(p, jump);
    if (k !== active) { active = k; tint(k); window.dispatchEvent(new CustomEvent('kb:section', { detail: { id: sections[k].id } })); }
  };

  window.addEventListener('scroll', () => update(), { passive: true });
  window.addEventListener('resize', () => { measure(); update(); });
  window.addEventListener('load', () => { measure(); update(); });
  // images, fonts and tabs change section heights after load: measure again whenever the page's size changes
  if ('ResizeObserver' in window) { let raf = 0; new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { measure(); update(); }); }).observe(document.body); }

  // tabs inside a section pick its scene
  window.addEventListener('kb:tab', (e) => {
    const k = sections.indexOf(e.detail.section);
    if (k < 0) return;
    info[k].offset = Math.max(0, Math.min(info[k].scenes.length - 1, e.detail.index));
    tint(k);
    update();
  });

  // the playground: morph straight from the scene on show to the one picked (one hop, not through every scene)
  const play = info.find((s) => s.el.hasAttribute('data-kb-playground'));
  window.addEventListener('kb:play', (e) => {
    if (!play) return;
    const k = info.indexOf(play), now = play.scenes[play.offset], to = e.detail.scene;
    if (now === to) { engine.burst(0.8); return; }
    play.scenes = [now, to]; play.offset = 0;
    rebuild(); measure();
    engine.setProgress(at(k), true);
    play.offset = 1;
    if (e.detail.theme) play.themes = [e.detail.theme, e.detail.theme];
    tint(k);
    engine.setProgress(at(k));
    engine.burst(0.35);
  });
  window.addEventListener('kb:burst', () => engine.burst(1));

  // click anywhere that isn't a control to nudge the swarm (kogbee.com does the same)
  window.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('a, button, input, textarea, select, summary, [role="tab"], .azc-panel, .cx-menu')) engine.burst(0.5);
  });

  // ------------------------------------------------------------ build the scenes, then fly them in once the loader has gone
  (document.fonts?.ready || Promise.resolve())
    .then(() => buildApp(TOTAL))
    .then((data) => {
      engine.add('app', data);
      measure();
      live = true;
      const { p } = progressAt(window.scrollY);
      engine.use('app', track, p, { holdIntro: true });
      canvas.classList.add('is-ready');
      update(true);
      window.dispatchEvent(new CustomEvent('kb:swarm', { detail: { ok: true, total: TOTAL } }));
      ready.then(() => engine.replayIntro(2.2));
    })
    .catch((err) => {
      console.warn('[KogBee] particle scenes could not be built', err);
      root.classList.add('kb-no-webgl');
      window.dispatchEvent(new CustomEvent('kb:swarm', { detail: { ok: false } }));
    });

  window.KBSwarm = { engine, total: TOTAL };
}
