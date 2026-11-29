// The story: the spaces (globe, outside, interiors) and every chapter's camera, hotspots and notes.
'use strict';

// ================================================================ spaces
const spaces = { globe: globeSpace, out: exterior, atrium, mahara, suite };
Object.values(spaces).forEach((g) => { g.visible = false; scene.add(g); });
const interiorBg = { atrium: new THREE.Color(0xcfdde4), mahara: new THREE.Color(0x02070d), suite: new THREE.Color(0x120e0a), globe: DARK.clone() };
let curSpace = null;
function setSpace(name) {
  if (name === curSpace) return false;
  curSpace = name;
  for (const [k, g] of Object.entries(spaces)) g.visible = k === name;
  const inside = name !== 'out';
  if (!inside && skyEnv) scene.environment = skyEnv;
  scene.fog = inside ? null : fogOut;
  scene.background = inside ? (cyber ? CYBER_BG : interiorBg[name]) : null;
  camera.fov = name === 'atrium' ? 66 : name === 'mahara' || name === 'suite' ? 58 : 36;
  camera.near = name === 'out' ? 10 : name === 'globe' ? 2 : 0.2;
  camera.updateProjectionMatrix();
  if (inside) {
    scene.environmentIntensity = name === 'mahara' ? 0.15 : name === 'globe' ? 0.2 : 0.5;
    scene.environment = roomEnv;
    renderer.toneMappingExposure = 1.0;
    mats.sail.emissiveIntensity = 0;
  }
  highlight.visible = false;
  closePin();
  return true;
}

