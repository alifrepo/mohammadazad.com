/**
 * Natural illustrations for the Nature Apiary story, drawn with Canvas 2D.
 * Each function returns { canvas, meta, wingMask? } ready for sampling.
 */
import { draw, norm, mulberry32 } from './sampler.js';

const TAU = Math.PI * 2;

// ---------------------------------------------------------------- Bee (side view, facing right)
export function bee({ queen = false } = {}) {
  const W = 440, H = 320;
  const abdomenRx = queen ? 118 : 86;
  const abdomenCx = queen ? 128 : 148;

  const wings = (ctx, fill = true) => {
    ctx.save();
    const shapes = [[206, 104, 74, 30, -0.32], [236, 86, 100, 38, -0.55]];
    for (const [x, y, rx, ry, r] of shapes) {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, r, 0, TAU);
      if (fill) {
        ctx.fillStyle = 'rgba(226, 240, 255, 0.55)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.lineWidth = 3;
        ctx.stroke();
      } else {
        ctx.fillStyle = '#fff';
        ctx.fill();
      }
    }
    if (fill) { // veins
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(228, 128); ctx.lineTo(300, 44);
      ctx.moveTo(228, 128); ctx.lineTo(270, 78); ctx.lineTo(320, 70);
      ctx.moveTo(214, 132); ctx.lineTo(262, 96);
      ctx.stroke();
    }
    ctx.restore();
  };

  const canvas = draw(W, H, (ctx) => {
    wings(ctx);
    // legs
    ctx.strokeStyle = '#4a3315'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (const [x0, x1, x2] of [[200, 186, 176], [222, 222, 214], [244, 258, 268]]) {
      ctx.beginPath(); ctx.moveTo(x0, 196); ctx.lineTo(x1, 232); ctx.lineTo(x2, 262); ctx.stroke();
    }
    // abdomen
    ctx.save();
    ctx.beginPath(); ctx.ellipse(abdomenCx, 182, abdomenRx, 56, 0.08, 0, TAU);
    const g = ctx.createLinearGradient(0, 126, 0, 238);
    g.addColorStop(0, queen ? '#FFB43A' : '#FFC928'); g.addColorStop(1, queen ? '#C9640A' : '#D98A06');
    ctx.fillStyle = g; ctx.fill(); ctx.clip();
    ctx.fillStyle = '#4b3212';
    const step = abdomenRx * 0.42;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      const x = abdomenCx + i * step - 8;
      ctx.ellipse(x, 182, 13, 70, 0.1, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    // stinger
    ctx.fillStyle = '#4b3212';
    const tip = abdomenCx - abdomenRx;
    ctx.beginPath(); ctx.moveTo(tip + 6, 176); ctx.lineTo(tip - 18, 190); ctx.lineTo(tip + 8, 196); ctx.fill();
    // fuzzy thorax
    ctx.beginPath(); ctx.arc(232, 168, 44, 0, TAU);
    const tg = ctx.createRadialGradient(222, 152, 6, 232, 168, 46);
    tg.addColorStop(0, '#F2C35A'); tg.addColorStop(1, '#A86C12');
    ctx.fillStyle = tg; ctx.fill();
    const r = mulberry32(7);
    ctx.strokeStyle = 'rgba(255, 222, 140, 0.7)'; ctx.lineWidth = 2;
    for (let i = 0; i < 70; i++) {
      const a = r() * TAU, d = 30 + r() * 18;
      ctx.beginPath();
      ctx.moveTo(232 + Math.cos(a) * d, 168 + Math.sin(a) * d);
      ctx.lineTo(232 + Math.cos(a) * (d + 7), 168 + Math.sin(a) * (d + 7));
      ctx.stroke();
    }
    // head
    ctx.beginPath(); ctx.arc(292, 174, 33, 0, TAU); ctx.fillStyle = '#5a3d17'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(300, 164, 15, 21, 0.2, 0, TAU); ctx.fillStyle = '#26190a'; ctx.fill();
    ctx.beginPath(); ctx.arc(304, 156, 5, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill();
    // proboscis
    ctx.strokeStyle = '#5a3d17'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(312, 198); ctx.lineTo(326, 222); ctx.stroke();
    // antennae
    ctx.strokeStyle = '#3b2a10'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(300, 146); ctx.quadraticCurveTo(318, 104, 344, 92); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(312, 150); ctx.quadraticCurveTo(338, 118, 366, 112); ctx.stroke();
  });

  const wingMask = draw(W, H, (ctx) => wings(ctx, false));
  return { canvas, wingMask, wingRoot: [226, 128], wingLen: 120 };
}

// ---------------------------------------------------------------- Glowing tree (fibre-strand trunk + sparkling canopy)
export function tree() {
  const W = 700, H = 760;
  const r = mulberry32(21);
  const canvas = draw(W, H, (ctx) => {
    const cols = ['#F472B6', '#C084FC', '#67E8F9', '#FDBA74', '#E879F9'];
    ctx.lineCap = 'round';
    // trunk & branches: many thin strands from the roots splitting into the crown
    for (let i = 0; i < 70; i++) {
      const x0 = 300 + (r() - 0.5) * 150, y0 = H - 6;
      const mx = 350 + (r() - 0.5) * 40, my = 470 + r() * 40;
      const ang = -Math.PI / 2 + (r() - 0.5) * 2.4, len = 150 + r() * 200;
      const x2 = 350 + Math.cos(ang) * len, y2 = 330 + Math.sin(ang) * len * 0.75;
      ctx.strokeStyle = cols[i % cols.length]; ctx.globalAlpha = 0.5 + r() * 0.5; ctx.lineWidth = 1.5 + r() * 2.5;
      ctx.beginPath(); ctx.moveTo(x0, y0);
      ctx.bezierCurveTo(x0 + (mx - x0) * 0.4, y0 - 150, mx, my, (mx + x2) / 2, (my + y2) / 2);
      ctx.quadraticCurveTo(x2 + (r() - 0.5) * 60, (my + y2) / 2 - 40, x2, y2);
      ctx.stroke();
    }
    // canopy: clusters of sparkles
    const blobs = [[350, 230, 190], [200, 300, 130], [500, 300, 140], [270, 150, 120], [440, 150, 120], [350, 360, 150]];
    for (let i = 0; i < 2600; i++) {
      const [bx, by, br] = blobs[(r() * blobs.length) | 0];
      const a = r() * TAU, d = Math.sqrt(r()) * br;
      ctx.globalAlpha = 0.4 + r() * 0.6;
      ctx.fillStyle = cols[(r() * cols.length) | 0];
      ctx.beginPath(); ctx.arc(bx + Math.cos(a) * d, by + Math.sin(a) * d * 0.8, 1.5 + r() * 2.5, 0, TAU); ctx.fill();
    }
    // root glow web on the ground
    ctx.globalAlpha = 0.6; ctx.strokeStyle = '#67E8F9'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 18; i++) {
      const a = Math.PI + (i / 17) * Math.PI;
      ctx.beginPath(); ctx.moveTo(320, H - 8); ctx.lineTo(320 - Math.cos(a) * (120 + r() * 160), H - 8 + Math.sin(a) * -14); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  });
  return { canvas };
}

// ---------------------------------------------------------------- Straw skep hive
export function skep() {
  const W = 440, H = 460;
  const canvas = draw(W, H, (ctx) => {
    const cx = 220, base = 392, top = 52;
    // stand
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(30, 396, 380, 24);
    ctx.fillRect(70, 420, 22, 40); ctx.fillRect(348, 420, 22, 40);
    // straw bands following a dome profile
    const bands = 9, bh = (base - top) / bands;
    for (let i = 0; i < bands; i++) {
      const yMid = base - (i + 0.5) * bh;
      const t = (base - yMid) / (base - top);
      const half = 165 * Math.sqrt(Math.max(0.02, 1 - Math.pow(t, 2.2)));
      ctx.beginPath();
      ctx.roundRect(cx - half, yMid - bh / 2, half * 2, bh + 2, bh / 2);
      ctx.fillStyle = i % 2 ? '#D9A441' : '#C88B2E';
      ctx.fill();
      ctx.strokeStyle = '#8a5a1c'; ctx.lineWidth = 3; ctx.stroke();
      // straw texture
      const r = mulberry32(100 + i);
      ctx.strokeStyle = 'rgba(255, 226, 150, 0.55)'; ctx.lineWidth = 2;
      for (let k = 0; k < half / 5; k++) {
        const x = cx - half + 8 + r() * (half * 2 - 16);
        ctx.beginPath(); ctx.moveTo(x, yMid - bh / 2 + 6); ctx.lineTo(x + 10, yMid + bh / 2 - 6); ctx.stroke();
      }
    }
    // entrance
    ctx.beginPath();
    ctx.ellipse(cx, base, 40, 30, 0, Math.PI, 0);
    ctx.fillStyle = '#1d1107'; ctx.fill();
  });
  return { canvas, meta: { entrance: norm(220, 380, W, H) } };
}

// ---------------------------------------------------------------- Honeycomb (walls) and honey (cell fills)
const COMB_W = 640, COMB_H = 470, CELL_R = 25;
function combCells() {
  const cells = [];
  const dx = CELL_R * Math.sqrt(3), dy = CELL_R * 1.5;
  for (let row = 0, y = 20; y < COMB_H - 10; row++, y += dy) {
    for (let x = (row % 2 ? dx / 2 : 0) + 10; x < COMB_W - 10; x += dx) {
      const nx = (x - COMB_W / 2) / (COMB_W * 0.47), ny = (y - COMB_H / 2) / (COMB_H * 0.47);
      if (nx * nx + ny * ny < 1) cells.push([x, y]);
    }
  }
  return cells;
}
function hexPath(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 6 + i * (Math.PI / 3);
    i ? ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
}

export function comb() {
  const cells = combCells();
  const canvas = draw(COMB_W, COMB_H, (ctx) => {
    for (const [x, y] of cells) {
      hexPath(ctx, x, y, CELL_R - 1);
      ctx.strokeStyle = '#F2BE52'; ctx.lineWidth = 4; ctx.stroke();
    }
  });
  const target = cells[Math.floor(cells.length * 0.42)];
  return { canvas, meta: { depositCell: norm(target[0], target[1], COMB_W, COMB_H) } };
}

export function honey() {
  const cells = combCells();
  const r = mulberry32(42);
  const canvas = draw(COMB_W, COMB_H, (ctx) => {
    for (const [x, y] of cells) {
      if (r() < 0.22) continue;
      hexPath(ctx, x, y, CELL_R - 6);
      const capped = r() < 0.35;
      const g = ctx.createRadialGradient(x - 5, y - 6, 2, x, y, CELL_R);
      g.addColorStop(0, capped ? '#FFF1C2' : '#FFE07A');
      g.addColorStop(1, capped ? '#F2C76B' : '#F29F05');
      ctx.fillStyle = g; ctx.fill();
    }
  });
  return { canvas };
}

// ---------------------------------------------------------------- Luminous flowers
// Style: translucent petals, glowing edges, veins from the centre, sparkling stamens.
const PALETTES = {
  orchid: { edge: '#F5B8FF', fill: '#C026D3', vein: '#FBD5FF' },
  azure:  { edge: '#9BE7FF', fill: '#2563EB', vein: '#D6F5FF' },
  violet: { edge: '#D4C6FF', fill: '#7C3AED', vein: '#EDE7FF' },
  rose:   { edge: '#FFC1DC', fill: '#DB2777', vein: '#FFE3EF' },
  amber:  { edge: '#FFD6A0', fill: '#F97316', vein: '#FFF1DC' }
};

function petalPath(ctx, len, wid) {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(len * 0.25, -wid, len * 0.78, -wid * 0.95, len, -wid * 0.08);
  ctx.quadraticCurveTo(len * 1.04, 0, len, wid * 0.08);
  ctx.bezierCurveTo(len * 0.78, wid * 0.95, len * 0.25, wid, 0, 0);
}

export function glowFlower(ctx, x, y, size, pal, { petals = 6, rot = -Math.PI / 2, tilt = 1, solid = false } = {}) {
  const P = PALETTES[pal];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, tilt);
  for (let layer = 0; layer < 2; layer++) {
    const len = size * (layer ? 0.72 : 1), wid = size * (layer ? 0.26 : 0.34);
    for (let i = 0; i < petals; i++) {
      const a = rot + (i + layer * 0.5) * (TAU / petals);
      ctx.save(); ctx.rotate(a);
      petalPath(ctx, len, wid);
      const g = ctx.createLinearGradient(0, 0, len, 0);
      if (solid) { g.addColorStop(0, P.fill + 'F2'); g.addColorStop(0.6, P.fill + 'B8'); g.addColorStop(1, P.edge + 'CC'); }
      else { g.addColorStop(0, P.fill + 'CC'); g.addColorStop(0.6, P.fill + '40'); g.addColorStop(1, P.edge + '55'); }
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = P.edge; ctx.lineWidth = Math.max(1.5, size * 0.035); ctx.stroke();
      // veins
      ctx.strokeStyle = P.vein + 'AA'; ctx.lineWidth = Math.max(1, size * 0.014);
      ctx.beginPath(); ctx.moveTo(size * 0.05, 0); ctx.lineTo(len * 0.95, 0);
      ctx.moveTo(size * 0.12, 0); ctx.quadraticCurveTo(len * 0.5, -wid * 0.35, len * 0.82, -wid * 0.45);
      ctx.moveTo(size * 0.12, 0); ctx.quadraticCurveTo(len * 0.5, wid * 0.35, len * 0.82, wid * 0.45);
      ctx.stroke();
      ctx.restore();
    }
  }
  // glowing heart + stamens
  const core = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 0.32);
  core.addColorStop(0, '#FFFFFF'); core.addColorStop(0.35, '#FFE2A8'); core.addColorStop(1, 'rgba(255, 196, 120, 0)');
  ctx.fillStyle = core; ctx.beginPath(); ctx.arc(0, 0, size * 0.32, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#FFD27A'; ctx.lineWidth = Math.max(1, size * 0.018);
  for (let i = 0; i < 11; i++) {
    const a = rot + (i / 11) * TAU + 0.2, l = size * (0.26 + (i % 3) * 0.05);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * l, Math.sin(a) * l); ctx.stroke();
    ctx.beginPath(); ctx.arc(Math.cos(a) * l, Math.sin(a) * l, size * 0.03, 0, TAU); ctx.fillStyle = '#FFF3C4'; ctx.fill();
  }
  ctx.restore();
}

