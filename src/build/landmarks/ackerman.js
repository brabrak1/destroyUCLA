// Ackerman Union, from the 2023 lidar and photos (research/way-422876518.md): the white 1961 block with its honeycomb grille, and
// in front of it the 1996 terraces of concrete with red sandstone bands, an eight-sided entrance turret and curved timber beams.
// Below it, the closed bridge to Kerckhoff Hall, which people walk under.
import * as THREE from 'three';
import { KIND } from '../mesh.js';
import { circle, rectangle, spread } from '../kit.js';
import { wall, stripes } from '../kit-walls.js';
import { builderFor } from '../buildings.js';

// The 1 m cells: lines at u k + 0.71, v k - 0.02, y k + 0.7. They are set by the lowest wall foot (LOW), the outermost west tread
// (u -40.27) and the north plinth (v -57): keep those three. Walls stand where their recesses stay inside one row of cells.
const LOW = -19.28, DECK = -7.93, RIM = -7, LAND = -15.35, ROOF = 5.95;
const W0 = -36.6, N0 = -34.6, S0 = 23.5; // the west wing's outer walls
const BW = -13.1, BE = 33.55, BN = -28.7, BS = 40.55, NE = 31.5, NV = -15.4; // the white block, with its north-east notch
const COLORS = {
  conc: ['stone', '#B9AB92'], dark: ['stone', '#6F675A'], band: ['plain', '#A4604E'], cope: ['plain', '#A79C88'], deck: ['stone', '#BCA88D'], wood: ['plain', '#A3643D'], cloth: ['plain', '#D3BE98'],
  white: ['plain', '#E4E0D5'], panel: ['stone', '#CBC7BC'], shade: ['plain', '#8D8A80'], pane: ['plain', '#39434B'], teal: ['plain', '#4B6E74'], rail: ['plain', '#D9DAD4'], mauve: ['plain', '#A9A2A2'], soffit: ['plain', '#57504F'],
  roofing: ['gravel', '#E0E0DA'], grey: ['gravel', '#9A9C98'], pent: ['plain', '#D9C8B8'], solar: ['plain', '#3C4C5E'], blue: ['plain', '#2D74B5'], gold: ['plain', '#EFC02F'], ink: ['plain', '#F4F3EE'], letter: ['plain', '#4A4238'],
};
const BANDS = [-16.2, -15.05, -13.8, -12.75, -10.4, -8.1, -5.75, -3.8];

const side = (from, to, s = (x) => x) => { // s runs left to right as seen from outside, t out of the wall
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]), dx = (to[0] - from[0]) / len, dz = (to[1] - from[1]) / len;
  return { from, to, len, s, out: [-dz, 0, dx], along: [dx, 0, dz], p: (a, y, t = 0) => [from[0] + dx * a - dz * t, y, from[1] + dz * a + dx * t, a, y] };
};
const N = (v, a, b) => side([b, v], [a, v], (u) => b - u), S = (v, a, b) => side([a, v], [b, v], (u) => u - a);
const E = (u, a, b) => side([u, b], [u, a], (v) => b - v), W = (u, a, b) => side([u, a], [u, b], (v) => v - a);

// The turret looks north-west over Bruin Plaza. x: right as seen from the plaza, d: metres in from its front
const turret = (x, d) => [-23.7 + (d - x) * Math.SQRT1_2, -42.3 + (d + x) * Math.SQRT1_2];
const RING = [[-2.6, 0], [2.6, 0], [6.2, 2.2], [7, 7], [6.2, 11.6], [2.6, 13.8], [-2.6, 13.8], [-6.2, 11.6], [-7, 7], [-6.2, 2.2]];
// The corner steps: three treads fill a row of cells (0.49 m)
const RUN = 1 / 3, RISE = 0.164, treadTop = (i) => LAND - RISE * (10 - i), OUTW = W0 - 11 * RUN, OUTN = -38, ENDV = -24.6, ENDU = -26.6;

const STROKES = { U: [[0, 1, 0, 0], [0, 0, 1, 0], [1, 0, 1, 1]], C: [[1, 1, 0, 1], [0, 1, 0, 0], [0, 0, 1, 0]], L: [[0, 1, 0, 0], [0, 0, 1, 0]], A: [[0, 0, 0.5, 1], [0.5, 1, 1, 0], [0.22, 0.4, 0.78, 0.4]], K: [[0, 0, 0, 1], [0, 0.4, 1, 1], [0.3, 0.6, 1, 0]],
  E: [[0, 0, 0, 1], [0, 1, 1, 1], [0, 0.5, 0.8, 0.5], [0, 0, 1, 0]], R: [[0, 0, 0, 1], [0, 1, 1, 1], [1, 1, 1, 0.5], [0, 0.5, 1, 0.5], [0.4, 0.5, 1, 0]], M: [[0, 0, 0, 1], [0, 1, 0.5, 0.35], [0.5, 0.35, 1, 1], [1, 1, 1, 0]], N: [[0, 0, 0, 1], [0, 1, 1, 0], [1, 0, 1, 1]], I: [[0.5, 0, 0.5, 1]], O: [[0, 0, 0, 1], [0, 1, 1, 1], [1, 1, 1, 0], [1, 0, 0, 0]] };

