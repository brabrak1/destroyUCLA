import { WOOD, DARK, STEEL, WHITE, BLUE, GOLD, RED, SCREEN, GREEN, PAPER, legs, chair, corridor } from './shared.js';

export const layout = { hall: 3, deep: 7, wide: 10, floor: '#B89B72', wall: '#E9E2D0', band: '#3F78B5' };

const OAK = '#8A5C30', BOARD = '#2C5E4A', PINK = '#E77A9B';
const stool = (x, z, c, h = 0.5) => [['o', x - 0.19, h - 0.08, z - 0.19, x + 0.19, h, z + 0.19, c], ['o', x - 0.05, 0, z - 0.05, x + 0.05, h - 0.08, z + 0.05, DARK]];
// A row of a lecture hall on its own step: four seats behind one long desk, looking towards +z
const lecture = (y) => [...(y ? [[-1.5, 0, -0.62, 1.5, y, 0.62, '#A08A6B'], [-1.5, y - 0.06, 0.62, 1.5, y, 0.64, GOLD]] : []), [-1.45, y + 0.68, 0.16, 1.45, y + 0.75, 0.56, WOOD], [-1.45, y, 0.5, 1.45, y + 0.68, 0.55, OAK],
  ...[-1.08, -0.36, 0.36, 1.08].flatMap((x, i) => [[x - 0.28, y + 0.36, -0.42, x + 0.28, y + 0.46, 0, BLUE], [x - 0.28, y + 0.46, -0.52, x + 0.28, y + 1, -0.4, BLUE], [x - 0.05, y, -0.3, x + 0.05, y + 0.36, -0.2, DARK], ...(i % 2 ? [[x - 0.14, y + 0.75, 0.24, x + 0.12, y + 0.77, 0.46, PAPER]] : [])])];

