import { WOOD, DARK, STEEL, WHITE, BLUE, GOLD, RED, GREEN, PAPER, legs, chair, corridor } from './shared.js';
import { from, flanks } from './class.js';

export const layout = { grid: 14, floor: '#8A6B4C', wall: '#E6D9BE', band: '#7A5230' };

const MAHOGANY = '#6B4526', BRASS = '#D9A93A', SPINES = [RED, BLUE, GOLD, GREEN, '#6B4A8C', '#E3D8BC', '#C8652F', '#2F7F86'];
// a shelf's books in bold blocks, n to a shelf, not all the same height
const tomes = (w, n, z0, z1, ys, high = 0.32, a = 0) => ys.flatMap((y, r) => Array.from({ length: n }, (_, i) => { const x = -w / 2 + 0.04 + (i * (w - 0.08)) / n, j = i * 5 + r * 3 + a; return [x, y, z0, x + (w - 0.08) / n - 0.03 - (j % 3) * 0.02, y + high - ((j * 7) % 4) * 0.035, z1, SPINES[j % 8]]; }));
const doubled = (h, ys, n, high) => [[-1.28, 0, -0.03, 1.28, h - 0.04, 0.03, MAHOGANY], ...[-1.3, 1.25].map((x) => [x, 0, -0.38, x + 0.05, h, 0.38, MAHOGANY]), [-1.3, h - 0.04, -0.38, 1.3, h + 0.02, 0.38, MAHOGANY], ...ys.map((y) => [-1.28, y - 0.04, -0.36, 1.28, y, 0.36, MAHOGANY]), ...tomes(2.5, n, 0.05, 0.33, ys, high), ...tomes(2.5, n, -0.33, -0.05, ys, high, 4), ...[-1, 1].map((s) => [Math.min(s * 1.3, s * 1.33), 1.25, -0.2, Math.max(s * 1.3, s * 1.33), 1.65, 0.2, s > 0 ? BLUE : GOLD])];
const lamp = (x, y, z) => [['o', x - 0.09, y, z - 0.09, x + 0.09, y + 0.03, z + 0.09, BRASS], [x - 0.02, y, z - 0.02, x + 0.02, y + 0.36, z + 0.02, BRASS], [x - 0.25, y + 0.32, z - 0.1, x + 0.25, y + 0.43, z + 0.1, '#1F9A5F'], [x - 0.2, y + 0.3, z - 0.07, x + 0.2, y + 0.32, z + 0.07, '#FFF3C4']];

