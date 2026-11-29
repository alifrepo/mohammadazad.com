/* Ocean Run · start screen (a stepped front end: mode → players → fish → track → rivals (Grand Race) → briefing), theme switch,
   help dialog and touch controls. Track locks and the Championship season live in js/champ.js. */
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'], MODE_TXT = ['Run & Escape', 'Grand Race', 'Two-player race', 'Championship'], DIFF_NAME = ['Easy', 'Normal', 'Hard'], STEPS = ['Mode', 'Players', 'Fish', 'Track', 'Rivals', 'Briefing'];
let helpModal = null, LS = 0, PICK = 0; // LS = lobby step (0–5); PICK = who is choosing a fish in a two-player race (0 = P1, 1 = P2)
const duoOn = () => FM && NP == 2, viewFish = () => duoOn() && PICK ? sel2 : sel;
const BRIEF = 5, stepOn = n => FM || n != 4; // the last step; the Rivals step (4) is Grand Race only (Players, 1, is in js/profile.js)

// ---- route maps (track roster, big track map with the live tour position, in-game minimap) ----
function fitCanvas(cv) { const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio, 2), w = Math.max(1, Math.round(r.width*d)), h = Math.max(1, Math.round(r.height*d));
  if (cv.width != w || cv.height != h) { cv.width = w; cv.height = h } return d }
const trackPts = i => { const t = TRACKS[i]; return t.pts || (t.pts = new THREE.CatmullRomCurve3(trackCtl(t), true).getSpacedPoints(120).map(q => ({x:q.x, z:q.z}))) };
function routeDraw(cv, pts, ti, dots) { const d = fitCanvas(cv), g = cv.getContext('2d'), W = cv.width, H = cv.height, C = isClassic(), ink = INK[THEME], line = ink.line || rgb(TRACKS[ti].c[0]);
  g.clearRect(0, 0, W, H); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; pts.forEach(p => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z) });
  const pad = 12*d, sc = Math.min((W-pad*2)/(x1-x0), (H-pad*2)/(z1-z0)), X = p => W/2 + (p.x-(x0+x1)/2)*sc, Z = p => H/2 + (p.z-(z0+z1)/2)*sc;
  const path = () => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(X(p), Z(p)) : g.moveTo(X(p), Z(p))); g.closePath() };
  g.lineJoin = g.lineCap = 'round';
  g.strokeStyle = C ? 'rgba(201,168,106,.16)' : line; g.globalAlpha = C ? 1 : .2; g.lineWidth = 7*d; path(); g.stroke(); g.globalAlpha = 1;
  g.strokeStyle = line; g.lineWidth = (C ? 1.5 : 2.2)*d; g.shadowColor = ink.glow || line; g.shadowBlur = (C ? 6 : 10)*d; path(); g.stroke(); g.shadowBlur = 0;
  const sx = X(pts[0]), sz = Z(pts[0]); g.fillStyle = ink.start; g.save(); g.translate(sx, sz); g.rotate(C ? Math.PI/4 : 0); g.fillRect(-3.5*d, -3.5*d, 7*d, 7*d); g.restore();
  dots.forEach(o => { g.fillStyle = g.shadowColor = o.c; g.shadowBlur = 8*d; g.beginPath(); g.arc(X(o.p), Z(o.p), o.r*d, 0, 6.3); g.fill() }); g.shadowBlur = 0 }
// built track (TRP) with dots at u = 0..1 along the route; same signature as the original minimap helper
function drawMap(t, cv, dots) { if (!cv || !TRP.length) return; routeDraw(cv, TRP, TRK, (dots || []).map(o => ({p:curve.getPointAt(((o.u%1)+1)%1), c:o.c, r:o.r}))) }
function drawThumbs() { document.querySelectorAll('.roster__map').forEach((cv, i) => { if (cv.offsetParent) routeDraw(cv, trackPts(i), i, []) }) }

