// Hedrick Hall: two seven-storey dormitory slabs in a T, their long sides an egg crate of pale concrete fins and ledges, their ends blank tan brick with one
// column of windows; a glass link between them over the entrance canopy; low brick wings; slab ends standing on piers.
// Sources and guesses: research/way-422876571.md. Local metres: u east, v south, y absolute. Heights read from the lidar.
import * as THREE from 'three';
import { KIND } from '../mesh.js';
import { builderFor } from '../buildings.js';
import { wall } from '../kit-walls.js';

// Cell lines fall at u n + 0.49, v n - 0.32, y n + 0.38: every outer face lies just inside one, so that wall and crate break as whole blocks
const FOOT = 19.4, FLOOR = 27.1, SOFFIT = 31.42, LOW = 31.84, STOREY = 3, FLOORS = 7, ROOF = 53.04, RIM = 53.3, DEEP = 0.45;
const N = { w: -31.45, e: 32.43, n: -39.25, s: -20.39 }, S = { w: -7.4, e: 12.42, n: -8.25, s: 52.6 }, LINK = { w: -0.45, e: 7.42 };
const COLORS = {
  Fin: ['stone', '#E2DAC6'], Panel: ['stone', '#CDBFA2'], Brick: ['brick', '#C6A988'], Pane: ['glass', '#2C3B45'], Blind: ['plain', '#A9ADA6'], Mull: ['plain', '#8D918C'], Hood: ['plain', '#B4B8B4'], Edge: ['stone', '#E6DFCE'], Lid: ['stone', '#D6CCB6'], Conc: ['stone', '#CFC6B1'],
  Sea: ['glass', '#7E9C9A'], Clear: ['glass', '#3E5C74'], Rail: ['plain', '#C9D0CE'], Metal: ['plain', '#7D827F'], Gate: ['plain', '#23282B'], Roofing: ['gravel', '#D3D0C6'], Dark: ['gravel', '#8B8A84'], Unit: ['plain', '#BDBDB6'],
};
const rnd = (i) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const rect = (u0, u1, v0, v1) => [[u0, v0], [u0, v1], [u1, v1], [u1, v0]];

// The wall from p to q, left to right as seen from outside. at(s, y, t): s along it, t out of it
const plane = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = [-e[1], 0, e[0]]; return { l, n, at: (s, y, t = 0) => [p[0] + e[0] * s + n[0] * t, y, p[1] + e[1] * s + n[2] * t, s, y] }; };
const piecer = (b) => (F, layer, s0, s1, y0, y1, t = 0) => { if (s1 - s0 > 0.01 && y1 - y0 > 0.01) b.quad(layer, F.at(s0, y0, t), F.at(s1, y0, t), F.at(s1, y1, t), F.at(s0, y1, t), F.n); };