function tools(mesh, d) {
  for (const [name, [kind, hex]] of Object.entries(COLORS)) { const c = new THREE.Color(hex); mesh.layers[name] = { triangle: (...a) => mesh.triangle(...a.slice(0, 6), KIND[kind], c) }; }
  const b = builderFor(mesh, d);
  const quad = (f, l, s0, s1, y0, y1, t) => b.quad(l, f.p(s0, y0, t), f.p(s1, y0, t), f.p(s1, y1, t), f.p(s0, y1, t), f.out);
  const back = (f, l, s0, s1, y0, y1, t) => b.quad(l, f.p(s0, y0, t), f.p(s1, y0, t), f.p(s1, y1, t), f.p(s0, y1, t), f.out.map((v) => -v));
  const level = (f, l, s0, s1, y, t0, t1, up = 1) => b.quad(l, f.p(s0, y, t0), f.p(s1, y, t0), f.p(s1, y, t1), f.p(s0, y, t1), [0, up, 0]);
  const end = (f, l, s, y0, y1, t0, t1, m) => b.quad(l, f.p(s, y0, t0), f.p(s, y0, t1), f.p(s, y1, t1), f.p(s, y1, t0), f.along.map((v) => v * m));
  const box = (f, l, s0, s1, y0, y1, t1, t0 = 0) => { quad(f, l, s0, s1, y0, y1, t1); end(f, l, s0, y0, y1, t0, t1, -1); end(f, l, s1, y0, y1, t0, t1, 1); level(f, l, s0, s1, y0, t0, t1, -1); level(f, l, s0, s1, y1, t0, t1); };
  // text: strokes standing on the wall, x = left end, h = height
  const text = (f, l, word, x, y, h, t, w = 0.62, thick = 0.14) => { for (const c of word) { for (const [x0, y0, x1, y1] of STROKES[c] ?? []) { const a = [x + x0 * h * w, y + y0 * h], e = [x + x1 * h * w, y + y1 * h], q = Math.hypot(e[0] - a[0], e[1] - a[1]), m = (h * thick) / 2, i = ((e[0] - a[0]) / q) * m, j = ((e[1] - a[1]) / q) * m; b.quad(l, f.p(a[0] - i + j, a[1] - j - i, t), f.p(e[0] + i + j, e[1] + j - i, t), f.p(e[0] + i - j, e[1] + j + i, t), f.p(a[0] - i - j, a[1] - j + i, t), f.out); } x += h * (w + 0.3); } };
  return { b, quad, back, level, end, box, text };
}

