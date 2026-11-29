# Ocean Run – Underwater Racing Game in three.js, Case Study

> Ocean Run is an underwater racing game that runs in the browser, built by Mohammad Azad as a personal showcase (not a product). Pick one of fifteen fish, each with its own special ability, and one of eight tracks. Then outswim the Mega Shark, race three AI rivals you pick with gas, slow and nitro, win an eight-round Championship, or race a friend in split screen, through a realistic sunlit canyon or a neon Cyber tunnel. Every player keeps a Captain's log of their scores and results, and their Championship season. The tracks are equations or traced circuits, the light is a shader and the surf and seagulls are synthesised as you play: there are no sound or texture files.

- Web page: https://mohammadazad.com/labs/ocean-run/
- Play the game: https://mohammadazad.com/labs/ocean-run/play/
- Type: case study of a personal showcase (browser game), free to play
- Role: concept, game design & development
- Built with: three.js r128, GLSL, Web Audio, Bootstrap 5.3, Alfuix, Sass
- Plays on: keyboard on desktop, touch on phones; two players share one keyboard · Year: 2026

| Key fact | Value |
| --- | --- |
| Fish | 15, each with speed, acceleration, handling and attack stats and one ability |
| Tracks | 8: four equations and four circuits traced from maps (2.1 to 2.5 km) |
| Ways to play | 4: Run & Escape, Grand Race, two-player race, Championship |
| Sound files | 0: the ocean sounds (surf, swell, seagulls) and every effect are synthesised with Web Audio; there is no music |
| Players | 1 or 2, each with a name and a Captain's log kept in cookies |
| Looks | 2: Classic and Cyber |

## 01 – The brief: a whole ocean, in one web page

I wanted a racing game that feels like a holiday brochure for the deep sea: choose a fish, choose a route, and swim. No engine and no asset pipeline. The canyon is a tube bent along an equation or a traced circuit, the coral is instanced geometry, the light is a shader, and the surf and the seagulls are synthesised by the browser as you race.

- **Challenge, speed, a chase and rivals:** a racer that feels fast, a predator that is always closing in, rivals to beat, a season to win and a friend to race, scores to keep, loading like a page and running on a phone.
- **Approach, equations, shaders, synths:** each track is one closed curve, from an equation or traced from a map. Caustics, fog and both looks are hand-written GLSL, and Web Audio synthesises the surf, the gulls and every sound effect.
- **Outcome, four ways to play, two looks:** Run & Escape, Grand Race, a two-player split screen and an eight-round Championship, with fifteen fish on eight tracks, in a realistic Classic ocean or a neon Cyber tunnel, and a log and a season for every player, from 2,200 lines of JavaScript.

## 02 – How it plays: outswim the shark, outrace the field, a friend or a whole season

Four ways to play on the same eight tracks, with the arrow keys, W A S D, touch buttons or a drag: swim in four directions to escape the shark, or steer left and right in a race. A six-step start screen sets up the mode, the players, the fish, the track (a Championship calendar during a season), the rivals (races only) and the difficulty.

- **Run & Escape (solo, high score):** collect small fish, dodge obstacles and stay ahead of the Mega Shark across four levels, one track each. Every hit costs speed and the gap closes; if the shark catches you, the run is over. Combos up to x5, 250 points per kilometre. Only track I is open at first: reaching a track in a run unlocks it as a start.
- **Grand Race (solo, versus):** three laps against three AI rivals, picked on the Rivals step (or shuffled, or a fresh random field every race), raced like a motorbike. Every racer holds the canyon's middle depth by itself, so you steer left and right: hold the gas, slow for the sharp bends and fire nitro on the straights. The rivals follow the same physics and grab the same nitro cells.
- **Two-player race (split screen, versus):** race a friend side by side on one keyboard, Player 1 on the left with W A S D and Player 2 on the right with the arrows, each with a nitro tank. Go head to head, or add one or two AI rivals.
- **Championship (solo, season):** eight Grand Race rounds, one per track in order, against the same three rivals at the same difficulty, fixed when round I starts. Only a win unlocks the next track; lose and you race that round again. Points go 25 / 18 / 15 / 12 for 1st to 4th, banked from each round's winning race, with ties split by wins then podiums. The rivals get a little sharper every round. Winning round VIII makes you champion, and the season is saved per player name, so it carries on after the browser is closed.

