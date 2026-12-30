// School of Law: brick wings under hipped tile roofs round flat-roofed classrooms; a front block with three tall stone portals over broad steps
// and the name on a wall; at the south-east corner the law library, striped in brick and cream stone, with pergolas and a stepped lantern tower.
// Sources and guesses: research/way-422876640.md. Local metres: u east, v south, y absolute. Heights read from the lidar.
import { KIND } from '../mesh.js';
import { C, styleKind, parts, doored } from './parts.js';

const BRICK = C('#AC7C6A'), CREAM = C('#DCCFB4'), TILE = C('#B87C64'), ROOF = C('#B9AD96'), DARKROOF = C('#6E6C6B'), PAVE = C('#CFC4AF'), GLASS = C('#34495A'), BAR = C('#D3CBB8'), SHADE = C('#3B3532'), INK = C('#453E37'), METAL = C('#A7A9A6'), SOFFIT = C('#CBBEA4'), GREEN = C('#5E7F42');
// 1 m cell lines stand at u .77, v .43 and y .5; walls stand 7 cm outside one of them
const FOOT = -3.48, EAVE = 13.5, STOREY = 4, OVER = 0.91;
const FRONT = { w: -38.3, e: -12.16, n: 8.36, s: 42.5, top: 8.65 }, FLOOR = 1.25, PORCH = { w: -25.16, e: -13.3, n: 37.5, s: 41.36, top: 6.9 }, DOORS = [-23.23, -19.23, -15.23], HEAD = 6.5;
const TERRACE = { w: -27.23, e: -8.23, s: 46.43 }, STEP = { w: -17.23, rise: 0.16, run: 0.36, n: 10 };
const LIB = { w: 14.7, e: 36.84, n: 35.36, s: 57.5, base: -1.6, deck: 14.4, top: 18.4, uw: 19.7, us: 53.5 }, EAST = { w: 36, e: 52.84, n: 45.36, s: 61.5 }, PASS = { n: 54.5, top: 2.4 };

