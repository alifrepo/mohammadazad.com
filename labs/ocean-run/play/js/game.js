/* Ocean Run · game: endless run with the Mega Shark chasing from behind, or a 3-lap race vs AI fish, alone or with a second player. */
let FM = 0, NP = 1, sel2 = 1, AIs = [], lvl = 0, startTrk = 0, lvT = 0, tIn = {x:0, y:0}, diff = 1, camMode = 0, sel = 0, state = 'menu', pl = null, p2 = null, shark = null, raceT = 0, endT = 0, cd = 0, keys = {}, flash = 0, gap = 35, menuU = 0;
// keyboard sets: four directions (l r up dn) + gas + nitro (b). Run & Escape swims in all four directions at its own
// speed, so gas, nitro or Shift (sh) boosts there. Grand Race racers keep to the canyon's middle depth and only steer
// left and right: up is the gas (as Space or Enter), down slows you down, and letting go of both cruises.
// One player can use either set (arrows or WASD, Alt nitro); with two players P1 has the left side of the keyboard and P2 the right.
const CTL = [{l:['KeyA','TouchL'], r:['KeyD','TouchR'], up:['KeyW','TouchUp'], dn:['KeyS','TouchDn'], gas:['Space','TouchGas'], sh:['ShiftLeft'], b:['AltLeft','TouchBoost'], k:'LEFT ALT'},
  {l:['ArrowLeft'], r:['ArrowRight'], up:['ArrowUp'], dn:['ArrowDown'], gas:['Enter','NumpadEnter','Numpad0'], sh:['ShiftRight'], b:['AltRight','Slash','NumpadDecimal'], k:'RIGHT ALT'}], $ = id => document.getElementById(id);
// (no Ctrl keys: Ctrl + W would close the tab and pages cannot block it; / backs up Right Alt, which is AltGr = Ctrl + Alt on some layouts)
const HU = () => p2 ? [pl, p2] : [pl], RAC = () => [pl, p2, ...AIs].filter(Boolean), PCOL = ['#ffffff', '#ffcf4a'];
const CD_FROM = 5; // the countdown before every run or race: 5, 4, 3, 2, 1, GO
const PLAY = ['race','count','lvl'], modalOpen = () => document.body.classList.contains('modal-open');
function togView() { camMode ^= 1; syncCamUI() }
const TK2 = {KeyZ:0, KeyX:1, KeyV:2, KeyB:3, KeyN:4}, KM = {' ':'Space', Shift:'ShiftLeft', Alt:'AltLeft', Control:'ControlLeft', Enter:'Enter'};
function kd(e, v) { if (modalOpen()) return; // the help dialog owns the keyboard while it is open
let c = e.code; if (!c || c == 'Unidentified') c = KM[e.key] || (e.key.startsWith('Arrow') ? e.key : 'Key'+e.key.toUpperCase());
// the Leave dialog owns the keyboard while it is open: Esc stays, Tab / arrows move between its two buttons, Enter / Space press one
if (leaveOpen()) { e.preventDefault(); if (v && !e.repeat) { const b = [$('leaveStay'), $('leaveGo')], a = document.activeElement;
  if (c == 'Escape') stayHere(); else if (c == 'Tab' || /^Arrow/.test(c)) (a == b[0] ? b[1] : b[0]).focus(); else if (c == 'Enter' || c == 'NumpadEnter' || c == 'Space') (b.includes(a) ? a : b[0]).click() } return }
// the Share panel: Esc closes it; every other key works the page as usual (Tab, Enter on its buttons and links)
if (shareOpen()) { if (v && c == 'Escape' && !e.repeat) closeShare(); return }
// reload keys open the Leave dialog instead of reloading, anywhere in the game: F5, Ctrl / Cmd + R (with or without Shift)
// and the refresh key many laptops send from their F5 key when Fn is off ("BrowserRefresh")
if (v && (c == 'F5' || c == 'BrowserRefresh' || e.key == 'BrowserRefresh' || (c == 'KeyR' && (e.ctrlKey || e.metaKey)))) { e.preventDefault(); askLeave(); return }
// the winner's celebration: any key (but a modifier held from the race) skips to the results
if (state == 'celeb') { e.preventDefault(); if (v && !e.repeat && !/^(Alt|Control|Shift|Meta)/.test(c)) celebEnd(); return }
// typing a name (Players step): the field keeps its keys, so no game shortcut fires (M, O, C…); Enter still goes on, Esc back
if (e.target.matches && e.target.matches('input[type="text"]')) { if (v && !e.repeat && state == 'menu') { if (c == 'Enter' || c == 'NumpadEnter') { e.preventDefault(); lobbyNext() } else if (c == 'Escape') lobbyBack() } return }
// start screen: Enter = next (start on the last step), Esc = back, ← / → = browse fish, tracks or the chosen rival
if (v && state == 'menu' && !e.repeat) { const t = e.target;
  if (c == 'Enter' || c == 'NumpadEnter') { if (!(t.closest && t.closest('button,a,label.btn'))) { e.preventDefault(); lobbyNext() } return }
  if (c == 'Escape') { lobbyBack(); return }
  if ((c == 'ArrowLeft' || c == 'ArrowRight') && !(t.matches && t.matches('input'))) { e.preventDefault(); lobbyCycle(c == 'ArrowLeft' ? -1 : 1); return } }
if (v) {
if (/^(Digit|Numpad)[1-5]$/.test(c)) useTool(+c.slice(-1)-1); else if (c in TK2) useTool(TK2[c]); if (c == 'KeyC' && !e.repeat) togView(); if ((c == 'KeyP' || c == 'Escape') && !e.repeat) setPause(!paused); if (!e.repeat) { if (c == 'Delete' && (PLAY.includes(state) || paused)) quit(); if (c == 'KeyM' || c == 'NumpadAdd') togAmb(); if (c == 'KeyO' || c == 'NumpadSubtract') togSfx() } }
// in play the game keeps its keys from the browser: Alt alone would focus the browser menu and Alt + ← would go Back
keys[c] = v; if (PLAY.includes(state) && (e.altKey || /^(Arrow|Alt|Control|Shift|Numpad)/.test(c) || c == 'Space' || c == 'Enter' || c == 'Slash')) e.preventDefault() }
addEventListener('keydown', e => kd(e, 1), true); addEventListener('keyup', e => kd(e, 0), true); addEventListener('blur', () => { for (const k in keys) keys[k] = 0 });
// no browser right-click menu in the game (it also stops the long-press menu on phones), except on the Share card,
// so the picture can be saved from there
addEventListener('contextmenu', e => { if (!(e.target.closest && e.target.closest('.share__img'))) e.preventDefault() });
// Leave dialog: the game's own reload prompt, worded for where you are (a run or race in progress, its result, the start
// screen). It freezes the game (like pause, without the pause dialog) and puts it back as it was.
let leaving = false, lvPaused = false; const leaveOpen = () => $('leave').style.display == 'flex';
function askLeave() { if (leaveOpen()) return; const play = PLAY.includes(state); lvPaused = paused; paused = true; for (const k in keys) keys[k] = 0; tIn.x = tIn.y = 0;
  $('leaveText').textContent = play ? (FM ? 'Your race ends here and its result is lost.' : 'Your run ends here and your score is lost.')
    : state == 'menu' ? 'You go back to the first step. Your theme and fish colours are kept.' : 'Your result is cleared and you go back to the first step.';
  $('leaveStay').querySelector('span').textContent = play ? (FM ? 'Keep racing' : 'Keep running') : 'Stay here';
  $('leave').style.display = 'flex'; $('leaveStay').focus() }
function stayHere() { $('leave').style.display = 'none'; paused = lvPaused; if (paused) $('rs').focus() }
function leaveNow() { leaving = true; location.reload() }
// backup for what no page can catch (the browser's reload button, F5 while DevTools or the address bar has the keyboard,
// closing the tab): mid-game the browser asks in its own "Reload site?" box, the only prompt possible there (no page can
// restyle it), so a stray reload never loses a run without warning. Reload anyway in the Leave dialog skips it.
addEventListener('beforeunload', e => { if (!leaving && PLAY.includes(state)) { e.preventDefault(); e.returnValue = '' } });

