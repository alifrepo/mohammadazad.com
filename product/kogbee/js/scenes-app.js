/**
 * Main-page particle scenes. Track indices used by index.html (data-scene):
 *   0 hero
 *   1–4 workflow: overview · designers · developers · creators
 *   5–6 your AI: bring your own keys · why BYOK
 *   7–9 local-first: local projects · your choices · desktop work
 *   10 ambient (modules, story, FAQ) · 11 finale (join)
 */
import * as Art from './art-app.js';
import * as SArt from './art-sections.js';
import { loadImage, sampleCanvas, sampleImage, mulberry32 } from './sampler.js';
import { bakeDataset } from './engine.js';
import { bigFlower } from './art-nature.js';
import { draw } from './sampler.js';
// Particle source images, next to this folder (the KogBee landing bundled these as data URLs)
const queenSrc = new URL('../img/particles/queen.webp', import.meta.url).href; // (was a bundler import)
const chatSrc = new URL('../img/particles/chat.webp', import.meta.url).href; // (was a bundler import)
const projectSrc = new URL('../img/particles/project.webp', import.meta.url).href; // (was a bundler import)
const designSrc = new URL('../img/particles/design.webp', import.meta.url).href; // (was a bundler import)
const slidesSrc = new URL('../img/particles/slides.webp', import.meta.url).href; // (was a bundler import)
const imageSrc = new URL('../img/particles/image.webp', import.meta.url).href; // (was a bundler import)
const videoSrc = new URL('../img/particles/video.webp', import.meta.url).href; // (was a bundler import)
const compressSrc = new URL('../img/particles/compress.webp', import.meta.url).href; // (was a bundler import)
const ICON_SRC = { chat: chatSrc, project: projectSrc, design: designSrc, slides: slidesSrc, image: imageSrc, video: videoSrc, compress: compressSrc };

export const MODULES = [
  { key: 'chat', label: 'C', color: '#00B4FF' },
  { key: 'project', label: 'P', color: '#6366F1' },
  { key: 'design', label: 'D', color: '#A855F7' },
  { key: 'slides', label: 'S', color: '#FF5E4D' },
  { key: 'image', label: 'I', color: '#10B981' },
  { key: 'video', label: 'V', color: '#06B6D4' },
  { key: 'compress', label: 'Z', color: '#F59E0B' }
];
const MODELS = [
  ['Claude', '#E08A63'], ['GPT', '#19C37D'], ['Gemini', '#8AB4F8'], ['Flux', '#E879F9'], ['Veo', '#22D3EE']
];
const PICKED = ['slides', 'image', 'video']; // "Launch kit for my bakery"

/** Hero layout (world units) shared with the hero communication overlay. */
// Hero honeycomb: queen in the centre, 6 hives on the first ring (60° apart) and 6 AI cells at
// √3 × that distance on the 30° offsets — exactly where the next honeycomb cells sit, so every
// AI cell touches two hives. Image + Video share one hive in the hero.
export const HERO_HIVES = ['chat', 'project', 'design', 'slides', 'image', 'compress'];
export const HERO_LAYOUT = { cx: 4.05, cy: -0.25, queenS: 1.84, hiveR: 2.3, hiveS: 1.0, modelR: 2.3 * Math.sqrt(3) };
// AI models on the outer ring of the hero (brand colours), shared with the hero overlay
export const HERO_MODELS = [
  { name: 'Claude', color: '#D97757' },
  { name: 'GPT', color: '#10A37F' },
  { name: 'Gemini', color: '#4E8EF7' },
  { name: 'Llama', color: '#0A7CFF' },
  { name: 'Mistral', color: '#FA520F' },
  { name: 'Flux', color: '#E5E7EB' }
];
export const modelAngle = (i) => -Math.PI / 2 + (i + 0.5) * Math.PI / 3;
export const MODEL_HEX = 0.4; // hexagon radius in scene units
// Real-artwork tiles for the section screens (module icons, the queen, AI model cells), filled by
// buildApp from the scene placements: { [scene]: [{ key | ai, x, y, s }] } — drawn by section-fx.js
export const SECTION_TILES = {};
// Overview screen: the queen + all 7 modules, and how they connect (drawn by section-fx.js)
const OVERVIEW = { cx: 4.75, cy: 0.05, r: 2.95, queenS: 1.55, modS: 1.08 };
export const SECTION_LINKS = {
  1: [
    // the Queen (KogBee Core) runs every module
    ...['chat', 'project', 'design', 'slides', 'image', 'video', 'compress'].map((k) => ['queen', k]),
    // neighbours in the ring
    ['chat', 'project'], ['project', 'design'], ['design', 'slides'], ['slides', 'image'], ['image', 'video'], ['video', 'compress'], ['compress', 'chat'],
    // modules that hand work to each other across the hive
    ['chat', 'slides'], ['design', 'image'], ['image', 'compress'], ['project', 'video']
  ]
};

