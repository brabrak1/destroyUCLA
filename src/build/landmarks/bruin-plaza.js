// Bruin Plaza, from the 2024 aerial photo and the 2023 lidar (research/way-44632480.md): an octagon of dark brick laid in
// zigzags, with an eight-pointed star and straight bands of pale concrete, and beside it the Bruin Bear on its low plinth.
// The Bear is our own simplified walking bear, built from the published size only. Local metres round the plaza's centre, x east, z south.
import * as THREE from 'three';
import { KIND } from '../mesh.js';
import { Builder } from '../kit.js';

const CX = -240, CZ = 152.25, R = 17.5, CUT = R * Math.SQRT2; // half the octagon's width; |x| + |z| on its cut corners
// The 1 m cells: columns change at x .5 and rows at z .75, so the octagon's edges and the Bear each fit whole rows. All the paving
// lies in one layer, from y -17.53 to -16.53. The west edge of the Bear's paving (x -266.48) and the north edge set that grid.
const LOW = -18.51, BED = -17.53;
const COLORS = { brick2: ['brick', '#7E5648'], pale: ['stone', '#B3A78E'], slab: ['stone', '#9F9A90'], earth: ['gravel', '#6B5138'], plinth: ['stone', '#CDB188'], recess: ['plain', '#3A332B'], joint: ['plain', '#A0988F'], court: ['plain', '#B3AAA0'], bear: ['stone', '#5A5140'], sheen: ['stone', '#7A7059'], rubbed: ['stone', '#8A6A44'], mouth: ['plain', '#5A2E26'], tooth: ['plain', '#C9BE9F'] };
// The measured ground, smoothed: it tilts 0.7 m from north-east to south-west
const ground = (x, z) => -17.13 + 0.01143 * x - 0.01681 * z + 0.000557 * x * x - 0.000217 * x * z + 0.000406 * z * z, top = (x, z) => ground(x, z) + 0.04;
const inside = (x, z) => Math.min(R - Math.abs(x), R - Math.abs(z), (CUT - Math.abs(x) - Math.abs(z)) / Math.SQRT2); // metres in from the edge
const reach = (z) => Math.min(R, CUT - Math.abs(z)); // half the octagon's width at z
const BEAR = { x: -262.5 - CX, z: 154.25 - CZ };
// The pale court the plinth stands on, joined to the octagon's west side: whole cells, on the ground's own slope
const COURT = { x0: -26.48, x1: -R, z0: 149.75 - CZ, z1: 157.75 - CZ }, court = (x, z) => -17.07 - 0.0085 * (x - BEAR.x) - 0.0106 * (z - BEAR.z);

export function bruinPlaza() {
  const s = CUT - R, octagon = [[-s, -R], [s, -R], [R, -s], [R, s], [s, R], [-s, R], [-R, s], [-R, -s]].flatMap(([x, z]) => [CX + x, CZ + z]), p = [-265, 153, -260, 153, -260, 155.5, -265, 155.5];
  const def = { id: 'osm/way/44632480', name: 'Bruin Plaza', nameSource: 'osm', landmark: true, walkable: true, center: [CX, CZ], angle: 0, base: -17.09, groundHigh: -16.55, top: -14.87, heightSource: 'usgs-3dep', area: 0, footprint: [octagon, p], earth: [octagon, [CX + COURT.x0, CZ + COURT.z0, CX - R + 0.5, CZ + COURT.z0, CX - R + 0.5, CZ + COURT.z1, CX + COURT.x0, CZ + COURT.z1]], parts: [], walls: [] };
  const earth = new THREE.Color('#6B5138').toArray(); def.interior = { floors: [BED], floorColor: earth, wallColor: earth }; // earth under the paving
  def.grade = (x, z, h) => { // level earth under the paving, reached a metre in from its edge
    const d = inside(x, z), X = Math.round(x + CX), Z = Math.round(z + CZ);
    if (X > -267 && X < -255 && Z > 149 && Z < 158) return X > -266 && Z > 150 && Z < 157 ? BED - 0.04 : X < -257 ? court(x, z) - 0.02 : ground(x, z) + 0.02;
    return d > 1.02 ? BED - 0.04 : d > -0.8 ? ground(x, z) + 0.02 : d > -2.5 ? ground(x, z) + 0.02 + (h - ground(x, z) - 0.02) * ((-d - 0.8) / 1.7) : h;
  };
  def.draw = draw; return def;
}

