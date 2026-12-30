// Kerckhoff Hall, from the 2023 lidar and photos (research/way-422876581.md): collegiate gothic, cream stone and brick.
// A square entrance tower facing north (-z), a long north range with an arcade behind it, a lower centre block, the Grand
// Salon wing on the patio, a small battlemented south tower, and two low blocks along the west lane.
import * as THREE from 'three';
import { KIND } from '../mesh.js';
import { circle, rectangle, spread } from '../kit.js';
import { banded, openingOutline } from '../kit-walls.js';
import { builderFor } from '../buildings.js';

// The 1 m cells: lines at u k - 0.12 and v k - 0.2, tops at y k + 0.6, where the floors are. They are set by the lowest wall foot
// (LOW), the west string course (u -22.1) and the north plinth (v -29.18): keep those three. Every wall face below stands so that
// its windows (up to 0.35 m deep) and its trim (up to 0.1 m proud) stay in the wall's own row of cells: trim over the line would
// be a cell of its own, drawn after a blast as a blank plate in front of the wall. Measured faces were moved by up to 0.4 m for that.
const LOW = -8.38, DECK = -7.18;
const T = { w: -9.65, e: 3.45, n: -24.75, s: -11.65, u: -3.2 }; // tower walls and its axis
const COLORS = { buff: ['stone', '#D0C2A3'], trim: ['plain', '#D6CAAE'], carved: ['plain', '#B5A585'], niche: ['plain', '#8C8068'], cap: ['plain', '#7D7A70'], roofing: ['gravel', '#A3A298'], vault: ['stone', '#6B604E'], lead: ['plain', '#55616D'], leadDark: ['plain', '#3A424C'], plant: ['plain', '#D8D2BE'], louvre: ['plain', '#C9BD93'], gap: ['plain', '#857A58'], flags: ['stone', '#8D918A'], terrace: ['stone', '#A9897B'], iron: ['plain', '#2C2D2F'], oak: ['plain', '#4A3626'], ochre: ['stone', '#C99F55'] };

// One side of a block. s runs left to right as seen from outside, t out of the wall. N, S, E, W take real u or v positions.
const side = (from, to, s = (x) => x) => {
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]), dx = (to[0] - from[0]) / len, dz = (to[1] - from[1]) / len;
  return { from, to, len, s, out: [-dz, 0, dx], along: [dx, 0, dz], p: (a, y, t = 0) => [from[0] + dx * a - dz * t, y, from[1] + dz * a + dx * t, a, y] };
};
const N = (v, a, b) => side([b, v], [a, v], (u) => b - u), S = (v, a, b) => side([a, v], [b, v], (u) => u - a);
const E = (u, a, b) => side([u, b], [u, a], (v) => b - v), W = (u, a, b) => side([u, a], [u, b], (v) => v - a);
const octagon = (u, v, a) => circle(u, v, a / Math.cos(Math.PI / 8), 8, Math.PI / 8); // a = centre to flat side

// The entrance steps. Three treads fill the first row of cells (0.59 m, just walkable) and the landing starts the second; the
// landing is over -7.2, so its cells are not those of the treads and none of it is left hanging after a blast.
const STEPS = { v: [-27.1, -26.8, -26.5, -26.18], top: [-7.775, -7.59, -7.405, DECK], foot: -7.96, u0: -8, u1: 1.6 };
const ARCHES = [-0.12, -3.12, -6.12], AW = 2.04; // the piers between them fill one cell each
// Four walls that other parts are built against stand 0.12 m inside their cell line; ROOT is how far a stub reaches to that line
const CE = 8.76, RS = -11.32, SN = 15.92, AN = 11.92, ROOT = 0.119, X0 = CE + ROOT; // (walls built against CE start exactly where the stubs end)