export const props = {
  schooldesk: { w: 0.8, d: 1.2, h: 1, parts: [[-0.36, 0.7, -0.05, 0.36, 0.75, 0.5, '#D3A262'], ...legs(0.66, 0.9, 0.7, STEEL, 0.04).slice(2), [-0.2, 0.75, 0.1, 0.1, 0.77, 0.4, PAPER], ...chair(0, -0.3, BLUE, -1)] },
  teacher: { w: 1.8, d: 1.4, h: 1.2, parts: [[-0.85, 0.72, -0.05, 0.85, 0.8, 0.65, WOOD], [-0.8, 0.05, 0.55, 0.8, 0.72, 0.6, OAK], [-0.8, 0, 0, -0.75, 0.72, 0.6, OAK], [0.75, 0, 0, 0.8, 0.72, 0.6, OAK], [-0.6, 0.8, 0.2, -0.25, 0.92, 0.45, BLUE], [-0.56, 0.92, 0.22, -0.28, 1, 0.44, GOLD], ['b', 0.48, 0.8, 0.28, 0.64, 0.96, 0.44, RED], ...chair(0, -0.35, DARK, -1)] },
  globe: { w: 0.7, d: 0.7, h: 1.2, parts: [['o', -0.2, 0, -0.2, 0.2, 0.06, 0.2, WOOD], ['o', -0.03, 0, -0.03, 0.03, 0.62, 0.03, WOOD], ['b', -0.28, 0.58, -0.28, 0.28, 1.14, 0.28, '#3E8EC9'], [-0.25, 0.8, -0.12, 0.05, 1, 0.26, GREEN], [0, 0.7, -0.24, 0.24, 0.9, 0.1, GREEN]] },
  classBoard: { w: 3.6, d: 0.3, h: 1.95, parts: [[-1.8, 0.62, -0.1, 1.8, 1.95, -0.02, OAK], [-1.7, 0.72, -0.02, 1.7, 1.86, 0, BOARD], [-1.7, 0.62, -0.02, 1.7, 0.68, 0.12, OAK], [-1.6, 0, -0.1, -1.5, 0.62, 0, OAK], [1.5, 0, -0.1, 1.6, 0.62, 0, OAK], [-1.5, 1.6, 0, -0.4, 1.68, 0.01, WHITE], [-1.5, 1.4, 0, -0.65, 1.46, 0.01, WHITE], [-1.5, 1.2, 0, -0.5, 1.26, 0.01, WHITE], [-1.5, 1, 0, -0.9, 1.06, 0.01, GOLD], [0.1, 0.86, 0, 0.15, 1.7, 0.01, WHITE], [0.1, 0.86, 0, 1.4, 0.91, 0.01, WHITE], [0.3, 0.91, 0, 0.5, 1.2, 0.01, PINK], [0.6, 0.91, 0, 0.8, 1.45, 0.01, GOLD], [0.9, 0.91, 0, 1.1, 1.65, 0.01, SCREEN], [0.4, 0.68, 0.02, 0.6, 0.74, 0.1, WHITE], [-0.2, 0.68, 0.02, 0.05, 0.76, 0.1, RED]] },
  classSlides: { w: 3.8, d: 0.4, h: 1.98, parts: [[-1.9, 1.86, -0.12, 1.9, 1.98, 0.04, DARK], [-1.8, 0.45, -0.06, 1.8, 1.86, -0.02, DARK], [-1.72, 0.52, -0.02, 1.72, 1.82, 0, '#F4FAFF'], [-1.72, 1.55, 0, 1.72, 1.82, 0.01, BLUE], [-1.5, 1.63, 0.01, 0.2, 1.73, 0.02, WHITE], ['z', -1.4, 0.7, 0, -0.7, 1.4, 0.01, GOLD], ['z', -1.25, 0.85, 0.01, -0.85, 1.25, 0.02, RED], ...[0.35, 0.6, 0.45, 0.8].map((h, i) => [-0.2 + i * 0.42, 0.65, 0, 0.1 + i * 0.42, 0.65 + h, 0.01, [BLUE, GOLD, GREEN, RED][i]]), [-1.75, 0, -0.1, -1.67, 1.86, -0.04, STEEL], [1.67, 0, -0.1, 1.75, 1.86, -0.04, STEEL]] },
  classLectern: { w: 0.9, d: 0.8, h: 1.5, parts: [[-0.4, 0, -0.15, 0.4, 1, 0.3, OAK], [-0.36, 0.1, 0.3, 0.36, 0.9, 0.32, BLUE], ['z', -0.2, 0.3, 0.32, 0.2, 0.7, 0.34, GOLD], [-0.45, 1, -0.3, 0.45, 1.08, 0.32, WOOD], [-0.2, 1.08, -0.2, 0.15, 1.1, 0.1, PAPER], [0.26, 1.08, 0.1, 0.29, 1.4, 0.13, DARK], ['b', 0.21, 1.36, 0.05, 0.34, 1.49, 0.18, DARK]] },
  lecture0: { w: 3, d: 1.25, h: 1.05, parts: lecture(0) }, lecture1: { w: 3, d: 1.3, h: 1.35, parts: lecture(0.3) }, lecture2: { w: 3, d: 1.3, h: 1.65, parts: lecture(0.6) }, lecture3: { w: 3, d: 1.3, h: 1.95, parts: lecture(0.9) },
  classRound: { w: 2.2, d: 2.2, h: 0.95, parts: [['o', -0.65, 0.62, -0.65, 0.65, 0.7, 0.65, '*'], ['o', -0.55, 0.7, -0.55, 0.55, 0.715, 0.55, '#F3E3C2'], ['o', -0.1, 0, -0.1, 0.1, 0.62, 0.1, DARK], ...[[0, -0.85, -1, RED], [0, 0.85, 1, BLUE]].flatMap(([x, z, b, c]) => chair(x, z, c, b)), ...stool(-0.85, 0, GOLD), ...stool(0.85, 0, GREEN), [-0.35, 0.715, -0.2, -0.05, 0.73, 0.15, WHITE], [0.05, 0.715, -0.1, 0.25, 0.85, 0.1, RED], [0.05, 0.85, -0.08, 0.2, 0.97, 0.08, GOLD]] },
  classRug: { w: 3, d: 2, h: 0.04, flat: true, parts: [[-1.5, 0, -1, 1.5, 0.02, 1, BLUE], ...[-1, 0, 1].flatMap((x, i) => [-0.5, 0.5].map((z, j) => [x - 0.4, 0.02, z - 0.4, x + 0.4, 0.035, z + 0.4, [GOLD, RED, GREEN, '#8EC5F2', PINK, '#F08A3C'][i * 2 + j]]))] },
  classCubbies: { w: 1.8, d: 0.5, h: 1.35, parts: [[-0.88, 0, -0.23, 0.88, 1.1, -0.18, OAK], ...[0, 0.36, 0.72, 1.06].map((y) => [-0.88, y, -0.23, 0.88, y + 0.05, 0.22, WOOD]), ...[-0.88, -0.3, 0.26, 0.83].map((x) => [x, 0, -0.23, x + 0.05, 1.1, 0.22, WOOD]), ...[RED, GOLD, BLUE, GREEN, PINK, '#F08A3C', SCREEN, RED].map((c, i) => [-0.76 + (i % 3) * 0.57, 0.05 + Math.floor(i / 3) * 0.36, -0.15, -0.38 + (i % 3) * 0.57, 0.3 + Math.floor(i / 3) * 0.36, 0.18, c]), ['b', 0.4, 1.1, -0.1, 0.62, 1.32, 0.12, GOLD]] },
  classSeminar: { w: 3.4, d: 2.4, h: 1, parts: [[-1.5, 0.7, -0.5, 1.5, 0.78, 0.5, OAK], [-1.1, 0, -0.3, -0.95, 0.7, 0.3, DARK], [0.95, 0, -0.3, 1.1, 0.7, 0.3, DARK], ...[-1, 0, 1].flatMap((x) => [...chair(x, -0.85, BLUE, -1), ...chair(x, 0.85, BLUE)]), [-1.15, 0.78, -0.4, -0.85, 0.8, -0.1, PAPER], [0.8, 0.78, 0.1, 1.1, 0.8, 0.4, PAPER], [-0.2, 0.78, 0.12, 0.2, 0.8, 0.4, DARK], [-0.2, 0.8, 0.1, 0.2, 1.02, 0.13, SCREEN], ['o', 0.35, 0.78, -0.25, 0.45, 0.9, -0.15, GOLD]] },
  classEasel: { w: 1.1, d: 1, h: 1.9, parts: [[-0.4, 0, 0.05, -0.33, 1.7, 0.12, WOOD], [0.33, 0, 0.05, 0.4, 1.7, 0.12, WOOD], [-0.04, 0, -0.45, 0.04, 1.85, -0.38, WOOD], [-0.48, 0.68, 0.05, 0.48, 0.75, 0.25, WOOD], [-0.46, 0.75, 0.12, 0.46, 1.65, 0.17, WHITE], [-0.4, 0.81, 0.17, 0.4, 1.59, 0.18, '*'], ['z', 0.02, 1.2, 0.18, 0.3, 1.48, 0.19, GOLD], [-0.4, 0.81, 0.18, 0.4, 1.05, 0.19, GREEN], [-0.28, 0.95, 0.19, -0.05, 1.3, 0.2, RED]] },
  classPaints: { w: 2.5, d: 1.7, h: 1.4, parts: [[-1.15, 0.78, -0.55, 1.15, 0.86, 0.55, '#E4D6BA'], ...legs(2.1, 0.9, 0.78, OAK, 0.1), ...[[-0.8, -0.3, RED], [-0.55, -0.35, GOLD], [-0.3, -0.3, BLUE], [-0.7, -0.05, GREEN], [-0.45, -0.08, PINK]].map(([x, z, c]) => ['o', x - 0.1, 0.86, z - 0.1, x + 0.1, 1.06, z + 0.1, c]), [0.1, 0.86, -0.35, 0.75, 0.88, 0.1, WHITE], [0.2, 0.88, -0.28, 0.45, 0.89, 0, '*'], [0.5, 0.88, -0.2, 0.68, 0.89, 0.05, GOLD], ['o', 0.82, 0.86, 0.1, 1.08, 1.12, 0.36, '#C96F45'], ['o', 0.88, 1.12, 0.16, 1.02, 1.36, 0.3, '#C96F45'], ...[-0.75, 0, 0.75].flatMap((x) => stool(x, 0.68, WOOD, 0.6))] },
  classStatue: { w: 0.8, d: 0.8, h: 1.9, parts: [[-0.32, 0, -0.32, 0.32, 0.1, 0.32, WHITE], [-0.25, 0.1, -0.25, 0.25, 0.95, 0.25, '#D8D0C0'], [-0.32, 0.95, -0.32, 0.32, 1.03, 0.32, WHITE], [-0.3, 1.03, -0.15, 0.3, 1.3, 0.15, WHITE], ['o', -0.09, 1.28, -0.09, 0.09, 1.45, 0.09, WHITE], ['b', -0.17, 1.4, -0.18, 0.17, 1.85, 0.18, WHITE], [-0.04, 1.55, 0.14, 0.04, 1.66, 0.23, WHITE]] },
  classDrums: { w: 2, d: 1.6, h: 1.5, parts: [['z', -0.35, 0.05, -0.1, 0.35, 0.75, 0.4, '*'], ['z', -0.3, 0.1, 0.4, 0.3, 0.7, 0.42, WHITE], ['o', -0.42, 0.8, -0.1, -0.04, 1.02, 0.28, '*'], ['o', 0.04, 0.8, -0.1, 0.42, 1.02, 0.28, '*'], ['o', 0.48, 0.25, -0.5, 0.95, 0.7, -0.03, '*'], ['o', -0.9, 0.5, -0.5, -0.5, 0.68, -0.1, WHITE], ['o', -0.98, 1.12, 0.05, -0.46, 1.15, 0.57, GOLD], ['o', 0.46, 1.3, 0, 0.98, 1.33, 0.52, GOLD], ['o', -0.74, 0, 0.29, -0.7, 1.12, 0.33, STEEL], ['o', 0.7, 0, 0.24, 0.74, 1.3, 0.28, STEEL], ...stool(0, -0.6, DARK)] },
  classStand: { w: 1, d: 1.4, h: 1.3, parts: [...chair(0, -0.4, RED, -1), ['o', -0.03, 0, 0.36, 0.03, 0.9, 0.42, DARK], ['o', -0.2, 0, 0.19, 0.2, 0.04, 0.59, DARK], [-0.3, 0.88, 0.36, 0.3, 1.28, 0.4, DARK], [-0.26, 0.93, 0.33, -0.02, 1.24, 0.36, WHITE], [0.02, 0.93, 0.33, 0.26, 1.24, 0.36, WHITE]] },
  classGuitars: { w: 1.8, d: 0.6, h: 1.45, parts: [[-0.85, 0, -0.25, 0.85, 0.12, 0.25, DARK], [-0.85, 0.75, -0.25, 0.85, 0.82, -0.18, DARK], ...[[-0.55, '#C9772E'], [0, RED], [0.55, '#E0A640']].flatMap(([x, c]) => [['z', x - 0.23, 0.12, -0.1, x + 0.23, 0.56, 0.06, c], ['z', x - 0.17, 0.46, -0.1, x + 0.17, 0.8, 0.06, c], ['z', x - 0.07, 0.42, 0.06, x + 0.07, 0.56, 0.07, DARK], [x - 0.03, 0.75, -0.02, x + 0.03, 1.28, 0.03, '#4A2A14'], [x - 0.06, 1.26, -0.02, x + 0.06, 1.42, 0.03, DARK]])] },
  classUpright: { w: 1.6, d: 1.5, h: 1.35, parts: [[-0.75, 0, -0.7, 0.75, 1.3, -0.25, '#6B3A1C'], [-0.75, 0.62, -0.25, 0.75, 0.72, 0.1, '#6B3A1C'], [-0.68, 0.72, -0.2, 0.68, 0.76, 0.08, WHITE], ...[-0.5, -0.25, 0, 0.25, 0.5].map((x) => [x - 0.05, 0.76, -0.2, x + 0.05, 0.79, -0.05, DARK]), [-0.72, 0, 0, -0.62, 0.62, 0.1, '#6B3A1C'], [0.62, 0, 0, 0.72, 0.62, 0.1, '#6B3A1C'], [-0.25, 0.9, -0.25, 0.25, 1.2, -0.22, PAPER], [-0.35, 0.4, 0.35, 0.35, 0.48, 0.65, RED], [-0.3, 0, 0.45, 0.3, 0.4, 0.55, DARK]] },
  classTrophies: { w: 1.8, d: 0.5, h: 1.95, parts: [[-0.88, 0, -0.23, 0.88, 0.6, 0.22, OAK], [-0.88, 0.6, -0.23, 0.88, 1.95, -0.18, BLUE], [-0.88, 1.87, -0.23, 0.88, 1.95, 0.22, OAK], [-0.88, 0.6, -0.23, -0.82, 1.87, 0.22, OAK], [0.82, 0.6, -0.23, 0.88, 1.87, 0.22, OAK], [-0.82, 1.22, -0.18, 0.82, 1.26, 0.18, '#BFE0EA'], ...[[-0.55, 0.6], [0, 0.6], [0.55, 0.6], [-0.3, 1.26], [0.3, 1.26]].flatMap(([x, y]) => [[x - 0.09, y, -0.08, x + 0.09, y + 0.1, 0.1, DARK], ['o', x - 0.04, y + 0.1, -0.03, x + 0.04, y + 0.24, 0.05, GOLD], ['o', x - 0.14, y + 0.24, -0.13, x + 0.14, y + 0.48, 0.15, GOLD]])] },
  classArmchair: { w: 0.95, d: 0.9, h: 0.95, parts: [[-0.44, 0.1, -0.4, 0.44, 0.42, 0.4, '*'], [-0.44, 0.42, -0.4, 0.44, 0.92, -0.18, '*'], [-0.44, 0.42, -0.4, -0.28, 0.62, 0.4, '*'], [0.28, 0.42, -0.4, 0.44, 0.62, 0.4, '*'], [-0.2, 0.42, -0.18, 0.2, 0.7, -0.08, GOLD]] },
  classClock: { w: 0.6, d: 0.1, h: 0.6, up: 2.1, parts: [['z', -0.28, 0, -0.03, 0.28, 0.56, 0.02, DARK], ['z', -0.24, 0.04, 0.02, 0.24, 0.52, 0.03, WHITE], [-0.02, 0.28, 0.03, 0.02, 0.48, 0.04, DARK], [0, 0.26, 0.03, 0.15, 0.3, 0.04, RED]] },
  classSign: { w: 1.1, d: 0.06, h: 0.4, up: 1.45, parts: [[-0.55, 0, -0.02, 0.55, 0.38, 0.02, BLUE], [-0.55, 0, 0.02, 0.55, 0.05, 0.03, GOLD], [-0.42, 0.12, 0.02, -0.24, 0.3, 0.03, GOLD], [-0.12, 0.22, 0.02, 0.42, 0.28, 0.03, WHITE], [-0.12, 0.12, 0.02, 0.25, 0.17, 0.03, WHITE]] },
};

