// Royce Hall, from the 2023 lidar and photos (research/way-422876632.md): the tall auditorium behind two unlike towers and
// a gabled entrance with two storeys of open arches, gabled front wings with round apses and arcades, three-storey aisles,
// two lanterns, the rear range and the terrace on the downhill side. The front faces south (+v), to the quad.
import * as THREE from 'three';
import { KIND } from '../mesh.js';
import { circle, rectangle, spread } from '../kit.js';
import { banded, stripes } from '../kit-walls.js';
import { builderFor } from '../buildings.js';

// The 1 m cells start at the lowest, westernmost and northernmost points of the mesh: LOW, the terrace coping (u -42.45) and
// the north-east apse (v -51.70). Their edges then lie at u k.53, v k.28 and y k.87, and walls stand 2 cm inside them:
// west and north faces at u k.55 and v k.30, east and south faces at u k.51 and v k.26.
const LOW = -10.11, FLOOR = 0.85, MID = 3.53; // MID: the axis the building is symmetrical about
const COLORS = {
  buff: ['stone', '#D8C6A4'], carved: ['stone', '#BFA880'], band: ['brick', '#A3665A'], pane: ['plain', '#465668'], doors: ['plain', '#7A4526'], porch: ['brick', '#7D5B50'], terrace: ['brick', '#968577'],
  painted: ['plain', '#C99C82'], letters: ['plain', '#8C7551'], hall: ['brick', '#B58068'], gilt: ['plain', '#A8824F'], wood: ['plain', '#975630'], seat: ['plain', '#4B322C'], dark: ['plain', '#3A332E'],
};
const STEPS = [41.76, 42.27, 42.77, 43.27, 43.72, 44.1]; // the risers, in v. Rows of cells end at v 42.28 and 43.28, with a riser at each, so they top out at 0.85, 0.57 and 0.28: all walkable, and no tread is shared

// One side of the building. s runs left to right as seen from outside, t out of the wall. N, S, E, W sides take real u or v positions.
const side = (from, to, s = (x) => x) => {
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]), dx = (to[0] - from[0]) / len, dz = (to[1] - from[1]) / len;
  return { from, to, len, s, along: [dx, 0, dz], out: [-dz, 0, dx], p: (a, y, t = 0) => [from[0] + dx * a - dz * t, y, from[1] + dz * a + dx * t, a, y] };
};
const N = (v, a, b) => side([b, v], [a, v], (u) => b - u), S = (v, a, b) => side([a, v], [b, v], (u) => u - a);
const E = (u, a, b) => side([u, b], [u, a], (v) => b - v), W = (u, a, b) => side([u, a], [u, b], (v) => v - a);
const arcOf = (cu, cv, r, a0, n) => Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + (180 * i) / n) * Math.PI) / 180; return [cu + Math.cos(a) * r, cv - Math.sin(a) * r]; }); // half a circle, from angle a0 (0 = east, 90 = north)
// Outlines of open arches, in wall coordinates, from bottom left round to top left. k arches side by side share one opening.
const arches = (s0, s1, y, spring, k = 1, gap = 0, n = 8) => {
  const w = (s1 - s0 - gap * (k - 1)) / k, pts = [[s0, y], [s1, y]];
  for (let j = k - 1; j >= 0; j--) { const c = s0 + j * (w + gap) + w / 2; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI; pts.push([c + (Math.cos(a) * w) / 2, spring + (Math.sin(a) * w) / 2]); } }
  return pts;
};
const LETTERS = { J: [[3, 5, 3, 1], [3, 1, 2, 0], [2, 0, 1, 0], [1, 0, 0, 1]], O: [[0, 0, 0, 5], [0, 5, 3, 5], [3, 5, 3, 0], [3, 0, 0, 0]], S: [[3, 5, 0, 5], [0, 5, 0, 2.5], [0, 2.5, 3, 2.5], [3, 2.5, 3, 0], [3, 0, 0, 0]], I: [[1.5, 0, 1.5, 5]], A: [[0, 0, 1.5, 5], [1.5, 5, 3, 0], [0.6, 1.8, 2.4, 1.8]], H: [[0, 0, 0, 5], [3, 0, 3, 5], [0, 2.5, 3, 2.5]], R: [[0, 0, 0, 5], [0, 5, 3, 5], [3, 5, 3, 2.5], [3, 2.5, 0, 2.5], [1.2, 2.5, 3, 0]], Y: [[0, 5, 1.5, 2.5], [3, 5, 1.5, 2.5], [1.5, 2.5, 1.5, 0]], C: [[3, 5, 0, 5], [0, 5, 0, 0], [0, 0, 3, 0]], E: [[0, 0, 0, 5], [0, 5, 3, 5], [0, 2.5, 2.4, 2.5], [0, 0, 3, 0]], L: [[0, 5, 0, 0], [0, 0, 3, 0]] };