export function buildKerckhoff(mesh, d) {
  mesh.layers.brick.color = new THREE.Color('#B78873');
  for (const [name, [kind, hex]] of Object.entries(COLORS)) { const c = new THREE.Color(hex); mesh.layers[name] = { triangle: (...a) => mesh.triangle(...a.slice(0, 6), KIND[kind], c) }; }
  const b = builderFor(mesh, d);

  // --- small parts, all placed on a side ---
  const quad = (f, layer, s0, s1, y0, y1, t) => b.quad(layer, f.p(s0, y0, t), f.p(s1, y0, t), f.p(s1, y1, t), f.p(s0, y1, t), f.out);
  const back = (f, layer, s0, s1, y0, y1, t) => b.quad(layer, f.p(s0, y0, t), f.p(s1, y0, t), f.p(s1, y1, t), f.p(s0, y1, t), f.out.map((v) => -v));
  const level = (f, layer, s0, s1, y, t0, t1, up = 1) => b.quad(layer, f.p(s0, y, t0), f.p(s1, y, t0), f.p(s1, y, t1), f.p(s0, y, t1), [0, up, 0]);
  const cheek = (f, layer, s, y0, y1, t0, t1, m) => b.quad(layer, f.p(s, y0, t0), f.p(s, y0, t1), f.p(s, y1, t1), f.p(s, y1, t0), f.along.map((v) => v * m));
  const box = (f, layer, s0, s1, y0, y1, t1, t0 = -0.03) => {
    quad(f, layer, s0, s1, y0, y1, t1); cheek(f, layer, s0, y0, y1, t0, t1, -1); cheek(f, layer, s1, y0, y1, t0, t1, 1);
    level(f, layer, s0, s1, y0, t0, t1, -1); level(f, layer, s0, s1, y1, t0, t1);
  };
  // hidden tops and undersides where a pier crosses from one cell to the next, so what a blast leaves of it is solid
  const caps = (f, layer, s0, s1, t0, t1, ys) => { for (const y of ys) { level(f, layer, s0, s1, y - 0.015, t0, t1); level(f, layer, s0, s1, y + 0.015, t0, t1, -1); } };
  const block = (f, layer, s0, s1, y0, y1, t1, t0) => { box(f, layer, s0, s1, y0, y1, t1, t0); back(f, layer, s0, s1, y0, y1, t0); };
  const shape = (f, layer, pts, t = 0) => { for (const q of THREE.ShapeUtils.triangulateShape(pts.map(([x, y]) => new THREE.Vector2(x, y)), [])) b.tri(layer, ...q.map((i) => f.p(pts[i][0], pts[i][1], t)), f.out); };
  const shield = (f, s, y, r, t) => { // a carved shield, y = its middle
    const o = [[s - r, y + r], [s + r, y + r], [s + r, y - r * 0.2], [s + r * 0.6, y - r * 0.9], [s, y - r * 1.3], [s - r * 0.6, y - r * 0.9], [s - r, y - r * 0.2]].reverse();
    shape(f, 'carved', o, t); quad(f, 'trim', s - r * 0.12, s + r * 0.12, y - r * 0.8, y + r * 0.8, t + 0.015); quad(f, 'trim', s - r * 0.8, s + r * 0.8, y, y + r * 0.24, t + 0.015);
  };
  // Stone blocks of two lengths up a jamb. dir: which way they reach
  const toothing = (f, s, dir, y0, y1, a = 0.25, e = 0.5, step = 0.42) => { for (let y = y0, i = 0; y < y1 - 0.05; y += step, i++) { const l = s + dir * (i % 2 ? a : e); quad(f, 'buff', Math.min(s, l), Math.max(s, l), y, Math.min(y1, y + step), 0.02); } };

  // --- windows: stone mullions standing in front of leaded glass, a stone surround with toothed jambs ---
  // at, y, w, h; n lights across, up tiers; heads: how many of the upper tiers have arched lights; bare: no surround
  const win = (at, y, w, h, n = 2, up = 1, more = {}) => ({ at, y, w, h, n, up, depth: 0.3, reveal: 'buff', fill: 'lead', ...more });
  const dress = (f, o) => {
    if (!o.n) return;
    const s = f.s(o.at), l = s - o.w / 2, r = s + o.w / 2, top = o.y + o.h, D = -o.depth, F = D + 0.13, m = 0.055, lw = o.w / o.n, lh = o.h / o.up;
    for (let i = 1; i < o.n; i++) { const x = l + lw * i; quad(f, 'trim', x - m, x + m, o.y, top, F); cheek(f, 'trim', x - m, o.y, top, D, F, -1); cheek(f, 'trim', x + m, o.y, top, D, F, 1); }
    for (let i = 1; i < o.up; i++) { const y = o.y + lh * i; quad(f, 'trim', l, r, y - m, y + m, F + 0.005); level(f, 'trim', l, r, y + m, D, F); level(f, 'trim', l, r, y - m, D, F, -1); }
    for (let j = o.up - (o.heads ?? 0); j < o.up; j++) for (let i = 0; i < o.n; i++) { // spandrels make each light arched
      const a = l + lw * i, e = a + lw, y = o.y + lh * (j + 1), k = Math.min(0.32, lw * 0.6);
      for (const [x, q] of [[a, 1], [e, -1]]) shape(f, 'trim', q > 0 ? [[x, y], [x, y - k], [x + lw * 0.16, y - k * 0.42], [x + lw * 0.5, y - 0.03], [x + lw * 0.5, y]] : [[x, y], [x - lw * 0.5, y], [x - lw * 0.5, y - 0.03], [x - lw * 0.16, y - k * 0.42], [x, y - k]], F + 0.002);
    }
    if (o.bare) return;
    const q = 0.17; quad(f, 'buff', l - q, l, o.y - q, top + q, 0.03); quad(f, 'buff', r, r + q, o.y - q, top + q, 0.03); quad(f, 'buff', l, r, top, top + q, 0.03); box(f, 'trim', l - q, r + q, o.y - 0.14, o.y, 0.09);
    if (!o.plain) for (const [x, m2] of [[l - q, -1], [r + q, 1]]) for (let y = o.y + 0.1; y < top - 0.1; y += 0.62) quad(f, 'buff', Math.min(x, x + m2 * 0.2), Math.max(x, x + m2 * 0.2), y, y + 0.3, 0.02);
  };
  const face = (f, zones, wins = []) => { banded(b, zones, f.from, f.to, wins.map((o) => ({ ...o, at: f.s(o.at) }))); wins.forEach((o) => dress(f, o)); };
  const string = (f, y, h = 0.16, t = 0.1, a = 0, e = f.len) => box(f, 'trim', a, e, y, y + h, t);
  // A straight parapet: the wall is already drawn to `top`, this closes its inner side and lays the coping
  const parapet = (f, roof, top, thick = 0.55, a = 0, e = f.len) => { back(f, 'brick', a, e, roof - 0.05, top, -thick); block(f, 'trim', a, e, top - 0.16, top + 0.02, 0.07, -thick - 0.05); };

  // A bay standing out of a wall: three faces, two of them splayed. levels: [y0, y1] glass, or 'blank'
  const bay = (f, at, w, front, out, y0, y1, wins, { splay = 1, bottom = false, layer = 'buff', depth = 0.18, root = 0 } = {}) => {
    const s = f.s(at), P = [[s - w / 2, root], [s - front / 2, out], [s + front / 2, out], [s + w / 2, root]]; if (root) box(f, layer, s - w / 2, s + w / 2, y0, y1, root);
    const Q = P.map(([x, t]) => { const p = f.p(x, 0, t); return [p[0], p[2]]; });
    const sides = [0, 1, 2].map((i) => side(Q[i], Q[i + 1]));
    sides.forEach((g, i) => face(g, [[y0, y1, layer]], wins.map((o) => { const n = i === 1 ? o.n : splay; return win(g.len / 2, o.y, i === 1 ? Math.min(front - 0.3, o.w ?? 9) : g.len - 0.34, o.h, n, o.up ?? 1, { heads: o.heads, bare: true, depth }); })));
    b.flat(layer, Q, y1); if (bottom) b.flat(layer, Q, y0, -1);
    const ring = (h, y, t) => sides.forEach((g) => box(g, 'trim', -0.03, g.len + 0.03, y, y + h, t)); return { sides, ring, P: Q };
  };

  // --- pinnacles, spires ---
  const finial = (u, v, y, h, r = 0.13) => { // slim crocketed finial
    b.prism('trim', circle(u, v, r, 4), y, y + h * 0.3, { cap: false });
    for (let i = 0; i < 4; i++) { const a = y + h * (0.28 + i * 0.16), q = r * (1.75 - i * 0.28); b.prism('trim', circle(u, v, q, 4, Math.PI / 4), a, a + h * 0.05); b.prism('trim', circle(u, v, r * 0.6, 4), a + h * 0.05, a + h * 0.16, { cap: false }); }
    b.pyramid('trim', circle(u, v, r * 1.1, 4), y + h * 0.9, [u, y + h, v]);
  };
  const pinnacle = (f, u, y0, top, foot = y0) => { // the thin stone strip on a wall that ends as a square-topped pinnacle over the parapet
    const s = f.s(u); box(f, 'buff', s - 0.21, s + 0.21, foot, top - 0.75, 0.16); box(f, 'buff', s - 0.26, s + 0.26, foot - 0.18, foot, 0.2);
    block(f, 'buff', s - 0.21, s + 0.21, top - 0.75, top, 0.16, -0.3); block(f, 'trim', s - 0.26, s + 0.26, top - 0.16, top - 0.06, 0.21, -0.35);
  };

  // --- tower ---
  const { w: TW, e: TE, n: TN, s: TS, u: TU } = T, ROOF = 14.3;
  {
    const f = N(TN, TW + 0.35, TE - 0.5), at = (k) => TU + k;
    const arches = ARCHES.map((u) => ({ at: u, y: DECK, w: AW, h: 3.33, arch: 'pointed', depth: 0.5, fill: null, reveal: 'buff' }));
    face(f, [[LOW, -3.2, 'buff'], [-3.2, 0.6, 'buff'], [0.6, ROOF + 0.4, 'brick']], [...arches, ...ARCHES.map((u) => win(u, -2, 1.55, 1.5, 2, 1, { plain: true })),
      ...[3.4, -3.4].flatMap((k) => [win(at(k), 1.7, 0.75, 1.5, 1), win(at(k), 11.3, 0.8, 1.5, 1)]), win(TU, 11.75, 2.4, 1.2, 3)]);
    // moulded arch heads: two rings, the outer one a hood
    for (const u of ARCHES) for (const [g0, g1, t, layer] of [[0, 0.14, 0.05, 'trim'], [0.17, 0.36, 0.03, 'carved'], [0.36, 0.475, 0.12, 'trim']]) {
      const ring = (g) => openingOutline({ at: f.s(u), y: -5.45, w: AW + g * 2, h: 1.6 + g, arch: 'pointed' }).slice(2), A = ring(g0), B = ring(g1), n = A.length;
      const sp = (P) => P.map(([x, y]) => [x, y]); const a = sp(A), e = sp(B);
      for (let i = 0; i < n - 1; i++) { b.quad(layer, f.p(...a[i], t), f.p(...e[i], t), f.p(...e[i + 1], t), f.p(...a[i + 1], t), f.out); if (layer === 'trim') { const m = [(e[i][0] + e[i + 1][0]) / 2 - f.s(u), 1]; b.quad(layer, f.p(...e[i], 0), f.p(...e[i + 1], 0), f.p(...e[i + 1], t), f.p(...e[i], t), [f.along[0] * m[0], 1, f.along[2] * m[0]]); } }
    }
    for (const [u, m] of [[1.9, 1], [-8.14, -1]]) cheek(f, 'buff', f.s(u), LOW, 0.6, -0.5, -0.01, m); // hidden ends of the wall beside the vestibule
    // canopied niches on the piers
    for (const u of [1.39, -1.62, -4.62, -7.64]) {
      caps(f, 'buff', f.s(u) - 0.47, f.s(u) + 0.47, -0.49, -0.01, [-6.4, -5.4, -4.4]);
      const s = f.s(u); box(f, 'buff', s - 0.13, s + 0.13, DECK, -4.2, 0.12); box(f, 'trim', s - 0.2, s + 0.2, -5.6, -5.42, 0.18); box(f, 'trim', s - 0.2, s + 0.2, -4.25, -4.05, 0.22);
      for (const [y, h] of [[-4.05, 1.5], [-2.1, 1.15]]) { const p = f.p(s, 0, 0.13); box(f, 'carved', s - 0.1, s + 0.1, y, y + h * 0.62, 0.2); box(f, 'trim', s - 0.19, s + 0.19, y + h * 0.7, y + h * 0.84, 0.28); b.pyramid('trim', circle(p[0], p[2], 0.2, 4, Math.PI / 4), y + h * 0.84, [p[0], y + h * 1.3, p[2]]); }
      box(f, 'buff', s - 0.24, s - 0.17, -4.05, -0.5, 0.1); box(f, 'buff', s + 0.17, s + 0.24, -4.05, -0.5, 0.1);
    }
    string(f, -3, 0.12, 0.08); string(f, 0.4, 0.24, 0.14);
    // stone jambs and chequers beside the oriel
    for (const m of [-1, 1]) {
      const inner = f.s(at(m * 2.2)), outer = f.s(at(m * 5.3)), k = Math.sign(outer - inner); toothing(f, inner, k, 0.7, 14.5, 0.2, 0.42); toothing(f, outer, -k, 0.7, 14.5, 0.2, 0.42);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) if ((r + c) % 2) { const x = f.s(at(m * 3.4)) - 0.9 + c * 0.3; quad(f, 'buff', x, x + 0.3, 3.65 + r * 0.27, 3.92 + r * 0.27, 0.025); }
    }
    // the oriel
    const o = bay(f, TU, 4.1, 2.3, 1.2, 0.8, 11.1, [{ y: 1.6, h: 1.6, n: 3 }, { y: 4.9, h: 3.1, n: 3, up: 2 }]);
    const low = [[-1.35, 0.02], [-0.6, 0.35], [0.6, 0.35], [1.35, 0.02]].map(([x, t]) => f.p(f.s(TU) + x, 0, t)), mid = [[-1.75, 0.02], [-0.9, 0.85], [0.9, 0.85], [1.75, 0.02]].map(([x, t]) => f.p(f.s(TU) + x, 0, t));
    const at3 = (P, y) => P.map((p) => [p[0], y, p[2] ?? p[1]]), ringOf = (P, y) => P.map(([u, v]) => [u, y, v]);
    b.flat('carved', low.map((p) => [p[0], p[2]]), -0.35, -1); b.loft('carved', at3(low, -0.35), at3(mid, 0.25)); b.loft('buff', at3(mid, 0.25), ringOf(o.P, 0.8));
    o.ring(0.16, 0.8, 0.09); o.ring(0.12, 1.35, 0.07); o.ring(0.1, 3.4, 0.05); o.ring(0.12, 4.62, 0.06); o.ring(0.12, 8.12, 0.07); o.ring(0.14, 9.9, 0.09); o.ring(0.2, 10.95, 0.12);
    o.sides.forEach((g, i) => { for (const x of i === 1 ? [g.len / 2 - 0.68, g.len / 2, g.len / 2 + 0.68] : [g.len / 2]) { quad(g, 'carved', x - 0.3, x + 0.3, 8.35, 9.75, 0.01); quad(g, 'trim', x - 0.26, x + 0.26, 8.4, 9.7, 0.015); shield(g, x, 9.1, 0.24, 0.04); } });
  }
  // the other three faces: single light, pair, single light between slim shafts
  const upper = (v, y = 11.3) => [win(v[0], y, 0.8, 1.6, 1, 2), win(v[1], y, 1.5, 1.6, 2, 2), win(v[2], y, 0.8, 1.6, 1, 2)];
  const VS = [-22, -18.2, -14.4], US = [0.6, -3.2, -7];
  const faces = [[E(TE, TN + 0.4, TS - 0.4), VS, -18.2, 7.3], [S(TS, TW + 0.35, TE - 0.5), US, TU, 5], [W(TW, TN + 0.4, TS - 0.4), VS, -18.2, 0.4]];
  face(faces[0][0], [[7.3, ROOF + 0.4, 'brick']], [...upper(VS), win(-22, 8.75, 0.8, 1.1, 1)]);
  face(faces[1][0], [[5, ROOF + 0.4, 'brick']], [...upper(US).slice(0, 2), win(-3.2, 8, 1.5, 1.5, 2), win(0.6, 8, 0.8, 1.5, 1), { at: -7, y: 10.7, w: 0.9, h: 2.2, depth: 0.3, reveal: 'buff', fill: 'leadDark' }]);
  face(faces[2][0], [[0.4, ROOF + 0.4, 'brick']], [...upper(VS), ...upper(VS, 8), ...upper(VS, 4.8), ...spread(6, -23, -13.4).map((v) => win(v, 1.8, 0.7, 0.9, 1, 1, { plain: true }))]);
  { // small iron balcony on the south face
    const f = faces[1][0], s = f.s(-7); box(f, 'buff', s - 0.9, s + 0.9, 10.42, 10.64, 0.8, 0); for (const x of spread(9, s - 0.9, s + 0.9)) box(f, 'iron', x - 0.02, x + 0.02, 10.64, 11.5, 0.77, 0.73); box(f, 'iron', s - 0.88, s + 0.88, 11.46, 11.54, 0.78, 0.72);
  }
  { // the stepped parapet on all four sides, closed on the inside, with string, crenel tracery and finials
    const steps = (mid) => [[0.6, mid], [1.15, mid - 0.5], [1.75, mid - 1], [2.5, 16.6], [3.6, 16.2], [4.6, 16.65], [6.9, 16.25]];
    for (const [f, c, mid, k2, foot] of [[N(TN, TW + 0.35, TE - 0.5), TU, 18.1, 2, 11.2], [faces[0][0], -18.2, 17.5, 1.8, 8.4], [faces[1][0], TU, 17.5, 1.8, 5.95], [faces[2][0], -18.2, 17.5, 1.8, 0.65]]) {
      const s = f.s(c); let from = 0;
      for (const [k, top] of steps(mid)) { const to = Math.min(k, s); if (to <= from) break; for (const [a, e] of from ? [[s - to, s - from], [s + from, s + to]] : [[s - to, s + to]]) { block(f, 'buff', a, e, ROOF, top, 0.03, -0.5); block(f, 'trim', a - 0.04, e + 0.04, top - 0.12, top + 0.03, 0.09, -0.53); } from = to; }
      level(f, 'buff', 0, f.len, 14.58, 0.02, -0.49); string(f, 14.55, 0.24, 0.17); // (a hidden top at the cell line, so a parapet shot away leaves no hollow edge)
      for (const m of [-1, 1]) {
        const x = s + m * k2, p = f.p(x, 0, -0.02); box(f, 'buff', x - 0.19, x + 0.19, foot, 16.9, 0.2); box(f, 'trim', x - 0.24, x + 0.24, 14.5, 14.75, 0.25); box(f, 'trim', x - 0.23, x + 0.23, 16.8, 16.95, 0.24, -0.25); finial(p[0], p[2], 16.9, 1.95);
        const z = s + m * 3.05; quad(f, 'niche', z - 0.42, z + 0.42, 15.4, 15.95, 0.04); for (const q of [-0.2, 0.2]) shape(f, 'trim', circle(z + q, 15.67, 0.15, 6), 0.055);
      }
    }
    const f = N(TN, TW + 0.35, TE - 0.5), s = f.s(TU), p = f.p(s, 0, 0.1); // the canopied statue in the middle of the front
    box(f, 'trim', s - 0.35, s + 0.35, 15.55, 15.75, 0.28); box(f, 'carved', s - 0.17, s + 0.17, 15.75, 16.95, 0.22); for (const m of [-1, 1]) box(f, 'trim', s + m * 0.34 - 0.07, s + m * 0.34 + 0.07, 15.75, 17.2, 0.24); box(f, 'trim', s - 0.42, s + 0.42, 17.2, 17.45, 0.3); b.pyramid('trim', circle(p[0], p[2], 0.42, 6), 18.1, [p[0], 18.75, p[2]]); b.prism('trim', circle(p[0], p[2], 0.4, 6), 17.45, 18.1); shield(f, s, 15.05, 0.3, 0.1);
  }
  b.flat('roofing', [[TW, TN + 0.5], [TW, TS - 0.5], [TW + 0.45, TS], [TE - 0.55, TS], [TE, TS - 0.5], [TE, TN + 0.5], [TE - 0.55, TN], [TW + 0.45, TN]], ROOF); b.box('plant', -5.7, -1.5, ROOF, 16.7, -17, -13.3); b.box('plant', -5.8, -1.4, 16.6, 16.75, -17.1, -13.2, { bottom: true });
  // Corner turrets: slim shafts with blind niches and crocketed needle spires. Each stands on a crossing of cell lines, so it is four
  // quarters of 0.8 m, one to a cell; hidden faces along the lines close every quarter, so what a blast leaves is solid.
  for (const [u, v] of [[2.88, -24.2], [-9.12, -24.2], [2.88, -12.2], [-9.12, -12.2]]) {
    const ring = (a, y) => octagon(u, v, a).map(([x, z]) => [x, y, z]), low = v < -20 ? LOW : u > 0 ? 4.9 : 0.3, RING = 16.58, STAGE = 19.1, r = (y) => 0.58 * (22.35 - y) / 3.25;
    if (low < 1.3) b.prism('buff', octagon(u, v, 0.92), low, 1.3, { cap: false }); if (low < 0) { b.prism('buff', octagon(u, v, 0.97), LOW, -7.1, { cap: false }); b.loft('trim', ring(0.97, -7.1), ring(0.92, -6.95)); } if (low < 1.5) b.loft('trim', ring(0.92, 1.3), ring(0.87, 1.6));
    b.prism('buff', octagon(u, v, 0.87), Math.max(1.6, low), 8, { cap: false }); b.loft('trim', ring(0.87, 8), ring(0.82, 8.35)); b.prism('buff', octagon(u, v, 0.82), 8.35, RING - 0.3, { cap: false });
    b.loft('trim', ring(0.82, RING - 0.32), ring(0.93, RING - 0.15)); b.prism('trim', octagon(u, v, 0.93), RING - 0.15, RING);
    const p = octagon(u, v, 0.68); for (let i = 0; i < 8; i++) {
      const g = side(p[i], p[(i + 1) % 8]), m = g.len / 2, c = p[i];
      face(g, [[RING, STAGE, 'buff']], [{ at: m, y: RING + 0.3, w: 0.32, h: 1.85, arch: 'pointed', depth: 0.14, reveal: 'trim', fill: 'niche' }]);
      shape(g, 'trim', [[m - 0.28, STAGE - 0.1], [m + 0.28, STAGE - 0.1], [m, STAGE + 0.4]], 0.03); b.prism('trim', circle(c[0], c[1], 0.075, 4), RING, STAGE + 0.05, { cap: false }); b.pyramid('trim', circle(c[0], c[1], 0.09, 4), STAGE + 0.05, [c[0], STAGE + 0.45, c[1]]);
    }
    b.flat('buff', p, STAGE);
    for (let i = 0; i < 7; i++) { const y = STAGE + i * 0.44, e = y + 0.44; b.loft('buff', ring(r(y), y), ring(r(e) + 0.012, e - 0.07)); b.loft('trim', ring(r(e) + 0.012, e - 0.07), ring(r(e) + 0.055, e - 0.03)); b.flat('trim', octagon(u, v, r(e) + 0.055), e - 0.03); } // crockets as small lips
    b.pyramid('trim', octagon(u, v, 0.08), 22.12, [u, 22.5, v]);
    const wide = (y) => (y < 1.3 ? 0.92 : y < 8 ? 0.87 : y < RING ? 0.82 : y < STAGE ? 0.53 : r(y)) - 0.01;
    for (const [y0, y1] of [[low, 1.3], [Math.max(low, 1.3), 8], [8, RING - 0.01], [RING, STAGE - 0.01]]) if (y1 > y0) for (const m of [-1, 1]) {
      const a = wide((y0 + y1) / 2), x = u + m * 0.02, w = v + m * 0.02;
      b.quad('buff', [x, y0, v - a], [x, y0, v + a], [x, y1, v + a], [x, y1, v - a], [-m, 0, 0]); b.quad('buff', [u - a, y0, w], [u + a, y0, w], [u + a, y1, w], [u - a, y1, w], [0, 0, -m]);
    }
    for (const m of [-1, 1]) { const a = r(STAGE) - 0.02, x = u + m * 0.02, w = v + m * 0.02; b.tri('buff', [x, STAGE, v - a], [x, STAGE, v + a], [x, 22.2, v], [-m, 0, 0]); b.tri('buff', [u - a, STAGE, w], [u + a, STAGE, w], [u, 22.2, w], [0, 0, -m]); }
    for (let y = Math.ceil(low - 0.6) + 0.6; y < 22; y++) if (Math.abs(y - RING) > 0.1) { b.flat('buff', octagon(u, v, wide(y)), y - 0.015); b.flat('buff', octagon(u, v, wide(y)), y + 0.015, -1); }
  }
  { // the vestibule behind the arches: closed on every side, inner faces inside the cells of the walls they back
    const v = -24.25, y = -3.75, B = -22.1, a = -8.14, e = 1.9, f = S(v, a, e);
    banded(b, [[DECK, y, 'buff']], f.from, f.to, ARCHES.map((u) => ({ at: f.s(u), y: DECK, w: AW, h: 3.33, arch: 'pointed', depth: 0.01, fill: null })));
    face(W(e, v, B), [[DECK, y, 'vault']]); face(E(a, v, B), [[DECK, y, 'vault']]); b.flat('vault', rectangle(a, e, v, B), y, -1); b.flat('flags', rectangle(a, e, v, B), DECK);
    const g = N(B, a, e); face(g, [[DECK, y, 'vault']]);
    for (const u of ARCHES) { const s = g.s(u); box(g, 'carved', s - 1.05, s + 1.05, DECK, -4.05, 0.05); quad(g, 'shadow', s - 0.9, s + 0.9, DECK, -4.2, 0.06); for (const m of [-1, 1]) { const x = s + m * 0.44; box(g, 'door', x - 0.42, x + 0.42, DECK + 0.02, -4.9, 0.1); quad(g, 'lead', x - 0.28, x + 0.28, -6.2, -5.1, 0.115); quad(g, 'lead', x - 0.4, x + 0.4, -4.8, -4.25, 0.08); } }
    // four steps, 0.2 m each, with iron rails in line with the piers
    const n = STEPS.v.length;
    STEPS.v.forEach((z, i) => b.box(i === n - 1 ? 'flags' : 'buff', STEPS.u0, STEPS.u1, LOW, STEPS.top[i], z, i === n - 1 ? TN : STEPS.v[i + 1], { skip: 'front' }));
    for (const u of [1.39, -1.62, -4.62, -7.64]) {
      const line = [[-24.8, DECK], [-25.6, DECK], [-25.95, DECK - 0.2]]; for (let i = 0; i < 2; i++) for (const h of [0.88, 0.45]) { const [A, B2] = [line[i], line[i + 1]]; for (const m of [-1, 1]) b.quad('iron', [u + m * 0.025, A[1] + h - 0.05, A[0]], [u + m * 0.025, B2[1] + h - 0.05, B2[0]], [u + m * 0.025, B2[1] + h, B2[0]], [u + m * 0.025, A[1] + h, A[0]], [m, 0, 0]); b.quad('iron', [u - 0.025, A[1] + h, A[0]], [u + 0.025, A[1] + h, A[0]], [u + 0.025, B2[1] + h, B2[0]], [u - 0.025, B2[1] + h, B2[0]], [0, 1, 0]); }
      for (const [z, h] of [[-24.85, 0.88], [-25.6, 0.88], [-25.95, 0.68]]) b.box('iron', u - 0.025, u + 0.025, DECK - 0.1, DECK + h, z - 0.025, z + 0.025); // (kept over the landing: a rail over the lower steps has cells of its own, which hang after a blast)
    }
  }

  // --- north range: three storeys, the top one set back behind gabled buttresses ---
  const RN = -24.8, RU = -23.8, RE = 28.6, RT = 27.8, LEDGE = 4.1, R = { roof: 7.45, top: 8.3 }, BAYS = [6.4, 11.1, 15.4, 20, 24.8], BUTT = [4.4, 8.5, 13.4, 17.5, 22.4, 27.4];
  {
    const f = N(RN, TE, RE), g = N(RU, TE, RT), base = -4.35;
    face(f, [[LOW, base, 'buff'], [base, 0.9, 'brick'], [0.9, LEDGE, 'brick']], [...BAYS.map((u) => win(u, 1.5, 1.8, 1.7, 2)), win(6.4, -3.45, 1.85, 3.2, 3, 3), win(6.4, -6, 1.7, 1.2, 3, 1, { plain: true }), win(15.4, -4.25, 1.9, 2.75, 3, 2, { heads: 1 }), win(24.8, -5.9, 1.4, 1.4, 2, 1, { plain: true }), win(24.8, -3.3, 1.85, 2.7, 3, 2)]);
    box(f, 'trim', 0, f.len, -7.25, -7.05, 0.16); box(f, 'buff', 0, f.len, LOW, -7.25, 0.13); string(f, base - 0.1, 0.12, 0.06);
    level(f, 'trim', 0, f.len, LEDGE, -1.02, 0.1); quad(f, 'trim', 0, f.len, LEDGE - 0.2, LEDGE, 0.1); level(f, 'trim', 0, f.len, LEDGE - 0.2, 0, 0.1, -1);
    face(g, [[LEDGE, R.top, 'brick']], BAYS.map((u) => win(u, 4.85, 1.8, 1.45, 2))); string(g, 7.15); parapet(g, R.roof, R.top, 0.5);
    for (const u of BUTT) { // buttress: plinth, shaft, slate-coloured gable cap running back to the upper wall
      const s = f.s(u), h = 0.35; box(f, 'buff', s - h - 0.03, s + h + 0.03, LOW, -4.6, 0.37); box(f, 'buff', s - h, s + h, -4.6, 3.4, 0.33);
      for (const y of [-3.3, -2.3, -1.3, 0.9]) box(f, 'brick', s - h - 0.005, s + h + 0.005, y, y + 0.32, 0.335);
      toothing(f, s - h, -1, -4.2, 4.2, 0, 0.24, 0.55); toothing(f, s + h, 1, -4.2, 4.2, 0, 0.24, 0.55);
      const e = 0.42, y0 = 3.35, y1 = 3.7, y2 = 4.55; box(f, 'trim', s - e, s + e, y0, y1, 0.37); shape(f, 'buff', [[s - e, y1], [s + e, y1], [s, y2]], 0.35);
      for (const m of [-1, 1]) b.quad('cap', f.p(s + m * (e + 0.05), y1 - 0.06, 0.38), f.p(s, y2 + 0.04, 0.38), f.p(s, y2 + 0.04, -1), f.p(s + m * (e + 0.05), y1 - 0.06, -1), [f.along[0] * m, 0.6, f.along[2] * m]);
      pinnacle(g, u > 27 ? 27.4 : u, 4.33, 9.2);
    }
    for (const u of [11.1, 20]) { // the two great stone bay windows
      const o = bay(f, u, 3, 2.1, 0.98, LOW, 0.75, [{ y: -6.1, h: 5.7, n: 3, up: 4, heads: 2 }]); o.ring(1.55, LOW, 0.02); o.ring(0.14, -6.62, 0.09); o.ring(0.14, -0.22, 0.08); o.ring(0.16, 0.75, 0.07);
      shield(o.sides[1], o.sides[1].len / 2, 0.42, 0.2, 0.03); b.flat('trim', o.P, 0.91);
    }
    // east end: shallow bay between two small octagonal turrets
    const l = E(RE, RN, RS), h = E(RT, RU, RS);
    for (const [v, a, e] of [[-22.4, RN, -19.2], [-12.7, -14.2, RS]]) face(E(RE, a, e), [[LOW, -3.2, 'buff'], [-3.2, 0.9, 'brick'], [0.9, LEDGE, 'brick']], [win(v, 1.5, 1.2, 1.7, 2), win(v, -2.6, 1.2, 1.8, 2)]); level(l, 'trim', 0, l.len, LEDGE, -0.82, 0.08); quad(l, 'trim', 0, l.len, LEDGE - 0.2, LEDGE, 0.08);
    face(h, [[LEDGE, R.top, 'brick']], [-22, -18, -15.4, -12.4].map((v) => win(v, 4.85, 1.3, 1.45, 2))); string(h, 7.15); parapet(h, R.roof, R.top, 0.5);
    { const v0 = -19.2, v1 = -14.2, a = l.s(v1), e = l.s(v0); const m = E(RE + 0.25, v0, v1); face(m, [[LOW, 0.6, 'buff'], [0.6, LEDGE - 0.2, 'buff']], [win(-16.7, -2.9, 4.1, 2.6, 5, 2, { bare: true }), win(-16.7, 1.2, 4.1, 2, 5, 1, { bare: true })]); // the shallow bay: a wall of its own, 0.25 m proud
      for (const x of [a, e]) cheek(l, 'buff', x, LOW, LEDGE - 0.2, 0, 0.25, x === a ? -1 : 1); level(l, 'trim', a, e, LEDGE - 0.2, 0, 0.25); for (const y of [-3.05, 1.05]) box(m, 'trim', 0, m.len, y, y + 0.14, 0.05);
      const q = h.s(v1), z = h.s(v0); block(h, 'brick', q, z, R.top - 0.2, 9.3, 0.02, -0.5); block(h, 'trim', q, z, 9.2, 9.36, 0.08, -0.55); for (let r = 0; r < 4; r++) for (let c = 0; c < 16; c++) if ((r + c) % 2) quad(h, 'buff', q + c * 0.31, q + c * 0.31 + 0.31, 7.75 + r * 0.33, 8.08 + r * 0.33, 0.03); }
    for (const v of [-19.7, -13.7]) { const o = (a) => octagon(28.22, v, a); b.prism('buff', o(0.5), LOW, 9.2, { cap: false }); for (const y of [-3.2, 0.8, 4.5, 7.2]) b.prism('trim', o(0.55), y, y + 0.16); b.prism('trim', o(0.58), 9.2, 9.4); b.prism('buff', o(0.42), 9.4, 10.1); b.prism('trim', o(0.5), 9.95, 10.1); b.pyramid('trim', o(0.42), 10.1, [28.22, 10.45, v]); }
    // south side: low wall behind the arcade, two floors of paired lights, a balcony
    const s = S(RS, CE, RE), t = S(RS, CE, RT), us = [10.7, 15.3, 19.9, 24.6];
    face(s, [[LOW, -3.6, 'buff'], [-3.6, 0.6, 'buff'], [0.6, LEDGE, 'brick']], [...us.map((u) => win(u, 1.4, 1.7, 1.6, 2)), ...[15.3, 19.9, 24.6].map((u) => win(u, -3.1, 1.8, 2.2, 3, 1, { heads: 1, plain: true })), { at: 11, y: -3.6, w: 1.8, h: 2.7, arch: 'pointed', depth: 0.35, reveal: 'trim', fill: 'door' }]);
    face(t, [[LEDGE, R.top, 'brick']], us.map((u) => win(u, 4.95, 1.7, 1.7, 2))); string(t, 4.4); string(t, 7.15); parapet(t, R.roof, R.top); b.flat('trim', rectangle(RT, RE, RS - 0.05, RU), LEDGE - 0.01); face(S(RS, TE, CE), [[5, R.top, 'brick']], [win(6.4, 6, 1.4, 1, 2, 1, { plain: true })]); parapet(S(RS, TE, CE), R.roof, R.top);
    for (const u of [13.3, 17.5, 22.4, 26.6]) pinnacle(t, u, 4.4, 9.1);
    const c = t.s(15.3); box(t, 'buff', c - 1.15, c + 1.15, 3.95, 5.15, 0.85, 0); box(t, 'trim', c - 1.22, c + 1.22, 5.1, 5.27, 0.92, 0); box(t, 'trim', c - 1.2, c + 1.2, 3.85, 4, 0.9, 0); for (const m of [-1, 1]) { box(t, 'trim', c + m * 0.85 - 0.14, c + m * 0.85 + 0.14, 3.5, 3.85, 0.7, 0); box(t, 'trim', c + m * 0.85 - 0.14, c + m * 0.85 + 0.14, 3.2, 3.5, 0.4, 0); }
    b.flat('roofing', rectangle(TE, RT, RU, RS), R.roof);
    // roof plant: a plain cream box and a louvred screen
    b.box('plant', 7.7, 12.2, R.roof, 12, -22.2, -18); b.box('gap', 12.2, 18, R.roof, 10.2, -22.2, -18, { skip: 'left' }); b.box('louvre', 12.15, 18.08, 10.1, 10.26, -22.28, -17.92, { bottom: true });
    for (const q of [N(-22.2, 12.2, 18), S(-18, 12.2, 18), E(18, -22.2, -18)]) { for (const y of spread(12, 7.5, 10.1)) quad(q, 'louvre', 0, q.len, y - 0.075, y + 0.075, 0.03); const n = Math.round(q.len / 0.5); for (let i = 0; i <= n; i++) { const x = (q.len * i) / n; box(q, 'louvre', Math.max(0, x - 0.05), Math.min(q.len, x + 0.05), 7.5, 10.15, 0.06); } }
  }

  // --- the arcade: pierced parapet, four arches and one at the end; each wall has an inner face in its own row of cells ---
  const crownAt = (f, arch, w = 0.2, t = 0.05) => { const s = f.s(arch.at), rise = Math.min(arch.h * 0.6, arch.w * 0.8), o = (g) => openingOutline({ at: s, y: arch.y + arch.h - rise, w: arch.w + g * 2, h: rise + g, arch: 'pointed' }).slice(2), A = o(0), B = o(w); for (let i = 0; i < A.length - 1; i++) b.quad('trim', f.p(...A[i], t), f.p(...B[i], t), f.p(...B[i + 1], t), f.p(...A[i + 1], t), f.out); };
  const quatrefoil = (f, s, y, r = 0.17) => { shape(f, 'leadDark', Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8, q = r * (1.12 + 0.36 * Math.cos(4 * a)); return [s + Math.cos(a) * q, y + Math.sin(a) * q]; }), 0.02); };
  const open = (f, back2, y0, top, arches, thick) => { // an open wall: front, reveals, and the face behind
    face(f, [[LOW, top, 'buff']], arches.map((o) => ({ ...o, depth: thick, fill: null, reveal: 'buff' }))); banded(b, [[y0, -0.02, 'buff']], back2.from, back2.to, arches.map((o) => ({ ...o, at: back2.s(o.at), depth: 0.01, fill: null }))); arches.forEach((o) => crownAt(f, o));
    // hidden faces along the cell lines, wherever the wall is solid, so what a blast leaves of a pier or a spandrel is closed
    const holes = arches.map((o) => { const s = f.s(o.at), pts = openingOutline({ ...o, at: s }).slice(2); return { l: s - o.w / 2, r: s + o.w / 2, pts }; });
    const reach = (h, y) => { let w = (h.r - h.l) / 2; for (let i = 0; i + 1 < h.pts.length; i++) { const [a, c] = [h.pts[i], h.pts[i + 1]]; if (a[1] <= y && c[1] > y) w = Math.abs(a[0] + ((c[0] - a[0]) * (y - a[1])) / (c[1] - a[1]) - (h.l + h.r) / 2); } return y > Math.max(...h.pts.map((q) => q[1])) ? 0 : w; }; // half width at a height
    for (const y of [-3.4, -2.4, -1.4, -0.4]) { let from = 0; for (const [a, z] of [...holes.map((h) => { const m = (h.l + h.r) / 2, w = reach(h, y + 0.02) + 0.02; return w > 0.03 ? [m - w, m + w] : null; }).filter(Boolean).sort((q, k) => q[0] - k[0]), [f.len, f.len]]) { if (a - from > 0.05) caps(f, 'buff', from, a, 0.01 - thick, -0.01, [y]); from = z; } }
    caps(f, 'buff', 0, f.len, -0.59, -0.01, [0.6]);
    const north = Math.abs(f.out[2]) > 0.5, off = north ? 0.12 : 0.2, [p0, p1] = north ? [f.from[0], f.to[0]] : [f.from[1], f.to[1]];
    for (let x = Math.ceil(Math.min(p0, p1) + off) - off; x < Math.max(p0, p1); x++) {
      const q = f.s(x), h = holes.find((o) => q > o.l - 0.03 && q < o.r + 0.03); let y = y0; if (h) { const m = (h.l + h.r) / 2; y = -2; while (y < 0.5 && reach(h, y) > Math.abs(q - m) - 0.03) y += 0.05; }
      for (const m of [-1, 1]) if (q + m * 0.015 > 0 && q + m * 0.015 < f.len) { cheek(f, 'buff', q + m * 0.015, y, 0.6, 0.01 - thick, -0.01, -m); cheek(f, 'buff', q + m * 0.015, 0.6, top - 0.1, -0.59, -0.01, -m); }
    }
  };
  {
    const y = -3.65, AS = -7.4, AE = 26.76, X = X0, f = S(AS, X, AE), e = E(AE, RS, AS), arch = (at, w) => ({ at, y, w, h: 3.55, arch: 'pointed' }), piers = [9.37, 13.38, 17.38, 22.38, 26.33]; // one cell each
    open(f, N(AS - 0.7, X, AE - 0.7), y, 1.4, [[11.38, 3.04], [15.38, 3.04], [19.88, 4.04], [24.38, 3.04]].map((q) => arch(...q)), 0.7); open(e, W(AE - 0.7, RS, AS - 0.7), y, 1.4, [arch(-9.7, 2.2)], 0.7); // (the end arch stands over one row of cells, v -10.2 to -9.2, which its haunches leave clear to walk through)
    for (const u of piers) { caps(f, 'buff', f.s(u) - 0.33, f.s(u) + 0.33, 0, 0.16, [-3.4, -2.4]); }
    { const w = S(RS, CE, 28), c = E(CE, RS, SN); for (const [q, a, z, k0, k1] of [[w, X, AE, AE - 0.7, AE], [c, AS, RS + ROOT, AS, AS - 0.7]]) { const [i, j] = [q.s(a), q.s(z)].sort((m, n) => m - n), [k, l] = [q.s(k0), q.s(k1)].sort((m, n) => m - n); box(q, 'flags', i, j, -0.02, 0.7, ROOT); box(q, 'flags', i, j, y - 0.2, y, ROOT); box(q, 'buff', k, l, LOW, 1.46, ROOT); } } // what the arcade leaves on the walls it was built against
    for (const q of [f, e]) { back(q, 'buff', 0, q.len, 0.6, 1.4, -0.6); block(q, 'trim', 0, q.len, 1.32, 1.46, 0.08, -0.65); string(q, 0.32, 0.16, 0.09); }
    for (const [a, z] of [[X, 13.38], [13.38, 17.38], [17.38, 22.38], [22.38, AE]]) for (const m of [-0.75, 0, 0.75]) quatrefoil(f, f.s((a + z) / 2 + m), 0.94); for (const v of [-10, -9.2, -8.4]) quatrefoil(e, e.s(v), 0.94);
    for (const u of piers) { const s = f.s(u), h = 0.34; box(f, 'buff', s - h, s + h, LOW, -1.6, 0.17); box(f, 'buff', s - h * 0.9, s + h * 0.9, -1.6, -0.3, 0.13); box(f, 'trim', s - h - 0.04, s + h + 0.04, -1.68, -1.55, 0.18); b.quad('trim', f.p(s - h, -0.3, 0.17), f.p(s + h, -0.3, 0.17), f.p(s + h, 0.1, 0), f.p(s - h, 0.1, 0), [f.out[0], 0.5, f.out[2]]); box(f, 'trim', s - h - 0.03, s + h + 0.03, -3.75, -3.4, 0.18); }
    b.flat('flags', rectangle(X, AE - 0.02, RS + ROOT, AS - 0.02), 0.7); b.flat('flags', rectangle(X, AE - 0.7, RS + ROOT, AS - 0.7), y); b.flat('buff', rectangle(X, AE - 0.6, RS + ROOT, AS - 0.6), -0.02, -1); // (the floor ends where the sills of the arches begin)
    for (const [a, z] of [[9.05, 13.38], [13.38, 17.38], [17.38, 22.38], [22.38, AE - 0.7]]) { // rib vaults: diagonal ribs, solid up to the level ceiling, coming down on the piers
      const v0 = -11.03, v1 = AS - 0.7, c = [(a + z) / 2, (v0 + v1) / 2]; for (const [u, v] of [[a, v0], [z, v0], [a, v1], [z, v1]]) for (let i = 0; i < 4; i++) {
        const at = (k) => { const q = Math.sin((k * Math.PI) / 8); return [u + (c[0] - u) * (1 - Math.cos((k * Math.PI) / 8)), -1.38 + 1.3 * q, v + (c[1] - v) * (1 - Math.cos((k * Math.PI) / 8))]; }, A = at(i), B = at(i + 1), l = Math.hypot(c[0] - u, c[1] - v), n = [-(c[1] - v) / l, 0, (c[0] - u) / l], e = [(c[0] - u) / l, (c[1] - v) / l];
        for (const k of [i + 0.5, i + 1]) { const p = at(k), h = [p[0] - e[0] * 0.12, p[2] - e[1] * 0.12]; b.quad('trim', ...[[p[0], p[2], -1], [p[0], p[2], 1], [...h, 1], [...h, -1]].map(([x, z, m]) => [x + n[0] * 0.06 * m, p[1] + 0.01, z + n[2] * 0.06 * m]), [0, -1, 0]); } // (hidden undersides: they end the blocks of a broken rib at the rib)
        for (const m of [-1, 1]) { const o = (p, y) => [p[0] + n[0] * 0.07 * m, y, p[2] + n[2] * 0.07 * m]; b.quad('trim', o(A, A[1]), o(B, B[1]), o(B, -0.03), o(A, -0.03), n.map((x) => x * m)); } b.quad('trim', ...[[A, -1], [A, 1], [B, 1], [B, -1]].map(([p, m]) => [p[0] + n[0] * 0.07 * m, p[1], p[2] + n[2] * 0.07 * m]), [0, -1, 0]);
      }
    }
  }

  // --- centre block ---
  const CW = -10, CS = 24.68, C = { roof: 5.1, top: 5.9 };
  {
    const e = E(CE, RS, SN), up = (v, w = 1.7, n = 3) => win(v, 1.6, w, 2.35, n, 2);
    face(e, [[LOW, -3.25, 'buff'], [-3.25, 0.62, 'brick'], [0.62, C.top, 'brick']], [up(6.6), up(2.7), up(-1.6), up(-5.6), up(-9.3, 1.2, 2), win(6.3, -2.9, 1.7, 2.6, 3, 2), win(-5.6, -2.9, 1.7, 2.6, 3, 2), { at: 10.1, y: -3.6, w: 1.8, h: 2.7, arch: 'pointed', depth: 0.35, reveal: 'trim', fill: 'door' }]);
    string(e, 4.75); parapet(e, C.roof, C.top); { const s = e.s(-7.15); box(e, 'buff', s - 0.45, s + 0.45, LOW, 1.7, 0.45); b.quad('trim', e.p(s - 0.45, 1.7, 0.47), e.p(s + 0.45, 1.7, 0.47), e.p(s + 0.45, 2.15, 0), e.p(s - 0.45, 2.15, 0), [e.out[0], 0.6, e.out[2]]); for (const m of [-1, 1]) b.tri('buff', e.p(s + m * 0.45, 1.7, 0.45), e.p(s + m * 0.45, 2.13, 0), e.p(s + m * 0.45, 1.7, 0), e.along.map((x) => x * m)); }
    for (const v of [2.7, -1.6]) { // small stone bays with sloped tops
      const o = bay(e, v, 2.5, 2.1, 0.6, LOW, 0.1, [{ y: -3, h: 2.9, n: 3, up: 2 }], { splay: 1, depth: 0.14, root: ROOT }), s = e.s(v); o.ring(0.14, -3.25, 0.06); o.ring(0.14, 0.02, 0.07);
      b.quad('cap', e.p(s - 1.25, 0.12, 0.66), e.p(s + 1.25, 0.12, 0.66), e.p(s + 1.05, 0.72, 0), e.p(s - 1.05, 0.72, 0), [e.out[0], 0.8, e.out[2]]); for (const m of [-1, 1]) b.tri('cap', e.p(s + m * 1.25, 0.12, 0.66), e.p(s + m * 1.25, 0.12, 0), e.p(s + m * 1.05, 0.72, 0), [e.along[0] * m, 0.3, e.along[2] * m]);
    }
    const r = E(CE, SN, 19.95); face(r, [[3.2, C.top, 'brick']]); parapet(r, C.roof, C.top); string(r, 4.75);
    const w = W(CW, TS, CS), pairs = [-8.5, -4.4, -0.3, 3.8, 7.9, 12, 21.8].map((v) => win(v, 1.6, 1.7, 2.1, 2, 2)); face(w, [[-3.6, C.top, 'brick']], pairs); string(w, 4.75); parapet(w, C.roof, C.top); for (const v of [-10.5, 10, 14.3, 19.4, 23.8]) box(w, 'buff', w.s(v) - 0.25, w.s(v) + 0.25, -2.8, 4.75, 0.07);
    const o = bay(w, 16.8, 3, 2.1, 0.95, -3.6, 4.6, [{ y: 1.4, h: 2.4, n: 3, up: 2 }]); o.ring(0.15, 4.45, 0.08); o.ring(0.12, 1.1, 0.06);
    const s = S(CS, CW, -0.75); face(s, [[LOW, -4.4, 'buff'], [-4.4, 0.6, 'brick'], [0.6, C.top, 'brick']], [-7.9, -3].flatMap((u) => [win(u, 1.6, 1.8, 2.1, 2, 2), win(u, -2.8, 1.8, 2.1, 2, 2)]).concat(win(-3, -6.4, 1.8, 1.4, 2))); string(s, 4.75); string(s, -4.45); parapet(s, C.roof, C.top);
    b.flat('roofing', rectangle(CW, CE, TS - 0.1, CS), C.roof);
    b.box('plant', -6, -3.4, C.roof, 6.4, 2, 5); b.box('plant', 1.2, 3.2, C.roof, 6.1, 10, 12.4);
  }
  { // porch in the patio's south-west corner, and the oriel standing on it
    const y = -3.65, U = 12.76, V = 8, e = E(U, V, AN), n = N(V, X0, U), arch = (at, w) => ({ at, y, w, h: 3.4, arch: 'pointed' });
    open(e, W(U - 0.85, V + 0.7, AN), y, 1.3, [arch(10.06, 2.48)], 0.85); open(n, S(V + 0.7, X0, U - 0.3), y, 1.3, [arch(10.675, 2.45)], 0.7);
    { const w = N(AN, CE, U), c = E(CE, RS, SN); for (const [q, a, z, k0, k1] of [[w, X0, U - 0.02, U - 0.85, U], [c, V + 0.02, AN - ROOT, V, V + 0.7]]) { const [i, j] = [q.s(a), q.s(z)].sort((m, n) => m - n), [k, l] = [q.s(k0), q.s(k1)].sort((m, n) => m - n); box(q, 'flags', i, j, -0.02, 0.7, ROOT); box(q, 'flags', i, j, y - 0.2, y, ROOT); box(q, 'buff', k, l, LOW, 1.36, ROOT); } }
    for (const q of [e, n]) { back(q, 'buff', 0, q.len, 0.6, 1.3, -0.6); block(q, 'trim', 0, q.len, 1.22, 1.36, 0.07, -0.65); string(q, 0.2, 0.14, 0.07); shield(q, q.len / 2, 0.85, 0.2, 0.03); for (const s of [0.3, q.len - 0.3]) box(q, 'buff', Math.max(0, s - 0.3), Math.min(q.len, s + 0.3), LOW, 0.1, 0.03); }
    b.flat('flags', rectangle(X0, U - 0.02, V + 0.02, AN - ROOT), 0.7); b.flat('flags', rectangle(X0, U - 0.85, V + 0.7, AN - ROOT), y); b.flat('buff', rectangle(X0, U - 0.8, V + 0.65, AN - ROOT), -0.02, -1);
    const o = bay(E(CE, RS, SN), 9.8, 3.4, 2.4, 1, 0.65, 6, [{ y: 1.7, h: 3.1, n: 3, up: 3, heads: 1 }], { root: ROOT }); o.ring(0.15, 1.4, 0.07); o.ring(0.15, 5, 0.08); o.ring(0.18, 5.86, 0.09); shield(o.sides[1], 1.2, 5.5, 0.2, 0.03);
  }

  // --- Grand Salon wing: tall stone bays between brick panels, the flat aisle in front of it ---
  {
    const SS = 26.5, SE = 28.5, AE = 27.5, roof = 3.3, top = 4.5, s = S(SS, X0, SE), e = E(SE, SN, SS), zones = [[LOW, -3.1, 'buff'], [-3.1, top, 'brick']], tall = (at) => win(at, -2.2, 1.5, 4.2, 2, 3, { heads: 1 });
    face(s, zones, [10.9, 18.3, 26].map(tall)); face(e, zones, [tall(17), tall(24.9)]); for (const q of [s, e]) { string(q, 3); parapet(q, roof, top); string(q, -3.2, 0.14, 0.07); }
    for (const [f, at, w] of [[s, 14.6, 2.9], [s, 22.1, 2.9], [e, 20.7, 4]]) { const o = bay(f, at, w, w - 0.9, 0.95, LOW, 3.3, [{ y: -2.4, h: 5, n: w > 3 ? 4 : 3, up: 4, heads: 2 }]); o.ring(0.15, -2.75, 0.08); o.ring(0.15, 2.72, 0.07); o.ring(0.16, 3.3, 0.08); b.flat('trim', o.P, 3.46); shield(o.sides[1], o.sides[1].len / 2, 3.05, 0.14, 0.03); }
    for (const u of [9.3, 12.5, 16.7, 19.9, 24.2, 28.1]) box(s, 'buff', s.s(u) - 0.3, s.s(u) + 0.3, LOW, 3, 0.12);
    const n = N(SN, X0, SE); face(n, [[0.3, top, 'brick']], spread(6, 9.6, 27.2).map((u) => win(u, 1.75, 1.6, 1, 3, 1, { plain: true }))); parapet(n, roof, top); string(n, 3); face(N(SN, AE, SE), [[LOW, 0.4, 'brick']]); b.flat('roofing', rectangle(X0, SE, SN, SS), roof);
    const a = N(AN, X0, AE), g = E(AE, AN, SN - ROOT), z2 = [[LOW, -3.2, 'buff'], [-3.2, 1.3, 'brick']]; face(a, z2, [15.2, 20, 25.3].map((u) => win(u, -2.6, 1.8, 1.8, 3, 2))); face(g, z2, [win(13.9, -2.6, 1.6, 1.8, 3, 2)]); for (const q of [a, g]) { string(q, 0.2); parapet(q, 0.4, 1.3); }
    box(a, 'buff', a.s(24), a.s(16.4), -0.55, 0.12, 0.05); for (const u of [17.6, 20.2, 22.8]) shield(a, a.s(u), -0.18, 0.2, 0.07); for (const u of [13.4, 17.6, 22.6, 27.1]) box(a, 'buff', a.s(u) - 0.25, a.s(u) + 0.25, LOW, 0.2, 0.1);
    b.flat('terrace', rectangle(X0, AE, AN, SN - ROOT), 0.4); box(n, 'terrace', n.s(AE), n.len, 0.2, 0.4, ROOT); box(n, 'brick', n.s(AE), n.s(AE - 0.55), LOW, 1.3, ROOT);
    { const c = E(CE, RS, 26.68); box(c, 'terrace', c.s(SN - ROOT), c.s(AN), 0.2, 0.4, ROOT); box(c, 'brick', c.s(AN + 0.55), c.s(AN), LOW, 1.3, ROOT); box(c, 'roofing', c.s(SS - 0.3), c.s(SN + 0.3), roof - 0.1, roof, ROOT); 
      // the ends of the Salon's own walls, from CE out to X0: brick, plinth, strings and coping, so that no slot is left between them
      for (const [v, y0, q] of [[SN + 0.55, 0.2, N(SN, CE, X0)], [SS, LOW, S(SS, CE, X0)]]) {
        const [i, j] = [c.s(v), c.s(v - 0.55)]; if (y0 < -3.1) box(c, 'buff', i, j, y0, -3.1, ROOT); box(c, 'brick', i, j, Math.max(y0, -3.1), top, ROOT);
        string(q, 3); if (y0 < -3.1) string(q, -3.2, 0.14, 0.07); block(q, 'trim', 0, q.len, top - 0.16, top + 0.02, 0.07, -0.6);
      } }
    // inside: dark panelling below the plaster, oak beams and the stone fireplace on the north wall
    const i = [9.76, 27, 17.68, 24.92], q = [S(i[2], i[0], i[1]), N(i[3], i[0], i[1]), E(i[0], i[2], i[3]), W(i[1], i[2], i[3])]; for (const f of q) { quad(f, 'oak', 0, f.len, -3.4, -1.5, 0.02); box(f, 'oak', 0, f.len, -1.55, -1.4, 0.08); }
    const h = q[0], c = h.len / 2; box(h, 'buff', c - 1.4, c + 1.4, -3.4, -0.6, 0.25); quad(h, 'shadow', c - 0.85, c + 0.85, -3.38, -1.7, 0.27); shield(h, c, -1.1, 0.25, 0.28);
  }

  // --- south tower with its five-sided bay ---
  {
    const X = -0.75, Y0 = 19.95, Y1 = 26.68, roof = 9.05, small = (at) => win(at, 6.9, 0.7, 1.5, 1, 1, { heads: 1 });
    const four = [[N(Y0, X, CE), 5, spread(3, 1, 7.1).map(small)], [W(X, Y0, Y1), 5, spread(3, 20.8, 25.9).map(small)], [E(CE, Y0, Y1), 3.2, spread(2, 20.8, 25.9).map(small)], [S(Y1, X, CE), LOW, [win(4, 6.75, 2.2, 1.6, 3, 1, { heads: 1 }), ...[0.7, 7.5].flatMap((u) => [win(u, 2, 0.8, 1.6, 1), win(u, -2, 0.8, 1.6, 1)])]]];
    for (const [f, y0, o] of four) {
      face(f, y0 < -5 ? [[y0, -3.2, 'buff'], [-3.2, 0.4, 'brick'], [0.4, 9.4, 'brick']] : [[y0, 9.4, 'brick']], o); string(f, 5.5); string(f, 8.85, 0.18, 0.12); for (const [s, m] of [[0, 1], [f.len, -1]]) { box(f, 'buff', Math.min(s, s + m * 0.55), Math.max(s, s + m * 0.55), y0, 10.4, 0.06); toothing(f, s + m * 0.55, m, Math.max(y0, -3), 8.8, 0.12, 0.35); }
      const n = Math.round(f.len / 1.5) | 1; for (let i = 0; i < n; i++) { const a = (f.len * i) / n, e = (f.len * (i + 1)) / n, t = i % 2 ? 9.75 : 10.3; block(f, 'brick', a, e, 9, t, 0.01, -0.6); block(f, 'trim', a - 0.02, e + 0.02, t - 0.04, t + 0.1, 0.06, -0.64); }
    }
    face(W(X, CS, Y1), [[LOW, 5, 'brick']]); face(E(CE, 26.4, Y1), [[LOW, 3.3, 'brick']]); b.flat('roofing', rectangle(X, CE, Y0, Y1), roof);
    const Y2 = Y1 + ROOT, P = [[1.7, Y2], [1.7, 28.1], [2.8, 29.45], [5.4, 29.45], [6.5, 28.1], [6.5, Y2]]; { const q = four[3][0]; box(q, 'buff', q.s(1.7), q.s(6.5), LOW, 6.05, ROOT); } // walls run left to right as seen from outside
    for (let i = 0; i < 5; i++) { const g = side(P[i], P[i + 1]), n = i === 2 ? 3 : 2, o = [-2.4, 1.9].map((y) => win(g.len / 2, y, g.len - 0.4, 2.3, n, 2, { bare: true, heads: 1, depth: 0.18 })); face(g, [[LOW, 0.9, 'buff'], [0.9, 6.05, 'buff']], o); for (const y of [-2.75, 0.1, 1.5, 4.5]) box(g, 'trim', 0, g.len, y, y + 0.14, 0.07); back(g, 'buff', 0, g.len, 5.1, 6.05, -0.4); block(g, 'trim', 0, g.len, 5.95, 6.12, 0.08, -0.45); if (i === 2) for (const x of [0.75, 1.85]) shield(g, x, 0.9, 0.3, 0.04); }
    b.flat('roofing', P, 5.2);
  }

  // --- west annex (two storeys) and the 1990s addition (one) ---
  {
    const X = -20, V = -29, X1 = -9.24, V1 = 4.6, roof = 0.5, top = 1.25, w = W(X, V, V1), n = N(V, X, X1), zones = [[LOW, -6.6, 'buff'], [-6.6, -3.2, 'brick'], [-3.2, top, 'brick']];
    const two = (at, a = 1.8) => [win(at, -6.1, a, 1.5, 2), win(at, -2.3, a, 1.7, 2)];
    face(w, zones, [...two(-25.6), ...two(-7), ...two(1.6)]); for (const v of [-20, -10.8, -3]) { const o = bay(w, v, 2.9, 2, 0.95, LOW, 0.4, [{ y: -6, h: 1.6, n: 3 }, { y: -2.4, h: 1.9, n: 3, heads: 1 }]); o.ring(0.14, -6.5, 0.07); o.ring(0.14, -3.6, 0.07); o.ring(0.16, 0.28, 0.08); }
    block(w, 'buff', w.s(-17.25), w.s(-12.9), LOW, -0.3, 0.33, 0); for (const v of [-28.6, -23, -8.9, 4.2]) box(w, 'buff', w.s(v) - 0.32, w.s(v) + 0.32, LOW, 0.2, 0.07); // the stone end wall the bridge meets
    face(n, zones, [win(-16.6, -6.1, 2.2, 1.7, 3), win(-16.6, -2.6, 2.2, 2, 3, 2, { heads: 1 }), ...two(-11.6, 1.1)]); for (const u of [-18.4, -14.6]) { const s = n.s(u); box(n, 'buff', s - 0.3, s + 0.3, LOW, 0.7, 0.17); block(n, 'buff', s - 0.2, s + 0.2, 0.7, 1.9, 0.15, -0.3); const p = n.p(s, 0, -0.07); b.pyramid('trim', circle(p[0], p[2], 0.32, 4, Math.PI / 4), 1.9, [p[0], 2.5, p[2]]); }
    block(n, 'buff', n.s(-14.8), n.s(-18.2), roof, 1.75, 0.03, -0.6); block(n, 'trim', n.s(-14.8), n.s(-18.2), 1.65, 1.82, 0.09, -0.65); shield(n, n.s(-16.5), 1.15, 0.26, 0.05); box(n, 'buff', n.s(-14.9), n.s(-18.1), -3.7, -2.95, 0.05); toothing(n, 0, 1, -6.6, 0.9); toothing(n, n.len, -1, -6.6, 0.9);
    box(n, 'buff', 0, n.len, LOW, -7.2, 0.18); box(w, 'buff', 0, w.len, LOW, -7.2, 0.08); // the plinth that sets the rows of cells
    const e = E(X1, V, TN + 0.9); face(e, zones, [win(-27, -2.2, 0.7, 1.1, 1), win(-27, -5.4, 0.7, 1.2, 1)]); toothing(e, e.len, -1, -6.6, 0.9); toothing(e, e.s(-25.3), 1, -6.6, 0.9, 0.6, 1);
    const s = S(V1, X, CW); face(s, [[-3.7, top, 'brick']], [-17.4, -12.8].map((u) => win(u, -2.3, 1.8, 1.7, 2))); for (const q of [w, n, e, s]) { string(q, 0.25); parapet(q, roof, top); }
    b.flat('roofing', [[X, V], [X1, V], [X1, TN + 0.9], [CW, TN + 0.9], [CW, V1], [X, V1]], roof); b.box('plant', -16.4, -13.2, roof, 1.7, -9, -5.6);
    const A = -22, ws = W(A, V1, CS), ss = S(CS, A, CW), ns = N(V1, A, X), zl = [[LOW, -6.7, 'buff'], [-6.7, -2.9, 'brick']], low = (at) => win(at, -6.2, 1.8, 1.6, 2);
    face(ws, zl, [6.8, 10.9, 15, 19.1, 23].map(low)); face(ss, zl, [-19.4, -16, -12.6].map(low)); face(ns, zl); for (const q of [ws, ss, ns]) { string(q, -4.1); parapet(q, -3.5, -2.9); } b.box('buff', A - 0.08, A + 0.2, LOW, -7.1, V1, CS + 0.02, { skip: 'right' });
    for (const v of [4.95, 8.85, 12.95, 17.05, 21.1, 24.4]) box(ws, 'buff', ws.s(v) - 0.28, ws.s(v) + 0.28, LOW, -4.1, 0.06);
    b.flat('roofing', rectangle(A, CW, V1, CS), -3.5);
  }
}

