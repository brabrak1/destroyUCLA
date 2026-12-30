// Trees where the lidar found them, at their measured height and crown width. Near ones are full, far ones simple.
import * as THREE from 'three';
import { unpack } from '../sim/unpack.js';

const NEAR = 85, KINDS = ['broadleaf', 'evergreen', 'palm', 'mast'];
export async function decodeTrees(gz) {
  const a = new Int16Array(await unpack(gz)), n = a.length / 5, out = [];
  for (let i = 0; i < n; i++) out.push({ x: a[i] / 20, z: a[n + i] / 20, h: a[2 * n + i] / 20, r: a[3 * n + i] / 20, kind: Math.min(3, a[4 * n + i]), east: a[4 * n + i] === 4 }); // east: a mast whose lamps face that way
  return out;
}
// Trunks as obstacles
export function treeObstacles(trees) {
  const grid = new Map(), key = (x, z) => Math.floor(x / 8) * 10007 + Math.floor(z / 8);
  for (const t of trees) { const k = key(t.x, t.z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(t); }
  return { resolve(x, z, r) { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const t of grid.get(key(x + i * 8, z + j * 8)) ?? []) { const dx = x - t.x, dz = z - t.z, d = Math.hypot(dx, dz), R = r + Math.min(0.5, 0.12 + t.h * 0.018); if (d < R && d > 1e-4) { x = t.x + (dx / d) * R; z = t.z + (dz / d) * R; } } return { x, z }; } };
}
function merge(parts) { // [geometry, colour] -> one geometry with vertex colours
  const P = [], N = [], C = [];
  for (const [g0, c, sway] of parts) { const g = g0.index ? g0.toNonIndexed() : g0; const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); const s = sway ? 0.8 + 0.35 * Math.max(0, Math.min(1, (p.getY(i) - 0.3) / 0.7)) : 1; C.push(c.r * s, c.g * s, c.b * s); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
}
function blob(x, y, z, r, detail, seed, sy = 1) { // a lumpy ball of leaves; soft normals so it shades as one mass
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 0.8 + 0.22 * Math.abs(Math.sin(v.x * 5.1 + seed) * Math.cos(v.y * 4.3 + seed * 2) + 0.5 * Math.sin(v.z * 7 + seed * 3)) + (detail > 1 ? 0.16 * Math.abs(Math.sin(v.x * 13 + v.y * 9 + seed) * Math.sin(v.z * 12 - v.y * 11)) : 0); n.setXYZ(i, v.x, v.y * 0.8 + 0.25, v.z); p.setXYZ(i, x + v.x * r * k, y + v.y * r * k * sy, z + v.z * r * k); }
  return g;
}
const C = (h) => new THREE.Color(h);
// Unit trees: 1 tall, crown radius 1 (scaled per tree)
function forms(near) {
  const d = near ? 2 : 0, bark = C('#6b5744'), pale = C('#a5998a'), trunk = (r, h, c) => [new THREE.CylinderGeometry(r * 0.6, r, h, near ? 7 : 4, 1, true).translate(0, h / 2, 0), c];
  const leaf = [C('#7f9c4c'), C('#8ba855'), C('#739145')], dark = [C('#66824a'), C('#738f52')];
  const round = [trunk(0.07, 0.45, bark), ...(near ? [[0, 0.68, 0, 0.62], [0.52, 0.6, 0.12, 0.42], [-0.45, 0.63, 0.34, 0.44], [0.05, 0.58, -0.55, 0.42], [0.12, 0.84, 0.14, 0.4], [-0.4, 0.74, -0.32, 0.4], [0.32, 0.72, 0.5, 0.38], [0.5, 0.76, -0.3, 0.36]] : [[0, 0.67, 0, 0.92]]).map(([x, y, z, r], i) => [blob(x, y, z, r, d, i * 1.7, 0.4), leaf[i % 3], true])];
  const tall = [trunk(0.07, 0.6, pale), ...(near ? [[0.1, 0.48, 0, 0.6], [-0.15, 0.62, 0.2, 0.68], [0.2, 0.75, -0.15, 0.62], [0, 0.88, 0.05, 0.45]] : [[0, 0.6, 0, 0.82], [0, 0.82, 0, 0.5]]).map(([x, y, z, r], i) => [blob(x, y, z, r, d, i * 2.3 + 1, 0.24), dark[i % 2], true])];
  const palm = [trunk(0.1, 0.9, C('#8b7a63'))], fronds = near ? 11 : 6;
  for (let i = 0; i < fronds; i++) { const g = new THREE.PlaneGeometry(0.34, 1.05, 1, near ? 3 : 1), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const t = p.getY(k) + 0.525; p.setXYZ(k, p.getX(k) * (1 - t * 0.6), 0.92 + 0.05 * Math.sin(t * 2.2) - t * t * 0.1 + (i % 2) * 0.02, t); } g.rotateY((i / fronds) * Math.PI * 2); g.computeVertexNormals(); const n = g.attributes.normal; for (let k = 0; k < n.count; k++) n.setXYZ(k, 0, 1, 0); palm.push([g, C('#6f8a3f')]); }
  // a floodlight mast: across it is in metres, so its lamps keep their size; they face +x
  const box = (w, h, l, x, y, z) => new THREE.BoxGeometry(w, h, l).translate(x, y, z), steel = C('#8d9192'), lamp = C('#dfe3df');
  const mast = [[new THREE.CylinderGeometry(0.11, 0.24, 1, near ? 8 : 4, 1, true).translate(0, 0.5, 0), steel], ...[0.985, 0.945].flatMap((y) => [[box(0.14, 0.006, 3.6, 0.1, y - 0.014, 0), steel], ...[-1.4, -0.7, 0, 0.7, 1.4].map((z) => [box(0.3, 0.02, 0.5, 0.25, y, z), lamp])])];
  return [round, tall, palm, mast].map(merge);
}

