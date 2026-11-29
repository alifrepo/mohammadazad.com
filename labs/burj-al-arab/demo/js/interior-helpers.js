"use strict";

const seeded = seed => () => {
  seed = seed * 16807 % 2147483647;
  return seed / 2147483647;
};

const std = (color, o = {}) => new THREE.MeshStandardMaterial({
  color: color,
  ...o
});

const goldMat = std(14725194, {
  metalness: 1,
  roughness: .24
});

function surface(rows, cols, fn) {
  const pos = [], idx = [], p = new THREE.Vector3;
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) {
    fn(i / rows, j / cols, p);
    pos.push(p.x, p.y, p.z);
  }
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const a = i * (cols + 1) + j, b = a + cols + 1;
    idx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const g = new THREE.BufferGeometry;
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function boxes(name, list, material, withColor = false) {
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, list.length);
  im.name = name;
  const m = new THREE.Matrix4, q = new THREE.Quaternion, e = new THREE.Euler, c = new THREE.Color;
  list.forEach(((b, i) => {
    q.setFromEuler(e.set(b.rx || 0, b.ry || 0, b.rz || 0));
    im.setMatrixAt(i, m.compose(b.p, q, b.s));
    if (withColor) im.setColorAt(i, c.set(b.c));
  }));
  im.instanceMatrix.needsUpdate = true;
  im.computeBoundingSphere();
  return im;
}

const waterMat = new THREE.ShaderMaterial({
  uniforms: {
    time: shared.time,
    deep: {
      value: new THREE.Color(1522992)
    },
    shallow: {
      value: new THREE.Color(13888223)
    }
  },
  side: THREE.BackSide,
  vertexShader: "varying vec2 vUv; varying vec3 vP; void main(){ vUv = uv; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `uniform float time; uniform vec3 deep; uniform vec3 shallow; varying vec2 vUv; varying vec3 vP;\n    void main(){\n      float h = clamp(vUv.y, 0.0, 1.0);\n      vec3 col = mix(deep, shallow, pow(h, 1.4));\n      float c = pow(abs(sin(vP.x * 1.7 + time * 0.9 + sin(vP.z * 1.3 + time)) * sin(vP.z * 1.9 - time * 0.7 + sin(vP.x * 1.1))), 5.0);\n      col += vec3(0.6, 0.7, 0.6) * c * (0.12 + 0.35 * h);\n      gl_FragColor = vec4(col, 1.0);\n      #include <colorspace_fragment>\n    }`
});

const tankGlass = new THREE.MeshStandardMaterial({
  color: 10478591,
  transparent: true,
  opacity: .12,
  roughness: .05,
  metalness: .2,
  depthWrite: false
});

const canvasTex = (wpx, hpx, draw) => {
  const cv = document.createElement("canvas");
  cv.width = wpx;
  cv.height = hpx;
  draw(cv.getContext("2d"), wpx, hpx);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
};

const tesserae = (g, wpx, hpx, cell) => {
  const r = seeded(5);
  for (let y = 0; y < hpx; y += cell) for (let x = 0; x < wpx; x += cell) {
    g.fillStyle = r() < .5 ? `rgba(0,0,0,${r() * .12})` : `rgba(255,255,255,${r() * .1})`;
    g.fillRect(x, y, cell, cell);
  }
  g.strokeStyle = "rgba(30,20,10,0.3)";
  g.lineWidth = Math.max(1, cell * .14);
  g.beginPath();
  for (let x = 0; x <= wpx; x += cell) {
    g.moveTo(x, 0);
    g.lineTo(x, hpx);
  }
  for (let y = 0; y <= hpx; y += cell) {
    g.moveTo(0, y);
    g.lineTo(wpx, y);
  }
  g.stroke();
};

