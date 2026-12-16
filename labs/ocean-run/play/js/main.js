/* Ocean Run · boot + main loop (simulation, cameras, HUD, render with post-processing; split screen for two players). */
document.documentElement.dataset.theme = THEME;
worldTheme(); initUI(); preview();
decodeDraco(b64buf(DOLPHIN_B64)).then(T => prepDOL(T)).catch(e => console.warn('dolphin', e));

let last = performance.now(); const _look = new V3();
const tx = (e, s) => { if (e && e.textContent !== s) e.textContent = s };
// chase camera for one swimmer: [back, up, look ahead, fov (, look height)]. In Grand Race it leans with the fish through
// bends, like a rider, and looks into the turn; it rides just above the racers' middle depth and looks level down the
// track, so your fish, the nitro cells and the obstacles at that depth all line up across the middle of the screen
// (from higher up, things far ahead at your depth would seem to float above you)
function chase(c, r) { const vn = clamp(r.v/90, 0, 1), sh = (state == 'race' && !FM ? clamp(1-gap/14, 0, 1)*.5 : 0)+r.fl*.3,
  cv = FM ? (camMode ? [-11,2.3,9,72,.9] : [-7,1.05,12,64,.4]) : camMode ? [-12,4.8,7,76] : [-7,1.35,12,64]; // close enough that the fish fills the view (FISH_SC)
c.position.copy(r.g.position).addScaledVector(r.fT, cv[0]).addScaledVector(r.fB, cv[1]-r.y*.4).addScaledVector(r.fN, r.x*.4);
if (sh) c.position.add(new V3(Math.random()-.5, Math.random()-.5, Math.random()-.5).multiplyScalar(sh));
if (FM) { frame(r.p+(cv[2]+12)/LEN); _look.copy(_P).addScaledVector(_N, -r.x*.6).addScaledVector(_B, r.y*.6+cv[4]); c.up.copy(r.fB).addScaledVector(r.fN, -Math.tan(r.lean*.8)).normalize() }
else { _look.copy(r.g.position).addScaledVector(r.fT, cv[2]); c.up.copy(r.fB) }
c.lookAt(_look); c.fov = cv[3]+vn*16+Math.max(0, 1-innerWidth/innerHeight)*24 } // portrait phones get a taller view
// HUD for one swimmer (both layouts; fields a layout doesn't have are skipped)
function hudUpd(r, dt, thr) { const h = r.hud; if (!h) return; const rk = FM ? rank(r) : 0;
tx(h.lap, (r.td/1000).toFixed(2)+' KM'); tx(h.lv, FM ? 'RACE' : (lvl+1)+'/'+RUN_LV); tx(h.lp, Math.min(3, Math.floor(r.p)+1)+'/3'); tx(h.tm, fmt(raceT)); tx(h.sc, ''+Math.floor(r.score+r.ds)); tx(h.thr, Math.round(thr*100)+'%'); tx(h.spd, ''+Math.round(r.v*4.4));
// Grand Race: speed against full nitro speed (the mark is top speed), nitro tank in tenths
if (FM) { const sp = r.sp.s, top = (55+sp[0]*5)*.68, n = Math.ceil(r.nt*10-1e-6);
  h.tf.style.width = clamp(r.v/(top*nitroMul(sp)), 0, 1)*100+'%'; h.ncs.forEach((c, i) => c.classList.toggle('on', i < n)); tx(h.npct, Math.round(r.nt*100)+'%');
  h.nit.classList.toggle('is-on', !!r.boosting); h.nit.classList.toggle('is-empty', r.nt <= 0);
  tx(h.bl, r.boosting ? 'NITRO!' : r.nt <= 0 ? 'NITRO EMPTY — GRAB A CELL' : 'KM/H · HOLD '+(p2 ? CTL[r === p2 ? 1 : 0].k : 'ALT')+' FOR NITRO') }
else { h.bar.style.width = r.en*100+'%'; tx(h.bl, 'KM/H // BOOST') }
tx(h.sh, FM ? 'POSITION' : 'SHARK'); tx(h.pos, FM ? rk+' / '+RAC().length : Math.max(0, gap).toFixed(0)+' M'); h.pos.style.color = FM ? ['#ffd23a','#d7ecff','#ff9a4a','#ff4060'][Math.min(3, rk-1)] : gap < 20 ? '#ff3050' : '';
r.tT -= dt; tx(h.ts, r.tT > 0 ? r.toast+(r.combo > 4 ? '  ·  COMBO '+r.combo : '') : '');
if (h.intro) h.intro.classList.toggle('is-out', state != 'count'); // controls card: countdown only, gone at GO
// ability line in the gauge (lit while the ability is working) and the ink that blinds you for a moment
if (h.abl) { const [s, on] = abState(r); tx(h.abs, s); h.abl.classList.toggle('is-on', !!on) }
if (h.inkfx) h.inkfx.style.opacity = clamp((r.ink || 0)/1.6*1.4, 0, .94).toFixed(2);
// turn sign (from GO on): the sharpest bend ahead, its direction, and EASE OFF! when you are too fast to hold your line through it
if (h.turn) { nextTurn(r, dt); const t = r.tn, R = 1/Math.max(t.k, 1e-6), hot = t.hot, show = state == 'race' && !r.fin && (R < 170 || hot); h.turn.hidden = !show;
  if (show) { const side = Math.abs(t.x) > Math.abs(t.y)*.6;
    tx(h.tl, (R < 45 ? 'HAIRPIN ' : R < 100 ? 'SHARP ' : '')+(side ? (t.x > 0 ? 'RIGHT' : 'LEFT') : (t.y > 0 ? 'CLIMB' : 'DIVE')));
    tx(h.tdm, hot ? 'EASE OFF!' : t.m+' M'); h.turn.classList.toggle('is-hot', hot); h.ta.style.transform = 'rotate('+Math.atan2(t.x, t.y).toFixed(3)+'rad)' } } }

