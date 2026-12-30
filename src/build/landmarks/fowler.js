// Fowler Museum: low patterned brick blocks with cream copings and striped corners, an entrance tower with paired arches beside
// an arched door, a roof terrace with an arcaded pergola, and a cloister court with a fountain under tiled roofs.
// Sources and guesses: research/relation-6287586.md. Local metres: u east, v south, y absolute; plan and heights read from the lidar.
import * as THREE from 'three';
import { KIND } from '../mesh.js';
import { rectangle, spread, circle } from '../kit.js';
import { wall, stripes, row } from '../kit-walls.js';
import { builderFor } from '../buildings.js';

// The planters at the north and west foot and FOOT put the 1 m cell lines on whole metres in u, v and y. Walls facing up an axis
// stand just under or over a line, those facing down it up to 0.45 past one, so recesses stay in the wall's own row.
const FOOT = -16.98, TOP = -1.5, ROOF = -1.9, DECK = -6.3, RAIL = -5.5, YARD = -11.9, SUNK = -15.9;
const N = -31.6, S = 31.95, E = 27.95, TER = [-33.6, -15.6, 9.95], DOOR = 12.2;
const T = { w: -18.6, e: -12.05, n: 18.3, s: 22.7, top: 1.55 }, NE = { w: 11.4, e: 15.95, n: -30.6, s: -24.05, top: 1.5 };
const C = { w: -3.05, e: 9.4, n: -3.05, s: 9.4 }, R = { w: -7.1, e: 13.6, n: -7.1, s: 13.6, eave: -1.5, top: -0.55 }; // the court's walls, and the outside of the tiled ranges round it
const MASS = [[-14.6, 15.05, N, -21.6], [-14.6, E, -21.6, -18.6], [-21.6, E, -18.6, -15.05], [-19.6, E, -15.05, 2.95], [-14.6, E, 2.95, 9.95], [-16.1, E, 9.95, 14.4], [-14.1, E, 14.4, 24.95], [-10.1, E, 24.95, S]];
const inside = (u, v) => MASS.some(([a, z, n, s]) => u > a && u < z && v > n && v < s);
const COLORS = {
  buff: ['stone', '#DDD0B8'], carved: ['stone', '#CDBE9F'], band: ['brick', '#A06D5E'], flat: ['gravel', '#E4E5E1'], pave: ['stone', '#CFC1AC'], redPave: ['brick', '#B08072'], concrete2: ['stone', '#B9B3A8'],
  pane: ['plain', '#35424C'], dark: ['plain', '#2A2C2D'], bars: ['plain', '#5B6462'], letter: ['plain', '#4A4036'], water: ['plain', '#3F8FB0'], tileBlue: ['plain', '#2C5F86'], hedge: ['plain', '#4F6E3A'], frond: ['plain', '#6B8F45'], pot: ['stone', '#B7A78F'],
  banner: ['plain', '#5BB6CF'], white: ['plain', '#EFEDE6'], art1: ['plain', '#3D4F86'], art2: ['plain', '#C65A3A'], art3: ['plain', '#D9C27A'], beam: ['plain', '#4B4640'],
};
const LETTERS = { F: [[0, 0, 0, 5], [0, 5, 3, 5], [0, 2.5, 2.3, 2.5]], O: [[0, 0, 0, 5], [0, 5, 3, 5], [3, 5, 3, 0], [3, 0, 0, 0]], W: [[0, 5, 0.75, 0], [0.75, 0, 1.5, 3], [1.5, 3, 2.25, 0], [2.25, 0, 3, 5]], L: [[0, 0, 0, 5], [0, 0, 3, 0]], E: [[0, 0, 0, 5], [0, 5, 3, 5], [0, 2.5, 2.4, 2.5], [0, 0, 3, 0]], R: [[0, 0, 0, 5], [0, 5, 3, 5], [3, 5, 3, 2.5], [3, 2.5, 0, 2.5], [1.2, 2.5, 3, 0]], M: [[0, 0, 0, 5], [0, 5, 1.5, 2], [1.5, 2, 3, 5], [3, 5, 3, 0]], U: [[0, 5, 0, 0], [0, 0, 3, 0], [3, 0, 3, 5]], S: [[3, 5, 0, 5], [0, 5, 0, 2.5], [0, 2.5, 3, 2.5], [3, 2.5, 3, 0], [3, 0, 0, 0]] };
const side = (from, to, s) => { // s runs left to right as seen from outside, t out of the wall
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]), dx = (to[0] - from[0]) / len, dz = (to[1] - from[1]) / len;
  return { from, to, len, s, along: [dx, 0, dz], out: [-dz, 0, dx], p: (a, y, t = 0) => [from[0] + dx * a - dz * t, y, from[1] + dz * a + dx * t, a, y] };
};
const north = (v, a, b) => side([b, v], [a, v], (u) => b - u), south = (v, a, b) => side([a, v], [b, v], (u) => u - a);
const east = (u, a, b) => side([u, b], [u, a], (v) => b - v), west = (u, a, b) => side([u, a], [u, b], (v) => v - a);

