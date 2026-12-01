/**
 * Particle art for the Workflow, Your AI and Local-first sliders.
 * Solid, clearly outlined shapes (thick strokes, filled panels) so the sampled dots read as crisp pictures.
 * Each function returns { canvas }.
 */
import { draw, mulberry32 } from './sampler.js';

const TAU = Math.PI * 2;
const rr = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
const line = (ctx, x0, y0, x1, y1) => { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); };
const hexPath = (ctx, x, y, r) => {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
  ctx.closePath();
};
function sparkle(ctx, x, y, r, col) {
  ctx.fillStyle = col; ctx.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, d = i % 2 ? r * 0.28 : r; const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
  ctx.closePath(); ctx.fill();
}
function windowFrame(ctx, x, y, w, h, edge, fill) {
  rr(ctx, x, y, w, h, 22); ctx.fillStyle = fill; ctx.fill();
  ctx.lineWidth = 7; ctx.strokeStyle = edge; ctx.stroke();
  rr(ctx, x, y, w, 52, [22, 22, 0, 0]); ctx.fillStyle = edge; ctx.globalAlpha = 0.35; ctx.fill(); ctx.globalAlpha = 1;
  ['#F87171', '#FBBF24', '#34D399'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + 32 + i * 30, y + 26, 9, 0, TAU); ctx.fill(); });
}

