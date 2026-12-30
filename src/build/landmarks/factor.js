// Factor Health Sciences Building: a dark glass tower between brown brick corner piers. The upper seven floors stand out over the
// lower ones on the east side, bronze shafts hang down the two cut-off east corners, and steps climb to the door at the north-east pier.
// Sources and guesses: research/way-184480980.md. Local metres: u east, v south, y absolute. Heights read from the lidar.
import * as THREE from 'three';
import { KIND } from '../mesh.js';
import { STYLE_NAMES } from '../styles.js';
import { builderFor } from '../buildings.js';

const C = (h) => new THREE.Color(h), BRICK = C('#9E8374'), DARK = C('#4A5568'), BLUE = C('#34506E'), BRONZE = C('#4E4C4D'), CAP = C('#C9C6BB'), WHITE = C('#D9DBD6'), SOFFIT = C('#5A5450'), PLANT = C('#B7B9B4'), TREAD = C('#A89486'), LETTER = C('#D9BE7E'), RAIL = C('#A7AAAA');
// Lines of the 1 m blocks: u -18.42 + k, v -21.42 + k, y -18.42 + k. Walls stand 7 cm in front of the nearest one, on whichever side they face
const FOOT = -18.4, U = -18.42, V = -21.42, snap = (o, s) => (x) => o + Math.round(x - o - s * 0.07) + s * 0.07, W = snap(U, -1), E = snap(U, 1), N = snap(V, -1), S = snap(V, 1);
const JUT = 19.6, ROOF = 50.3, TOP = 51.4, DOOR = -12.1, UP = 4.4, LOW = 4.5; // underside of the wider floors, roof, parapet, entrance floor; storeys above and below JUT
const STAIR = { n: V + 10, s: V + 15, top: U + 34, rise: 0.2, run: 0.5, count: 8 };
const GLYPHS = { A: [' ## ', '#  #', '####', '#  #', '#  #'], B: ['### ', '#  #', '### ', '#  #', '### '], C: ['####', '#   ', '#   ', '#   ', '####'], D: ['### ', '#  #', '#  #', '#  #', '### '], F: ['###', '#  ', '## ', '#  ', '#  '], G: ['####', '#   ', '# ##', '#  #', '####'], H: ['#  #', '#  #', '####', '#  #', '#  #'], I: ['#', '#', '#', '#', '#'], L: ['#  ', '#  ', '#  ', '#  ', '###'], N: ['#  #', '## #', '# ##', '#  #', '#  #'], O: ['####', '#  #', '#  #', '#  #', '####'], R: ['### ', '#  #', '### ', '# # ', '#  #'], S: ['####', '#   ', '####', '   #', '####'], T: ['###', ' # ', ' # ', ' # ', ' # '], U: ['#  #', '#  #', '#  #', '#  #', '####'] };