export function buildAckerman(mesh, d) {
  const { b, quad, back, level, end, box, text } = tools(mesh, d);
  const hole = (at, w, y, h, more = {}) => ({ at, w, y, h, depth: 0.25, reveal: 'conc', fill: 'pane', ...more });
  // a banded concrete wall; openings are placed by their real u or v
  const face = (f, y0, y1, holes = [], layer = 'conc', bands = BANDS) => { const o = holes.map((q) => ({ ...q, at: f.s(q.at) })); wall(b, layer, f.from, f.to, y0, y1, o); stripes(b, 'band', f.from, f.to, bands.filter((y) => y > y0 && y < y1 - 0.4), 0.3, o); };
  const parapet = (f, roof = DECK, top = RIM, layer = 'conc', thick = 0.5) => { back(f, layer, 0, f.len, roof - 0.05, top, -thick); level(f, 'cope', 0, f.len, top, -thick, 0.04); };

  // --- the terraces' outside walls ---
  const doors = (f, s, w, y0, y1, t) => { const n = 4; quad(f, 'teal', s - w / 2, s + w / 2, y1 - 0.75, y1, t); for (let i = 0; i <= n; i++) { const x = s - w / 2 + (w * i) / n; quad(f, 'rail', x - 0.07, x + 0.07, y0, y1, t + 0.02); } for (const y of [y1 - 0.8, y0 + 0.9]) quad(f, 'rail', s - w / 2, s + w / 2, y - 0.06, y + 0.06, t + 0.02); };
  const west = W(W0, N0, -20.5), north = N(N0, W0, -25), wOpen = { w: 3.4, y: LAND, h: 5.65, depth: 1.2, fill: null, reveal: 'conc' };
  face(west, LOW, RIM, [{ ...wOpen, at: -30.2 }]); face(north, LOW, RIM, [{ ...wOpen, at: -31.3, w: 4 }]); parapet(west); parapet(north);
  text(north, 'letter', 'ACKERMAN', north.s(-33.9), -11.65, 0.34, 0.03); text(north, 'letter', 'UNION', north.s(-33.9), -12.2, 0.34, 0.03);
  { // the open corner room behind the steps, walked through from the one opening to the other
    const [a, e, n, s] = [W0 + 1.2, -28.3, N0 + 1.5, -26.6], y = LAND + 0.02, top = LAND + 5.65, q = { fill: null, depth: 0.01, w: 3.4, y: LAND, h: 5.62 };
    wall(b, 'dark', [a, s], [a, n], y - 0.2, top, [{ ...q, at: s + 30.2 }]); wall(b, 'dark', [a, n], [e, n], y - 0.2, top, [{ ...q, w: 4, at: -31.3 - a }]);
    quad(W(e, n, s), 'dark', 0, s - n, y, top, 0); quad(N(s, a, e), 'dark', 0, e - a, y, top, 0);
    b.flat('dark', rectangle(a, e, n, s), top, -1); b.flat('deck', rectangle(W0, e, N0, s), y);
    const f = N(s, a, e); quad(f, 'teal', 1.6, 5, y, y + 2.9, 0.02); for (const x of [1.6, 3.3, 5]) quad(f, 'rail', x - 0.07, x + 0.07, y, y + 2.9, 0.04); // doors in its back wall
  }
  for (let i = 0; i < 11; i++) { // steps round the corner
    const u = OUTW + i * RUN, v = Math.min(N0, OUTN + i * RUN), u1 = u + RUN, v1 = Math.min(N0, v + RUN), y = treadTop(i), y0 = y - RISE - 0.05;
    b.flat('conc', [[u, v], [u, ENDV], [u1, ENDV], [u1, v1], [u1, v]], y); if (v1 > v) b.flat('conc', [[u1, v], [u1, v1], [ENDU, v1], [ENDU, v]], y);
    quad(W(u, v, ENDV), 'cope', 0, ENDV - v, y0, y, 0); if (v < N0) quad(N(v, u, ENDU), 'cope', 0, ENDU - u, y0, y, 0);
  }
  for (const [f, len] of [[S(ENDV + 0.45, OUTW, W0), 1], [S(-27.4, OUTW, W0), 1], [E(-28.05, OUTN, N0), -1]]) { // sloping cheek walls
    const x = (q) => (len > 0 ? q * f.len : f.len - q * f.len), P = [[0, LOW + 1.4], [0, -16.45], [0.93, -14.6], [1, -14.6], [1, LOW + 1.4]].map(([q, y]) => [x(q), y]);
    for (const [t, o] of [[0, f.out], [-0.45, f.out.map((v) => -v)]]) for (const [i, j, k] of [[0, 1, 2], [0, 2, 4], [2, 3, 4]]) b.tri('conc', ...[i, j, k].map((m) => f.p(...P[m], t)), o);
    const out = f.along.map((v) => -v * len); for (const [i, j, o] of [[0, 1, out], [1, 2, [out[0], 2, out[2]]], [2, 3, [0, 1, 0]]]) b.quad('cope', f.p(...P[i], 0), f.p(...P[j], 0), f.p(...P[j], -0.45), f.p(...P[i], -0.45), o);
  }
  { // the concrete frame with four big windows that breaks the west side in two
    const [n, s, u, e, top] = [-20.5, -9.6, -37.15, -28, -3.35], f = W(u, n, s), o = [-17.75, -12.35].flatMap((v) => [hole(v, 4.5, -13, 3.6, { fill: 'teal', bars: { across: 3, up: 2 }, barLayer: 'rail' }), hole(v, 4.5, -8.5, 4.2, { fill: 'teal', bars: { across: 3, up: 3 }, barLayer: 'rail' })]);
    face(f, LOW, top, o, 'conc', BANDS.slice(0, 3)); for (const m of [N, S]) { const v = m === N ? n : s; face(m(v, u, W0 + 0.3), LOW, DECK, [], 'conc', []); face(m(v, u, e), DECK, top, [], 'conc', [-5.75]); }
    face(E(e, n, s), DECK, top, [-17.75, -12.35].map((v) => hole(v, 4, DECK, 3, { fill: 'teal', bars: { across: 3, up: 1 }, barLayer: 'rail' })), 'conc', []); b.flat('roofing', rectangle(u, e, n, s), top);
  }
  { // the long west side: five bays between piers, the middle one with doors, a pair of slim windows over each
    const f = W(W0, -9.6, S0), v = [-4, 0, 4, 8, 12];
    face(f, LOW, RIM, v.flatMap((x) => [hole(x, 3.1, -18.2, 5.5, { fill: 'dark' }), hole(x - 0.7, 0.75, -11.7, 2.4), hole(x + 0.7, 0.75, -11.7, 2.4)])); parapet(f);
    doors(f, f.s(4), 2.8, -17.9, -14.3, -0.22); box(f, 'blue', f.s(4) - 1.3, f.s(4) + 1.3, -13.4, -12.2, 0.12); text(f, 'ink', 'UCLA', f.s(4) - 0.95, -13.1, 0.6, 0.14);
    const s = S(S0, W0, BW); face(s, LOW, RIM, [-32, -27, -22].map((x) => hole(x, 1.8, -12, 1.8))); parapet(s);
  }
  // north wing
  const NW = [[W(-16.5, -56.6, -43.6), RIM, [hole(-50, 2, -18.2, 5.3, { fill: 'dark' }), hole(-50, 2, -10.4, 2.4)]], [N(-56.6, -16.5, 10.1), RIM, spread(6, -15, 9).map((u) => hole(u, 1.6, -11.6, 2.2))], [E(10.1, -56.6, -54.3), RIM], [N(-54.3, 10.1, 14.4), RIM], [E(14.4, -54.3, -44.3), RIM], [N(-44.3, 14.4, 18), RIM], [E(18, -44.3, -36.3), RIM], [N(-36.3, 18, 23), DECK], [E(23, -36.3, BN), DECK]];
  for (const [f, top, holes] of NW) { face(f, LOW, top, holes); if (top === RIM) parapet(f); }
  box(NW[1][0], 'cope', 0, 26.6, LOW, -16, 0.4); // plinth, which sets the rows of cells
  for (const r of [[W0, BW, N0, S0], [-16.5, 10.1, -56.6, -54.3], [-16.5, 14.4, -54.3, -44.3], [-16.5, 18, -44.3, -36.3], [-16.5, 23, -36.3, N0], [BW, 23, N0, BN]]) b.flat('deck', rectangle(...r), DECK);

  // --- turret ---
  {
    const P = RING.map((p) => turret(...p)), top = -3.45, f = side(P[0], P[1]), c = f.len / 2;
    P.forEach((p, i) => {
      const q = side(p, P[(i + 1) % 10]), o = i ? [] : [{ at: c, w: 4.6, y: -11.9, h: 7.3, depth: 0.25, fill: 'teal', reveal: 'conc', bars: { across: 3, up: 4 }, barLayer: 'rail' }, { at: c, w: 4.4, y: -18.2, h: 4.5, depth: 0.9, fill: 'pane', reveal: 'dark' }];
      face(q, i > 1 && i < 9 ? DECK : LOW, top, o); const k = (r) => [r[0] + (-18.75 - r[0]) * 0.07, r[1] + (-37.35 - r[1]) * 0.07], a = k(q.from), e = k(q.to);
      b.quad('conc', [a[0], -4.1, a[1], 0, 0], [e[0], -4.1, e[1], q.len, 0], [e[0], top, e[1], q.len, 1], [a[0], top, a[1], 0, 1], q.out.map((v) => -v)); b.quad('cope', [q.from[0], top, q.from[1]], [q.to[0], top, q.to[1]], [e[0], top, e[1]], [a[0], top, a[1]], [0, 1, 0]);
    });
    b.flat('grey', P, -4.05); doors(f, c, 4.4, -17.9, -13.7, -0.86);
    box(f, 'gold', c - 0.95, c + 0.95, -13.5, -13.15, 0.12); box(f, 'blue', c - 0.95, c + 0.95, -13.15, -12.2, 0.12); text(f, 'ink', 'UCLA', c - 0.72, -12.92, 0.48, 0.14);
    for (const m of [-1, 1]) { // lower shoulders either side, with a banner
      const R = [[2.75, -0.1], [6, 0.35], [6.7, 2.6], [7.2, 5]].map(([x, q]) => turret(x * m, q)); if (m < 0) R.reverse();
      for (let i = 0; i < 3; i++) face(side(R[i], R[i + 1]), LOW, -6.55); b.flat('cope', [...R, turret(2.75 * m, 5)], -6.55);
      const q = m > 0 ? side(R[0], R[1]) : side(R[2], R[3]); end(q, 'conc', m > 0 ? 0 : q.len, LOW, -6.55, -0.4, 0, -m); box(q, 'blue', q.len / 2 - 0.25, q.len / 2 + 0.25, -11.6, -7.6, 0.14, 0.04); box(q, 'gold', q.len / 2 - 0.25, q.len / 2 + 0.25, -12.1, -11.6, 0.14, 0.04);
    }
    // the lantern on top: a square room, its corner to the plaza cut off under a pointed roof
    const L = [[-14, -42], [-18.6, -42], [-22, -38.6], [-22, -34.05], [-14, -34.05]];
    L.forEach((p, i) => { const q = side(p, L[(i + 1) % 5]); wall(b, i === 2 ? 'mauve' : i === 0 || i === 1 ? 'mauve' : 'white', q.from, q.to, -4.1, 0, i < 3 ? [{ at: q.len / 2, w: q.len - 1, y: -3.3, h: 2.7, depth: 0.2, fill: 'teal', reveal: 'mauve', bars: { across: 3, up: 2 }, barLayer: 'rail' }] : []); });
    b.box('mauve', -22.3, -13.7, -0.03, 0.42, -42.3, -33.75, { topLayer: 'grey' }); b.flat('soffit', rectangle(-22.3, -13.7, -42.3, -33.75), -0.03, -1);
  }

  // --- curved timber beams on concrete posts, cloth between them ---
  const arch = (p, a, e, apex, y, w = 0.4, h = 0.75) => { // p(s, y, side) places it; from a to e along its length
    const n = 8, at = (i) => { const s = a + ((e - a) * i) / n; return [s, y - 0.035 * (s - apex) ** 2]; };
    for (let i = 0; i < n; i++) { const [s, q] = at(i), [r, g] = at(i + 1); for (const m of [-1, 1]) b.quad('wood', p(s, q - h, m * w / 2), p(r, g - h, m * w / 2), p(r, g, m * w / 2), p(s, q, m * w / 2), p.dir(m)); b.quad('wood', p(s, q, -w / 2), p(r, g, -w / 2), p(r, g, w / 2), p(s, q, w / 2), [0, 1, 0]); b.quad('wood', p(s, q - h, -w / 2), p(r, g - h, -w / 2), p(r, g - h, w / 2), p(s, q - h, w / 2), [0, -1, 0]); }
    for (const [i, m] of [[0, -1], [n, 1]]) { const [s, q] = at(i); b.quad('cope', p(s, q - h, -w / 2), p(s, q - h, w / 2), p(s, q, w / 2), p(s, q, -w / 2), p.along(m)); }
  };
  const cloth = (p, a, e, apex, y, w) => { const n = 5, at = (i) => { const s = a + ((e - a) * i) / n; return [s, y - 0.035 * (s - apex) ** 2]; }; for (let i = 0; i < n; i++) for (const m of [0, -0.12]) { const [s, q] = at(i), [r, g] = at(i + 1); b.quad('cloth', p(s, q + m, -w / 2), p(r, g + m, -w / 2), p(r, g + m, w / 2), p(s, q + m, w / 2), [0, m ? -1 : 1, 0]); } };
  const acrossW = (v) => Object.assign((s, y, o) => [s, y, v + o, s, y], { dir: (m) => [0, 0, m], along: (m) => [m, 0, 0] }), acrossN = (u) => Object.assign((s, y, o) => [u + o, y, s, s, y], { dir: (m) => [m, 0, 0], along: (m) => [0, 0, m] });
  const post = (u, v, y) => { b.box('conc', u - 0.4, u + 0.4, DECK, y, v - 0.4, v + 0.4); };
  const west1 = [-32.4, -28.4, -24.4], west2 = [-6, -2, 2, 6, 10, 14], northB = [-14.5, -10.5, -6.5, -2.5, 1.5, 5.5];
  for (const g of [west1, west2]) { for (const v of g) { arch(acrossW(v), -38.5, -26.2, -31, -3.4); post(-34.6, v, -4.6); post(-29.4, v, -4.2); } for (let i = 1; i < g.length; i++) cloth(acrossW((g[i] + g[i - 1]) / 2), -34.8, -27, -31, -3.9, 3.6); }
  for (const u of northB) { arch(acrossN(u), -55.8, -44.4, -49.8, -3.8); post(u, -53, -4.9); post(u, -47, -4.8); } for (let i = 1; i < northB.length; i++) cloth(acrossN((northB[i] + northB[i - 1]) / 2), -53, -46.6, -49.8, -4.3, 3.6);

  // --- on the terrace: two pavilions, a rounded kiosk, sunshades ---
  const hut = (u0, u1, v0, v1, top, layer = 'conc') => { b.box(layer, u0, u1, DECK, top, v0, v1, { topLayer: 'grey' }); };
  hut(9.9, 13.6, -53.4, -41.4, -3.65); hut(1.2, 8.8, -39.4, -36.4, -3.35); { const q = S(-36.4, 1.2, 8.8); for (const s of [1.9, 5.7]) quad(q, 'pane', s - 1.5, s + 1.5, DECK + 0.9, DECK + 3, 0.02); }
  { const o = [[-20.5, 9.4], [-18, 9.4], [-16.4, 12], [-16.4, 18.4], [-18, 21], [-20.5, 21], [-22, 18.4], [-22, 12]]; b.prism('white', o, DECK, -4.9, { capLayer: 'grey' }); o.forEach((p, i) => { const q = side(o[(i + 1) % 8], p); quad(q, 'teal', 0.2, q.len - 0.2, DECK + 0.6, -5.8, 0.03); }); }
  for (const [u, v] of [[-19.5, -25], [-19.5, -16], [-19.5, -10.5], [-20, 0], [-20, 5], [-4, -41], [16, -32.5]]) { const r = rectangle(u - 1.7, u + 1.7, v - 1.7, v + 1.7); b.pyramid('cloth', r, -5.6, [u, -5, v]); b.flat('cloth', r, -5.6, -1); b.box('rail', u - 0.08, u + 0.08, DECK, -5.6, v - 0.08, v + 0.08); }

  // --- the white block ---
  const grille = (f, y0, y1) => { // honeycomb: fins and shelves half a metre deep, each cell half closed by a slanting panel
    const rows = Math.round((y1 - y0) / 1.2), cols = Math.round(f.len / 1.28), h = (y1 - y0) / rows, w = f.len / cols, D = -0.42, m = 0.08;
    quad(f, 'pane', 0, f.len, y0, y1, D); for (let i = 0; i <= rows; i++) { const y = y0 + i * h; quad(f, 'white', 0, f.len, y - m, y + m, 0); level(f, 'white', 0, f.len, y + m, D, 0); level(f, 'shade', 0, f.len, y - m, D, 0, -1); }
    for (let j = 0; j <= cols; j++) { const s = Math.max(m, Math.min(f.len - m, j * w)), big = j % 6 ? 0 : 0.05; quad(f, 'white', s - m - big, s + m + big, y0, y1, 0.012 + big); end(f, 'white', s - m - big, y0, y1, D, 0.012 + big, -1); end(f, 'white', s + m + big, y0, y1, D, 0.012 + big, 1); }
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const l = (i + j) % 2, s = j * w, a = l ? s + m : s + w - m, e = l ? s + w * 0.62 : s + w * 0.38, y = y0 + i * h; b.quad('panel', f.p(a, y + m, -0.06), f.p(e, y + m, D + 0.03), f.p(e, y + h - m, D + 0.03), f.p(a, y + h - m, -0.06), f.out); }
  };
  const TOP = 6.35, glazed = (f, y0, y1, a = 0, e = f.len) => wall(b, 'white', f.from, f.to, y0, y1, spread(Math.round((e - a) / 3.3), a, e).map((s) => ({ at: s, w: 2.7, y: DECK + 0.02, h: 3, depth: 0.25, fill: 'pane', reveal: 'white', bars: { across: 3, up: 1 }, barLayer: 'rail' })));
  const crown = (f, y) => { wall(b, 'white', f.from, f.to, y, TOP); back(f, 'white', 0, f.len, ROOF - 0.05, TOP, -0.45); level(f, 'white', 0, f.len, TOP, -0.45, 0.03); };
  for (const [f, y0] of [[W(BW, BN, BS), -4.2], [E(BE, NV, BS), -3.3], [E(NE, BN, NV), -3.3]]) { glazed(f, LOW, y0); grille(f, y0, 5.4); crown(f, 5.4); }
  for (const f of [N(BN, BW, NE), S(BS, BW, BE)]) { // plain sides: ribbed panels between slim white uprights
    const n = 8, w = f.len / n; glazed(f, LOW, -4.2); wall(b, 'white', f.from, f.to, -4.2, 5.4, spread(n, 0, f.len).map((s) => ({ at: s, w: w - 0.5, y: -3.9, h: 9, depth: 0.12, fill: 'panel', reveal: 'white' }))); crown(f, 5.4);
    for (let i = 0; i < n; i++) for (let k = 1; k < 9; k++) quad(f, 'shade', i * w + 0.3, (i + 1) * w - 0.3, -3.9 + k, -3.85 + k, -0.1);
  }
  { const f = N(NV, NE, BE); wall(b, 'white', f.from, f.to, LOW, TOP); back(f, 'white', 0, f.len, ROOF - 0.05, TOP, -0.45); level(f, 'white', 0, f.len, TOP, -0.45, 0); }
  b.flat('roofing', [[BW, BN], [NE, BN], [NE, NV], [BE, NV], [BE, BS], [BW, BS]], ROOF);
  for (const [v0, v1] of [[-24, -3], [14.5, 38.5]]) { b.box('pent', 14.2, 24.2, ROOF - 0.2, 10.07, v0, v1, { topLayer: 'roofing' }); for (const f of [W(14.2, v0, v1), E(24.2, v0, v1)]) for (const s of spread(8, 0, f.len)) box(f, 'pent', s - 0.25, s + 0.25, ROOF, 9.9, 0.1); }
  b.box('panel', 14.5, 23.9, ROOF - 0.2, 9.45, -3, 14.5, { skip: 'front back', topLayer: 'grey' }); for (const v of [1, 6, 11]) b.box('grey', 16.5, 22, 9.45, 9.95, v - 1.4, v + 1.4);
  for (let i = 0; i < 12; i++) for (const [u0, u1] of [[-11.4, -1], [0.2, 10]]) { const v = -14 + i * 2.85; b.quad('solar', [u0, 6.25, v + 0.9], [u1, 6.25, v + 0.9], [u1, 6.62, v - 0.9], [u0, 6.62, v - 0.9], [0, 1, 0.2]); b.box('shade', u0, u1, ROOF - 0.05, 6.25, v - 0.88, v + 0.88, { skip: 'top' }); quad(N(v - 0.9, u0, u1), 'shade', 0, u1 - u0, 6.25, 6.62, 0); }
  // east side: the covered walk, and the sunscreen over its middle
  b.box('white', BE - 0.05, 35.6, -3.95, -3.4, NV + 0.1, BS - 0.1, { bottom: true, skip: 'left' }); for (const v of spread(9, NV + 0.5, BS - 0.5)) b.box('white', 34.95, 35.5, -9, -3.95, v - 0.3, v + 0.3);
  { const f = E(35.2, 6, 26); b.box('panel', BE - 0.1, 35.2, -3.42, 4.6, 6, 26, { skip: 'left' }); for (const s of spread(20, 0, 20)) box(f, 'white', s - 0.1, s + 0.1, -3.3, 4.6, 0.12); }

  // --- south and south-west: plain lower terraces ---
  const rest = [[W(-17.6, S0, 57.2), -11.7], [S(57.2, -17.6, -14.7), -11.7], [W(-14.7, 57.2, 60.4), -11.7], [S(60.4, -14.7, -6.5), -11.7], [E(-6.5, 57.6, 60.4), -11.7], [E(-6.5, 48.7, 57.6), RIM], [S(48.7, -6.5, 38.5), RIM], [E(38.5, 40.5, 48.7), DECK], [N(40.5, BE, 38.5), DECK]];
  for (const [f, top] of rest) { face(f, LOW, top, f.len > 30 ? spread(Math.round(f.len / 5), 0, f.len).map((s) => ({ at: s, w: 2.6, y: -15.6, h: 2.2, depth: 0.25, fill: 'pane', reveal: 'conc' })).map((o) => ({ ...o, y: top === RIM ? -11.4 : o.y, at: f === rest[0][0] ? o.at + S0 : o.at - 6.5 })) : [], 'conc', []); if (top !== DECK) parapet(f, top === RIM ? DECK : -12.45, top); }
  for (const f of [W(-12, BS - 0.1, 57.6), S(57.6, -12, -6.5)]) { face(f, -12.7, RIM, [], 'conc', []); parapet(f); } quad(W(BW, S0, BS), 'conc', 0, BS - S0, -12.7, DECK, 0.02); back(S(S0, -17.6, BW), 'conc', 0, 4.5, -12.7, -7.9, 0.02);
  b.flat('deck', rectangle(-17.6, BW, S0, BS), -12.45); b.flat('deck', rectangle(-17.6, -12, BS, 57.2), -12.45); b.flat('deck', rectangle(-14.7, -6.5, 57.2, 60.4), -12.45);
  b.flat('deck', rectangle(-12, 38.5, BS - 0.1, 48.7), DECK); b.flat('deck', rectangle(-12, -6.5, 48.7, 57.6), DECK);
}