export function buildFowler(mesh, d) {
  mesh.layers.brick.color = new THREE.Color('#B4806F'); mesh.layers.roof.color = new THREE.Color('#BC7458');
  for (const [name, [kind, hex]] of Object.entries(COLORS)) { const c = new THREE.Color(hex); mesh.layers[name] = { triangle: (...a) => mesh.triangle(...a.slice(0, 6), KIND[kind], c) }; }
  const b = builderFor(mesh, d);

  // ---- small parts, all placed on a side
  const quad = (f, l, s0, s1, y0, y1, t) => b.quad(l, f.p(s0, y0, t), f.p(s1, y0, t), f.p(s1, y1, t), f.p(s0, y1, t), f.out);
  const box = (f, l, s0, s1, y0, y1, t1, t0 = 0) => {
    quad(f, l, s0, s1, y0, y1, t1); if (t0 < 0) b.quad(l, f.p(s0, y0, t0), f.p(s1, y0, t0), f.p(s1, y1, t0), f.p(s0, y1, t0), f.out.map((q) => -q));
    for (const [s, k] of [[s0, -1], [s1, 1]]) b.quad(l, f.p(s, y0, t0), f.p(s, y0, t1), f.p(s, y1, t1), f.p(s, y1, t0), f.along.map((q) => q * k));
    for (const [y, k] of [[y0, -1], [y1, 1]]) b.quad(l, f.p(s0, y, t0), f.p(s1, y, t0), f.p(s1, y, t1), f.p(s0, y, t1), [0, k, 0]);
  };
  const arc = (f, s, y, r0, r1, n, layers, t = 0.05, full = 1) => { // wedges round an arch, or a whole ring with full = 2
    for (let i = 0; i < n * full; i++) { const a = (i / n) * Math.PI, e = ((i + 1) / n) * Math.PI, q = (r, g) => f.p(s - Math.cos(g) * r, y + Math.sin(g) * r, t); b.quad(layers[i % layers.length], q(r0, a), q(r1, a), q(r1, e), q(r0, e), f.out); }
  };
  const text = (f, words, s, y, e) => {
    let o = s - ((words.length * 4 - 1) * e) / 2;
    for (const c of words) { for (const [x0, y0, x1, y1] of LETTERS[c] ?? []) { const l = Math.hypot(x1 - x0, y1 - y0), i = (-(y1 - y0) / l) * 0.35, j = ((x1 - x0) / l) * 0.35, q = (x, z) => f.p(o + x * e, y + z * e, 0.1); b.quad('letter', q(x0 - i, y0 - j), q(x1 - i, y1 - j), q(x1 + i, y1 + j), q(x0 + i, y0 + j), f.out); } o += 4 * e; }
  };
  // One brick wall: dark courses, cream blocks up the corners named in `ends` (l, r), and a cream coping with an inner face down to `floor`
  const face = (f, y0, top, { holes = [], ends = '', floor = top - 0.4, cap = true } = {}) => {
    wall(b, 'brick', f.from, f.to, y0, cap ? top - 0.35 : top, holes);
    const ys = []; for (let y = Math.ceil(y0 / 0.9) * 0.9 + 0.3; y < top - 0.6; y += 0.9) if (y > -12.5 || y0 < -13) ys.push(y);
    stripes(b, 'band', f.from, f.to, ys, 0.11, holes);
    for (const [k, a, z] of [['l', 0, 0.75], ['r', f.len - 0.75, f.len]]) if (ends.includes(k)) for (let y = Math.max(y0, -16.2); y < top - 0.7; y += 0.9) quad(f, 'buff', a, z, y, y + 0.45, 0.05);
    if (cap) { box(f, 'buff', -0.1, f.len + 0.1, top - 0.35, top, 0.12, -0.45); if (floor < top - 0.4) b.quad('brick', f.p(0, floor, -0.45), f.p(f.len, floor, -0.45), f.p(f.len, top - 0.35, -0.45), f.p(0, top - 0.35, -0.45), f.out.map((q) => -q)); }
  };
  const ribbon = (at, w, y, h) => ({ at, y, w, h, depth: 0.3, fill: 'pane', reveal: 'buff', barLayer: 'bars', barWidth: 0.05, bars: { across: Math.max(2, Math.round(w / 1.6)), up: 1 } });
  const slit = (at, y) => ({ at, y, w: 0.8, h: 1.7, depth: 0.3, fill: 'pane', reveal: 'buff' });

  // ---- the flat white roof, in rectangles, round the court and the towers
  const us = [...new Set([...MASS.flatMap((m) => [m[0], m[1]]), R.w, R.e, T.e, NE.w])].sort((p, q) => p - q), vs = [...new Set([...MASS.flatMap((m) => [m[2], m[3]]), R.n, R.s, T.s, NE.n, NE.s])].sort((p, q) => p - q);
  for (let j = 0; j + 1 < vs.length; j++) { let run = null; for (let i = 0; i < us.length; i++) {
    const u = (us[i] + us[i + 1]) / 2, v = (vs[j] + vs[j + 1]) / 2, on = i + 1 < us.length && inside(u, v) && !(u > R.w && u < R.e && v > R.n && v < R.s) && !(u < T.e && v > 14.4 && v < T.s) && !(u > NE.w && v > NE.n && v < NE.s);
    if (on && run === null) run = us[i]; if (!on && run !== null) { b.flat('flat', rectangle(run, us[i], vs[j], vs[j + 1]), ROOF); run = null; }
  } }
  for (const [u, v] of [[21.5, -1], [20, 20], [-6, -22]]) b.box('concrete2', u - 1, u + 1, ROOF, -1.05, v - 1, v + 1);

  // ---- outside walls
  { const f = north(N, -14.6, 15.05); face(f, FOOT, TOP, { ends: 'lr', holes: [-11, -5.5, 0, 5.5].map((u) => ribbon(f.s(u), 3.2, -5.3, 1.7)) }); }
  face(west(-14.6, N, -18.6), FOOT, TOP, { ends: 'l', holes: [ribbon(6.5, 5, -5.3, 1.7)] });
  face(north(-18.6, -21.6, -14.6), FOOT, TOP, { ends: 'r' }); face(west(-21.6, -18.6, -15.05), FOOT, TOP, { ends: 'lr' }); face(south(-15.05, -21.6, -19.6), DECK - 0.2, TOP);
  const glazed = (at, y) => ({ at, y, w: 1.9, h: 3.1, arch: 'round', depth: 0.3, fill: 'dark', reveal: 'buff', frame: 0.2, frameLayer: 'buff', barLayer: 'bars', bars: { across: 2, up: 2 } });
  { const f = west(-19.6, -15.05, 2.95); face(f, DECK - 0.2, TOP, { ends: 'r', holes: [-12.5, -8, -5, -2].map((v) => glazed(f.s(v), DECK)) }); }
  face(south(2.95, -19.6, -14.6), DECK - 0.2, TOP, { ends: 'l', holes: [glazed(2.6, DECK)] }); face(west(-14.6, 2.95, 9.95), DECK - 0.2, TOP, { holes: [ribbon(3.5, 4, -4.8, 1.7)] }); face(north(9.95, -16.1, -14.6), DECK - 0.2, TOP);
  { const f = west(-14.1, T.s, 24.95); face(f, FOOT, TOP, { ends: 'r', holes: [slit(1.05, -9.2), slit(1.05, -5)] }); }
  face(south(24.95, -14.1, -10.1), FOOT, TOP, { ends: 'l' });
  { const f = west(-10.1, 24.95, S); face(f, FOOT, TOP, { ends: 'r', holes: [ribbon(3.6, 4.6, -4.3, 1.8)] }); }
  { const f = south(S, -10.1, E); face(f, FOOT, TOP, { ends: 'lr', holes: [ribbon(8.6, 14, -4.3, 1.8)] }); } // the long dark window under the coping
  { const f = east(E, -21.6, S); face(f, FOOT, TOP, { ends: 'lr', holes: [-15, -5, 5, 15, 25].map((v) => ribbon(f.s(v), 3.2, -4.3, 1.6)) }); }
  face(north(-21.6, 15.05, E), FOOT, TOP, { ends: 'l', holes: [{ ...ribbon(4, 4, -11.4, 3.2), fill: 'bars', barLayer: 'dark', bars: { across: 1, up: 6 } }, { ...ribbon(9.4, 3, -11.4, 3.2), fill: 'bars', barLayer: 'dark', bars: { across: 1, up: 6 } }] }); // the loading bay
  face(east(15.05, NE.s, -21.6), FOOT, TOP); face(east(15.05, N, NE.n), FOOT, TOP);

  // ---- towers: striped corners, paired arches under a tiled cap
  const pair = (s, top) => [-0.62, 0.62].map((o) => ({ at: s + o, y: top - 3.2, w: 0.85, h: 2.4, arch: 'round', depth: 0.3, fill: 'dark', reveal: 'buff', frame: 0.14, frameLayer: 'buff', barLayer: 'bars', barWidth: 0.04, bars: { across: 1, up: 6 } }));
  const tower = (Q, faces) => { for (const [f, y0, ends] of faces) face(f, y0, Q.top, { cap: false, ends, holes: f.len > 3 ? pair(f.long ?? f.len / 2, Q.top) : [] }); b.hipRoof(Q.w, Q.e, Q.n, Q.s, Q.top, 0.6, { overhang: 0.4, soffit: 'buff', fascia: 0.18 }); };
  const front = west(T.w, T.n, T.s), flank = south(T.s, T.w, T.e); // drawn whole; its east part stands inside the wall below the roof
  tower(T, [[front, FOOT, 'lr'], [north(T.n, T.w, T.e), FOOT, 'r'], [flank, FOOT, 'l'], [east(T.e, T.n, T.s), ROOF - 0.1, 'lr']]);
  tower(NE, [[east(NE.e, NE.n, NE.s), FOOT, 'lr'], [north(NE.n, NE.w, NE.e), ROOF - 0.1, ''], [south(NE.s, NE.w, NE.e), ROOF - 0.1, ''], [west(NE.w, NE.n, NE.s), ROOF - 0.1, '']]);
  face(south(NE.s, 15.05, NE.e), FOOT, ROOF, { cap: false }); face(north(NE.n, 15.05, NE.e), FOOT, ROOF, { cap: false });
  for (const [f, s] of [[front, 2.2], [flank, 2.6]]) { box(f, 'banner', s - 0.75, s + 0.75, -6.6, -1.95, 0.12, 0.02); for (let i = 0; i < 5; i++) quad(f, 'white', s - 0.45, s + 0.3 - (i % 2) * 0.35, -2.8 - i * 0.7, -2.5 - i * 0.7, 0.15); }
  quad(front, 'buff', 1.05, 3.35, -10.9, -7.2, 0.06); for (const y of [-8.1, -8.5]) quad(front, 'letter', 1.4, 3, y, y + 0.09, 0.09); for (const y of [-9.8, -9.1]) quad(front, 'carved', 1.05, 3.35, y, y + 0.05, 0.08);
  quad(front, 'dark', 1.5, 2.9, SUNK, SUNK + 2.4, 0.05); box(front, 'buff', 1.2, 3.2, SUNK + 2.4, SUNK + 2.75, 0.14);
  // the taller block between the tower and the door
  face(west(-17.1, 14.4, T.n), FOOT, -0.5, { ends: 'l' }); face(north(14.4, -17.1, -12.05), FOOT, -0.5, { ends: 'r' }); face(east(-12.05, 14.4, T.n), ROOF - 0.1, -0.5); b.flat('flat', rectangle(-17.1, -12.05, 14.4, T.n), -0.9);

  // ---- the entrance: an arched door in a cream front with the name, a round window over it
  { const f = west(-16.1, 9.95, 14.4), s = f.s(DOOR), y = -11.65, r = 1.2, spring = -9.4;
    face(f, FOOT, TOP, { holes: [{ at: s, y, w: 2 * r, h: spring + r - y, arch: 'round', depth: 0.35, fill: 'pane', reveal: 'buff', barLayer: 'dark', barWidth: 0.07, bars: { across: 4, up: 1 } }, { at: s, y: -5.5, w: 1.5, h: 1.5, depth: 0.3, fill: 'pane', reveal: 'buff' }] });
    for (const k of [-1, 1]) { const a = s + k * r, z = s + k * 1.95; quad(f, 'buff', Math.min(a, z), Math.max(a, z), y, spring, 0.05); }
    { const top = spring + r + 0.55, edge = (g) => { const c = Math.cos(g), h = Math.sin(g), m = Math.min(1.95 / Math.max(1e-6, Math.abs(c)), (top - spring) / Math.max(1e-6, h)); return f.p(s - c * m, spring + h * m, 0.05); }, corner = Math.atan2(top - spring, 1.95), stops = [...Array.from({ length: 13 }, (_, i) => (i / 12) * Math.PI), corner, Math.PI - corner].sort((p, q) => p - q);
      for (let i = 0; i + 1 < stops.length; i++) { const [g, e] = [stops[i], stops[i + 1]], q = (h) => f.p(s - Math.cos(h) * (r + 0.03), spring + Math.sin(h) * (r + 0.03), 0.05); b.quad('buff', q(g), edge(g), edge(e), q(e), f.out); } }
    arc(f, s, spring, r, 1.7, 13, ['buff', 'band'], 0.07); box(f, 'buff', s - 1.95, s + 1.95, -7.65, -6.35, 0.08); box(f, 'carved', s - 2.05, s + 2.05, -6.35, -6.15, 0.14);
    text(f, 'FOWLER MUSEUM', s, -7.15, 0.066); quad(f, 'letter', s - 0.9, s + 0.9, -7.45, -7.36, 0.1);
    quad(f, 'dark', s - r, s + r, spring - 0.12, spring + 0.02, -0.25);
    arc(f, s, -4.75, 0.72, 1.08, 10, ['buff'], 0.06, 2); arc(f, s, -4.75, 0.6, 0.74, 10, ['carved'], 0.07, 2); arc(f, s, -4.75, 0.3, 0.38, 8, ['bars'], -0.27, 2);
  }

  // ---- the terrace: brick walls with pictures along the entrance path, paving, and the arcaded pergola
  const [tw, tn, ts] = TER;
  { const f = south(ts, tw, -16.1); face(f, FOOT, RAIL, { ends: 'l', floor: DECK });
    [['art1', 3.2], ['art3', 5.6], ['art2', 8], ['art1', 10.4]].forEach(([l, s]) => { box(f, l, s - 0.6, s + 0.6, -9.7, -7.7, 0.1, 0.02); quad(f, 'white', s - 0.4, s + 0.25, -8.6, -8.05, 0.12); }); for (const s of [2, 6.8, 11.6, 15]) box(f, 'buff', s - 0.3, s + 0.3, -7.2, -6.85, 0.5); }
  face(west(tw, tn, ts), FOOT, RAIL, { ends: 'lr', floor: DECK, holes: spread(4, 2, 23).map((s) => ribbon(s, 3, -9.3, 1.7)) }); face(north(tn, tw, -21.6), FOOT, RAIL, { ends: 'r', floor: DECK });
  b.flat('pave', rectangle(tw, -19.6, tn, 2.95), DECK); b.flat('pave', rectangle(tw, -14.6, 2.95, ts), DECK);
  for (const v of [-13, -10.5, 0.4, 3.5, 6.5]) b.flat('redPave', rectangle(tw + 0.6, -20, v, v + 0.45), DECK + 0.02); for (const u of [-32.6, -27.5, -24.5, -20.6]) b.flat('redPave', rectangle(u, u + 0.45, tn + 0.6, ts - 0.6), DECK + 0.03);
  { const [w, e, n, s] = [-30.95, -21.05, -9.95, -0.05], k = 0.9, top = -2.2, arch = (at, depth) => ({ at, y: DECK, w: 2.04, h: 3.37, arch: 'round', depth, fill: null, reveal: 'buff', frame: 0.3, frameLayer: 'buff' });
    for (const [f, g] of [[north(n, w, e), south(n + k, w + k, e - k)], [south(s, w, e), north(s - k, w + k, e - k)], [west(w, n, s), east(w + k, n + k, s - k)], [east(e, n, s), west(e - k, n + k, s - k)]]) {
      wall(b, 'brick', f.from, f.to, DECK - 0.1, top - 0.3, [1.95, 4.95, 7.95].map((a) => arch(a, k))); wall(b, 'brick', g.from, g.to, DECK - 0.1, top - 0.3, [1.05, 4.05, 7.05].map((a) => ({ ...arch(a, 0), frame: 0 })));
      box(f, 'buff', 0, f.len, top - 0.3, top, 0.1, -k - 0.02);
    }
    for (const v of [-7.5, -5, -2.5]) b.box('beam', w + k, e - k, top - 0.45, top - 0.2, v - 0.12, v + 0.12, { bottom: true });
  }
  for (const [u, v] of [[-32.4, -13.8], [-32.4, 8.2], [-22, 8.2], [-17, 8.4]]) { b.box('pot', u - 0.4, u + 0.4, DECK, DECK + 0.75, v - 0.4, v + 0.4); b.box('hedge', u - 0.5, u + 0.5, DECK + 0.75, DECK + 1.7, v - 0.5, v + 0.5, { bottom: true }); }

  // ---- the cloister court: glazed arches below, tall arches above, all outlined in cream
  for (const f of [south(C.n, C.w, C.e), north(C.s, C.w, C.e), east(C.w, C.n, C.s), west(C.e, C.n, C.s)]) {
    const low = row(4, 0.5, f.len - 0.5, { y: YARD, w: 2.1, h: 3.9, arch: 'round', depth: 0.35, fill: 'dark', reveal: 'buff', frame: 0.28, frameLayer: 'buff', barLayer: 'bars', bars: { across: 3, up: 2 } });
    const high = row(6, 0.4, f.len - 0.4, { y: -6.3, w: 1.45, h: 3.6, arch: 'round', depth: 0.35, fill: 'pane', reveal: 'buff', frame: 0.2, frameLayer: 'buff', barLayer: 'bars', bars: { across: 2, up: 2 } });
    wall(b, 'brick', f.from, f.to, FOOT, R.eave, [...low, ...high]); stripes(b, 'band', f.from, f.to, [-7.7, -7.2, -2.3], 0.16); box(f, 'buff', 0, f.len, -6.72, -6.52, 0.12);
  }
  b.flat('pave', rectangle(C.w, C.e, C.n, C.s), YARD); { const m = [(C.w + C.e) / 2, (C.n + C.s) / 2], y = YARD;
    const cross = (a, k) => [[-a, -k], [-k, -k], [-k, -a], [k, -a], [k, -k], [a, -k], [a, k], [k, k], [k, a], [-k, a], [-k, k], [-a, k]].map(([u, v]) => [m[0] + u, m[1] + v]); // a square basin with stepped corners
    b.flat('redPave', cross(2.9, 2.2), y + 0.02); b.prism('buff', cross(2.3, 1.7), y, y + 0.7, { capLayer: 'carved' }); b.flat('tileBlue', cross(2, 1.45), y + 0.72); b.flat('water', cross(1.9, 1.38), y + 0.74);
    b.cylinder('carved', ...m, 0.3, y + 0.7, y + 1.5, { r1: 0.18, sides: 8 }); b.cylinder('carved', ...m, 0.25, y + 1.5, y + 1.8, { r1: 0.85, sides: 12 }); b.flat('water', circle(...m, 0.75, 12), y + 1.82); b.cylinder('carved', ...m, 0.14, y + 1.8, y + 2.2, { sides: 6 });
    for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const u = m[0] + i * 5.2, v = m[1] + j * 5.2; b.box('pot', u - 0.4, u + 0.4, y, y + 0.7, v - 0.4, v + 0.4); b.cylinder('beam', u, v, 0.12, y + 0.7, y + 2.6, { sides: 5 }); const star = Array.from({ length: 14 }, (_, k) => [u + Math.cos(k * 0.4488) * (k % 2 ? 0.45 : 1.4), v + Math.sin(k * 0.4488) * (k % 2 ? 0.45 : 1.4)]); b.pyramid('frond', star, y + 2.35, [u, y + 3.2, v]); b.flat('frond', star, y + 2.35, -1); }
  }
  // tiled ranges round it, flat along the middle, with a small tiled pavilion on each corner
  for (const f of [north(R.n, R.w, R.e), south(R.s, R.w, R.e), west(R.w, R.n, R.s), east(R.e, R.n, R.s)]) wall(b, 'brick', f.from, f.to, ROOF - 0.1, R.eave);
  const range = (P, a, z, c0, c1) => { // from a to z along, c0 to c1 across; P(along, across, y)
    const g = P(0, 1, 0)[0] ? [1, 0, 0] : [0, 0, 1], o0 = c0 - 0.35, o1 = c1 + 0.35, y0 = R.eave + 0.18, q = (l, p, r, y, x, n) => b.quad(l, [...P(a, p, y), a, 0], [...P(z, p, y), z, 0], [...P(z, r, x), z, Math.hypot(r - p, x - y)], [...P(a, r, x), a, Math.hypot(r - p, x - y)], n), k = (s, h) => [g[0] * s, h, g[2] * s];
    q('roof', o0, o0 + 1.5, y0, R.top, k(-1, 1)); q('roof', o1, o1 - 1.5, y0, R.top, k(1, 1)); q('flat', o0 + 1.5, o1 - 1.5, R.top, R.top, [0, 1, 0]);
    q('buff', o0, o0, R.eave, y0, k(-1, 0)); q('buff', o1, o1, R.eave, y0, k(1, 0)); q('buff', o0, c0, R.eave, R.eave, [0, -1, 0]); q('buff', o1, c1, R.eave, R.eave, [0, -1, 0]);
  };
  const alongU = (a, c, y) => [a, y, c], alongV = (a, c, y) => [c, y, a];
  range(alongU, C.w, C.e, R.n, C.n); range(alongU, C.w, C.e, C.s, R.s); range(alongV, C.n, C.s, R.w, C.w); range(alongV, C.n, C.s, C.e, R.e);
  for (const [w, e] of [[R.w, C.w], [C.e, R.e]]) for (const [n, s] of [[R.n, C.n], [C.s, R.s]]) { for (const f of [north(n, w, e), south(s, w, e), west(w, n, s), east(e, n, s)]) { wall(b, 'brick', f.from, f.to, ROOF - 0.1, 1.45); quad(f, 'buff', 0, f.len, 1.05, 1.25, 0.04); } b.hipRoof(w, e, n, s, 1.45, 0.55, { overhang: 0.38, soffit: 'buff', fascia: 0.18 }); }

  // ---- the sunken court below the path: glazed lower floor, planters with hedges, paving in a brick grid
  { const f = south(14.95, -30.95, -17.1), rail = -10.95; wall(b, 'brick', f.from, f.to, FOOT, rail, row(5, 0.6, f.len - 0.6, ribbon(0, 2.2, SUNK, 2.7))); box(f, 'buff', 0, f.len, -12.6, -12.3, 0.1);
    const g = north(13.85, -30.95, -17.1); wall(b, 'concrete2', g.from, g.to, FOOT, rail); b.flat('concrete2', rectangle(-30.95, -17.1, 13.85, 14.95), rail); b.box('hedge', -30.8, -17.3, rail, rail + 0.3, 13.95, 14.85); }
  b.box('concrete2', -31.7, -30.95, FOOT, -10.95, 13.85, 28); b.box('hedge', -31.65, -31, -10.95, -10.65, 14, 27.9);
  b.box('concrete2', -13.7, -13.05, FOOT, -10.8, 25, 35);
  b.flat('pave', rectangle(-31, -13.7, 14.95, 28), SUNK); for (const v of [17.6, 20.8, 24, 27]) b.flat('redPave', rectangle(-30.9, -18.7, v, v + 0.4), SUNK + 0.02); for (const u of [-28.5, -25.3, -22.1]) b.flat('redPave', rectangle(u, u + 0.4, 15, 28), SUNK + 0.03);
  // planters at the west and north foot; they also set the block grid
  for (const [w, e, n, s] of [[-33.98, tw, -9, 5], [-9, 9, -31.98, N]]) { b.box('concrete2', w, e, FOOT, -11.1, n, s); b.box('hedge', w, e, -11.1, -10.3, n, s); }
}