const fmt = t => { const m = t/60|0; return String(m).padStart(2,'0') + ':' + (t%60).toFixed(1).padStart(4,'0') };
// fish preview on the itinerary card has its own small renderer
const r2 = new THREE.WebGLRenderer({canvas:$('pvc'), alpha:true, antialias:true}), sc2 = new THREE.Scene(), cam2 = new THREE.PerspectiveCamera(40, 2, .1, 100); r2.setPixelRatio(Math.min(devicePixelRatio, 2)); r2.setClearColor(0, 0); let lw = 0, lh = 0;
function clear() { [pl, p2, shark, ...AIs].forEach(r => { if (r) { scene.remove(r.g); sc2.remove(r.g); r.wk && scene.remove(r.wk); dropTag(r) } }); pl = p2 = shark = null; AIs = []; endT = 0; CEL = []; $('celeb').classList.remove('is-on') }
// lean = bank into bends (rad), kb = bend here, tn = sharpest bend ahead, fl = camera shake
function mk(sp, sc) { const g = makeFish(sp); if (sc < 2) g.userData.uni.uS.value = .55; g.scale.setScalar(sc); scene.add(g);
  return {bs:sc, sp, g, p:0, pp:0, x:0, y:0, vx:0, vy:0, v:0, lean:0, fl:0, kb:{x:0, y:0}, tn:{x:0, y:0, k:0, m:0}, tnT:0, fT:new V3, fN:new V3, fB:new V3, fP:new V3, ab:sp.ab || '', bur:1} } // ab = ability (js/abilities.js)
// Briefing step: your fish swims the track for the live camera preview (driven and filmed by the menu branch in main.js)
let demo = null;
// it shows the pickups of the chosen mode: small fish for Run & Escape, nitro cells for Grand Race
function demoUI(on) { if (on && !demo) { demo = mk(skin(sel), FISH_SC); demo.p = menuU; demo.v = 48; CO.forEach(c => c.off = FM ? 1e9 : 0); buildNitro(FM) }
  else if (!on && demo) { scene.remove(demo.g); demo = null; CO.forEach(c => c.off = 0); buildNitro(false) } }
