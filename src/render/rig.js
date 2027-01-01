// What the characters are made of: shapes, a jointed rig, their tools and how they move.
// Parts are written in model space, standing at rest: feet at y 0, facing +z, right hand at -x.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const TAU = Math.PI * 2; let Q = 1; // how finely shapes are cut
export const detail = (q) => { const was = Q; Q = q; return was; };
const cut = (n) => Math.max(6, Math.round(n * Q));

function build(pos, idx) { // close the winding outwards, then keep hard edges hard
  let v = 0; const P = (i) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
  for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [P(idx[i]), P(idx[i + 1]), P(idx[i + 2])]; v += a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]); }
  if (v < 0) for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return toCreasedNormals(g, 0.8);
}
const spin = (a, hw, hd, n) => { const s = Math.sin(a), c = Math.cos(a), e = 2 / n; return [hw * Math.sign(s) * Math.abs(s) ** e, hd * Math.sign(c) * Math.abs(c) ** e]; };
function smooth(S, sub) { // sections: [y, halfWidth, halfDepth, z = 0, squareness = 2]
  const f = S.map((s) => [s[0], s[1], s[2] ?? s[1], s[3] ?? 0, s[4] ?? 2]); if (sub < 2 || f.length < 3) return f; const out = [];
  for (let i = 0; i < f.length - 1; i++) { const a = f[Math.max(0, i - 1)], b = f[i], c = f[i + 1], d = f[Math.min(f.length - 1, i + 2)];
    for (let k = 0; k < sub; k++) { const t = k / sub; out.push(b.map((_, j) => { const v = 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); return j === 1 || j === 2 ? Math.max(0.002, v) : v; })); } }
  out.push(f.at(-1)); return out;
}
export const loft = (S, { seg = 16, sub = 2 } = {}) => { seg = cut(seg); if (Q < 0.6) sub = 1;
  const R = smooth(S, sub), pos = [], idx = [];
  for (const [y, w, d, z, n] of R) for (let i = 0; i < seg; i++) { const [x, q] = spin((i / seg) * TAU, w, d, n); pos.push(x, y, z + q); }
  for (let r = 0; r < R.length - 1; r++) for (let i = 0; i < seg; i++) { const a = r * seg + i, b = r * seg + (i + 1) % seg; idx.push(a, b, a + seg, b, b + seg, a + seg); }
  for (const [r, flip] of [[0, 1], [R.length - 1, 0]]) { const c = pos.length / 3; pos.push(0, R[r][0], R[r][3]); for (let i = 0; i < seg; i++) { const a = r * seg + i, b = r * seg + (i + 1) % seg; flip ? idx.push(c, b, a) : idx.push(c, a, b); } }
  return build(pos, idx);
};
// Part of a loft's skin, with thickness: capes, helmets, pauldrons. Angle 0 is the front, going towards +x.
export const shell = (S, a0, a1, th = 0.015, { seg = 14, sub = 2 } = {}) => { seg = cut(seg); if (Q < 0.6) sub = 1;
  const R = smooth(S, sub), pos = [], idx = [], W = seg + 1, N = R.length * W, quad = (a, b, c, d) => idx.push(a, b, c, b, d, c);
  for (const t of [0, th]) for (const [y, w, d, z, n] of R) for (let i = 0; i <= seg; i++) { const [x, q] = spin(a0 + ((a1 - a0) * i) / seg, Math.max(0.001, w - t), Math.max(0.001, d - t), n); pos.push(x, y, z + q); }
  for (let r = 0; r < R.length - 1; r++) for (let i = 0; i < seg; i++) { const a = r * W + i; quad(a, a + 1, a + W, a + W + 1); quad(N + a + 1, N + a, N + a + W + 1, N + a + W); }
  const L = (R.length - 1) * W; for (let i = 0; i < seg; i++) { quad(N + i, N + i + 1, i, i + 1); quad(L + i, L + i + 1, N + L + i, N + L + i + 1); }
  for (let r = 0; r < R.length - 1; r++) { const a = r * W, b = a + seg; quad(N + a, a, N + a + W, a + W); quad(b, N + b, b + W, N + b + W); }
  return build(pos, idx);
};
export const box = (w, h, d, bevel = 0.02, top = [1, 1], seg = 1) => {
  const g = new RoundedBoxGeometry(w, h, d, seg, Math.min(bevel, Math.min(w, h, d) * 0.49)), p = g.attributes.position;
  if (top[0] !== 1 || top[1] !== 1) for (let i = 0; i < p.count; i++) { const t = p.getY(i) / h + 0.5; p.setX(i, p.getX(i) * (1 + (top[0] - 1) * t)); p.setZ(i, p.getZ(i) * (1 + (top[1] - 1) * t)); }
  return g;
};
export const ball = (r, a = 1, b = 1, c = 1, seg = 14) => new THREE.SphereGeometry(r, cut(seg), Math.ceil(cut(seg) * 0.7)).scale(a, b, c);
export const cyl = (a, b, h, seg = 14) => new THREE.CylinderGeometry(a, b, h, cut(seg));
export const cone = (r, h, flat = 1, seg = 6) => new THREE.ConeGeometry(r, h, seg).scale(1, 1, flat);
export const ring = (r, t, a = 1, b = 1, seg = 20) => new THREE.TorusGeometry(r, t, 6, cut(seg)).rotateX(Math.PI / 2).scale(a, 1, b);
// An outline in the y-z plane, centred on x: crests, pick heads.
export const slab = (pts, w, bevel = 0.008) => {
  const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y))), g = new THREE.ExtrudeGeometry(s, { depth: w - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, steps: 1 });
  return g.translate(0, 0, -(w - bevel * 2) / 2).rotateY(-Math.PI / 2);
};