function draw(mesh) {
  for (const [name, [kind, hex]] of Object.entries(COLORS)) { const c = new THREE.Color(hex); mesh.layers[name] = { triangle: (...a) => mesh.triangle(...a.slice(0, 6), KIND[kind], c) }; }
  const b = new Builder(mesh.layers, { x: CX, y: 0, z: CZ, angle: 0 }, 0), UP = [0, 1, 0];
  paving(b, UP); pavedCourt(b, UP); plinth(b); bear(b);
}

function paving(b, UP) {
  // brick in zigzags: strips half a metre wide, the courses turned 45 degrees one way, then the other
  const q = Math.SQRT1_2, strips = Math.round((2 * R) / 0.5);
  for (let i = 0; i < strips; i++) {
    const za = -R + i * 0.5, zb = za + 0.5, m = i % 2 ? 1 : -1, n = 12, c = (x, z) => [x, top(x, z), z, (x + m * z) * q + 60, (x * m - z) * q + 60], ra = reach(za), rb = reach(zb);
    for (let j = 0; j < n; j++) { const s = -1 + (2 * j) / n, e = s + 2 / n; b.quad('brick2', c(s * ra, za), c(e * ra, za), c(e * rb, zb), c(s * rb, zb), UP); }
  }
  // pale bands a finger's width above it. Each is a strip between two edges, cut into short pieces that follow the slope
  const LIFT = 0.018, strip = (a, c, d, e) => { // corners in order; a to c and e to d are the long sides
    const n = Math.max(1, Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / 2)), at = (p, r, t) => { const x = p[0] + (r[0] - p[0]) * t, z = p[1] + (r[1] - p[1]) * t; return [x, top(x, z) + LIFT, z, x, z]; };
    for (let i = 0; i < n; i++) b.quad('pale', at(a, c, i / n), at(a, c, (i + 1) / n), at(e, d, (i + 1) / n), at(e, d, i / n), UP);
  };
  const star = (half, point) => { const k = point - half, eighth = [[half, -k], [half, k], [half, half], [k, half], [0, point]], ring = []; for (let i = 0; i < 4; i++) for (const [x, z] of [[point, 0], [half, k], [half, half], [k, half]]) ring.push(i === 0 ? [x, z] : i === 1 ? [-z, x] : i === 2 ? [-x, -z] : [z, -x]); return ring; };
  const inner = star(6.2, 7.9), outer = star(7.7, 7.9 + 1.5 * Math.SQRT2); // two squares, one turned 45 degrees, and the band round them
  inner.forEach((p, i) => { const j = (i + 1) % inner.length; strip(p, inner[j], outer[j], outer[i]); });
  strip([-1, -1], [1, -1], [1, 1], [-1, 1]);
  const W = 0.55; // straight bands right across, broken where the star's band crosses them
  const cross = (at, put) => { const end = reach(at), far = Math.max(...outer.map((p) => Math.abs(p[0]))), gap = Math.max(0, far - Math.abs(at) + W); for (const [s, e] of [[-end, -gap], [gap, end]]) put(s, e); };
  for (const x of [-8.2, 7.6]) cross(x, (s, e) => strip([x - W, Math.max(s, -reach(x - W))], [x - W, Math.min(e, reach(x - W))], [x + W, Math.min(e, reach(x + W))], [x + W, Math.max(s, -reach(x + W))]));
  for (const z of [-7.65, 7.95]) cross(z, (s, e) => strip([Math.max(s, -reach(z - W)), z - W], [Math.min(e, reach(z - W)), z - W], [Math.min(e, reach(z + W)), z + W], [Math.max(s, -reach(z + W)), z + W]));
  for (const [ux, uz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const P = (out, side) => [ux * out - uz * side, uz * out + ux * side]; for (const m of [-1, 1]) strip(P(7.5, 0), P(11.5, 0), P(11.4, 0), P(7.5, 3.9 * m)); } // one pale patch where they join the star
  for (const [ux, uz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const m of [-1, 1]) { // two crossed diagonals in each bay
    const P = (out, side) => [ux * out - uz * side * m, uz * out + ux * side * m], k = 0.35; strip(P(7.6 - k, -3.87 + k), P(17.46, 6.69), P(17.46, 5.29), P(7.6 + k, -3.87 - k));
  }
  // Hidden faces along every line of cells, thin paving over earth, so a hole has a crisp lip; and the earth itself
  const face = (axis, at, dir) => {
    const end = reach(at), n = Math.max(1, Math.round(end / 2));
    for (let i = -n; i < n; i++) {
      const s = (end * i) / n, e = (end * (i + 1)) / n, y = (t) => (axis ? top(t, at) : top(at, t)) - 0.02, p = (t, h) => (axis ? [t, h, at, t, h] : [at, h, t, t, h]);
      const nrm = axis ? [0, 0, dir] : [dir, 0, 0]; b.quad('slab', p(s, y(s) - 0.24), p(e, y(e) - 0.24), p(e, y(e)), p(s, y(s)), nrm); b.quad('earth', p(s, BED + 0.01), p(e, BED + 0.01), p(e, y(e) - 0.24), p(s, y(s) - 0.24), nrm);
    }
  };
  for (let i = 1; i < 2 * R; i++) for (const dir of [-1, 1]) for (const axis of [0, 1]) face(axis, -R + i - dir * 0.004, dir);
  for (let i = 1; i < 2 * R - 1; i++) { const za = -R + i, r = Math.min(reach(za), reach(za + 1)) - 1.5; b.quad('earth', [-r, BED - 0.02, za], [r, BED - 0.02, za], [r, BED - 0.02, za + 1], [-r, BED - 0.02, za + 1], UP); }
  const s = CUT - R, ring = [[-s, -R], [s, -R], [R, -s], [R, s], [s, R], [-s, R], [-R, s], [-R, -s]]; // the outer edge, down into the ground
  ring.forEach((p, i) => {
    const e = ring[(i + 1) % 8], west = i === 6, cuts = west ? [s, COURT.z1, 1.5, COURT.z0, -s].map((z) => (s - z) / (2 * s)) : [0, 0.25, 0.5, 0.75, 1], at = (t, y) => { const x = p[0] + (e[0] - p[0]) * t, z = p[1] + (e[1] - p[1]) * t; return [x, y ?? top(x, z), z, x + z, y ?? top(x, z)]; };
    // where the Bear's court joins on it ends on the earth: any deeper and grey blocks would lie on the floor of a hole
    for (let k = 0; k < 4; k++) { const low = west && (k === 1 || k === 2) ? BED + 0.01 : LOW; b.quad('slab', at(cuts[k], low), at(cuts[k + 1], low), at(cuts[k + 1]), at(cuts[k]), [p[0] + e[0], 0, p[1] + e[1]]); }
  });
}

// Pale concrete with the joints of the paths around it (every 1.5 m), a brick margin behind the plinth and one brick line, as in the aerial
function pavedCourt(b, UP) {
  const { x0, x1, z0, z1 } = COURT, at = (x, z, lift = 0) => [x, court(x, z) + lift, z, x, z], flat = (layer, a, e, p, q, lift = 0) => b.quad(layer, at(a, p, lift), at(e, p, lift), at(e, q, lift), at(a, q, lift), UP);
  const cuts = (a, e, o) => { const l = [a]; for (let k = Math.ceil((a + o) / 1.5); k * 1.5 - o < e; k++) for (const d of [-0.03, 0.03]) if (k * 1.5 - o + d > a && k * 1.5 - o + d < e) l.push(k * 1.5 - o + d); l.push(e); return l; };
  const X = cuts(x0, x1, CX), Z = cuts(z0, z1, CZ);
  for (let i = 0; i + 1 < X.length; i++) for (let j = 0; j + 1 < Z.length; j++) flat(X[i + 1] - X[i] < 0.07 || Z[j + 1] - Z[j] < 0.07 ? 'joint' : 'court', X[i], X[i + 1], Z[j], Z[j + 1]);
  const px = BEAR.x + 1.75; flat('brick2', BEAR.x - 2.7, BEAR.x + 2.9, BEAR.z - 1.95, BEAR.z - 1.2, 0.012); flat('brick2', px, px + 0.45, z0, BEAR.z - 1.95, 0.012);
  const face = (A, B, n, lo) => { const c = (p, y) => [p[0], y, p[1], p[0] + p[1], y], h = (p) => court(...p) - (lo ? 0 : 0.012); b.quad('slab', c(A, h(A) - 0.24), c(B, h(B) - 0.24), c(B, h(B)), c(A, h(A)), n); b.quad(lo ? 'slab' : 'earth', c(A, lo ?? BED + 0.01), c(B, lo ?? BED + 0.01), c(B, h(B) - 0.24), c(A, h(A) - 0.24), n); };
  for (let i = 0; i < 9; i++) for (let j = 0; j < 8; j++) { // hidden faces round every cell, and the earth below
    const l = i ? -R - 9 + i : x0, e = -R - 8 + i, n = z0 + j, f = 0.004; for (const [A, B, m] of [[[l + f, n], [l + f, n + 1], [-1, 0, 0]], [[e - f, n], [e - f, n + 1], [1, 0, 0]], [[l, n + f], [e, n + f], [0, 0, -1]], [[l, n + 1 - f], [e, n + 1 - f], [0, 0, 1]]]) face(A, B, m);
    if (i && j && j < 7) b.quad('earth', [l, BED - 0.02, n], [e, BED - 0.02, n], [e, BED - 0.02, n + 1], [l, BED - 0.02, n + 1], UP);
  }
  for (let n = z0 + 1; n < z1 - 1.5; n++) b.quad('earth', [-R, BED - 0.02, n], [-R + 1.5, BED - 0.02, n], [-R + 1.5, BED - 0.02, n + 1], [-R, BED - 0.02, n + 1], UP); // on under the octagon's edge, up to its own earth
  for (const [A, B, m] of [[[x0, z0], [x0, z1], [-1, 0, 0]], [[x0, z0], [x1, z0], [0, 0, -1]], [[x0, z1], [x1, z1], [0, 0, 1]]]) face(A, B, m, BED + 0.01);
}

function plinth(b) {
  const x = BEAR.x, z = BEAR.z, T = -16.7, H = 0.012;
  b.box('recess', x - 2.36, x + 2.36, BED + 0.01, T - 0.28, z - 1.12, z + 1.12); // set back at the ground, so the slab seems to float
  // The slab, one closed piece to each cell. Its outside runs on unbroken, so no daylight shows between the pieces
  const xs = [-2.5, -2, -1, 0, 1, 2, 2.5], zs = [-1.25, -0.5, 0.5, 1.25];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) {
    const l = x + xs[i], r = x + xs[i + 1], n = z + zs[j], s = z + zs[j + 1]; b.box('plinth', l, r, T - 0.29, T, n, s, { bottom: true, skip: [i && 'left', i < 5 && 'right', j && 'back', j < 2 && 'front'].filter(Boolean).join(' ') });
    b.box('plinth', l + (i ? H : 0), r - (i < 5 ? H : 0), T - 0.28, T - 0.01, n + (j ? H : 0), s - (j < 2 ? H : 0), { skip: ['top', !i && 'left', i === 5 && 'right', !j && 'back', j === 2 && 'front'].filter(Boolean).join(' ') });
  }
  b.box('recess', x - 2.503, x + 2.503, T - 0.085, T - 0.07, z - 1.253, z + 1.253, { skip: 'top' }); // the thin line under its cap
  b.box('bronze', x + 1.85, x + 2.25, T, T + 0.02, z - 0.3, z + 0.3);
}

