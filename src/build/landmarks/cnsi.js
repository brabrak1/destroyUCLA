// California NanoSystems Institute: two long wings of white metal bands and window ribbons between tall brick piers, joined by lower
// bridges at both ends, around a court over the parking deck that sloping walkways cross in the air. Entrance on the east plaza:
// a curved terracotta wall under a glazed box that stands out of the third floor.
// Sources and guesses: research/relation-13007994.md. Local metres: u east, v south, y absolute. Heights read from the lidar.
import * as THREE from 'three';
import { KIND } from '../mesh.js';
import { STYLE_NAMES } from '../styles.js';
import { builderFor } from '../buildings.js';

const C = (h) => new THREE.Color(h), METAL = C('#D3D2CC'), BRICK = C('#B08372'), CLAY = C('#C98764'), GLASS = C('#5E7378'), GIRDER = C('#77787C'), PALE = C('#C9CAC6'), UNDER = C('#A8694B'), SOFFIT = C('#C2BDB0'), DECK = C('#A9A59C'), ROOFING = C('#A5A698'), CAP = C('#B9BAB0'), DARK = C('#4B4E50'), INK = C('#6B4030'), DUCT = C('#C5C8C4');
// Lines of the 1 m blocks: u -40.32 + k, v -36.12 + k, y -21.02 + k. Walls stand 7 cm in front of one
const U = -40.32, V = -36.12, FOOT = -21, W = (k) => U + k - 0.07, E = (k) => U + k + 0.07, N = (k) => V + k - 0.07, S = (k) => V + k + 0.07;
const west = { w: W(1), e: E(27) }, east = { w: W(53), e: E(80) }, n = N(6), s = S(66), PARK = { n: -11.2, s: 19.1 }; // the wings; parking deck between them belongs to Parking 9
const LEVEL = -8.3, BOT = -2.98, F3 = 2.1, F4 = 6.9, ROOF = 11.6, TOP = 13.9, BARS = { n: N(1), ni: S(16), si: N(55), s: S(71) };
const RIBBON = [[-2.2, 0.2], [2.9, 5.2], [7.7, 10]], GATE = { n: -11, s: -5.6, top: -4.4 };
const GLYPHS = { A: [' ## ', '#  #', '####', '#  #', '#  #'], C: ['####', '#   ', '#   ', '#   ', '####'], E: ['###', '#  ', '## ', '#  ', '###'], F: ['###', '#  ', '## ', '#  ', '#  '], I: ['#', '#', '#', '#', '#'], L: ['#  ', '#  ', '#  ', '#  ', '###'], M: ['#   #', '## ##', '# # #', '#   #', '#   #'], N: ['#  #', '## #', '# ##', '#  #', '#  #'], O: ['####', '#  #', '#  #', '#  #', '####'], R: ['### ', '#  #', '### ', '# # ', '#  #'], S: ['####', '#   ', '####', '   #', '####'], T: ['###', ' # ', ' # ', ' # ', ' # '], U: ['#  #', '#  #', '#  #', '#  #', '####'], Y: ['# #', '# #', ' # ', ' # ', ' # '] };