export function buildRoyce(mesh, d) {
  mesh.layers.brick.color = new THREE.Color('#BA8673'); mesh.layers.roof.color = new THREE.Color('#B07866'); mesh.layers.gravel.color = new THREE.Color('#9B9D90');
  for (const [name, [kind, hex]] of Object.entries(COLORS)) { const c = new THREE.Color(hex); mesh.layers[name] = { triangle: (...a) => mesh.triangle(...a.slice(0, 6), KIND[kind], c) }; }
  const b = builderFor(mesh, d);

  // --- small parts, all placed on a side ---
  const quad = (f, layer, s0, s1, y0, y1, t = 0) => b.quad(layer, f.p(s0, y0, t), f.p(s1, y0, t), f.p(s1, y1, t), f.p(s0, y1, t), f.out);
  const inward = (f) => f.out.map((v) => -v);
  // Shallow trim gets bevelled sides: straight ones would stand in the next row of cells, or cut the wall's own block down to the trim
  const box = (f, layer, s0, s1, y0, y1, t1, t0 = -0.05, back = false) => {
    quad(f, layer, s0, s1, y0, y1, t1); if (back) b.quad(layer, f.p(s0, y0, t0), f.p(s1, y0, t0), f.p(s1, y1, t0), f.p(s0, y1, t0), inward(f));
    const bev = t0 === -0.05 && t1 <= 0.23 ? t1 * 1.1 : 0, foot = y0 === LOW ? 0 : bev; if (bev) t0 = 0; // (nothing may reach below LOW, or the cells shift)
    for (const [s, k] of [[s0, -1], [s1, 1]]) b.quad(layer, f.p(s + k * bev, y0 - foot, t0), f.p(s, y0, t1), f.p(s, y1, t1), f.p(s + k * bev, y1 + bev, t0), f.along.map((v) => v * k));
    for (const [y, k, e] of [[y0, -1, foot], [y1, 1, bev]]) b.quad(layer, f.p(s0 - bev, y + k * e, t0), f.p(s1 + bev, y + k * e, t0), f.p(s1, y, t1), f.p(s0, y, t1), [0, k, 0]);
  };
  const triangulate = (outline, holes = []) => { const all = [outline, ...holes].flat(), V = (l) => l.map(([x, y]) => new THREE.Vector2(x, y)); return THREE.ShapeUtils.triangulateShape(V(outline), holes.map(V)).map((q) => q.map((i) => all[i])); };
  const shape = (f, layer, pts, t = 0, n = f.out, holes = []) => { for (const q of triangulate(pts, holes)) b.tri(layer, ...q.map(([s, y]) => f.p(s, y, t)), n); };
  // A wall one cell thick with open arches through it: both faces, and the sides of every opening
  // lids: heights of cell tops that cross an arch's shoulder. The solid block there is cut thin by the curve, so the wall is closed
  // inside at that height: out of sight until the blocks above are gone
  const cut = (f, layer, s0, s1, y0, y1, holes, { t = 0, thick = 0.9, reveal = 'buff', inner = layer, in0 = s0, in1 = s1, lids = [] } = {}) => {
    shape(f, layer, [[s0, y0], [s1, y0], [s1, y1], [s0, y1]], t, f.out, holes); if (thick) shape(f, inner, [[in0, y0], [in1, y0], [in1, y1], [in0, y1]], -thick, inward(f), holes);
    for (const h of holes) h.forEach((p, i) => { const q = h[(i + 1) % h.length], ds = q[0] - p[0], dy = q[1] - p[1]; b.quad(reveal, f.p(...p, t), f.p(...q, t), f.p(...q, -thick), f.p(...p, -thick), [-dy * f.along[0], ds, -dy * f.along[2]]); });
    for (const y of lids) { // solid stretches of the wall at height y
      const x = holes.flatMap((h) => h.flatMap((p, i) => { const q = h[(i + 1) % h.length]; return p[1] > y !== q[1] > y ? [p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1])] : []; })).sort((p, q) => p - q), e = [s0, ...x, s1];
      for (let i = 0; i < e.length; i += 2) b.quad(layer, f.p(e[i], y, 0), f.p(e[i + 1], y, 0), f.p(e[i + 1], y, -thick), f.p(e[i], y, -thick), [0, 1, 0]);
    }
  };
  // Arch stones: n of them, layers taken in turn
  const arch = (f, s, y, r0, r1, n, layers, t = 0.05) => {
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI, e = ((i + 1) / n) * Math.PI, q = (r, g) => f.p(s - Math.cos(g) * r, y + Math.sin(g) * r, t); if (r0) b.quad(layers[i % layers.length], q(r0, a), q(r1, a), q(r1, e), q(r0, e), f.out); else b.tri(layers[i % layers.length], q(0, 0), q(r1, a), q(r1, e), f.out); }
  };
  const column = (f, layer, s, y0, y1, r, t, sides = 8, cap = 'buff') => {
    const [x, , z] = f.p(s, 0, t), h = Math.min(0.5, r * 1.8); b.cylinder(layer, x, z, r, y0, y1 - h, { sides, cap: false });
    box(f, cap, s - r * 1.3, s + r * 1.3, y1 - h, y1, t + r * 1.3, t - r * 1.3, true); box(f, cap, s - r * 1.25, s + r * 1.25, y0, y0 + h * 0.5, t + r * 1.25, t - r * 1.25, true);
  };
  // A column standing against a wall: only the part in front of it, in sides that all face more outwards than sideways.
  // A hidden back, or a side facing along the wall, would shrink the solid block drawn inside the wall to a sliver
  const cap = (f, layer, s0, s1, y0, y1, t, g, foot = false) => { // a block of trim with sloping sides, g deep; foot: it stands on the floor
    const e = g * 1.05, T = t + g, lo = foot ? y0 : y0 - e; quad(f, layer, s0, s1, y0, y1, T);
    for (const [x, k] of [[s0, -1], [s1, 1]]) b.quad(layer, f.p(x + k * e, lo, t), f.p(x, y0, T), f.p(x, y1, T), f.p(x + k * e, y1 + e, t), f.out.map((v, j) => v + f.along[j] * k * 0.9));
    for (const [y, z, k] of foot ? [[y1, y1 + e, 1]] : [[y1, y1 + e, 1], [y0, lo, -1]]) b.quad(layer, f.p(s0 - e, z, t), f.p(s1 + e, z, t), f.p(s1, y, T), f.p(s0, y, T), [f.out[0], k * 0.9, f.out[2]]);
  };
  const half = (f, layer, s, y0, y1, r, t = 0, caps = 'buff', base = caps) => {
    const h = Math.min(0.5, r * 1.8), pts = [[-1.05, 0], [-0.65, 0.36], [-0.26, 0.7], [0.26, 0.7], [0.65, 0.36], [1.05, 0]].map(([x, z]) => [s + x * r, t + z * r]);
    for (let i = 0; i < 5; i++) { const [[a, c], [e, g]] = [pts[i], pts[i + 1]], l = Math.hypot(e - a, g - c); b.quad(layer, f.p(a, y0, c), f.p(e, y0, g), f.p(e, y1, g), f.p(a, y1, c), f.out.map((o, k) => (o * (e - a) - f.along[k] * (g - c)) / l)); }
    if (caps) cap(f, caps, s - r * 0.35, s + r * 0.35, y1 - h, y1, t, r * 0.95); if (base) cap(f, base, s - r * 0.7, s + r * 0.7, y0, y0 + h * 0.5, t, r * 0.95, true);
  };
  // A row of small corbel arches under a moulding whose underside is at y
  const corbels = (f, s0, s1, y, { step = 0.62, h = 0.22, t = 0.1, layer = 'buff', cap = true } = {}) => {
    const n = Math.max(1, Math.round((s1 - s0) / step)), w = (s1 - s0) / n, r = w / 2 - 0.05;
    for (let i = 0; i < n; i++) { const s = s0 + w * (i + 0.5); for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI, e = ((k + 1) / 4) * Math.PI, P = (g) => [s - Math.cos(g) * r, y - r - 0.04 + Math.sin(g) * r]; b.quad(layer, f.p(...P(a), t), f.p(...P(e), t), f.p(P(e)[0], y, t), f.p(P(a)[0], y, t), f.out); } }
    for (let i = 0; i <= n; i++) { const s = Math.min(s1 - 0.05, Math.max(s0 + 0.05, s0 + w * i)); quad(f, layer, s - 0.05, s + 0.05, y - r - 0.28, y, t); }
    if (cap) box(f, 'buff', s0, s1, y, y + h, t + 0.05);
  };
  const diamond = (f, layer, s, y, w, h, t) => shape(f, layer, [[s - w, y], [s, y - h], [s + w, y], [s, y + h]], t);
  // The patterned stone band that runs round the front: mouldings, a row of lozenges, a row of dentils
  const pattern = (f, s0, s1, y0, y1, t = 0.04, step = 0.55) => {
    quad(f, 'buff', s0, s1, y0, y1, t); for (const y of [y0 + 0.02, y1 - 0.14]) quad(f, 'carved', s0, s1, y, y + 0.12, t + 0.03);
    const n = Math.max(1, Math.round((s1 - s0) / step)); for (const s of spread(n, s0, s1)) { diamond(f, 'carved', s, y0 + (y1 - y0) * 0.36, 0.2, 0.15, t + 0.02); quad(f, 'band', s - 0.13, s + 0.13, y0 + (y1 - y0) * 0.68, y0 + (y1 - y0) * 0.78, t + 0.02); }
  };
  const chequer = (f, s0, s1, y0, y1, n, m, t = 0.05, layer = 'buff') => { const w = (s1 - s0) / n, h = (y1 - y0) / m; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if ((i + j) % 2) quad(f, layer, s0 + i * w, s0 + (i + 1) * w, y0 + j * h, y0 + (j + 1) * h, t); };
  // Along a gable: a stone moulding under the tiles, and small arches on corbels stepping up below it. g: { s, half, y (eaves), top }
  const rake = (f, g, { n = 0, inset = 1, r = 0.3, drop = 0.4, h = 0.4, t = 0.15 } = {}) => {
    const k = (g.top - g.y) / g.half;
    for (const m of [-1, 1]) {
      const A = [g.s + m * g.half, g.y - 0.04], B = [g.s, g.top - 0.04];
      b.quad('buff', f.p(A[0], A[1] - h, t), f.p(B[0], B[1] - h, t), f.p(...B, t), f.p(...A, t), f.out); b.quad('buff', f.p(A[0], A[1] - h - t * 1.2, 0), f.p(B[0], B[1] - h - t * 1.2, 0), f.p(B[0], B[1] - h, t), f.p(A[0], A[1] - h, t), [0, -1, 0]);
    }
    const w = ((g.half - inset) * 2) / (n || 1);
    for (let i = 0; i < n; i++) { const s = g.s - g.half + inset + w * (i + 0.5), y = g.top - k * (Math.abs(s - g.s) + w / 2) - h - drop + 0.2 - r; arch(f, s, y, r, Math.min(w / 2, r + 0.14), 5, ['buff'], 0.08); box(f, 'buff', s - w / 2 - 0.07, s - w / 2 + 0.07, y - 0.4, y + 0.05, 0.06); if (i === n - 1) box(f, 'buff', s + w / 2 - 0.07, s + w / 2 + 0.07, y - 0.4, y + 0.05, 0.06); }
  };
  const gable = (f, g, layer = 'brick') => b.tri(layer, f.p(g.s - g.half, g.y), f.p(g.s + g.half, g.y), f.p(g.s, g.top), f.out);
  // A sloping or level sheet over a plan outline; height(u, v). ridge: which way the ridge runs, for the lie of the tiles
  const sheet = (layer, pts, height, ridge = 'x') => { for (const q of THREE.ShapeUtils.triangulateShape(pts.map(([x, z]) => new THREE.Vector2(x, z)), [])) b.tri(layer, ...q.map((i) => { const [x, z] = pts[i]; return ridge === 'x' ? [x, height(x, z), z, x, z * 1.07] : [x, height(x, z), z, z, x * 1.07]; }), [0, 1, 0]); };
  const walls = (f, zones, o = []) => banded(b, zones, f.from, f.to, o.map((q) => ({ barWidth: 0.035, ...q, fill: q.fill === undefined ? 'pane' : q.fill, at: f.s(q.at) })));
  const lines = (f, ys, o = [], layer = 'buff', h = 0.2) => stripes(b, layer, f.from, f.to, ys, h, o.map((q) => ({ ...q, at: f.s(q.at) })));
  const strip = (f, layer, s0, s1, ys, h, t = 0.03) => { for (const y of ys) quad(f, layer, s0, s1, y, y + h, t); };
  // A parapet half a metre thick round a flat roof
  const parapet = (f, y0, y1, layer = 'buff', cap = 'buff', th = 0.55) => { box(f, layer, 0, f.len, y0, y1 - 0.12, 0, -th, true); box(f, cap, 0, f.len, y1 - 0.12, y1, 0, -th, true); };
  const post = (f, s, y0, y1, w = 0.4, t = 0.1) => { box(f, 'buff', s - w, s + w, y0, y1, t, t - w * 2, true); const [x, , z] = f.p(s, 0, t - w); b.pyramid('buff', rectangle(x - w - 0.06, x + w + 0.06, z - w - 0.06, z + w + 0.06), y1, [x, y1 + 0.55, z]); };
  const levels = (a, e, step) => { const l = []; for (let y = a; y < e; y += step) l.push(y); return l; };

  // --- openings: at = real u or v ---
  const sq = (at, y, w, h, more = {}) => ({ at, y, w, h, depth: 0.4, reveal: 'buff', bars: { across: 2, up: 2 }, ...more }), rd = (at, y, w, h, more = {}) => sq(at, y, w, h, { arch: 'round', bars: { across: 2, up: 3 }, ...more });
  const heads = (f, o, wide = 0.25, layers = ['band'], n = 7) => { for (const q of o) if (q.arch) arch(f, f.s(q.at), q.y + q.h - q.w / 2, q.w / 2, q.w / 2 + wide, n, layers); };
  const twin = (at, k, fn) => [fn(at - k), fn(at + k)];

  // --- a round apse or turret: n flat sides over half a circle ---
  const round = (cu, cv, r, a0, n, fn) => { const p = arcOf(cu, cv, r, a0, n); for (let i = 0; i < n; i++) fn(side(p[i], p[i + 1]), i); };
  const halfCone = (cu, cv, r, a0, n, y, top) => { const p = arcOf(cu, cv, r, a0, n); for (let i = 0; i < n; i++) { const [q, e] = [p[i], p[i + 1]], l = Math.hypot(q[0] - e[0], q[1] - e[1]); b.tri('roof', [q[0], y, q[1], 0, 0], [e[0], y, e[1], l, 0], [cu, top, cv, l / 2, r], [(q[0] + e[0]) / 2 - cu, 2, (q[1] + e[1]) / 2 - cv]); } };

  // --- towers: alike in outline, but three openings a face on the west one and two on the east one ---
  const PASS = [35.3, 38.26]; // the walk through the tower bases, in v
  const tower = (u0, n, pairAt) => {
    const u1 = u0 + 7.96, v0 = 33.3, v1 = 41.26, three = n === 3;
    for (const [k, f] of [['S', S(v1, u0, u1)], ['N', N(v0, u0, u1)], ['E', E(u1, v0, v1)], ['W', W(u0, v0, v1)]]) {
      const low = k === 'N' ? 13.3 : LOW, pass = k === 'E' || k === 'W', l0 = k === 'N' ? 20.9 : k === 'S' ? 1 : 6;
      // base, with a pair of open arches in front and one wide arch at each side for the walk
      if (k !== 'N') {
        const s = f.s(pairAt), hole = pass ? arches(Math.min(...PASS.map(f.s)), Math.max(...PASS.map(f.s)), 0.87, 3.4) : arches(s - 1.4, s + 1.4, 1.45, 4.17, 2, 0.3), ends = k === 'S' ? [0.9, 7.1] : k === 'E' ? [0.9, 6.96] : [1, 7.1];
        walls(f, [[LOW, FLOOR, 'buff']]); cut(f, 'brick', 0, f.len, FLOOR, 5.95, [hole], { in0: ends[0], in1: ends[1], inner: 'buff', lids: pass ? [3.87] : [] });
        if (pass) { arch(f, f.s(36.8), 3.4, 1.5, 1.85, 11, ['buff', 'carved']); strip(f, 'buff', 0.95, f.s(k === 'W' ? 35.3 : 38.26) - 0.03, levels(1.2, 5.5, 0.9), 0.45); strip(f, 'buff', f.s(k === 'W' ? 38.26 : 35.3) + 0.03, f.len, levels(1.2, 5.5, 0.9), 0.45); } else {
          shape(f, 'buff', [[s - 2.1, FLOOR], [s + 2.1, FLOOR], [s + 2.1, 5.95], [s - 2.1, 5.95]], 0.03, f.out, [hole]); for (const m of [-0.775, 0.775]) arch(f, s + m, 4.17, 0.625, 0.76, 7, ['carved'], 0.05); corbels(f, s - 1.9, s + 1.9, 5.75, { step: 0.42, cap: false, t: 0.08 });
          column(f, 'buff', s, 1.45, 4.2, 0.13, -0.3); strip(f, 'buff', 0, s - 2.1, levels(1.3, 5.5, 1.05), 0.38); strip(f, 'buff', s + 2.1, f.len, levels(1.3, 5.5, 1.05), 0.38);
        }
      }
      const slits = k === 'N' ? [] : (three ? [[1.95, 11], [1.95, 14], [6, 19], [6, 23]] : [[2.1, 11.2], [2.1, 14], ...(k === 'S' ? [] : [[5.9, 19], [5.9, 23]])]).map(([s, y]) => ({ at: s, y, w: 0.5, h: 1.6, arch: 'round', depth: 0.4, reveal: 'buff', fill: 'pane', frame: 0.14, frameLayer: 'buff' }));
      banded(b, [[Math.max(low, k === 'N' ? low : 5.95), 16.7, 'brick'], [16.7, 26.2, 'brick']], f.from, f.to, slits);
      // belfry, open right through
      const at = three ? [2.05, 4, 5.95] : [2.5, 5.5], w = 0.95;
      cut(f, 'brick', 0, f.len, 26.2, 33.1, at.map((s) => arches(s - w / 2, s + w / 2, 27.2, 29.95, 1, 0, 6)), { in0: 0.9, in1: 7.1, inner: 'dark' });
      for (const s of at) { // striped stone jambs, and the stone field round the arch head
        const e = three ? 0.96 : 1.3; for (const m of [-1, 1]) { const a = m < 0 ? s - e : s + w / 2, z = m < 0 ? s - w / 2 : s + e; quad(f, 'buff', a, z, 26.5, 30.0, 0.03); strip(f, 'band', a, z, levels(27.5, 29.9, 0.75), 0.28, 0.045); }
        const outer = [[s - e, 29.95], ...arches(s - w / 2, s + w / 2, 29.95, 29.95, 1, 0, 6).slice(2).reverse(), [s + e, 29.95], [s + e, 31.4], [s - e, 31.4]]; shape(f, 'buff', outer, 0.03); arch(f, s, 29.95, w / 2, w / 2 + 0.2, 7, ['band', 'buff'], 0.05);
        corbels(f, s - e, s + e, 31.85, { step: 0.6, cap: false, t: 0.12 }); for (const m of [-1, 1]) { const c = s + m * e; box(f, 'buff', c - 0.1, c + 0.1, 26.3, 31.5, 0.13); }
        quad(f, 'band', s - w / 2, s + w / 2, 26.65, 27.1, 0.05);
      }
      quad(f, 'buff', 1, 7, 26.2, 26.6, 0.035); quad(f, 'buff', 1, 7, 31.8, 32.05, 0.14); box(f, 'carved', 0, f.len, 32.45, 32.7, 0.08); box(f, 'buff', 0, f.len, 32.7, 33.12, 0.17);
      // corner bands, string courses on corbel arches, and the strips that divide each face
      for (const y of levels(l0, 32, 2.45)) for (const [a, e] of [[0, 0.95], [7.05, f.len]]) quad(f, 'buff', a, e, y + 1.5, y + 1.86, 0.03);
      const posts = three ? [1, 3, 5, 7] : [1.1, 6.9];
      for (const y of k === 'N' ? [25.8] : [16.6, 21.7, 25.8]) { box(f, 'buff', 0.95, 7.05, y, y + 0.22, 0.14); for (let i = 0; i + 1 < posts.length; i++) corbels(f, posts[i] + 0.12, posts[i + 1] - 0.12, y, { cap: false }); }
      for (const s of posts) for (const [a, e] of k === 'N' ? [[21, 25.8]] : [[6.8, 16.6], [16.82, 21.7], [21.92, 25.8]]) box(f, 'buff', s - 0.1, s + 0.1, a, e, 0.12);
      if (!three) for (const [i, y] of levels(k === 'N' ? 21 : 6.9, 25.4, 0.82).entries()) quad(f, 'buff', i % 2 ? 3.75 : 3.6, i % 2 ? 4.25 : 4.4, y, y + 0.82, 0.05);
      if (k === 'N') continue;
      box(f, 'buff', 0, f.len, 6.35, 6.65, 0.15); quad(f, 'buff', 0.95, 7.05, 5.95, 6.35, 0.03); pattern(f, 0.95, 7.05, 8.6, 9.7); quad(f, 'buff', 0.95, 7.05, 6.65, 7, 0.035);
      for (const [i, s] of (three ? [2, 4, 6] : [1.85, 2.95, 5.05, 6.15]).entries()) if (i % 2) for (let r = 0; r < 3; r++) for (const e of [-0.45, 0, 0.45]) b.tri('buff', f.p(s + e - 0.2, 7.15 + r * 0.45, 0.04), f.p(s + e + 0.2, 7.15 + r * 0.45, 0.04), f.p(s + e, 7.45 + r * 0.45, 0.04), f.out); else { diamond(f, 'buff', s, 7.8, 0.62, 0.62, 0.04); diamond(f, 'band', s, 7.8, 0.36, 0.36, 0.05); }
      for (const q of slits.slice(0, 2)) { strip(f, 'buff', q.at - 0.75, q.at - 0.42, levels(q.y, q.y + 1.5, 0.55), 0.3, 0.04); strip(f, 'buff', q.at + 0.42, q.at + 0.75, levels(q.y, q.y + 1.5, 0.55), 0.3, 0.04); } if (three) chequer(f, 1.2, 2.7, 12.75, 13.75, 5, 4);
    }
    b.flat('gravel', rectangle(u0 + 0.8, u1 - 0.8, v0 + 0.8, v1 - 0.8), 26.85); b.flat('dark', rectangle(u0 + 0.8, u1 - 0.8, v0 + 0.8, v1 - 0.8), 32.2, -1);
    b.flat('painted', rectangle(u0 + 0.8, u1 - 0.8, 34.26, v1 - 0.8), 5.95, -1);
    const back = S(34.26, u0, u1); walls(back, [[FLOOR, 5.95, 'buff']]); lines(back, levels(1.3, 5.6, 0.85), [], 'band', 0.17); // inner side of the walk
    const eave = rectangle(u0 - 0.5, u1 + 0.5, v0 - 0.5, v1 + 0.5); b.flat('buff', eave, 33.08, -1); b.prism('roof', eave, 33.08, 33.24, { cap: false }); b.pyramid('roof', eave, 33.24, [u0 + 4, 34.75, v0 + 4]);
  };
  tower(-12.45, 3, -8.65); tower(11.55, 2, 15.75);

  // --- entrance: three open arches over three open arches, under a gable ---
  {
    const U0 = -4.49, U1 = 11.55, f = S(41.1, U0, U1), c = 8, at = [c - 5, c, c + 5], g = { s: c, half: 8, y: 19.7, top: 22.6 }, H = [14.8, 17.1, 14.8];
    // the openings are 2 cm off centre, so both edges of a pier stay in its own row of cells
    walls(f, [[LOW, FLOOR, 'buff']]); cut(f, 'buff', 0, 16, FLOOR, 10.8, at.map((s) => arches(s - 1.995, s + 2.035, 0.87, 6.2, 1, 0, 14)), { thick: 0.8, lids: [6.87, 7.87] });
    cut(f, 'brick', 0, 16, 10.8, 19.7, at.map((s, i) => arches(s - 1.995, s + 2.035, 10.82, H[i], 1, 0, 14)), { thick: 0.8, lids: [15.87, 17.87, 18.87] }); gable(f, g); rake(f, g, { n: 23, inset: 0.7, r: 0.22, h: 0.42 });
    at.forEach((s, i) => {
      arch(f, s + 0.02, 6.2, 2.015, 2.15, 14, ['buff'], 0.12); arch(f, s + 0.02, 6.2, 2.15, 2.42, 15, ['carved', 'buff'], 0.08); arch(f, s + 0.02, H[i], 2.015, 2.15, 14, ['buff'], 0.12); arch(f, s + 0.02, H[i], 2.15, 2.45, 13, ['band', 'carved', 'buff'], 0.08);
      box(f, 'carved', s - 0.2, s + 0.2, 8.2, 8.7, 0.1);
      for (const m of [-1, 1]) { const x = s + m * 2.25 + (m > 0 ? 0.03 : 0), z = x + m * 0.05; half(f, 'buff', x, FLOOR, 6.2, 0.23, 0, null); half(f, 'buff', z, 10.82, H[i] + 0.05, 0.22, 0, 'carved', null); }
    });
    for (const [a, e] of [[0.62, 0.8], [5.24, 5.8], [10.24, 10.8], [15.24, 15.4]]) { cap(f, 'carved', a, e, 5.8, 6.15, 0, 0.2); cap(f, 'carved', a, e, FLOOR, 1.05, 0, 0.2, true); cap(f, 'carved', a, e, 10.82, 11.02, 0, 0.2, true); } // one capital and one foot to a pier
    for (const s of [c - 2.5, c + 2.5]) { box(f, 'buff', s - 0.42, s + 0.42, 8.7, 10.3, 0.05); box(f, 'buff', s - 0.1, s + 0.1, 17.2, 20.2, 0.12); box(f, 'carved', s - 0.2, s + 0.2, 20, 20.35, 0.16); }
    for (const s of [0.55, 15.45]) { box(f, 'buff', s - 0.42, s + 0.42, 8.7, 10.3, 0.05); strip(f, 'buff', s - 0.55, s + 0.55, levels(11.2, 19, 1.1), 0.5); }
    corbels(f, 0, 16, 10.32, { step: 0.55, h: 0.18, t: 0.08 }); box(f, 'carved', 0, 16, 10.5, 10.82, 0.18);
    { const text = 'JOSIAH ROYCE HALL', w = 0.23, y = 9.25, k = 0.42 / 5; [...text].forEach((ch, i) => { for (const [x0, y0, x1, y1] of LETTERS[ch] ?? []) { const s = c - (text.length * w) / 2 + i * w, a = [s + x0 * 0.048, y + y0 * k], e = [s + x1 * 0.048, y + y1 * k], l = Math.hypot(e[0] - a[0], e[1] - a[1]), nx = (-(e[1] - a[1]) / l) * 0.024, ny = ((e[0] - a[0]) / l) * 0.024; b.quad('letters', f.p(a[0] - nx, a[1] - ny, 0.02), f.p(e[0] - nx, e[1] - ny, 0.02), f.p(e[0] + nx, e[1] + ny, 0.02), f.p(a[0] + nx, a[1] + ny, 0.02), f.out); } }); }
    // inside the porch: three doors under stone hoods below, three great windows above
    const q = S(35.26, U0, U1), low = at.flatMap((s) => [-0.8, 0, 0.8].map((e) => rd(U0 + s + e, 6.25, 0.62, 1.65))), high = at.map((s) => rd(U0 + s, 11.6, 2.3, 4.5, { bars: { across: 4, up: 5 }, depth: 0.5 }));
    walls(q, [[FLOOR, 9.4, 'brick'], [9.4, 19.2, 'brick']], [...low, ...high]); lines(q, levels(1.5, 6, 0.95), [], 'buff', 0.42); lines(q, [5.95, 8.2], [], 'carved', 0.2); lines(q, levels(10.6, 16, 1.2), high, 'buff', 0.4); heads(q, low, 0.1, ['buff'], 5); heads(q, high, 0.35, ['band', 'buff'], 11);
    for (const s of at) {
      for (const m of [-1, 1]) { box(q, 'buff', s + m * 1.2 - 0.3, s + m * 1.2 + 0.3, FLOOR, 4.9, 0.5); half(q, 'carved', s + m * 1.25, FLOOR, 3.5, 0.13, 0.5); }
      box(q, 'buff', s - 0.95, s + 0.95, 3.4, 4.9, 0.4); quad(q, 'doors', s - 0.9, s + 0.9, FLOOR, 3.4, 0.1); quad(q, 'dark', s - 0.045, s + 0.015, FLOOR, 3.4, 0.12); for (const e of [-0.45, 0.45]) for (const y of levels(1.1, 3.2, 0.55)) quad(q, 'dark', s + e - 0.3, s + e + 0.3, y, y + 0.05, 0.12);
      for (const [r0, r1, l] of [[0, 0.78, 'carved'], [0.78, 1, 'buff']]) arch(q, s, 3.6, r0, r1, 9, [l], l === 'buff' ? 0.46 : 0.42); shape(q, 'buff', [[s - 1.6, 4.9], [s + 1.6, 4.9], [s, 5.85]], 0.55);
      for (const m of [-1, 1]) b.quad('buff', q.p(s + m * 1.6, 4.9, 0), q.p(s + m * 1.6, 4.9, 0.55), q.p(s, 5.85, 0.55), q.p(s, 5.85, 0), [m * 0.5, 1, 0]); b.quad('buff', q.p(s - 1.6, 4.9, 0), q.p(s + 1.6, 4.9, 0), q.p(s + 1.6, 4.9, 0.55), q.p(s - 1.6, 4.9, 0.55), [0, -1, 0]);
      for (const e of s === c ? [-1.3, 0, 1.3] : [0]) { shape(q, 'buff', circle(s + e, 17.75, 0.5, 10), 0.04); shape(q, 'band', circle(s + e, 17.75, 0.3, 8), 0.06); }
      for (const y of [8.9, 19.2]) { const u = U0 + s, r = [[u - 2.4, 35.35], [u + 2.4, 35.35], [u + 2.4, 40.25], [u - 2.4, 40.25]]; for (const [i, k] of [[0, 2], [1, 3]]) { const [p, e] = [r[i], r[k]], l = Math.hypot(e[0] - p[0], e[1] - p[1]), n = [(-(e[1] - p[1]) / l) * 0.13, ((e[0] - p[0]) / l) * 0.13]; b.flat('buff', [[p[0] - n[0], p[1] - n[1]], [e[0] - n[0], e[1] - n[1]], [e[0] + n[0], e[1] + n[1]], [p[0] + n[0], p[1] + n[1]]], y - 0.03, -1); } b.flat('carved', circle(u, 37.8, 0.7, 8, Math.PI / 8), y - 0.05, -1); }
    }
    const room = rectangle(U0, U1, 35.26, 40.3); b.flat('painted', room, 8.9, -1); b.flat('painted', room, 19.2, -1); b.flat('porch', room, 9.85);
    for (const u of [MID - 5, MID, MID + 5]) b.flat('carved', circle(u, 37.8, 0.9, 12), FLOOR + 0.015);
    // roof, back gable, floor of the whole walk, and the six stone steps between low cheek blocks
    sheet('roof', [[U0, 41.5], [MID, 41.5], [MID, 33.3], [U0, 33.3]], (u) => 22.62 - (2.9 / 8) * Math.abs(u - MID), 'z'); sheet('roof', [[MID, 41.5], [U1, 41.5], [U1, 33.3], [MID, 33.3]], (u) => 22.62 - (2.9 / 8) * Math.abs(u - MID), 'z'); gable(N(33.3, U0, U1), g);
    b.quad('buff', f.p(8, 22.62, 0.4), f.p(16, 19.72, 0.4), f.p(16, 19.6, 0.4), f.p(8, 22.5, 0.4), f.out); b.quad('buff', f.p(8, 22.62, 0.4), f.p(0, 19.72, 0.4), f.p(0, 19.6, 0.4), f.p(8, 22.5, 0.4), f.out);
    b.flat('porch', [[-34.45, 34.26], [41.51, 34.26], [41.51, 39.26], [19.51, 39.26], [19.51, 41.26], [11.55, 41.26], [11.55, 41.1], [-4.49, 41.1], [-4.49, 41.26], [-12.45, 41.26], [-12.45, 39.26], [-34.45, 39.26]], FLOOR);
    const L = U0 - 0.97, M = U1 + 0.97; // the steps end on their own side of the cell lines at u -5.47 and 12.53, the cheek blocks on theirs
    b.flat('buff', rectangle(L, M, 41.06, STEPS[0]), FLOOR);
    STEPS.forEach((v, i) => { // a riser, and the tread in front of it
      const y = (FLOOR * (6 - i)) / 6, z = i === 5 ? LOW : y - FLOOR / 6; quad(S(v, L, M), 'buff', 0, M - L, z, y); if (i < 5) b.flat('buff', rectangle(L, M, v, STEPS[i + 1]), z);
    });
    for (const u of [L - 1, M + 0.02]) b.box('buff', u + 0.01, u + 0.98, LOW, 1.25, 41.3, 44.26);
  }

  // --- everything that is the same on both sides of the axis; u is given for the west half ---
  const SLOPE = 2.1 / 5.5, REAR = 2.2 / 5.5;
  for (const m of [-1, 1]) {
    const west = m < 0, X = (u) => (west ? u : 2 * MID - u), flip = (fn) => (v, a, e) => (west ? fn(v, a, e) : fn(v, X(e), X(a)));
    const So = flip(S), No = flip(N), Out = (u, a, e) => (west ? W(u, a, e) : E(X(u), a, e)), In = (u, a, e) => (west ? E(u, a, e) : W(X(u), a, e)), rect = (a, e, c, g) => rectangle(Math.min(X(a), X(e)), Math.max(X(a), X(e)), c, g);
    const slab = (layer, a, e, y0, y1, c, g, more) => b.box(layer, Math.min(X(a), X(e)), Math.max(X(a), X(e)), y0, y1, c, g, more), a0 = west ? 90 : -90;

    // auditorium: buttresses with stone caps, a round stone grille in every bay, a pierced parapet
    { const f = Out(-12.45, -21.7, 33.3), piers = [-16.22, -10.22, -5.22, 0.78, 5.78, 11.78, 17.78, 22.78]; walls(f, [[13.3, 20.87, 'brick']]);
      for (const v of piers) { const s = f.s(v); box(f, 'brick', s - 0.45, s + 0.45, 13.5, 20.9, 0.4); for (const y of [15.6, 17.5, 19.4]) box(f, 'buff', s - 0.46, s + 0.46, y, y + 0.28, 0.42); post(f, s, 20.9, 21.6, 0.42, 0.45); }
      for (let i = 0; i + 1 < piers.length; i++) { const s = f.s((piers[i] + piers[i + 1]) / 2); shape(f, 'buff', circle(s, 18, 1.12, 16), 0.07); shape(f, 'carved', circle(s, 18, 0.86, 14), 0.09); for (const [x, y] of [[0, 0], [0.32, 0], [-0.32, 0], [0.16, 0.29], [-0.16, 0.29], [0.16, -0.29], [-0.16, -0.29], [0.6, 0], [-0.6, 0], [0.45, 0.45], [-0.45, 0.45], [0.45, -0.45], [-0.45, -0.45], [0, 0.6], [0, -0.6]]) diamond(f, 'dark', s + x, 18 + y, 0.1, 0.12, 0.11); }
const q = Out(-12.45, -17.7, 33.3); parapet(q, 20.87, 21.5); box(f, 'carved', 0, f.len, 20.45, 20.62, 0.1); for (const s of spread(Math.round(q.len / 0.75), 0, q.len)) arch(q, s, 20.98, 0, 0.24, 4, ['dark'], 0.02); }

    // front wings: brick over the arcade, tall windows in blind arches, gabled ends behind the round apses
    { const f = So(34.26, -34.45, -12.45), tall = [-15.4, -21, -26.6, -32.1].map((u) => rd(X(u), 9.72, 1.65, 3.7, { depth: 0.5, bars: { across: 3, up: 5 } })), small = [-15.4, -21, -26.6, -32.1].flatMap((u) => twin(X(u), 0.68, (at) => sq(at, 6.95, 0.9, 0.9, { bars: { across: 2 } })));
      walls(f, [[4.9, 9.65, 'brick'], [9.65, 17.1, 'brick']], [...tall, ...small]); pattern(f, 0, f.len, 8.6, 9.6); box(f, 'buff', 0, f.len, 9.55, 9.72, 0.1); lines(f, [6.72], [], 'buff', 0.16);
      for (const o of tall) { const s = f.s(o.at); arch(f, s, 12.6, 0.83, 1.1, 9, ['buff', 'band'], 0.04); arch(f, s, 12.85, 1.45, 1.63, 13, ['band'], 0.05); for (const e of [-1.54, 1.54]) quad(f, 'band', s + e - 0.09, s + e + 0.09, 9.72, 12.85, 0.05); }
      box(f, 'buff', 0, f.len, 16.72, 17.1, 0.22); lines(f, [16.45], [], 'carved', 0.14);
      const n = No(23.3, -34.45, -12.45), o = [-32.2, -27.5].flatMap((u) => [rd(X(u), 9.72, 1.5, 3.4), ...twin(X(u), 0.8, (at) => sq(at, 6, 1, 1.8))]); walls(No(23.3, -34.45, -24.45), [[LOW, 9.6, 'brick'], [9.6, 17.1, 'brick']], o); heads(No(23.3, -34.45, -24.45), o, 0.25); walls(No(23.3, -24.45, -12.45), [[13.3, 17.1, 'brick']]); box(n, 'buff', 0, n.len, 16.75, 17.1, 0.2); lines(No(23.3, -34.45, -24.45), [8.7, 5.2], [], 'buff', 0.3);
      sheet('roof', [[X(-33.9), 34.7], [X(-12.45), 34.7], [X(-12.45), 28.8], [X(-33.9), 28.8]], (u, v) => 19.2 - SLOPE * Math.abs(v - 28.8)); sheet('roof', [[X(-33.9), 22.9], [X(-12.45), 22.9], [X(-12.45), 28.8], [X(-33.9), 28.8]], (u, v) => 19.2 - SLOPE * Math.abs(v - 28.8));
      const e = Out(-34.45, 23.3, 34.26), c = 5.5, top = (y) => [[0, 17.1], [11, 17.1], [11, 17.5], [c, 19.7], [0, 17.5]].map(([s, h]) => [s, h + y]); walls(e, [[LOW, 5.9, 'buff'], [5.9, 17.1, 'brick']]); shape(e, 'brick', top(0)); shape(e, 'brick', top(0), -0.6, inward(e)); rake(e, { s: c, half: 5.5, y: 17.5, top: 19.72 }, { h: 0.35, t: 0.1 });
      for (const k of [-1, 1]) b.quad('buff', e.p(c + k * 5.6, 17.46, 0.1), e.p(c, 19.74, 0.1), e.p(c, 19.74, -0.65), e.p(c + k * 5.6, 17.46, -0.65), [0, 1, k * 0.3]);
      { const s = e.s(33.79); box(e, 'brick', s - 0.49, s + 0.49, LOW, 18.6, 0.5, -0.6, true); for (const y of [5.9, 9.2, 17.2]) box(e, 'buff', s - 0.5, s + 0.5, y, y + 0.35, 0.53); post(e, s, 18.6, 19.5, 0.5, 0.52); }
      // the apse: a banded stone drum, then brick between tall stone half-columns
      round(X(-34.45), 28.8, 4.6, a0, 8, (q, i) => { const l = q.len, o = i % 2 ? [{ at: l / 2, y: 1.7, w: 1.1, h: 1.9, depth: 0.4, reveal: 'buff', fill: 'pane', bars: { across: 2, up: 3 } }] : []; walls(q, [[LOW, 6.2, 'buff']], o); for (const y of [1.2, 1.95, 2.7, 3.45, 5.3]) lines(q, [y], o, 'band', 0.16); if (i % 2) arch(q, l / 2, 3.65, 0.78, 1.05, 9, ['band'], 0.04); box(q, 'buff', 0, l, 5.95, 6.25, 0.1); box(q, 'buff', 0, l, LOW, 1, 0.12); });
      b.flat('buff', arcOf(X(-34.45), 28.8, 4.6, a0, 8), 6.24);
      round(X(-34.45), 28.8, 4.4, a0, 8, (q, i) => { const l = q.len, c = l / 2; walls(q, [[6.1, 15, 'brick']]); pattern(q, 0.15, l - 0.15, 8.45, 9.3); const r = c - 0.16; arch(q, c, 11.7, r - 0.24, r, 9, ['buff'], 0.12); arch(q, c, 11.7, r, r + 0.1, 9, ['band'], 0.1); quad(q, 'buff', c - r, c + r, 11.5, 11.68, 0.05);
        if (i % 2) for (const [y0, y1] of [[6.55, 7.9], [9.6, 11.1]]) { quad(q, 'buff', c - 0.42, c + 0.42, y0, y1, 0.04); for (const y of levels(y0 + 0.2, y1, 0.27)) for (const e of [-0.24, 0, 0.24]) diamond(q, 'dark', c + e, y, 0.095, 0.115, 0.055); }
        quad(q, 'dark', c - 0.07, c + 0.07, 13.6, 14.2, 0.03); box(q, 'buff', 0, l, 14.72, 15.02, 0.16); lines(q, [14.45], [], 'carved', 0.12); if (i) { const [x, , z] = q.p(0, 0), n = [x - X(-34.45), z - 28.8].map((e) => e / 4.4), w = 0.5; half(side([x - n[1] * w, z + n[0] * w], [x + n[1] * w, z - n[0] * w]), 'buff', w, 6.25, 11.75, 0.2); } });
      halfCone(X(-34.45), 28.8, 4.85, a0, 16, 15, 17); b.flat('buff', arcOf(X(-34.45), 28.8, 4.85, a0, 16), 14.98, -1); }

    // front arcades: four bays of three small arches, one wide arch at the end
    { const f = So(39.26, -34.45, -12.45), piers = [-34.45, -33.9, -29.35, -28.85, -23.98, -23.48, -18.15, -17.65, -12.8], bays = [0, 1, 2, 3].map((i) => [f.s(X(piers[i * 2 + 1])), f.s(X(piers[i * 2 + 2]))].sort((p, q) => p - q)), gap = 0.24;
      walls(f, [[LOW, FLOOR, 'buff']]); cut(f, 'buff', 0, f.len, FLOOR, 5.9, bays.map(([a, e]) => arches(a, e, 1.8, 3.45 + (1.5 - (e - a - gap * 2) / 3) / 2, 3, gap, 7)), { in0: west ? 0.9 : 0, in1: f.len - (west ? 0 : 0.9) });
      for (const [a, e] of bays) { const w = (e - a - gap * 2) / 3, sp = 3.45 + (1.5 - w) / 2; for (let i = 0; i < 3; i++) arch(f, a + w / 2 + i * (w + gap), sp, w / 2, w / 2 + 0.12, 7, ['carved'], 0.03); for (let i = 1; i < 3; i++) column(f, 'buff', a + i * (w + gap) - gap / 2, 1.8, sp + 0.03, 0.13, -0.45); }
      for (const s of [0.25, ...bays.slice(0, 3).map((q, i) => (q[1] + bays[i + 1][0]) / 2), f.len - 0.25]) box(f, 'buff', s - 0.2, s + 0.2, FLOOR, 6.1, 0.1);
      lines(f, [1.15], [], 'band', 0.12); corbels(f, 0, f.len, 6.05, { step: 0.5, h: 0.16, t: 0.06 }); parapet(f, 5.9, 6.75); lines(f, [5.35], [], 'carved', 0.12);
      const e = Out(-34.45, 34.26, 39.26), span = PASS.map(e.s).sort((p, q) => p - q); walls(e, [[LOW, FLOOR, 'buff']]); cut(e, 'buff', 0, 5, FLOOR, 5.9, [arches(...span, 0.87, 3.2)], { in0: west ? 0 : 0.9, in1: west ? 4.1 : 5, lids: [3.87] }); arch(e, e.s(36.8), 3.2, 1.5, 1.9, 13, ['carved', 'buff']); corbels(e, 0, 5, 6.05, { step: 0.5, h: 0.16, t: 0.06 }); parapet(e, 5.9, 6.75);
      b.flat('gravel', rect(-34.45, -12.45, 34.26, 39.26), 5.9); b.flat('painted', rect(-34.45, -12.45, 34.26, 39.26), 5.05, -1); for (const u of spread(14, -33, -13)) b.flat('doors', rect(u - 0.1, u + 0.1, 34.26, 38.4), 5.03, -1);
      const q = So(34.26, -34.45, -12.45), o = [-15.2, -20.74, -26, -31.2].map((u) => rd(X(u), 1.9, 1.7, 2.5, { bars: { across: 3, up: 3 } })); walls(q, [[FLOOR, 5.05, 'buff']], o); lines(q, levels(1.25, 4.9, 0.85), o, 'band', 0.17); heads(q, o, 0.25, ['band', 'buff'], 9); }

    // aisle wings: three floors, seven bays of paired windows
    { const f = Out(-24.45, -15.74, 23.3), bays = [-13.2, -7.8, -2.3, 3.4, 9, 14.7, 20.4], o = bays.flatMap((v) => [...twin(v, 0.78, (at) => sq(at, 1.8, 1.1, 2)), ...twin(v, 0.78, (at) => sq(at, 5.7, 1.1, 2.3)), ...twin(v, 0.78, (at) => rd(at, 10.1, 1.1, 2))]);
      walls(f, [[LOW, 5, 'brick'], [5, 9.2, 'brick'], [9.2, 13.9, 'brick']], o); heads(f, o, 0.2, ['band', 'buff'], 7); lines(f, [4.75, 9.1], [], 'buff', 0.3); lines(f, [1.45, 5.35, 9.78], [], 'buff', 0.14); box(f, 'buff', 0, f.len, 13.35, 13.62, 0.14); lines(f, [13.1], [], 'carved', 0.12);
      for (const v of [-10.22, -5.22, 0.78, 5.78, 11.78, 17.78]) { const s = f.s(v); box(f, 'brick', s - 0.45, s + 0.45, FLOOR, 13.35, 0.15); }
      parapet(f, 13.87, 14.7); for (const v of [-15.2, -10.22, -5.22, 0.78, 5.78, 11.78, 17.78, 22.78]) post(f, f.s(v), 13.87, 14.95, 0.38, 0);
      b.flat('gravel', rect(-24.45, -12.45, -15.74, 23.3), 13.62); b.flat('gravel', rect(-18.49, -12.45, -21.7, -15.74), 13.62);
      slab('concrete', -15.6, -12.45, 13.5, 14.85, -12, 22.5, { topLayer: 'gravel' }); for (const v of [-9, -1, 6, 14]) slab('steel', -22, -19.8, 13.6, 14.2, v, v + 1.6); }

    // rear pavilions: brick corners round a stone stage with paired arches, over chequered stone and brick
    { const [a, e, c, g] = [-24.45, -18.49, -21.7, -15.74];
      for (const [f, y, full] of [[Out(a, c, g), LOW, 1], [No(c, a, e), 12.9, 0], [So(g, a, e), 13.3, 0], [In(e, c, g), 13.3, 0]]) {
        const pair = [2.35, 3.65].map((s) => ({ at: s, y: 15.4, w: 1, h: 1.95, arch: 'round', depth: 0.4, reveal: 'buff', fill: 'pane' })), tall = { at: 3, y: 6, w: 1.4, h: 5, arch: 'round', depth: 0.45, reveal: 'buff', fill: 'pane', bars: { across: 5, up: 9 }, barLayer: 'dark', barWidth: 0.02 };
        banded(b, [[y, 14.8, 'brick'], [14.8, 18, 'brick']], f.from, f.to, full ? [...pair, tall] : pair); shape(f, 'buff', [[1, 14.85], [5, 14.85], [5, 17.65], [1, 17.65]], 0.03, f.out, pair.map((q) => arches(q.at - 0.5, q.at + 0.5, q.y, 16.85, 1, 0, 6))); for (const q of pair) arch(f, q.at, 16.85, 0.5, 0.64, 7, ['carved'], 0.05); half(f, 'buff', 3, 15.4, 16.9, 0.11, 0.03);
        box(f, 'buff', 0, 6, 14.6, 14.88, 0.12); box(f, 'buff', 0, 6, 17.72, 18, 0.12);
        if (full) { for (const [s0, s1, y0, y1, n, k] of [[1, 5, 11.4, 14.6, 10, 8], [1, 2.05, 6, 11.4, 3, 14], [3.95, 5, 6, 11.4, 3, 14]]) chequer(f, s0, s1, y0, y1, n, k, 0.03); arch(f, 3, 10.3, 0.7, 1.05, 11, ['band'], 0.06); }
      }
      const r = rect(a, e, c, g); b.hipRoof(Math.min(...r.map((p) => p[0])), Math.max(...r.map((p) => p[0])), c, g, 18, 0.95, { overhang: 0.4, soffit: 'buff', fascia: 0.12 }); }

    // lanterns: a square brick shaft, then a round open arcade of striped columns under a shallow dome
    { const [a, e, c, g] = [-12.45, -8.49, -21.7, -17.7], cu = X(-10.45), cv = -19.7; for (const f of [Out(a, c, g), No(c, a, e), So(g, a, e), In(e, c, g)]) { walls(f, [[f.out[2] < 0 || f.out[0] * m > 0 ? 20.87 : 20, 22.6, 'brick']]); strip(f, 'buff', 0, 0.6, [21.2, 21.9], 0.25); strip(f, 'buff', 3.4, 4, [21.2, 21.9], 0.25); box(f, 'buff', 0, 4, 22.35, 22.62, 0.12); }
      b.flat('buff', rect(a, e, c, g), 22.6); b.cylinder('buff', cu, cv, 1.75, 22.6, 23.8, { sides: 12 }); b.cylinder('carved', cu, cv, 1.86, 23.55, 23.82, { sides: 12 });
      for (let i = 0; i < 8; i++) { const w = (i + 0.5) * (Math.PI / 4), x = cu + Math.cos(w) * 1.38, z = cv + Math.sin(w) * 1.38; for (const [k, y] of levels(23.8, 26.9, 0.62).entries()) b.cylinder(k % 2 ? 'band' : 'buff', x, z, 0.27, y, Math.min(26.95, y + 0.62), { sides: 6, cap: false }); }
      const ring = (r, y) => circle(cu, cv, r, 12).map(([x, z]) => [x, y, z]); b.flat('buff', circle(cu, cv, 1.8, 12), 26.95, -1); b.loft('buff', ring(1.8, 26.95), ring(1.8, 27.9)); b.loft('carved', ring(1.98, 27.65), ring(1.98, 27.95)); b.flat('carved', circle(cu, cv, 1.98, 12), 27.65, -1); b.flat('buff', circle(cu, cv, 1.98, 12), 27.95); b.dome('buff', cu, cv, 1.72, 27.95, { sides: 12, rings: 3, squash: 1.15 }); b.cylinder('buff', cu, cv, 0.12, 29.8, 30.3, { sides: 6 }); }

    // rear range, half on each side of a low flat middle; a round stair turret against each half
    { const n = No(-32.7, -30.45, -5.49), us = [-28.4, -24.2, -20, -7.4], rows = west ? [-6.2, -2.3, 1.8, 5.7] : [1.8, 5.7], o = us.flatMap((u) => [...rows.map((y) => sq(X(u), y, 1.3, 2.2)), ...twin(X(u), 0.75, (at) => rd(at, 10.1, 1, 2.2))]);
      walls(n, [[LOW, 0.9, 'brick'], [0.9, 5, 'brick'], [5, 9.2, 'brick'], [9.2, 13.9, 'brick']], o); heads(n, o, 0.2); lines(n, [0.6, 4.75, 9.1], [], 'buff', 0.3); box(n, 'buff', 0, n.len, 13.51, 13.9, 0.18);
      const s = So(-21.74, -30.45, -12.45); walls(s, [[LOW, 13.9, 'brick']]); lines(s, [4.75, 9.1], [], 'buff', 0.3); walls(So(-21.74, -12.45, -5.49), [[13, 13.9, 'brick']]);
      for (const [f, y] of [[Out(-30.45, -32.7, -21.7), LOW], [In(-5.49, -32.7, -21.7), LOW]]) { const outer = f.s === undefined ? 0 : y, g = { s: 5.5, half: 5.5, y: 13.9, top: 16.1 }, pair = twin(-27.2, 0.8, (at) => rd(at, 10.1, 1.1, 2.2)); walls(f, [[outer, 9.2, 'brick'], [9.2, 13.9, 'brick']], pair); heads(f, pair, 0.22, ['band', 'buff']); gable(f, g); rake(f, g, { h: 0.3 }); }
      const h = (u, v) => 16.12 - REAR * Math.abs(v + 27.2); for (const e of [-33.1, -21.7]) sheet('roof', [[X(-30.8), e], [X(-5.1), e], [X(-5.1), -27.2], [X(-30.8), -27.2]], h);
      const cu = west ? -12.45 : 14.55; round(cu, -32.7, 3.5, 0, 8, (q, i) => { const c = q.len / 2, o = i % 2 ? [0, 4, 7.8].map((y) => ({ at: c, y: y + 1.5, w: 0.6, h: 1.7, arch: 'round', depth: 0.35, reveal: 'buff', fill: 'pane' })) : []; banded(b, [[LOW, 4.9, 'brick'], [4.9, 8.9, 'brick'], [8.9, 11.2, 'brick']], q.from, q.to, o); lines(q, [0.8, 4.75, 8.7], [], 'buff', 0.25); box(q, 'buff', 0, q.len, 10.95, 11.22, 0.14); });
      halfCone(cu, -32.7, 3.8, 0, 8, 11.2, 12.6); b.flat('buff', arcOf(cu, -32.7, 3.8, 0, 8), 11.18, -1);
      // ends of the lean-to roof behind the flat middle
      const f = Out(-5.49, -24.7, -21.7), P = [[-24.7, 13], [-21.7, 13], [-21.7, 17.2], [-24.7, 15.9]].map(([v, y]) => [f.s(v), y]); shape(f, 'brick', P); }
  }

  // --- auditorium roof, front and back walls ---
  b.flat('gravel', rectangle(-12.45, 19.51, -21.7, 33.3), 20.82);
  { const s = S(33.3, -4.49, 11.55), n = N(-21.7, -12.45, 19.51); walls(s, [[19.2, 20.87, 'brick']]); parapet(s, 20.87, 21.5); walls(n, [[13, 20.87, 'brick']]); parapet(N(-21.7, -8.49, 15.55), 20.87, 21.5); box(n, 'carved', 0, n.len, 20.45, 20.62, 0.1);
    for (const u of [-3.97, 1.03, 6.03, 11.03]) { const q = n.s(u); box(n, 'brick', q - 0.45, q + 0.45, 16.5, 20.9, 0.18); post(n, q, 20.9, 21.6, 0.42, 0); } for (const u of [-0.97, 8.03]) post(s, s.s(u), 20.9, 21.7, 0.42, -0.1); }

  // --- rear middle: flat roof over the back stage, a lean-to roof against the hall, and the scenery shop ---
  { const a = -5.49, e = 12.51, n = N(-32.7, a, e), up = N(-24.7, a, e), o = [0.05, 3.55, 7.05].map((u) => rd(u, 11, 1.3, 3.7, { bars: { across: 2, up: 5 } })), shop = N(-39.7, -6.45, 13.51);
    walls(n, [[LOW, 9.35, 'brick']]); parapet(n, 9.35, 9.9); b.flat('gravel', rectangle(a, e, -32.7, -24.7), 9.35); walls(up, [[9.2, 15.9, 'brick']], o); heads(up, o, 0.25, ['band', 'buff'], 9); box(up, 'buff', 0, up.len, 15.6, 15.9, 0.18); b.box('steel', 0.5, 3.5, 9.3, 10.6, -30, -28); b.box('concrete', 6.5, 9, 9.3, 10.4, -31, -28.4);
    b.quad('roof', [a, 15.76, -25.02, a, 0], [e, 15.76, -25.02, e, 0], [e, 17.2, -21.7, e, 3.6], [a, 17.2, -21.7, a, 3.6], [0, 1, -0.4]);
    walls(shop, [[LOW, 5.25, 'brick']], [{ at: 3.55, y: 0.95, w: 4, h: 3.4, depth: 0.4, fill: 'steel', reveal: 'buff' }, sq(-3, 2, 1.6, 1.8), sq(10, 2, 1.6, 1.8)]); for (const f of [W(-6.45, -39.7, -32.7), E(13.51, -39.7, -32.7)]) { walls(f, [[LOW, 5.25, 'brick']]); parapet(f, 5.25, 5.75); } parapet(shop, 5.25, 5.75); lines(shop, [4.75], [], 'buff', 0.25); b.flat('gravel', rectangle(-6.45, 13.51, -39.7, -32.7), 5.25); }

  // --- north-west block: a flat roof and a round drum over the yard ---
  { const a = -38.45, e = -30.45, c = -32.7, g = -23.74, o = [-36, -33].flatMap((u) => [-6.2, -2.3, 1.8, 5.7].map((y) => sq(u, y, 1.2, 2.1))), zones = [[LOW, 0.9, 'brick'], [0.9, 5, 'brick'], [5, 9.25, 'brick']], ys = [1, 9.25 - 0.5];
    for (const [f, q] of [[N(c, a, e), o], [S(g, a, e), []]]) { walls(f, zones, q); lines(f, ys, [], 'buff', 0.25); parapet(f, 9.25, 9.9, 'brick'); } walls(W(a, c, g), [[LOW, 9.25, 'brick']]); for (const [y, z] of [[c, -30.8], [-23.6, g]].map((p) => p.sort((x, w) => x - w))) if (z - y > 0.05) parapet(W(a, y, z), 9.25, 9.9, 'brick');
    round(a, -27.2, 3.6, 90, 8, (q, i) => { const m = q.len / 2, w = [[-0.5, 1.9], [5.5, 2]].map(([y, h]) => ({ at: m, y, w: 1.15, h, depth: 0.4, reveal: 'buff', fill: 'pane', bars: { across: 2, up: 2 } })); banded(b, [[LOW, 0.95, 'brick'], [0.95, 9.25, 'brick']], q.from, q.to, w); lines(q, ys.concat(-0.8), w, 'buff', 0.25); parapet(q, 9.25, 9.9, 'brick'); });
    b.flat('gravel', [...arcOf(a, -27.2, 3.6, 90, 8), [a, g], [e, g], [e, c], [a, c]], 9.25); }

  // --- west terrace: a paved roof over the rehearsal hall, with open arcades at both ends ---
  { const T = 0.72, wv = [-8.2, -4.2, -0.2, 3.8, 7.8, 11.8, 15], f = W(-42.35, -15.74, 17.26), o = [...wv.flatMap((v) => twin(v, 0.8, (at) => rd(at, -2.6, 1.15, 1.7))), { at: -12.7, y: -7.6, w: 3.4, h: 5.3, arch: 'round', depth: 0.6, reveal: 'buff', fill: 'doors', bars: { across: 4, up: 3 }, barLayer: 'dark' }], own = [[LOW, 0.87, 'brick']];
    walls(f, own, o); heads(f, o, 0.25, ['band', 'buff']); lines(f, [-0.5], [], 'buff', 0.3); lines(f, [-3.3], o, 'buff', 0.2);
    for (const q of [S(17.26, -42.35, -34.45), W(-34.45, 17.26, 23.3), N(-15.74, -42.35, -38.45), W(-38.45, -23.74, -15.74)]) { walls(q, own); lines(q, [-0.5], [], 'buff', 0.3); }
    for (const q of [f, S(17.26, -42.35, -34.45), N(-15.74, -42.35, -38.45), W(-38.45, -23.74, -15.74)]) { box(q, 'brick', 0, q.len, 0.87, 1.42, 0, -0.5, true); box(q, 'buff', 0, q.len, 1.42, 1.62, 0, -0.5, true); }
    for (const v of [-10.22, -6.22, -2.22, 1.78, 5.78, 9.78, 13.78]) box(f, 'brick', f.s(v) - 0.35, f.s(v) + 0.35, LOW, 0.6, 0.1);
    b.flat('terrace', [[-42.35, -15.74], [-42.35, 17.26], [-34.45, 17.26], [-34.45, 23.3], [-24.45, 23.3], [-24.45, -21.7], [-30.45, -21.7], [-30.45, -23.74], [-38.45, -23.74], [-38.45, -15.74]], T);
    // open arcade: striped brick piers and arches, flat roof 4.7, parapet 5.7
    const open = (q, l, in0 = 0, in1 = q.len) => { const h = l.map(([c, w]) => arches(q.s(c) - w / 2, q.s(c) + w / 2, T + 0.02, 3.7 - w / 2)); cut(q, 'brick', 0, q.len, T, 4.72, h, { in0, in1, reveal: 'brick', inner: 'hall' }); l.forEach(([c, w]) => arch(q, q.s(c), 3.7 - w / 2, w / 2, w / 2 + 0.3, 9, ['buff', 'band'])); lines(q, [4.15], [], 'buff', 0.18); let x = 0; for (const [c, w] of [...l].sort((p, r) => q.s(p[0]) - q.s(r[0]))) { strip(q, 'buff', x + 0.02, q.s(c) - w / 2 - 0.02, [1.2, 2.1], 0.3); x = q.s(c) + w / 2; } strip(q, 'buff', x + 0.02, q.len, [1.2, 2.1], 0.3); };
    open(S(-15.74, -36.45, -24.45), [[-34.47, 2.6], [-30.47, 2.6], [-26.47, 2.6]], 0.9); open(W(-36.45, -21.7, -15.74), [[-18.7, 3]], 0.9, 5.1); { const n = N(-21.7, -36.45, -30.45); walls(n, [[T, 4.72, 'brick']]); const s = S(-20.8, -36.45, -24.45); walls(s, [[T, 3.95, 'hall']], [-33.5, -28].map((u) => ({ at: u, y: T, w: 1.6, h: 2.4, depth: 0.2, fill: 'doors', reveal: 'buff' }))); }
    open(N(17.26, -34.45, -27.45), [[-32.47, 2.6], [-29.47, 2]], 0, 6.1); open(W(-34.45, 17.26, 23.3), [[20.3, 3]], 0.9, 6); open(W(-27.45, 11.3, 17.26), [[14.3, 3]], 0.9, 6.9); open(N(11.3, -27.45, -24.45), [[-25.97, 1.9]], 0, 2.1);
    for (const [p, edge] of [[rectangle(-36.45, -24.45, -21.7, -15.74), [S(-15.74, -36.45, -24.45), W(-36.45, -21.7, -15.74), N(-21.7, -36.45, -30.45)]], [[[-34.45, 17.26], [-34.45, 23.3], [-24.45, 23.3], [-24.45, 11.3], [-27.45, 11.3], [-27.45, 17.26]], [N(17.26, -34.45, -27.45), W(-34.45, 17.26, 23.3), W(-27.45, 11.3, 17.26), N(11.3, -27.45, -24.45)]]]) { b.flat('gravel', p, 4.72); b.flat('painted', p, 3.95, -1); for (const q of edge) parapet(q, 4.87, 5.7, 'brick'); } }

  // --- north-east wing, with its own gables and a round apse at the north end ---
  { const a = 37.55, e = 48.51, c = -48.7, g = -20.74, mid = 43.05, h = (u) => 12.42 - (2 / 5.5) * Math.abs(u - mid), G = { s: 5.5, half: 5.5, y: 10.4, top: 12.4 }, vs = spread(6, c + 0.5, g - 0.5);
    for (const [f, l] of [[E(e, c, g), vs], [W(a, c, -32.7), vs.filter((v) => v < -35)]]) { const o = l.flatMap((v) => [...twin(v, 0.8, (at) => sq(at, 1.8, 1.1, 2.1)), ...twin(v, 0.8, (at) => rd(at, 6, 1.1, 2.6))]); walls(f, [[LOW, 5, 'brick'], [5, 10.4, 'brick']], o); heads(f, o, 0.2, ['band', 'buff']); lines(f, [1, 4.75], [], 'buff', 0.3); box(f, 'buff', 0, f.len, 10.05, 10.4, 0.16); }
    walls(W(a, -21.7, g), [[LOW, 10.4, 'brick']]); for (const f of [N(c, a, e), S(g, a, e)]) { const o = f.out[2] > 0 ? [rd(mid - 2.5, 6.6, 1.2, 2.5), rd(mid, 6.6, 1.2, 2.5), rd(mid + 2.5, 6.6, 1.2, 2.5)] : []; walls(f, [[LOW, 10.4, 'brick']], o); heads(f, o); gable(f, G); rake(f, G, { h: 0.3 }); }
    for (const x of [a - 0.35, e + 0.35]) sheet('roof', [[x, c - 0.35], [x, g + 0.35], [mid, g + 0.35], [mid, c - 0.35]], h, 'z');
    round(mid, c, 2.9, 0, 8, (q, i) => { const o = i % 2 ? [] : [2, 6].map((y) => ({ at: q.len / 2, y, w: 0.8, h: 2.2, arch: 'round', depth: 0.35, reveal: 'buff', fill: 'pane' })); banded(b, [[LOW, 5, 'brick'], [5, 9.85, 'brick']], q.from, q.to, o); lines(q, [1, 4.75], [], 'buff', 0.3); }); b.flat('gravel', arcOf(mid, c, 2.9, 0, 8), 9.85); round(mid, c, 3, 0, 8, (q) => { quad(q, 'buff', 0, q.len, 9.4, 9.87); }); b.flat('buff', arcOf(mid, c, 3, 0, 8), 9.87); b.flat('buff', arcOf(mid, c, 3, 0, 8), 9.4, -1);
    // the low link to the pavilion
    const s = S(-16.74, 31.51, e), o = [34, 37.4, 40.8, 44.2, 47].map((u) => rd(u, 1.9, 1.3, 2.3)); walls(s, [[LOW, 5.75, 'brick']], o); heads(s, o); lines(s, [1, 4.9], [], 'buff', 0.25); parapet(s, 5.75, 6.3); const r = E(e, g, -16.74); walls(r, [[LOW, 5.75, 'brick']]); parapet(r, 5.75, 6.3); walls(N(-20.74, 31.51, a), [[LOW, 5.75, 'brick']]); parapet(N(-20.74, 31.51, a), 5.75, 6.3); b.flat('gravel', rectangle(31.51, e, -20.74, -16.74), 5.75); }

  // --- inside the hall: coffered ceiling, brick and stone walls, the stage opening and the seats ---
  { b.flat('gilt', rectangle(-11.45, 18.55, -9.7, 23.3), 15, -1); for (const v of levels(-8, 23, 3)) b.flat('buff', rectangle(-11.45, 18.55, v - 0.2, v + 0.2), 14.97, -1); for (const u of levels(-9.45, 18, 3.2)) b.flat('buff', rectangle(u - 0.2, u + 0.2, -9.7, 23.3), 14.96, -1);
    for (const f of [E(-11.5, -9.7, 23.3), W(18.6, -9.7, 23.3)]) { quad(f, 'hall', 0, f.len, 0.9, 15); strip(f, 'buff', 0, f.len, [1, 4.9, 8.6, 11.2, 13.4], 0.7, 0.02); }
    const f = S(-9.75, -11.45, 18.55), hole = [[f.s(-3.95), 0.9], [f.s(11.05), 0.9], [f.s(11.05), 7.8], [f.s(-3.95), 7.8]]; cut(f, 'hall', 0, 30, 0.9, 15, [hole], { thick: 0.85, inner: 'dark' }); shape(f, 'buff', [[hole[0][0] - 1.2, 0.9], [hole[1][0] + 1.2, 0.9], [hole[1][0] + 1.2, 9], [hole[0][0] - 1.2, 9]], 0.05, f.out, [hole]); strip(f, 'buff', 0, 30, [11.2, 13.4], 0.7);
    b.flat('wood', rectangle(-11.45, 18.55, 5.3, 23.3), FLOOR); b.flat('wood', rectangle(-11.45, 18.55, -9.7, 5.3), -0.15); b.flat('wood', rectangle(-7.4, 14.5, -20.74, -10.7), FLOOR);
    for (const [q, l] of [[S(-20.76, -7.4, 14.5), 'doors'], [E(-7.44, -20.7, -10.8), 'dark'], [W(14.55, -20.7, -10.8), 'dark']]) quad(q, l, 0, q.len, 0.9, 13); // curtains round the stage
    const edge = N(13.3, -7.4, 14.5); quad(edge, 'buff', 0, edge.len, 3.95, 5.3); quad(edge, 'gilt', 0, edge.len, 4.4, 4.75, 0.02);
    for (const [vs, y] of [[[6.78, 8.78, 10.78, 12.78, 14.78, 16.78, 18.78], FLOOR], [[-3.22, -1.22, 0.78, 2.78], -0.15]]) for (const v of vs) for (const [a, e] of [[-6.45, -1.5], [-0.45, 7.5], [8.55, 13.5]]) b.box('seat', a, e, y, y + 0.9, v - 0.35, v + 0.35); }
}

