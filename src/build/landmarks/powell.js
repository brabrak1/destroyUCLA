// Powell Library, from the 2023 lidar and photos (research/way-422876626.md): a gabled front range holding the Main
// Reading Room, the entrance block with its two turrets, a two-stage octagonal tower, a lower octagonal rotunda behind
// it, two wings running south and the 1990s rear between them. The front faces north (-z), to Royce.
import * as THREE from 'three';
import { KIND } from '../mesh.js';
import { circle, rectangle, spread } from '../kit.js';
import { wall, banded, stripes } from '../kit-walls.js';
import { builderFor } from '../buildings.js';

const LOW = -2.48; // foot of every wall; the 1 m cells then have their tops at .5, where the floors are
// The foot of the steps (v -36.93) and the window-well kerbs (u -32.93) set the cell grid 5 cm off the whole metres: walls on
// whole metres then fill their cell, but keep the face just inside it (a face exactly on a cell's edge hides window recesses).
const CU = 1.05, TV = -22.2; // the tower's centre; the entrance, link and rotunda share its axis
const K = Math.tan(Math.PI / 8), oct = (cv, a, u = CU) => circle(u, cv, a / Math.cos(Math.PI / 8), 8, Math.PI / 8); // a = centre to flat side
const COLORS = { buff: ['stone', '#D2C3A8'], band: ['brick', '#A06854'], dark: ['brick', '#A07766'], step: ['brick', '#97604F'], lantern: ['plain', '#6F9C98'], red: ['plain', '#7A3B2E'], redColumn: ['plain', '#6E3A35'], carved: ['stone', '#C2AE8A'], pane: ['plain', '#566779'], plaster: ['stone', '#D6C39A'], boards: ['stone', '#8A5A4C'], inner: ['brick', '#C79A86'] };

// One side of the building. s runs left to right as seen from outside, t out of the wall. N, S, E, W sides take real u or v positions.
const side = (from, to, s = (x) => x) => {
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]), dx = (to[0] - from[0]) / len, dz = (to[1] - from[1]) / len;
  return { from, to, len, s, out: [-dz, 0, dx], p: (a, y, t = 0) => [from[0] + dx * a - dz * t, y, from[1] + dz * a + dx * t, a, y] };
};
const N = (v, a, b) => side([b, v], [a, v], (u) => b - u), S = (v, a, b) => side([a, v], [b, v], (u) => u - a);
const E = (u, a, b) => side([u, b], [u, a], (v) => b - v), W = (u, a, b) => side([u, a], [u, b], (v) => v - a);