function preview() { clear(); pl = mk(skin(viewFish()), 1); pl.g.userData.uni.uS.value = .35; sc2.add(pl.g); place(pl) }
function place(r) { frame(r.p); r.fT.copy(_T); r.fN.copy(_N); r.fB.copy(_B); r.fP.copy(_P); const q = r.g; q.position.copy(_P).addScaledVector(_N, -r.x).addScaledVector(_B, r.y);
q.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(_N, _B, _T)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-r.vy*.012, -r.vx*.02, -r.vx*.03+r.lean*.9+(r.rl > 0 ? (1-r.rl/.6)*6.2832 : 0)))) } // rl = a barrel roll in progress
function add(r, p, l) { sfx(l == 'SMASH' ? 'smash' : 'bonus'); p *= mul(r); r.score += p; r.toast = l + ' +' + p; r.tT = 1.5 }
// Run & Escape scores small fish only (collect()): laps, levels and smashes still get their toast and sound, with no points
function say(r, l, s = 'bonus') { sfx(s); r.toast = l; r.tT = 1.5 }
// AI rivals race like the players: left and right on the middle depth (a flounder dives by itself, see depth())
function aiStep(r, dt) { const sp = r.sp.s; let ix = clamp((Math.sin(raceT*.7+r.seed)*5-r.x)*.4, -1, 1); r.hit = Math.max(0, (r.hit || 0)-dt); abUpd(r, dt);
if (r.ink > 0) ix += Math.sin(raceT*9+r.seed)*.8; // ink makes a rival swerve blindly
// a low tank sends the AI after the next nitro cell
const nc = r.nt < .8 && nitroAhead(r); if (nc) ix += clamp((nc.x-r.x)*.35, -1, 1)*.8;
for (const o of OB) { if (o.k < .9) continue; const d = obsDist(o, r);
if (!r.hid) { if (d < abHitR(r) && r.hit <= 0) { if (abTouch(r, o)) { r.hit = .8; r.v *= abKeep(r); abHurt(r) } } else abNear(r, d) }
if (o.ty == 4) { const du = wrapS(o.u-r.p)*LEN; if (du > 0 && du < 70) ix += clamp((o.hx-r.x)*.4, -1, 1)*(.6+1.6*(1-du/70)); continue }
// steer round what is in the way up to 30 m ahead at this depth: away from its side, or (dead ahead) towards the side
// with more room. A few rivals (seed) never look, so they still crash now and then
_v.copy(r.g.position).sub(_c); const ahead = -_v.dot(r.fT), lx = -_v.dot(r.fN);
if (ahead > 0 && ahead < 30 && Math.abs(_v.dot(r.fB)) < o.rad+1.2 && Math.abs(lx) < o.rad+2.2 && r.seed%1 > .15) ix += (Math.abs(lx) > .4 ? Math.sign(lx) : r.x-lx > 0 ? -1 : 1)*1.8*(1-ahead/30) }
if (r.ab == 'sonar') ix += abSonar(r)[0]; // Echolocation: an AI dolphin hears hazards earlier too
// read the road like the players do: let go of the gas in time for the bends in the next 200 m (they never use Slow, only water
// drag), then steer against their pull. Nitro goes on when the road ahead is clear enough for nitro speed, and off at
// the next bend or when the tank is empty.
const G = GRIP(sp)*abGrip(r), lat = LAT(sp), H = HU().map(h => h.p), rb = r.p < Math.min(...H)-.06 ? 1.06 : r.p > Math.max(...H)+.06 ? .95 : 1, base = (55+sp[0]*5)*.68*r.skill*rb*abTop(r),
  nm = nitroMul(sp), va = slowV(r, EASE, 6, 200, .97+(r.skill-.9)*.4);
if (!r.nb && r.nt > .25 && va > base*nm && raceT > 3 && Math.random() < dt*.35) r.nb = 1;
if (r.nb) { r.nt = Math.max(0, r.nt-dt/nitroT(sp)*abDrain(r)); if (!r.nt || va < base*nm*.95) r.nb = 0 }
const bo = r.boosting = !!r.nb, mx = Math.min(base*(bo ? nm : 1), va), ac = (20+sp[1]*6)*.7*abAcc(r), up = bo ? ac*2.2 : throttle(ac, r.v, base);
r.v = r.v < mx ? Math.min(mx, r.v+up*dt) : Math.max(mx, r.v-DRAG(r.v)*dt);
bend(r.p, r.kb); const v2 = r.v*r.v, dx = -G*v2*r.kb.x, k = Math.min(1, 6*dt*abK(r));
ix = clamp(clamp(ix, -1, 1)-dx/lat, -1, 1); r.vx += (ix*lat+dx-r.vx)*k; r.x += r.vx*dt; depth(r, dt);
r.lean += (clamp(v2*r.kb.x*.009+ix*.12, -.55, .55)-r.lean)*Math.min(1, 4*dt);
const d = Math.hypot(r.x, r.y); if (d > 9) { r.x *= 9/d; r.y *= 9/d; r.vx *= .5; r.vy *= .5; if (abWall(r)) r.v *= 1-1.4*dt } r.pp = r.p; r.p += r.v*dt/LEN; if (r.p >= 3 && !r.fin) { r.fin = 1; r.ft = raceT } }
// the last result (m = mode: 0 run, 1 race, 2 two-player race) for the Share card in js/share.js
let lastRes = null;
const resRows = a => '<dl class="results__stats">' + a.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('') + '</dl>';
function resHead(eyebrow, title, c) { const h2 = document.querySelector('#res h2'); h2.textContent = title; h2.style.color = c || ''; h2.style.textShadow = c ? '0 0 18px ' + c : ''; $('resEyebrow').textContent = eyebrow }
// finishing order: finish time, then distance for anyone still swimming
const rkey = r => r.fin ? r.ft : 1e9-r.p, rank = r => 1+RAC().filter(o => o !== r && rkey(o) < rkey(r)).length;
function raceDone() { state = 'celeb'; $('cd').style.display = 'none'; HU().forEach(h => { h.v = 0; if (h.sh) h.sh.visible = h.bm.visible = false }); $('huds').style.display = 'none'; $('pad').style.display = 'none'; $('split').style.display = 'none';
const o = RAC().map(r => ({r, k:rkey(r)})).sort((a, b) => a.k-b.k), n = o.length, COL = ['#ffd23a','#d7ecff','#ff9a4a','#ff4060'],
  who = r => r === pl ? esc(NAMES[0] || (p2 ? 'P1' : 'You')) : r === p2 ? esc(NAMES[1] || 'P2') : 'AI', pn = i => NAMES[i] || 'Player ' + (i+1);
// every racer gets a time, as in a real race classification: a finish time, or for anyone still swimming when the race
// ended, one projected from their pace so far (est), never ahead of the racer in front
let lt = 0; o.forEach(x => { const r = x.r; x.t = r.fin ? r.ft : Math.max(raceT*3/Math.max(r.p, .05), lt+.1); x.est = !r.fin; lt = x.t });
let pos = rank(pl), M;
// Championship: the round goes into the season (js/champ.js); only a win opens the next round
const C = CH ? chLog(o.map(x => x.r)) : null;
if (p2) { const a = rank(pl), b = rank(p2), w = a < b ? 0 : 1; pos = Math.min(a, b); sfx('win');
  M = [(pos == 1 ? '\u{1F3C6} ' + pn(w).toUpperCase() + ' WINS THE RACE!' : pn(w).toUpperCase() + ' WINS THE DUEL'),
    esc(`${pn(0)} finished ${a} / ${n}, ${pn(1)} finished ${b} / ${n}. Swap fish, pick a twistier track and settle it in a rematch!`)] }
else if (C) { sfx(C.won ? 'win' : 'over'); const R = ROMAN[C.rd];
  M = C.done ? ['\u{1F3C6} CHAMPION OF THE OCEAN!', `You won all ${CH_N} rounds and the season is yours. ${C.s.w > 1 ? 'That makes ' + C.s.w + ' titles. ' : ''}Start a new season and defend your crown!`]
    : C.won ? ['\u{1F3C6} ROUND ' + R + ' WON!', `Round ${ROMAN[C.rd+1]} is unlocked: ${titleCase(TRACKS[C.rd+1].n)}. ${C.tries > 1 ? 'Won on try ' + C.tries + '. ' : ''}Keep the run going!`]
    : ['ROUND ' + R + ' · POSITION ' + pos + ' / ' + n, `Only a win ${C.rd+1 < CH_N ? 'opens round ' + ROMAN[C.rd+1] : 'takes the title'}. Ease off before the sharp bends, save your nitro for the straights and race this round again. Try ${C.tries+1} is waiting.`] }
else { sfx(pos == 1 ? 'win' : 'over');
  M = [['\u{1F3C6} CONGRATULATIONS! YOU WON THE RACE!','Champions are made one lap at a time. You read the track, dodged the danger and out-swam the whole field. The ocean is yours. Now go defend your title!'],
  ['YOU LOST THE RACE — SO CLOSE!','Silver today, gold tomorrow. You were right behind the winner. One cleaner lap and the win is yours. Race again!'],
  ['YOU LOST THE RACE — POSITION 3 / '+n,'Every great racer started behind. Ease off the gas before the sharp bends, time your nitro and come back stronger. You can do this!'],
  ['YOU LOST THE RACE — POSITION '+pos+' / '+n,'Do not give up! Even the fastest fish lose a race. Steer into the bends, dodge the obstacles and try again.']][Math.min(pos, 4)-1] }
lastRes = {m:p2 ? 2 : 1, fish:sel, fish2:sel2, trk:startTrk, diff, pos, n, time:pl.fin ? pl.ft : 0, a:p2 ? rank(pl) : 0, b:p2 ? rank(p2) : 0, nm:NAMES[0], nm2:NAMES[1]};
// every player's race goes into their own log (js/profile.js, DNF included); the results show their best time and the
// track record (with two players: whoever set a new personal best, then the track record)
const LG = HU().map((h, i) => logRace(i, p2 ? 2 : 1, i ? sel2 : sel, startTrk, h.fin ? h.ft : 0, rank(h), n)), TR = topRace(startTrk), nwr = LG.some(L => L.nw),
  recs = p2 ? LG.filter(L => L.pb && !L.nw).map(L => recLine('New personal best', fmt(L.best), L.who, true)).join('') + (TR ? recLine(nwr ? 'New track record' : 'Track record', fmt(TR.t), TR.n, nwr) : '') : recLines(LG[0], true);
const c = COL[Math.min(pos, 4)-1]; resHead(C ? 'Championship · round ' + ROMAN[C.rd] + ' · ' + titleCase(TRACKS[C.rd].n) : 'Race results', M[0], c);
// the classification: place, racer, time and the gap to the winner (+ the round's points in a championship)
const row = (x, i) => { const me = x.r === pl || x.r === p2;
  return `<li class="results__row${me ? ' is-me' : ''}${C ? ' results__row--pts' : ''}" style="--c:${COL[Math.min(i, 3)]}"><span class="results__rank">${i+1}</span><span class="results__who">${who(x.r)} · ${titleCase(x.r.sp.n)}</span>`
    + `<span class="results__time${x.est ? ' is-est' : ''}"${x.est ? ' title="Still swimming at the finish: time projected from its pace"' : ''}>${fmt(x.t)}<small>${i ? '+' + (x.t-o[0].t).toFixed(1) + ' s' : 'Winner'}</small></span>`
    + (C ? `<span class="results__pts">${C.won ? '+' + (CH_PTS[i] || 0) : '—'}<small>pts</small></span>` : '') + `</li>` };
$('rl').innerHTML = `<div class="results__hero" style="--c:${c}">${p2 ? esc(pn(rank(pl) < rank(p2) ? 0 : 1)) + ' · position ' + pos : 'Position ' + pos} / ${n}</div><ol class="results__board">` + o.map(row).join('') + `</ol>`
  + (o.some(x => x.est) ? '<p class="results__est">Times in italics are projected: those racers were still swimming when the race ended.</p>' : '')
  + (C ? `<div class="champ champ--res al-corner al-ts-16 al-be-16 al-border al-border-1"><p class="champ__eyebrow">Championship standings · ${C.won ? 'after round ' + ROMAN[C.rd] : 'round ' + ROMAN[C.rd] + ' not banked'}</p>${chRounds(C.s)}${chStandHtml(C.s)}<p class="champ__rules">${CH_RULES}</p></div>` : recs)
  + `<p class="results__note">${M[1]}</p>`;
$('again').querySelector('span').textContent = C ? (C.done ? 'New season' : C.won ? 'Next round' : 'Retry round') : 'Race again';
// first the winner's celebration at the finish, then the results (celebEnd)
celebStart(o.map(x => x.r), C) }
// ---- the winner's celebration: the top three on a podium just past the line, the winner raised in the middle doing
// barrel rolls, confetti and a banner; after CEL_T seconds (or any key / a tap) the results open over it ----
let CEL = [], celT = 0; const CEL_T = 5.5, CONF = ['#ffd23a', '#ffffff', '#ff9a4a', '#45f0a0', '#5ac8ff', '#ff4fd8'];
function celebStart(order, C) { CEL = order.slice(0, 3); celT = 0; const w = CEL[0], u = 6/LEN, hu = isHu(w), E = $('celeb');
  RAC().forEach(r => { r.v = r.vx = r.vy = 0; r.lean = 0; r.boosting = false; r.g.visible = CEL.includes(r); if (r.wk) r.wk.visible = false });
  CEL.forEach((r, k) => { r.p = r.pp = u; r.x = [0, -3.8, 3.8][k]; r.y = [1.3, .25, -.35][k]; r.rl = 0 });
  $('celebEyebrow').textContent = C && C.won ? (C.done ? 'Season champion' : 'Round ' + ROMAN[C.rd] + ' winner') : 'Race winner';
  $('celebName').textContent = hu ? (w === p2 ? NAMES[1] || 'Player 2' : NAMES[0] || (p2 ? 'Player 1' : 'You')) : titleCase(w.sp.n);
  $('celebSub').textContent = (hu ? titleCase(w.sp.n) : 'AI rival') + ' · ' + fmt(w.ft || raceT);
  E.querySelector('.celeb__confetti').innerHTML = Array.from({length:80}, (_, i) => `<i style="--x:${(Math.random()*100).toFixed(1)}%;--d:${(Math.random()*2.2).toFixed(2)}s;--t:${(2.6+Math.random()*2.2).toFixed(2)}s;--r:${Math.random()*1080-540|0}deg;--s:${(.6+Math.random()*.8).toFixed(2)};--c:${CONF[i%CONF.length]}"></i>`).join('');
  E.querySelector('.celeb__tags').innerHTML = CEL.map((r, k) => `<span class="celeb__tag al-corner al-ts-6 al-be-6" style="--c:${['#ffd23a','#d7ecff','#ff9a4a'][k]}"><b>${ord(k+1)}</b>${r === pl ? esc(NAMES[0] || (p2 ? 'P1' : 'You')) : r === p2 ? esc(NAMES[1] || 'P2') : titleCase(r.sp.n)}</span>`).join('');
  E.classList.add('is-on'); E.onpointerdown = e => { e.preventDefault(); celebEnd() } }
