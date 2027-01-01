// Everything blocky: the cells laid bare around a hole, the chunks that fly off (pooled, short-lived), dust, and repair ghosts.
import * as THREE from 'three';
import { coreBox, cellCenter } from '../sim/voxels.js';

const unpack = (c, out) => out.setRGB(((c >> 11) & 31) / 31, ((c >> 5) & 63) / 63, (c & 31) / 31);
const jitter = (k) => 0.86 + 0.24 * (((k * 2654435761) >>> 0) / 4294967296);
const mat = () => { // lightly outlined blocks, so neighbours read as separate pieces
  const m = new THREE.MeshStandardMaterial({ roughness: 0.95 });
  m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vEdge;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEdge = uv;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vEdge;').replace('#include <color_fragment>', '#include <color_fragment>\nvec2 ed = min(vEdge, 1. - vEdge); diffuseColor.rgb *= mix(.68, 1., smoothstep(.0, .07, min(ed.x, ed.y)));'); };
  m.defines = { USE_UV: '' }; return m;
};

export function createExposed(scene, events) { // standing cells next to a missing one. Each building has a mesh of its own, so a hit sends the graphics card only that building's changes, and those out of sight are skipped
  const START = 512, PAGE = 256, box = new THREE.BoxGeometry(1, 1, 1), material = mat(), color = new THREE.Color(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3(), b = [];
  // Outer walls and roofs show plaster to an opened room, and their own material where they are broken
  const tint = (g, k) => { let cut = g.inner[k] === 2; if (!cut) around(g, k, (n) => { if (g.hp[n] === 1) cut = true; }); return unpack(cut ? g.color[k] : g.plaster, color).multiplyScalar(cut ? jitter(k) : 0.94 + 0.06 * jitter(k)); };
  const piles = new Map(), changed = new Set(); // structure -> { mesh, map: cell -> place in the mesh, cells: the other way, pages: what the graphics card has not been sent yet }
  function make(pile, st, cap) {
    const x = new THREE.InstancedMesh(box, material, cap), { x0, x1, y0, y1, z0, z1 } = st.box; x.count = 0; x.castShadow = x.receiveShadow = true; x.setColorAt(0, color); x.instanceMatrix.setUsage(THREE.DynamicDrawUsage); x.instanceColor.setUsage(THREE.DynamicDrawUsage);
    x.boundingSphere = new THREE.Sphere(new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + 4); x.instanceColor.onUpload(() => pile.pages.clear()); scene.add(x); return x; // matrices go first, then colours
  }
  function drop(mesh) { scene.remove(mesh); mesh.dispose(); }
  function grow(pile, st) { const old = pile.mesh, x = pile.mesh = make(pile, st, old.instanceMatrix.count * 2); x.instanceMatrix.array.set(old.instanceMatrix.array); x.instanceColor.array.set(old.instanceColor.array); x.count = old.count; drop(old); }
  function show(st, k, on) {
    let pile = piles.get(st); const have = pile?.map.get(k), g = st.grid, touch = (i) => { pile.pages.add(Math.floor(i / PAGE)); changed.add(pile); };
    if (on && have === undefined) {
      if (!pile) { piles.set(st, pile = { mesh: null, map: new Map(), cells: [], pages: new Set() }); pile.mesh = make(pile, st, START); }
      if (pile.mesh.count >= pile.mesh.instanceMatrix.count) grow(pile, st); const { mesh } = pile, i = mesh.count++; pile.map.set(k, i); pile.cells[i] = k;
      coreBox(g, k, b); const c = cellCenter(g, k, b); q.setFromAxisAngle(up, -st.place.angle); mesh.setMatrixAt(i, m.compose(p.set(c.x, c.y, c.z), q, s.set(b[1] - b[0] - 0.03, b[3] - b[2] - 0.03, b[5] - b[4] - 0.03))); mesh.setColorAt(i, tint(g, k)); touch(i);
    } else if (on) { pile.mesh.setColorAt(have, tint(g, k)); touch(have); // a new hole beside it can bare its core
    } else if (have !== undefined) {
      const { mesh, map, cells } = pile, last = --mesh.count; map.delete(k); changed.add(pile);
      if (have !== last) { const A = mesh.instanceMatrix.array, D = mesh.instanceColor.array; A.copyWithin(have * 16, last * 16, last * 16 + 16); D.copyWithin(have * 3, last * 3, last * 3 + 3); map.set(cells[have] = cells[last], have); touch(have); }
      cells.length = last;
    }
  }
  function flush() { // true if anything changed
    if (!changed.size) return false;
    for (const { mesh, pages } of changed) { mesh.visible = mesh.count > 0; for (const [a, n] of [[mesh.instanceMatrix, 16], [mesh.instanceColor, 3]]) { a.clearUpdateRanges(); for (const i of pages) a.addUpdateRange(i * PAGE * n, Math.min(PAGE, a.count - i * PAGE) * n); if (pages.size) a.needsUpdate = true; } } // all it still has to hear: one out of sight is not sent anything
    changed.clear(); return true;
  }
  const around = (g, k, fn) => { const r = k % g.layer, iu = r % g.nu; if (iu > 0) fn(k - 1); if (iu < g.nu - 1) fn(k + 1); if (r >= g.nu) fn(k - g.nu); if (r < g.layer - g.nu) fn(k + g.nu); if (k >= g.layer) fn(k - g.layer); if (k < g.n - g.layer) fn(k + g.layer); };
  // Standing cells are drawn beside a missing cell; anything facing a room that has been opened up is drawn too, so walls and roofs show their full thickness
  // Trim that juts past a cell line fills only a thin slice of its cell. While the wall right behind it stands, its own detailed surface is enough: a block there would be a blank plate over the wall
  const plate = (g, k) => {
    const r = k % g.layer, iu = r % g.nu, iv = (r - iu) / g.nu, at = (i, n, d) => (i + d < 0 || i + d >= n[0] ? 0 : g.hp[k + d * n[1]]);
    for (const [a, i, n] of [[0, iu, [g.nu, 1]], [4, iv, [g.nv, g.nu]]]) { const lo = at(i, n, -1), hi = at(i, n, 1); if (!(lo > 1 && hi === 0) && !(hi > 1 && lo === 0)) continue; // hp 1 is a fresh hole: that is a cut wall end, which must look solid
      coreBox(g, k, thin); if (thin[a + 1] - thin[a] < 0.35 * g.c) return true; }
    return false;
  }, thin = [];
  const bare = (g, k) => { if (g.hp[k] < 2 || plate(g, k)) return false; let yes = false; around(g, k, (n) => { if (g.hp[n] === 1 || g.lit?.has(n)) yes = true; }); return yes; };
  const VIEW = 32; // cells into the building from a hole; a great hall may ask for more (interior.view)
  function light(st, broken) { // the rooms seen through new holes
    const g = st.grid; g.lit ??= new Map(); let edge = [], seen = new Set();
    for (const k of broken) around(g, k, (n) => { if (g.inner[n] === 1) edge.push(n); });
    for (let d = st.interior?.view ?? VIEW; d > 0 && edge.length; d--) { const next = []; for (const k of edge) { if ((g.lit.get(k) ?? 0) >= d) continue; g.lit.set(k, d); around(g, k, (n) => { if (g.inner[n] === 1 || g.hp[n] === 1) next.push(n); else if (g.hp[n] > 1) seen.add(n); }); } edge = next; }
    for (const k of seen) show(st, k, bare(g, k));
  }
  events.on('cells', ({ structure: st, broken, rebuilt }) => {
    const g = st.grid; if (broken.length) light(st, broken);
    for (const list of [broken, rebuilt]) for (const k of list) { show(st, k, bare(g, k)); around(g, k, (n) => show(st, n, bare(g, n))); }
  });
  events.on('restored', ({ structure: st }) => { if (st.grid) st.grid.lit = null; const pile = piles.get(st); if (!pile) return; drop(pile.mesh); piles.delete(st); pile.pages.clear(); changed.add(pile); }); // whole again: the detailed walls are enough. No grid: it was all before this page made its copy
  return { flush, piles, get count() { let n = 0; for (const { mesh } of piles.values()) n += mesh.count; return n; } };
}

export function createDebris(scene, events, terrain, max = 1500) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat(), max); mesh.frustumCulled = false; mesh.count = 0; const color = new THREE.Color(); mesh.setColorAt(0, color); scene.add(mesh);
  const dust = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#cfc4b0', transparent: true, opacity: 0.2, depthWrite: false }), 90); dust.frustumCulled = false; dust.count = 0; scene.add(dust);
  const P = [], D = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(); let next = 0, blast = null;
  function chunk(o) { if (P.length < max) P.push(o); else { P[next] = o; next = (next + 1) % max; } } // full: the oldest makes way
  function puff(x, y, z, r, hot = false) { if (D.length > 85) D.shift(); D.push({ x, y, z, r, age: 0, hot }); }
  events.on('explosion', ({ at, radius }) => { blast = at; for (let i = 0; i < 6; i++) puff(at.x + (Math.random() - 0.5) * radius, at.y + Math.random() * radius * 0.5, at.z + (Math.random() - 0.5) * radius, radius * (0.5 + Math.random() * 0.5), i < 2); });
  events.on('cells', ({ structure: st, broken, cause }) => {
    if (!broken.length || cause === 'join') return; /* broken before you came */ const g = st.grid; if (cause === 'colossus' || cause === 'bulldozer') { const c = cellCenter(g, broken[broken.length >> 1]); blast = { x: c.x, y: c.y - 2, z: c.z }; if (Math.random() < 0.5) puff(c.x, c.y, c.z, 2 + Math.random() * 2); } const per = Math.max(1, broken.length / 260);
    for (let i = 0; i < broken.length; i += per) {
      const k = broken[Math.floor(i)], c = cellCenter(g, k), n = broken.length < 90 ? 3 : 1, col = unpack(g.color[k], color).multiplyScalar(jitter(k)).getHex();
      for (let j = 0; j < n; j++) {
        const size = g.c * (n === 1 ? 0.7 : 0.42) * (0.6 + Math.random() * 0.6), v = { x: (Math.random() - 0.5) * 3, y: Math.random() * 3, z: (Math.random() - 0.5) * 3 };
        if (blast && cause !== 'collapse' && cause !== 'pickaxe') { const dx = c.x - blast.x, dy = c.y - blast.y, dz = c.z - blast.z, l = Math.hypot(dx, dy, dz) || 1; const f = 7 + Math.random() * 7; v.x += (dx / l) * f; v.y += (dy / l) * f + 4; v.z += (dz / l) * f; }
        chunk({ x: c.x + (Math.random() - 0.5) * 0.6, y: c.y + (Math.random() - 0.5) * 0.6, z: c.z + (Math.random() - 0.5) * 0.6, vx: v.x, vy: v.y, vz: v.z, a: Math.random() * 6, b: Math.random() * 6, w: (Math.random() - 0.5) * 9, size, col, age: 0, life: 5 + Math.random() * 3, floor: terrain.heightAt(c.x, c.z) });
      }
    }
    if (cause === 'collapse' && Math.random() < 0.5) { const c = cellCenter(g, broken[0]); puff(c.x, c.y, c.z, 3 + Math.random() * 3); }
  });
  events.on('smashed', ({ list }) => { for (const o of list) chunk({ x: o.x, y: o.y, z: o.z, vx: (Math.random() - 0.5) * 9, vy: 2 + Math.random() * 6, vz: (Math.random() - 0.5) * 9, a: Math.random() * 6, b: Math.random() * 6, w: (Math.random() - 0.5) * 12, size: o.size, col: color.set(o.color).getHex(), age: 0, life: 4 + Math.random() * 3, floor: terrain.heightAt(o.x, o.z) }); });
  function update(dt) {
    let n = 0;
    for (let i = P.length - 1; i >= 0; i--) if ((P[i].age += dt) > P[i].life) { P[i] = P[P.length - 1]; P.pop(); }
    if (next >= P.length) next = 0;
    for (const o of P) {
      o.vy -= 20 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.a += o.w * dt; o.b += o.w * 0.7 * dt;
      const rest = o.floor + o.size * 0.4; if (o.y < rest) { o.floor = terrain.heightAt(o.x, o.z); o.y = Math.max(o.y, o.floor + o.size * 0.4); if (o.vy < 0) o.vy *= Math.abs(o.vy) < 2 ? 0 : -0.28; o.vx *= 0.6; o.vz *= 0.6; o.w *= 0.5; }
      const k = Math.min(1, (o.life - o.age) / 0.8); mesh.setMatrixAt(n, m.compose(p.set(o.x, o.y, o.z), q.setFromEuler(e.set(o.a, o.b, 0)), s.setScalar(o.size * k))); mesh.setColorAt(n++, color.setHex(o.col));
    }
    mesh.count = n; if (n) { mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; }
    let d = 0; for (let i = D.length - 1; i >= 0; i--) if ((D[i].age += dt) > (D[i].hot ? 0.35 : 1.8)) D.splice(i, 1);
    for (const o of D) { const t = o.age / (o.hot ? 0.35 : 1.8); dust.setMatrixAt(d, m.compose(p.set(o.x, o.y + t * 1.5, o.z), q.identity(), s.setScalar(o.r * (0.4 + Math.sqrt(t)) * (1 - t * t)))); dust.setColorAt(d++, color.set(o.hot ? '#ffb347' : '#ffffff')); }
    dust.count = d; if (d) { dust.instanceMatrix.needsUpdate = true; dust.instanceColor.needsUpdate = true; }
  }
  return { update, get count() { return P.length; } };
}

export function createGhosts(scene) { // where the wrench could rebuild: faint blue blocks near the aim point
  const N = 260, mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#58b4ff', transparent: true, opacity: 0.22, depthWrite: false }), N); mesh.frustumCulled = false; mesh.count = 0; scene.add(mesh);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3();
  return { show(st, list) { mesh.count = 0; if (st) for (const k of list) { if (st.grid.hp[k] !== 1 || mesh.count >= N) continue; const c = cellCenter(st.grid, k); q.setFromAxisAngle(up, -st.place.angle); mesh.setMatrixAt(mesh.count++, m.compose(p.set(c.x, c.y, c.z), q, s.setScalar(st.grid.c * 0.94))); } mesh.instanceMatrix.needsUpdate = true; } };
}
