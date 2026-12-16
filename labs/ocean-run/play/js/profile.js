/* Ocean Run · players: the names of who is playing, each player's own scores and history, and the records across
   every player on this device, all kept in cookies so they last until the cookies are cleared; the Players step of the
   start screen (who is playing, their log and the hall of fame); and the name plate over each player's fish in Grand Race. */

// ---- cookies: browsers cap a cookie's life at about 400 days, so every visit writes them again ----
const CK_AGE = 400*86400, CK_PATH = location.pathname.replace(/[^/]*$/, '') || '/';
function ckGet(k) { const m = document.cookie.match('(?:^|; )' + k + '=([^;]*)'); try { return m ? JSON.parse(decodeURIComponent(m[1])) : null } catch (_) { return null } }
function ckSet(k, v) { document.cookie = k + '=' + encodeURIComponent(JSON.stringify(v)) + '; max-age=' + CK_AGE + '; path=' + CK_PATH + '; SameSite=Lax' + (location.protocol == 'https:' ? '; Secure' : '') }
const ckDel = k => document.cookie = k + '=; max-age=0; path=' + CK_PATH;
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const cleanName = s => String(s || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);

// ---- who is playing: NAMES = the names typed for player 1 and player 2 (or_names); '' plays as Player 1 / Player 2 ----
const NAMES = [0, 1].map(i => cleanName((ckGet('or_names') || [])[i]));
const saveNames = () => ckSet('or_names', NAMES), plName = i => NAMES[i] || 'Player ' + (i+1);

// ---- players: each one who has finished a run or race keeps a cookie of their own (or_p_<id>, the id from the name,
// any case): n = name, b = Run & Escape best (bf = its fish), t = best Grand Race time per track, u / r / w = runs /
// races / race wins, and h = the last H_MAX results, newest first, as [time (s), mode (0 run, 1 race, 2 two-player
// race), fish, track, score or time in tenths (0 = DNF), level reached or position, racers]. or_pl lists them, the
// last one to play first, up to P_MAX players (one more drops the log of whoever played least recently) ----
const P_MAX = 16, H_MAX = 12, PL = {};
const pid = n => { let h = 5381; for (const ch of n.toLowerCase()) h = Math.imul(h, 33) ^ ch.codePointAt(0); return (h >>> 0).toString(36) };
let PL_IDX = (ckGet('or_pl') || []).filter(id => { const p = ckGet('or_p_' + id); if (p && p.n && Array.isArray(p.h)) { PL[id] = p; return true } return false });
const player = n => PL[pid(n)] || (PL[pid(n)] = {n, b:0, bf:-1, t:{}, u:0, r:0, w:0, h:[]}), players = () => PL_IDX.map(id => PL[id]);
function savePlayer(p) { const id = pid(p.n); PL_IDX = [id, ...PL_IDX.filter(x => x != id)];
  while (PL_IDX.length > P_MAX) { const old = PL_IDX.pop(); ckDel('or_p_' + old); delete PL[old] } ckSet('or_p_' + id, p); ckSet('or_pl', PL_IDX) }
// the first version kept one record per mode (or_rec): it becomes the log of whoever set it
{ const o = ckGet('or_rec'); if (o) { const mv = (n, f) => { const p = player(cleanName(n) || 'Player 1'); f(p); savePlayer(p) };
  if (o.run && o.run.s > 0) mv(o.run.n, p => { if (o.run.s > p.b) { p.b = o.run.s; p.bf = o.run.f } });
  if (o.race) for (const k in o.race) mv(o.race[k].n, p => { if (!p.t[k] || o.race[k].t < p.t[k]) p.t[k] = o.race[k].t });
  ckDel('or_rec') } }
if (NAMES.some(Boolean)) saveNames(); PL_IDX.forEach(id => ckSet('or_p_' + id, PL[id])); if (PL_IDX.length) ckSet('or_pl', PL_IDX);
// the records across every player on this device
const topRun = () => players().reduce((a, p) => p.b > (a ? a.s : 0) ? {s:p.b, n:p.n, f:p.bf} : a, null);
const topRace = ti => players().reduce((a, p) => p.t[ti] && (!a || p.t[ti] < a.t) ? {t:p.t[ti], n:p.n} : a, null);

