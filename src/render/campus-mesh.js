// Merges every structure into a few dozen meshes, one per 160 m square, so off-screen parts of campus cost nothing.
import * as THREE from 'three';

const TILE = 160;
function geometryOf(list) {
  let n = 0; for (const m of list) n += m.kind.length;
  const g = new THREE.BufferGeometry(), P = new Float32Array(n * 3), N = new Int8Array(n * 4), C = new Uint8Array(n * 4), F = new Float32Array(n * 4), K = new Uint8Array(n), S = new Float32Array(n);
  let o = 0;
  for (const m of list) {
    P.set(m.tris.position, o * 3); F.set(m.face, o * 4); K.set(m.kind, o); S.fill(m.structure ? m.structure.index : -1, o, o + m.kind.length);
    for (let i = 0; i < m.kind.length; i++) for (let a = 0; a < 3; a++) { N[(o + i) * 4 + a] = Math.round(m.tris.normal[i * 3 + a] * 127); C[(o + i) * 4 + a] = Math.min(255, Math.round(Math.sqrt(m.tris.color[i * 3 + a]) * 255)); }
    o += m.kind.length;
  }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true));
  g.setAttribute('face', new THREE.BufferAttribute(F, 4)); g.setAttribute('kind', new THREE.BufferAttribute(K, 1)); g.setAttribute('structure', new THREE.BufferAttribute(S, 1));
  g.computeBoundingSphere(); return g;
}
export function createCampusMesh(meshes, materials, extra = []) {
  const group = new THREE.Group(), tiles = new Map();
  for (const m of meshes) { const k = `${Math.floor(m.structure.place.x / TILE)},${Math.floor(m.structure.place.z / TILE)}`; if (!tiles.has(k)) tiles.set(k, []); tiles.get(k).push(m); }
  for (const list of [...tiles.values(), ...extra.map((e) => [e])]) {
    const mesh = new THREE.Mesh(geometryOf(list), materials.material); mesh.customDepthMaterial = materials.depth; mesh.castShadow = mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; group.add(mesh);
  }
  return group;
}
