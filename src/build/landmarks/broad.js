// Broad Art Center: a white eight-storey slab whose south side is all balconies behind brown timber louvres, with a stack of blue glass boxes,
// a tall strip of pale glass and a blank concrete end; a low brick wing with a two-storey arcade under tilted white canopies; an outside stair.
// Sources and guesses: research/relation-12967372.md. Local metres: u east, v south, y absolute. Heights read from the lidar.
import { KIND } from '../mesh.js';
import { C, styleKind, parts, doored } from './parts.js';

const WHITE = C('#E2E1DB'), CONCRETE = C('#CBC8BF'), JOINT = C('#B4B1A8'), ROOF = C('#E3E5E1'), WOOD = C('#A67C55'), RAIL = C('#8D9396'), BRICK = C('#A97C6A'), PALE = C('#C2D2D4'), BLUE = C('#8398AE'), BLUE2 = C('#5D7488'), DARK = C('#34393C'), PAVE = C('#BDB2A6'), SOFFIT = C('#CFCDC6'), FRAME = C('#5B6266'), INK = C('#4A4744');
// 1 m cell lines stand at u .23, v .73 and y .3; walls stand 7 cm outside one of them
const FOOT = 5.32, G = 7.35, L2 = 11.9, L3 = 16.3, FLOOR = (k) => 20.3 + 4 * k, ROOFTOP = 41.7, SLAB = 0.45, WING = 16.7;
const T = { w: -18.84, e: 41.3, n: -23.34, s: -5.2 }, OUT = -1.5, IN = -8.2, ARC = 5.3, EAVE = 9, REC = 31.16; // balcony front; glass set back under the slab; arcade's inner wall, roof edge; east end of the set-back
const STAIR = { w: 10.27, e: 12.2, top: 5.73, run: 9 }, STEPS = 28;

