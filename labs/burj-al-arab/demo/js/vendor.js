import * as THREE from "three";

import { OrbitControls } from "three/addons/controls/OrbitControls.js";

import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import { CSS3DRenderer, CSS3DObject } from "three/addons/renderers/CSS3DRenderer.js";

import { createBurjAlArab } from "../burjAlArab.js";

Object.assign(window, {
  THREE: THREE,
  OrbitControls: OrbitControls,
  RoomEnvironment: RoomEnvironment,
  mergeGeometries: mergeGeometries,
  CSS3DRenderer: CSS3DRenderer,
  CSS3DObject: CSS3DObject,
  createBurjAlArab: createBurjAlArab
});