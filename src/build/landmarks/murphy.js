// Murphy Hall: three brick wings under hipped tile roofs, joined by two glazed links; limestone portal with steps on the west side.
// Sources and guesses: research/way-422876600.md. Local metres: u east, v south, y absolute.
// The survey gives one flat roof at 12.86 for everything; the wings, eaves and ridges here are read from the lidar.
import * as THREE from 'three';
import { KIND } from '../mesh.js';
import { STYLES, STYLE_NAMES } from '../styles.js';
import { localToWorld, builderFor } from '../buildings.js';
import { rectangle } from '../kit.js';

const FOOT = -8.66, STOREY = 4.47, G = -0.07; // G: the floor behind the west portal; every storey counts from there
const WEST = 13.34, MID = 8.6, EAST = 11.9, LINK = 8.2;
const DOOR = { u: -53, v: 23, half: 3.4 }, STEP = { n: 19, s: 27, rise: 0.169, run: 0.5, rest: 2 }; // the risers at both ends of the landing stand on lines of the 1 m cells, or a gap opens there
const COLORS = {
  portal: ['stone', '#D9CDB6'], panel: ['stone', '#CDBFA6'], spandrel: ['stone', '#D3C7B1'], pave: ['stone', '#BDB3A2'], tread: ['stone', '#CFC7B8'], flat: ['gravel', '#B9B2A4'], lowTile: ['tile', '#A9796A'],
  pane: ['glass', '#33424D'], door: ['glass', '#4A5350'], bronzeBar: ['plain', '#6E6455'], letter: ['plain', '#3E362E'], lamp: ['plain', '#EDE6D2'], shrub: ['plain', '#56743F'], plant: ['stone', '#C9CBC8'],
};
const GLYPHS = { M: ['#   #', '## ##', '# # #', '#   #', '#   #'], U: ['#  #', '#  #', '#  #', '#  #', '####'], R: ['### ', '#  #', '### ', '# # ', '#  #'], P: ['####', '#  #', '####', '#   ', '#   '], H: ['#  #', '#  #', '####', '#  #', '#  #'], Y: ['# #', '# #', ' # ', ' # ', ' # '], A: [' ## ', '#  #', '####', '#  #', '#  #'], L: ['#  ', '#  ', '#  ', '#  ', '###'] };
const tread = (u) => { // height of the west steps: two flights of five with a landing between
  const top = -55.4, a = top - 5 * STEP.run, b = a - STEP.rest;
  return u >= top ? G : u >= a ? G - Math.ceil((top - u) / STEP.run) * STEP.rise : u >= b ? G - 5 * STEP.rise : G - (5 + Math.ceil((b - u) / STEP.run)) * STEP.rise;
};