// ---- lobby flow: one decision per screen ----
// d = the way you are going, so a step not in play (Rivals in Run & Escape) is passed over in that direction
function goStep(n, d = n < LS ? -1 : 1) { n = clamp(n, 0, BRIEF); if (!stepOn(n)) n += d; LS = n;
  document.querySelectorAll('.screen').forEach(s => s.hidden = +s.dataset.step != LS);
  document.querySelectorAll('.stepper__item').forEach((b, i) => { b.classList.toggle('is-on', i == LS); b.classList.toggle('is-done', i < LS); if (i == LS) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current') });
  document.body.dataset.step = LS; $('back').classList.toggle('is-hidden', !LS); document.querySelector('.lobby-stage').scrollTop = 0; updateSummary();
  if (LS == 1) renderWho(); if (LS == 2) { chFixFish(); preview(); renderInfo(viewFish()); requestAnimationFrame(syncRoster) } if (LS == 3) { trkFix(); preview(); requestAnimationFrame(() => { drawThumbs(); trkShow() }) } if (LS == 4) renderRivals(); demoUI(LS == BRIEF) }
addEventListener('resize', () => ['c0', 'trk'].forEach(id => rosterEnd($(id))));
function lobbyNext() { if (LS < BRIEF) goStep(LS+1, 1); else start() }
function lobbyBack() { if (LS) goStep(LS-1, -1) }
// ← / → on the fish and track screens browse the roster; on the Rivals screen they change the chosen rival
function lobbyCycle(d) { if (LS == 2) { const rv = chLock() ? chGet().rv : []; let i = viewFish(); do i = (i+d+F.length)%F.length; while (rv.includes(i)); pickFish(i) } else if (LS == 3) { let i = TRK; for (let k = 1; k < TRACKS.length; k++) { i = (i+d+TRACKS.length)%TRACKS.length; if (trkOpen(i)) break } if (i != TRK && trkOpen(i)) pickTrack(i) } else if (LS == 4) cycleRival(d) }

// ---- 02 fish: roster, 3D preview, stats (in a two-player race P1 / P2 take turns choosing) ----
const swatch = f => isClassic() ? `linear-gradient(180deg,${hex(f.pal.back)} 0 46%,${hex(f.pal.flank)} 50%,${hex(f.pal.belly)} 100%)` : hex(f.c);
// a fish's ability (the second shoal): icon, name and what it does; on the info panel and the Help cards
const abilityHtml = A => `<span class="ability__icon al-hexa" aria-hidden="true"><i class="bi ${A.ic}"></i></span><span class="ability__txt"><small>Special ability</small><b>${A.n}</b><span>${A.d}</span></span>`;
// the roster is a character-select grid: each fish's portrait over its name (the kicker is read out, not shown)
function renderFish() { const c = $('c0');
  c.innerHTML = F.map((f, i) => `<input type="radio" class="btn-check" name="fish" id="fish-${i}" value="${i}" autocomplete="off">
<label class="roster__item roster__item--fish al-corner al-te-12 al-bs-12 al-border al-border-1" for="fish-${i}" style="--sw:${swatch(skin(i))};--glow:${hex(skin(i).c)}">
<span class="roster__pic al-corner al-te-6 al-bs-6" aria-hidden="true"><img data-fish="${i}" alt="">${f.ab ? `<i class="roster__ab bi ${ABIL[f.ab].ic}"></i>` : ''}</span><span class="roster__txt"><b>${titleCase(f.n)}</b><small class="visually-hidden">${FD[i][0]}</small></span>
<span class="roster__tags"><em class="tag tag--p1">P1</em><em class="tag tag--p2">P2</em></span></label>`).join('');
  c.querySelectorAll('input').forEach(inp => inp.onchange = () => pickFish(+inp.value)); c.onscroll = () => rosterEnd(c); syncRoster(); fillPics(c) }
// checked = the fish being viewed; P1 / P2 tags mark each player's pick
// (Championship: the season's rivals are marked and can't be picked)
function syncRoster() { const duo = duoOn(), r = $('fish-'+viewFish()), rv = chLock() ? chGet().rv : []; if (r) r.checked = true;
  F.forEach((_, i) => { const l = document.querySelector(`label[for="fish-${i}"]`), t = rv.includes(i); l.classList.toggle('is-p1', duo && i == sel); l.classList.toggle('is-p2', duo && i == sel2);
    l.classList.toggle('is-taken', t); $('fish-'+i).disabled = t; l.title = t ? 'A rival this season' : '' });
  rosterShow($('c0'), document.querySelector(`label[for="fish-${viewFish()}"]`)); syncTint() }
// ---- your fish's colour: natural, seven presets or any colour, for the fish being viewed (saved per fish, see skin()) ----
const TINTS = [['Gold', '#e6b422'], ['Crimson', '#e0314b'], ['Violet', '#8b5cf6'], ['Emerald', '#12b886'], ['Azure', '#2f7cf6'], ['Coral', '#ff7a50'], ['Pearl', '#eaf1f4']];
function renderTint() { const t = $('tint'), opt = (id, v, cls, style, title, inner) => `<input type="radio" class="btn-check" name="tint" id="${id}" value="${v}" autocomplete="off"><label class="tint__opt${cls} al-hexa al-hexa-border" for="${id}"${style} title="${title}">${inner}</label>`;
  t.innerHTML = opt('tint-n', '', ' tint__opt--natural', '', 'Natural colours', '<i class="bi bi-arrow-counterclockwise" aria-hidden="true"></i><span class="visually-hidden">Natural</span>')
    + TINTS.map(([n, h], k) => opt('tint-'+k, h, '', ` style="--c:${h}"`, n, `<span class="visually-hidden">${n}</span>`)).join('')
    + '<label class="tint__opt tint__opt--pick al-hexa al-hexa-border" title="Any colour"><input id="tintPick" type="color" aria-label="Pick any colour"><i class="bi bi-eyedropper" aria-hidden="true"></i></label>';
  t.querySelectorAll('input[name="tint"]').forEach(r => r.onchange = () => setTint(r.value)); $('tintPick').oninput = e => setTint(e.target.value); syncTint() }
function setTint(h) { const i = viewFish(); if (h) FCOL[i] = h.toLowerCase(); else delete FCOL[i]; saveFcol(); preview(); tileSkin(i); syncTint(); updateSummary() }
// show the viewed fish's colour as chosen: a preset, natural (its own colours on that swatch) or a custom one on the picker
function syncTint() { if (!$('tintPick')) return; const i = viewFish(), h = FCOL[i] || '', k = TINTS.findIndex(t => t[1] == h), on = h ? (k >= 0 ? $('tint-'+k) : null) : $('tint-n');
  document.querySelectorAll('input[name="tint"]').forEach(x => x.checked = x === on);
  const pk = $('tintPick').closest('label'); pk.classList.toggle('is-on', !!h && k < 0); pk.style.setProperty('--c', h && k < 0 ? h : ''); $('tintPick').value = h || hex(F[i].c);
  document.querySelector('.tint__opt--natural').style.setProperty('--c', swatch(F[i])) }
// a recoloured fish's roster tile: its swatch colours and a fresh portrait
function tileSkin(i) { const l = document.querySelector(`label[for="fish-${i}"]`); if (!l) return; const s = skin(i); l.style.setProperty('--sw', swatch(s)); l.style.setProperty('--glow', hex(s.c));
  l.querySelector('img').removeAttribute('src'); fillPics(l) }
// the fish and track rosters scroll (down beside the big block, sideways on phones): keep the one being viewed inside
// the roster, and drop the fade at the foot once the last row is in view
function rosterShow(c, l) { if (!l || !c.offsetParent) return; const a = c.getBoundingClientRect(), b = l.getBoundingClientRect(), m = 6;
  if (b.top < a.top) c.scrollTop -= a.top-b.top+m; else if (b.bottom > a.bottom) c.scrollTop += b.bottom-a.bottom+m;
  if (b.left < a.left) c.scrollLeft -= a.left-b.left+m; else if (b.right > a.right) c.scrollLeft += b.right-a.right+m; rosterEnd(c) }
const rosterEnd = c => c.classList.toggle('is-end', c.scrollTop+c.clientHeight >= c.scrollHeight-2);
function pickFish(i) { if (chLock() && chGet().rv.includes(i)) return; if (duoOn() && PICK) sel2 = i; else sel = i; preview(); syncRoster(); renderInfo(i); updateSummary() }
function renderInfo(i) { const f = F[i], d = FD[i];
  $('fishName').textContent = titleCase(f.n); $('fishSci').textContent = f.sci; $('fishKicker').textContent = d[0]; $('fishDesc').textContent = d[1] + ' ' + d[2];
  const A = ABIL[f.ab]; $('fishAbility').hidden = !A; if (A) $('fishAbility').innerHTML = abilityHtml(A);
  $('fishStats').innerHTML = ['Speed','Acceleration','Handling','Attack / boost'].map((n, k) => `<div class="meter"><span class="meter__label">${n}</span><span class="meter__track" aria-hidden="true">${Array.from({length:10}, (_, j) => `<i class="al-corner al-te-2 al-bs-2${j < f.s[k] ? ' on' : ''}"></i>`).join('')}</span><b class="meter__val">${f.s[k]}<small>/10</small></b></div>`).join('');
  $('fishSpecs').innerHTML = [['Top speed', Math.round((55+f.s[0]*5)*.68*4.4), 'km/h'], ['Boost power', '+'+Math.round((.45+.04*f.s[3])*100), '%'], ['Boost time', (1/(.4-.025*f.s[3])).toFixed(1), 's']]
    .map(([k, v, u]) => `<div class="col spec"><b>${v}<small>${u}</small></b><span>${k}</span></div>`).join('');
  const e = $('showcaseBody'); e.classList.remove('is-in'); void e.offsetWidth; e.classList.add('is-in') }

// ---- 03 track: roster with small maps, big map with the live tour, facts ----
// corners: how sharp the bends get (measured, see RACING.md); best: who the track suits
const TRK_INFO = [{corners:1, bends:'Wide and gentle', best:'First runs and races'}, {corners:2, bends:'Medium, with a crossover', best:'A step up'},
  {corners:2, bends:'Gentle turns, steep drops', best:'Climbs and dives'}, {corners:4, bends:'Tight, with hairpins', best:'Masters of the racing line'},
  {corners:3, bends:'Long sweepers, one hairpin', best:'Top-speed fish'}, {corners:3, bends:'Technical, with a corkscrew', best:'Nimble fish'},
  {corners:2, bends:'Flowing, with a crossover', best:'All-rounders'}, {corners:3, bends:'Long straights, tight ends', best:'Nitro lovers'}];
// a shut track (js/champ.js) is greyed out with a lock and says how to open it; a round won in the season gets a trophy
// (a finished season shows every round won, round I open again for the next season)
function renderTracks() { const c = $('trk'), cs = CH ? chGet() : null, won = cs ? cs.res.length : 0, all = cs && chDone(cs);
  c.innerHTML = TRACKS.map((t, i) => { const why = trkWhy(i), done = !!cs && i < won && (!all || i > 0), flag = done ? 'trophy-fill' : why ? 'lock-fill' : '';
    return `<input type="radio" class="btn-check" name="track" id="trk-${i}" value="${i}"${i == TRK ? ' checked' : ''}${why ? ' disabled' : ''} autocomplete="off">
<label class="roster__item roster__item--track al-corner al-te-12 al-bs-12 al-border al-border-1${why ? ' is-locked' : ''}${done ? ' is-won' : ''}" for="trk-${i}"${why ? ` title="${why}"` : ''}><canvas class="roster__map" aria-hidden="true"></canvas>
${flag ? `<i class="roster__flag bi bi-${flag}" aria-hidden="true"></i>` : ''}<span class="roster__txt"><small>${CH ? 'Round' : 'No.'} ${ROMAN[i]}</small><b>${titleCase(t.n)}</b><small>${why && !done ? why : done ? 'Won · ' + CH_PTS[0] + ' pts' : (t.len/1000).toFixed(1) + ' km · ' + t.d}</small></span></label>` }).join('');
  c.querySelectorAll('input').forEach(inp => inp.onchange = () => pickTrack(+inp.value)); c.onscroll = () => rosterEnd(c); drawThumbs() }
const trkShow = () => rosterShow($('trk'), document.querySelector(`label[for="trk-${TRK}"]`));
function pickTrack(i) { if (!trkOpen(i)) return; buildTrack(i); preview(); trkUI() }
// keep the track radios, facts + summary in sync with TRK (game.js calls this after a multi-level run)
function trkUI() { const r = $('trk-'+TRK); if (r) r.checked = true; renderTrackInfo(); updateSummary(); drawThumbs(); trkShow() }
const pips = n => `<span class="pips" aria-hidden="true">${[1,2,3,4].map(j => `<i class="al-corner al-te-2 al-bs-2${j <= n ? ' on' : ''}"></i>`).join('')}</span>`;
function renderTrackInfo() { const t = TRACKS[TRK], k = TRK_INFO[TRK];
  $('trkNo').textContent = CH ? 'Round ' + ROMAN[TRK] + ' of ' + ROMAN[CH_N-1] + ' · Track No. ' + ROMAN[TRK] : 'Track No. ' + ROMAN[TRK]; $('trkName').textContent = titleCase(t.n); $('trkBlurb').textContent = t.blurb;
  $('trkFacts').innerHTML = [['Length', (t.len/1000).toFixed(2) + ' km · 3 laps'], ['Layout', t.d], ['Corners', k.bends + pips(k.corners)], ['Best for', k.best]]
    .map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(''); chPanel() }

// ---- 04 rivals (Grand Race): your picks for the AI field, or a new random field every race ----
// RIV = the fish in each rival slot, RIVR = random every race, RS = the slot you are filling, RIVC = how many rivals
// join a two-player race (0 = head to head, just the two players; one player always races three). Rivals race in their
// natural colours (your colours are for your own fish), so their portraits are drawn that way too.
let RIV = [], RIVR = 0, RS = 0, RIVC = 2;
const rivN = () => duoOn() ? RIVC : 3, mine = i => i == sel || (duoOn() && i == sel2);
// keep the picks valid: a different fish in every slot and none of them yours (a clash takes a random free fish)
function fixRivals() { if (chLock()) { RIV = chGet().rv.slice(); RIVR = 0; return } const out = [];
  for (let k = 0; k < 3; k++) { let f = RIV[k]; if (f == null || mine(f) || out.includes(f)) { const free = [...F.keys()].filter(i => !mine(i) && !out.includes(i) && !RIV.slice(k+1).includes(i)); f = free[Math.random()*free.length|0] } out.push(f) }
  RIV = out }
// the field for the race about to start (start() in js/game.js)
function rivalsNow(n) { if (chLock()) return chGet().rv.slice(0, n); if (RIVR) return [...F.keys()].filter(i => !mine(i)).sort(() => Math.random()-.5).slice(0, n); fixRivals(); return RIV.slice(0, n) }
const statBars = s => `<span class="rival__bars">${['SPD','ACC','HDL','ATK'].map((n, k) => `<span><em>${n}</em><i><u style="width:${s[k]*10}%"></u></i><b>${s[k]}</b></span>`).join('')}</span>`;
// the rival cards (pick one to fill) and, below, every fish to put in it (yours are marked and can't be picked)
function renderRivals() { fixRivals(); const n = rivN(), duo = duoOn(), lk = chLock(); RS = clamp(RS, 0, Math.max(0, n-1)); if (lk) $('riv-pick').checked = true;
  // two players: how many rivals (head to head hides the picks); one player: the picks only
  $('rivCount').hidden = !duo; const rc = $('rivn-'+RIVC); if (rc) rc.checked = true; document.querySelector('.seg--riv').hidden = $('rivShuffle').hidden = !n || lk;
  if (!n) { $('rivSlots').innerHTML = `<div class="col-12"><div class="rival rival--h2h al-corner al-ts-16 al-be-16 al-border al-border-1"><span class="rival__pic rival__pic--rand al-corner al-te-8 al-bs-8" aria-hidden="true"><i class="bi bi-people"></i></span>
<span class="rival__txt"><b>Head to head</b><small>No computer rivals: just ${esc(plName(0))} and ${esc(plName(1))} on the track. Add one or two above to fill the field.</small></span></div></div>`;
    $('rivRoster').hidden = $('rivHint').hidden = true; updateSummary(); return }
  $('rivSlots').innerHTML = RIV.slice(0, n).map((i, k) => { const f = F[i], A = ABIL[f.ab];
    return `<div class="${n == 3 ? 'col-md-4' : 'col-md-6'}"><input type="radio" class="btn-check" name="rivslot" id="rs-${k}" value="${k}" autocomplete="off"${k == RS && !RIVR ? ' checked' : ''}${RIVR ? ' disabled' : ''}>
<label class="rival al-corner al-ts-16 al-be-16 al-border al-border-1${RIVR ? ' rival--rand' : ''}" for="rs-${k}" style="--glow:${hex(f.c)}"><span class="rival__no"><span class="al-hexa al-hexa-border">${k+1}</span>Rival ${k+1}${RIVR ? '' : '<em>Change</em>'}</span>
${RIVR ? '<span class="rival__pic rival__pic--rand al-corner al-te-8 al-bs-8" aria-hidden="true"><i class="bi bi-shuffle"></i></span><span class="rival__txt"><b>Random</b><small>A new fish every race</small></span>'
  : `<span class="rival__pic al-corner al-te-8 al-bs-8" aria-hidden="true"><img data-fish="${i}" data-nat="1" alt=""></span><span class="rival__txt"><b>${titleCase(f.n)}</b><small>${FD[i][0]}</small></span>
<span class="rival__ab"><i class="bi ${A.ic}" aria-hidden="true"></i>${A.n}</span>${statBars(f.s)}`}</label></div>` }).join('');
  $('rivSlots').querySelectorAll('input').forEach(r => r.onchange = () => { RS = +r.value; syncRivals() });
  // Championship under way: the season's field, shown but fixed until the season ends
  const R = $('rivRoster'); R.hidden = $('rivHint').hidden = !!RIVR || lk; $('rivFor').textContent = 'Rival ' + (RS+1); $('rivLock').hidden = !lk;
  if (lk) $('rivSlots').querySelectorAll('input').forEach(r => { r.disabled = true; r.checked = false });
  if (!R.childElementCount) { R.innerHTML = F.map((f, i) => `<input type="radio" class="btn-check" name="rivfish" id="rf-${i}" value="${i}" autocomplete="off">
<label class="roster__item roster__item--fish roster__item--mini al-corner al-te-12 al-bs-12 al-border al-border-1" for="rf-${i}" style="--glow:${hex(f.c)}">
<span class="roster__pic al-corner al-te-6 al-bs-6" aria-hidden="true"><img data-fish="${i}" data-nat="1" alt=""></span><span class="roster__txt"><b>${titleCase(f.n)}</b></span><span class="roster__tags"><em class="tag tag--riv"></em></span></label>`).join('');
    R.querySelectorAll('input').forEach(r => r.onchange = () => pickRival(+r.value)) }
  syncRivals(true); fillPics($('rivSlots')); fillPics(R); updateSummary() }
// the roster's marks: the fish in the slot being filled is checked; your fish says You (P1 / P2), other slots' fish R1–R3
function syncRivals(quiet) { const n = rivN(); $('rivFor').textContent = 'Rival ' + (RS+1);
  F.forEach((_, i) => { const r = $('rf-'+i); if (!r) return; const k = RIV.slice(0, n).indexOf(i), you = mine(i) ? (duoOn() ? (i == sel ? 'P1' : 'P2') : 'You') : '';
    r.checked = k == RS; r.disabled = !!you; const l = r.nextElementSibling; l.classList.toggle('is-taken', !!you); l.title = you ? 'Your fish' : titleCase(F[i].n);
    l.querySelector('.tag').textContent = you || (k >= 0 ? 'R' + (k+1) : '') });
  document.querySelectorAll('.rival').forEach((l, k) => l.classList.toggle('is-on', k == RS && !RIVR)); if (!quiet) updateSummary() }
// a fish for the slot being filled (one already in another slot swaps places with it)
function pickRival(i) { if (mine(i) || !rivN() || chLock()) return; const n = rivN(), j = RIV.slice(0, n).indexOf(i); if (j >= 0 && j != RS) RIV[j] = RIV[RS]; RIV[RS] = i; renderRivals(); const r = $('rf-'+i); if (r && document.activeElement && document.activeElement.name == 'rivfish') r.focus() }
function cycleRival(d) { if (RIVR || !rivN() || chLock()) return; let i = RIV[RS]; for (let k = 0; k < F.length; k++) { i = (i+d+F.length)%F.length; if (!mine(i) && !RIV.slice(0, rivN()).includes(i)) break } pickRival(i) }
function shuffleRivals() { RIV = []; RIVR = 0; $('riv-pick').checked = true; renderRivals() }

// ---- 05 briefing: difficulty, camera, hazards and controls for the chosen mode ----
const hzName = k => OBK[k].n[isClassic() ? 0 : 1];
const newKinds = (L, d = diff) => DF2[d].mix[L].map((w, k) => w && (!L || !DF2[d].mix[L-1][k]) ? k : -1).filter(k => k >= 0 && L);
// one row per level (or one "Race" row) of difficulty d: its obstacle kinds, new ones in gold, and how far apart they stand at least
function hazRows(d, rows, race) { const D = DF2[d];
  return rows.map(L => { const nw = race ? [] : newKinds(L, d);
    return `<li class="hazards__row al-corner al-ts-10 al-be-10 al-border al-border-1"><span class="hazards__lv">${race ? 'Race' : 'Level ' + ROMAN[L]}</span>
<span class="hazards__chips">${D.mix[L].map((w, k) => w ? `<span class="hz al-corner al-te-6 al-bs-6${nw.includes(k) ? ' is-new' : ''}" title="${OBK[k].d}">${hzName(k)}${nw.includes(k) ? '<span class="visually-hidden"> (new)</span>' : ''}</span>` : '').join('')}</span>
<span class="hazards__n"><b>${race ? D.rg : D.gm[L]} m</b><small>apart</small></span></li>` }).join('') }
// the controls card shown during the countdown (it goes at GO): one key per action for the mode;
// p = player in a two-player race (each half gets its own card); touch screens get the touch controls
function ctlBlock(p) { const touch = p == null && matchMedia('(pointer: coarse)').matches, one = k => caps(k.split('|').slice(0, 1));
  const items = touch ? touchNow().map(([ic, a]) => [`<span class="keycap keycap--icon al-corner al-ts-6 al-be-6"><i class="bi ${ic}"></i></span>`, a])
    : p != null ? DUO_HELP.map(r => [one(r[p+1]), r[0]]) : CTL_HELP[FM].map(([k, a]) => [one(k), a]);
  return `<p class="intro__title">${p != null ? `<b style="color:${PCOL[p]}">P${p+1}</b> · ` : ''}Controls</p>
<div class="intro__keys">${items.map(([k, a]) => `<div class="intro__item"><span>${k}</span><b>${a}</b></div>`).join('')}</div>
${p == null && !touch ? `<p class="intro__note">${FM ? 'W A S D work too · Space is gas as well' : 'W A S D work for moving too'}</p>` : ''}` }
function introHtml(p) { return `<div class="intro al-corner al-ts-16 al-be-16 al-border al-border-1" role="note">${ctlBlock(p)}</div>` }
// the pause dialog repeats the controls of the race or run in progress (both players' with two)
function pauseCtl() { $('pzCtl').innerHTML = p2 ? [0, 1].map(i => `<div>${ctlBlock(i)}</div>`).join('') : `<div>${ctlBlock()}</div>` }

// ---- summary: bottom bar, headings and labels that depend on the choices ----
function updateSummary() { const duo = duoOn(), mode = MODE_TXT[duo ? 2 : CH ? 3 : FM], lk = chLock(), cs = chGet();
  $('ldMode').textContent = mode; $('ldFish').textContent = titleCase(F[sel].n) + (duo ? ' vs ' + titleCase(F[sel2].n) : ''); $('ldTrack').textContent = titleCase(TRACKS[TRK].n); $('ldDiff').textContent = DIFF_NAME[diff];
  $('pickBar').hidden = !duo; $('pick1Name').textContent = titleCase(F[sel].n); $('pick2Name').textContent = titleCase(F[sel2].n);
  $('h-fish').textContent = duo ? 'Player ' + (PICK+1) + ', choose your fish' : 'Choose your fish'; $('h-brief').textContent = CH ? 'Round briefing' : FM ? 'Race briefing' : 'Set the challenge';
  $('h-track').textContent = CH ? 'Championship calendar' : FM ? 'Choose a track' : 'Choose a starting track';
  // Championship: the mode card shows how far the season has got; a season under way keeps its difficulty
  $('chFact').textContent = chDone(cs) ? 'Champion' + (cs.w > 1 ? ' ×' + cs.w : '') : cs.rv ? 'Round ' + ROMAN[cs.res.length] + ' / ' + ROMAN[CH_N-1] : CH_N + ' rounds';
  if (lk) diff = cs.d; document.querySelectorAll('input[name="diff"]').forEach(r => { r.disabled = lk && +r.value != diff; if (+r.value == diff) r.checked = true });
  // the rivals (Grand Race): a chip in the bottom bar, and the steps numbered as they are in play
  fixRivals(); $('ldRivChip').hidden = !FM; $('ldRiv').textContent = !rivN() ? 'None · head to head' : RIVR ? (duo ? rivN() + ' random every race' : 'Random every race') : RIV.slice(0, rivN()).map(i => titleCase(F[i].n)).join(' · ');
  const no = n => String([...Array(n+1).keys()].filter(stepOn).length).padStart(2, '0');
  document.querySelectorAll('.stepper li').forEach((li, i) => { li.hidden = !stepOn(i); li.querySelector('.stepper__no').textContent = no(i) });
  document.querySelectorAll('.screen [data-eb]').forEach(e => e.textContent = 'Step ' + no(+e.closest('.screen').dataset.step) + ' · ' + e.dataset.eb);
  $('ldWho').textContent = duo ? plName(0) + ' & ' + plName(1) : plName(0);
  $('diffNote').textContent = (lk ? 'Fixed for this season. ' : '') + DIFF_TXT[diff] + (FM ? ' AI rivals get faster too.' : '') + (FM && !diff ? ' A turn sign warns you before every sharp bend (Easy only).' : '');
  $('camLbl').textContent = camMode ? 'Wide' : 'Close';
  // the live camera frame is wide screens only (phones and tablets hide it), and C needs a keyboard
  $('camNote').textContent = (matchMedia('(min-width: 992px)').matches ? 'The live camera on the right shows exactly what you will see.' : 'Close rides right behind your fish; Wide sits higher and further back.')
    + (matchMedia('(pointer: coarse)').matches ? '' : ' Press C in game to switch.');
  $('goLabel').textContent = LS < BRIEF ? 'Next · ' + STEPS[stepOn(LS+1) ? LS+1 : LS+2] : CH ? 'Start round ' + ROMAN[chNext()] : FM ? 'Start the race' : 'Start the run' }
function syncCamUI() { const r = $(camMode ? 'cam-wide' : 'cam-close'); if (r) r.checked = true; updateSummary() }

// ---- help (Concierge): cards built from the game's own data, refreshed every time the dialog opens ----
// tools are Run & Escape only (Grand Race is gas, nitro and your line)
const TOOL_HELP = [['bi-magnet', 'Pulls nearby small fish to you.'], ['bi-stars', 'Doubles every point you earn.'],
  ['bi-shield-shaded', 'Smashes any obstacle you touch, gates included, for 25 points each.'],
  ['bi-crosshair', 'Arms 9 shots. Press the tool again for each one; every shot clears the obstacles in the next 140 m.'],
  ['bi-rocket-takeoff', 'A burst of ×1.4 top speed and ×2 acceleration that uses no boost energy.']];
const HZ_HELP = [['bi-brightness-high-fill', '#ff5a5a', 'Hang still in the water: puffed-up pufferfish covered in spines (Classic) or data blocks (Cyber). Steer around them.'], ['bi-arrow-bar-up', '#b48cff', 'Jut in from the walls, never from the open Classic ceiling.'],
  ['bi-asterisk', '#ffa040', 'Drift in slow circles across your path. Tentacles and spikes hurt too.'],
  ['bi-lightning-fill', '#ff4f8a', 'Wait in the wall, strike across the canyon, then pull back. Pass while they are in; a lance flickers before it fires.'],
  ['bi-bullseye', '#45f0a0', 'Close the whole canyon except one gap. Line up early and swim through; on Hard the gap turns.']];
const cap = k => `<span class="keycap al-corner al-ts-6 al-be-6">${k}</span>`, caps = alts => alts.map(a => a.split(' ').map(cap).join('')).join('<em>or</em>');
// controls per mode: [keys (alternatives split by |), action, what it does]
const CTL_HELP = [
  [['← ↑ ↓ →|W A S D', 'Swim', 'Up, down, left and right'], ['Space|Shift', 'Boost', 'While you have boost energy; small fish refill it'], ['1 2 3 4 5|Z X V B N', 'Tools', 'Use a tool once your score unlocks it']],
  [['← →|A D', 'Steer', 'Left and right through the bends. Your fish keeps to the middle depth by itself'], ['↑|W|Space', 'Gas', 'Hold to climb to top speed; let go to cruise at 35%'],
   ['↓|S', 'Slow', 'Hold to slow down hard before a sharp bend'], ['Alt', 'Nitro', 'Past top speed while held. One tank; nitro cells refill 40%']]];
// two players: P1 on the left side of the keyboard, P2 on the right side
const DUO_HELP = [['Steer', 'A D', '← →'], ['Gas', 'W|Space', '↑|Enter'], ['Slow', 'S', '↓'], ['Nitro', 'L-Alt', 'R-Alt|/']];
const TOUCH_HELP = [['bi-arrows-move', 'Move', 'Grand Race: ◀ ▶ at the bottom left. Run & Escape: drag anywhere on the screen'],
  ['bi-speedometer2', 'Gas', 'Grand Race: hold the big pedal at the bottom right; let go to cruise'], ['bi-chevron-double-down', 'Slow', 'Grand Race: hold Slow, left of the nitro, to slow down hard'],
  ['bi-rocket-takeoff', 'Nitro · Boost', 'Hold the button at the bottom right (between Slow and Gas in Grand Race)'],
  ['bi-tools', 'Tools', 'Run & Escape: tap the round icons at the bottom left; the badge shows the cooldown or the score that unlocks it'], ['bi-pause-fill', 'Pause', 'Top centre. The ocean sounds and sound effects buttons are in the pause menu']];
// the countdown card's touch items for the mode in play (Grand Race has gas and slow but no tools, Run & Escape the other
// way round; pause needs no card, it is the button at the top)
const touchNow = () => FM ? [['bi-arrow-left-right', 'Steer'], ['bi-speedometer2', 'Gas'], ['bi-chevron-double-down', 'Slow'], ['bi-rocket-takeoff', 'Nitro']]
  : [['bi-arrows-move', 'Move'], ['bi-rocket-takeoff', 'Boost'], ['bi-tools', 'Tools']];
function renderCtlHelp(m) { const card = (keys, a, d) => `<div class="keycard al-corner al-ts-12 al-be-12 al-border al-border-1"><div class="keycard__keys">${keys}</div><b>${a}</b><small>${d}</small></div>`;
  $('hpCtl').classList.toggle('hgrid--wide', m == 2);
  $('hpCtl').innerHTML = m < 2 ? CTL_HELP[m].map(([k, a, d]) => card(caps(k.split('|')), a, d)).join('')
    : m == 2 ? [0, 1].map(p => `<div class="keycard keycard--player al-corner al-ts-12 al-be-12 al-border al-border-1" style="--pc:${PCOL[p]}"><b class="keycard__who">Player ${p+1} · ${p ? 'right' : 'left'} half</b>
${DUO_HELP.map(r => `<div class="keyrow"><span>${r[0]}</span><div>${caps(r[p+1].split('|'))}</div></div>`).join('')}</div>`).join('')
    : TOUCH_HELP.map(([ic, a, d]) => card(`<span class="keycap keycap--icon al-corner al-ts-6 al-be-6"><i class="bi ${ic}"></i></span>`, a, d)).join('') }
function renderLadder(d) { $('hpLadder').innerHTML = hazRows(d, [0,1,2,3], false) + hazRows(d, [1], true);
  $('hpLadderNote').textContent = DIFF_TXT[d] + ' Gold marks the level where a kind first appears; Grand Race uses the level II set.' }
// fish portraits for the roster, the Help cards and (at w = 720) the Share card: each fish's real model, side view,
// nose right (a flatfish is seen from above, or it would be a thin line), rendered once per theme and size and cached
// (nat = in its natural colours, as a rival races, whatever colour you gave it)
let snapR = null; const FISH_IMG = {}, picKey = (i, w = 360, nat) => THEME + (DOL ? 'd' : '') + i + (nat ? '' : FCOL[i] || '') + '@' + w; // your colour too
function fishImg(i, w = 360, nat) { const key = picKey(i, w, nat); if (FISH_IMG[key]) return FISH_IMG[key];
  if (!snapR) { snapR = new THREE.WebGLRenderer({alpha:true, antialias:true, preserveDrawingBuffer:true}); snapR.setPixelRatio(1); snapR.setClearColor(0, 0) }
  snapR.setSize(w, w/2, false);
  const s = new THREE.Scene(), f = makeFish(nat ? F[i] : skin(i)); f.userData.uni.uS.value = .4; s.add(f); f.updateMatrixWorld(true);
  const flat = (CF[F[i].st] || {}).wagY, box = new THREE.Box3().setFromObject(f), c = box.getCenter(new V3()), sz = box.getSize(new V3()), cam = new THREE.PerspectiveCamera(30, 2, .05, 100),
    d = flat ? Math.max(sz.z*1.05, sz.x*1.5) : Math.max(sz.z*1.1, sz.y*2.35)+sz.x/2;
  cam.position.set(c.x-d*(flat ? .5 : 1), c.y+(flat ? d*.85 : sz.y*.12), c.z); cam.lookAt(c); snapR.render(s, cam);
  f.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose() });
  return FISH_IMG[key] = snapR.domElement.toDataURL('image/png') }
