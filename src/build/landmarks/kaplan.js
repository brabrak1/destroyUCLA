// Kaplan Hall (once the Humanities Building): two brick wings joined by a long east range, with battlemented stone entrance towers.
// Sources and guesses: research/way-422876575.md. Local metres: u east, v south, y absolute. The quad front faces north (-v).
import * as THREE from 'three';
import { KIND } from '../mesh.js';
import { circle, rectangle, spread } from '../kit.js';
import { wall, banded, stripes } from '../kit-walls.js';
import { builderFor } from '../buildings.js';

// Cell lines lie at u k.62, v k.18 and y k.5 (set by the west bay, the foot of the north steps and LOW, each less 2 cm);
// every wall stands 2 cm inside its cell, so window recesses stay in the wall's own row and flat trim falls in the next one.
const LOW = -2.5, BASE = 3.9, ROOF = 16.41, TOP = 17, CREST = 19.2, FOOT = 3.98, SPRING = 9.35, R = 1.75;
const X = { w: -20.36, e: 19.6, court: 0.64 }, V = { n: -45.8, nc: -25.84, sc: 20.2, s: 38.16 }, RANGE = [-32.8, 27.16];
const NT = { u0: 7.64, u1: 13.6, front: -46.8, sill: 1.55 }, ST = { ...NT, front: 39.16, sill: -0.35 }, ET = { u0: 13.64, u1: 20.6, v0: -6.8, v1: 3.16, door: -3.1, sill: 1.7 };
const NS = { n: 12, run: 1 / 3, foot: -0.4, half: 2.98 }, ES = { n: 9, run: 0.4, foot: 0.35, half: 3.48, v: -3.32 }; // front steps: as wide as whole 1 m cells, with their side walls in the next ones, or players slip in at the edges
const NU = (NT.u0 + NT.u1) / 2;
const COLORS = {
  buff: ['stone', '#D8C6A4'], carved: ['stone', '#BFA880'], band: ['brick', '#A3665A'], pane: ['plain', '#465668'], bars: ['plain', '#D9D2C2'], doors: ['plain', '#3C3430'], step: ['brick', '#A5705F'], plant: ['stone', '#C9CBC8'], white: ['gravel', '#D6D5CC'],
};
const LETTERS = { K: [[0, 0, 0, 5], [0, 2, 3, 5], [1, 3, 3, 0]], P: [[0, 0, 0, 5], [0, 5, 3, 5], [3, 5, 3, 2.5], [0, 2.5, 3, 2.5]], H: [[0, 0, 0, 5], [3, 0, 3, 5], [0, 2.5, 3, 2.5]], A: [[0, 0, 1.5, 5], [1.5, 5, 3, 0], [0.7, 2, 2.3, 2]], N: [[0, 0, 0, 5], [0, 5, 3, 0], [3, 0, 3, 5]], L: [[0, 0, 0, 5], [0, 0, 3, 0]] };

const side = (from, to, s = (x) => x) => { // s runs left to right as seen from outside, t out of the wall
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]), dx = (to[0] - from[0]) / len, dz = (to[1] - from[1]) / len;
  return { from, to, len, s, along: [dx, 0, dz], out: [-dz, 0, dx], p: (a, y, t = 0) => [from[0] + dx * a - dz * t, y, from[1] + dz * a + dx * t, a, y] };
};
const N = (v, a, b) => side([b, v], [a, v], (u) => b - u), S = (v, a, b) => side([a, v], [b, v], (u) => u - a);
const E = (u, a, b) => side([u, b], [u, a], (v) => b - v), W = (u, a, b) => side([u, a], [u, b], (v) => v - a);