export function buildBroad(mesh, d) {
  const { quad, flat, plane, piece, wall, rect, prism, box, rail, words } = parts(mesh, d), win = styleKind('broad'), glazed = styleKind('broadGlass'), north = styleKind('broadNorth'), S = KIND.stone;
  const slab = (pts, y, top = PAVE) => prism(pts, y - SLAB, y, WHITE, { top, bottom: SOFFIT });
  const railing = (p, q, y) => { const F = plane(p, q); for (const h of [0.15, 0.42, 0.69, 0.96]) { piece(F, 0, F.l, y + h, y + h + 0.1, KIND.plain, RAIL, 0.05); const R = plane(q, p); piece(R, 0, R.l, y + h, y + h + 0.1, KIND.plain, RAIL, 0.05); } for (let s = 0.1; s < F.l; s += 2) rail(F, s - 0.04, s + 0.04, y, y + 1.06, 0.05, RAIL, KIND.plain, -0.05); };

  // ---- the slab: walls, roof, parapets, roof houses
  wall([T.w, T.s], [REC, T.s], FLOOR(0) - SLAB, 44.4, S, WHITE, [0, 1, 2, 3, 4].map((k) => [0.4, 46.6, FLOOR(k) + 0.05, FLOOR(k) + 3.5, win, WHITE]));
  wall([T.w, T.s], [EAVE, T.s], WING - 0.1, FLOOR(0) - SLAB, S, WHITE, [[5, 27, WING + 0.4, FLOOR(0) - 0.9, win, WHITE]]); wall([25.3, T.s], [REC, T.s], 44.4, 45.9, S, CONCRETE);
  { // blank concrete end with thin dark slots and panel joints
    const F = wall([REC, T.s], [T.e, T.s], FOOT, 45.9, S, CONCRETE); for (let k = 0; k < 6; k++) { piece(F, 6.3, 8.5, FLOOR(k) - 0.6, FLOOR(k) - 0.4, KIND.plain, DARK, 0.01); for (const h of [-1.4, 0.6]) piece(F, 4.9, F.l, FLOOR(k) + h, FLOOR(k) + h + 0.04, KIND.plain, JOINT, 0.01); }
    const E = wall([T.e, T.s], [T.e, T.n], FOOT, 42.6, S, CONCRETE); for (let k = -3; k < 6; k++) for (const h of [-1.4, 0.6]) piece(E, 0, E.l, FLOOR(k) + h, FLOOR(k) + h + 0.04, KIND.plain, JOINT, 0.01); for (let k = 0; k < 5; k++) piece(E, 9, 10.6, FLOOR(k) + 0.8, FLOOR(k) + 2.6, KIND.glass, DARK, 0.01);
  }
  wall([T.w, T.n], [T.w, T.s], FOOT, ROOFTOP, S, CONCRETE);
  { const F = wall([T.e, T.n], [T.w, T.n], FOOT, 42.6, S, WHITE, [-1, 0, 1, 2, 3, 4].map((k) => [1.5, 57, FLOOR(k) + 0.6, FLOOR(k) + 3.4, north, WHITE])); for (let k = 0; k < 6; k++) rail(F, 1, 57.5, FLOOR(k) - 0.4, FLOOR(k) + 0.4, 0.6, WHITE); }
  flat(rect(T.w, T.e, T.n, T.s), ROOFTOP, ROOF, KIND.gravel);
  { const n = plane([T.w, -22.2], [T.e, -22.2]); piece(n, 0, n.l, ROOFTOP, 42.6, S, WHITE); flat(rect(T.w, T.e, T.n, -22.2), 42.6, WHITE); const e = plane([40.16, T.n], [40.16, T.s]); piece(e, 0, e.l, ROOFTOP, 42.6, S, WHITE); flat(rect(40.16, T.e, -22.2, T.s), 42.6, WHITE); }
  box(-14, 25.3, -9.34, T.s, ROOFTOP, 44.4, WHITE, { top: null, skip: [1] }); box(-14.8, 27.7, -9.6, -3.9, 44.4, 44.85, WHITE, { top: ROOF, bottom: SOFFIT }); // white band above the louvres and its thin eave
  box(25.3, T.e, -12.34, T.s, ROOFTOP, 45.9, CONCRETE, { top: ROOF, skip: [1] }); box(6.2, 18.3, -14.4, -11.7, ROOFTOP, 44.3, RAIL, { top: ROOF }); box(23.3, 25.1, -22.1, -16.4, ROOFTOP, 46, WHITE); for (const u of [-6, 2, 30, 35]) box(u, u + 2.4, -18.4, -15.8, ROOFTOP, 42.9, RAIL);
  box(-21.84, -14.1, -11.34, T.s, FOOT, 46.9, CONCRETE); box(-21.84, T.w, T.n, -22.2, FOOT, 45.9, CONCRETE, { skip: [2] }); // west stair house and end fin

  // ---- balconies with railings and hanging timber louvres
  for (let k = 0; k <= 5; k++) {
    const y = FLOOR(k), last = k === 5; slab(rect(-17.75, 28.2, T.s, last ? -2.6 : OUT), y, last ? ROOF : PAVE); if (last) break;
    const F = plane([-17.75, OUT], [28.2, OUT]), B = plane([28.2, OUT], [-17.75, OUT]); railing([-14.79, OUT + 0.12], [28.2, OUT + 0.12], y - 0.15);
    for (let i = 0; i < 7; i++) { const h = y + 1.75 + i * 0.27, a = -0.75, z = 42.6; rail(F, a, z, h, h + 0.13, 0.12, WOOD, KIND.plain, -0.16); piece(B, B.l - z, B.l - a, h, h + 0.13, KIND.plain, WOOD, 0.16); }
    for (let u = -14.8; u < 28; u += 5.33) box(u - 0.08, u + 0.08, OUT + 0.08, OUT + 0.2, y, y + 3.55, RAIL, { kind: KIND.plain, top: null }); // louvre posts
  }
  for (let k = 0; k < 5; k++) { // blue glass boxes, and a bowed glass bay beside them
    const y = FLOOR(k); prism([[28.3, T.s], [28.3, -2.3], [31.05, OUT], [31.05, T.s]], y - 0.6, y + 2.2, BLUE, { kind: KIND.glass, top: BLUE2, bottom: BLUE2, skip: [3] });
    const bay = (e, y0, y1, c) => prism([[32.18 + e, T.s], [32.18 + e, -3.1], [32.6 + e, -2.4 - e], [33.1 - e, -2.4 - e], [33.7 - e, -3.1], [33.7 - e, T.s]], y0, y1, c, { kind: KIND.glass, bottom: DARK, skip: [5] });
    bay(0, y - 0.3, y + 3.1, k % 2 ? C('#6F8798') : BLUE2); bay(0, y + 3.1, y + 3.7, DARK);
  }
  box(31.1, 31.45, -2.2, -1.3, 13, 43.8, WHITE); flat(rect(31.1, 31.45, -2.2, -1.3), 13, WHITE, S, -1); for (let k = 0; k <= 5; k++) box(31.1, 31.45, T.s, -2.2, FLOOR(k) - 0.4, FLOOR(k), WHITE, { bottom: SOFFIT }); // white blade, tied to every floor
  box(34.3, 36.2, -6.2, -4.6, 9.4, 48.8, PALE, { kind: KIND.glass, bottom: SOFFIT }); { const F = plane([34.3, -4.6], [36.2, -4.6]); for (let y = 11.3; y < 48; y += 1.9) piece(F, 0, F.l, y, y + 0.06, KIND.plain, WHITE, 0.01); for (const s of [0, 0.92, 1.82]) piece(F, s, s + 0.08, 9.4, 48.8, KIND.plain, WHITE, 0.01); }

  // ---- base of the slab: a window storey at the face, two storeys of glass set back behind columns, a gallery between them
  { const F = plane([EAVE, T.s], [REC, T.s]), m = [0, 1, 2, 3].map((i) => [i ? i * 6 + 1.2 : 1.4, Math.min(i * 6 + 6.1, F.l - 0.3), L3 + 0.7, L3 + 3, glazed, FRAME]); wall([EAVE, T.s], [REC, T.s], L3 - SLAB, FLOOR(0) - SLAB, S, WHITE, m); }
  flat(rect(ARC, REC, IN, T.s), L3 - SLAB, SOFFIT, S, -1); wall([ARC, IN], [REC, IN], FOOT, L3 - SLAB, glazed, FRAME); wall([REC, IN], [REC, T.s], FOOT, L3 - SLAB, S, CONCRETE);
  for (const u of [9.73, 15.73, 21.73, 27.73]) box(u - 0.4, u + 0.4, -6.17, -5.37, FOOT, L3 - SLAB, WHITE, { top: null });
  box(16.2, 19.4, T.s - 0.1, -4.4, 10.8, 13.3, WHITE, { bottom: SOFFIT }); // the hanging white panel
  railing([STAIR.e, T.s - 0.05], [REC, T.s - 0.05], L2);

  // ---- low wing
  const W = [[-28.84, -2.34], [-28.84, 21.66], [-40.75, 21.66], [-40.75, 49.8], [ARC, 49.8]], band = (p, q, list = []) => { const F = wall(p, q, FOOT, WING, KIND.brick, BRICK, [[0, plane(p, q).l, L2 - 0.5, L2 + 0.1, S, WHITE], [0, plane(p, q).l, WING - 0.8, WING, S, WHITE], ...list]); for (let i = 0, n = Math.max(1, Math.round(F.l / 6.6)); i <= n; i++) { const s = Math.min(F.l - 0.3, Math.max(0.3, (F.l * i) / n)); piece(F, s - 0.3, s + 0.3, FOOT, WING, S, WHITE, 0.01); } };
  band(W[0], W[1], [[8, 12, 12.8, 15, win, WHITE], [16, 20, 12.8, 15, win, WHITE]]); band(W[1], W[2]); band(W[2], W[3], [[4, 9, 12.8, 15, win, WHITE], [18, 23, 12.8, 15, win, WHITE]]); band(W[3], W[4], [[7, 12, 8.2, 10.6, win, WHITE], [20, 25, 12.8, 15, win, WHITE], [33, 38, 12.8, 15, win, WHITE]]);
  wall([T.w, W[0][1]], W[0], FOOT, WING, S, WHITE); wall([T.w, T.s], [T.w, W[0][1]], FOOT, WING, S, WHITE); wall([ARC, 49.8], [EAVE, 49.8], 16, WING, S, WHITE); wall([EAVE, 49.8], [EAVE, T.s], 16, WING, S, WHITE);
  flat([W[0], W[1], W[2], W[3], [EAVE, 49.8], [EAVE, T.s], [T.w, T.s], [T.w, W[0][1]]], WING, ROOF, KIND.gravel); flat(rect(ARC, EAVE, T.s, 49.8), 16, SOFFIT, S, -1);
  box(-14.2, -9.6, 9.4, 18.4, WING, 18.1, WHITE); box(-9.6, -7, 1.3, 7.3, WING, 18, RAIL, { top: ROOF }); for (const [u, v] of [[-26, 24], [-19, 28], [-4, 21]]) box(u, u + 3, v, v + 4.4, WING, 17.5, PALE, { kind: KIND.glass });
  // the arcade: brick and glass behind, a gallery, tall white columns
  const COLS = [2.23, 8.23, 14.23, 21.23, 28.23, 35.23, 42.23, 48.23], inner = plane([ARC, 49.8], [ARC, IN]).l, at = (v) => 49.8 - v;
  for (const [y0, y1] of [[FOOT, L2 - SLAB], [L2, 16]]) { // a brick panel in every bay, glass at the north end, doors below
    const low = y0 < L2 - 1, list = []; for (let i = 3; i < 7; i++) { const a = at(COLS[i + 1]) + 0.6, z = at(COLS[i]) - 0.6; if (low && i % 2) list.push([a, z - 2.6, y0, y1, KIND.brick, BRICK], [z - 2.2, z, G, G + 2.7, glazed, FRAME]); else list.push([a, z, y0, y1, KIND.brick, BRICK]); }
    list.push([at(20.6), inner, low ? G : y0, y1, glazed, FRAME]); wall([ARC, 49.8], [ARC, IN], y0, y1, S, WHITE, list);
  }
  slab([[ARC, IN], [ARC, 49.8], [9.15, 49.8], [9.15, STAIR.top], [STAIR.e, STAIR.top], [STAIR.e, T.s], [REC, T.s], [REC, IN]], L2);
  railing([9.08, 49.7], [9.08, STAIR.top], L2); railing([ARC, 49.72], [9.1, 49.72], L2);
  for (const v of COLS) box(9.4, 10.06, v - 0.33, v + 0.33, FOOT, 15.9, WHITE);
  // tilted canopies, one to a bay: pale glass inside, white panel outside, on brackets
  const lift = (u) => 15.45 + (u - 8.7) * 0.53, sheet = (u0, u1, v0, v1, c, kind) => { for (const [up, h] of [[1, 0.1], [-1, -0.1]]) quad([[u0, lift(u0) + h, v0], [u1, lift(u1) + h, v0], [u1, lift(u1) + h, v1], [u0, lift(u0) + h, v1]], [-0.5 * up, up, 0], kind, c); for (const [v, n] of [[v0, -1], [v1, 1]]) quad([[u0, lift(u0) - 0.1, v], [u1, lift(u1) - 0.1, v], [u1, lift(u1) + 0.1, v], [u0, lift(u0) + 0.1, v]], [0, 0, n], S, WHITE); };
  [-4.4, ...COLS.slice(1, -1), 49.6].forEach((v0, i, l) => {
    const v1 = l[i + 1]; if (v1 === undefined) return; const a = v0 + 0.15, z = v1 - 0.15; sheet(8.75, 11.7, a, z, PALE, KIND.glass); sheet(11.7, 13.5, a, z, WHITE, S);
    { const F = plane([13.5, z], [13.5, a]); piece(F, 0, F.l, lift(13.5) - 0.1, lift(13.5) + 0.1, S, WHITE); }
    for (const v of [a + 1.6, (a + z) / 2, z - 1.6]) quad([[8.8, lift(8.8) - 0.12, v - 0.05], [11.7, lift(11.7) - 0.12, v - 0.05], [11.7, lift(11.7) - 0.12, v + 0.05], [8.8, lift(8.8) - 0.12, v + 0.05]], [0.5, -1, 0], KIND.plain, RAIL);
  });
  for (const v of COLS) for (const s of [-0.08, 0.08]) quad([[9.9, 14, v + s], [12.6, lift(12.6) - 0.35, v + s], [12.6, lift(12.6) - 0.1, v + s], [9.9, 14.35, v + s]], [0, 0, s], KIND.plain, WHITE);

  // ---- outside stair behind its long concrete wall
  const rise = (L2 - G) / STEPS, run = STAIR.run / STEPS;
  for (let i = 1; i < STEPS; i++) box(STAIR.w, STAIR.e, STAIR.top + (i - 1) * run, STAIR.top + i * run, FOOT, L2 - i * rise, CONCRETE, { skip: [3] });
  box(12.27, 13.2, -4.7, 6.7, FOOT, 13.2, CONCRETE, { skip: [1] }); box(12.27, 13.2, 6.7, 21.7, FOOT, 10.9, CONCRETE); wall([12.27, 6.7], [13.2, 6.7], 10.9, 13.2, S, CONCRETE);
  words(plane([13.2, 21.7], [13.2, -4.7]), 'BROAD ART CENTER', 0.8, 9.9, 0.06, INK);

  // ---- north wings
  const block = (u0, u1, v0, v1, top, skip = []) => { const p = rect(u0, u1, v0, v1); p.forEach((a, i) => { if (skip.includes(i)) return; const q = p[(i + 1) % 4], l = plane(a, q).l; wall(a, q, FOOT, top, S, WHITE, top > 13 ? [[1, l - 1, top - 4, top - 1.4, win, WHITE]] : []); }); flat(p, top, ROOF, KIND.gravel); };
  block(-8.84, 4.3, -43.34, T.n, WING, [1]); block(-2.84, 3.3, -52.34, -43.34, 11.8, [1]); block(22.16, 38.3, -43.34, T.n, WING, [1]);
  { const p = [[-22.4, -28.4], [-10.6, -28.4], [-8.84, -28.4], [-8.84, -46.34], [-16.9, -46.34]]; prism(p, FOOT, 14.6, WHITE, { top: ROOF, topKind: KIND.gravel }); }
  prism([[19.16, -53.25], [19.16, -23.34], [43.3, -23.34], [43.3, -53.25]], FOOT, 11.65, WHITE, { top: ROOF, topKind: KIND.gravel }); box(24, 35, -50, -45.4, 11.65, 13.6, RAIL, { top: ROOF });
}

