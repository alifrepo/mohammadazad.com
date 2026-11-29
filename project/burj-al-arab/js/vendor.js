// Loads three.js (with the add-ons the site uses) and the hotel model as ES modules and hands them to the other
// scripts. Those are plain scripts that share the page's global scope and run in order after this one (see the
// list at the end of index.html), so they use THREE, createBurjAlArab and the rest as globals.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CSS3DRenderer, CSS3DObject } from 'three/addons/renderers/CSS3DRenderer.js';
import { createBurjAlArab } from '../burjAlArab.js';

Object.assign(window, { THREE, OrbitControls, RoomEnvironment, mergeGeometries, CSS3DRenderer, CSS3DObject, createBurjAlArab });