// ---- logging a result (player i): their history, counts and best; returns what the results show: who, pb = a new
// personal best, best, rec = the record across players afterwards, nw = this result set it ----
const now = () => Math.floor(Date.now()/1000), keep = (p, e) => { p.h.unshift(e); if (p.h.length > H_MAX) p.h.length = H_MAX };
function logRun(i, s, fish, ti, lv) { const prev = topRun(), p = player(plName(i)); p.n = plName(i); p.u++; const pb = s > p.b; if (pb) { p.b = s; p.bf = fish }
  keep(p, [now(), 0, fish, ti, s, lv, 0]); savePlayer(p); return {who:p.n, pb, best:p.b, rec:topRun(), nw:pb && (!prev || s > prev.s)} }
function logRace(i, m, fish, ti, t, pos, n) { const prev = topRace(ti), p = player(plName(i)); p.n = plName(i); p.r++; if (pos == 1) p.w++;
  const pb = !!t && (!p.t[ti] || t < p.t[ti]); if (pb) p.t[ti] = Math.round(t*10)/10;
  keep(p, [now(), m, fish, ti, t ? Math.round(t*10) : 0, pos, n]); savePlayer(p); return {who:p.n, pb, best:p.t[ti] || 0, rec:topRace(ti), nw:pb && (!prev || t < prev.t)} }
// the results' record lines: your best (gold when this result beat it) and the record across every player here (one
// line when it is yours). race = a track time (else a Run & Escape score)
const recLine = (lbl, v, n, nw) => `<p class="results__rec${nw ? ' is-new' : ''}"><i class="bi bi-trophy${nw ? '-fill' : ''}" aria-hidden="true"></i><span>${lbl}</span><b>${v}</b>${n ? `<small>${esc(n)}</small>` : ''}</p>`;
function recLines(L, race) { const f = v => race ? fmt(v) : v.toLocaleString('en-US'), R = L.rec, rv = R && (race ? R.t : R.s), RL = race ? 'Track record' : 'High score';
  if (!L.best) return R ? recLine(RL, f(rv), R.n) : '';
  if (R && pid(R.n) == pid(L.who)) return recLine(L.nw ? 'New ' + RL.toLowerCase() : RL, f(rv), L.who, L.nw);
  return recLine(L.pb ? 'New personal best' : race ? 'Your best time' : 'Your best', f(L.best), L.who, L.pb) + (R ? recLine(RL, f(rv), R.n) : '') }

// ---- 02 Players step: the name fields (P2 only in a two-player race), names played before to pick from, and the log
// of whoever is picked (WHO: 0 = P1, 1 = P2) or the hall of fame (LOGV) ----
let WHO = 0, LOGV = 0;
const fishN = f => f >= 0 && F[f] ? titleCase(F[f].n) : '', trkN = t => TRACKS[t] ? titleCase(TRACKS[t].n) : '';
function ago(ts) { const d = now()-ts; return d < 60 ? 'just now' : d < 3600 ? (d/60|0) + ' min ago' : d < 86400 ? (d/3600|0) + ' h ago' : d < 7*86400 ? (d/86400|0) + (d < 2*86400 ? ' day ago' : ' days ago')
  : new Date(ts*1000).toLocaleDateString(undefined, {day:'numeric', month:'short', year:'numeric'}) }
function renderWho() { const duo = duoOn(); $('who2').hidden = !duo; if (!duo) WHO = 0; $('h-who').textContent = duo ? 'Who\'s racing?' : 'Who\'s playing?';
  [0, 1].forEach(i => { const f = $('pn'+(i+1)); if (document.activeElement !== f) f.value = NAMES[i] }); renderKnown(); renderLog() }
// names played before (the last to play first), the other player's name left out; the one in use is lit
function renderKnown() { const duo = duoOn();
  [0, 1].forEach(i => { const me = pid(plName(i)), other = duo ? pid(plName(1-i)) : '', L = players().filter(p => pid(p.n) != other).slice(0, 8);
    $('known'+(i+1)).innerHTML = L.length ? `<span class="who__lbl">Played before</span>` + L.map(p => `<button type="button" class="who__chip al-corner al-ts-6 al-be-6${pid(p.n) == me ? ' is-on' : ''}" data-i="${i}" data-n="${esc(p.n)}">${esc(p.n)}</button>`).join('') : '' }) }