// Floors, rooms, the auditorium with its balcony and stage (rooms outside the hall are a plausible guess, see the notes)
buildRoyce.interior = () => {
  const walls = [], columns = [], color = (h) => new THREE.Color(h).toArray(), X = (u) => 2 * MID - u;
  const line = (u0, v0, u1, v1, y0, y1, every = 8) => { // a wall with a 1.5 m doorway in every stretch, solid over the doors
    const l = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.round(l / every)), at = (t) => [u0 + ((u1 - u0) * t) / l, v0 + ((v1 - v0) * t) / l];
    for (let i = 0; i < n; i++) { const a = (l * i) / n, e = (l * (i + 1)) / n, m = (a + e) / 2; walls.push([...at(a), ...at(m - 1), y0, y1], [...at(m + 1), ...at(e), y0, y1]); if (y1 - y0 > 3.2) walls.push([...at(m - 1), ...at(m + 1), y0 + 3, y1]); }
  };
  const three = [[0.87, 3.87], [4.87, 7.87], [8.87, 12.87]];
  for (const Y of [(u) => u, X]) {
    const w = Y === X ? 0 : 1;
    // the wall between hall and aisles, the corridor beside it, and rooms on the outer side
    for (const [y0, y1] of three) { line(Y(-11.97), -21, Y(-11.97), 33, y0, y1, 11); line(Y(-15.97), -15.2, Y(-15.97), 23, y0, y1, 5.7); for (const v of [-10.2, -5.2, 0.8, 5.8, 11.8, 17.8]) walls.push([Y(-23.4), v, Y(-16), v, y0, y1]); }
    walls.push([Y(-11.97), -21, Y(-11.97), 33, 12.87, 20.87], [Y(-22.97), -15.2, Y(-22.97), 23, -4, 12.87]); // inner leaf: windows are set back into the first cell, so a second keeps the wall solid
    // front wings: rooms to the south, corridor to the north; the upper rooms are open to the roof
    for (const [y0, y1] of [[0.87, 3.87], [4.87, 7.87], [8.87, 16.87]]) { line(Y(-33), 26.8, Y(-13), 26.8, y0, y1, 5.5); for (const u of [-29, -24, -18.5]) walls.push([Y(u), 27, Y(u), 33.5, y0, y1]); }
    walls.push([Y(-33.9), 32.8, Y(-12.6), 32.8, 0.87, 16.87], [Y(-33.9), 24.8, Y(-24), 24.8, 0.87, 16.87], [Y(-32.97), 24, Y(-32.97), 34, 0.87, 16.87], [Y(-33.97), 24, Y(-33.97), 34, -3, 16.87]);
    // rear range: corridor along the hall side, rooms to the north; stairs in the pavilions and turrets
    for (const [y0, y1] of w ? [[-7.13, -4.13], [-3.13, -0.13], ...three] : three) { line(Y(-30), -24.2, Y(-6), -24.2, y0, y1, 6); for (const u of [-26, -22, -17, -12, -8.5]) walls.push([Y(u), -32, Y(u), -24.5, y0, y1]); }
    walls.push([Y(-30), -31.2, Y(-6), -31.2, w ? -8 : 0.87, 12.87], [Y(-28.97), -32, Y(-28.97), -22, w ? -8 : 0.87, 12.87], [Y(-6.97), -32, Y(-6.97), -22, 0.87, 12.87], [Y(-30), -22.2, Y(-13), -22.2, w ? -8 : 0.87, 12.87]);
    for (const [y0, y1] of three) walls.push([Y(-21.5), -21, Y(-21.5), -17.5, y0, y1 - 1]); walls.push([Y(-22.97), -21, Y(-22.97), -16, -4, 17.87], [Y(-24), -20.2, Y(-19), -20.2, 12.87, 17.87]);
    // tower shafts: a stair round a middle wall
    walls.push([Y(-8.97), 35, Y(-8.97), 39.5, 6.87, 25.87], [Y(-10.97), 34.8, Y(-5.97), 34.8, 6.87, 25.87], [Y(-10.97), 39.8, Y(-5.97), 39.8, 6.87, 25.87], [Y(-10.97), 34.8, Y(-10.97), 39.8, 6.87, 25.87], [Y(-5.97), 34.8, Y(-5.97), 39.8, 6.87, 25.87]);
    for (const v of [26.8, 30.8]) columns.push([Y(-8), v, 0.87, 8], [Y(-3), v, 0.87, 8], [Y(2), v, 0.87, 8]);
  }
  walls.push([-11, 33.8, 18, 33.8, 0.87, 20.87], [-4.4, 34.8, 11.5, 34.8, 0.87, 19.87]); // the entrance front
  line(-11, 23.8, 18, 23.8, 0.87, 3.87, 10); line(-11, 23.8, 18, 23.8, 4.87, 7.87, 10); walls.push([-11, 23.8, 18, 23.8, 7.87, 20.87]); // back of the house; behind it the lobbies
  for (let v = 13.8, i = 0; v < 23; v++, i++) { const top = 4.87 + Math.ceil(i * 0.44); if (top > 4.87) walls.push([-11, v, 18, v, Math.max(4.87, top - 2), top]); } // the balcony steps up to the back
  for (const u of [-7.97, 15.03]) walls.push([u, -9.2, u, -6.2, -0.13, 12]); // flared walls beside the stage
  for (const v of [-19.2, -14.2, -7.2, -2.2, 2.8, 7.8, 12.8, 17.8, 27.8]) walls.push([-11, v, 18, v, 18.87, 19.87]); // roof trusses
  walls.push([-11, -21.2, 18, -21.2, 0.87, 20.87]); for (const u of [-8.5, 15.5]) line(u, -20.6, u, -11, 0.87, 3.87, 9);
  // behind the stage, the scenery shop, the north-west block and the rehearsal hall under the terrace
  walls.push([-5, -31.2, 12, -31.2, 0.87, 8.87], [-5, -23.2, 12, -23.2, 8.87, 15.87], [-5.5, -38.2, 12.5, -38.2, 0.87, 4.87], [-4.97, -39, -4.97, -33, 0.87, 4.87], [12.03, -39, 12.03, -33, 0.87, 4.87]); for (const u of [-1, 7]) line(u, -30.5, u, -22, 0.87, 7.87, 9);
  walls.push([-37.97, -31.2, -31, -31.2, -8, 8.87], [-37.97, -25.2, -31, -25.2, -8, 8.87]); for (const [y0, y1] of [[-7.13, -4.13], [-3.13, -0.13], [0.87, 3.87], [4.87, 7.87]]) line(-36, -31, -36, -25, y0, y1, 7);
  walls.push([-40.97, -14.8, -40.97, 16.5, -8, -0.13], [-41.5, 15.8, -34, 15.8, -8, -0.13], [-41.5, -14.2, -37, -14.2, -8, -0.13], [-32.97, 17, -32.97, 23, -4, -0.13]); for (const v of [-9.2, -3.2, 2.8, 8.8]) for (const u of [-36, -30.5]) columns.push([u, v, -8, -0.13]);
  // north-east wing and link
  for (const [y0, y1] of [[0.87, 3.87], [4.87, 8.87]]) { line(43, -48, 43, -21.5, y0, y1, 6); for (const v of [-43.2, -38.2, -34.2, -30.2, -25.2]) { walls.push([39, v, 42.5, v, y0, y1], [43.5, v, 47.5, v, y0, y1]); } line(32, -18.7, 48, -18.7, y0, Math.min(4.87, y1), 6); }
  walls.push([47.03, -48, 47.03, -21, 0.87, 9.87], [39.03, -48, 39.03, -33, 0.87, 9.87], [38, -22.2, 48, -22.2, 0.87, 9.87], [38, -47.2, 48, -47.2, 0.87, 9.87], [32, -18.2, 48, -18.2, 0.87, 4.87], [32.03, -16.8, 32.03, -20, 0.87, 4.87]);
  const halls = [
    [-7.4, -9.2, 14.5, 13.2, -0.1, 14.8], [-11.2, -9.2, 18.4, 23.2, 4.9, 14.8], [-7.6, -20.6, 15, -10.9, 0.9, 19.8], [-11.2, -20.6, 18.4, 32.6, 15.9, 19.8], // house, over the balcony, stage, roof space
    [-3.9, -10.4, 11, -5.3, 0.9, 7.8], [-7.4, -9.2, 14.5, 4.5, -0.1, 0.87], [-11.2, 24.4, 18.4, 33, 8.9, 14.8],
    [-33.9, 23.6, -12.6, 34, 8.9, 17.5], [19.7, 23.6, 41, 34, 8.9, 17.5], [-30, -32.4, -5.6, -21.9, 13, 16], [12.7, -32.4, 37.4, -21.9, 13, 16], [38, -48, 48, -21, 8.9, 12], // open to the roof
    [-23.4, -21.4, -18.6, -16, 13.9, 17.9], [25.7, -21.4, 30.5, -16, 13.9, 17.9], [-41.5, -15, -25, 17, -7.1, -0.2], [-5, -32, 12, -22, 0.9, 7.9], [-5, -24, 12, -22, 0.9, 15.5], // pavilions, rehearsal hall, back stage
    [-12, 20.3, -5, 33.4, 20.9, 40], // nothing above the hall roof
  ];
  return { floors: [-7.13, -3.13, -0.13, 0.87, 4.87, 8.87, 13.87, 17.87, 21.87], walls, columns, halls, floorColor: color('#8A553A'), wallColor: color('#D6C8A2') };
};

