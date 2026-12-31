// John Wooden Center: big plain blocks of beige concrete round a glass entrance hall, a deep pillared porch under a planted ledge that turns
// the corner to Bruin Plaza, broad steps with brick planters, and on the field side a brick wing with a tile roof and a corner turret.
// As it stood before the 2024 building works. Sources and guesses: research/way-422876578.md. Local metres: u east, v south, y absolute. Heights read from the lidar.
import * as THREE from 'three';
import { KIND } from '../mesh.js';
import { STYLE_NAMES } from '../styles.js';
import { builderFor } from '../buildings.js';
import { wall } from '../kit-walls.js';
import { circle } from '../kit.js';

// Cell rows start at FOOT - 0.02, u -45.5 and v -49.55 (coping and eave of the tiled wing); every wall keeps 0.3 m or more in its cell
const FOOT = -18.23, PODIUM = -15.9, SOFFIT = -12.65, LEDGE = -10.5, RIM = -9.9, STRIP = -8.5, FRONT = -6.2, PLAZA = -17.23;
const WEST = -4.7, EAST = -3, GAP = -6.6, SOUTH = -6.35;
const STEP = { n: 7, run: 0.5, rise: 0.19, k: 5.65 }, D = [0.669, -0.744], N = [0.744, 0.669]; // along the corner face, and out of it
const F1 = [37.77, 47.3], off = (s, k) => [F1[0] + D[0] * s + N[0] * k, F1[1] + D[1] * s + N[1] * k], turn = (k) => [F1[0] + k * 0.445, F1[1] + k]; // s along the corner face, k out of it; where the two fronts meet, k out
const OPEN = 9.5; // the porch takes up this much of the corner face
const COLORS = {
  Wall: ['stone', '#CDC0A8'], Joint: ['plain', '#A99D88'], Soffit: ['stone', '#B9AC97'], Step: ['stone', '#BDBAB0'], Pave: ['brick', '#A5705F'], Flat: ['gravel', '#6F6C66'], Pale: ['gravel', '#B9B6AD'], Red: ['brick', '#BA8B79'], Coping: ['stone', '#DDD0B4'], Tile: ['tile', '#BE7A60'],
  Glass: ['glass', '#38444E'], Bar: ['plain', '#DCD0B6'], Blue: ['plain', '#4F7090'], Sky: ['glass', '#64839B'], Door: ['glass', '#26303A'], Letter: ['plain', '#6B604F'], Box: ['stone', '#C6C6C0'], Leaf: ['plain', '#5F7C42'], Leaf2: ['plain', '#87995C'], Leaf3: ['plain', '#B4713F'], Hedge: ['plain', '#4C6B38'],
};
const GLYPHS = { J: ['  #', '  #', '  #', '# #', '###'], O: ['####', '#  #', '#  #', '#  #', '####'], H: ['#  #', '#  #', '####', '#  #', '#  #'], N: ['#  #', '## #', '# ##', '#  #', '#  #'], W: ['#   #', '#   #', '# # #', '## ##', '#   #'], D: ['### ', '#  #', '#  #', '#  #', '### '], E: ['###', '#  ', '## ', '#  ', '###'], C: ['####', '#   ', '#   ', '#   ', '####'], T: ['###', ' # ', ' # ', ' # ', ' # '], R: ['### ', '#  #', '### ', '# # ', '#  #'] };