// fill <img data-fish="i"> portraits one fish at a time, so the menu never stalls while 15 fish render (a theme switch
// re-renders them; images no longer on the page are skipped)
const picQ = []; let picBusy = 0;
function fillPics(root) { root.querySelectorAll('img[data-fish]').forEach(im => { const k = picKey(+im.dataset.fish, 360, im.dataset.nat); if (FISH_IMG[k]) im.src = FISH_IMG[k]; else picQ.push(im) }); if (!picBusy) picNext() }
function picNext() { const im = picQ.shift(); if (!im) { picBusy = 0; return } picBusy = 1; if (im.isConnected) im.src = fishImg(+im.dataset.fish, 360, im.dataset.nat); setTimeout(picNext, 0) }
const drawHelpMaps = () => document.querySelectorAll('.hmap').forEach((cv, i) => { if (cv.offsetParent) routeDraw(cv, trackPts(i), i, []) });
function renderHelp() { const C = isClassic(), art = (cls, body, style = '') => `<article class="hcard${cls} al-corner al-ts-16 al-be-16 al-border al-border-1"${style}>${body}</article>`;
  document.querySelectorAll('.hsteps__item').forEach((li, i) => li.classList.toggle('is-on', state == 'menu' && i == LS));
  $('hpTools').innerHTML = TL.map((t, i) => { const [ic, d] = TOOL_HELP[i];
    return `${art('', `<div class="hcard__head"><span class="hcard__icon al-hexa" aria-hidden="true"><i class="bi ${ic}"></i></span><span class="hcard__keys">${cap(i+1)}${cap('ZXVBN'[i])}</span></div>
<h4 class="hcard__title">${titleCase(t.n)}</h4><p>${d}</p>
<dl class="hfacts"><div><dt>Unlocks</dt><dd>${t.u} pts</dd></div><div><dt>${i == 3 ? 'Shots' : 'Lasts'}</dt><dd>${i == 3 ? 9 : t.d + ' s'}</dd></div><div><dt>Cooldown</dt><dd>${t.cd} s</dd></div></dl>`)}` }).join('');
  $('hpTracks').innerHTML = TRACKS.map((t, i) => { const k = TRK_INFO[i];
    return `${art(' hcard--track', `<canvas class="hmap" aria-hidden="true"></canvas><div><p class="hcard__kicker">No. ${ROMAN[i]} · ${(t.len/1000).toFixed(1)} km</p><h4 class="hcard__title">${titleCase(t.n)}</h4><p>${t.blurb}</p>
<div class="hcard__corners"><span>Corners</span>${pips(k.corners)}<small>${k.bends}</small></div><div class="hcard__meta"><span>${t.d}</span><span>Best for: ${k.best}</span></div></div>`)}` }).join('');
  const firstLv = k => DF2.map((D, d) => { const L = D.mix.findIndex(m => m[k] > 0); return `<span>${DIFF_NAME[d]}: ${L < 0 ? 'never' : 'level ' + ROMAN[L]}</span>` }).join('');
  $('hpKinds').innerHTML = OBK.map((o, k) => { const [ic, col, d] = HZ_HELP[k];
    return `${art('', `<span class="hcard__icon hcard__icon--hz al-hexa" aria-hidden="true"><i class="bi ${ic}"></i></span><p class="hcard__kicker">${o.n[C ? 1 : 0]} in ${C ? 'Cyber' : 'Classic'}</p>
<h4 class="hcard__title">${hzName(k)}</h4><p>${d}</p><div class="hcard__meta">${firstLv(k)}</div>`, ` style="--hc:${col}"`)}` }).join('');
  $('hpFish').innerHTML = F.map((f, i) => { const s = f.s;
    return `${art(' hcard--fish', `<div class="hcard__fish al-corner al-ts-12 al-be-12"><img data-fish="${i}" alt="${titleCase(f.n)}, side view"></div><div class="hcard__head"><div><h4 class="hcard__title">${titleCase(f.n)}</h4><p class="hcard__kicker">${FD[i][0]}</p></div></div>
<div class="hbars">${['SPD','ACC','HDL','ATK'].map((n, k) => `<div><span>${n}</span><i><u style="width:${s[k]*10}%"></u></i><b>${s[k]}</b></div>`).join('')}</div>
<p>${FD[i][1]} ${FD[i][2]}</p>${ABIL[f.ab] ? `<div class="ability ability--card al-corner al-ts-10 al-be-10 al-border al-border-1">${abilityHtml(ABIL[f.ab])}</div>` : ''}<div class="hcard__meta"><span>Top ${Math.round((55+s[0]*5)*.68*4.4)} km/h</span><span>Nitro +${Math.round((nitroMul(s)-1)*100)}%</span></div>`, ` style="--sw:${swatch(skin(i))};--glow:${hex(skin(i).c)}"`)}` }).join(''); fillPics($('hpFish')) }

