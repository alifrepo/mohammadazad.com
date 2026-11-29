// The sea surface: ripples, swell, whitecaps, and the water painted by depth (shallows, caustics, surf).
'use strict';

// gentle animated ripples on the open sea (procedural normal map, no image file)
{
  const N = 256, c = document.createElement('canvas');
  c.width = c.height = N;
  const x = c.getContext('2d'), img = x.createImageData(N, N);
  const hgt = (i, j) => Math.sin(i * 0.19) * 0.5 + Math.sin(j * 0.23 + i * 0.07) * 0.5 + Math.sin((i + j) * 0.41) * 0.25 + Math.sin(i * 0.9 - j * 0.6) * 0.12;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const dx = hgt(i + 1, j) - hgt(i - 1, j), dy = hgt(i, j + 1) - hgt(i, j - 1);
    const nx = -dx, ny = -dy, nz = 2, l = Math.hypot(nx, ny, nz), o = (j * N + i) * 4;
    img.data[o] = ((nx / l) * 0.5 + 0.5) * 255; img.data[o + 1] = ((ny / l) * 0.5 + 0.5) * 255; img.data[o + 2] = ((nz / l) * 0.5 + 0.5) * 255; img.data[o + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  const nt = new THREE.CanvasTexture(c);
  nt.wrapS = nt.wrapT = THREE.RepeatWrapping;
  nt.repeat.set(140, 140);
  seaMat.normalMap = nt;
  seaMat.normalScale.set(0.35, 0.35);
  seaMat.roughness = 0.1;
  seaMat.needsUpdate = true;
}
// ocean swell on top of the ripples: six wave trains of different directions and lengths, each moving at its
// deep-water speed, tilt the sea's surface normal (so light and reflections roll with the waves) and whiten the
// highest crests. They fade out with distance so the far sea doesn't shimmer.
// CUSTOMISE: the seaWave() lines (direction x/z, wavelength m, height m)
seaMat.onBeforeCompile = (sh) => {
  sh.uniforms.uTime = shared.time;
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vSeaW;')
    .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvSeaW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', `#include <common>
      uniform float uTime; varying vec3 vSeaW;
      float seaHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float seaNoise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(seaHash(i), seaHash(i + vec2(1.0, 0.0)), f.x), mix(seaHash(i + vec2(0.0, 1.0)), seaHash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void seaWave(vec2 p, vec2 d, float L, float A, inout float h, inout vec2 g) {
        d = normalize(d);
        float k = 6.2831853 / L, ph = dot(d, p) * k - sqrt(9.81 * k) * uTime;
        h += A * sin(ph);
        g += A * k * cos(ph) * d;
      }
      float seaField(vec2 p, out vec2 g) {
        float h = 0.0; g = vec2(0.0);
        seaWave(p, vec2(1.0, 0.35), 38.0, 0.55, h, g);
        seaWave(p, vec2(0.8, -0.6), 23.0, 0.32, h, g);
        seaWave(p, vec2(-0.3, 1.0), 14.0, 0.18, h, g);
        seaWave(p, vec2(0.9, 0.9), 8.5, 0.09, h, g);
        seaWave(p, vec2(-1.0, 0.2), 5.2, 0.05, h, g);
        seaWave(p, vec2(0.2, -1.0), 3.3, 0.03, h, g);
        return h;
      }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      {
        // whitecaps: only on the highest crests, broken up by drifting noise into irregular streaks
        vec2 g0; float h0 = seaField(vSeaW.xz, g0);
        float n1 = seaNoise(vSeaW.xz * 0.11 + vec2(uTime * 0.02, -uTime * 0.015)), n2 = seaNoise(vSeaW.xz * 0.9 - vec2(uTime * 0.12, uTime * 0.05));
        float foam = smoothstep(0.72, 1.0, h0 / 1.22 + 0.35 * (n1 - 0.5)) * smoothstep(0.35, 0.75, n2) * exp(-length(vSeaW - cameraPosition) / 320.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.96, 0.97), foam * 0.8);
        // clear tropical water by depth, after the reference (dgreenheck's "Tidewater"): over the sand at the beach
        // (z = 360) and round the island it is pale and see-through, with the sand, dark patches of weed and rock and
        // moving caustics showing through; then turquoise, teal, and the deep ocean blue of the sea's own colour
        // offshore. Everything is scaled with that colour, so it darkens at dusk and night.
        float dShore = 360.0 - vSeaW.z;
        float dIsle = length((vSeaW.xz - vec2(0.0, 25.0)) / vec2(1.0, 1.15)) - 125.0;
        float shallow = max(1.0 - smoothstep(0.0, 320.0, dShore), 0.9 * (1.0 - smoothstep(-5.0, 170.0, dIsle)));
        float dayK = clamp(dot(diffuse, vec3(0.3333)) / 0.262, 0.15, 1.2);   // 0.262: the day sea colour's brightness
        vec3 water = mix(diffuseColor.rgb, vec3(0.03, 0.36, 0.5) * dayK, smoothstep(0.0, 0.35, shallow));    // teal
        water = mix(water, vec3(0.03, 0.5, 0.5) * dayK, smoothstep(0.3, 0.7, shallow));                       // turquoise
        water = mix(water, vec3(0.36, 0.72, 0.62) * dayK, smoothstep(0.68, 0.97, shallow));                   // over sand
        float bedK = smoothstep(0.45, 0.85, shallow), camD = length(vSeaW - cameraPosition);
        vec2 wq = mat2(0.8, -0.6, 0.6, 0.8) * vSeaW.xz;   // turned, so the noise's grid doesn't show
        float weed = 0.65 * seaNoise(wq * 0.03) + 0.35 * seaNoise(wq * 0.09 + 4.0);
        water *= 1.0 - 0.22 * bedK * smoothstep(0.56, 0.8, weed);
        // caustics (the "tileable water caustic" iteration): bright moving threads of light on the sand
        vec2 cp = mod(vSeaW.xz * 0.32, 6.2831853) - 250.0, ci = cp;
        float cc = 1.0;
        for (int n = 0; n < 4; n++) {
          float ct = uTime * 0.45 * (1.0 - 3.5 / float(n + 1));
          ci = cp + vec2(cos(ct - ci.x) + sin(ct + ci.y), sin(ct - ci.y) + cos(ct + ci.x));
          cc += 1.0 / length(vec2(cp.x / (sin(ci.x + ct) / 0.005), cp.y / (cos(ci.y + ct) / 0.005)));
        }
        cc = pow(abs(1.17 - pow(cc / 4.0, 1.4)), 8.0);
        water += vec3(0.75, 0.95, 0.88) * dayK * clamp(cc, 0.0, 1.0) * 0.45 * bedK * exp(-camD / 220.0);
        diffuseColor.rgb = water;
        // surf: lines of white foam running in to the beach and breaking on the island's rocks
        float run = sin(dShore * 0.9 + uTime * 1.6 + seaNoise(vSeaW.xz * 0.05) * 6.0) * 0.5 + 0.5;
        float surf = (1.0 - smoothstep(0.0, 16.0, dShore)) * smoothstep(0.55, 0.92, run) + (1.0 - smoothstep(0.0, 9.0, dIsle + 4.0)) * smoothstep(0.4, 0.8, seaNoise(vSeaW.xz * 0.4 + uTime * 0.3));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.96, 0.98, 0.98), clamp(surf, 0.0, 1.0) * 0.8);
      }`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        vec2 g; seaField(vSeaW.xz, g);
        g *= exp(-length(vSeaW - cameraPosition) / 260.0);   // fade before the waves get small enough to shimmer
        // a fine, irregular chop near the camera (slopes of two drifting noise layers), for crisp glints of sun
        vec2 q1 = vSeaW.xz * 0.9 + vec2(uTime * 0.35, uTime * 0.2), q2 = mat2(0.8, -0.6, 0.6, 0.8) * vSeaW.xz * 2.1 - vec2(uTime * 0.5, uTime * 0.3);
        vec2 gd = vec2(seaNoise(q1 + vec2(0.15, 0.0)) - seaNoise(q1 - vec2(0.15, 0.0)), seaNoise(q1 + vec2(0.0, 0.15)) - seaNoise(q1 - vec2(0.0, 0.15)))
          + 0.6 * vec2(seaNoise(q2 + vec2(0.15, 0.0)) - seaNoise(q2 - vec2(0.15, 0.0)), seaNoise(q2 + vec2(0.0, 0.15)) - seaNoise(q2 - vec2(0.0, 0.15)));
        g += gd * 0.07 * exp(-length(vSeaW - cameraPosition) / 70.0);
        vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
        normal = normalize(normal + normalize((viewMatrix * vec4(-g.x, 1.0, -g.y, 0.0)).xyz) - up);
      }`);
};
seaMat.customProgramCacheKey = () => 'sea-swell';
