import { WHITE, RED, DARK, STEEL, BLUE, GOLD, GREEN, SCREEN } from './shared.js';

// Posts and furnished areas have the same spacing, so every area is a row of bays, a driving lane and another row, and the lanes line up
export const layout = { most: 16, posts: 16, floor: '#7E8285', wall: '#D6D3CA', band: '#E0B32E' };

const GLASS = '#223441', TYRE = '#17181B', LAMP = '#FFF3C4', LINE = '#F4F1E4';
const wheels = (x, zs, r = 0.34, t = 0.24) => zs.flatMap((z) => [-1, 1].flatMap((s) => [['x', s > 0 ? x - t : -x, 0, z - r, s > 0 ? x : t - x, r * 2, z + r, TYRE], ['x', s > 0 ? x : -x - 0.02, r * 0.45, z - r * 0.55, s > 0 ? x + 0.02 : -x, r * 1.55, z + r * 0.55, '#C9CED2']]));
const lamps = (x, y, front, back) => [-1, 1].flatMap((s) => [[s * x - 0.17, y, front, s * x + 0.17, y + 0.16, front + 0.04, LAMP], [s * x - 0.17, y, back - 0.04, s * x + 0.17, y + 0.16, back, RED]]);
const bumpers = (x, front, back) => [[-x, 0.24, front - 0.1, x, 0.44, front + 0.06, '#3A3F44'], [-x, 0.24, back - 0.06, x, 0.44, back + 0.1, '#3A3F44']];
const cabin = (x, y, z0, z1, h) => [[-x, y, z0, x, y + h, z1, GLASS], [-x - 0.03, y + h, z0 + 0.12, x + 0.03, y + h + 0.08, z1 - 0.15, '*'], ...[-1, 1].map((s) => [s > 0 ? x - 0.04 : -x - 0.03, y, (z0 + z1) / 2 - 0.06, s > 0 ? x + 0.03 : 0.04 - x, y + h, (z0 + z1) / 2 + 0.06, '*'])];
const cycle = (x, c) => [['x', x - 0.03, 0, -0.82, x + 0.03, 0.62, -0.2, TYRE], ['x', x - 0.03, 0, 0.2, x + 0.03, 0.62, 0.82, TYRE], [x - 0.05, 0.48, -0.5, x + 0.05, 0.58, 0.45, c], [x - 0.05, 0.28, -0.08, x + 0.05, 0.75, 0.02, c], [x - 0.05, 0.3, 0.42, x + 0.05, 0.98, 0.52, c], [x - 0.09, 0.75, -0.2, x + 0.09, 0.82, 0.1, DARK], [x - 0.26, 0.94, 0.42, x + 0.26, 1, 0.5, DARK]];
const COLORS = { blue: BLUE, orange: '#E2662B', green: '#2F9A63' };
const column = (h, c) => ({ w: 0.7, d: 0.7, h, parts: [[-0.3, 0, -0.3, 0.3, h, 0.3, '#DAD7CE'], ...[0, 1, 2, 3].map((i) => [-0.33, i * 0.22, -0.33, 0.33, i * 0.22 + 0.22, 0.33, i % 2 ? '#22252A' : GOLD]), [-0.32, 1.05, -0.32, 0.32, 1.75, 0.32, c], ['z', -0.2, 1.2, -0.34, 0.2, 1.6, 0.34, WHITE], ['x', -0.34, 1.2, -0.2, 0.34, 1.6, 0.2, WHITE]] });

