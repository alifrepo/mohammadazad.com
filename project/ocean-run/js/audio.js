/* Ocean Run · audio, all synthesised with Web Audio (no sound files): the sound effects (points, nitro, hits, the
   countdown…) and, behind them, a natural ocean ambience: surf rolling in and washing out, a low far-off swell, and
   now and then seagulls in the distance. No instruments. */
const AU = {ctx:null, sfx:true, amb:true, sg:null, oc:null, lb:0}; // oc = the ocean ambience (ambBuild)
try { const q = JSON.parse(localStorage.getItem('cor_snd') || '{}'); if (q.s === false) AU.sfx = false; if (q.a === false) AU.amb = false } catch (e) {}
function auInit() { if (AU.ctx) return; const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { const c = AU.ctx = new C();
AU.sg = c.createGain(); AU.sg.gain.value = AU.sfx ? .8 : 0; AU.sg.connect(c.destination); AU.oc = ambBuild(c, c.destination); setInterval(ambTick, 250) } catch (e) { AU.ctx = null } }
['pointerdown','keydown','touchstart'].forEach(e => addEventListener(e, () => { auInit(); AU.ctx && AU.ctx.state == 'suspended' && AU.ctx.resume() }, true));
function tone(f, t0, d, ty, v, f2) { const c = AU.ctx, o = c.createOscillator(), g = c.createGain(); o.type = ty; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0+d); g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(.0001, t0+d); o.connect(g); g.connect(AU.sg); o.start(t0); o.stop(t0+d+.02) }
function sfx(k, a, b) { if (!AU.ctx || !AU.sfx) return; const t = AU.ctx.currentTime;
if (k == 'coin') { const f = [660,880,1175][b || 0]*Math.pow(2, Math.min(a || 0, 12)/12); tone(f, t, .12, 'sine', .25); tone(f*1.5, t+.07, .16, 'sine', .2) }
else if (k == 'bonus') [523,659,784].forEach((f, i) => tone(f, t+i*.07, .2, 'triangle', .22));
else if (k == 'hit') tone(180, t, .35, 'sawtooth', .3, 40); else if (k == 'nitro') { tone(520, t, .25, 'sawtooth', .1, 1400); tone(1040, t+.06, .22, 'sine', .14, 1700) }
else if (k == 'boost') { tone(160, t, .5, 'sawtooth', .14, 760); tone(320, t, .45, 'triangle', .08, 1300) }
else if (k == 'scrape') { tone(140, t, .3, 'sawtooth', .16, 55); tone(1900, t, .14, 'square', .04, 700) } else if (k == 'smash') tone(900, t, .15, 'square', .12, 200); else if (k == 'laser') tone(1400, t, .12, 'square', .14, 300); else if (k == 'tool') tone(300, t, .3, 'sawtooth', .18, 1000);
else if (k == 'beep') tone(440, t, .15, 'square', .12); else if (k == 'go') tone(880, t, .35, 'square', .14);
else if (k == 'level' || k == 'win') [523,659,784,1047].forEach((f, i) => tone(f, t+i*.12, .35, 'triangle', .25));
else if (k == 'over') [392,330,262,196].forEach((f, i) => tone(f, t+i*.18, .4, 'sawtooth', .2)) }

// ---- ocean ambience: built once (on any audio context, so it can also be rendered offline to measure) ----
// noise that loops without a seam (its last tenth of a second blends into its start): brown (deep: the surf's body and
// the far swell) or pink (brighter: the foam)
function noiseBuf(c, brown) { const sr = c.sampleRate, n = sr*5, F = sr/10|0, b = c.createBuffer(2, n, sr);
  for (let ch = 0; ch < 2; ch++) { const d = new Float32Array(n+F); let l = 0, b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < n+F; i++) { const w = Math.random()*2-1;
      if (brown) { l = (l+.02*w)/1.02; d[i] = l*3.5 }
      else { b0 = .99886*b0+w*.0555179; b1 = .99332*b1+w*.0750759; b2 = .969*b2+w*.153852; b3 = .8665*b3+w*.3104856; b4 = .55*b4+w*.5329522; b5 = -.7616*b5-w*.016898; d[i] = (b0+b1+b2+b3+b4+b5+b6+w*.5362)*.11; b6 = w*.115926 } }
    for (let i = 0; i < F; i++) { const t = i/F; d[i] = d[i]*t+d[n+i]*(1-t) }
    b.copyToChannel(d.subarray(0, n), ch) }
  return b }
// the graph: a low far-off swell under everything, and two surf layers a little left and right of centre, each rolling
// in and washing out on its own (ambSwell). Everything goes through out, whose level ambTick sets
function ambBuild(c, dest) {
  const nd = (type, f, q) => { const x = c.createBiquadFilter(); x.type = type; x.frequency.value = f; if (q) x.Q.value = q; return x },
    gn = v => { const g = c.createGain(); g.gain.value = v; return g }, pan = v => { const p = c.createStereoPanner(); p.pan.value = v; return p },
    brown = noiseBuf(c, 1), pink = noiseBuf(c, 0), loop = (buf, r) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = r; s.start(0, Math.random()*4); return s },
    A = {c, out:gn(0), nd, gn, pan};
  A.out.connect(dest);
  loop(brown, .8).connect(nd('lowpass', 140, .4)).connect(gn(.18)).connect(A.out);
  A.waves = [-.5, .5].map((p, k) => { const lp = nd('lowpass', 260, .3), bg = gn(.1), hp = nd('highpass', 2000), fl = nd('lowpass', 6500), fg = gn(0), pn = pan(p);
    loop(brown, .95+k*.08).connect(lp).connect(bg).connect(pn); loop(pink, 1).connect(hp).connect(fl).connect(fg).connect(pn); pn.connect(A.out);
    return {lp, bg, fg, next:c.currentTime+.5+k*4} });
  A.gullAt = c.currentTime+6+Math.random()*8; return A }