export function buildMurphy(mesh, d) {
  for (const [name, [kind, hex]] of Object.entries(COLORS)) { const c = new THREE.Color(hex); mesh.layers[name] = { triangle: (...a) => mesh.triangle(...a.slice(0, 6), KIND[kind], c) }; }
  mesh.layers.roof.color = new THREE.Color('#BC8068');
  const b = builderFor(mesh, d), world = localToWorld(d), S = STYLES.murphy, kind = KIND.facade + STYLE_NAMES.indexOf('murphy'), brick = new THREE.Color(S.walls[0]);
  const wall = (layer, p, q, y0, y1) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / l, 0, (q[0] - p[0]) / l]; b.quad(layer, [p[0], y0, p[1], 0, y0], [q[0], y0, q[1], l, y0], [q[0], y1, q[1], l, y1], [p[0], y1, p[1], 0, y1], n); };
  // Brick wall from p to q (left to right from outside) with `storeys` rows of windows down from the eaves, stone base below them,
  // and stone panels joining the windows of the two floors under the top one
  const face = (p, q, top, storeys) => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], low = top - storeys * STOREY, c = Math.cos(d.angle), s = Math.sin(d.angle), n = [-t[1] * c - t[0] * s, 0, -t[1] * s + t[0] * c];
    const at = (o, y) => { const [x, z] = world(p[0] + t[0] * o, p[1] + t[1] * o); return [x, y, z, o, y - low]; };
    mesh.quad(at(0, FOOT), at(l, FOOT), at(l, top), at(0, top), n, kind, brick, [l, top - low]);
    if (l < 1.7 || storeys < 2) return;
    const m = Math.max(1, Math.floor(l / S.bay + 0.5)), w = l / m, h = (w * S.win[0]) / 2 + S.frame, y = low + Math.max(0, storeys - 3) * STOREY;
    for (let i = 0; i < m; i++) { const o = (i + 0.5) * w, P = (k) => [p[0] + t[0] * k - t[1] * 0.03, p[1] + t[1] * k + t[0] * 0.03]; wall('spandrel', P(o - h), P(o + h), y + (0.53 + S.win[1] / 2) * STOREY + S.frame, y + (1.53 - S.win[1] / 2) * STOREY - S.frame); }
  };
  // A wing: its corners clockwise on the map, with the rows of windows on the wall after each corner (0: hidden inside, left out)
  const wing = (top, pts) => pts.forEach(([u, v, rows], i) => { const e = pts[(i + 1) % pts.length]; if (rows) face([e[0], e[1]], [u, v], top, rows); });
  const roof = (u0, u1, v0, v1, y, rise, ridge) => b.hipRoof(u0, u1, v0, v1, y, rise, { overhang: 0.9, soffit: 'castStone', fascia: 0.25, ...(ridge && { ridge }) });

  // ---- west wing
  wing(WEST, [[-57.5, -25.3, 3], [-30, -25.3, 3], [-30, -6.8, 4], [-31.1, -6.8, 4], [-31.1, 39.9, 4], [-53, 39.9, 3], [-53, 26.4, 3], [-53, 19.6, 3], [-53, -6.8, 3], [-57.5, -6.8, 3]]);
  roof(-53, -31.1, -25.1, 39.9, WEST, 3.4); roof(-57.5, -30, -25.3, -6.8, WEST, 2.7);
  wing(8.3, [[-59.2, -29.8, 2], [-35, -29.8, 2], [-35, -25.3, 0], [-57.5, -25.3, 0], [-57.5, -11.6, 2], [-59.2, -11.6, 2]]);
  b.flat('lowTile', [[-59.2, -29.8], [-35, -29.8], [-35, -25.3], [-57.5, -25.3], [-57.5, -11.6], [-59.2, -11.6]], 8.3);
  b.box('panel', -63.93, -59.2, FOOT, 0.9, -29.8, -11.6, { skip: 'right', topLayer: 'pave' });
  const low = [[-56.7, 29.2, 0], [-53, 29.2, 0], [-53, 39.9, 0], [-31.2, 39.9, 2], [-31.2, 45.1, 2], [-56.7, 45.1, 1]]; // the low wing right of the portal
  wing(4.3, low); face([-53, 29.2], [-56.7, 29.2], 4.3, 1); b.flat('lowTile', low, 4.31);
  b.box('castStone', -57.4, -56.7, 4.05, 4.3, 28.5, 45.8, { bottom: true }); b.box('castStone', -56.7, -31.2, 4.05, 4.3, 45.1, 45.8, { bottom: true });

  // ---- middle wing, with a terrace between its two short arms
  wing(MID, [[-21.5, -10.2, 2], [32, -10.2, 2], [32, 6.2, 0], [31.3, 6.2, 3], [31.3, 12.4, 3], [19.8, 12.4, 3], [19.8, 6.2, 3], [-9.4, 6.2, 3], [-9.4, 12.3, 3], [-20.85, 12.3, 3], [-20.85, 6.2, 3], [-21.5, 6.2, 3]]);
  face([32, 6.2], [32, -10.2], MID, 3); face([31.3, 6.2], [32, 6.2], MID, 3);
  roof(-21.5, 32, -10.2, 6.2, MID, 2.8); roof(-20.85, -9.4, -5, 12.3, MID + 0.02, 1.9, 'z'); roof(19.8, 31.3, -5, 12.4, MID + 0.02, 1.9, 'z');
  face([-9.4, 12.2], [19.8, 12.2], 4.3, 2); b.flat('flat', rectangle(-9.4, 19.8, 6.2, 12.2), 4.3);

  // ---- east wing: a long roof with a trench for machinery along its ridge
  wing(EAST, [[39.3, -31.1, 3], [74.8, -31.1, 4], [74.8, -13.9, 4], [65.7, -13.9, 4], [65.7, 20.3, 4], [41.9, 20.3, 4], [41.9, -13.9, 3], [39.3, -13.9, 3]]);
  roof(39.3, 74.8, -31.1, -13.9, EAST, 2.2);
  const O = [41, 66.6, -22, 21.2], I = [49.5, 55.2, -16, 12.5], e = EAST + 0.25, r = 14.2;
  b.box('castStone', O[0], O[1], EAST, e, O[2], O[3], { skip: 'top back', bottom: true });
  const slope = (p, q, a, c, n) => { const k = Math.hypot(a[0] - p[0], a[1] - p[1], r - e), along = (z) => (n[0] ? z[1] : z[0]); b.quad('roof', [p[0], e, p[1], along(p), 0], [q[0], e, q[1], along(q), 0], [c[0], r, c[1], along(c), k], [a[0], r, a[1], along(a), k], n); };
  slope([O[0], O[2]], [O[0], O[3]], [I[0], I[2]], [I[0], I[3]], [-1, 1, 0]); slope([O[1], O[2]], [O[1], O[3]], [I[1], I[2]], [I[1], I[3]], [1, 1, 0]);
  slope([O[0], O[3]], [O[1], O[3]], [I[0], I[3]], [I[1], I[3]], [0, 1, 1]); slope([O[0], O[2]], [O[1], O[2]], [I[0], I[2]], [I[1], I[2]], [0, 1, -1]);
  b.quad('plant', [I[0], 12.3, I[2]], [I[0], 12.3, I[3]], [I[0], r, I[3]], [I[0], r, I[2]], [1, 0, 0]); b.quad('plant', [I[1], 12.3, I[2]], [I[1], 12.3, I[3]], [I[1], r, I[3]], [I[1], r, I[2]], [-1, 0, 0]);
  b.quad('plant', [I[0], 12.3, I[2]], [I[1], 12.3, I[2]], [I[1], r, I[2]], [I[0], r, I[2]], [0, 0, 1]); b.quad('plant', [I[0], 12.3, I[3]], [I[1], 12.3, I[3]], [I[1], r, I[3]], [I[0], r, I[3]], [0, 0, -1]);
  b.flat('flat', rectangle(I[0], I[1], I[2], I[3]), 12.3); for (const v of [-13, -5, 3, 9]) b.box('plant', 51, 53.6, 12.3, 13.7, v - 1.6, v + 1.6);

  // ---- the links: glass between limestone uprights, and terraces south of them
  const link = (p, q, y0) => { // from p to q along u; uprights stand 0.4 m in front
    const l = Math.abs(q[0] - p[0]), s = Math.sign(q[0] - p[0]), n = Math.round(l / 2.1), f = p[1];
    wall('panel', p, q, FOOT, y0 + 0.5); wall('pane', p, q, y0 + 0.5, LINK - 0.6); wall('portal', p, q, LINK - 0.6, LINK);
    for (let i = 0; i <= n; i++) { const u = p[0] + s * (0.3 + ((l - 0.6) * i) / n); b.box('portal', u - 0.3, u + 0.3, FOOT, LINK - 0.05, s > 0 ? f : f - 0.4, s > 0 ? f + 0.4 : f, { skip: s > 0 ? 'back' : 'front' }); }
    for (const y of [y0 + 2.8, y0 + 5.2]) wall('bronzeBar', [p[0], f + s * 0.04], [q[0], f + s * 0.04], y, y + 0.25);
  };
  const N1 = -9.07, L1 = [-30, -21.5];
  wall('pane', [L1[1], N1], [L1[0], N1], FOOT, LINK); link([L1[0], 5.2], [L1[1], 5.2], -0.2); b.flat('flat', rectangle(...L1, N1, 5.2), LINK);
  link([39.3, -10.07], [32, -10.07], -1.9); link([32, 0.7], [41.9, 0.7], -0.2); wall('spandrel', [41.9, -13.9], [41.9, -13.8], FOOT, LINK); b.flat('flat', rectangle(32, 41.9, -10.07, 0.7), LINK);
  b.box('panel', -31.1, -20.85, FOOT, -0.2, 5.2, 17.6, { skip: 'back left', topLayer: 'pave' }); b.box('panel', 31.3, 41.9, FOOT, -0.2, 0.7, 9.6, { skip: 'back right', topLayer: 'pave' });

  // ---- lattice window: glass with crossed bronze bars. P(o, y, k): a point o along, k in front of the wall
  const lattice = (P, n, a, z, y0, y1, cells) => {
    const q = (o0, ya, o1, yb, w) => { const l = Math.hypot(o1 - o0, yb - ya), i = (-(yb - ya) / l) * w, j = ((o1 - o0) / l) * w; b.quad('bronzeBar', P(o0 - i, ya - j, 0.11), P(o1 - i, yb - j, 0.11), P(o1 + i, yb + j, 0.11), P(o0 + i, ya + j, 0.11), n); };
    b.quad('pane', P(a, y0, 0.07), P(z, y0, 0.07), P(z, y1, 0.07), P(a, y1, 0.07), n);
    for (let i = 0; i <= cells; i++) { const o = a + ((z - a) * i) / cells; q(o, y0, o, y1, 0.05); if (i < cells) { const o2 = o + (z - a) / cells; q(o, y0, o2, y1, 0.035); q(o, y1, o2, y0, 0.035); } }
    for (const y of [y0, (y0 + y1) / 2, y1]) q(a, y, z, y, 0.05);
  };
  const doors = (P, n, a, z, y0, y1) => { // four glazed leaves under a transom
    b.quad('door', P(a, y0, 0.07), P(z, y0, 0.07), P(z, y1, 0.07), P(a, y1, 0.07), n);
    const bar = (o0, o1, ya, yb) => b.quad('bronzeBar', P(o0, ya, 0.11), P(o1, ya, 0.11), P(o1, yb, 0.11), P(o0, yb, 0.11), n);
    for (let i = 0; i <= 4; i++) { const o = a + ((z - a) * i) / 4; bar(o - 0.1, o + 0.1, y0, y1); } bar(a, z, y1 - 0.85, y1 - 0.68); bar(a, z, y1 - 0.12, y1); bar(a, z, y0, y0 + 0.25);
  };

  const letters = (P, n, y, e, k) => { // the name in small strokes of size e, centred, standing on y (lettering through b.sign is not drawn by the game)
    let o = (-e * [...'MURPHY HALL'].reduce((w, c) => w + (GLYPHS[c]?.[0].length ?? 2) + 1, -1)) / 2;
    for (const c of 'MURPHY HALL') { const g = GLYPHS[c]; if (g) g.forEach((row, i) => { for (const m of row.matchAll(/#+/g)) { const a = o + m.index * e, z = a + m[0].length * e, t = y + (5 - i) * e; b.quad('letter', P(a, t - e, k), P(z, t - e, k), P(z, t, k), P(a, t, k), n); } }); o += ((g?.[0].length ?? 2) + 1) * e; }
  };

  // ---- west portal
  const { u: U, v: V, half: H } = DOOR, W = (o, y, k) => [U - k, y, V + o], west = [-1, 0, 0], inner = H - 0.9, T = 8.5;
  for (const s of [-1, 1]) b.box('portal', U - 0.45, U, FOOT, T, Math.min(V + s * H, V + s * inner), Math.max(V + s * H, V + s * inner), { skip: 'right' });
  b.box('portal', U - 0.45, U, 7.75, T, V - inner, V + inner, { skip: 'right front back', bottom: true });
  b.quad('panel', W(-inner, 3.25, 0.12), W(inner, 3.25, 0.12), W(inner, 5.75, 0.12), W(-inner, 5.75, 0.12), west);
  lattice(W, west, -inner, inner, 5.75, 7.75, 6); doors(W, west, -inner, inner, G, 3.25);
  letters(W, west, 3.65, 0.09, 0.14);
  for (const s of [-1, 1]) { const o = V + s * (H + 0.55); b.box('bronzeBar', U - 0.35, U, 2.2, 3.3, o - 0.2, o + 0.2, { skip: 'right', bottom: true }); b.box('lamp', U - 0.38, U - 0.03, 2.35, 3.15, o - 0.15, o + 0.15, { skip: 'right' }); }
  // its steps, between low walls with planters
  b.box('tread', -55.4, U, FOOT, G, STEP.n, STEP.s, { skip: 'right' });
  const flight = (from, y) => { for (let i = 0; i < 5; i++) b.box('tread', from - (i + 1) * STEP.run, from - i * STEP.run, FOOT, y - (i + 1) * STEP.rise, STEP.n, STEP.s, { skip: 'right' }); return from - 5 * STEP.run; };
  const a = flight(-55.4, G), y = G - 5 * STEP.rise; b.box('tread', a - STEP.rest, a, FOOT, y, STEP.n, STEP.s, { skip: 'right' }); const end = flight(a - STEP.rest, y);
  for (const [v0, v1] of [[STEP.n - 1.1, STEP.n], [STEP.s, STEP.s + 1.1]]) {
    b.box('panel', a, U, FOOT, G + 0.55, v0, v1, { skip: 'right' }); b.box('panel', end + 0.3, a, FOOT, y + 0.35, v0, v1, { skip: 'right' });
    for (const [u, h] of [[-56.7, G + 0.55], [-61.3, y + 0.35]]) { b.box('portal', u - 0.6, u + 0.6, h, h + 0.8, v0 + 0.02, v1 - 0.02); b.box('shrub', u - 0.75, u + 0.75, h + 0.8, h + 1.6, v0 - 0.1, v1 + 0.1, { bottom: true }); }
  }

  // ---- north entrance in the west link: three tall bays, lattice above, doors in the middle one
  const M = (L1[0] + L1[1]) / 2, Q = (o, y, k) => [M - o, y, N1 - k], north = [0, 0, -1], g = -1.1;
  for (const o of [-3.9, -1.5, 1.5, 3.9]) b.box('portal', M - o - 0.35, M - o + 0.35, FOOT, LINK - 0.05, N1 - 0.45, N1, { skip: 'front' });
  const plate = (l, o0, o1, y0, y1, k) => b.quad(l, Q(o0, y0, k), Q(o1, y0, k), Q(o1, y1, k), Q(o0, y1, k), north);
  for (const [o0, o1] of [[-3.55, -1.85], [1.85, 3.55]]) { plate('panel', o0, o1, FOOT, 3.6, 0.08); lattice(Q, north, o0, o1, 3.6, 7.5, 2); }
  doors(Q, north, -1.15, 1.15, g, 2.2); plate('panel', -1.15, 1.15, 2.2, 3.6, 0.09); lattice(Q, north, -1.15, 1.15, 3.6, 7.5, 3); plate('portal', -3.55, 3.55, 7.5, LINK, 0.12);
  letters(Q, north, 2.75, 0.045, 0.11);
}

buildMurphy.stairs = ['osm/way/1026506149'];
buildMurphy.grade = (u, v, h) => (u > -62.6 && u < DOOR.u + 1 && v > STEP.n - 0.9 && v < STEP.s + 0.9 ? Math.min(h, tread(u) - 0.7) : h); // the ground stays under the steps
