/* Ocean Run · fish abilities (ab on a fish, names and texts in ABIL in js/config.js). All are passive or automatic, so
   they need no keys, and they work the same for players and AI rivals, in both modes. The movement code in js/game.js
   reads the multipliers below and calls abUpd (every frame), abSonar (steering help), abTouch / abHurt (an obstacle
   touches you) and abNear (you pass one close). The main loop calls abFrame for what spans racers: Apex fear and the
   ink clouds. */
const isHu = r => r === pl || r === p2;
function abSay(r, t, s) { if (!isHu(r)) return; r.toast = t; r.tT = 1.3; if (s) sfx(s) }

// ---- what the movement code reads every frame ----
const abGrip = r => r.ab == 'current' ? .75 : 1;                                   // Current rider: bends pull 25% less
const abWall = r => r.ab != 'current';                                             // Current rider: the wall costs no speed
const abTop = r => (r.fx > 0 ? 1.1 : 1)*(r.drf ? 1.08 : 1)*(r.sail ? 1.06 : 1)*(r.fear ? .95 : 1); // Colour flash, Slipstream, Sail trim, a great white's Apex fear
const abAcc = r => r.spr > 0 ? 3 : 1;                                              // Flats sprint after a hit
const abDrain = r => r.ab == 'endure' ? .7 : 1;                                    // Warm blood: nitro and boost last longer
const abReach = r => r.ab == 'reach' ? 1.6 : 1;                                    // Hunter's reach: pickups from further away
const abK = r => r.ab == 'reflex' ? 2 : 1;                                         // Lightning reflex: steering answers faster
const abShark = r => r.ab == 'fear' ? .94 : 1;                                     // Apex fear: the Mega Shark hangs back
const abHitR = r => r.ab == 'draft' ? .62 : .9;                                    // Slipstream: the slim body grazes past
const abKeep = r => { const k = DF2[diff].hit; return r.ab == 'armor' ? 1-(1-k)/3 : k }; // Armour plates: a third of the loss
const abStiff = r => r.ab == 'armor';                                              // Armour plates: racers can't shove it

// ---- every frame, for every racer with an ability ----
function abUpd(r, dt) { if (!r.ab) return;
  r.fx = Math.max(0, (r.fx || 0)-dt); r.fcd = Math.max(0, (r.fcd || 0)-dt); r.spr = Math.max(0, (r.spr || 0)-dt); r.rcd = Math.max(0, (r.rcd || 0)-dt); r.rl = Math.max(0, (r.rl || 0)-dt);
  // Slipstream: 3–25 m behind another racer and within 4 m of its line
  if (r.ab == 'draft') r.drf = FM && RAC().some(o => { if (o === r) return false; const du = wrapS(o.p-r.p)*LEN; return du > 3 && du < 25 && Math.hypot(o.x-r.x, o.y-r.y) < 4 });
  // Seafloor ghost: hidden while low near the floor and the camouflage lasts (3 s); it refills in 6 s, and needs a quarter to start again
  if (r.ab == 'burrow') { r.hid = r.y < -5.5 && r.bur > 0 && (r.hid || r.bur > .25); r.bur = clamp(r.bur+(r.hid ? -dt/3 : dt/6), 0, 1);
    if (r.hid && !r.wasHid) abSay(r, 'HIDDEN ON THE SEAFLOOR', 'tool'); r.wasHid = r.hid }
  // Ink jet: nitro (Grand Race) or boost (Run & Escape) leaves a cloud every 0.3 s
  if (r.ab == 'ink' && r.boosting) { if ((r.inkD = (r.inkD || 0)-dt) <= 0) { r.inkD = .3; inkDrop(r) } } else r.inkD = 0;
  // Sail trim: no bend tighter than 260 m here or 25 m ahead for 1.2 s raises the sail; the next bend lowers it
  if (r.ab == 'sail') { const k = u => (bend(u, _bs), Math.hypot(_bs.x, _bs.y*.35)), straight = Math.max(k(r.p), k(r.p+25/LEN)) < 1/260;
    r.sst = straight ? (r.sst || 0)+dt : 0; const up = r.sst > 1.2; if (up && !r.sail) abSay(r, 'SAIL UP +6%'); r.sail = up }
  abLook(r, dt) }
const _bs = {x:0, y:0};
// the depth a Grand Race racer holds (racers keep to the canyon's middle, js/game.js depth()): a flounder with camouflage
// left drops to the floor by itself when a hazard is 8–60 m ahead, and comes back up once it has passed
const abDive = r => r.ab == 'burrow' && (r.hid || r.bur > .4) && OB.some(o => { const du = wrapS(o.u-r.p)*LEN; return o.k > .9 && du > (r.hid ? -6 : 8) && du < 60 }) ? -7.2 : 0;

