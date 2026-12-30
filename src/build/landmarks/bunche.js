// Bunche Hall, "the Waffle": a windowed concrete slab on piers with a walk-through under it, and a low wing round the sunken Palm Court.
// Sources and guesses: research/relation-12967374.md. Local metres: u east, v south, y absolute.
import * as THREE from 'three';
import { KIND } from '../mesh.js';
import { STYLE_NAMES } from '../styles.js';
import { localToWorld, builderFor } from '../buildings.js';
import { rectangle } from '../kit.js';

// Tower: west, east, north, south; soffit, parapet, roof. Cell lines (u at .66, v at .73) run 7 cm inside every wall face, so window
// boxes and uprights fill the row in front: in the wall's own row their sides would cut its blocks short and let rockets through.
const W = -70.3, E = 1.5, N = -17.34, S = 0.8, SOFFIT = 12, PARAPET = 47.1, DECK = 46.39;
const BAYS = 21, BAY = (E - W) / BAYS, ROWS = 9, ROW = 3.6, SILL = SOFFIT + 2.3, WIN = 1.9;
const PIERS = Array.from({ length: 7 }, (_, i) => W + BAY * (1.5 + 3 * i)), PASS = [-57, -42.6]; // the passage lies between the lobbies
const LOBBY = { n: -14.34, s: -3.2 }, NW = { w: -28.41, e: 28, n: -24.34 }; // low north wing, roof level with the tower's underside
const RING = { w: 7.59, e: 41.73, n: -13.34, m: -12.34, s: 37.8, top: 15.73 }, COURT = { w: 21.73, e: 32.59, n: -2.2, s: 30.66 }, GATE = { w: 25.4, e: 29, top: 4 };
const COLORS = {
  letter: ['plain', '#E8E0CF'], panel: ['stone', '#B8B3AA'], panelEnd: ['stone', '#B1ACA3'], joint: ['plain', '#A29C91'], pier: ['stone', '#B5A084'], soffit: ['stone', '#A08C74'], coffer: ['plain', '#8A7152'], plant: ['stone', '#B3AEA4'], fascia: ['stone', '#BCA680'],
  boxSide: ['plain', '#A9A498'], bed: ['plain', '#5F7A48'], trunk: ['plain', '#8A7F70'], rim: ['plain', '#4B463F'], pane: ['glass', '#2C3947'], paneSky: ['glass', '#8D989F'], slot: ['glass', '#2C3034'], lobby: ['brick', '#A87C69'], deck: ['gravel', '#D3D4CE'], lowDeck: ['gravel', '#9BA0A0'], post: ['stone', '#D8C79C'],
};
const GLYPHS = { B: ['### ', '#  #', '### ', '#  #', '### '], U: ['#  #', '#  #', '#  #', '#  #', '####'], N: ['#  #', '## #', '# ##', '#  #', '#  #'], C: ['####', '#   ', '#   ', '#   ', '####'], H: ['#  #', '#  #', '####', '#  #', '#  #'], E: ['###', '#  ', '## ', '#  ', '###'], A: [' ## ', '#  #', '####', '#  #', '#  #'], L: ['#  ', '#  ', '#  ', '#  ', '###'] };