// ================================================================ chapters
// ============================================================================================
// CHAPTERS — the heart of the story. One entry per <section class="ab-chapter" id="..."> above.
//
//   space   'globe' | 'atrium' | 'mahara' | 'suite'   (omit = outside, the 3D hotel)
//   layout  'left' | 'center'                          must match the section's layout-* class
//   bg      'cream' | 'dark' | 'sky'                    outside only: plain cream, plain dark, or real sky
//   night   0..1                                        outside only: 0 = midday, 1 = night (lit sail)
//   dayModel true                                       outside only: sky and sea follow `night`, the hotel keeps
//                                                       its daytime lighting and colours
//   cam     { target, dir, dist }                       camera shot (see guide at the top of the file);
//           optional phoneDist = distance on phones (interiors, where FIT doesn't apply)
//           { focus: 'MeshOrGroupName', dir, dist }     aim at the centre of a named model part instead
//   frame   [topEdge, dubai]                            globe only: screen-height fractions (0 top, 1 bottom)
//   focus   ['Island', ...]                             outside only: these parts stay solid, the rest fade
//   xray    true                                        with focus: the rest fades almost away (fainter ghost)
//   piles   true                                        show the foundations: the concrete piles in a trench cut
//                                                       into the seabed, with the sea turned see-through
//   labels  ['UAE', 'DUBAI', ...]                       globe labels to show (keys from labelDefs)
//   outline / dubaiOutline  true                        dotted UAE / Dubai outline on the globe
//   pins    [PI(title, text, () => position)]           orange hotspots; position is a THREE.Vector3
//   annot   { color, paths: [[V3, V3...]], label: { at: V3, text } }   hand-drawn lines + label
//   drift   true                                        slow sway of the camera while resting
//   walk    true | 'lead'                               reach this chapter's camera in a straight line from the
//                                                       previous chapter's (same space; walks through doorways).
//                                                       true: aim lags (through a door); 'lead': aim turns early
//
// Handy helpers for positions: V(x, y, z), worldOf(tower, V(...)) for tower-relative points,
// centerOf('PartName'), surf(side, height, depth, offset) for a point on a glass side wall.
// ============================================================================================
const PI = (title, text, anchor, storyOnly = false) => ({ title, text, anchor, storyOnly });
// annotation: { color, paths: [[V3...], ...], label: { at: V3, text, anchor } }
// tick(a, b, len): a dimension line from a to b with short end ticks (used by annot.paths).
const tick = (a, b, len, axis = V(1, 0, 0)) => [[a.clone().addScaledVector(axis, -len), a.clone().addScaledVector(axis, len)], [b.clone().addScaledVector(axis, -len), b.clone().addScaledVector(axis, len)], [a, b]];
// positions read from the model, so labels follow it if burjAlArab.js changes
const helipadC = centerOf('HelipadDeck').add(V(0, 0.6, 0));
const podBox = new THREE.Box3().setFromObject(get('SkyviewPodBody'));
const spineBack = worldOf(tower, V(0, 0, -14)).z;   // back face of the spine (SPINE_DEPTH in burjAlArab.js)
const anchors = model.userData.anchors;
const chapters = {
  uae: { space: 'globe', layout: 'center', frame: [0.56, 0.78], labels: ['UAE'] },
  dubai: { space: 'globe', layout: 'center', frame: [0.43, 0.69], labels: ['UAE'], outline: true },
  jumeirah: { space: 'globe', layout: 'center', frame: [0.34, 0.68], labels: ['DUBAI'], outline: true },
  dubaicoast: {
    space: 'globe', layout: 'center', labels: ['DUBAI_CITY', 'BURJ'], dubaiOutline: true, zoomIn: true,
    cam: (() => { const t = globeWorld(25.1412, 55.1853); return { target: t, dir: t.clone().normalize().add(V(0, -0.06, 0.18)).normalize(), dist: 6.5 }; })(),
  },
  overview: { bg: 'sky', layout: 'center', cam: { target: V(0, 60, 10), dir: V(0.42, 0.62, 0.66), dist: 980 } },
  explore3d: { bg: 'dark', layout: 'left', cam: { target: V(0, 150, 0), dir: V(0.6, 0.1, 0.8), dist: 680 } },
  design: {
    bg: 'sky', layout: 'left', cam: { target: V(10, 165, 0), dir: V(0.55, 0.1, 0.83), dist: 760 },
    annot: { color: '#ef6a2e', paths: [...tick(V(72, 7, -10), V(72, 328, -10), 5), [V(60, 202, -10), V(84, 202, -10)]], label: { at: V(84, 172, -10), text: '321 m' }, label2: { at: V(90, 210, -10), text: 'roof ≈ 200 m', small: true } },
  },
  // the last view, after the finale: an aerial along the coast (after an aerial photograph), high over the sea on
  // the bridge side (camera at -1090, 945, -615), looking along Jumeirah Beach past the hotel to the Jumeirah Beach
  // Hotel and its marina. No hotspots: it's simply the view.
  setting: { bg: 'sky', layout: 'left', cam: { target: V(210, 20, 220), dir: V(-0.7213, 0.514, -0.4643), dist: 1800 } },
  island: {
    bg: 'sky', layout: 'left', cam: { target: V(-20, -6, 18), dir: V(0.62, 0.3, 0.73), dist: 470 }, focus: ['Island'],
    pins: [
      PI('The bridge', 'A private curving bridge links the island to Jumeirah Beach, about 280 m away.', () => anchors.bridge),
      PI('Pool lawn', 'Behind the tower, a lawn ringed by palms holds the pool, sun loungers and umbrellas.', () => anchors.pool),
      PI('Wave breakers', 'Perforated concrete blocks in a honeycomb pattern break up waves before they reach the hotel.', () => anchors.revetment),
    ],
  },
  // the foundations: a cutaway under the island (everything above the seabed turns see-through; see "the foundations"
  // near the top of the JS for the piles and the trench)
  foundation: {
    bg: 'sky', layout: 'left', piles: true, focus: ['Foundations'], xray: true, cam: { target: V(-14, -26, 2), dir: V(0.5, 0.45, 0.74), dist: 220 },
    pins: [
      PI('230 piles', 'Under its V-shaped footprint the tower stands on 230 concrete piles. Their layout here is illustrative.', () => V(0, -12, 12)),
      PI('Sand, not rock', 'There is no bedrock under the island, only layers of sand. The piles are held by friction along their sides.', () => V(-46, -28, -20)),
    ],
  },
  // side view of the section face: the camera is below the seabed, in front of the cut (z > TRENCH.z1)
  pileDepth: {
    bg: 'sky', layout: 'left', piles: true, focus: ['Foundations'], xray: true, cam: { target: V(0, -26, 40), dir: V(0.5626, 0.0525, 0.8251), dist: 266.6 },
    annot: { color: '#ef6a2e', paths: tick(V(52, -4, 66.5), V(52, -44, 66.5), 3), label: { at: V(57, -24, 66.5), text: '40 m' } },
    pins: [PI('Concrete piles', 'Each pile is a 40-metre column of concrete set deep into the sand below the island.', () => V(28, -14, 44))],
  },
  spine: {
    bg: 'sky', layout: 'left', cam: { target: V(0, 150, -22), dir: V(0.5, 0.12, -1), dist: 440 }, focus: ['MainSpine', 'SkyviewRestaurant', 'Island'],
    pins: [
      PI('The mast', 'The concrete mast at the back is where the two wings meet. It rises past the roof to where the arches join it.', () => worldOf(tower, V(0, 120, -14.5))),
      PI('The spire', 'Above the top floor at 197.5 m, the spire continues to 321 m. None of it is occupied.', () => worldOf(tower, V(0, 290, -7))),
    ],
  },
  exoskeleton: {
    bg: 'sky', layout: 'left', cam: { target: V(-20, 135, 0), dir: V(-1, 0.12, 0.22), dist: 420 }, focus: ['Exoskeleton', 'Island'],
    annot: { color: '#ef6a2e', paths: [[surf(-1, 75, 20, 3), V(-70, 40, 40)]], label: { at: V(-74, 30, 44), text: '85 m trusses' } },
    pins: [
      PI('The arch', 'A great white arch rises from the island on each side and curves back to meet the mast high above the roof.', () => curveAt('ExoskeletonLeftArch', 0.5)),
      PI('Outriggers', 'At three levels, horizontal outriggers and braces tie each arch back to the building.', () => surf(-1, 107, 37, 6)),
    ],
  },
  sail: {
    bg: 'sky', layout: 'left', cam: { target: V(0, 135, 40), dir: V(0.16, 0.06, 1), dist: 440 }, night: 1, focus: ['FabricSail', 'Exoskeleton', 'Island'],
    pins: [PI('Double fabric skin', 'Two layers of PTFE-coated glass fibre, 60 cm apart, filter heat and glare.', () => vertexOf('SailFabric', 30 * 25 + 12))],
  },
  core: {
    bg: 'sky', layout: 'left', cam: { target: V(0, 110, 14), dir: V(-0.9, 0.22, 0.45), dist: 320 }, focus: ['GlassCore', 'MainSpine', 'Island'],
    pins: [PI('Glass walls', 'The suites sit behind blue glass, banded in white at every duplex level.', () => vertexOf('GlassCurtainWallLeft', 20 * 9 + 4))],
  },
  helipad: {
    bg: 'sky', layout: 'left', cam: { focus: 'Helipad', dir: V(-0.55, 0.42, 0.72), dist: 120 },
    annot: { color: '#ef6a2e', paths: tick(helipadC.clone().add(V(-13.5, 1.2, 0)), helipadC.clone().add(V(13.5, 1.2, 0)), 1.6, V(0, 1, 0)), label: { at: helipadC.clone().add(V(0, 5, 0)), text: '≈ 27 m' } },
    pins: [PI('The cone', 'The pad sits on an inverted steel cone that projects forward over the top of the sail.', () => worldOf(get('HelipadCone'), V(0, 2, 0)))],
  },
  skyview: {
    bg: 'sky', layout: 'left', cam: { focus: 'SkyviewRestaurant', dir: V(0.95, 0.16, -0.45), dist: 150 },
    annot: { color: '#ef6a2e', paths: tick(V(podBox.max.x + 3, podBox.min.y, spineBack), V(podBox.max.x + 3, podBox.min.y, spineBack - 27), 1.6, V(0, 1, 0)), label: { at: V(podBox.max.x + 3, podBox.min.y - 7, spineBack - 13.5), text: '27 m' } },
    pins: [PI('Al Muntaha', 'The restaurant hangs 200 m above the Gulf. Its name means "the highest".', () => centerOf('SkyviewGlazing').add(V(0, 1, -10)))],
  },
  // FRONT FACE + ARRIVAL — back round to the beach side for the whole hotel face on (daylight), then a straight
  // flight in to the entrance (`zoomIn`). The fade from `arrive` dollies on towards the entrance before cutting
  // to the forecourt outside the atrium's doors, so it reads as walking up to them.
  frontface: { bg: 'sky', layout: 'left', cam: { target: V(0, 150, 30), dir: V(0.12, 0.1, 1), dist: 640 } },
  arrive: {
    // close on the entrance gate, from just right of the cascade fountain so the camera looks past the cone
    bg: 'sky', layout: 'left', zoomIn: true, cam: { target: anchors.entrance.clone().add(V(0, 4, 0)), dir: V(0.35, 0.2, 1), dist: 68 },
    pins: [
      PI('The entrance', 'A dark granite gateway with a gold plaque on each pier, standing in front of the glazed entrance under its curved canopy.', () => anchors.entrance),
      PI('Cascade fountain', 'Water runs down a stepped cone of granite into a round black basin in front of the entrance.', () => anchors.fountain.clone().add(V(0, 2, 0))),
    ],
  },
  // THE LOBBY AND THE ATRIUM — ten stops in one space, walked in straight lines (checked against the plan in
  // INTERIOR 1: the entrance stands 12 m in front of the sail line and the aquariums stop at z = 36, leaving an open
  // lobby between the doors and the cascade). Outside the doors
  // (the fade-in lands on the forecourt) → in through the doorway to a view of the whole lobby → the left side:
  // reception → the lounge → the gold columns → across to the right side: the lobby fountain → the lifts → the
  // aquariums → the centre: the foot of the stepped fountain → up the cascade to the atrium floor, looking up its
  // 180 m.
  // outside the doors, which stand EXT = 12 m in front of the sail line (INTERIOR 1); then just inside them, on the
  // door's centre line, looking across the open lobby to the lounge, the aquariums and the cascade
  lobby: { space: 'atrium', layout: 'left', cam: { target: V(0, 4.2, 38), dir: V(0, -0.0614, 0.9981), dist: 30 } },
  lobbyHall: { space: 'atrium', layout: 'left', walk: true, cam: { target: V(-10, 3.0, 30), dir: V(0.4311, 0.0392, 0.9014), dist: 25.51 } },
  reception: {
    space: 'atrium', layout: 'left', walk: 'lead', cam: { target: V(-26.6, 2.3, 32.9), dir: V(0.7065, -0.0398, 0.7065), dist: 10.05 },
    pins: [PI('Reception', 'The reception desk sits inside a golden arch of nested rings, against a deep blue wall.', () => atriumAnchors.reception)],
  },
  seating: {
    space: 'atrium', layout: 'left', walk: 'lead', cam: { target: V(-18.2, 0.9, 30.6), dir: V(0.3995, 0.1271, 0.9079), dist: 11.02 },
    pins: [PI('Lobby lounge', 'A long, curving red sofa on a carpet of orange and red swirls, under a layered ceiling of white and gold.', () => atriumAnchors.lounge)],
  },
  lobbyFountain: {
    space: 'atrium', layout: 'left', walk: 'lead', cam: { target: V(17.2, 0.6, 29.0), dir: V(-0.4974, 0.1599, 0.8527), dist: 11.26 },
    pins: [PI('Lobby fountain', 'Jets arc in from the rim of a round pool lined with green and gold mosaic.', () => atriumAnchors.pool)],
  },
  lifts: {
    space: 'atrium', layout: 'left', walk: 'lead', cam: { target: V(26.6, 2.0, 33.0), dir: V(-0.8393, 0, 0.5437), dist: 8.46 },
    pins: [PI('The lifts', 'Lift doors patterned in gold and black are set into walls of polished gold bands.', () => atriumAnchors.lifts)],
  },
  aquariums: {
    // from the gap between the escalator and the tank, looking along the glass so the plants and schools stream
    // away from you
    space: 'atrium', layout: 'left', walk: 'lead', cam: { target: V(11.2, 4.6, 24), dir: V(-0.1765, -0.0136, 0.984), dist: 14.7 },
    pins: [PI('Aquariums', 'Floor-to-ceiling tanks framed in gold line the escalators up from the lobby.', () => V(9.6, 6, 30))],
  },
  columns: {
    // from the left of the lobby by the front glass, looking along the row of columns and their arches
    space: 'atrium', layout: 'left', walk: 'lead', cam: { target: V(-18, 14, 14), dir: V(0.0817, -0.346, 0.935), dist: 30.6 },
    pins: [PI('Gold columns', 'Spindle-shaped columns finished in 24-carat gold leaf, linked by crescent arches. About 1,790 m² of gold leaf is used across the hotel.', () => V(-14.4, 20, 11.2))],
  },
  fountain: {
    space: 'atrium', layout: 'left', walk: 'lead', cam: { target: V(0, 6.5, 22), dir: V(0, -0.164, 0.986), dist: 21.9 },
    pins: [
      PI('Stepped fountain', 'Black granite steps form a cascade between the escalators, with jets of water leaping from step to step.', () => V(0, 7, 27)),
      PI('Atrium fountain', 'A star of black granite on the atrium floor. Its central jet climbs as high as 42 m and falls back as spray.', () => V(0, 19, 2)),
    ],
  },
  atrium: {
    // reached by climbing the cascade (aim lagging, so you look up the steps first, then up the atrium)
    space: 'atrium', layout: 'left', walk: true, cam: { target: V(0, 80, -30), dir: V(0, -0.845, 0.535), dist: 82.3 },
    // the height line runs straight up the middle of the atrium (x = 0, 44 m in front of the camera), so from this
    // upward view it reads as one vertical line from the bottom of the screen to its end mark near the top
    annot: { color: '#ef6a2e', paths: tick(V(0, 8, -30), V(0, 186, -30), 2.5), label: { at: V(6, 120, -30), text: '180 m' } },
  },
  // ON TO AL MAHARA — the fade from the atrium lands in the passage, facing the restaurant's doors; the next scroll
  // walks in through them (`mahara` has walk: true; the walk crosses the 3.6 m doorway at about 2.9 m)
  maharaGate: { space: 'mahara', layout: 'left', cam: { target: maharaAnchors.gate.clone(), dir: maharaAnchors.out.clone().setY(-0.04), dist: 7.5 } },
  mahara: {
    space: 'mahara', layout: 'left', walk: true, cam: { target: V(0, 2.8, 0), dir: V(0.86, 0.02, 0.51), dist: 17.5 },
    annot: { color: '#ffb36b', paths: [Array.from({ length: 49 }, (_, i) => V(Math.cos((i / 48) * TAU) * 7.4, 6.2, Math.sin((i / 48) * TAU) * 7.4))], label: { at: V(4.5, 6.9, 6.5), text: '990,000 litres' } },
    pins: [PI('Tableside view', 'Red velvet chairs face the tank, so diners eat alongside the fish. Here the tank is shown as a planted aquascape with schools of tetras and rasboras.', () => tables[1].clone().add(V(0, 0.6, 0)))],
  },
  // close-up of the same tank, slowly swaying round it so the schools pass through the frame
  aquarium: {
    space: 'mahara', layout: 'left', cam: { target: V(0, 3.5, 0), dir: V(0.86, 0.12, 0.51), dist: 10.5, phoneDist: 14 }, drift: true,
    pins: [
      PI('Seiryu stones', 'Blue-grey Seiryu stone, a favourite of aquascapers. Tall stones frame the sand path and small ones are scattered through the carpet.', () => maharaAnchors.stone),
      PI('Stem plants', 'Red, pink and green stem plants grow into rounded bushes behind the stones, above a carpet of tiny leaves.', () => maharaAnchors.bush),
    ],
  },
  // THE ROYAL SUITE — six stops, walked in straight lines: the corridor outside its doors (the fade lands here),
  // the entrance hall, the majlis, the dining room, the bedroom (the walk climbs the staircase and passes over the
  // gallery rail) and the bathroom. Cameras were checked against the plan in INTERIOR 3 (doorways, stair, gallery).
  suiteDoor: { space: 'suite', layout: 'left', cam: { target: V(0, 1.7, 14), dir: V(0, 0.00714, 1), dist: 7 } },
  royal: {
    // through the middle of the doors (x ≈ -1 at z = 14), framing the private lift and the staircase right of the card
    space: 'suite', layout: 'left', walk: true, cam: { target: V(1.9, 2.6, 2.6), dir: V(-0.3009, -0.0679, 0.9512), dist: 10.3 },
    pins: [
      PI('Grand staircase', 'A sweeping staircase, carpeted in red and gold, climbs to the bedroom level.', () => V(4.3, 3.6, 4.6)),
      PI('Private lift', 'The suite has its own private lift.', () => suiteAnchors.lift),
    ],
  },
  suiteMajlis: {
    // aimed past the TV's far edge so the screen sits right of the card (camera at -7.2, 2.3, 11.4)
    space: 'suite', layout: 'left', walk: 'lead', cam: { target: V(-15.8, 2.3, 8.6), dir: V(0.9509, 0, 0.3096), dist: 9.04 },
    pins: [PI('Tented ceiling', 'Red silk is gathered into a tent above the sitting area.', () => V(-11, 4.9, 8))],
  },
  // closer to the TV: square on, 5 m back over the tables, so the live page fills the right of the screen
  suiteTV: { space: 'suite', layout: 'left', walk: 'lead', cam: { target: V(-15.83, 2.35, 8), dir: V(1, 0, 0), dist: 5.0 } },
  suiteDining: {
    space: 'suite', layout: 'left', walk: 'lead', cam: { target: V(11.6, 1.2, 7.6), dir: V(-0.6286, 0.1, 0.7714), dist: 7.0 },
    pins: [PI('Dining for 12', 'The suite has its own dining room, set for twelve guests.', () => suiteAnchors.table)],
  },
  suiteBedroom: {
    space: 'suite', layout: 'left', walk: 'lead', cam: { target: V(0, 5.7, -8.5), dir: V(0, 0.154, 0.988), dist: 7.79 },
    pins: [PI('A revolving bed', 'The canopy bed turns slowly on its platform.', () => suiteAnchors.bed)],
  },
  // the bathroom doors from the bedroom, square on; they swing open as you scroll on (swingDoors), and the camera walks
  // through the doorway (x = 6, z ≈ -1.1; the opening is z -3.5..-0.3) to the Jacuzzi
  suiteBathDoor: {
    space: 'suite', layout: 'left', walk: 'lead', cam: { target: V(6, 6.2, -1.9), dir: V(-0.967, 0.05, 0.25), dist: 6.0 },
    pins: [PI('To the bathroom', 'Carved wooden doors lead from the bedroom to the marble bathroom.', () => suiteAnchors.bathDoor)],
  },
  suiteBath: {
    // looks between two of the canopy's columns at the tub (camera at 10, 6.5, -1.6)
    space: 'suite', layout: 'left', walk: 'lead', cam: { target: V(12, 5.0, -7.6), dir: V(-0.3077, 0.2308, 0.9231), dist: 6.5 },
    pins: [PI('Jacuzzi', 'The suite\'s marble bathrooms each have a full-size Jacuzzi.', () => suiteAnchors.tub)],
  },
  // out through the window beside the Jacuzzi: up to the glass between two mullions, looking out over the Gulf
  // (camera at 14.3, 6.4, -2.65). Scrolling on, the camera moves up to the glass while the screen fades to daylight.
  suiteWindow: { space: 'suite', layout: 'left', walk: 'lead', cam: { target: V(16.8, 6.3, -2.65), dir: V(-1, 0.04, 0), dist: 2.5 } },
  // ...and comes out just beside the left wing (GULF_EXIT: 60 m up, 18 m from the glass, near the gulls and the
  // dolphins), looking out
  // over the Gulf as the window did (veilColor: the fade between the two is daylight, not black)
  // (it looks out to the left and back, over open water: straight out from the wall the shallows by the shore show)
  gulfView: (() => {
    const p = surf(...GULF_EXIT), look = V(-0.7, -0.18, -0.7).normalize();   // a little down: dolphins below, gulls above
    return { bg: 'sky', layout: 'left', veilColor: '#eef5f8', cam: { target: p.clone().addScaledVector(look, 40), dir: look.clone().negate(), dist: 40 } };
  })(),
  // turn: flies out from the window view and turns round to the whole hotel (turnPose) instead of blending the aim
  finale: { bg: 'sky', layout: 'left', turn: true, cam: { target: V(-10, 140, 20), dir: V(-0.7, 0.08, 0.71), dist: 780 }, night: 0.42, dayModel: true, drift: true },
};

