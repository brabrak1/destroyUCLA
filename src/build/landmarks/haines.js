// Haines Hall: two gabled pavilions joined by a long flat-roofed range, with a low lecture hall on the Royce side.
// Sources and guesses: research/way-422876570.md. Local metres: u east, v south, y absolute. The quad front faces south (+v).
import * as THREE from 'three';
import { KIND } from '../mesh.js';
import { circle, rectangle, spread } from '../kit.js';
import { wall, banded, stripes } from '../kit-walls.js';
import { builderFor } from '../buildings.js';

// Cell lines lie at u k.25, v k.12 and y k.5 (set by the cornices of the lecture hall and the north annex, and by LOW, each less 2 cm); every wall
// stands 2 cm inside its cell, so window recesses stay in the wall's own row and flat trim falls in the next one.
const LOW = -2.5, BASE = 3.2, FLOOR = 1.5, EAVES = 17.85, RIDGE = 21.05, LINK = 15.5, ANNEX = 11.2, HALL = 7.4;
const SP = { w: -19.73, e: 19.23, n: 26.14, s: 44.1 }, NP = { w: -18.73, e: 19.23, n: -40.86, s: -23.9 }, LK = { w: -3.73, e: 16.23 }, AN = { w: -15.73, e: 16.23, n: -43.74 };
const HL = [[-26.61, -3.86], [-23.6, -3.86], [-21, -8.86], [LK.w, -8.86], [LK.w, 12.1], [-21, 12.1], [-23.6, 7.1], [-26.61, 7.1]];
const DOOR = 4.95, STEPS = { n: 12, run: 0.31, low: -0.4, half: 2.7 }; // the fifth of the seven front arches, where the mapped steps are
const COLORS = {
  buff: ['stone', '#D8C6A4'], carved: ['stone', '#BFA880'], band: ['brick', '#A3665A'], pane: ['plain', '#465668'], bars: ['plain', '#D9D2C2'], doors: ['plain', '#4A3A30'], step: ['brick', '#97604F'],
};

const LETTERS = { H: [[0, 0, 0, 5], [3, 0, 3, 5], [0, 2.5, 3, 2.5]], A: [[0, 0, 1.5, 5], [1.5, 5, 3, 0], [0.7, 2, 2.3, 2]], I: [[1.5, 0, 1.5, 5]], N: [[0, 0, 0, 5], [0, 5, 3, 0], [3, 0, 3, 5]], E: [[0, 0, 0, 5], [0, 5, 3, 5], [0, 2.5, 2.4, 2.5], [0, 0, 3, 0]], S: [[3, 5, 0, 5], [0, 5, 0, 2.5], [0, 2.5, 3, 2.5], [3, 2.5, 3, 0], [3, 0, 0, 0]], L: [[0, 0, 0, 5], [0, 0, 3, 0]] };

const side = (from, to, s = (x) => x) => { // s runs left to right as seen from outside, t out of the wall
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]), dx = (to[0] - from[0]) / len, dz = (to[1] - from[1]) / len;
  return { from, to, len, s, along: [dx, 0, dz], out: [-dz, 0, dx], p: (a, y, t = 0) => [from[0] + dx * a - dz * t, y, from[1] + dz * a + dx * t, a, y] };
};
const N = (v, a, b) => side([b, v], [a, v], (u) => b - u), S = (v, a, b) => side([a, v], [b, v], (u) => u - a);
const E = (u, a, b) => side([u, b], [u, a], (v) => b - v), W = (u, a, b) => side([u, a], [u, b], (v) => v - a);