// ---------------------------------------------------------------- Designers: artboard + pen curve + swatches
export function artboard() {
  return { canvas: draw(1000, 700, (ctx) => {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // swatches
    ['#F472B6', '#A855F7', '#6366F1', '#22D3EE', '#FBBF24'].forEach((c, i) => {
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(60, 150 + i * 92, 32, 0, TAU); ctx.fill();
      ctx.lineWidth = 5; ctx.strokeStyle = '#F5F3FF'; ctx.stroke();
    });
    // artboard
    rr(ctx, 140, 70, 640, 560, 18); ctx.fillStyle = 'rgba(168, 85, 247, 0.16)'; ctx.fill();
    ctx.lineWidth = 8; ctx.strokeStyle = '#C084FC'; ctx.stroke();
    // nav bar
    rr(ctx, 180, 110, 560, 44, 10); ctx.fillStyle = 'rgba(192, 132, 252, 0.55)'; ctx.fill();
    // hero block with an image placeholder
    rr(ctx, 180, 180, 560, 210, 14); ctx.fillStyle = 'rgba(232, 121, 249, 0.28)'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#E879F9'; ctx.stroke();
    ctx.fillStyle = '#F0ABFC'; ctx.beginPath(); ctx.moveTo(220, 370); ctx.lineTo(330, 260); ctx.lineTo(410, 330); ctx.lineTo(470, 280); ctx.lineTo(580, 370); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#FDE68A'; ctx.beginPath(); ctx.arc(640, 240, 30, 0, TAU); ctx.fill();
    // three cards
    for (let i = 0; i < 3; i++) {
      rr(ctx, 180 + i * 192, 418, 176, 120, 12); ctx.fillStyle = 'rgba(167, 139, 250, 0.3)'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#A78BFA'; ctx.stroke();
      ctx.fillStyle = '#DDD6FE'; rr(ctx, 198 + i * 192, 440, 110, 12, 6); ctx.fill(); rr(ctx, 198 + i * 192, 466, 140, 10, 5); ctx.fill(); rr(ctx, 198 + i * 192, 488, 90, 10, 5); ctx.fill();
    }
    rr(ctx, 180, 562, 150, 40, 20); ctx.fillStyle = '#E879F9'; ctx.fill();
    // pen curve with anchors & handles, flowing out of the artboard
    ctx.lineWidth = 7; ctx.strokeStyle = '#F5D0FE';
    ctx.beginPath(); ctx.moveTo(600, 600); ctx.bezierCurveTo(700, 470, 760, 640, 900, 420); ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeStyle = '#F0ABFC';
    line(ctx, 600, 600, 690, 470); line(ctx, 900, 420, 820, 560);
    for (const [x, y] of [[600, 600], [900, 420]]) { ctx.fillStyle = '#FFFFFF'; ctx.fillRect(x - 11, y - 11, 22, 22); ctx.lineWidth = 4; ctx.strokeStyle = '#A855F7'; ctx.strokeRect(x - 11, y - 11, 22, 22); }
    for (const [x, y] of [[690, 470], [820, 560]]) { ctx.fillStyle = '#F0ABFC'; ctx.beginPath(); ctx.arc(x, y, 10, 0, TAU); ctx.fill(); }
    // pen nib
    ctx.save(); ctx.translate(930, 330); ctx.rotate(0.55);
    ctx.fillStyle = '#F5F3FF'; ctx.beginPath(); ctx.moveTo(0, 70); ctx.lineTo(-30, 10); ctx.lineTo(-22, -40); ctx.lineTo(22, -40); ctx.lineTo(30, 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#A855F7'; ctx.beginPath(); ctx.arc(0, 12, 9, 0, TAU); ctx.fill(); ctx.fillRect(-3, 12, 6, 50);
    ctx.fillStyle = '#C084FC'; ctx.fillRect(-26, -80, 52, 36);
    ctx.restore();
  }) };
}

// ---------------------------------------------------------------- Developers: code editor + terminal
export function editor() {
  const r = mulberry32(31);
  return { canvas: draw(1000, 700, (ctx) => {
    windowFrame(ctx, 40, 40, 920, 620, '#818CF8', 'rgba(30, 27, 75, 0.55)');
    // file tree
    rr(ctx, 60, 112, 180, 520, 12); ctx.fillStyle = 'rgba(99, 102, 241, 0.25)'; ctx.fill();
    for (let i = 0; i < 9; i++) {
      const ind = [0, 1, 1, 2, 2, 1, 0, 1, 1][i] * 18;
      ctx.fillStyle = i === 3 ? '#FDE68A' : '#A5B4FC'; ctx.fillRect(80 + ind, 140 + i * 50, 16, 16);
      rr(ctx, 104 + ind, 142 + i * 50, 70 + r() * 40, 12, 6); ctx.fill();
    }
    // code lines with indentation
    const cols = ['#818CF8', '#22D3EE', '#F472B6', '#FDE68A', '#A5B4FC', '#34D399'];
    const indent = [0, 1, 2, 2, 3, 3, 2, 1, 1, 2, 2, 1, 0];
    indent.forEach((d, i) => {
      const y = 132 + i * 30;
      ctx.fillStyle = '#6366F1'; ctx.globalAlpha = 0.6; rr(ctx, 266, y, 22, 12, 4); ctx.fill(); ctx.globalAlpha = 1;
      let x = 304 + d * 34;
      const parts = 1 + ((r() * 3) | 0);
      for (let k = 0; k < parts; k++) {
        const w = 40 + r() * 120;
        if (x + w > 920) break;
        ctx.fillStyle = cols[(i * 2 + k) % cols.length]; rr(ctx, x, y, w, 13, 6); ctx.fill();
        x += w + 16;
      }
    });
    // big </> badge
    ctx.save(); ctx.translate(800, 190);
    hexPath(ctx, 0, 0, 78); ctx.fillStyle = 'rgba(99, 102, 241, 0.85)'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#C7D2FE'; ctx.stroke();
    ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#FFFFFF';
    ctx.beginPath(); ctx.moveTo(-22, -26); ctx.lineTo(-46, 0); ctx.lineTo(-22, 26); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(22, -26); ctx.lineTo(46, 0); ctx.lineTo(22, 26); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(10, -34); ctx.lineTo(-10, 34); ctx.stroke();
    ctx.restore();
    // terminal
    rr(ctx, 266, 530, 670, 106, 12); ctx.fillStyle = 'rgba(2, 6, 23, 0.85)'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#22D3EE'; ctx.stroke();
    ctx.fillStyle = '#34D399'; ctx.font = 'bold 30px ui-monospace, Menlo, Consolas, monospace'; ctx.fillText('$ npm run dev', 290, 575);
    ctx.fillStyle = '#A5F3FC'; ctx.font = 'bold 24px ui-monospace, Menlo, Consolas, monospace'; ctx.fillText('ready on localhost:5173', 290, 612);
    ctx.fillStyle = '#E0E7FF'; ctx.fillRect(560, 552, 16, 28);
  }) };
}

// ---------------------------------------------------------------- Creators: photo + video + AI sparkle
export function media() {
  return { canvas: draw(1000, 700, (ctx) => {
    ctx.lineJoin = 'round';
    // photo card (tilted back)
    ctx.save(); ctx.translate(330, 300); ctx.rotate(-0.12);
    rr(ctx, -250, -190, 500, 380, 22); ctx.fillStyle = 'rgba(8, 47, 73, 0.6)'; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = '#67E8F9'; ctx.stroke();
    ctx.save(); rr(ctx, -226, -166, 452, 332, 14); ctx.clip();
    const sky = ctx.createLinearGradient(0, -166, 0, 166); sky.addColorStop(0, '#0E7490'); sky.addColorStop(1, '#22D3EE'); ctx.fillStyle = sky; ctx.fillRect(-226, -166, 452, 332);
    ctx.fillStyle = '#FDE68A'; ctx.beginPath(); ctx.arc(110, -80, 44, 0, TAU); ctx.fill();
    ctx.fillStyle = '#155E75'; ctx.beginPath(); ctx.moveTo(-226, 166); ctx.lineTo(-90, -20); ctx.lineTo(0, 80); ctx.lineTo(80, 10); ctx.lineTo(226, 166); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#A5F3FC'; ctx.beginPath(); ctx.moveTo(-90, -20); ctx.lineTo(-120, 22); ctx.lineTo(-60, 14); ctx.closePath(); ctx.fill();
    ctx.restore(); ctx.restore();
    // video card (front)
    ctx.save(); ctx.translate(650, 420); ctx.rotate(0.06);
    rr(ctx, -270, -170, 540, 340, 22); ctx.fillStyle = 'rgba(15, 23, 42, 0.92)'; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = '#22D3EE'; ctx.stroke();
    // film holes
    ctx.fillStyle = '#67E8F9';
    for (let i = 0; i < 9; i++) { rr(ctx, -240 + i * 58, -150, 30, 18, 4); ctx.fill(); rr(ctx, -240 + i * 58, 132, 30, 18, 4); ctx.fill(); }
    // play button
    ctx.beginPath(); ctx.arc(0, 0, 76, 0, TAU); ctx.fillStyle = 'rgba(34, 211, 238, 0.3)'; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = '#A5F3FC'; ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.moveTo(-24, -40); ctx.lineTo(46, 0); ctx.lineTo(-24, 40); ctx.closePath(); ctx.fill();
    // timeline
    rr(ctx, -220, 96, 440, 10, 5); ctx.fillStyle = 'rgba(165, 243, 252, 0.4)'; ctx.fill();
    rr(ctx, -220, 96, 260, 10, 5); ctx.fillStyle = '#22D3EE'; ctx.fill();
    ctx.restore();
    // AI sparkles
    sparkle(ctx, 880, 150, 56, '#FDE68A'); sparkle(ctx, 800, 80, 28, '#F0ABFC'); sparkle(ctx, 950, 260, 22, '#A5F3FC');
    sparkle(ctx, 90, 600, 34, '#F0ABFC');
  }) };
}

// ---------------------------------------------------------------- Your AI: a golden key
export function key() {
  return { canvas: draw(760, 320, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 760, 320); g.addColorStop(0, '#FDE68A'); g.addColorStop(0.5, '#FFB800'); g.addColorStop(1, '#F59E0B');
    ctx.fillStyle = g;
    // bow: a hexagon ring
    hexPath(ctx, 160, 160, 130); ctx.fill();
    ctx.globalCompositeOperation = 'destination-out'; hexPath(ctx, 160, 160, 62); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
    // shaft + teeth
    rr(ctx, 270, 132, 440, 56, 18); ctx.fill();
    rr(ctx, 560, 182, 44, 82, 8); ctx.fill(); rr(ctx, 636, 182, 44, 60, 8); ctx.fill(); rr(ctx, 488, 182, 36, 46, 8); ctx.fill();
    // highlights
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    line(ctx, 300, 146, 680, 146);
    hexPath(ctx, 160, 160, 112); ctx.lineWidth = 5; ctx.stroke();
  }) };
}