// Fitted to the 1 m cells, whose rows start at v -36.98, -35.98 and -34.98: the fourth riser stays in the first row (or its tread
// hangs after a blast) and the ninth starts in the third (or the second row is too tall a step to walk up). The cheek caps set that grid.
const STEPS = { n: 10, top: 1.49, run: 0.245, v0: -36.93, v1: -36.93 + 9 * 0.245, cheek: -36.9 };
export function buildPowell(mesh, d) {
  mesh.layers.brick.color = new THREE.Color('#BD8A76'); mesh.layers.roof.color = new THREE.Color('#AC7D6D'); mesh.layers.gravel.color = new THREE.Color('#949891');
  for (const [name, [kind, hex]] of Object.entries(COLORS)) { const c = new THREE.Color(hex); mesh.layers[name] = { triangle: (...a) => mesh.triangle(...a.slice(0, 6), KIND[kind], c) }; }
  const b = builderFor(mesh, d);

  // --- small parts, all placed on a side ---
  const quad = (f, layer, s0, s1, y0, y1, t) => b.quad(layer, f.p(s0, y0, t), f.p(s1, y0, t), f.p(s1, y1, t), f.p(s0, y1, t), f.out);
  const box = (f, layer, s0, s1, y0, y1, t1, t0 = -0.05) => {
    const along = [f.p(1, 0)[0] - f.p(0, 0)[0], 0, f.p(1, 0)[2] - f.p(0, 0)[2]], back = along.map((v) => -v);
    quad(f, layer, s0, s1, y0, y1, t1);
    for (const [s, n] of [[s0, back], [s1, along]]) b.quad(layer, f.p(s, y0, t0), f.p(s, y0, t1), f.p(s, y1, t1), f.p(s, y1, t0), n);
    for (const [y, n] of [[y0, [0, -1, 0]], [y1, [0, 1, 0]]]) b.quad(layer, f.p(s0, y, t0), f.p(s1, y, t0), f.p(s1, y, t1), f.p(s0, y, t1), n);
  };
  const shape = (f, layer, pts, t = 0) => { for (const q of THREE.ShapeUtils.triangulateShape(pts.map(([x, y]) => new THREE.Vector2(x, y)), [])) b.tri(layer, ...q.map((i) => f.p(pts[i][0], pts[i][1], t)), f.out); };
  // Arch stones: n of them, layers taken in turn
  const arch = (f, s, y, r0, r1, n, layers, t = 0.07) => {
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI, e = ((i + 1) / n) * Math.PI, q = (r, g) => f.p(s - Math.cos(g) * r, y + Math.sin(g) * r, t); b.quad(layers[i % layers.length], q(r0, a), q(r1, a), q(r1, e), q(r0, e), f.out); }
  };
  const column = (f, layer, s, y0, y1, r, t, sides = 6, cap = 'buff') => {
    const [x, , z] = f.p(s, 0, t), h = Math.min(0.5, r * 1.6); b.cylinder(layer, x, z, r, y0, y1 - h, { sides, cap: false });
    box(f, cap, s - r * 1.4, s + r * 1.4, y1 - h, y1, t + r * 1.4, t - r * 1.4); box(f, cap, s - r * 1.3, s + r * 1.3, y0, y0 + h * 0.5, t + r * 1.3, t - r * 1.3);
  };
  const star = (f, s, y, r = 0.55) => shape(f, 'buff', Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8, q = i % 2 ? r * 0.55 : r; return [s + Math.cos(a) * q, y + Math.sin(a) * q]; }), 0.06);
  const zigzag = (f, s0, s1, y0, y1, step = 0.8) => { // corbelled brick zigzag with a stone stud in every notch
    const n = Math.max(1, Math.round((s1 - s0) / step)), w = (s1 - s0) / n, h = 0.2;
    for (let i = 0; i < n; i++) {
      const a = s0 + i * w, m = a + w / 2, e = a + w;
      for (const [p, y, q, z] of [[a, y0, m, y1], [m, y1, e, y0]]) b.quad('band', f.p(p, y - h, 0.08), f.p(q, z - h, 0.08), f.p(q, z, 0.08), f.p(p, y, 0.08), f.out);
      quad(f, 'buff', m - 0.09, m + 0.09, y0 - 0.05, y0 + 0.13, 0.07);
    }
  };
  // Along a gable: a stone moulding under the tiles, and small arches on corbels stepping up below it. g: { s, half, y (eaves), top }
  const rake = (f, g, { arches = 0, inset = 1, r = 0.3, drop = 0.5, h = 0.4, t = 0.28, layers = ['buff', 'band', 'buff'] } = {}) => {
    const k = (g.top - g.y) / g.half;
    for (const m of [-1, 1]) {
      const A = [g.s + m * g.half, g.y - 0.06], B = [g.s, g.top - 0.06], n = [0, -1, 0];
      b.quad('buff', f.p(A[0], A[1] - h, t), f.p(B[0], B[1] - h, t), f.p(...B, t), f.p(...A, t), f.out); b.quad('buff', f.p(A[0], A[1] - h, 0), f.p(B[0], B[1] - h, 0), f.p(B[0], B[1] - h, t), f.p(A[0], A[1] - h, t), n);
    }
    if (!arches) return;
    const w = ((g.half - inset) * 2) / arches;
    for (let i = 0; i < arches; i++) {
      const s = g.s - g.half + inset + w * (i + 0.5), y = g.top - k * (Math.abs(s - g.s) + w / 2) - h - drop + 0.2 - r;
      arch(f, s, y, r, Math.min(w / 2, r + 0.13), 4, layers); if (i || 1) box(f, 'buff', s - w / 2 - 0.07, s - w / 2 + 0.07, y - 0.35, y + 0.05, 0.12); if (i === arches - 1) box(f, 'buff', s + w / 2 - 0.07, s + w / 2 + 0.07, y - 0.35, y + 0.05, 0.12);
    }
  };
  const gable = (f, g, layer = 'brick') => b.tri(layer, f.p(g.s - g.half, g.y), f.p(g.s + g.half, g.y), f.p(g.s, g.top), f.out);
  // A sloping or level sheet over a plan outline; height(u, v). ridge: which way the ridge runs, for the lie of the tiles
  const sheet = (layer, pts, height, ridge = 'x') => {
    for (const q of THREE.ShapeUtils.triangulateShape(pts.map(([x, z]) => new THREE.Vector2(x, z)), [])) b.tri(layer, ...q.map((i) => { const [x, z] = pts[i]; return ridge === 'x' ? [x, height(x, z), z, x, z * 1.09] : [x, height(x, z), z, z, x * 1.07]; }), [0, 1, 0]);
  };
  const walls = (f, zones, o = []) => banded(b, zones, f.from, f.to, o.map((q) => ({ barWidth: 0.035, ...q, fill: q.fill === undefined ? 'pane' : q.fill, at: f.s(q.at) })));
  const lines = (f, ys, o = [], layer = 'band', h = 0.13) => stripes(b, layer, f.from, f.to, ys, h, o.map((q) => ({ ...q, at: f.s(q.at) })));
  const bandsAt = spread(9, 2.65, 7.15).map((y) => y - 0.06);

  // --- openings ---
  const tall = (at) => ({ at, y: 10.3, w: 2.1, h: 5.3, arch: 'round', depth: 0.6, reveal: 'brick', bars: { across: 4, up: 7 } });
  const square = (at) => ({ at, y: 4.2, w: 0.9, h: 2.1, depth: 0.35, reveal: 'buff', bars: { across: 2, up: 2 } });
  const vent = (at) => ({ at, y: 1.6, w: 0.85, h: 0.95, depth: 0.3, reveal: 'buff', bars: { across: 2 } });
  const crown = (f, o, wide = 0.42, n = 13) => { // banded arch head with a block at each foot
    const s = f.s(o.at), y = o.y + o.h - o.w / 2, r = o.w / 2; arch(f, s, y, r, r + wide, n, ['buff', 'band']);
    for (const m of [-1, 1]) quad(f, 'buff', s + (m > 0 ? r : -r - wide), s + (m > 0 ? r + wide : -r), y - wide, y, 0.07);
  };
  // The stone gallery below the great windows: brick niches between little columns. spans: [from, to, count]; piers: positions
  const gallery = (f, spans, piers) => {
    const o = spans.flatMap(([a, e, n]) => spread(n, a, e).map((at) => ({ at, y: 7.75, w: ((e - a) / n) * 0.77, h: 1.95, arch: 'round', depth: 0.4, reveal: 'buff', fill: 'brick' })));
    walls(f, [[7.5, 10.1, 'buff']], o);
    for (const [a, e, n] of spans) for (let i = 1; i < n; i++) column(f, 'buff', f.s(a + ((e - a) * i) / n), 7.7, 9.3, 0.11, 0.05);
    for (const u of piers) { // a stone pier with a patterned panel under a little gable
      const s = f.s(u); box(f, 'buff', s - 0.55, s + 0.55, 7.55, 9.95, 0.16); quad(f, 'band', s - 0.27, s + 0.27, 7.95, 9.1, 0.18); arch(f, s, 9.1, 0, 0.27, 4, ['band'], 0.18);
      for (let y = 8.05; y < 9.1; y += 0.27) for (const m of [-1, 1]) b.tri('buff', f.p(s, y, 0.2), f.p(s + m * 0.24, y + 0.13, 0.2), f.p(s, y + 0.13, 0.2), f.out);
      shape(f, 'buff', [[s - 0.7, 9.95], [s + 0.7, 9.95], [s, 10.55]], 0.24); 
    }
    box(f, 'buff', 0, f.len, 7.38, 7.6, 0.2); box(f, 'buff', 0, f.len, 9.98, 10.22, 0.22);
  };

  // --- front range: gabled, eaves 18.8, ridge 23.0 at v -22.5 ---
  const X0 = -32, X1 = 34, frontZones = [[LOW, 2.6, 'buff'], [2.6, 7.5, 'buff']], topOf = 18.8, R = 4.2 / 9.5;
  for (const [f, m] of [[N(-32, CU + 9.25, X1), 1], [N(-32, X0, CU - 9.25), -1]]) {
    const at = (u) => CU + m * (u - CU), pair = [12.8, 15.9, 20.2, 23.3, 27.6, 30.7].map(at), three = [13.9, 21.4, 28.8].map(at), stops = [18.05, 25.45].map(at);
    const low = three.flatMap((u) => [-1.6, 0, 1.6].flatMap((k) => [square(u + k), vent(u + k)]));
    walls(f, frontZones, low); lines(f, bandsAt, low); box(f, 'buff', 0, f.len, 2.5, 2.66, 0.12);
    gallery(f, [[11.15, 17.4, 6], [18.7, 24.8, 6], [26.1, 32.2, 6]].map(([a, e, n]) => (m > 0 ? [a, e, n] : [at(e), at(a), n])), [10.8, 18.05, 25.45, m > 0 ? 33.4 : 33.5].map(at));
    const big = pair.map(tall); walls(f, [[10.1, topOf, 'brick']], big); big.forEach((o) => crown(f, o));
    for (let i = 0; i < 6; i += 2) star(f, f.s((pair[i] + pair[i + 1]) / 2), 16.75);
    for (const u of stops) box(f, 'brick', f.s(u) - 0.45, f.s(u) + 0.45, 10.2, 18.2, 0.12);
    zigzag(f, 0.1, f.len - 0.1, 17.35, 18.0); box(f, 'buff', 0, f.len, 18.22, 18.6, 0.3); lines(f, [18.05], [], 'buff', 0.1);
  }
  for (const f of [E(X1, -32, -13), W(X0, -32, -13)]) { // the two gable ends
    const m = -22.5, g = { s: f.s(m), half: 9.5, y: topOf, top: 23 }, low = [-1.9, 0, 1.9].flatMap((k) => [{ ...square(m + k), w: 1 }, vent(m + k)]);
    walls(f, frontZones, low); lines(f, bandsAt, low); box(f, 'buff', 0, f.len, 2.5, 2.66, 0.12); gallery(f, [[-30.9, -14.1, 16]], [-31.4, -13.6]);
    const big = [-2.75, 0, 2.75].map((k) => ({ ...tall(m + k), y: 10.35, h: 5.5, depth: 0.9 }));
    walls(f, [[10.1, topOf, 'brick']], big); big.forEach((o) => crown(f, o, 0.4)); for (const k of [-1.375, 1.375]) column(f, 'buff', f.s(m + k), 10.25, 14.85, 0.3, 0, 8);
    for (const k of [-6, 6]) star(f, f.s(m + k), 16.7); gable(f, g); rake(f, g, { arches: 19, inset: 0.9 });
  }
  const north = (u, v) => topOf + R * (v + 32), south = (u, v) => topOf + R * (-13 - v);
  for (const m of [-1, 1]) {
    const end = m < 0 ? X0 - 0.5 : X1 + 0.5, u = (k) => CU + m * k, well = m < 0 ? -9.7 : 12;
    sheet('roof', [[end, -32.5], [u(9.25), -32.5], [u(9.25), -28.83], [u(7.21), -27.43], [u(8.8), TV - 8.8 * K], [u(8.8), -22.5], [end, -22.5]], north);
    sheet('roof', [[end, -22.5], [u(8.8), -22.5], [u(8.8), TV + 8.8 * K], [u(4.72), -14.48], [u(6), -13.23], [u(6), -13], [well, -13], [well, -12.5], [end, -12.5]], south);
    // the entrance block's own roof runs back into the tower
    sheet('roof', [[CU, -33.8], [u(9.25), -33.8], [u(9.25), -28.83], [u(7.21), -27.43], [u(8.8 * K), -31], [CU, -31]], (x) => 23 - (2.8 / 9.25) * Math.abs(x - CU), 'z');
    const f = m < 0 ? W(CU - 9.25, -33.5, -28.83) : E(CU + 9.25, -33.5, -28.83); walls(m < 0 ? W(CU - 9.25, -33.5, -32) : E(CU + 9.25, -33.5, -32), [[LOW, 7.5, 'buff'], [7.5, 10.1, 'buff'], [10.1, 20.2, 'brick']]);
    b.tri('brick', f.p(f.s(-32), topOf), f.p(f.s(-32), 20.2), f.p(f.s(-28.83), 20.2), f.out);
  }

  // --- entrance block ---
  {
    const f = N(-33.5, CU - 9.25, CU + 9.25), at = (k) => CU + k, g = { s: 9.25, half: 9.25, y: 20.2, top: 23 };
    const doorway = { at: CU, y: 1.45, w: 4.04, h: 6.45, arch: 'round', depth: 0.5, fill: 'carved', reveal: 'buff' };
    const twins = [-5.72, -4.52, 4.52, 5.72].map((k) => ({ at: at(k), y: 4, w: 0.9, h: 2.6, arch: 'round', depth: 0.4, reveal: 'buff', bars: { across: 2, up: 3 } }));
    walls(f, [[LOW, 9.95, 'buff']], [doorway, ...twins]); lines(f, bandsAt, [doorway, ...twins]);
    twins.forEach((o) => arch(f, f.s(o.at), 6.15, 0.45, 0.6, 5, ['buff', 'carved'])); for (const k of [-5.12, 5.12]) column(f, 'buff', f.s(at(k)), 4, 6.2, 0.1, 0.02);
    for (const m of [-1, 1]) for (let i = 0; i < 5; i++) { // patterned stone and brick panels
      const s = f.s(at(m * (3.05 + i * 0.93))), l = s - 0.34; quad(f, 'band', l, l + 0.68, 7.75, 9.15, 0.05); arch(f, s, 9.15, 0, 0.34, 4, ['band'], 0.05); arch(f, s, 9.15, 0.34, 0.47, 5, ['band', 'buff'], 0.06);
      for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) { const x = l + 0.12 + c * 0.22, y = 7.9 + r * 0.27; if (i % 2) { if ((r + c) % 2) quad(f, 'buff', x - 0.1, x + 0.1, y - 0.12, y + 0.12, 0.07); } else shape(f, 'buff', [[x - 0.1, y], [x, y - 0.13], [x + 0.1, y], [x, y + 0.13]], 0.07); }
      if (i) column(f, 'buff', f.s(at(m * (2.585 + i * 0.93))), 7.62, 9.35, 0.08, 0.06);
    }
    box(f, 'buff', 0, f.len, 7.38, 7.6, 0.18); box(f, 'buff', 0, f.len, 9.95, 10.2, 0.22);
    // three great arches with free-standing columns between them
    const great = [-3.35, 0, 3.35].map((k) => ({ at: at(k), y: 10.2, w: 2.7, h: 6.2, arch: 'round', depth: 1, reveal: 'brick', bars: { across: 5, up: 7 } }));
    walls(f, [[9.95, 20.2, 'brick']], great); gable(f, g);
    great.forEach((o, i) => { arch(f, f.s(o.at), 15.05, 1.35, 1.42, 12, ['band'], 0.12); arch(f, f.s(o.at), 15.05, 1.42, 2.12, 11, ['buff', 'carved', 'buff'], i === 1 ? 0.11 : 0.09); });
    for (const m of [-1, 1]) { const s = f.s(at(m * 5.08)); box(f, 'buff', s - 0.4, s + 0.4, 14.45, 15.05, 0.12); column(f, 'buff', f.s(at(m * 1.675)), 10.2, 15.1, 0.32, 0.02, 10); }
    // rose window
    const disc = (r, y, t, layer, s = 9.25, n = 20) => shape(f, layer, circle(s, y, r, n), t);
    disc(1.12, 19.2, 0.08, 'buff'); disc(0.6, 19.2, 0.1, 'shadow'); for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6, c = Math.cos(a), q = Math.sin(a), w = 0.035; disc(0.12, 19.2 + q * 0.86, 0.1, 'shadow', 9.25 + c * 0.86, 6);
      shape(f, 'buff', [[9.25 + q * w, 19.2 - c * w], [9.25 + c * 0.6 + q * w, 19.2 + q * 0.6 - c * w], [9.25 + c * 0.6 - q * w, 19.2 + q * 0.6 + c * w], [9.25 - q * w, 19.2 + c * w]], 0.12);
    }
    disc(0.15, 19.2, 0.13, 'buff', 9.25, 8); rake(f, g, { arches: 15, inset: 2.3, r: 0.27, drop: 0.45, h: 0.5, layers: ['buff', 'carved', 'buff'] });
    // buttress piers and turrets
    for (const m of [-1, 1]) {
      const s = f.s(at(m * 8.15)), l = s - 1, r = s + 1;
      box(f, 'buff', s - 1.3, s + 1.3, LOW, 7.5, 0.5); for (const y of bandsAt) box(f, 'band', s - 1.31, s + 1.31, y, y + 0.13, 0.52); box(f, 'buff', s - 1.4, s + 1.4, 7.38, 7.62, 0.62);
      box(f, 'buff', s - 1.2, s + 1.2, 7.6, 10.1, 0.45); quad(f, 'band', s - 0.32, s + 0.32, 7.95, 9.1, 0.47); arch(f, s, 9.1, 0, 0.32, 5, ['band'], 0.47); for (let y = 8.05; y < 9.1; y += 0.27) for (const e of [-1, 1]) b.tri('buff', f.p(s, y, 0.49), f.p(s + e * 0.28, y + 0.13, 0.49), f.p(s, y + 0.13, 0.49), f.out);
      box(f, 'buff', s - 1.25, s + 1.25, 9.95, 10.15, 0.55); shape(f, 'buff', [[s - 0.85, 10.15], [s + 0.85, 10.15], [s, 10.8]], 0.5);
      box(f, 'brick', l, r, 10.1, 16.5, 0.35); quad(f, 'shadow', s - 0.09, s + 0.09, 14.2, 15.3, 0.37);
      for (let y = 10.3, i = 0; y < 16.3; y += 0.52, i++) { const w = i % 2 ? 0.45 : 0.25; box(f, 'buff', l - 0.02, l + w, y, y + 0.52, 0.38); box(f, 'buff', r - w, r + 0.02, y, y + 0.52, 0.38); }
      box(f, 'buff', l - 0.05, r + 0.05, 16.45, 16.65, 0.42); for (let y = 16.65, i = 0; y < 20.1; y += 0.44, i++) box(f, i % 2 ? 'band' : 'buff', l, r, y, y + 0.44, 0.36);
      for (const k of [-0.5, 0.5]) arch(f, s + k, 19.3, 0.2, 0.45, 5, ['buff', 'band'], 0.4);
      const u = at(m * 8.15), v = -32.6, ring = (r0) => circle(u, v, r0, 8, Math.PI / 8);
      b.box('band', u - 1, u + 1, 18.7, 19.95, -33.5, -31.5); b.box('buff', u - 1.05, u + 1.05, 19.95, 20.35, -33.95, -31.4); b.prism('buff', ring(1), 20.35, 21.05); b.prism('buff', ring(1.08), 21.05, 21.18);
      const p = ring(0.95); for (let i = 0; i < 8; i++) wall(b, 'buff', p[i], p[(i + 1) % 8], 21.18, 22.8, [{ at: 0.3635, y: 21.2, w: 0.46, h: 1.35, arch: 'round', depth: 0.22, reveal: 'buff', fill: null }]);
      b.prism('buff', ring(1.1), 22.75, 22.95); b.pyramid('roof', ring(1.12), 22.95, [u, 25.1, v]);
    }
    // (each pier stays inside one row of cells, outside the lines at u -0.95 and 3.05, or blasts leave slivers of it)
    // the porch: its own small gable over a deep arch, dark red columns at the corners
    const p = N(-34.5, CU - 2.4, CU + 2.4), c = 2.4, o = { ...doorway, w: 4.04, h: 6.6, depth: 1, fill: null };
    walls(p, [[LOW, 8.85, 'buff']], [o]); gable(p, { s: c, half: 2.4, y: 8.85, top: 9.9 }, 'buff'); rake(p, { s: c, half: 2.55, y: 8.95, top: 10 }, { h: 0.22, t: 0.14 });
    for (const q of [W(CU - 2.4, -34.5, -33.5), E(CU + 2.4, -34.5, -33.5)]) walls(q, [[LOW, 8.85, 'buff']]);
    for (const m of [-1, 1]) sheet('buff', [[CU, -34.7], [CU + m * 2.6, -34.7], [CU + m * 2.6, -33.4], [CU, -33.4]], (x) => 10.02 - Math.abs(x - CU) * 0.4375, 'z');
    arch(p, c, 6.25, 2.02, 2.48, 11, ['buff', 'carved'], 0.08); arch(p, c, 6.25, 2.02, 2.1, 12, ['band'], 0.1);
    for (const m of [-1, 1]) { column(p, 'redColumn', c + m * 2.2, 1.45, 6.2, 0.17, 0.2, 8, 'carved'); box(p, 'carved', c + m * 2.2 - 0.32, c + m * 2.2 + 0.32, 5.7, 6.25, 0.4); }
    // inner faces just behind the cell line at v -33.98, so the piers end solid when the front row of cells is shot away
    for (const [l, r, y0, y1] of [[0, 0.38, LOW, 8.4], [4.42, 4.8, LOW, 8.4], [0, 4.8, 8.4, 8.85]]) quad(p, 'buff', l, r, y0, y1, -0.53);
    const back = N(-33, CU - 2, CU + 2); // the door in its carved surround, just in front of the cell line at v -32.98
    quad(back, 'shadow', 0.75, 3.25, 1.46, 5.5, 0.04); for (const [a, e] of [[0.75, 1.5], [2.5, 3.25]]) { quad(back, 'door', a, e, 1.46, 4.3, 0.06); quad(back, 'pane', a + 0.14, e - 0.14, 2.2, 4.1, 0.08); }
    quad(back, 'pane', 0.85, 3.15, 4.45, 5.4, 0.06); for (const x of [1.45, 2, 2.55]) quad(back, 'door', x - 0.05, x + 0.05, 4.4, 5.5, 0.08);
    box(back, 'buff', 0.5, 0.75, 1.46, 5.5, 0.12); box(back, 'buff', 3.25, 3.5, 1.46, 5.5, 0.12); box(back, 'buff', 0.4, 3.6, 5.5, 5.75, 0.15); box(back, 'buff', 0.4, 3.6, 6.1, 6.22, 0.12);
    for (const r of [1.15, 1.4]) arch(back, 2, 6.25, r, r + 0.12, 10, ['buff'], 0.08); box(back, 'buff', 1.75, 2.25, 6.3, 7.1, 0.1); for (const x of [1.3, 2.7]) shape(back, 'buff', circle(x, 6.6, 0.27, 8), 0.08);
    // red brick steps, ten risers from the quad to the landing, between brick cheek walls (the ground is shaped to fit below)
    b.box('step', CU - 9.5, CU + 9.5, LOW, STEPS.top, STEPS.v1, -33.5, { skip: 'front' });
    for (let i = 1; i < STEPS.n; i++) b.box('step', CU - 9.5, CU + 9.5, LOW, (STEPS.top * i) / STEPS.n, STEPS.v0 + (i - 1) * STEPS.run, STEPS.v0 + i * STEPS.run, { skip: 'front' });
    for (const m of [-1, 1]) { const u = CU + m * 10; b.box('step', u - 0.5, u + 0.5, LOW, 1.95, STEPS.cheek, -33.6); b.box('buff', u - 0.56, u + 0.56, 1.95, 2.1, STEPS.cheek - 0.06, -33.5, { bottom: true }); }
  }

  // --- tower: two octagons and a copper lantern ---
  const faces = (cv, a, fn) => { const p = oct(cv, a); p.forEach((q, i) => fn(side(q, p[(i + 1) % 8]), i)); }; // 0 = north-east, 1 = north, ... 5 = south, 7 = east
  faces(TV, 8.8, (f) => {
    walls(f, [[18.5, 24, 'dark']]); box(f, 'dark', 0, f.len, 23.9, 24.15, 0.14);
    walls(f, [[24, 26.12, 'brick']], spread(7, 0.35, f.len - 0.35).map((at) => ({ at, y: 24.35, w: 0.66, h: 1.4, arch: 'pointed', depth: 0.14, reveal: 'dark', fill: 'dark' })));
    quad(f, 'shadow', f.len / 2 - 0.09, f.len / 2 + 0.09, 24.45, 25.35, -0.1); box(f, 'buff', 0, f.len, 25.85, 26.02, 0.2);
    for (const s of [1.1, f.len - 1.1]) { quad(f, 'shadow', s - 0.16, s + 0.16, 21.6, 22.9, 0.03); arch(f, s, 22.9, 0, 0.16, 4, ['shadow'], 0.03); }
  });
  const at = (ring, y) => ring.map(([x, z]) => [x, y, z]);
  b.loft('roof', at(oct(TV, 9.25), 25.96), at(oct(TV, 6.45), 26.98));
  faces(TV, 6.5, (f) => {
    const o = [-1.2, 0, 1.2].map((k) => ({ at: f.len / 2 + k, y: 27.7, w: 0.9, h: 2, arch: 'round', depth: 0.6, reveal: 'brick', fill: 'red' }));
    walls(f, [[26.7, 31.48, 'brick']], o); o.forEach((q) => arch(f, q.at, 29.25, 0.45, 0.72, 9, ['buff', 'band'])); box(f, 'buff', 0.75, f.len - 0.75, 27.52, 27.7, 0.12);
    for (const k of [-0.6, 0.6]) for (const t of [0, -0.32]) column(f, 'buff', f.len / 2 + k, 27.7, 29.3, 0.1, t); for (const k of [-1.8, 1.8]) quad(f, 'buff', f.len / 2 + k - 0.14, f.len / 2 + k + 0.14, 29, 29.25, 0.07);
    for (const s of spread(9, 0.1, f.len - 0.1)) box(f, 'band', s - 0.1, s + 0.1, 30.55, 30.95, 0.1); box(f, 'band', 0, f.len, 30.95, 31.1, 0.14); box(f, 'buff', 0, f.len, 31.1, 31.32, 0.22);
  });
  b.pyramid('roof', oct(TV, 7), 31.27, [CU, 34.45, TV]);
  {
    const ring = (r) => circle(CU, TV, r, 8, Math.PI / 8), p = ring(0.55);
    b.prism('lantern', ring(0.78), 33.9, 34.6); b.prism('lantern', ring(0.66), 34.6, 34.8);
    for (let i = 0; i < 8; i++) wall(b, 'lantern', p[i], p[(i + 1) % 8], 34.8, 36.25, [{ at: 0.21, y: 34.95, w: 0.24, h: 1.1, arch: 'round', depth: 0.1, reveal: 'lantern', fill: null }]);
    b.prism('lantern', ring(0.74), 36.2, 36.4); b.pyramid('lantern', ring(0.66), 36.4, [CU, 38, TV]); b.cylinder('lantern', CU, TV, 0.1, 37.75, 38.2, { sides: 6 });
  }

  // --- link, rotunda and the stair blocks beside them ---
  const linkY = (u) => 21.5 - (2.6 / 6) * Math.abs(u - CU), Q = 7.85, roofR = (h) => 23.7 - (3.6 / 8.3) * h;
  for (const m of [-1, 1]) {
    const u = (k) => CU + m * k, F = m < 0 ? W : E, G = m < 0 ? E : W;
    sheet('roof', [[CU, -13.4], [u(8.8 * K), -13.4], [u(4.72), -14.48], [u(6), -13.23], [u(6), -5.1], [u(Q * K), -Q], [u(3.23), -8.3], [CU, -5.07]], linkY, 'z');
    walls(F(u(6), -7.5, -5.1), [[14.3, 18.9, 'brick']]);
    const a = m < 0 ? -9.7 : CU + 6, e = m < 0 ? CU - 6 : 12, out = m < 0 ? a : e; // stair block
    b.flat('gravel', rectangle(a, e, -15.04, -7.5), 19.78); walls(S(-7.5, a, e), [[14.3, 19.7, 'brick']]); walls(F(out, -13, -7.5), [[m < 0 ? 12.5 : 9.8, 19.7, 'brick']]); walls(G(u(6), -15, -7.5), [[18.7, 19.7, 'brick']]);
    const f = F(out, -15.04, -13); b.tri('brick', f.p(f.s(-13), topOf), f.p(f.s(-13), 19.7), f.p(f.s(-15.04), 19.7), f.out); box(S(-7.5, a, e), 'buff', 0, e - a, 19.45, 19.8, 0.1);
  }
  faces(0, Q, (f, i) => {
    if (i === 1) return walls(f, [[19.6, 20.3, 'brick']]); // hidden by the link
    const n = i === 5 ? 5 : 2, near = i === 0 || i === 2, o = near ? [] : spread(n, f.len / 2 - n * 0.56, f.len / 2 + n * 0.56).map((at) => ({ at, y: 16.5, w: 0.8, h: 1.8, arch: 'round', depth: 0.4, reveal: 'brick', bars: { across: 2, up: 2 } }));
    walls(f, [[14.3, 20.3, 'brick']], o); o.forEach((q) => arch(f, q.at, 17.9, 0.4, 0.55, 5, ['band', 'buff'])); zigzag(f, 0.1, f.len - 0.1, 18.95, 19.55, 0.7); box(f, 'band', 0, f.len, 19.8, 20.08, 0.16);
  });
  { const p = oct(0, 8.3); for (let i = 0; i < 8; i++) if (i !== 1) b.tri('roof', [p[i][0], 20.1, p[i][1], 0, 0], [p[(i + 1) % 8][0], 20.1, p[(i + 1) % 8][1], 6.9, 0], [CU, 23.7, 0, 3.45, 9], [p[i][0] + p[(i + 1) % 8][0] - 2 * CU, 4, p[i][1] + p[(i + 1) % 8][1]]); }
  sheet('roof', [[CU - 3.44, -8.3], [CU - 3.23, -8.3], [CU, -5.07], [CU + 3.23, -8.3], [CU + 3.44, -8.3], [CU, 0]], (u, v) => roofR(-v));

  // --- inside the two great rooms: floors and far walls, drawn because they are wider than a hole lights up ---
  b.flat('boards', rectangle(-31, 33, -31.5, -14), 7.5); b.flat('boards', rectangle(-5, 7, -14, -4), 7.5); b.flat('boards', oct(0, 7), 7.5);
  walls(N(-14, -31, 33), [[7.5, 18.5, 'plaster']], [-3.6, 0, 3.6].map((k) => ({ at: CU + k, y: 7.5, w: 2.7, h: 6, arch: 'round', depth: 0.8, reveal: 'inner', fill: null })));
  walls(E(-5, -14, -3.85), [[7.5, 18.5, 'plaster']]); walls(W(7, -14, -3.95), [[7.5, 18.5, 'plaster']]);
  for (const [a, e, c, g] of [[-31, -18, 4, 41], [-16.5, 18.5, 10, 18.5], [-16.5, -8.5, 18.5, 25], [10.5, 18.5, 18.5, 25]]) b.flat('boards', rectangle(a, e, c, g), -0.25); // lowest floor, just over the ground
  const rear = [[-31, -18, 14, 41], [20, 33, 14, 41], [-16.5, 18.5, 14, 18.5], [-16.5, -8.5, 18.5, 25], [10.5, 18.5, 18.5, 25]]; // the slabs between storeys, so a long view through doorways ends on a floor
  b.flat('boards', rectangle(-31, 33, -31.5, 14), 1.5); for (const [a, e, c, g] of rear) for (const y of [2.5, 7.5]) b.flat('boards', rectangle(a, e, c, g), y);
  { const p = oct(0, 7); for (let i = 0; i < 8; i++) if (i !== 1) { const f = side(p[(i + 1) % 8], p[i]); walls(f, [[7.5, 14.5, 'inner']]); quad(f, 'pane', f.len / 2 - 1.1, f.len / 2 + 1.1, 8.4, 11.4, 0.04); arch(f, f.len / 2, 11.4, 1.1, 1.5, 9, ['buff', 'band']); } }

  // --- south wall of the range where it stands clear of what is behind it, and the light wells ---
  const wellWindow = (u, y) => ({ at: u, y, w: 1.8, h: 17.2 - y, arch: 'round', depth: 0.5, reveal: 'brick', bars: { across: 3, up: 4 } });
  for (const [a, e, y, o] of [[X0, -17, 15, []], [-17, -9.7, 12.5, [wellWindow(-13.8, 13.4), wellWindow(-11.2, 13.4)]], [12, 19, 9.8, [wellWindow(14, 11.4)]], [19, X1, 17, []]]) {
    const f = S(-13, a, e); walls(f, [[y, topOf, 'brick']], o); box(f, 'buff', 0, f.len, 18.22, 18.6, 0.3);
  }
  for (const [a, e, y] of [[-15, -9.7, 12.8], [12, 16, 10]]) { b.flat('gravel', rectangle(a, e, -13, -8), y); walls(N(-8, a, e), [[y - 0.2, 14.5, 'brick']]); walls(E(a, -13, -8), [[y - 0.2, 14.5, 'brick']]); if (e > 0) walls(W(e, -13, -8), [[y - 0.2, 14.5, 'brick']]); }

  // --- the low middle: flat roof, roof plant, two small tile-capped towers ---
  const k = Q * K;
  b.flat('gravel', [[-17, -13], [-15, -13], [-15, -8], [-9.7, -8], [-9.7, -7.5], [CU - 6, -7.5], [CU - 6, -5.1], [CU - Q, -k], [CU - Q, k], [CU - k, Q], [CU + k, Q], [CU + Q, k], [CU + Q, -k], [CU + 6, -5.1], [CU + 6, -7.5], [12, -7.5], [12, -8], [16, -8], [16, -13], [19, -13], [19, 13.4], [-17, 13.4]], 14.5);
  for (const [a, e, c, g, y] of [[-16.6, -14, -7.5, -2, 17.9], [-16.6, -14.4, 4.5, 9, 16.6], [12, 14.5, -7, -4, 17.8], [12, 16.6, 7.5, 13, 16.6]]) { b.box('concrete', a, e, 14.4, y, c, g); b.box('steel', a + 0.8, e - 0.8, y, y + 0.3, c + 0.6, g - 0.6); }
  for (const [a, e] of [[CU - 9.4, CU - 5.6], [CU + 5.6, CU + 9.4]]) { for (const f of [N(9.6, a, e), S(13.4, a, e), E(e, 9.6, 13.4), W(a, 9.6, 13.4)]) { walls(f, [[14.3, 17.4, 'brick']]); lines(f, [15.6, 17.05], [], 'band', 0.18); } b.hipRoof(a, e, 9.6, 13.4, 17.35, 0.55, { overhang: 0.35, soffit: 'band', fascia: 0.12 }); }

  // --- wings ---
  const wing = ({ x0, x1, y, top, north: reach }) => {
    const c = (x0 + x1) / 2, h = (u) => top - ((top - y) / 7.5) * Math.abs(u - c), r = ((topOf - y) / (top - y)) * 7.5;
    for (const [e, m] of [[x0 - 0.5, -1], [x1 + 0.5, 1]]) sheet('roof', reach ? [[c, reach], [c + m * (7.5 - r), -13], [e, -13], [e, 42.5], [c, 42.5]] : [[c, -13], [e, -13], [e, 42.5], [c, 42.5]], h, 'z');
    const f = S(42, x0, x1), g = { s: 7.5, half: 7.5, y, top }; gable(f, g); return [f, g];
  };
  const small = (at, y, w, h, up = 2) => ({ at, y, w, h, depth: 0.45, reveal: 'brick', bars: { across: 2, up } }), round = (at, y, w, h, up = 3) => ({ ...small(at, y, w, h, up), arch: 'round' });
  const base = [LOW, 1.4, 'brick'];
  { // west wing, 1929: tall narrow arches, then threes of small ones
    const [f, g] = wing({ x0: X0, x1: -17, y: 15.2, top: 18.1 }), one = { ...round(-24.5, 11.3, 1.6, 3.5), reveal: 'buff' }, low = [-27.8, -24.5, -21.2].flatMap((u) => [round(u, 8.1, 1.3, 2.2), small(u, 4, 1.4, 2.3), small(u, -0.1, 1.3, 1.2, 1)]);
    walls(f, [[LOW, 15.2, 'brick']], [one, ...low]); low.filter((o) => o.arch).forEach((o) => crown(f, o, 0.25, 7)); crown(f, one, 0.35, 9); rake(f, g, { arches: 15, inset: 1, r: 0.3, layers: ['band', 'buff', 'band'] });
    quad(f, 'buff', 6.7, 8.3, 13.6, 14, -0.4); arch(f, 7.5, 14, 0, 0.8, 8, ['buff'], -0.4); box(f, 'buff', 5.5, 9.5, 10.75, 11, 1.1); for (const [a, e, t1, t0] of [[5.5, 9.5, 1.1, 0.95], [5.5, 5.65, 0.95, 0], [9.35, 9.5, 0.95, 0]]) box(f, 'buff', a, e, 11, 12.1, t1, t0); for (const s of [6, 7.1, 7.9, 9]) box(f, 'buff', s - 0.15, s + 0.15, 10.2, 10.75, 0.8);
    lines(f, [2.1, 7.2, 10.95], low, 'band', 0.2);
    for (const q of [W(X0, -13, 42), E(-17, 26, 42)]) {
      const n = Math.round(q.len / 5.4), w = q.len / n, a = q.s(0) < q.s(1) ? -q.s(0) : q.s(0) - q.len, o = [];
      for (let i = 0; i < n; i++) { const m = a + w * (i + 0.5); o.push(...[-1.15, 1.15].map((e) => ({ ...round(m + e, 2.5, 1.3, 8, 6), depth: 0.55 })), ...[-1.15, 0, 1.15].map((e) => round(m + e, 12, 0.85, 2.4)), ...[-1.15, 1.15].map((e) => small(m + e, 0.35, 1.1, 1.1, 1))); }
      walls(q, [[LOW, 11.4, 'brick'], [11.4, 15.2, 'brick']], o); o.filter((e) => e.w === 0.85).forEach((e) => crown(q, e, 0.15, 7)); o.filter((e) => e.h === 8).forEach((e) => arch(q, q.s(e.at), 9.85, 0.65, 0.9, 7, ['band']));
      for (let i = 0; i < n; i++) for (const e of [-0.575, 0.575]) column(q, 'buff', w * (i + 0.5) + e, 12, 14, 0.12, 0);
      for (let i = 0; i <= n; i++) { const s = Math.min(q.len - 0.35, Math.max(0.35, i * w)); box(q, 'brick', s - 0.35, s + 0.35, LOW, 11.2, 0.22); }
      box(q, 'band', 0, q.len, 11.2, 11.45, 0.28); lines(q, [1.75], [], 'band', 0.25); box(q, 'buff', 0, q.len, 14.72, 15, 0.25);
    }
    walls(E(-17, -13, 26), [[14.3, 15.2, 'brick']]);
    // kerbs round the basement window wells on the garden side
    for (const v of [0.8, 17.4, 33.9]) b.box('concrete', X0 - 0.93, X0, LOW, 0.15, v - 1.8, v + 1.8);
  }
  { // east wing, 1948: threes of square-headed windows on two floors, banded arches above
    const [f, g] = wing({ x0: 19, x1: X1, y: 17.3, top: 20.1, north: -15.94 }), tops = [-3.1, 0, 3.1].map((e) => round(26.5 + e, 13.3, 1.6, 2.8, 4)), mid = [-3.1, 0, 3.1].map((e) => round(26.5 + e, 9.5, 1.3, 2.1)), low = [-3.1, 0, 3.1].flatMap((e) => [small(26.5 + e, 4.6, 1.4, 2.4), small(26.5 + e, 1, 1.4, 1.3, 1)]);
    walls(f, [[LOW, 17.3, 'brick']], [...tops, ...mid, ...low]); [...tops, ...mid].forEach((o) => crown(f, o, 0.28, 9)); rake(f, g, { h: 0.35 });
    for (let i = 0; i < 15; i++) { const s = 7.5 + (i - 7) * 0.9, y = 19.2 - 0.373 * Math.abs(s - 7.5); arch(f, s, y - 0.45, 0.3, 0.45, 4, ['band', 'buff']); quad(f, 'band', s - 0.3, s + 0.3, y - 1.35, y - 0.45, 0.02); column(f, 'buff', s - 0.45, y - 1.4, y - 0.4, 0.09, 0.06); if (i === 14) column(f, 'buff', s + 0.45, y - 1.4, y - 0.4, 0.09, 0.06); }
    box(f, 'band', 1, 14, 12.85, 13.1, 0.16); for (const s of spread(14, 1.2, 13.8)) arch(f, s, 12.45, 0.26, 0.44, 4, ['band', 'buff'], 0.08); lines(f, [2.8, 8], [], 'band', 0.2);
    for (const q of [E(X1, -13, 42), W(19, 26, 42)]) {
      const n = Math.round(q.len / 4.6), w = q.len / n, a = q.s(0) < q.s(1) ? -q.s(0) : q.s(0) - q.len, o = [];
      for (let i = 0; i < n; i++) { const m = a + w * (i + 0.5); for (const e of [-1.2, 0, 1.2]) o.push(small(m + e, 3.3, 0.85, 2.6), small(m + e, 7.7, 0.85, 2.6)); for (const e of [-1.15, 1.15]) o.push(round(m + e, 12.3, 1.4, 3.4, 4), small(m + e, 1, 1, 1.1, 1)); }
      walls(q, [[LOW, 11.2, 'brick'], [11.2, 17.3, 'brick']], o); o.filter((e) => e.arch).forEach((e) => { const s = q.s(e.at); crown(q, e, 0.3, 9); for (const m of [-1, 1]) for (const y of [12.6, 13.4]) quad(q, 'buff', s + m * 0.85 - 0.15, s + m * 0.85 + 0.15, y, y + 0.4, 0.05); });
      for (let i = 0; i <= n; i++) { const s = Math.min(q.len - 0.35, Math.max(0.35, i * w)); box(q, 'brick', s - 0.35, s + 0.35, LOW, 11.1, 0.22); }
      for (const y of [6.7, 11]) box(q, 'band', 0, q.len, y, y + 0.25, 0.28); lines(q, [2.7], [], 'band', 0.25); box(q, 'buff', 0, q.len, 16.8, 17.08, 0.25);
    }
    walls(W(19, -13, 26), [[14.3, 17.3, 'brick']]);
  }

  // --- the 1990s rear ---
  {
    const L = -7.7, R1 = 9.7, a = CU - 4, e = CU + 4, us = [CU - 2.4, CU, CU + 2.4], f = S(19.5, L, R1), c = f.s(CU);
    for (const [l, r] of [[L, a], [e, R1]]) { const q = S(19.5, l, r); walls(q, [[LOW, 1.2, 'buff'], [1.2, 6.6, 'brick']]); lines(q, [1.75, 2.35], [], 'buff', 0.22); lines(q, [3.1], [], 'band', 0.12); }
    walls(S(19.5, a, e), [[LOW, 2.3, 'buff'], [2.3, 6.6, 'buff']], us.flatMap((at) => [{ at, y: -0.65, w: 1.7, h: 2.45, depth: 0.7, reveal: 'buff', bars: { across: 2, up: 1 }, barLayer: 'darkFrame' }, { at, y: 2.8, w: 1.7, h: 3.2, depth: 0.8, reveal: 'buff', bars: { across: 3, up: 3 }, barLayer: 'darkFrame' }]));
    for (const u of us) { const s = f.s(u); for (const y of [2.8, 3.62]) box(f, 'buff', s - 0.8, s + 0.8, y, y + 0.13, 0.06, -0.2); for (const x of spread(7, s - 0.78, s + 0.78)) box(f, 'buff', x - 0.05, x + 0.05, 2.93, 3.62, 0, -0.14); }
    const s0 = S(19.5, a, e); for (const y of [0, 0.75, 1.5, 3.4, 4.15, 4.9, 5.65]) for (const x of [0, 2.4, 4.8, 7.2]) quad(s0, 'band', x, x + 0.8, y, y + 0.12, 0.03); box(s0, 'buff', 0, 8, 2.2, 2.45, 0.12);
    const bay = { at: CU, y: 8.1, w: 6.9, h: 2.4, depth: 1.1, reveal: 'buff', bars: { across: 5, up: 2 } }; walls(f, [[6.6, 12.1, 'brick']], [bay]); lines(f, [6.65, 7.75], [], 'band', 0.12);
    for (const x of [-2.07, -0.69, 0.69, 2.07]) box(f, 'buff', c + x - 0.2, c + x + 0.2, 8.1, 10.5, -0.05, -0.5);
    for (const m of [-1, 1]) for (let i = 0; i < 6; i += 2) quad(f, 'buff', c + m * 3.7 - 0.25, c + m * 3.7 + 0.25, 8.1 + i * 0.4, 8.5 + i * 0.4, 0.04);
    for (const s of spread(26, 0, f.len)) quad(f, 'buff', s - 0.13, s + 0.13, 11.35, 11.6, 0.04); box(f, 'buff', 0, f.len, 12, 12.15, 0.08, -0.5);
    // parapet, terrace, the wall behind it between the small towers, and its five-sided bay
    b.box('brick', L, R1, 11.5, 12.05, 19, 19.45, { skip: 'front' }); b.flat('gravel', rectangle(L, R1, 13.4, 19.45), 11.6);
    walls(S(13.4, L, R1), [[11.5, 15.4, 'brick']]); lines(S(13.4, L, R1), [14.6], [], 'band', 0.15); b.box('brick', L, R1, 14.4, 15.4, 12.9, 13.4, { skip: 'front', topLayer: 'buff' });
    const poly = [[-4.35, 13.4], [-4.35, 15.6], [-2.65, 17.4], [2.65, 17.4], [4.35, 15.6], [4.35, 13.4]].map(([x, v]) => [CU + x, v]);
    for (let i = 0; i < 5; i++) { const q = side(poly[i], poly[i + 1]), n = i === 2 ? 5 : 2; walls(q, [[11.5, 12.2, 'buff'], [12.2, 13.6, 'buff'], [13.6, 14.8, 'brick']], spread(n, 0.2, q.len - 0.2).map((at) => ({ at, y: 12.35, w: 0.66, h: 1.05, depth: 0.25, reveal: 'buff', bars: { across: 2, up: 2 } }))); for (const s of spread(n + 2, 0, q.len)) quad(q, 'buff', s - 0.13, s + 0.13, 14.1, 14.35, 0.04); }
    b.flat('gravel', poly, 14.8);
    // the two flat blocks beside it
    for (const [l, r, roof, top, o] of [[-17, L, 14.4, 14.9, [-14.9, -11.9].map((at) => ({ at, y: -0.65, w: 2.2, h: 2.9, depth: 0.9, fill: 'shadow', reveal: 'brick' }))],
      [R1, 19, 15.8, 16.3, [...[12.7, 8.7, 4.4].flatMap((y, i) => [13.7, 15.1].map((at) => small(at, y, 0.95, i ? 2.1 : 1.6))), { at: 14.4, y: -0.6, w: 2.4, h: 4, arch: 'round', depth: 0.9, fill: 'shadow', reveal: 'brick' }]]]) {
      const q = S(26, l, r), v = l < 0 ? E(r, 19.5, 26) : W(l, 19.5, 26), up = l < 0 ? E(r, 13.4, 19.5) : W(l, 13.4, 19.5);
      walls(q, [[LOW, top, 'brick']], o); walls(v, [[LOW, top, 'brick']]); walls(up, [[11.4, top, 'brick']]); walls(N(13.4, l, r), [[14.3, top, 'brick']]); b.flat('gravel', rectangle(l, r, 13.4, 26), roof);
      b.box('brick', l, r, roof - 0.1, top, 25.5, 26, { skip: 'front' }); b.box('brick', l < 0 ? r - 0.5 : l, l < 0 ? r : l + 0.5, roof - 0.1, top, 13.4, 25.5, { skip: l < 0 ? 'right' : 'left' });
      if (l > 0) { for (const y of [15, 12, 3.8]) box(q, 'band', 1.4, 7.6, y, y + 0.22, 0.1); for (const p of o.slice(0, 6)) quad(q, 'buff', p.at - l - 0.5, p.at - l + 0.5, p.y - 0.14, p.y, 0.06); arch(q, 14.4 - l, 2.2, 1.2, 1.5, 9, ['band']); } else lines(q, [2.7, 13.9], [], 'band', 0.18);
    }
  }
}

