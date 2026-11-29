/* Ocean Run · share: a result card drawn at run time in the current theme (1200 × 630, the size social sites use for
   link previews) and the ways to post it: the device's share sheet (picture, text and link), social links (text and
   link), download, copy picture and copy text. The result comes from lastRes, set by raceDone(), over() and win(). */
const gameUrl = () => GAME_URL || location.origin + location.pathname;
const ord = n => n + ({1:'st', 2:'nd', 3:'rd'}[n] || 'th');
// social sites take text and a link only (a post's picture comes from the page's own preview tags), so the picture
// travels through the share sheet, the download or the clipboard
const SHARE_NET = {
  x: (t, u) => `https://twitter.com/intent/tweet?text=${t}&url=${u}`,
  facebook: (t, u) => `https://www.facebook.com/sharer/sharer.php?u=${u}`,
  whatsapp: (t, u) => `https://wa.me/?text=${t}%20${u}`,
  linkedin: (t, u) => `https://www.linkedin.com/sharing/share-offsite/?url=${u}`,
  telegram: (t, u) => `https://t.me/share/url?url=${u}&text=${t}`,
  reddit: (t, u) => `https://www.reddit.com/submit?url=${u}&title=${t}`};

// what the card and the post say: kicker, hero (big) + unit, sub line, three stats, post text, fish on the card, and
// who played (the player's name top right, "Ahmed vs Sara" with two players; none when no name was set)
function shareInfo(R) { const fish = titleCase(F[R.fish].n), trk = titleCase(TRACKS[R.trk].n), D = DIFF_NAME[R.diff], who = R.nm || '';
  if (R.m == 0) { const pts = R.score.toLocaleString('en-US');
    return {kick:'Run & Escape · ' + (R.won ? 'Grand tour complete' : 'Run over'), hero:pts, unit:'points', sub:[fish, D], fi:R.fish, who,
      stats:[['Level', R.lv + ' / ' + RUN_LV], ['Distance', R.km.toFixed(2) + ' km'], [R.won ? 'Time' : 'Survived', fmt(R.time)]],
      text:R.won ? `I completed the Ocean Run grand tour with ${pts} points as the ${fish}! Can you beat my score?`
        : `I scored ${pts} points in Ocean Run as the ${fish} before the Mega Shark caught me. Can you beat my score?`} }
  if (R.m == 2) { const w = R.a < R.b ? 0 : 1, fi = w ? R.fish2 : R.fish, wf = titleCase(F[fi].n), nm = [R.nm, R.nm2], pn = i => nm[i] || 'Player ' + (i+1);
    return {kick:'Grand Race · Two players', hero:nm[w] || 'P' + (w+1), unit:'wins', sub:[wf, trk], fi, who:R.nm || R.nm2 ? pn(0) + '  vs  ' + pn(1) : '',
      stats:[[pn(0), ord(R.a) + ' / ' + R.n], [pn(1), ord(R.b) + ' / ' + R.n], ['Difficulty', D]],
      text:`${pn(w)} won our Ocean Run two-player race on ${trk} as the ${wf}! Think you can beat us?`} }
  return {kick:'Grand Race · Result', hero:ord(R.pos), unit:'of ' + R.n, sub:[fish, trk], fi:R.fish, who,
    stats:[['Position', R.pos + ' / ' + R.n], ['Race time', R.time ? fmt(R.time) : 'DNF'], ['Difficulty', D]],
    text:R.pos == 1 ? `I won the Ocean Run Grand Race on ${trk} as the ${fish} in ${fmt(R.time)}! Can you beat my time?`
      : `I finished ${ord(R.pos)} of ${R.n} in the Ocean Run Grand Race on ${trk} as the ${fish}. Can you beat me?`} }

// ---- the card ----
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src });
const cssVar = k => getComputedStyle(document.documentElement).getPropertyValue(k).trim();
// the game's panel shape: top-start and bottom-end corners cut, like the alfuix frames
function cutRect(g, x, y, w, h, c) { g.beginPath(); g.moveTo(x+c, y); g.lineTo(x+w, y); g.lineTo(x+w, y+h-c); g.lineTo(x+w-c, y+h); g.lineTo(x, y+h); g.lineTo(x, y+c); g.closePath() }
// text in a font shrunk until it fits maxW; returns its width
function fitText(g, s, x, y, size, font, maxW, ls = 0) { let px = size; do { g.font = font(px); g.letterSpacing = ls + 'px'; } while (g.measureText(s).width > maxW && (px -= 2) > 10);
  g.fillText(s, x, y); return g.measureText(s).width }
// a fixed-seed random, so the card's stars and snow are the same every time
const rnd = (s => () => (s = (s*16807) % 2147483647) / 2147483647);