const bay = (fill, extra = []) => ({ w: 3, d: 5, h: 0.15, flat: true, parts: [...(fill ? [[-1.4, 0, -2.4, 1.4, 0.01, 2.4, fill]] : []), [-1.5, 0, -2.5, -1.4, 0.02, 2.5, LINE], [1.4, 0, -2.5, 1.5, 0.02, 2.5, LINE], [-1.5, 0, -2.5, 1.5, 0.02, -2.4, LINE], [-0.85, 0, -2.3, 0.85, 0.15, -2.1, GOLD], [-0.45, 0.001, -2.31, -0.15, 0.155, -2.09, DARK], [0.15, 0.001, -2.31, 0.45, 0.155, -2.09, DARK], ...extra] });
export const props = {
  car: { w: 2, d: 4.5, h: 1.5, parts: [[-0.9, 0.28, -2.1, 0.9, 0.74, 2.1, '*'], [-0.86, 0.74, -2, 0.86, 0.86, 1.95, '*'], ...cabin(0.76, 0.86, -1.35, 0.8, 0.48), ...wheels(0.94, [-1.35, 1.35]), ...bumpers(0.88, 2.12, -2.12), ...lamps(0.62, 0.55, 2.1, -2.1), [-0.35, 0.5, 2.1, 0.35, 0.68, 2.13, DARK]] },
  parkingSuv: { w: 2.1, d: 4.7, h: 2, parts: [[-0.95, 0.36, -2.2, 0.95, 1.02, 2.2, '*'], ...cabin(0.86, 1.02, -2.1, 0.95, 0.68), ...wheels(1, [-1.4, 1.4], 0.4, 0.28), ...bumpers(0.96, 2.22, -2.22), ...lamps(0.68, 0.76, 2.2, -2.2), [-0.42, 0.6, 2.2, 0.42, 0.9, 2.23, DARK], [-0.72, 1.8, -1.7, -0.64, 1.9, 0.5, STEEL], [0.64, 1.8, -1.7, 0.72, 1.9, 0.5, STEEL]] },
  parkingVan: { w: 2.1, d: 4.9, h: 2, parts: [[-0.96, 0.32, -2.3, 0.96, 1.85, 1.35, WHITE], [-0.96, 0.32, 1.35, 0.96, 1.05, 2.3, WHITE], [-0.9, 1.05, 1.35, 0.9, 1.72, 1.8, GLASS], [-0.98, 1.12, 0.55, 0.98, 1.62, 1.2, GLASS], [-0.98, 0.72, -2.25, 0.98, 0.98, 1.3, '*'], [-0.98, 1.2, -1.6, 0.98, 1.6, -0.5, '*'], ...wheels(1, [-1.45, 1.5], 0.37), ...bumpers(0.96, 2.32, -2.32), ...lamps(0.7, 0.66, 2.3, -2.3)] },
  parkingMini: { w: 1.9, d: 3.5, h: 1.6, parts: [[-0.82, 0.28, -1.6, 0.82, 0.86, 1.6, '*'], [-0.72, 0.86, -1.5, 0.72, 1.38, 0.72, GLASS], [-0.76, 1.38, -1.45, 0.76, 1.5, 0.55, WHITE], [-0.2, 0.861, 0.75, 0.2, 0.88, 1.55, WHITE], ...wheels(0.86, [-1.02, 1.02], 0.32), ...bumpers(0.8, 1.6, -1.6), ['z', -0.7, 0.52, 1.58, -0.38, 0.84, 1.66, LAMP], ['z', 0.38, 0.52, 1.58, 0.7, 0.84, 1.66, LAMP], [-0.76, 0.55, -1.63, -0.5, 0.78, -1.6, RED], [0.5, 0.55, -1.63, 0.76, 0.78, -1.6, RED]] },
  parkingPickup: { w: 2.1, d: 4.9, h: 1.9, parts: [[-0.95, 0.38, -2.3, 0.95, 0.72, 2.3, '*'], [-0.95, 0.72, 0.9, 0.95, 1.05, 2.3, '*'], ...cabin(0.86, 1.02, -0.5, 1, 0.62), [-0.95, 0.72, -0.55, 0.95, 1.05, 0.95, '*'], [-0.95, 0.72, -2.3, -0.82, 1.08, -0.5, '*'], [0.82, 0.72, -2.3, 0.95, 1.08, -0.5, '*'], [-0.95, 0.72, -2.3, 0.95, 1.08, -2.18, '*'], [-0.82, 0.72, -2.18, 0.82, 0.75, -0.55, DARK], [-0.6, 0.75, -1.9, 0.05, 1.3, -1.2, '#C49A62'], [0.2, 0.75, -1.6, 0.65, 1.15, -0.9, GOLD], ...wheels(1.01, [-1.45, 1.5], 0.41, 0.28), ...bumpers(0.96, 2.33, -2.33), ...lamps(0.68, 0.78, 2.3, -2.3)] },
  parkingCart: { w: 1.5, d: 2.7, h: 1.95, parts: [[-0.62, 0.25, -1.15, 0.62, 0.42, 1.15, DARK], [-0.62, 0.42, 0.65, 0.62, 0.95, 1.15, WHITE], [-0.6, 0.42, -0.45, 0.6, 0.78, 0.1, GOLD], [-0.6, 0.78, -0.5, 0.6, 1.2, -0.36, GOLD], [-0.62, 0.42, -1.2, 0.62, 0.72, -0.5, WHITE], [-0.35, 0.72, -1.15, 0.35, 1.15, -0.6, BLUE], ...[[-0.6, -0.55], [0.54, -0.55], [-0.6, 0.75], [0.54, 0.75]].map(([x, z]) => [x, 0.7, z, x + 0.06, 1.85, z + 0.06, STEEL]), [-0.7, 1.83, -0.75, 0.7, 1.93, 0.95, BLUE], ...wheels(0.7, [-0.8, 0.82], 0.24, 0.2), [-0.45, 0.62, 1.15, -0.25, 0.78, 1.18, LAMP], [0.25, 0.62, 1.15, 0.45, 0.78, 1.18, LAMP]] },
  parkingBikes: { w: 2.6, d: 1.8, h: 1.1, parts: [...[[-0.9, RED], [-0.3, SCREEN], [0.3, GOLD], [0.9, GREEN]].flatMap(([x, c]) => cycle(x, c)), [-1.25, 0, 0.6, -1.17, 0.75, 0.68, STEEL], [1.17, 0, 0.6, 1.25, 0.75, 0.68, STEEL], [-1.25, 0.68, 0.6, 1.25, 0.76, 0.68, STEEL]] },

  bay: bay(),
  parkingBayReserved: bay('#2B62B8', [['o', -0.6, 0.012, -0.5, 0.6, 0.022, 0.7, WHITE], ['o', -0.38, 0.022, -0.28, 0.38, 0.026, 0.48, '#2B62B8'], [-0.3, 0.012, -0.95, -0.1, 0.03, 0.1, WHITE], [-0.3, 0.012, -0.1, 0.45, 0.03, 0.1, WHITE], ['o', -0.4, 0.012, -1.4, 0, 0.03, -1, WHITE]]),
  parkingBayElectric: bay('#2F9A63', [[-0.1, 0.012, -0.9, 0.3, 0.024, 0.05, WHITE], [-0.45, 0.012, -0.05, 0.45, 0.024, 0.2, WHITE], [-0.3, 0.012, 0.15, 0.1, 0.024, 1.1, WHITE]]),
  parkingHatch: bay(null, [0, 1, 2, 3, 4].map((i) => [-1.4, 0, -2.1 + i * 0.95, 1.4, 0.02, -1.75 + i * 0.95, GOLD])),
  parkingArrow: { w: 1.6, d: 3.2, h: 0.05, flat: true, parts: [[-0.17, 0, -1.6, 0.17, 0.02, 0.4, LINE], ...[0, 1, 2, 3, 4].map((i) => [-0.75 + i * 0.16, 0, 0.4 + i * 0.24, 0.75 - i * 0.16, 0.02, 0.64 + i * 0.24, LINE])] },
  parkingZebra: { w: 2.4, d: 4.8, h: 0.05, flat: true, parts: [0, 1, 2, 3, 4].map((i) => [-1.2, 0, -2.3 + i, 1.2, 0.02, -1.75 + i, LINE]) },
  parkingBump: { w: 0.6, d: 4.8, h: 0.1, flat: true, parts: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [-0.25, 0, -2.4 + i * 0.6, 0.25, 0.09, -1.8 + i * 0.6, i % 2 ? GOLD : '#24272B']) },

  ...Object.fromEntries(Object.entries(COLORS).flatMap(([n, c]) => [[`parkingColumn_${n}`, column(2.95, c)], [`parkingPillar_${n}`, column(1.95, c)]])),
  parkingCones: { w: 1.6, d: 1.2, h: 0.8, parts: [[-0.55, -0.3], [0.5, -0.2], [0, 0.32]].flatMap(([x, z]) => [[x - 0.23, 0, z - 0.23, x + 0.23, 0.06, z + 0.23, '#E8641B'], ['o', x - 0.17, 0.06, z - 0.17, x + 0.17, 0.32, z + 0.17, '#E8641B'], ['o', x - 0.125, 0.32, z - 0.125, x + 0.125, 0.5, z + 0.125, WHITE], ['o', x - 0.08, 0.5, z - 0.08, x + 0.08, 0.75, z + 0.08, '#E8641B']]) },
  parkingGate: { w: 4.8, d: 0.8, h: 1.7, parts: [[-2.35, 0, -0.35, -1.75, 0.12, 0.35, GOLD], [-2.3, 0.12, -0.25, -1.8, 1.2, 0.25, '#E8641B'], [-2.25, 0.75, 0.25, -1.85, 1.05, 0.27, WHITE], ['o', -2.15, 1.2, -0.1, -1.95, 1.4, 0.1, RED], ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => [-1.8 + i * 0.5, 0.95, -0.06, -1.3 + i * 0.5, 1.1, 0.06, i % 2 ? RED : WHITE]), [2.15, 0, -0.08, 2.3, 1, 0.08, DARK]] },
  parkingPay: { w: 1, d: 0.7, h: 1.95, parts: [[-0.46, 0, -0.3, 0.46, 1.5, 0.24, BLUE], [-0.46, 1.5, -0.3, 0.46, 1.95, 0.3, GOLD], ['z', -0.17, 1.55, 0.3, 0.17, 1.89, 0.32, WHITE], [-0.34, 0.98, 0.24, 0.12, 1.36, 0.26, SCREEN], [0.18, 1, 0.24, 0.36, 1.3, 0.27, STEEL], [-0.3, 0.6, 0.24, 0.3, 0.72, 0.28, DARK], [-0.2, 0.63, 0.26, 0.1, 0.67, 0.35, WHITE]] },
  parkingBooth: { w: 2, d: 2, h: 2, parts: [[-0.9, 0, -0.9, 0.9, 0.95, 0.9, BLUE], [-0.86, 0.95, -0.86, 0.86, 1.75, 0.86, '#A9D6E4'], ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [a * 0.86 - 0.05, 0.95, b * 0.86 - 0.05, a * 0.86 + 0.05, 1.75, b * 0.86 + 0.05, WHITE]), [-1, 1.75, -1, 1, 1.95, 1, GOLD], [-0.5, 0.88, 0.85, 0.5, 0.97, 1, WHITE]] },
  parkingCharger: { w: 0.6, d: 0.5, h: 1.6, parts: [[-0.25, 0, -0.2, 0.25, 1.5, 0.12, WHITE], [-0.25, 1.3, -0.21, 0.25, 1.55, 0.13, '#2F9A63'], [-0.17, 0.9, 0.12, 0.17, 1.2, 0.14, SCREEN], [0.25, 0.4, -0.08, 0.3, 1.05, 0.02, DARK], [-0.06, 0.45, 0.12, 0.06, 0.8, 0.2, DARK]] },
  parkingSign: { w: 1.2, d: 0.1, h: 0.95, up: 1, parts: [[-0.6, 0, -0.04, 0.6, 0.95, 0.01, WHITE], [-0.54, 0.06, 0.01, 0.54, 0.89, 0.02, BLUE], [-0.25, 0.16, 0.02, -0.08, 0.8, 0.04, WHITE], [-0.08, 0.66, 0.02, 0.26, 0.8, 0.04, WHITE], [-0.08, 0.38, 0.02, 0.26, 0.52, 0.04, WHITE], [0.14, 0.4, 0.02, 0.28, 0.78, 0.04, WHITE]] },
  parkingHose: { w: 0.8, d: 0.4, h: 0.9, up: 0.7, parts: [[-0.38, 0, -0.04, 0.38, 0.9, 0.12, RED], ['z', -0.25, 0.25, 0.12, 0.25, 0.75, 0.17, WHITE], ['z', -0.13, 0.37, 0.16, 0.13, 0.63, 0.19, RED]] },
};