// every frame while it lasts (and behind the results): the winner bobs and rolls, second and third sway
function celebUpd(dt) { if (!CEL.length) return; celT += dt;
  const sp = clamp(innerWidth/innerHeight*1.25, .5, 1); // closer together on an upright phone
  CEL.forEach((r, k) => { r.x = [0, -3.8, 3.8][k]*sp; r.y = [1.3, .25, -.35][k]+Math.sin(celT*[2.8, 2, 2.4][k]+k)*[.35, .12, .12][k]; r.vx = k ? Math.sin(celT*3.5+k)*5 : 0; if (!k) r.rl = .6-(celT*.45%1)*.6 });
  if (state == 'celeb' && celT > CEL_T) celebEnd() }
function celebEnd() { if (state != 'celeb') return; state = 'won'; $('celeb').classList.remove('is-on'); $('res').style.display = 'flex'; $('again').focus() }
// ---- handling ----
// GRIP: how hard a bend pulls a fish outwards (good handling = less); LAT: top sideways speed
const GRIP = sp => .36-.012*sp[2], LAT = sp => (10+sp[2]*1.6)*.85, _bo = {x:0, y:0}, _t1 = new V3(), _t2 = new V3();
// how the track bends at u, in that spot's frame (1/radius): x > 0 bends right, y > 0 bends up
function bend(u, o) { const s = 4/LEN; curve.getTangentAt(((u-s)%1+1)%1, _t1); curve.getTangentAt(((u+s)%1+1)%1, _t2); _t2.sub(_t1).divideScalar(8); frame(u); o.x = -_t2.dot(_N); o.y = _t2.dot(_B); return o }
// the fastest a fish can take a bend of curvature k while still holding its line
const safeV = (r, k) => Math.sqrt(.9*LAT(r.sp.s)/(GRIP(r.sp.s)*Math.max(k, 1e-4)));
// the top speed that still leaves room to slow (b m/s²) down to every bend's safe speed in the next `to` metres
// (racers hold their depth, so only the left-right part of a bend pulls them: climbs and dives cost no speed)
function slowV(r, b, from, to, f) { let v = 1e9; for (let m = from; m <= to; m += 10) { bend(r.p+m/LEN, _bo); const k = Math.abs(_bo.x), vs = safeV(r, k)*f;
  v = Math.min(v, Math.sqrt(vs*vs+2*b*Math.max(0, m-from))); if (r.tn && k > r.tn.k) { r.tn.k = k; r.tn.x = _bo.x; r.tn.y = 0; r.tn.m = m } } return v }
// the turn sign: the sharpest bend 20–200 m ahead, and hot = time to let go of the gas for it; refreshed ten times a second
function nextTurn(r, dt) { if ((r.tnT -= dt) > 0) return; r.tnT = .1; r.tn.k = 0; r.tn.hot = r.v > slowV(r, EASE, 20, 200, 1)*1.02 }
// keys for one swimmer. ci = keyboard set (-1 = either set, for one player); touch input goes to player 1
function inp(ci) { const K = ci < 0 ? CTL : [CTL[ci]], on = a => K.some(s => s[a].some(c => keys[c])), t = ci > 0 ? 0 : 1, b = on('b'), x = clamp((on('r') ? 1 : 0)-(on('l') ? 1 : 0)+tIn.x*t, -1, 1);
  // Grand Race: left and right only (a drag's up and down does nothing); ↑ / W is the gas, ↓ / S (touch: Slow) slows you down
  if (FM) { const gas = on('gas') || on('up'); return {x, y:0, gas, slow:!gas && on('dn'), bo:b} }
  const gas = on('gas'); return {x, y:clamp((on('up') ? 1 : 0)-(on('dn') ? 1 : 0)+tIn.y*t, -1, 1), gas, bo:b || gas || on('sh')} }
// after the line a racer cruises to the side of the canyon on autopilot
function cruise(r) { return {x:clamp((Math.sign(r.x || 1)*6-r.x)*.3+GRIP(r.sp.s)*r.v*r.v*r.kb.x/LAT(r.sp.s), -1, 1), y:0, gas:r.v < 32, bo:false} }
// Grand Race speeds as shares of a fish's top speed: IDLE = with no gas (slow enough for every hairpin).
// Nitro: nitroT = seconds a full tank lasts, nitroMul = how far past top speed it takes you.
const IDLE = .35, nitroT = sp => 2.6+.2*sp[3], nitroMul = sp => 1.45+.04*sp[3];
// off the gas the water slows you by DRAG (about 12 m/s² at top speed) towards idle. EASE is the rate the AI and the
// turn sign plan with (a little under DRAG, so they let go in time). Slow (↓) flares the fins: SLOW more on top of the
// drag, down to CRAWL (a share of top speed); let go and you pick up to idle again.
const DRAG = v => 6+v*.09, EASE = 10, SLOW = 14, CRAWL = .2;
// gas pull: strong at low speed and fading near the top, like climbing through the gears (about 4–5 s from idle to top)
const throttle = (ac, v, top) => ac*.45*Math.max(.2, 1-.55*v/top);
// Grand Race, like a bike in water: with no gas the fish cruises at idle speed; gas climbs to top speed, strongly at first
// and gently near the top; letting go eases you back towards idle, and Slow brings you down harder; nitro pushes past
// top speed while you hold it, then you ease back down. A bend pulls you towards its outside, more the faster you go:
// steer into it, or ease off before sharp ones. Sliding into the wall scrubs off speed. Every racer keeps to the
// canyon's middle depth by itself (depth()), so the race is all about the left-right line and the speed.
function race(r, dt, I, top, ac, lat, nitro) { const G = GRIP(r.sp.s)*abGrip(r), k = Math.min(1, 6*dt*abK(r)), v = r.v, idle = top*IDLE;
  if (nitro) r.v = Math.min(top*nitroMul(r.sp.s), v+ac*2.2*dt);
  else if (I.gas) r.v = v < top ? Math.min(top, v+throttle(ac, v, top)*dt) : Math.max(top, v-18*dt);
  else if (I.slow) r.v = Math.max(Math.min(v, top*CRAWL), v-(DRAG(v)+SLOW)*dt);
  else r.v = v > idle ? Math.max(idle, v-DRAG(v)*dt) : Math.min(idle, v+ac*.3*dt);
  bend(r.p, r.kb); const v2 = r.v*r.v, dx = -G*v2*r.kb.x;
  r.vx += (I.x*lat+dx-r.vx)*k; r.x += r.vx*dt; depth(r, dt);
  r.lean += (clamp(v2*r.kb.x*.009+I.x*.12, -.55, .55)-r.lean)*Math.min(1, 4*dt);
  const d = Math.hypot(r.x, r.y); r.scr = Math.max(0, (r.scr || 0)-dt);
  if (d > 9) { r.x *= 9/d; r.y *= 9/d; r.vx *= .5; r.vy *= .5; if (abWall(r)) r.v *= 1-1.4*dt; if (r.scr <= 0 && r.v > 20) { sfx('scrape'); r.toast = 'WALL!'; r.tT = .7; r.fl = Math.max(r.fl, .6) } r.scr = .4 } }
