# Ocean Run · Obstacles, difficulty and levels

Obstacles depend on two things: the **difficulty** chosen on the start screen and the **level** you are on. Each difficulty has its own set of obstacle kinds, its own amounts and sizes, and its own speeds. In Run & Escape a new kind usually joins at each level. Grand Race always uses the **level II** set of the chosen difficulty.

**Help → Hazards** explains each kind. Its *What each level brings* section has a difficulty switch and shows the exact list for each level and for Grand Race. The Briefing step of the start screen links straight to it.

## Obstacle kinds

Kinds are listed in the order they are introduced. Each one has its own look in each theme and plays the same in both.

| # | Kind | Classic look | Cyber look | Behaviour | Hit area |
|---|------|--------------|------------|-----------|----------|
| 0 | Boulder | Puffed-up pufferfish: sandy with dark spots, covered in spines, slowly turning and puffing (a rock would float) | Solid red neon crystal with bright edges | Hangs still somewhere in the canyon | Sphere, radius 0.95 × size (the spines reach a little past it) |
| 1 | Spire | Rock pillar from the wall | Solid purple neon pylon | Juts in from the wall, never from the open Classic ceiling | Capsule, radius 1.1, length 2 + (8–11) × `sz` |
| 2 | Drifter | Sea nettle jellyfish (amber bell, trailing tentacles) | Spiked neon mine | Circles slowly across the swim area and bobs along the track | Classic: capsule from the bell 2.4 × scale down, radius 1.05 × scale. Cyber: sphere, radius 1.4 × scale |
| 3 | Lunger | Giant moray eel in a rock burrow | Laser lance from a wall emitter | Waits in the wall, strikes inwards, holds, pulls back | Capsule from the wall to the tip, radius 0.75 (eel) or 0.55 (lance) |
| 4 | Gate | Reef arch: a rock wall with one gap | Hex barrier with a green-ringed gap | Closes the whole canyon except one round gap. On Hard the gap turns | Only while a fish crosses the wall. Its centre must stay within `gap − 0.9` of the gap's centre |

A fish is hit when it comes within **0.9** of an obstacle's surface. After a hit it can't be hit again for 0.8 s, and its speed is multiplied by the difficulty's `hit` value.

### Lunger timing

Each lunger repeats a cycle of `(3.4–4.8 s) / mv`:

| Phase | Share of cycle | What you see |
|-------|----------------|--------------|
| Waiting | 42% | Only the eel's head shows (0.9 out). A lance flickers during the last part of this phase |
| Strike | 14% | Shoots out to 6.5 + 2.5 × `sz` + up to 1.5 |
| Hold | 24% | Fully out |
| Retract | 20% | Pulls back into the wall |

The safest time to pass is while it is waiting.

## Difficulty profiles

All values live in `DF2` in [js/config.js](js/config.js).

| | Easy | Normal | Hard |
|---|---|---|---|
| Threat at the start (`s`) | 0% | 8% | 20% |
| Run & Escape threat cap, levels I–IV (`cap`) | 35 / 42 / 50 / 58% | 45 / 55 / 65 / 75% | 60 / 72 / 85 / 95% |
| Run & Escape least gap between obstacles, levels I–IV (`gm`) | 130 / 120 / 110 / 100 m | 110 / 100 / 92 / 85 m | 92 / 85 / 78 / 72 m |
| Grand Race threat cap (`rc`) | 45% | 65% | 85% |
| Grand Race least gap between obstacles (`rg`) | 150 m | 120 m | 95 m |
| Obstacle size (`sz`) | 0.8 | 1.0 | 1.15 |
| Speed of moving obstacles (`mv`) | 0.6 | 1.0 | 1.4 |
| Gate gap radius (`gap`, plus up to 0.4) | 5.4 | 4.6 | 3.9 |
| Gate gap turn rate (`spin`) | none | none | 0.35 rad/s (about 20°/s) |
| Speed kept after a hit (`hit`) | 65% | 50% | 40% |

**Slots.** Each track gets obstacle slots at least the gap above apart (about 12–21 per 2.1–2.4 km lap), none in the first 220 m of a lap or its last 60 m. In Run & Escape the slots sit only in the open water between two trails of small fish, at least 8 m clear of both, so a trail is never blocked and collecting stays the main job. Nitro cells in Grand Race move on 25 m at a time until they are 16 m clear of every slot.

**Threat** is the share of the slots that hold an obstacle. It is shown in the HUD. It grows with the lap, not the score (`threat()` in [js/game.js](js/game.js)): from `s` at the start, smoothly up to the cap by the end of lap 2, then steady for lap 3. So lap 1 is nearly clear and the field fills up as you settle in. In Run & Escape each later level starts from half the previous level's cap.

Every obstacle has a reveal value between 0 and 1, and it comes out once the threat passes that value. Harder kinds get a small offset (+0.04 per kind number), so boulders come out first and gates last.

At full threat, Normal has about 7 obstacles per lap on Run & Escape level I, 15 on level IV, and 10 in Grand Race (before this change: 48, 64 and 54, out from early on, because the threat followed your score).

## Obstacles per level

The `mix` row of each level gives a weight to each kind (boulder, spire, drifter, lunger, gate). Every obstacle slot on the track is picked from these weights. **New** marks the level where a kind first appears.

### Easy

| Level | Boulders | Spires | Drifters | Lungers | Gates |
|-------|:-:|:-:|:-:|:-:|:-:|
| I | 1 | – | – | – | – |
| II | 1 | 0.35 **new** | – | – | – |
| III | 1 | 0.35 | 0.35 **new** | – | – |
| IV | 1 | 0.4 | 0.4 | – | 0.25 **new** |