function setName(i, n) { NAMES[i] = cleanName(n); saveNames(); WHO = i; const f = $('pn'+(i+1)); if (document.activeElement !== f) f.value = NAMES[i]; renderKnown(); renderLog(); updateSummary() }
function renderLog() { const duo = duoOn(), B = $('logBody');
  $('logWho').innerHTML = duo && !LOGV ? [0, 1].map(i => `<button type="button" class="who__chip al-corner al-ts-6 al-be-6${i == WHO ? ' is-on' : ''}" data-who="${i}" style="--pc:${PCOL[i]}"><b>P${i+1}</b> ${esc(plName(i))}</button>`).join('') : '';
  if (LOGV) { const top = players().filter(p => p.b > 0).sort((a, b) => b.b-a.b).slice(0, 5), recs = TRACKS.map((t, i) => [i, topRace(i)]).filter(x => x[1]);
    B.innerHTML = `<p class="log__h">Run &amp; Escape · top scores</p>` + (top.length ? `<ol class="log__fame">${top.map((p, k) => `<li><span class="log__rank">${k+1}</span><span><b>${esc(p.n)}</b><small>${fishN(p.bf)}</small></span><em>${p.b.toLocaleString('en-US')}</em></li>`).join('')}</ol>` : '<p class="log__empty">No run finished yet.</p>')
      + `<p class="log__h">Grand Race · track records</p>` + (recs.length ? `<ol class="log__fame">${recs.map(([i, r]) => `<li><span class="log__rank"><i class="bi bi-flag" aria-hidden="true"></i></span><span><b>${trkN(i)}</b><small>${esc(r.n)}</small></span><em>${fmt(r.t)}</em></li>`).join('')}</ol>` : '<p class="log__empty">No race finished yet.</p>');
    return }
  const n = plName(WHO), p = PL[pid(n)];
  if (!p) { B.innerHTML = `<h3 class="log__name">${esc(n)}</h3><p class="log__empty">${NAMES[WHO] ? 'A new name: no results yet.' : 'No results yet.'} Finish a run or a race and its result lands here, with your best scores.</p>`; return }
  const T = TRACKS.map((t, i) => [i, p.t[i]]).filter(x => x[1]);
  B.innerHTML = `<h3 class="log__name">${esc(p.n)}</h3>
<dl class="log__tiles"><div><dt>High score</dt><dd>${p.b ? p.b.toLocaleString('en-US') : '—'}</dd><small>${p.b ? 'Run & Escape · ' + fishN(p.bf) : 'Run & Escape'}</small></div>
<div><dt>Race wins</dt><dd>${p.w}<small> / ${p.r}</small></dd><small>${p.r == 1 ? '1 race' : p.r + ' races'}</small></div><div><dt>Runs</dt><dd>${p.u}</dd><small>Run &amp; Escape</small></div></dl>`
    + (T.length ? `<p class="log__h">Best race times</p><dl class="log__times">${T.map(([i, t]) => `<div><dt>${trkN(i)}</dt><dd>${fmt(t)}</dd></div>`).join('')}</dl>` : '')
    + `<p class="log__h">Recent results</p>` + (p.h.length ? `<ol class="log__hist">${p.h.map(([ts, m, f, ti, v, x, nn]) => { const run = !m;
      return `<li class="log__row${run ? '' : x == 1 ? ' is-win' : ''}"><i class="bi ${run ? 'bi-lightning-charge' : m == 2 ? 'bi-people' : 'bi-trophy'}" aria-hidden="true"></i>
<span><b>${run ? v.toLocaleString('en-US') + ' pts · level ' + x + ' / ' + RUN_LV : ord(x) + ' of ' + nn + ' · ' + (v ? fmt(v/10) : 'DNF')}</b><small>${[run ? 'Run & Escape' : m == 2 ? 'Two-player race' : 'Grand Race', fishN(f), trkN(ti)].filter(Boolean).join(' · ')}</small></span><time>${ago(ts)}</time></li>` }).join('')}</ol>`
      : '<p class="log__empty">No results yet.</p>') }