// Studios off a long corridor in the slab, big workshops in the wing. The rooms are a guess, the storeys fit the outside.
buildBroad.interior = () => {
  const walls = [], tower = [[G, 11], [L2, 15.8], [L3, 19.8], ...[0, 1, 2, 3, 4].map((k) => [FLOOR(k), FLOOR(k) + 3.2])];
  tower.forEach(([y, top], i) => { const s = i < 2 ? IN - 1 : T.s - 1; doored(walls, T.w + 1, -13.7, 40, -13.7, y, top, 8); for (let u = -10.3; u < 40; u += 8) walls.push([u, T.n + 1, u, -13.7, y, top], [u + 4, -13.7, u + 4, s, y, top]); });
  for (const [y, top] of tower.slice(0, 2)) { for (const v of [9.7, 22.7, 36.7]) doored(walls, -28, v, 4.5, v, y, top, 11); doored(walls, -12.3, -1, -12.3, 49, y, top, 12); }
  return { floors: [G, L2, L3, ...[0, 1, 2, 3, 4, 5].map(FLOOR)], walls, columns: [], floorColor: C('#A19E97').toArray(), wallColor: C('#DEDCD4').toArray() };
};

// Level ground under the arcade and the set-back glass
buildBroad.grade = (u, v, h) => (u > ARC - 1 && u < 14.5 && v > IN - 1 && v < 52 ? Math.min(h, G - 0.02) : h);
