// The furniture in rooms that have been blown open. Nothing is made or drawn for a building until its first hole, and then
// only what the light through the holes reaches (grid.lit, kept by createExposed in rubble.js). A piece goes when a blow
// lands on it or the floor under it does, and is back once that part of the building is rebuilt.
import * as THREE from 'three';
import { furnish } from '../sim/rooms.js';
import { PROPS } from '../sim/kits/index.js';
import { toLocal, toWorld, segmentOf } from '../sim/voxels.js';
import { ATLAS_W } from './cells-texture.js';

const FAR = 230, TINTS = ['#2D68C4', '#F2B91D', '#E9E4D8', '#C8452F', '#5E9C4B', '#7A5BA6', '#3BA7A0', '#E88B3A'];
const tintOf = (t) => TINTS[Math.floor(t * TINTS.length) % TINTS.length];

// One mesh for a piece of furniture out of its parts; `vary` marks the parts that take the piece's own colour
function geometryOf(parts) {
  const P = [], N = [], C = [], V = [], c = new THREE.Color(), up = new THREE.Vector3(0, 1, 0), box = new THREE.BoxGeometry(1, 1, 1), ball = new THREE.IcosahedronGeometry(0.5, 1), rod = new THREE.CylinderGeometry(0.5, 0.5, 1, 12), lying = { x: rod.clone().rotateZ(Math.PI / 2), z: rod.clone().rotateX(Math.PI / 2) };
  for (const part of parts) {
    const kind = typeof part[0] === 'string' ? part[0] : '', [x0, y0, z0, x1, y1, z1, col] = kind ? part.slice(1) : part, g = (kind === 'o' ? rod : kind === 'b' ? ball : lying[kind] ?? box).clone().toNonIndexed();
    g.scale(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); const p = g.attributes.position.array, n = g.attributes.normal.array, vary = col === '*' ? 1 : 0; c.set(vary ? '#ffffff' : col);
    for (let i = 0; i < p.length; i += 3) { P.push(p[i], p[i + 1], p[i + 2]); N.push(n[i], n[i + 1], n[i + 2]); C.push(c.r, c.g, c.b); V.push(vary); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('vary', new THREE.Float32BufferAttribute(V, 1)); return g;
}
function materialOf({ bright, flat }, uniforms) {
  const m = bright ? new THREE.MeshBasicMaterial({ vertexColors: true }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float vary; attribute float home; varying vec3 vAt; flat varying int vHome;')
      .replace('#include <color_vertex>', 'vColor = vec4(color, 1.);\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb *= mix(vec3(1.), instanceColor.rgb, vary);\n#endif').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = (instanceMatrix * vec4(position, 1.)).xyz; vHome = int(home + .5);');
    if (flat && uniforms) { // what lies on the floor is cut away with it, block by block
      Object.assign(sh.uniforms, { cellHp: uniforms.cellHp, cellTable: uniforms.cellTable });
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform highp usampler2D cellHp; uniform highp sampler2D cellTable; varying vec3 vAt; flat varying int vHome;`).replace('void main() {', `void main() {
  vec4 a = texelFetch(cellTable, ivec2(0, vHome), 0), b = texelFetch(cellTable, ivec2(1, vHome), 0), d = texelFetch(cellTable, ivec2(2, vHome), 0); vec2 q = vAt.xz - a.xy;
  ivec3 i = ivec3(floor(vec3(q.x * a.z + q.y * a.w - b.x, vAt.y - .2 - b.z, -q.x * a.w + q.y * a.z - b.y) / b.w));
  if (all(greaterThanEqual(i, ivec3(0))) && i.x < int(d.x) && i.z < int(d.y) && i.y < int(d.z)) { int k = int(d.w) - 1 + i.x + int(d.x) * (i.z + int(d.y) * i.y), t = k / 4; if (texelFetch(cellHp, ivec2(t % ${ATLAS_W}, t / ${ATLAS_W}), 0)[k % 4] < 2u) discard; }`);
    }
  };
  m.customProgramCacheKey = () => `furniture ${!!bright} ${!!(flat && uniforms)}`; return m;
}
export function propMesh(name, n, uniforms) { // room for n of one piece
  const p = PROPS[name], g = geometryOf(p.parts); g.setAttribute('home', new THREE.InstancedBufferAttribute(new Float32Array(n), 1));
  const m = new THREE.InstancedMesh(g, materialOf(p, uniforms), n); m.count = 0; m.frustumCulled = false; m.receiveShadow = !p.bright; m.setColorAt(0, new THREE.Color()); return m;
}
export const place = (m, i, x, y, z, angle, tint, home = 0) => { M.makeRotationY(angle).setPosition(x, y, z); m.setMatrixAt(i, M); m.setColorAt(i, COL.set(tintOf(tint))); m.geometry.attributes.home.array[i] = home; };
const M = new THREE.Matrix4(), COL = new THREE.Color();

export function createFurniture(scene, events, uniforms) {
  const homes = new Map(), meshes = new Map(); let dirty = false, since = 1, look = 0, shown = 0;
  const homeOf = (s) => {
    if (homes.has(s)) return homes.get(s); const g = s.grid, list = furnish(s), under = new Map(), h = { list, under, gone: new Uint8Array(list.length), near: true }; homes.set(s, h);
    for (const [i, o] of list.entries()) { // the cells it needs: under its middle and corners, or the one it hangs from
      const p = PROPS[o.prop], cells = new Set([o.k]); o.seg = segmentOf(g, o.see); o.sees = [o.see];
      if (Math.max(p.w, p.d) > 4) for (const [a, b] of [[-0.4, 0], [0.4, 0], [0, -0.4], [0, 0.4]]) { const w = (o.turn % 2 ? p.d : p.w) * a, d = (o.turn % 2 ? p.w : p.d) * b, iu = Math.floor((o.u + w - g.u0) / g.c), iv = Math.floor((o.v + d - g.v0) / g.c); if (iu >= 0 && iv >= 0 && iu < g.nu && iv < g.nv) o.sees.push(iu + g.nu * iv + g.layer * Math.floor(o.see / g.layer)); } // a big piece shows as soon as any of it does
      if (p.flat) { o.on = [o.k]; continue; }
      if (Math.floor(o.k / g.layer) < Math.floor(o.see / g.layer) && p.up === undefined) { const w = ((o.turn % 2 ? p.d : p.w) / 2) * 0.8, d = ((o.turn % 2 ? p.w : p.d) / 2) * 0.8, iy = Math.floor(o.k / g.layer); for (const [a, b] of [[-w, -d], [w, -d], [-w, d], [w, d]]) { const iu = Math.floor((o.u + a - g.u0) / g.c), iv = Math.floor((o.v + b - g.v0) / g.c); if (iu >= 0 && iv >= 0 && iu < g.nu && iv < g.nv) cells.add(iu + g.nu * iv + g.layer * iy); } }
      o.on = [...cells]; for (const k of cells) { if (!under.has(k)) under.set(k, []); under.get(k).push(i); }
    }
    return h;
  };
  function smash(s, h, ids) {
    const g = s.grid, bits = []; let n = 0;
    for (const i of ids) { if (h.gone[i]) continue; h.gone[i] = 1; dirty = true; const o = h.list[i], p = PROPS[o.prop]; if (!g.lit?.has(o.see) || n++ > 24) continue; const [x, z] = toWorld(g, o.u, o.v); for (let j = 0; j < 4; j++) { const q = p.parts[Math.floor(Math.random() * p.parts.length)], col = q.at(-1); bits.push({ x: x + (Math.random() - 0.5) * p.w, y: o.y + Math.random() * p.h, z: z + (Math.random() - 0.5) * p.w, size: 0.14 + Math.random() * 0.2, color: col === '*' ? tintOf(o.tint) : col }); } }
    if (bits.length) events.emit('smashed', { list: bits });
  }
  events.on('cells', ({ structure: s, broken, rebuilt }) => {
    if (!broken.length && !rebuilt.length) return; if (!s.kit) return; const h = homeOf(s), g = s.grid; dirty = true;
    if (broken.length) { const ids = []; for (const k of broken) { const l = h.under.get(k); if (l) ids.push(...l); } smash(s, h, ids); if (s.cells.missing > s.cells.total * 0.9) { h.gone.fill(1); } } // flattened: nothing is left on the ground either
    if (rebuilt.length) { const segs = new Set(); for (const k of rebuilt) segs.add(segmentOf(g, k)); for (const [i, o] of h.list.entries()) if (h.gone[i] && (segs.has(o.seg) || o.on.some((k) => segs.has(segmentOf(g, k)))) && o.on.every((k) => g.hp[k] > 1)) h.gone[i] = 0; }
  });
  events.on('blasted', ({ at, radius }) => {
    for (const [s, h] of homes) { const b = s.box, r = radius * 0.9; if (at.x < b.x0 - r || at.x > b.x1 + r || at.z < b.z0 - r || at.z > b.z1 + r) continue; const [u, v] = toLocal(s.grid, at.x, at.z), ids = [];
      for (const [i, o] of h.list.entries()) { const p = PROPS[o.prop]; if (p.flat || h.gone[i]) continue; const w = (o.turn % 2 ? p.d : p.w) / 2, d = (o.turn % 2 ? p.w : p.d) / 2; if (Math.hypot(Math.max(0, Math.abs(o.u - u) - w), Math.max(0, o.y - at.y, at.y - o.y - p.h), Math.max(0, Math.abs(o.v - v) - d)) < r) ids.push(i); }
      smash(s, h, ids); }
  });
  events.on('restored', ({ structure }) => { homes.delete(structure); dirty = true; });

  function draw() {
    const need = new Map(); shown = 0;
    for (const [s, h] of homes) { const lit = s.grid.lit; if (!h.near || !lit) continue; for (const [i, o] of h.list.entries()) if (!h.gone[i] && o.sees.some((k) => lit.has(k))) { if (!need.has(o.prop)) need.set(o.prop, []); need.get(o.prop).push([s, o]); } }
    for (const [name, m] of meshes) if (!need.has(name)) m.count = 0;
    for (const [name, list] of need) {
      let m = meshes.get(name); if (!m || m.instanceMatrix.count < list.length) { if (m) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); m.dispose(); } m = propMesh(name, Math.max(32, Math.ceil(list.length * 1.5)), uniforms); meshes.set(name, m); scene.add(m); }
      for (const [i, [s, o]] of list.entries()) { const [x, z] = toWorld(s.grid, o.u, o.v); place(m, i, x, o.y, z, -s.place.angle + (o.turn * Math.PI) / 2, o.tint, s.index); }
      m.count = list.length; shown += m.count; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = m.geometry.attributes.home.needsUpdate = true;
    }
  }
  return {
    get count() { return shown; }, homes, meshes,
    update(dt, at) {
      since += dt; if ((look += dt) > 0.5) { look = 0; for (const [s, h] of homes) { const b = s.box, near = Math.hypot(Math.max(b.x0 - at.x, 0, at.x - b.x1), Math.max(b.z0 - at.z, 0, at.z - b.z1)) < FAR; if (near !== h.near) { h.near = near; dirty = true; } } }
      if (dirty && since > 0.1) { dirty = false; since = 0; draw(); }
    },
  };
}