// ---------------------------------------------------------------- Local: laptop showing local folders
export function laptop() {
  return { canvas: draw(1000, 700, (ctx) => {
    // screen
    rr(ctx, 150, 40, 700, 470, 26); ctx.fillStyle = 'rgba(46, 16, 101, 0.7)'; ctx.fill(); ctx.lineWidth = 10; ctx.strokeStyle = '#A78BFA'; ctx.stroke();
    rr(ctx, 182, 72, 636, 406, 12); ctx.fillStyle = 'rgba(76, 29, 149, 0.55)'; ctx.fill();
    // folders grid
    const cols = ['#FBBF24', '#A855F7', '#22D3EE', '#F472B6', '#818CF8', '#34D399'];
    for (let i = 0; i < 6; i++) {
      const x = 222 + (i % 3) * 200, y = 108 + ((i / 3) | 0) * 180;
      ctx.fillStyle = cols[i];
      ctx.beginPath(); ctx.moveTo(x, y + 20); ctx.lineTo(x + 50, y + 20); ctx.lineTo(x + 64, y + 4); ctx.lineTo(x + 140, y + 4); ctx.lineTo(x + 140, y + 110); ctx.lineTo(x, y + 110); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)'; rr(ctx, x, y + 34, 140, 76, 8); ctx.fill();
      ctx.fillStyle = '#EDE9FE'; rr(ctx, x + 10, y + 126, 110, 12, 6); ctx.fill();
    }
    // base
    ctx.fillStyle = '#C4B5FD';
    ctx.beginPath(); ctx.moveTo(70, 530); ctx.lineTo(930, 530); ctx.lineTo(980, 600); ctx.quadraticCurveTo(980, 620, 960, 620); ctx.lineTo(40, 620); ctx.quadraticCurveTo(20, 620, 20, 600); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7C3AED'; rr(ctx, 420, 548, 160, 22, 11); ctx.fill();
    // a lock badge: your files stay with you
    ctx.save(); ctx.translate(880, 120);
    hexPath(ctx, 0, 0, 70); ctx.fillStyle = '#8B5CF6'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#EDE9FE'; ctx.stroke();
    ctx.lineWidth = 10; ctx.strokeStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(0, -10, 20, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; rr(ctx, -30, -10, 60, 44, 8); ctx.fill();
    ctx.fillStyle = '#8B5CF6'; ctx.beginPath(); ctx.arc(0, 10, 7, 0, TAU); ctx.fill();
    ctx.restore();
  }) };
}

