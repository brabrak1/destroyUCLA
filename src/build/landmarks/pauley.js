// Edwin W. Pauley Pavilion as rebuilt in 2012. Notes and sources: research/way-422876622.md
// Local metres: u east, v south, y absolute. The arena box with its white zigzag truss and low hipped roof stands in a
// lower ring: leaning metal panels on the north, a glass hall with fins and a flaring canopy on the east, panels on the south.
// The cell grid starts at u -63.57, v -55.42, y -19.26: wall faces are placed well inside its 1 m rows.
import * as THREE from 'three';
import { KIND } from '../mesh.js';
import { STYLE_NAMES } from '../styles.js';
import { builderFor } from '../buildings.js';

const C = (h) => new THREE.Color(h), GLASSY = KIND.facade + STYLE_NAMES.indexOf('glassy');
const PANEL = C('#C6C6C0'), SEAM = C('#9A9B97'), WHITE = C('#E9EAE6'), LOW = C('#D3D7D5'), FRAME = C('#C3C7C8'), DARK = C('#4C4A48'), LETTER = C('#C4A77F'), ROOF = C('#D9DACB'), TEAL = C('#7FA9A6'), CONCRETE = C('#C9C1B1'), MARK = C('#6F7679');
const LOWY = -19.24, G = -18.4, RING = -8.4, TOP = -8.1; // underside, ground, ring roof, wall tops
const lean = (y) => -53.2 + (y - G) * 0.38; // the north wall's face
// A wall's own coordinates: s to the right as seen from outside, y up, t out of the wall -> [u, y, v]
const NORTH = { at: (s, y, t) => [-s, y, lean(y) - t], n: [0, 0.38, -1] };
const FRONT = { at: (s, y, t) => [-s, y, -53 - t], n: [0, 0, -1] }; // the entrance's upright glass
const LETTERS = { at: (s, y, t) => [-s, y, -54.6 - t], n: [0, 0, -1] };
const SOUTH = { at: (s, y, t) => [s, y, 51.95 + t], n: [0, 0, 1] };
const EAST = { at: (s, y, t) => [59.85 + t, y, -s], n: [1, 0, 0] };
const WEST = { at: (s, y, t) => [-62.9 - t, y, s], n: [-1, 0, 0] };
const EIN = -12, EOUT = 16.9; // the north entrance, in the north wall's s
const COURT = [-2, 4];

const FONT = { // strokes on a unit square
  A: [[0, 0, 0.5, 1], [1, 0, 0.5, 1], [0.2, 0.35, 0.8, 0.35]], C: [[0, 0, 0, 1], [0, 1, 1, 1], [0, 0, 1, 0]], D: [[0, 0, 0, 1], [0, 1, 0.7, 1], [0, 0, 0.7, 0], [0.7, 1, 1, 0.75], [1, 0.75, 1, 0.25], [1, 0.25, 0.7, 0]],
  E: [[0, 0, 0, 1], [0, 1, 0.9, 1], [0, 0.5, 0.75, 0.5], [0, 0, 0.9, 0]], I: [[0.5, 0, 0.5, 1]], L: [[0, 0, 0, 1], [0, 0, 0.9, 0]], N: [[0, 0, 0, 1], [0, 1, 1, 0], [1, 0, 1, 1]],
  O: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 1, 1], [0, 0, 1, 0]], P: [[0, 0, 0, 1], [0, 1, 1, 1], [1, 1, 1, 0.45], [1, 0.45, 0, 0.45]], U: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0, 1, 0]],
  V: [[0, 1, 0.5, 0], [1, 1, 0.5, 0]], W: [[0, 1, 0.25, 0], [0.25, 0, 0.5, 0.8], [0.5, 0.8, 0.75, 0], [0.75, 0, 1, 1]], Y: [[0, 1, 0.5, 0.5], [1, 1, 0.5, 0.5], [0.5, 0, 0.5, 0.5]],
};

