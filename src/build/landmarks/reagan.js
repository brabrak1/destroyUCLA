// Ronald Reagan UCLA Medical Center: stone-panelled towers with quarter-round corners, a glass V between two wings with helipads,
// stacked balconies, a low podium, a bridge over the entrance court, and butterfly canopies at the two main doors.
// Sources and guesses: research/relation-2389785.md. Local metres: u east, v south, y absolute. Heights read from the lidar.
import * as THREE from 'three';
import { KIND } from '../mesh.js';
import { STYLE_NAMES } from '../styles.js';
import { builderFor } from '../buildings.js';

const C = (h) => new THREE.Color(h), STONE = C('#E3DCCE'), SHADE = C('#CFC9BD'), STEEL = C('#8C9190'), PALE = C('#C9CCC8'), DARK = C('#3B4143'), PLANT = C('#A9ADAC'), GRAVEL = C('#CFCEC5'), GLASS = C('#5F8A92'), TEAL = C('#7FB0B0'), INK = C('#4C4B48'), RED = C('#B5483F'), WHITE = C('#EDEDE8'), SOFFIT = C('#8F8C84');
// Blocks are 1.5 m here. Their lines run at U0 + 1.5k, V0 + 1.5k (set by the balconies at the west and north ends) and FOOT - 0.02 + 1.5k; W/E/N/S give a wall face 7 cm in front of one
const FOOT = -32, U0 = -84.32, V0 = -51.52, W = (k) => U0 + 1.5 * k - 0.07, E = (k) => U0 + 1.5 * k + 0.07, N = (k) => V0 + 1.5 * k - 0.07, S = (k) => V0 + 1.5 * k + 0.07;
const LOW = -7.2, ROOF = 17, TOP = 18, STOREY = 4.8, R = 22; // podium roof, tower roof and parapet; radius of the round corners
const u = { a: W(0), b: W(24), c: E(31), d: W(60), e: E(66), f: W(83), g: E(90), h: E(113) }, v = { n: N(1), m: N(20), c0: S(29), c1: N(40), p: S(51), s: S(68) };
const GLYPHS = { A: [' ## ', '#  #', '####', '#  #', '#  #'], C: ['####', '#   ', '#   ', '#   ', '####'], D: ['### ', '#  #', '#  #', '#  #', '### '], E: ['###', '#  ', '## ', '#  ', '###'], G: ['####', '#   ', '# ##', '#  #', '####'], H: ['#  #', '#  #', '####', '#  #', '#  #'], I: ['#', '#', '#', '#', '#'], K: ['#  #', '# # ', '##  ', '# # ', '#  #'], L: ['#  ', '#  ', '#  ', '#  ', '###'], M: ['#   #', '## ##', '# # #', '#   #', '#   #'], N: ['#  #', '## #', '# ##', '#  #', '#  #'], O: ['####', '#  #', '#  #', '#  #', '####'], P: ['####', '#  #', '####', '#   ', '#   '], R: ['### ', '#  #', '### ', '# # ', '#  #'], S: ['####', '#   ', '####', '   #', '####'], T: ['###', ' # ', ' # ', ' # ', ' # '], U: ['#  #', '#  #', '#  #', '#  #', '####'] };