**Players.** The second step asks who is playing: a name for each player, or one picked from the names played before on the device. Each name keeps a Captain's log (Run & Escape high score, race wins, best time on each track, the last 12 results), and a hall of fame shows the top five scores and each track's record. It is all kept in cookies. In a race, a plate over each fish shows the player's name, or the rival fish's name.

Five tools unlock with your score in Run & Escape, each with its own key and a cooldown: Turbo (50), Magnet (100), 2X Points (250), Shield (500) and Laser (800, clears the next 140 m with each shot). A race has none of them.

In Grand Race, letting go of the gas lets the water drag you back to a cruise at 35% of top speed, and holding Slow (↓) flares the fins for 14 m/s² more, down to 20% of top speed. Gas wins if both are held. Nitro takes you past top speed while the tank lasts, and nitro cells on the track refill it by 40%. On Easy, a turn sign warns of sharp bends and says EASE OFF! when you are too fast.

### Hazards and difficulty

Five kinds of obstacle, each with a Classic and a Cyber look: pufferfish (data blocks), rock spires (pylons), sea nettles (neon mines), moray eels (laser lances) and reef arches (hex barriers). In Run & Escape a new kind joins at each level; a race uses the level II set.

Obstacles stand in slots at least a set gap apart, never in a lap's first 220 m, and in Run & Escape never on a trail of small fish. The threat, the share of slots that hold an obstacle, climbs from its starting value to the level's cap by the end of lap 2, so a run or race starts almost clear and fills up as you settle in.

| Difficulty | Threat at the start | Cap, levels I–IV (race) | Least gap, levels I–IV (race) | Speed kept after a hit | Size | Moving ones |
| --- | --- | --- | --- | --- | --- | --- |
| Easy | 0% | 35 / 42 / 50 / 58% (45%) | 130 / 120 / 110 / 100 m (150 m) | 65% | ×0.8 | ×0.6 |
| Normal | 8% | 45 / 55 / 65 / 75% (65%) | 110 / 100 / 92 / 85 m (120 m) | 50% | ×1.0 | ×1.0 |
| Hard | 20% | 60 / 72 / 85 / 95% (85%) | 92 / 85 / 78 / 72 m (95 m) | 40% | ×1.15 | ×1.4 |

Obstacles never appear within 120 m ahead of you, and each track keeps the same layout every retry.

## 03 – The shoal: fifteen fish, fifteen special moves

Every fish has four stats and one ability. Each ability is passive or automatic, so there are no extra keys to learn, and the AI rivals use theirs too. Players can recolour their own fish in the game.

| Fish | Speed / Accel / Handling / Attack | Top speed | Ability |
| --- | --- | --- | --- |
| Sailfish | 10 / 6 / 6 / 5 | 314 km/h | Sail trim: after 1.2 s on a straight, +6% top speed until the next bend |
| Bluefin Tuna | 8 / 8 / 5 / 6 | 284 km/h | Warm blood: nitro and boost drain 30% slower |
| Mako Shark | 9 / 7 / 6 / 7 | 299 km/h | Hunter's reach: grabs small fish and nitro cells from 60% further away |
| Barracuda | 7 / 9 / 8 / 5 | 269 km/h | Lightning reflex: steering answers twice as fast |
| Bottlenose Dolphin | 6 / 7 / 10 / 6 | 254 km/h | Echolocation: nudges you clear of hazards up to 20 m ahead, or towards a gate's gap |
| Great White | 7 / 5 / 4 / 10 | 269 km/h | Apex fear: rivals within 10 m lose 5% top speed; the Mega Shark swims 6% slower behind it |
| Yellowtail Amberjack | 8 / 7 / 6 / 7 | 284 km/h | Current rider: bends pull it 25% less, and the wall costs it no speed |
| Tiger Shark | 8 / 4 / 4 / 10 | 284 km/h | Iron jaws: bites straight through pufferfish and data blocks with no speed lost |
| Sturgeon | 6 / 4 / 6 / 9 | 254 km/h | Armour plates: impacts cost a third of the usual speed, and it can't be shoved |
| Mahi-Mahi | 8 / 7 / 9 / 5 | 284 km/h | Colour flash: a near miss gives a 1.5 s burst of +10% speed |
| Bonefish | 7 / 10 / 7 / 4 | 269 km/h | Flats sprint: three times the acceleration for 2 s after an impact |
| Spanish Mackerel | 8 / 8 / 8 / 4 | 284 km/h | Slipstream: +8% top speed tucked in behind another racer |
| Squid | 10 / 7 / 3 / 9 | 314 km/h | Ink jet: nitro or boost leaves ink clouds that slow and blind rivals, and the shark |
| Flounder | 6 / 7 / 8 / 7 | 254 km/h | Seafloor ghost: low on the floor, hazards pass over it for up to 3 s; in Grand Race it dives there by itself when one is near |
| Triggerfish | 6 / 8 / 9 / 5 | 254 km/h | Barrel roll: rolls out of an impact by itself, then recharges for 8 s |