// Floors, rooms and the two great rooms (the plan below the second floor is a plausible guess, see the notes)
buildPowell.interior = () => {
  const walls = [], columns = [], color = (h) => new THREE.Color(h).toArray();
  const line = (u0, v0, u1, v1, y0, y1, every = 8) => { // a wall with a 1.5 m doorway in every stretch, solid over the doors
    const l = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.round(l / every)), at = (t) => [u0 + ((u1 - u0) * t) / l, v0 + ((v1 - v0) * t) / l];
    for (let i = 0; i < n; i++) { const a = (l * i) / n, e = (l * (i + 1)) / n, m = (a + e) / 2; walls.push([...at(a), ...at(m - 1), y0, y1], [...at(m + 1), ...at(e), y0, y1]); if (y1 - y0 > 3.2) walls.push([...at(m - 1), ...at(m + 1), y0 + 3, y1]); }
  };
  // front range: foyer and study rooms below, the Reading Room above
  for (const u of [-8.5, 10.5]) line(u, -31, u, -14, 1.5, 6.5); for (const [a, e] of [[-31, -9], [11, 33]]) { line(a, -22.5, e, -22.5, 1.5, 6.5); for (const u of [a + 7.5, a + 15]) line(u, -31, u, -14, 1.5, 6.5, 9); }
  for (const u of [-3.5, 5.5]) for (const v of [-28, -23, -18]) columns.push([u, v, 1.5, 6.5]);
  walls.push([-31, -13.5, CU - 6.5, -13.5, 7.5, 18.5], [CU + 6.5, -13.5, 33, -13.5, 7.5, 18.5], [CU - 6, -13.5, CU + 6, -13.5, 13.5, 18.5]); line(-31, -13.5, 33, -13.5, 1.5, 6.5, 13); // three arches lead to the rotunda
  for (const u of [CU - 2, CU + 2]) columns.push([u, -13.5, 7.5, 18.5]);
  walls.push([CU - 8, -32.5, CU + 8, -32.5, 1.5, 21.5], [CU - 9, -31.5, CU + 9, -31.5, -0.5, 18.5]); // the entrance front is only half a cell deep by itself
