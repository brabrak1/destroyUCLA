// Student Activities Center (the old Men's Gym): a striped brick and stone porch block with four great pillars and broad steps
// on Wilson Plaza, a long gym hall under a tiled gable roof behind it, and low wings round three sides whose parapets carry little arcades.
// Sources and guesses: research/way-422876645.md. Local metres: u east, v south, y absolute. Heights read from the lidar.
import * as THREE from 'three';
import { KIND } from '../mesh.js';
import { STYLE_NAMES } from '../styles.js';
import { builderFor } from '../buildings.js';
import { wall } from '../kit-walls.js';
import { circle } from '../kit.js';

// Cell rows start at FOOT - 0.02, at the door hood's u -27.7 and at the lowest riser's v -33.77; every wall keeps 0.3 m or more in its cell, windowed ones 0.5 m
const FOOT = -16.35, FLOOR = -12.1, CEIL = -3.9, WING = -3.7, RAIL = -0.4, DECK = 0.2, TOP = 0.6, EAVE = 3.4, RIDGE = 9.1;
const P = { w: -14.24, e: 21.8, n: -30.31, s: -20.35, a: -5.3, z: 13, back: -26.4 }; // the porch block, its opening and back wall
const H = { w: -20.3, e: 29, n: -20.35, s: 12.2, mid: -3.83 }, G = { w: -27.49, e: 35.02, n: -23.2, s: 15.2, a: -8.84, z: 16.31 }; // hall; wings
const MID = (P.a + P.z) / 2, BAY = (P.z - P.a) / 5, STEP = { half: 11.2, top: -30.75, run: 0.5, n: 7, rise: 0.207 };
const COLORS = {
  Brick: ['brick', '#B58673'], Dark: ['brick', '#A2705F'], Cream: ['stone', '#DBCDB3'], Stone: ['stone', '#D9C8AA'], Tread: ['brick', '#A8705F'], Flat: ['gravel', '#A9A79D'], Tile: ['tile', '#BC806A'],
  Glass: ['glass', '#3A4650'], Door: ['plain', '#5B3B2A'], Bar: ['plain', '#CFC6B4'], Letter: ['plain', '#5E5346'], Iron: ['plain', '#33302C'], Board: ['plain', '#3E6DB4'], Gold: ['plain', '#EBC246'], White: ['plain', '#E9E6DC'],
};
const GLYPHS = { S: ['####', '#   ', '####', '   #', '####'], T: ['###', ' # ', ' # ', ' # ', ' # '], U: ['#  #', '#  #', '#  #', '#  #', '####'], D: ['### ', '#  #', '#  #', '#  #', '### '], E: ['###', '#  ', '## ', '#  ', '###'], N: ['#  #', '## #', '# ##', '#  #', '#  #'], A: [' ## ', '#  #', '####', '#  #', '#  #'], C: ['####', '#   ', '#   ', '#   ', '####'], I: ['#', '#', '#', '#', '#'], V: ['# #', '# #', '# #', '# #', ' # '], R: ['### ', '#  #', '### ', '# # ', '#  #'], L: ['#  ', '#  ', '#  ', '#  ', '###'], B: ['### ', '#  #', '### ', '#  #', '### '] };