// the winner's celebration: one camera in front of the podium, looking back at the three fish and swinging slowly
// from side to side as it eases in; the place tags (1st, 2nd, 3rd) follow each fish on screen
const _tg = new V3();
function podiumCam(c) { const u = CEL[0].p, a = Math.sin(celT*.35)*.6, D = 11-Math.min(celT, 4)*.5; frame(u);
  c.position.copy(_P).addScaledVector(_T, Math.cos(a)*D).addScaledVector(_N, Math.sin(a)*D*.8).addScaledVector(_B, 2.1); _look.copy(_P).addScaledVector(_B, 1.9);
  c.up.copy(_B); c.lookAt(_look); c.fov = 58+Math.max(0, 1-innerWidth/innerHeight)*24; sl[0].material.uniforms.uV.value = 0; c.updateMatrixWorld();
  document.querySelectorAll('.celeb__tag').forEach((t, k) => { const r = CEL[k]; if (!r) return; _tg.copy(r.g.position).addScaledVector(r.fB, 1.15).project(c);
    const w = t.offsetWidth/2+8; t.style.left = clamp((_tg.x+1)/2*innerWidth, w, innerWidth-w).toFixed(1)+'px'; t.style.top = ((1-_tg.y)/2*innerHeight).toFixed(1)+'px'; t.style.opacity = _tg.z < 1 ? '' : 0 }) }
