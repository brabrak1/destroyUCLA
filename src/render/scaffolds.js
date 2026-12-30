// Draws the builder teams' scaffolding: poles, planks, braces and a ladder, level by level, and the pieces when one is knocked down.
import * as THREE from 'three';
import { SCAFFOLD } from '../config.js';

const MAX = 3000, L = SCAFFOLD.length / 2, D = SCAFFOLD.depth / 2, H = SCAFFOLD.level, POLE = '#f2b622', RAIL = '#2f6fb5', PLANK = '#b98a52', RUNG = '#d8dde2';
// One level, in metres along the wall, up, and away from it: [middle, size, colour, tilt about the axis away from the wall, when it goes up (0 to 1)]
const PIECES = [];
for (const u of [-L, 0, L]) for (const v of [-D, D]) PIECES.push([[u, H / 2, v], [0.1, H, 0.1], POLE, 0, 0]);
for (const u of [-L / 2, L / 2]) PIECES.push([[u, H / 2, D], [Math.hypot(L, H), 0.06, 0.06], RAIL, (u < 0 ? 1 : -1) * Math.atan2(H, L), 0.35]);
for (const v of [-0.5, 0, 0.5]) PIECES.push([[0, H - 0.05, v], [SCAFFOLD.length + 0.2, 0.08, 0.44], PLANK, 0, 0.65]);
for (const v of [-0.22, 0.22]) PIECES.push([[L + 0.2, H / 2, v], [0.05, H, 0.05], RUNG, 0, 0.2]); for (let y = 0.2; y < H; y += 0.37) PIECES.push([[L + 0.2, y, 0], [0.04, 0.04, 0.44], RUNG, 0, 0.3]);
const RAILS = [[[0, H + 1, D], [SCAFFOLD.length, 0.07, 0.07], RAIL, 0, 0], [[0, H + 0.5, D], [SCAFFOLD.length, 0.05, 0.05], RAIL, 0, 0], [[-L, H + 0.5, D], [0.07, 1, 0.07], POLE, 0, 0], [[L, H + 0.5, D], [0.07, 1, 0.07], POLE, 0, 0]]; // round the top floor

export function createScaffoldShow(scene, events, scaffolds, terrain) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.8 }), MAX); mesh.count = 0; mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true;
  const color = new THREE.Color(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), tilt = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), out = new THREE.Vector3(0, 0, 1), p = new THREE.Vector3(), s = new THREE.Vector3(), e = new THREE.Euler(); mesh.setColorAt(0, color); scene.add(mesh);
  const loose = []; let stale = false; events.on('scaffold', () => { stale = true; });
  // Where a piece is: the third axis runs away from the wall, whichever side that is
  const side = (c) => (-Math.sin(c.angle) * c.nx + Math.cos(c.angle) * c.nz > 0 ? 1 : -1);
  function each(c, use) {
    const sd = side(c), ca = Math.cos(c.angle), sa = Math.sin(c.angle), lay = (list, lv, part) => { for (const [at, size, col, lean, when] of list) if (part > when) { const v = at[2] * sd, x = c.x + at[0] * ca - v * sa, z = c.z + at[0] * sa + v * ca; use(x, c.base + lv * H + at[1], z, size, col, lean, Math.min(1, (part - when) / 0.2)); } };
    for (let i = 0; i < c.levels; i++) lay(PIECES, i, 9); if (c.part > 0) lay(PIECES, c.levels, c.part); if (c.levels) lay(RAILS, c.levels - 1, 9);
    for (const u of [-L, 0, L]) for (const v of [-D, D]) use(c.x + u * ca - v * sa, c.base - 0.8, c.z + u * sa + v * ca, [0.1, 1.6, 0.1], POLE, 0, 1); // feet, down to sloping ground
  }
  events.on('toppled', ({ scaffold: c }) => { stale = true; each(c, (x, y, z, size, col, lean) => { if (loose.length > 900) return; const high = (y - c.base) / 10, push = 2 + high * 4 + Math.random() * 3; loose.push({ x, y, z, size, col, angle: -c.angle, lean, a: 0, b: 0, w: (Math.random() - 0.5) * 7, vx: c.nx * push + (Math.random() - 0.5) * 3, vy: Math.random() * 3, vz: c.nz * push + (Math.random() - 0.5) * 3, floor: terrain.heightAt(x, z), t: 5 + Math.random() * 2 }); }); });
  function update(dt) {
    let n = 0; const put = (x, y, z, size, col, k = 1) => { if (n >= MAX) return; mesh.setMatrixAt(n, m.compose(p.set(x, y, z), q, s.set(size[0] * k, size[1] * k, size[2] * k))); mesh.setColorAt(n++, color.set(col)); };
    for (const c of scaffolds.list) each(c, (x, y, z, size, col, lean, k) => { q.setFromAxisAngle(up, -c.angle); if (lean) q.multiply(tilt.setFromAxisAngle(out, lean)); put(x, y, z, size, col, k); });
    for (let i = loose.length - 1; i >= 0; i--) { const o = loose[i]; if ((o.t -= dt) <= 0) { loose[i] = loose[loose.length - 1]; loose.pop(); continue; }
      o.vy -= 18 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.a += o.w * dt; o.b += o.w * 0.6 * dt; if (o.y < o.floor + 0.1) { o.floor = terrain.heightAt(o.x, o.z); o.y = o.floor + 0.1; o.vy *= -0.25; o.vx *= 0.6; o.vz *= 0.6; o.w *= 0.4; }
      q.setFromAxisAngle(up, o.angle).multiply(tilt.setFromEuler(e.set(o.a, o.b, o.lean + o.a * 0.5))); put(o.x, o.y, o.z, o.size, o.col, Math.min(1, o.t)); }
    mesh.count = n; if (n) { mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; } const was = stale; stale = false; return was; // true: the shadows are out of date
  }
  return { update };
}