export function buildKaplan(mesh, d) {
  mesh.layers.brick.color = new THREE.Color('#BA8673'); mesh.layers.roof.color = new THREE.Color('#B07866');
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
  const recess = (f, at, w, t) => { const q = (x) => { const p = f.p(x, 0, -t); return [p[0], p[2]]; }; return side(q(at - w / 2), q(at + w / 2)); }; // the wall at the back of a niche
  const frieze = (f, y, layers = ['buff']) => { // small stone arches on brick, under a stone course
    quad(f, 'band', 0, f.len, y - 0.75, y, 0.03); for (const s of spread(Math.max(1, Math.round(f.len / 0.8)), 0, f.len)) arch(f, s, y - 0.55, 0.22, 0.4, 5, layers, 0.05);
  };
  const cap = (f, y, inner = 0.5, floor = ROOF) => { box(f, 'buff', 0, f.len, y - 0.25, y, 0.1); quad({ ...f, out: f.out.map((v) => -v) }, 'brick', 0, f.len, floor, y, -inner); b.quad('buff', f.p(0, y), f.p(f.len, y), f.p(f.len, y, -inner), f.p(0, y, -inner), [0, 1, 0]); }; // stone coping of a parapet
  const battlement = (u0, u1, v0, v1, y0, y1, floor, open = 0.98) => { // the top of a tower: a walk behind notched stone walls
    b.box('buff', u0, u1, y0, y1 - 0.75, v0, v1, { skip: 'top' }); b.box('buff', u0 + open, u1 - open, floor, y1 - 0.75, v0 + open, v1 - open, { skip: 'top' });
    for (const f of [N(v0, u0, u1), S(v1, u0, u1), W(u0, v0, v1), E(u1, v0, v1)]) {
      b.quad('buff', f.p(0, y1 - 0.75), f.p(f.len, y1 - 0.75), f.p(f.len, y1 - 0.75, -open), f.p(0, y1 - 0.75, -open), [0, 1, 0]);
      const n = Math.round(f.len / 1.7); for (let i = 0; i <= n; i++) { const c = 0.5 + ((f.len - 1) * i) / n; box(f, 'buff', c - 0.5, c + 0.5, y1 - 0.75, y1, 0, -open); quad({ ...f, out: f.out.map((v) => -v) }, 'buff', c - 0.5, c + 0.5, y1 - 0.75, y1, -open); }
    }
    b.flat('white', rectangle(u0 + open, u1 - open, v0 + open, v1 - open), floor);
  };

  // --- windows ---
  const G = { barLayer: 'bars', fill: 'pane', reveal: 'buff', barWidth: 0.035, depth: 0.25 };
  const low = (at) => ({ ...G, at, y: 4.1, w: 1.25, h: 2.35, bars: { across: 2, up: 4 } });
  const mid = (at) => ({ ...G, at, y: 7.8, w: 1.25, h: 2.4, arch: 'round', bars: { across: 2, up: 3 } });
  const high = (at) => ({ ...G, at, y: 12.3, w: 1.15, h: 2, depth: 0.4, bars: { across: 2, up: 3 } });
  const tall = (at) => ({ ...G, at, y: 12.3, w: 1.25, h: 2.4, depth: 0.3, arch: 'round', bars: { across: 2, up: 3 } });
  const slit = (at, y, h = 1.9, w = 0.6) => ({ ...G, at, y, w, h, depth: 0.4, arch: 'round', bars: { across: 1, up: 3 } });
  const crown = (f, o) => arch(f, o.at, o.y + o.h - o.w / 2, o.w / 2, o.w / 2 + 0.28, 6, ['band', 'buff']);
  const STRIPES = [12, 12.75, 13.5, 14.25, 15];

  // A stretch of brick front: two-storey recesses under round arches, two windows above two with carved panels between.
  // arched: the top floor has arched pairs too (the east range), else plain ones. slits: narrow windows at these places
  const bays = (f, centres, { top = TOP, arched = false, slits = [] } = {}) => {
    const at = centres.map(f.s), big = at.map((s) => ({ at: s, y: FOOT, w: 2 * R, h: SPRING + R - FOOT, arch: 'round', depth: 0.2, fill: null, reveal: 'buff' }));
    const upper = at.flatMap((s) => [-0.87, 0.87].map((k) => (arched ? tall : high)(s + k))), thin = slits.map(f.s).flatMap((s) => [slit(s, 4.6), slit(s, 8.1), slit(s, 12.4)]);
    banded(b, [[LOW, BASE, 'buff'], [BASE, 11.95, 'brick'], [11.95, top, 'brick']], f.from, f.to, [...big, ...upper, ...thin]);
    stripes(b, 'buff', f.from, f.to, arched ? [12, 15.95, 16.6] : STRIPES, 0.24, [...upper, ...thin]); box(f, 'buff', 0, f.len, BASE - 0.1, BASE + 0.1, 0.08);
    for (const s of at) {
      arch(f, s, SPRING, R, R + 0.42, 13, ['band', 'buff']); if (arched) arch(f, s, 14.1, 1.6, 1.95, 11, ['band', 'buff']);
      const back = recess(f, s, 2 * R, 0.2); wall(b, 'buff', back.from, back.to, FOOT, SPRING + R, [low, mid].flatMap((o) => [o(R - 0.87), o(R + 0.87)]));
      for (const k of [-0.87, 0.87]) { quad(back, 'carved', R + k - 0.68, R + k + 0.68, 6.6, 7.65, 0.02); shape(back, 'buff', circle(R + k, 7.12, 0.36, 8), 0.035); }
      shape(back, 'carved', circle(R, 10.45, 0.36, 8), 0.02);
    }
  };
  const plain = (f, n, { from = LOW, top = TOP, rows = [low, mid, high] } = {}) => { // the sides seen from the courtyard
    const o = spread(n, 0.4, f.len - 0.4).flatMap((s) => rows.map((r) => ({ ...r(s), depth: 0.4 }))); const cut = [LOW, BASE, 11.95, top].filter((y) => y > from && y < top);
    let y = from; for (const e of [...cut, top]) { banded(b, [[y, e, e <= BASE ? 'buff' : 'brick']], f.from, f.to, o); y = e; } o.filter((q) => q.arch).forEach((q) => crown(f, q));
  };
  const parapet = (f, y = TOP) => { frieze(f, y - 0.4); cap(f, y); };
  const back = (f) => { quad({ ...f, out: f.out.map((v) => -v) }, 'brick', 0, f.len, ROOF, CREST, -0.96); b.quad('buff', f.p(0, CREST), f.p(f.len, CREST), f.p(f.len, CREST, -0.96), f.p(0, CREST, -0.96), [0, 1, 0]); };

  // --- entrance tower of the north and south fronts ---
  const lantern = (f, s, y) => { box(f, 'doors', s - 0.13, s + 0.13, y, y + 0.65, 0.3); };
  const door = (f, s, sill, w = 2) => { const q = recess(f, s, w, 0.5); for (const x of [w / 2, 0.06, w - 0.06]) quad(q, 'bars', x - 0.035, x + 0.035, sill, sill + 3.6, 0.03); quad(q, 'bars', 0, w, sill + 2.45, sill + 2.55, 0.03); for (const k of [0.27, 0.73]) quad(q, 'pane', w * k - 0.32, w * k + 0.32, sill + 0.5, sill + 2.2, 0.02); quad(q, 'pane', 0.15, w - 0.15, sill + 2.7, sill + 3.5, 0.02); };
  const doorway = (at, sill, w = 2) => ({ at, y: sill, w, h: 3.6, depth: 0.5, fill: 'doors', reveal: 'carved' });
  const niche = (f, s, r, checks) => { // window in an arched recess, set in a chequer of brick and stone
    const q = recess(f, s, 2 * r, 0.25); wall(b, 'buff', q.from, q.to, 7.9, 9.6 + r, [{ ...mid(r), y: 8, w: 1.15, h: 2.1, depth: 0.2 }]);
    if (checks) for (let i = -5; i <= 5; i++) for (let j = 0; j < 9; j++) { const x = i * 0.3, y = 8.15 + j * 0.3; if ((i + j) % 2 === 0 && Math.abs(x) > 0.1 && (Math.abs(x) > 0.8 || y > 10.4) && Math.hypot(x, Math.max(0, y - 9.6)) < r - 0.22) quad(q, 'band', r + x - 0.15, r + x + 0.15, y - 0.15, y + 0.15, 0.02); }
    arch(f, s, 9.6, r, r + 0.4, 11, ['carved']);
  };
  const tower = (T, f, m) => {
    const c = f.s(NU), r = 1.55, slots = [-0.42, 0.42].map((k) => slit(c + k, 12.5, 2.1));
    banded(b, [[LOW, 6.2, 'buff'], [6.2, 12, 'buff'], [12, ROOF, 'buff']], f.from, f.to, [doorway(c, T.sill), { at: c, y: 7.9, w: 2 * r, h: 1.7 + r, arch: 'round', depth: 0.25, fill: null, reveal: 'buff' }, ...slots]);
    for (const q of [W(T.u0, ...(m < 0 ? [T.front, V.n] : [V.s, T.front])), E(T.u1, ...(m < 0 ? [T.front, V.n] : [V.s, T.front]))]) wall(b, 'buff', q.from, q.to, LOW, ROOF);
    door(f, c, T.sill); niche(f, c, r, true); for (const y of [BASE, 11.9]) box(f, 'carved', 0, f.len, y, y + 0.15, 0.08, 0);
    box(f, 'buff', c - 1.95, c + 1.95, 6.85, 7.95, 0.6); quad(f, 'carved', c - 1.8, c + 1.8, 7.1, 7.7, 0.615); for (const s of spread(6, c - 1.95, c + 1.95)) box(f, 'carved', s - 0.14, s + 0.14, 6.25, 6.85, 0.42); // balcony on its brackets
    for (const k of [-1.55, 1.55]) lantern(f, c + k, T.sill + 2.7);
    for (const s of spread(8, 0, f.len)) arch(f, s, 16.2, 0.22, 0.37, 5, ['band', 'buff'], 0.04);
    battlement(T.u0, T.u1, m < 0 ? T.front : T.front - 4.96, m < 0 ? T.front + 4.96 : T.front, ROOF, 18.6, 16.6);
  };

  // --- quad front, south front and the outer ends of both wings ---
  const nw = N(V.n, X.w, NT.u0), ne = N(V.n, NT.u1, X.e), sw = S(V.s, X.w, NT.u0), se = S(V.s, NT.u1, X.e), five = [5, 0.1, -4.8, -9.7, -14.6];
  const nf = N(NT.front, NT.u0, NT.u1); bays(nw, five, { slits: [-18.5] }); bays(ne, [16.6]); tower(NT, nf, -1); bays(sw, five, { slits: [-18.5] }); bays(se, [16.6]); tower(ST, S(ST.front, ST.u0, ST.u1), 1);
  const en = E(X.e, V.n, RANGE[0]), es = E(X.e, RANGE[1], V.s); bays(en, [-42.5, -37.6], { slits: [-34.2] }); bays(es, [31.4, 35.7], { slits: [28.4] });
  const wn = [W(X.w, V.n, -39.8), W(X.w, -31.84, V.nc)], ws = W(X.w, V.sc, V.s); bays(wn[0], [-42.8]); bays(wn[1], [-28.8]); bays(ws, [23.3, 29.2, 35.1]);
  for (const f of [nw, ne, sw, se, en, es, ...wn, ws]) parapet(f);
  { const f = W(X.w - 3, -39.8, -31.84), o = [1.6, 3.98, 6.36].flatMap((s) => [slit(s, 4.6), slit(s, 8.1), slit(s, 12.4)]); banded(b, [[LOW, BASE, 'buff'], [BASE, 11.95, 'brick'], [11.95, ROOF, 'brick']], f.from, f.to, o); // the shallow bay on the west end
    for (const q of [N(-39.8, X.w - 3, X.w), S(-31.84, X.w - 3, X.w)]) banded(b, [[LOW, BASE, 'buff'], [BASE, ROOF, 'brick']], q.from, q.to); b.flat('white', rectangle(X.w - 3, X.w, -39.8, -31.84), ROOF); }
  [...'KAPLAN HALL'].forEach((ch, i) => { // plain strokes: x0, y0, x1, y1 on a 3 by 5 letter
    for (const [x0, y0, x1, y1] of LETTERS[ch] ?? []) { const l = Math.hypot(x1 - x0, y1 - y0), k = 0.036, n = [(-(y1 - y0) / l) * 0.012, ((x1 - x0) / l) * 0.012], q = (x, y, m) => nf.p(nf.len / 2 + 1.15 + i * 0.157 + x * k + n[0] * m, 3.3 + y * k + n[1] * m, 0.03); b.quad('doors', q(x0, y0, -1), q(x1, y1, -1), q(x1, y1, 1), q(x0, y0, 1), nf.out); }
  });

  // --- the long east range: arched pairs on the top floor too, and a higher notched crest between two chimneys ---
  const rn = E(X.e, RANGE[0], ET.v0), rs = E(X.e, 6.16, RANGE[1]);
  bays(rn, spread(5, -32.2, -7.2), { top: CREST, arched: true }); bays(rs, spread(4, 6.6, 26.4), { top: CREST, arched: true });
  for (const f of [rn, rs]) { frieze(f, 18.2); box(f, 'buff', 0, f.len, 18.2, 18.4, 0.1); back(f); for (const s of spread(Math.round(f.len / 1.3), 0, f.len)) b.box('roof', X.e - 0.8, X.e, CREST, CREST + 0.28, f.from[1] - s - 0.42, f.from[1] - s + 0.42); }
  for (const [v, o] of [[RANGE[0], 1], [RANGE[1], -1]]) {
    const v0 = Math.min(v, v + o * 0.96), v1 = v0 + 0.96; b.box('brick', 12.64, X.e, ROOF, CREST, v0, v1, { topLayer: 'buff' });
    b.box('brick', X.e - 0.96, X.e, CREST, 20.7, v0, v1, { skip: 'top' }); b.box('buff', X.e - 1.06, X.e + 0.1, 20.7, 21.4, v0 - 0.1, v1 + 0.1, { bottom: true }); b.box('buff', X.e - 1.06, X.e + 0.1, CREST, CREST + 0.3, v0 - 0.1, v1 + 0.1, { bottom: true });
  }

  // --- its stone entrance tower, with a taller turret and a lower shoulder on the south ---
  const f = E(ET.u1, ET.v0, ET.v1), c = f.s(ET.door), r = 1.6, three = [-1, 0, 1].map((k) => slit(c + k, 12.5, 2.2, 0.75)), twin = [-0.38, 0.38].flatMap((k) => [slit(1.48 + k, 8.1), slit(1.48 + k, 12.6)]);
  banded(b, [[LOW, 6.4, 'buff'], [6.4, 12, 'buff'], [12, 20.2, 'buff']], f.from, f.to, [doorway(c, ET.sill, 2.2), { at: c, y: 7.9, w: 2 * r, h: 1.7 + r, arch: 'round', depth: 0.25, fill: null, reveal: 'buff' }, ...three, ...twin]);
  door(f, c, ET.sill, 2.2); niche(f, c, r, false); arch(f, c, 14.3, 1.65, 2.05, 11, ['carved']); for (const k of [-0.5, 0.5]) shape(f, 'carved', circle(c + k, 15.15, 0.24, 8), 0.03); for (const k of [-1.75, 1.75]) lantern(f, c + k, 4.5);
  for (const y of [BASE, 7.3, 11.9, 16.6]) box(f, 'carved', 0, f.len, y, y + 0.15, 0.08); quad(f, 'carved', 2.9, 2.98, BASE, 20, 0.04);
  quad(f, 'pane', 1.05, 1.95, 4.3, 7, 0.03); for (let i = 0; i < 6; i++) for (const m of [-1, 1]) { const y = 4.3 + i * 0.45, a = 1.5 - m * 0.45, e = 1.5 + m * 0.45; b.quad('buff', f.p(a, y, 0.05), f.p(a, y + 0.16, 0.05), f.p(e, y + 0.45, 0.05), f.p(e, y + 0.29, 0.05), f.out); } // stone lattice
  for (const s of spread(9, 3, f.len)) arch(f, s, 19.6, 0.25, 0.4, 5, ['band', 'buff'], 0.04);
  for (const q of [N(ET.v0, X.e, ET.u1), S(ET.v1, X.e, ET.u1)]) wall(b, 'buff', q.from, q.to, LOW, 20.2);
  battlement(ET.u0, ET.u1, ET.v0, ET.v1, ROOF, 21.7, 20.2); battlement(18.64, ET.u1, 0.2, ET.v1, 20.2, 22.9, 22, 0.4);
  { const q = E(X.e, ET.v1, 6.16), o = [low, mid, high].map((g) => ({ ...g(1.5), arch: undefined, w: 1, depth: 0.4 })); banded(b, [[LOW, BASE, 'buff'], [BASE, 11.95, 'buff'], [11.95, 20.4, 'buff']], q.from, q.to, o); for (const s of spread(4, 0, q.len)) arch(q, s, 16.9, 0.22, 0.37, 5, ['carved'], 0.04); b.box('buff', 17.64, X.e, ROOF, 20.4, ET.v1, 6.16, { skip: 'right front', topLayer: 'buff' }); b.box('buff', 17.64, X.e, CREST, 20.4, ET.v1, 6.16, { skip: 'top back left right' }); b.box('buff', 17.64, 18.64, ROOF, CREST, ET.v1, 6.16, { skip: 'top back left right' }); }

  // --- courtyard sides, roofs and what stands on them ---
  const inner = [[S(V.nc, X.w, X.court), 6], [N(V.sc, X.w, X.court), 6]]; for (const [q, n] of inner) { plain(q, n); cap(q, TOP); }
  { const q = W(X.court, V.nc, V.sc); plain(q, 13); cap(q, TOP); }
  b.flat('white', rectangle(X.w, X.e, V.n, V.nc), ROOF); b.flat('white', rectangle(X.court, X.e, V.nc, V.sc), ROOF); b.flat('white', rectangle(X.w, X.e, V.sc, V.s), ROOF);
  b.box('plant', 5.64, 10.6, ROOF, 20.05, -9.8, 3.16); for (const v of [-34.8, 25.2]) b.box('plant', -13.36, -2.4, ROOF, 19.7, v, v + 3.96);

  // --- low buildings in the courtyard and on the south side ---
  const lowBox = (u0, u1, v0, v1, top, faces, n, y = 4.1) => { // faces: which sides stand free
    for (const [k, q] of Object.entries({ n: N(v0, u0, u1), s: S(v1, u0, u1), w: W(u0, v0, v1), e: E(u1, v0, v1) })) if (faces.includes(k)) { const o = n ? spread(Math.max(1, Math.round(q.len / n)), 0.3, q.len - 0.3).map((s) => ({ ...low(s), y, h: Math.min(2.35, top - y - 0.8), depth: 0.4 })) : []; banded(b, [[LOW, Math.min(top, 2), 'buff'], ...(top > 2 ? [[2, top, 'brick']] : [])], q.from, q.to, o); box(q, 'buff', 0, q.len, top - 0.3, top, 0.08); }
    b.flat('white', rectangle(u0, u1, v0, v1), top);
  };
  lowBox(-17.36, X.court, -11.8, 6.16, 7.65, 'nsw', 3.4); lowBox(-20.36, -17.36, -5.8, -1.84, 7.65, 'nsw', 3); lowBox(-17.36, X.court, -20.8, -11.8, 2.59, 'nw', 0); lowBox(-17.36, X.court, 6.16, V.sc, 2.72, 'w', 0);
  lowBox(-19.36, 3.6, V.s, 50.16, 2.86, 'swe', 3.4, 0.2);

  // --- brick steps up to the north and east doors ---
  const flight = (F, S, half, sill, at) => { const rise = (sill - S.foot) / S.n; for (let i = 1; i <= S.n; i++) at(half, S.foot + i * rise, i === S.n ? 0 : (S.n - i) * S.run, (S.n - i + 1) * S.run, i > S.n - 2 ? 'buff' : 'step'); };
  flight(NT, NS, NS.half, NT.sill, (h, y, a, e, l) => b.box(l, NU - h, NU + h, LOW, y, NT.front - e, NT.front - a, { skip: 'front left right' }));
  flight(ET, ES, ES.half, ET.sill, (h, y, a, e, l) => b.box(l, ET.u1 + a, ET.u1 + e, LOW, y, ES.v - h, ES.v + h, { skip: 'left front back' }));
  for (const m of [-1, 1]) { const u = NU + m * (NS.half + 0.22), v = ES.v + m * (ES.half + 0.22); b.box('buff', u - 0.2, u + 0.2, LOW, 1.75, NT.front - 1.9, NT.front, { skip: 'front' }); b.box('buff', u - 0.2, u + 0.2, LOW, 0.95, NT.front - 4, NT.front - 1.9, { skip: 'front' }); b.box('buff', ET.u1, ET.u1 + ES.n * ES.run, LOW, 1.6, v - 0.2, v + 0.2, { skip: 'left' }); }
}