const bands = new THREE.DataTexture(new Uint8Array([70, 70, 150, 255, 255]), 5, 1, THREE.RedFormat); bands.minFilter = bands.magFilter = THREE.NearestFilter; bands.needsUpdate = true;
const toon = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: bands });
toon.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ // a hard rim of light along the edge that faces up, like the title art
  float e = 1. - max(0., dot(normalize(vViewPosition), normal)); outgoingLight = outgoingLight * .82 + diffuseColor.rgb * smoothstep(.66, .69, e) * smoothstep(-.1, .35, normal.y + normal.x * .3) * .75; }
#include <opaque_fragment>`); };
const MAT = {
  toon: { matte: toon, metal: toon }, soft: { matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }), metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.15 }) },
  glow: new THREE.MeshBasicMaterial({ vertexColors: true }), ink: new THREE.MeshBasicMaterial({ color: '#0c0708', side: THREE.BackSide }), flame: new THREE.MeshBasicMaterial({ color: '#ffa42e' }), core: new THREE.MeshBasicMaterial({ color: '#fff2b0' }),
  ready: new THREE.MeshBasicMaterial({ color: '#4dff7c' }), wait: new THREE.MeshBasicMaterial({ color: '#ff3b2f' }),
  shade: new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.28, depthWrite: false }),
};