function loop(now) { requestAnimationFrame(loop); const dt = paused ? 0 : clamp((now-last)/1000, 0, .05); last = now; U.uT.value += dt;
if (state == 'count') { cd -= dt; $('cd').style.display = cd > 0 ? 'flex' : 'none'; $('cd').textContent = cd > CD_FROM ? '' : Math.ceil(cd); {const n = cd > CD_FROM ? 0 : Math.ceil(cd); if (n && n != AU.lb) { AU.lb = n; sfx('beep') }} if (cd <= 0) { state = 'race'; $('cd').style.display = 'flex'; $('cd').textContent = FM ? 'GO!' : 'RUN!'; sfx('go'); setTimeout(() => { if (state == 'race') $('cd').style.display = 'none' }, 700) } }
if (state == 'count') toolsUpd(0);
if (state == 'race') { raceT += dt; HU().forEach((h, i) => { if (state == 'race') { step(h, dt, p2 ? i : -1); collect(h, dt) } }); toolsUpd(dt);
  if (FM) { bump(RAC()); nitroUpd(dt, true); if (endT && raceT > endT && state == 'race') raceDone() } else { pl.bite = gap <= 0 ? (pl.bite || 0)+dt : 0; if (pl.bite > .7) over() } }
if (state != 'race' && NC.length) nitroUpd(dt, false);
if (state == 'lvl') { lvT += dt; if (lvT > 2.6) nextLevel() }
if (state == 'celeb' || state == 'won') celebUpd(dt); // the winner's podium (js/game.js), behind the results too
if (state == 'eaten') { pl.eT += dt; gap = Math.max(-9, gap-14*dt); pl.g.scale.setScalar(clamp(1-(-gap-1)/3, .02, 1)*pl.bs); $('cd').textContent = 'CHOMP!'; $('cd').style.display = pl.eT > .6 && !pl.shown ? 'flex' : 'none'; if (pl.eT > 3 && !pl.shown) { pl.shown = 1; $('res').style.display = 'flex' } }
// the start screen tours the track with no obstacles in the way
const thr = threat(); obsUpd(dt, thr); AIs.forEach(a => { if (state == 'race') aiStep(a, dt); place(a); tagUpd(a) }); if (state != 'menu') abFrame(dt);
if (state != 'menu') HU().forEach(h => { place(h); tagUpd(h); h.fl = Math.max(0, h.fl-dt*2) }); HU().forEach(h => { if (h.wk) wake(h, dt) });
if (shark) { shark.p = pl.p-(gap+8)/LEN; const k = Math.min(1, dt*1.5); shark.x += (pl.x-shark.x)*k; shark.y += (pl.y-shark.y)*k; place(shark) }
flash = Math.max(0, flash-dt*2); coinsUpd(dt, U.uT.value);
const c = cams[0], r = pl, cel = CEL.length && (state == 'celeb' || state == 'won'), duo = !!p2 && state != 'menu' && !cel;
if (state == 'menu') { const t = U.uT.value;
// Briefing step: a live preview of the chosen chase camera following your fish; every other step tours the track slowly
if (demo) { const d = demo; d.p += dt*d.v/LEN; d.x = Math.sin(t*.45)*3.5; d.vx = Math.cos(t*.45)*1.6; d.y = FM ? 0 : Math.sin(t*.31)*2.2;
  bend(d.p, d.kb); d.lean += (clamp(d.v*d.v*d.kb.x*.009, -.55, .55)-d.lean)*Math.min(1, 4*dt); place(d); chase(c, d); menuU = d.p%1; sl[0].material.uniforms.uV.value = .55 }
else { menuU = (menuU + dt*10/LEN)%1; frame(menuU + 45/LEN); _look.copy(_P); frame(menuU);
c.position.copy(_P).addScaledVector(_B, 2.2+Math.sin(t*.21)*1.2).addScaledVector(_N, Math.sin(t*.13)*3.5); c.up.copy(_B); c.lookAt(_look); c.fov = 64 }
const q = $('pv').getBoundingClientRect(), a = t*.4;
if (q.width > 0) { if (q.width != lw || q.height != lh) { lw = q.width; lh = q.height; r2.setSize(lw, lh, false); cam2.aspect = lw/lh; cam2.updateProjectionMatrix() }
const b = Math.cos(a*1.3)*4.8, e = Math.sin(a*1.3)*4.8; cam2.position.copy(r.g.position).addScaledVector(r.fN, b).addScaledVector(r.fT, e).addScaledVector(r.fB, 1.1); cam2.up.copy(r.fB); cam2.lookAt(r.g.position); r2.render(sc2, cam2) }
if (LS == 3) drawMap(0, $('trkMap'), [{u:menuU, c:INK[THEME].dot || rgb(TRACKS[TRK].c[1]), r:5}]) }
else if (state == 'eaten') { const a = .5+r.eT*.35, tp = r.g.position, tg = tp.clone().addScaledVector(r.fN, Math.sin(a)*15).addScaledVector(r.fT, -Math.cos(a)*9).addScaledVector(r.fB, 5+r.eT);
c.position.lerp(tg, 1-Math.exp(-dt*4)); if (flash > .3) c.position.add(new V3(Math.random()-.5, Math.random()-.5, Math.random()-.5).multiplyScalar(flash*.25));
c.up.copy(r.fB); c.lookAt(tp.clone().addScaledVector(r.fT, -4)); c.fov = 70; sl[0].material.uniforms.uV.value = 0 }
else if (cel) podiumCam(c);
else HU().forEach((h, i) => { chase(cams[i], h); sl[i].material.uniforms.uV.value = clamp(h.v/90, 0, 1); hudUpd(h, dt, thr) });
snowU.uSp.value = 8+(state == 'menu' ? (demo ? 85 : 0) : clamp(r.v/90, 0, 1)*170);
// the map lives in the score card; phones show it in its own small card instead (#mm2), so draw whichever is visible
if (state != 'menu') { const dots = [...AIs.map(a => ({u:a.p, c:hex(a.sp.c), r:4})), ...(shark ? [{u:shark.p, c:'#ff2040', r:5}] : []), ...(p2 ? [{u:p2.p, c:PCOL[1], r:5}] : []), {u:r.p, c:PCOL[0], r:5}];
  ['mm', 'mm2'].forEach(id => { const cv = $(id); if (cv && cv.offsetParent) drawMap(0, cv, dots) }) }
$('dg').style.opacity = state == 'race' ? clamp(1-gap/25, 0, 1)*(.65+.35*Math.sin(U.uT.value*14)) : 0;
PU.uA.value = state == 'menu' ? .1 : Math.max(...HU().map(h => clamp(h.v/90, 0, 1)*(h.boosting ? 1.6 : .8)))+(state == 'race' ? clamp(1-gap/20, 0, 1)*.8 : 0)+flash*1.5;
PU.uRes.value.set(rt.width, rt.height); PU.uSplit.value = duo ? 1 : 0;
// one view, or two side by side (P1 left, P2 right); each camera carries its own speed lines and marine snow.
// setRenderTarget() reads the target's viewport + scissor, so it is called again for every view.
const w = rt.width, hh = rt.height, hw = w/2|0; rt.scissorTest = true;
(duo ? [0, 1] : [0]).forEach(i => { const cam = cams[i], x = duo && i ? hw : 0, vw = duo ? (i ? w-hw : hw) : w; rt.viewport.set(x, 0, vw, hh); rt.scissor.set(x, 0, vw, hh); renderer.setRenderTarget(rt);
  // the live camera preview is centred in the Briefing step's frame: render a wider virtual image and show its left part
  const q = state == 'menu' && demo ? $('camview').getBoundingClientRect() : null;
  if (q && q.width > 0) { const fw = Math.max(vw, 2*(q.left+q.width/2)/innerWidth*vw); cam.aspect = fw/hh; cam.setViewOffset(fw, hh, 0, 0, vw, hh) }
  else { if (cam.view && cam.view.enabled) cam.clearViewOffset(); cam.aspect = vw/hh }
  cam.updateProjectionMatrix(); sl.forEach((s, k) => s.visible = (state != 'menu' || !!demo) && k == i); if (snow.parent !== cam) cam.add(snow); sky.position.copy(cam.position); renderer.render(scene, cam) });
renderer.setRenderTarget(null); renderer.render(pScene, pCam) }
requestAnimationFrame(loop);