function drawBack(g, W, H, C) { const r = rnd(7);
  if (C) { // Classic: lagoon blue fading into the deep, sun rays and marine snow
    const lg = g.createLinearGradient(0, 0, 0, H); lg.addColorStop(0, '#0f4b5a'); lg.addColorStop(.55, '#0a2c3c'); lg.addColorStop(1, '#050f1a'); g.fillStyle = lg; g.fillRect(0, 0, W, H);
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i++) { const x = 560+i*95, rg = g.createLinearGradient(0, 0, 0, H*.85); rg.addColorStop(0, 'rgba(234,214,166,.13)'); rg.addColorStop(1, 'rgba(234,214,166,0)');
      g.fillStyle = rg; g.beginPath(); g.moveTo(x-18, 0); g.lineTo(x+22, 0); g.lineTo(x+150+i*12, H*.85); g.lineTo(x+40+i*8, H*.85); g.closePath(); g.fill() }
    g.restore();
    for (let i = 0; i < 170; i++) { g.fillStyle = `rgba(244,237,225,${(.08+r()*.35).toFixed(2)})`; g.beginPath(); g.arc(r()*W, r()*H, .6+r()*1.5, 0, 6.3); g.fill() }
    return }
  // Cyber: the neon tunnel seen down its length, with the road running into it
  g.fillStyle = '#02060c'; g.fillRect(0, 0, W, H); const cx = 905, cy = 290;
  const rg = g.createRadialGradient(cx, cy, 0, cx, cy, 560); rg.addColorStop(0, 'rgba(0,240,255,.2)'); rg.addColorStop(1, 'rgba(0,240,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H);
  g.save(); g.shadowColor = '#ff2bd6'; g.shadowBlur = 10; const N = 14, ring = R => { g.beginPath(); for (let k = 0; k <= N; k++) { const a = k/N*6.2832+.11; g[k ? 'lineTo' : 'moveTo'](cx+Math.cos(a)*R, cy+Math.sin(a)*R) } };
  for (let k = 0; k < 12; k++) { g.strokeStyle = `rgba(255,43,214,${(.1+.5*k/11).toFixed(2)})`; g.lineWidth = 1+k*.3; ring(22*Math.pow(1.37, k)); g.stroke() }
  g.strokeStyle = 'rgba(255,43,214,.22)'; g.lineWidth = 1.5; for (let k = 0; k < N; k++) { const a = k/N*6.2832+.11; g.beginPath(); g.moveTo(cx+Math.cos(a)*22, cy+Math.sin(a)*22); g.lineTo(cx+Math.cos(a)*1500, cy+Math.sin(a)*1500); g.stroke() }
  g.shadowColor = '#8b6cff'; g.shadowBlur = 16; g.strokeStyle = 'rgba(139,108,255,.85)'; g.lineWidth = 7;
  [[cx-150, cx-70], [cx+290, cx+80]].forEach(([x0, xc]) => { g.beginPath(); g.moveTo(x0, H+10); g.quadraticCurveTo(xc, cy+140, cx+(x0 < cx ? -8 : 8), cy+10); g.stroke() });
  g.restore();
  for (let i = 0; i < 150; i++) { g.fillStyle = `rgba(138,248,255,${(.1+r()*.5).toFixed(2)})`; g.beginPath(); g.arc(r()*W, r()*H, .5+r()*1.4, 0, 6.3); g.fill() } }

function drawRoute(g, ti, x, y, w, h, line) { const P = trackPts(ti); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  P.forEach(p => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z) });
  const s = Math.min(w/(x1-x0), h/(z1-z0)), X = p => x+w/2+(p.x-(x0+x1)/2)*s, Z = p => y+h/2+(p.z-(z0+z1)/2)*s;
  g.save(); g.strokeStyle = line; g.lineWidth = 3; g.lineJoin = 'round'; g.shadowColor = line; g.shadowBlur = 10;
  g.beginPath(); P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](X(p), Z(p))); g.closePath(); g.stroke();
  g.fillStyle = '#fff'; g.shadowBlur = 8; g.fillRect(X(P[0])-4, Z(P[0])-4, 8, 8); g.restore() }

