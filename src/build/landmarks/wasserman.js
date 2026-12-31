// Wasserman Football Center: a beige box frame round set-back glass, standing out over a dark brick ground floor, with a terrace
// cut through its middle towards the practice field; entrance under the overhang at the north end, low brick porch at the south.
// The plaza and the field are one level deck at GROUND (pipeline/process.py raises the ground to it).
// Sources and guesses: research/way-590016847.md. Local metres: u east, v south, y absolute. Heights read from the lidar.
import * as THREE from 'three';
import { KIND } from '../mesh.js';
import { STYLE_NAMES } from '../styles.js';
import { builderFor } from '../buildings.js';

const C = (h) => new THREE.Color(h);
const BEIGE = C('#D9CFBA'), METAL = C('#A89DA3'), DARK = C('#63595A'), RED = C('#A07C6E'), WHITE = C('#E4E5E0'), SOFFIT = C('#CDCAC2'), PAVE = C('#A98F74'), PLAQUE = C('#D8CCB2'), INK = C('#3A3330'), BAR = C('#3E4448'), GLASS = C('#3C4E60'), PALE = C('#93A0A3'), SOLAR = C('#2C3A50');
// Cell rows start at FOOT - 0.02, so every slab below fills one row
const FOOT = -19.23, GROUND = -18.6, BOT = -13.2, LEDGE = -12.3, DECK = -11.3, HEAD = -2.2, ROOF = -1.65, TOP = -1.35, PORCH = -13.87, UPPER = -6.35;
const W = -12.75, S = 33.8, east = (v) => 10.42 + (v + 37.96) * 0.06873, north = (u) => -40.82 + (u + 12.86) * 0.12285; // the east and north walls run askew
const RIM = 1.25, SIDE = 1.2, FRONT = 2.6, WING = W + 1.2; // frame thickness; how far the glass stands back on the field side and at the north end
const CUT = { n: -2, s: 14, w: -1, back: -3 }; // the terrace
const meet = (off, back) => { let u = 10; for (let i = 0; i < 9; i++) u = east(north(u) + back) - off; return [u, north(u) + back]; }; // where the two askew walls meet, set back this far
const NE = meet(0, 0), IN = meet(SIDE, FRONT), LOW = meet(3, 4.5);
const GLYPHS = { W: ['#   #', '#   #', '# # #', '## ##', '#   #'], A: [' ## ', '#  #', '####', '#  #', '#  #'], S: ['####', '#   ', '####', '   #', '####'], E: ['###', '#  ', '## ', '#  ', '###'], R: ['### ', '#  #', '### ', '# # ', '#  #'], M: ['#   #', '## ##', '# # #', '#   #', '#   #'], N: ['#  #', '## #', '# ##', '#  #', '#  #'], F: ['###', '#  ', '## ', '#  ', '#  '], O: ['####', '#  #', '#  #', '#  #', '####'], T: ['###', ' # ', ' # ', ' # ', ' # '], B: ['### ', '#  #', '### ', '#  #', '### '], L: ['#  ', '#  ', '#  ', '#  ', '###'], C: ['####', '#   ', '#   ', '#   ', '####'] };

const ROWS = [{ e: 0.098, y: -16.75, s: 0.68 }, { e: 0.064, y: -17.32, s: 0.68 }]; // the plaque's two lines: size of a square, foot, left end

