/* Ocean Run · championship and track locks. The Championship is a single-player Grand Race season over the eight
   tracks in order (round I to VIII) against three rivals, scored like a motorbike or car series: points for every
   finishing place, and only a win opens the next round (lose and you race that round again). Run & Escape opens a
   track as a start once a run reaches it. Both are kept per player name in cookies (js/profile.js), so a season can be
   picked up any time, even after the browser is closed. A quick Grand Race and a two-player race keep every track open. */
let CH = 0; // 1 = the Championship mode (a Grand Race: FM = 1, NP = 1)
const CH_PTS = [25, 18, 15, 12], CH_N = TRACKS.length; // points for 1st–4th, like a race series; one round per track

// ---- the season of the player on the Players step: cookie or_ch_<id> (the id from the name, see pid()). rv = the
// three rivals' fish (null until round I is first started: from then on the field and d = the difficulty are fixed
// until the season ends), res = one entry per round won: [your place, rival 1, 2, 3, your time in tenths, tries],
// tr = tries at the round being raced, s = seasons started, w = championships won ----
const chKey = () => 'or_ch_' + pid(plName(0));
function chGet() { const s = ckGet(chKey()); return s && Array.isArray(s.res) ? s : {res:[], rv:null, d:diff, tr:0, s:0, w:0} }
const chSave = s => ckSet(chKey(), s), chDone = s => s.res.length >= CH_N;
// the round to race next (round I again once a season is complete: starting it begins a new season)
const chNext = () => { const s = chGet(); return chDone(s) ? 0 : s.res.length };
// the season is under way: its rivals and difficulty can't change until it ends
const chLock = () => { if (!CH) return false; const s = chGet(); return !!s.rv && !chDone(s) };
// start() in js/game.js: a finished season makes way for a new one; round I fixes the field and the difficulty
function chBegin() { let s = chGet(); if (chDone(s)) s = {res:[], rv:null, d:diff, tr:0, s:s.s || 0, w:s.w || 0};
  if (!s.rv) { s.rv = rivalsNow(3); s.d = diff; s.tr = 0; s.s = (s.s || 0)+1 } diff = s.d; chSave(s) }
// a round raced (order = every racer in finishing order): a win banks the round's places and opens the next one
function chLog(order) { const s = chGet(), at = r => order.indexOf(r)+1, e = [at(pl), ...AIs.map(at)], rd = s.res.length;
  s.tr = (s.tr || 0)+1; const won = e[0] == 1, tries = s.tr;
  if (won) { s.res.push([...e, Math.round(pl.ft*10), s.tr]); s.tr = 0; if (chDone(s)) s.w = (s.w || 0)+1 }
  chSave(s); return {s, rd, won, tries, done:chDone(s), e} }
// standings: points per racer (k: 0 = you, 1–3 = the rivals), then wins and podiums to split a tie
function chTable(s) { const T = [0, 1, 2, 3].map(k => ({k, f:k ? (s.rv || [])[k-1] : sel, pts:0, w:0, pd:0})).filter(t => t.f != null);
  s.res.forEach(e => T.forEach(t => { const p = e[t.k]; t.pts += CH_PTS[p-1] || 0; if (p == 1) t.w++; if (p <= 3) t.pd++ }));
  return T.sort((a, b) => b.pts-a.pts || b.w-a.w || b.pd-a.pd || a.k-b.k) }
// the calendar strip (one chip per round: won, next, locked) and the standings table, on the Track step and the results
function chRounds(s) { const nx = chDone(s) ? -1 : s.res.length;
  return `<ol class="champ__rounds" aria-label="Season calendar">${TRACKS.map((t, i) => `<li class="al-corner al-ts-4 al-be-4${i < s.res.length ? ' is-done' : i == nx ? ' is-now' : ''}" title="Round ${ROMAN[i]} · ${titleCase(t.n)}${i < s.res.length ? ' · won' : i == nx ? ' · next' : ' · locked'}">${i < s.res.length ? '<i class="bi bi-trophy-fill" aria-hidden="true"></i>' : i == nx ? '' : '<i class="bi bi-lock-fill" aria-hidden="true"></i>'}<span>${ROMAN[i]}</span></li>`).join('')}</ol>` }
