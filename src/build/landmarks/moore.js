// Moore Hall: a long brick range with two wings around a courtyard, paired arched windows over a striped stone and brick base,
// a gabled entrance bay on the east side and a broad stair up to the courtyard door on the west.
// Sources and guesses: research/way-422876599.md. Local metres: u east, v south, y absolute.
// The survey gives one flat roof at 16.74; the eaves (14.8), ridges (18.9), gable and low west bays here are read from the lidar.
import * as THREE from 'three';
import { KIND } from '../mesh.js';
import { rectangle, spread } from '../kit.js';
import { wall, stripes } from '../kit-walls.js';
import { builderFor } from '../buildings.js';

// The westernmost eave, northernmost eave and FOOT put the 1 m cell lines on whole metres in u, v and y. Walls stand a little
// outside a line or well inside a cell, so window recesses stay in the wall's own row.
const FOOT = -4.98, EAVE = 14.6, RISE = 4.1, OVER = 0.78, BAND = 5, SILL = 6.1, YARD = -0.58;
const E = 17.1, W = -0.9, X = 18.6, END = -23.9, LOW = -27.2, V = 37.2, RIDGE = 8.1, BAY = 7.7;
const WINGS = [[-31.1, -13.36, -22.2, -25.9, -19], [13.36, 31.1, 22.2, 18.9, 25.7]]; // north wall, south wall, ridge, low bay
const COLORS = {
  buff: ['stone', '#D6C5A6'], carved: ['stone', '#C6B28C'], band: ['brick', '#B07B6C'], pane: ['plain', '#43525F'], bars: ['plain', '#D6CDBB'], doors: ['plain', '#2F2C2A'],
  letter: ['plain', '#4A4036'], step: ['stone', '#CDC3B2'], redStep: ['brick', '#A06A5A'], retain: ['stone', '#D3C6AE'], urn: ['stone', '#BBA98A'], shrub: ['plain', '#56743F'],
};
const LETTERS = { M: [[0, 0, 0, 5], [0, 5, 1.5, 2], [1.5, 2, 3, 5], [3, 5, 3, 0]], O: [[0, 0, 0, 5], [0, 5, 3, 5], [3, 5, 3, 0], [3, 0, 0, 0]], R: [[0, 0, 0, 5], [0, 5, 3, 5], [3, 5, 3, 2.5], [3, 2.5, 0, 2.5], [1.2, 2.5, 3, 0]], E: [[0, 0, 0, 5], [0, 5, 3, 5], [0, 2.5, 2.4, 2.5], [0, 0, 3, 0]], H: [[0, 0, 0, 5], [3, 0, 3, 5], [0, 2.5, 3, 2.5]], A: [[0, 0, 1.5, 5], [1.5, 5, 3, 0], [0.7, 2, 2.3, 2]], L: [[0, 0, 0, 5], [0, 0, 3, 0]] };
const EAST = { floor: 0.62, rise: 0.16, run: 0.4, n: 7, rest: 20 }; // the risers at the ends of every landing stand on cell lines
const DOOR = { floor: YARD + 0.68, rest: -2, run: 0.5, n: 5 }, STAIR = { top: -14, n: 20, run: 0.4, half: 3, low: -3.88 };

const side = (from, to, s) => { // s runs left to right as seen from outside, t out of the wall
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]), dx = (to[0] - from[0]) / len, dz = (to[1] - from[1]) / len;
  return { from, to, len, s, along: [dx, 0, dz], out: [-dz, 0, dx], p: (a, y, t = 0) => [from[0] + dx * a - dz * t, y, from[1] + dz * a + dx * t, a, y] };
};
const north = (v, a, b) => side([b, v], [a, v], (u) => b - u), south = (v, a, b) => side([a, v], [b, v], (u) => u - a);
const east = (u, a, b) => side([u, b], [u, a], (v) => b - v), west = (u, a, b) => side([u, a], [u, b], (v) => v - a);

