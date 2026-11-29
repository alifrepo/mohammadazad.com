"use strict";

const exterior = new THREE.Group;

exterior.name = "Exterior";

const skyU = {
  top: {
    value: new THREE.Color
  },
  horizon: {
    value: new THREE.Color
  },
  bg: {
    value: new THREE.Color
  },
  fade: {
    value: 0
  },
  sunDir: {
    value: new THREE.Vector3(.5, .6, .6)
  },
  time: shared.time
};

const sky = new THREE.Mesh(new THREE.SphereGeometry(5e3, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU,
  side: THREE.BackSide,
  depthWrite: false,
  fog: false,
  vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `uniform vec3 top; uniform vec3 horizon; uniform vec3 bg; uniform float fade; uniform vec3 sunDir; uniform float time; varying vec3 vP;\n      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\n      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);\n        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }\n      float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }\n      void main() {\n        vec3 d = normalize(vP);\n        float h = clamp(d.y, 0.0, 1.0);\n        vec3 c = mix(horizon, top, pow(smoothstep(0.0, 0.45, h), 0.5));\n        float s = max(dot(d, normalize(sunDir)), 0.0);\n        c += vec3(1.0, 0.95, 0.86) * (pow(s, 900.0) * 2.0 + pow(s, 14.0) * 0.16 + pow(s, 3.0) * 0.04);   // sun disc + glow\n        if (d.y > 0.0) {\n          vec2 uv = d.xz / (d.y + 0.1) * 0.85 + vec2(time * 0.006, time * 0.0022);   // the cloud layer, drifting\n          vec2 w = vec2(fbm(uv * 0.6 + 1.3), fbm(uv * 0.6 + 7.1));\n          float dens = fbm(uv + w * 0.9);\n          float cl = smoothstep(0.5, 0.7, dens);\n          float densSun = fbm(uv + w * 0.9 + normalize(sunDir.xz + 1e-4) * 0.1);   // denser towards the sun = shadowed\n          float lit = clamp(0.7 + (dens - densSun) * 5.0, 0.0, 1.0);\n          vec3 cloud = mix(vec3(0.5, 0.58, 0.72), vec3(1.0, 0.99, 0.97), lit);\n          c = mix(c, cloud, cl * smoothstep(0.015, 0.2, d.y) * 0.96);\n        }\n        c = mix(c, horizon, 1.0 - smoothstep(-0.02, 0.06, d.y));   // a thin haze band right at the horizon\n        gl_FragColor = vec4(mix(c, bg, fade), 1.0);\n        #include <colorspace_fragment>\n      }`
}));

exterior.add(sky);

const seaMat = new THREE.MeshStandardMaterial({
  color: 3705275,
  roughness: .16,
  metalness: .15,
  transparent: true,
  opacity: 1
});

const sea = new THREE.Mesh(new THREE.CircleGeometry(4600, 72), seaMat);

sea.rotation.x = -Math.PI / 2;

sea.receiveShadow = true;

sea.renderOrder = -2;

exterior.add(sea);

const fadeCv = document.createElement("canvas");

fadeCv.width = fadeCv.height = 256;

{
  const fc = fadeCv.getContext("2d");
  const g = fc.createRadialGradient(128, 128, 20, 128, 128, 128);
  g.addColorStop(0, "#fff");
  g.addColorStop(.55, "#fff");
  g.addColorStop(1, "#000");
  fc.fillStyle = g;
  fc.fillRect(0, 0, 256, 256);
}

const patchMat = new THREE.MeshStandardMaterial({
  color: 1932947,
  roughness: .16,
  metalness: .15,
  transparent: true,
  opacity: 0,
  alphaMap: new THREE.CanvasTexture(fadeCv),
  depthWrite: false
});

const patch = new THREE.Mesh(new THREE.CircleGeometry(950, 72), patchMat);

patch.rotation.x = -Math.PI / 2;

patch.position.y = .45;

patch.receiveShadow = true;

patch.renderOrder = -1;

exterior.add(patch);

const hemi = new THREE.HemisphereLight(14676735, 2775651, 1);

const sun = new THREE.DirectionalLight(16777215, 3);

sun.castShadow = true;

sun.shadow.mapSize.set(2048, 2048);

Object.assign(sun.shadow.camera, {
  left: -260,
  right: 260,
  top: 260,
  bottom: -260,
  near: 50,
  far: 1500
});

sun.shadow.bias = -4e-4;

sun.shadow.normalBias = .6;

sun.target.position.set(0, 120, 0);

exterior.add(hemi, sun, sun.target);

const fogOut = new THREE.Fog(14280940, 1300, 4e3);

const model = createBurjAlArab();

exterior.add(model);

