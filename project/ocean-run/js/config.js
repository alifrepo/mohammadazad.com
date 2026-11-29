/* Ocean Run · game data shared by every other script: fish, tracks, tools, difficulty. */
addEventListener('error', e => { const d = document.createElement('div'); d.className = 'err-toast'; d.textContent = 'ERROR: ' + e.message + ' (' + (e.filename || '').split('/').pop() + ':' + e.lineno + ')'; document.body.appendChild(d) });
const V3 = THREE.Vector3, clamp = (a, b, c) => Math.max(b, Math.min(c, a)), wrapS = x => x - Math.round(x);

// ---- fish ----
// s = stats [speed, accel, handling, attack]; c = Cyber glow colour;
// pal = Classic (realistic) colouring: back, flank, belly, fins, accent, eye, skin pattern
const F = [
{h:1.15,st:'sail',ab:'sail',n:'SAILFISH',sci:'Istiophorus platypterus',c:0x00e5ff,s:[10,6,6,5],L:2.8,t:.3,bill:1,dor:2.2,tail:1,
 pal:{back:0x1b2d5c,flank:0x7f98c2,belly:0xe6ebf0,fin:0x1f3570,acc:0xa9c1ff,eye:0x1a1a1a,pat:2}},
{h:1.3,st:'tuna',ab:'endure',n:'BLUEFIN TUNA',sci:'Thunnus thynnus',c:0x3a7bff,s:[8,8,5,6],L:2.6,t:.5,bill:0,dor:1,tail:1.2,
 pal:{back:0x0f1f45,flank:0x8796ab,belly:0xdfe3e8,fin:0x1c2a4a,acc:0xe3c23a,eye:0x5e5026,pat:3}},
{h:1.15,st:'mako',ab:'reach',n:'MAKO SHARK',sci:'Isurus oxyrinchus',c:0xff2bd6,s:[9,7,6,7],L:3,t:.42,bill:0,dor:1.6,tail:1.3,
 pal:{back:0x26398c,flank:0x5a73bd,belly:0xf2f3f5,fin:0x22337a,acc:0x26398c,eye:0x050505,pat:4}},
{h:0.9,st:'barra',ab:'reflex',n:'BARRACUDA',sci:'Sphyraena barracuda',c:0xb6ff00,s:[7,9,8,5],L:3.2,t:.26,bill:0,dor:.8,tail:.9,
 pal:{back:0x4a585c,flank:0xb7c1c5,belly:0xeef1f2,fin:0x3a4446,acc:0x1f2628,eye:0x857536,pat:1}},
{dol:1,st:'dolp',ab:'sonar',n:'BOTTLENOSE DOLPHIN',sci:'Tursiops truncatus',c:0x7dfff0,s:[6,7,10,6],L:2.7,t:.45,bill:0,dor:1.3,tail:1.1,
 pal:{back:0x46525c,flank:0x8794a0,belly:0xe1e5e8,fin:0x3f4a53,acc:0x8794a0,eye:0x0a0a0a,pat:5}},
{h:1.35,st:'white',ab:'fear',n:'GREAT WHITE',sci:'Carcharodon carcharias',c:0xff6a2b,s:[7,5,4,10],L:3.4,t:.6,bill:0,dor:2,tail:1.5,
 pal:{back:0x5f686d,flank:0x7c868b,belly:0xf0eee8,fin:0x535b60,acc:0x202426,eye:0x050505,pat:4}},
// the second shoal (st = body plan in js/fish.js; pat 6–13 = their skin patterns)
{st:'amber',ab:'current',n:'YELLOWTAIL AMBERJACK',sci:'Seriola lalandi',c:0xffc21a,s:[8,7,6,7],L:2.8,
 pal:{back:0x3f5f78,flank:0xc2ccd0,belly:0xf0f2f0,fin:0xd9b23a,acc:0xf2c418,eye:0x2a2a20,pat:6}},
{st:'tiger',ab:'smash',n:'TIGER SHARK',sci:'Galeocerdo cuvier',c:0xff3344,s:[8,4,4,10],L:3.4,
 pal:{back:0x5e6458,flank:0x868a7a,belly:0xeeebe0,fin:0x575d52,acc:0x2c3128,eye:0x050505,pat:7}},
{st:'sturg',ab:'armor',n:'STURGEON',sci:'Acipenser oxyrinchus',c:0x8c8cff,s:[6,4,6,9],L:3.4,
 pal:{back:0x4c4b40,flank:0x6e6c5d,belly:0xddd6c4,fin:0x45443a,acc:0xd8cfb4,eye:0x1a1a14,pat:8}},
{st:'mahi',ab:'flash',n:'MAHI-MAHI',sci:'Coryphaena hippurus',c:0x2bff7a,s:[8,7,9,5],L:2.8,
 pal:{back:0x1b7a74,flank:0xd8c23e,belly:0xf2e58a,fin:0x2f6fc2,acc:0x2f7fe0,eye:0x101010,pat:9}},
{st:'bone',ab:'sprint',n:'BONEFISH',sci:'Albula vulpes',c:0xe6f2ff,s:[7,10,7,4],L:2.5,
 pal:{back:0x6e8b8c,flank:0xc8d3d5,belly:0xf4f7f7,fin:0x8b9da0,acc:0x4f6466,eye:0x1a1a1a,pat:10}},
{st:'mack',ab:'draft',n:'SPANISH MACKEREL',sci:'Scomberomorus maculatus',c:0x4fb4ff,s:[8,8,8,4],L:2.9,
 pal:{back:0x2c5f8a,flank:0xc6d1da,belly:0xf3f5f7,fin:0x3c5670,acc:0xe2b63c,eye:0x262014,pat:9}},
{st:'squid',ab:'ink',n:'SQUID',sci:'Loligo vulgaris',c:0xff6fae,s:[10,7,3,9],L:2.6,
 pal:{back:0xb5506a,flank:0xdc9aa6,belly:0xf5e6e6,fin:0xe2a8b2,acc:0x7a2340,eye:0x0a0a0a,pat:12}},
{st:'flound',ab:'burrow',n:'FLOUNDER',sci:'Paralichthys dentatus',c:0xd9a46c,s:[6,7,8,7],L:2.3,
 pal:{back:0x8a7656,flank:0x7c6b4f,belly:0xf3eee2,fin:0x7d6c50,acc:0x54452f,eye:0x1a1a10,pat:11}},
{st:'trig',ab:'roll',n:'TRIGGERFISH',sci:'Balistes vetula',c:0xa64dff,s:[6,8,9,5],L:2.2,
 pal:{back:0x3f6c7c,flank:0x8fa35e,belly:0xe8c66a,fin:0x2f86b0,acc:0x34b0e6,eye:0x101010,pat:13}}];