export function buildMoore(mesh, d) {
  mesh.layers.brick.color = new THREE.Color('#B9826F'); mesh.layers.roof.color = new THREE.Color('#B8735C');
  for (const [name, [kind, hex]] of Object.entries(COLORS)) { const c = new THREE.Color(hex); mesh.layers[name] = { triangle: (...a) => mesh.triangle(...a.slice(0, 6), KIND[kind], c) }; }
  const b = builderFor(mesh, d);

  // ---- small parts, all placed on a side
  const quad = (f, l, s0, s1, y0, y1, t) => b.quad(l, f.p(s0, y0, t), f.p(s1, y0, t), f.p(s1, y1, t), f.p(s0, y1, t), f.out);
  const box = (f, l, s0, s1, y0, y1, t1, t0 = 0) => {
    quad(f, l, s0, s1, y0, y1, t1);
    for (const [s, k] of [[s0, -1], [s1, 1]]) b.quad(l, f.p(s, y0, t0), f.p(s, y0, t1), f.p(s, y1, t1), f.p(s, y1, t0), f.along.map((q) => q * k));
    for (const [y, k] of [[y0, -1], [y1, 1]]) b.quad(l, f.p(s0, y, t0), f.p(s1, y, t0), f.p(s1, y, t1), f.p(s0, y, t1), [0, k, 0]);
  };
  const arch = (f, s, y, r0, r1, n, layers, t = 0.04) => { // a ring of wedges over an arch, in turn from the given layers
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI, e = ((i + 1) / n) * Math.PI, q = (r, g) => f.p(s - Math.cos(g) * r, y + Math.sin(g) * r, t); b.quad(layers[i % layers.length], q(r0, a), q(r1, a), q(r1, e), q(r0, e), f.out); }
  };
  const lozenge = (f, l, s, y, w, h, t) => b.quad(l, f.p(s - w, y, t), f.p(s, y - h, t), f.p(s + w, y, t), f.p(s, y + h, t), f.out);

  // ---- openings
  const G = { barLayer: 'bars', fill: 'pane', barWidth: 0.035 };
  const tall = (at) => ({ ...G, at, y: SILL + 0.1, w: 1.45, h: 5.9, arch: 'round', depth: 0.3, reveal: 'brick', bars: { across: 2, up: 5 } });
  const base = (at, y = 1.5, h = 2.4) => ({ ...G, at, y, w: 1.35, h, depth: 0.25, reveal: 'buff', bars: { across: 2, up: 2 } });
  const plain = (at, y) => ({ ...G, at, y, w: 1.35, h: 2.4, depth: 0.25, reveal: 'buff', bars: { across: 2, up: 3 } });
  const dress = (f, o, pair) => { // striped arch, patterned panel between the two floors, column between a pair
    const y = o.y + o.h - o.w / 2; arch(f, o.at, y, o.w / 2, o.w / 2 + 0.34, 9, ['buff', 'band']);
    quad(f, 'band', o.at - o.w / 2, o.at + o.w / 2, 8.75, 9.75, -0.2); lozenge(f, 'buff', o.at, 9.25, 0.5, 0.42, -0.18); lozenge(f, 'band', o.at, 9.25, 0.24, 0.2, -0.16);
    if (pair) { const s = o.at + 0.875; box(f, 'buff', s - 0.13, s + 0.13, SILL, y - 0.35, 0.1); box(f, 'carved', s - 0.19, s + 0.19, y - 0.35, y + 0.05, 0.14); }
  };
  // One side: striped base, patterned band, brick above, small arches under the eaves. `pairs` and `singles` are the centres of
  // the tall arched windows, `flats` those of an end wall's plain windows, `cellar` those with a window in the exposed foot.
  const face = (f, { pairs = [], singles = [], flats = [], cellar = [], door = null, foot = FOOT, top = EAVE, eaves = true }) => {
    const P = pairs.map(f.s), Q = singles.map(f.s), F = flats.map(f.s), pairAt = P.flatMap((s) => [s - 0.875, s + 0.875]);
    const clear = (s) => door === null || Math.abs(s - f.s(door)) > 2.1;
    const lows = [...[...pairAt, ...Q, ...F].filter(clear).map((s) => base(s)), ...cellar.map(f.s).map((s) => base(s, -2.7, 1.7))], highs = [...pairAt, ...Q].map(tall), flat = F.flatMap((s) => [plain(s, 6.5), plain(s, 10.4)]);
    wall(b, 'buff', f.from, f.to, foot, BAND, lows); wall(b, 'brick', f.from, f.to, BAND, top, [...highs, ...flat]);
    const ys = []; for (let y = foot < -2 && cellar.length ? -3.6 : -0.15; y < BAND - 0.4; y += 0.72) ys.push(y);
    stripes(b, 'band', f.from, f.to, ys, 0.3, [...lows, ...(door === null ? [] : [{ at: f.s(door), y: -1, w: 3.4, h: 5.4 }])]);
    highs.forEach((o, i) => dress(f, o, i < pairAt.length && i % 2 === 0));
    for (const o of flat) { box(f, 'buff', o.at - 0.85, o.at + 0.85, o.y - 0.2, o.y, 0.1); quad(f, 'buff', o.at - 0.85, o.at + 0.85, o.y + o.h, o.y + o.h + 0.35, 0.04); }
    belt(f);
    if (eaves) corbels(f, 0, f.len, () => top - 0.75);
  };
  const belt = (f) => {
    box(f, 'buff', 0, f.len, BAND, BAND + 0.18, 0.12); box(f, 'buff', 0, f.len, SILL - 0.18, SILL, 0.14); quad(f, 'carved', 0, f.len, BAND + 0.18, SILL - 0.18, 0.03);
    for (const s of spread(Math.max(2, Math.round(f.len / 0.85)), 0, f.len)) lozenge(f, 'band', s, (BAND + SILL) / 2, 0.36, 0.3, 0.05);
  };
  const corbels = (f, s0, s1, y) => { for (const s of spread(Math.max(2, Math.round((s1 - s0) / 0.8)), s0, s1)) arch(f, s, y(s), 0.24, 0.38, 4, ['buff']); };
  const portal = (f, at, floor) => { // carved stone frame around dark glazed doors
    const s = f.s(at), w = 1.1, y = floor + 3.3;
    quad(f, 'doors', s - w, s + w, floor, y, 0.05); for (const o of [-w, -0.04, w - 0.08]) quad(f, 'bars', s + o, s + o + 0.08, floor, y, 0.07); quad(f, 'bars', s - w, s + w, y - 0.95, y - 0.85, 0.08);
    for (const k of [-1, 1]) box(f, 'carved', Math.min(s + k * w, s + k * (w + 0.5)), Math.max(s + k * w, s + k * (w + 0.5)), floor - 0.3, y, 0.2);
    box(f, 'carved', s - w - 0.5, s + w + 0.5, y, y + 0.5, 0.2); box(f, 'buff', s - w - 0.7, s + w + 0.7, y + 0.5, y + 0.7, 0.3);
  };
  const name = (f, s, y, e) => { // MOORE HALL in small strokes, centred on s
    let o = s - (9 * 4 + 3) * e / 2;
    for (const c of 'MOORE HALL') { for (const [x0, y0, x1, y1] of LETTERS[c] ?? []) { const l = Math.hypot(x1 - x0, y1 - y0), i = (-(y1 - y0) / l) * 0.35, j = ((x1 - x0) / l) * 0.35, q = (x, z) => f.p(o + x * e, y + z * e, 0.07); b.quad('letter', q(x0 - i, y0 - j), q(x1 - i, y1 - j), q(x1 + i, y1 + j), q(x0 + i, y0 + j), f.out); } o += 4 * e; }
  };

  // ---- the long range
  const n = Array.from({ length: 6 }, (_, i) => 12 + i * 4.5);
  face(east(E, -V, -BAY), { pairs: n.map((v) => -v), singles: [-9.2] }); face(east(E, BAY, V), { pairs: n, singles: [9.2] });
  face(north(-V, W, E), { flats: [1.6, 4.4, 8.1, 11.8, 14.6], door: 8.1 }); face(south(V, W, E), { flats: [1.6, 4.4, 8.1, 11.8, 14.6], door: 8.1 });
  portal(north(-V, W, E), 8.1, -0.45); portal(south(V, W, E), 8.1, -0.6);
  face(west(W, WINGS[0][1], WINGS[1][0]), { pairs: [-7.9, 0, 7.9], singles: [-11.6, -3, 3, 11.6], door: 0 });
  face(west(W, -V, WINGS[0][0]), { singles: [-34.2] }); face(west(W, WINGS[1][1], V), { singles: [34.2], cellar: [34.2] });
  b.hipRoof(W, E, -V, V, EAVE, RISE, { overhang: OVER, soffit: 'buff', fascia: 0.2, ridge: 'z' });

  // ---- the two wings, each with a low bay at its west end
  for (const [v0, v1, r, l0, l1] of WINGS) {
    const pairs = spread(5, END, W), low = pairs.slice(0, 3).flatMap((u) => [u - 0.875, u + 0.875]);
    face(north(v0, END, W), { pairs, cellar: r < 0 ? low : low.slice(0, 2) }); face(south(v1, END, W), { pairs, cellar: r > 0 ? low : low.slice(0, 2) });
    for (const [a, z] of [[v0, l0], [l1, v1]]) face(west(END, a, z), { singles: [(a + z) / 2], cellar: [(a + z) / 2] });
    { const f = west(END, l0, l1); wall(b, 'brick', f.from, f.to, 12, EAVE); corbels(f, 0, f.len, () => EAVE - 0.75); }
    const c = (l0 + l1) / 2; face(west(LOW, l0, l1), { pairs: [c - 1.65, c + 1.65], cellar: [c - 1.65, c + 1.65], top: 12, eaves: false });
    for (const f of [north(l0, LOW, END), south(l1, LOW, END)]) { wall(b, 'buff', f.from, f.to, FOOT, BAND); wall(b, 'brick', f.from, f.to, BAND, 12); stripes(b, 'band', f.from, f.to, [-3.6, -2.88, -2.16, -1.44, -0.72, 0, 0.72, 1.44, 2.16, 2.88, 3.6, 4.32], 0.3); belt(f); }
    const o = END - 4.08, m0 = l0 - 0.4, m1 = l1 + 0.4; b.box('buff', o, END, 11.95, 12.1, m0, m1, { skip: 'top right', bottom: true }); // its lean-to roof
    b.quad('roof', [o, 12.1, m1, m1, 0], [o, 12.1, m0, m0, 0], [END, 12.75, m0, m0, 4.1], [END, 12.75, m1, m1, 4.1], [-0.2, 1, 0]);
    for (const [v, k] of [[l0, -1], [l1, 1]]) b.tri('buff', [o, 12.1, v + k * 0.4], [END, 12.1, v + k * 0.4], [END, 12.75, v + k * 0.4], [0, 0, k]);
    // its roof: hipped at the west end, running into the long roof along two valleys
    const y = EAVE + 0.2, t = y + RISE, a = END - OVER, z = W - OVER, n0 = v0 - OVER, n1 = v1 + OVER, h = a + (n1 - n0) / 2, k = Math.hypot(RISE, (n1 - n0) / 2);
    b.box('buff', a, z, EAVE, y, n0, n1, { skip: 'top right', bottom: true });
    b.quad('roof', [a, y, n1, a, 0], [z, y, n1, z, 0], [RIDGE, t, r, RIDGE, k], [h, t, r, h, k], [0, 1, 1]);
    b.quad('roof', [z, y, n0, z, 0], [a, y, n0, a, 0], [h, t, r, h, k], [RIDGE, t, r, RIDGE, k], [0, 1, -1]);
    b.tri('roof', [a, y, n0, n0, 0], [a, y, n1, n1, 0], [h, t, r, r, k], [-1, 1, 0]);
  }

  // ---- east entrance bay: striped base with the door, three deep arches on striped columns, a gable over them
  const f = east(X, -BAY, BAY), at = [-3.3, 0, 3.3].map(f.s), back = -0.55, spring = 10.7, R = 1.42, peak = 18.7;
  const windows = [-5.2, -3.1, 3.1, 5.2].map((v) => base(f.s(v), 1.7, 2.6));
  wall(b, 'buff', f.from, f.to, FOOT, BAND, windows); stripes(b, 'band', f.from, f.to, [-0.15, 0.57, 1.29, 2.01, 2.73, 3.45, 4.17], 0.3, [...windows, { at: f.s(0), y: -1, w: 3.4, h: 5.4 }]);
  wall(b, 'brick', f.from, f.to, BAND, EAVE, at.map((s) => ({ at: s, y: SILL, w: 2 * R, h: spring + R - SILL, arch: 'round', depth: -back, fill: 'brick', reveal: 'brick' })));
  for (const s of at) {
    arch(f, s, spring, R, R + 0.23, 13, ['buff', 'band']);
    box(f, 'carved', s - 1.02, s + 1.02, SILL, 9.1, back + 0.1, back); quad(f, 'pane', s - 0.72, s + 0.72, SILL + 0.15, 8.9, back + 0.12); for (const o of [-0.03, -0.4, 0.34]) quad(f, 'bars', s + o, s + o + 0.06, SILL + 0.15, 8.9, back + 0.14); for (const y of [7, 7.9]) quad(f, 'bars', s - 0.72, s + 0.72, y, y + 0.06, back + 0.14);
    arch(f, s, 9.1, 0, 0.72, 5, ['buff'], back + 0.08); arch(f, s, 9.1, 0.72, 1.02, 7, ['carved'], back + 0.1); lozenge(f, 'buff', s, 11, 0.3, 0.3, back + 0.05); quad(f, 'buff', s - 0.21, s + 0.21, 10.79, 11.21, back + 0.04);
  }
  for (const v of [-4.95, -1.65, 1.65, 4.95]) { const s = f.s(v); for (let i = 0; i < 9; i++) box(f, i % 2 ? 'band' : 'buff', s - 0.2, s + 0.2, SILL + i * 0.45, SILL + (i + 1) * 0.45, 0.16); box(f, 'carved', s - 0.3, s + 0.3, SILL + 4.05, spring + 0.05, 0.22); }
  belt(f); for (const s of spread(30, 0.2, f.len - 0.2)) quad(f, 'buff', s - 0.09, s + 0.09, BAND + 0.18, SILL - 0.18, 0.09);
  portal(f, 0, EAST.floor); name(f, f.s(-3.1) + 1.05, 0.9, 0.075);
  for (const w of [north(-BAY, E, X), south(BAY, E, X)]) { wall(b, 'buff', w.from, w.to, FOOT, BAND); wall(b, 'brick', w.from, w.to, BAND, EAVE + 0.1); stripes(b, 'band', w.from, w.to, [-0.15, 0.57, 1.29, 2.01, 2.73, 3.45, 4.17], 0.3); belt(w); }
  b.tri('brick', f.p(0, EAVE), f.p(f.len, EAVE), f.p(f.len / 2, peak), f.out);
  const rake = (peak - EAVE) / (f.len / 2), line = (s) => EAVE + (f.len / 2 - Math.abs(s - f.len / 2)) * rake; // the gable's slope
  corbels(f, 0.6, f.len - 0.6, (s) => line(s) - 0.85);
  box(f, 'pane', f.len / 2 - 0.2, f.len / 2 + 0.2, 15.2, 17, 0.03); box(f, 'buff', f.len / 2 - 0.5, f.len / 2 + 0.5, 14.8, 15.2, 0.3); arch(f, f.len / 2, 17, 0.2, 0.42, 5, ['buff']);
  for (const k of [-1, 1]) { // roof slopes with a stone edge under the tiles
    const e = k * (BAY + 0.5), y = EAVE - 0.5 * rake, up = 0.2, o = X + 0.45, inn = E + OVER - 0.2, l = Math.hypot(e, peak - y), q = (x, v, h, c, g) => [x, h, v, c, g];
    b.quad('roof', q(o, e, y + up, o, 0), q(inn, e, y + up, inn, 0), q(RIDGE + 0.4, 0, peak + up, RIDGE, l), q(o, 0, peak + up, o, l), [0, 1, k]);
    b.quad('buff', q(o, e, y), q(X - 0.02, e, y), q(X - 0.02, 0, peak), q(o, 0, peak), [0, -1, -k]); b.quad('buff', q(o, e, y), q(o, 0, peak), q(o, 0, peak + up), q(o, e, y + up), [1, 0, 0]);
    b.quad('buff', q(o, e, y), q(E, e, y), q(E, e, y + up), q(o, e, y + up), [0, 0, k]); b.quad('buff', q(o, e, y), q(E, e, y), q(E, k * BAY, y), q(o, k * BAY, y), [0, -1, 0]);
  }
  // its steps, between low side walls
  const steps = EAST, tread = (l, u0, u1, y, v0, v1, skip) => b.box(l, u0, u1, FOOT, y, v0, v1, { skip });
  tread('step', X, steps.rest, steps.floor, -2, 2, 'left'); for (let i = 1; i < steps.n; i++) tread('step', steps.rest + (i - 1) * steps.run, steps.rest + i * steps.run, steps.floor - i * steps.rise, -2, 2, 'left');
  for (const v of [-3, 2]) { tread('buff', X, 21, steps.floor + 0.35, v, v + 1, 'left'); tread('buff', 21, 22.4, 0, v, v + 1, 'left'); }

  // ---- courtyard: door steps, path, the broad stair with its walls, and the wall holding up the lawn
  portal(west(W, WINGS[0][1], WINGS[1][0]), 0, DOOR.floor); name(west(W, WINGS[0][1], WINGS[1][0]), 13.36, DOOR.floor + 3.42, 0.05);
  tread('step', DOOR.rest, W, DOOR.floor, -2, 2, 'right'); for (let i = 1; i < DOOR.n; i++) tread('step', DOOR.rest - i * DOOR.run, DOOR.rest - (i - 1) * DOOR.run, DOOR.floor - (i * 0.68) / DOOR.n, -2, 2, 'right');
  for (const v of [-3, 2]) { tread('buff', -3, W, DOOR.floor + 0.3, v, v + 1, 'right'); b.box('urn', -2.85, -2.15, DOOR.floor + 0.3, DOOR.floor + 0.95, v + 0.15, v + 0.85); b.box('shrub', -2.95, -2.05, DOOR.floor + 0.95, DOOR.floor + 1.5, v + 0.05, v + 0.95, { bottom: true }); }
  tread('step', STAIR.top, DOOR.rest - (DOOR.n - 1) * DOOR.run, YARD, -3, 3, 'right');
  const rise = (YARD - STAIR.low) / STAIR.n; for (let i = 1; i < STAIR.n; i++) tread('redStep', STAIR.top - i * STAIR.run, STAIR.top - (i - 1) * STAIR.run, YARD - i * rise, -STAIR.half, STAIR.half, 'right');
  for (const v of [-4, 3]) for (let i = 0; i < 4; i++) tread('retain', -16 - i * 2 + (i === 3 ? 0.4 : 0), -14 - i * 2, YARD + 0.35 - i * 0.6, v, v + 1, 'right');
  for (const [v0, v1] of [[WINGS[0][1], -4], [4, WINGS[1][0]]]) { b.box('retain', -21.6, -20.9, FOOT, -1.95, v0, v1); b.box('buff', -21.7, -20.8, -1.95, -1.8, v0, v1, { bottom: true }); }
}