// A room seen from one of its walls: L along that wall, D away from it. put(piece, t, o, way): way 0 looks away from the wall, 2 towards it, 1 and 3 along it (up and down t)
export function from(R, side) {
  const L = side % 2 ? R.V : R.U, D = side % 2 ? R.U : R.V, turns = [side, side % 2 ? 0 : 1, (side + 2) % 4, side % 2 ? 2 : 3];
  const at = [(t, o) => [t, o], (t, o) => [o, t], (t, o) => [t, D - o], (t, o) => [D - o, t]][side];
  return { L, D, side, put: (p, t, o, way = 0) => R.put(p, ...at(t, o), turns[way]), line: (p, max = 1, gap = 0) => R.line(p, max, gap, side, 1) };
}
// The wall to look at: the first one with room for this piece in its middle. deep: prefer the short walls, so the room runs away from it
export function front(R, piece, off = 0.2, deep = false) {
  const first = deep ? (R.U >= R.V ? 1 : 0) + (R.rnd() < 0.5 ? 2 : 0) : Math.floor(R.rnd() * 4);
  for (const i of deep ? [0, 2, 1, 3] : [0, 1, 2, 3]) { const F = from(R, (first + i) % 4); if (F.put(piece, F.L / 2, off)) return F; }
  return null;
}
// the long walls of a corridor
export const flanks = (R) => (R.U >= R.V ? [0, 2] : [1, 3]).map((s) => from(R, s));
const spread = (n, step, L) => Array.from({ length: n }, (_, i) => L / 2 + (i - (n - 1) / 2) * step);