// Grand Race depth: every racer swims to the canyon's middle (y = 0) and holds it; only a flounder's camouflage takes it
// down to the floor for a moment (abDive in js/abilities.js)
function depth(r, dt) { r.vy += (clamp((abDive(r)-r.y)*.8, -1, 1)*12-r.vy)*Math.min(1, 6*dt); r.y += r.vy*dt }
// racers side by side rub and push each other apart, like bikes in a pack (an armoured sturgeon stays put: the other
// racer takes the whole push)
function bump(R) { for (let i = 0; i < R.length; i++) for (let j = i+1; j < R.length; j++) { const a = R[i], b = R[j];
  const B = 1.75*FISH_SC/.95; /* touching distance for the bigger fish, under the grid's 3.6 m */ if (Math.abs(wrapS(a.p-b.p))*LEN > 1.4*B) continue; let dx = b.x-a.x, dy = b.y-a.y, d = Math.hypot(dx, dy); if (d > B) continue;
  const sa = abStiff(a) ? 0 : 1, sb = abStiff(b) ? 0 : 1; if (!sa && !sb) continue; const wa = 2*sa/(sa+sb), wb = 2*sb/(sa+sb);
  if (d < 1e-3) { dx = 1; dy = 0; d = 1 } const f = (B-d)*.5/d; a.x -= dx*f*wa; a.y -= dy*f*wa; b.x += dx*f*wb; b.y += dy*f*wb; dx /= d; dy /= d; a.vx -= dx*3*wa; a.vy -= dy*3*wa; b.vx += dx*3*wb; b.vy += dy*3*wb } }
// nitro cells: spin in place; a racer swimming through one refills 40% of its tank, and the cell comes back after 30 s
const nitroAhead = r => NC.find(c => { if (c.off > 0) return false; const du = wrapS(c.u-r.p)*LEN; return du > 4 && du < 60 });
function nitroUpd(dt, live) { const t = U.uT.value; NC.forEach((c, i) => { c.off = Math.max(0, c.off-dt); c.g.visible = c.off <= 0; if (!c.g.visible) return;
  c.ring.rotation.z = t*2+i; c.core.rotation.y = t*1.6; c.core.position.y = Math.sin(t*2.4+i)*.15; if (!live) return;
  for (const r of RAC()) if (Math.abs(wrapS(c.u-r.p))*LEN < 2.6*abReach(r) && Math.hypot(r.x-c.x, r.y-c.y) < 2.4*abReach(r)) { c.off = 30; r.nt = Math.min(1, r.nt+.4);
    if (r === pl || r === p2) { r.toast = 'NITRO +40%'; r.tT = 1.2; sfx('nitro') } break } }) }
// one player: the race ends at the line. Two players: it ends when both are home, or 25 s after the first
function finish(r) { if (r.fin) return; r.fin = 1; r.ft = raceT; if (!p2) { raceDone(); return }
  r.toast = 'FINISHED · POSITION ' + rank(r); r.tT = 1e9; sfx('level'); if (HU().every(h => h.fin)) raceDone(); else endT = raceT+25 }
function step(r, dt, ci) { const sp = r.sp.s, I = r.fin ? cruise(r) : inp(ci); let bo; abUpd(r, dt);
if (r.ab == 'sonar' && !r.fin) { const [sx, sy] = abSonar(r); I.x = clamp(I.x+sx, -1, 1); I.y = clamp(I.y+sy, -1, 1) } // Echolocation steers you clear
// Grand Race nitro: one full tank at the start, drained while the boost key is held; nitro cells on the track refill it
if (FM) { bo = I.bo && r.nt > 0 && !r.fin; if (bo && !r.boosting) sfx('boost');
  if (bo) { r.nt = Math.max(0, r.nt-dt/nitroT(sp)*abDrain(r)); if (!r.nt) { r.toast = 'NITRO EMPTY — GRAB A NITRO CELL'; r.tT = 2 } }
  else if (I.bo && !r.nt && r.tT < .3 && !r.fin) { r.toast = 'NITRO EMPTY — GRAB A NITRO CELL'; r.tT = 1.5 } }
else { bo = I.bo && r.en > .02; r.en = clamp(r.en+(bo ? -(.4-.025*sp[3])*abDrain(r) : .07)*dt, 0, 1) }
r.boosting = bo;
const tb = r.tl && r.tl[4].on > 0, base = (55+sp[0]*5)*.68, top = base*(tb ? 1.4 : 1)*abTop(r), mx = top*(bo ? nitroMul(sp) : 1), ac0 = (20+sp[1]*6)*.7*(tb ? 2 : 1)*abAcc(r), ac = ac0*(bo ? 2 : 1), lat = LAT(sp), k = Math.min(1, 6*dt*abK(r));
if (FM) race(r, dt, I, top, ac0, lat, bo);
else { r.v = r.v < mx ? Math.min(mx, r.v+ac*dt) : Math.max(mx, r.v-30*dt); r.vx += (I.x*lat-r.vx)*k; r.vy += (I.y*lat-r.vy)*k; r.x += r.vx*dt; r.y += r.vy*dt;
  const d = Math.hypot(r.x, r.y); if (d > 9) { r.x *= 9/d; r.y *= 9/d; r.vx *= .5; r.vy *= .5; if (abWall(r)) r.v *= 1-.8*dt } }
r.pp = r.p; r.p += r.v*dt/LEN; r.td += r.v*dt; if (FM) r.ds += r.v*dt/17*mul(r); const km = Math.floor(r.td/1000); if (km > r.km) { r.km = km; if (FM) add(r, 250, km+' KM BONUS') } const lp = Math.floor(r.p); if (lp > r.ll && lp < 3) { r.ll = lp; FM ? add(r, 100, 'LAP '+lp+' DONE') : say(r, 'LAP '+lp+' DONE') }
// the finish line: Grand Race / Two-player race end the race there (finish), Run & Escape completes the level
if (r.p >= 3) FM ? finish(r) : levelDone();
if (!FM) { const ramp = Math.min(1.12, .8+raceT*.003)*clamp((raceT-6)/8, 0, 1); gap = clamp(gap+(r.v-base*ramp*abShark(r))*dt, -1, 90) } }
const _l = new THREE.Line3(), _c = new V3(), _v = new V3(), _qz = new THREE.Quaternion(), ZA = new V3(0,0,1), ss = x => x*x*(3-2*x);
// obstacle set in use: the run's level, or level II for Grand Race
const obLv = () => FM ? 1 : Math.min(lvl, 3);
// how many obstacles are out (the share of the track's slots that hold one, DF2): gently from s at the start to the cap
// by the end of lap 2, then steady for lap 3, so you race and collect first and dodge more as you settle in. A run's
// later levels start from half the previous level's cap. -1 on the start screen (its tour has none).
function threat() { if (state == 'menu' || !pl) return -1; const D = DF2[diff], q = ss(clamp(Math.max(...HU().map(h => h.p))/2, 0, 1));
  if (FM) return D.s+(D.rc-D.s)*q; const L = obLv(), s0 = L ? Math.max(D.s, D.cap[L-1]*.5) : D.s; return s0+(D.cap[L]-s0)*q }
// gap from a fish to an obstacle's surface (< .9 = touching; leaves the closest point in _c).
// Gates only count while the fish crosses them, and measure from the edge of the gap.
function obsDist(o, r) { if (o.ty == 4) { const a = wrapS(r.pp-o.u)*LEN, b = wrapS(r.p-o.u)*LEN; return Math.abs(b) < 1.4 || (a < 0 && b >= 0 && b-a < 40) ? o.hr-Math.hypot(r.x-o.hx, r.y-o.hy) : 99 }
  const p = r.g.position; if (o.a.distanceToSquared(o.b) < 1e-6) _c.copy(o.a); else _l.set(o.a, o.b).closestPointToPoint(p, true, _c); return _c.distanceTo(p)-o.rad }