export function createTrees(trees, terrain) {
  const group = new THREE.Group(), material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), sets = [];
  const nearForms = forms(true), farForms = forms(false), color = new THREE.Color(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3();
  const TILE = 300, tiles = new Map();
  for (const t of trees) {
    t.y = terrain.heightAt(t.x, t.z) - 0.15; const h = Math.abs(Math.sin(t.x * 12.9898 + t.z * 78.233) * 43758.5453) % 1;
    const across = t.kind === 3 ? 1 : t.kind === 2 ? 2.1 : t.r * 1.12;
    q.setFromAxisAngle(up, t.kind === 3 ? (t.east ? 0 : Math.PI) : h * 6.28); t.m = new THREE.Matrix4().compose(p.set(t.x, t.y, t.z), q, s.set(across, t.h, across)); // masts face their field
    t.c = color.setHSL(0.24 + h * 0.03, 0.12, 0.86 + h * 0.14).getHex();
    const k = `${t.kind},${Math.floor(t.x / TILE)},${Math.floor(t.z / TILE)}`; if (!tiles.has(k)) tiles.set(k, []); tiles.get(k).push(t);
  }
  for (const [k, list] of tiles) { // far trees, in squares that can be skipped when off screen
    const mesh = new THREE.InstancedMesh(farForms[+k.split(',')[0]], material, list.length); mesh.castShadow = true; mesh.receiveShadow = true;
    list.forEach((t, i) => { mesh.setMatrixAt(i, t.m); mesh.setColorAt(i, color.setHex(t.c)); t.far = [mesh, i]; }); mesh.computeBoundingSphere(); group.add(mesh); sets.push(mesh);
  }
  const near = nearForms.map((g) => { const x = new THREE.InstancedMesh(g, material, 700); x.count = 0; x.frustumCulled = false; x.castShadow = x.receiveShadow = true; x.setColorAt(0, color.set('#fff')); group.add(x); return x; });
  let shown = [], at = null; const none = new THREE.Matrix4().makeScale(0, 0, 0);
  function update(cam, force = false) {
    if (!force && at && Math.hypot(cam.x - at.x, cam.z - at.z) < 10) return; at = { x: cam.x, z: cam.z };
    const touched = new Set(); for (const t of shown) { t.far[0].setMatrixAt(t.far[1], t.m); touched.add(t.far[0]); }
    shown = trees.filter((t) => Math.hypot(t.x - cam.x, t.z - cam.z) < NEAR); for (const n of near) n.count = 0;
    shown = shown.filter((t) => { const n = near[t.kind]; if (n.count >= 700) return false; n.setMatrixAt(n.count, t.m); n.setColorAt(n.count++, color.setHex(t.c)); t.far[0].setMatrixAt(t.far[1], none); touched.add(t.far[0]); return true; });
    for (const x of [...touched, ...near]) { x.instanceMatrix.needsUpdate = true; if (near.includes(x)) x.instanceColor.needsUpdate = true; }
  }
  return { group, update, count: trees.length };
}
