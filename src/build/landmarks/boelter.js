// Boelter Hall: four red-brown brick wings round a planted court, ribbon windows under metal sunshades between slim pale columns,
// one storey higher along the Court of Sciences, where the steps and the name are. Sources and guesses: research/relation-6287582.md.
// Local metres: u east, v south, y absolute. The survey's roofs are stepped at 1 m; the straight edges here are read from the same lidar.
import * as THREE from 'three';
import { KIND } from '../mesh.js';
import { STYLES, STYLE_NAMES } from '../styles.js';
import { localToWorld, builderFor } from '../buildings.js';
import { rectangle } from '../kit.js';

// Floors lie at G + 4.3 k. Cell lines (u at .33, v at .94) run about 7 cm inside the wall faces, so columns and shades get the row in front;
// u is set by LEDGE and v by the painted posts on the north wall: keep those the outermost points.
const STOREY = 4.3, G = -2.9, FOOT = G - 4 * STOREY, LOW = G + 3 * STOREY, HIGH = G + 4 * STOREY, RAIL = 0.8;
const LEDGE = -39.65, W = -35.74, CW = -13.6, CE = 20.26, E = 39.4, E2 = 41.4, N = -45.02, CN = -24.99, CS = 24.87, S = 44.01, SW = 45.01, NB = -25.99, SB = 24.87;
const STAIR = { n: -4.06, s: 2.94, top: 41.33, steps: 8, run: 0.5, rise: 0.165 }, BED = -2.45, FRONT = 43.33;
const COLORS = {
  trim: ['stone', '#D8D3C4'], post: ['stone', '#D2CCBC'], cream: ['stone', '#CFC7AE'], brickwall: ['brick', '#A76F62'], shade: ['plain', '#D5D8D8'], under: ['plain', '#7F8586'], glassy: ['glass', '#46586A'], bar: ['plain', '#DDDCD4'],
  red: ['gravel', '#96625C'], white: ['gravel', '#D9DCD8'], pent: ['stone', '#CBC9BF'], plant: ['stone', '#A9ABA8'], vent: ['plain', '#8B7565'], tread: ['stone', '#B9B8B2'], rubble: ['stone', '#B5AB97'], bed: ['plain', '#5E7845'], letter: ['plain', '#D9C48C'],
};
const GLYPHS = { B: ['### ', '#  #', '### ', '#  #', '### '], O: ['####', '#  #', '#  #', '#  #', '####'], E: ['###', '#  ', '## ', '#  ', '###'], L: ['#  ', '#  ', '#  ', '#  ', '###'], T: ['###', ' # ', ' # ', ' # ', ' # '], R: ['### ', '#  #', '### ', '# # ', '#  #'], H: ['#  #', '#  #', '####', '#  #', '#  #'], A: [' ## ', '#  #', '####', '#  #', '#  #'] };