export function buildBunche(mesh, d) {
  for (const [name, [kind, hex]] of Object.entries(COLORS)) { const c = new THREE.Color(hex); mesh.layers[name] = { triangle: (...a) => mesh.triangle(...a.slice(0, 6), KIND[kind], c) }; }
  const b = builderFor(mesh, d), world = localToWorld(d), brown = new THREE.Color('#6A5A50'), gallery = KIND.facade + STYLE_NAMES.indexOf('gallery');
  // A wall from p to q ([u, v], left to right from outside)
  const wall = (layer, p, q, y0, y1) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / l, 0, (q[0] - p[0]) / l]; b.quad(layer, [p[0], y0, p[1], 0, y0], [q[0], y0, q[1], l, y0], [q[0], y1, q[1], l, y1], [p[0], y1, p[1], 0, y1], n); };
  // The same with ribbon windows; floors count from `low`, `cuts` = [[from, to, y0, y1]] pieces, default the whole wall
  const ribbon = (p, q, y0, y1, low = y0, cuts = null) => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], c = Math.cos(d.angle), s = Math.sin(d.angle), n = [-t[1] * c - t[0] * s, 0, -t[1] * s + t[0] * c];
    for (const [a, e, lo, hi] of cuts ?? [[0, l, y0, y1]]) { const at = (o, y) => { const [x, z] = world(p[0] + t[0] * o, p[1] + t[1] * o); return [x, y, z, o, y - low]; }; mesh.quad(at(a, lo), at(e, lo), at(e, hi), at(a, hi), n, gallery, brown, [l, y1 - low]); }
  };
  const posts = (p, q, y0, y1, every, skip = () => false) => { // uprights standing 0.35 m in front of a wall
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], o = [-t[1], t[0]], n = Math.round(l / every);
    for (let i = 0; i <= n; i++) {
      const m = 0.4 + ((l - 0.8) * i) / n; if (skip(m)) continue;
      const at = (s, k) => [p[0] + t[0] * s + o[0] * k, p[1] + t[1] * s + o[1] * k], A = at(m - 0.35, 0), B = at(m - 0.35, 0.35), C = at(m + 0.35, 0.35), D = at(m + 0.35, 0);
      wall('post', A, B, y0, y1); wall('post', B, C, y0, y1); wall('post', C, D, y0, y1); b.flat('post', [A, B, C, D], y1);
    }
  };

  // ---- tower
  const L = E - W;
  for (const side of [1, -1]) {
    const v = side > 0 ? S : N, p = side > 0 ? [W, v] : [E, v], q = side > 0 ? [E, v] : [W, v];
    wall('panel', p, q, SOFFIT, PARAPET);
    for (let r = 0; r <= ROWS; r++) { const y = SOFFIT + 1.35 + r * ROW; wall('joint', [p[0], v + side * 0.02], [q[0], v + side * 0.02], y - 0.04, y + 0.04); }
    for (let i = 0; i < BAYS; i++) for (let r = 0; r < ROWS; r++) { // each window is a box standing out of the wall
      const u = W + BAY * (i + 0.5), x0 = u - 0.95, x1 = u + 0.95, y0 = SILL + r * ROW, y1 = y0 + WIN, f = v + side * 0.35, h = Math.abs(Math.sin(i * 12.99 + r * 78.23 + side) * 43758.55) % 1;
      b.box('boxSide', x0, x1, y0, y1, Math.min(v, f), Math.max(v, f), { skip: 'front back', bottom: true });
      const g = (layer, e, k) => wall(layer, side > 0 ? [x0 + e, f + k] : [x1 - e, f - k], side > 0 ? [x1 - e, f + k] : [x0 + e, f - k], y0 + e, y1 - e);
      g('rim', 0, 0); g(h < 0.12 ? 'paneSky' : 'pane', 0.12, 0.012);
    }
  }
  wall('panelEnd', [W, N], [W, S], SOFFIT, PARAPET); wall('panelEnd', [E, S], [E, N], SOFFIT, PARAPET);
  for (let r = 0; r <= ROWS; r++) { const y = SOFFIT + 1.35 + r * ROW; wall('joint', [W - 0.02, N], [W - 0.02, S], y - 0.04, y + 0.04); wall('joint', [E + 0.02, S], [E + 0.02, N], y - 0.04, y + 0.04); }
  wall('slot', [W - 0.02, -8.9], [W - 0.02, -7.7], SOFFIT, PARAPET - 1); wall('slot', [E + 0.02, -7.7], [E + 0.02, -8.9], RING.top, PARAPET - 1);
  b.flat('deck', rectangle(W + 0.7, E - 0.7, N + 0.7, S - 0.7), DECK);
  for (const [p, q] of [[[E, S - 0.7], [W, S - 0.7]], [[W, N + 0.7], [E, N + 0.7]], [[W + 0.7, S], [W + 0.7, N]], [[E - 0.7, N], [E - 0.7, S]]]) wall('panel', p, q, DECK, PARAPET);
  for (const [a, e, n, s] of [[W, E, S - 0.7, S], [W, E, N, N + 0.7], [W, W + 0.7, N + 0.7, S - 0.7], [E - 0.7, E, N + 0.7, S - 0.7]]) b.flat('panel', rectangle(a, e, n, s), PARAPET);
  b.box('plant', -32, -3.6, DECK, 53.2, -9.5, -1.6, { topLayer: 'deck' }); b.box('plant', -47.5, -39.6, DECK, 50, -10.5, -3.6, { topLayer: 'deck' });

  // ---- under the tower: soffit, piers, the two lobbies
  b.flat('soffit', rectangle(W, E, N, S), SOFFIT, -1);
  for (const u of PIERS) if (u < E - 1) b.flat('coffer', rectangle(u - 0.06, u + 0.06, N, S), SOFFIT - 0.015, -1);
  for (const v of [-13.5, -9, -4.5]) b.flat('coffer', rectangle(W, E, v - 0.06, v + 0.06), SOFFIT - 0.015, -1);
  for (const u of PIERS) { b.box('pier', u - 0.7, u + 0.7, 2.6, SOFFIT, -1.7, 0.3, { skip: 'top' }); if (u < NW.w) b.box('pier', u - 0.7, u + 0.7, 2.6, SOFFIT, -16.8, -14.8, { skip: 'top' }); }
  const B = 3; // foot of these walls, under the ground
  b.box('lobby', -68, PASS[0], B, SOFFIT, LOBBY.n, LOBBY.s, { skip: 'top' });
  wall('lobby', [PASS[1], LOBBY.n], [PASS[1], LOBBY.s], B, SOFFIT); wall('lobby', [NW.w, LOBBY.n], [PASS[1], LOBBY.n], B, SOFFIT);
  ribbon([PASS[1], LOBBY.s], [E, LOBBY.s], B, SOFFIT, 4.1);
  { // the name on the passage wall, in small strokes, centred between the lobby's corners
    const e = 0.16, text = [...'BUNCHE HALL'], u = PASS[1] - 0.08; let v = (LOBBY.n + LOBBY.s - e * text.reduce((w, c) => w + (GLYPHS[c]?.[0].length ?? 2) + 1, -1)) / 2;
    for (const c of text) { const g = GLYPHS[c]; g?.forEach((row, i) => { for (const m of row.matchAll(/#+/g)) { const a = v + m.index * e, y = 7.9 - i * e; wall('letter', [u, a], [u, a + m[0].length * e], y - e, y); } }); v += ((g?.[0].length ?? 2) + 1) * e; }
  }

  // ---- low north wing, with a deep eave
  ribbon([NW.w, NW.n], [NW.w, LOBBY.n], B, SOFFIT, 4.1); ribbon([NW.e, NW.n], [NW.w, NW.n], B, SOFFIT, 4.1); ribbon([NW.e, RING.n], [NW.e, NW.n], B, SOFFIT, 4.1);
  posts([NW.e, NW.n], [NW.w, NW.n], B, 11, 6);
  b.box('fascia', NW.w, NW.e, 11, SOFFIT, -25.25, NW.n, { bottom: true, topLayer: 'lowDeck' });
  b.flat('lowDeck', [[NW.w, NW.n], [NW.e, NW.n], [NW.e, RING.m], [E, RING.m], [E, N], [NW.w, N]], SOFFIT);

  // ---- wing round the Palm Court
  const T = RING.top, F = 0, G = -1, R = RING, C = COURT; // floors count from the court's level
  ribbon([E, LOBBY.s], [R.w, LOBBY.s], B, T, F); ribbon([R.w, LOBBY.s], [R.w, R.s], G, T, F); posts([R.w, LOBBY.s], [R.w, R.s], G, T - 0.6, 5.2);
  const lg = R.e - R.w; ribbon([R.w, R.s], [R.e, R.s], G, T, F, [[0, GATE.w - R.w, G, T], [GATE.e - R.w, lg, G, T], [GATE.w - R.w, GATE.e - R.w, GATE.top, T]]);
  posts([R.w, R.s], [R.e, R.s], G, T - 0.6, 5.2, (m) => m > GATE.w - R.w - 0.5 && m < GATE.e - R.w + 0.5);
  ribbon([R.e, R.s], [R.e, R.n], G, T, F); posts([R.e, R.s], [R.e, R.n], G, T - 0.6, 5.2); ribbon([R.e, R.n], [NW.e, R.n], G, T, F); posts([R.e, R.n], [NW.e, R.n], G, T - 0.6, 5.2);
  ribbon([NW.e, R.n], [NW.e, R.m], SOFFIT, T, F); ribbon([NW.e, R.m], [E, R.m], SOFFIT, T, F);
  const outline = [[E, LOBBY.s], [R.w, LOBBY.s], [R.w, R.s], [R.e, R.s], [R.e, R.n], [NW.e, R.n], [NW.e, R.m], [E, R.m]].map((p) => new THREE.Vector2(...p)), hole = rectangle(C.w, C.e, C.n, C.s).map((p) => new THREE.Vector2(...p)), all = [...outline, ...hole];
  for (const f of THREE.ShapeUtils.triangulateShape(outline, [hole])) b.tri('deck', ...f.map((k) => [all[k].x, T, all[k].y, all[k].x, all[k].y]), [0, 1, 0]);
  // the court
  ribbon([C.w, C.s], [C.w, C.n], G, T, F); posts([C.w, C.s], [C.w, C.n], G, T - 0.3, 4.6); ribbon([C.e, C.n], [C.e, C.s], G, T, F); posts([C.e, C.n], [C.e, C.s], G, T - 0.3, 4.6);
  ribbon([C.w, C.n], [C.e, C.n], G, T, F); posts([C.w, C.n], [C.e, C.n], G, T - 0.3, 4.6);
  const lc = C.e - C.w; ribbon([C.e, C.s], [C.w, C.s], G, T, F, [[0, C.e - GATE.e, G, T], [C.e - GATE.w, lc, G, T], [C.e - GATE.e, C.e - GATE.w, GATE.top, T]]);
  wall('fascia', [GATE.w, R.s], [GATE.w, C.s], G, GATE.top); wall('fascia', [GATE.e, C.s], [GATE.e, R.s], G, GATE.top); b.flat('fascia', rectangle(GATE.w, GATE.e, C.s, R.s), GATE.top, -1);
  for (let i = 1; i < 5; i++) { const u = C.w + ((C.e - C.w) * i) / 5; b.box('granite', u - 0.15, u + 0.15, 13.8, 14.2, C.n, C.s, { skip: 'front back', bottom: true }); } // shade frame over the court
  b.box('bed', 28.8, 31.4, G, 0.45, 3, 24); b.box('bed', 22.8, 24.4, G, 0.45, 8, 21);
  for (const [u, v, h] of [[30, 5.5, 12.5], [29.8, 12, 9], [30.3, 17.5, 13], [30, 22.5, 7], [23.6, 10.5, 8], [23.6, 18.5, 11.5]]) {
    b.box('trunk', u - 0.17, u + 0.17, 0.4, h, v - 0.17, v + 0.17);
    for (let i = 0; i < 9; i++) { // fronds, seen from both sides
      const a = i * 0.698 + u, o = (r, w, y) => [u + Math.cos(a) * r - Math.sin(a) * w, h + y, v + Math.sin(a) * r + Math.cos(a) * w];
      for (const up of [1, -1]) { b.quad('palmGreen', o(0.1, -0.12, 0), o(1.4, -0.38, 0.45), o(1.4, 0.38, 0.45), o(0.1, 0.12, 0), [0, up, 0]); b.tri('palmGreen', o(1.4, -0.38, 0.45), o(2.6, 0, -0.5), o(1.4, 0.38, 0.45), [0, up, 0]); }
    }
  }
}

// Nine office floors with a middle corridor in the tower; rooms round the court in the wing. A guess, but for the floor count.
buildBunche.interior = () => {
  const walls = [], columns = [], up = Array.from({ length: ROWS }, (_, i) => 12.9 + i * ROW), color = (h) => new THREE.Color(h).toArray();
  const line = (u0, v0, u1, v1, y0, y1, every = 6) => { // a wall with a doorway in every stretch
    const l = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.round(l / every)), at = (t) => [u0 + ((u1 - u0) * t) / l, v0 + ((v1 - v0) * t) / l];
    for (let i = 0; i < n; i++) { const a = (l * i) / n, e = (l * (i + 1)) / n, m = (a + e) / 2; walls.push([...at(a), ...at(m - 0.8), y0, y1], [...at(m + 0.8), ...at(e), y0, y1]); }
  };
  up.forEach((y, k) => {
    const top = y + ROW - 1; for (const v of [-10.4, -6.4]) line(W + 1, v, E - 1, v, y, top, BAY * 2);
    for (let i = 2; i < BAYS; i += 2) { const u = W + BAY * i; walls.push([u, N + 1, u, -10.4, y, top], [u, -6.4, u, S - 1, y, top]); }
  });
  for (const u of [-18, -6]) walls.push([u, -10.4, u, -6.4, 3.9, 46]); // lift and stair shaft
  for (const y of [0.1, 3.95, 7.9]) {
    const top = y + 3; line(14, C0.n, 14, C0.s, y, top); line(37.4, C0.n, 37.4, C0.s, y, top); for (let v = 4; v < 30; v += 6) walls.push([RING.w + 1, v, 14, v, y, top], [37.4, v, RING.e - 1, v, y, top]);
    line(10, -8, 40, -8, y, top); line(10, 34, 24, 34, y, top); line(31, 34, 40, 34, y, top); if (y > 1) { line(NW.w + 1, -19, NW.e - 1, -19, y, top); for (let u = -22; u < 28; u += 6) walls.push([u, NW.n + 1, u, -19, y, top]); line(PASS[1] + 1, -9, E, -9, y, top); }
  }
  return { floors: [0.1, 3.95, 7.9, 12.9, ...up.slice(1), 45.9], walls, columns, floorColor: color('#A39C8E'), wallColor: color('#DDD6C6') };
};
const C0 = COURT;

// The court is dug level and its way out slopes up through the south wing
buildBunche.grade = (u, v, h) => {
  if (u > 20.6 && u < 33.6 && v > -2.6 && v <= C0.s) return -0.15;
  if (u > GATE.w - 1.6 && u < GATE.e + 1.6 && v > C0.s && v < RING.s + 3) return Math.min(h, -0.15 + (v - C0.s) * 0.2);
  return h;
};