export function buildHaines(mesh, d) {
  mesh.layers.brick.color = new THREE.Color('#BA8673'); mesh.layers.roof.color = new THREE.Color('#B07866'); mesh.layers.gravel.color = new THREE.Color('#A3A395');
  for (const [name, [kind, hex]] of Object.entries(COLORS)) { const c = new THREE.Color(hex); mesh.layers[name] = { triangle: (...a) => mesh.triangle(...a.slice(0, 6), KIND[kind], c) }; }
  const b = builderFor(mesh, d);

  // --- small parts, all placed on a side ---
  const quad = (f, layer, s0, s1, y0, y1, t) => b.quad(layer, f.p(s0, y0, t), f.p(s1, y0, t), f.p(s1, y1, t), f.p(s0, y1, t), f.out);
  const box = (f, layer, s0, s1, y0, y1, t1, t0 = 0) => {
    quad(f, layer, s0, s1, y0, y1, t1);
    for (const [s, k] of [[s0, -1], [s1, 1]]) b.quad(layer, f.p(s, y0, t0), f.p(s, y0, t1), f.p(s, y1, t1), f.p(s, y1, t0), f.along.map((v) => v * k));
    for (const [y, k] of [[y0, -1], [y1, 1]]) b.quad(layer, f.p(s0, y, t0), f.p(s1, y, t0), f.p(s1, y, t1), f.p(s0, y, t1), [0, k, 0]);
  };
  const shape = (f, layer, pts, t) => { for (const q of THREE.ShapeUtils.triangulateShape(pts.map(([x, y]) => new THREE.Vector2(x, y)), [])) b.tri(layer, ...q.map((i) => f.p(pts[i][0], pts[i][1], t)), f.out); };
  const arch = (f, s, y, r0, r1, n, layers, t = 0.04) => {
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI, e = ((i + 1) / n) * Math.PI, q = (r, g) => f.p(s - Math.cos(g) * r, y + Math.sin(g) * r, t); b.quad(layers[i % layers.length], q(r0, a), q(r1, a), q(r1, e), q(r0, e), f.out); }
  };
  const disc = (f, s, y, r, t) => { shape(f, 'buff', circle(s, y, r, 12), t); shape(f, 'carved', circle(s, y, r * 0.72, 8), t + 0.015); quad(f, 'buff', s - r * 0.7, s + r * 0.7, y - 0.04, y + 0.04, t + 0.03); quad(f, 'buff', s - 0.04, s + 0.04, y - r * 0.7, y + r * 0.7, t + 0.03); };
  const lozenges = (f, s0, s1, y0, y1, t) => { // patterned brick and stone panel
    quad(f, 'band', s0, s1, y0, y1, t); const n = Math.max(2, Math.round((s1 - s0) / 0.42)), m = (y1 - y0) > 0.7 ? 2 : 1, w = (s1 - s0) / n / 2, h = (y1 - y0) / m / 2;
    for (const s of spread(n, s0, s1)) for (const y of spread(m, y0, y1)) shape(f, 'buff', [[s - w * 0.8, y], [s, y - h * 0.8], [s + w * 0.8, y], [s, y + h * 0.8]], t + 0.015);
  };
  const half = (f, layer, s, y0, y1, r) => { // the front of a column standing against a pier, with its capital and foot
    const pts = [[-1.05, 0], [-0.65, 0.36], [-0.26, 0.7], [0.26, 0.7], [0.65, 0.36], [1.05, 0]].map(([x, z]) => [s + x * r, z * r]);
    for (let i = 0; i < 5; i++) { const [[a, c], [e, g]] = [pts[i], pts[i + 1]], l = Math.hypot(e - a, g - c); b.quad(layer, f.p(a, y0, c), f.p(e, y0, g), f.p(e, y1, g), f.p(a, y1, c), f.out.map((o, k) => (o * (e - a) - f.along[k] * (g - c)) / l)); }
    box(f, 'carved', s - r * 1.4, s + r * 1.4, y1 - 0.5, y1, r); box(f, 'carved', s - r * 1.3, s + r * 1.3, y0, y0 + 0.25, r);
  };
  const cornice = (f, y1, tiled) => { // brick dentils between stone courses under the eaves
    quad(f, 'buff', 0, f.len, y1 - 1, y1 - 0.88, 0.04); quad(f, 'band', 0, f.len, y1 - 0.88, y1 - 0.4, 0.03);
    const n = Math.round(f.len / 0.7); for (const s of spread(n, 0, f.len)) quad(f, 'buff', s - 0.16, s + 0.16, y1 - 0.84, y1 - 0.42, 0.05);
    box(f, tiled ? 'roof' : 'buff', 0, f.len, y1 - 0.38, y1 - 0.02, tiled ? 0.35 : 0.12);
  };

  // --- openings ---
  const G = { barLayer: 'bars', fill: 'pane', reveal: 'brick', barWidth: 0.035 };
  const low = (at) => ({ ...G, at, y: 4.1, w: 1.2, h: 2.4, depth: 0.25, bars: { across: 2, up: 3 } });
  const mid = (at) => ({ ...G, at, y: 8.1, w: 1.2, h: 2.5, arch: 'round', depth: 0.25, bars: { across: 2, up: 2 } });
  const high = (at) => ({ ...G, at, y: 12.95, w: 1.2, h: 2.85, arch: 'round', depth: 0.4, bars: { across: 2, up: 3 } });
  const attic = (at) => ({ ...G, at, y: 12.7, w: 0.85, h: 1.55, depth: 0.4, bars: { across: 2, up: 2 } });
  const cellar = (at) => ({ ...G, at, y: 1.8, w: 1.15, h: 1, depth: 0.4, reveal: 'buff', bars: { across: 2 } });
  const crown = (f, o) => arch(f, o.at, o.y + o.h - o.w / 2, o.w / 2, o.w / 2 + 0.28, 6, ['band']);
  // One arch of the long fronts: a shallow recess under a banded arch, with two windows above two, or a door
  const R = 1.95, SPRING = 9.72, FOOT = 3.35;
  const bays = (f, centres, { top, upper, door = null }) => {
    const at = centres.map(f.s), big = at.map((s) => ({ at: s, y: FOOT, w: 2 * R, h: SPRING + R - FOOT, arch: 'round', depth: 0.2, fill: null, reveal: 'brick' }));
    const rows = at.flatMap((s) => (upper === high ? [-1.28, 1.28] : [-1.15, 0, 1.15]).map((k) => upper(s + k)));
    const isDoor = (i) => door !== null && centres[i] === door, cellars = at.flatMap((s, i) => (isDoor(i) ? [] : [cellar(s - 1.05), cellar(s + 1.05)]));
    banded(b, [[LOW, BASE, 'buff'], [BASE, 12.4, 'brick'], [12.4, top, 'brick']], f.from, f.to, [...cellars, ...big, ...rows]);
    if (upper === high) rows.forEach((o) => crown(f, o));
    stripes(b, 'buff', f.from, f.to, [4.15, 5.1, 6.05, 7, 7.95, 9.2], 0.42, big); for (const [a, e] of door === null ? [[0, f.len]] : [[0, f.s(door) - 1.65], [f.s(door) + 1.65, f.len]]) box(f, 'buff', a, e, BASE - 0.1, BASE + 0.1, 0.08); quad(f, 'band', 0, f.len, 12.36, 12.6, 0.04);
    at.forEach((s, i) => {
      arch(f, s, SPRING, R, R + 0.45, 13, ['buff', 'band']); const inner = isDoor(i) ? [mid(s - 1.05), mid(s + 1.05)] : [low, mid].flatMap((o) => [o(s - 1.05), o(s + 1.05)]);
      const o = s - R, back = side(f.p(o, 0, -0.2).filter((_, k) => k === 0 || k === 2), f.p(s + R, 0, -0.2).filter((_, k) => k === 0 || k === 2));
      wall(b, 'brick', back.from, back.to, FOOT, SPRING + R, inner.map((q) => ({ ...q, at: q.at - o })));
      disc(back, R, 10.98, 0.42, 0.02); for (const k of [-1.05, 1.05]) { lozenges(back, R + k - 0.6, R + k + 0.6, 6.85, 7.85, 0.02); if (!isDoor(i)) lozenges(back, R + k - 0.6, R + k + 0.6, 3.5, 3.95, 0.02); }
      if (!isDoor(i)) for (const y of [4.15, 5.1, 6.05]) for (const [a, e] of [[0, 0.3], [1.5, 2.4], [3.6, 3.9]]) quad(back, 'buff', a, e, y, y + 0.42, 0.02);
      quad(back, 'carved', 1.52, 2.38, 9.3, 9.72, 0.03); for (const k of [-1, 1]) quad(f, 'carved', s + (k > 0 ? R : -R - 0.45), s + (k > 0 ? R + 0.45 : -R), SPRING - 0.42, SPRING, 0.05);
      if (isDoor(i)) portal(f, s);
    });
  };
  // Carved stone frame round dark double doors
  const portal = (f, s, y0 = FLOOR) => {
    box(f, 'carved', s - 1.65, s - 1, y0, 5.75, 0.14); box(f, 'carved', s + 1, s + 1.65, y0, 5.75, 0.14); box(f, 'carved', s - 1.65, s + 1.65, 5.1, 5.75, 0.15); box(f, 'buff', s - 1.8, s + 1.8, 5.75, 6.3, 0.18); box(f, 'buff', s - 1.95, s + 1.95, 6.3, 6.6, 0.3);
    quad(f, 'doors', s - 1, s + 1, y0, 5.1, 0.04); for (const k of [-0.5, 0.5]) quad(f, 'pane', s + k - 0.32, s + k + 0.32, y0 + 0.9, y0 + 2.1, 0.06); for (const x of spread(4, s - 0.95, s + 0.95)) quad(f, 'pane', x - 0.18, x + 0.18, 3.95, 4.95, 0.06);
    for (const k of [-1, 1]) box(f, 'doors', s + k * 2.55 - 0.13, s + k * 2.55 + 0.13, 4.2, 4.8, 0.25);
  };

  // --- a gabled end: three tall arches (with columns, or separate) and a rose under the gable ---
  const gableEnd = (f, m, columns) => {
    const s = f.s(m), H = f.len / 2, step = columns ? 2.45 : 3, w = columns ? 2 : 1.9, three = [-step, 0, step].map((k) => s + k), two = [s - 6.95, s + 6.95], SP2 = 9.7;
    const tall = three.map((at) => ({ at, y: FOOT, w, h: SP2 + w / 2 - FOOT, arch: 'round', depth: 0.45, fill: null, reveal: columns ? 'buff' : 'brick' })), flank = two.flatMap((x) => [low(x), mid(x)]).map((o) => ({ ...o, depth: 0.4 })), up = [...three, ...two].map(high);
    banded(b, [[LOW, BASE, 'buff'], [BASE, 12.4, 'brick'], [12.4, EAVES, 'brick']], f.from, f.to, [...[...three, ...two].map(cellar), ...tall, ...flank, ...up]);
    [...up, ...two.map(mid)].forEach((o) => crown(f, o)); stripes(b, 'buff', f.from, f.to, [4.4, 5.6], 0.45, [...tall, ...flank]); box(f, 'buff', 0, f.len, BASE - 0.1, BASE + 0.1, 0.08);
    for (const x of two) { lozenges(f, x - 0.6, x + 0.6, 6.75, 7.85, 0.03); disc(f, x, 16.75, 0.4, 0.04); }
    tall.forEach((o) => {
      const q = (x) => { const p = f.p(x, 0, -0.45); return [p[0], p[2]]; }, back = side(q(o.at - w / 2), q(o.at + w / 2)); // the windows at the back of each arch
      wall(b, 'brick', back.from, back.to, FOOT, SP2 + w / 2, [{ ...low(w / 2), w: 1.3, depth: 0.12 }, { ...mid(w / 2), w: 1.3, depth: 0.12 }]);
      lozenges(back, w / 2 - 0.65, w / 2 + 0.65, 6.75, 7.85, 0.02); arch(f, o.at, SP2, w / 2, w / 2 + (columns ? 0.42 : 0.5), 11, columns ? ['buff'] : ['buff', 'band'], 0.05);
    });
    if (columns) for (const k of [-step / 2, step / 2]) { quad(f, 'buff', s + k - 0.225, s + k + 0.225, FOOT, SP2, 0.02); half(f, 'buff', s + k, FOOT, SP2, 0.3); }
    lozenges(f, s - 5.2, s + 5.2, 11.75, 12.3, 0.03); for (const y of [11.6, 12.3]) box(f, 'band', s - 5.3, s + 5.3, y, y + 0.14, 0.08);
    b.tri('brick', f.p(s - H, EAVES), f.p(s + H, EAVES), f.p(s, RIDGE), f.out); disc(f, s, 17.75, 0.95, 0.05);
    const k = (RIDGE - EAVES) / H, y = (x) => RIDGE - k * Math.abs(x - s); // stone course under the tiles, small arches below it
    for (const e of [-1, 1]) for (const [lo, hi, layer, t] of [[-0.42, -0.08, 'band', 0.07], [-0.55, -0.42, 'buff', 0.08]]) b.quad(layer, f.p(s + e * H, y(s + H) + lo, t), f.p(s, RIDGE + lo, t), f.p(s, RIDGE + hi, t), f.p(s + e * H, y(s + H) + hi, t), f.out);
    for (const x of spread(12, s - 5.4, s + 5.4)) arch(f, x, y(x) - 1.35, 0.26, 0.42, 5, ['buff', 'band'], 0.05);
  };
  const pavilion = (p) => { // tiled roof, closed underneath
    const c = (p.n + p.s) / 2, o = 0.5, k = (RIDGE - EAVES) / ((p.s - p.n) / 2), lo = EAVES - k * o, L = Math.hypot(p.s - c + o, RIDGE - lo), a = p.w - 0.4, e = p.e + 0.4;
    for (const [v, m] of [[p.s + o, 1], [p.n - o, -1]]) {
      b.quad('roof', [a, lo + 0.12, v, a, 0], [e, lo + 0.12, v, e, 0], [e, RIDGE + 0.12, c, e, L], [a, RIDGE + 0.12, c, a, L], [0, 1, m * k]);
      // the underside only where it overhangs: behind the walls it would show as pale stripes in the roof's blocks after a blast
      const y = (q) => RIDGE - 0.04 - k * Math.abs(q - c), under = (u0, u1, v0, v1) => b.quad('buff', [u0, y(v0), v0, u0, v0], [u1, y(v0), v0, u1, v0], [u1, y(v1), v1, u1, v1], [u0, y(v1), v1, u0, v1], [0, -1, 0]);
      under(a, e, v, v - m * o); under(a, p.w, v - m * o, c); under(p.e, e, v - m * o, c);
    }
    for (const [v, m] of [[p.s + o, 1], [p.n - o, -1]]) { b.quad('roof', [a, lo - 0.04, v, a, 0], [e, lo - 0.04, v, e, 0], [e, lo + 0.12, v, e, 0.2], [a, lo + 0.12, v, a, 0.2], [0, 0, m]); for (const [u, q] of [[a, -1], [e, 1]]) b.quad('roof', [u, lo - 0.04, v], [u, RIDGE - 0.04, c], [u, RIDGE + 0.12, c], [u, lo + 0.12, v], [q, 0, 0]); }
  };

  // --- south pavilion, on the quad ---
  const front = S(SP.s, SP.w, SP.e), sevens = Array.from({ length: 7 }, (_, i) => -0.25 + (i - 3) * 5.2);
  bays(front, sevens, { top: EAVES, upper: high, door: sevens[4] }); cornice(front, EAVES);
  [...'HAINES HALL'].forEach((ch, i) => { // plain strokes: x0, y0, x1, y1 on a 3 by 5 letter
    for (const [x0, y0, x1, y1] of LETTERS[ch] ?? []) { const l = Math.hypot(x1 - x0, y1 - y0), k = 0.038, n = [(-(y1 - y0) / l) * 0.013, ((x1 - x0) / l) * 0.013], q = (x, y, m) => front.p(front.s(DOOR + 1.72) + i * 0.165 + x * k + n[0] * m, 2.5 + y * k + n[1] * m, 0.03); b.quad('doors', q(x0, y0, -1), q(x1, y1, -1), q(x1, y1, 1), q(x0, y0, 1), front.out); }
  });
  gableEnd(E(SP.e, SP.n, SP.s), 35.12, true); gableEnd(W(SP.w, SP.n, SP.s), 35.12, false); pavilion(SP);
  const sb = N(SP.n, SP.w, LK.w); bays(sb, [-17, -11.75, -6.5], { top: EAVES, upper: high }); cornice(sb, EAVES);
  // --- north pavilion, the same turned round, with the annex along its north side ---
  gableEnd(E(NP.e, NP.n, NP.s), -32.38, true); gableEnd(W(NP.w, NP.n, NP.s), -32.38, false); pavilion(NP);
  const ns = S(NP.s, NP.w, LK.w); bays(ns, [-16, -11.2, -6.4], { top: EAVES, upper: high }); cornice(ns, EAVES);
  const nb = N(NP.n, NP.w, NP.e), an = N(AN.n, AN.w, AN.e), row = (f, n, a, e, ...os) => spread(n, a, e).flatMap((s) => os.map((o) => o(s)));
  { const o = row(nb, 14, 0.4, nb.len - 0.4, high); banded(b, [[LOW, ANNEX, 'brick'], [ANNEX, EAVES, 'brick']], nb.from, nb.to, o); o.forEach((q) => crown(nb, q)); cornice(nb, EAVES); }
  { const o = row(an, 12, 0.4, an.len - 0.4, cellar, low, mid); banded(b, [[LOW, BASE, 'buff'], [BASE, ANNEX, 'brick']], an.from, an.to, o); stripes(b, 'buff', an.from, an.to, [4.4, 5.6], 0.45, o); cornice(an, ANNEX); quad(an, 'buff', 0, an.len, LOW, 0.5, 0.02); }
  for (const f of [E(AN.e, AN.n, NP.n), W(AN.w, AN.n, NP.n)]) banded(b, [[LOW, BASE, 'buff'], [BASE, ANNEX, 'brick']], f.from, f.to);
  b.flat('gravel', rectangle(AN.w, AN.e, AN.n, NP.n), ANNEX);
  // --- the long range between them ---
  const le = E(LK.e, NP.s, SP.n), nines = Array.from({ length: 9 }, (_, i) => 1.12 + (i - 4) * 5.4); bays(le, nines, { top: LINK, upper: attic, door: nines[4] }); cornice(le, LINK, true);
  shape(le, 'buff', [[le.s(1.12) - 1.9, 6.6], [le.s(1.12) + 1.9, 6.6], [le.s(1.12), 7.7]], 0.12);
  for (const [a, e, c] of [[NP.s, -8.86, [-19.9, -14.4]], [12.1, SP.n, [16.1, 21.6]]]) { const f = W(LK.w, a, e); bays(f, c, { top: LINK, upper: attic }); cornice(f, LINK, true); }
  { const f = W(LK.w, -8.86, 12.1), o = [...row(f, 7, 0.5, f.len - 0.5, mid), ...row(f, 14, 0.5, f.len - 0.5, attic)]; banded(b, [[LOW, HALL, 'brick'], [HALL, 12.4, 'brick'], [12.4, LINK, 'brick']], f.from, f.to, o); o.filter((q) => q.arch).forEach((q) => crown(f, q)); cornice(f, LINK, true); }
  b.flat('gravel', rectangle(LK.w, LK.e, NP.s, SP.n), LINK);
  for (const f of [S(NP.s, LK.e, NP.e), N(SP.n, LK.e, SP.e)]) { banded(b, [[LOW, BASE, 'buff'], [BASE, EAVES, 'brick']], f.from, f.to); cornice(f, EAVES); }
  for (const f of [S(NP.s, LK.w, LK.e), N(SP.n, LK.w, LK.e)]) wall(b, 'brick', f.from, f.to, LINK - 0.05, EAVES); // above the flat roof
  // --- lecture hall ---
  for (let i = 0; i < HL.length; i++) {
    const p = HL[i], q = HL[(i + 1) % HL.length]; if (p[0] === LK.w && q[0] === LK.w) continue; const f = side(q, p), n = Math.floor(f.len / 3.4); // the outline runs clockwise from above, the outside on its left
    banded(b, [[LOW, 1.9, 'buff'], [1.9, HALL, 'brick']], f.from, f.to, n && f.len > 6 ? spread(n, 0.3, f.len - 0.3).map((at) => ({ ...low(at), y: 2.6, depth: 0.4 })) : []); if (f.len > 1) cornice(f, HALL);
    if (i === HL.length - 1) quad(f, 'buff', 0, f.len, LOW, 1.5, 0.02);
  }
  b.flat('roof', HL, HALL);

  // --- brick steps up to the front door, between low side walls ---
  const v = (i) => SP.s + (STEPS.n - i) * STEPS.run, rise = (FLOOR - STEPS.low) / STEPS.n;
  for (let i = 1; i <= STEPS.n; i++) b.box(i > STEPS.n - 3 ? 'buff' : 'step', DOOR - STEPS.half, DOOR + STEPS.half, LOW, STEPS.low + i * rise, i === STEPS.n ? SP.s : v(i), v(i - 1), { skip: 'back left right' });
  for (const m of [-1, 1]) { const u = DOOR + m * (STEPS.half + 0.25); b.box('step', u - 0.25, u + 0.25, LOW, 1.75, SP.s, v(0)); b.box('buff', u - 0.3, u + 0.3, 1.75, 1.88, SP.s, v(0) + 0.05, { bottom: true }); }
}