const SP = {st:'white',n:'MEGA SHARK',c:0xff1a40,L:3.4,t:.6,bill:0,dor:2.2,tail:1.5,N:3500,s:[0,0,0,0],
 pal:{back:0x3d4549,flank:0x5f686c,belly:0xe6e2d8,fin:0x363d41,acc:0x1a1d1f,eye:0x050505,pat:4}};
const FD = [['NEEDLE-BILL SPRINTER','The fastest swimmer in the ocean. Blazing top speed, wide turning arcs.','Best on smooth tracks.'],
['OPEN-WATER CRUISER','Balanced powerhouse with strong acceleration out of corners.','Great all-rounder.'],
['APEX HUNTER','Fast, with a huge boost kick for outrunning the shark.','Long boost time.'],
['LIGHTNING STRIKER','Explosive acceleration and razor-sharp handling.','Ideal for twisty tracks.'],
['SMART SWIMMER','The most agile fish in the sea. Dodges almost anything.','Best for beginners.'],
['MEGA PREDATOR','Slow to turn, but the longest and hardest boost.','Hard to handle, big rewards.'],
['REEF POWERHOUSE','A muscular reef racer that thrives where the current runs strongest. Strong all round, with a solid nitro.','Great all-rounder.'],
['DEEP-WATER MUSCLE CAR','Raw power: a big top speed and the hardest nitro in the sea, but slow off the line and heavy in the bends.','For straight-line racers.'],
['ARMOURED ANCIENT','Armour-plated and older than the dinosaurs. Slow to get going, but its long nitro keeps it rolling.','Patient racers only.'],
['COLOUR-FLASH DODGER','Brilliantly coloured and lightning-fast at switching direction.','Ideal for twisty tracks.'],
['FLATS SPRINTER','A shallow-water sprinter that reaches full speed almost instantly.','Quick to recover after a hit.'],
['PACK WEAVER','Sleek, sharp and hyper-reactive. Quick in the bends and quick off the line.','Great in a crowded race.'],
['JET-PROPELLED ROCKET','Not a fish at all: a squid that blasts forward by jet propulsion. Huge top speed and nitro, but it turns poorly.','Best on smooth tracks.'],
['SEAFLOOR GHOST','A flat, camouflaged racer that hugs the seafloor. Nimble, with a strong nitro.','A sly all-rounder.'],
['BARREL-ROLL TRICKSTER','A tough little reef fish with locking fins and some of the sharpest turning in the sea.','Ideal for twisty tracks.']];