export function buildFactor(mesh, d) {
  const b = builderFor(mesh, d), dir = (m) => [m[0] * b.cos + m[2] * b.sin, m[1], -m[0] * b.sin + m[2] * b.cos], style = (x) => KIND.facade + STYLE_NAMES.indexOf(x);
  const brick = [KIND.brick, BRICK], bands = [style('factorBands'), DARK], glass = [style('factorGlass'), BLUE], stone = (c) => [KIND.stone, c];
  const flat = (pts, y, color, kind = KIND.stone, up = 1) => { for (const f of THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(...p)), [])) mesh.triangle(...f.map((i) => b.corner([pts[i][0], y, pts[i][1], ...pts[i]])), 0, up, 0, kind, color); };
  const rect = (u0, u1, v0, v1) => [[u0, v0], [u0, v1], [u1, v1], [u1, v0]];
  // The wall from p to q, left to right as seen from outside. at(o, y, t): o along it, t out of it
  const plane = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], m = [-e[1], 0, e[0]]; return { l, n: m, at: (o, y, t = 0) => [p[0] + e[0] * o + m[0] * t, y, p[1] + e[1] * o + m[2] * t] }; };
  const piece = (F, s0, s1, y0, y1, [kind, color], t = 0) => { // facade floors count from JUT, both ways, and run on over a tall imaginary wall, so there is no top or bottom course
    if (s1 - s0 < 0.01 || y1 - y0 < 0.01) return; const f = kind >= KIND.facade, h = y0 >= JUT - 0.01 ? UP : LOW, k = f ? UP / h : 1, c = (o, y) => b.corner([...F.at(o, y, t), f ? o - s0 : o, f ? (y - JUT) * k + UP * 20 : y]);
    mesh.quad(c(s0, y0), c(s1, y0), c(s1, y1), c(s0, y1), dir(F.n), kind, color, f ? [s1 - s0, UP * 40] : undefined);
  };
  const wall = (p, q, y0, y1, look) => { const F = plane(p, q); if (y0 < JUT && y1 > JUT) { piece(F, 0, F.l, y0, JUT, look); piece(F, 0, F.l, JUT, y1, look); } else piece(F, 0, F.l, y0, y1, look); return F; };
  const prism = (pts, y0, y1, look, { top = look[1], bottom = null } = {}) => { pts.forEach((p, i) => wall(p, pts[(i + 1) % pts.length], y0, y1, look)); flat(pts, y1, top); if (bottom) flat(pts, y0, bottom, KIND.stone, -1); };

  // ---- the outline, along its walls from the south-west; each corner with the look of the wall after it
  const e = E(16.1), eg = E(15.1), low = E(12.6), s = S(20.5), n = N(-21.3), ng = N(-20.3), w = W(-15.4), ws = -18.4, cut = 4.6; // e: the wide floors; low: the glass under them
  const P = [
    [E(-11.6) - 0.14, s, brick], [-4.5, s, brick], [-4.5, S(19.5), glass], [5.5, S(19.5), brick], [5.5, s, brick], [e - cut, s, brick], [e, s - cut, brick], // south, and the cut-off corner
    [e, 11.4, brick], [eg, 11.4, bands], [eg, N(-11.4), brick], [e, N(-11.4), brick], [e, n + cut, brick], [e - cut, n, brick], [8, n, brick], // east, and the other cut-off corner
    [8, ng, glass], [-7.3, ng, brick], [-7.3, n, brick], [W(-11), n, brick], [W(-11), N(-15.3), brick], [w, N(-15.3), bands], [w, N(-5.6), brick], [ws, N(-5.6), brick], [ws, -1.6, brick], [W(-17.4), -1.6, glass], [W(-17.4), 1.9, brick], [ws, 1.9, brick], [ws, S(6), brick], [w, S(6), bands], [w, S(15.1), brick], [W(-11.6), S(15.1), brick],
  ]; P[0][0] = W(-11.6);
  P.forEach(([x, z, look], i) => { const q = P[(i + 1) % P.length]; wall([x, z], q, look === bands && x === eg ? JUT : FOOT, TOP, look); }); // the east side below JUT follows
  { // the narrower lower floors on the east: glass set back between the piers, dark underside
    const a = [low, 11.4], z = [low, N(-11.4)], F = wall(a, z, DOOR + 0.1, JUT, bands); wall(a, z, FOOT, DOOR + 0.1, brick); wall([eg, 11.4], a, FOOT, JUT, brick); wall(z, [eg, z[1]], FOOT, JUT, brick); flat([a, [eg, 11.4], [eg, z[1]], z], JUT, SOFFIT, KIND.stone, -1);
    const g = [F.l - 5, F.l - 0.6]; piece(F, ...g, DOOR + 0.05, -8, glass, 0.09); for (const o of [g[0], (g[0] + g[1]) / 2 - 0.08, g[1] - 0.16]) piece(F, o, o + 0.16, DOOR + 0.05, -8, [KIND.plain, RAIL], 0.13);
    prism(rect(low, eg + 0.6, z[1] + 5.4, 11.4), FOOT, -13.4, brick, { top: CAP }); // planter wall along the foot
  }
  // bronze shafts hanging on the cut-off corners, from the ninth floor to the roof
  const hang = (p, q) => { const F = plane(p, q), c = (o, t) => { const x = F.at(o, 0, t); return [x[0], x[2]]; }, m = F.l / 2; prism([c(m - 1.6, 0), c(m - 1.6, 1.2), c(m + 1.6, 1.2), c(m + 1.6, 0)], 14.8, TOP + 0.5, [style('factorShaft'), BRONZE], { bottom: SOFFIT }); };
  hang([e - cut, s], [e, s - cut]); hang([e, n + cut], [e - cut, n]);
  // roof behind a parapet one block thick
  const O = P.map((p) => [p[0], p[1]]), inner = O.map((p, i) => { const A = plane(O[(i + O.length - 1) % O.length], p), B = plane(p, O[(i + 1) % O.length]), k = 1 + A.n[0] * B.n[0] + A.n[2] * B.n[2]; return [p[0] - (A.n[0] + B.n[0]) / k, p[1] - (A.n[2] + B.n[2]) / k]; });
  flat(O, ROOF, WHITE, KIND.gravel); O.forEach((p, i) => { const j = (i + 1) % O.length; flat([p, O[j], inner[j], inner[i]], TOP, CAP); wall(inner[j], inner[i], ROOF, TOP, stone(CAP)); });
  prism(rect(-5.4, 0.6, 8.6, 13.6), ROOF, 55.4, stone(PLANT), { top: WHITE }); prism(rect(-9.4, -5.4, 8.6, 12.6), ROOF, 53, stone(PLANT), { top: WHITE }); prism(rect(-4.4, -2.4, -5.4, 5.6), ROOF, 52.4, stone(PLANT), { top: BRONZE }); prism(rect(5.6, 10.6, -14.4, -6.4), ROOF, 52, stone(PLANT), { top: WHITE });

  // ---- steps up to the door, with rails, and the name on the pier beside them
  const { n: a, s: z, top, rise, run, count } = STAIR, box = (u0, u1, v0, v1, y, c, y0 = FOOT) => prism(rect(u0, u1, v0, v1), y0, y, stone(c));
  box(low, top, a, z, DOOR, TREAD); for (let i = 0; i < count; i++) box(top + i * run, top + (i + 1) * run, a, z, DOOR - (i + 1) * rise, TREAD);
  prism(rect(low, top + 1, z, z + 1), FOOT, DOOR + 0.6, brick, { top: CAP }); prism(rect(top + 1, top + 3, z, z + 1), FOOT, DOOR - 0.6, brick, { top: CAP });
  { const F = plane([e, N(-11.4)], [e, n + cut]); ['FACTOR', 'BUILDING', 'SCHOOL OF NURSING'].forEach((text, i) => { const g = i < 2 ? 0.11 : 0.052, y = [-9.3, -10.05, -10.5][i]; let o = 0.35; for (const ch of text) { const r = GLYPHS[ch]; r?.forEach((row, k) => { for (const m of row.matchAll(/#+/g)) piece(F, o + m.index * g, o + (m.index + m[0].length) * g, y + (4 - k) * g, y + (5 - k) * g, [KIND.plain, LETTER], 0.08); }); o += ((r?.[0].length ?? 2) + 1) * g; } }); }
}
buildFactor.grade = (u, v, h) => (u > 11 && u < STAIR.top + 4.6 && v > STAIR.n - 0.9 && v < STAIR.s + 1.4 ? Math.min(h, u < STAIR.top ? DOOR - 0.7 : Math.max(-13.65, DOOR - 0.7 - ((u - STAIR.top) / STAIR.run) * STAIR.rise)) : h); // the ground stays under the steps

// Fourteen floors at the heights of the window bands; a lift core in the middle, laboratories round it. Rooms are a guess.
buildFactor.interior = () => {
  const walls = [], line = (u0, v0, u1, v1) => { const l = Math.hypot(u1 - u0, v1 - v0), m = Math.max(1, Math.round(l / 7)), at = (t) => [u0 + ((u1 - u0) * t) / m, v0 + ((v1 - v0) * t) / m], k = 0.8 / (l / m); for (let i = 0; i < m; i++) walls.push([...at(i), ...at(i + 0.5 - k)], [...at(i + 0.5 + k), ...at(i + 1)]); };
  line(-5, -20, -5, 20); line(5, -20, 5, 20); for (const v of [-12, -4, 4, 12]) line(-16, v, 15, v);
  return { floors: [DOOR, ...Array.from({ length: 6 }, (_, i) => JUT - LOW * (6 - i)), ...Array.from({ length: 7 }, (_, i) => JUT + 0.2 + UP * i), ROOF], walls, columns: [], floorColor: C('#A3A19B').toArray(), wallColor: C('#D9D4C8').toArray() };
};