// Floors at the levels the terraces and storeys suggest; rooms are a guess. The ballroom and the food hall are tall and open.
buildAckerman.interior = () => {
  const walls = [], columns = [], F = [-17.3, -12.3, -8.3, -3.3, 1.7, 5.7], solid = (...w) => walls.push(w), color = (h) => new THREE.Color(h).toArray();
  const line = (u0, v0, u1, v1, y0, y1) => { const l = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.round(l / 7)), at = (t) => [u0 + ((u1 - u0) * t) / l, v0 + ((v1 - v0) * t) / l]; for (let i = 0; i < n; i++) { const a = (l * i) / n, e = (l * (i + 1)) / n, m = (a + e) / 2; solid(...at(a), ...at(m - 0.9), y0, y1); solid(...at(m + 0.9), ...at(e), y0, y1); solid(...at(m - 0.9), ...at(m + 0.9), y0 + 2, y1); } };
  // the inner leaf of the outside walls, one row of cells in
  solid(-11.8, -27.5, -11.8, 39.5, LOW, 5.7); solid(-11.8, -27.5, 30.2, -27.5, LOW, 5.7); solid(30.2, -27.5, 30.2, -14.5, LOW, 5.7); solid(30.2, -14.5, 32.2, -14.5, LOW, 5.7); solid(32.2, -14.5, 32.2, 39.5, LOW, 5.7); solid(-11.8, 39.5, 32.2, 39.5, LOW, 5.7);
  solid(-34.8, -25, -34.8, 22.5, LOW, -8.3); solid(-34.8, 22.5, -13.5, 22.5, LOW, -8.3); solid(-15, -55.5, 13, -55.5, LOW, -8.3); solid(-15, -55.5, -15, -44, LOW, -8.3); solid(13, -55.5, 13, -43, LOW, -8.3); solid(16.5, -43, 16.5, -35, LOW, -8.3); solid(-35.5, -19.5, -35.5, -10.5, LOW, -4.3); solid(-29, -19.5, -29, -10.5, -7.3, -4.3);
  solid(-16.2, 25, -16.2, 56, LOW, -13.3); solid(-5, 47.5, 37, 47.5, LOW, -8.3); { const a = turret(-3.5, 2.2), e = turret(3.5, 2.2); solid(...a, ...e, LOW, -4.3); }
  for (const [y, top] of [[-17.3, -13.3], [-12.3, -9.3]]) { for (const v of [-20, -8, 4, 16]) line(-34, v, 31, v, y, top); for (const u of [-27, -19, -4, 6, 16, 25]) line(u, -26, u, 21, y, top); line(-15, -43, 13, -43, y, top); for (const u of [-6, 4]) line(u, -54, u, -30, y, top); }
  for (const [y, top] of [[-7.3, -4.3], [-2.3, 0.7], [2.7, 4.7]]) { for (const v of y === -2.3 ? [-18, 30] : [-18, -8, 2, 12, 22, 32]) line(-11, v, 31, v, y - 1, top); for (const u of y === -2.3 ? [18, 25] : [-4, 5, 14, 24]) line(u, -26.5, u, 38.5, y - 1, top); }
  for (const u of [-24, -8, 2, 12, 22]) for (const v of [-14, -2, 10, 20]) columns.push([u, v, LOW, u < -13 ? -8.3 : 5.7]);
  return { floors: F, walls, columns, halls: [[-10, -16, 17, 28, 0.7, 1.7], [-33, -7, -15, 21, -13.3, -12.3]], floorColor: color('#B9AE9C'), wallColor: color('#E2DCCB') };
};

