/**
 * Turns drawings into particle clouds.
 * A shape is drawn on an off-screen canvas (or loaded from an image), then
 * `count` random filled pixels are picked. Each particle keeps the pixel's
 * colour, so a drawn bee becomes a yellow-and-brown particle bee.
 */

export function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

/** Draw with `fn(ctx, w, h)` on a fresh canvas and return it. */
export function draw(w, h, fn) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  fn(ctx, w, h);
  return c;
}

/**
 * @param {HTMLCanvasElement} canvas
 * @param {number} count
 * @param {object} [o]
 * @param {() => number} o.rand
 * @param {(r,g,b,a) => boolean} [o.filter]   extra pixel test
 * @param {HTMLCanvasElement} [o.wingMask]     pixels painted here flutter like wings
 * @param {[number, number]} [o.wingRoot]      wing hinge (canvas px)
 * @param {number} [o.wingLen]
 * @param {number} [o.boost]                    colour multiplier
 * @param {number} [o.minAlpha]
 */
export function sampleCanvas(canvas, count, o = {}) {
  const rand = o.rand || Math.random;
  const w = canvas.width, h = canvas.height;
  const data = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  const mask = o.wingMask ? o.wingMask.getContext('2d').getImageData(0, 0, w, h).data : null;
  const minA = o.minAlpha ?? 40;
  const boost = o.boost ?? 1;
  const pass = (i) => {
    const p = i * 4;
    if (data[p + 3] < minA) return false;
    return !o.filter || o.filter(data[p], data[p + 1], data[p + 2], data[p + 3]);
  };

  // Every filled pixel
  const hits = [];
  for (let i = 0, n = w * h; i < n; i++) if (pass(i)) hits.push(i);

  const m = Math.max(w, h);
  const pos = new Float32Array(count * 2);
  const col = new Float32Array(count * 4);
  const wing = new Float32Array(count);
  if (!hits.length) return { count, pos, col, wing, spacing: 0.01, aspect: w / h };

  // Tight grid sampling: one particle per grid cell → the picture is reproduced exactly, just made of dots.
  const step = Math.max(1, Math.sqrt(hits.length / count));
  let picks = [];
  for (let y = step / 2; y < h; y += step) {
    for (let x = step / 2; x < w; x += step) {
      const i = (y | 0) * w + (x | 0);
      if (pass(i)) picks.push(i);
    }
  }
  // Random order (so a prefix is an even subset), then trim or top up to exactly `count`
  for (let k = picks.length - 1; k > 0; k--) { const j = (rand() * (k + 1)) | 0; [picks[k], picks[j]] = [picks[j], picks[k]]; }
  if (picks.length > count) picks = picks.slice(0, count);
  while (picks.length < count) picks.push(hits[(rand() * hits.length) | 0]);

  const [rx, ry] = o.wingRoot || [0, 0];
  const wl = o.wingLen || 1;
  const jit = step * 0.35;
  for (let k = 0; k < count; k++) {
    const i = picks[k];
    const px = i % w, py = (i / w) | 0;
    const p = i * 4;
    pos[k * 2] = (px + (rand() - 0.5) * jit - w / 2) / m;
    pos[k * 2 + 1] = -(py + (rand() - 0.5) * jit - h / 2) / m;
    col[k * 4] = Math.min(1, (data[p] / 255) * boost);
    col[k * 4 + 1] = Math.min(1, (data[p + 1] / 255) * boost);
    col[k * 4 + 2] = Math.min(1, (data[p + 2] / 255) * boost);
    col[k * 4 + 3] = data[p + 3] / 255;
    if (mask && mask[p + 3] > 10) wing[k] = Math.min(1, Math.hypot(px - rx, py - ry) / wl);
  }
  return { count, pos, col, wing, spacing: step / m, aspect: w / h };
}

/** Converts canvas pixel coords into the normalised shape space used by sampleCanvas. */
export function norm(px, py, w, h) {
  const m = Math.max(w, h);
  return [(px - w / 2) / m, -(py - h / 2) / m];
}

/** Loads an image (same origin) – resolves null if it fails. */
export function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Samples an <img>. Returns null when the browser blocks pixel access
 * (e.g. index.html opened straight from disk) so callers can fall back.
 */
export function sampleImage(img, count, size, o = {}) {
  if (!img) return null;
  try {
    const c = draw(size, size, (ctx) => ctx.drawImage(img, 0, 0, size, size));
    return sampleCanvas(c, count, o);
  } catch {
    return null;
  }
}