// tools are Run & Escape only: Grand Race racers get no r.tl, so every tool check below is off in a race
const tuThr = t => t.u;
const mul = r => r.tl && r.tl[1].on > 0 ? 2 : 1, tot = r => Math.floor(r.score+r.ds);
function kill(o, r) { o.pr = 2; o.on = false; o.k = Math.min(o.k, .89); say(r, 'SMASH', 'smash') } // shield and laser (Run & Escape): no points
// tools belong to a swimmer (r.tl), each with its own shield bubble (r.sh) and laser beam (r.bm)
function useTool(i, r = pl) { if (state != 'race' || paused || !r || !r.tl) return; const t = TL[i], s = r.tl[i]; if (i == 3 && s.sh > 0) { s.sh--; s.bz = .25; fireLaser(r); if (s.sh <= 0) s.cd = t.cd; r.toast = 'LASER x'+s.sh; r.tT = 1; return }
if (tot(r) < tuThr(t) || s.cd > 0) return;
if (i == 3) { s.sh = 9; s.bz = .25; fireLaser(r); r.toast = 'LASER ARMED x9'; r.tT = 1.2; sfx('tool'); return }
s.on = t.d; s.cd = t.cd+t.d; r.toast = t.n+' ON'; r.tT = 1.2; sfx('tool') }
function fireLaser(r) { sfx('laser'); const f = r.p%1, m = 140/LEN; OB.forEach(o => { let du = o.u-f; if (du < 0) du += 1; if (du < m && o.k > .5) kill(o, r) }) }
// key shown on a tool button: 1–5 or Z X V B N
const toolKey = i => (i+1)+'/'+'ZXVBN'[i];
function toolsUpd(dt) { const live = state == 'race' || state == 'count'; HU().forEach(r => { if (!r.tl) return; const T0 = tot(r);
TL.forEach((t, i) => { const s = r.tl[i]; s.on = Math.max(0, s.on-dt); s.cd = Math.max(0, s.cd-dt); if (T0 >= tuThr(t) && !s.ul) { s.ul = 1; r.toast = 'UNLOCKED: '+t.n; r.tT = 2 }
// a tool button: icon + label; phones show the icon with a badge (shots left, cooldown or the score that unlocks it)
const b = r.tb && r.tb[i]; if (b) { const lock = T0 < tuThr(t),
  txt = lock ? '\u{1F512} '+t.n+' @'+tuThr(t) : '['+toolKey(i)+'] '+t.n+(i == 3 && s.sh > 0 ? ' x'+s.sh : s.on > 0 ? ' ●' : s.cd > 0 ? ' '+Math.ceil(s.cd)+'s' : ''),
  badge = i == 3 && s.sh > 0 ? 'x'+s.sh : s.cd > 0 && s.on <= 0 ? Math.ceil(s.cd)+'s' : lock ? ''+tuThr(t) : '',
  html = `<i class="bi ${TOOL_HELP[i][0]}" aria-hidden="true"></i><span class="tb__txt">${txt}</span>${badge ? `<small class="tb__badge">${badge}</small>` : ''}`;
if (b._h !== html) { b._h = html; b.innerHTML = html }
b.classList.toggle('act', s.on > 0 || (i == 3 && s.sh > 0)); b.classList.toggle('dim', lock || (s.cd > 0 && s.on <= 0)) } });
r.sh.visible = live && r.tl[2].on > 0; const L3 = r.tl[3]; L3.bz = Math.max(0, (L3.bz || 0)-dt); const lz = live && L3.bz > 0, bm = r.bm; bm.visible = lz;
if (lz) { bm.position.copy(r.g.position).addScaledVector(r.fT, 70); bm.scale.set(1, 140, 1); bm.quaternion.setFromUnitVectors(Yv, r.fT) } }) }
// reveal / hide obstacles as the threat changes (never right in front of the player) and move the moving ones
function obsUpd(dt, f) { const t = U.uT.value, H = state == 'menu' || !pl ? [] : HU(), far = o => H.every(r => { const du = wrapS(o.u-r.p)*LEN; return du < -8 || du > 120 });
OB.forEach(o => { const on = o.pr < f; if (on != o.on && far(o)) o.on = on;
  o.k += ((o.on ? 1 : 0)-o.k)*Math.min(1, dt*2.5); if (!(o.g.visible = o.k > .02)) return; o.g.scale.copy(o.bs).multiplyScalar(o.k);
  if (o.puf) { const s = 1+.035*Math.sin(t*2.2+o.ph); o.puf.rotation.y = o.yaw+Math.sin(t*.35+o.ph)*.5; o.puf.scale.setScalar(s); o.puf.position.y = Math.sin(t*.9+o.ph)*.12 } // a pufferfish faces you, sways, puffs and bobs
  else if (o.ty == 2) { const s = t*o.w+o.ph, pu = Math.sin(t*2.6+o.ph); o.x = o.cx+Math.cos(s)*o.R0; o.y = o.cy+Math.sin(s)*o.R0*.75;
    o.g.position.copy(o.P).addScaledVector(o.N, -o.x).addScaledVector(o.B, o.y).addScaledVector(o.T, Math.sin(t*.7+o.ph)*1.5);
    o.a.copy(o.g.position); o.b.copy(o.a).addScaledVector(o.B, -o.len); o.bell.scale.set(1+.07*pu, 1-.09*pu, 1+.07*pu); o.bell.rotation.y = t*o.w*.5 }
  else if (o.ty == 3) { const ph = (t/o.per+o.ph)%1, e = ph < .42 ? 0 : ph < .56 ? ss((ph-.42)/.14) : ph < .8 ? 1 : 1-ss((ph-.8)/.2);
    o.ext = .9+(o.mx-.9)*e; o.b.copy(o.a).addScaledVector(o.din, o.ext*o.k);
    if (o.mat) { o.m.scale.y = o.ext; o.mat.opacity = ph > .28 && ph < .42 ? (Math.sin(t*40) > 0 ? .9 : .25) : .85 } else o.m.position.y = o.ext }
  else if (o.ty == 4 && o.sp) { const r = -o.sp*t, c = Math.cos(r), s = Math.sin(r); o.g.quaternion.copy(o.q0).multiply(_qz.setFromAxisAngle(ZA, r)); o.hx = -(o.lx*c-o.ly*s); o.hy = o.lx*s+o.ly*c } }) }
function collect(r, dt) { r.hit = Math.max(0, (r.hit || 0)-dt);
for (const o of OB) { if (o.k < .9) continue; const d = obsDist(o, r);
if (r.tl && r.tl[2].on > 0 && d < 1.8) { kill(o, r); continue } if (r.hid) continue; // a hidden flounder lets hazards pass over
if (d < abHitR(r) && r.hit <= 0) { if (!abTouch(r, o)) continue; r.hit = .8; r.v *= abKeep(r); r.combo = 0; r.toast = 'IMPACT'; sfx('hit'); r.tT = 1; flash = r.fl = r.ab == 'armor' ? .35 : 1; abHurt(r) }
else abNear(r, d) }
r.cT -= dt; if (r.cT <= 0) r.combo = 0;
const mg = r.tl && r.tl[0].on > 0, pp = r.g.position;
for (const c of CO) { if (c.off > 0) { c.pos.copy(c.home); continue } if (mg && c.pos.distanceToSquared(pp) < 500) c.pos.lerp(pp, Math.min(1, dt*6)); else if (!mg) c.pos.copy(c.home); if (c.pos.distanceToSquared(pp) < (mg ? 12 : 8)*abReach(r)**2) { c.off = 10; r.combo++; sfx('coin', r.combo, c.ty); r.cT = 1.6; r.en = Math.min(1, r.en+[.05,.12,.25][c.ty]);
const m = Math.min(5, 1+(r.combo/5|0)), pt = CT[c.ty].p*m*mul(r); r.score += pt; r.toast = '+'+pt+(m > 1 ? ' x'+m : ''); r.tT = 1 } } }
function wake(r, dt) { const m = r.wk, u = m.userData, a = m.geometry.attributes.aAge, p = m.geometry.attributes.position;
for (let i = 0; i < u.n; i++) a.array[i] = Math.min(1, a.array[i]+dt*1.3);
u.t += dt; if (u.t > .015 && r.v > 1) { u.t = 0; const i = u.i = (u.i+1)%u.n; r.g.position.clone().addScaledVector(r.fT, -1.7*FISH_SC/.95).toArray(p.array, i*3);
for (let k = 0; k < 3; k++) p.array[i*3+k] += (Math.random()-.5)*.5; a.array[i] = 0 } a.needsUpdate = p.needsUpdate = true }

