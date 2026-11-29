// The helicopter that lands on the helipad in the last view.
'use strict';

// ---- a helicopter landing on the helipad in the last view ("From the air"). Driven by the scroll through that
// section (see the loop): it sets off from the sky over the sea as the camera arrives on the view, flies in high
// over the left arch, hovers over the pad and settles on it a short scroll past the view's resting point (HELI_START /
// HELI_DOWN in js/main-loop.js), well before "Helipad Moments" scrolls in; the rotors keep turning, slowing once down.
// Only shown around the last view, so the helipad stays empty in the rest of the story.
// CUSTOMISE: HELI_PATH (in the sky → over the pad), HELI_PAD (touchdown point on the deck)
const heli = { group: new THREE.Group(), h: 0, goal: 0, on: false, spin: 0 };
// where the camera ends up as the helicopter lands: aimed at the helipad from 300 m out, front left and 40° up. Along
// the last view's own line the left arch passed in front of the pad and hid part of the helicopter; from this side
// (and anywhere from about 25° to 55° up) nothing stands between the camera and the helicopter or the pad
const HELI_LAND_VIEW = { target: V(0, 214, 35.5), dir: V(-0.383, 0.643, 0.663).normalize(), dist: 300 };
{
  const g = heli.group;
  g.name = 'Helicopter';
  g.visible = false;
  // airframe (nose towards +z, origin between the skids on the ground): a white body with a navy belly and fin, dark
  // windows, a tail boom, fin and tailplane, an engine cowling, and skids on struts
  const pod = new THREE.LatheGeometry([[0, 4.6], [0.6, 4.4], [1.0, 3.9], [1.25, 3.0], [1.35, 1.5], [1.35, -0.5], [1.2, -2.0], [0.9, -3.2], [0.55, -4.2], [0.45, -4.6]].map(([r, y]) => new THREE.Vector2(r, y)), 20)
    .rotateX(Math.PI / 2).scale(0.85, 1, 1).translate(0, 1.85, 0);
  const finShape = new THREE.Shape([[-11.2, 2.3], [-12.3, 4.5], [-12.95, 4.5], [-12.2, 2.1]].map(([a, b]) => new THREE.Vector2(a, b)));
  const parts = [
    pod,
    new THREE.CylinderGeometry(0.22, 0.42, 7.6, 10).rotateX(Math.PI / 2).translate(0, 2.35, -8.3),
    new THREE.ShapeGeometry(finShape).rotateY(-Math.PI / 2),
    new THREE.BoxGeometry(2.8, 0.08, 0.6).translate(0, 2.4, -10.6),
    new THREE.BoxGeometry(1.3, 0.7, 3.4).translate(0, 3.15, -0.7),
    new THREE.CylinderGeometry(0.12, 0.12, 0.8, 8).translate(0, 3.8, 0),
    ...[-1, 1].flatMap((sx) => [
      new THREE.CylinderGeometry(0.07, 0.07, 5.6, 8).rotateX(Math.PI / 2).translate(sx * 1.25, 0.1, 0.2),
      new THREE.BoxGeometry(0.08, 0.95, 0.08).rotateZ(sx * 0.35).translate(sx * 1.05, 0.55, 1.5),
      new THREE.BoxGeometry(0.08, 0.95, 0.08).rotateZ(sx * 0.35).translate(sx * 1.05, 0.55, -1.2),
    ]),
  ].map((pg) => { const q = pg.index ? pg.toNonIndexed() : pg; q.deleteAttribute('uv'); return q; });
  const body = new THREE.Mesh(paint(mergeGeometries(parts), (x, y, z, c) => {
    if (z > 2.3 && y > 1.95 && z < 4.5) return c.setHex(0x1a232d);                                 // windscreen
    if (z > -1.2 && z <= 2.3 && y > 2.05 && y < 2.75 && Math.abs(x) > 0.9) return c.setHex(0x1a232d); // cabin windows
    if (z < -11.0 && y > 2.6) return c.setHex(0x1d2b4a);                                            // fin
    if (y < 1.2 && Math.abs(x) < 1.0 && z > -4.7) return c.setHex(0x1d2b4a);                        // belly
    if (y < 0.35) return c.setHex(0x3a3d42);                                                         // skids
    return c.setHex(0xf3f3f0);
  }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.25, side: THREE.DoubleSide }));
  body.castShadow = true;
  // main rotor: four blades on a hub, and a faint disc for the blur of the spinning blades
  const bladeMat = std(0x2b2e33, { roughness: 0.5 });
  const rotor = new THREE.Group();
  rotor.position.set(0, 4.25, 0);
  rotor.add(new THREE.Mesh(mergeGeometries([0, 1, 2, 3].map((k) => new THREE.BoxGeometry(0.42, 0.05, 6.9).translate(0, 0, 3.55).rotateY((k * Math.PI) / 2))), bladeMat),
    new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.28, 12), bladeMat));
  rotor.children[0].castShadow = true;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(7.0, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x6b7077, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide }));
  disc.position.set(0, 4.25, 0);
  const tail = new THREE.Mesh(mergeGeometries([new THREE.BoxGeometry(0.06, 1.6, 0.14), new THREE.BoxGeometry(0.06, 0.14, 1.6)]), bladeMat);
  tail.position.set(0.32, 3.2, -12.4);
  g.add(body, rotor, disc, tail);
  exterior.add(g);

  const HELI_PAD = V(0, 211.12, 35.5);
  // it starts high in the sky over the open sea (about 700 m from the last view's camera, near the top of that view,
  // clear of the text card), then flies down across the view towards the hotel, passing over the left arch to hover
  // above the pad
  const HELI_PATH = new THREE.CatmullRomCurve3([V(-500, 724, -307), V(-330, 560, -180), V(-180, 400, -60), V(-80, 300, 8), V(-40, 262, 30), V(0, 250, 35.5)], false, 'centripetal');
  const top = HELI_PATH.points[HELI_PATH.points.length - 1];
  const pos = V(0, 0, 0), tan = V(0, 0, 0);
  let lastHeading = 0;
  // h: 0 in the sky … 1 on the pad (the first 78 % flies the path, the rest is the vertical descent onto the deck)
  heli.update = (h, time, dt) => {
    const AP = 0.78;
    let pitch = 0, roll = 0;
    if (h <= AP) {
      const u = smooth(h / AP);
      HELI_PATH.getPointAt(u, pos);
      HELI_PATH.getTangentAt(u, tan);
      lastHeading = Math.atan2(tan.x, tan.z);
      const speed = Math.sin(Math.PI * Math.min(1, u * 1.15));            // fast in the middle, slow at the ends
      pitch = 0.12 * speed - 0.14 * smooth((u - 0.72) / 0.28) * (1 - smooth((u - 0.97) / 0.03));   // nose down in flight, flare at the end
      roll = -0.12 * speed * Math.sin(u * Math.PI * 2);                    // a little bank through the gentle turns
      if (h < 0.02) pos.y += Math.sin(time * 0.8) * 1.2;                   // holding in the sky
    } else {
      pos.lerpVectors(top, HELI_PAD, smooth((h - AP) / (1 - AP)));
    }
    g.position.copy(pos);
    g.rotation.set(pitch, lastHeading, roll, 'YXZ');
    // rotors: flying speed in the air, slowing to idle once down
    const rate = h >= 0.999 ? 6 : 15;
    heli.spin += rate * dt;
    rotor.rotation.y = heli.spin;
    tail.rotation.x = heli.spin * 4;
    disc.material.opacity = h >= 0.999 ? 0.06 : 0.14;
  };
}