// Hexagon + flower (petals in the model's colour), drawn once and turned into particles
export function modelHexArt(color) {
  const S = 220, R = 104, cx = S / 2, cy = S / 2;
  const hex = (ctx, r) => {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.closePath();
  };
  const flower = bigFlower().canvas;
  return draw(S, S, (ctx) => {
    ctx.strokeStyle = color; ctx.lineWidth = 6; hex(ctx, R - 3); ctx.stroke();
    ctx.globalAlpha = 0.55; ctx.lineWidth = 2; hex(ctx, R * 0.86); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.save(); hex(ctx, R * 0.82); ctx.clip();
    const fh = R * 1.62, fw = fh * flower.width / flower.height;
    ctx.drawImage(flower, cx - fw / 2, cy + R * 0.1 - fh / 2, fw, fh);
    ctx.restore();
    // recolour the petals (pink / purple) to the brand colour
    const v = parseInt(color.slice(1), 16), tr = (v >> 16) & 255, tg = (v >> 8) & 255, tb = v & 255;
    const im = ctx.getImageData(0, 0, S, S), d = im.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      if (d[i + 3] > 20 && mx - mn > 0.12 && b > g && r > g * 0.9) {
        const l = 0.3 * r + 0.59 * g + 0.11 * b, f = Math.min(1.3, 0.5 + l * 1.25), hi = Math.max(0, l - 0.62) * 1.6;
        d[i] = Math.min(255, tr * f + hi * 255); d[i + 1] = Math.min(255, tg * f + hi * 255); d[i + 2] = Math.min(255, tb * f + hi * 255);
      }
    }
    ctx.putImageData(im, 0, 0);
  });
}

export const hiveAngle = (i) => -Math.PI / 2 + i * Math.PI / 3; // hero ring slot i (0..5)