// ---- your fish's colour (the Colour picker on the Fish screen): a hex per fish, kept on this device ----
// skin(i) = fish i as you coloured it: its Cyber glow, and in Classic its back, flanks and fins (the belly, accents and
// the species' pattern stay). AI rivals keep their natural colours, so you never mistake one for yourself
const FCOL = (() => { try { return JSON.parse(localStorage.getItem('or-fishcol')) || {} } catch (_) { return {} } })();
function saveFcol() { try { localStorage.setItem('or-fishcol', JSON.stringify(FCOL)) } catch (_) {} }
function skin(i) { const f = F[i], h = FCOL[i]; if (!h) return f; const c = new THREE.Color(h), q = {}; c.getHSL(q);
  const tone = (s, l) => new THREE.Color().setHSL(q.h, Math.min(1, q.s*s), l).getHex();
  return {...f, c:c.getHex(), pal:{...f.pal, back:tone(1, .18+q.l*.14), flank:tone(.6, .42+q.l*.22), fin:tone(.9, .22+q.l*.12)}} }

// ---- tracks ----
// a circuit traced from a track map: points [x, z, depth] in map pixels (x right, z down, depth in metres),
// scaled by s metres per pixel and centred
function circuit(s, P) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; P.forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]) });
  return P.map(p => [(p[0]-(x0+x1)/2)*s, p[2], (p[1]-(z0+z1)/2)*s]) }
// c = Cyber neon colours; cl = Classic rock, sand and algae tints plus water colour and visibility
const TRACKS = [
{n:'CORAL CIRCUIT',d:'Smooth wide loop',blurb:'A sunlit lagoon loop over coral gardens.',c:[[0,.9,1],[1,.1,.8]],
 cl:{rock:[.44,.37,.31],sand:[.74,.65,.5],moss:[.27,.38,.23],fog:0x0f4b5a,fogD:.0072},
 f:t=>{const r=300+55*Math.sin(t*3);return[Math.cos(t)*r,40*Math.sin(t*2)+25*Math.cos(t*3),Math.sin(t)*r]}},
{n:'TWIN TRENCH',d:'Figure-8 crossover',blurb:'Two basalt trenches that cross one above the other.',c:[[.5,1,.2],[0,.8,1]],
 cl:{rock:[.25,.27,.29],sand:[.52,.5,.44],moss:[.21,.31,.25],fog:0x0b3b4d,fogD:.0082},
 f:t=>{const k=1+Math.sin(t)**2;return[380*Math.cos(t)/k,70*Math.sin(t),440*Math.sin(t)*Math.cos(t)/k]}},
{n:'ABYSS DIVE',d:'Steep drops and climbs',blurb:'Plunge into blue twilight, then climb back to the light.',c:[[.6,.3,1],[1,.2,.6]],
 cl:{rock:[.21,.23,.28],sand:[.4,.42,.44],moss:[.17,.25,.27],fog:0x082c3e,fogD:.0092},
 f:t=>{const r=290+50*Math.sin(t*2);return[Math.cos(t)*r,140*Math.sin(t*2),Math.sin(t)*r]}},
{n:'RAPID SLALOM',d:'Tight twisty turns',blurb:'A kelp-lined canyon of sharp, flowing turns.',c:[[1,.5,.1],[0,.9,1]],
 cl:{rock:[.34,.33,.27],sand:[.62,.56,.41],moss:[.23,.35,.17],fog:0x0d4547,fogD:.0078},
 f:t=>{const r=270+80*Math.sin(t*5);return[Math.cos(t)*r,45*Math.sin(t*3),Math.sin(t)*r]}},
// circuits traced from track maps: cp = control points (see circuit() below)
{n:'MANTA RIDGE',d:'Long ridge, hairpin at the end',blurb:'A long reef ridge where manta rays glide, with a hairpin at the far end.',c:[[.2,.6,1],[1,.85,.2]],
 cl:{rock:[.38,.36,.33],sand:[.7,.66,.55],moss:[.25,.36,.24],fog:0x0e5160,fogD:.0074},
 cp:circuit(6, [[150,38,0],[162,30,10],[160,20,22],[148,17,26],[125,20,22],[105,24,16],[92,30,10],[86,40,4],[72,52,-6],[55,66,-16],[38,80,-26],[26,92,-32],[30,102,-34],
  [44,104,-34],[58,98,-30],[70,100,-28],[84,103,-26],[96,101,-24],[101,92,-20],[104,80,-16],[112,62,-10],[128,50,-5]])},
{n:'SHIPWRECK BAY',d:'Technical, with a corkscrew',blurb:'Weave through a sunken fleet, then drop down the corkscrew.',c:[[1,.35,.2],[.3,1,.8]],
 cl:{rock:[.3,.27,.24],sand:[.55,.5,.4],moss:[.24,.3,.2],fog:0x0b3a3f,fogD:.0086},
 cp:circuit(5.6, [[96,136,-18],[70,140,-20],[40,140,-20],[22,136,-18],[16,122,-12],[18,100,-6],[24,84,0],[34,72,8],[30,58,18],[22,46,26],[24,32,30],[34,20,32],[50,16,30],
  [64,22,26],[78,16,28],[96,14,30],[106,22,28],[104,38,22],[96,52,8],[100,64,-4],[106,80,-8],[104,100,-10],[106,114,-12],[110,126,-14],[104,135,-16]])},
{n:'VOLCANIC VENTS',d:'Figure-8 with a dive under',blurb:'Cross over the smoking vents, then dive under your own racing line.',c:[[1,.25,.1],[1,.7,0]],
 cl:{rock:[.17,.16,.17],sand:[.33,.31,.3],moss:[.3,.22,.18],fog:0x0a2a36,fogD:.0095},
 cp:circuit(5.6, [[75,60,-40],[95,72,-34],[118,84,-22],[138,82,-8],[146,66,0],[140,46,8],[128,30,16],[110,22,24],[92,26,32],[82,42,38],[70,68,40],
  [60,82,32],[46,94,20],[30,98,8],[16,88,-4],[12,68,-14],[20,48,-22],[36,40,-30],[50,44,-35],[62,52,-38]])},
{n:'PEARL STRAIT',d:'Fast strait, tight ends',blurb:'A long white-sand strait with a hairpin at each end.',c:[[.9,.9,1],[.6,.4,1]],
 cl:{rock:[.5,.47,.42],sand:[.82,.76,.62],moss:[.3,.42,.28],fog:0x12606a,fogD:.0068},
 cp:circuit(7.5, [[30,26,0],[60,20,4],[90,14,8],[118,10,10],[134,14,12],[138,26,10],[128,36,4],[118,45,-2],[118,57,-8],[112,67,-14],[100,62,-18],[92,52,-20],
  [80,56,-22],[64,58,-22],[48,52,-18],[34,56,-14],[18,52,-10],[10,42,-6],[16,32,-3]])}];