async function drawCard(R, I, url) { const W = 1200, H = 630, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), C = isClassic();
  const ink = cssVar('--or-ink'), ink2 = cssVar('--or-ink-2'), ink3 = cssVar('--or-ink-3'), acc = cssVar('--or-accent'), line = cssVar('--or-line-2'), lineLo = cssVar('--or-line'),
    fD = cssVar('--or-font-display'), fN = cssVar('--or-font-num'), fB = cssVar('--or-font-body'), wD = cssVar('--or-display-weight') || '600', cta = cssVar('--or-cta').match(/#[0-9a-f]{6}/gi) || [acc, acc];
  const disp = px => `${wD} ${px}px ${fD}`, num = px => `500 ${px}px ${fN}`, body = (px, w = 500) => `${w} ${px}px ${fB}`;
  await Promise.all([disp(40), num(30), body(20), body(20, 600)].map(f => document.fonts.load(f).catch(() => 0)));
  const [fish, logo] = await Promise.all([loadImg(fishImg(I.fi, 720)), loadImg(`img/favicon-${THEME}.svg`).catch(() => null)]);
  drawBack(g, W, H, C);
  // fish on the right, with its own glow (Cyber) or a pool of sunlight (Classic)
  g.save(); if (C) { const sg = g.createRadialGradient(900, 300, 0, 900, 300, 330); sg.addColorStop(0, 'rgba(234,214,166,.22)'); sg.addColorStop(1, 'rgba(234,214,166,0)'); g.fillStyle = sg; g.fillRect(560, 0, 640, H) }
  else { g.shadowColor = hex(F[I.fi].c); g.shadowBlur = 36 } g.drawImage(fish, 610, 135, 570, 285); g.restore();
  // the left side darkens so the words read on any background
  const fade = g.createLinearGradient(0, 0, 760, 0), bg = C ? '5,15,26' : '2,6,12'; fade.addColorStop(0, `rgba(${bg},.94)`); fade.addColorStop(.62, `rgba(${bg},.7)`); fade.addColorStop(1, `rgba(${bg},0)`);
  g.fillStyle = fade; g.fillRect(0, 0, 760, H);
  // frame
  g.strokeStyle = line; g.lineWidth = 2; cutRect(g, 20, 20, W-40, H-40, 36); g.stroke();
  g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  // brand
  if (logo) g.drawImage(logo, 64, 52, 50, 50);
  g.fillStyle = ink; g.font = disp(C ? 34 : 26); g.letterSpacing = C ? '0px' : '2px'; g.fillText(C ? 'Ocean Run' : 'OCEAN RUN', 128, 80);
  g.fillStyle = ink3; g.font = body(12, 600); g.letterSpacing = '4px'; g.fillText('THE DEEP-SEA GRAND TOUR', 129, 100);
  // who played, top right opposite the brand (above the fish)
  if (I.who) { g.textAlign = 'right'; g.fillStyle = acc; g.font = body(12, 600); g.letterSpacing = '4px'; g.fillText(R.m == 2 ? 'PLAYERS' : 'PLAYER', 1136, 64);
    g.fillStyle = ink; fitText(g, C ? I.who : I.who.toUpperCase(), 1136, 102, C ? 38 : 26, disp, 470, C ? 0 : 2); g.textAlign = 'left' }
  // kicker, hero + unit, sub line
  g.fillStyle = acc; g.font = body(17, 600); g.letterSpacing = '5px'; g.fillText(I.kick.toUpperCase(), 72, 178);
  const hg = g.createLinearGradient(72, 190, 560, 320); cta.forEach((c, i) => hg.addColorStop(i/(cta.length-1), c)); g.fillStyle = hg;
  // Classic's serif draws old-style figures (3, 4, 5, 7, 9 and the comma drop below the line), so the lines under the
  // hero start below its lowest point, measured, rather than at a fixed height
  // the hero and its unit ("points", "of 4") together end before the fish (x ≈ 600)
  const hs = C ? I.hero : I.hero.toUpperCase(), hy = C ? 300 : 312; g.font = body(28, 500); g.letterSpacing = '3px'; const uw = g.measureText(I.unit.toUpperCase()).width;
  g.save(); g.shadowColor = C ? 'rgba(201,168,106,.35)' : 'rgba(0,240,255,.45)'; g.shadowBlur = 24;
  const hw = fitText(g, hs, 68, hy, C ? 164 : 132, disp, Math.min(500, 600-72-20-uw), C ? 0 : 2), hd = Math.max(0, g.measureText(hs).actualBoundingBoxDescent); g.restore();
  const sy = Math.max(368, hy+hd+44), by = sy+30;
  g.fillStyle = ink2; g.font = body(28, 500); g.letterSpacing = '3px'; g.fillText(I.unit.toUpperCase(), 72+hw+20, hy);
  g.fillStyle = ink; g.font = body(28, 500); g.letterSpacing = '0px'; g.fillText(I.sub.join('  ·  '), 72, sy);
  // three stat boxes
  I.stats.forEach(([k, v], i) => { const x = 72+i*190, y = by;
    g.fillStyle = C ? 'rgba(9,25,40,.78)' : 'rgba(0,20,30,.78)'; cutRect(g, x, y, 176, 88, 14); g.fill(); g.strokeStyle = lineLo; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = ink3; g.font = body(12, 600); g.letterSpacing = '3px'; g.fillText(k.toUpperCase(), x+18, y+32);
    g.fillStyle = ink; fitText(g, v, x+18, y+70, C ? 32 : 26, num, 176-36) });
  // call to action + the game link
  g.fillStyle = acc; g.font = body(15, 600); g.letterSpacing = '5px'; g.fillText((R.m == 2 ? 'CAN YOU BEAT US?' : 'CAN YOU BEAT ME?') + ' PLAY FREE IN YOUR BROWSER', 72, 548);
  g.fillStyle = ink; fitText(g, url.replace(/^https?:\/\//, '').replace(/\/$/, ''), 72, 588, 26, px => body(px, 500), 640);
  // the track, bottom right
  drawRoute(g, R.trk, 960, 446, 170, 90, acc);
  g.fillStyle = ink3; g.font = body(11, 600); g.letterSpacing = '4px'; g.textAlign = 'right'; g.fillText(titleCase(TRACKS[R.trk].n).toUpperCase(), 1136, 584);
  return new Promise(ok => cv.toBlob(ok, 'image/png')) }

// ---- the share panel ----
let shareBlob = null, shareSrc = '', sharePost = '', shareGen = 0;
const shareOpen = () => $('share').style.display == 'flex';
async function openShare() { if (!lastRes) return; const I = shareInfo(lastRes), url = gameUrl(), gen = ++shareGen; sharePost = I.text + ' #OceanRun';
  document.querySelectorAll('#share [data-net]').forEach(a => a.href = SHARE_NET[a.dataset.net](encodeURIComponent(sharePost), encodeURIComponent(url)));
  $('shareImg').removeAttribute('src'); $('shareFig').classList.add('is-busy'); ['shareNative', 'shareDl', 'shareCopyImg'].forEach(id => $(id).disabled = true);
  $('share').style.display = 'flex'; $('shareClose').focus();
  try { shareBlob = await drawCard(lastRes, I, url) } catch (err) { console.error(err); shareBlob = null }
  if (gen != shareGen || !shareOpen()) return;
  URL.revokeObjectURL(shareSrc); shareSrc = shareBlob ? URL.createObjectURL(shareBlob) : ''; if (shareSrc) $('shareImg').src = shareSrc; $('shareFig').classList.remove('is-busy');
  ['shareNative', 'shareDl', 'shareCopyImg'].forEach(id => $(id).disabled = !shareBlob) }
function closeShare() { $('share').style.display = 'none'; $('shareRes').focus() }
// a button says what happened for a moment, then goes back to its label
function flashBtn(b, ok) { const h = b.dataset.h || (b.dataset.h = b.innerHTML); b.innerHTML = ok ? '<i class="bi bi-check2"></i> Copied' : '<i class="bi bi-x-lg"></i> Not allowed'; clearTimeout(b._t); b._t = setTimeout(() => b.innerHTML = h, 1600) }
const shareFile = () => new File([shareBlob], 'ocean-run-result.png', {type:'image/png'});
// the device's share sheet: phones and Windows / macOS can take the picture too; elsewhere text and link only
async function shareNative() { const url = gameUrl(), f = shareBlob && shareFile();
  const d = f && navigator.canShare && navigator.canShare({files:[f]}) ? {files:[f], title:'Ocean Run', text:sharePost + ' ' + url} : {title:'Ocean Run', text:sharePost, url};
  try { await navigator.share(d) } catch (err) { if (err.name != 'AbortError') console.warn(err) } }
function shareDownload() { const a = document.createElement('a'); a.href = shareSrc; a.download = 'ocean-run-result.png'; document.body.appendChild(a); a.click(); a.remove() }
async function shareCopyImg() { try { await navigator.clipboard.write([new ClipboardItem({'image/png':shareBlob})]); flashBtn($('shareCopyImg'), 1) } catch (_) { flashBtn($('shareCopyImg'), 0) } }
async function shareCopyText() { try { await navigator.clipboard.writeText(sharePost + ' ' + gameUrl()); flashBtn($('shareCopyTxt'), 1) } catch (_) { flashBtn($('shareCopyTxt'), 0) } }

$('shareRes').onclick = openShare; $('shareClose').onclick = closeShare; $('share').onclick = e => { if (e.target === $('share')) closeShare() };
$('shareNative').onclick = shareNative; $('shareDl').onclick = shareDownload; $('shareCopyImg').onclick = shareCopyImg; $('shareCopyTxt').onclick = shareCopyText;
// offer only what this browser can do
$('shareNative').hidden = !navigator.share; $('shareCopyImg').hidden = !(window.ClipboardItem && navigator.clipboard && navigator.clipboard.write);