export function buildPauley(mesh, d) {
  const b = builderFor(mesh, d), dir = (n) => [n[0] * b.cos + n[2] * b.sin, n[1], -n[0] * b.sin + n[2] * b.cos];
  const quad = (ps, n, kind, color, uv = null, size = null) => { const q = ps.map((p, i) => b.corner([...p, ...(uv ? uv[i] : [p[0] + p[2], p[1]])])); mesh.quad(...q, dir(n), kind, color, size); };
  const flat = (pts, y, color, kind = KIND.plain, up = 1) => { for (const f of THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(...p)), [])) mesh.triangle(...f.map((i) => b.corner([pts[i][0], y, pts[i][1], ...pts[i]])), 0, up, 0, kind, color); };
  const rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  // glass with its own thin frames; the extra metre on each side keeps the painted edge bands off it
  const glass = (F, s0, s1, y0, y1, t = 0, color = FRAME) => quad([F.at(s0, y0, t), F.at(s1, y0, t), F.at(s1, y1, t), F.at(s0, y1, t)], F.n, GLASSY, color, [[0, 1], [s1 - s0, 1], [s1 - s0, 1 + y1 - y0], [0, 1 + y1 - y0]], [s1 - s0, y1 - y0 + 2]);
  // A slab standing out from the wall; y may be given per end for slanted lower edges. Its edges are splayed (wider than deep):
  // a square edge would cut the block it stands in to a sliver and let rockets through the wall.
  const slab = (F, s0, s1, ya, y1, t0, t1, color, kind = KIND.plain, splay = 1.15) => {
    const [a, e] = Array.isArray(ya) ? ya : [ya, ya], w = (t1 - t0) * splay, one = F.at(1, 0, 0).map((x, i) => x - F.at(0, 0, 0)[i]), add = (k, l) => one.map((x, i) => x * k + F.n[i] * l);
    const f = [[s0, a], [s1, e], [s1, y1], [s0, y1]].map((p) => F.at(...p, t1)), g = [[s0 - w, Math.max(LOWY, a - w)], [s1 + w, Math.max(LOWY, e - w)], [s1 + w, y1], [s0 - w, y1]].map((p) => F.at(...p, t0));
    quad(f, F.n, kind, color); quad([g[0], f[0], f[3], g[3]], add(-1, 0.1), kind, color); quad([g[1], f[1], f[2], g[2]], add(1, 0.1), kind, color);
    quad([g[3], g[2], f[2], f[3]], [0, 1, 0], kind, color); quad([g[0], g[1], f[1], f[0]], [0, -1, 0].map((x, i) => x + F.n[i] * 0.1), kind, color);
  };
  const bar = (F, s0, s1, y0, y1, t, color) => quad([F.at(s0, y0, t), F.at(s1, y0, t), F.at(s1, y1, t), F.at(s0, y1, t)], F.n, KIND.plain, color);
  const panel = (F, s0, s1, ya, y1, t, back = 0) => { // metal cladding with its joints
    slab(F, s0, s1, ya, y1, back, t, PANEL, KIND.stone); const low = Array.isArray(ya) ? Math.max(...ya) : ya, n = Math.max(1, Math.round((s1 - s0) / 3.6));
    for (let i = 1; i < n; i++) { const s = s0 + ((s1 - s0) * i) / n; bar(F, s - 0.04, s + 0.04, low, y1, t + 0.02, SEAM); }
    for (let y = low + 1.9; y < y1 - 0.8; y += 1.9) bar(F, s0, s1, y - 0.03, y + 0.03, t + 0.02, SEAM);
  };
  const doors = (F, s0, s1, t = 0) => { // a row of glass doors in pale frames
    const n = Math.round((s1 - s0) / 1.25); for (let i = 0; i <= n; i++) { const s = s0 + ((s1 - s0) * i) / n, w = i % 2 ? 0.05 : 0.11; bar(F, s - w, s + w, G, -15.6, t + 0.03, WHITE); }
    for (const [y, h] of [[G + 0.12, 0.12], [G + 1.1, 0.04], [-15.7, 0.12]]) bar(F, s0, s1, y - h, y + h, t + 0.04, WHITE);
  };
  const stroke = (at, x0, y0, x1, y1, w, n, color, deep, splay = 0) => { // one stroke of a letter or strut; at(x, y, t)
    const l = Math.hypot(x1 - x0, y1 - y0), ex = ((x1 - x0) / l) * w * 0.5, ey = ((y1 - y0) / l) * w * 0.5, a = [x0 - ex + ey, y0 - ey - ex], e = [x0 - ex - ey, y0 - ey + ex], c = [x1 + ex - ey, y1 + ey + ex], g = [x1 + ex + ey, y1 + ey - ex];
    quad([a, g, c, e].map((p) => at(...p, deep)), n, KIND.plain, color);
    for (const [p, q] of [[a, g], [e, c], [a, e], [g, c]]) { const out = (z) => { const mx = z[0] - (x0 + x1) / 2, my = z[1] - (y0 + y1) / 2, k = deep * splay, al = Math.sign((mx * (x1 - x0) + my * (y1 - y0)) / l), ac = Math.sign((-mx * (y1 - y0) + my * (x1 - x0)) / l); return [z[0] + k * (al * (x1 - x0) - ac * (y1 - y0)) / l, z[1] + k * (al * (y1 - y0) + ac * (x1 - x0)) / l]; }, m = [(p[0] + q[0]) / 2 - (x0 + x1) / 2, (p[1] + q[1]) / 2 - (y0 + y1) / 2], o = at(0, 0, 0), r = at(m[0], m[1], 0); quad([at(...out(p), 0), at(...out(q), 0), at(...q, deep), at(...p, deep)], r.map((x, i) => x - o[i] + n[i] * 0.05), KIND.plain, color); }
  };
  const write = (text, F, mid, y, h, t, deep, color, splay = 0) => { const w = h * 0.52, step = h * 0.74, from = mid - ((text.length - 1) * step + w) / 2; [...text].forEach((ch, i) => { for (const [x0, y0, x1, y1] of FONT[ch] ?? []) stroke((s, yy, o) => F.at(s, yy, t + o), from + i * step + x0 * w, y + y0 * h, from + i * step + x1 * w, y + y1 * h, h * 0.13, F.n, color, deep, splay); }); };

  // North: a glass skin, leaning, with metal panels standing in front of it
  const nl = -60.2, nr = 55.8;
  for (const [a, e] of [[nl, EIN], [EOUT, nr]]) glass(NORTH, a, e, LOWY, TOP, -0.35);
  glass(NORTH, EIN, EOUT, -14.6, TOP, -0.35);
  for (const [a, e, k] of [[nl, -46, 0], [-38, -26.7, 1], [-23, EIN, 0], [EOUT, 28.9, 1], [32.6, 44.1, 0], [49, nr, 1]]) {
    slab(NORTH, a, e, LOWY, -14.8, -0.35, -0.12, LOW); panel(NORTH, a, e, k ? [-15.4, -16.6] : [-16.6, -15.4], TOP, 0, -0.35);
  }
  for (const s of [nl, nr]) quad([[-s, LOWY, lean(LOWY)], [-s, LOWY, -49.3], [-s, TOP, -49.3], [-s, TOP, lean(TOP)]], [s < 0 ? 1 : -1, 0, 0], KIND.stone, PANEL); // the leaning wall's two ends
  for (let i = 1; i < 14; i++) { const s = EIN + ((EOUT - EIN) * i) / 14; slab(NORTH, s - 0.07, s + 0.07, -14.4, TOP, -0.35, -0.2, WHITE); }
  // its middle entrance: doors under a deep canopy that carries the name
  glass(FRONT, EIN, EOUT, LOWY, -14.7); doors(FRONT, EIN + 0.3, EIN + 11); doors(FRONT, EOUT - 11, EOUT - 0.3);
  for (const k of [-1, 1]) { const m = (EIN + EOUT) / 2; stroke((s, y, t) => FRONT.at(s, y, t), m + k * 0.4, G + 0.3, m + k * 2.3, -15.2, 0.75, FRONT.n, WHITE, 0.06, 1.2); quad([[-(k < 0 ? EIN : EOUT), LOWY, -53], [-(k < 0 ? EIN : EOUT), LOWY, -51], [-(k < 0 ? EIN : EOUT), -14.7, -51], [-(k < 0 ? EIN : EOUT), -14.7, -53]], [-k, 0, 0], KIND.plain, FRAME); }
  slab(FRONT, EIN - 1.2, EOUT + 1.2, -14.95, -14.4, -1.6, 2.4, DARK, KIND.plain, 0);
  write('EDWIN W PAULEY PAVILION', LETTERS, (EIN + EOUT) / 2, -14.3, 1.5, 0, 0.28, LETTER);

  // South: glass behind wide panels, open glass at the corner
  glass(SOUTH, -55.5, 60, LOWY, TOP);
  for (const [a, e] of [[-55.5, -43.5], [-35, -24.5], [-16.5, 5.5], [15, 25.5], [34.5, 45.5]]) panel(SOUTH, a, e, -15.1, TOP, 0.42);
  slab(SOUTH, -55.5, 59.85, -15.3, -15.02, 0, 0.45, WHITE); doors(SOUTH, 47, 57);
  // East: the long glass hall, white fins in front, and the corner entrance
  glass(EAST, -52, 49.6, LOWY, TOP); slab(EAST, -51.95, 49.6, -15.3, -15.02, 0, 0.45, WHITE);
  for (let s = -37.5; s < 49; s += 1.6) for (const [a, e, k] of [[0, 0.42, -1], [0.42, 0.84, 1]]) quad([EAST.at(s + a, -15.05, k < 0 ? 0 : 0.36), EAST.at(s + e, -15.05, k < 0 ? 0.36 : 0), EAST.at(s + e, TOP, k < 0 ? 0.36 : 0), EAST.at(s + a, TOP, k < 0 ? 0 : 0.36)], [1, 0, -k], KIND.plain, WHITE);
  doors(EAST, -50, -40); doors(EAST, 18, 28); write('PAULEY PAVILION', EAST, -45, -14.85, 0.75, 0, 0.12, LETTER, 1.2);
  bar(EAST, -51.95, -51.5, LOWY, TOP, 0.05, WHITE); bar(SOUTH, 59.4, 59.9, LOWY, TOP, 0.05, WHITE);
  // West and its set-back corners: plain service side
  const plain = (u0, v0, u1, v1, n) => quad([[u0, LOWY, v0], [u1, LOWY, v1], [u1, TOP, v1], [u0, TOP, v0]], n, KIND.stone, CONCRETE);
  plain(-62.9, -42.1, -62.9, 49.4, [-1, 0, 0]); plain(-62.9, -42.1, -55.8, -42.1, [0, 0, -1]); plain(-62.9, 49.4, -55.5, 49.4, [0, 0, 1]); plain(-55.8, -49.4, -55.8, -42.1, [-1, 0, 0]); plain(-55.5, 49.4, -55.5, 52.37, [-1, 0, 0]);
  slab(WEST, -42.1, 49.4, -8.95, -8.3, 0, 0.65, WHITE); for (let s = -36; s < 48; s += 10.3) slab(WEST, s - 0.35, s + 0.35, LOWY, -8.95, 0, 0.4, PANEL);
  for (const s of [-20.5, 0, 26]) bar(WEST, s - 1.8, s + 1.8, G, -14.8, 0.03, MARK); // service doors

  // Ring roof, its glazed strips, and the canopy that widens toward the south-east corner
  for (const q of [[-55.8, 60, -49.45, -39.9], [-55.5, 60, 47.5, 52], [56, 60, -39.9, 47.5], [-62.9, -57.5, -39.9, 47.5], [-62.9, -55.8, -42.1, -39.9], [-62.9, -55.5, 47.5, 49.4]]) flat(rect(...q), RING, WHITE); // open in the middle: the hall reaches the roof
  flat(rect(-18, 11, -48.9, -41.5), RING + 0.04, TEAL); flat(rect(57, 58.4, -40, 48), RING + 0.04, TEAL); flat(rect(-50, 56, 48.6, 50), RING + 0.04, TEAL);
  const eave = [[-55.4, 53], [36.6, 53.2], [59.9, 54.7], [64.8, 55.4], [61.95, 18.3], [61, -50.4], [58.6, -50.4], [58.6, 50.3], [-55.4, 50.3]];
  flat(eave, -7.45, WHITE); flat(eave, TOP, WHITE, KIND.plain, -1); eave.forEach((p, i) => { const q = eave[(i + 1) % eave.length], n = [q[1] - p[1], 0, p[0] - q[0]]; quad([[p[0], TOP, p[1]], [q[0], TOP, q[1]], [q[0], -7.45, q[1]], [p[0], -7.45, p[1]]], n.map((x) => -x), KIND.plain, WHITE); });

  // The old arena above it: dark glass leaning in behind white zigzag trusses
  const B = [-58.2, 56.6, -40.6, 48.2], T = [-56.6, 53.4, -37.2, 45.2], y0 = RING, y1 = -2.8, mix = (a, e, f) => a + (e - a) * f;
  for (const [axis, i, sign, bays] of [['v', 2, -1, 11], ['v', 3, 1, 11], ['u', 0, -1, 8], ['u', 1, 1, 8]]) {
    const [lo, hi] = axis === 'v' ? [0, 1] : [2, 3], n = axis === 'v' ? [0, 0.5, sign] : [sign, 0.5, 0];
    const at = (f, y, t) => { const h = (y - y0) / (y1 - y0), s = mix(mix(B[lo], T[lo], h), mix(B[hi], T[hi], h), f), o = mix(B[i], T[i], h) + sign * t; return axis === 'v' ? [s, y + t * 0.4, o] : [o, y + t * 0.4, s]; };
    const L = B[hi] - B[lo], own = (x, y, t) => at(x / L, y, t); // x in metres along the foot
    quad([own(0, y0, 0), own(L, y0, 0), own(L, y1, 0), own(0, y1, 0)], n, GLASSY, C('#8E979C'), [[0, 1], [L, 1], [L, 7.5], [0, 7.5]], [L, 8.5]);
    for (let k = 0; k < bays; k++) { const a = (L * k) / bays, e = (L * (k + 1)) / bays, m = (a + e) / 2; stroke(own, a + 0.3, y0 + 0.4, m, y1 - 0.3, 0.45, n, WHITE, 0.3, 1.15); stroke(own, m, y1 - 0.3, e - 0.3, y0 + 0.4, 0.45, n, WHITE, 0.3, 1.15); }
  }
  // Main roof: a white edge and four shallow slopes up to a short ridge (measured)
  const R = [-57.4, 54.2, -38, 46], e0 = -2.92, e1 = -2.35, top = 1.15, cv = 4, ru = [-16.5, 13.5];
  for (const q of [rect(R[0], R[1], R[2], -35.5), rect(R[0], R[1], 43.5, R[3]), rect(R[0], -55, -35.5, 43.5), rect(51.7, R[1], -35.5, 43.5)]) flat(q, e0, WHITE, KIND.plain, -1); // eaves
  for (const [p, q, n] of [[[R[0], R[2]], [R[1], R[2]], [0, 0, -1]], [[R[0], R[3]], [R[1], R[3]], [0, 0, 1]], [[R[0], R[2]], [R[0], R[3]], [-1, 0, 0]], [[R[1], R[2]], [R[1], R[3]], [1, 0, 0]]]) quad([[p[0], e0, p[1]], [q[0], e0, q[1]], [q[0], e1, q[1]], [p[0], e1, p[1]]], n, KIND.plain, WHITE);
  for (const v of [R[2], R[3]]) quad([[R[0], e1, v], [R[1], e1, v], [ru[1], top, cv], [ru[0], top, cv]], [0, 1, 0], KIND.gravel, ROOF);
  R.slice(0, 2).forEach((u, i) => mesh.triangle(b.corner([u, e1, R[2]]), b.corner([u, e1, R[3]]), b.corner([ru[i], top, cv]), 0, 1, 0, KIND.gravel, ROOF));
  const onRoof = { at: (s, y, t) => [s, e1 + ((R[3] - (26 - y)) / (R[3] - cv)) * (top - e1) + 0.03 + t, 26 - y], n: [0, 1, 0] }; // plain letters instead of the script mark
  const ink = (x0, z0, x1, z1) => stroke((s, y) => onRoof.at(s, y, 0), x0, z0, x1, z1, 0.9, [0, 1, 0], MARK, 0);
  [...'UCLA'].forEach((ch, i) => { for (const [x0, z0, x1, z1] of FONT[ch]) ink(-12 + i * 4.4 + x0 * 3, 3 + z0 * 5.5, -12 + i * 4.4 + x1 * 3, 3 + z1 * 5.5); }); ink(-12, 0.5, 4, 0.5);

  // The court, seen through any hole
  const [cu, cv2] = COURT, floor = -18.2, court = (u0, u1, v0, v1, k, color) => flat(rect(cu + u0, cu + u1, cv2 + v0, cv2 + v1), floor + k * 0.02, color);
  court(-18.5, 18.5, -11.5, 11.5, 0, C('#2F6DA8')); court(-14.4, 14.4, -7.6, 7.6, 1, C('#D2A66E'));
  for (const k of [-1, 1]) { court(Math.min(k * 14.4, k * 8.6), Math.max(k * 14.4, k * 8.6), -2.45, 2.45, 2, C('#2F6DA8')); court(-14.4, 14.4, k * 7.55 - 0.06, k * 7.55 + 0.06, 2, WHITE); court(k * 14.3 - 0.06, k * 14.3 + 0.06, -7.6, 7.6, 3, WHITE); }
  court(-0.06, 0.06, -7.6, 7.6, 2, WHITE); court(-1.8, 1.8, -1.8, 1.8, 3, C('#E8C24A'));
}