export async function buildApp(total, base = 'assets/img/') {
  const k = total / 20000;
  const n = (v) => Math.max(40, Math.round(v * k));
  const rand = mulberry32(77);
  const S = (art, count) => sampleCanvas(art.canvas, count, { rand });
  // section pictures: only the clearly drawn strokes and shapes (faint washes are skipped), so the dots gather on the lines → crisper
  const SL = (art, count) => sampleCanvas(art.canvas, count, { rand, minAlpha: 105, filter: (r, g, b) => r + g + b > 180 });

  // Brand art from the real image files (falls back to drawn hexagons when pixels are blocked, e.g. file://)
  const [queenImg, ...modImgs] = await Promise.all([
    loadImage(queenSrc),
    ...MODULES.map((m) => loadImage(ICON_SRC[m.key]))
  ]);
  const notBg = (r, g, b) => r + g + b > 120 || Math.max(r, g, b) - Math.min(r, g, b) > 28;
  const queenShape = sampleImage(queenImg, n(4300), 680, { rand, boost: 1.25 }) || S(Art.hexIcon('#FFB800', '♛'), n(3600));
  const modShapes = MODULES.map((m, i) =>
    sampleImage(modImgs[i], n(1350), 440, { rand, filter: notBg, boost: 1.3 }) || S(Art.hexIcon(m.color, m.label), n(950))
  );

  const actors = [
    { name: 'queen', shape: queenShape, swirl: 0, plexus: false, sizeMul: 0.85 },
    ...MODULES.map((m, i) => ({ name: m.key, shape: modShapes[i], swirl: 0, plexus: false, sizeMul: 0.85 })),
    ...HERO_MODELS.map((m) => ({ name: `ai:${m.name}`, shape: S({ canvas: modelHexArt(m.color) }, n(330)), swirl: 0, plexus: false, sizeMul: 0.85 })),
    // section pictures (same particle budget as the old "how it works" actors they replace, so the hero keeps its density)
    { name: 'artboard', shape: SL(SArt.artboard(), n(1150)), swirl: 0.25, plexus: false, sizeMul: 0.68, flat: true },
    { name: 'editor', shape: SL(SArt.editor(), n(1150)), swirl: 0.25, plexus: false, sizeMul: 0.68, flat: true },
    { name: 'media', shape: SL(SArt.media(), n(1100)), swirl: 0.25, plexus: false, sizeMul: 0.68, flat: true },
    { name: 'key', shape: SL(SArt.key(), n(500)), swirl: 0.2, plexus: false, sizeMul: 0.68, flat: true },
    { name: 'laptop', shape: SL(SArt.laptop(), n(900)), swirl: 0.25, plexus: false, sizeMul: 0.68, flat: true },
    { name: 'monitor', shape: SL(SArt.monitor(), n(1000)), swirl: 0.25, plexus: false, sizeMul: 0.68, flat: true },
    { name: 'cloud', shape: SL(SArt.cloud(), n(220)), fly: 0.3, swirl: 0.2, plexus: false, sizeMul: 0.68, flat: true }
  ];

  const ring = (cx, cy, R, s, aSel = 0.95, aOther = 0.95, sOther = s) =>
    Object.fromEntries(MODULES.map((m, i) => {
      const ang = -Math.PI / 2 + (i / MODULES.length) * Math.PI * 2;
      const picked = PICKED.includes(m.key);
      return [m.key, { x: cx + Math.cos(ang) * R, y: cy + Math.sin(ang) * R, s: picked ? s : sOther, a: picked ? aSel : aOther }];
    }));
  // every module not listed folds away (invisible) at x, y
  const only = (keys, x, y) => Object.fromEntries(MODULES.filter((m) => !keys.includes(m.key)).map((m) => [m.key, { x, y, s: 0.3, a: 0 }]));
  const intoQueen = (x, y) => Object.fromEntries(MODULES.map((m) => [m.key, { x, y, s: 0.3, a: 0 }]));
  const column = (x, ys, s, a = 1) => Object.fromEntries(MODELS.map(([label], i) => [label, { x, y: ys[i], s, a }]));
  const YS = [2.8, 1.4, 0, -1.4, -2.8];

  const hero = {
    center: [HERO_LAYOUT.cx, HERO_LAYOUT.cy], span: 11.4, lift: 2.4, dust: 'none',
    place: {
      queen: { x: HERO_LAYOUT.cx, y: HERO_LAYOUT.cy, s: HERO_LAYOUT.queenS },
      ...Object.fromEntries(HERO_HIVES.map((key, i) => [key, {
        x: HERO_LAYOUT.cx + Math.cos(hiveAngle(i)) * HERO_LAYOUT.hiveR,
        y: HERO_LAYOUT.cy + Math.sin(hiveAngle(i)) * HERO_LAYOUT.hiveR,
        s: HERO_LAYOUT.hiveS
      }])),
      ...Object.fromEntries(HERO_MODELS.map((m, i) => [`ai:${m.name}`, {
        x: HERO_LAYOUT.cx + Math.cos(modelAngle(i)) * HERO_LAYOUT.modelR,
        y: HERO_LAYOUT.cy + Math.sin(modelAngle(i)) * HERO_LAYOUT.modelR,
        s: MODEL_HEX * 2 * (220 / 208) // canvas side vs. hexagon height
      }]))
    }
  };

  const scenes = [
    hero,
    // ------------------------------------------------ Workflow (the text card sits on the left; pictures on the right)
    { // 1 Overview: the Queen (KogBee Core) in the middle, all seven modules in a ring around her.
      // section-fx.js draws the connections (SECTION_LINKS[1]) and makes them interactive.
      center: [4.6, 0.2], span: 9, lift: 1.6, dust: 'none',
      place: {
        queen: { x: OVERVIEW.cx, y: OVERVIEW.cy, s: OVERVIEW.queenS },
        ...Object.fromEntries(MODULES.map((m, i) => {
          const ang = Math.PI / 2 - (i / MODULES.length) * Math.PI * 2; // first module on top, clockwise
          return [m.key, { x: OVERVIEW.cx + Math.cos(ang) * OVERVIEW.r, y: OVERVIEW.cy + Math.sin(ang) * OVERVIEW.r * 0.92, s: OVERVIEW.modS }];
        }))
      }
    },
    { // 2 Designers: an artboard, a pen curve and swatches
      center: [4.6, 0.2], span: 9, lift: 1.6, dust: 'none',
      place: { artboard: { x: 4.6, y: 0.1, s: 6.6 }, design: { x: 7.6, y: 2.75, s: 1.05 }, queen: { x: 7.6, y: 2.75, s: 0.4, a: 0 }, ...only(['design'], 7.6, 2.75) }
    },
    { // 3 Developers: code editor + terminal
      center: [4.6, 0.2], span: 9, lift: 1.6, dust: 'none',
      place: { editor: { x: 4.6, y: 0.1, s: 6.6 }, project: { x: 7.6, y: 2.75, s: 1.05 }, queen: { x: 7.6, y: 2.75, s: 0.4, a: 0 }, ...only(['project'], 7.6, 2.75) }
    },
    { // 4 Creators: photo, video, AI sparkle — with the image, video and image-tools icons
      center: [4.6, 0.2], span: 9, lift: 1.6, dust: 'none',
      place: {
        media: { x: 4.6, y: 0.1, s: 6.6 },
        image: { x: 1.6, y: 2.7, s: 0.95 }, video: { x: 8.2, y: -2.4, s: 0.95 }, compress: { x: 1.5, y: -2.6, s: 0.9 },
        queen: { x: 4.6, y: 0.1, s: 0.4, a: 0 }, ...only(['image', 'video', 'compress'], 4.6, 0.1)
      }
    },
    // ------------------------------------------------ Your AI
    { // 5 Bring your own keys: your key opens the AI models (around the screenshots)
      center: [4.6, 0.2], span: 9, lift: 1.6, dust: 'none',
      place: {
        key: { x: 4.6, y: 3.75, s: 2.7 },
        ...Object.fromEntries(HERO_MODELS.map((m, i) => [`ai:${m.name}`, [
          { x: 0.6, y: 2.9 }, { x: 8.0, y: 3.35 }, { x: 6.7, y: -3.75 }, { x: 8.3, y: -3.2 }, { x: 0.6, y: -3.0 }, { x: 4.6, y: -3.75 }
        ][i]]).map(([k, p]) => [k, { ...p, s: MODEL_HEX * 2.1 }])),
        queen: { x: 4.6, y: 3.75, s: 0.4, a: 0 }, ...only([], 4.6, 3.75)
      }
    },
    { // 6 Why BYOK: your choice of models, gathered in two small combs either side of the title
      center: [0, 0], span: 19, lift: 1.6, dust: 'none',
      place: {
        key: { x: 0, y: -4.6, s: 1.4, a: 0 },
        ...Object.fromEntries(HERO_MODELS.map((m, i) => [`ai:${m.name}`, [
          { x: -7.75, y: 3.45 }, { x: -6.75, y: 4.05 }, { x: -6.75, y: 2.85 }, { x: 7.75, y: 3.45 }, { x: 6.75, y: 4.05 }, { x: 6.75, y: 2.85 }
        ][i]]).map(([k, p]) => [k, { ...p, s: MODEL_HEX * 1.75 }])),
        queen: { x: 0, y: 3.6, s: 0.4, a: 0 }, ...only([], 0, 3.6)
      }
    },
    // ------------------------------------------------ Local-first
    { // 7 Local projects: a laptop with your own folders, locked to your machine
      center: [4.6, 0.2], span: 9, lift: 1.6, dust: 'none',
      place: { laptop: { x: 4.6, y: 0.0, s: 6.8 }, queen: { x: 4.6, y: 0, s: 0.4, a: 0 }, ...only([], 4.6, 0) }
    },
    { // 8 Your choices: one desktop app with the modules around it, the AI cloud optional
      center: [4.6, 0.2], span: 9, lift: 1.6, dust: 'none',
      place: {
        monitor: { x: 4.6, y: 0.1, s: 4.2 },
        cloud: { x: 8.15, y: 3.05, s: 1.7 },
        ...Object.fromEntries(HERO_HIVES.map((k, i) => {
          const a = Math.PI - (i / (HERO_HIVES.length - 1)) * Math.PI * 1.25 + 0.3;
          return [k, { x: 4.6 + Math.cos(a) * 3.45, y: 0.1 + Math.sin(a) * 2.75 - 0.2, s: 0.95 }];
        })),
        queen: { x: 4.6, y: 0.1, s: 0.4, a: 0 }, ...only(HERO_HIVES, 4.6, 0.1)
      }
    },
    { // 9 Desktop work: a big desktop monitor with app windows
      center: [4.6, 0.2], span: 9, lift: 1.6, dust: 'none',
      place: { monitor: { x: 4.6, y: 0.05, s: 6.6 }, queen: { x: 4.6, y: 0, s: 0.4, a: 0 }, ...only([], 4.6, 0) }
    },
    { // 8 Ambient honeycomb for content sections
      center: [0, 0], span: 16, lift: 0, dust: 'none', place: {}
    },
    { // 11 Join: quiet ambient — the section draws its own interactive honeycomb
      center: [0, 0], span: 16, lift: 0, dust: 'none', place: {}
    }
  ];

  const hidden = {
    queen: { x: 4.6, y: 0.2, s: 1 },
    artboard: { x: 4.6, y: 0.1, s: 3 }, editor: { x: 4.6, y: 0.1, s: 3 }, media: { x: 4.6, y: 0.1, s: 3 },
    key: { x: 4.6, y: 3.7, s: 1.5 }, laptop: { x: 4.6, y: 0, s: 3 }, monitor: { x: 4.6, y: 0, s: 3 }, cloud: { x: 8.6, y: 3.6, s: 1 }
  };

  // real-artwork tiles over the module / queen / AI particles on the section screens (1–9)
  const TILE_KEYS = ['queen', ...MODULES.map((m) => m.key)];
  scenes.forEach((sc, idx) => {
    if (idx === 0 || idx >= 10) return;
    SECTION_TILES[idx] = Object.entries(sc.place).flatMap(([name, p]) => {
      if ((p.a ?? 1) < 0.5 || p.s < 0.3) return [];
      if (TILE_KEYS.includes(name)) return [{ key: name, x: p.x, y: p.y, s: p.s }];
      const ai = HERO_MODELS.findIndex((m) => `ai:${m.name}` === name);
      return ai >= 0 ? [{ ai, x: p.x, y: p.y, s: p.s }] : [];
    });
  });

  return bakeDataset({ actors, scenes, total, hidden, dustColor: [1, 0.85, 0.45], seed: 3 });
}
