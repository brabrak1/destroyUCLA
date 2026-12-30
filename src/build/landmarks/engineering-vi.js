// Engineering VI: two red brick blocks joined by glass, over a buff stone colonnade; teal glass corners, a louvred glass
// tower at the south-west corner, and a solar roof on posts. Sources and guesses: research/way-184444681.md.
// Local metres: u east, v south, y absolute. Outline from the survey; roof heights read from the lidar.
import * as THREE from 'three';
import { KIND } from '../mesh.js';
import { STYLE_NAMES } from '../styles.js';
import { builderFor } from '../buildings.js';

const C = (h) => new THREE.Color(h), LOW = -19.6, SOFFIT = -9.5, ROOF = 6.1, TOP = 7.8, ROW = 4.6; // LOW: underside, below the ground on every side
const BRICK = C('#B57C66'), LINE = C('#D2AC90'), DARK = C('#4B5355'), LOUVRE = C('#B9B497'), STONE = C('#D8C6A0'), WHITE = C('#DCDDD8'), PANEL = C('#A5A6A2'), SLATE = C('#5B5E60'), TAN = C('#CDBB9E'), GLASS = C('#9FB0AE'), FLAT = C('#D4D4CC'), PV = C('#27364A'), STEEL = C('#8D9393');
const kindOf = (s) => KIND.facade + STYLE_NAMES.indexOf(s);
const GLYPHS = { E: ['####', '#   ', '### ', '#   ', '####'], N: ['#  #', '## #', '# ##', '#  #', '#  #'], G: ['####', '#   ', '# ##', '#  #', '####'], I: ['#', '#', '#', '#', '#'], R: ['### ', '#  #', '### ', '# # ', '#  #'], V: ['#   #', '#   #', '#   #', ' # # ', '  #  '] };