export function buildLaw(mesh, d) {
  const { b, quad, flat, plane, piece, wall, rect, box, rail, words, width } = parts(mesh, d), law = styleKind('law'), S = KIND.stone, B = KIND.brick; mesh.layers.roof.color = TILE;

  // ---- the older wings. face: brick with `rows` rows of stone-framed windows down from the eaves
  const face = (p, q, top, rows) => { const F = plane(p, q), low = top - rows * STOREY; piece(F, 0, F.l, FOOT, low, B, BRICK); piece(F, 0, F.l, low, top, law, BRICK); piece(F, 0, F.l, low - 0.3, low, S, CREAM, 0.01); return F; };
  const mass = (pts, top, rows, roof) => { pts.forEach((p, i) => face(p, pts[(i + 1) % pts.length], top, rows)); flat(pts, top, roof ?? ROOF, KIND.gravel); };
  const hip = (u0, u1, v0, v1, y, rise, ridge) => { rect(u0, u1, v0, v1).forEach((p, i, l) => face(p, l[(i + 1) % 4], y, 3)); b.hipRoof(u0, u1, v0, v1, y, rise, { overhang: OVER, soffit: 'castStone', fascia: 0.28, ridge }); };
  hip(-60.7, -27.16, -52.64, -33.5, EAVE, 3.6, 'x'); hip(-27.3, 22.84, -51.64, -37.5, EAVE, 2.9, 'x'); hip(-29.3, -15.16, -36.64, 9.5, EAVE, 2.9, 'z'); hip(-27.3, 24.84, 18.36, 33.5, EAVE, 2.7, 'x'); hip(-71.3, -59.16, -41.64, -21.5, 11, 2.3, 'z');
  mass(rect(-66.3, -60.16, -48.64, -41.5), 11, 3);
  // flat-roofed classrooms between them
  mass(rect(-15.3, 2.84, -37.5, -1.5), 8.7, 2); mass(rect(-15.3, 16.84, -37.5, -31.5), 10.9, 2); mass(rect(2.7, 16.84, -31.64, -1.5), 10.9, 2); mass(rect(-19.3, 16.84, -1.64, 18.5), 10.3, 2); mass(rect(16.7, 33.84, -32.64, -8.5), 7.8, 1); mass(rect(16.7, 33.84, -8.64, 18.5), 8.7, 1);
  mass([[33, -12.64], [33, 10.5], [41.6, 10.5], [39.1, -12.64]], 10, 2, DARKROOF); mass(rect(-12.3, 14.84, 33.36, 37.5), 6.1, 1);
  box(4, 13.7, 11.4, 15.4, 10.3, 12, METAL); for (const [u, v, w, l, y] of [[-10, -24, 5, 3, 8.7], [-6, -10, 3, 5, 8.7], [6, -26, 4, 3, 10.9], [9, -14, 3, 3, 10.9], [22, -22, 4, 4, 7.8], [21, 4, 5, 3, 8.7]]) box(u, u + w, v, v + l, y, y + 1.3, METAL);

  // ---- front block: three tall portals into a porch, terrace, steps, the name on its wall
  const { w, e, n, s, top } = FRONT, reveal = (k) => k - 1;
  face([w, n], [w, s], top, 2); face([e, s], [e, n], top, 2); face([e, n], [w, n], top, 2); flat(rect(w, e, n, s), top, ROOF, KIND.gravel);
  { const F = wall([w, s], [e, s], FOOT, top, B, BRICK, DOORS.map((u) => [reveal(u) - w, reveal(u) - w + 2, FLOOR, HEAD, null])); wall([e, PORCH.s], [PORCH.w - 1, PORCH.s], FLOOR, PORCH.top, B, BRICK, [...DOORS].reverse().map((u) => [e - u - 1, e - u + 1, FLOOR, HEAD, null]));
    for (const u of DOORS) { // stone surrounds and reveals
      const a = u - 1 - w, z = a + 2; for (const [s0, s1, y0, y1] of [[a - 0.42, a, FLOOR, HEAD + 0.45], [z, z + 0.42, FLOOR, HEAD + 0.45], [a, z, HEAD, HEAD + 0.45]]) piece(F, s0, s1, y0, y1, S, CREAM, 0.08);
      quad([[u - 1, FLOOR, s + 0.08], [u - 1, FLOOR, PORCH.s], [u - 1, HEAD, PORCH.s], [u - 1, HEAD, s + 0.08]], [1, 0, 0], S, CREAM); quad([[u + 1, FLOOR, s + 0.08], [u + 1, FLOOR, PORCH.s], [u + 1, HEAD, PORCH.s], [u + 1, HEAD, s + 0.08]], [-1, 0, 0], S, CREAM); flat(rect(u - 1, u + 1, PORCH.s, s + 0.08), HEAD, CREAM, S, -1);
    }
    piece(F, 0, 12.4, 2.2, 2.45, S, CREAM, 0.01); }
  for (const F of [plane([w, n], [w, s]), plane([w, s], [e, s]), plane([e, s], [e, 33.5])]) rail(F, 0, F.l, top - 0.45, top + 0.05, 0.45, CREAM);
  { const F = wall([PORCH.w, PORCH.n], [PORCH.e, PORCH.n], FLOOR, PORCH.top, B, BRICK, DOORS.map((u) => [u - 1.1 - PORCH.w, u + 1.1 - PORCH.w, FLOOR, 5.6, KIND.glass, SHADE])); for (const u of DOORS) { const c = u - PORCH.w; for (const k of [-1.1, -0.05, 1]) piece(F, c + k, c + k + 0.1, FLOOR, 5.6, KIND.plain, BAR, 0.01); piece(F, c - 1.1, c + 1.1, 3.7, 3.85, KIND.plain, BAR, 0.01); } }
  wall([PORCH.w, PORCH.s], [PORCH.w, PORCH.n], FLOOR, PORCH.top, B, BRICK); wall([PORCH.e, PORCH.n], [PORCH.e, PORCH.s], FLOOR, PORCH.top, B, BRICK); flat(rect(PORCH.w, PORCH.e, PORCH.n, PORCH.s), PORCH.top, SOFFIT, S, -1);
  flat(rect(PORCH.w, PORCH.e, PORCH.n, s), FLOOR, PAVE); box(TERRACE.w, TERRACE.e, s, TERRACE.s, FOOT, FLOOR, CREAM, { top: PAVE, skip: [] });
  for (let i = 1; i < STEP.n; i++) box(STEP.w, TERRACE.e, TERRACE.s + (i - 1) * STEP.run, TERRACE.s + i * STEP.run, FOOT, FLOOR - i * STEP.rise, CREAM, { top: PAVE, skip: [3] });
  box(TERRACE.w, STEP.w - 0.02, TERRACE.s - 0.93, TERRACE.s + 0.6, FOOT, 2.35, CREAM); box(TERRACE.w + 0.5, STEP.w - 0.6, TERRACE.s + 1, TERRACE.s + 2.2, FOOT, 0.9, GREEN, { kind: KIND.plain });
  { const F = plane([TERRACE.w, TERRACE.s + 0.6], [STEP.w, TERRACE.s + 0.6]), t = 'SCHOOL OF LAW', k = 0.115; words(F, t, (F.l - width(t, k)) / 2, 1.45, k, INK); }

  // ---- the library: brick with cream courses and barred windows. list: [s, y, w, h] windows in wall metres
  const pane = (F, [a, y, l, h]) => { piece(F, a, a + l, y, y + h, KIND.glass, GLASS); const k = Math.max(2, Math.round(l / 0.75)), r = Math.max(2, Math.round(h / 1.05)); for (let i = 0; i <= k; i++) { const x = a + ((l - 0.09) * i) / k; piece(F, x, x + 0.09, y, y + h, KIND.plain, BAR, 0.01); } for (let i = 0; i <= r; i++) { const o = y + ((h - 0.09) * i) / r; piece(F, a, a + l, o, o + 0.09, KIND.plain, BAR, 0.01); } };
  const striped = (p, q, y0, y1, list = [], more = false) => {
    const F = wall(p, q, y0, y1, B, BRICK, list.map(([a, y, l, h]) => [a, a + l, y, y + h, null])); for (const W of list) pane(F, W);
    const course = (y, h) => { if (y < y0 || y + h > y1 + 0.01) return; let from = 0; for (const [a, wy, l, wh] of [...list].sort((m, o) => m[0] - o[0])) if (wy < y + h && wy + wh > y) { piece(F, from, a, y, y + h, S, CREAM, 0.01); from = Math.max(from, a + l); } piece(F, from, F.l, y, y + h, S, CREAM, 0.01); };
    for (let k = -1; k < 8; k++) { const y = LIB.base + k * STOREY; course(y - 0.18, 0.36); if (y > 5 || y < 0) for (const o of more ? [0.55, 0.95, 1.35, 1.75, 2.15, 2.55, 2.95, 3.35] : [1.5, 1.95, 2.4, 2.85]) course(y + o, 0.18); }
    return F;
  };
  const grid = (l, floors, every = 4.1, wide = 1.7, tall = 2.1) => { const m = Math.max(1, Math.round((l - 1) / every)); return floors.flatMap((f) => Array.from({ length: m }, (_, i) => [(l * (i + 0.5)) / m - wide / 2, LIB.base + f * STOREY + 0.95, wide, tall])); };
  const cap = (F, y, k = 0.35) => rail(F, 0, F.l, y - 0.35, y + 0.1, k, CREAM), len = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
  const L = LIB, side = (p, q, y1, floors, o) => striped(p, q, FOOT, y1, grid(len(p, q), floors, o));
  // three storeys with a pergola deck on top, the fourth set back behind it
  cap(side([L.w, L.n], [L.w, L.s], L.deck, [2, 3]), L.deck); { const F = plane([L.w, L.n], [L.w, L.s]); for (let i = 0; i < 4; i++) { piece(F, 1.6 + i * 4, 4.4 + i * 4, 2.6, 5.6, KIND.glass, SHADE, 0.01); piece(F, 1.6 + i * 4, 4.4 + i * 4, 5.6, 5.85, S, CREAM, 0.01); } } // the dark ground-floor openings
  { const p = [L.w, L.s], q = [EAST.w + 0.7, L.s], l = len(p, q), open = []; for (let i = 0; i < 5; i++) open.push([1.07 + i * 4, L.base - 0.1, 3, PASS.top - L.base + 0.1]); // an open passage behind brick piers
    const F = wall(p, q, FOOT, L.deck, B, BRICK, [...open.map(([a, y, k, h]) => [a, a + k, y, y + h, null]), ...grid(l, [1, 2, 3]).map(([a, y, k, h]) => [a, a + k, y, y + h, null])]); for (const W of grid(l, [1, 2, 3])) pane(F, W);
    const G = grid(l, [2]).concat(); for (const f of [1, 2, 3, 4]) piece(F, 0, l, L.base + f * 4 - 0.18, Math.min(L.deck, L.base + f * 4 + 0.18), S, CREAM, 0.01); for (const f of [2, 3]) for (const o of [1.5, 1.95, 2.4, 2.85]) { let from = 0; for (const [a, , k] of G) { piece(F, from, a, L.base + f * 4 + o, L.base + f * 4 + o + 0.18, S, CREAM, 0.01); from = a + k; } piece(F, from, l, L.base + f * 4 + o, L.base + f * 4 + o + 0.18, S, CREAM, 0.01); } cap(F, L.deck);
    const I = plane([EAST.w + 0.7, 56.36], [L.w, 56.36]); wall([EAST.w + 0.7, 56.36], [L.w, 56.36], L.base, PASS.top, B, BRICK, open.map(([a, y, k, h]) => [I.l - a - k, I.l - a, y, y + h, null]).reverse());
    for (const [a, , k] of open) for (const [x, o] of [[a, 1], [a + k, -1]]) quad([[L.w + x, L.base, 56.36], [L.w + x, L.base, L.s], [L.w + x, PASS.top, L.s], [L.w + x, PASS.top, 56.36]], [o, 0, 0], S, CREAM);
    const e1 = 35.7; wall([15.84, PASS.n - 1.0], [e1, PASS.n - 1.0], L.base, PASS.top, S, CREAM, [1.6, 5.6, 9.6, 13.6].map((a) => [a, a + 3, L.base + 0.05, 1.7, KIND.glass, GLASS])); wall([15.84, 56.36], [15.84, PASS.n - 1.0], L.base, PASS.top, B, BRICK); wall([e1, PASS.n - 1.0], [e1, 56.36], L.base, PASS.top, B, BRICK);
    flat(rect(15.84, e1, PASS.n - 1, L.s), L.base, PAVE); flat(rect(15.84, e1, PASS.n - 1, L.s), PASS.top, SOFFIT, S, -1); }
  striped([L.w, L.n], [L.w, L.n + 0.02], FOOT, L.deck); wall([L.e, L.n], [L.w, L.n], FOOT, L.deck, B, BRICK); flat(rect(L.w, L.e, L.n, L.s), L.deck, PAVE);
  cap(striped([L.uw, L.n], [L.uw, L.us], L.deck, L.top, grid(L.us - L.n, [4])), L.top, 0.2); cap(striped([L.uw, L.us], [L.e, L.us], L.deck, L.top, grid(L.e - L.uw, [4])), L.top, 0.2); striped([L.e, L.us], [L.e, L.n], L.deck, L.top); striped([L.e, L.n], [L.uw, L.n], L.deck, L.top, grid(L.e - L.uw, [4])); flat(rect(L.uw, L.e, L.n, L.us), L.top, DARKROOF, KIND.gravel);
  const pier = (u, v, y0, y1) => { box(u - 0.42, u + 0.42, v - 0.42, v + 0.42, y0, y1, BRICK, { kind: B, top: CREAM }); for (const [p, q] of rect(u - 0.42, u + 0.42, v - 0.42, v + 0.42).map((p, i, l) => [p, l[(i + 1) % 4]])) { const F = plane(p, q); for (let y = y0 + 0.35; y < y1 - 0.2; y += 0.62) piece(F, 0, F.l, y, y + 0.26, S, CREAM, 0.01); } };
  const beam = (u0, u1, v0, v1, y) => box(u0, u1, v0, v1, y, y + 0.3, CREAM, { bottom: CREAM });
  for (let u = 15.27; u < 36; u += 4) { pier(u, 56.93, L.deck, 17.1); beam(u - 0.12, u + 0.12, L.us, 58, 17.4); if (u + 2 < 36) beam(u + 1.88, u + 2.12, L.us, 58, 17.4); } for (let v = 52.93; v > 36; v -= 4) { pier(15.27, v, L.deck, 17.1); beam(14.2, L.uw, v - 0.12, v + 0.12, 17.4); beam(14.2, L.uw, v + 1.88, v + 2.12, 17.4); }
  beam(14.9, 36.5, 56.75, 57.1, 17.1); beam(15.1, 15.45, 36.4, 57.1, 17.1);
  for (const u of [12.27, 16.27, 20.27, 24.27, 28.27, 32.27, 35.27]) { pier(u, 60.93, FOOT, 5.4); beam(u - 0.13, u + 0.13, 57.5, 61.8, 5.7); beam(u + 1.37, u + 1.63, u < 14 ? 60.4 : 57.5, 61.8, 5.7); } pier(12.27, 57.93, FOOT, 5.4); beam(11.4, 36, 60.72, 61.12, 5.4); beam(12.05, 12.45, 57.5, 61.8, 5.4); // garden pergola

  // the east part and its tower, stepping back three times under a thin oversailing roof
  const E = EAST, T = [43.7, E.e, 52.36, E.s];
  cap(side([E.w, L.s], [E.w, E.s], L.top, [1, 2, 3, 4]), L.top, 0.2); striped([E.w, E.n], [E.w, L.s], L.deck - 0.2, L.top); cap(side([E.w, E.s], [T[0], E.s], L.top, [0, 1, 2, 3, 4], 3.6), L.top, 0.2); cap(side([E.e, T[2]], [E.e, E.n], L.top, [0, 1, 2, 3, 4], 3.4), L.top, 0.2); cap(side([E.e, E.n], [E.w, E.n], L.top, [1, 2, 3, 4]), L.top, 0.2); flat(rect(E.w, E.e, E.n, E.s), L.top, DARKROOF, KIND.gravel);
  const tier = (u0, u1, v0, v1, y0, y1, open) => rect(u0, u1, v0, v1).forEach((p, i, l) => { const q = l[(i + 1) % 4], k = len(p, q); cap(striped(p, q, y0, y1, open(k, i), true), y1, 0.25); });
  const T1 = (k) => [[k / 2 - 2.2, 0.0 + LIB.base + 0.8, 1.7, 2.2], [k / 2 + 0.5, LIB.base + 0.8, 1.7, 2.2], ...[1, 2, 3].flatMap((f) => [[k / 2 - 2.2, LIB.base + f * 4 + 0.95, 1.7, 2.1], [k / 2 + 0.5, LIB.base + f * 4 + 0.95, 1.7, 2.1]]), [k / 2 - 1.9, 14.7, 3.8, 4.7]];
  const tw = [[T[0], T[2]], [T[0], T[3]], [T[1], T[3]], [T[1], T[2]]]; cap(striped(tw[1], tw[2], FOOT, 20.3, T1(T[1] - T[0]), true), 20.3); cap(striped(tw[2], tw[3], FOOT, 20.3, T1(T[3] - T[2]), true), 20.3); cap(striped(tw[0], tw[1], L.top, 20.3, [], true), 20.3); cap(striped(tw[3], tw[0], L.top, 20.3, [], true), 20.3); flat(rect(...T), 20.3, CREAM);
  tier(44.7, 51.84, 53.36, 60.5, 20.3, 23.9, (k) => [[k / 2 - 1.7, 20.8, 3.4, 2.4]]); flat(rect(44.7, 51.84, 53.36, 60.5), 23.9, CREAM); tier(45.7, 50.84, 54.36, 59.5, 23.9, 26.5, (k) => [[k / 2 - 1.6, 24.4, 3.2, 1.7]]); box(44.75, 51.8, 53.4, 60.45, 26.5, 26.95, CREAM, { bottom: SOFFIT });
  // the lower part along the drive
  const D = [[33.7, 10.36], [33.7, 44.5], [46.4, 44.5], [46.6, 36.7], [49.7, 36.7], [48.8, 24.5], [47.8, 16.9], [42.7, 17.4], [41.7, 10.36]]; D.forEach((p, i) => cap(striped(p, D[(i + 1) % D.length], FOOT, 14.2, len(p, D[(i + 1) % D.length]) > 4 ? grid(len(p, D[(i + 1) % D.length]), [1, 2, 3]) : []), 14.2, 0.2)); flat(D, 14.2, DARKROOF, KIND.gravel); box(36, 41, 26, 31, 14.2, 15.6, METAL);
}