## 04 – The tracks: eight routes, drawn two ways

Four tracks are one line of maths each; four are traced from track maps as control points of [x, z, depth]. Either way, the game runs a closed Catmull-Rom curve through them and wraps a 14-metre tube around it, with 1,260 instanced plants and corals.

| Track | Shape | Length | Climb | Tightest bend | Drawn from |
| --- | --- | --- | --- | --- | --- |
| I · Coral Circuit | Smooth wide loop | 2.1 km | 124 m | 110 m | r = 300 + 55·sin 3t; [cos t·r, 40·sin 2t + 25·cos 3t, sin t·r] |
| II · Twin Trench | Figure-8 crossover | 2.1 km | 140 m | 101 m | k = 1 + sin²t; [380·cos t / k, 70·sin t, 440·sin t·cos t / k] |
| III · Abyss Dive | Steep drops and climbs | 2.2 km | 280 m | 82 m | r = 290 + 50·sin 2t; [cos t·r, 140·sin 2t, sin t·r] |
| IV · Rapid Slalom | Tight twisty turns | 2.5 km | 90 m | 20 m | r = 270 + 80·sin 5t; [cos t·r, 45·sin 3t, sin t·r] |
| V · Manta Ridge | Long ridge, hairpin at the end | 2.1 km | 60 m | 30 m | 22 traced points, 6 m a pixel |
| VI · Shipwreck Bay | Technical, with a corkscrew | 2.3 km | 52 m | 29 m | 25 traced points, 5.6 m a pixel |
| VII · Volcanic Vents | Figure-8 with a dive under | 2.2 km | 81 m | 61 m | 20 traced points; the low pass dives 80 m under the high one |
| VIII · Pearl Strait | Fast strait, tight ends | 2.4 km | 34 m | 25 m | 19 traced points, 7.5 m a pixel |

## 05 – Classic | Cyber: one ocean, two moods

Same tracks, same physics, same fish. The materials, the shaders, the hazards' costumes and the lens on top change, and players switch at the top of the start screen. Even the browser tab's icon follows.

| Part | Classic | Cyber |
| --- | --- | --- |
| Water | Sunlit canyon | Grid tunnel |
| Fish | Shaded anatomy | Glowing particles |
| Hazards | Pufferfish, eels | Data blocks, lances |
| Nitro | Golden pearls | Cyan capsules |
| Race line | Canyon floor | Neon road |
| Lens | Soft bloom | Chromatic, scanlines |

## 06 – Under the hood: no engine, just the browser

2,200 lines of JavaScript in thirteen plain scripts on top of three.js. No game engine, no build step for the code, and no sound or texture files.