buildMoore.stairs = ['osm/way/1027117303'];
buildMoore.grade = (u, v, h) => {
  if (u > X && u < 23 && Math.abs(v) < 3.5) return Math.min(h, -0.55);
  if (u > W || u < -43 || Math.abs(v) > 13.3) return h;
  if (u < (Math.abs(v) > 4 ? -20.3 : -21)) return Math.min(h, STAIR.low - 0.02); // level ground at the foot of the lawn wall; also takes out the mapped stair's long ramp
  if (Math.abs(v) > (u > STAIR.top ? 2.6 : 4)) return u > -20 ? Math.max(h, Math.min(-0.65, -2.3 + (u + 20) * 0.14)) : h;
  return Math.min(h, (u > STAIR.top ? YARD : YARD - (STAIR.top - u) * 0.41) - 0.7); // the ground stays under the steps
};

// Floors behind the windows, a corridor down the long range and each wing, rooms on both sides
buildMoore.interior = () => {
  const walls = [], run = (a, z, step, put) => { for (let s = a; s < z; s += step) put(s, Math.min(z, s + step - 1.4)); }; // the 1.4 m gaps are doorways
  for (const u of [6.5, 9.5]) run(-36, 36, 6, (a, z) => walls.push([u, a, u, z]));
  for (let v = -30; v <= 30; v += 7.5) walls.push([W, v, 6.5, v], [9.5, v, E, v]);
  for (const [v0, v1, r] of WINGS) { for (const v of [r - 1.5, r + 1.5]) run(-23, -1, 5.5, (a, z) => walls.push([a, v, z, v])); for (const u of [-18, -11, -4]) walls.push([u, v0, u, r - 1.5], [u, r + 1.5, u, v1]); }
  return { floors: [-3, 1, 6, 10, 15], walls };
};
