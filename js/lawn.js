import * as THREE from 'three';

/**
 * Gazon en 3D : des milliers de brins d'herbe (InstancedMesh) semés sur la plaque verte du modèle (matériau Carrelage_bois.003).
 * Les brins sont fins, légèrement courbés, avec un dégradé base sombre -> pointe claire, et ondulent doucement au vent.
 */
export function makeLawn(patch, { maxBlades = 40000, density = 1800, materialIndex = null } = {}) {
  patch.updateWorldMatrix(true, false);
  const g = patch.geometry, pos = g.attributes.position, idx = g.index;
  const tris = [], v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]; let area = 0;
  const ranges = (g.groups.length && materialIndex != null) ? g.groups.filter((gr) => gr.materialIndex === materialIndex).map((gr) => [gr.start, gr.count]) : [[0, idx ? idx.count : pos.count]];
  for (const [start, cnt] of ranges) for (let i = start; i < start + cnt; i += 3) {
    for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(pos, idx ? idx.getX(i + k) : i + k).applyMatrix4(patch.matrixWorld);
    const a = new THREE.Vector3().subVectors(v[1], v[0]).cross(new THREE.Vector3().subVectors(v[2], v[0])).length() / 2;
    if (a > 1e-6) { tris.push({ a: v[0].clone(), b: v[1].clone(), c: v[2].clone(), area: a }); area += a; }
  }
  if (!tris.length) return null;
  const count = Math.min(maxBlades, Math.round(area * density));

  // un brin : 2 segments, base large, pointe fine, légèrement courbé (axe y = hauteur, z = courbure)
  const geo = new THREE.BufferGeometry();
  const P = [-0.5, 0, 0, 0.5, 0, 0, -0.36, 0.5, 0.05, 0.36, 0.5, 0.05, 0, 1, 0.16];
  const C = [0.38, 0.55, 0.32, 0.38, 0.55, 0.32, 0.72, 0.88, 0.5, 0.72, 0.88, 0.5, 1.0, 1.0, 0.62];
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  geo.setIndex([0, 1, 3, 0, 3, 2, 2, 3, 4]); geo.computeVertexNormals();

  const uTime = { value: 0 };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85, metalness: 0 });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      `vec3 transformed = vec3(position);
       float wv = sin(uTime * 1.7 + instanceMatrix[3].x * 1.9 + instanceMatrix[3].z * 1.4) * 0.16 * position.y * position.y;
       transformed.z += wv; transformed.x += wv * 0.5;`);
  };
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.receiveShadow = true; mesh.castShadow = false; mesh.frustumCulled = false; mesh.name = 'Gazon_brins';

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color(), e = new THREE.Euler();
  let cum = 0; const cuts = tris.map((t) => (cum += t.area));
  for (let i = 0; i < count; i++) {
    const r = Math.random() * cum; let ti = cuts.findIndex((c) => r <= c); if (ti < 0) ti = tris.length - 1;
    const T = tris[ti]; let u = Math.random(), w = Math.random(); if (u + w > 1) { u = 1 - u; w = 1 - w; }
    p.copy(T.a).addScaledVector(new THREE.Vector3().subVectors(T.b, T.a), u).addScaledVector(new THREE.Vector3().subVectors(T.c, T.a), w);
    const h = 0.055 + Math.random() * 0.07, wd = 0.013 + Math.random() * 0.013;     // brins courts et fins
    e.set((Math.random() - 0.5) * 0.45, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.45); q.setFromEuler(e);
    s.set(wd, h, 1); m.compose(p, q, s); mesh.setMatrixAt(i, m);
    col.setHSL(0.26 + (Math.random() - 0.5) * 0.07, 0.62 + Math.random() * 0.2, 0.34 + Math.random() * 0.14); mesh.setColorAt(i, col);
  }
  mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.userData.update = (t) => { uTime.value = t; };
  mesh.userData.count = count; mesh.userData.area = area;
  return mesh;
}