function glowStem(ctx, x0, y0, x1, y1, w = 4) {
  ctx.strokeStyle = 'rgba(110, 231, 214, 0.85)'; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x1 - 22, (y0 + y1) / 2, x1, y1); ctx.stroke();
}

function glowLeaf(ctx, x, y, len, ang) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -len * 0.32, len, 0); ctx.quadraticCurveTo(len * 0.5, len * 0.32, 0, 0);
  ctx.fillStyle = 'rgba(20, 120, 120, 0.25)'; ctx.fill();
  ctx.strokeStyle = 'rgba(94, 234, 212, 0.8)'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(len * 0.92, 0); ctx.strokeStyle = 'rgba(153, 246, 228, 0.6)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- Flower field
const FIELD_W = 1100, FIELD_H = 540;
const FLOWERS = [
  { x: 95, y: 300, s: 62, pal: 'azure', tilt: 0.75 },
  { x: 230, y: 190, s: 92, pal: 'orchid', tilt: 0.8 },
  { x: 370, y: 320, s: 60, pal: 'violet', tilt: 0.7 },
  { x: 490, y: 170, s: 84, pal: 'rose', tilt: 0.85 },
  { x: 615, y: 290, s: 70, pal: 'azure', tilt: 0.75 },
  { x: 740, y: 200, s: 90, pal: 'violet', tilt: 0.8 },
  { x: 865, y: 315, s: 62, pal: 'orchid', tilt: 0.7 },
  { x: 975, y: 210, s: 80, pal: 'amber', tilt: 0.8 },
  { x: 1050, y: 330, s: 52, pal: 'rose', tilt: 0.7 }
];