// ---- theme ----
function setThemeUI(t) { if (t == THEME) return; THEME = t; saveTheme(); document.documentElement.dataset.theme = t; $('th-'+t).checked = true;
  document.querySelector('meta[name="theme-color"]').content = t == 'classic' ? '#06121f' : '#02060c'; setFavicon();
  worldTheme(); preview(); demoUI(false); demoUI(LS == BRIEF); renderFish(); renderInfo(viewFish()); drawThumbs(); $('rivRoster').innerHTML = ''; if (LS == 4) renderRivals() }

// ---- alfuix click ripple on .js-ripple buttons ----
document.addEventListener('pointerdown', e => { const host = e.target.closest && e.target.closest('.js-ripple'); if (!host) return;
  let layer = host.querySelector(':scope > .al-on-click-ripple'); if (!layer) { layer = document.createElement('span'); layer.className = 'al-on-click-ripple'; host.appendChild(layer) }
  const r = host.getBoundingClientRect(), s = document.createElement('span'); s.style.left = (e.clientX-r.left) + 'px'; s.style.top = (e.clientY-r.top) + 'px'; layer.appendChild(s); s.addEventListener('animationend', () => s.remove()) });

function initUI() {
  document.querySelectorAll('input[name="theme"]').forEach(r => { r.checked = r.value == THEME; r.onchange = () => setThemeUI(r.value) });
  // mode 0 = Run & Escape, 1 = Grand Race, 2 = Grand Race for two players, 3 = Championship (js/champ.js)
  document.querySelectorAll('input[name="mode"]').forEach(r => r.onchange = () => { const v = +r.value; FM = v ? 1 : 0; NP = v == 2 ? 2 : 1; CH = v == 3 ? 1 : 0; PICK = 0; $('pick-1').checked = true; roadUI(); chFixFish(); trkFix(); preview(); syncRoster(); updateSummary() });
  document.querySelectorAll('input[name="pick"]').forEach(r => r.onchange = () => { PICK = +r.value; preview(); syncRoster(); renderInfo(viewFish()); updateSummary() });
  document.querySelectorAll('input[name="diff"]').forEach(r => r.onchange = () => { diff = +r.value; if (demo) buildNitro(FM); updateSummary() }); // the live preview's nitro cells follow the difficulty
  document.querySelectorAll('input[name="cam"]').forEach(r => r.onchange = () => { camMode = +r.value; updateSummary() });
  document.querySelectorAll('[data-go]').forEach(b => b.onclick = function () { goStep(+this.dataset.go); this.blur() });
  $('back').onclick = function () { lobbyBack(); this.blur() }; $('go').onclick = function () { lobbyNext(); this.blur() };
  // the header logo goes back to the first step (Mode), like a game's title screen
  document.querySelector('.brand').onclick = function (e) { e.preventDefault(); goStep(0); this.blur() };
  $('fPrev').onclick = () => lobbyCycle(-1); $('fNext').onclick = () => lobbyCycle(1); $('tPrev').onclick = () => lobbyCycle(-1); $('tNext').onclick = () => lobbyCycle(1);
  // rivals: your picks or a random field every race, and a shuffle of the picks
  document.querySelectorAll('input[name="rivmode"]').forEach(r => r.onchange = () => { RIVR = +r.value; renderRivals() });
  document.querySelectorAll('input[name="rivn"]').forEach(r => r.onchange = () => { RIVC = +r.value; renderRivals() });
  $('rivShuffle').onclick = function () { shuffleRivals(); this.blur() };
  // a touch-only device (no mouse, no hover): the Two-player card warns that it needs a keyboard (Player 2 has no touch
  // controls), and stays open for a phone or tablet with one
  document.body.classList.toggle('touch-only', !matchMedia('(any-pointer: fine)').matches && !matchMedia('(any-hover: hover)').matches);
  initPlayers(); renderTint(); renderFish(); renderTracks(); renderTrackInfo(); renderInfo(sel); goStep(0); bindSnd();
  helpModal = new bootstrap.Modal($('help'));
  // help opens on the controls of the mode you picked (touch devices: touch controls) and the ladder of your difficulty
  $('help').addEventListener('show.bs.modal', () => { const m = matchMedia('(pointer: coarse)').matches ? 3 : FM ? (NP == 2 ? 2 : 1) : 0;
    renderHelp(); $('hc-'+m).checked = true; renderCtlHelp(m); $('hzd-'+diff).checked = true; renderLadder(diff) });
  $('help').addEventListener('shown.bs.modal', drawHelpMaps); document.querySelectorAll('#help [data-bs-toggle="pill"]').forEach(b => b.addEventListener('shown.bs.tab', drawHelpMaps));
  document.querySelectorAll('input[name="hctl"]').forEach(r => r.onchange = () => renderCtlHelp(+r.value));
  document.querySelectorAll('input[name="hzd"]').forEach(r => r.onchange = () => renderLadder(+r.value));
  $('hb').onclick = $('ph').onclick = function () { helpModal.show(); this.blur() };
  $('hzHelp').onclick = function () { bootstrap.Tab.getOrCreateInstance($('hl-hazards')).show(); helpModal.show(); this.blur() };
  $('rs').onclick = () => setPause(false); $('qt').onclick = quit; $('leaveStay').onclick = stayHere; $('leaveGo').onclick = leaveNow;  document.addEventListener('visibilitychange', () => { if (document.hidden) setPause(true) });
  // again: the same run or race; in a championship the round that is next (the same one after a loss)
  $('again').onclick = () => { if (CH) trkFix(); else if (TRK != startTrk) { buildTrack(startTrk); trkUI() } start() }; $('tomenu').onclick = toMenu;
  $('ld').onclick = () => $('gf').click(); $('gf').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) f.arrayBuffer().then(loadGLB) }; $('fl').onclick = () => { DF = !DF; preview() };
  let rz = 0; addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(drawThumbs) });
  // touch steering: drag anywhere, the ring follows the finger once it passes the edge
  {const pad = $('pad'), ring = $('ring'), knob = $('knob'); let id = null, ox = 0, oy = 0; const M = 22;
  pad.onpointerdown = e => { e.preventDefault(); window.focus(); id = e.pointerId; try { pad.setPointerCapture(id) } catch (_) {} ox = e.clientX; oy = e.clientY; ring.style.left = ox-50+'px'; ring.style.top = oy-50+'px'; ring.style.display = 'block'; knob.style.transform = 'translate(0,0)'; tIn.x = tIn.y = 0 };
  pad.onpointermove = e => { if (e.pointerId !== id) return; let dx = e.clientX-ox, dy = e.clientY-oy; const d = Math.hypot(dx, dy);
  if (d > M*1.6) { const k = (d-M*1.6)/d; ox += dx*k; oy += dy*k; dx = e.clientX-ox; dy = e.clientY-oy; ring.style.left = ox-50+'px'; ring.style.top = oy-50+'px' }
  tIn.x = clamp(dx/M, -1, 1); tIn.y = clamp(-dy/M, -1, 1); const kd = Math.hypot(dx, dy), kk = kd > 40 ? 40/kd : 1; knob.style.transform = `translate(${dx*kk}px,${dy*kk}px)` };
  pad.onpointerup = pad.onpointercancel = pad.onlostpointercapture = e => { if (e.pointerId !== id) return; id = null; tIn.x = tIn.y = 0; ring.style.display = 'none' }}
}