Easy has no lungers. Its gates are rare (the threat cap hides about half of them) and have the widest gap.

### Normal

| Level | Boulders | Spires | Drifters | Lungers | Gates |
|-------|:-:|:-:|:-:|:-:|:-:|
| I | 1 | 0.5 | – | – | – |
| II | 1 | 0.5 | 0.4 **new** | – | – |
| III | 1 | 0.5 | 0.4 | 0.35 **new** | – |
| IV | 1 | 0.5 | 0.4 | 0.35 | 0.3 **new** |

### Hard

| Level | Boulders | Spires | Drifters | Lungers | Gates |
|-------|:-:|:-:|:-:|:-:|:-:|
| I | 1 | 0.6 | 0.5 | – | – |
| II | 1 | 0.6 | 0.5 | 0.45 **new** | – |
| III | 1 | 0.6 | 0.5 | 0.45 | 0.35 **new** |
| IV | 0.8 | 0.6 | 0.6 | 0.55 | 0.5 |

Hard level IV adds no new kind. Instead it shifts the mix towards drifters, lungers and turning gates.

### Grand Race

Grand Race uses level II of the chosen difficulty:

- Easy: boulders (pufferfish in Classic) and spires.
- Normal: adds sea nettles.
- Hard: adds moray eels.

Grand Race racers keep to the canyon's middle depth and only steer left and right, so its obstacles stand across that level: boulders (pufferfish) within 1 m of the middle depth and up to 6.5 m to either side, spires and eels from the side walls, sea nettles circling across the middle. Every one of them is something to steer round.

None of these sets has gates. A custom mix with gates still works: in Grand Race a gate's gap is put at the middle depth, to one side, and the AI fish aim for it.

The AI fish steer round anything up to 30 m ahead that overlaps their line (away from its side, or towards the roomier side when it is dead ahead). About one in seven rivals never looks, so rivals still crash now and then (about 0.8 hits per AI lap for the ones that look).

## Fairness rules

These rules are in `buildObstacles()` ([js/world.js](js/world.js)) and `obsUpd()` ([js/game.js](js/game.js)):

- **No pop-ins.** An obstacle never appears or disappears less than 120 m ahead of you or 8 m behind you. It waits until you have passed or until it is far away.
- **A quiet start.** Nothing in the first 220 m of a lap, and no lunger or gate in the first 400 m.
- **Spacing.** Obstacles always stand at least the difficulty's gap apart (`gm`, `rg`), and never on a trail of small fish.
- **Breathing room.** Lungers and gates are always at least three obstacle slots apart. A slot that breaks this rule becomes a spire, or a boulder if the level has no spires.
- **Reachable gaps.** A gap's centre is at most 4.2 from the canyon's centre, and you can steer out to 9, so every gap can be reached.
- **Honest edges.** A gate's visible rim sits slightly outside its hit area, so passing close to the edge never counts as a hit.
- **Nothing hangs from the open water.** In Classic the canyon ceiling is open, so spires come only from the lower walls and floor, and lungers only from the lower half.
- **Repeatable layouts.** Each track, difficulty and level has a fixed layout. Retrying gives the same course, and the next level gives a different one.

## Tools against obstacles

- **Shield**: smashes any obstacle you touch, including the gate wall (no points: Run & Escape scores small fish only).
- **Laser**: every shot destroys all obstacles in the 140 m ahead.

## Tuning and extending

**Change the balance.** Edit `DF2` in [js/config.js](js/config.js); no other file needs to change. The start screen, the Hazards list and the level-up message ("New hazard: …") all read from it.

**Add a new kind**:

1. Add an entry to `OBK` in [js/config.js](js/config.js) with its Classic and Cyber names and a one-line description.
2. Add a weight column for it to every `mix` row in `DF2`.
3. In `buildObstacles()` ([js/world.js](js/world.js)):
   - Add a branch that builds its meshes for both themes.
   - Set its hit area: `a`, `b` and `rad` for a capsule (`a = b` makes a sphere), or a custom test like the gate's.
   - Put any reusable geometry and materials in `classicKit()` / `cyberKit()`.
4. If it moves, update it in `obsUpd()` ([js/game.js](js/game.js)). Keep `a`/`b` in sync with the mesh.
5. If its hit test isn't a capsule, extend `obsDist()` ([js/game.js](js/game.js)).
6. Describe it in the Help → Hazards tab in [index.html](index.html) and in this file.

## Where things are

| What | File |
|------|------|
| Kinds (`OBK`) and difficulty profiles (`DF2`, `DIFF_TXT`) | [js/config.js](js/config.js) |
| Obstacle meshes, layout and hit areas: `classicKit`, `cyberKit`, `archGeo`, `buildObstacles` | [js/world.js](js/world.js) |
| Reveal, movement, collisions and AI avoidance: `obsUpd`, `obsDist`, `collect`, `aiStep`, `obLv` | [js/game.js](js/game.js) |
| Threat (`threat`) | [js/game.js](js/game.js), shown by `hudUpd` in [js/main.js](js/main.js) |
| Trails of small fish the slots keep clear of (`CLU`, in `buildTrack`) | [js/world.js](js/world.js) |
| Start-screen Hazards list (`renderHazards`, `newKinds`) | [js/ui.js](js/ui.js) |
| Hazards list styles | [scss/components/_hazards.scss](scss/components/_hazards.scss) |
| "New hazard" chip styles | [scss/layout/_overlays.scss](scss/layout/_overlays.scss) |