// ---- in-game HUD ----
const hudBtn = (id, ic, label) => `<button id="${id}" class="hud-btn al-corner al-ts-8 al-be-8 al-border al-border-1" type="button" title="${label}"><i class="bi bi-${ic}"></i><span class="visually-hidden">${label}</span></button>`;
const hudActs = (x = '') => `<div class="hud__actions">${hudBtn('pb','pause-fill','Pause (P)')}${hudBtn('sb','stop-fill','Stop (Del)')}<button class="hud-btn sba al-corner al-ts-8 al-be-8 al-border al-border-1" type="button"></button><button class="hud-btn sbs al-corner al-ts-8 al-be-8 al-border al-border-1" type="button"></button>${x}</div>`;
// Grand Race turn sign (Easy only): an arrow towards the next sharp bend, red when you are too fast to make it
const TURN = '<div class="turn al-corner al-ts-10 al-be-10 al-border al-border-1" hidden><i class="turn__arrow bi bi-arrow-up" aria-hidden="true"></i><span class="turn__txt"><b class="turn__lbl"></b><small class="turn__m"></small></span></div>';
// speed gauges end with the fish's ability line (js/abilities.js), if it has one
const speedRun = r => `<div class="hud-speed al-clip al-ts-20 al-te-20 al-border al-border-1"><div class="spd">0</div><small class="bl">KM/H // BOOST</small><div class="bar al-corner al-te-4 al-bs-4"><i></i></div>${abChip(r)}</div>`;
// ink from a squid blinds you for a moment
const INKFX = '<div class="inkfx" aria-hidden="true"></div>';
// Grand Race gauge: speed bar from 0 to full nitro speed with a mark at top speed (the zone past it is nitro only),
// and the nitro tank as 10 cells with its percentage
const speedRace = r => `<div class="hud-speed hud-speed--race al-clip al-ts-20 al-te-20 al-border al-border-1" style="--mx:${(100/nitroMul(r.sp.s)).toFixed(1)}%">
<div class="spd">0</div><small class="bl">KM/H</small>
<div class="tacho" aria-hidden="true"><i class="tacho__fill"></i><b class="tacho__max"></b></div>
<div class="nitro"><span class="nitro__lbl">Nitro</span><span class="nitro__cells al-corner al-te-2 al-bs-2">${'<i></i>'.repeat(10)}</span><b class="nitro__pct">100%</b></div>${abChip(r)}</div>`;
function hudRefs(e, r) { const q = c => e.querySelector(c); r.hud = {lv:q('.lv'), lp:q('.lp'), lap:q('.lap'), tm:q('.tm'), pos:q('.pos'), sh:q('.sh'), bl:q('.bl'), spd:q('.spd'), bar:q('.bar i'), sc:q('.sc'), ts:q('.ts'), thr:q('.thr'), turn:q('.turn'), ta:q('.turn__arrow'), tl:q('.turn__lbl'), tdm:q('.turn__m'), intro:q('.intro'),
  tf:q('.tacho__fill'), nit:q('.nitro'), ncs:[...e.querySelectorAll('.nitro__cells i')], npct:q('.nitro__pct'), abl:q('.abl'), abs:q('.abl__s'), inkfx:q('.inkfx')} }
// the countdown's controls card sits just above the speed gauge, however tall the gauge is (its nitro row, the ability
// line) and wherever it is (centred, or by the seam with two players). Touch screens and gauges moved to the top (small
// windows) keep the card's own CSS place
function seatIntro() { document.querySelectorAll('#huds .intro').forEach(it => { const box = it.parentElement, g = box.querySelector('.hud-speed'); it.style.bottom = '';
  if (!g || matchMedia('(pointer: coarse)').matches) return; const b = box.getBoundingClientRect(), r = g.getBoundingClientRect();
  if (r.top > b.top+b.height/2) it.style.bottom = Math.round(b.bottom-r.top+12)+'px' }) }
// gauges grow once the HUD fills them (a label wraps, the ability line appears), so re-seat whenever one changes size
const introRO = new ResizeObserver(() => seatIntro()); addEventListener('resize', seatIntro);
// touch buttons that act as held keys
function hold(b, key) { if (!b) return; b.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId) } catch (_) {} keys[key] = 1 }; ['pointerup','pointercancel','lostpointercapture'].forEach(t => b['on'+t] = () => keys[key] = 0) }
function buildHud() { const h = $('huds'), D = ['Easy','Normal','Hard'][diff];
if (p2) { // split screen: one panel per half (P1 left on WASD, P2 right on the arrows), shared buttons, time and map in the middle
  const side = (r, i) => `<section class="duo duo--${i ? 'r' : 'l'}" style="--pc:${PCOL[i]}" aria-label="Player ${i+1}">
 <div class="hud-card duo__card al-corner ${i ? 'al-te-16 al-bs-16' : 'al-ts-16 al-be-16'} al-border al-border-1"><p class="duo__tag"><b>P${i+1}</b> ${NAMES[i] ? esc(NAMES[i]) + ' · ' : ''}${titleCase(r.sp.n)}</p>
  <div class="hud-stat hud-stat--xl"><span>Position</span><b class="pos"></b></div><div class="hud-stat"><span>Lap</span><b class="lp"></b></div></div>
 <div class="ts"></div>${diff == 0 ? TURN : ''}${speedRace(r)}
 ${introHtml(i)}${INKFX}
</section>`;
  h.innerHTML = `<div class="hud hud--duo">
<div class="duo__top al-corner al-ts-12 al-be-12 al-border al-border-1"><div class="hud__title">Grand Race <span>·</span> 2 players <span>·</span> ${D}</div>${hudActs(hudBtn('cv','camera-video','View (C)'))}<b class="duo__time"></b><canvas id="mm" class="hud-map" width="160" height="120"></canvas></div>
${side(pl, 0)}${side(p2, 1)}
</div>`;
  // each half: its own stats, speedo and nitro (tools are Run & Escape only)
  h.querySelectorAll('.duo').forEach((e, i) => hudRefs(e, HU()[i]));
  pl.hud.tm = h.querySelector('.duo__time') }
else { // phones keep Lap + Time (the --opt stats hide), a pause button and thumb controls: the pad bottom left, gas + nitro bottom right
  h.innerHTML = `<div class="hud${FM ? ' hud--race' : ''}">
<div class="hud__bar">
 <div class="hud-card hud-card--stats al-corner al-ts-16 al-be-16 al-border al-border-1">
  <div class="hud-stat hud-stat--opt"><span>Level</span><b class="lv"></b></div><div class="hud-stat"><span>Lap</span><b class="lp"></b></div>
  <div class="hud-stat hud-stat--opt"><span>Distance</span><b class="lap"></b></div><div class="hud-stat"><span>Time</span><b class="tm"></b></div><div class="hud-stat hud-stat--opt"><span>Threat</span><b class="thr"></b></div>
 </div>
 <div class="hud__center">
  <div class="hud__title">${NAMES[0] ? esc(NAMES[0]) + ' <span>·</span> ' : ''}${titleCase(pl.sp.n)} <span>·</span> ${D}</div>
  ${hudActs()}
 </div>
 <div class="hud-card hud-card--end al-corner al-te-16 al-bs-16 al-border al-border-1">
  <div class="hud-stat hud-stat--xl"><span>Score</span><b class="sc"></b></div><div class="hud-stat"><span class="sh">Shark</span><b class="pos"></b></div>
  <canvas id="mm" class="hud-map" width="160" height="120"></canvas>
 </div>
</div>
<div class="hud-minimap al-corner al-ts-10 al-be-10 al-border al-border-1" aria-hidden="true"><canvas id="mm2" class="hud-map" width="120" height="90"></canvas></div>
<div class="ts"></div>${FM && diff == 0 ? TURN : ''}
${FM ? speedRace(pl) : speedRun(pl)}${INKFX}
${introHtml()}
${FM ? '' : `<div class="tools">${[0,1,2,3,4].map(i => `<button id="t${i}" class="tb al-corner al-te-10 al-bs-10 al-border al-border-1" type="button" aria-label="${titleCase(TL[i].n)}"></button>`).join('')}</div>`}
${FM ? `<div class="steer">${[['L','left','Steer left'],['R','right','Steer right']].map(([k, ic, l]) => `<button id="st${k}" class="steer__btn steer__btn--${k} al-corner al-ts-10 al-be-10" type="button" aria-label="${l}"><i class="bi bi-caret-${ic}-fill"></i></button>`).join('')}</div>` : ''}
<div class="ctl">${FM ? '<button id="slw" class="ctl-btn ctl-btn--pedal ctl-btn--slow al-clip al-ts-16 al-be-16" type="button">Slow</button><button id="gas" class="ctl-btn ctl-btn--pedal ctl-btn--gas al-clip al-ts-16 al-be-16" type="button">Gas</button>' : ''}<button id="bst" class="ctl-btn ctl-btn--boost al-clip al-ts-16 al-be-16" type="button">${FM ? 'Nitro' : 'Boost'}</button><button id="cv" class="ctl-btn al-corner al-ts-12 al-be-12 al-border al-border-1" type="button">View (C)</button></div>
<div class="rotate-hint al-corner al-ts-10 al-be-10" aria-hidden="true"><i class="bi bi-phone-landscape"></i>Turn your phone sideways for a wider view</div>
</div>`;
  hudRefs(h, pl);
  if (!FM) { [0,1,2,3,4].forEach(i => { $('t'+i).onpointerdown = e => { e.preventDefault(); e.stopPropagation(); useTool(i) } }); pl.tb = [0,1,2,3,4].map(i => $('t'+i)) }
  hold($('bst'), 'TouchBoost'); hold($('gas'), 'TouchGas'); hold($('slw'), 'TouchDn'); hold($('stL'), 'TouchL'); hold($('stR'), 'TouchR');
  // the "turn sideways" hint shows once, for 5 s, on a phone held upright (a CSS-only fade restarted on every resize)
  const rh = h.querySelector('.rotate-hint'); if (matchMedia('(pointer: coarse) and (orientation: portrait)').matches) { rh.classList.add('is-on'); setTimeout(() => rh.remove(), 5000) } else rh.remove() }
h.style.display = 'block'; $('pad').style.display = 'block'; seatIntro(); introRO.disconnect(); h.querySelectorAll('.hud-speed').forEach(g => introRO.observe(g));
$('pb').onclick = function () { setPause(true); this.blur() }; $('sb').onclick = quit; bindSnd(); $('cv').onclick = function () { togView(); this.blur() } }

