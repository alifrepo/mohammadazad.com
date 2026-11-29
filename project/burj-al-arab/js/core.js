// Small helpers shared by every script: $, V, clamp01, smooth, TAU, reduced-motion flag.
'use strict';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const SVGNS = 'http://www.w3.org/2000/svg';