const sections = [...document.querySelectorAll('.ab-chapter')];
const order = sections.map((s) => s.id);
const spaceOf = (idx) => chapters[order[idx]].space || 'out';
// Camera height and distance that put the globe's top edge and Dubai at given screen heights.
// globePose: searches camera height + distance so the globe's top edge and Dubai land at the requested
// screen heights. Change a globe chapter's `frame` rather than this function.
function globePose([limbF, markF]) {
  const tanV = Math.tan(18 * D2R), yD = DUBAI.y, zD = DUBAI.z;
  const frac = (py, pz, ty, d) => 0.5 - ((py - ty) / (d - pz)) / (2 * tanV);
  let best = null;
  for (let d = 130; d <= 1400; d += 2) {
    for (let ty = -80; ty <= 160; ty += 1) {
      const L = Math.hypot(d, ty);
      if (L <= GR * 1.05) continue;
      const a = Math.atan2(ty, d) + Math.acos(GR / L);
      const e = (frac(GR * Math.sin(a), GR * Math.cos(a), ty, d) - limbF) ** 2 + (frac(yD, zD, ty, d) - markF) ** 2;
      if (!best || e < best.e) best = { e, d, ty };
    }
  }
  return { target: V(0, best.ty, 0), dir: V(0, 0, 1), dist: best.d };
}
// radius of the subject each exterior chapter frames, used to fit it to any screen
// FIT — radius (metres) of what each outside chapter should frame. The camera distance is computed from
// this and the screen size, so the hotel fits on phones, laptops and wide screens. Bigger = further away.
const FIT = { overview: 270, explore3d: 175, design: 185, island: 215, spine: 175, exoskeleton: 175, sail: 165, core: 135, helipad: 30, skyview: 34, frontface: 175, finale: 245 };
const poses = order.map((id) => {
  if (chapters[id].frame) { const ph = window.innerWidth <= 760; return globePose(chapters[id].frame.map((v, k) => v + (ph ? (k ? 0.05 : 0.1) : 0))); }
  const c = chapters[id].cam;
  const target = c.focus ? new THREE.Box3().setFromObject(get(c.focus)).getCenter(new THREE.Vector3()) : c.target.clone();
  return { target, dir: c.dir.clone().normalize(), dist: c.phoneDist && window.innerWidth <= 760 ? c.phoneDist : c.dist };
});
