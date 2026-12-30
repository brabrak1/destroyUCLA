// Luskin Conference Center: a long brick hotel slab with buff stone ends, a grey metal top floor and a thin oversailing roof;
// four lower brick wings, a stone and glass lobby on the entrance court with two flat canopies, and a terrace behind.
// Sources and guesses: research/way-407528998.md. Local metres: u east, v south, y absolute. Heights read from the lidar.
import * as THREE from 'three';
import { KIND } from '../mesh.js';
import { STYLE_NAMES } from '../styles.js';
import { builderFor } from '../buildings.js';

const C = (h) => new THREE.Color(h), FOOT = -24.9, HOTEL = -9.2, FLOOR = 3.05, HALL = -18.8, TALL = 4.8; // hotel floors count up from HOTEL, the two tall floors below from HALL
const BRICK = C('#BA8B73'), STONE = C('#D3C5A7'), COURSE = C('#CDB595'), RED = C('#AD735C'), METAL = C('#A3A8A8'), EAVE = C('#D9DCD5'), SOFFIT = C('#BDB9A9'), DARK = C('#55585A'), GRAVEL = C('#949288'), WHITE = C('#D8DAD3'), PAVE = C('#CBBFA8'), GLASS = C('#4A5156'), TENT = C('#EEF0EE'), HEDGE = C('#5C7845'), GATE = C('#4A3F36');
// Walls stand in the middle of a 1 m cell (the grid starts at u -32.2 and v -44.2)
const T = { w: -3.7, e: 16.3, n: -42.7, s: 45.3, metal: 3, top: 5.7 }, NORTH = -41.7, IN = -22.7, OUT = 24.3; // the slab; north wall under it; inner walls of the north and south wings
const LOBBY = { u: 19.3, n: -17.7, s: 18.3, e: 33.3 }, CANOPY = -15.1;
const kindOf = (s) => KIND.facade + STYLE_NAMES.indexOf(s);
const GLYPHS = { L: ['#  ', '#  ', '#  ', '#  ', '###'], U: ['#  #', '#  #', '#  #', '#  #', '####'], S: ['####', '#   ', '####', '   #', '####'], K: ['#  #', '# # ', '##  ', '# # ', '#  #'], I: ['#', '#', '#', '#', '#'], N: ['#  #', '## #', '# ##', '#  #', '#  #'], C: ['####', '#   ', '#   ', '#   ', '####'], O: ['####', '#  #', '#  #', '#  #', '####'], F: ['####', '#   ', '### ', '#   ', '#   '], E: ['####', '#   ', '### ', '#   ', '####'], R: ['### ', '#  #', '### ', '# # ', '#  #'], T: ['###', ' # ', ' # ', ' # ', ' # '] };

