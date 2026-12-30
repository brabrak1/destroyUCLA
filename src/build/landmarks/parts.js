// Small drawing tools shared by the Young Research Library, Broad Art Center and School of Law models. Local metres: u east, v south, y absolute.
import * as THREE from 'three';
import { KIND } from '../mesh.js';
import { STYLE_NAMES } from '../styles.js';
import { builderFor } from '../buildings.js';

export const C = (h) => new THREE.Color(h);
export const styleKind = (s) => { const i = STYLE_NAMES.indexOf(s); if (i < 0) throw new Error(`no style ${s}`); return KIND.facade + i; };
const GLYPHS = {
  A: [' ## ', '#  #', '####', '#  #', '#  #'], B: ['### ', '#  #', '### ', '#  #', '### '], C: ['####', '#   ', '#   ', '#   ', '####'], D: ['### ', '#  #', '#  #', '#  #', '### '], E: ['###', '#  ', '## ', '#  ', '###'], F: ['###', '#  ', '## ', '#  ', '#  '],
  G: ['####', '#   ', '# ##', '#  #', '####'], H: ['#  #', '#  #', '####', '#  #', '#  #'], I: ['#', '#', '#', '#', '#'], L: ['#  ', '#  ', '#  ', '#  ', '###'], N: ['#  #', '## #', '# ##', '#  #', '#  #'], O: ['####', '#  #', '#  #', '#  #', '####'], R: ['### ', '#  #', '### ', '# # ', '#  #'],
  S: ['####', '#   ', '####', '   #', '####'], T: ['###', ' # ', ' # ', ' # ', ' # '], U: ['#  #', '#  #', '#  #', '#  #', '####'], W: ['#   #', '#   #', '# # #', '## ##', '#   #'], Y: ['# #', '# #', ' # ', ' # ', ' # '],
};