// one wave: it builds (louder and brighter) for 2–4 s, crests, then washes out over 3–5.5 s with a fizz of foam
function ambSwell(A, w, t) { const up = 2+Math.random()*1.8, top = t+up+.2+Math.random()*.5, end = top+3+Math.random()*2.5, pk = .5+Math.random()*.5, f = 700+Math.random()*700, low = .1,
    g = w.bg.gain, fr = w.lp.frequency, fo = w.fg.gain;
  g.setValueAtTime(low, t); g.linearRampToValueAtTime(pk, t+up); g.setValueAtTime(pk, top); g.linearRampToValueAtTime(low, end);
  fr.setValueAtTime(260, t); fr.exponentialRampToValueAtTime(f, t+up); fr.setValueAtTime(f, top); fr.exponentialRampToValueAtTime(260, end);
  fo.setValueAtTime(0, t); fo.setValueAtTime(0, t+up*.75); fo.linearRampToValueAtTime(.35*pk, top+.35); fo.linearRampToValueAtTime(0, end-.3);
  w.next = end+Math.random()*1.2 }
// seagulls far off: one bird (sometimes a second answering from elsewhere) calling 1–4 times, a "kee-ow" then shorter
// "kyow"s: a rasping, nasal tone that rises fast and falls, softened by distance
function ambGulls(A, t) { gullCall(A, t); if (Math.random() < .35) gullCall(A, t+.8+Math.random()*1.4) }
function gullCall(A, t) { const c = A.c, k = .85+Math.random()*.3, n = 1+(Math.random()*4|0), out = A.gn(.14+Math.random()*.1), pn = A.pan((Math.random()*2-1)*.85);
  out.connect(A.nd('lowpass', 3800, .5)).connect(pn).connect(A.out); let t0 = t;
  for (let i = 0; i < n; i++) { const d = i ? .2+Math.random()*.08 : .38+Math.random()*.1, o = c.createOscillator(), v = c.createOscillator(), vg = A.gn(18*k), g = A.gn(0);
    o.type = 'sawtooth'; o.frequency.setValueAtTime(1100*k, t0); o.frequency.linearRampToValueAtTime((i ? 1750 : 2050)*k, t0+d*.25); o.frequency.exponentialRampToValueAtTime((i ? 1250 : 1000)*k, t0+d);
    v.frequency.value = 26+Math.random()*12; v.connect(vg).connect(o.frequency);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(1, t0+.03); g.gain.setValueAtTime(1, t0+d*.55); g.gain.linearRampToValueAtTime(0, t0+d);
    o.connect(A.nd('bandpass', 1700*k, 1.4)).connect(g).connect(out); o.start(t0); v.start(t0); o.stop(t0+d+.05); v.stop(t0+d+.05);
    t0 += d+.08+Math.random()*.12 } }
// the level: a little louder on the start screen, softer in play so the effects stay clear, softer still while paused,
// and silent while the tab is hidden or the ambience is off
const ambLevel = () => !AU.amb || document.hidden ? 0 : typeof state == 'undefined' || state == 'menu' ? .22 : paused ? .11 : .15;
// four times a second: schedule the next waves and gulls a moment ahead, and ease the level to where it should be
function ambTick() { const A = AU.oc, c = AU.ctx; if (!A || c.state != 'running') return; const now = c.currentTime;
  A.waves.forEach(w => { if (w.next < now+1.5) ambSwell(A, w, Math.max(w.next, now+.05)) });
  if (A.gullAt < now+1) { ambGulls(A, Math.max(A.gullAt, now+.05)); A.gullAt = now+8+Math.random()*14 }
  A.out.gain.setTargetAtTime(ambLevel(), now, .8) }

function saveSnd() { try { localStorage.setItem('cor_snd', JSON.stringify({s:AU.sfx, a:AU.amb})) } catch (e) {} }
// every sound button on the page (menu header, in-game HUD, pause menu) reflects the same state
function auUpdUI() {
  document.querySelectorAll('.sba').forEach(b => { b.innerHTML = '<i class="bi bi-water"></i><span class="visually-hidden">Ocean sounds</span>'; b.classList.toggle('is-off', !AU.amb); b.setAttribute('aria-pressed', AU.amb); b.title = 'Ocean sounds (M): ' + (AU.amb ? 'on' : 'off') });
  document.querySelectorAll('.sbs').forEach(b => { b.innerHTML = '<i class="bi bi-' + (AU.sfx ? 'volume-up' : 'volume-mute') + '"></i><span class="visually-hidden">Sound effects</span>'; b.classList.toggle('is-off', !AU.sfx); b.setAttribute('aria-pressed', AU.sfx); b.title = 'Sound effects (O): ' + (AU.sfx ? 'on' : 'off') });
}
function togAmb() { auInit(); AU.amb = !AU.amb; saveSnd(); auUpdUI(); ambTick() }
function togSfx() { auInit(); AU.sfx = !AU.sfx; AU.sg && AU.sg.gain.setTargetAtTime(AU.sfx ? .8 : 0, AU.ctx.currentTime, .05); saveSnd(); auUpdUI() }
function bindSnd() { document.querySelectorAll('.sba').forEach(b => b.onclick = function () { togAmb(); this.blur() }); document.querySelectorAll('.sbs').forEach(b => b.onclick = function () { togSfx(); this.blur() }); auUpdUI() }