// One long side of a 1960s UCLA dormitory: splayed fins from bottom to top, a ledge at every floor, a panel and a hooded window set back in each square.
// p to q is the front of the fins. Uses the layers Fin, Panel, Pane, Blind, Mull and Hood. Nothing in it belongs to Hedrick alone.
export function dormGrid(b, p, q, { bottom, y0, storey = 3, floors = 7, top, bay = 3.55, deep = 0.45, sill = 1.3, head = 2.72, seed = 0 }) {
  const F = plane(p, q), piece = piecer(b), n = Math.max(1, Math.round(F.l / bay)), w = F.l / n, up = [0, 1, 0], down = [0, -1, 0], e = 0.02;
  const shelf = (y, dir) => b.quad('Fin', F.at(0, y, -deep), F.at(F.l, y, -deep), F.at(F.l, y, -e), F.at(0, y, -e), dir);
  piece(F, 'Fin', 0, F.l, bottom, y0 + 0.28, -e); shelf(bottom, down); shelf(y0 + 0.28, up); piece(F, 'Fin', 0, F.l, y0 + storey * floors - 0.08, top, -e); shelf(y0 + storey * floors - 0.08, down);
  for (let k = 0; k < floors; k++) {
    const y = y0 + k * storey; piece(F, 'Panel', 0, F.l, y, y + sill, -deep); piece(F, 'Pane', 0, F.l, y + sill, y + head, -deep); piece(F, 'Panel', 0, F.l, y + head, y + storey, -deep); piece(F, 'Mull', 0, F.l, y + sill - 0.04, y + sill + 0.06, -deep + 0.02); piece(F, 'Mull', 0, F.l, y + sill + 0.42, y + sill + 0.49, -deep + 0.02);
    if (k) { piece(F, 'Fin', 0, F.l, y - 0.06, y + 0.24, -e); shelf(y - 0.06, down); shelf(y + 0.24, up); }
    for (let i = 0; i < n; i++) {
      const a = i * w + 0.26, z = (i + 1) * w - 0.26, r = rnd(seed + i * 13 + k * 101); for (const m of [0.3, 0.7]) piece(F, 'Mull', a + (z - a) * m - 0.035, a + (z - a) * m + 0.035, y + sill, y + head, -deep + 0.03);
      if (r < 0.4) piece(F, 'Blind', a + (z - a) * (r < 0.2 ? 0 : 0.31), a + (z - a) * (r < 0.2 ? 0.69 : 1), y + sill + 0.5 + r, y + head, -deep + 0.01);
      const c = [F.at(a, y + head + 0.02, -deep), F.at(z, y + head + 0.02, -deep), F.at(z, y + head - 0.16, -0.06), F.at(a, y + head - 0.16, -0.06)]; b.quad('Hood', ...c, up); b.quad('Hood', ...c, down);
    }
  }
  for (let i = 0; i <= n; i++) { // fins; the outermost two are half ones, flush with the end walls
    const c = i * w, a = Math.max(0, c - 0.15), z = Math.min(F.l, c + 0.15), a1 = Math.max(0, c - 0.3), z1 = Math.min(F.l, c + 0.3); piece(F, 'Fin', a, z, bottom, top); if (a > 0) b.quad('Fin', F.at(a1, bottom, -deep), F.at(a, bottom), F.at(a, top), F.at(a1, top, -deep), F.at(-1, 0, 0).map((x, j) => x - F.at(0, 0, 0)[j]).slice(0, 3)); if (z < F.l) b.quad('Fin', F.at(z, bottom), F.at(z1, bottom, -deep), F.at(z1, top, -deep), F.at(z, top), F.at(1, 0, 0).map((x, j) => x - F.at(0, 0, 0)[j]).slice(0, 3));
  }
}