export function field() {
  const r = mulberry32(11);
  const canvas = draw(FIELD_W, FIELD_H, (ctx) => {
    for (const f of FLOWERS) {
      glowStem(ctx, f.x + 14, FIELD_H, f.x, f.y + f.s * 0.2, 4);
      glowLeaf(ctx, f.x + 6, f.y + 150 + r() * 40, 70 + r() * 30, -0.5 - r() * 0.3);
      glowLeaf(ctx, f.x + 8, f.y + 200 + r() * 30, 60 + r() * 30, Math.PI + 0.5 + r() * 0.3);
    }
    // low foliage
    for (let i = 0; i < 26; i++) glowLeaf(ctx, r() * FIELD_W, FIELD_H - 10 - r() * 30, 50 + r() * 60, -Math.PI / 2 + (r() - 0.5) * 1.6);
    for (const f of FLOWERS) glowFlower(ctx, f.x, f.y, f.s, f.pal, { tilt: f.tilt, rot: -Math.PI / 2 + r(), solid: true });
  });
  return { canvas, meta: { heads: FLOWERS.map((f) => norm(f.x, f.y, FIELD_W, FIELD_H)) } };
}

// ---------------------------------------------------------------- Close-up flower
export function bigFlower() {
  const W = 560, H = 640, cx = 280, cy = 250;
  const canvas = draw(W, H, (ctx) => {
    glowStem(ctx, cx + 20, H, cx, cy + 40, 12);
    glowLeaf(ctx, cx + 22, 470, 170, -0.45);
    glowLeaf(ctx, cx + 18, 540, 130, Math.PI + 0.55);
    glowFlower(ctx, cx, cy, 230, 'orchid', { petals: 6, rot: -Math.PI / 2 + 0.25 });
  });
  return { canvas, meta: { center: norm(cx, cy, W, H) } };
}