export function buildCnsi(mesh, d) {
  const b = builderFor(mesh, d), dir = (m) => [m[0] * b.cos + m[2] * b.sin, m[1], -m[0] * b.sin + m[2] * b.cos], style = (x) => KIND.facade + STYLE_NAMES.indexOf(x);
  const panel = [style('cnsiMetal'), METAL], ribbon = [style('cnsiGlass'), GLASS], pier = [style('cnsiBrick'), BRICK], garage = [style('cnsiGarage'), SOFFIT], clay = [style('cnsiClay'), CLAY];
  const flat = (pts, y, color, kind = KIND.stone, up = 1) => { for (const f of THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(...p)), [])) mesh.triangle(...f.map((i) => b.corner([pts[i][0], y, pts[i][1], ...pts[i]])), 0, up, 0, kind, color); };
  const rect = (u0, u1, v0, v1) => [[u0, v0], [u0, v1], [u1, v1], [u1, v0]];
  // The wall from p to q, left to right as seen from outside. at(o, y, t): o along it, t out of it
  const plane = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], m = [-e[1], 0, e[0]]; return { l, n: m, at: (o, y, t = 0) => [p[0] + e[0] * o + m[0] * t, y, p[1] + e[1] * o + m[2] * t] }; };
  const piece = (F, s0, s1, y0, y1, [kind, color], t = 0) => { // facade patterns run on over a tall imaginary wall, so they have no top or bottom course
    if (s1 - s0 < 0.01 || y1 - y0 < 0.01) return; const f = kind >= KIND.facade, c = (o, y) => b.corner([...F.at(o, y, t), f ? o - s0 : o, y - FOOT + 60]);
    mesh.quad(c(s0, y0), c(s1, y0), c(s1, y1), c(s0, y1), dir(F.n), kind, color, f ? [s1 - s0, 240] : undefined);
  };
  // A wall with rows let into it in the same plane: [y0, y1, look], and one opening [s0, s1, y1] from the bottom
  const wall = (p, q, y0, y1, look, rows = []) => { const F = plane(p, q); let y = y0; for (const [a, z, own] of rows) { piece(F, 0, F.l, y, a, look); piece(F, 0, F.l, a, z, own); y = z; } piece(F, 0, F.l, y, y1, look); return F; };
  const prism = (pts, y0, y1, look, { top = look[1], bottom = null, topKind = KIND.stone } = {}) => { pts.forEach((p, i) => wall(p, pts[(i + 1) % pts.length], y0, y1, look)); flat(pts, y1, top, topKind); if (bottom) flat(pts, y0, bottom, KIND.stone, -1); };
  const stone = (c) => [KIND.stone, c], ribbons = RIBBON.map((r) => [...r, ribbon]);
  // The street sides: glass all the way up, with the white bands standing half a metre out of it
  const banded = (p, q, y0) => {
    const F = plane(p, q); piece(F, 0, F.l, y0, TOP, ribbon); const T = 0.55;
    for (const [a, z] of [[-4.3, -2.2], [0.2, 2.9], [5.2, 7.7], [10, TOP]]) { if (z <= y0) continue; const g = plane([F.at(0, 0, T)[0], F.at(0, 0, T)[2]], [F.at(F.l, 0, T)[0], F.at(F.l, 0, T)[2]]), lo = Math.max(a, y0); piece(g, 0, g.l, lo, z, panel); for (const [y, k] of [[lo, -1], [z, 1]]) { const c = (o, t) => { const x = F.at(o, 0, t); return [x[0], x[2]]; }; flat([c(0, 0), c(F.l, 0), c(F.l, T), c(0, T)], y, k > 0 ? CAP : SOFFIT, KIND.stone, k); } }
    return F;
  };
  const wingRoof = (w, e) => { flat(rect(w + 1.05, e - 1.05, n + 1.05, s - 1.05), ROOF, ROOFING, KIND.gravel); const o = rect(w, e, n, s), i = rect(w + 1.05, e - 1.05, n + 1.05, s - 1.05); for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; flat([o[k], o[j], i[j], i[k]], TOP, CAP); wall(i[j], i[k], ROOF, TOP, stone(CAP)); } };

  // ---- west wing, raised over the parking deck: open underneath, on round columns
  banded([west.w, n], [west.w, s], BOT); banded([E(5), s], [W(24), s], BOT); banded([W(24), n], [E(5), n], BOT);
  wall([west.e, s], [west.e, n], BOT, TOP, panel, ribbons); flat(rect(west.w, west.e, n, s), BOT, SOFFIT, KIND.stone, -1); wingRoof(west.w, west.e);
  // ---- east wing, standing on the ground, with a walk-through to the court beside the drum
  banded([E(57), s], [W(75), s], LEVEL + 3.5); banded([W(75), n], [E(57), n], LEVEL + 3.5); for (const [p, q] of [[[E(57), s], [W(75), s]], [[W(75), n], [E(57), n]]]) wall(p, q, FOOT, LEVEL + 3.5, stone(SOFFIT), [[LEVEL + 0.4, LEVEL + 3.5, ribbon]]);
  banded([east.e, s], [east.e, n], -4.3); wall([east.w, n], [east.w, s], GATE.top, TOP, panel, ribbons); wingRoof(east.w, east.e);
  for (const [p, q] of [[[east.e, s], [east.e, GATE.s]], [[east.e, GATE.n], [east.e, n]], [[east.w, n], [east.w, GATE.n]], [[east.w, GATE.s], [east.w, s]]]) wall(p, q, FOOT, GATE.top, stone(SOFFIT), [[LEVEL + 0.5, GATE.top - 0.3, ribbon]]);
  wall([east.e, GATE.s], [east.e, GATE.n], FOOT, LEVEL, stone(DECK)); wall([east.w, GATE.n], [east.w, GATE.s], FOOT, LEVEL, stone(DECK)); piece(plane([east.e, s], [east.e, n]), 0, 72 - 5, GATE.top, -4.3, panel);
  wall([east.e, GATE.n], [east.w, GATE.n], LEVEL, GATE.top, clay); wall([east.w, GATE.s], [east.e, GATE.s], LEVEL, GATE.top, stone(SOFFIT), [[LEVEL + 0.3, GATE.top - 0.4, ribbon]]); flat(rect(east.w, east.e, GATE.n, GATE.s), LEVEL, DECK); flat(rect(east.w, east.e, GATE.n, GATE.s), GATE.top, SOFFIT, KIND.stone, -1);
  // the drum and the glazed box over it
  const D = [[east.e, -11], [41.3, -11.8], [42.2, -13.8], [42.5, -16.5], [42.5, -23.5], [42, -26.3], [41, -28.2], [east.e, -29]]; D.forEach((p, i) => i && wall(D[i - 1], p, FOOT, -4.5, clay)); flat(D, -4.5, CAP);
  { const F = plane(D[3], D[4]); ['CALIFORNIA', 'NANOSYSTEMS INSTITUTE'].forEach((text, i) => { const e = 0.072; let o = 0.4; for (const ch of text) { const g = GLYPHS[ch]; g?.forEach((row, r) => { for (const m of row.matchAll(/#+/g)) piece(F, o + m.index * e, o + (m.index + m[0].length) * e, -5.9 - i * 0.55 + (4 - r) * e, -5.9 - i * 0.55 + (5 - r) * e, [KIND.plain, INK], 0.08); }); o += ((g?.[0].length ?? 2) + 1) * e; } }); }
  { const x = E(83), a = N(14), z = S(58), box = [[east.e, z], [x, z], [x, a], [east.e, a]]; for (let i = 0; i < 3; i++) wall(box[i], box[i + 1], F3, 7.1, panel, [[3, 6.2, ribbon]]); flat(rect(east.e, x, a, z), 7.1, CAP); flat(rect(east.e, x, a, z), F3, SOFFIT, KIND.stone, -1); }

  // ---- the lower buildings joining the wings at both ends, bridging the deck; a high beam runs over each
  const mid = [E(32), W(50)];
  for (const [p, q] of [[[mid[1], BARS.n], [mid[0], BARS.n]], [[west.e, BARS.ni], [east.w, BARS.ni]], [[east.w, BARS.si], [west.e, BARS.si]], [[mid[0], BARS.s], [mid[1], BARS.s]]]) wall(p, q, BOT, p[1] === BARS.n || p[1] === BARS.s ? 7.9 : F4, panel, ribbons.slice(0, 2));
  for (const [v0, v1, m] of [[BARS.n, BARS.ni, n], [BARS.si, BARS.s, s]]) {
    const outer = m === n ? [[mid[0], v0], [mid[1], v0]] : [[mid[0], v1], [mid[1], v1]], T = m === n ? [[west.e, v1], [east.w, v1], [east.w, m], [mid[1], m], outer[1], outer[0], [mid[0], m], [west.e, m]] : [[west.e, m], [mid[0], m], outer[0], outer[1], [mid[1], m], [east.w, m], [east.w, v0], [west.e, v0]];
    flat(T, F4, ROOFING, KIND.gravel); flat(T, BOT, SOFFIT, KIND.stone, -1);
    for (const [a, z, q] of [[v0, v0 + 1.05, 1], [v1 - 1.05, v1, -1]]) { if ((m === n) !== (q === 1)) continue; const [x0, x1] = mid; flat(rect(x0, x1, a, z), 7.9, CAP); const e = q === 1 ? z : a; wall(q === 1 ? [x0, e] : [x1, e], q === 1 ? [x1, e] : [x0, e], F4, 7.9, stone(CAP)); }
    const [a, z] = m === n ? [N(8), S(10)] : [N(61), S(63)]; prism(rect(west.e, east.w, a, z), 9, 11.3, panel, { top: CAP, bottom: SOFFIT });
  }
  // ---- eight brick piers
  for (const [a, z, y] of [[0, 5, 14.6], [24, 32, 14.6], [50, 57, 17.2], [75, 80, 14.6]]) for (const [v0, v1] of [[N(0) + 0.09, S(6)], [N(66), S(72)]]) prism(rect(a ? W(a) : W(0) + 0.09, E(z), v0, v1), FOOT, y, pier, { top: CAP });

  // ---- the deck: parking floors under the west wing and the two bridges, level with Parking 9's roof
  const G = -0.02, edge = [[PARK.n, west.e], [PARK.s, west.e]], open = [[-12.4, -9.4, garage], [-16.6, -13.6, garage]].reverse();
  flat([[west.w, n], [west.w, s], [mid[0], s], [mid[0], BARS.s], [mid[1], BARS.s], [mid[1], s], [east.w, s], [east.w, PARK.s], [west.e, PARK.s], [west.e, PARK.n], [east.w, PARK.n], [east.w, n], [mid[1], n], [mid[1], BARS.n], [mid[0], BARS.n], [mid[0], n]], LEVEL, DECK, KIND.gravel);
  wall([west.w, n], [west.w, s], FOOT, LEVEL + G, stone(DECK)); for (const [p, q] of [[[E(5), s], [W(24), s]], [[W(24), n], [E(5), n]], [[mid[0], BARS.s], [mid[1], BARS.s]], [[mid[1], BARS.n], [mid[0], BARS.n]]]) { wall(p, q, FOOT, LEVEL + 1, stone(SOFFIT), open); const [a, z] = [Math.min(p[0], q[0]), Math.max(p[0], q[0])], up = p[0] < q[0], v0 = up ? p[1] - 1.05 : p[1], v1 = v0 + 1.05; flat(rect(a, z, v0, v1), LEVEL + 1, CAP); wall(up ? [z, v0] : [a, v1], up ? [a, v0] : [z, v1], LEVEL, LEVEL + 1, stone(CAP)); }
  for (const [v, k] of edge.map((e, i) => [e[0], i])) wall(k ? [east.w, v] : [west.e, v], k ? [west.e, v] : [east.w, v], FOOT, LEVEL, stone(DECK)); wall([west.e, PARK.s], [west.e, PARK.n], FOOT, LEVEL, stone(DECK));
  const post = (x, z) => prism(rect(x - 0.5, x + 0.5, z - 0.5, z + 0.5), LEVEL, BOT, stone(PALE)); // each fills one block
  for (const v of [6, 15, 24, 33, 42, 51, 60]) for (const k of [8, 17]) post(U + k + 0.5, V + v + 0.5 + 0.0); for (const k of [31, 40, 49]) for (const v of [12, 58]) post(U + k + 0.5, V + v + 0.5);

  // ---- walkways across the court, level or sloping: grey steel sides, warm undersides, pale handrail
  const walkway = (p, q) => {
    const l = Math.hypot(q[0] - p[0], q[2] - p[2]), e = [((q[2] - p[2]) / l) * 1.25, (-(q[0] - p[0]) / l) * 1.25], at = (o, k, y) => b.corner([o[0] + e[0] * k, o[1] + y, o[2] + e[1] * k, k, o === p ? 0 : l]), H = 1.15;
    mesh.quad(at(p, -1, 0), at(q, -1, 0), at(q, 1, 0), at(p, 1, 0), [0, 1, 0], KIND.stone, PALE); mesh.quad(at(p, -1, -H), at(q, -1, -H), at(q, 1, -H), at(p, 1, -H), [0, -1, 0], KIND.stone, UNDER);
    for (const k of [-1, 1]) for (const [a, z, c] of [[-H, 0, GIRDER]]) mesh.quad(at(p, k, a), at(q, k, a), at(q, k, z), at(p, k, z), dir([e[0] * k, 0, e[1] * k]), KIND.stone, c);
    for (const k of [-1, 1]) mesh.quad(at(p, k, 0.75), at(q, k, 0.75), at(q, k, 0.9), at(p, k, 0.9), dir([e[0] * k, 0, e[1] * k]), KIND.plain, PALE);
  };
  const [cw, ce, cn, cs] = [west.e, east.w, BARS.ni, BARS.si];
  walkway([-9.5, F4, cn], [11, F4, cs]); walkway([9, F3, cn], [-9, F3, cs]); walkway([cw, F3, -7], [ce, F4, -17.4]); walkway([cw, -2.6, -17], [ce, -1, -6.5]); walkway([cw, F4, 16.2], [ce, F3, 6.5]); walkway([cw, -2.6, 6.5], [ce, -1, 16]);

  // ---- roof: ducts running in from the outer edges, fans at their ends
  for (const [k, x0, x1] of [[1, west.w + 1.05, -24], [-1, 25, east.e - 1.05]]) for (const v of [-15, -5.5, 5.5, 14.5]) { prism(rect(x0, x1, v - 1.4, v + 1.4), ROOF, 14, stone(DUCT), { top: CAP }); const f = k > 0 ? x1 - 2 : x0; prism(rect(f, f + 2, v + 1.4, v + 4.6), ROOF, 13.4, stone(DUCT), { top: DARK }); }
  for (const v of [-24, 21]) prism(rect(18, 34, v, v + 4), ROOF, 13.8, stone(DUCT), { top: DARK }); prism(rect(17, 21, -14, 14), ROOF, 14.8, stone(DUCT), { top: CAP });
}

// Three laboratory floors over a ground floor (east) or parking levels (west), from the bands and roof heights. Rooms are a guess.
buildCnsi.interior = () => {
  const walls = [], line = (u0, v0, u1, v1, y0, y1) => { const l = Math.hypot(u1 - u0, v1 - v0), m = Math.max(1, Math.round(l / 8)), at = (t) => [u0 + ((u1 - u0) * t) / m, v0 + ((v1 - v0) * t) / m], k = 0.8 / (l / m); for (let i = 0; i < m; i++) walls.push([...at(i), ...at(i + 0.5 - k), y0, y1], [...at(i + 0.5 + k), ...at(i + 1), y0, y1]); };
  for (const x of [-29, -23, 23, 30]) line(x, n, x, s, BOT, TOP); for (const y of [-20, -10, 0, 10, 20]) { line(west.w, y, west.e, y, BOT, TOP); line(east.w, y, east.e, y, FOOT, TOP); } for (const y of [-27, 27]) line(-13, y, 14, y, BOT, F4);
  const columns = []; for (const x of [-36, -28, -20, -5, 5]) for (let y = -28; y < 30; y += 8) columns.push([x, y, FOOT, LEVEL]);
  return { floors: [-17.5, -13, LEVEL, BOT + 1, F3, F4, ROOF], walls, columns, floorColor: C('#A6A7A3').toArray(), wallColor: C('#DEDBD2').toArray() };
};
