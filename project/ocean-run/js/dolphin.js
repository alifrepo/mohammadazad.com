/* Ocean Run · GLB loading: decodes the embedded Draco dolphin and any .glb the player loads. */
let DOL = null, DF = false; // dolphin triangles (unit size) and "flip" toggle
const b64buf = t => { const b = atob(t), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer };
const glbJSON = ab => { const jl = new DataView(ab).getUint32(12, true); return [JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 20, jl))), 28+jl] };
const loadJS = u => new Promise((ok, no) => { const e = document.createElement('script'); e.src = u; e.onload = ok; e.onerror = no; document.head.appendChild(e) });
async function ensureDraco() { if (typeof DracoDecoderModule != 'undefined') return; const B = 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/libs/draco/'; try { await loadJS(B+'draco_decoder.js') } catch (e) { await loadJS(B+'gltf/draco_decoder.js') } }
async function decodeDraco(ab) { await ensureDraco(); const [j, bo] = glbJSON(ab), dm = (await new Promise(r => DracoDecoderModule({onModuleLoaded:m => r({m})}))).m, dec = new dm.Decoder(), T = [];
for (const me of j.meshes) for (const pr of me.primitives) { const ex = pr.extensions && pr.extensions.KHR_draco_mesh_compression; if (!ex) continue; const bv = j.bufferViews[ex.bufferView], by = new Int8Array(ab, bo+(bv.byteOffset || 0), bv.byteLength);
const buf = new dm.DecoderBuffer(); buf.Init(by, by.length); const mesh = new dm.Mesh(); if (!dec.DecodeBufferToMesh(buf, mesh).ok()) throw new Error('decode');
const nV = mesh.num_points(), nF = mesh.num_faces(), at = dec.GetAttributeByUniqueId(mesh, ex.attributes.POSITION), arr = new dm.DracoFloat32Array(); dec.GetAttributeFloatForAllPoints(mesh, at, arr);
const P = []; for (let i = 0; i < nV; i++) P.push([arr.GetValue(i*3), arr.GetValue(i*3+1), arr.GetValue(i*3+2)]); const ia = new dm.DracoInt32Array();
for (let f = 0; f < nF; f++) { dec.GetFaceFromMesh(mesh, f, ia); T.push([0,1,2].map(k => new V3(...P[ia.GetValue(k)]))) } }
return T }
// normalise to unit size, longest axis along z, head forward; custom = loaded by the player (updates the button label)
function prepDOL(T, custom) { if (!T.length) return alert('No mesh found in this file.'); const st = Math.ceil(T.length/20000); T = T.filter((_, i) => i%st == 0); const bb = new THREE.Box3(); T.forEach(t => t.forEach(v => bb.expandByPoint(v)));
const sz = bb.getSize(new V3()), c = bb.getCenter(new V3()), mx = Math.max(sz.x, sz.y, sz.z), ax = sz.x >= sz.y && sz.x >= sz.z ? 0 : sz.y >= sz.z ? 1 : 2;
T.forEach(t => t.forEach(v => { v.sub(c).divideScalar(mx); if (ax == 0) { const z = v.x; v.x = -v.z; v.z = z } else if (ax == 1) { const z = v.y; v.y = -v.z; v.z = z } }));
const sp = g => { let a = 1e9, b = -1e9; T.forEach(t => t.forEach(v => { if (v.z*g > .36) { a = Math.min(a, v.x); b = Math.max(b, v.x) } })); return b-a };
if (sp(1) > sp(-1)) T.forEach(t => t.forEach(v => { v.z *= -1; v.x *= -1 }));
DOL = T; if (custom) { $('ld').innerHTML = '<i class="bi bi-check2-circle"></i> Model loaded'; $('ld').title = 'Load another .glb model' }
  if (state == 'menu') preview() } // (a run or race may already be under way when the model finishes loading)
function loadGLB(buf) { try { const [j] = glbJSON(buf);
if ((j.extensionsUsed || []).includes('KHR_draco_mesh_compression')) { decodeDraco(buf).then(T => prepDOL(T, 1)).catch(() => alert('Could not decode this GLB.')); return } } catch (e) {}
new THREE.GLTFLoader().parse(buf, '', gl => { gl.scene.updateMatrixWorld(true); const T = []; gl.scene.traverse(m => { if (!m.isMesh) return; const g = m.geometry.clone().applyMatrix4(m.matrixWorld), p = (g.index ? g.toNonIndexed() : g).attributes.position.array; for (let i = 0; i < p.length; i += 9) T.push([0,3,6].map(k => new V3().fromArray(p, i+k))) }); prepDOL(T, 1) }, () => alert('Could not read this GLB.')) }
