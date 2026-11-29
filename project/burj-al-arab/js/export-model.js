// Export the 3D model as a .glb file.
'use strict';

// ================================================================ export the 3D model (.glb)
// Builds a fresh copy of the exterior with createBurjAlArab(), turns every InstancedMesh into a plain mesh
// (instancing support varies between 3D tools), then saves a binary glTF. Units are metres, +Y up, the
// sail faces +Z. Part names (Spine, FabricSail, Helipad, ...) are kept so they show up in Blender's outliner.
// Minimal zip writer (one stored, uncompressed file) so no zip library is needed.
function crc32(buf) {
  const t = crc32.t || (crc32.t = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }));
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) crc = t[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
function zipOne(name, data) {
  const fn = new TextEncoder().encode(name), crc = crc32(data), size = data.length;
  const lh = new DataView(new ArrayBuffer(30));
  [[0, 0x04034b50, 4], [4, 20, 2], [12, 0x21, 2], [14, crc, 4], [18, size, 4], [22, size, 4], [26, fn.length, 2]].forEach(([o, v, n]) => (n === 4 ? lh.setUint32(o, v, true) : lh.setUint16(o, v, true)));
  const ch = new DataView(new ArrayBuffer(46));
  [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [14, 0x21, 2], [16, crc, 4], [20, size, 4], [24, size, 4], [28, fn.length, 2]].forEach(([o, v, n]) => (n === 4 ? ch.setUint32(o, v, true) : ch.setUint16(o, v, true)));
  const end = new DataView(new ArrayBuffer(22));
  [[0, 0x06054b50, 4], [8, 1, 2], [10, 1, 2], [12, 46 + fn.length, 4], [16, 30 + fn.length + size, 4]].forEach(([o, v, n]) => (n === 4 ? end.setUint32(o, v, true) : end.setUint16(o, v, true)));
  return new Blob([lh, fn, data, ch, fn, end], { type: 'application/zip' });
}

async function exportGLB(btn) {
  const notes = document.querySelectorAll('.ab-glb-note');
  const say = (t) => notes.forEach((n) => { n.textContent = t; });
  const label = btn.textContent;
  btn.disabled = true;
  btn.textContent = tr('Preparing…');
  say('');
  try {
    const [{ GLTFExporter }, { mergeGeometries }] = await Promise.all([
      import('three/addons/exporters/GLTFExporter.js'),
      import('three/addons/utils/BufferGeometryUtils.js'),
    ]);
    const root = createBurjAlArab();
    root.updateMatrixWorld(true);
    const instanced = [];
    root.traverse((o) => { if (o.isInstancedMesh) instanced.push(o); });
    const m = new THREE.Matrix4();
    for (const im of instanced) {
      const parts = [];
      for (let i = 0; i < im.count; i++) {
        im.getMatrixAt(i, m);
        parts.push(im.geometry.clone().applyMatrix4(m));
      }
      const mesh = new THREE.Mesh(mergeGeometries(parts, false), im.material);
      mesh.name = im.name;
      mesh.position.copy(im.position); mesh.quaternion.copy(im.quaternion); mesh.scale.copy(im.scale);
      im.parent.add(mesh);
      im.parent.remove(im);
    }
    const glb = new Uint8Array(await new GLTFExporter().parseAsync(root, { binary: true }));
    const mb = (glb.byteLength / 1048576).toFixed(1);
    root.userData.dispose();
    // Inside the claude.ai viewer, files are offered through its "downloads" capability, which accepts .zip but
    // not .glb, so the model is wrapped in a zip there. Everywhere else (local server, your own website) the
    // browser downloads the .glb directly.
    const downloads = window.claude && window.claude.use ? await window.claude.use('downloads') : null;
    if (downloads) {
      try {
        await downloads.save({ filename: 'burj-al-arab-glb.zip', data: zipOne('burj-al-arab.glb', glb) });
        say(`${tr('Saved')} burj-al-arab-glb.zip (${mb} MB, ${tr('model inside')}).`);
      } catch (e) {
        say(tr(e && e.code === 'declined' ? 'Download cancelled.' : 'This view cannot save files. Run the page locally to download the model.'));
      }
    } else {
      const url = URL.createObjectURL(new Blob([glb], { type: 'model/gltf-binary' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'burj-al-arab.glb';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      say(`${tr('Saved')} burj-al-arab.glb (${mb} MB).`);
    }
  } catch (err) {
    console.error(err);
    say(tr('Export failed. Check the browser console for details.'));
  } finally {
    btn.disabled = false;
    btn.textContent = label;
  }
}
document.querySelectorAll('.ab-glb-btn').forEach((b) => b.addEventListener('click', () => exportGLB(b)));