buildFowler.stairs = ['osm/way/819656034'];
buildFowler.grade = (u, v, h) => {
  const under = (a, c) => inside(a, c) || (a > TER[0] && a < -14 && c > TER[1] && c < TER[2]);
  if (under(u - 1, v - 1) && under(u + 1, v - 1) && under(u - 1, v + 1) && under(u + 1, v + 1)) return YARD - 0.1; // level ground inside, so the hill does not fill the rooms and the court
  if (v > 14.2 && v < 40 && u > -31.2 && u < (v < T.n ? -17.1 : v < T.s ? T.w : v < 24.95 ? -14.1 : -13.7)) return Math.min(h, SUNK - 0.1 + Math.max(0, v - 28) * 0.36); // the sunken court, and the bank up from it
  return v > 24.95 && v < 38 && u > -14 && u < -10.1 ? Math.max(-11.75, Math.min(h, -11.6)) : h; // the path between it and the south-west block
};

// Two floors of galleries round the court
buildFowler.interior = () => {
  const walls = [], run = (a, z, step, put) => { for (let s = a; s < z; s += step) put(s, Math.min(z, s + step - 1.4)); }; // the 1.4 m gaps are doorways
  for (const u of [R.w, R.e]) run(-30, 31, 7, (a, z) => walls.push([u, a, u, z])); for (const v of [R.n, R.s]) run(-18, 27, 7, (a, z) => walls.push([a, v, z, v]));
  for (const v of [-22, -14, 22]) run(-9, 27, 9, (a, z) => walls.push([a, v, z, v])); for (const u of [-13, 3, 21]) run(-30, 31, 8, (a, z) => { if (u !== 3 || z < R.n || a > R.s) walls.push([u, a, u, z]); }); run(-15, 9, 6, (a, z) => walls.push([-20, a, -20, z])); walls.push([-33, -3, -21.4, -3], [-10, 14.4, 27, 14.4]);
  return { floors: [-12, -7], walls };
};
