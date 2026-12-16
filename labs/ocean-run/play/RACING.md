# Ocean Run · Grand Race: handling, controls and two players

Grand Race is 3 laps on the chosen track, raced like a motorbike:

- **Speed:** with no gas your fish cruises at a slow minimum speed. Gas (↑) climbs to top speed, letting go eases you back down, and Slow (↓) brings you down harder.
- **Nitro:** takes you past top speed. You start with one full tank, and nitro cells on the track refill it.
- **Bends:** every bend pulls you towards its outside. To get round a sharp one, let go of the gas, or hold ↓ to slow down hard.
- **Depth:** every racer keeps to the canyon's middle depth by itself, so you only steer left and right. The race is your line and your speed.
- **No tools:** shield, laser, turbo, magnet and 2× points are Run & Escape only. A race is gas, nitro and your line.

You race against three AI rivals, or with a friend in split screen: head to head, or with one or two AI rivals. You pick each rival on the Rivals step, or let the game pick a new random field every race (see *Rivals*).

Run & Escape is not affected by the controls and handling in this file. It keeps four-way swimming (the arrows still move up and down there), boost energy and the shark.

Speeds below are in metres per second (m/s). The HUD shows speed × 4.4 and labels it km/h, and the tables use that HUD number.

## Controls

| Action | One player | Player 1 (left side of the keyboard) | Player 2 (right side) | Touch |
|---|---|---|---|---|
| Steer (left, right) | ← → or A D | A D | ← → | ◀ ▶ buttons, or drag anywhere |
| Gas (hold) | ↑, W or Space | W or Space | ↑, Enter or Numpad 0 | GAS pedal |
| Slow (hold) | ↓ or S | S | ↓ | SLOW pedal |
| Nitro (hold) | Alt | Left Alt | Right Alt, / or Numpad . | NITRO button |

With both gas and slow held, gas wins. A drag's up and down does nothing in a race.

There are no Ctrl keys, because Ctrl + W closes the browser tab and a page can't stop that. The / key backs up Right Alt, which on some layouts is AltGr (Ctrl + Alt).

During play the game blocks the browser's own Alt shortcuts: Alt alone would focus the browser menu, Alt + ← would go Back, and Alt + D would jump to the address bar.

Reloading asks first:

- **F5, Ctrl / Cmd + R or a laptop's refresh key** (BrowserRefresh) with the game focused opens the game's themed *Reload the game?* dialog, anywhere in the game: mid-race (Keep racing / Reload anyway), on the results and on the start screen (Stay here / Reload anyway) (`askLeave()` in [js/game.js](js/game.js)). Click into the game first if DevTools is open, so the key reaches it.
- **Anything a page can't catch** (the browser's reload button, F5 while DevTools or the address bar has the keyboard, closing the tab) gets the browser's own *Reload site?* box as a backup, mid-game only: it is the only prompt possible there, and no site can restyle it. Outside a run or race those just reload. *Reload anyway* in the themed dialog never triggers it.

The right-click menu is switched off everywhere.

Not testable from here: on Windows, holding Alt and then pressing Space (nitro and gas together) can open the window menu if the browser lets the operating system see the key. If that happens on your PC, tell me and I'll move nitro to another key.

These keys work in both modes:

- **C:** switch the camera.
- **P or Esc:** pause.
- **Delete:** quit to the menu.
- **M:** ocean sounds on or off (the surf and seagulls behind the game; there is no music).
- **O:** sound effects on or off.

On touch screens the race HUD switches to thumb controls:

- **Left thumb:** ◀ ▶.
- **Right thumb:** Slow, Nitro and Gas side by side (Slow is the short one; Gas is on the far right). On an upright phone they are a little narrower so both thumbs fit.
- **Countdown card:** Steer, Gas, Slow and Nitro; on a sideways phone it sits in the gap between the two thumb clusters.
- **Phones:** a slim top bar (lap, time, pause, position and map); the speed gauge sits under the pause button in portrait. The ocean sounds and sound effects buttons are in the pause menu.