// Classrooms on both sides of a middle corridor: a guess, but for the floor heights, which follow the windows
buildKaplan.interior = () => {
  const walls = [], color = (h) => new THREE.Color(h).toArray();
  const line = (u0, v0, u1, v1, y0, y1, every = 7) => { // a wall with a doorway in every stretch
    const l = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.round(l / every)), at = (t) => [u0 + ((u1 - u0) * t) / l, v0 + ((v1 - v0) * t) / l];
    for (let i = 0; i < n; i++) { const a = (l * i) / n, e = (l * (i + 1)) / n, m = (a + e) / 2; walls.push([...at(a), ...at(m - 0.9), y0, y1], [...at(m + 0.9), ...at(e), y0, y1]); }
  };
  const top = 16, leaf = (w, e, n, s) => walls.push([w + 1.5, n + 1.5, e - 1.5, n + 1.5, LOW, top], [w + 1.5, s - 1.5, e - 1.5, s - 1.5, LOW, top], [w + 1.5, n + 1.5, w + 1.5, s - 1.5, LOW, top], [e - 1.5, n + 1.5, e - 1.5, s - 1.5, LOW, top]);
  leaf(X.w, X.e, V.n, V.nc); leaf(X.w, X.e, V.sc, V.s); walls.push([X.court + 1.5, V.nc, X.court + 1.5, V.sc, LOW, top], [X.e - 1.5, V.nc, X.e - 1.5, V.sc, LOW, top]); // second layer behind the set-back windows
  for (const [y, t] of [[-0.6, 3], [3.4, 7], [7.4, 11], [11.4, 16]]) {
    for (const [n, s] of [[V.n, V.nc], [V.sc, V.s]]) { const c = (n + s) / 2; for (const k of [-1.6, 1.6]) line(X.w + 2, c + k, X.e - 2, c + k, y, t); for (let u = X.w + 8; u < X.e - 4; u += 7.5) walls.push([u, n + 2, u, c - 1.6, y, t], [u, c + 1.6, u, s - 2, y, t]); }
    for (const u of [8.6, 11.6]) line(u, V.nc, u, V.sc, y, t); for (let q = V.nc + 7; q < V.sc - 3; q += 7) walls.push([X.court + 2, q, 8.6, q, y, t], [11.6, q, X.e - 2, q, y, t]);
  }
  return { floors: [-0.6, 3.4, 7.4, 11.4], walls, columns: [], floorColor: color('#A8927A'), wallColor: color('#DDD3C0') };
};

// The mapped flights to the quad and east doors are replaced by the brick ones: even ground up to their feet
buildKaplan.stairs = ['osm/way/1011916292', 'osm/way/1011916279'];
buildKaplan.grade = (u, v, h) => {
  if (Math.abs(u - NU) < NS.half + 0.8 && v < V.n + 1 && v > -58) return Math.min(h, v > NT.front - NS.n * NS.run + 0.6 ? NS.foot - 0.3 : NS.foot);
  if (Math.abs(v - ES.v) < ES.half + 0.8 && u > X.e - 1 && u < 29) return Math.min(h, u < ET.u1 + ES.n * ES.run - 0.6 ? ES.foot - 0.3 : ES.foot - Math.max(0, u - 24.2) * 0.08);
  return h;
};