export function buildHedrick(mesh, d) {
  for (const [name, [kind, hex]] of Object.entries(COLORS)) { const c = new THREE.Color(hex); mesh.layers[name] = { triangle: (...a) => mesh.triangle(...a.slice(0, 6), KIND[kind], c) }; }
  const b = builderFor(mesh, d), piece = piecer(b), G = { bottom: SOFFIT, y0: LOW, storey: STOREY, floors: FLOORS, top: RIM, deep: DEEP };

  // ---- the two slabs and the glass link
  dormGrid(b, [N.e, N.n], [N.w, N.n], { ...G, seed: 1 }); dormGrid(b, [N.w, N.s], [LINK.w, N.s], { ...G, seed: 40 }); dormGrid(b, [LINK.e, N.s], [N.e, N.s], { ...G, seed: 80 });
  dormGrid(b, [S.w, S.n], [S.w, S.s], { ...G, seed: 120 }); dormGrid(b, [S.e, S.s], [S.e, S.n], { ...G, seed: 160 });
  const end = (p, q) => { // blank brick with one column of windows
    const F = plane(p, q), m = F.l / 2, w = 4.6; wall(b, 'Brick', p, q, SOFFIT, RIM, [{ at: m, y: LOW, w, h: ROOF - 0.25 - LOW, depth: 0.32, fill: 'Lid', reveal: 'Edge' }]);
    for (const [a, z] of [[0, 0.4], [F.l - 0.4, F.l]]) piece(F, 'Edge', a, z, SOFFIT, RIM, 0.01); piece(F, 'Edge', 0, F.l, RIM - 0.3, RIM, 0.02); piece(F, 'Edge', 0, F.l, SOFFIT, SOFFIT + 0.3, 0.02);
    for (let k = 0; k < FLOORS; k++) { const y = LOW + k * STOREY + 1.25; piece(F, 'Pane', m - w / 2, m + w / 2, y, y + 1.55, -0.3); for (const s of [-w / 2 + 0.05, -0.8, 0.8, w / 2 - 0.05]) piece(F, 'Mull', m + s - 0.05, m + s + 0.05, y, y + 1.55, -0.29); piece(F, 'Fin', m - w / 2, m + w / 2, y - 0.12, y, -0.29); }
  };
  end([N.w, N.n], [N.w, N.s]); end([N.e, N.s], [N.e, N.n]); end([S.w, S.s], [S.e, S.s]);
  for (const [a, z] of [[LINK.w, S.w], [S.e, LINK.e]]) piece(plane([a, S.n], [z, S.n]), 'Brick', 0, Math.abs(z - a), SOFFIT, RIM);
  for (const [p, q] of [[[LINK.w, N.s - DEEP], [LINK.w, S.n]], [[LINK.e, S.n], [LINK.e, N.s - DEEP]]]) {
    const F = plane(p, q), n = 10; for (let k = 0; k < FLOORS; k++) { const y = LOW + k * STOREY; piece(F, 'Sea', 0, F.l, k ? y : SOFFIT, y + 1.15); piece(F, 'Clear', 0, F.l, y + 1.15, y + 2.4); piece(F, 'Sea', 0, F.l, y + 2.4, k < FLOORS - 1 ? y + STOREY : RIM); for (const r of [0.2, 1.15, 2.4]) piece(F, 'Rail', 0, F.l, y + r - 0.035, y + r + 0.035, 0.02); }
    for (let i = 0; i <= n; i++) piece(F, 'Rail', Math.max(0, (F.l * i) / n - 0.035), Math.min(F.l, (F.l * i) / n + 0.035), SOFFIT, RIM, 0.01); piece(F, 'Rail', 0, F.l, RIM - 0.2, RIM, 0.02);
  }
  // Roofs with a low rim, penthouses, rows of ducts
  const k = 0.6; b.flat('Roofing', rect(N.w + k, N.e - k, N.n + k, N.s - k), ROOF); b.flat('Roofing', rect(S.w + k, S.e - k, S.n + k, S.s - k), ROOF); b.flat('Roofing', rect(LINK.w + 0.3, LINK.e - 0.3, N.s - k, S.n + k), ROOF);
  const curb = (u0, u1, v0, v1) => { b.flat('Edge', rect(u0, u1, v0, v1), RIM); for (const [p, q] of [[[u0, v0], [u0, v1]], [[u0, v1], [u1, v1]], [[u1, v1], [u1, v0]], [[u1, v0], [u0, v0]]]) piece(plane(p, q), 'Edge', 0, Math.hypot(q[0] - p[0], q[1] - p[1]), ROOF, RIM); };
  curb(N.w, N.e, N.n, N.n + k); curb(N.w, N.w + k, N.n + k, N.s - k); curb(N.e - k, N.e, N.n + k, N.s - k); curb(N.w, LINK.w + 0.3, N.s - k, N.s); curb(LINK.e - 0.3, N.e, N.s - k, N.s);
  curb(S.w, LINK.w + 0.3, S.n, S.n + k); curb(LINK.e - 0.3, S.e, S.n, S.n + k); curb(S.w, S.w + k, S.n + k, S.s - k); curb(S.e - k, S.e, S.n + k, S.s - k); curb(S.w, S.e, S.s - k, S.s); curb(LINK.w, LINK.w + 0.3, N.s, S.n); curb(LINK.e - 0.3, LINK.e, N.s, S.n);
  b.box('Conc', -1.45, 8.42, ROOF, 56.95, -33.25, -25.39); b.box('Conc', -1.45, 7.42, ROOF, 56.97, -5.25, 4.6);
  for (let v = 18.8; v < 48; v += 5.6) b.box('Unit', -4.4, 9.4, ROOF, ROOF + 0.7, v, v + 1.7);
  for (const [a, z] of [[-27, -14], [12, 27]]) for (const v of [-35.2, -25.6]) b.box('Unit', a, z, ROOF, ROOF + 0.6, v, v + 1.2);

  // ---- ground floor. Low wings of tan brick under a concrete edge; at(…) windows by [middle, width]
  const base = (p, q, wins = [], { y = 28.1, h = 2.2, foot = FLOOR } = {}) => {
    const F = plane(p, q); wall(b, 'Brick', p, q, FOOT, LOW, wins.map(([at, w]) => ({ at, y, w, h, depth: 0.3, fill: 'Pane', reveal: 'Edge', bars: { across: Math.max(1, Math.round(w / 1.4)), up: 2 }, barLayer: 'Mull', barWidth: 0.07 })));
    piece(F, 'Edge', 0, F.l, LOW - 0.55, LOW, 0.02); if (foot > FOOT) piece(F, 'Conc', 0, F.l, FOOT, foot, 0.01); return F;
  };
  const every = (l, step, w) => { const n = Math.max(1, Math.round(l / step)); return Array.from({ length: n }, (_, i) => [(l * (i + 0.5)) / n, w]); };
  const line = (pts, wins, opt) => pts.slice(1).forEach((q, i) => base(pts[i], q, wins[i] ?? [], opt));
  // north wing, and the recessed ground floor of the north slab
  const A = [[30.42, -38.25], [22.4, -38.25], [22.4, -50.3], [-23, -50.3], [-23, -22.39], [S.w, -22.39]]; line(A, [every(8, 4, 2.6), every(12, 4, 2.6), every(45.4, 4.5, 3.2), [[5, 3], [20, 5]], every(15.6, 5.2, 4)]);
  line([[10.1, -22.39], [30.42, -22.39], [30.42, -38.25]], [every(20.3, 5, 3.6), []]);
  b.flat('Roofing', rect(-23, 22.4, -50.3, N.n + DEEP), LOW);
  b.flat('Lid', rect(N.w, -23, N.n, N.s), SOFFIT, -1); b.flat('Lid', rect(-23, S.w, -22.39, N.s), SOFFIT, -1); b.flat('Lid', rect(10.1, 30.42, -22.39, N.s), SOFFIT, -1); b.flat('Lid', rect(30.42, N.e, N.n, N.s), SOFFIT, -1); b.flat('Lid', rect(22.4, 30.42, N.n, -38.25), SOFFIT, -1);
  const pier = (u, v, y0 = FOOT, y1 = SOFFIT) => b.box('Fin', u - 0.4, u + 0.4, y0, y1, v - 0.4, v + 0.4, { skip: ['top'] });
  for (const u of [-31, -24, -17, 17, 24, 31.98]) pier(u, -20.84); for (const u of [-31, -24]) pier(u, -38.8); pier(-31, -29.8); pier(31.98, -38.8);
  // entrance: glass doors under a canopy, the lobby behind them, below the link
  { const F = plane([S.w, -22.39], [S.w, S.n]), D0 = 4, D1 = 11.6; piece(F, 'Conc', 0, F.l, FOOT, FLOOR); piece(F, 'Pane', 0, F.l, FLOOR, 30.6); piece(F, 'Conc', 0, F.l, 30.6, LOW); for (let i = 0; i <= 10; i++) piece(F, 'Rail', Math.max(0, (F.l * i) / 10 - 0.06), Math.min(F.l, (F.l * i) / 10 + 0.06), FLOOR, 30.6, 0.02); piece(F, 'Rail', 0, F.l, 29, 29.15, 0.03);
    for (const s of [D0, 8.1]) { piece(F, 'Gate', s, s + 3.5, FLOOR, FLOOR + 2.4, 0.03); for (let i = 0; i <= 4; i++) piece(F, 'Rail', s + i * 0.875 - 0.06, s + i * 0.875 + 0.06, FLOOR, FLOOR + 2.4, 0.08); piece(F, 'Rail', s - 0.06, s + 3.56, FLOOR + 2.3, FLOOR + 2.46, 0.08); }
    const C = [-13.4, S.w, N.s + 0.02, S.n]; b.box('Metal', C[0], C[1], 30.55, 31.05, C[2], C[3], { skip: ['right', 'top'], bottom: true }); b.flat('Roofing', rect(...C), 31.05); for (let v = C[2] + 0.9; v < C[3] - 0.3; v += 1.25) b.box('Hood', C[0] - 0.5, C[0], 30.62, 30.98, v - 0.06, v + 0.06, { skip: ['right'], bottom: true }); for (const v of [-19.6, -9]) b.box('Metal', -13.1, -12.7, FOOT, 30.55, v - 0.2, v + 0.2, { skip: ['top'] }); }
  line([[10.1, S.n], [10.1, -22.39]], [every(14.1, 4.7, 3)]); base([11.42, S.n], [10.1, S.n]); b.flat('Roofing', rect(S.w, LINK.w, N.s - DEEP, S.n), LOW); b.flat('Roofing', rect(LINK.e, 10.1, N.s - DEEP, S.n), LOW); b.flat('Lid', rect(10.1, 11.42, S.n, S.n + 0.01), SOFFIT, -1);
  { const F = plane([S.w, N.s - DEEP], [S.w, N.s]); piece(F, 'Conc', 0, F.l, SOFFIT, LOW); }
  // south slab: smooth panels between flat piers to the court, a set-back wall to the east
  { const F = plane([-6.45, S.n], [-6.45, 12.3]), P = plane([S.w, S.n], [S.w, 12.3]); piece(F, 'Panel', 0, F.l, FOOT, SOFFIT); for (let i = 0; i < 7; i++) { const s = Math.min(0.35 + i * 3.6, F.l - 0.4); piece(P, 'Fin', s - 0.35, s + 0.35, FOOT, SOFFIT); for (const [a, z, g] of [[-0.35, -0.5, -1], [0.35, 0.5, 1]]) if (s + a > 0.01) b.quad('Fin', P.at(s + a, FOOT), P.at(s + (i ? z : a), FOOT, -0.95), P.at(s + (i ? z : a), SOFFIT, -0.95), P.at(s + a, SOFFIT), [0, 0, g]); }
    piece(plane([-6.45, S.n], [S.w, S.n]), 'Fin', 0, 0.95, FOOT, SOFFIT); b.flat('Lid', rect(S.w, -6.45, S.n, 12.3), SOFFIT, -1); }
  base([11.42, 5.2], [11.42, S.n], every(13.4, 4.5, 3)); b.flat('Lid', rect(11.42, S.e, S.n, 5.2), SOFFIT, -1);
  // west and south-west wings, east wing with the big windows of the dining room
  line([[S.w, 12.3], [-22.45, 12.3], [-22.45, 10.2], [-42.49, 10.2], [-42.49, 25.36], [-35.5, 25.36], [-35.5, 22.5], [-22.45, 22.5], [-22.45, 45.6], [S.w, 45.6]], [[[8, 5]], [], every(20, 5, 3.2), [], [], [], every(13, 4.3, 2.8), [], every(15, 5, 3)]);
  b.flat('Roofing', [[-22.45, 12.3], [-22.45, 45.6], [S.w + DEEP, 45.6], [S.w + DEEP, 12.3]], LOW); b.flat('Roofing', [[-42.49, 10.2], [-42.49, 25.36], [-35.5, 25.36], [-35.5, 22.5], [-22.45, 22.5], [-22.45, 10.2]], LOW);
  line([[S.e, 45.6], [22.2, 45.6], [22.2, 42.44], [29.07, 42.44], [29.07, 5.2], [11.42, 5.2]], [every(9.8, 5, 3.8), [], [[3.4, 4]], every(37.2, 5.3, 4.4), every(17.6, 5.8, 4.4)], { y: 27.3, h: 3.5 });
  b.flat('Dark', [[S.e - DEEP, 5.2], [S.e - DEEP, 45.6], [22.2, 45.6], [22.2, 42.44], [29.07, 42.44], [29.07, 5.2]], LOW); b.box('Unit', 17, 23, LOW, LOW + 1.4, 17, 20);
  // the south end stands on piers over a terrace, with the garage below
  { const T = 26.6, p = [S.w, S.s], q = [S.e, S.s]; wall(b, 'Conc', p, q, FOOT, T, [{ at: 12.5, y: 21.4, w: 8.4, h: 3.6, depth: 0.32, fill: 'Gate', reveal: 'Conc' }]); piece(plane([S.w, 45.6], p), 'Conc', 0, 7, FOOT, T); piece(plane(q, [S.e, 45.6]), 'Conc', 0, 7, FOOT, T); b.flat('Conc', rect(S.w, S.e, 45.6, S.s), T);
    base([S.w, 45.6], [S.e, 45.6], [[4, 4.4], [15, 5.5]], { y: 26.7, h: 3.3, foot: FOOT }); b.flat('Lid', rect(S.w, S.e, 45.6, S.s), SOFFIT, -1); for (const u of [-6.95, -0.6, 5.7, 11.97]) pier(u, 52.15, T); for (const u of [-6.95, 11.97]) pier(u, 47.6, T); }
}