- **Sideways phones** (touch, under 540 px tall): the top bar keeps to one slim row (lap and time; score or position over a flatter map), the gauge is compact (speed, nitro cells, the ability's state), Run & Escape's tools sit two across at the bottom left, and the countdown's controls card is a slim strip under the top bar. The start screen's bars slim down too, so each step gets the room.
- **Upright phones:** the turn sign (Easy) sits under the taller race gauge.

Two players need a keyboard: on a touch-only device (no mouse, no hover) the Two-player card says so ("Needs a keyboard: Player 2 has no touch controls"), and stays open for a phone or tablet with one. On narrow screens the two-player HUD keeps both gauges at the foot by the seam, with compact cards; on the narrowest the seam panel moves below the cards.

The controls are also shown during the countdown from 5 (`CD_FROM` in [js/game.js](js/game.js); they disappear at GO) and in the pause menu.

Your fish keeps to the canyon's middle depth by itself (see *Depth*): steer left and right through the bends, round obstacles and into nitro cells.

## Handling

Each frame, `race()` in [js/game.js](js/game.js) does the following:

| Part | Rule |
|---|---|
| No gas | Cruises at the minimum speed, 35% of top speed (`IDLE`). Above it, the water slows you by `DRAG = 6 + 0.09 × v` m/s² (about 12 m/s² at top speed). Below it, for example at the start, you pick up to it |
| Slow (↓) | Flares the fins: `DRAG + SLOW` (14 more m/s², about 26 m/s² at top speed) down to `CRAWL`, 20% of top speed. From top speed down to the minimum takes under 2 s, against about 4 s just letting go. Let go and you pick up to the minimum speed again |
| Gas | Climbs to the top speed `(55 + 5 × Speed) × 0.68` m/s. The pull is `A × 0.45 × (1 − 0.55 × v / top)`, never less than 20% of `A × 0.45`, where `A = (20 + 6 × Acceleration) × 0.7` m/s². It is strong at low speed and fades near the top, like going up through the gears. Minimum to top speed takes about 4–5 s |
| Nitro | While held, and while the tank isn't empty: `A × 2.2` m/s² up to `top × (1.45 + 0.04 × Attack)` |
| After nitro | Above top speed you ease back down at 18 m/s² with gas, or faster without it |
| Nitro tank | Starts full. Holding nitro drains a full tank in `2.6 + 0.2 × Attack` s (3.6–4.6 s), and it does not refill by itself. Nitro cells add 40% each (see *Nitro cells*) |
| Steering | Your target sideways speed is `steer × LAT`, with `LAT = (10 + 1.6 × Handling) × 0.85` m/s. Your actual sideways speed catches up at a rate of 6 per second |
| Bend pull | Adds `GRIP × v² × curvature` sideways speed towards the outside of the bend. `GRIP = 0.36 − 0.012 × Handling`, so good handling means less pull. Only the left-right part of a bend pulls: climbs and dives cost no speed |
| Wall | Each racer is kept within 9 m of the canyon's centre. Touching the wall halves your sideways speed and costs 1.4 × your speed per second (about 75% after a full second). A scrape plays a sound and shows **WALL!** |
| Racing side by side | Racers within 2.8 m along the track and 2 m sideways push each other apart, like bikes in a pack. Nobody loses speed |

To hold your line through a bend, steer into it with `steer = pull ÷ LAT`. If the pull is larger than `LAT`, even full steering can't hold the line, so you must let go of the gas (or slow) before the bend. The minimum speed is below every fish's hairpin safe speed (see *Safe speeds*), so letting go of the gas always gets you round.

### Nitro cells

- **Placement:** only a few per lap, spread evenly round it: 4 on Easy, 3 on Normal, 2 on Hard. Each sits at the racers' middle depth, 1.5–7 m to the left or right, and at least 16 m from any obstacle slot.
- **Looks:** Cyber cells are glowing cyan capsules inside a spinning magenta hoop. Classic cells are glowing golden pearls inside a gold ring.
- **Pickup:** swim within 2.4 m of a cell to grab it. It adds 40% to your tank, up to 100%, and shows **NITRO +40%** with a sound.
- **Sharing:** a taken cell comes back after 30 s, so whoever grabs it first usually denies it to the others that lap. The AI fish collect cells too, and steer for the next one when their tank is below 80%.
- **Gauge:** the speed gauge shows the tank as 10 cells with a percentage, pulsing while nitro is on. Its speed bar runs from 0 to full nitro speed, with a white mark at top speed; the tinted part past the mark is reachable only with nitro.

### Depth

There is no up and down in a race. Every racer, AI rivals included, swims to the canyon's middle depth and holds it (`depth()` in [js/game.js](js/game.js)), so the fish sits in the middle of the canyon on screen and you never have to adjust its height. The track's own climbs and drops carry you with them. Grand Race obstacles are built across that middle level (see [OBSTACLES.md](OBSTACLES.md)).

The one exception is the Flounder: its camouflage takes it down to the floor by itself when a hazard is near (see *Special abilities*).

### Safe speeds

The fastest speed at which a fish can still hold its line through a bend of radius R is:

`safeV = √(0.9 × LAT × R ÷ GRIP)`

That is 90% of full steering. The table shows it as HUD speed for each fish:

| Fish | Handling | Top speed | R = 100 m (sharp) | R = 50 m | R = 20 m (hairpin) |
|---|:-:|:-:|:-:|:-:|:-:|
| Sailfish | 6 | 314 | 317 | 224 | 142 |
| Bluefin Tuna | 5 | 284 | 298 | 211 | 133 |
| Mako Shark | 6 | 299 | 317 | 224 | 142 |
| Barracuda | 8 | 269 | 358 | 253 | 160 |
| Bottlenose Dolphin | 10 | 254 | 401 | 283 | 179 |
| Great White | 4 | 269 | 279 | 197 | 125 |
| Yellowtail Amberjack | 6 | 284 | 317 | 224 | 142 |
| Tiger Shark | 4 | 284 | 279 | 197 | 125 |
| Sturgeon | 6 | 254 | 317 | 224 | 142 |
| Mahi-Mahi | 9 | 284 | 379 | 268 | 169 |
| Bonefish | 7 | 269 | 337 | 238 | 151 |
| Spanish Mackerel | 8 | 284 | 358 | 253 | 160 |
| Squid | 3 | 314 | 260 | 184 | 116 |
| Flounder | 8 | 254 | 358 | 253 | 160 |
| Triggerfish | 9 | 254 | 379 | 268 | 169 |

The Dolphin can take almost every bend flat out, with the Mahi-Mahi and Triggerfish close behind. The Sailfish and the Squid are the fastest on straights but must ease off for hairpins; the Squid turns worst of all. The Great White and Tiger Shark are the hardest to keep off the wall.

### Special abilities

Every fish has one ability. All are passive or automatic: no keys, the same for players and AI rivals, in both modes. The HUD gauge ends with the ability's name and what it is doing, lit while it works; the Fish screen (an icon on each portrait, a panel under the description) and Help → Fish describe it.

| Fish | Ability | What it does |
|---|---|---|
| Sailfish | Sail trim | No bend tighter than 260 m where it is or 25 m ahead for 1.2 s raises the sail: +6% top speed until the next bend |
| Bluefin Tuna | Warm blood | Nitro and boost drain 30% slower (a full nitro tank lasts 5.4 s instead of 3.8 s) |
| Mako Shark | Hunter's reach | Picks up small fish and nitro cells from 60% further away |
| Barracuda | Lightning reflex | Sideways speed answers the steering twice as fast |
| Bottlenose Dolphin | Echolocation | Hazards up to 20 m ahead nudge its steering away from them (up to 0.8 of full steering), and a gate up to 40 m ahead nudges it towards the gap; AI dolphins get the same help |
| Great White | Apex fear | Any racer within 10 m along the track and 6 m across loses 5% top speed; in Run & Escape the Mega Shark swims 6% slower behind it |
| Yellowtail Amberjack | Current rider | Bends pull it 25% less, and scraping the wall costs it no speed |
| Tiger Shark | Iron jaws | Bites straight through pufferfish (Classic) and data blocks (Cyber) on contact, with no speed lost (+25 points in Grand Race; none in Run & Escape, where only small fish score) |
| Sturgeon | Armour plates | Impacts cost a third of the usual speed, and side-by-side bumps never move it (the other racer takes the whole push) |
| Mahi-Mahi | Colour flash | Passing within 2.1 m of an obstacle without touching it: +10% top speed for 1.5 s, and it flashes electric blue |
| Bonefish | Flats sprint | After an impact, three times the acceleration for 2 s |
| Spanish Mackerel | Slipstream | 3–25 m behind another racer and within 4 m of its line: +8% top speed. Its slim body only touches obstacles at 0.62 m instead of 0.9 m |
| Squid | Ink jet | While on nitro (Grand Race) or boost (Run & Escape) it drops an ink cloud every 0.3 s; clouds grow for 4 s. A racer who swims into one loses 15% of its speed and is blinded for 1.6 s (players see ink over the screen, AI rivals swerve). In Run & Escape the shark loses 6 m when it swims into your ink, at most every 3 s |
| Flounder | Seafloor ghost | Low on the floor (more than 5.5 m below the centre), hazards pass over it for up to 3 s; the camouflage refills in 6 s and needs a quarter to start again. In Run & Escape you swim low yourself; in Grand Race the flounder (yours or an AI's) drops to the floor by itself when a hazard is 8–60 m ahead, and comes back up once it has passed |
| Triggerfish | Barrel roll | The first impact is dodged with a full roll; then it recharges for 8 s |

Balance: stat totals run from 25 to 29, and the fish with the lowest totals carry the strongest abilities (Sturgeon 25, Tiger Shark 26). The Mako Shark's attack went from 8 to 7 when it gained Hunter's reach.

### Tracks

I measured the bend radii every 0.05% of each lap:

| Track | Length | Typical bend | Tight bends (sharpest 10%) | Tightest |
|---|:-:|:-:|:-:|:-:|
| Coral Circuit | 2.08 km | 210 m | 146 m | 110 m |
| Twin Trench | 2.13 km | 201 m | 132 m | 101 m |
| Abyss Dive | 2.23 km | 301 m | 146 m | 82 m |
| Rapid Slalom | 2.45 km | 135 m | 50 m | 20 m |
| Manta Ridge | 2.14 km | 379 m | 69 m | 30 m |
| Shipwreck Bay | 2.32 km | 195 m | 65 m | 29 m |
| Volcanic Vents | 2.20 km | 231 m | 112 m | 61 m |
| Pearl Strait | 2.37 km | 266 m | 70 m | 25 m |

- **Coral Circuit, Twin Trench and Abyss Dive:** you can mostly steer through them flat out.
- **Rapid Slalom:** has hairpins where every fish must let go of the gas in time.
- **Manta Ridge, Shipwreck Bay and Pearl Strait** (traced from real-style circuit maps, `cp` + `circuit()` in [js/config.js](js/config.js)): long fast sections broken by a few hairpins (25–30 m) you must ease off for.
- **Volcanic Vents:** a figure-8 whose lower pass dives 80 m under the upper one, so the two tunnels never touch. Every new circuit keeps at least 80 m between any two parts of its route.

Run & Escape tours four tracks in a row (`RUN_LV`), starting from the one you pick.

## Camera and the turn sign

| Feature | What it does |
|---|---|
| Lean | Each racer leans `clamp(v² × curvature × 0.009 + steer × 0.12, ±0.55)` radians into the turn, catching up at 4 per second. The fish rolls 90% of that and the camera 80%, like a rider. The lean is clearest in Classic, where the canyon floor tilts |
| Look into the turn | The camera aims at a point on the track 24 m ahead (21 m in the wide view), shifted 60% of the way towards your fish's side position. The bend shows on screen before you reach it |
| Height | The camera rides low: 1.25 m above your fish, 8 m behind (wide view: 2.3 m, 12 m), and looks almost level down the track (0.45 m above the racers' depth; wide 0.9 m). Your fish, the nitro cells and the obstacles at that depth line up across the middle of the screen. From higher up, things far ahead at your depth looked as if they floated above you (`chase()` in [js/main.js](js/main.js)). Run & Escape keeps its higher camera (2.8 m; wide 5.5 m) |
| World up | Grand Race uses world-up frames in both themes, so bends read as left or right and drops as dives. Cyber Run & Escape keeps the original twisting frames |
| Cyber road | In Cyber Grand Race a neon road runs along the tunnel floor, about 14 m wide: bright edges, a dashed centre line, cross bars every 6 m, and amber chevrons that point into every bend tighter than about 170 m, starting 60 m before it (`roadMat` and the road strip in `buildTrack()`, [js/world.js](js/world.js)). Classic has its canyon floor instead |
| Turn sign | **Easy only**: on Normal and Hard you read the bends yourself (the road chevrons in Cyber still point into them). Ten times a second it scans 20–150 m ahead for the sharpest bend. It shows when that bend's radius is under 170 m, or when you need to ease off |
| Sign text | The label is **HAIRPIN** if the radius is under 45 m, **SHARP** if it is under 100 m, and plain otherwise. Then comes the direction, **LEFT** or **RIGHT** (climbs and dives don't count, since they cost no speed). The arrow points at the bend |
| EASE OFF! | The sign turns red and says EASE OFF! when your speed is more than 2% above the speed from which coasting at 10 m/s² (`EASE`, a little under the water drag) still gets you down to every bend's safe speed in the next 200 m |

## AI rivals

AI fish follow the same physics as the players:

- **Bends:** they let go of the gas in time for every bend in the next 200 m (`slowV(r, EASE, 6, 200, …)`), slow down by water drag, and steer against the pull.
- **Wall:** they lose speed on the wall like players do.
- **Depth:** they keep to the middle depth like the players.
- **Weaving and dodging:** they weave between racing lines, steer round obstacles up to 30 m ahead and aim for gate gaps.
- **Nitro:** they start with a full tank like you. They fire it when the next 140 m is clear enough for nitro speed, and stop at the next bend or when the tank is empty. They refill from nitro cells.
- **Throttle:** they climb to speed with the same gas curve as the players.

AI skill scales both their speed and how hard they take bends:

| Difficulty | AI skill |
|---|---|
| Easy | 0.85 – 0.93 |
| Normal | 0.90 – 0.98 |
| Hard | 0.96 – 1.04 |

### Rivals

The Rivals step (step 05 of the start screen, Grand Race only) chooses the AI field:

- **Your picks:** one card per rival (three, or two in a two-player race). Pick a card, then a fish from the roster under them; a fish already in another card swaps places with it. ← → on the keyboard change the chosen card's fish. Your own fish (P1 / P2 in a two-player race) is marked and can't be picked, and if you later choose a rival's fish as your own, that rival is replaced by a random free fish.
- **Shuffle:** a new random set of picks, which you can still change.
- **Two players:** *Head to head* (just the two of you, no computer rivals), *+1 rival* or *+2 rivals* (the default). Head to head hides the rival cards and the roster; the results and the share card then rank the two of you (1st / 2 and 2nd / 2).
- **Random every race:** a fresh random field for every race, *Run again* included.

Rivals race in their natural colours (your colours are for your own fish), and their portraits on the step are drawn that way. The bottom bar shows the picks (or *Random every race*). Run & Escape skips the step, and the stepper numbers only the steps in play.

Catch-up keeps races close. An AI more than 0.06 laps ahead of the leading player gets 0.95 × speed, and one more than 0.06 laps behind the last player gets 1.06 ×.

## Two players

- **Split screen:** Player 1 races on the left half (WASD side of the keyboard) and Player 2 on the right half (arrow keys).
- **Each half shows:** the player's tag, name (if set) and fish, position and lap, the turn sign (on Easy), toasts, a speed gauge next to the seam, and a controls card during the countdown.
- **Middle panel:** pause, stop, ocean sounds, sound effects and camera buttons, the race time, and the map. The map shows Player 1 in white and Player 2 in gold.
- **Field:** two players, head to head or with one or two AI rivals. Choose *Two-player race* on the first screen, use the P1 / P2 switch on the Fish screen to pick each player's fish, and choose the field on the Rivals step (`RIVC` in [js/ui.js](js/ui.js)).
- **Starting grid:** everyone side by side at the middle depth, 3.6 m apart: Player 1 at −1.8 and Player 2 at 1.8; one rival at 5.4, two at ±5.4. With one player you start at −1.8 between rivals at −5.4, 1.8 and 5.4. Every swimmer is drawn at `FISH_SC` (1.45, in [js/config.js](js/config.js)); side-by-side bumps start at 1.75 × that, and the chase cameras sit close enough for the fish to fill the view.
- **Finish:** a player who crosses the line sees *FINISHED · POSITION n* and cruises on autopilot. The race ends when both players have finished, or 25 s after the first one does. Anyone still racing is then ranked by distance and given a projected time (see *Results and the winner's celebration*).
- **Rendering:** both views draw into one render target, side by side, then share one post-processing pass. `uSplit` centres the lens effects on each half. Each camera carries its own speed lines, and the marine snow moves to whichever camera is drawing.

### No tools in a race

Grand Race racers get no tool set (`r.tl`), so the race HUD has no tool buttons, the tool keys do nothing, and no "UNLOCKED" toasts appear. Speed comes only from the gas and nitro; obstacles are dodged, never smashed. All five tools stay in Run & Escape.

## Championship and track locks

All of this lives in [js/champ.js](js/champ.js).

- **Mode:** *Championship* is the fourth card on the Mode step (mode 3: `FM = 1`, `NP = 1`, `CH = 1`). It's a single-player Grand Race season of 8 rounds, one per track in order (round I is Coral Circuit … round VIII is Pearl Strait).
- **Unlocking:** only a **win** opens the next round. Lose, and the same round is next again (its try count goes up). The Track step becomes the *Championship calendar*: the round to race is the only one you can pick, rounds already won show a trophy, and later ones show a lock with *Win round … to unlock*. ← / → skip shut tracks.
- **Points:** 25 · 18 · 15 · 12 for 1st to 4th (`CH_PTS`), banked only from the race that wins a round. Ties are split by wins, then podiums. The standings show under the track on the calendar and in the results after every round.
- **Fixed for the season:** the 3 rivals and the difficulty are set when round I first starts. After that, the Rivals step shows the season field (locked), the difficulty switch keeps the season's level, and the rivals' fish can't be picked as yours. Your own fish can change between rounds. Rivals get slightly sharper each round (`+0.006` skill per round).
- **End of season:** winning round VIII makes you champion (the title count goes up). Starting round I again begins a new season. *Restart season* on the calendar (click twice) wipes the season in progress and keeps your titles.
- **Run & Escape:** start tracks are locked too. Track I is open, and reaching a track's level in a run opens it as a start (*Track unlocked* shows on the level message). A quick Grand Race and a two-player race keep every track open.
- **Storage:** per player name, in cookies, so a season carries on after the browser is closed: `or_ch_<id>` holds the season (`rv` rivals, `d` difficulty, `res` one entry per round won with every racer's place, your time and the tries, `tr` tries at the current round, `s` seasons started, `w` titles), and the Run & Escape unlocks are `ru` (one bit per track) in that player's `or_p_<id>`.

## Results and the winner's celebration

- **Celebration first:** when a race ends (`raceDone`, state `celeb`), the top three line up on a podium just past the line. The winner is raised in the middle doing barrel rolls, and 2nd and 3rd sway either side. One camera faces them and swings slowly (`podiumCam` in [js/main.js](js/main.js)). There's confetti, a banner with the winner's name, fish and time (*Race winner*, *Round III winner* or *Season champion*), and 1st / 2nd / 3rd tags over the fish. After 5.5 s (`CEL_T`), or on any key or tap, the results open over the podium (`celebEnd`).
- **Every racer gets a time:** a racer who finished shows their finish time. Anyone still swimming when the race ended (the AI field when you cross the line alone, or the other player after the 25 s limit) gets a time projected from their pace so far (race time × 3 laps ÷ laps done). It's never ahead of the racer in front, and it's shown in italics with a note. Each row also shows the gap to the winner. In a championship a points column is added. The personal log still records an unfinished race as DNF, so a projected time never becomes a personal best.

## Players, scores and history

Step 02 of the start screen, **Players**, comes right after Mode: *Who's playing?* with one name, or *Who's racing?* with a name for each player in a two-player race.

- **Names:** up to 16 characters, saved as you type. Under each field, *Played before* lists the names used on this device (the last to play first); click one to play as that player. Left empty, you play as *Player 1* / *Player 2*. While a name field has the keyboard, no game shortcut fires (M, O, C…); Enter goes on and Esc goes back.
- **Where the name shows:** in Grand Race a small plate over that player's fish (in the theme's style, in the player's colour with two players), with a muted plate naming each AI rival's fish, so every racer can be told apart (rival plates grow with distance up to 4× so they stay readable ahead of you, and fade out between 50 and 120 m; Run & Escape has no plates), the HUD title, the results and the share card (top right, *Ahmed vs Sara* with two players; the winner's name is the big word on a two-player card).
- **Captain's log:** the panel beside the fields shows the log of the name being typed or picked, and changes with it: Run & Escape high score (and its fish), race wins out of races, runs, the best race time on each track, and the last 12 results (mode, score or position and time, fish, track, when). With two players a P1 / P2 switch picks whose log it is. A new name starts empty.
- **Hall of fame:** the top 5 Run & Escape scores across every name, and each track's record time and holder.
- **Results:** every finished run or race (DNF included) goes into that player's log. The results show *Your best* / *New personal best* and the record across every player (*High score* / *Track record*, gold when it is new), as one line when the record is yours. With two players: a line for each new personal best, then the track record.
- **Storage:** cookies, so it all stays until the cookies are cleared: `or_names` (the current names), one `or_p_<id>` per player (the id comes from the name, any case: best, best time per track, counts and the last 12 results) and `or_pl` (the players, the last to play first). Up to 16 players are kept; a 17th drops the log of whoever played least recently. Browsers cap a cookie's life at about 400 days, so every visit writes them again. The first version's single record cookie (`or_rec`) moves into the log of whoever set each record.

## Sound

Everything is synthesised in the browser (`js/audio.js`), with no sound files and no instruments:

- **Ocean sounds** behind the game: a low far-off swell, and two surf layers a little left and right that each roll in (2–4 s, louder and brighter), crest and wash out (3–5.5 s) with a fizz of foam, out of step with each other. Every 8–22 s a seagull calls far off, 1–4 times ("kee-ow" then shorter "kyow"s), sometimes answered by a second bird elsewhere.
- **Levels**, measured: in play the surf averages about −35 dB and swells between −41 and −31 dB, peaking around −17 dB, under the sound effects (a point sound peaks at −14 dB), so the effects always stay clear. In their own pitch band (1–3 kHz) the gulls come through 3–6 dB over calm surf and blend in at a wave's crest: distant, not shrill. The ocean is about 3 dB louder on the start screen, a little quieter while paused, and silent when the tab is hidden.
- **Buttons:** the wave button (or M) turns the ocean on or off, the speaker (or O) the effects; both are remembered on this device.

## Tuning

| To change | Edit |
|---|---|
| How hard bends pull | `GRIP` in [js/game.js](js/game.js). Lower it for easier cornering |
| Sideways steering speed | `LAT` in [js/game.js](js/game.js) |
| Water drag off the gas, and wall loss | `DRAG` in [js/game.js](js/game.js) (`6 + 0.09 v`); wall loss 1.4 in `race()` |
| How hard Slow slows, and how slow it goes | `SLOW` (14 m/s² on top of the drag) and `CRAWL` (20% of top speed) in [js/game.js](js/game.js) |
| Racing depth | `depth()` in [js/game.js](js/game.js) (the middle, `y = 0`); the Flounder's dive is `abDive()` in [js/abilities.js](js/abilities.js) |
| Which difficulties get the turn sign | `buildHud()` in [js/game.js](js/game.js): `diff == 0` (Easy) |
| When the turn sign appears, its labels and EASE OFF! | `hudUpd()` in [js/main.js](js/main.js): 170 / 100 / 45 m. `nextTurn()` in [js/game.js](js/game.js): plans with `EASE` (10 m/s²) over 20–200 m |
| AI pace in bends | `aiStep()` in [js/game.js](js/game.js): the `slowV` margin `0.97 + (skill − 0.9) × 0.4` |
| AI skill per difficulty | `start()` in [js/game.js](js/game.js): `[.85, .9, .96][diff]` |
| Camera lean and look-ahead | `chase()` in [js/main.js](js/main.js), plus the lean line in `race()` |
| Minimum speed and gas pull | `IDLE` and `throttle()` in [js/game.js](js/game.js) |
| Nitro power and tank size | `nitroMul()` and `nitroT()` in [js/game.js](js/game.js) |
| Nitro cells: count, refill, return time | `NITRO_N` in [js/world.js](js/world.js) (4 / 3 / 2 per lap by difficulty); `nitroUpd()` in [js/game.js](js/game.js) (+40%, 30 s) |
| Keys | `CTL` (move, gas, nitro) and `TK2` (Run & Escape tools) at the top of [js/game.js](js/game.js); `inp()` turns ↑ / ↓ into gas / slow in Grand Race. Update `CTL_HELP`, `DUO_HELP` and `TOUCH_HELP` in [js/ui.js](js/ui.js) to match. Help → Controls, the countdown card and the pause menu all read from them |

## Known limits

- **Key ghosting:** many keyboards can't register more than a few keys at once. Two players holding gas and steering at the same time may occasionally drop a key press. A gaming keyboard, or one with n-key rollover, avoids this.
- **No gamepads yet:** the controls are keyboard and touch only.
- **Two players need a keyboard:** the touch controls drive Player 1 only.
- **Lean is subtle in Cyber:** the neon tube is round, so the camera lean shows less there than in the Classic canyon.

## Where things are

| What | File |
|---|---|
| Keys (`CTL`, `TK2`), handling (`GRIP`, `LAT`, `race`, `bend`, `safeV`, `slowV`, `nextTurn`), side-by-side bumps (`bump`), finishing (`finish`, `raceDone`, `rank`) | [js/game.js](js/game.js) |
| AI cornering (`aiStep`), Run & Escape tools (`useTool`, `fireLaser`, `toolsUpd`), the starting grid and two-player setup (`start`), the HUD for one or two players (`buildHud`) | [js/game.js](js/game.js) |
| Chase camera and lean (`chase`), turn sign and HUD updates (`hudUpd`), split-screen render loop, the podium camera and place tags (`podiumCam`) | [js/main.js](js/main.js) |
| Championship season (`chGet`, `chBegin`, `chLog`, `chTable`, `chPanel`, `CH_PTS`), track locks (`trkOpen`, `trkWhy`, `trkFix`), Run & Escape unlocks (`runOpen`, `runUnlock`) | [js/champ.js](js/champ.js) |
| Results with projected times and gaps (`raceDone`), the winner's celebration (`celebStart`, `celebUpd`, `celebEnd`) | [js/game.js](js/game.js) |
| Locked tracks, season panel, points column, celebration overlay | [scss/components/_champ.scss](scss/components/_champ.scss) |
| Fish abilities: the multipliers the movement code reads (`abGrip`, `abWall`, `abTop`, `abAcc`, `abDrain`, `abReach`, `abK`, `abShark`, `abHitR`, `abKeep`, `abStiff`), `abUpd`, `abSonar`, `abTouch`, `abNear`, `abFrame` (Apex fear and ink), the HUD line (`abChip`, `abState`) and ink clouds (`inkDrop`, `inkUpd`); names and texts in `ABIL` in [js/config.js](js/config.js) | [js/abilities.js](js/abilities.js) |
| World-up frames for Grand Race (`frame`), split-screen post-processing (`uSplit`), nitro cells (`nitroKit`, `buildNitro`) | [js/world.js](js/world.js) |
| Speed and nitro rules (`IDLE`, `DRAG`, `EASE`, `throttle`, `nitroT`, `nitroMul`, `race`, `step`), cell pickups (`nitroUpd`, `nitroAhead`), race gauge markup (`speedRace`) | [js/game.js](js/game.js) |
| Start screen steps (`goStep`, `lobbyNext`, `stepOn`), P1 / P2 fish picking (`PICK`, `pickFish`, `syncRoster`), the Rivals step (`RIV`, `RIVR`, `fixRivals`, `rivalsNow`, `renderRivals`, `pickRival`), controls cards for the countdown and the pause menu (`ctlBlock`, `introHtml`, `pauseCtl`), Help pages (`renderHelp`, `renderCtlHelp`, `renderLadder`) | [js/ui.js](js/ui.js) |
| Live camera preview on the Briefing step (`demo`, `demoUI`) | [js/game.js](js/game.js), with the camera and view offset in [js/main.js](js/main.js) |
| Players: names, each player's log and the records across players in cookies (`NAMES`, `PL`, `logRun`, `logRace`, `recLines`, `topRun`, `topRace`), the Players step (`renderWho`, `renderLog`, `initPlayers`) and the name plates over the fish (`nameTag`, `tagUpd`) | [js/profile.js](js/profile.js) |
| Lobby markup (Players and Rivals steps), Help → Controls and FAQ | [index.html](index.html) |
| Wall-scrape sound | [js/audio.js](js/audio.js) |
| Turn sign, touch Slow / Gas pedals and ◀ ▶, two-player HUD, countdown controls card | [scss/layout/_hud.scss](scss/layout/_hud.scss) |
| Rival cards and roster | [scss/components/_cards.scss](scss/components/_cards.scss), with the step's layout in [scss/layout/_lobby.scss](scss/layout/_lobby.scss) |
| Players step (name cards, Captain's log, Hall of fame) | [scss/layout/_lobby.scss](scss/layout/_lobby.scss) |
| The record lines on the results | [scss/layout/_overlays.scss](scss/layout/_overlays.scss) |
| Help pages, including the start-screen stepper (`.hsteps`) | [scss/components/_help.scss](scss/components/_help.scss) |
| Split-screen seam | [scss/layout/_overlays.scss](scss/layout/_overlays.scss) |