export function createRig(o) {
  const c = { hipY: 0.88, hipX: 0.12, thigh: 0.4, shoulderY: 1.36, shoulderX: 0.29, upper: 0.27, fore: 0.25, neckY: 1.45, neckZ: 0, look: 'soft', ink: 0, cape: 0, capeY: 1.4, capeZ: -0.17, scale: 1, lean: 0, spread: 0.1, ...o };
  const root = new THREE.Group(), size = new THREE.Group(); size.scale.setScalar(c.scale); root.add(size);
  const bones = {}, rest = {}, bucket = new Map();
  const bone = (name, parent, x, y, z) => { const g = new THREE.Group(), p = rest[parent] ?? [0, 0, 0]; g.position.set(x - p[0], y - p[1], z - p[2]); (bones[parent] ?? size).add(g); bones[name] = g; rest[name] = [x, y, z]; return g; };
  bone('hips', null, 0, c.hipY, 0); bone('spine', 'hips', 0, c.hipY + 0.06, 0); bone('head', 'spine', 0, c.neckY, c.neckZ); bone('pack', 'spine', 0, c.shoulderY - 0.2, c.capeZ);
  for (const [k, s] of [['R', -1], ['L', 1]]) {
    bone(`arm${k}`, 'spine', s * c.shoulderX, c.shoulderY, 0); bone(`fore${k}`, `arm${k}`, s * c.shoulderX, c.shoulderY - c.upper, 0); bone(`hand${k}`, `fore${k}`, s * c.shoulderX, c.shoulderY - c.upper - c.fore, 0);
    bone(`leg${k}`, 'hips', s * c.hipX, c.hipY, 0); bone(`shin${k}`, `leg${k}`, s * c.hipX, c.hipY - c.thigh, 0);
  }
  for (let i = 0; i < c.cape; i++) bone(`cape${i}`, i ? `cape${i - 1}` : 'spine', 0, c.capeY - i * 0.32, c.capeZ);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color();
  function put(name, geo, color, at = [0, 0, 0], rot = [0, 0, 0], mat = 'matte', local = false) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); g.morphAttributes = {};
    const r = local ? [0, 0, 0] : rest[name]; g.applyMatrix4(m.compose(new THREE.Vector3(at[0] - r[0], at[1] - r[1], at[2] - r[2]), q.setFromEuler(e.set(...rot)), new THREE.Vector3(1, 1, 1)));
    col.set(color); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    const key = `${name}|${mat}`; if (!bucket.has(key)) bucket.set(key, []); bucket.get(key).push(g);
  }
  function flush(map = bucket, target = (n) => bones[n]) { // one mesh for each joint and material
    const hulls = new Map();
    for (const [key, list] of map) { const [name, mat] = key.split('|'), g = mergeGeometries(list), mesh = new THREE.Mesh(g, mat === 'glow' ? MAT.glow : MAT[c.look][mat]); target(name).add(mesh); if (mat !== 'glow') hulls.set(name, [...(hulls.get(name) ?? []), ...list.filter((g) => { g.computeBoundingSphere(); return g.boundingSphere.radius > 0.05; })]); }
    if (c.ink) for (const [name, list] of hulls) if (list.length) {
      const parts = list.map((g) => { const h = new THREE.BufferGeometry(); h.setAttribute('position', g.attributes.position.clone()); const w = mergeVertices(h, 1e-4); w.computeVertexNormals(); const p = w.attributes.position, n = w.attributes.normal; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * c.ink, p.getY(i) + n.getY(i) * c.ink, p.getZ(i) + n.getZ(i) * c.ink); return w; });
      target(name).add(new THREE.Mesh(mergeGeometries(parts), MAT.ink));
    }
    map.clear();
  }
  const both = (f) => { f(-1, 'R'); f(1, 'L'); };
  return { c, root, size, bones, rest, put, both, flush, bucket };
}

const TOOLS = { // written round the grip, handle along +z
  pickaxe(p, t) { p(cyl(0.024, 0.03, 0.98, 10), '#7a4a26', [0, 0, 0.3], [Math.PI / 2, 0, 0]); p(cyl(0.036, 0.036, 0.16, 10), t.dark, [0, 0, 0], [Math.PI / 2, 0, 0]); p(slab([[0.66, 0.42], [0.76, 0.24], [0.82, 0], [0.76, -0.24], [0.66, -0.42], [0.69, -0.2], [0.7, 0], [0.69, 0.2]], 0.07, 0.014), '#b9c2cb', [0, 0, 0], [0, 0, 0], 'metal'); p(box(0.1, 0.15, 0.13, 0.02), t.main, [0, 0, 0.74]); p(cyl(0.04, 0.04, 0.05, 10), t.trim, [0, 0, 0.82], [Math.PI / 2, 0, 0], 'metal'); },
  rpg(p, t) { p(cyl(0.075, 0.075, 1.0, 14), '#59643f', [0, 0, 0.05], [Math.PI / 2, 0, 0]); p(cyl(0.12, 0.08, 0.2, 14), '#3b432b', [0, 0, -0.52], [-Math.PI / 2, 0, 0]); for (const z of [-0.2, 0.2, 0.5]) p(cyl(0.088, 0.088, 0.05, 14), t.trim, [0, 0, z], [Math.PI / 2, 0, 0], 'metal'); p(box(0.05, 0.16, 0.07, 0.015), '#2b2f26', [0, -0.14, 0.2]); p(box(0.04, 0.1, 0.12, 0.012), '#2b2f26', [-0.06, 0.12, 0.12]); },
  missile(p, t) { p(box(0.19, 0.3, 0.07, 0.025), '#2a3038', [0, 0.03, 0]); p(box(0.15, 0.14, 0.02, 0.008), t.trim, [0, 0.08, -0.038]); p(cyl(0.012, 0.012, 0.24, 8), '#8f99a3', [0.07, 0.29, 0], [0, 0, 0], 'metal'); p(cyl(0.03, 0.03, 0.03, 12), '#ff4a3d', [0, -0.03, -0.04], [Math.PI / 2, 0, 0], 'glow'); },
  wrench(p, t) { p(box(0.065, 0.09, 0.62, 0.02), '#b9c2cb', [0, 0, 0.24], [0, 0, 0], 'metal'); p(box(0.08, 0.105, 0.26, 0.025), t.main, [0, 0, 0.03]); p(box(0.084, 0.11, 0.04, 0.01), t.trim, [0, 0, 0.17]); p(slab([[0.5, -0.06], [0.56, -0.17], [0.72, -0.17], [0.8, -0.07], [0.72, -0.06], [0.67, 0], [0.72, 0.06], [0.8, 0.07], [0.72, 0.17], [0.56, 0.17], [0.5, 0.06]], 0.085, 0.014), '#d3dae1', [0, 0, 0], [0, 0, 0], 'metal'); },
};