- **Caustics in a shader:** moving cellular caustics light the rock, coral and fish, with exponential fog below and a rippling Snell's window overhead.
- **A dolphin in a string:** the dolphin is a Draco-compressed .glb stored as base64 and decoded at start. Players can load their own .glb in its place.
- **1,260 plants, five draws:** kelp, branching and brain coral, sponges and sea grass are instanced, and they sway in the vertex shader, not in JavaScript.
- **Two views, one pass:** in split screen both cameras draw into one render target side by side, then share a single post-processing pass that centres its lens effects on each half.
- **Rivals with no shortcuts:** you pick the AI rivals, or let the game draw a new field each race; in a Championship the same three return every round, a little sharper each time. They use the players' physics and abilities, let go of the gas in time for every bend in the next 200 m, steer round what is up to 30 m ahead, fire nitro only when the way is clear, and steer for nitro cells.
- **Fair by design:** obstacles stand a set gap apart and never on a trail of small fish, nothing comes in a lap's first 220 m (no eel or gate in the first 400 m), nothing pops in within 120 m ahead, and a retry gives the same layout.
- **Surf from noise:** the ocean behind the game is filtered noise. Two waves roll in and wash out on their own timers over a far-off swell, with a fizz of foam at each crest, and every 8–22 s a gull calls far off, from a rasping oscillator with a fast vibrato. No music, no files.
- **A log and a season for every player:** type a name and the game keeps that player's Captain's log in cookies (best score, race wins, best time on each track, the last 12 results), with a hall of fame across up to 16 players on the device. The results show a new personal best or record as it happens. The player's Championship season and unlocked Run & Escape tracks are saved the same way.
- **The HUD:** in Run & Escape, lap, time and threat, the shark's distance, a live minimap and the five tools with their keys and cooldowns; in a race, position, a name plate over every racer, the turn sign and a speed gauge with the nitro tank. The gauge's last line is the fish's ability.
- **A podium at the finish:** when a race ends, the top three line up on a podium past the line. The winner barrel-rolls in the middle under confetti and a banner with their name, fish and time (Race winner, Round winner or Season champion). The results then give every racer a time, projected from their pace if they were still swimming, and the gap to the winner; a Championship adds a points column.
- **A result card, drawn at the finish:** at the end of a run or race the game paints a 1200×630 card on a canvas, in the look you played in, with your name, your fish's portrait and the track's map. Share it through the device's share sheet, X, Facebook, WhatsApp, LinkedIn, Telegram or Reddit, download it, or copy the picture or the text.

## 07 – The maker: one maker, five hats

I made Ocean Run on my own, from the first idea to the last line of code. On the page, each hat is a contact on a sonar with me at its centre.

- **Product designer:** what Ocean Run is, and what it isn't. A racer that loads like a web page and plays on a phone, four ways to play on eight tracks, a season that unlocks one track per win, fifteen fish that each do one thing best, two looks, a log for every player, and no engine or asset files to download first.
- **UI designer:** what you see. A six-step start screen (mode, players, fish, track, rivals, briefing) with a live preview, a Championship calendar with trophies and locked rounds, a HUD for each mode and a split one for two players, name plates over the racers, the winner's podium, the result card you share, and both looks, sunlit Classic and neon Cyber.
- **UX designer:** how it feels to play. Keys, touch buttons or a drag, a race steered left and right with gas, slow and nitro, a turn sign on Easy, three difficulties whose hazards build up over the laps, a season where only a win moves you on, and abilities that need no extra keys.
- **UI developer:** the screens around the race, the start screen with its Captain's log, the HUDs, the help pages and the touch controls, in HTML and CSS with Bootstrap 5.3, Alfuix and Sass, laid out for phones and desktops.
- **Coder:** the game in plain JavaScript on three.js r128, with no engine. 2,200 lines in thirteen scripts, eight tracks from equations and traced points, AI rivals that ease off for bends, fifteen abilities, a saved Championship season, an ocean synthesised from noise, and two players in one render pass.

| Years | Hats | Lines of JS | Scripts |
| --- | --- | --- | --- |
| 13+ | 5 | 2,200 | 13 |

### References & credits

Designed and built by Mohammad Azad, Senior UI/UX Designer & UI Engineer. Personal project, not a product; all images on the page are captures from the game.

- three.js r128, the 3D library the game runs on: https://threejs.org/
- Dolphin model by Alex_Pfe, licensed CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/): https://skfb.ly/oTOws
- Draco, which compresses the dolphin's .glb: https://google.github.io/draco/
- Web Audio API, which synthesises the ocean and every sound effect: https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API
- Bootstrap 5.3, layout for the start screen and the HUD: https://getbootstrap.com/
- Alfuix, my own CSS toolkit, for the UI shapes: https://mohammadazad.com/product/alfuix/
- Sass, the game's styles: https://sass-lang.com/
- GSAP, this page's scroll motion: https://gsap.com/

## Links

- Mohammad Azad, portfolio: https://mohammadazad.com/
- LinkedIn: https://www.linkedin.com/in/mohammad-azad
- Dribbble: https://dribbble.com/mohammad-azad
- Behance: https://www.behance.net/iazad
- Contact: iazad@outlook.com