export function parts(mesh, d) {
  const b = builderFor(mesh, d), dir = (n) => [n[0] * b.cos + n[2] * b.sin, n[1], -n[0] * b.sin + n[2] * b.cos];
  const quad = (ps, n, kind, color, uv, size) => mesh.quad(...ps.map((p, i) => b.corner([...p, ...(uv ? uv[i] : [p[0] + p[2], p[1]])])), dir(n), kind, color, size);
  const flat = (pts, y, color, kind = KIND.stone, up = 1, hole = []) => { const all = [...pts, ...hole], v2 = (l) => l.map((p) => new THREE.Vector2(...p)); for (const f of THREE.ShapeUtils.triangulateShape(v2(pts), hole.length ? [v2(hole)] : [])) mesh.triangle(...f.map((i) => b.corner([all[i][0], y, all[i][1], ...all[i]])), 0, up, 0, kind, color); };
  // The wall from p to q, left to right as seen from outside. at(s, y, t): s along it, t out of it
  const plane = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = [-e[1], 0, e[0]]; return { l, n, e, at: (s, y, t = 0) => [p[0] + e[0] * s + n[0] * t, y, p[1] + e[1] * s + n[2] * t] }; };
  const piece = (F, s0, s1, y0, y1, kind, color, t = 0) => { // a facade style is laid out afresh on every piece
    if (s1 - s0 < 0.01 || y1 - y0 < 0.01) return; const whole = kind >= KIND.facade, [a, z, lo, hi] = whole ? [0, s1 - s0, 0, y1 - y0] : [s0, s1, y0, y1];
    quad([F.at(s0, y0, t), F.at(s1, y0, t), F.at(s1, y1, t), F.at(s0, y1, t)], F.n, kind, color, [[a, lo], [z, lo], [z, hi], [a, hi]], whole ? [s1 - s0, y1 - y0] : undefined);
  };
  // A wall with panels let into it in the same plane: [s0, s1, y0, y1, kind, color], none overlapping; kind null leaves an opening
  const wall = (p, q, y0, y1, kind, color, panels = []) => {
    const F = plane(p, q), cuts = (a, z, i) => [...new Set([a, z, ...panels.flatMap((r) => [r[i], r[i + 1]])])].filter((x) => x >= a && x <= z).sort((m, n) => m - n);
    if (!panels.length) { piece(F, 0, F.l, y0, y1, kind, color); return F; }
    for (const r of panels) if (r[4] !== null) piece(F, ...r);
    const ys = cuts(y0, y1, 2), free = (s, y) => !panels.some((r) => s > r[0] && s < r[1] && y > r[2] && y < r[3]), ss = cuts(0, F.l, 0);
    for (let j = 1; j < ys.length; j++) for (let i = 1, from = null; i <= ss.length; i++) { const open = i < ss.length && free((ss[i] + ss[i - 1]) / 2, (ys[j] + ys[j - 1]) / 2); if (open && from === null) from = ss[i - 1]; if (!open && from !== null) { piece(F, from, ss[i - 1], ys[j - 1], ys[j], kind, color); from = null; } }
    return F;
  };
  const rect = (u0, u1, v0, v1) => [[u0, v0], [u0, v1], [u1, v1], [u1, v0]]; // corners as the walls run
  const prism = (pts, y0, y1, color, { kind = KIND.stone, top = color, topKind = KIND.stone, bottom = null, skip = [] } = {}) => { pts.forEach((p, i) => { if (!skip.includes(i)) wall(p, pts[(i + 1) % pts.length], y0, y1, kind, color); }); if (top) flat(pts, y1, top, topKind); if (bottom) flat(pts, y0, bottom, KIND.stone, -1); };
  const box = (u0, u1, v0, v1, y0, y1, color, o) => prism(rect(u0, u1, v0, v1), y0, y1, color, o); // sides in order: west, south, east, north
  const fin = (F, s, w0, w1, y0, y1, depth, color) => { // an upright standing out of a wall, w0 wide at its foot and w1 at its face
    const p = [[s - w0 / 2, 0], [s - w1 / 2, depth], [s + w1 / 2, depth], [s + w0 / 2, 0]], out = [[-1, 0.2], [0, 1], [1, 0.2]];
    for (let i = 0; i < 3; i++) { const [m, n] = [p[i], p[i + 1]], o = out[i]; quad([F.at(m[0], y0, m[1]), F.at(n[0], y0, n[1]), F.at(n[0], y1, n[1]), F.at(m[0], y1, m[1])], [F.e[0] * o[0] + F.n[0] * o[1], 0, F.e[1] * o[0] + F.n[2] * o[1]], KIND.stone, color); }
  };
  const rail = (F, s0, s1, y0, y1, depth, color, kind = KIND.stone, from = 0) => { // a level strip standing out of a wall
    piece(F, s0, s1, y0, y1, kind, color, depth); for (const [y, up] of [[y1, 1], [y0, -1]]) quad([F.at(s0, y, from), F.at(s1, y, from), F.at(s1, y, depth), F.at(s0, y, depth)], [0, up, 0], kind, color);
    for (const [s, k] of [[s0, -1], [s1, 1]]) quad([F.at(s, y0, from), F.at(s, y0, depth), F.at(s, y1, depth), F.at(s, y1, from)], [F.e[0] * k, 0, F.e[1] * k], kind, color);
  };
  const width = (text, e) => e * [...text].reduce((w, c) => w + (GLYPHS[c]?.[0].length ?? 2) + 1, -1);
  const words = (F, text, s, y, e, color, t = 0.01) => { for (const c of text) { const g = GLYPHS[c]; g?.forEach((row, r) => { for (const m of row.matchAll(/#+/g)) piece(F, s + m.index * e, s + (m.index + m[0].length) * e, y + (4 - r) * e, y + (5 - r) * e, KIND.plain, color, t); }); s += ((g?.[0].length ?? 2) + 1) * e; } };
  return { b, quad, flat, plane, piece, wall, rect, prism, box, fin, rail, words, width };
}

// For interiors: a wall with a doorway in every stretch
export const doored = (walls, u0, v0, u1, v1, y0, y1, every = 8) => {
  const l = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.round(l / every)), at = (t) => [u0 + ((u1 - u0) * t) / l, v0 + ((v1 - v0) * t) / l];
  for (let i = 0; i < n; i++) { const a = (l * i) / n, e = (l * (i + 1)) / n, m = (a + e) / 2; walls.push([...at(a), ...at(m - 0.8), y0, y1], [...at(m + 0.8), ...at(e), y0, y1]); }
};