// ---- flow ----
function start() { if (CH) chBegin(); if (!trkOpen(TRK)) trkFix(); document.activeElement && document.activeElement.blur(); window.focus(); document.body.tabIndex = 0; document.body.focus(); document.body.classList.add('in-game'); paused = false; $('pz').style.display = 'none'; clear(); demoUI(false); const fresh = () => ({td:0, ll:0, en:1, nt:1, score:0, ds:0, km:0, combo:0, cT:0, toast:'', tT:0, fin:0, ft:0}), duo = FM && NP == 2; // nt = nitro tank (Grand Race)
// tools (r.tl) are Run & Escape only; the shield bubble and laser beam start hidden (a quit run can leave them on)
const tools = () => FM ? {} : {tl:TL.map(() => ({on:0, cd:0, ul:0}))}; shMesh.visible = beam.visible = false;
pl = mk(skin(sel), FISH_SC); pl.wk = makeWake(skin(sel).c); lvl = 0; startTrk = TRK; Object.assign(pl, fresh(), tools(), {sh:shMesh, bm:beam}); pl.g.add(shMesh);
if (duo) { p2 = mk(skin(sel2), FISH_SC); p2.wk = makeWake(skin(sel2).c); Object.assign(p2, fresh()) }
buildObstacles(); buildNitro(FM); inkClear();
// Grand Race grid: everyone side by side on the middle depth, the players inside; the rivals are your picks from the
// Rivals step, or a fresh random field every race (rivalsNow() in js/ui.js); a championship keeps its season's field and
// its rivals get a little sharper every round
if (FM) { shark = null; pl.x = -1.8; pl.y = 0; if (duo) { p2.x = 1.8; p2.y = 0 }
const slots = duo ? [[], [5.4], [-5.4, 5.4]][RIVC] : [-5.4, 1.8, 5.4]; // 3.6 m apart, room for the bigger fish (FISH_SC); two players: head to head (none), or one or two rivals
rivalsNow(slots.length).forEach((fi, k) => { const a = mk(F[fi], FISH_SC); a.x = slots[k]; a.y = 0; Object.assign(a, {seed:Math.random()*9, skill:[.85,.9,.96][diff]+Math.random()*.08+(CH ? TRK*.006 : 0), en:1, nt:1, nb:0, fin:0}); AIs.push(a) }) }
else { shark = mk(SP, 5*FISH_SC/.95); shark.g.userData.uni.uS.value = 3.2 }
// Grand Race: a name plate over every racer, to tell them apart in the field (js/profile.js): the players' names, and
// each AI rival's fish name, muted. Run & Escape has none
if (FM) { HU().forEach((h, i) => h.tag = nameTag(plName(i), p2 ? PCOL[i] : null)); AIs.forEach(a => a.tag = nameTag(titleCase(a.sp.n), null, true)) }
CO.forEach(c => c.off = FM ? 1e9 : 0); gap = 55; raceT = 0; state = 'count'; cd = CD_FROM+.4; AU.lb = 0; buildHud(); $('split').style.display = duo ? 'block' : 'none'; $('menu').style.display = 'none'; $('res').style.display = 'none' }
function levelDone() { sfx('level'); pl.toast = 'LEVEL CLEAR'; pl.tT = 1.5; lvl++; if (lvl >= RUN_LV) { win(); return } state = 'lvl'; lvT = 0;
const nt = (startTrk+lvl)%TRACKS.length, ul = runUnlock(nt); // reaching a track opens it as a Run & Escape start (js/champ.js)
$('mh').textContent = 'LEVEL ' + lvl + ' COMPLETE'; $('mp').textContent = 'NEXT TRACK: ' + TRACKS[nt].n + ' · 3 LAPS';
const nw = newKinds(obLv()).map(hzName), mn = [ul ? 'Track unlocked: ' + titleCase(TRACKS[nt].n) : '', nw.length ? 'New hazard: ' + nw.join(' · ') : ''].filter(Boolean);
$('mn').textContent = mn.join('  ·  '); $('mn').hidden = !mn.length; $('msg').style.display = 'flex' }
function nextLevel() { buildTrack((startTrk+lvl)%TRACKS.length); pl.p = pl.pp = 0; pl.ll = 0; pl.v *= .6; gap = 55; CO.forEach(c => c.off = 0); $('msg').style.display = 'none'; state = 'race' }
function win() { sfx('win'); state = 'won'; pl.v = 0; shMesh.visible = beam.visible = false; $('huds').style.display = 'none'; $('pad').style.display = 'none';
const tot = Math.floor(pl.score+pl.ds), L = logRun(0, tot, sel, startTrk, RUN_LV); $('again').querySelector('span').textContent = 'Run again'; resHead('Grand tour complete', '\u{1F389} CONGRATULATIONS! YOU HAVE COMPLETED THE GAME!');
lastRes = {m:0, won:1, fish:sel, trk:startTrk, diff, score:tot, lv:RUN_LV, km:pl.td/1000, time:raceT, nm:NAMES[0]};
$('rl').innerHTML = resRows([['Final score', tot], ['Distance', (pl.td/1000).toFixed(2)+' km'], ['Time', fmt(raceT)]]) + recLines(L)
  + '<p class="results__note">Start again and earn more points to be a top scorer!</p>'; $('res').style.display = 'flex' }
function over() { sfx('over'); state = 'eaten'; shMesh.visible = beam.visible = false; $('pad').style.display = 'none'; pl.v = 0; pl.eT = 0; flash = 2; $('huds').style.display = 'none'; const tot = Math.floor(pl.score+pl.ds), L = logRun(0, tot, sel, startTrk, lvl+1); $('again').querySelector('span').textContent = 'Run again';
lastRes = {m:0, won:0, fish:sel, trk:startTrk, diff, score:tot, lv:lvl+1, km:pl.td/1000, time:raceT, nm:NAMES[0]};
$('rl').innerHTML = resRows([['Score', tot], ['Level', (lvl+1)+' / '+RUN_LV], ['Distance', (pl.td/1000).toFixed(2)+' km'], ['Survived', fmt(raceT)]]) + recLines(L);
resHead('Run over', 'DEVOURED BY THE MEGA SHARK') }
function toMenu() { state = 'menu'; if (CH) trkFix(); else if (TRK != startTrk) { buildTrack(startTrk); trkUI() } document.body.classList.remove('in-game'); $('pad').style.display = 'none'; $('res').style.display = 'none'; $('huds').style.display = 'none'; $('split').style.display = 'none'; $('cd').style.display = 'none'; $('menu').style.display = ''; buildNitro(false); inkClear(); preview(); demoUI(LS == BRIEF) }
let paused = false;
function setPause(v) { if (state != 'race' && state != 'count') return; paused = v; $('pz').style.display = v ? 'flex' : 'none'; if (v) { for (const k in keys) keys[k] = 0; tIn.x = tIn.y = 0; pauseCtl(); $('rs').focus() } }
function quit() { paused = false; $('pz').style.display = 'none'; $('cd').style.display = 'none'; toMenu() }
