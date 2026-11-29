"use strict";

async function exportGLB(btn) {
  const notes = document.querySelectorAll(".ab-glb-note");
  const say = t => notes.forEach((n => {
    n.textContent = t;
  }));
  const label = btn.textContent;
  btn.disabled = true;
  btn.textContent = tr("Preparing…");
  say("");
  try {
    const [{GLTFExporter: GLTFExporter}, {mergeGeometries: mergeGeometries}] = await Promise.all([ import("three/addons/exporters/GLTFExporter.js"), import("three/addons/utils/BufferGeometryUtils.js") ]);
    const root = createBurjAlArab();
    root.updateMatrixWorld(true);
    const instanced = [];
    root.traverse((o => {
      if (o.isInstancedMesh) instanced.push(o);
    }));
    const m = new THREE.Matrix4;
    for (const im of instanced) {
      const parts = [];
      for (let i = 0; i < im.count; i++) {
        im.getMatrixAt(i, m);
        parts.push(im.geometry.clone().applyMatrix4(m));
      }
      const mesh = new THREE.Mesh(mergeGeometries(parts, false), im.material);
      mesh.name = im.name;
      mesh.position.copy(im.position);
      mesh.quaternion.copy(im.quaternion);
      mesh.scale.copy(im.scale);
      im.parent.add(mesh);
      im.parent.remove(im);
    }
    const glb = new Uint8Array(await (new GLTFExporter).parseAsync(root, {
      binary: true
    }));
    const mb = (glb.byteLength / 1048576).toFixed(1);
    root.userData.dispose();
    const url = URL.createObjectURL(new Blob([ glb ], {
      type: "model/gltf-binary"
    }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "burj-al-arab.glb";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout((() => URL.revokeObjectURL(url)), 4e3);
    say(`${tr("Saved")} burj-al-arab.glb (${mb} MB).`);
  } catch (err) {
    console.error(err);
    say(tr("Export failed. Check the browser console for details."));
  } finally {
    btn.disabled = false;
    btn.textContent = label;
  }
}

document.querySelectorAll(".ab-glb-btn").forEach((b => b.addEventListener("click", (() => exportGLB(b)))));