// ---------------------------------------------------------------- Nectar droplets
export function nectar() {
  const canvas = draw(200, 200, (ctx) => {
    const drops = [[100, 40, 1], [62, 92, 0.8], [140, 98, 0.85], [96, 140, 0.95], [48, 156, 0.6], [150, 160, 0.65]];
    for (const [x, y, s] of drops) {
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
      ctx.beginPath();
      ctx.moveTo(0, -26); ctx.bezierCurveTo(16, -4, 20, 8, 0, 20); ctx.bezierCurveTo(-20, 8, -16, -4, 0, -26);
      const g = ctx.createLinearGradient(0, -26, 0, 20);
      g.addColorStop(0, '#FFF7D6'); g.addColorStop(1, '#FFC93C');
      ctx.fillStyle = g; ctx.fill();
      ctx.restore();
    }
  });
  return { canvas };
}

// ---------------------------------------------------------------- Honey jar
export function jar() {
  const W = 440, H = 500;
  const canvas = draw(W, H, (ctx) => {
    // honey
    ctx.save();
    ctx.beginPath(); ctx.roundRect(92, 150, 256, 316, 40); ctx.clip();
    const g = ctx.createLinearGradient(0, 170, 0, 466);
    g.addColorStop(0, '#FFD45C'); g.addColorStop(1, '#E07B00');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(92, 200);
    for (let x = 92; x <= 348; x += 16) ctx.lineTo(x, 196 + Math.sin(x / 18) * 6);
    ctx.lineTo(348, 466); ctx.lineTo(92, 466); ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fillRect(116, 220, 16, 210);
    ctx.restore();
    // glass
    ctx.beginPath(); ctx.roundRect(86, 140, 268, 332, 46);
    ctx.strokeStyle = 'rgba(226, 238, 255, 0.85)'; ctx.lineWidth = 7; ctx.stroke();
    // lid + cloth
    ctx.fillStyle = '#9A6430'; ctx.beginPath(); ctx.roundRect(104, 92, 232, 54, 12); ctx.fill();
    ctx.fillStyle = '#E9D3A8';
    ctx.beginPath(); ctx.moveTo(84, 120); ctx.lineTo(356, 120); ctx.lineTo(372, 168); ctx.lineTo(68, 168); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#B45309'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(84, 150); ctx.lineTo(356, 150); ctx.stroke();
    // label
    ctx.fillStyle = '#FFF4D6'; ctx.beginPath(); ctx.roundRect(140, 270, 160, 100, 14); ctx.fill();
    ctx.fillStyle = '#7A4A0A'; ctx.font = '700 42px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('HONEY', 220, 322);
    // drip
    ctx.fillStyle = '#F2A20C';
    ctx.beginPath(); ctx.moveTo(320, 168); ctx.quadraticCurveTo(330, 200, 324, 232); ctx.arc(322, 236, 9, 0, Math.PI); ctx.quadraticCurveTo(312, 200, 304, 168); ctx.fill();
  });
  return { canvas };
}