export function buildReagan(mesh, d) {
  const b = builderFor(mesh, d), dir = (n) => [n[0] * b.cos + n[2] * b.sin, n[1], -n[0] * b.sin + n[2] * b.cos], style = (s) => KIND.facade + STYLE_NAMES.indexOf(s);
  const PANEL = [style('reaganPanel'), STONE], WIN = [style('reaganWindow'), STONE], GRID = [style('reaganGrid'), DARK], CURTAIN = [style('reaganGlass'), GLASS], BAND = [KIND.plain, DARK];
  const flat = (pts, y, color, kind = KIND.stone, up = 1) => { for (const f of THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(...p)), [])) mesh.triangle(...f.map((i) => b.corner([pts[i][0], y, pts[i][1], ...pts[i]])), 0, up, 0, kind, color); };
  const rect = (u0, u1, v0, v1) => [[u0, v0], [u0, v1], [u1, v1], [u1, v0]];
  // The wall from p to q, left to right as seen from outside. at(s, y, t): s along it, t out of it
  const plane = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = [-e[1], 0, e[0]]; return { l, n, at: (s, y, t = 0) => [p[0] + e[0] * s + n[0] * t, y, p[1] + e[1] * s + n[2] * t] }; };
  const piece = (F, s0, s1, y0, y1, kind, color, t = 0) => { // facade patterns count from LOW, so panel joints and storeys line up everywhere, and have no top or bottom course
    if (s1 - s0 < 0.01 || y1 - y0 < 0.01) return; const c = (s, y) => b.corner([...F.at(s, y, t), kind === PANEL[0] ? s + 16 : kind >= KIND.facade ? s - s0 : s, y - LOW + 48]);
    mesh.quad(c(s0, y0), c(s1, y0), c(s1, y1), c(s0, y1), dir(F.n), kind, color, kind === PANEL[0] ? [320, 160] : kind >= KIND.facade ? [s1 - s0, 192] : undefined);
  };
  // A wall with panels let into it in the same plane: [s0, s1, y0, y1, kind, color], none overlapping; a null kind leaves an opening
  const wall = (p, q, y0, y1, [kind, color], panels = []) => {
    const F = plane(p, q), cuts = (a, z, i) => [...new Set([a, z, ...panels.flatMap((r) => [r[i], r[i + 1]])])].filter((x) => x >= a && x <= z).sort((m, n) => m - n), ys = cuts(y0, y1, 2);
    for (const r of panels) if (r[4] !== null) piece(F, ...r);
    for (let j = 1; j < ys.length; j++) { // a row of the wall, broken only by the panels that reach into it
      const y = (ys[j] + ys[j - 1]) / 2; let s = 0;
      for (const r of panels.filter((r) => y > r[2] && y < r[3]).sort((m, n) => m[0] - n[0])) { piece(F, s, r[0], ys[j - 1], ys[j], kind, color); s = r[1]; } piece(F, s, F.l, ys[j - 1], ys[j], kind, color);
    }
    return F;
  };
  const prism = (pts, y0, y1, color, { kind = KIND.stone, top = color, bottom = null } = {}) => { pts.forEach((p, i) => wall(p, pts[(i + 1) % pts.length], y0, y1, [kind, color])); flat(pts, y1, top); if (bottom) flat(pts, y0, bottom, KIND.stone, -1); };
  // A flat roof over an outline (corners as its walls run) behind a parapet one block thick
  const roof = (pts, y, top, color = GRAVEL) => {
    const n = pts.length, inner = pts.map((p, i) => { const A = plane(pts[(i + n - 1) % n], p), B = plane(p, pts[(i + 1) % n]), k = (1 + A.n[0] * B.n[0] + A.n[2] * B.n[2]) / 1.3; return [p[0] - (A.n[0] + B.n[0]) / k, p[1] - (A.n[2] + B.n[2]) / k]; });
    flat(inner, y, color, KIND.gravel); for (let i = 0; i < n; i++) { const j = (i + 1) % n; flat([pts[i], pts[j], inner[j], inner[i]], top, SHADE); const F = plane(inner[j], inner[i]); piece(F, 0, F.l, y, top, KIND.stone, SHADE); }
  };
  const pair = (c) => [-2.7, 0.3].map((o) => [c + o, c + o + 2.4, LOW, ROOF, ...WIN]); // two windows side by side on each of the five upper floors
  const sign = (F, text, mid, y, e) => { let o = mid - (e * [...text].reduce((w, c) => w + (GLYPHS[c]?.[0].length ?? 2) + 1, -1)) / 2; for (const c of text) { const g = GLYPHS[c]; g?.forEach((row, r) => { for (const m of row.matchAll(/#+/g)) piece(F, o + m.index * e, o + (m.index + m[0].length) * e, y + (4 - r) * e, y + (5 - r) * e, KIND.plain, INK, 0.08); }); o += ((g?.[0].length ?? 2) + 1) * e; } };
  const arc = (cu, cv, from) => Array.from({ length: 13 }, (_, i) => { const a = ((from + (i * 90) / 12) * Math.PI) / 180; return [cu + Math.cos(a) * R, cv - Math.sin(a) * R]; });
  const round = (pts, y0) => { for (let i = 0; i < 12; i++) { const l = plane(pts[i], pts[i + 1]).l; wall(pts[i], pts[i + 1], y0, TOP, PANEL, i % 4 === 1 || i % 4 === 2 ? [[l / 2 - 1.2, l / 2 + 1.2, LOW, ROOF, ...WIN]] : []); } };
  const balconies = (F, s, y0 = LOW) => { for (let y = y0 + 0.9; y < TOP; y += STOREY) for (const [t0, t1, a, z, color] of [[0, 1.4, 0, 1.15, STEEL]]) { const c = (o, t) => { const p = F.at(s + o, 0, t); return [p[0], p[2]]; }; prism([c(-2.2, t0), c(-2.2, t1), c(2.2, t1), c(2.2, t0)].map((_, i, l) => l[i]), y + a, y + z, color, { top: DARK, bottom: SOFFIT }); } };
  const fin = (F, s) => { const c = (o, t) => { const p = F.at(s + o, 0, t); return [p[0], p[2]]; }; prism([c(-1.4, 0), c(-1.4, 1), c(1.4, 1), c(1.4, 0)], LOW, TOP + 0.9, TEAL, { kind: CURTAIN[0], top: PALE, bottom: SOFFIT }); }; // upright glass box
  // One of the big street fronts: door recess under a canopy, windows over it, name, two dark window grids, pairs of windows above
  const front = (p, q, mid, pairs, text, extra = []) => {
    const g = -26.2, top = -21, a = mid - 7, z = mid + 7, F = wall(p, q, FOOT, TOP, PANEL, [[a, z, FOOT, top, null], [mid - 8.8, mid - 0.9, -18.9, -17.2, ...GRID], [mid + 0.9, mid + 8.8, -18.9, -17.2, ...GRID], ...[mid - 9.6, mid + 0.6].flatMap((s) => [[s, s + 9, -14.2, -11.6, ...GRID], [s, s + 9, -11.1, -8.5, ...GRID]]), ...pairs.flatMap(pair), ...extra]);
    const at = (s, t) => { const o = F.at(s, 0, t); return [o[0], o[2]]; }, k = 3.1;
    wall(at(a, 0), at(a, -k), FOOT, top, PANEL); wall(at(z, -k), at(z, 0), FOOT, top, PANEL); wall(at(a, -k), at(z, -k), FOOT, top, BAND, [[0.6, 13.4, g, top - 0.6, ...GRID], [5.2, 8.8, FOOT, g, KIND.stone, SHADE]]); flat([at(a, 0), at(z, 0), at(z, -k), at(a, -k)], top, SOFFIT, KIND.stone, -1); flat([at(a, 0), at(z, 0), at(z, -k), at(a, -k)], g + 0.05, SHADE);
    sign(F, text, mid, -16.5, 0.115);
    // canopy: two wings rising from a beam over a round column
    const P = (s, y, t) => b.corner([...F.at(mid + s, y, t), s, t]), out = F.n;
    for (const m of [-1, 1]) {
      const A = [0, -20.5, 0.02], B = [0, -20.5, 8.4], D = [m * 9.4, -18.9, 5.6], G = [m * 9.4, -18.9, 1.4], low = (x) => [x[0], x[1] - 0.95 + Math.abs(x[0]) * 0.05, x[2]], side = [F.n[2] * m, 0, -F.n[0] * m];
      mesh.quad(P(...A), P(...B), P(...D), P(...G), [0, 1, 0], KIND.stone, STEEL); mesh.quad(P(...low(A)), P(...low(B)), P(...low(D)), P(...low(G)), [0, -1, 0], style('reaganGrid'), STEEL, [9.4, 8]);
      mesh.quad(P(...low(B)), P(...low(D)), P(...D), P(...B), dir(out), KIND.stone, PALE); mesh.quad(P(...low(A)), P(...low(G)), P(...G), P(...A), dir([-out[0], 0, -out[2]]), KIND.stone, STEEL); mesh.quad(P(...low(G)), P(...low(D)), P(...D), P(...G), dir(side), KIND.stone, PALE);
    }
    const c = F.at(mid, 0, 4.4); b.cylinder.call({ loft: (l, x, y) => x.forEach((p, i) => { const j = (i + 1) % x.length; mesh.quad(b.corner([...p]), b.corner([...x[j]]), b.corner([...y[j]]), b.corner([...y[i]]), dir([p[0] - c[0], 0, p[2] - c[2]]), KIND.stone, STEEL); }), flat() {} }, '', c[0], c[2], 0.7, FOOT, -21, { sides: 10, cap: false });
    // the diamond window beside the doors
    const s = mid + 12.4 < F.l - 2.5 ? mid + 12.4 : mid - 12.4, Q = (o, y, t) => b.corner([...F.at(s + o, y, t), o, y]);
    for (const [w, h, t, k2, col] of [[1.5, 2.2, 0.07, KIND.stone, STEEL], [1.1, 1.7, 0.09, KIND.glass, DARK]]) mesh.quad(Q(-w, -23.6, t), Q(0, -23.6 - h, t), Q(w, -23.6, t), Q(0, -23.6 + h, t), dir(F.n), k2, col);
    return F;
  };
  const spots = (l, every = 8.8) => { const n = Math.max(1, Math.round(l / every)); return Array.from({ length: n }, (_, i) => (l * (i + 0.5)) / n); };

  // ---- the towers' walls, all the way round (west to east along the south)
  const sw = arc(u.a + R, v.s - R, 180), se = arc(u.d + R, v.s - R, 180), ne = arc(u.f + R, v.n + R, 90), V1 = [[-28, v.p], [-17, 36.4], [-6, v.p]], V2 = [[4.6, v.n], [-16.5, -28.6], [-36.4, v.n]], pod = LOW - 0.6;
  round(sw, FOOT); { const F = wall(sw[12], [u.c, v.s], FOOT, TOP, PANEL, [4.4, 20].flatMap(pair)); balconies(F, 12.4); }
  { const p = [u.c, v.s], q = [u.c, v.p]; wall(p, q, pod, TOP, PANEL, spots(v.s - v.p).flatMap(pair)); }
  const glass = (p, q, y0, y1) => { const l = plane(p, q).l, bands = []; for (let y = LOW + 1.1; y < y1 - 2; y += STOREY) bands.push([1.2, l - 1.2, y, y + 1.5, ...BAND]); return wall(p, q, y0, y1, CURTAIN, bands); }; // glass with long dark slots at every floor
  wall([u.c, v.p], V1[0], pod, TOP, PANEL, pair(5)); glass(V1[0], V1[1], pod, TOP); glass(V1[1], V1[2], pod, TOP); wall(V1[2], [u.d, v.p], pod, TOP, PANEL, pair(6));
  wall([u.d, v.p], se[0], pod, TOP, PANEL); round(se, pod); { const F = wall(se[12], [u.g, v.s], FOOT, TOP, PANEL, [[1, 9.4, -14.2, -11.6, ...GRID], [1, 9.4, -11.1, -8.5, ...GRID], ...[4.4, 19].flatMap(pair)]); balconies(F, 13.6); }
  { const F = front([u.g, v.s], [u.g, v.c1], 17.4, [7, 16.2, 25.4], 'RONALD REAGAN UCLA MEDICAL CENTER'); fin(F, 34.2); }
  wall([u.g, v.c1], [u.e, v.c1], FOOT, TOP, PANEL, spots(u.g - u.e).flatMap(pair)); wall([u.e, v.c1], [u.e, v.c0], FOOT, TOP, CURTAIN, [-26, ...[0, 1, 2, 3].map((i) => -21 + 4.8 * i)].map((y) => [1.2, 14, y, y + 1.4, ...BAND]));
  wall([u.e, v.c0], [u.h, v.c0], FOOT, TOP, PANEL, [...[30, 40.4].flatMap((s) => [[s, s + 9, -14.2, -11.6, ...GRID], [s, s + 9, -11.1, -8.5, ...GRID]]), [40, 47, -25.4, -21.6, ...GRID], [49, 56, -25.4, -21.6, ...GRID], ...spots(u.h - u.e).flatMap(pair)]);
  { const F = wall([u.h, v.c0], [u.h, v.n], FOOT, TOP, PANEL, [...[15, 25.4].flatMap((s) => [[s, s + 9, -14.2, -11.6, ...GRID], [s, s + 9, -11.1, -8.5, ...GRID]]), ...[3.4, 16, 25, 34].flatMap(pair)]); balconies(F, 9); }
  { const F = wall([u.h, v.n], ne[0], FOOT, TOP, PANEL, [3.6, 17.8].flatMap(pair)); balconies(F, 9.8); } round(ne, pod); wall(ne[12], [u.f, v.m], pod, TOP, PANEL);
  wall([u.f, v.m], [u.e, v.m], pod, TOP, PANEL, spots(u.f - u.e).flatMap(pair)); wall([u.e, v.m], [u.e, v.n], pod, TOP, PANEL, spots(v.m - v.n).flatMap(pair));
  wall([u.e, v.n], V2[0], FOOT, TOP, PANEL); wall(V2[0], V2[1], pod, TOP, PANEL, spots(29.8).flatMap(pair)); wall(V2[1], V2[2], pod, TOP, PANEL, spots(29.3).flatMap(pair)); wall(V2[2], [u.b, v.n], FOOT, TOP, PANEL);
  balconies(plane([u.e, v.n], V2[0]), 7.4); balconies(plane(V2[2], [u.b, v.n]), 3.6);
  { // west front: the main door's twin, then a glass slot, a strip of stone, and glass with dark slots back to the children's hospital
    const F = front([u.b, v.n], [u.b, -10.5], 19, [7, 16.4, 25.8], 'RONALD REAGAN UCLA MEDICAL CENTER'); fin(F, 34.8); glass([u.b, -10.5], [u.b, v.c1], FOOT, TOP);
  }
  front([u.b, v.c1], [u.a, v.c1], 16, [6.8, 16, 25.2], "MATTEL CHILDREN'S HOSPITAL"); { const F = wall([u.a, v.c1], sw[0], FOOT, TOP, PANEL, [3.4, 16].flatMap(pair)); balconies(F, 8.6); }

  // ---- roofs
  const pts = [...sw, [u.c, v.s], [u.c, v.p], ...V1, [u.d, v.p], ...se, [u.g, v.s], [u.g, v.c1], [u.e, v.c1], [u.e, v.c0], [u.h, v.c0], [u.h, v.n], ...ne, [u.f, v.m], [u.e, v.m], [u.e, v.n], ...V2, [u.b, v.n], [u.b, v.c1], [u.a, v.c1]];
  roof(pts, ROOF, TOP); const plant = (p, y, color = PLANT) => prism(p, ROOF, y, color, { kind: style('reaganPlant'), top: WHITE });
  plant([[-76, 13], [-78, 25], [-73, 36], [-66, 43.5], [-56, 45], [-42.5, 45], [-42.5, 20], [-46, 13]], 22.8); plant([[11, 14], [11, 31], [20, 41.5], [34, 45.5], [46, 45.5], [46, 22], [43, 14]], 22.8); plant([[48, -22], [48, -11], [79, -11], [79, -16], [81.5, -21], [81.5, -41], [68, -44], [58, -41], [50, -33]].reverse().reverse(), 22.8);
  plant(rect(-38, -22, -9, 10), 22.8); plant(rect(-22, -12, -10, -2), 26); plant(rect(-7, 7, -9, 12), 23.2); plant(rect(-22, -7, -2, 13), 20.2, STEEL); for (const x of [-20, -16, -12]) prism(rect(x, x + 2.4, 1, 10), 20.2, 21.6, PALE, { top: WHITE });
  for (const [cu, cv] of [[-37, -32], [4, -33]]) { // the two helipads: pale octagon, red disc, white cross
    const o = (r) => Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) * Math.PI) / 4; return [cu + Math.cos(a) * r, cv + Math.sin(a) * r]; }).reverse(); prism(o(9.6), ROOF, 18.7, PALE, { top: PALE }); flat(o(7.4), 18.72, RED); for (const [x, y] of [[4.6, 1.5], [1.5, 4.6]]) flat(rect(cu - x, cu + x, cv - y, cv + y), x > y ? 18.745 : 18.77, WHITE);
  }
  // ---- the podium: rows of dark window grids, terraces on top
  const low = (p, q, bays, extra = []) => { const l = plane(p, q).l, g = l / bays, P = []; for (let i = 0; i < bays; i++) for (const [y0, y1] of [[-24.6, -21.8], [-18.9, -17.2], [-14.2, -11.6], [-11.1, -8.5]]) if (!extra.some((r) => r[1] > g * i && r[0] < g * (i + 1) && r[3] > y0 && r[2] < y1)) P.push([g * i + 0.6, g * (i + 1) - 0.6, y0, y1, ...GRID]); return wall(p, q, FOOT, LOW + 0.9, PANEL, [...P, ...extra]); };
  low([ne[0][0], v.n], [u.e, v.n], 5); low(V2[0], V2[2], 5);
  const door = [27.6, 37.8, FOOT, -21, null], G = low([u.c, v.s], [se[12][0], v.s], 7, [door]), at = (s, t) => { const o = G.at(s, 0, t); return [o[0], o[2]]; };
  wall(at(door[0], 0), at(door[0], -3.1), FOOT, -21, PANEL); wall(at(door[1], -3.1), at(door[1], 0), FOOT, -21, PANEL); wall(at(door[0], -3.1), at(door[1], -3.1), FOOT, -21, BAND, [[0.6, 9.6, -26.2, -21.6, ...GRID]]); flat([at(door[0], 0), at(door[1], 0), at(door[1], -3.1), at(door[0], -3.1)], -21, SOFFIT, KIND.stone, -1); flat([at(door[0], 0), at(door[1], 0), at(door[1], -3.1), at(door[0], -3.1)], -26.15, SHADE);
  sign(G, 'NEUROPSYCHIATRIC HOSPITAL', 32.7, -16.4, 0.1);
  roof([[4.6, v.n], [-36.4, v.n], [-16.5, -28.6]], LOW, LOW + 0.9, SHADE); roof([[ne[0][0], v.n], [u.e, v.n], [u.e, v.m], [u.f, v.m], ...ne.slice().reverse().slice(0, 12)], LOW, LOW + 0.9, SHADE);
  roof([[u.c, v.s], ...se.slice().reverse(), [u.d, v.p], V1[2], V1[1], V1[0], [u.c, v.p]], LOW, LOW + 0.9, SHADE);
  prism([[-31, 27], [-17, 45], [-3, 27], [-6.5, 27], [-17, 40], [-27.5, 27]], -3.6, -2.6, STEEL, { bottom: SOFFIT }); for (const [x, y] of [[-26.5, 30.5], [-21.5, 37], [-17, 42.6], [-12.5, 37], [-7.5, 30.5]]) prism(rect(x - 0.5, x + 0.5, y - 0.5, y + 0.5), LOW, -3.6, STEEL); // the chevron pergola

  // ---- the bridge across the court mouth, open underneath, with two beams between the towers high above it
  const B = { w: W(84), e: E(89), y: -20 }, side = [[1.2, 15.2, -14.2, -11.6, ...GRID], [1.2, 15.2, -11.1, -8.5, ...GRID]];
  wall([B.e, v.c1], [B.e, v.c0], B.y, LOW + 0.9, PANEL, side); wall([B.w, v.c0], [B.w, v.c1], B.y, LOW + 0.9, PANEL, side); flat(rect(B.w, B.e, v.c0, v.c1), B.y, SOFFIT, KIND.stone, -1);
  flat(rect(B.w + 1.3, B.e - 1.3, v.c0, v.c1), LOW, SHADE); for (const [a, z, i] of [[B.w, B.w + 1.3, B.w + 1.3], [B.e - 1.3, B.e, B.e - 1.3]]) { flat(rect(a, z, v.c0, v.c1), LOW + 0.9, SHADE); const up = i === z; wall(up ? [i, v.c1] : [i, v.c0], up ? [i, v.c0] : [i, v.c1], LOW, LOW + 0.9, [KIND.stone, SHADE]); }
  const beam = (x0, x1, y, dy = 0) => { const c = (x, h, z) => b.corner([x, h, z, z, h]), z0 = v.c0, z1 = v.c1, h = 0.55; for (const [x, n] of [[x0, -1], [x1, 1]]) mesh.quad(c(x, y - h, z0), c(x, y - h + dy, z1), c(x, y + h + dy, z1), c(x, y + h, z0), dir([n, 0, 0]), KIND.stone, STEEL); for (const n of [1, -1]) mesh.quad(c(x0, y + h * n, z0), c(x0, y + h * n + dy, z1), c(x1, y + h * n + dy, z1), c(x1, y + h * n, z0), [0, n, 0], KIND.stone, STEEL); };
  beam(W(84), W(84) + 1.1, 8.2); beam(E(89) - 1.1, E(89), 10.4); beam(W(84) + 3, W(84) + 4.1, 8.2, 2.2);
}

// Ten floors, their heights from the lidar's roof levels and the window rows; corridors and rooms are a guess.
buildReagan.interior = () => {
  const walls = [], hole = 2.4; // long corridor walls with a doorway in every room
  const line = (u0, v0, u1, v1) => { const l = Math.hypot(u1 - u0, v1 - v0), n = Math.round(l / 9), at = (t) => [u0 + ((u1 - u0) * t) / n, v0 + ((v1 - v0) * t) / n], k = hole / 2 / (l / n); for (let i = 0; i < n; i++) walls.push([...at(i), ...at(i + 0.5 - k)], [...at(i + 0.5 + k), ...at(i + 1)]); };
  for (const x of [-72, -60, -48, -36, -24, -12, 0, 13, 26, 39, 52, 63, 74]) line(x, -50, x, 51); for (const y of [-38, -28, -15, -10, 0, 16, 21, 33, 42]) line(-84, y, 85, y);
  return { floors: [-26.1, -21.4, -16.7, -12, -7.3, -2.3, 2.5, 7.3, 12.1, 16.9], walls, columns: [], floorColor: C('#A9AAA6').toArray(), wallColor: C('#E1DDD2').toArray() };
};
