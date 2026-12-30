// Charles E. Young Research Library: three storeys behind a white concrete lattice, standing on columns over a set-back glass floor,
// on a podium fenced with upright boards; a wide flat entrance canopy on white columns with the name along its edge.
// Sources and guesses: research/way-422876535.md. Local metres: u east, v south, y absolute. Heights read from the lidar.
import { KIND } from '../mesh.js';
import { C, styleKind, parts, doored } from './parts.js';

const WHITE = C('#E3DFD4'), ROOF = C('#E6E7E3'), PEBBLE = C('#A39480'), GLASS = C('#28323C'), FRAME = C('#3C4144'), BOARD = C('#8E7D6B'), SLAT = C('#A4937E'), BASE = C('#C6BFB1'), PAVE = C('#C4B9A8'), INK = C('#45413B'), SOFFIT = C('#D6D1C5'), SLOT = C('#3A3A38'), METAL = C('#AEB2B1');
// 1 m cell lines stand at u .12, v .12 and y .2, set by the podium's coping and foot. Walls stand 7 cm outside a line, so the lattice fills the row in front
const FOOT = -0.78, DECK = 10.25, LOW = 14.25, TOP = 26.9, FLOOR = 5.75, PLAZA = 5.25;
const T = { w: -36.95, e: 36.19, n: -28.95, s: 26.19, out: 0.5 }, G = { w: -33.95, e: 33.19, n: -25.95, s: 23.19 }, P = { w: -38.4, e: 39.06, n: -30.4, s: 26.06 };
const DOOR = { w: 9.19, e: 29.05, n: 20.19 }, CANOPY = { w: 8.7, e: 29.5, s: 40.4 }, EDGE = 40.12;

export function buildYrl(mesh, d) {
  const { flat, plane, piece, wall, rect, box, fin, rail, words, width } = parts(mesh, d), glass = styleKind('yrlGlass');

  // ---- the lattice box
  const c = [[T.w, T.n], [T.w, T.s], [T.e, T.s], [T.e, T.n]], o = T.out, ROW = (TOP - LOW) / 3;
  c.forEach((p, i) => {
    const F = plane(p, c[(i + 1) % 4]), n = Math.round(F.l / 1.22), m = F.l / n;
    for (let k = 0; k < n; k++) piece(F, k * m, (k + 1) * m, LOW, TOP, k % 2 ? KIND.glass : KIND.stone, k % 2 ? GLASS : PEBBLE); // dark slots and pebbled panels by turns
    for (let k = 1; k < n; k++) fin(F, k * m, 0.4, 0.26, LOW, TOP, o, WHITE);
    rail(F, 0, F.l, LOW, LOW + 0.45, o, WHITE); rail(F, 0, F.l, TOP - 0.55, TOP, o, WHITE);
    for (const r of [1, 2]) { const y = LOW + r * ROW; piece(F, 0, F.l, y - 0.3, y + 0.3, KIND.stone, WHITE, 0.01); for (const h of [-0.52, 0.3]) rail(F, 0, F.l, y + h, y + h + 0.22, o - 0.1, WHITE); }
    const [u, , v] = F.at(0, 0, 0), x = u < 0 ? [u - o, u] : [u, u + o], z = v < 0 ? [v - o, v] : [v, v + o]; box(...x, ...z, LOW, TOP, WHITE, { top: null }); // corner post
  });
  const edge = rect(T.w - o, T.e + o, T.n - o, T.s + o); flat(edge, TOP, ROOF, KIND.gravel); flat(edge, LOW, SOFFIT, KIND.stone, -1);

  // ---- the set-back floor under it, and the columns that carry the box
  const g = rect(G.w, G.e, G.n, G.s); g.forEach((p, i) => wall(p, g[(i + 1) % 4], DECK, LOW, glass, FRAME));
  const post = (u, v, y0, y1, w = 0.42) => box(u - w, u + w, v - w, v + w, y0, y1, WHITE, { top: null });
  for (let i = 0; i < 10; i++) for (const v of [-28.38, 25.62]) post(-36.38 + 8 * i, v, DECK, LOW); for (let i = 1; i < 6; i++) for (const u of [-36.38, 35.62]) post(u, -28.38 + 9 * i, DECK, LOW);

  // ---- podium: board fence above, plain wall with a window ribbon below where the ground drops away
  const fence = (p, q, low) => {
    const F = wall(p, q, FOOT, DECK - 0.6, KIND.stone, BOARD, low ? [[0, plane(p, q).l, FOOT, FLOOR, KIND.stone, BASE]] : []), n = Math.round(F.l / 0.6);
    for (let k = 0; k < n; k++) piece(F, (k + 0.25) * (F.l / n), (k + 0.75) * (F.l / n), low ? FLOOR : FOOT, DECK - 0.6, KIND.plain, SLAT, 0.01);
    if (low) piece(F, 1, F.l - 1, 2.6, 4.7, glass, FRAME, 0.01);
  };
  fence([P.w, P.n], [P.w, P.s], true); fence([P.e, P.s], [P.e, P.n], true); fence([P.e, P.n], [P.w, P.n], true); fence([P.w, P.s], [DOOR.w, P.s]); fence([DOOR.e, P.s], [P.e, P.s]);
  box(-38.86, 39.6, -30.86, 26.5, DECK - 0.6, DECK, WHITE, { topKind: KIND.gravel, bottom: SOFFIT });

  // ---- entrance: canopy, porch floor running back under the building to a glass front, three steps down to the plaza
  box(CANOPY.w, CANOPY.e, 26.5, CANOPY.s, DECK - 0.6, DECK, WHITE, { topKind: KIND.gravel, bottom: SOFFIT, skip: [3] });
  for (const v of [22.5, 30.5, 36.6]) for (const u of [12.6, 19.1, 25.6]) flat(rect(u - 1.3, u + 1.3, v - 0.13, v + 0.13), DECK - 0.61, SLOT, KIND.plain, -1);
  for (const v of [39.62, 33.62, 27.62]) for (const u of [9.62, 15.62, 22.62, 28.62]) post(u, v, FLOOR, DECK - 0.6, 0.34);
  wall([DOOR.w, DOOR.n], [DOOR.e, DOOR.n], FLOOR, DECK - 0.6, glass, FRAME); wall([DOOR.w, P.s], [DOOR.w, DOOR.n], FLOOR, DECK - 0.6, KIND.stone, BOARD); wall([DOOR.e, DOOR.n], [DOOR.e, P.s], FLOOR, DECK - 0.6, KIND.stone, BOARD);
  { const F = plane([DOOR.w, DOOR.n], [DOOR.e, DOOR.n]), m = F.l / 2; for (const s of [-3.2, -1.6, 0, 1.6, 3.2]) piece(F, m + s - 0.07, m + s + 0.07, FLOOR, FLOOR + 2.5, KIND.plain, METAL, 0.01); piece(F, m - 3.27, m + 3.27, FLOOR + 2.5, FLOOR + 2.7, KIND.plain, METAL, 0.01); }
  flat(rect(DOOR.w, DOOR.e, DOOR.n, P.s), FLOOR, PAVE); box(CANOPY.w, CANOPY.e, P.s, EDGE, FOOT, FLOOR, BASE, { top: PAVE, skip: [3] });
  for (const k of [0, 1]) box(CANOPY.w, CANOPY.e, EDGE + k * 0.35, EDGE + (k + 1) * 0.35, FOOT, FLOOR - (k + 1) / 6, BASE, { top: PAVE, skip: [3] });
  for (const u of [9.62, 28.62]) for (const [v0, v1] of [[27.96, 33.28], [33.96, 39.28]]) box(u - 0.2, u + 0.2, v0, v1, FLOOR, FLOOR + 0.9, WHITE); // side parapets
  { const F = plane([CANOPY.w, CANOPY.s], [CANOPY.e, CANOPY.s]), t = 'CHARLES E YOUNG RESEARCH LIBRARY', e = 0.08; words(F, t, (F.l - width(t, e)) / 2, DECK - 0.5, e, INK); }

  // ---- on the roof: a solid block, and machinery behind a screen
  box(-30.4, -13.4, -12.8, 11.05, TOP, 30.5, WHITE, { topKind: KIND.gravel });
  const outer = rect(-13.4, 22.05, -12.8, 11.05), inner = [[-13.4, -11.95], [-13.4, 10.19], [21.19, 10.19], [21.19, -11.95]];
  for (const i of [1, 2, 3]) { const j = (i + 1) % 4; wall(outer[i], outer[j], TOP, 30.2, KIND.stone, WHITE); wall(inner[j], inner[i], TOP, 30.2, KIND.stone, BASE); flat([outer[i], outer[j], inner[j], inner[i]], 30.2, WHITE); }
  box(10.2, 19.9, -8.8, -1.2, TOP, 30.7, METAL, { top: ROOF }); box(6.2, 19.9, 2.2, 7.8, TOP, 30.4, METAL, { top: SLOT }); box(-8.4, -2.2, -9.4, -5.9, TOP, 30.1, WHITE); box(-9, 3, -2, 3.5, TOP, 28.2, METAL);
}