export const props = {
  stack: { w: 2.7, d: 0.8, h: 1.95, parts: doubled(1.9, [0.12, 0.55, 0.98, 1.41], 5, 0.34) },
  libTall: { w: 2.7, d: 0.8, h: 2.7, parts: doubled(2.62, [0.12, 0.62, 1.12, 1.62, 2.12], 4, 0.4) },
  readingtable: { w: 2.8, d: 2.2, h: 1.3, parts: [[-1.25, 0.7, -0.5, 1.25, 0.78, 0.5, '#8A4E22'], ...legs(2.3, 0.9, 0.7, '#5A3416', 0.12), ...lamp(-0.7, 0.78, 0), ...lamp(0.7, 0.78, 0), ...[-0.7, 0.7].flatMap((x) => [...chair(x, -0.75, '#7A4A22', -1), ...chair(x, 0.75, '#7A4A22')]), [-0.2, 0.78, 0.1, 0.15, 0.85, 0.38, RED], [-0.15, 0.85, 0.12, 0.12, 0.91, 0.36, BLUE], [0.45, 0.78, 0.2, 0.9, 0.81, 0.45, PAPER], [-0.95, 0.78, -0.45, -0.5, 0.81, -0.2, PAPER]] },
  libWall: { w: 2.1, d: 0.6, h: 2.8, parts: [[-1.05, 0, -0.28, 1.05, 2.75, -0.23, MAHOGANY], ...[-1.05, -0.03, 0.98].map((x) => [x, 0, -0.28, x + 0.07, 2.75, 0.14, MAHOGANY]), [-1.05, 2.65, -0.28, 1.05, 2.8, 0.2, MAHOGANY], ...[0.1, 0.6, 1.1, 1.6, 2.1].map((y) => [-1.05, y - 0.05, -0.28, 1.05, y, 0.12, MAHOGANY]), ...tomes(2, 6, -0.2, 0.1, [0.1, 0.6, 1.1, 1.6, 2.1], 0.4), ...[0.35, 0.75].map((x) => [x, 0, 0.18, x + 0.05, 2.5, 0.24, BRASS]), ...[0.4, 0.8, 1.2, 1.6, 2].map((y) => [0.38, y, 0.18, 0.78, y + 0.05, 0.25, BRASS])] },
  libHelp: { w: 3.6, d: 2, h: 1.95, parts: [[-1.7, 0, 0.35, 1.7, 1, 0.75, MAHOGANY], [-1.7, 0, -0.75, -1.3, 1, 0.35, MAHOGANY], [1.3, 0, -0.75, 1.7, 1, 0.35, MAHOGANY], [-1.78, 1, 0.28, 1.78, 1.08, 0.82, WOOD], [-1.78, 1, -0.8, -1.22, 1.08, 0.28, WOOD], [1.22, 1, -0.8, 1.78, 1.08, 0.28, WOOD], [-1.4, 0.2, 0.75, 1.4, 0.8, 0.78, BLUE], [-1.4, 0.2, 0.78, 1.4, 0.27, 0.79, GOLD], ['z', -0.24, 0.3, 0.78, 0.24, 0.78, 0.8, GOLD], [-0.05, 0.36, 0.8, 0.05, 0.58, 0.82, WHITE], [-0.05, 0.63, 0.8, 0.05, 0.72, 0.82, WHITE], [0.55, 1.08, 0.4, 1.05, 1.42, 0.45, DARK], [-1.15, 1.08, 0.4, -0.75, 1.28, 0.65, RED], [-1.1, 1.28, 0.42, -0.78, 1.36, 0.63, GOLD], ...chair(0, -0.3, BLUE, -1), ...lamp(-0.35, 1.08, 0.55), [-1.55, 1.08, -0.5, -1.4, 1.9, -0.4, STEEL], [-1.75, 1.45, -0.5, -1.25, 1.95, -0.38, BLUE], [-1.55, 1.52, -0.38, -1.45, 1.7, -0.36, WHITE], [-1.55, 1.76, -0.38, -1.45, 1.85, -0.36, WHITE]] },
  libNook: { w: 1.9, d: 1.1, h: 1.7, parts: [[-0.85, 0.1, -0.45, 0.1, 0.42, 0.42, '*'], [-0.85, 0.42, -0.45, 0.1, 1.1, -0.2, '*'], [-0.85, 0.42, -0.45, -0.67, 0.65, 0.42, '*'], [-0.08, 0.42, -0.45, 0.1, 0.65, 0.42, '*'], [-0.55, 0.42, -0.2, -0.2, 0.74, -0.08, GOLD], ['o', 0.3, 0.46, -0.2, 0.86, 0.52, 0.36, WOOD], ['o', 0.54, 0, 0.04, 0.62, 0.46, 0.12, DARK], [0.42, 0.52, 0, 0.72, 0.6, 0.24, RED], [0.45, 0.6, 0.02, 0.7, 0.67, 0.22, BLUE], ['o', 0.62, 0, -0.42, 0.67, 1.4, -0.37, BRASS], ['o', 0.42, 1.32, -0.5, 0.88, 1.66, -0.1, '#FFE3A0']] },
  libCarrel: { w: 1.9, d: 1.4, h: 1.45, parts: [[-0.92, 0.7, -0.6, 0.92, 0.76, 0.1, WOOD], ...[-0.95, -0.025, 0.9].map((x) => [x, 0, -0.62, x + 0.05, 1.4, 0.15, MAHOGANY]), [-0.95, 0.7, -0.65, 0.95, 1.4, -0.6, MAHOGANY], [-0.9, 1.12, -0.6, 0.9, 1.16, -0.4, WOOD], ...[-0.45, 0.45].flatMap((x, i) => [...chair(x, 0.38, BLUE), [x - 0.2, 0.76, -0.35, x + 0.2, 0.79, -0.05, PAPER], [x - 0.3, 1.16, -0.58, x + 0.2, 1.36, -0.42, SPINES[i * 2]], [x - 0.25, 1.07, -0.5, x + 0.25, 1.12, -0.42, '#FFF3C4']])] },
  libCatalogue: { w: 1.5, d: 0.6, h: 1.4, parts: [[-0.72, 0.25, -0.27, 0.72, 1.2, 0.22, '#7D4A22'], [-0.76, 1.2, -0.29, 0.76, 1.27, 0.27, MAHOGANY], ...legs(1.4, 0.45, 0.25, MAHOGANY, 0.08), ...[0.3, 0.6, 0.9].flatMap((y) => [-0.51, -0.17, 0.17, 0.51].flatMap((x) => [[x - 0.15, y, 0.22, x + 0.15, y + 0.25, 0.24, '#B47B3E'], [x - 0.04, y + 0.09, 0.24, x + 0.04, y + 0.15, 0.27, BRASS]])), [-0.4, 1.27, -0.15, 0, 1.36, 0.15, GREEN]] },
  libCart: { w: 1.2, d: 0.6, h: 1.2, parts: [...[0.2, 0.65, 1.08].map((y) => [-0.55, y, -0.24, 0.55, y + 0.05, 0.24, '#3F6FA8']), ...[-0.58, 0.52].map((x) => [x, 0.1, -0.25, x + 0.06, 1.13, 0.25, '#2D517E']), ...tomes(1, 4, -0.18, 0.18, [0.25, 0.7], 0.32), ...[-0.45, 0.45].flatMap((x) => [-0.18, 0.18].map((z) => ['x', x - 0.03, 0, z - 0.06, x + 0.03, 0.12, z + 0.06, DARK]))] },
  libVault: { w: 3, d: 1, h: 2.8, parts: [...[-1.45, 1.38].flatMap((x) => [-0.48, 0.41].map((z) => [x, 0, z, x + 0.07, 2.75, z + 0.07, BLUE])), ...[0.12, 0.8, 1.48, 2.16].map((y) => [-1.45, y - 0.08, -0.48, 1.45, y, 0.48, '#59626B']), ...[0.12, 0.8, 1.48, 2.16].flatMap((y, r) => [-1.1, -0.38, 0.34, 1.05].map((x, i) => (i * 3 + r) % 5 === 4 ? [x - 0.28, y, -0.4, x + 0.28, y + 0.3, 0.4, SPINES[(i + r) % 8]] : [x - 0.3, y, -0.42, x + 0.3, y + 0.46, 0.42, ['#D9A55C', '#F0E6CF', '#C07F3A'][(i + r) % 3]])), ...[0.12, 0.8, 1.48, 2.16].flatMap((y) => [-1.1, 0.34].map((x, i) => [x - 0.12, y + 0.14, 0.42, x + 0.12, y + 0.3, 0.44, i ? RED : BLUE])), [1.45, 1.2, -0.3, 1.49, 1.8, 0.3, GOLD]] },
  libRug: { w: 5, d: 3.4, h: 0.04, flat: true, parts: [[-2.5, 0, -1.7, 2.5, 0.015, 1.7, '#8E2A2F'], [-2.3, 0.015, -1.5, 2.3, 0.022, 1.5, BRASS], [-2.18, 0.022, -1.38, 2.18, 0.03, 1.38, '#23467F']] },
  libRunner: { w: 4, d: 1, h: 0.04, flat: true, parts: [[-2, 0, -0.5, 2, 0.015, 0.5, BRASS], [-2, 0.015, -0.42, 2, 0.025, 0.42, '#8E2A2F']] },
  libSign: { w: 1.4, d: 0.06, h: 0.45, up: 2.2, parts: [[-0.7, 0, -0.02, 0.7, 0.42, 0.02, BLUE], [-0.7, 0, 0.02, 0.7, 0.05, 0.03, GOLD], [-0.55, 0.12, 0.02, -0.33, 0.34, 0.03, WHITE], [-0.32, 0.12, 0.02, -0.1, 0.34, 0.03, '#CFE3F7'], [0.05, 0.26, 0.02, 0.55, 0.32, 0.03, WHITE], [0.05, 0.14, 0.02, 0.4, 0.19, 0.03, WHITE]] },
};