// Classrooms along corridors in the wings, reading rooms and stacks in the library. The rooms are a guess.
buildLaw.interior = () => {
  const walls = [], ys = [[-1.6, 1.4], [1.6, 5.2], [5.6, 9.2], [9.6, 13]];
  for (const [y, top] of ys.slice(1)) {
    for (const [a, v, e, side0, side1] of [[-59, -43.5, -28, -51, -35], [-25, -44.5, 21, -50, -39], [-26, 26, 23, 20, 32]]) { doored(walls, a, v, e, v, y, top, 8); for (let u = a + 6; u < e; u += 8) walls.push([u, side0, u, v, y, top], [u + 4, v, u + 4, side1, y, top]); }
    doored(walls, -22, -34, -22, 8, y, top, 8); for (let v = -30; v < 8; v += 8) walls.push([-28, v, -22, v, y, top], [-22, v + 4, -17, v + 4, y, top]);
    if (top < 10) for (const v of [-25, -13, 1, 10]) doored(walls, -14, v, 32, v, y, top, 11);
  }
  for (const y of [2.4, 6.4, 10.4]) for (let u = 21; u < 50; u += 3) walls.push([u, 39, u, 50, y, y + 2.2]);
  return { floors: [-1.6, 1.6, 5.6, 9.6, 13.4, 18.3], walls, columns: [], floorColor: C('#A08F78').toArray(), wallColor: C('#E0D6C0').toArray() };
};

buildLaw.stairs = ['osm/way/1531133373'];
buildLaw.grade = (u, v, h) => { // the ground stays under the terrace, its steps and the library passage
  if (u > TERRACE.w - 0.6 && u < TERRACE.e + 0.6 && v > PORCH.n - 0.6 && v < 58) return Math.min(h, v < TERRACE.s - 0.5 ? FLOOR - 0.35 : Math.max(-0.35, 0.75 - (v - TERRACE.s + 0.5) * 0.45));
  if (u > LIB.w - 4 && u < 36.4 && v > PASS.n - 2 && v < 64) return v < 57.4 ? LIB.base - 0.1 : Math.min(h, LIB.base - 0.02);
  return h;
};