// a track's control points: a traced circuit's own, or 24 samples of its formula (closed Catmull-Rom through them)
function trackCtl(TK) { return TK.cp ? TK.cp.map(p => new V3(p[0], p[1], p[2])) : Array.from({length:24}, (_, i) => new V3(...TK.f(i/24*6.2832))) }
// size of every swimmer in play (your fish, Player 2, the AI rivals, the Briefing preview); the Mega Shark keeps its
// size against them. Side-by-side bumps, the wake and the name plates follow it
const FISH_SC = 1.45;
const RUN_LV = 4; // Run & Escape: levels in the grand tour (one track each, from the chosen one)

// ---- fish abilities (ab on a fish; the logic is in js/abilities.js) ----
// all passive or automatic: no keys, the same for players and AI rivals, in both modes
const ABIL = {
  sail:{n:'Sail trim', ic:'bi-wind', d:'After 1.2 s on a straight it raises its sail for +6% top speed, until the next bend.'},
  endure:{n:'Warm blood', ic:'bi-thermometer-high', d:'Nitro and boost drain 30% slower.'},
  reach:{n:'Hunter\'s reach', ic:'bi-arrows-angle-expand', d:'Grabs small fish and nitro cells from 60% further away.'},
  reflex:{n:'Lightning reflex', ic:'bi-activity', d:'Steering answers twice as fast, for snap dodges.'},
  sonar:{n:'Echolocation', ic:'bi-broadcast', d:'Senses hazards up to 20 m ahead and nudges you clear of them, or towards the gap in a gate.'},
  fear:{n:'Apex fear', ic:'bi-exclamation-octagon-fill', d:'Rivals within 10 m of it lose 5% top speed; in Run & Escape the Mega Shark swims 6% slower behind it.'},
  current:{n:'Current rider', ic:'bi-tsunami', d:'Bends pull it 25% less, and scraping the wall costs it no speed.'},
  smash:{n:'Iron jaws', ic:'bi-hammer', d:'Bites straight through pufferfish and data blocks on contact, with no speed lost.'},
  armor:{n:'Armour plates', ic:'bi-shield-fill', d:'Impacts cost a third of the usual speed, and other racers can\'t shove it.'},
  flash:{n:'Colour flash', ic:'bi-lightning-charge-fill', d:'A near miss makes it flash electric blue and gives a 1.5 s burst of +10% speed.'},
  sprint:{n:'Flats sprint', ic:'bi-fast-forward-fill', d:'After an impact it accelerates three times as hard for 2 s.'},
  draft:{n:'Slipstream', ic:'bi-chevron-double-right', d:'Tucked in behind another racer it gains 8% top speed, and its slim body slips past obstacles that clip others.'},
  ink:{n:'Ink jet', ic:'bi-droplet-fill', d:'Nitro or boost leaves ink clouds behind: rivals that swim into one are slowed and blinded, and so is the shark.'},
  burrow:{n:'Seafloor ghost', ic:'bi-eye-slash-fill', d:'Low on the floor, hazards pass over it for up to 3 s (in Grand Race it dives there by itself when one is near); the camouflage recharges in 6 s.'},
  roll:{n:'Barrel roll', ic:'bi-arrow-repeat', d:'Rolls out of the way of an impact by itself, then recharges for 8 s.'}};

