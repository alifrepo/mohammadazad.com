"use strict";

const heli = {
  group: new THREE.Group,
  h: 0,
  goal: 0,
  on: false,
  spin: 0
};

const HELI_LAND_VIEW = {
  target: V(0, 214, 35.5),
  dir: V(-.383, .643, .663).normalize(),
  dist: 300
};

{
  const g = heli.group;
  g.name = "Helicopter";
  g.visible = false;
  const pod = new THREE.LatheGeometry([ [ 0, 4.6 ], [ .6, 4.4 ], [ 1, 3.9 ], [ 1.25, 3 ], [ 1.35, 1.5 ], [ 1.35, -.5 ], [ 1.2, -2 ], [ .9, -3.2 ], [ .55, -4.2 ], [ .45, -4.6 ] ].map((([r, y]) => new THREE.Vector2(r, y))), 20).rotateX(Math.PI / 2).scale(.85, 1, 1).translate(0, 1.85, 0);
  const finShape = new THREE.Shape([ [ -11.2, 2.3 ], [ -12.3, 4.5 ], [ -12.95, 4.5 ], [ -12.2, 2.1 ] ].map((([a, b]) => new THREE.Vector2(a, b))));
  const parts = [ pod, new THREE.CylinderGeometry(.22, .42, 7.6, 10).rotateX(Math.PI / 2).translate(0, 2.35, -8.3), new THREE.ShapeGeometry(finShape).rotateY(-Math.PI / 2), new THREE.BoxGeometry(2.8, .08, .6).translate(0, 2.4, -10.6), new THREE.BoxGeometry(1.3, .7, 3.4).translate(0, 3.15, -.7), new THREE.CylinderGeometry(.12, .12, .8, 8).translate(0, 3.8, 0), ...[ -1, 1 ].flatMap((sx => [ new THREE.CylinderGeometry(.07, .07, 5.6, 8).rotateX(Math.PI / 2).translate(sx * 1.25, .1, .2), new THREE.BoxGeometry(.08, .95, .08).rotateZ(sx * .35).translate(sx * 1.05, .55, 1.5), new THREE.BoxGeometry(.08, .95, .08).rotateZ(sx * .35).translate(sx * 1.05, .55, -1.2) ])) ].map((pg => {
    const q = pg.index ? pg.toNonIndexed() : pg;
    q.deleteAttribute("uv");
    return q;
  }));
  const body = new THREE.Mesh(paint(mergeGeometries(parts), ((x, y, z, c) => {
    if (z > 2.3 && y > 1.95 && z < 4.5) return c.setHex(1712941);
    if (z > -1.2 && z <= 2.3 && y > 2.05 && y < 2.75 && Math.abs(x) > .9) return c.setHex(1712941);
    if (z < -11 && y > 2.6) return c.setHex(1911626);
    if (y < 1.2 && Math.abs(x) < 1 && z > -4.7) return c.setHex(1911626);
    if (y < .35) return c.setHex(3816770);
    return c.setHex(15987696);
  })), new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: .32,
    metalness: .25,
    side: THREE.DoubleSide
  }));
  body.castShadow = true;
  const bladeMat = std(2829875, {
    roughness: .5
  });
  const rotor = new THREE.Group;
  rotor.position.set(0, 4.25, 0);
  rotor.add(new THREE.Mesh(mergeGeometries([ 0, 1, 2, 3 ].map((k => new THREE.BoxGeometry(.42, .05, 6.9).translate(0, 0, 3.55).rotateY(k * Math.PI / 2)))), bladeMat), new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, .28, 12), bladeMat));
  rotor.children[0].castShadow = true;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(7, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({
    color: 7041143,
    transparent: true,
    opacity: .14,
    depthWrite: false,
    side: THREE.DoubleSide
  }));
  disc.position.set(0, 4.25, 0);
  const tail = new THREE.Mesh(mergeGeometries([ new THREE.BoxGeometry(.06, 1.6, .14), new THREE.BoxGeometry(.06, .14, 1.6) ]), bladeMat);
  tail.position.set(.32, 3.2, -12.4);
  g.add(body, rotor, disc, tail);
  exterior.add(g);
  const HELI_PAD = V(0, 211.12, 35.5);
  const HELI_PATH = new THREE.CatmullRomCurve3([ V(-500, 724, -307), V(-330, 560, -180), V(-180, 400, -60), V(-80, 300, 8), V(-40, 262, 30), V(0, 250, 35.5) ], false, "centripetal");
  const top = HELI_PATH.points[HELI_PATH.points.length - 1];
  const pos = V(0, 0, 0), tan = V(0, 0, 0);
  let lastHeading = 0;
  heli.update = (h, time, dt) => {
    const AP = .78;
    let pitch = 0, roll = 0;
    if (h <= AP) {
      const u = smooth(h / AP);
      HELI_PATH.getPointAt(u, pos);
      HELI_PATH.getTangentAt(u, tan);
      lastHeading = Math.atan2(tan.x, tan.z);
      const speed = Math.sin(Math.PI * Math.min(1, u * 1.15));
      pitch = .12 * speed - .14 * smooth((u - .72) / .28) * (1 - smooth((u - .97) / .03));
      roll = -.12 * speed * Math.sin(u * Math.PI * 2);
      if (h < .02) pos.y += Math.sin(time * .8) * 1.2;
    } else {
      pos.lerpVectors(top, HELI_PAD, smooth((h - AP) / (1 - AP)));
    }
    g.position.copy(pos);
    g.rotation.set(pitch, lastHeading, roll, "YXZ");
    const rate = h >= .999 ? 6 : 15;
    heli.spin += rate * dt;
    rotor.rotation.y = heli.spin;
    tail.rotation.x = heli.spin * 4;
    disc.material.opacity = h >= .999 ? .06 : .14;
  };
}