// Six levels of a library: stacks in rows, a core with stairs and lifts. The rooms are a guess, the storeys fit the outside.
buildYrl.interior = () => {
  const walls = [], columns = [], up = [[1.9, 5], [6.2, 9.4], [11, 14], [15, 18.2], [19.2, 22.2], [23.2, 26]];
  up.forEach(([y, top], i) => {
    const [w, e, n, s] = i < 2 ? [P.w + 1, P.e - 1, P.n + 1, i ? 19 : 25] : i === 2 ? [G.w + 1, G.e - 1, G.n + 1, G.s - 1] : [T.w + 1, T.e - 1, T.n + 1, T.s - 1];
    doored(walls, -8, -8, 10, -8, y, top); doored(walls, -8, 6, 10, 6, y, top); walls.push([-8, -8, -8, 6, y, top], [10, -8, 10, 6, y, top], [1, -8, 1, 6, y, top]);
    for (let u = w + 2; u < e - 2; u += 3) if (u < -11 || u > 13) walls.push([u, n + 3, u, -11, y, y + 2], [u, 9, u, s - 3, y, y + 2]); // book stacks
    for (let u = -28.38; u < e; u += 8) for (const v of [-19.38, -10.38, 7.62, 16.62]) columns.push([u, v, y, top]);
  });
  return { floors: [1.9, FLOOR, 10.2, 15, 19.2, 23.2, TOP], walls, columns, floorColor: C('#8C8576').toArray(), wallColor: C('#B79F80').toArray() };
};

// The ground stays just under the porch and its steps, so a hole in the floor is no pit
buildYrl.grade = (u, v, h) => {
  if (u > DOOR.w + 0.6 && u < DOOR.e - 0.6 && v > DOOR.n + 0.6 && v < EDGE - 0.5) return 5;
  return u > CANOPY.w - 0.6 && u < CANOPY.e + 0.6 && v > DOOR.n - 1 && v < 43 ? Math.min(h, v < EDGE + 0.6 ? 5 : PLAZA) : h;
};