// Floors, halls and rooms. The Grand Salon, the boardroom's level and the seven storeys are known; the rest is a guess.
buildKerckhoff.interior = () => {
  const walls = [], columns = [], color = (h) => new THREE.Color(h).toArray(), F = [-7.4, -3.4, 0.6, 4.6, 7.6, 10.6];
  const line = (u0, v0, u1, v1, y0, y1, every = 5) => { // a wall with a 1.5 m doorway in every stretch, solid over the doors
    const l = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.round(l / every)), at = (t) => [u0 + ((u1 - u0) * t) / l, v0 + ((v1 - v0) * t) / l];
    for (let i = 0; i < n; i++) { const a = (l * i) / n, e = (l * (i + 1)) / n, m = (a + e) / 2; walls.push([...at(a), ...at(m - 0.8), y0, y1], [...at(m + 0.8), ...at(e), y0, y1]); if (y1 - y0 > 2.5) walls.push([...at(m - 0.8), ...at(m + 0.8), y0 + 2, y1]); }
  };
  const solid = (...w) => walls.push(w), B = LOW + 0.1;
  // the inner leaf of the outside walls, one row of cells in: windows are set back into the first
  const N1 = -23.7, T1 = 13.6;
  solid(1.4, -21.7, -7.6, -21.7, B, -3.5); solid(3.4, N1, 27.4, N1, B, 4.5); solid(-8.6, N1, 2.4, N1, -3.4, T1); solid(-8.6, N1, -8.6, -12.7, 0.6, T1); solid(2.4, N1, 2.4, -12.7, 7.6, T1); solid(-8.6, -12.7, 2.4, -12.7, 4.6, T1);
  solid(3.4, -22.7, 26.4, -22.7, 4.6, 6.6); solid(27.4, N1, 27.4, -12.7, B, 4.5); solid(26.4, -22.7, 26.4, -12.7, 4.6, 6.6); solid(8.4, -12.7, 27.4, -12.7, B, 6.6); solid(3.4, -12.7, 8.4, -12.7, 4.6, 6.6);
  solid(7.4, -11, 7.4, 24, B, 4.6); solid(-8.6, -11, -8.6, 23.3, 0.6, 4.6); solid(-8.6, 5, -8.6, 23.3, -3.4, 4.6); solid(-8.6, 23.3, 0.4, 23.3, B, 4.6);
  solid(0.4, 21.3, 0.4, 25.3, B, 8.6); solid(0.4, 25.3, 7.4, 25.3, B, 8.6); solid(7.4, 21.3, 7.4, 25.3, B, 8.6); solid(0.4, 21.3, 7.4, 21.3, 4.6, 8.6); solid(2.9, 28.3, 5.3, 28.3, B, 4.6);
  solid(-18.6, -27.7, -18.6, 4.2, B, -0.4); solid(-18.6, -27.7, -10.6, -27.7, B, -0.4); solid(-10.6, -27.7, -10.6, -24, B, -0.4); solid(-20.6, 6.3, -20.6, 23.3, B, -4.4); solid(-20.6, 23.3, -9, 23.3, B, -4.4); solid(-20.6, 6.3, -19, 6.3, B, -4.4); solid(-18.6, 3.3, -11, 3.3, -3.4, -0.4);
  solid(9.4, 17.3, 27.4, 17.3, -3.4, 2.6); solid(9.4, 25.3, 27.4, 25.3, -3.4, 2.6); solid(9.4, 17.3, 9.4, 25.3, -3.4, 2.6); solid(27.4, 17.3, 27.4, 25.3, -3.4, 2.6); solid(9.4, 13.3, 26.4, 13.3, -3.4, -0.4); solid(26.4, 13.3, 26.4, 15.3, -3.4, -0.4);
  // tower: lobby, then rooms round a central stair on every floor
  for (const y of [-7.4, -3.4, 0.6, 7.6, 10.6]) { const top = { '-7.4': -4.4, '-3.4': -0.4, 0.6: 3.6, 7.6: 9.6, 10.6: 13.6 }[y]; line(-7.6, -17.7, 1.4, -17.7, y, top, 4.5); if (y !== -7.4) for (const u of [-5.6, 0.4]) solid(u, -22.7, u, -18.7, y, top); solid(-6.6, -16.7, -6.6, -12.7, y, top); solid(0.4, -16.7, 0.4, -12.7, y, top); }
  solid(8.4, -20.7, 17.4, -20.7, 7.6, 9.6); solid(9.4, -19.7, 9.4, -19.7, 7.6, 11.6); // inside the roof plant
  // north range: the two-storey hall below, offices either side of a corridor above
  for (const y of [-7.4, -3.4]) line(4.4, -16.7, 26.4, -16.7, y, y + 3, 5.5); for (const u of [8.4, 13.4, 17.4, 22.4]) { columns.push([u, -20.7, B, -0.4]); for (const y of [-7.4, -3.4]) solid(u, -15.7, u, -13.7, y, y + 3); }
  for (const [y, top] of [[0.6, 3.6], [4.6, 6.6]]) { for (const v of [-18.7, -15.7]) line(3.4, v, 26.4, v, y, top, 4.6); for (const u of [8.4, 13.4, 17.4, 22.4]) { solid(u, -22.7, u, -19.7, y, top); solid(u, -14.7, u, -13.7, y, top); } }
  // centre block: corridor between rooms, the gallery on the patio side of the second floor
  for (const [y, top] of [[-7.4, -4.4], [-3.4, -0.4], [0.6, 4.6]]) {
    for (const u of [-2.6, 0.4]) line(u, -10, u, 19, y, top); for (const v of [-6.7, -1.7, 3.3, 8.3, 13.3, 18.3]) { solid(-8.6, v, -3.6, v, y, top); if (y !== -3.4 || v < -5 || v > 5) solid(1.4, v, 7.4, v, y, top); }
    for (const v of [22.3]) line(-7.6, v - 2, -0.6, v - 2, y, top); columns.push([4.4, 0.3, y, top], [4.4, 22.3, y, top], [4.4, -9.7, y, top]);
  }
  // annex and addition
  for (const y of [-7.4, -3.4]) { line(-13.6, -26.7, -13.6, 3.3, y, y + 3); for (const v of [-22.7, -17.7, -12.7, -7.7, -2.7]) { solid(-17.6, v, -14.6, v, y, y + 3); if (v > -8) solid(-12.6, v, -9.6, v, y, y + 3); } solid(-9.6, -11, -9.6, 4, y, y + 3); }
  line(-15.6, 5.3, -15.6, 22.3, -7.4, -4.4); for (const v of [9.3, 14.3, 18.3]) { solid(-19.6, v, -16.6, v, -7.4, -4.4); solid(-14.6, v, -9.6, v, -7.4, -4.4); }
  // the Salon's beams, and its wooden gallery with a stair at the west end; the aisle's rooms
  for (const u of [12.4, 15.4, 18.4, 21.4, 24.4]) solid(u, 18.3, u, 24.3, 1.6, 2.6); solid(10.4, 18.3, 10.4, 24.3, -0.4, 0.6); solid(11.4, 18.3, 11.4, 24.3, -0.4, 0.6); columns.push([11.4, 20.3, -3.4, -0.4], [11.4, 23.3, -3.4, -0.4]); for (let i = 0; i < 3; i++) columns.push([12.4 + i, 18.3, -3.4, -1.4 - i]);
  for (const u of [14.4, 19.4, 23.4]) solid(u, 14.3, u, 14.8, -3.4, -0.4);
  // stairs: solid flights, one cell a tread
  const flight = (u, v, du, y, n) => { for (let i = 0; i < n; i++) columns.push([u + du * i, v, y, y + i + 1], [u + du * i, v + 1, y, y + i + 1]); };
  for (const [y, n] of [[-7.4, 4], [-3.4, 4], [0.6, 4], [4.6, 3], [7.6, 3]]) flight(-5.4, -15.7, 1, y, n); for (const y of [-7.4, -3.4]) flight(4.4, -5.7, 1, y, 3);
  const halls = [
    [4.4, -22.7, 26.4, -17.7, -4.4, -3.4], // the first-floor hall behind the great bays
    [10.4, 18.3, 26.4, 24.3, -0.4, 0.6], [9, 12.8, 28, 26.2, 0.6, 1.6], // Grand Salon
    [-7.6, -22.7, 1.4, -18.7, 6.6, 7.6], // KH 417
    [-9, -10.5, 8.5, 24, 3.6, 4.6], [1, 22, 7, 25, 6.6, 7.6], // centre block and south tower
    ...[-4.4, -0.4, 3.6, 6.6, 9.6].map((y) => [-5.6, -15.7, -0.6, -13.7, y, y + 1]), ...[-4.4, -0.4].map((y) => [4.4, -5.7, 6.4, -3.7, y, y + 1]),
  ];
  return { floors: F, walls, columns, halls, floorColor: color('#8A6238'), wallColor: color('#E3D2A6') };
};