export function buildWasserman(mesh, d) {
  const b = builderFor(mesh, d), dir = (n) => [n[0] * b.cos + n[2] * b.sin, n[1], -n[0] * b.sin + n[2] * b.cos], style = (s) => KIND.facade + STYLE_NAMES.indexOf(s);
  const field = style('wassermanGlass'), fins = style('wassermanFins'), base = style('wassermanBase');
  const flat = (pts, y, color, kind = KIND.stone, up = 1, hole = []) => { const all = [...pts, ...hole], v2 = (l) => l.map((p) => new THREE.Vector2(...p)); for (const f of THREE.ShapeUtils.triangulateShape(v2(pts), hole.length ? [v2(hole)] : [])) mesh.triangle(...f.map((i) => b.corner([all[i][0], y, all[i][1], ...all[i]])), 0, up, 0, kind, color); };
  // The wall from p to q, left to right as seen from outside. at(s, y, t): s along it, t out of it
  const plane = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = [-e[1], 0, e[0]]; return { l, n, at: (s, y, t = 0) => [p[0] + e[0] * s + n[0] * t, y, p[1] + e[1] * s + n[2] * t] }; };
  const piece = (F, s0, s1, y0, y1, kind, color, t = 0) => {
    if (s1 - s0 < 0.01 || y1 - y0 < 0.01) return; const whole = kind >= KIND.facade, uv = whole ? [0, s1 - s0, 0, y1 - y0] : [s0, s1, y0, y1];
    const c = (s, y, u, v) => b.corner([...F.at(s, y, t), u, v]); mesh.quad(c(s0, y0, uv[0], uv[2]), c(s1, y0, uv[1], uv[2]), c(s1, y1, uv[1], uv[3]), c(s0, y1, uv[0], uv[3]), dir(F.n), kind, color, whole ? [s1 - s0, y1 - y0] : undefined);
  };
  // A wall with panels let into it in the same plane: [s0, s1, y0, y1, kind, color], none overlapping
  const wall = (p, q, y0, y1, kind, color, panels = []) => {
    const F = plane(p, q), cuts = (a, z, i) => [...new Set([a, z, ...panels.flatMap((r) => [r[i], r[i + 1]])])].filter((x) => x >= a && x <= z).sort((m, n) => m - n), ss = cuts(0, F.l, 0), ys = cuts(y0, y1, 2);
    for (const r of panels) piece(F, ...r);
    for (let i = 1; i < ss.length; i++) for (let j = 1; j < ys.length; j++) { const s = (ss[i] + ss[i - 1]) / 2, y = (ys[j] + ys[j - 1]) / 2; if (!panels.some((r) => s > r[0] && s < r[1] && y > r[2] && y < r[3])) piece(F, ss[i - 1], ss[i], ys[j - 1], ys[j], kind, color); }
    return F;
  };
  const rect = (u0, u1, v0, v1) => [[u0, v0], [u0, v1], [u1, v1], [u1, v0]];
  const prism = (pts, y0, y1, color, { kind = KIND.stone, top = color, cap = true } = {}) => { pts.forEach((p, i) => wall(p, pts[(i + 1) % pts.length], y0, y1, kind, color)); if (cap) flat(pts, y1, top); };

  // ---- the box frame
  const NW = [W, north(W)], SW = [W, S], SE = [east(S), S], s1 = S - RIM, glassAt = (v) => [east(v) - SIDE, v], beam = (v) => [east(v) - 2.45, v], end = [WING, north(WING) + FRONT], box = [KIND.stone, BEIGE];
  const hollow = (p, q, a, z) => { const F = plane(p, q); piece(F, 0, F.l, BOT, LEDGE, ...box); piece(F, 0, F.l, HEAD, TOP, ...box); piece(F, 0, a, LEDGE, HEAD, ...box); piece(F, F.l - z, F.l, LEDGE, HEAD, ...box); };
  hollow(SE, NE, RIM, RIM); hollow(NE, NW, RIM, 1.2);
  // campus side: a metal panel and a long louvred window high up. South end: two offset windows with metal beside them
  wall(NW, SW, BOT, TOP, ...box, [[7, 17, -9.2, -3.2, KIND.stone, METAL], [17, 54, -8.2, -3.2, fins, GLASS]]);
  wall(SW, SE, PORCH, TOP, ...box, [[4.2, 7.2, -6.3, TOP - 0.05, field, GLASS], [7.2, 11, -6.3, TOP - 0.05, KIND.stone, METAL], [7.2, 10, -11.9, -7.1, field, GLASS], [10, 11, -11.9, -7.1, KIND.stone, METAL], [0, 15, -6.62, -6.42, KIND.plain, BAR]]);
  { // corner post, the frame's inner cheeks, its ledge and its ceiling
    const a = [east(NE[1] + RIM), NE[1] + RIM], z = [NE[0] - RIM, north(NE[0] - RIM)], c = [z[0], a[1]]; wall(a, c, LEDGE, HEAD, ...box); wall(c, z, LEDGE, HEAD, ...box); // the post's south and west faces turn inwards
    wall(end, [WING, north(WING)], LEDGE, HEAD, ...box); wall([east(s1), s1], glassAt(s1), LEDGE, HEAD, ...box);
    const L = [[east(s1), s1], NE, [WING, north(WING)], end, IN, glassAt(s1)]; flat(L, LEDGE, BEIGE); flat(L, HEAD, SOFFIT, KIND.stone, -1); flat([NW, SW, SE, NE], BOT, SOFFIT, KIND.stone, -1);
  }
  // ---- the set-back walls inside the frame
  { const l = plane(IN, end).l; wall(IN, end, LEDGE, HEAD, KIND.stone, METAL, [[l * 0.36, l * 0.82, LEDGE + 0.1, HEAD - 0.1, field, GLASS]]); }
  { const l = plane(glassAt(s1), glassAt(17)).l; wall(glassAt(s1), glassAt(CUT.s), LEDGE, HEAD, KIND.stone, METAL, [[0.3, l, LEDGE + 0.1, HEAD - 0.1, fins, GLASS]]); }
  { const l = plane(glassAt(CUT.n), IN).l; wall(glassAt(CUT.n), IN, LEDGE, HEAD, KIND.stone, METAL, [[0.1, l - 1.3, LEDGE + 0.1, HEAD - 0.1, field, GLASS]]); }

  // ---- the terrace: open to the field and to the sky, with the frame running on across it
  const nw = [CUT.w, 1], NB = [CUT.back, 1.35], sw = [CUT.w, CUT.s], SB = [CUT.back, CUT.s], pane = (l, y0, y1, a = 0.4, z = 0.4) => [a, l - z, y0, y1, field, GLASS];
  flat([sw, glassAt(CUT.s), glassAt(CUT.n), nw], DECK, PAVE); flat([SB, sw, nw, NB], UPPER, PAVE);
  wall(sw, nw, DECK, UPPER, KIND.stone, METAL, [pane(13, DECK + 0.1, UPPER - 1.1)]); wall(SB, NB, UPPER, ROOF, KIND.stone, METAL, [pane(12.65, UPPER + 0.1, ROOF - 0.8)]);
  { const l = plane(nw, glassAt(CUT.n)).l; wall(nw, glassAt(CUT.n), DECK, ROOF, KIND.stone, METAL, [[2, l - 1, DECK + 0.1, ROOF - 0.8, field, GLASS]]); wall(NB, nw, UPPER, ROOF, KIND.stone, METAL); }
  { const l = plane(glassAt(CUT.s), sw).l; wall(glassAt(CUT.s), sw, DECK, ROOF, KIND.stone, METAL, [[5, l - 0.6, DECK + 0.1, ROOF - 0.8, field, GLASS]]); wall(sw, SB, UPPER, ROOF, KIND.stone, METAL); }
  wall(glassAt(CUT.s), glassAt(CUT.n), LEDGE, DECK, ...box); // glass rail towards the field
  { const F = plane(glassAt(CUT.s), glassAt(CUT.n)); piece(F, 0, F.l, DECK, DECK + 1.1, KIND.glass, PALE); const B = plane([glassAt(CUT.n)[0] - 0.12, CUT.n], [glassAt(CUT.s)[0] - 0.12, CUT.s]); piece(B, 0, B.l, DECK, DECK + 1.1, KIND.glass, PALE); flat([glassAt(CUT.s), glassAt(CUT.n), [glassAt(CUT.n)[0] - 0.12, CUT.n], [glassAt(CUT.s)[0] - 0.12, CUT.s]], DECK + 1.1, BAR); }
  wall(beam(CUT.n), beam(CUT.s), HEAD, ROOF, ...box); flat([glassAt(CUT.s), glassAt(CUT.n), beam(CUT.n), beam(CUT.s)], HEAD, SOFFIT, KIND.stone, -1);

  // ---- roof: white, with a low rim a metre thick, plant and stair boxes, two rows of solar panels
  const ring = [NW, SW, SE, NE], inner = [[W + 1, north(W + 1) + 1], [W + 1, S - 1], [east(S - 1) - 1, S - 1], meet(1, 1)];
  flat(inner, ROOF, WHITE, KIND.gravel, 1, [SB, beam(CUT.s), beam(CUT.n), NB]);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; flat([ring[i], ring[j], inner[j], inner[i]], TOP, WHITE); wall(inner[j], inner[i], ROOF, TOP, KIND.stone, WHITE); }
  prism(rect(W + 0.05, -8, -33, -19), ROOF, 1.45, METAL, { top: WHITE }); prism(rect(-8, 1, -33, -19), ROOF, 1.05, METAL, { top: PALE }); prism(rect(-4.8, 0.4, -31.6, -20.4), 1.05, 3.05, PALE, { top: WHITE });
  prism(rect(W + 0.05, -8.7, 19, 27.4), ROOF, 0.75, METAL, { top: WHITE }); for (const v of [20.4, 25.2]) prism(rect(-2, 8.2, v, v + 3), ROOF, -0.5, BAR, { kind: KIND.plain, top: SOLAR });

  // ---- ground floor: dark brick set back under the box, red panels, glass to the field and at the entrance
  const G = { w: W + 1 }, g = (v) => [east(v) - 3, v], nwLow = [G.w, north(G.w) + 4.5], brick = [KIND.brick, DARK], red = (a, z, y0 = FOOT, y1 = -15.2) => [a, z, y0, y1, KIND.brick, RED], light = (a, z) => [a, z, -14.05, BOT, KIND.glass, PALE], door = (a, z) => [a, z, GROUND, -16, KIND.glass, PALE];
  const Lw = plane(nwLow, [G.w, S]).l; wall(nwLow, [G.w, S], FOOT, BOT, ...brick, [door(2, 3.1), red(3.6, 9), light(0, 10), [11.5, 31, -17.4, -14, base, GLASS], red(40, 46), red(52, 60), light(40, Lw)]);
  wall(g(S), LOW, FOOT, BOT, ...brick, [red(3, 8.6), [9.4, 12, GROUND, -16, KIND.glass, PALE], [13.5, 22, GROUND, BOT - 0.15, base, GLASS], [22, 34, GROUND, BOT - 0.15, base, GLASS], [34, 48.5, GROUND, BOT - 0.15, base, GLASS], door(50, 51.4), red(60, 66)]);
  const Ln = plane(LOW, nwLow).l, A = plane(LOW, nwLow); wall(LOW, nwLow, FOOT, BOT, ...brick, [red(0.3, 5.7, FOOT, -17.55), [0.3, 0.45, -17.55, -16.1, KIND.brick, RED], [0.45, 5.7, -17.55, -16.1, KIND.stone, PLAQUE], red(0.3, 5.7, -16.1, -15.2), light(0, 5.9), [6, 14.6, GROUND, -13.35, base, GLASS], light(14.8, Ln)]);
  for (const s of [9.3, 10.4, 11.5]) piece(A, s - 0.07, s + 0.07, GROUND, -16.1, KIND.plain, PALE, 0.08); piece(A, 9.23, 11.57, -16.1, -15.95, KIND.plain, PALE, 0.08); // the doors
  { const { e, y, s } = ROWS[1]; let o = s; for (const c of 'FOOTBALL CENTER') { const k = GLYPHS[c]; k?.forEach((row, r) => { for (const m of row.matchAll(/#+/g)) piece(A, o + m.index * e, o + (m.index + m[0].length) * e, y + (4 - r) * e, y + (5 - r) * e, KIND.plain, INK, 0.08); }); o += ((k?.[0].length ?? 2) + 1) * e; } } // the name above it is .sign below: its letters move
  { const off = (p, k) => [p[0] - A.n[0] * k, p[1] - A.n[2] * k], tip = [LOW[0] + 6.4, LOW[1] + 6.4 * 0.12285]; prism([tip, LOW, off(LOW, 1), off(tip, 1)], FOOT, -15.4, DARK, { kind: KIND.brick, top: BEIGE }); } // the wall between plaza and field

  // ---- south porch, with a red brick entrance let into it
  const P = [W, 36.26], Q = [9.5, 39.1], F = plane(P, Q), a = 4, z = 11.2, lintel = -14.9, at = (s, t) => { const p = F.at(s, 0, t); return [p[0], p[2]]; };
  wall([W, S], P, FOOT, PORCH, ...brick); wall(Q, [9.5, S], FOOT, PORCH, ...brick); wall([G.w, S], [W, S], FOOT, BOT, ...brick); wall([9.5, S], g(S), FOOT, PORCH, ...brick); flat([[W, S], P, Q, [9.5, S]], PORCH, WHITE); flat([[9.5, S], [9.5, S - 1], [g(S)[0], S - 1], g(S)], PORCH, SOFFIT);
  piece(F, 0, a, FOOT, PORCH, ...brick); piece(F, a, z, lintel, PORCH, ...brick); piece(F, z, F.l, FOOT, PORCH, ...brick);
  wall(at(a, 0), at(a, -1.6), FOOT, lintel, KIND.brick, RED); wall(at(z, -1.6), at(z, 0), FOOT, lintel, KIND.brick, RED); wall(at(a, -1.6), at(z, -1.6), FOOT, lintel, KIND.brick, RED, [[1.2, 6, GROUND, lintel - 0.3, base, GLASS]]); flat([at(a, 0), at(z, 0), at(z, -1.6), at(a, -1.6)], lintel, SOFFIT, KIND.stone, -1);
}

// Three floors, from the lidar's terrace levels: training rooms below, a corridor with rooms each side above. The rooms are a guess.
buildWasserman.interior = () => {
  const walls = [], up = [[GROUND + 0.3, BOT - 0.1], [LEDGE, UPPER - 1], [UPPER, ROOF - 1]];
  const line = (u0, v0, u1, v1, y0, y1, every) => { // a wall with a doorway in every stretch
    const l = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.round(l / every)), at = (t) => [u0 + ((u1 - u0) * t) / l, v0 + ((v1 - v0) * t) / l];
    for (let i = 0; i < n; i++) { const a = (l * i) / n, e = (l * (i + 1)) / n, m = (a + e) / 2; walls.push([...at(a), ...at(m - 0.8), y0, y1], [...at(m + 0.8), ...at(e), y0, y1]); }
  };
  up.forEach(([y, top], k) => { line(-5.2, -34, -5.2, S - 1, y, top, 8); for (let v = -26; v < S - 2; v += k > 0 ? 8 : 12) { walls.push([W + 2, v, -5.2, v, y, top]); line(-5.2, v, east(v) - 2, v, y, top, 16); } });
  return { floors: [GROUND + 0.3, LEDGE, UPPER, ROOF], walls, columns: [], floorColor: C('#8E8F90').toArray(), wallColor: C('#DAD7CF').toArray() };
};

// WASSERMAN on the plaque as loose letters (sim/sign.js, render/sign.js). s, y: middle of a letter along the wall and in height;
// to: where it stands when rearranged, null for a letter that is left over; bars: its boxes round that middle
buildWasserman.sign = (d) => {
  const [cx, cz] = d.center, cos = Math.cos(d.angle), sin = Math.sin(d.angle), out = ([u, v]) => [cx + u * cos - v * sin, cz + u * sin + v * cos];
  const p = out(LOW), q = out([W + 1, north(W + 1) + 4.5]), l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], { e: size, y, s } = ROWS[0], keep = [1, 2, 3]; let o = s, to = s;
  const letters = [...'WASSERMAN'].map((char, i) => {
    const rows = GLYPHS[char], w = rows[0].length * size, bars = rows.flatMap((row, r) => [...row.matchAll(/#+/g)].map((m) => [m.index * size - w / 2, (m.index + m[0].length) * size - w / 2, (1.5 - r) * size, (2.5 - r) * size]));
    const c = { char, s: o + w / 2, y: y + 2.5 * size, to: null, bars }; o += w + size; if (keep.includes(i)) { c.to = to + w / 2; to += w + size; } return c;
  });
  return { p, e, n: [-e[1], e[0]], letters };
};