// ---- collectibles, tools, difficulty ----
const CT = [{c:0xd9a800,p:10,s:1.5},{c:0xd9a800,p:30,s:1.9},{c:0xd9a800,p:100,s:2.4}];
const CTC = [0xf0c419,0xffb703,0xffd54a]; // Classic: lemon fish, yellow tang, golden fish
const TL = [{n:'MAGNET',u:100,d:10,cd:18},{n:'2X POINTS',u:250,d:12,cd:28},{n:'SHIELD',u:500,d:8,cd:24},{n:'LASER',u:800,d:3.3,cd:14},{n:'TURBO',u:50,d:4,cd:18}];

// ---- obstacles (see OBSTACLES.md) ----
// kinds in the order they are introduced; n = [Classic name, Cyber name]
const OBK = [
{id:'boulder', n:['Pufferfish','Data blocks'], d:'Hang still in the water. Steer around them.'},
{id:'spire',   n:['Rock spires','Pylons'], d:'Jut in from the walls.'},
{id:'drifter', n:['Sea nettles','Neon mines'], d:'Drift in slow circles across your path.'},
{id:'lunger',  n:['Moray eels','Laser lances'], d:'Hide in the wall, then strike across the canyon and pull back.'},
{id:'gate',    n:['Reef arches','Hex barriers'], d:'Close the whole canyon except one gap you must swim through.'}];
// Per difficulty. Obstacles stand in slots at least gm metres apart (per Run level; rg in Grand Race), never in the
// first 220 m of a lap, and in Run & Escape only in the open water between two trails of small fish. Threat (the share
// of the slots that hold an obstacle) climbs from s at the start to its cap (per level; rc in Grand Race) by the end of
// lap 2, so a run or race starts almost clear and fills up gradually.
// mix = weight of each OBK kind per level (Grand Race uses level II), sz = obstacle size, mv = speed of moving
// obstacles, gap = wall-gap radius, spin = wall-gap turn rate (rad/s), hit = share of speed kept after an impact.
const DF2 = [
{s:0, cap:[.35,.42,.5,.58], gm:[130,120,110,100], rc:.45, rg:150, sz:.8, mv:.6, gap:5.4, spin:0, hit:.65,
 mix:[[1,0,0,0,0],[1,.35,0,0,0],[1,.35,.35,0,0],[1,.4,.4,0,.25]]},
{s:.08, cap:[.45,.55,.65,.75], gm:[110,100,92,85], rc:.65, rg:120, sz:1, mv:1, gap:4.6, spin:0, hit:.5,
 mix:[[1,.5,0,0,0],[1,.5,.4,0,0],[1,.5,.4,.35,0],[1,.5,.4,.35,.3]]},
{s:.2, cap:[.6,.72,.85,.95], gm:[92,85,78,72], rc:.85, rg:95, sz:1.15, mv:1.4, gap:3.9, spin:.35, hit:.4,
 mix:[[1,.6,.5,0,0],[1,.6,.5,.45,0],[1,.6,.5,.45,.35],[.8,.6,.6,.55,.5]]}];
const DIFF_TXT = ['Few, smaller obstacles, far apart, that build up slowly. Impacts cost less speed.',
'The intended challenge: obstacles build up over the laps, and a new kind joins at every level.',
'More, bigger and faster obstacles, some out from the start. Wall gaps turn and impacts cost more speed.'];
const NS = 900, TR = 14;

// ---- sharing ----
// the game's public address for share links and the result card; empty = this page's own address.
// Set it once the game is hosted (e.g. 'https://your-site.com/ocean-run/') so links never point at a test server.
const GAME_URL = '';