export function buildWooden(mesh, d) {
  for (const [name, [kind, hex]] of Object.entries(COLORS)) { const c = new THREE.Color(hex); mesh.layers[name] = { triangle: (...a) => mesh.triangle(...a.slice(0, 6), KIND[kind], c) }; }
  const b = builderFor(mesh, d);
  // The wall from p to q, left to right as seen from outside. at(s, y, t): s along it, t out of it
  const plane = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = [-e[1], 0, e[0]]; return { l, n, at: (s, y, t = 0) => [p[0] + e[0] * s + n[0] * t, y, p[1] + e[1] * s + n[2] * t, s, y] }; };
  const piece = (F, layer, s0, s1, y0, y1, t = 0) => { if (s1 - s0 > 0.01 && y1 - y0 > 0.01) b.quad(layer, F.at(s0, y0, t), F.at(s1, y0, t), F.at(s1, y1, t), F.at(s0, y1, t), F.n); };
  const write = (F, text, s, y, e, t) => { let o = s - (e * [...text].reduce((w, c) => w + (GLYPHS[c]?.[0].length ?? 2) + 1, -1)) / 2; for (const c of text) { const g = GLYPHS[c]; g?.forEach((row, r) => { for (const m of row.matchAll(/#+/g)) piece(F, 'Letter', o + m.index * e, o + (m.index + m[0].length) * e, y + (4 - r) * e, y + (5 - r) * e, t); }); o += ((g?.[0].length ?? 2) + 1) * e; } };
  // Bare concrete, cast in panels: joints every 4.6 m and every 3.1 m down from the top
  const conc = (p, q, y0, y1, joints = true) => { const F = plane(p, q); piece(F, 'Wall', 0, F.l, y0, y1); if (joints && F.l > 3) { const n = Math.round(F.l / 4.6); for (let i = 1; i < n; i++) piece(F, 'Joint', (F.l * i) / n - 0.03, (F.l * i) / n + 0.03, y0, y1, 0.01); for (let y = y1 - 3.1; y > y0 + 0.5; y -= 3.1) piece(F, 'Joint', 0, F.l, y - 0.03, y + 0.03, 0.01); } return F; };
  const run = (pts, y0, y1, joints) => pts.slice(1).map((q, i) => conc(pts[i], q, y0, y1, joints)); // walls along a line of corners
  // Glass in dark blue bars, panes about w wide and h high
  const glazed = (p, q, y0, y1, w = 1.6, h = 1.9, bar = 'Blue', pane = bar === 'Blue' ? 'Sky' : 'Glass') => {
    const F = plane(p, q), n = Math.max(1, Math.round(F.l / w)), m = Math.max(1, Math.round((y1 - y0) / h)), mid = (y0 + y1) / 2; piece(F, pane, 0, F.l, y0, y1);
    for (let i = 0; i <= n; i++) piece(F, bar, Math.max(0, (F.l * i) / n - 0.06), Math.min(F.l, (F.l * i) / n + 0.06), y0, y1, 0.01); for (let i = 0; i <= m; i++) { const y = y0 + ((y1 - y0) * i) / m; piece(F, bar, 0, F.l, Math.max(y0, y - 0.05), Math.min(y1, y + 0.05), 0.02); } return F;
  };
  // Flat roof with a low rim 0.8 m thick; the outline runs as its walls do
  const inset = (pts, k) => pts.map((p, i) => { const n = pts.length, A = plane(pts[(i + n - 1) % n], p), B = plane(p, pts[(i + 1) % n]), c = 1 + A.n[0] * B.n[0] + A.n[2] * B.n[2]; return [p[0] - (k * (A.n[0] + B.n[0])) / c, p[1] - (k * (A.n[2] + B.n[2])) / c]; });
  const roof = (pts, y, top, layer = 'Flat') => { const I = inset(pts, 0.8), n = pts.length; b.flat(layer, I, y); for (let i = 0; i < n; i++) { const j = (i + 1) % n; b.flat('Wall', [pts[i], pts[j], I[j], I[i]], top); const F = plane(I[j], I[i]); piece(F, 'Wall', 0, F.l, y, top); } };
  const rect = (u0, u1, v0, v1) => [[u0, v0], [u0, v1], [u1, v1], [u1, v0]];

  const rise = (u) => -5.7 + Math.min(1, (u + 8.7) / 6) * 1.5; // the glass roof's height
  // ---- the big blocks. West: courts round an open yard; south-west block with the name; east: the tall gym; a gutter between
  const W = [[-45, -26.5], [-45, 10.6], [-41.7, 10.6], [-41.7, 18.2], [-22.8, 18.2], [-22.8, 33.4], [-7.5, 33.4], [-7.5, -26.5]], Q = [[-44.4, 32.3], [-44.4, 51.9], [-8.7, 51.9], [-8.7, 32.3]];
  run(W, FOOT, WEST + 0.3); conc(W[7], W[0], FOOT, WEST + 0.3); roof(W, WEST, WEST + 0.3);
  { const [, S] = run([Q[0], Q[1], Q[2], [-8.7, 47.9]], FOOT, SOUTH + 0.3); conc([-22.8, 32.3], Q[0], FOOT, SOUTH + 0.3); conc([-8.7, 47.9], Q[3], SOUTH - 0.2, SOUTH + 0.3, false); roof(Q, SOUTH, SOUTH + 0.3); write(S, 'JOHN WOODEN CENTER', S.l - 4.6, -11.9, 0.075, 0.08); }
  const E = rect(-4.3, 43, -33.5, 28.3); run([...E, E[0]], FOOT, EAST + 0.4); roof(E, EAST, EAST + 0.4); b.box('Pale', 9.2, 9.9, EAST, EAST + 0.12, -32.7, 27.5);
  conc([-45, -37], [-45, -26.5], FOOT, -5.7); { const e = plane([-4.3, 28.3], [-7.5, 28.3]); b.quad('Sky', e.at(0, GAP - 0.1), e.at(e.l, GAP - 0.1), e.at(e.l, rise(-7.5)), e.at(0, rise(-4.3)), e.n); }
  b.flat('Flat', rect(-7.5, -4.3, -27, 28.3), GAP); b.flat('Pale', rect(-45, -4.3, -37, -26.5), -5.7); b.flat('Pale', rect(-4.3, 39, -37, -33.5), -5.5);
  for (const [u0, u1, v0, v1, t] of [[-32, -22, -31.6, -29, -2.8], [-39, -33, -31.4, -29.4, -4], [-20, -15.5, -34, -32, -4]]) b.box('Box', u0, u1, -5.7, t, v0, v1);
  b.box('Box', -13.5, -8.5, SOUTH, SOUTH + 1.2, 40, 42); b.box('Box', -21, -17.5, SOUTH, SOUTH + 0.9, 35, 37.5);

  // ---- entrance hall: glass on all sides, its roof rising to the front corner
  const A = [[-8.7, 28.3], [-8.7, 47.9], [0.8, 47.9], [3, 43], [-1, 39], [-1, 28.3]], lid = rise(1);
  { const F = glazed(A[1], A[2], PODIUM, -6.2, 1.6, 2.4), G = plane(A[1], A[2]); // its front, topped by a sloping row of panes
    b.quad('Sky', G.at(0, -6.2), G.at(G.l, -6.2), G.at(6, lid), G.at(0, rise(-8.7)), G.n); b.tri('Sky', G.at(G.l, -6.2), G.at(G.l, lid), G.at(6, lid), G.n);
    b.quad('Blue', G.at(0, rise(-8.7) - 0.25, 0.02), G.at(6, lid - 0.25, 0.02), G.at(6, lid, 0.02), G.at(0, rise(-8.7), 0.02), G.n); piece(G, 'Blue', 6, G.l, lid - 0.25, lid, 0.02); for (let i = 0; i <= 6; i++) piece(G, 'Blue', Math.max(0, (G.l * i) / 6 - 0.06), Math.min(G.l, (G.l * i) / 6 + 0.06), -6.2, rise(-8.7 + (G.l * i) / 6), 0.01);
    piece(F, 'Door', 2, 7.5, PODIUM, PODIUM + 2.5, 0.03); for (let i = 0; i <= 4; i++) piece(F, 'Blue', 2 + i * 1.375 - 0.08, 2 + i * 1.375 + 0.08, PODIUM, PODIUM + 2.6, 0.08); piece(F, 'Blue', 1.9, 7.6, PODIUM + 2.45, PODIUM + 2.65, 0.08); piece(plane(A[1], A[2]), 'Wall', 0, F.l, FOOT, PODIUM); }
  glazed(A[2], A[3], PODIUM, lid, 1.4, 2.4); glazed(A[3], A[4], FRONT - 0.3, lid); glazed(A[4], A[5], FRONT - 0.3, lid); piece(plane(A[2], A[3]), 'Wall', 0, 5.37, FOOT, PODIUM);
  b.quad('Sky', [-8.7, rise(-8.7), 47.9], [-2.7, lid, 47.9], [-2.7, lid, 28.3], [-8.7, rise(-8.7), 28.3], [0, 1, 0]); b.flat('Sky', [[-2.7, 28.3], [-2.7, 47.9], A[2], A[3], A[4], A[5]], lid);
  for (let v = 29.3; v < 48; v += 2.3) { b.quad('Blue', [-8.7, rise(-8.7) + 0.02, v + 0.09], [-2.7, lid + 0.02, v + 0.09], [-2.7, lid + 0.02, v - 0.09], [-8.7, rise(-8.7) + 0.02, v - 0.09], [0, 1, 0]); b.flat('Blue', rect(-2.7, v < 39.2 ? -1.02 : v < 43 ? v - 40.05 : 0.8, v - 0.09, v + 0.09), lid + 0.02); }
  for (const u of [-5.7, -2.7]) b.quad('Blue', [u - 0.09, rise(u) + 0.03, 28.3], [u + 0.09, rise(u) + 0.03, 28.3], [u + 0.09, rise(u) + 0.03, 47.9], [u - 0.09, rise(u) + 0.03, 47.9], [0, 1, 0]);

  // ---- front wing: porch, planted ledge, set-back upper floor with a strip of glass under its thick roof edge
  const F = [[3, F1[1]], F1, off(19.1, 0), [45.03, 28.3]], U = [[3, 43], [38.5, 43], [46.3, 35], [45.03, 28.3]], G = [[3, 40.3], turn(-7), off(OPEN, -7)], M = off(OPEN, 0);
  { const [a, c] = run(F, SOFFIT, RIM, false); conc([3, 43], F[0], SOFFIT, RIM, false); write(c, 'JOHN WOODEN CENTER', 6.2, -11.05, 0.07, 0.08); for (const P of [a, c]) for (let s = P.l - 0.1; s > 0; s -= 6.8) piece(P, 'Joint', s - 0.03, s + 0.03, SOFFIT, RIM, 0.01); }
  conc(M, F[2], FOOT, SOFFIT, false); conc(F[2], F[3], FOOT, SOFFIT, false); conc(G[2], M, FOOT, SOFFIT, false);
  { const g = glazed(G[0], G[1], PODIUM, SOFFIT, 1.7, 1.7, 'Joint'), h = glazed(G[1], G[2], PODIUM, SOFFIT, 1.6, 1.7, 'Joint'); for (const [P, s] of [[g, 8], [g, 22], [h, 3.2]]) { piece(P, 'Door', s - 1.9, s + 1.9, PODIUM, PODIUM + 2.35, 0.03); for (let i = 0; i <= 4; i++) piece(P, 'Joint', s - 1.9 + i * 0.95 - 0.07, s - 1.9 + i * 0.95 + 0.07, PODIUM, PODIUM + 2.4, 0.08); } glazed([3, 43], G[0], PODIUM, SOFFIT, 1.4, 1.7, 'Joint'); }
  b.flat('Soffit', [F[0], F1, turn(-7), G[0]], SOFFIT, -1); b.flat('Soffit', [F1, M, G[2], G[1]], SOFFIT, -1);
  const I = [[3, F1[1] - 0.6], turn(-0.6), off(18.6, -0.6), [45.03, 28.9]]; // inside of the ledge's rim
  for (let i = 0; i < 3; i++) { b.flat('Wall', [F[i], F[i + 1], I[i + 1], I[i]], RIM); const P = plane(I[i + 1], I[i]); piece(P, 'Wall', 0, P.l, LEDGE, RIM); b.flat('Leaf2', i < 2 ? [I[i], I[i + 1], U[i + 1], U[i]] : [I[2], I[3], U[2]], LEDGE); }
  for (let i = 0; i < 2; i++) { const P = plane(U[i], U[i + 1]), g = [0.9, P.l - (i ? 0.9 : 0)]; piece(P, 'Wall', 0, P.l, STRIP, FRONT + 0.35); piece(P, 'Wall', 0, g[0], LEDGE, STRIP); piece(P, 'Wall', g[1], P.l, LEDGE, STRIP); piece(P, 'Glass', g[0], g[1], LEDGE, STRIP, -0.3); b.quad('Soffit', P.at(0, STRIP, 0), P.at(P.l, STRIP, 0), P.at(P.l, STRIP, -0.3), P.at(0, STRIP, -0.3), [0, -1, 0]); for (let s = 3; s < P.l - 2; s += 3.2) piece(P, 'Joint', s - 0.06, s + 0.06, LEDGE, STRIP, -0.29); }
  conc(U[2], U[3], LEDGE, FRONT + 0.35, false); { const a = inset([[-1, 39], ...U, [-1, 28.3]], 0.6); b.flat('Flat', [[-1, 28.3], [-1, 39], [3, 43], [38.5, 43], [46.3, 35], [45.03, 28.3]], FRONT); for (let i = 1; i < 4; i++) { b.flat('Wall', [U[i - 1], U[i], a[i + 1], a[i]], FRONT + 0.35); const P = plane(a[i + 1], a[i]); piece(P, 'Wall', 0, P.l, FRONT, FRONT + 0.35); } }
  { const e = [[45.03, 28.15], [50.3, 22.29], [43.54, 16.52], [43, 16.5], [43, 28.3]]; conc(e[0], e[1], FOOT, -6.4); conc(e[1], e[2], FOOT, -6.4); piece(plane(e[2], e[3]), 'Wall', 0, 0.54, FOOT, -6.4); piece(plane(F[3], e[0]), 'Wall', 0, 0.15, FOOT, -6.4); b.flat('Pale', e, -6.4); }
  // plants: clumps of spiky leaves along the rim, creepers hanging over it
  const rnd = (i) => Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
  for (let i = 0; i < 34; i++) {
    const s = 1 + i * 1.55 + rnd(i) * 0.7, on = s < 34.5, [x, z] = on ? [3 + s, F1[1] - 1.2] : off(s - 34.5 + 0.6, -1.2), h = 0.9 + rnd(i + 50) * 0.9, r = 0.45 + rnd(i + 90) * 0.4, layer = ['Leaf', 'Leaf2', 'Leaf', 'Leaf3'][Math.floor(rnd(i + 7) * 4)];
    b.pyramid(layer, circle(x, z, r * 0.6, 5, i), LEDGE, [x, LEDGE + h, z]); for (let k = 0; k < 5; k++) { const a = k * 1.257 + i; for (const up of [1, -1]) b.tri(layer, [x + Math.cos(a + 0.5) * 0.2, LEDGE + 0.5, z + Math.sin(a + 0.5) * 0.2], [x + Math.cos(a - 0.5) * 0.2, LEDGE + 0.5, z + Math.sin(a - 0.5) * 0.2], [x + Math.cos(a) * r * 1.5, LEDGE + h * 0.95, z + Math.sin(a) * r * 1.5], [0, up, 0]); }
    if (rnd(i + 20) < 0.45 && (s < 35 || s > 45)) { const P = on ? plane(F[0], F1) : plane(F1, F[2]), c = on ? s : s - 34.5 + 0.6, w = 0.8 + rnd(i + 33) * 0.8, t = 0.35 + rnd(i + 44) * 0.9; b.quad('Leaf', P.at(c - w * 0.5, RIM - t, 0.01), P.at(c + w * 0.4, RIM - t * 0.7, 0.01), P.at(c + w, RIM, 0.01), P.at(c - w, RIM, 0.01), P.n); }
  }
  for (const [u, v] of [[4, 45.95], [10, 45.95], [17, 45.95], [24, 45.95], [31, 45.95], [37, 45.95], [42, 40.95]]) b.cylinder('Wall', u, v, 0.47, PODIUM, SOFFIT, { sides: 12, cap: false }); // porch columns, each inside one row of cells

  // ---- podium, the two flights of steps, brick planters
  b.flat('Pave', [[-10.5, 51.9], [-8.7, 51.9], [-8.7, 47.9], [0.8, 47.9], [3, 43], G[0], G[1], G[2], M, off(OPEN, STEP.k), turn(STEP.k), [-10.5, F1[1] + STEP.k]], PODIUM);
  const LEFT = [-10.5, 9], RIGHT = 19;
  for (let i = 0; i < STEP.n; i++) {
    const y1 = PODIUM - i * STEP.rise, y0 = i < STEP.n - 1 ? y1 - STEP.rise : FOOT, k = STEP.k + i * STEP.run, v = F1[1] + k, foot = Math.min(y0, y1 - STEP.rise); // each riser reaches down to the next tread
    piece(plane([LEFT[0], v], [LEFT[1], v]), 'Step', 0, LEFT[1] - LEFT[0], foot, y1); piece(plane([RIGHT, v], turn(k)), 'Step', 0, turn(k)[0] - RIGHT, foot, y1); piece(plane(turn(k), off(OPEN, k)), 'Step', 0, Math.hypot(off(OPEN, k)[0] - turn(k)[0], off(OPEN, k)[1] - turn(k)[1]), foot, y1);
    if (!i) continue; const j = k - STEP.run; b.flat('Step', rect(LEFT[0], LEFT[1], v - STEP.run, v), y1); b.flat('Step', [[RIGHT, v - STEP.run], [RIGHT, v], turn(k), turn(j)], y1); b.flat('Step', [turn(j), turn(k), off(OPEN, k), off(OPEN, j)], y1);
  }
  const front = F1[1] + STEP.k + (STEP.n - 1) * STEP.run;
  piece(plane([LEFT[0], 51.9], [LEFT[0], front]), 'Step', 0, front - 51.9, FOOT, PODIUM - STEP.rise * 6); piece(plane([LEFT[0], 51.9], [LEFT[0], F1[1] + STEP.k]), 'Step', 0, F1[1] + STEP.k - 51.9, FOOT, PODIUM);
  const bed = (pts, top) => { b.prism('Red', pts, FOOT, top, { capLayer: 'Coping' }); b.prism('Hedge', inset(pts, 0.35), top, top + 0.7); };
  bed(rect(LEFT[1], RIGHT, 51, front), -15.2); bed([off(OPEN, 0.02), off(OPEN, STEP.k + 3), off(12.5, 6.5), off(18.8, 4.2), off(18.8, 0.02)], -15.2); bed(rect(-23.5, LEFT[0], 51.92, 54.9), -15.5);

  // ---- brick wing on the field: tall windows in cream frames, a tiled gable roof between raised end walls
  const R = { w: -45, e: 31, n: -49, s: -37, mid: -43, eave: -4.95, ridge: -2.55 };
  { const l = R.e - R.w, n = 8, big = Array.from({ length: n }, (_, i) => ({ at: (l * (i + 0.5)) / n, y: -13.9, w: 5.2, h: 7.6, depth: 0.32, fill: 'Glass', reveal: 'Coping', bars: { across: 5, up: 6 }, barLayer: 'Bar', barWidth: 0.07 }));
    wall(b, 'Red', [R.e, R.n], [R.w, R.n], FOOT, R.eave, big); const P = plane([R.e, R.n], [R.w, R.n]); let s = 0; for (const o of [...big, { at: l + 2.6, w: 5.2 }]) { piece(P, 'Coping', s, o.at - 2.6, -14.05, -13.55, 0.01); s = o.at + 2.6; if (o.y) { piece(P, 'Coping', o.at - 2.85, o.at + 2.85, -6.3, -6.05, 0.01); piece(P, 'Bar', o.at - 2.6, o.at + 2.6, -10.35, -9.95, -0.27); } } piece(P, 'Coping', 0, l, -5.35, R.eave, 0.01); }
  for (const [u, s] of [[R.w, -1], [R.e, 1]]) { // end walls
    const a = [R.n, R.s], F = s < 0 ? plane([u, R.n], [u, R.s]) : plane([u, R.s], [u, R.n]), i = s < 0 ? 0.48 : -0.9, B = s < 0 ? u + 0.7 : u - 0.7, h = 0.45, m = F.l / 2;
    piece(F, 'Red', 0, F.l, FOOT, R.eave); b.quad('Red', F.at(0, R.eave), F.at(F.l, R.eave), F.at(m + 1.4, R.ridge + h), F.at(m - 1.4, R.ridge + h), F.n);
    for (const [v0, y0, v1, y1] of [[a[0], R.eave + 0.1, R.mid - 1.4, R.ridge + h], [R.mid - 1.4, R.ridge + h, R.mid + 1.4, R.ridge + h], [R.mid + 1.4, R.ridge + h, a[1], R.eave + 0.1]]) { const o = s < 0 ? u - 0.48 : u + 0.05; b.quad('Coping', [o, y0, v0], [B, y0, v0], [B, y1, v1], [o, y1, v1], [0, 1, 0]); b.quad('Coping', [B, y0 - 0.9, v0], [B, y1 - 0.9, v1], [B, y1, v1], [B, y0, v0], [-s, 0, 0]); b.quad('Coping', [o, y0 - 0.3, v0], [o, y1 - 0.3, v1], [o, y1, v1], [o, y0, v0], [s, 0, 0]); if (o !== u) b.quad('Coping', [o, y0 - 0.3, v0], [u, y0 - 0.3, v0], [u, y1 - 0.3, v1], [o, y1 - 0.3, v1], [0, -1, 0]); }
  }
  { const k = (R.ridge - R.eave) / (R.mid - R.n), o = 0.53, a = R.w + 0.7, z = R.e - 0.7, L = Math.hypot(R.mid - R.n + o, R.ridge - R.eave + k * o);
    b.quad('Tile', [a, R.eave - k * o, R.n - o, a, 0], [z, R.eave - k * o, R.n - o, z, 0], [z, R.ridge, R.mid, z, L], [a, R.ridge, R.mid, a, L], [0, 1, -1]); b.quad('Tile', [a, R.eave, R.s, a, 0], [z, R.eave, R.s, z, 0], [z, R.ridge, R.mid, z, L], [a, R.ridge, R.mid, a, L], [0, 1, 1]); b.flat('Coping', rect(a, z, R.n - o, R.n), R.eave - k * o, -1);
    piece(plane([R.w, R.s], [R.e, R.s]), 'Red', 0, R.e - R.w, -5.8, R.eave); }
  { // the corner: a lower brick link and an eight-sided turret under a tile cap
    const P = [[39, -33.5], [39, -38.2], [31, -47.2], [31, -33.5]]; piece(plane(P[0], P[1]), 'Red', 0, 4.7, FOOT, -4.6); piece(plane([39, -38.2], [31, -38.2]), 'Red', 0, 8, FOOT, -4.6); piece(plane([33, -47.2], [31, -47.2]), 'Red', 0, 2, FOOT, -4.6); b.flat('Pale', [[31, -33.5], [39, -33.5], [39, -38.2], [33, -38.2], [33, -47.2], [31, -47.2]], -4.6);
    const c = [35, -43.1], r = 3.75, at = (q, k = 0) => circle(c[0], c[1], q, 8, Math.PI / 8 + k), O = at(r);
    for (let i = 0; i < 8; i++) { const p = O[i], q = O[(i + 1) % 8], T = plane(p, q), g = T.n[2] < 0.9 && T.n[0] > -0.9; piece(T, 'Red', 0, T.l, FOOT, -9.6); piece(T, 'Coping', 0, T.l, -9.6, -4.9); piece(T, 'Coping', 0, T.l, -14.1, -13.6, 0.01); if (!g) continue; for (const o of [T.l / 2 - 0.68, T.l / 2 + 0.68]) for (const [y0, y1] of [[-9.1, -7.5], [-7.2, -5.5]]) { piece(T, 'Glass', o - 0.55, o + 0.55, y0, y1, 0.01); piece(T, 'Bar', o - 0.05, o + 0.05, y0, y1, 0.02); piece(T, 'Bar', o - 0.55, o + 0.55, (y0 + y1) / 2 - 0.04, (y0 + y1) / 2 + 0.04, 0.02); } piece(T, 'Coping', T.l / 2 - 1.15, T.l / 2 + 1.15, -13, -10.9, 0.01); piece(T, 'Glass', T.l / 2 - 1, T.l / 2 + 1, -12.85, -11.05, 0.02); piece(T, 'Bar', T.l / 2 - 0.05, T.l / 2 + 0.05, -12.85, -11.05, 0.03); }
    const lip = at(4.15); b.flat('Coping', lip, -4.9, -1); b.prism('Coping', lip, -4.9, -4.7, { cap: false }); b.pyramid('Tile', lip, -4.7, [c[0], -2.9, c[1]]);
  }
}

// Courts and offices in the west and south blocks, one great gym in the east block, a hall under the glass. The rooms are a guess.
buildWooden.interior = () => {
  const walls = [], columns = [], c = (h) => new THREE.Color(h).toArray();
  const line = (u0, v0, u1, v1, y0, y1, every = 8) => { const l = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.round(l / every)), at = (t) => [u0 + ((u1 - u0) * t) / l, v0 + ((v1 - v0) * t) / l]; for (let i = 0; i < n; i++) { const a = (l * i) / n, e = (l * (i + 1)) / n, m = (a + e) / 2; walls.push([...at(a), ...at(m - 0.8), y0, y1], [...at(m + 0.8), ...at(e), y0, y1]); } };
  for (const [y, top] of [[PODIUM, LEDGE - 1], [LEDGE, GAP - 0.5]]) {
    line(-26, -26, -26, 18, y, top); line(-5.9, -26, -5.9, 28, y, top, 10); for (let v = -17; v < 18; v += 9) walls.push([-44, v, -26, v, y, top], [-26, v, -8, v, y, top]);
    line(-44, 42, -9, 42, y, top); for (const u of [-34, -24, -16]) walls.push([u, 33, u, 51, y, top]); line(-44, R0.s, 30, R0.s, y, top); for (let u = -36; u < 30; u += 9.5) walls.push([u, R0.n, u, R0.s, y, top]); line(4, 34.5, 38, 34.5, y, top);
  }
  return { floors: [PODIUM, LEDGE], halls: [[-3.5, -33, 42.5, 27.8, PODIUM + 0.7, EAST], [-8.5, 34, 2.5, 47.5, PODIUM + 0.7, -4]], walls, columns, floorColor: c('#B28F63'), wallColor: c('#D9D2C2') };
};
const R0 = { n: -48, s: -36.8 };

buildWooden.grade = (u, v, h) => { // the ground stays under the podium and its steps, and meets the lowest one at the plaza's level
  if (u > -2.5 && u < 41.5 && v > -32 && v < 26.8) return Math.min(h, PODIUM - 0.3); // no hill inside the great hall
  const k = Math.max(v - F1[1], (u - F1[0]) * N[0] + (v - F1[1]) * N[1]), s = (u - F1[0]) * D[0] + (v - F1[1]) * D[1]; if (u < -11 || v < 34 || k > 10.5 || k < -8 || s > 21) return h;
  return Math.min(h, k > STEP.k + STEP.run * (STEP.n - 1) - 0.2 ? PLAZA : k > STEP.k ? PODIUM - Math.ceil((k - STEP.k) / STEP.run) * STEP.rise - 0.3 : PODIUM - 0.3);
};