// One tall hall: blue seating rising round the court, with a walkway under and behind it
buildPauley.interior = () => {
  const lin = (h) => new THREE.Color(h).toArray(), [cu, cv] = COURT, floors = [], halls = [], walls = [], columns = [], far = 90;
  for (let j = -1; j < 10; j++) { // each step is one row of blocks: a ring cut out of a whole floor; the lowest one stands on the ground
    const y = -17.3 + j, lo = y - 0.95, hi = y - 0.05, i = Math.max(0, j), a = 19 + i * 2.6, b = 12 + i * 2.6, A = a + 5, B = b + 5; floors.push(y);
    halls.push([cu - a, cv - b, cu + a, cv + b, lo, hi], [-far, -far, far, cv - B, lo, hi], [-far, cv + B, far, far, lo, hi], [-far, -far, cu - A, far, lo, hi], [cu + A, -far, far, far, lo, hi]);
  }
  for (let u = -44; u <= 40; u += 12) for (const v of [-31, 39]) columns.push([u, v, -19, -3.3]); // the arena's own frame
  for (const u of [-46, 42]) for (let v = -20; v <= 32; v += 13) columns.push([u, v, -19, -3.3]);
  for (let u = -50; u <= 50; u += 10) walls.push([u, -36.5, u, 44.5, -3.2, 2]); // roof trusses
  // a second layer behind the closed panels
  for (const [a, e] of [[-55, -43.5], [-35, -24.5], [-16.5, 5.5], [15, 25.5], [34.5, 45.5]]) walls.push([a, 51, e, 51, -19, -8.5]);
  walls.push([-62, -41, -62, 49, -19, -8.5]);
  for (const [a, e] of [[46, 59], [26.7, 38], [12, 23], [-28.9, -16.9], [-44.1, -32.6], [-55, -49]]) for (let y = -19; y < -9; y++) walls.push([a, lean(y + 0.5) + 1.3, e, lean(y + 0.5) + 1.3, y - 0.2, y + 1.7]);
  return { view: 90, floors, halls, walls, columns, floorColor: lin('#3E6FA6'), wallColor: lin('#D6D1C6') };
};