export function buildBoelter(mesh, d) {
  for (const [name, [kind, hex]] of Object.entries(COLORS)) { const c = new THREE.Color(hex); mesh.layers[name] = { triangle: (...a) => mesh.triangle(...a.slice(0, 6), KIND[kind], c) }; }
  const b = builderFor(mesh, d), world = localToWorld(d), Y = STYLES.boelter, kind = KIND.facade + STYLE_NAMES.indexOf('boelter'), brick = new THREE.Color(Y.walls[0]);
  const wall = (layer, p, q, y0, y1) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / l, 0, (q[0] - p[0]) / l]; b.quad(layer, [p[0], y0, p[1], 0, y0], [q[0], y0, q[1], l, y0], [q[0], y1, q[1], l, y1], [p[0], y1, p[1], 0, y1], n); };
  // A wall from p to q (left to right from outside): brick with a window ribbon a storey, counted down from `top`; drawn from y0 up.
  // Pale columns stand between the bays (`flat`: only painted on), sunshades lean out over the ribbons above `shade`
  const face = (p, q, top, y0, { flat = false, shade = null, foot = y0 } = {}) => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], o = [-t[1], t[0]], rows = Math.ceil((top - y0) / STOREY - 0.01), low = top - rows * STOREY, c = Math.cos(d.angle), s = Math.sin(d.angle), n = [o[0] * c - o[1] * s, 0, o[0] * s + o[1] * c];
    const at = (m, y) => { const [x, z] = world(p[0] + t[0] * m, p[1] + t[1] * m); return [x, y, z, m, y - low]; }, P = (m, k) => [p[0] + t[0] * m + o[0] * k, p[1] + t[1] * m + o[1] * k];
    mesh.quad(at(0, y0), at(l, y0), at(l, top), at(0, top), n, kind, brick, [l, top - low]);
    if (l < 3) return;
    const m = Math.max(1, Math.floor(l / Y.bay + 0.5)), w = l / m, r = 0.24;
    if (y0 > FOOT + 1) wall('brickwall', P(0, 0.015), P(l, 0.015), y0, low + 1.3); // over the pale foot the pattern draws
    for (let i = 0; i <= m; i++) {
      const a = Math.min(l - r - 0.05, Math.max(r + 0.05, i * w));
      if (flat) { wall('post', P(a - r, 0.02), P(a + r, 0.02), y0, top); continue; }
      const A = P(a - r - 0.05, 0), B = P(a - r, 0.4), C = P(a + r, 0.4), D = P(a + r + 0.05, 0); wall('post', A, B, foot, top); wall('post', B, C, foot, top); wall('post', C, D, foot, top); b.flat('post', [A, B, C, D], top);
      if (shade === null || i === m) continue;
      for (let k = 0; k < rows; k++) {
        const y = low + k * STOREY + 3.3, z = y - 0.95, e0 = i * w + 0.32, e1 = (i + 1) * w - 0.32; if (z < shade) continue;
        const v = (m, k, y) => { const [x, zz] = P(m, k); return [x, y, zz, m, y]; }, up = [o[0], 0.5, o[1]], T = [0.03, 0.55];
        b.quad('shade', v(e0, T[1], z), v(e1, T[1], z), v(e1, T[0], y), v(e0, T[0], y), up); b.quad('under', v(e0, T[0], y - 0.12), v(e1, T[0], y - 0.12), v(e1, T[1], z), v(e0, T[1], z), [-o[0], -0.5, -o[1]]);
        for (const g of [0.3, 0.55, 0.8]) { const j = 0.03 + 0.52 * g, h = y - 0.95 * g; b.quad('under', v(e0, j + 0.03, h - 0.02), v(e1, j + 0.03, h - 0.02), v(e1, j + 0.01, h + 0.03), v(e0, j + 0.01, h + 0.03), up); } // its slats
      }
    }
  };
  const rail = (u0, u1, v0, v1, y) => b.box('trim', u0, u1, y, y + RAIL, v0, v1);
  const roof = (l, u0, u1, v0, v1, y) => b.flat(l, rectangle(u0, u1, v0, v1), y);
  const block = (l, top, u0, u1, v0, v1, y0, y1) => b.box(l, u0, u1, y0, y1, v0, v1, { topLayer: top });

  // ---- west, south and north wings: seven storeys, most of them below the Court of Sciences
  const L = LEDGE + 0.02;
  face([W, 37.01], [W, SW], LOW, FOOT); face([W, N], [W, 37.01], LOW, -7.2, { shade: -7 }); // a blind service storey in front, below
  wall('brickwall', [L, N], [L, 37.01], FOOT, -8.2); wall('trim', [L, N], [L, 37.01], -8.2, -7.2); wall('brickwall', [L, 37.01], [W, 37.01], FOOT, -7.2); wall('brickwall', [W, N], [L, N], FOOT, -7.2); roof('red', L, W, N, 37.01, -7.2);
  for (let v = -43; v < 34; v += 7.4) { wall('vent', [LEDGE, v], [LEDGE, v + 2.6], -18.9, -15.2); wall('trim', [LEDGE, v + 4.4], [LEDGE, v + 5], FOOT, -8.2); }
  face([W, SW], [-20.2, SW], LOW, FOOT); wall('brickwall', [-20.2, SW], [-20.2, S], FOOT, LOW); face([-20.2, S], [CE, S], LOW, FOOT, { shade: -13 });
  face([CE, N], [W, N], LOW, FOOT, { flat: true });
  // the court
  face([CW, CS], [CW, CN], LOW, FOOT); face([CW, CN], [CE, CN], LOW, FOOT); face([CE, CS], [CW, CS], LOW, FOOT); face([CE, CN], [CE, CS], HIGH, FOOT);
  b.box('trim', CW, -11.67, 9.1, 9.7, CN, CS, { skip: 'left', bottom: true });
  // red roofs, white on the south wing
  roof('red', W, CE, N, CN, LOW); roof('red', W, CW, CN, CS, LOW); roof('red', W, -20.2, CS, SW, LOW); roof('white', -20.2, CE, CS, S, LOW);
  rail(W, W + 1.07, N, SW, LOW); rail(W + 1.07, -20.2, SW - 1.07, SW, LOW); rail(-20.2, CE, S - 1.07, S, LOW); rail(W + 1.07, CE, N, N + 0.96, LOW);
  rail(CW - 1.07, CW, CN - 1.07, CS + 1.07, LOW); rail(CW, CE, CN - 1.07, CN, LOW); rail(CW, CE, CS, CS + 1.07, LOW);

  // ---- east wing: one storey more, its ends 2 m forward
  const cream = (p, q, skip = -1) => { // ground storey: cream wall and wide windows
    const l = Math.abs(q[1] - p[1]), m = Math.max(1, Math.floor(l / Y.bay + 0.5)), w = l / m, u = p[0]; wall('cream', p, q, FOOT, G + STOREY);
    for (let i = 0; i < m; i++) { const v = p[1] - i * w; if (i !== skip) { wall('glassy', [u + 0.02, v - 0.5], [u + 0.02, v - w + 0.5], G + 1, G + 3.3); for (let k = 1; k < 4; k++) { const x = v - 0.5 - ((w - 1) * k) / 4; wall('bar', [u + 0.03, x + 0.05], [u + 0.03, x - 0.05], G + 1, G + 3.3); } wall('bar', [u + 0.03, v - 0.5], [u + 0.03, v - w + 0.5], G + 1.7, G + 1.8); } }
  };
  const east = { shade: G + 4, foot: FOOT };
  for (const [p, q, door] of [[[E2, S], [E2, SB], -1], [[E, SB], [E, NB], 3], [[E2, NB], [E2, N], -1]]) { cream(p, q, door); face(p, q, HIGH, G + STOREY, east); }
  face([E, NB], [E2, NB], HIGH, FOOT); face([E2, SB], [E, SB], HIGH, FOOT);
  face([CE, S], [E2, S], HIGH, FOOT, { shade: -7 }); face([E2, N], [CE, N], HIGH, FOOT, { flat: true }); face([CE, N], [CE, CN], HIGH, LOW, { flat: true }); face([CE, CS], [CE, S], HIGH, LOW, { flat: true });
  roof('red', CE, E, N, S, HIGH); roof('red', E, E2, N, NB, HIGH); roof('red', E, E2, SB, S, HIGH);
  rail(CE, CE + 1.07, N, S, HIGH); rail(CE + 1.07, E2, S - 1.07, S, HIGH); rail(CE + 1.07, E2, N, N + 0.96, HIGH); rail(E - 1.07, E, NB - 1.07, SB + 1.07, HIGH);
  rail(E2 - 1.07, E2, N + 0.96, NB, HIGH); rail(E2 - 1.07, E2, SB, S - 1.07, HIGH); rail(E, E2 - 1.07, NB - 1.07, NB, HIGH); rail(E, E2 - 1.07, SB, SB + 1.07, HIGH);

  // ---- on the roofs
  const P = 18.4; block('pent', 'white', 24.26, 36.4, -27.99, 27.87, HIGH, P); block('pent', 'white', 24.26, 38.4, -36.13, -27.99, HIGH, P); block('pent', 'white', 24.26, 38.4, 27.87, 40.01, HIGH, P);
  wall('glassy', [36.42, 26], [36.42, -26], HIGH + 1.3, P - 1); for (let v = 25; v > -26; v -= 3) wall('bar', [36.44, v + 0.07], [36.44, v - 0.07], HIGH + 1.3, P - 1);
  for (const [v0, v1] of [[-34.13, CN], [CS, 34.01]]) block('brickwall', 'white', -28.74, -15.6, v0, v1, LOW, 18.3); // lifts and stairs
  block('pent', 'white', -15.6, 6.4, -40.13, -27.1, LOW, 13.8); block('pent', 'white', -27.74, -15.6, -37.13, -34.13, LOW, 13.3); block('pent', 'white', -27.74, -15.6, 34.01, 38.01, LOW, 13.3);
  for (const [u, v, a, c, h] of [[-28, -17, 5, 6, 2], [-22, -13, 3, 5, 1.6], [-28, -7, 5, 4, 3.4], [-20, -3, 3, 3, 3.6], [-28, 5, 4, 6, 1.9], [-27, 15, 6, 5, 3.8], [11, -33, 4, 5, 1.6], [2, 33, 6, 4, 1.3], [12, 38, 5, 3, 1.4]]) block('plant', 'plant', u - a / 2, u + a / 2, v - c / 2, v + c / 2, LOW, LOW + h);
  for (const u of [-31.5, -24.2]) b.box('trim', u - 0.25, u + 0.25, LOW + 2.2, LOW + 2.6, -22, 20, { bottom: true }); // pipe runs

  // ---- the pavilion in the court
  b.box('cream', 1.4, CE, FOOT, -5.8, -8.06, 7.94, { skip: 'right', topLayer: 'white' });
  for (const y of [-14.6, -10.3]) { wall('glassy', [1.38, -7.4], [1.38, 7.3], y + 0.6, y + 3.3); wall('glassy', [2, 7.96], [19.5, 7.96], y + 0.6, y + 3.3); wall('glassy', [19.5, -8.08], [2, -8.08], y + 0.6, y + 3.3);
    for (let i = 1; i < 6; i++) { wall('bar', [1.36, -7.4 + i * 2.45], [1.36, -7.3 + i * 2.45], y + 0.6, y + 3.3); for (const s of [1, -1]) { const u = 2 + i * 2.9, v = s > 0 ? 7.98 : -8.1; wall('bar', [u - s * 0.05, v], [u + s * 0.05, v], y + 0.6, y + 3.3); } }
  }

  // ---- main entrance: a glass front in the middle bay, steps between brick walls with planters, the name on the right-hand one
  const mid = (NB + SB) / 2, half = (SB - NB) / 14 - 0.35, X = (v0, v1, y0, y1, k, l) => wall(l, [E + k, v0], [E + k, v1], y0, y1);
  X(mid + half, mid - half, G, G + 3.6, 0.03, 'glassy');
  for (const y of [G + 0.02, G + 2.25, G + 3.5]) X(mid + half, mid - half, y, y + 0.12, 0.06, 'bar');
  for (let i = 0; i <= 8; i++) { const v = mid + half - (half * i) / 4; X(v + 0.05, v - 0.05, G, G + 3.6, 0.06, 'bar'); }
  for (const c of [1, -1]) for (const e of [-0.85, 0, 0.85]) X(mid + c * half * 0.5 + e + 0.09, mid + c * half * 0.5 + e - 0.09, G, G + 2.25, 0.08, 'bar');
  b.box('tread', E, STAIR.top, FOOT, G, STAIR.n, STAIR.s, { skip: 'left' });
  for (let i = 0; i < STAIR.steps; i++) b.box('tread', STAIR.top + i * STAIR.run, STAIR.top + (i + 1) * STAIR.run, FOOT, G - (i + 1) * STAIR.rise, STAIR.n, STAIR.s, { skip: 'left' });
  for (const [v0, v1] of [[-15.06, STAIR.n], [STAIR.s, 11.94]]) {
    b.box('rubble', E, FRONT, FOOT, -3.8, v0, v1, { skip: 'left top' }); b.box('brickwall', E, FRONT, -3.8, BED, v0, v1, { skip: 'left' });
    b.box('trim', FRONT - 0.5, FRONT, BED, BED + 0.08, v0, v1); b.box('bed', E + 0.6, FRONT - 0.7, BED, BED + 0.55, v0 + 0.7, v1 - 0.7);
  }
  let o = 0; const e = 0.085; // lettering through b.sign is not drawn by the game
  for (const ch of 'BOELTER HALL') { const g = GLYPHS[ch]; if (g) g.forEach((row, i) => { for (const m of row.matchAll(/#+/g)) { const a = STAIR.n - 0.7 - o - m.index * e, y = -2.85 - i * e; wall('letter', [FRONT + 0.02, a], [FRONT + 0.02, a - m[0].length * e], y - e, y); } }); o += ((g?.[0].length ?? 2) + 1) * e; }
}

// Laboratories either side of a middle corridor in every wing. A guess, but for the floor heights.
buildBoelter.interior = () => {
  const walls = [], color = (h) => new THREE.Color(h).toArray();
  const line = (u0, v0, u1, v1, y0, y1, every = 7) => { // a wall with a doorway in every stretch
    const l = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.round(l / every)), at = (t) => [u0 + ((u1 - u0) * t) / l, v0 + ((v1 - v0) * t) / l];
    for (let i = 0; i < n; i++) { const a = (l * i) / n, z = (l * (i + 1)) / n, m = (a + z) / 2; walls.push([...at(a), ...at(m - 0.8), y0, y1], [...at(m + 0.8), ...at(z), y0, y1]); }
  };
  const floors = Array.from({ length: 8 }, (_, k) => FOOT + 0.1 + k * STOREY);
  floors.forEach((y, k) => {
    const top = y + STOREY - 1;
    for (const u of k < 7 ? [-26.5, -23] : []) line(u, -34, u, 34, y, top); for (const u of [28.5, 32]) line(u, -34, u, 34, y, top);
    if (k < 7) { for (const v of [-36.5, -33.5, 33, 36]) line(-34, v, 28, v, y, top); for (let u = -12; u < 20; u += 8) walls.push([u, N + 1, u, -36.5, y, top], [u, -33.5, u, CN - 1, y, top], [u, CS + 1, u, 33, y, top], [u, 36, u, S - 1, y, top]); }
    for (let v = -26; v < 30; v += 8) { if (k < 7) walls.push([W + 1, v, -26.5, v, y, top], [-23, v, CW - 1, v, y, top]); walls.push([CE + 1, v, 28.5, v, y, top], [32, v, E - 1, v, y, top]); }
  });
  return { floors, walls, columns: [], floorColor: color('#A8A196'), wallColor: color('#E3DECB') };
};

buildBoelter.stairs = ['osm/way/958331357'];
buildBoelter.grade = (u, v, h) => { // the ground stays under the steps and planters, and level in front of them
  if (u < E - 1 || u > 46.5 || v < -15.06 || v > 11.94) return h;
  if (v > STAIR.n - 0.9 && v < STAIR.s + 0.9) return u > STAIR.top + STAIR.steps * STAIR.run - 0.4 ? -4.25 : Math.min(h, -4.9);
  return u < FRONT - 0.3 ? Math.min(h, -4.6) : Math.min(h, -4.0);
};