function classroom(R) {
  const F = front(R, 'classBoard'); if (!F) return group(R);
  F.put('teacher', F.L / 2 + (F.L > 6 ? 1.3 : 0), 1.3); if (F.L > 5) F.put('globe', 0.6, 0.8);
  const n = Math.floor((F.L - 0.9) / 1.4); for (let o = 3.1; o <= F.D - 0.7; o += 1.55) for (const t of spread(n, 1.4, F.L)) F.put('schooldesk', t, o, 2);
  R.line(R.any('bookcase', 'classCubbies'), 2, 0.5); R.hang('poster', 2); R.hang('classClock'); R.line('bin', 1);
}
function hall(R) {
  const F = front(R, 'classSlides', 0.25, true); if (!F) return classroom(R);
  F.put('classLectern', F.L / 2 - 1.6, 1.3); F.put('teacher', F.L / 2 + 0.8, 1.4);
  const n = Math.max(1, Math.floor((F.L - 0.8) / 3.1)), wide = n > 1 ? Math.min(4, (F.L - 3) / (n - 1)) : 0; let k = 0;
  for (let o = 3.2; o <= F.D - 0.62; o += 1.25, k++) for (const t of spread(n, wide, F.L)) F.put(`lecture${Math.min(3, k)}`, t, o, 2);
  R.hang('banner', 1); R.hang('exit');
}
function computers(R) {
  const F = front(R, 'classSlides', 0.25); F?.put('classLectern', F.L / 2 + 1.5, 1.2);
  if (F) { const n = Math.floor((F.L - 0.8) / 2.1); for (let o = 2.7; o <= F.D - 0.6; o += 1.9) for (const t of spread(n, 2.1, F.L)) F.put('computers', t, o); } else R.rows('computers', 2.1, 1.9, 0, 0.6);
  R.line('cabinet', 1); R.hang('poster', 2); R.hang('classClock'); R.line('bin', 1);
}
function art(R) {
  if (R.size > 30) { R.rows('classPaints', 3.6, 3.4, 0, 0.8); } else R.middle('classPaints');
  R.line('classStatue', 2, 2); R.line('classEasel', R.size > 50 ? 6 : 3, 0.5); R.line('sink', 1); R.line('shelves', 1); R.hang('painting', 3);
}
function music(R) {
  const F = front(R, 'classDrums', 1); R.line('classUpright', 1); R.line('classGuitars', 2, 1);
  if (F) for (let o = 3; o <= F.D - 0.8; o += 1.6) for (const t of spread(Math.floor((F.L - 1.6) / 1.4), 1.4, F.L)) F.put('classStand', t, o, 2);
  R.hang('banner', 1); R.hang('poster', 3); R.line('cabinet', 1);
}
function group(R) { // tables for working together, for small children too
  if (R.size > 30) { const F = from(R, Math.floor(R.rnd() * 4)); F.put('classRug', F.L / 2, 1.8); F.put('classArmchair', F.L / 2, 0.6); R.rows('classRound', 2.7, 2.7, 0, 0.9); } else { R.middle('classRug'); R.middle('classRound'); }
  R.line('classCubbies', 3, 0.3); R.line('whiteboard', 1); R.line('globe', 1); R.line('bookcase', 1); R.hang('poster', 3); R.line('plant', 1);
}
function seminar(R) { R.middle('classRug'); R.middle('classSeminar'); R.line('television', 1); R.line('bookcase', 2, 0.5); R.line('plant', 2, 3); R.hang('whiteboard'); R.hang('painting', 2); }
function office(R) { R.middle('classRug'); R.line('desk', R.size > 22 ? 2 : 1, 1); R.line('bookcase', 3); R.line('classArmchair', 2, 0.3); R.line('plant', 1); R.hang('painting'); R.hang('poster'); R.hang('classClock'); }
function hallway(R) {
  const [a, b] = R.rnd() < 0.5 ? flanks(R) : flanks(R).reverse(), wide = R.short > 2.6;
  if (R.rnd() < 0.35) { a.line('classTrophies', 2, 0.6); a.line('bench', 1); } a.line('lockers', Math.round(R.long / 2.4));
  if (wide) { b.line('bench', 1); b.line('fountain', 1); b.line(R.any('vending', 'plant', 'bin'), 1); }
  R.hang('noticeboard', 2); R.hang('classSign', 2); R.hang('exit'); R.hang('classClock');
}

export function furnish(R) {
  R.lights(5); if (corridor(R)) return hallway(R);
  if (R.size < 14 || R.short < 3.4) return R.size < 9 ? (R.line('shelves', 2), R.line('cabinet', 1), R.line('bin', 1)) : office(R);
  const t = R.rnd();
  if (R.size < 40) return t < 0.3 ? classroom(R) : t < 0.48 ? seminar(R) : t < 0.66 ? office(R) : t < 0.76 ? group(R) : t < 0.86 ? computers(R) : t < 0.93 ? art(R) : music(R);
  if (R.size > 95) return t < 0.7 ? hall(R) : computers(R);
  return t < 0.38 ? classroom(R) : t < 0.58 ? hall(R) : t < 0.7 ? computers(R) : t < 0.8 ? art(R) : t < 0.89 ? music(R) : group(R);
}