const liftDoorTex = canvasTex(256, 512, ((g, w, h) => {
  g.fillStyle = "#1c1a16";
  g.fillRect(0, 0, w, h);
  const half = () => {
    for (const [cy, r0, r1] of [ [ h * .62, 30, 118 ], [ h * .3, 20, 86 ] ]) {
      for (let i = 0; i < 9; i++) {
        const a0 = Math.PI + i / 9 * (Math.PI / 2), a1 = a0 + Math.PI / 18;
        g.beginPath();
        g.moveTo(w / 2, cy);
        g.arc(w / 2, cy, r1, a0, a1);
        g.closePath();
        g.fillStyle = i % 2 ? "#3d444c" : "#596470";
        g.fill();
      }
      g.strokeStyle = "#e0b552";
      g.lineWidth = 3;
      for (let i = 0; i <= 9; i++) {
        const a = Math.PI + i / 9 * (Math.PI / 2);
        g.beginPath();
        g.moveTo(w / 2 + Math.cos(a) * r0, cy + Math.sin(a) * r0);
        g.lineTo(w / 2 + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        g.stroke();
      }
    }
    g.strokeStyle = "#e8bf5c";
    g.lineWidth = 12;
    g.lineJoin = "miter";
    g.beginPath();
    g.moveTo(w * .12, h * .96);
    g.lineTo(w * .12, h * .42);
    g.lineTo(w * .24, h * .42);
    g.lineTo(w * .24, h * .24);
    g.lineTo(w * .36, h * .24);
    g.lineTo(w * .36, h * .1);
    g.lineTo(w * .5, h * .1);
    g.stroke();
    g.lineWidth = 6;
    for (const [cx, cy, s] of [ [ w * .26, h * .53, 1 ], [ w * .24, h * .78, 1.2 ], [ w * .3, h * .17, .7 ] ]) {
      g.beginPath();
      for (let t = 0; t <= 3.4 * Math.PI; t += .15) {
        const r = (3 + t * 3.2) * s;
        g.lineTo(cx + Math.cos(t) * r, cy + Math.sin(t) * r);
      }
      g.stroke();
    }
    g.fillStyle = "#e8bf5c";
    for (const [cy, rx, ry] of [ [ h * .44, 16, 34 ], [ h * .73, 12, 26 ], [ h * .88, 10, 20 ] ]) {
      g.beginPath();
      g.ellipse(w / 2, cy, rx, ry, 0, 0, TAU);
      g.fill();
    }
  };
  half();
  g.save();
  g.translate(w, 0);
  g.scale(-1, 1);
  half();
  g.restore();
  g.strokeStyle = "#e8bf5c";
  g.lineWidth = 10;
  g.strokeRect(5, 5, w - 10, h - 10);
  g.fillStyle = "#0b0a08";
  g.fillRect(w / 2 - 1.5, 0, 3, h);
}));

function liftBank(n, doorW, doorH, wallH, pillarMat) {
  const g = new THREE.Group;
  const pitch = doorW + 1.6, W = n * pitch + 1;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, wallH), new THREE.MeshStandardMaterial({
    color: 2759176,
    roughness: .6
  }));
  back.position.set(0, wallH / 2, .01);
  const bands = [];
  for (let y = .2; y < wallH; y += .32) bands.push({
    p: V(0, y, .1),
    s: V(W, .2, .16)
  });
  const doorMat = new THREE.MeshStandardMaterial({
    map: liftDoorTex,
    roughness: .3,
    metalness: .55
  });
  const frames = [], pillars = [], buttons = [];
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * pitch;
    const door = new THREE.Mesh(new THREE.PlaneGeometry(doorW, doorH), doorMat);
    door.position.set(x, doorH / 2, .24);
    g.add(door);
    frames.push({
      p: V(x - doorW / 2 - .09, doorH / 2, .26),
      s: V(.18, doorH, .2)
    }, {
      p: V(x + doorW / 2 + .09, doorH / 2, .26),
      s: V(.18, doorH, .2)
    }, {
      p: V(x, doorH + .35, .26),
      s: V(doorW + .36, .7, .24)
    });
    buttons.push({
      p: V(x + pitch / 2, 1.3, .47),
      s: V(.12, .22, .04)
    });
  }
  for (let i = 0; i <= n; i++) pillars.push({
    p: V((i - n / 2) * pitch, wallH / 2, .25),
    s: V(.8, wallH, .4)
  });
  g.add(back, boxes("LiftBands", bands, goldMat), boxes("LiftFrames", frames, goldMat), boxes("LiftPillars", pillars, pillarMat || new THREE.MeshStandardMaterial({
    color: 15524556,
    roughness: .35
  })), boxes("LiftButtons", buttons.slice(0, n), new THREE.MeshStandardMaterial({
    color: 3813926,
    roughness: .4,
    metalness: .4
  })));
  return g;
}

function causticFloorMat(base, tint, radius) {
  return new THREE.ShaderMaterial({
    uniforms: {
      time: shared.time,
      base: {
        value: new THREE.Color(base)
      },
      tint: {
        value: new THREE.Color(tint)
      },
      radius: {
        value: radius
      }
    },
    vertexShader: "varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform float time; uniform vec3 base; uniform vec3 tint; uniform float radius; varying vec3 vW;\n      void main(){\n        vec2 p = vW.xz * 0.55;\n        float c = pow(abs(sin(p.x * 3.0 + time + sin(p.y * 2.0 + time * 1.3)) * sin(p.y * 3.0 - time * 0.8 + sin(p.x * 2.2))), 6.0);\n        float r = length(vW.xz);\n        float fall = 1.0 - smoothstep(radius * 0.25, radius, r);\n        vec3 col = base + tint * c * fall * 0.9 + tint * 0.08 * fall;\n        gl_FragColor = vec4(col, 1.0);\n        #include <colorspace_fragment>\n      }`
  });
}

const dummy = new THREE.Object3D;