model.updateMatrixWorld(true);

const tower = model.getObjectByName("Tower");

const beach = model.getObjectByName("Beach");

{
  const cone = (new THREE.Box3).setFromObject(model.getObjectByName("IslandFountain"));
  const c = cone.getCenter(new THREE.Vector3), size = cone.getSize(new THREE.Vector3), rBase = size.x / 2 + .1;
  const sheet = new THREE.Mesh(new THREE.CylinderGeometry(rBase * .62, rBase, size.y, 64, 1, true), new THREE.ShaderMaterial({
    uniforms: {
      time: shared.time
    },
    transparent: true,
    depthWrite: false,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float time; varying vec2 vUv;\n      void main(){\n        float flow = fract(vUv.y * 7.0 + time * 0.9);\n        float streak = 0.5 + 0.5 * sin(vUv.x * 380.0 + sin(vUv.x * 41.0) * 3.0);\n        float a = 0.16 + 0.34 * smoothstep(0.55, 1.0, flow) * streak + 0.18 * (1.0 - vUv.y);\n        gl_FragColor = vec4(mix(vec3(0.78, 0.9, 0.96), vec3(1.0), streak * 0.5), a);\n        #include <colorspace_fragment>\n      }`
  }));
  sheet.name = "FountainCascade";
  sheet.position.set(c.x, cone.min.y + size.y / 2, c.z);
  exterior.add(sheet);
}

const mats = model.userData.materials;

const get = n => model.getObjectByName(n);

const worldOf = (obj, local) => obj.localToWorld(local.clone());

const vertexOf = (name, index) => {
  const o = get(name);
  return o.localToWorld((new THREE.Vector3).fromBufferAttribute(o.geometry.attributes.position, index));
};

const curveAt = (name, t) => {
  const o = get(name);
  return o.localToWorld(o.geometry.parameters.path.getPointAt(t));
};

const centerOf = name => (new THREE.Box3).setFromObject(get(name)).getCenter(new THREE.Vector3);

const surf = (side, y, z, off) => worldOf(tower, model.userData.surfacePoint(side, y, z, off));

const PILE_TOP = -4, PILE_LEN = 40, PILE_R = .75, SEABED = -4.5;

const TRENCH = {
  x0: -46,
  x1: 46,
  z0: -56,
  z1: 66,
  y0: -50
};

const foundation = new THREE.Group;

foundation.name = "Foundations";

foundation.position.y = PILE_TOP;

const pileSpots = [];

{
  const S = 3.85, inside = (x, z) => z > -42.8 && z < 52.8 && Math.abs(x) < 33 * (z + 44) / 98 - 1.2;
  for (let r = 0; pileSpots.length < 230; r++) {
    const z = 52.5 - r * S * .866;
    if (z < -44) break;
    for (let x = -40 + r % 2 * S / 2; x <= 40; x += S) if (inside(x, z)) pileSpots.push([ x, z ]);
  }
  pileSpots.length = Math.min(pileSpots.length, 230);
}

const pileMat = new THREE.MeshStandardMaterial({
  color: 15759930,
  emissive: 8006152,
  roughness: .55
});

const piles = new THREE.InstancedMesh(new THREE.CylinderGeometry(PILE_R, PILE_R, PILE_LEN, 12).translate(0, -PILE_LEN / 2, 0), pileMat, pileSpots.length);

piles.name = "FoundationPiles";

pileSpots.forEach((([x, z], i) => piles.setMatrixAt(i, (new THREE.Matrix4).makeTranslation(x, 0, z))));

piles.computeBoundingSphere();

piles.castShadow = piles.receiveShadow = true;

const strataCv = document.createElement("canvas");

strataCv.width = 64;

strataCv.height = 512;

{
  const sc = strataCv.getContext("2d");
  const bands = [ [ "#d9c49a", 40 ], [ "#cdb486", 70 ], [ "#bfa476", 50 ], [ "#b39468", 90 ], [ "#a3865c", 60 ], [ "#957852", 110 ], [ "#86694a", 92 ] ];
  let y = 0;
  for (const [c, h] of bands) {
    sc.fillStyle = c;
    sc.fillRect(0, y, 64, h);
    y += h;
  }
  let s = 7;
  const rnd = () => {
    s = s * 16807 % 2147483647;
    return s / 2147483647;
  };
  for (let i = 0; i < 900; i++) {
    sc.fillStyle = `rgba(${rnd() < .5 ? "255,245,220" : "70,50,30"},${.12 + rnd() * .2})`;
    sc.fillRect(rnd() * 64, rnd() * 512, 1 + rnd() * 2, 1 + rnd() * 2);
  }
  sc.fillStyle = "#86694a";
  sc.fillRect(0, 508, 64, 4);
}

const strataTex = new THREE.CanvasTexture(strataCv);

strataTex.colorSpace = THREE.SRGBColorSpace;

const strataMat = new THREE.MeshStandardMaterial({
  map: strataTex,
  roughness: 1,
  side: THREE.BackSide
});

const trenchFloor = new THREE.MeshStandardMaterial({
  color: 8020036,
  roughness: 1,
  side: THREE.BackSide
});

const trench = new THREE.Mesh(new THREE.BoxGeometry(TRENCH.x1 - TRENCH.x0, SEABED - TRENCH.y0, TRENCH.z1 - TRENCH.z0), [ strataMat, strataMat, strataMat, trenchFloor, strataMat, strataMat ]);

trench.position.set((TRENCH.x0 + TRENCH.x1) / 2, (SEABED + TRENCH.y0) / 2 - PILE_TOP, (TRENCH.z0 + TRENCH.z1) / 2);

trench.receiveShadow = true;

const sectionTex = strataTex.clone();

sectionTex.wrapS = THREE.RepeatWrapping;

sectionTex.repeat.set(1 / 64, 1 / (SEABED - TRENCH.y0));

sectionTex.offset.set(0, 1 - SEABED / (SEABED - TRENCH.y0));

const poly = pts => new THREE.ShapeGeometry(new THREE.Shape(pts.map((([x, y]) => new THREE.Vector2(x, y)))));

const SB = -600, SX = 900, IX = 118, IT = 7, IS = 17 / 11.5;

const section = new THREE.Group;

section.position.set(0, -PILE_TOP, TRENCH.z1 + .05);

section.add(new THREE.Mesh(poly([ [ -SX, SB ], [ SX, SB ], [ SX, SEABED ], [ TRENCH.x1, SEABED ], [ TRENCH.x1, TRENCH.y0 ], [ TRENCH.x0, TRENCH.y0 ], [ TRENCH.x0, SEABED ], [ -SX, SEABED ] ]), new THREE.MeshStandardMaterial({
  map: sectionTex,
  roughness: 1
})), new THREE.Mesh(mergeGeometries([ poly([ [ -IX, SEABED ], [ TRENCH.x0, SEABED ], [ TRENCH.x0, IT ], [ -IX + 17, IT ] ]), poly([ [ TRENCH.x1, SEABED ], [ IX, SEABED ], [ IX - 17, IT ], [ TRENCH.x1, IT ] ]) ]), new THREE.MeshStandardMaterial({
  color: 14931117,
  roughness: 1
})), new THREE.Mesh(mergeGeometries([ poly([ [ -SX, SEABED ], [ -IX, SEABED ], [ -IX - SEABED * IS, 0 ], [ -SX, 0 ] ]), poly([ [ IX, SEABED ], [ SX, SEABED ], [ SX, 0 ], [ IX + SEABED * IS, 0 ] ]) ]), new THREE.MeshStandardMaterial({
  color: 2789027,
  roughness: .3,
  transparent: true,
  opacity: .6,
  depthWrite: false
})));

foundation.add(trench, piles, section);

foundation.visible = false;

const seabedShape = new THREE.Shape;

seabedShape.absarc(0, 0, 1400, 0, Math.PI * 2);

seabedShape.holes.push(new THREE.Path([ [ TRENCH.x0, -TRENCH.z0 ], [ TRENCH.x0, -TRENCH.z1 ], [ TRENCH.x1, -TRENCH.z1 ], [ TRENCH.x1, -TRENCH.z0 ] ].map((([x, y]) => new THREE.Vector2(x, y)))));

const seabed = new THREE.Mesh(new THREE.ShapeGeometry(seabedShape, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({
  color: 13482382,
  roughness: 1
}));

seabed.name = "Seabed";

seabed.position.y = SEABED;

seabed.visible = false;

exterior.add(foundation, seabed);

const ghostMat = new THREE.MeshStandardMaterial({
  color: 16054266,
  roughness: .45,
  transparent: true,
  opacity: .34,
  depthWrite: false
});

const xrayMat = new THREE.MeshStandardMaterial({
  color: 15134194,
  roughness: .45,
  transparent: true,
  opacity: .24,
  depthWrite: false
});

const isGhost = m => m === ghostMat || m === xrayMat;

const islandGroup = model.getObjectByName("Island");

const allMeshes = [];

model.traverse((o => {
  if (o.isMesh) {
    o.userData.baseMat = o.material;
    allMeshes.push(o);
  }
}));

const componentOf = obj => {
  let o = obj;
  while (o.parent && o.parent !== tower && o.parent !== model) o = o.parent;
  return o === model || o === tower ? null : o;
};