// Rooms either side of a corridor on every floor of both slabs, common rooms below. The rooms are a guess.
buildHedrick.interior = () => {
  const walls = [], c = (h) => new THREE.Color(h).toArray(), floors = [FLOOR, ...Array.from({ length: FLOORS }, (_, i) => LOW + 0.06 + i * STOREY)];
  for (let i = 0; i < FLOORS; i++) {
    const y = floors[i + 1], t = y + STOREY - 0.2;
    for (const v of [-31, -28.6]) for (let u = -31; u < 32; u += 7.9) walls.push([u, v, u + 6.6, v, y, t]); for (let u = -24.4; u < 32; u += 7.1) walls.push([u, -38.5, u, -31, y, t], [u, -28.6, u, -21.2, y, t]);
    for (const u of [1.3, 3.7]) for (let v = -7.8; v < 50; v += 7.55) walls.push([u, v, u, v + 6.3, y, t]); for (let v = -0.9; v < 50; v += 7.2) walls.push([-6.6, v, 1.3, v, y, t], [3.7, v, 11.6, v, y, t]);
  }
  for (const v of [-32, 0, 14, 30]) walls.push([v < -20 ? -22 : -6, v, v < -20 ? 22 : 11, v, FLOOR, SOFFIT]); walls.push([-6.6, 13, -6.6, 32, FLOOR, SOFFIT], [11.6, 8, 11.6, 30, FLOOR, SOFFIT], [-23, 13, -23, 22, FLOOR, SOFFIT]);
  return { floors, halls: [], walls, columns: [], floorColor: c('#8F8A80'), wallColor: c('#E2DDCF') };
};