TOOLS.fireball = (p) => { p(ball(0.17, 1, 1, 1), '#ff7a1a', [0, 0.02, 0.2], [0, 0, 0], 'glow'); p(ball(0.11, 1, 1, 1), '#ffe07a', [0, 0.1, 0.27], [0, 0, 0], 'glow'); };

// Where an aimed tool sits (from the hips' joint, facing ahead) and where the hands go on it
const MOUNTS = { rpg: { at: [-0.34, 0.67, 0.06], right: [0, -0.15, 0.2], left: [0.1, -0.1, 0.34], turn: -0.75 }, missile: { at: [-0.5, 0.62, 0.3], right: [-0.02, -0.12, -0.02], turn: -0.12 } };

export function finish(rig, { tool = null, team = {}, idle = 0 } = {}) {
  const { c, root, size, bones: B, put, flush } = rig, t = { main: '#990000', trim: '#FFC72C', dark: '#4a0a0c', ...team };
  // the jetpack
  for (const s of [-1, 1]) { put('pack', loft([[-0.24, 0.05], [-0.2, 0.09], [0.12, 0.095], [0.22, 0.07], [0.29, 0.012]], { seg: 14 }), t.main, [s * 0.115, 0, -0.1], [0, 0, 0], 'metal', true); put('pack', cyl(0.098, 0.098, 0.05, 14), t.trim, [s * 0.115, 0.06, -0.1], [0, 0, 0], 'metal', true); put('pack', cyl(0.045, 0.085, 0.1, 12), '#454d56', [s * 0.115, -0.28, -0.1], [0, 0, 0], 'metal', true); }
  put('pack', box(0.16, 0.3, 0.1, 0.02), '#8f99a3', [0, 0, -0.07], [0, 0, 0], 'metal', true); flush();
  const flames = [-0.115, 0.115].flatMap((x) => [[0.065, MAT.flame], [0.034, MAT.core]].map(([r, mat]) => { const f = new THREE.Mesh(new THREE.ConeGeometry(r, 1, 10).rotateX(Math.PI).translate(0, -0.5, 0), mat); f.position.set(x, -0.32, -0.1); f.userData.core = r < 0.05; B.pack.add(f); return f; }));
  B.pack.visible = false;
  const grip = new THREE.Group(), mount = new THREE.Group(); grip.position.set(0, -0.05, 0.02); B.handR.add(grip); B.hips.add(mount); mount.rotation.order = 'YXZ';
  const made = {}, q = Q; // tools are built the first time they are held, then kept
  function make(name) {
    const was = detail(q), g = new THREE.Group(), extra = {}, map = (f, to) => { f((geo, col, at, rot, mat = 'matte') => put('__t', geo, col, at, rot, mat, true)); flush(undefined, () => to); };
    map((p) => TOOLS[name](p, t), g);
    if (name === 'rpg') { extra.rocket = new THREE.Group(); map((p) => p(loft([[0, 0.05], [0.1, 0.11], [0.22, 0.1], [0.4, 0.012]]), t.main, [0, 0, 0.54], [Math.PI / 2, 0, 0]), extra.rocket); extra.blast = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.1, 10).rotateX(Math.PI / 2).translate(0, 0, -1.15).rotateZ(0), MAT.flame); extra.blast.visible = false; g.add(extra.rocket, extra.blast); }
    if (name === 'missile') { extra.lamp = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), MAT.ready); extra.lamp.position.set(0.07, 0.42, 0); g.add(extra.lamp); }
    (MOUNTS[name] ? mount : grip).add(g); detail(was); return { g, ...extra };
  }
  const shade = new THREE.Mesh(new THREE.CircleGeometry(0.44, 20).rotateX(-Math.PI / 2), MAT.shade); shade.position.y = 0.03; root.add(shade);
  const inks = []; let held = null, near = true, loaded = true, phase = idle, swing = 0, kick = 0, clock = idle * 3, run = 0, air = 0, sway = 0, side = 0, big = 1, bigger = 1, act = null, acting = 0, moved = 0; // big: times its own size, on the way to bigger. act: 'stomp', 'boot' or 'sword', acting: 1 to 0 while it lasts
  const mix = (a, b, k) => a + (b - a) * k, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const T = new THREE.Vector3(), S = new THREE.Vector3(), inv = new THREE.Matrix4(), turnTo = new THREE.Quaternion();
  // Bends an arm so the hand lands on a point of the held tool
  function reach(K, at) {
    T.fromArray(at).applyMatrix4(mount.matrix).applyMatrix4(inv).sub(B[`arm${K}`].position); const a = c.upper, b = c.fore + 0.05, d = Math.min(a + b - 0.005, Math.max(Math.abs(a - b) + 0.03, T.length()));
    const bend = Math.PI - Math.acos(Math.max(-1, Math.min(1, (a * a + b * b - d * d) / (2 * a * b)))); S.set(0, -a - b * Math.cos(bend), b * Math.sin(bend)).normalize(); T.normalize();
    B[`arm${K}`].quaternion.setFromUnitVectors(S, T).premultiply(turnTo.setFromAxisAngle(T, K === 'R' ? 0.35 : -0.35)); B[`fore${K}`].rotation.x = -bend;
  }
  const api = { root, hand: grip, get phase() { return phase; }, swing() { swing = 1; }, act(kind) { act = kind; acting = 1; }, grow(n) { bigger = n; }, get moved() { return moved; }, jetpack(on) { B.pack.visible = on; if (B.cape0) B.cape0.visible = !on; },
    fire() { kick = 1; }, // the RPG going off, or the missile being called in
    load(on) { loaded = on; const m = made[held]; if (m?.rocket) m.rocket.visible = on; if (m?.lamp) m.lamp.material = on ? MAT.ready : MAT.wait; },
    muzzle(out) { return mount.localToWorld(out.set(0, 0, 0.95)); }, // where a rocket leaves the launcher
    outline(on) { if (on === near) return; near = on; for (const m of inks) m.visible = on; },
    hold(name) { if (name === held) return; if (made[held]) made[held].g.visible = false; held = name; if (!TOOLS[name]) return; (made[name] ??= make(name)).g.visible = true; kick = 0; api.load(loaded); inks.length = 0; root.traverse((m) => { if (m.material === MAT.ink) { inks.push(m); m.visible = near; } }); },
    update(dt, body, heading, busy = false, pitch = 0) {
      big += (bigger - big) * Math.min(1, dt * 5); if (Math.abs(bigger - big) < 0.01) big = bigger; root.scale.setScalar(big); moved = body.moved; const st = big > 1 ? { ...body, moved: body.moved / big } : body; if (B.cape0) B.cape0.visible = !B.pack.visible;
      root.position.set(st.x, st.y, st.z); root.rotation.y += wrap(heading - root.rotation.y) * Math.min(1, dt * 14);
      const v = dt > 0 ? st.moved / dt : 0, k = Math.min(1, dt * 10), flying = B.pack.visible && !st.grounded, M = MOUNTS[held]; clock += dt; swing = Math.max(0, swing - dt * 3); kick = Math.max(0, kick - dt * (held === 'missile' ? 1.3 : 2.6));
      if (busy && held === 'pickaxe' && swing === 0 && Math.sin(clock * 5.7) > 0.9) swing = 1;
      // walking sideways or backwards while aiming: the hips follow the feet, the chest does not
      let way = v > 0.5 && M ? wrap(Math.atan2(st.vx ?? 0, st.vz ?? 0) - root.rotation.y) : 0, back = 1; if (Math.abs(way) > 1.75) { way = wrap(way + Math.PI); back = -1; } side = mix(side, Math.max(-1.1, Math.min(1.1, way)), k);
      phase += st.moved * (v > 6 ? 1.75 : 2.3) * back; run = mix(run, Math.min(1, v / 9), k); air = mix(air, st.grounded ? 0 : 1, k); sway = mix(sway, Math.min(1, v / 11), Math.min(1, dt * 4));
      const go = Math.min(1, v / 2.5) * (1 - air), amp = (0.42 + run * 0.5) * go, s = Math.sin(phase), breath = Math.sin(clock * 2.1);
      B.hips.position.y = c.hipY + Math.abs(Math.cos(phase)) * 0.05 * go - 0.03 * go + breath * 0.004; B.hips.rotation.y = s * 0.12 * go + side; B.hips.rotation.x = flying ? (0.25 + Math.min(0.75, v * 0.022)) * (M ? 0.4 : 1) : 0;
      B.spine.rotation.set(c.lean + run * 0.26 * (1 - air) * (M ? 0.4 : 1) + breath * 0.012, -s * 0.24 * go - side, 0); B.head.rotation.set(-c.lean * 0.8 - run * 0.2 * (1 - air) - (flying ? 0.35 : 0) - breath * 0.01, s * 0.12 * go + (1 - go) * Math.sin(clock * 0.6) * 0.22, 0);
      for (const [K, g] of [['R', 1], ['L', -1]]) {
        const u = s * g; B[`leg${K}`].rotation.x = mix(-u * amp - 0.06 * go, g > 0 ? -0.75 : 0.15, air) * (flying ? 0.3 : 1); B[`shin${K}`].rotation.x = mix(Math.max(0, Math.cos(phase) * g * 0.9 + 0.25) * amp * 1.5 + 0.05, g > 0 ? 1.0 : 0.6, air) * (flying ? 0.45 : 1); B[`leg${K}`].rotation.z = -g * (1 - go) * 0.05;
        B[`arm${K}`].rotation.set(u * amp * 0.9 - 0.04, 0, -g * (c.spread + air * 0.35)); B[`fore${K}`].rotation.x = -0.22 - go * (0.35 + run * 1.0);
      }
      const A = B.armR.rotation, F = B.foreR.rotation; grip.rotation.x = 0;
      if (M) {
        B.spine.rotation.y = M.turn - B.hips.rotation.y; B.head.rotation.y = -M.turn; B.head.rotation.x -= pitch * 0.55; const jolt = Math.sin(Math.min(1, kick * 1.4) * Math.PI) * (kick > 0 ? 1 : 0), h = B.hips.rotation;
        if (held === 'rpg') B.spine.rotation.x -= jolt * 0.12; mount.rotation.set(-pitch * (held === 'rpg' ? 1 : 0.4) - h.x - (held === 'rpg' ? jolt * 0.1 : 0), -h.y, 0);
        mount.position.set(M.at[0], M.at[1] - (held === 'missile' ? 0 : B.hips.position.y - c.hipY), M.at[2]); if (held === 'rpg') mount.position.z -= jolt * 0.12; else { mount.position.y += jolt * 0.24; mount.position.z += jolt * 0.06; } mount.position.applyAxisAngle(S.set(0, 1, 0), -h.y);
        mount.updateMatrix(); B.spine.updateMatrix(); inv.copy(B.spine.matrix).invert(); reach('R', M.right); if (M.left) reach('L', M.left);
        const b = made.rpg?.blast; if (b) { b.visible = held === 'rpg' && kick > 0.55; b.scale.setScalar(0.8 + Math.random() * 0.4); }
      } else if (held) { A.x = -0.05 - go * 0.2 + s * amp * 0.3; A.y = -0.42; F.x = -0.72 - go * 0.2; }
      if (swing > 0 && !M) { const w = 1 - swing, up = w < 0.35 ? Math.sin((w / 0.35) * 1.57) : Math.max(0, 1 - (w - 0.35) / 0.2), hit = w < 0.35 ? 0 : Math.sin(Math.min(1, (w - 0.35) / 0.2) * 1.57) * Math.min(1, (1 - w) / 0.3); A.x = mix(A.x, -2.75, up) + hit * 0.05; F.x = mix(F.x, -0.7, up) + hit * 0.55; A.x = mix(A.x, -1.0 - pitch * 0.8, hit * (1 - up)); B.spine.rotation.x += -0.22 * up + 0.42 * hit; B.spine.rotation.y += 0.45 * up - 0.4 * hit; grip.rotation.x = 1.15 * hit; }
      else if (busy && held !== 'pickaxe') { const w = Math.sin(clock * 7.5); A.x = -0.85 + w * 0.25 - pitch * 0.6; F.x = -0.7 - w * 0.3; grip.rotation.x = 1.15 + w * 0.2; B.armL.rotation.set(-1.0, 0, 0.18); B.foreL.rotation.x = -0.75; B.spine.rotation.x += 0.2 + w * 0.04; B.spine.rotation.y += w * 0.08; B.head.rotation.x += 0.1; B.head.rotation.y = 0; }
      if (acting > 0 && act === 'sword') { // out to the right, then flat across to the left, the sword in line with the arm
        acting = Math.max(0, acting - dt * 1.6); const w = 1 - acting, on = Math.min(1, w / 0.22) * Math.min(1, acting / 0.25), t = Math.min(1, Math.max(0, (w - 0.24) / 0.42)), turn = mix(-1.15, 1.05, t * t * (3 - 2 * t)) * on;
        A.set(mix(A.x, -1.45, on), mix(A.y, 0, on), mix(A.z, -0.15, on)); F.x = mix(F.x, -0.12, on); grip.rotation.x = 1.4 * on; B.spine.rotation.y += turn; B.spine.rotation.x += 0.14 * on; B.head.rotation.y -= turn * 0.6; B.armL.rotation.x += 0.5 * on; B.armL.rotation.z += 0.35 * on;
      } else if (acting > 0) { // the leg goes up and comes down hard, or swings right through
        acting = Math.max(0, acting - dt * 1.6); const w = 1 - acting, up = w < 0.3 ? Math.sin((w / 0.3) * 1.57) : Math.max(0, 1 - (w - 0.3) / 0.14), L = B.legR.rotation, N = B.shinR.rotation;
        if (act === 'stomp') { L.x = mix(L.x, -1.5, up); N.x = mix(N.x, 1.5, up); B.spine.rotation.x += 0.25 * Math.sin(w * Math.PI) - 0.2 * up; B.armL.rotation.x -= up * 1.2; B.armR.rotation.x -= up * 1.2; } else { const back = w < 0.25 ? w / 0.25 : Math.max(0, 1 - (w - 0.25) / 0.1), out = w < 0.25 ? 0 : Math.sin(Math.min(1, (w - 0.25) / 0.2) * 1.57) * Math.min(1, (1 - w) / 0.35); L.x = 0.8 * back - 1.7 * out; N.x = 1.2 * back; B.spine.rotation.x += 0.2 * back - 0.3 * out; B.armL.rotation.x += 0.8 * back - 1.1 * out; }
      }
      for (let i = 0; i < c.cape; i++) B[`cape${i}`].rotation.x = (i ? 0.1 : 0.12) + sway * (i ? 0.2 : 0.75) + air * 0.18 + Math.sin(clock * (3 + sway * 7) - i * 1.1) * (0.03 + sway * 0.08);
      if (B.pack.visible) for (const f of flames) f.scale.y = (f.userData.core ? 0.55 : 1) * (0.26 + Math.random() * 0.12 + Math.max(0, st.vy) * 0.02);
      const roll = st.flung > 0 ? st.flung * 5.7 : 0; size.rotation.z = roll; size.position.y = Math.max(0, -Math.cos(roll)) * 1.75 + Math.abs(Math.sin(roll)) * 0.32; // it turns about its feet, so keep the rest of it out of the ground
      shade.visible = st.grounded;
    } };
  api.hold(tool); return api;
}