// ---- Echolocation: a nudge away from hazards up to 20 m ahead, or towards a gate's gap; returns [x, y] to add to the steering ----
function abSonar(r) { if (r.ab != 'sonar') return [0, 0]; let sx = 0, sy = 0;
  for (const o of OB) { if (o.k < .9) continue;
    if (o.ty == 4) { const du = wrapS(o.u-r.p)*LEN; if (du > 0 && du < 40) { const w = .7*(1-du/40); sx += clamp((o.hx-r.x)*.4, -1, 1)*w; sy += clamp((o.hy-r.y)*.4, -1, 1)*w } continue }
    obsDist(o, r); _v.copy(r.g.position).sub(_c); const dd = _v.length();
    if (dd < 20 && _v.dot(r.fT) < 0) { const w = .7*(1-dd/20); sx += clamp(-_v.dot(r.fN), -1, 1)*w; sy += clamp(_v.dot(r.fB), -1, 1)*w } }
  r.son = Math.abs(sx)+Math.abs(sy) > .15; return [clamp(sx, -.8, .8), clamp(sy, -.8, .8)] }

// ---- every frame, across racers: Apex fear (who is near a great white) and the ink clouds ----
function abFrame(dt) { const R = state == 'race' ? RAC() : [], W = R.filter(o => o.ab == 'fear');
  R.forEach(r => { const f = W.some(o => o !== r && Math.abs(wrapS(o.p-r.p))*LEN < 10 && Math.hypot(o.x-r.x, o.y-r.y) < 6);
    if (f && !r.fear) abSay(r, 'GREAT WHITE CLOSE −5%'); r.fear = f });
  W.forEach(o => o.scare = R.some(r => r.fear && r !== o));
  inkUpd(dt) }

// ---- obstacles ----
// an obstacle touches r: returns false when an ability turns the impact into something else
function abTouch(r, o) {
  if (r.ab == 'smash' && o.ty == 0) { o.pr = 2; o.on = false; o.k = Math.min(o.k, .89); r.hit = .3; if (isHu(r)) FM ? add(r, 25, 'SMASH') : abSay(r, 'SMASH', 'smash'); return false } // points in Grand Race only
  if (r.ab == 'roll' && r.rcd <= 0) { r.rcd = 8; r.rl = .6; r.hit = .8; abSay(r, 'BARREL ROLL!', 'boost'); return false }
  return true }
// after an impact that counted
function abHurt(r) { if (r.ab == 'sprint') { r.spr = 2; abSay(r, 'FLATS SPRINT ×3') } else if (r.ab == 'armor') abSay(r, 'ARMOUR HELD') }
// passing an obstacle close without touching it (d = gap to its surface)
function abNear(r, d) { if (r.ab == 'flash' && d >= abHitR(r) && d < 2.1 && r.fcd <= 0 && r.hit <= 0) { r.fx = 1.5; r.fcd = 1.5; abSay(r, 'COLOUR FLASH +10%', 'boost') } }

// ---- colour cues: the mahi-mahi flashes electric blue, the hidden flounder fades into the floor ----
const FLASH_C = [new THREE.Color(0x1e6fff), new THREE.Color(0x8fe3ff)], WHITE = new THREE.Color(0xffffff), _ca = new THREE.Color();
function abLook(r, dt) { if (r.ab != 'flash' && r.ab != 'burrow') return; const u = r.g.userData.uni;
  if (!r.c0) { r.c0 = (u.uCol || u.uBack).value.clone(); r.c1 = u.uFlank && u.uFlank.value.clone() }
  const want = r.ab == 'flash' ? r.fx/1.5 : r.hid ? 1 : 0; r.lk = (r.lk || 0)+(want-(r.lk || 0))*Math.min(1, dt*10);
  if (u.uCol) { if (r.ab == 'flash') u.uCol.value.copy(r.c0).lerp(WHITE, r.lk); else u.uCol.value.copy(r.c0).multiplyScalar(1-.75*r.lk); return }
  const sand = _ca.fromArray(TRACKS[TRK].cl.sand);
  u.uBack.value.copy(r.c0).lerp(r.ab == 'flash' ? FLASH_C[0] : sand, r.lk); u.uFlank.value.copy(r.c1).lerp(r.ab == 'flash' ? FLASH_C[1] : sand, r.lk) }

// ---- the HUD line: icon, name and what the ability is doing ----
function abState(r) { const p = n => Math.round(n*100)+'%';
  switch (r.ab) {
    case 'flash': return r.fx > 0 ? ['BURST +10%', 1] : r.fcd > 0 ? ['RECHARGING', 0] : ['FIND A NEAR MISS', 0];
    case 'sprint': return r.spr > 0 ? ['SPRINTING ×3', 1] : ['READY AFTER A HIT', 0];
    case 'draft': return r.drf ? ['IN THE SLIPSTREAM', 1] : [FM ? 'TUCK IN BEHIND A RIVAL' : 'SLIM BODY', 0];
    case 'ink': return r.boosting ? ['INKING', 1] : [FM ? 'FIRE NITRO TO INK' : 'BOOST TO INK', 0];
    case 'burrow': return r.hid ? ['HIDDEN · '+p(r.bur), 1] : r.bur < 1 ? ['RECHARGING · '+p(r.bur), 0] : [FM ? 'DIVES WHEN A HAZARD IS NEAR' : 'SWIM LOW TO HIDE', 0];
    case 'roll': return r.rl > 0 ? ['ROLLING', 1] : r.rcd > 0 ? ['RECHARGING · '+Math.ceil(r.rcd)+' S', 0] : ['READY', 0];
    case 'sail': return r.sail ? ['SAIL UP +6%', 1] : ['WAITING FOR A STRAIGHT', 0];
    case 'endure': return r.boosting ? ['SLOW DRAIN', 1] : ['ALWAYS ON', 0];
    case 'sonar': return r.son ? ['STEERING YOU CLEAR', 1] : ['LISTENING', 0];
    case 'fear': return !FM ? ['SHARK −6%', 0] : r.scare ? ['RIVALS SLOWED', 1] : ['NO ONE CLOSE', 0];
    default: return ['ALWAYS ON', 0] } }
