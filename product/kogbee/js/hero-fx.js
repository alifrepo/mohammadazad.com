/**
 * Hero "hive network" overlay (Canvas 2D, drawn on top of the particle queen & module icons).
 *
 *  Queen ──command──▶ Module hive ──worker bee──▶ AI model ──▶ back ──result──▶ Queen
 *
 * Every module has its own packet language: chat bubbles, folders ↔ code, shapes & frames,
 * slides, pictures, film frames, big → small files. Positions come from the particle
 * engine's projection so the overlay stays locked to the 3D scene (camera sway included).
 */
import { MODULES, HERO_LAYOUT, HERO_HIVES, hiveAngle, HERO_MODELS, modelAngle, MODEL_HEX } from './scenes-app.js';
import { bigFlower } from './art-nature.js';
import { sampleCanvas, mulberry32 } from './sampler.js';
import queenSrc from '../../img/particles/queen.webp';
import chatSrc from '../../img/particles/chat.webp';
import projectSrc from '../../img/particles/project.webp';
import designSrc from '../../img/particles/design.webp';
import slidesSrc from '../../img/particles/slides.webp';
import imageSrc from '../../img/particles/image.webp';
import videoSrc from '../../img/particles/video.webp';
import compressSrc from '../../img/particles/compress.webp';

import ai_assemblyai from '../../img/ai/assemblyai.svg';
import ai_claude_ai from '../../img/ai/claude-ai.svg';
import ai_deepgram from '../../img/ai/deepgram.svg';
import ai_deepseek from '../../img/ai/deepseek.svg';
import ai_elevenlabs from '../../img/ai/elevenlabs.svg';
import ai_fal from '../../img/ai/fal.svg';
import ai_fireworks from '../../img/ai/fireworks.svg';
import ai_google_gemini from '../../img/ai/google-gemini.svg';
import ai_grok from '../../img/ai/grok.svg';
import ai_microsoft_foundry from '../../img/ai/microsoft-foundry.svg';
import ai_mistral_ai from '../../img/ai/mistral-ai.svg';
import ai_ollama from '../../img/ai/ollama.svg';
import ai_openai from '../../img/ai/openai.svg';
import ai_openrouter from '../../img/ai/openrouter.svg';
import ai_replicate from '../../img/ai/replicate.svg';
import ai_together from '../../img/ai/together.svg';
// label shape: Alfuix-style clipped corners (no rounded pills anywhere on the page)
const chamferRect = (ctx, x, y, w, h, c) => {
  ctx.moveTo(x + c, y); ctx.lineTo(x + w - c, y); ctx.lineTo(x + w, y + c); ctx.lineTo(x + w, y + h - c);
  ctx.lineTo(x + w - c, y + h); ctx.lineTo(x + c, y + h); ctx.lineTo(x, y + h - c); ctx.lineTo(x, y + c); ctx.closePath();
};

// AI provider logos (assets/img/ai). Seven slots on the outer ring show them, and they rotate
// at random. Monochrome (black) logos are drawn white so they read on the dark tiles.
const AI_LOGOS = [
  { name: 'AssemblyAI', color: '#566DE8', svg: ai_assemblyai },
  { name: 'Claude', color: '#D97757', svg: ai_claude_ai },
  { name: 'Deepgram', color: '#13EF93', svg: ai_deepgram },
  { name: 'DeepSeek', color: '#4D6BFE', svg: ai_deepseek },
  { name: 'ElevenLabs', color: '#F2F2F2', svg: ai_elevenlabs, mono: true },
  { name: 'fal', color: '#EC0648', svg: ai_fal },
  { name: 'Fireworks', color: '#8B5CF6', svg: ai_fireworks },
  { name: 'Gemini', color: '#3186FF', svg: ai_google_gemini },
  { name: 'Grok', color: '#F2F2F2', svg: ai_grok, mono: true },
  { name: 'Microsoft Foundry', color: '#6F5CF6', svg: ai_microsoft_foundry },
  { name: 'Mistral', color: '#FA520F', svg: ai_mistral_ai },
  { name: 'Ollama', color: '#F2F2F2', svg: ai_ollama, mono: true },
  { name: 'OpenAI', color: '#F2F2F2', svg: ai_openai, mono: true },
  { name: 'OpenRouter', color: '#C8FF00', svg: ai_openrouter },
  { name: 'Replicate', color: '#F2F2F2', svg: ai_replicate, mono: true },
  { name: 'together.ai', color: '#EF2CC1', svg: ai_together }
];
function svgImage(svg, mono) {
  let t = svg.replace(/<\?xml[^>]*>/, '');
  t = t.replace(/<svg\b([^>]*)>/, (m, attrs) => {
    attrs = attrs.replace(/\s(width|height)="[^"]*"/g, '');
    return `<svg${attrs} width="256" height="256">`;
  });
  if (mono) t = t.replace(/currentColor|"#000000"|"#000"|"black"/g, (x) => (x === 'currentColor' ? '#FFFFFF' : '"#FFFFFF"'));
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(t);
  return img;
}
AI_LOGOS.forEach((l) => { l.img = svgImage(l.svg, l.mono); });

// Hover reveal: the real artwork behind each particle shape, with its name
const REAL = {
  queen: { src: queenSrc, name: 'KogBee', color: '#FFB800' },
  chat: { src: chatSrc, name: 'Chat' },
  project: { src: projectSrc, name: 'Projects' },
  design: { src: designSrc, name: 'Design' },
  slides: { src: slidesSrc, name: 'Slides' },
  image: { src: imageSrc, name: 'Image & Video' },
  video: { src: videoSrc, name: 'Video Studio' },
  compress: { src: compressSrc, name: 'Compressor' }
};
Object.values(REAL).forEach((r) => { r.img = new Image(); r.img.decoding = 'async'; r.img.src = r.src; });