export function buildEngineeringVI(mesh, d) {
  const b = builderFor(mesh, d), dir = (n) => [n[0] * b.cos + n[2] * b.sin, n[1], -n[0] * b.sin + n[2] * b.cos];
  const quad = (ps, n, kind, color, uv, size) => mesh.quad(...ps.map((p, i) => b.corner([...p, ...(uv ? uv[i] : [p[0] + p[2], p[1]])])), dir(n), kind, color, size);
  const flat = (pts, y, color, kind = KIND.gravel, up = 1) => { for (const f of THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(...p)), [])) mesh.triangle(...f.map((i) => b.corner([pts[i][0], y, pts[i][1], ...pts[i]])), 0, up, 0, kind, color); };
  // The wall from p to q, left to right as seen from outside. at(s, y, t): s along it, t out of it
  const plane = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = [-e[1], 0, e[0]]; return { l, n, e, at: (s, y, t = 0) => [p[0] + e[0] * s + n[0] * t, y, p[1] + e[1] * s + n[2] * t] }; };
  const piece = (F, s0, s1, y0, y1, kind, color, t = 0, low = 0, H = 0) => quad([F.at(s0, y0, t), F.at(s1, y0, t), F.at(s1, y1, t), F.at(s0, y1, t)], F.n, kind, color, [[0, y0 - low], [s1 - s0, y0 - low], [s1 - s0, y1 - low], [0, y1 - low]], H ? [s1 - s0, H] : undefined);
  // A slab standing out from the wall, its edges splayed so that it does not cut short the wall block behind it
  const slab = (F, s0, s1, y0, y1, t, color, { kind = KIND.plain, left = color, right = color } = {}) => {
    const w = t * 1.15, f = [[s0, y0], [s1, y0], [s1, y1], [s0, y1]].map((p) => F.at(...p, t)), g = [[s0 - w, y0 - w], [s1 + w, y0 - w], [s1 + w, y1 + w], [s0 - w, y1 + w]].map((p) => F.at(...p, 0));
    quad(f, F.n, kind, color); const side = (i, j, n, c) => quad([g[i], g[j], f[j], f[i]], n, kind, c), E = F.e;
    side(3, 0, [F.n[0] - E[0], 0, F.n[2] - E[1]], left); side(1, 2, [F.n[0] + E[0], 0, F.n[2] + E[1]], right); side(2, 3, [F.n[0], 1, F.n[2]], color); side(0, 1, [F.n[0], -1, F.n[2]], color);
  };
  // One stretch of wall with `rows` rows of windows standing on `low`, and plain wall above and below them
  const wall = (F, s0, s1, y0, y1, low, rows, style, color, plain = color) => {
    const H = rows * ROW, a = Math.max(y0, low + 0.72), z = Math.min(y1, low + H - 0.56), k = style.startsWith('engviBrick') ? KIND.brick : KIND.stone;
    if (!rows) return piece(F, s0, s1, y0, y1, k, plain);
    if (a > y0) piece(F, s0, s1, y0, a, k, plain, 0, low); piece(F, s0, s1, a, z, kindOf(style), color, 0, low, H); if (z < y1) piece(F, s0, s1, z, y1, k, plain, 0, low);
  };
  const brick = (F, s0, s1, y0, y1, low, rows, trim = true) => {
    wall(F, s0, s1, y0, y1, low, rows, 'engviBrick', BRICK); for (let r = 0; r <= rows; r++) for (const y of [low + r * ROW, low + r * ROW + 0.45]) if (y > y0 + 0.2 && y < y1) piece(F, s0, s1, y - 0.05, y + 0.05, KIND.stone, LINE, 0.02);
    if (!trim || !rows) return; const m = Math.max(1, Math.floor((s1 - s0) / 5 + 0.5)), w = (s1 - s0) / m;
    for (let r = 0; r < rows; r++) for (let i = 0; i < m; i++) { // each window: dark hood and sill, and a louvred screen on its left, seen from the right
      const s = s0 + (i + 0.5) * w, h = w * 0.27, c = low + (r + 0.53) * ROW;
      slab(F, s - h, s + h, c + 1.52, c + 1.62, 0.28, DARK); slab(F, s - h, s + h, c - 1.6, c - 1.52, 0.16, DARK); slab(F, s - h - 0.24, s - h - 0.18, c - 1.2, c + 1.2, 0.3, DARK, { right: LOUVRE });
    }
  };
  const glass = (F, s0, s1, y0, y1, low, rows, bars = 0.2) => { const z = low + rows * ROW - 0.56, crown = y1 - z > 3; wall(F, s0, s1, y0, crown ? z : y1, low, rows, 'engviGlass', GLASS); if (crown) { piece(F, s0, s1, z, z + 2.7, kindOf('engviGlass'), GLASS, 0, z - 0.72, 4); piece(F, s0, s1, z + 2.7, y1, KIND.stone, GLASS); } if (bars) for (let y = low + ROW; y < y1 - 1; y += ROW) slab(F, s0 + 0.3, s1 - 0.3, y - 0.12, y + 0.12, bars, STEEL); };
  // Flat roof behind a parapet a metre thick; parapet may be left out edge by edge
  const roof = (pts, y, top, w = 1) => {
    const n = pts.length, inner = pts.map((p, i) => { const A = plane(pts[(i + n - 1) % n], p), B = plane(p, pts[(i + 1) % n]), k = 1 + A.n[0] * B.n[0] + A.n[2] * B.n[2]; return [p[0] - ((A.n[0] + B.n[0]) / k) * w, p[1] - ((A.n[2] + B.n[2]) / k) * w]; });
    flat(inner, y, FLAT); for (let i = 0; i < n; i++) { const j = (i + 1) % n; flat([pts[i], pts[j], inner[j], inner[i]], top, WHITE, KIND.stone); const F = plane(inner[j], inner[i]); piece(F, 0, F.l, y, top, KIND.stone, WHITE); }
  };
  const box = (u0, u1, v0, v1, y0, y1, color, { kind = KIND.stone, top = color, bottom = false } = {}) => {
    for (const [p, q] of [[[u0, v0], [u0, v1]], [[u0, v1], [u1, v1]], [[u1, v1], [u1, v0]], [[u1, v0], [u0, v0]]]) { const F = plane(p, q); piece(F, 0, F.l, y0, y1, kind, color); }
    const r = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; flat(r, y1, top, KIND.stone); if (bottom) flat(r, y0, color, KIND.stone, -1);
  };

  // ---- north block. Corners in order: down the west side, along the south, up the east, back along the north
  const N = [[-22.8, -33.6], [-21.3, -11.7], [-14.5, -11.9], [-14.5, -17.2], [20.5, -17.6], [20.5, -14.9], [27, -15], [26.8, -20.2], [30, -20.2], [29.9, -26.9], [27, -27], [26.7, -34.4]], n = (i) => plane(N[i], N[(i + 1) % N.length]), nl = -13.6, nb = -14.2, gl = nl - ROW;
  const NW = n(0), base = 2.2, foot = plane(NW.at(0, 0, -base).filter((_, i) => i !== 1), NW.at(NW.l, 0, -base).filter((_, i) => i !== 1));
  glass(NW, 0, 2.2, nb, TOP, nl, 4); brick(NW, 2.2, NW.l - 3.4, nb, TOP, nl, 4); glass(NW, NW.l - 3.4, NW.l, nb, TOP, nl, 4, 0.55);
  const NS = n(1); glass(NS, 0, base, nb, TOP, nl, 4); glass(NS, base, NS.l, LOW, TOP, gl, 5);
  brick(n(3), 17, n(3).l, LOW, TOP, nl, 0); wall(n(3), 17, n(3).l, LOW, TOP, nl, 4, 'medical', TAN);
  for (const i of [4, 5, 6]) wall(n(i), 0, n(i).l, LOW, TOP, nl, 4, 'medical', TAN); for (const i of [7, 8, 9]) brick(n(i), 0, n(i).l, LOW, TOP, nl, 0); brick(n(10), 0, n(10).l, LOW, TOP, nl, 4, false);
  const NN = n(11), end = NN.l, f0 = 13.5, f1 = 37.5; // north face, from its east end: brick, the field of slanted glass bays, a brick pier, the glass corner
  brick(NN, 0, f0, LOW, TOP, nl, 4, false); brick(NN, f0, f1, LOW, nl + 0.3, nl, 0); brick(NN, f0, f1, 5.4, TOP, nl, 0); brick(NN, f1, end - 4, LOW, TOP, nl, 0); glass(NN, end - 4, end - base, LOW, TOP, gl, 5); glass(NN, end - base, end, nb, TOP, nl, 4);
  for (let i = 0; i < 8; i++) { // each bay leans out towards the west and ends in a white edge
    const s0 = f0 + i * 3, s1 = s0 + 3, y0 = nl + 0.3, y1 = 5.4, xz = (s, t) => { const p = NN.at(s, 0, t); return [p[0], p[2]]; }, F = plane(xz(s0, 0), xz(s1 - 0.25, 0.85)), G = plane(xz(s1 - 0.25, 0.85), xz(s1, 0));
    piece(F, 0, F.l, y0, y1, kindOf('engviGlass'), GLASS, 0, nl, 4 * ROW + 0.9); piece(G, 0, G.l, y0, y1, KIND.stone, WHITE); const cap = [xz(s0, 0), xz(s1 - 0.25, 0.85), xz(s1, 0)]; flat(cap, y1, WHITE, KIND.stone); flat(cap, y0, WHITE, KIND.stone, -1);
  }
  roof(N, ROOF, TOP);
  // its recessed foot: buff stone and glass behind three piers
  const strip = (F, w) => [F.at(0, 0, 0), F.at(F.l, 0, 0), F.at(F.l, 0, -w), F.at(0, 0, -w)].map((p) => [p[0], p[2]]);
  flat(strip(NW, base), nb, WHITE, KIND.stone, -1); piece(foot, 0, foot.l, LOW, nb, KIND.stone, STONE);
  for (let i = 0; i < 4; i++) { const s = 2 + i * 5.2; piece(foot, s, s + 3, -18.4, -15.1, kindOf('engviGlass'), GLASS, 0.03, -19.4, 5.2); }
  for (const s of [5.4, 10.6, 15.8]) { const p = NW.at(s, 0, -0.75); box(p[0] - 0.45, p[0] + 0.45, p[2] - 0.45, p[2] + 0.45, LOW, nb, STONE); }
  // the brick stair tower in the court
  const tower = [[-14.5, -17.2], [-14.5, -12.7], [2.4, -13.2], [2.5, -17.4]], slits = plane(tower[1], tower[2]);
  tower.forEach((p, i) => { const F = plane(p, tower[(i + 1) % 4]); piece(F, 0, F.l, i === 3 ? ROOF : LOW, 11.6, KIND.brick, BRICK); }); flat(tower, 11.6, FLAT);
  for (const y of [-7, -2.4, 2.2]) piece(slits, 10.5, 13, y, y + 1, KIND.glass, C('#3F6E74'), 0.03); for (let y = -11; y < 11; y += 2.3) piece(slits, 0, slits.l, y, y + 0.1, KIND.stone, LINE, 0.02);

  // ---- solar roof on posts, machinery beneath it
  box(-13.6, 27, -33.4, -20.4, 11.35, 11.8, WHITE, { bottom: true });
  for (const [u0, u1, v0, v1] of [[-13.2, 20, -33, -28.6], [-13.2, 0.5, -26.8, -20.8], [10, 19.5, -26.8, -20.8]]) { const w = 3.3, m = Math.round((u1 - u0) / w); for (let i = 0; i < m; i++) { const a = u0 + ((u1 - u0) * i) / m; flat([[a + 0.08, v0], [a + (u1 - u0) / m - 0.08, v0], [a + (u1 - u0) / m - 0.08, v1], [a + 0.08, v1]], 11.86, PV, KIND.plain); } }
  for (const u of [-12.6, -3, 6.6, 16.2, 25.8]) for (const v of [-32.2, -21.6]) box(u - 0.3, u + 0.3, v - 0.3, v + 0.3, ROOF, 11.35, STEEL);
  for (const [u0, u1, v0, v1, y] of [[-9, -1, -29.5, -24.5, 8.8], [1.5, 8, -29.5, -25, 9.4], [11, 19, -29, -24, 8.6]]) box(u0, u1, v0, v1, ROOF, y, PANEL);

  // ---- south block
  const S = [[-24.1, -6.5], [-27, 25.2], [-20.7, 25.2], [-20.7, 29.6], [27.2, 30.1], [27.4, 16.9], [28.7, 5], [28.7, 3.7], [6.9, 1.8], [-8.9, 1], [-8.9, -8], [-20.8, -7.1]], s = (i) => plane(S[i], S[(i + 1) % S.length]), sl = -9;
  const SW = s(0), deep = 3.3; glass(SW, 0, 3.2, SOFFIT, TOP, sl, 3, 0.55); brick(SW, 3.2, SW.l, SOFFIT, TOP, sl, 3);
  const SS = s(3); brick(SS, 0, 11.6, LOW, TOP, nl, 4); wall(SS, 11.6, SS.l, -13.4, TOP, nl, 4, 'engviMetal', SLATE); brick(SS, 11.6, SS.l, LOW, -13.4, nl, 0);
  for (const i of [4, 5, 6]) brick(s(i), 0, s(i).l, LOW, TOP, nl, i === 6 ? 0 : 4, false);
  const SN = s(7); brick(SN, 0, 4.6, LOW, TOP, nl, 4, false); wall(SN, 4.6, SN.l, LOW, TOP, nl, 4, 'engviMetal', PANEL); wall(s(8), 0, s(8).l, -8.4, TOP, sl, 3, 'engviMetal', PANEL);
  glass(s(9), 0, s(9).l, LOW, TOP, gl, 5, 0); glass(s(10), 0, s(10).l, LOW, TOP, gl, 5); glass(s(11), 0, s(11).l, SOFFIT, TOP, sl, 3);
  roof(S, ROOF, TOP);
  // the louvred glass tower on the corner
  const T = [[-27.4, 25.2], [-27.4, 31], [-20.7, 31], [-20.7, 25.2]], high = 10; T.forEach((p, i) => { const F = plane(p, T[(i + 1) % 4]); if (i > 1) piece(F, 0, F.l, i === 2 ? SOFFIT : ROOF, high, KIND.stone, WHITE); else { wall(F, 0, F.l, SOFFIT, high, sl, 4, 'engviLouvre', LOUVRE); for (let r = 0; r < 4; r++) slab(F, 0.5, F.l - 0.5, sl + r * ROW + 0.55, sl + r * ROW + 0.75, 0.45, STEEL); } });
  flat(T, high, C('#6FA3A0'), KIND.glass);

  // ---- the colonnade under the overhang: wall set back, columns, a beam and a trellis halfway up
  const ground = [SW.at(0, 0, -deep), SW.at(SW.l, 0, -deep), [-23.9, 0, 28], [-20.7, 0, 28], [-20.7, 0, 29.6]].map((p) => [p[0], p[2]]), under = [[-24.1, -6.5], [-27, 25.2], [-27.4, 25.2], [-27.4, 31], [-20.7, 31], [-20.7, 28], [-23.9, 28], ground[1], ground[0]];
  flat(under, SOFFIT, WHITE, KIND.stone, -1); for (let i = 0; i < 4; i++) { const F = plane(ground[i], ground[i + 1]); piece(F, 0, F.l, LOW, SOFFIT, i === 2 || i === 3 ? KIND.brick : KIND.stone, i > 1 ? BRICK : STONE); }
  { const F = plane(S[11], ground[0]); piece(F, 0, F.l, LOW, SOFFIT, KIND.stone, STONE); const I = plane(ground[0], ground[1]); for (let i = 0; i < 7; i++) for (const y of [-18.4, -13.6]) piece(I, 0.9 + i * 4.4, 4.1 + i * 4.4, y, y + 3.7, kindOf('engviGlass'), GLASS, 0.03, y - 1, 5.7); }
  for (let i = 0; i < 9; i++) { const p = SW.at(0.8 + i * 3.78, 0, -0.75); box(p[0] - 0.45, p[0] + 0.45, p[2] - 0.45, p[2] + 0.45, LOW, SOFFIT, STONE); }
  box(-26.8, -25.9, 29.6, 30.5, LOW, SOFFIT, STONE);
  const shelf = (pts, y0, y1, color) => { pts.forEach((p, i) => { const F = plane(p, pts[(i + 1) % pts.length]); piece(F, 0, F.l, y0, y1, KIND.stone, color); }); flat(pts, y1, color, KIND.stone); flat(pts, y0, color, KIND.stone, -1); };
  const at = (k, t) => { const p = SW.at(k, 0, t); return [p[0], p[2]]; }; shelf([at(0.3, 1.1), at(SW.l + 5, 1.1), at(SW.l + 5, -1.2), at(0.3, -1.2)], -14.5, -14.05, STEEL);

  // ---- glass link with the entrance, and the low hall in the court
  const link = plane([-11.9, -12.8], [-11.9, -7.8]), back = plane([-8.9, -8], [-8.9, -13]); glass(link, 0, link.l, LOW, ROOF, gl, 5); glass(back, 0, back.l, LOW, ROOF, gl, 5); flat([[-11.9, -13], [-8.9, -13], [-8.9, -7.9], [-11.9, -7.9]], ROOF, FLAT);
  slab(link, 0.5, link.l - 0.5, -14.9, -13.9, 0.4, WHITE); piece(link, 0.6, link.l - 0.6, -18.5, -15.5, KIND.glass, C('#3A5558'), 0.03); for (let i = 0; i <= 4; i++) { const k = 0.6 + ((link.l - 1.2) * i) / 4; piece(link, k - 0.07, k + 0.07, -18.6, -15.4, KIND.plain, STEEL, 0.05); }
  { const e = 0.062, text = 'ENGINEERING VI'; let o = (link.l - e * [...text].reduce((w, c) => w + (GLYPHS[c]?.[0].length ?? 2) + 1, -1)) / 2; for (const c of text) { const g = GLYPHS[c]; g?.forEach((row, i) => { for (const m of row.matchAll(/#+/g)) piece(link, o + m.index * e, o + (m.index + m[0].length) * e, -14.55 + (4 - i) * e * 1.3, -14.55 + (5 - i) * e * 1.3, KIND.plain, DARK, 0.42); }); o += ((g?.[0].length ?? 2) + 1) * e; } }
  const L = [[-8.9, 1], [6.9, 1.8], [5.4, -10], [-8.9, -8.7]]; [1, 2].forEach((i) => { const F = plane(L[i], L[i + 1]); wall(F, 0, F.l, LOW, -7.2, -18.2, 2, 'engviMetal', TAN); }); roof(L, -8.1, -7.2, 0.9);

  // ---- on the south roof: screened machinery, brick stair house, skylight, exhaust stacks
  box(-10, 23, 8.3, 18.8, ROOF, 9.6, PANEL, { top: STEEL }); for (const [u0, u1, v0, v1] of [[-8, 1, 10, 17], [3, 9, 10, 13], [3, 9, 14.2, 17.2], [12, 21, 10.5, 16.5]]) box(u0, u1, v0, v1, 9.6, 10.7, WHITE);
  box(-9.8, -0.5, 1.9, 7.4, ROOF, 11.6, BRICK, { kind: KIND.brick, top: FLAT }); box(-15.8, -12.2, 22.8, 28.2, ROOF, 7.5, C('#6FA3A0'), { kind: KIND.glass }); for (const u of [14, 16, 18]) b.cylinder('concrete', u, 7.2, 0.45, ROOF, 13.4, { sides: 8 });
}