// ---------------------------------------------------------------- Local: desktop monitor with app windows
export function monitor() {
  return { canvas: draw(1000, 760, (ctx) => {
    rr(ctx, 40, 30, 920, 560, 28); ctx.fillStyle = 'rgba(28, 25, 23, 0.75)'; ctx.fill(); ctx.lineWidth = 11; ctx.strokeStyle = '#FCD34D'; ctx.stroke();
    rr(ctx, 74, 64, 852, 492, 12); ctx.fillStyle = 'rgba(41, 37, 36, 0.8)'; ctx.fill();
    // app sidebar with module dots
    rr(ctx, 90, 80, 70, 460, 10); ctx.fillStyle = 'rgba(255, 184, 0, 0.25)'; ctx.fill();
    ['#00B4FF', '#6366F1', '#A855F7', '#FF5E4D', '#10B981', '#06B6D4', '#F59E0B'].forEach((c, i) => { hexPath(ctx, 125, 118 + i * 60, 20); ctx.fillStyle = c; ctx.fill(); });
    // windows
    windowFrame(ctx, 190, 96, 430, 290, '#FBBF24', 'rgba(68, 64, 60, 0.9)');
    for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#FDE68A' : '#FCD34D'; rr(ctx, 216, 176 + i * 38, 200 + (i * 53) % 150, 14, 7); ctx.fill(); }
    windowFrame(ctx, 520, 250, 380, 280, '#F59E0B', 'rgba(41, 37, 36, 0.95)');
    rr(ctx, 546, 326, 328, 130, 10); ctx.fillStyle = 'rgba(251, 191, 36, 0.35)'; ctx.fill();
    ctx.fillStyle = '#FDE68A'; ctx.beginPath(); ctx.moveTo(560, 446); ctx.lineTo(660, 360); ctx.lineTo(730, 420); ctx.lineTo(790, 380); ctx.lineTo(860, 446); ctx.closePath(); ctx.fill();
    rr(ctx, 546, 472, 140, 34, 17); ctx.fillStyle = '#FFB800'; ctx.fill();
    // stand
    ctx.fillStyle = '#FCD34D';
    ctx.beginPath(); ctx.moveTo(430, 590); ctx.lineTo(570, 590); ctx.lineTo(600, 690); ctx.lineTo(400, 690); ctx.closePath(); ctx.fill();
    rr(ctx, 300, 690, 400, 34, 17); ctx.fill();
  }) };
}

// ---------------------------------------------------------------- Local: the optional AI cloud (your choice)
export function cloud() {
  return { canvas: draw(440, 300, (ctx) => {
    ctx.beginPath();
    ctx.arc(140, 180, 80, Math.PI * 0.5, Math.PI * 1.5);
    ctx.arc(220, 110, 90, Math.PI, Math.PI * 1.85);
    ctx.arc(320, 170, 74, Math.PI * 1.4, Math.PI * 0.5);
    ctx.closePath();
    ctx.fillStyle = 'rgba(192, 132, 252, 0.3)'; ctx.fill();
    ctx.lineWidth = 9; ctx.strokeStyle = '#E9D5FF'; ctx.stroke();
    sparkle(ctx, 225, 170, 52, '#FDE68A');
  }) };
}