// The nature-story flower, re-drawn as dots once and reused inside every AI-model hexagon
// (worker bees fly out to the models like bees to flowers).
let flowerShape = null;
const flowerCache = new Map();
// Rendered at the exact on-screen height so every dot stays a crisp, tiny particle
function getFlowerSprite(hPx, color = '#C026D3') {
  const H = Math.max(24, Math.round(hPx / 4) * 4);
  const key = `${H}|${color}`;
  if (flowerCache.has(key)) return flowerCache.get(key);
  const cv = parseInt(color.slice(1), 16), tr = (cv >> 16) & 255, tg = (cv >> 8) & 255, tb = cv & 255;
  if (!flowerShape) flowerShape = sampleCanvas(bigFlower().canvas, 2600, { rand: mulberry32(9), boost: 1.2 });
  const S = flowerShape;
  const W = Math.round(H * S.aspect), m = H;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  // fewer dots for small sprites so they don't merge into a blob
  const count = Math.min(S.count, Math.round(H * H * 0.55));
  const rad = Math.max(0.55, H / 150);
  for (let k = 0; k < count; k++) {
    const x = W / 2 + S.pos[k * 2] * m, y = H / 2 - S.pos[k * 2 + 1] * m;
    let r = S.col[k * 4], gg = S.col[k * 4 + 1], b = S.col[k * 4 + 2];
    // Petals (pink / purple) take the model's brand colour; the gold centre, stem and leaves stay natural
    const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
    if (mx - mn > 0.12 && b > gg && r > gg * 0.9) {
      const l = 0.3 * r + 0.59 * gg + 0.11 * b;
      const f = Math.min(1.3, 0.5 + l * 1.25), hi = Math.max(0, l - 0.62) * 1.6;
      r = Math.min(1, (tr / 255) * f + hi); gg = Math.min(1, (tg / 255) * f + hi); b = Math.min(1, (tb / 255) * f + hi);
    }
    g.fillStyle = `rgba(${(r * 255) | 0}, ${(gg * 255) | 0}, ${(b * 255) | 0}, ${0.6 + S.col[k * 4 + 3] * 0.4})`;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  const out = { canvas: c, aspect: W / H };
  if (flowerCache.size > 40) flowerCache.clear();
  flowerCache.set(key, out);
  return out;
}

const GOLD = '#FFB800';
const TAU = Math.PI * 2;
// shared with the section screens' tiles (section-fx.js)
export { AI_LOGOS, REAL, getFlowerSprite, hexPath };

// AI model nodes on the outer ring (names only: no third-party logos)
const MODELS = HERO_MODELS; // hexagon + flower are particles now (they assemble with the queen on load)

// Per module: what the Queen sends, what comes back, which AI models its bees visit, a caption
const BEHAVIOUR = {
  chat:     { cmd: ['bubble'], res: ['typing', 'bubble2'], models: ['Claude', 'GPT', 'Gemini'], tasks: ['Ask 3 models', 'Compare answers', 'Merge consensus'] },
  project:  { cmd: ['folder'], res: ['code'], models: ['Claude', 'Mistral'], tasks: ['Read project docs', 'Write login.tsx', 'Run dev server'] },
  design:   { cmd: ['text', 'frame'], res: ['square', 'circle', 'triangle', 'frame', 'text'], models: ['GPT', 'Claude'], tasks: ['Draft login screen', 'Add components', 'Export code'] },
  slides:   { cmd: ['doc'], res: ['slide'], models: ['Gemini', 'Llama'], tasks: ['Outline the pitch', 'Build 6 slides', 'Add charts'] },
  image:    { cmd: ['text', 'image'], res: ['image', 'film'], models: ['Flux'], tasks: ['Render hero shot', 'Animate 8s clip', '4 variations', 'Start → end frame', 'Upscale to 2K'] },
  video:    { cmd: ['image'], res: ['film'], models: ['Veo'], tasks: ['Animate 8s clip', 'Start → end frame', 'Add motion'] },
  // Compressor: many jobs run locally, others ask an AI (smart upscale / convert)
  compress: { cmd: ['fileBig'], res: ['fileSmall'], models: ['any'], local: 0.5, tasks: ['Convert to WebP', 'Shrink −59%', 'AI upscale', 'Bulk .zip', 'Smart convert'] }
};


// ------------------------------------------------------------------ glyphs
function hexPath(ctx, x, y, r, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = rot + Math.PI / 6 + (i * Math.PI) / 3;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
}

function glyph(ctx, type, x, y, s, color, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = Math.max(1.2, s * 0.12);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const h = s / 2;
  switch (type) {
    case 'bubble': case 'bubble2': {
      const flip = type === 'bubble2' ? -1 : 1;
      ctx.beginPath(); ctx.roundRect(-h, -h * 0.75, s, s * 0.7, s * 0.2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-h * 0.3 * flip, h * 0.55); ctx.lineTo(-h * 0.7 * flip, h); ctx.lineTo(0, h * 0.55); ctx.fill();
      ctx.fillStyle = '#0b0e14';
      for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(i * s * 0.25, -h * 0.4, s * 0.07, 0, TAU); ctx.fill(); }
      break;
    }
    case 'typing': {
      ctx.beginPath(); ctx.roundRect(-h, -h * 0.5, s, s * 0.7, s * 0.3); ctx.globalAlpha *= 0.35; ctx.fill(); ctx.globalAlpha /= 0.35;
      for (let i = -1; i <= 1; i++) { const b = Math.sin(t * 10 + i) * s * 0.08; ctx.beginPath(); ctx.arc(i * s * 0.25, -h * 0.15 + b, s * 0.08, 0, TAU); ctx.fill(); }
      break;
    }
    case 'folder':
      ctx.beginPath(); ctx.moveTo(-h, -h * 0.55); ctx.lineTo(-h * 0.2, -h * 0.55); ctx.lineTo(0, -h * 0.3); ctx.lineTo(h, -h * 0.3); ctx.lineTo(h, h * 0.6); ctx.lineTo(-h, h * 0.6); ctx.closePath(); ctx.fill();
      break;
    case 'code':
      ctx.font = `700 ${s * 0.95}px 'JetBrains Mono Variable', monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('</>', 0, 0);
      break;
    case 'square': ctx.strokeRect(-h * 0.8, -h * 0.8, s * 0.8, s * 0.8); break;
    case 'circle': ctx.beginPath(); ctx.arc(0, 0, h * 0.8, 0, TAU); ctx.stroke(); break;
    case 'triangle': ctx.beginPath(); ctx.moveTo(0, -h * 0.85); ctx.lineTo(h * 0.85, h * 0.7); ctx.lineTo(-h * 0.85, h * 0.7); ctx.closePath(); ctx.stroke(); break;
    case 'text':
      ctx.font = `700 ${s * 1.05}px 'Space Grotesk Variable', sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('T', 0, s * 0.04);
      break;
    case 'frame':
      ctx.strokeRect(-h * 0.7, -h * 0.7, s * 0.7, s * 0.7);
      ctx.beginPath(); ctx.moveTo(-h, -h * 0.7); ctx.lineTo(-h * 0.7, -h * 0.7); ctx.moveTo(-h * 0.7, -h); ctx.lineTo(-h * 0.7, -h * 0.7);
      ctx.moveTo(h, h * 0.7); ctx.lineTo(h * 0.7, h * 0.7); ctx.moveTo(h * 0.7, h); ctx.lineTo(h * 0.7, h * 0.7); ctx.stroke();
      break;
    case 'doc':
      ctx.strokeRect(-h * 0.7, -h, s * 0.7, s);
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-h * 0.4, -h * 0.5 + i * h * 0.45); ctx.lineTo(h * 0.4, -h * 0.5 + i * h * 0.45); ctx.stroke(); }
      break;
    case 'slide':
      ctx.strokeRect(-h, -h * 0.56, s, s * 0.56 * 2 * 0.56 / 0.56 * 0.5);
      ctx.fillRect(-h * 0.7, h * 0.15, s * 0.12, -s * 0.2); ctx.fillRect(-h * 0.35, h * 0.15, s * 0.12, -s * 0.32); ctx.fillRect(0, h * 0.15, s * 0.12, -s * 0.25); ctx.fillRect(h * 0.35, h * 0.15, s * 0.12, -s * 0.4);
      break;
    case 'image':
      ctx.strokeRect(-h, -h * 0.75, s, s * 0.75 * 1.6 * 0.83);
      ctx.beginPath(); ctx.arc(h * 0.45, -h * 0.35, s * 0.1, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-h * 0.85, h * 0.55); ctx.lineTo(-h * 0.25, -h * 0.1); ctx.lineTo(h * 0.15, h * 0.3); ctx.lineTo(h * 0.45, h * 0.05); ctx.lineTo(h * 0.85, h * 0.55); ctx.closePath(); ctx.fill();
      break;
    case 'film':
      ctx.strokeRect(-h, -h * 0.6, s, s * 1.2 * 0.83);
      ctx.beginPath(); ctx.moveTo(-h * 0.25, -h * 0.35); ctx.lineTo(h * 0.4, 0); ctx.lineTo(-h * 0.25, h * 0.35); ctx.closePath(); ctx.fill();
      for (let i = 0; i < 4; i++) { ctx.fillRect(-h + i * s * 0.27 + s * 0.04, -h * 0.85, s * 0.12, s * 0.08); ctx.fillRect(-h + i * s * 0.27 + s * 0.04, h * 0.66, s * 0.12, s * 0.08); }
      break;
    case 'fileBig': case 'fileSmall': {
      const k = type === 'fileBig' ? 1 : 0.55;
      ctx.beginPath(); ctx.moveTo(-h * 0.7 * k, -h * k); ctx.lineTo(h * 0.35 * k, -h * k); ctx.lineTo(h * 0.7 * k, -h * 0.6 * k); ctx.lineTo(h * 0.7 * k, h * k); ctx.lineTo(-h * 0.7 * k, h * k); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#0b0e14';
      ctx.font = `700 ${s * 0.32 * k + 2}px 'Inter Variable', sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(type === 'fileBig' ? 'PNG' : 'WebP', 0, h * 0.2 * k);
      break;
    }
    case 'cmd':
      ctx.beginPath(); ctx.moveTo(-h * 0.4, -h * 0.6); ctx.lineTo(h * 0.4, 0); ctx.lineTo(-h * 0.4, h * 0.6); ctx.stroke();
      break;
  }
  ctx.restore();
}

function drawBee(ctx, x, y, angle, s, t, cargo) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle);
  const flap = 0.55 + Math.abs(Math.sin(t * 12)) * 0.45;
  ctx.fillStyle = 'rgba(230, 240, 255, 0.75)';
  ctx.beginPath(); ctx.ellipse(-s * 0.1, -s * 0.45 * flap, s * 0.42, s * 0.22 * flap + 0.5, -0.3, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-s * 0.1, s * 0.45 * flap, s * 0.42, s * 0.22 * flap + 0.5, 0.3, 0, TAU); ctx.fill();
  ctx.fillStyle = '#FFC928'; ctx.beginPath(); ctx.ellipse(0, 0, s * 0.62, s * 0.36, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#2A1B07';
  ctx.fillRect(-s * 0.18, -s * 0.34, s * 0.13, s * 0.68); ctx.fillRect(s * 0.12, -s * 0.32, s * 0.12, s * 0.64);
  ctx.beginPath(); ctx.arc(s * 0.62, 0, s * 0.22, 0, TAU); ctx.fill();
  if (cargo) { ctx.fillStyle = cargo; ctx.shadowColor = cargo; ctx.shadowBlur = 6; ctx.beginPath(); ctx.arc(-s * 0.55, s * 0.32, s * 0.2, 0, TAU); ctx.fill(); }
  ctx.restore();
}

// Quadratic bezier helpers
const qb = (a, c, b, t) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * c + t * t * b;
const qd = (a, c, b, t) => 2 * (1 - t) * (c - a) + 2 * t * (b - c);
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

// The network appears only once the queen, hives and model flowers have finished assembling
// (intro runs 1 → 0 while the particles fly in), then fades in over the last few frames.
const introReveal = (intro) => { const t = Math.max(0, Math.min(1, (0.1 - intro) / 0.1)); return t * t * (3 - 2 * t); };

// ------------------------------------------------------------------ main
export function initHeroFx({ engine, reducedMotion }) {
  if (!engine) return;
  const hero = document.getElementById('top');
  const canvas = document.createElement('canvas');
  canvas.id = 'hero-fx';
  canvas.setAttribute('aria-hidden', 'true');
  document.getElementById('webgl-canvas').after(canvas);
  const ctx = canvas.getContext('2d');
  let dpr = 1, w = 0, h = 0, visible = true, running = true;

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
  };
  resize();
  window.addEventListener('resize', resize);
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; }, { threshold: 0.05 }).observe(hero);

  // One state machine per module: cmd → (bee out → bee back) → result → idle
  const L = HERO_LAYOUT;
  // Slot i sits between hive i and hive i+1 → every hive talks to its two neighbouring slots
  const N_SLOTS = MODELS.length;
  const slotsOf = (k) => [(k - 1 + N_SLOTS) % N_SLOTS, k % N_SLOTS];
  const order = AI_LOGOS.map((_, i) => i).sort(() => Math.random() - 0.5);
  const slots = MODELS.map((_, i) => ({ cur: order[i % order.length], prev: -1, t: 1, bloom: 0 }));
  const slotColor = (i) => AI_LOGOS[slots[i].cur].color;
  let swapIn = 2.5;
  function rotateLogos(dt) {
    slots.forEach((sl, i) => {
      if (sl.t < 1) sl.t = Math.min(1, sl.t + dt / 0.9);
      // bloom: the logo becomes a flower while a worker bee lands and drinks
      const sipping = agents.some((a) => a.model === i && (a.phase === 'sip' || (a.phase === 'out' && a.t > DUR.out * 0.8)));
      sl.bloom = Math.max(0, Math.min(1, sl.bloom + (sipping ? dt * 3 : -dt * 1.4)));
    });
    swapIn -= dt;
    if (swapIn > 0 || AI_LOGOS.length <= N_SLOTS) return;
    swapIn = 2.2 + Math.random() * 1.6;
    const busy = new Set(agents.filter((a) => a.phase === 'out' || a.phase === 'sip' || a.phase === 'back').map((a) => a.model));
    const free = slots.map((_, i) => i).filter((i) => !busy.has(i) && hoverAmt[`slot:${i}`] < 0.01 && slots[i].t >= 1);
    if (!free.length) return;
    const i = free[(Math.random() * free.length) | 0];
    const shown = new Set(slots.map((s) => s.cur));
    const pool = AI_LOGOS.map((_, j) => j).filter((j) => !shown.has(j));
    slots[i].prev = slots[i].cur; slots[i].cur = pool[(Math.random() * pool.length) | 0]; slots[i].t = 0;
  }
  // Hero ring: 6 hives (Image + Video share the "image" hive)
  const agents = HERO_HIVES.map((key) => MODULES.find((m) => m.key === key)).map((m, i) => ({
    key: m.key, color: m.color, i,
    b: BEHAVIOUR[m.key],
    phase: 'idle', t: 0, wait: 0.4 + i * 0.8,
    cmdType: 'cmd', resType: 'cmd', model: -1, task: 0, caption: 0, pulseHive: 0
  }));
  const modelPulse = MODELS.map(() => 0);
  let queenPulse = 0;

  // ---- hive ↔ hive file exchange: neighbouring hives are linked (a hexagon ring); files hop
  //      along it to any other module (e.g. a chat answer → slides, an image → compressor).
  const OUTPUT = {
    chat: ['bubble', 'doc'], project: ['code', 'folder'], design: ['frame', 'square'],
    slides: ['slide', 'doc'], image: ['image', 'film'], compress: ['fileSmall']
  };
  const NH = HERO_HIVES.length;
  const transfers = [];
  let nextTransfer = 3;
  function spawnTransfer() {
    const from = (Math.random() * NH) | 0;
    let to = (Math.random() * (NH - 1)) | 0; if (to >= from) to++;
    const cw = (to - from + NH) % NH, dir = cw <= NH / 2 ? 1 : -1;
    const path = [from]; let c = from;
    while (c !== to) { c = (c + dir + NH) % NH; path.push(c); }
    transfers.push({ path, seg: 0, t: 0, glyph: OUTPUT[HERO_HIVES[from]][(Math.random() * OUTPUT[HERO_HIVES[from]].length) | 0] });
  }
  function advanceTransfers(dt) {
    nextTransfer -= dt;
    if (nextTransfer <= 0 && transfers.length < 4) { spawnTransfer(); nextTransfer = 1.4 + Math.random() * 1.8; }
    for (let j = transfers.length - 1; j >= 0; j--) {
      const tr = transfers[j];
      tr.t += dt / 1.25;
      if (tr.t >= 1) {
        tr.t = 0; tr.seg++;
        if (tr.seg >= tr.path.length - 1) { agents[tr.path[tr.path.length - 1]].pulseHive = 1; transfers.splice(j, 1); }
      }
    }
  }

  // ---- hover: pointer position, current target, eased reveal amount per target
  const hoverAmt = Object.fromEntries([...Object.keys(REAL), ...MODELS.map((m, i) => `slot:${i}`)].map((k) => [k, 0]));
  let mouse = null, hoverKey = null, hits = [];
  window.addEventListener('pointermove', (e) => { mouse = e.pointerType === 'touch' ? null : { x: e.clientX, y: e.clientY }; }, { passive: true });
  document.addEventListener('pointerleave', () => { mouse = null; });
  const setHover = (k) => {
    if (k === hoverKey) return;
    hoverKey = k;
    document.documentElement.classList.toggle('hero-hot', !!k);
  };
  // Click a module hive → jump to that module
  window.addEventListener('click', (e) => {
    if (!hoverKey || hoverKey === 'queen' || e.target.closest('a, button, input, textarea, .modal')) return;
    const el = document.getElementById(`m-${hoverKey}`);
    if (!el) return;
    const link = document.createElement('a'); link.href = `#m-${hoverKey}`; link.style.display = 'none';
    document.body.appendChild(link); link.click(); link.remove(); // goes through the page navigation
  });

  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const DUR = { cmd: 2.4, out: 3.4, sip: 1.8, back: 3.4, work: 2.2, res: 2.4 };
  const VISIT_GLOW = 0.4; // AI cells: halo strength while a worker bee visits (hover = 1)

  function advance(a, dt) {
    a.t += dt;
    a.pulseHive = Math.max(0, a.pulseHive - dt * 1.6);
    a.caption = Math.max(0, a.caption - dt * 0.22);
    if (a.phase === 'idle') {
      if (a.t >= a.wait) {
        a.phase = 'cmd'; a.t = 0; a.cmdType = pick(a.b.cmd); queenPulse = 1;
        a.task = (a.task + 1) % a.b.tasks.length;
      }
    } else if (a.phase === 'cmd' && a.t >= DUR.cmd) {
      a.pulseHive = 1; a.caption = 1; a.t = 0;
      if (a.b.models.length && !(a.b.local && Math.random() < a.b.local)) { a.phase = 'out'; a.model = pick(slotsOf(a.i)); }
      else a.phase = 'work'; // Compressor: local, no AI
    } else if (a.phase === 'out' && a.t >= DUR.out) {
      a.phase = 'sip'; a.t = 0; modelPulse[a.model] = 1; // the AI turns into a flower; the bee drinks
    } else if (a.phase === 'sip' && a.t >= DUR.sip) {
      a.phase = 'back'; a.t = 0;
    } else if ((a.phase === 'back' && a.t >= DUR.back) || (a.phase === 'work' && a.t >= DUR.work)) {
      a.phase = 'res'; a.t = 0; a.resType = pick(a.b.res); a.pulseHive = 1;
    } else if (a.phase === 'res' && a.t >= DUR.res) {
      a.phase = 'idle'; a.t = 0; a.wait = 1.8 + Math.random() * 2.6; queenPulse = Math.max(queenPulse, 0.6);
    }
  }

  let last = performance.now(), time = 0;
  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.05); last = now; time += dt;

    // Only on wide screens, while the hero scene is showing
    const fade = window.innerWidth >= 992 && visible && engine.current === 'app' && !document.body.classList.contains('nature-open')
      ? Math.max(0, 1 - engine.progress * 2.2) * introReveal(engine.intro) * engine.alpha
      : 0;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (fade < 0.01) { setHover(null); return; }
    if (!reducedMotion && fade > 0.4) { agents.forEach((a) => advance(a, dt)); advanceTransfers(dt); }
    queenPulse = Math.max(0, queenPulse - dt * 1.4);
    modelPulse.forEach((v, i) => { modelPulse[i] = Math.max(0, v - dt * 1.5); });

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = fade;

    // Screen positions
    const Q = engine.project(L.cx, L.cy);
    const unit = Math.hypot(engine.project(L.cx + 1, L.cy).x - Q.x, 0) || 40;
    const H = agents.map((a) => engine.project(L.cx + Math.cos(hiveAngle(a.i)) * L.hiveR, L.cy + Math.sin(hiveAngle(a.i)) * L.hiveR));
    const M = MODELS.map((m, i) => engine.project(L.cx + Math.cos(modelAngle(i)) * L.modelR, L.cy + Math.sin(modelAngle(i)) * L.modelR));
    const hiveR = unit * L.hiveS * 0.56, queenR = unit * L.queenS * 0.5;
    const gs = Math.max(9, unit * 0.2); // glyph size

    // hover hit-test (ignored while the pointer is over page text / buttons)
    hits = [{ key: 'queen', x: Q.x, y: Q.y, r: queenR * 0.95, s: L.queenS }]
      .concat(agents.map((a, k) => ({ key: a.key, x: H[k].x, y: H[k].y, r: hiveR * 1.05, s: L.hiveS })))
      .concat(MODELS.map((m, i) => ({ key: `slot:${i}`, x: M[i].x, y: M[i].y, r: unit * 0.44, model: true })));
    let hk = null;
    if (mouse && fade > 0.5) {
      const under = document.elementFromPoint(mouse.x, mouse.y);
      const blocked = under && under.closest('a, button, p, h1, h2, li, .hero__cta, .site-header, .modal, .ctx-menu');
      if (!blocked) for (const h of hits) if (Math.hypot(mouse.x - h.x, mouse.y - h.y) < h.r) { hk = h.key; break; }
    }
    setHover(hk);
    for (const k in hoverAmt) hoverAmt[k] = Math.max(0, Math.min(1, hoverAmt[k] + (k === hk ? dt * 5 : -dt * 4)));

    // --- default look: the real logo / module icons and the brand-coloured flower tiles
    //     (they cover the particles once these have flown in). Hover → particle halo.
    const easeH = (k) => { const t = hoverAmt[k] || 0; return t * t * (3 - 2 * t); };
    const frac = (v) => v - Math.floor(v);
    const halo = (x, y, r, col, e, seed) => {
      if (e <= 0.01) return;
      ctx.save();
      ctx.shadowColor = col; ctx.shadowBlur = 4;
      for (let i = 0; i < 230; i++) {
        const h1 = frac(Math.sin(i * 91.7 + seed) * 43758.5), h2 = frac(Math.sin(i * 12.9 + seed * 3) * 9631.3);
        const dir = i % 2 ? 1 : -1;
        const ang = i * 2.39996 + time * (0.25 + h2 * 0.45) * dir;
        const rr = r * (1.03 + Math.pow(h1, 1.6) * 0.5 * e) + Math.sin(time * 2.2 + i) * r * 0.03;
        const px = x + Math.cos(ang) * rr, py = y + Math.sin(ang) * rr;
        const sz = 1.1 + h2 * 1.9;
        ctx.globalAlpha = fade * e * (0.55 + 0.45 * (1 - h1)) * (0.7 + 0.3 * Math.sin(time * 4 + i * 1.7));
        ctx.fillStyle = h2 > 0.86 ? '#fff' : col;
        ctx.fillRect(px - sz / 2, py - sz / 2, sz, sz);
      }
      ctx.restore();
    };
    // Bee take-off / landing on a module: sparks that run round the hexagon's edge, with pollen twinkling
    // on the outline. Everything stays on the edge (within a few % of the radius), unlike the hover halo.
    const hexPoint = (x, y, r, u) => { // u: 0..1 round the perimeter
      const f = ((u % 1) + 1) % 1 * 6, i = Math.floor(f), k = f - i;
      const a1 = Math.PI / 6 + i * Math.PI / 3, a2 = a1 + Math.PI / 3;
      return [x + (Math.cos(a1) + (Math.cos(a2) - Math.cos(a1)) * k) * r, y + (Math.sin(a1) + (Math.sin(a2) - Math.sin(a1)) * k) * r];
    };
    const edgeSparks = (x, y, r, col, e, seed) => {
      if (e <= 0.01) return;
      ctx.save();
      // bright outline
      ctx.globalAlpha = fade * e * 0.9; ctx.strokeStyle = col; ctx.lineWidth = 1.8;
      ctx.shadowColor = col; ctx.shadowBlur = 10 * e;
      hexPath(ctx, x, y, r); ctx.stroke();
      // three comets chasing round the edge, each with a fading tail
      for (let c = 0; c < 3; c++) {
        const head = time * 0.42 + c / 3 + seed * 0.01;
        for (let j = 0; j < 14; j++) {
          const [px, py] = hexPoint(x, y, r, head - j * 0.011);
          const sz = (j ? 2.6 : 3.6) * (1 - j / 18);
          ctx.globalAlpha = fade * e * Math.pow(1 - j / 14, 0.7);
          ctx.fillStyle = j < 2 ? '#fff' : col; ctx.shadowBlur = j ? 4 : 10;
          ctx.fillRect(px - sz / 2, py - sz / 2, sz, sz);
        }
      }
      // pollen twinkling on the outline (just inside / outside it)
      ctx.shadowBlur = 3;
      for (let i = 0; i < 48; i++) {
        const h1 = frac(Math.sin(i * 57.3 + seed) * 43758.5), h2 = frac(Math.sin(i * 19.1 + seed * 2) * 9631.3);
        const [px, py] = hexPoint(x, y, r * (0.94 + h1 * 0.12), h2 + time * 0.03 * (i % 2 ? 1 : -1));
        const tw = 0.5 + 0.5 * Math.sin(time * 6 + i * 2.1);
        const sz = 1.2 + h1 * 1.6;
        ctx.globalAlpha = fade * e * tw * 0.85;
        ctx.fillStyle = h1 > 0.8 ? '#fff' : col;
        ctx.fillRect(px - sz / 2, py - sz / 2, sz, sz);
      }
      ctx.restore();
    };
    // idle: how much of the hover look a tile keeps by default (the queen always wears her particle halo)
    // visit: a worker bee is taking off from / landing on this module → edge sparks
    const realTile = (key, x, y, baseSize, col, idle = 0, visit = 0) => {
      const e = easeH(key), size = baseSize * (1 + e * 0.06), img = REAL[key].img;
      const glow = Math.max(e, idle);
      halo(x, y, size * 0.5, col, glow, key.length * 7.3);
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.shadowColor = col; ctx.shadowBlur = 6 + 22 * Math.max(glow, visit * 0.4);
      hexPath(ctx, x, y, size * 0.5); ctx.fillStyle = 'rgba(6, 7, 11, 0.97)'; ctx.fill();
      ctx.shadowBlur = 0;
      const paint = (im, alpha) => {
        if (!im.complete || !im.naturalWidth || alpha <= 0.01) return;
        ctx.save(); ctx.globalAlpha = fade * alpha; hexPath(ctx, x, y, size * 0.5); ctx.clip();
        const ar = im.naturalWidth / im.naturalHeight;
        const w = ar >= 1 ? size : size * ar, hh = ar >= 1 ? size / ar : size;
        ctx.drawImage(im, x - w / 2, y - hh / 2, w, hh);
        ctx.restore();
      };
      if (key === 'image') {
        // Image & Video hive: the two icons take turns (≈4 s each)
        const v = Math.max(0, Math.min(1, Math.sin(time * 0.75) * 2.2 + 0.5));
        paint(img, 1 - v); paint(REAL.video.img, v);
      } else paint(img, 1);
      if (glow > 0.01) { ctx.globalAlpha = fade * glow; ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.shadowColor = col; ctx.shadowBlur = 16 * glow; hexPath(ctx, x, y, size * 0.5); ctx.stroke(); }
      ctx.restore();
      edgeSparks(x, y, size * 0.5, col, visit * (1 - e), key.length * 7.3); // hover takes over from the sparks
    };
    // the queen's halo is on by default and breathes softly; hovering brings it to full strength
    realTile('queen', Q.x, Q.y, unit * L.queenS, REAL.queen.color, reducedMotion ? 0.75 : 0.72 + Math.sin(time * 1.6) * 0.1);
    // a module lights up (hover particles) while its worker bee takes off, and again as it lands back home,
    // so you can see where each bee flies from
    agents.forEach((a) => {
      const flying = (a.phase === 'out' && a.t < DUR.out * 0.7) || (a.phase === 'back' && a.t > DUR.back * 0.7);
      a.flyAmt = Math.max(0, Math.min(1, (a.flyAmt || 0) + (flying ? dt * 3 : -dt * 1.6)));
    });
    agents.forEach((a, k) => realTile(a.key, H[k].x, H[k].y, unit * L.hiveS, a.color, 0, a.flyAmt * a.flyAmt * (3 - 2 * a.flyAmt)));

    // --- outer ring of AI models
    ctx.font = `600 ${Math.max(9, unit * 0.145)}px 'Inter Variable', sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    rotateLogos(reducedMotion ? 0 : dt);
    MODELS.forEach((_, i) => {
      const sl = slots[i], logo = AI_LOGOS[sl.cur], col = logo.color;
      const hv = hoverAmt[`slot:${i}`], he = hv * hv * (3 - 2 * hv);
      const p = M[i], r = unit * MODEL_HEX * (1 + he * 0.1);
      if (modelPulse[i] > 0.01 && he < 0.99) {
        ctx.save(); ctx.globalAlpha = fade * modelPulse[i] * 0.9;
        ctx.shadowColor = col; ctx.shadowBlur = 18; ctx.strokeStyle = col; ctx.lineWidth = 1.6;
        hexPath(ctx, p.x, p.y, unit * MODEL_HEX * (1 + modelPulse[i] * 0.08)); ctx.stroke(); ctx.restore();
      }
      // hover particles also while a worker bee visits (the same moment the logo turns into a flower)
      const visit = sl.bloom * sl.bloom * (3 - 2 * sl.bloom), lit = Math.max(he, visit * VISIT_GLOW);
      halo(p.x, p.y, r, col, lit, i * 13.1 + 5);
      // tile
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.shadowColor = col; ctx.shadowBlur = 8 + lit * 22;
      hexPath(ctx, p.x, p.y, r); ctx.fillStyle = 'rgba(10, 12, 18, 0.96)'; ctx.fill();
      ctx.globalAlpha = fade * (0.7 + lit * 0.3); ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.restore();
      // default: the provider logo (cross-fading when the slot rotates); hover: the flower
      const drawLogo = (idx, alpha) => {
        const L2 = AI_LOGOS[idx], img = L2.img;
        if (!img.complete || !img.naturalWidth || alpha <= 0.01) return;
        const s2 = r * 1.0;
        ctx.save(); ctx.globalAlpha = fade * alpha;
        ctx.drawImage(img, p.x - s2 / 2, p.y - s2 / 2, s2, s2);
        ctx.restore();
      };
      const swap = sl.t * sl.t * (3 - 2 * sl.t);
      const bl = sl.bloom * sl.bloom * (3 - 2 * sl.bloom), fa = Math.max(he, bl); // flower amount
      if (sl.prev >= 0 && swap < 1) drawLogo(sl.prev, (1 - swap) * (1 - fa));
      drawLogo(sl.cur, swap * (1 - fa));
      if (fa > 0.01) {
        ctx.save();
        ctx.globalAlpha = fade * fa;
        hexPath(ctx, p.x, p.y, r * 0.92); ctx.clip();
        const fh = r * 1.55 * (0.9 + fa * 0.1), fl = getFlowerSprite(fh * dpr, col), fw = fh * fl.aspect;
        ctx.translate(p.x, p.y + r * 0.1);
        ctx.rotate(Math.sin(time * 0.9 + i * 1.7) * 0.06);
        ctx.drawImage(fl.canvas, -fw / 2, -fh / 2, fw, fh);
        ctx.restore();
        // name pill under the hexagon (hover only)
        if (he > 0.01) {
        const fs = Math.max(10, unit * 0.15);
        ctx.font = `700 ${fs}px 'Inter Variable', sans-serif`;
        const tw = ctx.measureText(logo.name).width + fs * 1.4, th = fs * 1.85;
        const ly = p.y + r + th * 0.75 + 4 * (1 - he);
        ctx.globalAlpha = fade * he;
        ctx.fillStyle = 'rgba(8, 10, 16, 0.92)'; ctx.strokeStyle = col; ctx.lineWidth = 1.2;
        ctx.beginPath(); chamferRect(ctx, p.x - tw / 2, ly - th / 2, tw, th, (th) * 0.3); ctx.fill(); ctx.stroke();
        ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(logo.name, p.x, ly + 0.5);
        ctx.globalAlpha = fade;
        }
      }
    });

    // --- communication lines hive ↔ AI slots: always on (each slot links its two neighbouring hives)
    ctx.save(); ctx.setLineDash([4, 6]);
    MODELS.forEach((_, i) => {
      [i, (i + 1) % N_SLOTS].forEach((k) => {
        const a = agents[k], hp = H[k], mp = M[i];
        const dx = mp.x - hp.x, dy = mp.y - hp.y, len = Math.hypot(dx, dy) || 1;
        const sx = hp.x + (dx / len) * hiveR * 0.95, sy = hp.y + (dy / len) * hiveR * 0.95;
        const ex = mp.x - (dx / len) * unit * MODEL_HEX * 0.9, ey = mp.y - (dy / len) * unit * MODEL_HEX * 0.9;
        const noAI = !a.b.models.length;
        const live = !noAI && a.model === i && (a.phase === 'out' || a.phase === 'sip' || a.phase === 'back');
        ctx.strokeStyle = slotColor(i);
        ctx.globalAlpha = fade * (noAI ? 0.25 : live ? 0.95 : 0.62);
        ctx.lineWidth = live ? 1.7 : 1.2;
        ctx.lineDashOffset = noAI ? 0 : -time * 16 * (k === i ? 1 : -1);
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
      });
    });
    ctx.restore();

    // --- lanes queen ↔ hives (two lanes: command out, result back) and hive → model
    agents.forEach((a, k) => {
      const hp = H[k];
      const dx = hp.x - Q.x, dy = hp.y - Q.y, len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      const sx = Q.x + (dx / len) * queenR, sy = Q.y + (dy / len) * queenR;
      const ex = hp.x - (dx / len) * hiveR, ey = hp.y - (dy / len) * hiveR;
      const mx = (sx + ex) / 2, my = (sy + ey) / 2, bend = unit * 0.28;
      a._lanes = [
        { s: [sx, sy], c: [mx + nx * bend, my + ny * bend], e: [ex, ey] },   // command
        { s: [ex, ey], c: [mx - nx * bend, my - ny * bend], e: [sx, sy] }    // result
      ];
      // each lane: a soft glowing base line (so it reads over the queen's halo) + a bright moving dash on top
      a._lanes.forEach((ln, j) => {
        const col = j ? a.color : GOLD;
        const active = j ? a.phase === 'res' : a.phase === 'cmd';
        const path = () => { ctx.beginPath(); ctx.moveTo(ln.s[0], ln.s[1]); ctx.quadraticCurveTo(ln.c[0], ln.c[1], ln.e[0], ln.e[1]); };
        ctx.save();
        ctx.setLineDash([]); ctx.lineCap = 'round';
        ctx.strokeStyle = col; ctx.lineWidth = active ? 1.8 : 1.2;
        ctx.shadowColor = col; ctx.shadowBlur = active ? 6 : 2;
        ctx.globalAlpha = fade * (active ? 0.22 : 0.1);
        path(); ctx.stroke();
        ctx.shadowBlur = active ? 4 : 0;
        ctx.setLineDash([4, 5]); ctx.lineDashOffset = -time * 13 * (j ? -1 : 1);
        ctx.lineWidth = active ? 1.3 : 1;
        ctx.globalAlpha = fade * (active ? 0.9 : 0.62);
        path(); ctx.stroke();
        ctx.restore();
      });
    });

    // --- hive ↔ hive links (hexagon ring), always on, with files travelling between modules
    {
      const busyEdge = new Set(transfers.map((tr) => `${Math.min(tr.path[tr.seg], tr.path[tr.seg + 1])}-${Math.max(tr.path[tr.seg], tr.path[tr.seg + 1])}`));
      const ends = (k1, k2) => {
        const A = H[k1], B = H[k2], dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy) || 1;
        return [A.x + (dx / len) * hiveR * 0.95, A.y + (dy / len) * hiveR * 0.95, B.x - (dx / len) * hiveR * 0.95, B.y - (dy / len) * hiveR * 0.95];
      };
      ctx.save(); ctx.setLineDash([3, 5]); ctx.lineWidth = 1.5;
      for (let k = 0; k < NH; k++) {
        const k2 = (k + 1) % NH, [x1, y1, x2, y2] = ends(k, k2);
        const g = ctx.createLinearGradient(x1, y1, x2, y2);
        g.addColorStop(0, agents[k].color); g.addColorStop(1, agents[k2].color);
        const live = busyEdge.has(`${Math.min(k, k2)}-${Math.max(k, k2)}`);
        ctx.strokeStyle = g; ctx.globalAlpha = fade * (live ? 0.95 : 0.58);
        ctx.lineDashOffset = -time * 10;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      }
      ctx.restore();
      transfers.forEach((tr) => {
        const a1 = tr.path[tr.seg], a2 = tr.path[tr.seg + 1];
        const [x1, y1, x2, y2] = ends(a1, a2), e2 = ease(tr.t);
        const x = x1 + (x2 - x1) * e2, y = y1 + (y2 - y1) * e2;
        const col = agents[tr.path[0]].color;
        ctx.save(); ctx.globalAlpha = fade; ctx.shadowColor = col; ctx.shadowBlur = 10;
        glyph(ctx, tr.glyph, x, y, gs * 0.9, col, time);
        ctx.restore();
      });
    }

    // --- hive labels, captions & work spinner (no extra frames: the particle hives are hexagons)
    agents.forEach((a, k) => {
      const p = H[k];
      // work spinner (a job done locally, no AI call)
      if (a.phase === 'work') {
        ctx.globalAlpha = fade; ctx.strokeStyle = a.color; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(p.x, p.y, hiveR * 1.1, time * 3.5, time * 3.5 + 1.6); ctx.stroke();
      }
      // caption
      if (a.caption > 0) {
        const txt = a.b.tasks[a.task];
        ctx.font = `600 ${Math.max(10, unit * 0.17)}px 'JetBrains Mono Variable', monospace`;
        const tw = ctx.measureText(txt).width + 14, th = Math.max(18, unit * 0.32);
        // just below the hive
        const cx = p.x, cy = p.y + hiveR * 1.42;
        ctx.globalAlpha = fade * Math.min(1, a.caption * 1.8);
        ctx.fillStyle = 'rgba(8, 10, 16, 0.85)'; ctx.strokeStyle = a.color; ctx.lineWidth = 1;
        ctx.beginPath(); chamferRect(ctx, cx - tw / 2, cy - th / 2, tw, th, (th) * 0.3); ctx.fill(); ctx.stroke();
        ctx.fillStyle = a.color; ctx.fillText(txt, cx, cy + 0.5);
      }
    });

    // --- packets & bees
    agents.forEach((a, k) => {
      if (a.phase === 'cmd' || a.phase === 'res') {
        const ln = a._lanes[a.phase === 'cmd' ? 0 : 1];
        const p = ease(Math.min(1, a.t / DUR[a.phase]));
        const x = qb(ln.s[0], ln.c[0], ln.e[0], p), y = qb(ln.s[1], ln.c[1], ln.e[1], p);
        const col = a.phase === 'cmd' ? GOLD : a.color;
        const type = a.phase === 'cmd' ? a.cmdType : a.resType;
        // trail
        ctx.globalAlpha = fade * 0.5;
        for (let tr = 1; tr <= 4; tr++) {
          const pp = Math.max(0, p - tr * 0.04);
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.arc(qb(ln.s[0], ln.c[0], ln.e[0], pp), qb(ln.s[1], ln.c[1], ln.e[1], pp), 2.2 - tr * 0.4, 0, TAU); ctx.fill();
        }
        ctx.globalAlpha = fade;
        ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 10;
        glyph(ctx, type, x, y, gs, col, time);
        ctx.restore();
      }
      if (a.phase === 'sip') {
        // drinking: small loops over the flower's centre, wings fluttering
        const mp = M[a.model], rr = unit * MODEL_HEX * 0.28, w = time * 2.6 + k;
        const x = mp.x + Math.cos(w) * rr, y = mp.y - unit * MODEL_HEX * 0.05 + Math.sin(w * 2) * rr * 0.4;
        ctx.globalAlpha = fade;
        drawBee(ctx, x, y, Math.cos(w) > 0 ? Math.PI / 2 + 0.4 : Math.PI / 2 - 0.4, Math.max(7, unit * 0.15), time * 1.6 + k, a.color);
      }
      if (a.phase === 'out' || a.phase === 'back') {
        const hp = H[k], mp = M[a.model];
        const p = ease(Math.min(1, a.t / DUR[a.phase]));
        const from = a.phase === 'out' ? hp : mp, to = a.phase === 'out' ? mp : hp;
        const cx = (from.x + to.x) / 2 + (to.y - from.y) * 0.18, cy = (from.y + to.y) / 2 - (to.x - from.x) * 0.18;
        const x = qb(from.x, cx, to.x, p), y = qb(from.y, cy, to.y, p);
        const ang = Math.atan2(qd(from.y, cy, to.y, p), qd(from.x, cx, to.x, p));
        ctx.globalAlpha = fade;
        drawBee(ctx, x, y + Math.sin(time * 3 + k) * Math.max(1.5, unit * 0.03), ang, Math.max(7, unit * 0.15), time + k, a.phase === 'back' ? slotColor(a.model) : a.color);
      }
    });
    ctx.globalAlpha = 1;

    // --- hover: name pill above the logo / module icon
    hits.forEach((h) => {
      if (h.model) return; // models draw their own label
      const e = easeH(h.key);
      if (e <= 0.01) return;
      const real = REAL[h.key];
      const col = real.color || agents.find((a) => a.key === h.key)?.color || GOLD;
      const size = unit * h.s * (1 + e * 0.06);
      const fs = Math.max(11, unit * (h.key === 'queen' ? 0.22 : 0.17));
      ctx.font = `700 ${fs}px 'Inter Variable', sans-serif`;
      const tw = ctx.measureText(real.name).width + fs * 1.4, th = fs * 1.9;
      const ly = h.y - size * 0.5 - th * 0.75 - 4 * (1 - e);
      ctx.globalAlpha = fade * e;
      ctx.fillStyle = 'rgba(8, 10, 16, 0.92)'; ctx.strokeStyle = col; ctx.lineWidth = 1.2;
      ctx.beginPath(); chamferRect(ctx, h.x - tw / 2, ly - th / 2, tw, th, (th) * 0.3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(real.name, h.x, ly + 0.5);
    });
    ctx.globalAlpha = 1;
  }
  requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) running = false;
    else if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
  });
}