const abChip = r => r.ab ? `<div class="abl" title="${ABIL[r.ab].d}"><i class="bi ${ABIL[r.ab].ic}" aria-hidden="true"></i><b class="abl__n">${ABIL[r.ab].n}</b><span class="abl__s"></span></div>` : '';

// ---- Ink jet: clouds left behind the squid; anyone who swims into one is slowed and blinded for a moment ----
const CLOUDS = [], INK_N = 48, inkPos = new Float32Array(INK_N*3), inkI = new Float32Array(INK_N*2), inkGeo = new THREE.BufferGeometry();
inkGeo.setAttribute('position', new THREE.BufferAttribute(inkPos, 3)); inkGeo.setAttribute('aI', new THREE.BufferAttribute(inkI, 2));
// aI = [radius in metres, opacity]; dark ink in Classic, a violet cloud with a magenta rim in Cyber. A cloud fades out
// as a camera gets within a few metres, so the squid's own chase camera never swims through it (contact is shown by
// the HUD's ink overlay instead)
const inkMat = new THREE.ShaderMaterial({uniforms:{uCy:{value:0}, uT:U.uT}, transparent:true, depthWrite:false,
  vertexShader:'attribute vec2 aI;varying vec2 vI;varying float vZ;void main(){vI=aI;vec4 mv=modelViewMatrix*vec4(position,1.);vZ=-mv.z;gl_PointSize=aI.x*1100./vZ;gl_Position=projectionMatrix*mv;}',
  fragmentShader:'uniform float uCy,uT;varying vec2 vI;varying float vZ;void main(){vec2 q=gl_PointCoord-.5;float d=length(q)*2.+.12*sin(atan(q.y,q.x)*5.+uT*1.7+vI.x*3.);if(d>1.)discard;'
    + 'float a=(1.-smoothstep(.3,1.,d))*vI.y*smoothstep(4.,11.,vZ);vec3 c=mix(vec3(.035,.03,.05),vec3(.12,.02,.18),uCy)+uCy*vec3(1.,.17,.84)*smoothstep(.5,.95,d)*.95;gl_FragColor=vec4(c,a*.9);}'});
const inkPts = new THREE.Points(inkGeo, inkMat); inkPts.frustumCulled = false; scene.add(inkPts);
let inkSharkT = 0;
function inkDrop(r) { if (CLOUDS.length >= INK_N) CLOUDS.shift(); CLOUDS.push({u:r.p, x:r.x, y:r.y, pos:r.g.position.clone().addScaledVector(r.fT, -2.2), t:0, by:r, hit:new Set()}) }
function inkClear() { CLOUDS.length = 0; inkSharkT = 0; inkUpd(0) }
function inked(r) { r.v *= .85; r.ink = 1.6; if (isHu(r)) { r.toast = 'INKED!'; r.tT = 1.2; sfx('hit') } }
const inkR = c => 1.6+c.t*.6;
function inkUpd(dt) { const live = state == 'race' && !paused;
  RAC().forEach(r => r.ink = Math.max(0, (r.ink || 0)-dt));
  for (let i = CLOUDS.length-1; i >= 0; i--) { const c = CLOUDS[i]; c.t += dt; if (c.t > 4) { CLOUDS.splice(i, 1); continue } if (!live) continue;
    for (const r of RAC()) if (r !== c.by && !c.hit.has(r) && Math.abs(wrapS(r.p-c.u))*LEN < 2.5 && Math.hypot(r.x-c.x, r.y-c.y) < inkR(c)) { c.hit.add(r); inked(r) }
    // Run & Escape: the chasing shark swims into your ink and loses ground (at most every 3 s)
    if (shark && c.by === pl && !c.hit.has(shark) && Math.abs(wrapS(shark.p-c.u))*LEN < 3 && raceT > inkSharkT) { c.hit.add(shark); inkSharkT = raceT+3; gap += 6; abSay(pl, 'SHARK INKED +6 M', 'smash') } }
  inkMat.uniforms.uCy.value = isClassic() ? 0 : 1;
  for (let i = 0; i < INK_N; i++) { const c = CLOUDS[i]; if (c) { c.pos.toArray(inkPos, i*3); inkI[i*2] = inkR(c); inkI[i*2+1] = Math.min(1, c.t*6)*(1-ss(clamp((c.t-2.5)/1.5, 0, 1))) } else inkI[i*2+1] = 0 }
  inkGeo.attributes.position.needsUpdate = inkGeo.attributes.aI.needsUpdate = true }
