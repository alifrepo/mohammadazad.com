/*!
 * Home page "My Work" cards as live banners (styles: assets/dist/css/workCards.css)
 * Each [data-wk-live] banner gets: a canvas effect in the project's own language (data-wk-live names it), a tilt that
 * follows the pointer (and drifts on its own without one), and a beat that moves its parts on: the screen in front,
 * the status on the glass card, the numbers, the film stills. Everything runs only while the banner is on screen,
 * and holds still for reduced motion
 *
 * © 2026 Mohammad Azad
 */
(function () {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const motionOK = () => window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
  const mono = getComputedStyle(document.body).getPropertyValue('--bs-font-monospace') || 'monospace';

  // -------------------------
  // Canvas effects, one per project. Each gets the canvas size and, every frame, the time and the "lens": the
  // pointer, or a slow wandering path when there's no pointer (touch, or the mouse is elsewhere)
  // -------------------------
  const FX = {
    // Security Maturity Assessment: a honeycomb of controls; the lens shows their scores, now and then one is validated
    hex(ctx) {
      const LEVELS = ['255, 92, 92', '255, 122, 69', '255, 179, 71', '56, 189, 248', '47, 212, 196', '47, 227, 140'];
      const grid = document.createElement('canvas');
      let cells = [];
      let R = 10;
      const path = (c, x, y, r) => {
        c.beginPath();
        for (let k = 0; k < 6; k++) {
          const t = Math.PI / 6 + (k * Math.PI) / 3;
          c[k ? 'lineTo' : 'moveTo'](x + Math.cos(t) * r, y + Math.sin(t) * r);
        }
        c.closePath();
      };
      return {
        build(w, h, dpr) {
          R = Math.max(8, w * 0.011);
          const sx = Math.sqrt(3) * R + 2;
          const sy = 1.5 * R + 2;
          grid.width = Math.round(w * dpr);
          grid.height = Math.round(h * dpr);
          const g = grid.getContext('2d');
          g.setTransform(dpr, 0, 0, dpr, 0, 0);
          g.strokeStyle = 'rgba(255, 255, 255, 0.05)';
          cells = [];
          for (let r = 0; r * sy < h + R; r++) {
            for (let c = 0; c * sx < w + R; c++) {
              const x = c * sx + (r % 2 ? sx / 2 : 0);
              const y = r * sy;
              const roll = Math.random();
              cells.push({ x, y, s: roll < 0.08 ? 0 : roll < 0.16 ? 1 : roll < 0.32 ? 2 : roll < 0.62 ? 3 : roll < 0.86 ? 4 : 5, glow: 0, mark: 0 });
              path(g, x, y, R);
              g.stroke();
            }
          }
        },
        draw(now, lens, w, h) {
          if (grid.width && grid.height) ctx.drawImage(grid, 0, 0, w, h);
          const LR = w * 0.16;
          // now and then a control is validated somewhere
          if (Math.random() < 0.04) {
            const c = cells[Math.floor(Math.random() * cells.length)];
            c.mark = 1;
            c.s = 5;
          }
          cells.forEach((c) => {
            const d = Math.hypot(c.x - lens.x, c.y - lens.y);
            c.glow += ((d < LR ? 1 - d / LR : 0) - c.glow) * 0.12;
            c.mark = Math.max(0, c.mark - 0.012);
            const a = Math.max(c.glow, c.mark);
            if (a < 0.02) return;
            const rgb = LEVELS[c.s];
            path(ctx, c.x, c.y, R - 1);
            ctx.fillStyle = 'rgba(' + rgb + ',' + a * 0.45 + ')';
            ctx.fill();
            ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.15 + a * 0.7) + ')';
            ctx.stroke();
          });
        },
      };
    },

    // Assets Management: inventory boxes drift by at three depths; the lens reads their status colours
    boxes(ctx) {
      const COLORS = ['79, 142, 247', '47, 227, 140', '255, 107, 107', '246, 194, 62'];
      let boxes = [];
      return {
        build(w, h) {
          boxes = Array.from({ length: Math.round((w * h) / 5200) }, () => {
            const z = 0.3 + Math.random() * 0.7;
            return { x: Math.random() * w, y: Math.random() * h, z, s: 4 + z * 7, rot: Math.random() * 6, spin: (Math.random() - 0.5) * 0.01, c: COLORS[Math.floor(Math.random() * 4)], glow: 0 };
          });
        },
        draw(now, lens, w, h) {
          const LR = w * 0.17;
          boxes.forEach((b) => {
            b.x += 0.12 + b.z * 0.25;
            b.rot += b.spin;
            if (b.x > w + 12) b.x = -12;
            const d = Math.hypot(b.x - lens.x, b.y - lens.y);
            b.glow += ((d < LR ? 1 - d / LR : 0) - b.glow) * 0.12;
            const rgb = b.glow > 0.05 ? b.c : '255, 255, 255';
            ctx.save();
            ctx.translate(b.x, b.y);
            ctx.rotate(b.rot);
            ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.06 + b.z * 0.1 + b.glow * 0.7) + ')';
            ctx.lineWidth = 1;
            ctx.strokeRect(-b.s / 2, -b.s / 2, b.s, b.s);
            if (b.glow > 0.4) {
              ctx.fillStyle = 'rgba(' + rgb + ',' + b.glow * 0.25 + ')';
              ctx.fillRect(-b.s / 2, -b.s / 2, b.s, b.s);
            }
            ctx.restore();
          });
        },
      };
    },

    // Attendance: months of days as dots; the lens shows each day's status, and punches ripple out now and then
    days(ctx) {
      const STATUS = ['47, 227, 140', '255, 179, 71', '255, 92, 92', '124, 132, 255'];
      let days = [];
      const punches = [];
      let next = 0;
      return {
        build(w, h) {
          const gap = Math.max(14, w * 0.019);
          days = [];
          const mw = 7 * gap + gap * 1.2;
          const mh = 6 * gap + gap * 1.2;
          for (let my = 0; my * mh < h + mh; my++) {
            for (let mx = 0; mx * mw < w + mw; mx++) {
              const first = (mx + my * 3) % 7;
              for (let n = 0; n < 30; n++) {
                const cell = first + n;
                const wd = cell % 7;
                const roll = Math.random();
                days.push({ x: 10 + mx * mw + wd * gap, y: 10 + my * mh + Math.floor(cell / 7) * gap, rest: wd > 4, s: roll < 0.7 ? 0 : roll < 0.82 ? 1 : roll < 0.88 ? 2 : 3, glow: 0 });
              }
            }
          }
        },
        draw(now, lens, w, h) {
          if (now > next) {
            punches.push({ x: Math.random() * w, y: Math.random() * h, t0: now });
            next = now + 2600 + Math.random() * 1800;
          }
          const LR = w * 0.15;
          for (let i = punches.length - 1; i >= 0; i--) {
            const t = (now - punches[i].t0) / 1600;
            if (t >= 1) {
              punches.splice(i, 1);
              continue;
            }
            for (let k = 0; k < 3; k++) {
              const r = Math.max(0, t * w * 0.22 - k * 10);
              ctx.beginPath();
              ctx.arc(punches[i].x, punches[i].y, r, 0, Math.PI * 2);
              ctx.strokeStyle = 'rgba(' + (k ? '93, 107, 255' : '47, 227, 140') + ',' + (1 - t) * (0.5 - k * 0.12) + ')';
              ctx.stroke();
            }
          }
          days.forEach((d) => {
            if (d.rest) {
              ctx.beginPath();
              ctx.arc(d.x, d.y, 1.4, 0, Math.PI * 2);
              ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
              ctx.stroke();
              return;
            }
            let target = 0;
            const dl = Math.hypot(d.x - lens.x, d.y - lens.y);
            if (dl < LR) target = 1 - dl / LR;
            punches.forEach((p) => {
              const r0 = ((now - p.t0) / 1600) * w * 0.22;
              if (Math.abs(Math.hypot(d.x - p.x, d.y - p.y) - r0) < 8) {
                d.s = 0;
                target = 1;
              }
            });
            d.glow += (target - d.glow) * 0.14;
            ctx.beginPath();
            ctx.arc(d.x, d.y, 1.2 + d.glow * 2.2, 0, Math.PI * 2);
            ctx.fillStyle = d.glow > 0.03 ? 'rgba(' + STATUS[d.s] + ',' + (0.3 + d.glow * 0.7) + ')' : 'rgba(255, 255, 255, 0.1)';
            ctx.fill();
          });
        },
      };
    },

    // Mahavedh: rows of young crops swaying in the wind, with farmers among them. The lens links the farmers near it,
    // like a network; now and then a post spreads from one farmer and likes rise from the ones it reaches
    field(ctx) {
      let sprouts = [];
      let nodes = [];
      let gap = 16;
      const posts = [];
      const hearts = [];
      let next = 0;
      return {
        build(w, h) {
          gap = Math.max(14, w * 0.021);
          sprouts = [];
          nodes = [];
          for (let r = 0; r * gap < h + gap; r++) {
            for (let x = (r % 2) * gap * 0.4; x < w + gap; x += gap * 0.8) {
              const y = r * gap + Math.sin(x * 0.006 + r * 0.7) * gap * 0.3;
              if (Math.random() < 0.07) nodes.push({ x, y, glow: 0, hit: 0 });
              else sprouts.push({ x, y, s: gap * (0.22 + Math.random() * 0.12), glow: 0 });
            }
          }
        },
        draw(now, lens, w, h) {
          const LR = w * 0.16;
          // a post every few seconds, from a farmer somewhere in the field
          if (now > next && nodes.length) {
            const n = nodes[Math.floor(Math.random() * nodes.length)];
            posts.push({ x: n.x, y: n.y, t0: now });
            next = now + 2800 + Math.random() * 1800;
          }
          // the crops bend with a wind that rolls across the field
          sprouts.forEach((s) => {
            const d = Math.hypot(s.x - lens.x, s.y - lens.y);
            s.glow += ((d < LR ? 1 - d / LR : 0) - s.glow) * 0.12;
            const sway = Math.sin(now / 900 + s.x * 0.012 + s.y * 0.004) * 0.35 + (lens.real && d < LR ? (s.x < lens.x ? -0.4 : 0.4) * (1 - d / LR) : 0);
            const tx = s.x + Math.sin(sway) * s.s;
            const ty = s.y - Math.cos(sway) * s.s;
            ctx.strokeStyle = s.glow > 0.05 ? 'rgba(245, 197, 66,' + (0.15 + s.glow * 0.6) + ')' : 'rgba(61, 220, 90, 0.16)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(s.x, s.y);
            ctx.quadraticCurveTo(s.x, s.y - s.s * 0.5, tx, ty);
            ctx.moveTo(s.x + (tx - s.x) * 0.5, s.y - s.s * 0.45);
            ctx.lineTo(s.x + (tx - s.x) * 0.5 - s.s * 0.35, s.y - s.s * 0.7);
            ctx.stroke();
          });
          // posts spread out as rings; the farmers they reach light up and a like rises from them
          for (let i = posts.length - 1; i >= 0; i--) {
            const p = posts[i];
            const t = (now - p.t0) / 1800;
            if (t >= 1) {
              posts.splice(i, 1);
              continue;
            }
            const r0 = t * w * 0.3;
            ctx.beginPath();
            ctx.arc(p.x, p.y, r0, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(61, 220, 90,' + (1 - t) * 0.35 + ')';
            ctx.stroke();
            nodes.forEach((n) => {
              if (now - n.hit > 1500 && Math.abs(Math.hypot(n.x - p.x, n.y - p.y) - r0) < 8) {
                n.hit = now;
                n.glow = 1;
                hearts.push({ x: n.x, y: n.y - 6, t0: now });
              }
            });
          }
          // the network: lines from the lens to the farmers in reach, and between those farmers
          const near = [];
          nodes.forEach((n) => {
            const d = Math.hypot(n.x - lens.x, n.y - lens.y);
            const reach = d < LR * 1.2 ? 1 - d / (LR * 1.2) : 0;
            n.glow = Math.max(n.glow * 0.97, reach);
            if (reach > 0) {
              near.push(n);
              ctx.beginPath();
              ctx.moveTo(lens.x, lens.y);
              ctx.lineTo(n.x, n.y);
              ctx.strokeStyle = 'rgba(61, 220, 90,' + reach * 0.45 + ')';
              ctx.stroke();
            }
          });
          for (let a = 0; a < near.length; a++) {
            for (let b = a + 1; b < near.length; b++) {
              const d = Math.hypot(near[a].x - near[b].x, near[a].y - near[b].y);
              if (d > LR * 0.9) continue;
              ctx.beginPath();
              ctx.moveTo(near[a].x, near[a].y);
              ctx.lineTo(near[b].x, near[b].y);
              ctx.strokeStyle = 'rgba(245, 197, 66,' + (1 - d / (LR * 0.9)) * 0.25 + ')';
              ctx.stroke();
            }
          }
          nodes.forEach((n) => {
            ctx.beginPath();
            ctx.arc(n.x, n.y, 2.2 + n.glow * 1.6, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(61, 220, 90,' + (0.35 + n.glow * 0.65) + ')';
            ctx.fill();
            if (n.glow > 0.1) {
              ctx.beginPath();
              ctx.arc(n.x, n.y, 5 + n.glow * 3, 0, Math.PI * 2);
              ctx.strokeStyle = 'rgba(61, 220, 90,' + n.glow * 0.5 + ')';
              ctx.stroke();
            }
          });
          ctx.font = '10px ' + mono;
          ctx.textAlign = 'center';
          for (let i = hearts.length - 1; i >= 0; i--) {
            const k = (now - hearts[i].t0) / 1300;
            if (k >= 1) {
              hearts.splice(i, 1);
              continue;
            }
            ctx.fillStyle = 'rgba(255, 107, 129,' + (1 - k) + ')';
            ctx.fillText('♥', hearts[i].x, hearts[i].y - k * 22);
          }
          ctx.textAlign = 'start';
        },
      };
    },

    // Burj Al Arab: the sun glinting on the sea, more of it where the pointer is
    glints(ctx) {
      const glints = [];
      return {
        build() {
          glints.length = 0;
        },
        draw(now, lens, w, h) {
          // a few at a time on the water, a cluster where the pointer is
          const spawn = (x, y) => glints.push({ x, y, t0: now, life: 400 + Math.random() * 700, s: 1.5 + Math.random() * 3 });
          if (Math.random() < 0.35) spawn(Math.random() * w, h * (0.55 + Math.random() * 0.45));
          if (lens.real && Math.random() < 0.6) spawn(lens.x + (Math.random() - 0.5) * w * 0.12, lens.y + (Math.random() - 0.5) * h * 0.12);
          ctx.globalCompositeOperation = 'lighter';
          for (let i = glints.length - 1; i >= 0; i--) {
            const g = glints[i];
            const t = (now - g.t0) / g.life;
            if (t >= 1) {
              glints.splice(i, 1);
              continue;
            }
            const a = Math.sin(t * Math.PI) * 0.7;
            const s = g.s * (0.6 + Math.sin(t * Math.PI) * 0.6);
            ctx.strokeStyle = 'rgba(255, 250, 230,' + a + ')';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(g.x - s, g.y);
            ctx.lineTo(g.x + s, g.y);
            ctx.moveTo(g.x, g.y - s * 0.6);
            ctx.lineTo(g.x, g.y + s * 0.6);
            ctx.stroke();
          }
          ctx.globalCompositeOperation = 'source-over';
        },
      };
    },

    // Ocean Run: bubbles rise and wobble; the pointer breathes out more
    bubbles(ctx) {
      const bubbles = [];
      return {
        build(w, h) {
          bubbles.length = 0;
          for (let i = 0; i < 26; i++) bubbles.push({ x: Math.random() * w, y: Math.random() * h, r: 1.5 + Math.random() * 4, v: 0.3 + Math.random() * 0.7, ph: Math.random() * 6 });
        },
        draw(now, lens, w, h) {
          if (lens.real && Math.random() < 0.5) bubbles.push({ x: lens.x, y: lens.y, r: 1.5 + Math.random() * 3.5, v: 0.6 + Math.random() * 0.8, ph: Math.random() * 6, temp: true });
          for (let i = bubbles.length - 1; i >= 0; i--) {
            const b = bubbles[i];
            b.y -= b.v;
            const x = b.x + Math.sin(now / 600 + b.ph) * 3;
            if (b.y < -10) {
              if (b.temp) {
                bubbles.splice(i, 1);
                continue;
              }
              b.y = h + 10;
              b.x = Math.random() * w;
            }
            ctx.beginPath();
            ctx.arc(x, b.y, b.r, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(210, 255, 250, 0.55)';
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.28, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
            ctx.fill();
          }
          if (bubbles.length > 160) bubbles.splice(26, bubbles.length - 160);
        },
      };
    },

    // Burj Al Arab: the page's blowing sand. Grains stream across the film on the wind, gust and swirl round the
    // pointer, and the sun still glints on the sea under them
    sand(ctx) {
      const glints = FX.glints(ctx);
      const TONES = ['243, 223, 181', '255, 179, 71', '255, 246, 230'];
      let grains = [];
      const make = (w, h, anywhere) => {
        const z = 0.3 + Math.random() * 0.7;
        return { x: anywhere ? Math.random() * w : w + Math.random() * 40, y: Math.random() * h, z, vx: -(0.4 + z * 1.6), ph: Math.random() * 6.28, s: 0.6 + z * 1.4, c: TONES[Math.floor(Math.random() * 3)], dx: 0, dy: 0 };
      };
      return {
        build(w, h) {
          glints.build(w, h);
          grains = Array.from({ length: Math.round((w * h) / 900) }, () => make(w, h, true));
        },
        draw(now, lens, w, h) {
          glints.draw(now, lens, w, h);
          const LR = w * 0.14;
          const gust = 1 + Math.max(0, Math.sin(now / 2300)) * 1.4; // the wind rises and falls
          ctx.globalCompositeOperation = 'lighter';
          grains.forEach((g, i) => {
            g.x += g.vx * gust;
            g.y += Math.sin(now / 900 + g.ph) * 0.25 * g.z;
            // grains near the pointer are blown out and round it
            const ddx = g.x - lens.x;
            const ddy = g.y - lens.y;
            const d = Math.hypot(ddx, ddy) + 0.001;
            if (d < LR) {
              const f = (1 - d / LR) * 3.2;
              g.dx += (ddx / d) * f * 0.5 - (ddy / d) * f;
              g.dy += (ddy / d) * f * 0.5 + (ddx / d) * f;
            }
            g.dx *= 0.9;
            g.dy *= 0.9;
            if (g.x < -10 || g.y < -20 || g.y > h + 20) grains[i] = make(w, h, false);
            const x = g.x + g.dx;
            const y = g.y + g.dy;
            ctx.fillStyle = 'rgba(' + g.c + ',' + (0.18 + g.z * 0.5) + ')';
            ctx.fillRect(x, y, g.s * (1 + gust * 0.6), g.s * 0.7);
          });
          ctx.globalCompositeOperation = 'source-over';
        },
      };
    },

    // Burj Al Arab: the page's hero, in sand. Thousands of grains hold the hotel's sail (the fabric, its floor
    // lines, the two arches, the mast and spire, the helipad, the island) as it turns slowly; they gather out of a
    // drift when the card first shows, and the pointer blows through them like wind
    sail(ctx) {
      let grains = [];
      let t0 = 0;
      let seed = 1999;
      const R = () => {
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      const jit = (s) => (R() - 0.5) * s;
      const TAU = Math.PI * 2;
      const BACK = -0.32;
      const bez = (t, a, b, c) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c;
      const lead = (t) => [bez(t, 0.34, 0.37, BACK), bez(t, -1.0, 0.33, 0.465)];
      const arch = (t) => [bez(t, 0.5, 0.58, BACK), bez(t, -1.02, 0.52, 0.965)];
      const billow = (s, t) => Math.sin(Math.PI * s) * 0.15 * (1 - 0.6 * t);
      // the same recipe as the page's sail (burjAlArab.js), point for point
      const sailPoint = () => {
        const r = R();
        if (r < 0.38) {
          const t = R();
          const s = R();
          const [fx, fy] = lead(t);
          return [BACK + (fx - BACK) * s + jit(0.01), fy + jit(0.01), billow(s, t) + jit(0.015), 0.5];
        }
        if (r < 0.5) {
          const t = 0.03 + (Math.floor(R() * 15) / 15) * 0.94;
          const s = R();
          const [fx, fy] = lead(t);
          return [BACK + (fx - BACK) * s, fy, billow(s, t) + 0.01, 0.95];
        }
        if (r < 0.64) {
          const t = R();
          const [ax, ay] = arch(t);
          const side = R() < 0.5 ? -1 : 1;
          return [ax + jit(0.02), ay + jit(0.02), side * (0.22 * (1 - t) + 0.025) + jit(0.012), 1.05];
        }
        if (r < 0.74) {
          const spire = R() < 0.3;
          const y = spire ? 0.965 + R() * 0.415 : -1.0 + R() * 1.965;
          return [BACK + jit(spire ? 0.012 : 0.05), y, jit(spire ? 0.012 : 0.07), spire ? 1.2 : 0.85];
        }
        if (r < 0.8) {
          if (R() < 0.7) {
            const a = R() * TAU;
            const rr = Math.sqrt(R()) * 0.15;
            return [-0.6 + Math.cos(a) * rr, 0.6 + jit(0.008), Math.sin(a) * rr, rr > 0.12 ? 1.2 : 0.7];
          }
          return [BACK - R() * 0.3, 0.48 + jit(0.03), jit(0.1), 0.9];
        }
        if (r < 0.92) {
          const a = R() * TAU;
          const rim = R() < 0.45;
          const rr = rim ? 1 : Math.sqrt(R());
          return [0.02 + Math.cos(a) * 0.85 * rr, -1.03 + jit(0.02), Math.sin(a) * 0.5 * rr, rim ? 1.0 : 0.42];
        }
        const a = R() * TAU;
        const rr = 1.0 + Math.pow(R(), 0.6) * 1.3;
        return [0.02 + Math.cos(a) * rr * 1.15, -1.08, Math.sin(a) * rr * 0.65, 0.22];
      };
      const SAND = ['243, 223, 181', '255, 179, 71', '255, 246, 230'];
      return {
        build(w, h) {
          seed = 1999;
          const n = Math.round(Math.min(7000, (w * h) / 60));
          grains = Array.from({ length: n }, () => {
            const [x, y, z, tone] = sailPoint();
            return { x, y: y - 0.17, z, tone, ph: R() * TAU, k: R(), c: SAND[Math.floor(R() * 3)], dx: 0, dy: 0 };
          });
        },
        draw(now, lens, w, h) {
          // the intro: the drift settles into the sail over the first couple of seconds on screen
          if (!t0) t0 = now;
          const k0 = Math.min(1, (now - t0) / 2600);
          const chaos = Math.pow(1 - k0, 3);
          const t = now / 1000;
          const S = h * 0.34; // world unit in px
          const cx = w * 0.64;
          const cy = h * 0.52;
          const turn = Math.sin(t * 0.22) * 0.35 + ((lens.real ? lens.x / w : 0.5) - 0.5) * 0.5;
          const cs = Math.cos(turn);
          const sn = Math.sin(turn);
          const LR = w * 0.11;
          ctx.globalCompositeOperation = 'lighter';
          grains.forEach((g) => {
            // turn about the mast, then a gentle perspective
            let x = g.x * cs + g.z * sn;
            const z = -g.x * sn + g.z * cs;
            let y = g.y;
            const loose = 0.003 + chaos * (0.35 + 2.2 * g.k);
            x += Math.sin(t * 0.7 + g.ph) * loose;
            y += Math.cos(t * 0.6 + g.ph * 1.3) * loose;
            const persp = 4 / (4 - z);
            let px = cx + x * S * persp;
            let py = cy - y * S * persp;
            // wind: grains near the pointer are pushed out and swirled round it
            const ddx = px - lens.x;
            const ddy = py - lens.y;
            const d = Math.hypot(ddx, ddy) + 0.001;
            if (lens.real && d < LR) {
              const f = (1 - d / LR) * 14;
              g.dx += ((ddx / d) * f * 0.6 - (ddy / d) * f * 0.5 - g.dx) * 0.2;
              g.dy += ((ddy / d) * f * 0.6 + (ddx / d) * f * 0.5 - g.dy) * 0.2;
            } else {
              g.dx *= 0.92;
              g.dy *= 0.92;
            }
            px += g.dx;
            py += g.dy;
            const a = Math.min(1, 0.12 + g.tone * 0.5) * (0.55 + persp * 0.35);
            const s = (0.8 + g.k * 0.8) * persp;
            ctx.fillStyle = 'rgba(' + (g.tone > 1 ? SAND[2] : g.c) + ',' + a.toFixed(3) + ')';
            ctx.fillRect(px, py, s, s);
          });
          ctx.globalCompositeOperation = 'source-over';
        },
      };
    },

    // Ocean Run: the page's fish school. A bait ball turns over the film and bolts from the pointer (you are the
    // shark), while bubbles rise round it
    school(ctx) {
      const bubbles = FX.bubbles(ctx);
      let fish = [];
      return {
        build(w, h) {
          bubbles.build(w, h);
          fish = Array.from({ length: Math.max(60, Math.round(w / 7)) }, () => ({
            x: Math.random() * w,
            y: Math.random() * h,
            vx: (Math.random() - 0.5) * 2,
            vy: (Math.random() - 0.5) * 2,
            r: 0.25 + Math.random() * 0.25, // its own orbit around the ball
            ph: Math.random() * 6.28,
            s: 3 + Math.random() * 3,
            gold: Math.random() < 0.18,
          }));
        },
        draw(now, lens, w, h) {
          bubbles.draw(now, lens, w, h);
          // the ball wanders slowly over the right half of the card
          const cx = w * (0.64 + Math.sin(now / 5200) * 0.08);
          const cy = h * (0.48 + Math.sin(now / 4100 + 1) * 0.1);
          const FLEE = w * 0.16;
          fish.forEach((f) => {
            const a = now / 1600 + f.ph;
            const tx = cx + Math.cos(a) * w * f.r * 0.34;
            const ty = cy + Math.sin(a) * h * f.r * 0.62;
            f.vx += (tx - f.x) * 0.0016;
            f.vy += (ty - f.y) * 0.0016;
            const dx = f.x - lens.x;
            const dy = f.y - lens.y;
            const d = Math.hypot(dx, dy) + 0.001;
            if (d < FLEE) {
              const k = (1 - d / FLEE) * 0.9;
              f.vx += (dx / d) * k;
              f.vy += (dy / d) * k;
            }
            const sp = Math.hypot(f.vx, f.vy);
            const max = d < FLEE ? 5 : 2.2;
            if (sp > max) {
              f.vx *= max / sp;
              f.vy *= max / sp;
            }
            f.x += f.vx;
            f.y += f.vy;
            // a fish: body, forked tail, pointing the way it swims; the tail beats
            const ang = Math.atan2(f.vy, f.vx);
            const beat = Math.sin(now / 90 + f.ph) * 0.35;
            ctx.save();
            ctx.translate(f.x, f.y);
            ctx.rotate(ang);
            ctx.fillStyle = f.gold ? 'rgba(255, 214, 92, 0.85)' : 'rgba(150, 240, 228, 0.7)';
            ctx.beginPath();
            ctx.ellipse(0, 0, f.s, f.s * 0.38, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(-f.s * 0.8, 0);
            ctx.lineTo(-f.s * 1.6, -f.s * (0.45 + beat));
            ctx.lineTo(-f.s * 1.6, f.s * (0.45 - beat));
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          });
        },
      };
    },

    // Vault Zero: the page's encrypted bits. They hold the Vault Zero shield round the phones and flip like data
    // being re-encrypted; the pointer scans through them, and now and then an encryption pulse scrambles them
    bits(ctx) {
      let bits = [];
      let pulse = { x: 0, y: 0, t0: -1e9 };
      let next = 0;
      // the logo's outline (right half, top to bottom), 1 unit = 100 logo px
      const cubic = (t, a, b, c, d) => {
        const u = 1 - t;
        return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
      };
      const half = (t) => {
        if (t < 0.5) {
          const k = t * 2;
          return [cubic(k, 0, 0.576, 0.96, 0.96), cubic(k, -1.248, -1.12, -0.864, -0.192)];
        }
        const k = (t - 0.5) * 2;
        return [cubic(k, 0.96, 0.96, 0.416, 0), cubic(k, -0.192, 0.576, 1.024, 1.248)];
      };
      return {
        build(w, h) {
          const S = h * 0.36; // shield half-height ≈ 0.45 h
          const cx = w * 0.735;
          const cy = h * 0.5;
          bits = [];
          const add = (x, y, tone) => bits.push({ hx: x, hy: y, x, y, tone, ph: Math.random() * 6.28, rate: 2 + Math.random() * 3, glow: 0 });
          const RIM = Math.round(w * 0.9);
          for (let i = 0; i < RIM; i++) {
            const [x, y] = half(Math.random());
            const side = Math.random() < 0.5 ? -1 : 1;
            const k = i % 3 === 0 ? 0.82 : 1 - Math.random() * 0.05;
            add(cx + x * side * k * S * 1.05, cy + y * k * S, k < 0.9 ? 0.5 : 0.9);
          }
          // loose bits drifting through the card
          for (let i = 0; i < Math.round((w * h) / 2600); i++) add(Math.random() * w, Math.random() * h, 0.2);
        },
        draw(now, lens, w, h) {
          if (now > next) {
            pulse = { x: w * (0.55 + Math.random() * 0.35), y: h * (0.25 + Math.random() * 0.5), t0: now };
            next = now + 4200 + Math.random() * 2000;
          }
          const pr = (now - pulse.t0) / 1400; // pulse progress
          const PR = pr * w * 0.55;
          const LR = w * 0.12;
          bits.forEach((b) => {
            let x = b.hx + Math.sin(now / 1300 + b.ph) * (b.tone < 0.3 ? 6 : 0.8);
            let y = b.hy + Math.cos(now / 1500 + b.ph) * (b.tone < 0.3 ? 4 : 0.8);
            const dx = x - lens.x;
            const dy = y - lens.y;
            const d = Math.hypot(dx, dy) + 0.001;
            const scan = d < LR ? 1 - d / LR : 0;
            x += (dx / d) * scan * 8;
            y += (dy / d) * scan * 8;
            let band = 0;
            if (pr >= 0 && pr < 1) {
              const pd = Math.hypot(x - pulse.x, y - pulse.y);
              band = Math.exp(-Math.pow((pd - PR) / 14, 2)) * (1 - pr);
              x += (Math.random() - 0.5) * band * 10;
              y += (Math.random() - 0.5) * band * 10;
            }
            const flip = Math.sin(now / 1000 * b.rate + b.ph) > 0.985 ? 1 : 0;
            b.glow += (scan - b.glow) * 0.15;
            const a = Math.min(1, b.tone * 0.55 + b.glow * 0.8 + band + flip * 0.6);
            const s = 1.6 + b.tone * 1.2 + b.glow * 1.2;
            ctx.fillStyle = flip || band > 0.3 ? 'rgba(160, 230, 255,' + a + ')' : b.glow > 0.3 ? 'rgba(217, 255, 240,' + a + ')' : 'rgba(0, 210, 141,' + a + ')';
            ctx.fillRect(x - s / 2, y - s / 2, s, s);
          });
        },
      };
    },

    // Alfuix: the page's shard field. Alfuix's own primitives drift at three depths; the pointer cuts the shards
    // it crosses, and a laser sweeps across now and then
    shards(ctx) {
      const BLUE = '16, 157, 244';
      const VOLT = '255, 247, 7';
      const SHAPES = [
        [[1, 0], [0.5, 0.866], [-0.5, 0.866], [-1, 0], [-0.5, -0.866], [0.5, -0.866]],
        [[0, -1], [0.866, 0.5], [-0.866, 0.5]],
        [[0, -1], [0.62, 0], [0, 1], [-0.62, 0]],
        [[-1, 0.55], [1, 0.55], [0.55, -0.55], [-0.55, -0.55]],
        [[-1, -0.38], [-0.82, -0.6], [-0.36, -0.6], [-0.26, -0.44], [0.26, -0.44], [0.36, -0.6], [0.82, -0.6], [1, -0.38], [1, 0.6], [-0.82, 0.6], [-1, 0.42]],
      ];
      let shards = [];
      let sweep = -1;
      let nextSweep = 0;
      const make = (w, h, anywhere) => {
        const z = 0.35 + Math.random() * 0.65;
        return { x: anywhere ? Math.random() * w : -20, y: Math.random() * h, z, size: (5 + Math.random() * 10) * z + 3, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.008, vx: (0.15 + Math.random() * 0.4) * z, shape: SHAPES[Math.floor(Math.random() * SHAPES.length)], volt: Math.random() < 0.08, filled: Math.random() < 0.15, cut: 0, ang: 0 };
      };
      const outline = (s, off) => {
        ctx.beginPath();
        s.shape.forEach(([px, py], k) => ctx[k ? 'lineTo' : 'moveTo'](px * s.size + off, py * s.size));
        ctx.closePath();
      };
      return {
        build(w, h) {
          shards = Array.from({ length: Math.max(18, Math.round((w * h) / 9000)) }, () => make(w, h, true));
        },
        draw(now, lens, w, h) {
          if (now > nextSweep && sweep < 0) sweep = 0;
          if (sweep >= 0) {
            sweep += 0.012;
            if (sweep > 1.1) {
              sweep = -1;
              nextSweep = now + 3500 + Math.random() * 3000;
            }
          }
          const sx = sweep * (w + 80) - 40;
          const LR = w * 0.09;
          shards.forEach((s, i) => {
            s.x += s.vx;
            s.rot += s.vr;
            if (s.x > w + 30) shards[i] = make(w, h, false);
            // cut where the pointer or the laser passes
            if (Math.hypot(s.x - lens.x, s.y - lens.y) < LR && s.cut < 0.2) {
              s.cut = 1;
              s.ang = Math.random() * 3.14;
            }
            if (sweep >= 0 && Math.abs(s.x - sx) < 6 && s.cut < 0.2) {
              s.cut = 1;
              s.ang = Math.PI / 2;
            }
            s.cut = Math.max(0, s.cut - 0.012);
            const rgb = s.volt ? VOLT : BLUE;
            const a = 0.12 + s.z * 0.35 + s.cut * 0.5;
            ctx.save();
            ctx.translate(s.x, s.y);
            ctx.rotate(s.rot);
            ctx.strokeStyle = 'rgba(' + rgb + ',' + a + ')';
            ctx.fillStyle = 'rgba(' + rgb + ',' + a * 0.3 + ')';
            ctx.lineWidth = 1;
            if (s.cut > 0) {
              // drawn twice, clipped to either side of the cut, the halves parting
              const gap = Math.sin(s.cut * Math.PI) * s.size * 0.5;
              [-1, 1].forEach((side) => {
                ctx.save();
                ctx.rotate(s.ang - s.rot);
                ctx.beginPath();
                ctx.rect(side < 0 ? -50 : 0, -50, 50, 100);
                ctx.clip();
                ctx.translate(side * gap, 0);
                ctx.rotate(s.rot - s.ang);
                outline(s, 0);
                if (s.filled) ctx.fill();
                ctx.stroke();
                ctx.restore();
              });
            } else {
              outline(s, 0);
              if (s.filled) ctx.fill();
              ctx.stroke();
            }
            ctx.restore();
          });
          if (sweep >= 0) {
            const g = ctx.createLinearGradient(sx - 30, 0, sx + 2, 0);
            g.addColorStop(0, 'rgba(' + VOLT + ', 0)');
            g.addColorStop(1, 'rgba(' + VOLT + ', 0.35)');
            ctx.fillStyle = g;
            ctx.fillRect(sx - 30, 0, 32, h);
            ctx.fillStyle = 'rgba(' + VOLT + ', 0.8)';
            ctx.fillRect(sx, 0, 1, h);
          }
        },
      };
    },

    // Alif: the page's eight-point star. A lattice of star tiles shows through a lens round the pointer, a large
    // star turns behind the phones, and small gold stars rise like lanterns
    stars(ctx) {
      const TEAL = '20, 184, 166';
      const GOLD = '212, 184, 114';
      const lattice = document.createElement('canvas');
      let cells = [];
      let rising = [];
      let R = 18;
      const star = (c, x, y, r, rot) => {
        c.beginPath();
        for (let k = 0; k < 16; k++) {
          const a = rot + (k * Math.PI) / 8;
          const rr = k % 2 ? r * 0.72 : r;
          c[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr);
        }
        c.closePath();
      };
      return {
        build(w, h, dpr) {
          R = Math.max(14, w * 0.024);
          lattice.width = Math.round(w * dpr);
          lattice.height = Math.round(h * dpr);
          const g = lattice.getContext('2d');
          g.setTransform(dpr, 0, 0, dpr, 0, 0);
          g.strokeStyle = 'rgba(255, 255, 255, 0.045)';
          cells = [];
          const step = R * 2.05;
          for (let y = 0; y < h + step; y += step) {
            for (let x = 0; x < w + step; x += step) {
              cells.push({ x, y, glow: 0 });
              star(g, x, y, R, Math.PI / 8);
              g.stroke();
            }
          }
          rising = Array.from({ length: 22 }, () => ({ x: Math.random() * w, y: Math.random() * h, v: 0.15 + Math.random() * 0.35, s: 1.5 + Math.random() * 2.5, ph: Math.random() * 6.28 }));
        },
        draw(now, lens, w, h) {
          if (lattice.width && lattice.height) ctx.drawImage(lattice, 0, 0, w, h);
          // the big star behind the phones, turning slowly, drawn twice like the page's ring and inner star
          const cx = w * 0.735;
          const cy = h * 0.5;
          ctx.lineWidth = 1;
          ctx.strokeStyle = 'rgba(' + TEAL + ', 0.35)';
          star(ctx, cx, cy, h * 0.46, now / 9000);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(' + GOLD + ', 0.28)';
          star(ctx, cx, cy, h * 0.3, -now / 7000 + Math.PI / 8);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx, cy, h * 0.49, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(' + TEAL + ', 0.15)';
          ctx.stroke();
          // the lens lights up the lattice
          const LR = w * 0.15;
          cells.forEach((c) => {
            const d = Math.hypot(c.x - lens.x, c.y - lens.y);
            c.glow += ((d < LR ? 1 - d / LR : 0) - c.glow) * 0.12;
            if (c.glow < 0.03) return;
            star(ctx, c.x, c.y, R - 1, Math.PI / 8);
            ctx.strokeStyle = 'rgba(' + TEAL + ',' + c.glow * 0.8 + ')';
            ctx.stroke();
            ctx.fillStyle = 'rgba(' + TEAL + ',' + c.glow * 0.12 + ')';
            ctx.fill();
          });
          // gold stars rise and twinkle
          rising.forEach((r) => {
            r.y -= r.v;
            if (r.y < -10) {
              r.y = h + 10;
              r.x = Math.random() * w;
            }
            const a = 0.35 + Math.sin(now / 500 + r.ph) * 0.3;
            star(ctx, r.x + Math.sin(now / 1200 + r.ph) * 4, r.y, r.s * 1.6, now / 2000 + r.ph);
            ctx.fillStyle = 'rgba(' + GOLD + ',' + a + ')';
            ctx.fill();
          });
        },
      };
    },

    // Mizan: the page's currency dust. Glyphs from the currencies its users hold drift upwards at three depths,
    // sway, and step aside where the pointer passes
    // KogBee: a honeycomb that lights up gold under the lens, pollen drifting up, and worker bees circling the lens
    hive(ctx) {
      const grid = document.createElement('canvas');
      let cells = [];
      let pollen = [];
      let R = 12;
      const bees = Array.from({ length: 4 }, (_, i) => ({ a: (i / 4) * Math.PI * 2, r: 0.6 + Math.random() * 0.5, sp: 0.6 + Math.random() * 0.5, x: 0, y: 0 }));
      const hexPath = (c, x, y, r) => {
        c.beginPath();
        for (let k = 0; k < 6; k++) {
          const t = Math.PI / 6 + (k * Math.PI) / 3;
          c[k ? 'lineTo' : 'moveTo'](x + Math.cos(t) * r, y + Math.sin(t) * r);
        }
        c.closePath();
      };
      const mote = (w, h, anywhere) => ({ x: Math.random() * w, y: anywhere ? Math.random() * h : h + 6, vy: 0.15 + Math.random() * 0.35, r: 0.6 + Math.random() * 1.4, ph: Math.random() * 6.28, a: 0.25 + Math.random() * 0.5 });
      const bee = (x, y, ang, now) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang);
        const flap = 0.55 + Math.abs(Math.sin(now / 28)) * 0.45;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.beginPath(); ctx.ellipse(-1, -3.2 * flap, 3.2, 2 * flap, -0.4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(-1, 3.2 * flap, 3.2, 2 * flap, 0.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffb800';
        ctx.beginPath(); ctx.ellipse(0, 0, 4.6, 2.8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#2a1b07';
        ctx.fillRect(-1.6, -2.6, 1.2, 5.2);
        ctx.fillRect(1, -2.4, 1.1, 4.8);
        ctx.restore();
      };
      return {
        build(w, h, dpr) {
          R = Math.max(10, w * 0.014);
          const sx = Math.sqrt(3) * R + 2;
          const sy = 1.5 * R + 2;
          grid.width = Math.round(w * dpr);
          grid.height = Math.round(h * dpr);
          const g = grid.getContext('2d');
          g.setTransform(dpr, 0, 0, dpr, 0, 0);
          g.strokeStyle = 'rgba(255, 184, 0, 0.07)';
          cells = [];
          for (let r = 0; r * sy < h + R; r++) {
            for (let c = 0; c * sx < w + R; c++) {
              const x = c * sx + (r % 2 ? sx / 2 : 0);
              const y = r * sy;
              cells.push({ x, y, glow: 0 });
              hexPath(g, x, y, R);
              g.stroke();
            }
          }
          pollen = Array.from({ length: Math.max(24, Math.round((w * h) / 9000)) }, () => mote(w, h, true));
        },
        draw(now, lens, w, h) {
          if (grid.width && grid.height) ctx.drawImage(grid, 0, 0, w, h);
          // cells under the lens fill with honey, and fade slowly behind it
          const LR = Math.max(90, w * 0.14);
          cells.forEach((c) => {
            const d = Math.hypot(c.x - lens.x, c.y - lens.y);
            const target = d < LR ? 1 - d / LR : 0;
            c.glow += (target - c.glow) * (target > c.glow ? 0.18 : 0.03);
            if (c.glow < 0.02) return;
            hexPath(ctx, c.x, c.y, R - 1.5);
            ctx.fillStyle = 'rgba(255, 184, 0,' + (c.glow * 0.16).toFixed(3) + ')';
            ctx.fill();
            ctx.strokeStyle = 'rgba(255, 214, 102,' + (c.glow * 0.45).toFixed(3) + ')';
            ctx.lineWidth = 1;
            ctx.stroke();
          });
          // pollen drifting up
          pollen.forEach((p, i) => {
            p.y -= p.vy;
            if (p.y < -6) pollen[i] = mote(w, h, false);
            const x = p.x + Math.sin(now / 1400 + p.ph) * 6;
            ctx.fillStyle = 'rgba(255, 214, 102,' + p.a.toFixed(2) + ')';
            ctx.beginPath(); ctx.arc(x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
          });
          // worker bees circle the lens (they ease after it, so they trail when it moves)
          bees.forEach((b, i) => {
            const t = now / 1000 * b.sp + b.a;
            const rad = LR * 0.55 * b.r;
            const tx = lens.x + Math.cos(t) * rad;
            const ty = lens.y + Math.sin(t * 1.3) * rad * 0.6;
            const px = b.x, py = b.y;
            b.x += (tx - b.x) * 0.08;
            b.y += (ty - b.y) * 0.08;
            bee(b.x, b.y, Math.atan2(b.y - py, b.x - px), now + i * 40);
          });
        },
      };
    },
    dust(ctx) {
      const GLYPHS = ['$', '€', '£', '¥', '₹', '৳', '﷼', '₨', '%', '+'];
      const COLORS = ['192, 132, 252', '192, 132, 252', '212, 184, 114', '232, 121, 249'];
      let parts = [];
      const make = (w, h, anywhere) => {
        const z = 0.25 + Math.random() * 0.75;
        return { x: Math.random() * w, y: anywhere ? Math.random() * h : h + 20, z, glyph: Math.random() < 0.2 ? null : GLYPHS[Math.floor(Math.random() * GLYPHS.length)], size: 7 + z * 11, vy: 0.12 + z * 0.4, sway: 3 + Math.random() * 8, ph: Math.random() * 6.28, rot: (Math.random() - 0.5) * 0.6, c: COLORS[Math.floor(Math.random() * 4)], dx: 0, dy: 0 };
      };
      return {
        build(w, h) {
          parts = Array.from({ length: Math.max(30, Math.round((w * h) / 7000)) }, () => make(w, h, true));
        },
        draw(now, lens, w, h) {
          const LR = w * 0.12;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          parts.forEach((p, i) => {
            p.y -= p.vy;
            if (p.y < -20) parts[i] = make(w, h, false);
            const x0 = p.x + Math.sin(now / 1000 * 0.6 + p.ph) * p.sway;
            const dx = x0 - lens.x;
            const dy = p.y - lens.y;
            const d = Math.hypot(dx, dy) + 0.001;
            const push = d < LR ? (1 - d / LR) * 18 * p.z : 0;
            p.dx += ((dx / d) * push - p.dx) * 0.1;
            p.dy += ((dy / d) * push - p.dy) * 0.1;
            const a = 0.12 + p.z * 0.45;
            ctx.save();
            ctx.translate(x0 + p.dx, p.y + p.dy);
            ctx.rotate(p.rot);
            if (p.glyph) {
              ctx.font = '600 ' + p.size.toFixed(1) + 'px ' + mono;
              ctx.fillStyle = 'rgba(' + p.c + ',' + a + ')';
              ctx.fillText(p.glyph, 0, 0);
            } else {
              // a coin
              ctx.beginPath();
              ctx.ellipse(0, 0, p.size * 0.42, p.size * 0.42 * (0.5 + Math.abs(Math.sin(now / 900 + p.ph)) * 0.5), 0, 0, Math.PI * 2);
              ctx.strokeStyle = 'rgba(212, 184, 114,' + a + ')';
              ctx.lineWidth = 1.2;
              ctx.stroke();
            }
            ctx.restore();
          });
        },
      };
    },
  };

  // -------------------------
  // The beat: what moves on, every few seconds
  // -------------------------

  // screens taking turns in the front frame or phone: the next one wipes in, the address bar follows
  function cycleScreens(box) {
    const imgs = $$('img', box);
    if (imgs.length < 2) return () => {};
    let i = imgs.findIndex((im) => im.classList.contains('is-on'));
    const frame = box.closest('.wk-frame, .wk-phone');
    const url = frame && $('[data-wk-url]', frame);
    const scan = frame && $('.wk-scan', frame);
    return () => {
      const prev = imgs[i];
      i = (i + 1) % imgs.length;
      const next = imgs[i];
      const show = () => {
        next.classList.add('is-in');
        next.addEventListener(
          'animationend',
          () => {
            prev.classList.remove('is-on');
            next.classList.remove('is-in');
            next.classList.add('is-on');
          },
          { once: true }
        );
        if (url && next.dataset.wkUrl) url.textContent = next.dataset.wkUrl;
        if (scan) {
          scan.classList.remove('is-on');
          void scan.offsetWidth;
          scan.classList.add('is-on');
        }
      };
      // never wipe in a half-loaded image
      if (next.decode) next.decode().catch(() => {}).then(show);
      else show();
    };
  }

  // a status that moves along its steps: data-wk-states="Label:colour|..." and a .wk-steps list
  function cycleStates(glass) {
    const states = glass.dataset.wkStates.split('|').map((s) => s.split(':'));
    const label = $('[data-wk-state]', glass);
    const steps = $$('.wk-steps li', glass);
    let i = Math.max(0, states.findIndex((s) => s[0] === (label ? label.textContent : '')));
    const set = () => {
      if (label) label.textContent = states[i][0];
      glass.style.setProperty('--wk-status', states[i][1] || '#2fe38c');
      steps.forEach((li, n) => li.classList.toggle('is-done', n <= i));
    };
    set();
    return () => {
      i = (i + 1) % states.length;
      set();
    };
  }

  // live numbers: data-wk-count="drift:min:max:decimals" | "up:step" | "hours:minutes" | "clock"
  function countNumber(el) {
    const [kind, a, b, dec] = el.dataset.wkCount.split(':');
    const ring = el.closest('.wk-glass') && $('.wk-ring, .wk-gauge', el.closest('.wk-glass'));
    let v = parseFloat(el.textContent.replace(/[^\d.]/g, '')) || 0;
    let mins = Number(a) || 0;
    const fmt = (n) => (Number(dec) ? n.toFixed(Number(dec)) : Math.round(n).toLocaleString('en-US'));
    const tick = () => {
      if (kind === 'drift') {
        v = Math.min(Number(b), Math.max(Number(a), v + (Math.random() - 0.45) * (Number(b) - Number(a)) * 0.25));
        el.textContent = fmt(v);
        if (ring) ring.style.setProperty('--v', (v / 5).toFixed(3));
      } else if (kind === 'up') {
        v += 1 + Math.floor(Math.random() * Number(a || 3));
        el.textContent = fmt(v);
        if (ring) ring.style.setProperty('--v', ((v % 100) / 100).toFixed(3));
      } else if (kind === 'hours') {
        mins = mins >= 540 ? Number(a) : mins + 3;
        el.textContent = Math.floor(mins / 60) + 'h ' + String(mins % 60).padStart(2, '0') + 'm';
        if (ring) ring.style.setProperty('--v', Math.min(1, mins / 540).toFixed(3));
      } else if (kind === 'clock') {
        const d = new Date();
        const h = d.getHours();
        el.textContent = String(((h + 11) % 12) + 1).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + (h < 12 ? ' AM' : ' PM');
      }
    };
    tick();
    return tick;
  }

  // a live Alfuix panel that changes shape: data-wk-shapes="Name:classes|..." swaps the shape classes, and the
  // name, number and class string follow
  function cycleShapes(el) {
    const shapes = el.dataset.wkShapes.split('|').map((s) => {
      const [name, cls] = s.split(':');
      return { name, cls: cls.split(' ') };
    });
    const tilt = el.closest('.wk-tilt');
    const scan = tilt && $('.wk-scan', tilt);
    const num = $('[data-wk-shape-i]', el);
    const name = $('[data-wk-shape-name]', el);
    const code = $('[data-wk-shape-code]', el);
    let i = 0;
    return () => {
      el.classList.remove(...shapes[i].cls);
      i = (i + 1) % shapes.length;
      el.classList.add(...shapes[i].cls);
      if (num) num.textContent = String(i + 1).padStart(2, '0');
      if (name) name.textContent = shapes[i].name;
      if (code) code.textContent = 'al-clip ' + shapes[i].cls.join(' ');
      if (scan) {
        scan.classList.remove('is-on');
        void scan.offsetWidth;
        scan.classList.add('is-on');
      }
    };
  }

  // film stills: one after another, with the chapter chip and its progress
  function cycleSlides(box, chip) {
    const imgs = $$('img', box);
    const dots = chip ? $$('.wk-dots i', chip) : [];
    const cap = chip && $('[data-wk-cap]', chip);
    let i = 0;
    const set = () => {
      imgs.forEach((im, n) => im.classList.toggle('is-on', n === i));
      dots.forEach((d, n) => {
        d.classList.toggle('is-done', n < i);
        d.classList.remove('is-on');
      });
      if (dots[i]) {
        void dots[i].offsetWidth;
        dots[i].classList.add('is-on');
      }
      if (cap) cap.textContent = String(i + 1).padStart(2, '0') + ' · ' + (imgs[i].dataset.wkCap || '');
    };
    set();
    return () => {
      const n = (i + 1) % imgs.length;
      const go = () => {
        i = n;
        set();
      };
      if (imgs[n].decode) imgs[n].decode().catch(() => {}).then(go);
      else go();
    };
  }

  // -------------------------
  // A banner
  // -------------------------
  function initBanner(el) {
    const still = !motionOK();
    const canvas = $('.wk-fx', el);
    const ctx = canvas && canvas.getContext('2d');
    const fx = ctx && FX[el.dataset.wkLive] ? FX[el.dataset.wkLive](ctx) : null;
    const pointer = { x: 0, y: 0, active: false };
    const tilt = { x: 0, y: 0 };
    const film = !!$('[data-wk-slides]', el);
    const beatMs = film ? 5000 : 3200;
    let w = 0;
    let h = 0;
    let raf = 0;
    let timer = 0;
    let visible = false;

    // what moves on with each beat
    const beats = [];
    $$('[data-wk-cycle]', el).forEach((box) => beats.push(cycleScreens(box)));
    $$('[data-wk-states]', el).forEach((g) => beats.push(cycleStates(g)));
    $$('[data-wk-count]', el).forEach((n) => beats.push(countNumber(n)));
    $$('[data-wk-shapes]', el).forEach((f) => beats.push(cycleShapes(f)));
    const slides = $('[data-wk-slides]', el);
    if (slides) {
      el.style.setProperty('--wk-ms', beatMs + 'ms');
      beats.push(cycleSlides(slides, $('.wk-chapter', el)));
    }

    function build() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = el.clientWidth;
      h = el.clientHeight;
      if (!canvas) return;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (fx) fx.build(w, h, dpr);
    }

    function frame(now) {
      raf = visible && !still ? requestAnimationFrame(frame) : 0;
      // the tilt follows the pointer, or drifts on its own
      const tx = pointer.active ? pointer.x / w * 2 - 1 : Math.sin(now / 2600) * 0.45;
      const ty = pointer.active ? pointer.y / h * 2 - 1 : Math.cos(now / 3300) * 0.35;
      tilt.x += (tx - tilt.x) * 0.06;
      tilt.y += (ty - tilt.y) * 0.06;
      el.style.setProperty('--wk-px', tilt.x.toFixed(3));
      el.style.setProperty('--wk-py', tilt.y.toFixed(3));
      if (fx) {
        ctx.clearRect(0, 0, w, h);
        const lens = pointer.active
          ? { x: pointer.x, y: pointer.y, real: true }
          : { x: w * (0.5 + 0.42 * Math.sin(now / 3700)), y: h * (0.5 + 0.38 * Math.sin(now / 2900 + 1)), real: false };
        fx.draw(now, lens, w, h);
      }
    }

    const beat = () => beats.forEach((b) => b());
    const run = () => {
      clearInterval(timer);
      if (visible && !still && !document.hidden) timer = setInterval(beat, beatMs);
      if (visible && !raf) raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      clearInterval(timer);
      cancelAnimationFrame(raf);
      raf = 0;
    };

    el.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = el.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      pointer.active = true;
    });
    el.addEventListener('pointerleave', () => (pointer.active = false));

    build();
    if (still) frame(performance.now());
    new ResizeObserver(() => {
      build();
      if (still) frame(performance.now());
    }).observe(el);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) run();
      else stop();
    }).observe(el);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : visible && run()));
  }

  if ('IntersectionObserver' in window && 'ResizeObserver' in window) $$('[data-wk-live]').forEach(initBanner);
})();