export function buildSac(mesh, d) {
  const styled = (style, hex, low, size) => { const c = new THREE.Color(hex), kind = KIND.facade + STYLE_NAMES.indexOf(style), at = (p) => [p[0], p[1], p[2], p[3], p[4] - low]; return { triangle: (p, q, r, x, y, z) => mesh.triangle(at(p), at(q), at(r), x, y, z, kind, c, size) }; };
  for (const [name, [kind, hex]] of Object.entries(COLORS)) { const c = new THREE.Color(hex); mesh.layers[name] = { triangle: (...a) => mesh.triangle(...a.slice(0, 6), KIND[kind], c) }; }
  mesh.layers.Stripe = styled('sacStripe', '#B58673', FOOT, [20, TOP - FOOT]);
  const b = builderFor(mesh, d);
  // The wall from p to q, left to right as seen from outside. at(s, y, t): s along it, t out of it
  const plane = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = [-e[1], 0, e[0]]; return { l, n, p, q, at: (s, y, t = 0) => [p[0] + e[0] * s + n[0] * t, y, p[1] + e[1] * s + n[2] * t, s, y] }; };
  const piece = (F, layer, s0, s1, y0, y1, t = 0) => b.quad(layer, F.at(s0, y0, t), F.at(s1, y0, t), F.at(s1, y1, t), F.at(s0, y1, t), F.n);
  const ring = (F, layer, s, y, r0, r1, t, n = 8, full = false) => { for (let i = 0; i < n; i++) { const p = (r, k) => F.at(s + r * Math.cos((k / n) * Math.PI * (full ? 2 : 1)), y + r * Math.sin((k / n) * Math.PI * (full ? 2 : 1)), t); if (r0 > 0) b.quad(layer, p(r0, i), p(r1, i), p(r1, i + 1), p(r0, i + 1), F.n); else b.tri(layer, F.at(s, y, t), p(r1, i), p(r1, i + 1), F.n); } };
  const arched = (F, layer, s, y, w, h, t) => { piece(F, layer, s - w / 2, s + w / 2, y, y + h - w / 2, t); ring(F, layer, s, y + h - w / 2, 0, w / 2, t, 6); };
  const teeth = (F, s0, s1, y, h) => { const n = Math.max(1, Math.round((s1 - s0) / 0.62)), w = (s1 - s0) / n; piece(F, 'Stone', s0, s1, y + h, y + h + 0.12, 0.025); for (let i = 0; i < n; i++) b.tri('Stone', F.at(s0 + i * w, y + h, 0.025), F.at(s0 + (i + 1) * w, y + h, 0.025), F.at(s0 + (i + 0.5) * w, y, 0.025), F.n); }; // a row of stone points
  const write = (F, layer, text, s, y, e, t) => { let o = s - (e * [...text].reduce((w, c) => w + (GLYPHS[c]?.[0].length ?? 2) + 1, -1)) / 2; for (const c of text) { const g = GLYPHS[c]; g?.forEach((row, r) => { for (const m of row.matchAll(/#+/g)) piece(F, layer, o + m.index * e, o + (m.index + m[0].length) * e, y + (4 - r) * e, y + (5 - r) * e, t); }); o += ((g?.[0].length ?? 2) + 1) * e; } };

  // ---- porch block. An end bay: arched stone panel with a brick rosette, three slim windows over it, stone points under the cornice
  const bay = (p, q, named) => {
    const F = plane(p, q), m = F.l / 2, y = FLOOR + 0.55, h = 5.7, r = 1.15, spring = y + h - r;
    wall(b, 'Stripe', p, q, FOOT, TOP, [{ at: m, y, w: r * 2, h, arch: 'round', depth: 0.14, fill: 'Cream', reveal: 'Stone' }, ...[-0.8, 0, 0.8].map((o) => ({ at: m + o, y: -3.75, w: 0.46, h: 1.75, arch: 'round', depth: 0.32, fill: 'Glass', reveal: 'Stone' }))]);
    ring(F, 'Dark', m, spring, r + 0.02, r + 0.5, 0.01); ring(F, 'Stone', m, spring, r + 0.5, r + 0.62, 0.01); ring(F, 'Dark', m, spring - 0.05, 0.42, 0.74, -0.12, 14, true); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, k = (x, w) => F.at(m + Math.cos(a) * x - Math.sin(a) * w, spring - 0.05 + Math.sin(a) * x + Math.cos(a) * w, -0.11); b.tri('Dark', k(0.1, -0.12), k(0.1, 0.12), k(0.42, 0), F.n); }
    piece(F, 'Dark', m - 1.5, m + 1.5, -4.75, -4.0, 0.01); teeth(F, m - 1.5, m + 1.5, -4.65, 0.45);
    for (const s of [0.85, F.l - 0.85]) { piece(F, 'Stone', s - 0.6, s + 0.6, -4.95, -4.05, 0.01); for (const o of [-0.28, 0.28]) arched(F, 'Dark', s + o, -4.85, 0.36, 0.65, 0.02); }
    if (named) ['STUDENT', 'ACTIVITIES', 'CENTER'].forEach((t, i) => write(F, 'Letter', t, m, -9.35 - i * 0.34, 0.046, -0.12));
    piece(F, 'Dark', 0, F.l, -1.75, -0.95, 0.01); teeth(F, 0, F.l, -1.7, 0.6);
  };
  bay([P.e, P.n], [P.z, P.n], true); bay([P.a, P.n], [P.w, P.n], true); bay([P.w, P.n], [P.w, G.n], false); bay([P.e, G.n], [P.e, P.n], false);
  for (const [p, q] of [[[P.w, G.n], [P.w, P.s]], [[P.e, P.s], [P.e, G.n]]]) wall(b, 'Stripe', p, q, WING - 0.1, TOP);
  { // the frieze over the pillars
    const F = plane([P.z, P.n], [P.a, P.n]); piece(F, 'Brick', 0, F.l, CEIL + 0.5, TOP - 0.5); piece(F, 'Stone', 0, F.l, CEIL, CEIL + 0.5); piece(F, 'Stone', 0, F.l, TOP - 0.5, TOP); piece(F, 'Dark', 0, F.l, -2.95, -2.35, 0.01);
    for (let i = 0; i < 24; i++) { const s = (F.l * (i + 0.5)) / 24; b.quad('Stone', F.at(s - 0.3, -2.65, 0.02), F.at(s, -2.9, 0.02), F.at(s + 0.3, -2.65, 0.02), F.at(s, -2.4, 0.02), F.n); }
    piece(F, 'Dark', 0, F.l, -1.75, -0.95, 0.01); teeth(F, 0, F.l, -1.7, 0.6);
  }
  for (let i = 1; i < 5; i++) { // pillars: eight-sided, striped, with a flaring stone head
    const u = P.a + BAY * i, v = P.n + 0.9, turn = Math.PI / 8; b.prism('Stone', circle(u, v, 0.86, 8, turn), FLOOR, FLOOR + 0.7, { cap: false }); b.prism('Stripe', circle(u, v, 0.78, 8, turn), FLOOR + 0.7, CEIL - 1.1, { cap: false });
    const at = (r, y) => circle(u, v, r, 8, turn).map(([x, z]) => [x, y, z]); b.loft('Stone', at(0.78, CEIL - 1.1), at(0.92, CEIL)); b.flat('Stone', circle(u, v, 0.86, 8, turn), FLOOR + 0.7);
  }
  wall(b, 'Stripe', [P.a, P.back], [P.a, P.n], FOOT, CEIL); wall(b, 'Stripe', [P.z, P.n], [P.z, P.back], FOOT, CEIL);
  b.flat('Cream', [[P.a, P.n], [P.z, P.n], [P.z, P.back], [P.a, P.back]], CEIL, -1); b.flat('Tread', [[P.a, P.n], [P.z, P.n], [P.z, P.back], [P.a, P.back]], FLOOR);
  { // back wall: three arched doors, small windows in the outer bays, two hanging lanterns
    const p = [P.z, P.back], q = [P.a, P.back], F = plane(p, q), doors = [1.5, 2.5, 3.5].map((k) => k * BAY), sides = [0.5, 4.5].map((k) => k * BAY);
    wall(b, 'Cream', p, q, FLOOR, CEIL, [...doors.map((at) => ({ at, y: FLOOR, w: 1.8, h: 3.3, depth: 0.3, fill: 'Door', reveal: 'Stone', bars: { across: 2, up: 3 }, barLayer: 'Iron', barWidth: 0.03 })), ...sides.flatMap((at) => [{ at, y: -10.9, w: 0.95, h: 2.4, arch: 'round', depth: 0.3, fill: 'Glass', reveal: 'Dark', bars: { across: 2, up: 3 }, barLayer: 'Bar' }, { at, y: -7.2, w: 1, h: 1.7, depth: 0.3, fill: 'Glass', reveal: 'Stone', bars: { across: 2, up: 2 }, barLayer: 'Bar' }])]);
    for (const s of doors) { const y = FLOOR + 3.35; for (const o of [-1.2, 1.2]) piece(F, 'Stone', s + o - 0.28, s + o + 0.28, FLOOR, y, 0.01); ring(F, 'Dark', s, y, 0, 0.92, 0.01); ring(F, 'Stone', s, y, 0.92, 1.05, 0.01); ring(F, 'Dark', s, y, 1.05, 1.48, 0.01); for (let i = 1; i < 6; i++) { const a = (i * Math.PI) / 6; b.tri('Stone', F.at(s, y + 0.1, 0.02), F.at(s + Math.cos(a - 0.1) * 0.8, y + Math.sin(a - 0.1) * 0.8, 0.02), F.at(s + Math.cos(a + 0.1) * 0.8, y + Math.sin(a + 0.1) * 0.8, 0.02), F.n); } }
    for (const s of sides) ring(F, 'Dark', s, -10.9 + 2.4 - 0.475, 0.5, 0.72, 0.01); for (const y of [-11.9, -11.1]) for (const [a, z] of [[0, sides[0] - 0.72], [sides[0] + 0.72, doors[0] - 1.5], [doors[2] + 1.5, sides[1] - 0.72], [sides[1] + 0.72, F.l]]) piece(F, 'Dark', a, z, y, y + 0.16, 0.01);
    for (const k of [1.5, 3.5]) { const u = P.a + BAY * k; b.box('Iron', u - 0.04, u + 0.04, -6.6, CEIL, -28.54, -28.46, { skip: 'top' }); b.box('Iron', u - 0.24, u + 0.24, -7.7, -6.6, -28.74, -28.26, { bottom: true }); b.box('Gold', u - 0.25, u + 0.25, -7.45, -6.9, -28.6, -28.4, { skip: 'top front back' }); }
  }
  // roof of the block, a parapet round three sides, rooflights
  b.flat('Flat', [[P.w + 0.7, P.n + 0.7], [P.e - 0.7, P.n + 0.7], [P.e - 0.7, P.s], [P.w + 0.7, P.s]], DECK);
  b.box('Stone', P.w, P.e, DECK, TOP, P.n, P.n + 0.7, { skip: 'back left right' }); b.box('Stone', P.w, P.w + 0.7, DECK, TOP, P.n + 0.7, P.s, { skip: 'left back front' }); b.box('Stone', P.e - 0.7, P.e, DECK, TOP, P.n + 0.7, P.s, { skip: 'right back front' });
  for (const u of [-8, 1.5, 4.5, 13.5]) b.box('White', u - 1.1, u + 1.1, DECK, DECK + 0.4, -27.6, -25.2, { topLayer: 'Glass' });
  // the steps, between stone blocks
  for (let i = 0; i < STEP.n; i++) b.box('Tread', MID - STEP.half, MID + STEP.half, FOOT, FLOOR - i * STEP.rise, i ? STEP.top - i * STEP.run : STEP.top, i ? STEP.top - (i - 1) * STEP.run : P.n + 0.01, { skip: 'front' });
  for (const s of [-1, 1]) { const a = MID + s * STEP.half, z = MID + s * (STEP.half + 2.1); b.box('Cream', Math.min(a, z), Math.max(a, z), FOOT, FLOOR + 0.02, -33.4, P.n, { skip: 'front', topLayer: 'Dark' }); }

  // ---- wings. A wall: striped corners, cream between them with two rows of windows, and an arcaded parapet
  const wing = (p, q, { from = FOOT, door = null } = {}) => {
    const F = plane(p, q), edge = F.l > 9 ? 2.6 : F.l / 2, y = -12.2, m = F.l - edge * 2, top = RAIL - 0.45;
    if (m > 1) {
      wall(b, 'Stripe', p, F.at(edge, 0).filter((_, i) => i === 0 || i === 2), from, top); wall(b, 'Stripe', F.at(F.l - edge, 0).filter((_, i) => i === 0 || i === 2), q, from, top, [], { uStart: F.l - edge });
      if (from < y) piece(F, 'Stripe', edge, F.l - edge, from, y); mesh.layers.Bays = styled('sacBay', '#DBCDB3', y, [m, CEIL - y]); const c = (s, h) => { const k = F.at(s, h); k[3] = s - edge; return k; }; b.quad('Bays', c(edge, y), c(F.l - edge, y), c(F.l - edge, CEIL), c(edge, CEIL), F.n);
      piece(F, 'Stripe', edge, F.l - edge, -8.45, -7.65, 0.01);
      const n = Math.round((m - 0.5) / 0.86), a = F.at(edge, 0), z = F.at(F.l - edge, 0); // little arches, set back into the parapet
      wall(b, 'Brick', [a[0], a[2]], [z[0], z[2]], CEIL, top, Array.from({ length: n }, (_, i) => ({ at: 0.25 + ((m - 0.5) * (i + 0.5)) / n, y: -3.1, w: 0.5, h: 1.5, arch: 'round', depth: 0.22, fill: 'Cream', reveal: 'Stone' })));
      teeth(F, edge, F.l - edge, CEIL + 0.08, 0.4); teeth(F, edge, F.l - edge, -1.45, 0.4);
      for (const s of [edge / 2, F.l - edge / 2]) { piece(F, 'Stone', s - 0.6, s + 0.6, -5, -4.1, 0.01); for (const o of [-0.28, 0.28]) arched(F, 'Dark', s + o, -4.9, 0.36, 0.65, 0.02); }
    } else wall(b, 'Stripe', p, q, from, top);
    piece(F, 'Stone', 0, F.l, top, RAIL);
    if (door) { const s = door, y0 = -14.34; for (const o of [-1.25, 1.25]) piece(F, 'Stone', s + o - 0.35, s + o + 0.35, FOOT, y0 + 2.9, 0.02); piece(F, 'Door', s - 0.9, s + 0.9, y0, y0 + 2.6, 0.02); ring(F, 'Glass', s, y0 + 2.9, 0, 0.9, 0.02); ring(F, 'Stone', s, y0 + 2.9, 0.9, 1.6, 0.02); piece(F, 'Stone', s - 0.9, s + 0.9, y0 + 2.6, y0 + 2.9, 0.02); }
  };
  wing([P.w, G.n], [G.w, G.n]); wing([G.w, G.n], [G.w, G.s], { door: 18.8 }); wing([G.w, G.s], [G.a, G.s]); wing([G.a, G.s], [G.a, H.s - 0.45]);
  wing([G.z, H.s - 0.45], [G.z, G.s]); wing([G.z, G.s], [G.e, G.s]); wing([G.e, G.s], [G.e, G.n]); wing([G.e, G.n], [P.e, G.n]);
  b.box('Stone', -27.68, G.w, -10.4, -10.1, -6, -2.2, { skip: 'right', bottom: true }); // hood over the west door
  const T = 0.9, rail = (u0, u1, v0, v1, skip) => b.box('Cream', u0, u1, WING, RAIL, v0, v1, { skip, topLayer: 'Stone' });
  rail(G.w, G.w + T, G.n, G.s, 'left front back'); rail(G.w + T, P.w, G.n, G.n + T, 'back left right'); rail(G.w + T, G.a, G.s - T, G.s, 'front left right'); rail(G.a - T, G.a, H.s, G.s - T, 'right front back');
  rail(G.e - T, G.e, G.n, G.s, 'right front back'); rail(P.e, G.e - T, G.n, G.n + T, 'back left right'); rail(G.z, G.e - T, G.s - T, G.s, 'front left right'); rail(G.z, G.z + T, H.s, G.s - T, 'left front back');
  b.flat('Flat', [[G.w, G.n], [P.w, G.n], [P.w, H.n], [H.w, H.n], [H.w, H.s], [G.a, H.s], [G.a, G.s], [G.w, G.s]], WING); b.flat('Flat', [[P.e, G.n], [G.e, G.n], [G.e, G.s], [G.z, G.s], [G.z, H.s], [H.e, H.s], [H.e, H.n], [P.e, H.n]], WING);

  // ---- the gym hall. Gable ends: one great arched window between tall ones
  for (const [p, q] of [[[H.w, H.n], [H.w, H.s]], [[H.e, H.s], [H.e, H.n]]]) {
    const F = plane(p, q), m = F.l / 2, bars = { barLayer: 'Bar', depth: 0.32, fill: 'Glass', reveal: 'Stone' };
    wall(b, 'Cream', p, q, WING - 0.1, EAVE, [{ at: m, y: -2.9, w: 4, h: 6.1, arch: 'round', bars: { across: 4, up: 4 }, ...bars }, ...[-8.6, -5, 5, 8.6].map((o) => ({ at: m + o, y: -2.4, w: 1.5, h: 4.7, bars: { across: 2, up: 4 }, ...bars }))]);
    ring(F, 'Dark', m, 1.2, 2.02, 2.6, 0.01, 10); b.tri('Cream', F.at(0, EAVE), F.at(F.l, EAVE), F.at(m, RIDGE), F.n);
    for (const s of [0, F.l]) { const k = 0.8 / (RIDGE - EAVE); b.quad('Dark', F.at(s, EAVE, 0.01), F.at(m, RIDGE, 0.01), F.at(m, RIDGE - 0.8, 0.01), F.at(s + (m - s) * k * 0, EAVE - 0.8, 0.01), F.n); }
  }
  wall(b, 'Cream', [H.e, H.n], [H.w, H.n], WING - 0.1, EAVE); piece(plane([H.e, H.n], [H.w, H.n]), 'Dark', 0, H.e - H.w, 2.55, EAVE, 0.01);
  { // pool side: nine tall windows set back between piers, over brick spandrels
    const p = [G.a, H.s - 0.45], q = [G.z, H.s - 0.45], F = plane(p, q), n = 9, w = F.l / n, deep = 0.45, at = (i) => (i + 0.5) * w, S = plane([H.w, H.s], [H.e, H.s]);
    wall(b, 'Cream', p, q, -4.3, 2.1, Array.from({ length: n }, (_, i) => ({ at: at(i), y: -3.9, w: 1.55, h: 5.6, depth: 0.2, fill: 'Glass', reveal: 'Stone', bars: { across: 3, up: 5 }, barLayer: 'Bar' })));
    wall(b, 'Stripe', p, q, FOOT, -4.3, Array.from({ length: n }, (_, i) => (i % 3 === 1 ? { at: at(i), y: -12, w: 1.4, h: 2.7, depth: 0.2, fill: 'White', reveal: 'Stone', bars: { across: 2, up: 2 }, barLayer: 'Iron' } : { at: at(i), y: -9.6, w: 1.5, h: 0.8, depth: 0.2, fill: 'Glass', reveal: 'Stone' })));
    for (let i = 0; i < n; i++) for (const o of [-0.45, 0.45]) { piece(F, 'Stone', at(i) + o - 0.25, at(i) + o + 0.25, -7.2, -5.6, 0.01); b.quad('Dark', F.at(at(i) + o - 0.2, -6.4, 0.02), F.at(at(i) + o, -7, 0.02), F.at(at(i) + o + 0.2, -6.4, 0.02), F.at(at(i) + o, -5.8, 0.02), F.n); }
    for (let i = 0; i <= n; i++) { const u = G.a + i * w, a = i ? 0.5 : 0, z = i < n ? 0.5 : 0; b.box('Cream', u - a, u + z, FOOT, 2.1, H.s - 0.45, H.s - 0.45 + deep, { skip: 'back top' }); }
    b.box('Cream', G.a, G.z, 2.1, EAVE, H.s - 0.45, H.s - 0.45 + deep, { skip: 'back top left right', bottom: true });
    for (const [s, e] of [[0, G.a - H.w], [G.z - H.w, S.l]]) piece(S, 'Cream', s, e, WING - 0.1, EAVE); piece(plane([H.w, H.s], [H.e, H.s]), 'Dark', 0, H.e - H.w, 2.55, EAVE, 0.01); b.flat('Dark', [[G.a, H.s - 0.1], [G.z, H.s - 0.1], [G.z, H.s + 0.01], [G.a, H.s + 0.01]], 2.55, -1);
    b.box('Board', 2.1, 7.6, -6.5, -4, H.s - 0.1, H.s + 0.12, { skip: 'back', bottom: true }); write(plane([2.1, H.s + 0.12], [7.6, H.s + 0.12]), 'Gold', 'UCLA BRUINS', 2.75, -4.62, 0.092, 0.01); piece(plane([2.1, H.s + 0.12], [7.6, H.s + 0.12]), 'Iron', 1.5, 4, -5.4, -4.95, 0.01);
  }
  // tiles, with their eaves closed in; a striped pier at each corner
  const over = 0.45, k = (RIDGE - EAVE) / (H.mid - H.n), lip = EAVE - k * over, L = Math.hypot(H.mid - H.n + over, RIDGE - lip);
  for (const s of [-1, 1]) {
    const v = s < 0 ? H.n - over : H.s + over, w = s < 0 ? H.n : H.s, y = lip + k * over, a = H.w + 2.25, z = H.e - 2.25, e = Math.hypot(over, k * over);
    b.quad('Tile', [H.w, y, w, H.w, e], [H.e, y, w, H.e, e], [H.e, RIDGE, H.mid, H.e, L], [H.w, RIDGE, H.mid, H.w, L], [0, 1, s]); b.quad('Tile', [a, lip, v, a, 0], [z, lip, v, z, 0], [z, y, w, z, e], [a, y, w, a, e], [0, 1, s]); b.flat('Dark', [[a, v], [z, v], [z, w], [a, w]], lip, -1);
  }
  for (const u of [H.w - 0.15, H.e + 0.15 - 2.4]) for (const v of [H.n - 0.15, H.s + 0.15 - 2.4]) {
    b.box('Stripe', u, u + 2.4, WING - 0.1, 4.1, v, v + 2.4, { skip: 'top' }); b.box('Stone', u - 0.01, u + 2.41, 4.1, 4.5, v - 0.01, v + 2.41);
    for (const [p, q] of [[[u, v + 2.4], [u + 2.4, v + 2.4]], [[u + 2.4, v], [u, v]], [[u, v], [u, v + 2.4]], [[u + 2.4, v + 2.4], [u + 2.4, v]]]) arched(plane(p, q), 'Dark', 1.2, 1.6, 0.7, 2, 0.01);
  }

  // ---- low south-west wing beside the pool: big windows under a patterned band
  const A = [[-26.1, G.s], [-26.1, 49.77], [-10.3, 49.77], [-10.3, G.s]], low = -12;
  for (let i = 0; i < 3; i++) {
    const F = plane(A[i], A[i + 1]); mesh.layers.Hall = styled('sacAnnex', '#DBCDB3', low, [F.l, -8.5 - low]); piece(F, 'Cream', 0, F.l, FOOT, low); piece(F, 'Hall', 0, F.l, low, -8.5); piece(F, 'Dark', 0, F.l, -8.5, -7.65); piece(F, 'Stone', 0, F.l, -7.65, -7.4); teeth(F, 0, F.l, -8.4, 0.5);
    if (i === 0) { mesh.layers.Under = styled('sacAnnex', '#DBCDB3', -15.6, [F.l, 3.5]); piece(F, 'Under', 0, F.l, -15.6, -12.1, 0.01); }
  }
  b.flat('Flat', [[-25.2, G.s], [-11.2, G.s], [-11.2, 49.07], [-25.2, 49.07]], -7.75); b.box('Stone', -26.1, -25.2, -7.75, -7.4, G.s, 49.77, { skip: 'left back front' }); b.box('Stone', -11.2, -10.3, -7.75, -7.4, G.s, 49.77, { skip: 'right back front' }); b.box('Stone', -25.2, -11.2, -7.75, -7.4, 49.07, 49.77, { skip: 'front left right' });
}

// Entrance floor with rooms, the gym on the floor above, open to the roof. A guess, but for the levels.
buildSac.interior = () => {
  const walls = [], columns = [], c = (h) => new THREE.Color(h).toArray();
  const line = (u0, v0, u1, v1, y0, y1, every = 7) => { const l = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.round(l / every)), at = (t) => [u0 + ((u1 - u0) * t) / l, v0 + ((v1 - v0) * t) / l]; for (let i = 0; i < n; i++) { const a = (l * i) / n, e = (l * (i + 1)) / n, m = (a + e) / 2; walls.push([...at(a), ...at(m - 0.8), y0, y1], [...at(m + 0.8), ...at(e), y0, y1]); } };
  for (const [y, top] of [[FLOOR, -8.4], [-7.4, WING - 1]]) { line(H.w, G.n + 1, H.w, G.s - 1, y, top); line(H.e, G.n + 1, H.e, G.s - 1, y, top); line(H.w, H.n, H.e, H.n, y, top); for (let v = -16; v < 14; v += 7) { walls.push([G.w + 1, v, H.w, v, y, top], [H.e, v, G.e - 1, v, y, top]); } }
  for (const v of [-10, 2]) line(H.w, v, H.e, v, FLOOR, -8.4); for (let u = -13; u < 28; u += 8) for (const v of [-15, 7]) columns.push([u, v, FLOOR, -8.4]);
  line(-18, G.s + 1, -18, 48.8, FLOOR, -8.4); for (let v = 22; v < 48; v += 7) walls.push([-25, v, -18, v, FLOOR, -8.4]);
  return { floors: [FLOOR, -7.4], walls, columns, floorColor: c('#B58F62'), wallColor: c('#DDD3BF') };
};

buildSac.stairs = ['osm/way/810885861'];
buildSac.grade = (u, v, h) => { // the ground stays under the porch and its steps
  if (Math.abs(u - MID) > STEP.half + 1.5 || v < STEP.top - STEP.run * (STEP.n - 1) + 0.3 || v > P.back + 1) return h;
  return Math.min(h, (v > STEP.top ? FLOOR : FLOOR - Math.ceil((STEP.top - v) / STEP.run) * STEP.rise) - 0.3);
};