const RIDES = ['car', 'car', 'car', 'parkingSuv', 'parkingSuv', 'parkingMini', 'parkingMini', 'parkingPickup', 'parkingVan'];
export function furnish(R) {
  R.lights(6); const turned = R.U < 7 && R.V > R.U, L = turned ? R.V : R.U, D = turned ? R.U : R.V; // a: along the lane, b: across it
  const put = (prop, a, b, turn = 0) => (turned ? R.put(prop, b, a, turn ^ 1) : R.put(prop, a, b, turn)), flip = (turn) => (R.rnd() < 0.3 ? (turn + 2) % 4 : turn), zone = R.any('blue', 'orange', 'green'), post = `${R.high >= 2.95 ? 'parkingColumn' : 'parkingPillar'}_${zone}`;
  R.hang('parkingSign', 2);
  if (D < 4.8 || L < 6) { // odd corners
    if (D >= 3 && L >= 5) for (let a = 2.7; a + 2.6 <= L; a += 5.4) put(R.any(...RIDES), a, 1.2, 1); // along the kerb
    else if (L >= 8) { for (let a = 3 + R.rnd() * 2; a + 2.5 <= L; a += 5.5) if (R.rnd() < 0.5) put(R.any('car', 'car', 'parkingMini', 'parkingCart'), a, D / 2, R.any(1, 1, 3)); } // strips along a slanting wall
    else R.line(R.any('parkingBikes', 'parkingCones', 'parkingPay'), 2, 1);
    R.hang('parkingHose'); return;
  }
  const n = Math.floor(L / 3), start = (L - n * 3) / 2, two = D >= 13;
  const row = (b, turn, back) => { // back: from the row's middle towards its wall
    const special = R.any('parkingBayElectric', 'parkingBayReserved', 'parkingHatch', null, null, null), at = R.any(0, n - 1);
    for (let i = 0; i < n; i++) {
      const a = start + 1.5 + i * 3, kind = i === at && special ? special : 'bay', x = R.rnd(); put(kind, a, b, turn);
      if (kind === 'parkingHatch') { put(R.any('parkingCones', 'parkingCones', 'parkingBikes', 'parkingBooth'), a, b, turn); continue; }
      if (kind === 'parkingBayElectric') put('parkingCharger', a + 1.25, b + back * 2.2, turn);
      if (x < 0.78) put(R.any(...RIDES), a, b - back * 0.1, flip(turn)); else if (x < 0.82) put('parkingCart', a, b, turn); else if (x < 0.84) put('parkingBikes', a, b + back, turn);
    }
    if (D >= 7) for (let i = 1; i < n; i += 3) put(post, start + i * 3, b - back * 2.7);
  };
  row(2.55, 0, -1); if (two) row(D - 2.55, 2, 1); if (D < 7) return;
  const mid = two ? D / 2 : 5 + (D - 5) / 2, extra = R.rnd(), wide = two || D >= 10;
  for (let a = 3; a < L - 2; a += 5) put('parkingArrow', a, mid, 1);
  if (wide) { if (extra < 0.25) put('parkingGate', L / 2 + 1, mid, 1); else if (extra < 0.55) put('parkingZebra', L - 1.3, mid); else if (extra < 0.75) put('parkingBump', L / 2 + 0.5, mid); }
  if (!two) R.line('parkingPay', 1); else if (extra > 0.75) put('parkingPay', 0.45, mid + 1.8, 1);
  R.hang('parkingHose');
}