const wall = (R) => (R.high >= 2.8 ? 'libWall' : 'bookcase');
function aisles(R, piece, wide, deep, edge) { // rows of shelves with a wider way through the middle
  const long = R.U >= R.V, L = Math.max(R.U, R.V), W = Math.min(R.U, R.V), n = Math.max(1, Math.floor((W - 2 * edge) / wide)), m = Math.floor((L - 2 * edge) / deep), gap = n % 2 ? 0 : Math.min(1.2, W - 2 * edge - n * wide);
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = L / 2 + (j - (m - 1) / 2) * deep, b = W / 2 + (i - (n - 1) / 2) * wide + (i < n / 2 ? -gap / 2 : gap / 2); long ? R.put(piece, a, b, 1) : R.put(piece, b, a, 0); }
}
function stacks(R) { aisles(R, R.high >= 2.7 ? 'libTall' : 'stack', 2.75, 2, 0.9); R.line('libCart', 2, 3); R.line('libCarrel', 3, 0.5); R.line('bookcase', 3, 1); R.hang('libSign', 2); }
function reading(R) { R.line(wall(R), Math.round(R.size / 11), 0); R.rows('readingtable', 3.7, 3, 0, 0.8); R.line('globe', 1); R.line('libCatalogue', 1); R.line('plant', 2, 3); R.hang('painting', 2); }
function help(R) { // the front desk, with places to sit and look things up
  const F = from(R, Math.floor(R.rnd() * 4)); F.put('libRug', F.L / 2, 3.4); F.put('libHelp', F.L / 2, 1.5); F.line(wall(R), 3);
  R.line('computers', 2, 0.3); R.line('libCatalogue', 2, 0.3); R.line('libNook', 2, 0.5); R.line('libCart', 1); if (F.D > 7) F.put('readingtable', F.L / 2, F.D - 2.5); R.line('plant', 2, 3); R.hang('libSign', 1); R.hang('noticeboard');
}
function nooks(R) { R.middle('libRug'); R.line('libNook', 4, 0.6); if (R.short > 5) R.middle('readingtable'); R.line('bookcase', 6); R.line('globe', 1); R.line('plant', 2, 3); R.hang('painting', 2); }
function study(R) { R.line('libCarrel', 6, 0.1); R.line('computers', 2); if (R.short > 5) R.rows('readingtable', 3.7, 3, 0, 1.6); R.line('bookcase', 3); R.line('plant', 1); R.hang('noticeboard'); R.hang('poster', 2); }
function vault(R) { aisles(R, 'libVault', 3.05, 2.3, 0.7); R.line('libCart', 2, 3); R.line('shelves', 2); R.hang('libSign', 2); R.hang('exit'); }