// Lidar left the clipped hedges in the ground beside the steps, and the ground inside is only guessed. The quad runs level to the
// steps, a lawn slopes up to the walk either side, and the ground inside stays under the lowest floors.
const INSIDE = [[-35, 42, 33.5, 39.4, 0.3], [-13, 20, 33.5, 41, 0.3], [-12, 19, -21, 33, 0.3], [-12.5, 19.5, -11.2, 6.4, -0.7], [-24, 31, -15, 23, 0.3], [-34, 41, 24, 34, 0.3], [-30, 37, -32, -22, 0.3], [-6, 13, -39, -22, 0.3], [38, 48, -48, -17, 0.3], [32, 48, -20, -17, 0.3], [-41, -23, -14.5, 16.5, -7.4], [-37, -23, -22, -15, -7.4], [-34, -23, 17, 22, -3.6]];
buildRoyce.grade = (u, v, h) => {
  let y = h; const out = Math.abs(u - MID);
  if (v > 39.4 && v < 49 && out < 41) {
    const lawn = Math.max(0, Math.min(0.78, ((48 - v) / 5) * 0.78)), want = out < 9.5 ? (v < 44 ? -0.1 : 0) : lawn, t = Math.max(0, (out - 38) / 3); y = Math.min(h, want + Math.max(0, h - want) * t);
  }
  for (const [a, e, c, g, top] of INSIDE) if (u > a + 0.6 && u < e - 0.6 && v > c + 0.6 && v < g - 0.6) y = Math.min(y, top);
  return y;
};
