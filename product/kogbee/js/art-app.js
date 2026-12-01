/**
 * Illustrations for the "How KogBee works" particle story.
 * Brand icons (queen + modules) are sampled from the real image files;
 * the rest is drawn here.
 */
import { draw } from './sampler.js';

const TAU = Math.PI * 2;
const DISPLAY = "'Space Grotesk Variable', 'Space Grotesk', 'Segoe UI', sans-serif";

export function prompt(text = 'Launch kit for my bakery') {
  const W = 1040, H = 200;
  const canvas = draw(W, H, (ctx) => {
    ctx.beginPath(); ctx.roundRect(8, 10, W - 16, H - 20, 90);
    ctx.fillStyle = 'rgba(125, 211, 252, 0.10)'; ctx.fill();
    ctx.strokeStyle = '#7DD3FC'; ctx.lineWidth = 7; ctx.stroke();
    // sparkle
    ctx.fillStyle = '#FFB800';
    ctx.beginPath();
    const cx = 92, cy = H / 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU - Math.PI / 2, r = i % 2 ? 12 : 34;
      i ? ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r) : ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.font = `700 60px ${DISPLAY}`;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 150, H / 2 + 2);
    const tw = ctx.measureText(text).width;
    ctx.fillStyle = '#FFB800';
    ctx.fillRect(160 + tw, H / 2 - 34, 8, 68);
  });
  return { canvas };
}

export function modelChip(label, color) {
  const W = 300, H = 300;
  const canvas = draw(W, H, (ctx) => {
    ctx.strokeStyle = color; ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) { // pins
      const p = 92 + i * 38;
      for (const [x1, y1, x2, y2] of [[p, 30, p, 58], [p, 242, p, 270], [30, p, 58, p], [242, p, 270, p]]) {
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      }
    }
    ctx.beginPath(); ctx.roundRect(58, 58, 184, 184, 30);
    ctx.fillStyle = color + '26'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${label.length > 5 ? 40 : 48}px ${DISPLAY}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, 150, 152);
  });
  return { canvas };
}

export function servers() {
  const W = 660, H = 580;
  const canvas = draw(W, H, (ctx) => {
    // cloud
    ctx.strokeStyle = '#A5B4FC'; ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(250, 110, 52, Math.PI * 0.95, Math.PI * 1.9);
    ctx.arc(340, 86, 66, Math.PI * 1.15, Math.PI * 1.95);
    ctx.arc(430, 118, 48, Math.PI * 1.35, Math.PI * 0.4);
    ctx.lineTo(220, 162);
    ctx.arc(214, 132, 32, Math.PI * 0.5, Math.PI * 1.4);
    ctx.stroke();
    // links
    ctx.strokeStyle = 'rgba(165, 180, 252, 0.6)'; ctx.lineWidth = 4; ctx.setLineDash([10, 10]);
    for (const x of [140, 330, 520]) { ctx.beginPath(); ctx.moveTo(x, 210); ctx.lineTo(330, 162); ctx.stroke(); }
    ctx.setLineDash([]);
    // racks
    const colors = ['#8B5CF6', '#06B6D4', '#8B5CF6'];
    [70, 260, 450].forEach((x, k) => {
      ctx.strokeStyle = colors[k]; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.roundRect(x, 210, 140, 360, 14);
      ctx.fillStyle = colors[k] + '1f'; ctx.fill(); ctx.stroke();
      for (let u = 0; u < 7; u++) {
        const y = 232 + u * 48;
        ctx.strokeStyle = colors[k]; ctx.lineWidth = 3;
        ctx.strokeRect(x + 16, y, 108, 32);
        ctx.fillStyle = u % 3 ? '#34D399' : '#22D3EE';
        ctx.beginPath(); ctx.arc(x + 34, y + 16, 6, 0, TAU); ctx.fill();
        ctx.fillStyle = '#C7D2FE'; ctx.fillRect(x + 56, y + 13, 52, 6);
      }
    });
  });
  return { canvas };
}

export function packets() {
  const canvas = draw(260, 180, (ctx) => {
    const cols = ['#22D3EE', '#FFB800', '#F8FAFC', '#A78BFA'];
    for (let i = 0; i < 26; i++) {
      const x = 20 + (i % 7) * 34 + (i % 2) * 8, y = 20 + Math.floor(i / 7) * 38;
      ctx.fillStyle = cols[i % 4];
      ctx.beginPath(); ctx.roundRect(x, y, 18, 18, 4); ctx.fill();
    }
  });
  return { canvas };
}

export function outputs() {
  const W = 1040, H = 400;
  const gold = '#FFB800', light = '#FFE7A1';
  const canvas = draw(W, H, (ctx) => {
    const card = (x) => {
      ctx.beginPath(); ctx.roundRect(x, 30, 300, 340, 22);
      ctx.fillStyle = 'rgba(255, 184, 0, 0.10)'; ctx.fill();
      ctx.strokeStyle = gold; ctx.lineWidth = 7; ctx.stroke();
    };
    // document
    card(20);
    ctx.fillStyle = light; ctx.fillRect(56, 76, 170, 18);
    ctx.fillStyle = 'rgba(255, 231, 161, 0.75)';
    for (let i = 0; i < 8; i++) ctx.fillRect(56, 122 + i * 26, i % 3 === 2 ? 150 : 226, 9);
    // slide with chart
    card(370);
    ctx.fillStyle = light; ctx.fillRect(404, 76, 150, 18);
    [[410, 90], [462, 150], [514, 120], [566, 200]].forEach(([x, h]) => {
      ctx.fillStyle = gold; ctx.fillRect(x, 330 - h, 36, h);
    });
    ctx.strokeStyle = light; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(400, 332); ctx.lineTo(640, 332); ctx.stroke();
    // image
    card(720);
    ctx.strokeStyle = light; ctx.lineWidth = 5; ctx.strokeRect(752, 70, 236, 250);
    ctx.fillStyle = light; ctx.beginPath(); ctx.arc(930, 120, 26, 0, TAU); ctx.fill();
    ctx.fillStyle = gold;
    ctx.beginPath(); ctx.moveTo(756, 316); ctx.lineTo(830, 190); ctx.lineTo(880, 260); ctx.lineTo(920, 220); ctx.lineTo(984, 316); ctx.fill();
  });
  return { canvas };
}

/** Fallback when an icon image can't be sampled: a neon hexagon with an initial. */
export function hexIcon(color, letter) {
  const canvas = draw(320, 320, (ctx) => {
    ctx.strokeStyle = color; ctx.lineWidth = 10;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 3;
      i ? ctx.lineTo(160 + Math.cos(a) * 140, 160 + Math.sin(a) * 140) : ctx.moveTo(160 + Math.cos(a) * 140, 160 + Math.sin(a) * 140);
    }
    ctx.closePath(); ctx.stroke();
    ctx.fillStyle = color; ctx.font = `700 120px ${DISPLAY}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(letter, 160, 168);
  });
  return { canvas };
}