// The surveyed ground was filled in under the building as a slope from the lane up to the patio. Below the first floor it is dug
// out level; behind the patio walls it stays, one row of cells inside them. Under the steps it stays below the treads.
buildKerckhoff.grade = (u, v, h) => {
  const inside = (a, e, c, g, [w, x, n, s]) => Math.min((u - a - w) / 0.6, (e - x - u) / 0.6, (v - c - n) / 0.6, (g - s - v) / 0.6);
  const k = Math.max(0, Math.min(1, Math.max(inside(-22, -9, 4.6, 24.75, [0, 0, 0, 0]), inside(-20, -9.15, -29, 5.4, [0, 0, 0, 0]), inside(-10.6, 28.6, -24.9, -11.25, [0, 1, 0, u > 8.3 ? 1 : -2]), inside(-10.6, 8.85, -12.4, 26.75, [0, 1, 0, u > -0.75 ? 1 : 2]))));
  if (k > 0) return Math.min(h, h + (-7.65 - h) * k);
  if (u > 9.3 && ((v > -11 && v < -7.8 && u < 26.9) || (v > 12.4 && v < 26 && u < 27.3))) return -3.75; // arcade and Salon
  if (u > -9 && u < 2.6 && v > -28.6 && v < -24) return STEPS.foot;
  return h;
};