function chStandHtml(s) { return `<ol class="champ__table">${chTable(s).map((t, i) => `<li class="champ__row${t.k ? '' : ' is-me'}" style="--c:${['#ffd23a','#d7ecff','#ff9a4a','#ff4060'][i]}">
<span class="champ__pos">${i+1}</span><span class="champ__who"><b>${t.k ? titleCase(F[t.f].n) : esc(plName(0))}</b><small>${t.k ? 'Rival ' + t.k : 'You · ' + titleCase(F[sel].n)}</small></span>
<span class="champ__w"><b>${t.w}</b><small>${t.w == 1 ? 'win' : 'wins'}</small></span><span class="champ__pts"><b>${t.pts}</b><small>pts</small></span></li>`).join('')}</ol>` }
const CH_RULES = 'Points per round: ' + CH_PTS.join(' · ') + '. Only a win opens the next round.';
// Track step, Championship: the season so far (or how it works, before round I), with a two-click restart
function chPanel() { const B = $('chBox'); if (!B) return; B.hidden = !CH; if (!CH) return; const s = chGet(), done = chDone(s), on = !!s.rv;
  B.innerHTML = `<div class="champ__head"><div><p class="champ__eyebrow">Championship${s.s ? ' · season ' + s.s : ''}${s.w ? ' · <i class="bi bi-trophy-fill" aria-hidden="true"></i> ' + s.w + (s.w == 1 ? ' title' : ' titles') : ''}</p>
<h3 class="champ__title">${done ? 'Season complete: you are the champion!' : on ? 'Round ' + ROMAN[s.res.length] + ' of ' + ROMAN[CH_N-1] + (s.tr ? ' · try ' + (s.tr+1) : '') : 'A new season'}</h3></div>
${on ? `<button id="chReset" class="btn-lux al-corner al-ts-10 al-be-10 al-border al-border-1" type="button"><i class="bi bi-arrow-counterclockwise"></i> <span>Restart season</span></button>` : ''}</div>
${chRounds(s)}${on ? chStandHtml(s) : `<p class="champ__note">Eight rounds, one per track, against three rivals. The rivals and the difficulty you set before round I stay the same all season. Your season is saved, so you can come back to it any time.</p>`}
<p class="champ__rules">${done ? 'Start round I to begin a new season. ' : ''}${CH_RULES}</p>`;
  const b = $('chReset'); if (b) b.onclick = function () { if (!this.dataset.arm) { this.dataset.arm = 1; this.querySelector('span').textContent = 'Click again to restart'; setTimeout(() => { if (this.isConnected) { delete this.dataset.arm; this.querySelector('span').textContent = 'Restart season' } }, 3000); return }
    const o = chGet(); chSave({res:[], rv:null, d:diff, tr:0, s:o.s || 0, w:o.w || 0}); trkFix(); preview(); this.blur() } }

// ---- Run & Escape: the start tracks a player has opened (bit i = track i; track I is always open), in their own
// player cookie (p.ru, js/profile.js). Reaching a track's level in a run opens it ----
const runMask = () => { const p = PL[pid(plName(0))]; return ((p && p.ru) || 0) | 1 }, runOpen = i => !!(runMask() >> i & 1);
function runUnlock(i) { if (runOpen(i)) return false; const p = player(plName(0)); p.n = plName(0); p.ru = runMask() | 1 << i; savePlayer(p); return true }

// ---- which tracks can be picked: the round to race in a championship, the opened ones in Run & Escape, all of them
// in a quick Grand Race or a two-player race ----
const trkOpen = i => CH ? i == chNext() : !FM ? runOpen(i) : true;
// why a track is shut (the roster's line under its name), '' when it is open
const trkWhy = i => trkOpen(i) ? '' : CH ? (i < chGet().res.length ? 'Won' : 'Win round ' + ROMAN[i-1] + ' to unlock') : 'Reach it in a run to unlock';
// keep the chosen track one that can be raced (a mode, name or season change can shut it), then redraw the roster
function trkFix() { const t = trkOpen(TRK) ? TRK : CH ? chNext() : 0; if (t != TRK) buildTrack(t); renderTracks(); trkUI(); return t }
// Championship: your fish can't be one of the season's rivals
function chFixFish() { if (!chLock()) return; const rv = chGet().rv; if (rv.includes(sel)) sel = [...F.keys()].find(i => !rv.includes(i)) }