// The surveyed ground runs up under the building as a slope. It is dug out level inside the walls and kept below the corner steps.
buildAckerman.stairs = ['osm/way/957223668'];
buildAckerman.grade = (u, v, h) => {
  const inside = (a, e, c, g) => Math.min(u - a, e - u, v - c, g - v) - 1.1, x = (v + 42.3 - (u + 23.7)) * Math.SQRT1_2, q = (v + 42.3 + u + 23.7) * Math.SQRT1_2;
  if (u > OUTW && u < -27 && v > OUTN && v < -25.6) return Math.min(h, u > W0 && v > N0 ? -17 : treadTop(Math.max(0, Math.min(8, Math.floor(Math.min(u - OUTW, v - OUTN) * 3) - 2))) - 0.15);
  if (u > -47 && u < -25 && v > -46 && v < -20 && (u < W0 || v < N0) && q < 0.5) h = Math.min(h, -17.15); // the survey drew the steps as a mound
  const k = Math.max(0, Math.min(1, Math.max(inside(W0, BW + 3, N0, S0), inside(-16.5, 14.4, -56.6, BN + 3), inside(10, 18, -44.3, BN + 3), inside(BW, BE, BN, BS), inside(-12, BE, BS - 3, 48.7), inside(BE - 3, 38.5, BS, 48.7), inside(-17.6, -9, S0 - 3, 57.2), Math.min(6 - Math.abs(x), q - 2.4, 12 - q)) / 0.6));
  return k > 0 ? Math.min(h, h + (-17.9 - h) * k) : h;
};