// ---------------------------------------------------------------- Tall story tree: solid trunk, leafy crown, a side branch for the hive
// Canvas 800 × 1000; the trunk stands on the bottom edge. meta.hang = where the hive's rope meets the branch.
export function storyTree() {
  const W = 800, H = 1000;
  const r = mulberry32(4242);
  const cols = ['#F472B6', '#C084FC', '#A78BFA', '#E879F9', '#67E8F9', '#FDBA74'];
  const P0 = [330, 610], P1 = [520, 580], P2 = [748, 548];
  const bz = (t, k) => (1 - t) * (1 - t) * P0[k] + 2 * (1 - t) * t * P1[k] + t * t * P2[k];
  const hang = [bz(0.7, 0), bz(0.7, 1) + 7];
  const canvas = draw(W, H, (ctx) => {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // ground cover along the whole bottom edge
    for (let i = 0; i < 70; i++) {
      const x = r() * W, h = 26 + r() * 52, lean = (r() - 0.5) * 30;
      ctx.strokeStyle = r() > 0.5 ? '#5EEAD4' : '#2DD4BF'; ctx.globalAlpha = 0.75 + r() * 0.25; ctx.lineWidth = 3 + r() * 3;
      ctx.beginPath(); ctx.moveTo(x, H); ctx.quadraticCurveTo(x + lean * 0.4, H - h * 0.6, x + lean, H - h); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // trunk: a solid tapered body flaring into roots
    const g = ctx.createLinearGradient(220, 0, 400, 0);
    g.addColorStop(0, '#6D28D9'); g.addColorStop(0.5, '#A855F7'); g.addColorStop(1, '#7C3AED');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(190, H); ctx.quadraticCurveTo(268, 960, 282, 840);
    ctx.bezierCurveTo(296, 700, 300, 600, 318, 470);
    ctx.lineTo(372, 470);
    ctx.bezierCurveTo(360, 610, 352, 720, 362, 840);
    ctx.quadraticCurveTo(372, 960, 452, H);
    ctx.closePath(); ctx.fill();
    // bark strands
    for (let i = 0; i < 26; i++) {
      const x0 = 250 + r() * 150;
      ctx.strokeStyle = cols[i % cols.length]; ctx.globalAlpha = 0.55 + r() * 0.35; ctx.lineWidth = 2 + r() * 2;
      ctx.beginPath(); ctx.moveTo(x0, H - 4);
      ctx.bezierCurveTo(x0 + (330 - x0) * 0.5, 820, 330 + (r() - 0.5) * 30, 640, 345 + (r() - 0.5) * 30, 480); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // limbs into the crown
    const limb = (x0, y0, cx, cy, x1, y1, w0, w1, col) => {
      const steps = 14;
      for (let k = 0; k < steps; k++) {
        const t0 = k / steps, t1 = (k + 1) / steps;
        const p = (t) => [(1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1];
        const [ax, ay] = p(t0), [bx, by] = p(t1);
        ctx.strokeStyle = col; ctx.lineWidth = w0 + (w1 - w0) * t0;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      }
    };
    limb(345, 500, 300, 360, 190, 300, 34, 9, '#8B5CF6');
    limb(345, 500, 360, 340, 300, 160, 30, 8, '#9F67F7');
    limb(345, 500, 420, 330, 500, 170, 30, 8, '#8B5CF6');
    limb(345, 500, 470, 420, 610, 330, 28, 8, '#9F67F7');
    limb(330, 560, 230, 520, 120, 430, 22, 7, '#8B5CF6');
    // the hive branch (drawn heavier — it carries the hive)
    limb(P0[0], P0[1], P1[0], P1[1], P2[0], P2[1], 30, 10, '#9F67F7');
    // crown: a soft solid cloud, then layers of small leaves for detail
    const blobs = [[390, 270, 215], [235, 330, 150], [560, 320, 155], [300, 165, 140], [480, 160, 140], [390, 400, 160], [150, 420, 98], [640, 420, 96]];
    for (const [bx, by, br] of blobs) {
      const cg = ctx.createRadialGradient(bx, by, br * 0.1, bx, by, br);
      cg.addColorStop(0, 'rgba(192, 132, 252, 0.55)'); cg.addColorStop(0.75, 'rgba(168, 85, 247, 0.38)'); cg.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(bx, by, br, 0, TAU); ctx.fill();
    }
    for (let i = 0; i < 3200; i++) {
      const [bx, by, br] = blobs[(r() * blobs.length) | 0];
      const a = r() * TAU, d = Math.pow(r(), 0.6) * br * 0.95;
      const x = bx + Math.cos(a) * d, y = by + Math.sin(a) * d * 0.86;
      ctx.save(); ctx.translate(x, y); ctx.rotate(r() * TAU);
      ctx.globalAlpha = 0.8 + r() * 0.2;
      ctx.fillStyle = cols[(r() * cols.length) | 0];
      const L = 6 + r() * 7;
      ctx.beginPath(); ctx.ellipse(0, 0, L, L * 0.48, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  });
  return { canvas, meta: { hang: norm(hang[0], hang[1], W, H) } };
}

// ---------------------------------------------------------------- Straw skep hanging from a rope (no stand)
export function hangingHive() {
  const W = 440, H = 520;
  const canvas = draw(W, H, (ctx) => {
    const cx = 220, top = 74, base = 440;
    // rope + knot
    ctx.strokeStyle = '#B07A3C'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, 2); ctx.lineTo(cx, top + 8); ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 220, 160, 0.6)'; ctx.lineWidth = 2;
    for (let y = 8; y < top; y += 12) { ctx.beginPath(); ctx.moveTo(cx - 4, y); ctx.lineTo(cx + 4, y + 7); ctx.stroke(); }
    ctx.fillStyle = '#8a5a1c'; ctx.beginPath(); ctx.ellipse(cx, top + 2, 16, 10, 0, 0, TAU); ctx.fill();
    // straw bands following a dome profile
    const bands = 9, bh = (base - top) / bands;
    for (let i = 0; i < bands; i++) {
      const yMid = base - (i + 0.5) * bh;
      const t = (base - yMid) / (base - top);
      const half = 165 * Math.sqrt(Math.max(0.02, 1 - Math.pow(t, 2.2)));
      ctx.beginPath();
      ctx.roundRect(cx - half, yMid - bh / 2, half * 2, bh + 2, bh / 2);
      ctx.fillStyle = i % 2 ? '#D9A441' : '#C88B2E';
      ctx.fill();
      ctx.strokeStyle = '#8a5a1c'; ctx.lineWidth = 3; ctx.stroke();
      const rr = mulberry32(100 + i);
      ctx.strokeStyle = 'rgba(255, 226, 150, 0.55)'; ctx.lineWidth = 2;
      for (let k = 0; k < half / 5; k++) {
        const x = cx - half + 8 + rr() * (half * 2 - 16);
        ctx.beginPath(); ctx.moveTo(x, yMid - bh / 2 + 6); ctx.lineTo(x + 10, yMid + bh / 2 - 6); ctx.stroke();
      }
    }
    // rim + entrance
    ctx.fillStyle = '#A8732E'; ctx.beginPath(); ctx.roundRect(cx - 170, base - 4, 340, 16, 8); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx, base - 18, 36, 26, 0, Math.PI, 0); ctx.fillStyle = '#1d1107'; ctx.fill();
  });
  return { canvas, meta: { top: norm(220, 0, W, H) } };
}

// ---------------------------------------------------------------- Swarms: many small worker bees drawn into one picture
function swarmOf(W, H, list) {
  const b = bee().canvas;
  const canvas = draw(W, H, (ctx) => {
    for (const [x, y, w, flip, rot] of list) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(flip ? -1 : 1, 1);
      const h = w * b.height / b.width;
      ctx.drawImage(b, -w / 2, -h / 2, w, h);
      ctx.restore();
    }
  });
  return { canvas };
}

/** A wide oval of workers with an open middle (room for the headline) — canvas 1600 × 1000 */
export function swarmRing() {
  const r = mulberry32(707), list = [];
  const N = 20;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU + (r() - 0.5) * 0.16;
    const rx = 690 + (r() - 0.5) * 60, ry = 390 + (r() - 0.5) * 50;
    const x = 800 + Math.cos(a) * rx, y = 500 + Math.sin(a) * ry;
    // fly round the oval (clockwise): face along the tangent
    const flip = Math.sin(a) > 0;
    list.push([x, y, 62 + r() * 20, flip, (r() - 0.5) * 0.35]);
  }
  return swarmOf(1600, 1000, list);
}

/** Foragers streaming out from lower-left to upper-right, growing as they come closer — canvas 1400 × 900 */
export function swarmFlight() {
  const r = mulberry32(909), list = [];
  for (let i = 0; i < 22; i++) {
    const t = i / 21;
    const x = 80 + t * 1240 + (r() - 0.5) * 140, y = 820 - t * 700 + (r() - 0.5) * 260;
    list.push([Math.min(1340, Math.max(60, x)), Math.min(860, Math.max(40, y)), 54 + t * 50 + r() * 16, false, -0.18 - r() * 0.15]);
  }
  return swarmOf(1400, 900, list);
}