// A walking bear, nose to the east: 3.05 m long, 1.83 tall, 0.91 wide. l: 0..1 from rump to nose, h: 0..1 from plinth to ears
function bear(b) {
  const X = (l) => BEAR.x - 1.5 + l * 3.05, Y = (h) => -16.7 + h * 1.83, C = BEAR.z;
  const ring = (x, lo, hi, w, z = C) => [[1, 0.3], [0.82, 0.72], [0.4, 0.97], [-0.4, 0.97], [-0.82, 0.72], [-1, 0.3], [-0.8, -0.65], [-0.35, -1], [0.35, -1], [0.8, -0.65]].map(([s, t]) => [x, Y((lo + hi) / 2 + (t * (hi - lo)) / 2), z + s * w]);
  const skin = (layer, A, B, back = false, front = false) => {
    const mid = (P) => [0, 1, 2].map((k) => P.reduce((s, p) => s + p[k], 0) / P.length), a = mid(A), c = mid(B), d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], l = Math.hypot(...d) || 1;
    for (let i = 0; i < A.length; i++) {
      const j = (i + 1) % A.length, m = [0, 1, 2].map((k) => (A[i][k] + A[j][k] + B[i][k] + B[j][k]) / 4 - (a[k] + c[k]) / 2), along = (m[0] * d[0] + m[1] * d[1] + m[2] * d[2]) / l / l;
      b.quad(layer, A[i], A[j], B[j], B[i], m.map((v, k) => v - d[k] * along));
    }
    for (const [P, m, sign, on] of [[A, a, -1, back], [B, c, 1, front]]) if (on) for (let i = 0; i < P.length; i++) b.tri(layer, P[i], P[(i + 1) % P.length], m, d.map((v) => v * sign));
  };
  const cap = (P, d) => { const m = [0, 1, 2].map((k) => P.reduce((s, p) => s + p[k], 0) / P.length); for (let i = 0; i < P.length; i++) b.tri('bear', P[i], P[(i + 1) % P.length], m, [d, 0, 0]); };
  // body, closed again at every line of cells, so what a hole leaves is solid bronze
  const BODY = [[0, 0.5, 0.67, 0.2], [0.05, 0.4, 0.77, 0.35], [0.17, 0.37, 0.8, 0.4], [0.35, 0.38, 0.79, 0.39], [0.5, 0.36, 0.83, 0.42], [0.64, 0.36, 0.96, 0.455], [0.73, 0.4, 0.93, 0.4], [0.82, 0.5, 0.89, 0.29]];
  const at = (l) => { let i = 0; while (i < BODY.length - 2 && BODY[i + 1][0] < l) i++; const p = BODY[i], q = BODY[i + 1], t = (l - p[0]) / (q[0] - p[0]); return [l, ...[1, 2, 3].map((k) => p[k] + (q[k] - p[k]) * t)]; };
  // (the line at -261.5 runs a millimetre behind the body's own front end, which closes it already)
  const lines = [-263.5, -262.5, -261.5].map((x) => (x - CX - X(0)) / 3.05).filter((l) => l < BODY.at(-1)[0] - 0.005), stops = [...BODY.map((p) => p[0]), ...lines].sort((p, q) => p - q);
  for (let i = 0; i + 1 < stops.length; i++) { const cutA = lines.includes(stops[i]), cutB = lines.includes(stops[i + 1]), R1 = (l) => { const [, lo, hi, w] = at(l); return ring(X(l), lo, hi, w); }; skin('bear', R1(stops[i]), R1(stops[i + 1]), i === 0, i === stops.length - 2); if (cutA) cap(R1(stops[i] + 0.004), -1); if (cutB) cap(R1(stops[i + 1] - 0.004), 1); }
  b.box('bear', X(-0.012), X(0.02), Y(0.6), Y(0.68), C - 0.07, C + 0.07, { bottom: true }); // a stub of tail

  // legs: [side, hip, knee, foot, hip width]; side 1 is its right
  for (const [m, hip, knee, foot, w] of [[1, 0.7, 0.7, 0.695, 0.17], [-1, 0.7, 0.785, 0.835, 0.17], [1, 0.14, 0.085, 0.02, 0.18], [-1, 0.17, 0.25, 0.25, 0.18]]) {
    const z = C + m * 0.255, lump = (l, h, along, across) => [[1, 0.5], [0.5, 1], [-0.5, 1], [-1, 0.5], [-1, -0.5], [-0.5, -1], [0.5, -1], [1, -0.5]].map(([s, t]) => [X(l) + s * along, Y(h), z + t * across]);
    const J = [lump(hip, 0.62, w * 1.25, 0.15), lump(knee, 0.3, w * 0.98, 0.16), lump(foot, 0.08, w * 0.85, 0.15)];
    skin('bear', J[0], J[1], true); skin('bear', J[1], J[2], false, true);
    const p = X(foot); b.prism('bear', [[p - 0.17, z - 0.14], [p + 0.15, z - 0.165], [p + 0.24, z - 0.1], [p + 0.24, z + 0.1], [p + 0.15, z + 0.165], [p - 0.17, z + 0.14]], Y(0), Y(0.085)); // broad flat paw
    for (const t of [-0.09, -0.03, 0.03, 0.09]) b.box('sheen', p + 0.22, p + 0.275, Y(0), Y(0.035), z + t - 0.016, z + t + 0.016);
  }

  // head, turned a little to its right, mouth open
  const turn = 0.2, ca = Math.cos(turn), sa = Math.sin(turn), H = (P) => P.map(([x, y, z]) => { const a = x - X(0.76), s = z - C; return [X(0.76) + a * ca - s * sa, y, C + 0.02 + a * sa + s * ca]; });
  const slice = (a, lo, hi, w) => H(ring(X(0.76) + a, lo, hi, w)), chain = (layer, list) => { for (let i = 0; i + 1 < list.length; i++) skin(layer, slice(...list[i]), slice(...list[i + 1]), i === 0, i === list.length - 2); };
  chain('bear', [[-0.12, 0.6, 0.93, 0.25], [0.1, 0.62, 0.955, 0.285], [0.28, 0.66, 0.925, 0.25], [0.4, 0.7, 0.86, 0.165]]);
  chain('bear', [[0.36, 0.705, 0.86, 0.17], [0.6, 0.715, 0.82, 0.14], [0.69, 0.725, 0.8, 0.11]]); // blunt muzzle
  chain('bear', [[0.05, 0.545, 0.68, 0.2], [0.34, 0.56, 0.625, 0.14], [0.6, 0.555, 0.6, 0.095]]); // lower jaw, dropped
  chain('mouth', [[0.2, 0.6, 0.72, 0.13], [0.42, 0.6, 0.72, 0.1]]);
  const block = (layer, a0, a1, h0, h1, s0, s1) => { const c = H([[a0, h0, s0], [a1, h0, s0], [a1, h0, s1], [a0, h0, s1]].map(([a, , s]) => [X(0.76) + a, 0, C + s])).map((p) => [p[0], p[2]]); b.prism(layer, c, Y(h0), Y(h1)); b.flat(layer, c, Y(h0), -1); };
  block('rubbed', 0.63, 0.715, 0.765, 0.815, -0.06, 0.06); // nose
  for (const m of [-1, 1]) {
    const side = (a, e) => [Math.min(m * a, m * e), Math.max(m * a, m * e)];
    // short round ears, set wide, their rims rubbed bright
    const ear = (a, k) => H([0, 1, 2, 3, 4, 5, 6].map((i) => { const t = (Math.PI * i) / 6; return [X(0.76) + a, Y(0.9) + Math.sin(t) * 0.183 * k, C + m * 0.215 + Math.cos(t) * 0.1 * k]; }));
    skin('rubbed', ear(0.01, 0.96), ear(0.05, 1), true); skin('bear', ear(0.05, 1), ear(0.1, 0.9), false, true);
    block('shadow', 0.3, 0.35, 0.845, 0.87, ...side(0.13, 0.2)); // eyes
    block('tooth', 0.6, 0.635, 0.68, 0.725, ...side(0.06, 0.095)); block('tooth', 0.53, 0.56, 0.595, 0.635, ...side(0.05, 0.08));
  }
}