// The closed bridge to Kerckhoff's west wing, one storey up: 3.8 m of headroom over the lane. Its lowest row of cells carries it.
export function buildAckermanBridge(mesh, d) {
  const { b, box } = tools(mesh, d), y0 = -4.1, y1 = -0.67, L = 7.3, V = 1.9;
  d.walkable = true; // people pass under it, so it must not close the lane to route finding
  const wins = spread(5, 0.4, 2 * L - 0.4).map((at) => ({ at, w: 2.1, y: y0 + 1.25, h: 1.4, depth: 0.2, fill: 'pane', reveal: 'white', bars: { across: 2, up: 1 }, barLayer: 'rail' }));
  for (const f of [S(V, -L, L), N(-V, -L, L)]) { wall(b, 'conc', f.from, f.to, y0, y1, wins); box(f, 'cope', 0, f.len, y1 - 0.2, y1, 0.06); box(f, 'cope', 0, f.len, y0, y0 + 0.3, 0.06); }
  for (const f of [E(L, -V, V), W(-L, -V, V)]) wall(b, 'conc', f.from, f.to, y0, y1);
  b.flat('grey', rectangle(-L, L, -V, V), y1); b.flat('dark', rectangle(-L, L, -V, V), y0, -1);
}
buildAckermanBridge.interior = () => ({ floors: [-3.12], walls: [[-6.5, 0, 6.5, 0, -3.1, -0.7]], floorColor: new THREE.Color('#B9AE9C').toArray(), wallColor: new THREE.Color('#E2DCCB').toArray() });