export function furnish(R) {
  R.lights(5); const t = R.rnd();
  if (corridor(R)) {
    const [a, b] = t < 0.5 ? flanks(R) : flanks(R).reverse(); if (R.short >= 2.4) for (let q = 2.2; q <= a.L - 2; q += 4) a.put('libRunner', q, a.D / 2);
    a.line('bookcase', Math.floor(R.long / 1.9)); if (R.short < 2.6) b.line('bookcase', Math.floor(R.long / 3)); // between two rows of shelves, or along one wall
    if (R.short >= 2.6) { b.line(R.any('bench', 'libCatalogue', 'libCart'), 1); b.line('globe', 1); } R.hang('painting', 2); R.hang('libSign', 1); return;
  }
  if (R.size < 14 || R.short < 3) { R.line('bookcase', 3); R.line('desk', 1); R.line('libNook', 1); R.hang('painting'); return; }
  if (R.size > 150 && R.high >= 2.8) return t < 0.55 ? vault(R) : t < 0.8 ? stacks(R) : reading(R);
  if (R.size < 40) return t < 0.4 ? nooks(R) : t < 0.7 ? study(R) : t < 0.85 || R.short < 4.5 ? stacks(R) : help(R);
  return t < 0.36 ? stacks(R) : t < 0.66 ? reading(R) : t < 0.8 ? help(R) : t < 0.9 ? study(R) : nooks(R);
}