// Classrooms on both sides of a middle corridor: a guess, but for the floor heights, which follow the windows
buildHaines.interior = () => {
  const walls = [], columns = [], color = (h) => new THREE.Color(h).toArray();
  const line = (u0, v0, u1, v1, y0, y1, every = 7) => { // a wall with a doorway in every stretch
    const l = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.round(l / every)), at = (t) => [u0 + ((u1 - u0) * t) / l, v0 + ((v1 - v0) * t) / l];
    for (let i = 0; i < n; i++) { const a = (l * i) / n, e = (l * (i + 1)) / n, m = (a + e) / 2; walls.push([...at(a), ...at(m - 0.9), y0, y1], [...at(m + 0.9), ...at(e), y0, y1]); }
  };
  const leaf = (w, e, n, s, y1) => walls.push([w + 1.5, n + 1.5, e - 1.5, n + 1.5, LOW, y1], [w + 1.5, s - 1.5, e - 1.5, s - 1.5, LOW, y1], [w + 1.5, n + 1.5, w + 1.5, s - 1.5, LOW, y1], [e - 1.5, n + 1.5, e - 1.5, s - 1.5, LOW, y1]);
  leaf(SP.w, SP.e, SP.n, SP.s, 17.5); leaf(NP.w, NP.e, NP.n, NP.s, 17.5); walls.push([LK.w + 1.5, NP.s, LK.w + 1.5, SP.n, LOW, 15], [LK.e - 1.5, NP.s, LK.e - 1.5, SP.n, LOW, 15]); // second layer behind the set-back windows
  for (const [y, top] of [[-0.5, 3], [3.5, 7], [7.5, 12], [12.5, 17]]) {
    for (const p of [SP, NP]) { const c = (p.n + p.s) / 2; for (const k of [-1.6, 1.6]) line(p.w + 2, c + k, p.e - 2, c + k, y, top); for (let u = p.w + 8; u < p.e - 4; u += 7.5) walls.push([u, p.n + 2, u, c - 1.6, y, top], [u, c + 1.6, u, p.s - 2, y, top]); }
    const t = Math.min(top, 15); for (const u of [4.75, 7.75]) line(u, NP.s, u, SP.n, y, t); for (let q = NP.s + 7; q < SP.n - 3; q += 7) walls.push([LK.w + 2, q, 4.75, q, y, t], [7.75, q, LK.e - 2, q, y, t]);
  }
  return { floors: [-0.5, 3.5, 7.5, 12.5, 17.5], walls, columns, floorColor: color('#A8927A'), wallColor: color('#DDD3C0') };
};

// The mapped flight to the quad door is replaced by the brick one: level ground up to its foot
buildHaines.stairs = ['osm/way/1558983490'];
buildHaines.grade = (u, v, h) => (Math.abs(u - DOOR) < STEPS.half + 0.8 && v > SP.s - 1 && v < 55 ? Math.min(h, v < SP.s + STEPS.n * STEPS.run - 0.6 ? STEPS.low - 0.3 : STEPS.low) : h);