function initPlayers() {
  [0, 1].forEach(i => { const f = $('pn'+(i+1)); f.oninput = () => setName(i, f.value); f.onfocus = () => { if (WHO != i) { WHO = i; renderLog() } }; f.onblur = () => f.value = NAMES[i] });
  document.querySelector('.who').onclick = e => { const b = e.target.closest('[data-n]'); if (b) setName(+b.dataset.i, b.dataset.n) };
  $('logWho').onclick = e => { const b = e.target.closest('[data-who]'); if (b) { WHO = +b.dataset.who; renderLog() } };
  document.querySelectorAll('input[name="logv"]').forEach(r => r.onchange = () => { LOGV = +r.value; renderLog() }) }

// ---- name plates (Grand Race): a sprite over each racer's fish (it always faces the camera, in both halves of a split
// screen), in the theme's own type: a player's name in the accent (or the player's colour c with two players), and an AI
// rival's fish name muted (ai), so your own plate stands out. Small: about a third of a metre tall at the fish ----
function nameTag(s, c, ai) { const cs = getComputedStyle(document.documentElement), C = isClassic(), v = k => cs.getPropertyValue(k).trim(),
    acc = ai ? 'rgba(220,232,240,.38)' : c || v('--or-accent') || '#c9a86a', ink = ai ? 'rgba(232,240,246,.82)' : c || v('--or-ink') || '#fff',
    cv = document.createElement('canvas'), g = cv.getContext('2d'), txt = C ? s : s.toUpperCase(),
    font = C ? `italic 600 56px ${v('--or-font-display') || 'serif'}` : `700 38px ${v('--or-font-display') || 'monospace'}`, ls = C ? 0 : 4;
  g.font = font; g.letterSpacing = ls + 'px'; const W = Math.ceil(g.measureText(txt).width)+64, H = 96, ch = 14, k = 16; cv.width = W; cv.height = H+ch;
  // the game's panel shape (top-start and bottom-end corners cut) with a small pointer down to the fish
  g.beginPath(); g.moveTo(k+2, 2); g.lineTo(W-2, 2); g.lineTo(W-2, H-k); g.lineTo(W-k, H-2); g.lineTo(W/2+ch, H-2); g.lineTo(W/2, H-2+ch-2); g.lineTo(W/2-ch, H-2); g.lineTo(2, H-2); g.lineTo(2, k+2); g.closePath();
  g.fillStyle = `rgba(${C ? '5,15,26' : '2,6,12'},${ai ? .55 : .72})`; g.fill(); g.lineWidth = 3; g.strokeStyle = acc; if (!C && !ai) { g.shadowColor = acc; g.shadowBlur = 12 } g.stroke(); g.shadowBlur = 0;
  g.font = font; g.letterSpacing = ls + 'px'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ink; if (!C && !ai) { g.shadowColor = acc; g.shadowBlur = 10 } g.fillText(txt, W/2+ls/2, H/2+(C ? 2 : 1));
  const t = new THREE.CanvasTexture(cv); t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({map:t, transparent:true, depthWrite:false, fog:false})), h = ai ? .26 : .3; sp.scale.set(h*cv.width/cv.height, h, 1); sp.userData.s0 = sp.scale.clone(); sp.renderOrder = 5; sp.visible = false; scene.add(sp); return sp }
function dropTag(r) { const t = r.tag; if (!t) return; scene.remove(t); t.material.map.dispose(); t.material.dispose(); r.tag = null }
// every frame: just over the fish while a race is on (close to it, so the plate stays under the low camera's view down
// the track). A rival's plate grows with its distance from the nearest player along the track (up to 4× by 32 m), so
// it stays readable ahead of you, and fades out between 50 m and 120 m
function tagUpd(r) { const t = r.tag; if (!t) return; let o = 1, k = 1;
  if (!isHu(r)) { const d = Math.min(...HU().map(h => Math.abs(wrapS(r.p-h.p))*LEN)); o = clamp(1-(d-50)/70, 0, 1); k = clamp((d+8)/10, 1, 4); t.material.opacity = o }
  t.visible = PLAY.includes(state) && o > .02; if (!t.visible) return;
  t.scale.copy(t.userData.s0).multiplyScalar(k); t.position.copy(r.g.position).addScaledVector(r.fB, .58*FISH_SC+t.scale.y*.5) }