walls.push([-29.5, -29.5, CU - 9.5, -29.5, 7.5, 10.5], [CU + 9.5, -29.5, 31.5, -29.5, 7.5, 10.5]); // bookcases under the windows
  // the inner leaf of the outside walls: windows are set back into the first cell, so a second one keeps every wall solid
  walls.push([-30.5, -30.5, CU - 9, -30.5, -0.5, 18.5], [CU + 9, -30.5, 32.5, -30.5, -0.5, 18.5], [-30.5, -30.5, -30.5, -13.5, -0.5, 18.5], [32.5, -30.5, 32.5, -13.5, -0.5, 18.5],
    [-30.5, -13.5, -30.5, 40.5, -0.5, 14.5], [-30.5, 40.5, -18.5, 40.5, -0.5, 15.5], [-18.5, 26.5, -18.5, 40.5, -0.5, 14.5], [32.5, -13.5, 32.5, 40.5, -0.5, 16.5], [20.5, 40.5, 32.5, 40.5, -0.5, 17.5], [20.5, 26.5, 20.5, 40.5, -0.5, 16.5],
    [-7.5, 17.5, 9.5, 17.5, -0.5, 11.5], [-16.5, 24.5, -9.5, 24.5, -0.5, 14.5], [-9.5, 19.5, -9.5, 24.5, -0.5, 14.5], [11.5, 24.5, 18.5, 24.5, -0.5, 15.5], [11.5, 19.5, 11.5, 24.5, -0.5, 15.5]);
  for (const [cv, a, y0, y1] of [[0, 6.6, 14.5, 20.5], [TV, 4.5, 27.5, 30.5]]) { const q = oct(cv, a); q.forEach((c, i) => walls.push([...c, ...q[(i + 1) % 8], y0, y1])); }
  for (const u of [-28.5, -22.5, -16.5, -10.5, 12.5, 18.5, 24.5, 30.5]) walls.push([u, -31, u, -14, 17.5, 18.5]); // roof trusses
  // rotunda drum, open to the landing on the north
  const p = oct(0, 7.4); for (let i = 0; i < 8; i++) if (i !== 1) { const a = p[i], e = p[(i + 1) % 8]; line(a[0], a[1], e[0], e[1], 1.5, 6.5, 9); walls.push([...a, ...e, 7.5, 14.5]); }
  for (const u of [CU - 2, CU + 2]) columns.push([u, -7.5, 7.5, 20.5]);
  for (const u of [CU - 6.5, CU + 6.5]) walls.push([u, -13, u, -5.5, 1.5, 18.5]); for (const u of [-9.2, 11.5]) walls.push([u, -13, u, -8, 1.5, 14.5]); // stair wells
  // wings: inner wall, corridor, rooms
  for (const [y0, y1] of [[-0.5, 6.5], [7.5, 10.5], [11.5, 14.5]]) {
    for (const u of [-17.5, 19.5]) line(u, -13, u, 26, y0, y1);
    for (const u of [-26, -23, 25, 28]) line(u, -12, u, 41, y0, y1, 7.6);
    for (const [a, e] of [[-31, -26], [-23, -18], [20, 25], [28, 33]]) for (const v of [-5, 3, 11, 19, 27, 35]) walls.push([a, v, e, v, y0, y1]);
    // rear: book stacks round the rotunda on a 6 m column grid, rooms in the two blocks
    for (const v of [10.5, 16.5, 22]) for (const u of [-14, -6, 0, 7, 14]) if (v < 19 || Math.abs(u) > 9) columns.push([u, v, y0, y1]);
    for (const [a, e] of [[-16, -8.5], [10, 18]]) line(a, 17.5, e, 17.5, y0, y1); if (y0 < 11) { for (const v of [12.5, 14.5]) walls.push([-5, v, 6, v, y0, y0 + 2]); }
    for (const v of [-2, 6, 12]) { walls.push([-16.5, v, -9, v, y0, y1], [11, v, 18.5, v, y0, y1]); }
  }
  const halls = [
    [-31.5, -33, 33.5, -13.5, 7.5, 18.5], [CU - 6, -13, CU + 6, -5, 7.5, 18.5], // Reading Room and landing
    [CU - 3.4, TV - 8.6, CU + 3.4, TV + 8.6, 18.5, 26.5], [CU - 8.6, TV - 3.4, CU + 8.6, TV + 3.4, 18.5, 26.5], [CU - 6, TV - 6, CU + 6, TV + 6, 18.5, 26.5], // up into the tower
    [CU - 3.4, -7.4, CU + 3.4, 7.4, 7.5, 21.5], [CU - 7.4, -3.4, CU + 7.4, 3.4, 7.5, 21.5], [CU - 5.4, -5.4, CU + 5.4, 5.4, 7.5, 21.5], // rotunda
    [-32, -34, 34, 13.5, 1.5, 2.5], [-32, 14.5, 18.5, 42, 0.5, 1.5], [19.5, -13, 33.5, 42, 11.5, 16.5], [CU - 9, -34, CU + 9, -31, 18.5, 22],
  ];
  return { floors: [-0.5, 1.5, 2.5, 7.5, 11.5, 15.5, 17.5, 19.5, 27.5], walls, columns, halls, floorColor: color('#8A5A4C'), wallColor: color('#D6C39A') };
};

// The mapped stair was smoothed into an earth ramp. Lidar shows a flat quad up to the steps, then a landing at 1.45.
buildPowell.stairs = ['osm/way/810616295'];
// Kept 0.75 m behind the treads, so no block with a visible edge counts as buried.
buildPowell.grade = (u, v, h) => {
  const side = Math.max(0, Math.abs(u - CU) - 9.9); if (side > 3 || v < -43 || v > -32.4) return h;
  const want = Math.max(0, Math.min(1.38, ((v - 0.75 - STEPS.v0) / (STEPS.v1 - STEPS.v0)) * STEPS.top - 0.15)), t = side / 3;
  return Math.min(h, want + (h - want) * t);
};