export function buildLuskin(mesh, d) {
  const b = builderFor(mesh, d), dir = (n) => [n[0] * b.cos + n[2] * b.sin, n[1], -n[0] * b.sin + n[2] * b.cos];
  const quad = (ps, n, kind, color, uv, size) => mesh.quad(...ps.map((p, i) => b.corner([...p, ...(uv ? uv[i] : [p[0] + p[2], p[1]])])), dir(n), kind, color, size);
  const flat = (pts, y, color, kind = KIND.gravel, up = 1) => { for (const f of THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(...p)), [])) mesh.triangle(...f.map((i) => b.corner([pts[i][0], y, pts[i][1], ...pts[i]])), 0, up, 0, kind, color); };
  const rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  // The wall from p to q, left to right as seen from outside. at(s, y, t): s along it, t out of it
  const plane = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = [-e[1], 0, e[0]]; return { l, n, at: (s, y, t = 0) => [p[0] + e[0] * s + n[0] * t, y, p[1] + e[1] * s + n[2] * t] }; };
  const piece = (F, s0, s1, y0, y1, kind, color, t = 0, low = 0, H = 0) => { if (s1 - s0 > 0.01 && y1 - y0 > 0.01) quad([F.at(s0, y0, t), F.at(s1, y0, t), F.at(s1, y1, t), F.at(s0, y1, t)], F.n, kind, color, [[H ? 0 : s0, y0 - low], [H ? s1 - s0 : s1, y0 - low], [H ? s1 - s0 : s1, y1 - low], [H ? 0 : s0, y1 - low]], H ? [s1 - s0, H] : undefined); };
  const box = (u0, u1, v0, v1, y0, y1, color, { kind = KIND.stone, top = color, bottom = null } = {}) => {
    for (const [p, q] of [[[u0, v0], [u0, v1]], [[u0, v1], [u1, v1]], [[u1, v1], [u1, v0]], [[u1, v0], [u0, v0]]]) { const F = plane(p, q); piece(F, 0, F.l, y0, y1, kind, color); }
    flat(rect(u0, u1, v0, v1), y1, top, KIND.stone); if (bottom) flat(rect(u0, u1, v0, v1), y0, bottom, KIND.stone, -1);
  };
  // `rows` rows of windows from `low` up on one stretch of wall, one window column of width w at each of `cols`; a column written as [s] is cased in stone
  const rowsOf = (F, s0, s1, low, rows, tall, cols, stone) => {
    const H = rows * (tall ? TALL : FLOOR), w = tall ? 3.6 : 2.7, a = low + 0.72, z = low + H - 0.56, k = stone ? KIND.stone : KIND.brick, c = stone ? STONE : BRICK, name = tall ? 'luskinHall' : 'luskin';
    if (!rows) return; piece(F, s0, s1, low, a, k, c); piece(F, s0, s1, z, low + H, k, c); let s = s0;
    for (const m of cols) { const o = m[0] ?? m, cased = stone || !!m[0]; if (o - w / 2 < s - 0.01 || o + w / 2 > s1 + 0.01) continue; piece(F, s, o - w / 2, a, z, k, c); piece(F, o - w / 2, o + w / 2, a, z, kindOf(cased ? `${name}Stone` : name), cased ? STONE : BRICK, 0, low, H); s = o + w / 2; }
    piece(F, s, s1, a, z, k, c); for (let r = 0; r <= rows; r++) piece(F, s0, s1, low + (r * H) / rows - 0.06, low + (r * H) / rows + 0.06, KIND.stone, stone ? RED : COURSE, 0.02);
  };
  const even = (l, w) => { const n = Math.max(1, Math.round(l / w)); return Array.from({ length: n }, (_, i) => (l * (i + 0.5)) / n); };
  // A wing's wall: plain foot, two tall floors, `rows` hotel floors, parapet. low: one more tall floor where the ground falls away
  const wall = (p, q, top, rows, { from = FOOT, cols, low = false, tall = true } = {}) => {
    const F = plane(p, q), c = cols ?? (F.l < 3.2 ? [] : even(F.l, 4.6)), big = tall && F.l > 3.8 ? even(F.l, 5) : [];
    if (from < HALL) { if (low) { piece(F, 0, F.l, from, HALL - TALL, KIND.brick, BRICK); rowsOf(F, 0, F.l, HALL - TALL, 1, true, big); } else piece(F, 0, F.l, from, HALL, KIND.brick, BRICK); rowsOf(F, 0, F.l, HALL, 2, true, big); } else piece(F, 0, F.l, from, HOTEL, KIND.brick, BRICK);
    rowsOf(F, 0, F.l, HOTEL, rows, false, c); piece(F, 0, F.l, HOTEL + rows * FLOOR, top, KIND.brick, BRICK);
  };
  const roof = (pts, y, top) => { // corners as the walls run; flat roof behind a parapet a metre thick
    const n = pts.length, inner = pts.map((p, i) => { const A = plane(pts[(i + n - 1) % n], p), B = plane(p, pts[(i + 1) % n]), k = 1 + A.n[0] * B.n[0] + A.n[2] * B.n[2]; return [p[0] - (A.n[0] + B.n[0]) / k, p[1] - (A.n[2] + B.n[2]) / k]; });
    flat(inner, y, GRAVEL); for (let i = 0; i < n; i++) { const j = (i + 1) % n; flat([pts[i], pts[j], inner[j], inner[i]], top, STONE, KIND.stone); const F = plane(inner[j], inner[i]); piece(F, 0, F.l, y, top, KIND.stone, STONE); }
  };
  const glazed = (F, s0, s1, y0, y1, t = 0.04) => { piece(F, s0 - 0.12, s1 + 0.12, y0 - 0.12, y1 + 0.12, KIND.plain, DARK, t - 0.02); piece(F, s0, s1, y0, y1, kindOf('luskinGlass'), GLASS, t, y0, y1 - y0); };

  // ---- the four wings, corners in order along their walls
  const NE = [[16.3, IN], [36.3, IN], [36.3, -33.7], [33.3, -33.7], [33.3, NORTH], [16.3, NORTH]], SE = [[16.3, 43.3], [33.3, 43.3], [33.3, 34.3], [36.3, 34.3], [36.3, OUT], [16.3, OUT]];
  const NW = [[-3.7, NORTH], [-24.7, NORTH], [-24.7, -32.7], [-26.7, -32.7], [-26.7, IN], [-3.7, IN]], SW = [[-3.7, OUT], [-26.7, OUT], [-26.7, 33.3], [-24.7, 33.3], [-24.7, 44.3], [-3.7, 44.3]];
  const inner = { tall: false, from: HOTEL - 0.6 }, e = -2.9, w = 0.25;
  wall(NE[0], NE[1], e, 2, { tall: false }); wall(NE[1], NE[2], e, 2, { cols: [[2.8], [7.4]] }); wall(NE[2], NE[3], e, 2); wall(NE[3], NE[4], e, 2, { cols: [[6.4]] }); wall(NE[4], NE[5], e, 2, { cols: [[1.6], 6.2, 10.6, 14.8] });
  wall(SE[0], SE[1], e, 2, { cols: [2.2, 6.4, 10.8, [15.4]], low: true }); wall(SE[1], SE[2], e, 2, { cols: [[1.7]] }); wall(SE[2], SE[3], e, 2); wall(SE[3], SE[4], e, 2, { cols: [[2.6], [7.2]] }); wall(SE[4], SE[5], e, 2, { tall: false });
  wall(NW[0], NW[1], w, 3, { cols: [2.4, 7, 11.6, 16, [19.4]] }); wall(NW[1], NW[2], w, 3, { cols: [[1.6], 6] }); wall(NW[2], NW[3], w, 3); wall(NW[3], NW[4], w, 3); wall(NW[4], NW[5], w, 3, inner);
  wall(SW[0], SW[1], w, 3, inner); wall(SW[1], SW[2], w, 3, { low: true }); wall(SW[2], SW[3], w, 3, { low: true }); wall(SW[3], SW[4], w, 3, { cols: [5, [9.4]], low: true }); wall(SW[4], SW[5], w, 3, { cols: [[1.6], 5, 9.4, 14, 18.6], low: true });
  for (const [P, t] of [[NE, e], [SE, e], [NW, w], [SW, w]]) roof(P, t - 0.5, t);
  box(24, 37.1, -34.5, -21.9, e, e + 0.4, DARK, { top: GRAVEL, bottom: SOFFIT }); box(24, 37.1, 23.5, 35.1, e, e + 0.4, DARK, { top: GRAVEL, bottom: SOFFIT }); // thin eaves over the front wings
  for (const [u0, u1, v0, v1, y] of [[-20.7, -6.7, -37.7, -27.7, w], [-20.7, -6.7, 29.3, 39.3, w], [18.3, 22.3, 31.3, 39.3, e], [18.3, 22.3, -36.7, -28.7, e]]) box(u0, u1, v0, v1, y - 0.5, y + 0.9, WHITE);

  // ---- the hotel slab: stone ends standing out over the wings, paired windows between stone piers, metal top floor
  const E = plane([T.e, T.s], [T.e, T.n]), W = plane([T.w, T.n], [T.w, T.s]), S = plane([T.w, T.s], [T.e, T.s]), N = plane([T.e, T.n], [T.w, T.n]), over = HOTEL - 0.4;
  for (const F of [S, N]) { piece(F, 0, F.l, over, HOTEL, KIND.stone, STONE); rowsOf(F, 0, F.l, HOTEL, 4, false, even(F.l, 4.6), true); }
  const pairs = (F, s0, s1, low, rows) => { const n = Math.round((s1 - s0) / 7.8), g = (s1 - s0) / n, cols = []; for (let i = 0; i < n; i++) cols.push(s0 + (i + 0.5) * g - 1.36, s0 + (i + 0.5) * g + 1.36); rowsOf(F, s0, s1, low, rows, false, cols); for (let i = 0; i < n; i++) piece(F, s0 + (i + 0.5) * g - 0.45, s0 + (i + 0.5) * g + 0.45, low, low + rows * FLOOR - 0.4, KIND.stone, STONE, 0.035); };
  const side = (F, gone, ends) => { // one long side: stone, brick over the wing, brick over the court, and back. gone: hotel floors hidden by the wings
    const y = HOTEL + gone * FLOOR, r = 4 - gone, c = [ends[0] - 1.2, F.l - ends[3] + 1.2]; // wall between the wings runs from ends[1] to ends[2]
    rowsOf(F, 0, ends[0], y, r, false, [[3], [7]], true); rowsOf(F, ends[3], F.l, y, r, false, [[ends[3] + 3], [ends[3] + 7]], true); pairs(F, ends[0], ends[1], y, r); pairs(F, ends[2], ends[3], y, r);
    piece(F, ends[1], ends[2], over, HOTEL, KIND.brick, BRICK); pairs(F, ends[1], ends[2], HOTEL, 4); for (const s of [ends[0], ends[3] - 1.2]) glazed(F, s, s + 1.2, y + 0.3, T.metal - 0.2, 0.05);
  };
  side(E, 2, [10.3, T.s - OUT, T.s - IN, T.s + 33]); side(W, 3, [9.7, IN - T.n, OUT - T.n, 78.3]);
  for (const [F, s0, s1, y] of [[E, 0, T.s - 43.3, -3.1], [E, T.s - NORTH, E.l, -3.1], [W, 0, NORTH - T.n, -0.05], [W, 44.3 - T.n, W.l, -0.05]]) piece(F, s0, s1, over, y, KIND.stone, STONE);
  flat(rect(T.w, T.e, T.n, NORTH), over, SOFFIT, KIND.stone, -1); flat(rect(T.w, T.e, 43.3, T.s), over, SOFFIT, KIND.stone, -1);
  for (const F of [E, W, S, N]) piece(F, 0, F.l, T.metal, T.top, kindOf('luskinMetal'), METAL, 0, T.metal, T.top - T.metal);
  for (const [p, q, low] of [[[T.e, NORTH], [T.w, NORTH], false], [[T.w, 43.3], [T.e, 43.3], true]]) { const F = plane(p, q); piece(F, 0, F.l, FOOT, low ? HALL - TALL : HALL, KIND.brick, BRICK); if (low) rowsOf(F, 0, F.l, HALL - TALL, 1, true, even(F.l, 5)); rowsOf(F, 0, F.l, HALL, 2, true, even(F.l, 4)); }
  { const F = plane([T.w, 44.3], [T.w, 43.3]); piece(F, 0, F.l, FOOT, over, KIND.brick, BRICK); }
  box(-5, 17.5, -44.2, 46.4, T.top, 6.15, EAVE, { top: WHITE, bottom: SOFFIT });
  for (const u of [1.3, 10.3]) box(u, u + 1, -36, 38.8, 6.15, 7.2, METAL, { top: WHITE }); // on the roof: long screens, stair and lift houses, machinery
  box(-3.2, 7.8, 24.3, 34.3, 6.15, 9.4, WHITE); box(-2.7, 4.3, -31.7, -22.7, 6.15, 9.2, METAL, { top: WHITE }); for (const v of [-17, -8.5, 0, 8.5, 17]) box(4.3, 8.3, v - 2, v + 2, 6.15, 7.6, WHITE);

  // ---- entrance court: stone lobby with two great windows, stone blocks beside it, flat canopies on stone piers
  const L = plane([LOBBY.u, LOBBY.s], [LOBBY.u, LOBBY.n]), stoneWall = (F) => { piece(F, 0, F.l, FOOT, HOTEL, KIND.stone, STONE); for (const y of [-16.9, -13.2, -10]) piece(F, 0, F.l, y, y + 0.14, KIND.stone, RED, 0.015); };
  stoneWall(L); flat(rect(T.e, LOBBY.u, LOBBY.n, LOBBY.s), HOTEL, GRAVEL);
  for (const [a, z] of [[4.6, 14.4], [21.6, 31.4]]) { glazed(L, a, z, -14.6, -10.1); glazed(L, a, z, -18.8, -15.4); } for (const [a, z] of [[0.15, 2.6], [33.4, 35.85]]) glazed(L, a, z, -18.8, -9.6);
  glazed(L, 16.3, 19.7, -14.1, -10.6); glazed(L, 16.3, 19.7, -19.1, -15.2); for (const s of [17.95, 16.35, 19.55]) piece(L, s, s + 0.1, -19, -16.4, KIND.plain, DARK, 0.06); piece(L, 16.3, 19.7, -16.4, -16.25, KIND.plain, DARK, 0.06);
  box(LOBBY.u, 23.6, -2, 2.6, -14.95, -14.55, DARK, { bottom: SOFFIT });
  for (const k of [1, -1]) {
    const v = (a) => (k > 0 ? a : 0.6 - a), [a, z] = k > 0 ? [LOBBY.s, OUT] : [IN, LOBBY.n], front = plane([LOBBY.e, z], [LOBBY.e, a]), across = k > 0 ? plane([LOBBY.e, a], [LOBBY.u, a]) : plane([LOBBY.u, z], [LOBBY.e, z]), o = (s0, s1) => (k > 0 ? [across.l - s1, across.l - s0] : [s0, s1]);
    stoneWall(front); stoneWall(across); flat(rect(T.e, LOBBY.e, a, z), HOTEL, GRAVEL);
    glazed(front, 2, 4, -13.6, -10.6); glazed(front, 0.6, front.l - 0.6, -18.8, CANOPY - 0.2); glazed(across, ...o(2.6, 7), -13.8, -10.4); glazed(across, ...o(1.6, across.l - 1.4), -18.8, CANOPY - 0.2);
    const slab = (u0, u1, p, q) => box(u0, u1, Math.min(v(p), v(q)), Math.max(v(p), v(q)), CANOPY, CANOPY + 0.5, WHITE, { bottom: SOFFIT }); slab(LOBBY.e, 41.5, 16.4, 26.5); slab(LOBBY.u, LOBBY.e, 16.4, 18.3);
    for (const p of [18.7, 24.2]) box(39.4, 40.2, Math.min(v(p), v(p + 1.1)), Math.max(v(p), v(p + 1.1)), FOOT, CANOPY, STONE);
  }
  // garden walls across the court, with the name to the right of the open gate
  for (const [v0, v1] of [[2.8, 13.3], [-12.7, -2.2]]) { box(36.3, 37.2, v0, v1, FOOT, -16.8, STONE); const F = plane([37.2, v1], [37.2, v0]); for (const y of [-18.3, -17.2]) piece(F, 0, F.l, y, y + 0.14, KIND.stone, RED, 0.015); }
  for (const v of [2.55, -2.2]) box(37, 38.6, v, v + 0.25, FOOT, -16.9, GATE, { kind: KIND.plain });
  const F = plane([37.2, -2.2], [37.2, -12.7]);
  ['LUSKIN', 'CONFERENCE', 'CENTER'].forEach((text, i) => { const e = i === 1 ? 0.07 : 0.1, y = [-17.75, -18.12, -18.68][i]; let o = 0.7; for (const c of text) { const g = GLYPHS[c]; g.forEach((row, r) => { for (const m of row.matchAll(/#+/g)) piece(F, o + m.index * e, o + (m.index + m[0].length) * e, y + (4 - r) * e * 0.9, y + (5 - r) * e * 0.9, KIND.plain, GATE, 0.04); }); o += (g[0].length + 1) * e; } });

  // ---- the terrace behind, on its brick base: parapet, white event tent, shade roof; a low planted court north of it
  for (const [p, q, low] of [[[-26.7, IN], [-31.7, IN], false], [[-31.7, IN], [-31.7, OUT], false], [[-31.7, OUT], [-26.7, OUT], true]]) wall(p, q, -8.3, 0, { low });
  flat(rect(-30.7, T.w, IN, OUT), -9.4, PAVE, KIND.stone); flat(rect(-31.7, -30.7, IN, OUT), -8.3, STONE, KIND.stone); { const P = plane([-30.7, OUT], [-30.7, IN]); piece(P, 0, P.l, -9.4, -8.3, KIND.brick, BRICK); } // the wall's inner face
  for (const v of [IN, OUT - 1]) box(-30.7, -26.7, v, v + 1, -9.4, -8.3, BRICK, { kind: KIND.brick, top: STONE });
  box(-24.7, -8.7, -13.7, 17.3, -9.4, -6.4, TENT); mesh.layers.tent = { triangle: (...a) => mesh.triangle(...a.slice(0, 6), KIND.plain, TENT) }; b.hipRoof(-24.7, -8.7, -13.7, 17.3, -6.4, 2.4, { layer: 'tent', overhang: 0.2 });
  box(-31.2, -14.7, 20.4, OUT, -5.9, -5.4, METAL, { bottom: SOFFIT }); for (const u of [-30.6, -23.2, -15.7]) box(u, u + 0.4, 20.8, 21.2, -9.4, -5.9, DARK, { kind: KIND.plain });
  for (const [v0, v1] of [[-11, -4], [4, 12]]) box(-29.7, -27.7, v0, v1, -9.4, -7.6, HEDGE, { kind: KIND.plain });
  box(-31.7, -24.7, NORTH, IN, FOOT, -17.6, BRICK, { kind: KIND.brick, top: PAVE }); box(-31.5, -30.5, NORTH + 0.4, IN - 0.4, -17.6, -16.7, HEDGE, { kind: KIND.plain });
}
