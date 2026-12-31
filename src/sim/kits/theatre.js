import { DARK, STEEL, WHITE, BLUE, GOLD, RED, SCREEN, GREEN, PAPER, legs, chair, corridor } from './shared.js';
import { from, front, flanks } from './class.js';

export const layout = { most: 34, grid: 16, storey: 6, floor: '#7A3B3B', wall: '#D9C7A6', band: '#6B2E2E' };

const WINE = '#8E1A20', BLACK = '#15161A', BULB = '#FFF1B8', BOARDS = '#A9713D';
const folds = (x0, x1, y0, y1, z, n) => Array.from({ length: n }, (_, i) => { const w = (x1 - x0) / n, f = i % 2; return [x0 + i * w, y0, z - (f ? 0.06 : 0.14), x0 + (i + 1) * w, y1, z + (f ? 0.06 : 0.14), f ? WINE : RED]; });
const row = (y) => [...(y ? [[-1.25, 0, -0.62, 1.25, y, 0.62, '#5E2A2A'], [-1.25, y - 0.05, 0.62, 1.25, y, 0.64, GOLD]] : []), ...[-0.93, -0.31, 0.31, 0.93].flatMap((x) => [[x - 0.27, y + 0.38, -0.12, x + 0.27, y + 0.5, 0.36, RED], [x - 0.27, y + 0.45, -0.24, x + 0.27, y + 1.08, -0.12, WINE], [x - 0.04, y, 0, x + 0.04, y + 0.38, 0.1, DARK]]), ...[-1.24, -0.62, 0, 0.62, 1.2].map((x) => [x - 0.02, y + 0.3, -0.2, x + 0.04, y + 0.68, 0.3, '#B8862F'])];
const grand = (x, y, z) => [[x - 0.8, y + 0.62, z - 0.9, x + 0.8, y + 0.9, z + 0.5, BLACK], [x - 0.8, y + 0.9, z - 0.9, x - 0.72, y + 1.8, z + 0.4, BLACK], [x - 0.72, y + 0.9, z - 0.8, x + 0.7, y + 0.92, z + 0.35, GOLD], [x - 0.7, y + 0.66, z + 0.5, x + 0.7, y + 0.74, z + 0.75, WHITE], ...[-0.45, -0.15, 0.15, 0.45].map((a) => [x + a - 0.05, y + 0.74, z + 0.5, x + a + 0.05, y + 0.77, z + 0.64, BLACK]), ...[[-0.7, 0.4], [0.7, 0.4], [0, -0.75]].map(([a, b]) => [x + a - 0.07, y, z + b - 0.07, x + a + 0.07, y + 0.62, z + b + 0.07, BLACK]), [x - 0.4, y + 0.4, z + 0.85, x + 0.4, y + 0.48, z + 1.15, RED], [x - 0.35, y, z + 0.95, x + 0.35, y + 0.4, z + 1.05, DARK]];
// A stage is built from parts 3 m wide set side by side: curtains at both ends, scenes between them. H: how high it reaches
const brow = (H) => H - (H > 3 ? 0.65 : 0.35);
const base = (H) => [[-1.5, 0, -1.8, 1.5, 0.6, 1.75, '#6B3E1E'], [-1.5, 0.6, -1.8, 1.5, 0.63, 1.75, BOARDS], [-1.5, 0.52, 1.75, 1.5, 0.63, 1.8, GOLD], [-1.5, brow(H), 1.2, 1.5, H, 1.4, RED], [-1.5, brow(H) - 0.08, 1.2, 1.5, brow(H), 1.43, GOLD], [-1.5, H - 0.08, 1.4, 1.5, H, 1.44, GOLD], ...[-1, 0, 1].map((x) => ['b', x - 0.09, 0.6, 1.5, x + 0.09, 0.78, 1.68, BULB])];
const wing = (H) => [...base(H), ...folds(-1.5, 1.5, 0.63, brow(H), 1.05, 9), [-1.5, 1.5, 1.2, 1.5, 1.6, 1.24, GOLD]];
const scene = (H, sky, things) => [...base(H), [-1.5, 0.63, -1.8, 1.5, H, -1.72, sky], ...things, ...[-0.8, 0.8].map((x) => ['o', x - 0.13, H - 0.45, 0.6, x + 0.13, H - 0.12, 0.86, DARK]), ...[-0.8, 0.8].map((x) => ['o', x - 0.11, H - 0.48, 0.62, x + 0.11, H - 0.45, 0.84, BULB])];
const concert = (H) => scene(H, '#23467F', [['z', -0.7, H - 1.9, -1.72, 0.7, H - 0.5, -1.7, GOLD], ...grand(0, 0.63, -0.3)]);
const play = (H) => scene(H, '#3F8FCB', [['z', 0.5, H - 1.5, -1.72, 1.2, H - 0.8, -1.7, GOLD], [-1.2, 0.63, -1.2, 0.2, 1.75, -1.1, '#E9C48A'], [-1.3, 1.75, -1.2, 0.3, 1.95, -1.08, RED], [-1, 1.95, -1.2, 0, 2.1, -1.08, RED], [-0.75, 0.63, -1.1, -0.35, 1.4, -1.08, '#6B3E1E'], [-0.15, 1.1, -1.1, 0.1, 1.4, -1.08, SCREEN], [0.75, 0.63, -1, 0.9, 1.4, -0.9, '#6B3E1E'], ['z', 0.4, 1.2, -1, 1.25, 1.98, -0.92, GREEN], [-1.5, 0.63, -1.5, 1.5, 0.85, -1.4, GREEN], ['o', 0.3, 0.63, -0.2, 0.7, 1.15, 0.2, '#8A5C30'], [-0.8, 0.63, 0, -0.1, 1.05, 0.4, '#C49A62']]);
const band = (H) => scene(H, '#5A2E7A', [['z', -0.45, 0.7, -0.9, 0.45, 1.6, -0.4, BLUE], ['z', -0.38, 0.77, -0.4, 0.38, 1.53, -0.37, WHITE], ['o', -0.5, 1.6, -0.95, -0.05, 1.8, -0.5, BLUE], ['o', 0.05, 1.6, -0.95, 0.5, 1.8, -0.5, BLUE], ['o', -1.05, 1.75, -0.9, -0.55, 1.79, -0.4, GOLD], ['o', 0.55, 1.75, -0.9, 1.05, 1.79, -0.4, GOLD], ['o', -0.82, 0.63, -0.67, -0.78, 1.75, -0.63, STEEL], ['o', 0.78, 0.63, -0.67, 0.82, 1.75, -0.63, STEEL], [-1.4, 0.63, -1.6, -0.8, 1.7, -1.2, DARK], [0.8, 0.63, -1.6, 1.4, 1.7, -1.2, DARK], ['z', -1.3, 0.8, -1.2, -0.9, 1.2, -1.18, STEEL], ['z', 0.9, 0.8, -1.2, 1.3, 1.2, -1.18, STEEL], ['o', -0.02, 0.63, 0.5, 0.02, 1.85, 0.54, STEEL], ['b', -0.08, 1.8, 0.44, 0.08, 1.96, 0.6, DARK]]);
const S = { w: 3, d: 3.6 };

export const props = {
  seats: { w: 2.5, d: 0.9, h: 1.1, parts: row(0) }, theatreRow1: { w: 2.5, d: 1.3, h: 1.4, parts: row(0.3) }, theatreRow2: { w: 2.5, d: 1.3, h: 1.7, parts: row(0.6) }, theatreRow3: { w: 2.5, d: 1.3, h: 2, parts: row(0.9) },
  piano: { w: 2, d: 2.4, h: 1.9, parts: grand(0, 0, -0.1) },
  theatreWing: { ...S, h: 4.6, parts: wing(4.6) }, theatreConcert: { ...S, h: 4.6, parts: concert(4.6) }, theatrePlay: { ...S, h: 4.6, parts: play(4.6) }, theatreBand: { ...S, h: 4.6, parts: band(4.6) },
  theatreWingLow: { ...S, h: 2.95, parts: wing(2.95) }, theatreConcertLow: { ...S, h: 2.95, parts: concert(2.95) }, theatrePlayLow: { ...S, h: 2.95, parts: play(2.95) }, theatreBandLow: { ...S, h: 2.95, parts: band(2.95) },
  theatreDressing: { w: 1.7, d: 1.4, h: 1.9, parts: [[-0.8, 0.72, -0.65, 0.8, 0.8, -0.1, WHITE], [-0.78, 0, -0.62, -0.4, 0.72, -0.15, '#D98CA6'], [0.4, 0, -0.62, 0.78, 0.72, -0.15, '#D98CA6'], [-0.75, 0.85, -0.65, 0.75, 1.88, -0.6, GOLD], [-0.62, 0.97, -0.6, 0.62, 1.76, -0.58, '#C5DFE9'], ...[-0.69, 0.69].flatMap((x) => [1, 1.25, 1.5, 1.75].map((y) => ['b', x - 0.06, y - 0.06, -0.62, x + 0.06, y + 0.06, -0.5, BULB])), ...[-0.35, 0, 0.35].map((x) => ['b', x - 0.06, 1.76, -0.62, x + 0.06, 1.88, -0.5, BULB]), ['o', -0.3, 0.8, -0.45, -0.18, 0.95, -0.33, RED], ['o', 0.1, 0.8, -0.4, 0.2, 1, -0.3, BLUE], [0.3, 0.8, -0.5, 0.55, 0.88, -0.3, GOLD], ...chair(0, 0.35, RED)] },
  theatreCostumes: { w: 1.9, d: 0.7, h: 1.95, parts: [[-0.9, 0.05, -0.28, -0.84, 1.6, 0.28, GOLD], [0.84, 0.05, -0.28, 0.9, 1.6, 0.28, GOLD], [-0.9, 1.56, -0.03, 0.9, 1.61, 0.03, GOLD], [-0.88, 0.05, -0.28, 0.88, 0.12, 0.28, DARK], ...[RED, '#7A5BA6', GOLD, '#2F9C8F', WHITE, '#E77A9B', BLUE].map((c, i) => [-0.76 + i * 0.22, 0.45 + (i % 3) * 0.12, -0.27, -0.6 + i * 0.22, 1.54, 0.27, c]), ['o', -0.65, 1.61, -0.2, -0.25, 1.65, 0.2, DARK], ['o', -0.57, 1.65, -0.12, -0.33, 1.93, 0.12, DARK], ['o', 0.3, 1.61, -0.16, 0.62, 1.78, 0.16, GOLD]] },
  theatreSpot: { w: 1, d: 1.1, h: 1.95, parts: [...[[-0.4, 0.3], [0.4, 0.3], [0, -0.45]].map(([x, z]) => [Math.min(0, x) - 0.03, 0, Math.min(0, z) - 0.03, Math.max(0, x) + 0.03, 0.07, Math.max(0, z) + 0.03, DARK]), ['o', -0.04, 0, -0.04, 0.04, 1.4, 0.04, STEEL], ['z', -0.27, 1.38, -0.35, 0.27, 1.92, 0.3, DARK], ['z', -0.23, 1.42, 0.3, 0.23, 1.88, 0.33, BULB], [-0.33, 1.35, -0.06, -0.28, 1.75, 0.06, STEEL], [0.28, 1.35, -0.06, 0.33, 1.75, 0.06, STEEL], [-0.42, 1.4, 0.3, -0.27, 1.9, 0.36, GOLD], [0.27, 1.4, 0.3, 0.42, 1.9, 0.36, GOLD]] },
  theatreFlats: { w: 2.6, d: 1, h: 2.6, parts: [[-1.25, 0, -0.4, 0.3, 2.5, -0.33, '#3F8FCB'], ['z', -0.9, 1.5, -0.33, -0.2, 2.2, -0.31, GOLD], [-1.25, 0, -0.33, 0.3, 0.7, -0.31, GREEN], [-0.1, 0, -0.1, 1.2, 1.7, -0.03, '#E9C48A'], [-0.2, 1.7, -0.1, 1.28, 1.95, -0.02, RED], [0.05, 1.95, -0.1, 1.05, 2.15, -0.02, RED], [0.3, 0, -0.03, 0.75, 1.1, -0.01, '#6B3E1E'], [0.88, 0.7, -0.03, 1.12, 1.1, -0.01, SCREEN], [-1.1, 0, 0.1, -0.3, 0.55, 0.45, '#C49A62'], [-1.1, 0.4, 0.45, -0.3, 0.46, 0.47, DARK]] },
  theatreCastle: { w: 2.6, d: 1, h: 2.6, parts: [[-1.25, 0, -0.4, 1.25, 2.3, -0.33, '#3B2A6B'], ['z', 0.5, 1.55, -0.33, 1.05, 2.1, -0.31, '#FFF1B8'], [-0.9, 0, -0.15, 0.3, 1.5, -0.08, '#8D94A3'], ...[-0.9, -0.42, 0.06].map((x) => [x, 1.5, -0.15, x + 0.24, 1.7, -0.08, '#8D94A3']), [-1.1, 0, 0, -0.75, 2, 0.07, '#A7AEBB'], [-1.15, 2, 0, -0.7, 2.2, 0.08, RED], [-0.93, 2.2, 0.02, -0.9, 2.55, 0.05, GOLD], [-0.9, 2.35, 0.02, -0.6, 2.55, 0.05, RED], [-0.5, 0, -0.08, -0.1, 0.9, -0.06, '#4A2A14'], ['o', 0.55, 0, 0, 0.95, 0.5, 0.4, '#8A5C30'], ['z', 0.4, 0.55, -0.2, 1.15, 1.35, -0.12, GREEN], [0.72, 0, -0.2, 0.84, 0.6, -0.12, '#6B3E1E']] },
  theatreDrape: { w: 3, d: 0.6, h: 7.5, parts: [...folds(-1.5, 1.5, 0, 6.9, 0, 9), [-1.5, 6.8, -0.2, 1.5, 7.5, 0.24, WINE], [-1.5, 6.7, -0.22, 1.5, 6.82, 0.27, GOLD], [-1.5, 0.15, 0.13, 1.5, 0.3, 0.17, GOLD]] },
  theatreTrunk: { w: 1.5, d: 0.9, h: 1.3, parts: [[-0.7, 0, -0.35, 0.4, 0.6, 0.3, '*'], [-0.72, 0.5, -0.37, 0.42, 0.58, 0.32, GOLD], [-0.5, 0, 0.3, -0.42, 0.6, 0.33, GOLD], [0.12, 0, 0.3, 0.2, 0.6, 0.33, GOLD], [-0.7, 0.6, -0.4, 0.4, 1.15, -0.3, '*'], [-0.55, 0.6, -0.2, -0.2, 0.8, 0.15, RED], [-0.1, 0.6, -0.2, 0.25, 0.75, 0.15, '#7A5BA6'], ['o', 0.46, 0, -0.1, 0.72, 0.9, 0.16, '#8A5C30'], [0.55, 0.8, 0, 0.6, 1.3, 0.05, STEEL]] },
  theatreTickets: { w: 2.4, d: 1.4, h: 2.4, parts: [[-1.1, 0, -0.6, 1.1, 1, 0.5, WINE], [-1.1, 1, -0.6, 1.1, 1.95, -0.5, '#5A1216'], [-1.1, 1, -0.6, -0.98, 1.95, 0.5, GOLD], [0.98, 1, -0.6, 1.1, 1.95, 0.5, GOLD], [-1.2, 1, 0.3, 1.2, 1.08, 0.65, GOLD], ...Array.from({ length: 8 }, (_, i) => [-1.2 + i * 0.3, 1.9, -0.6, -0.9 + i * 0.3, 2.12, 0.69, i % 2 ? WHITE : RED]), [-0.7, 2.12, 0.2, 0.7, 2.4, 0.3, BLUE], [-0.35, 2.18, 0.3, 0.35, 2.34, 0.32, GOLD], [-0.25, 2.21, 0.32, 0.25, 2.31, 0.33, RED], ['z', -0.3, 0.3, 0.5, 0.3, 0.9, 0.53, GOLD]] },
  theatrePopcorn: { w: 1.3, d: 0.9, h: 1.95, parts: [[-0.55, 0.35, -0.35, 0.55, 0.9, 0.35, RED], ...[-0.4, 0, 0.4].map((x) => [x - 0.09, 0.35, 0.35, x + 0.09, 0.9, 0.37, WHITE]), ...[-0.55, 0.49].flatMap((x) => [-0.35, 0.29].map((z) => [x, 0.9, z, x + 0.06, 1.65, z + 0.06, GOLD])), [-0.48, 0.9, -0.28, 0.48, 1.25, 0.28, '#F7E08A'], ['b', -0.3, 1.1, -0.2, 0.05, 1.42, 0.2, '#FFF3C4'], ['b', 0, 1.1, -0.2, 0.4, 1.36, 0.2, '#F7E08A'], [-0.62, 1.65, -0.42, 0.62, 1.78, 0.42, RED], [-0.35, 1.78, -0.25, 0.35, 1.93, 0.25, GOLD], ...[-0.58, 0.52].map((x) => ['x', x, 0, -0.3, x + 0.06, 0.6, 0.3, GOLD])] },
  theatreRope: { w: 2.2, d: 0.4, h: 1.05, parts: [...[-0.95, 0.95].flatMap((x) => [['o', x - 0.17, 0, -0.17, x + 0.17, 0.05, 0.17, GOLD], ['o', x - 0.04, 0, -0.04, x + 0.04, 0.95, 0.04, GOLD], ['b', x - 0.08, 0.9, -0.08, x + 0.08, 1.05, 0.08, GOLD]]), [-0.93, 0.78, -0.04, -0.5, 0.86, 0.04, RED], [-0.55, 0.68, -0.04, 0.55, 0.76, 0.04, RED], [0.5, 0.78, -0.04, 0.93, 0.86, 0.04, RED]] },
  theatreCello: { w: 1, d: 1.3, h: 1.6, parts: [...chair(0, -0.35, RED, -1), ['z', -0.27, 0.12, 0.25, 0.27, 0.66, 0.45, '#A8551F'], ['z', -0.21, 0.52, 0.25, 0.21, 0.96, 0.45, '#A8551F'], [-0.03, 0.4, 0.45, 0.03, 0.8, 0.48, DARK], [-0.035, 0.9, 0.33, 0.035, 1.5, 0.4, BLACK], ['o', -0.02, 0, 0.33, 0.02, 0.12, 0.37, STEEL]] },
  theatreTimpani: { w: 2, d: 1.1, h: 1.05, parts: [-0.5, 0.5].flatMap((x) => [['b', x - 0.43, 0.2, -0.43, x + 0.43, 0.95, 0.43, '#C8702F'], ['o', x - 0.45, 0.72, -0.45, x + 0.45, 0.86, 0.45, STEEL], ['o', x - 0.42, 0.86, -0.42, x + 0.42, 0.89, 0.42, PAPER], ['o', x - 0.25, 0, -0.25, x + 0.25, 0.2, 0.25, DARK]]) },
  theatreCamera: { w: 1, d: 1.4, h: 1.9, parts: [...[[-0.35, 0.35], [0.35, 0.35], [0, -0.45]].map(([x, z]) => ['o', x - 0.04, 0, z - 0.04, x + 0.04, 1.05, z + 0.04, STEEL]), [-0.38, 1, -0.48, 0.38, 1.08, 0.4, DARK], [-0.18, 1.08, -0.45, 0.18, 1.45, 0.25, BLACK], ['z', -0.13, 1.14, 0.25, 0.13, 1.4, 0.6, STEEL], ['z', -0.1, 1.17, 0.6, 0.1, 1.37, 0.61, SCREEN], ['x', -0.07, 1.42, -0.45, 0.07, 1.86, -0.02, '#3A3E46'], ['x', -0.07, 1.42, -0.02, 0.07, 1.82, 0.36, '#3A3E46'], [0.18, 1.2, -0.2, 0.22, 1.35, 0, RED]] },
  theatreMixer: { w: 2.2, d: 1.5, h: 1.3, parts: [[-1, 0, -0.6, 1, 0.75, -0.05, DARK], [-1.05, 0.75, -0.65, 1.05, 0.88, 0.05, '#3A3E46'], ...Array.from({ length: 10 }, (_, i) => [-0.9 + i * 0.19, 0.88, -0.45 + (i % 4) * 0.08, -0.82 + i * 0.19, 0.93, -0.33 + (i % 4) * 0.08, [RED, GOLD, GREEN, SCREEN][i % 4]]), [-0.75, 0.88, -0.65, -0.1, 1.28, -0.58, SCREEN], [0.1, 0.88, -0.65, 0.75, 1.28, -0.58, '#8BE0A0'], ...chair(-0.4, 0.4, BLUE), ...chair(0.4, 0.4, BLUE)] },
  theatreMasks: { w: 1.6, d: 0.12, h: 0.9, up: 1.3, parts: [[-0.8, 0, -0.03, 0.8, 0.88, 0, WINE], ...[[-0.38, GOLD, 1], [0.38, WHITE, 0]].flatMap(([x, c, glad]) => [['z', x - 0.3, 0.12, 0, x + 0.3, 0.78, 0.05, c], [x - 0.18, 0.5, 0.05, x - 0.06, 0.58, 0.06, BLACK], [x + 0.06, 0.5, 0.05, x + 0.18, 0.58, 0.06, BLACK], [x - 0.12, glad ? 0.24 : 0.32, 0.05, x + 0.12, glad ? 0.3 : 0.38, 0.06, BLACK], [x - 0.18, glad ? 0.3 : 0.24, 0.05, x - 0.11, glad ? 0.38 : 0.32, 0.06, BLACK], [x + 0.11, glad ? 0.3 : 0.24, 0.05, x + 0.18, glad ? 0.38 : 0.32, 0.06, BLACK]])] },
  theatreCarpet: { w: 4, d: 1.6, h: 0.04, flat: true, parts: [[-2, 0, -0.8, 2, 0.015, 0.8, GOLD], [-2, 0.015, -0.68, 2, 0.025, 0.68, '#B01E28'], ...[-1.5, -0.5, 0.5, 1.5].map((x) => ['o', x - 0.16, 0.025, -0.16, x + 0.16, 0.03, 0.16, GOLD])] },
  theatrePoster: { w: 1.1, d: 0.08, h: 1.5, up: 0.9, parts: [[-0.52, 0, -0.03, 0.52, 1.45, 0.01, GOLD], [-0.44, 0.08, 0.01, 0.44, 1.37, 0.02, '*'], ['z', -0.28, 0.6, 0.02, 0.28, 1.16, 0.03, '#FFF1B8'], [-0.1, 0.35, 0.03, 0.1, 0.9, 0.04, BLACK], [-0.36, 0.14, 0.02, 0.36, 0.26, 0.03, WHITE], ...[-0.3, 0, 0.3].map((x) => ['b', x - 0.05, 1.36, 0, x + 0.05, 1.46, 0.08, BULB])] },
};

const DEEP = 3.6;
// The stage along one wall, or null if no wall is wide enough
function stage(R, deep = true) {
  const low = R.high < 4.6 ? 'Low' : ''; if (R.high < 2.95) return null; const first = deep ? (R.U >= R.V ? 1 : 0) : R.U >= R.V ? 0 : 1, turn = R.rnd() < 0.5 ? 2 : 0;
  for (const i of [0, 2, 1, 3]) {
    const F = from(R, (first + turn + i) % 4); if (F.L < 9.1 || F.D < 8.5) continue; const n = Math.min(3, Math.floor((F.L - 0.1) / 3) - 2), kinds = ['theatreConcert', 'theatrePlay', 'theatreBand'], a = Math.floor(R.rnd() * 3); let ok = 0;
    for (let j = 0; j < n + 2; j++) if (F.put((j === 0 || j === n + 1 ? 'theatreWing' : kinds[(a + j) % 3]) + low, F.L / 2 + (j - (n + 1) / 2) * 3, DEEP / 2 + 0.05)) ok++;
    if (ok > n) return F;
  }
  return null;
}
function auditorium(R) {
  const F = stage(R); if (!F) return R.high >= 2.6 && R.short > 5 ? foyer(R) : rehearsal(R);
  const n = Math.max(1, Math.floor((F.L - 1.6) / 2.55)), side = Math.floor(n / 2), aisle = n > 1 ? 1.2 : 0; let k = 0; // an aisle in the middle; each second row a step higher
  for (let o = DEEP + 2; o <= F.D - 0.8 && k < 14; o += 1.25, k++) for (let i = 0; i < n; i++) { const t = n % 2 ? F.L / 2 + (i - side) * 2.55 : F.L / 2 + (i - (n - 1) / 2) * 2.55 + (i < side ? -aisle / 2 : aisle / 2); const s = k >> 1, y = s ? `theatreRow${Math.min(3, s)}` : 'seats'; F.put(R.high < 2.6 ? 'seats' : y, t, o, 2); }
  F.put('theatreSpot', 0.7, DEEP + 0.8, 2); F.put('theatreSpot', F.L - 0.7, DEEP + 0.8, 2); R.hang('theatreMasks', 2); R.hang('exit', 2);
}
function rehearsal(R) { // an orchestra in rows around the conductor's piano
  const F = front(R, 'piano', 1.5); if (!F) { R.line('classUpright', 1); R.line('theatreCello', 3); R.line('classGuitars', 1); R.hang('theatrePoster', 2); return; }
  for (let o = 4; o <= F.D - 2; o += 1.6) for (let t = 1.2; t <= F.L - 1; t += 1.45) F.put((Math.round(t / 1.45) + Math.round(o)) % 3 ? 'classStand' : 'theatreCello', t, o, 2);
  F.put('theatreTimpani', F.L / 3, F.D - 0.9, 2); F.put('classDrums', F.L / 3 + 2.6, F.D - 0.9, 2); R.hang('theatrePoster', 3); R.line('cabinet', 1); R.line('theatreSpot', 1);
}
function dressing(R) { R.line('theatreDressing', R.size > 25 ? 4 : 2, 0.2); R.line('theatreCostumes', R.size > 25 ? 3 : 1, 0.2); if (R.size > 16) R.line('sofa', 1); R.line('theatreTrunk', 1); R.hang('theatrePoster', 2); }
function backstage(R) { R.line('theatreFlats', 1); R.line('theatreCastle', 1); if (R.size > 60) R.line('theatreFlats', 2, 3); R.line('shelves', 1); R.line('theatreCostumes', 2, 0.3); R.line('theatreTrunk', 3, 0.8); R.line('theatreSpot', 3, 1); if (R.short > 6) { R.rows('theatreTrunk', 4.5, 4.5, 1, 2.5); R.middle(R.any('theatreFlats', 'theatreCastle')); } R.hang('exit'); }
function foyer(R) {
  const F = front(R, 'theatreTickets', 0.75); for (let t = 2.1; t <= R.long - 2 && R.long > 5; t += 4) from(R, R.U >= R.V ? 0 : 1).put('theatreCarpet', t, R.short / 2);
  if (F) for (const t of [-1.3, 1.3]) F.put('theatreRope', F.L / 2 + t, 2.5, 1);
  R.line('theatrePopcorn', 1); R.line('sofa', R.size > 80 ? 4 : 2, 1); R.line('plant', 3, 3); if (R.size > 60) { R.middle('piano'); R.line('classTrophies', 2, 2); } R.hang('theatrePoster', 3); R.hang('theatreMasks', 1); R.hang('banner', 1);
}
function studio(R) { // film and sound
  const F = front(R, 'classSlides', 0.25); if (!F) return dressing(R); F.put('theatreMixer', F.L / 2, F.D - 1); if (F.D > 5) { F.put('theatreCamera', F.L / 2 + 1.4, 2.4, 2); F.put('seats', F.L / 2, 3.8, 2); }
  R.line('theatreSpot', 2, 1); R.line('theatreCamera', 1); R.line('shelves', 1); R.hang('theatrePoster', 2);
}

// The great hall of a landmark, whose stage and tiers are part of the building: the audience is at high v
function greatStage(R) {
  const F = from(R, 0), m = F.L / 2; F.line('theatreDrape', 9); from(R, 1).line('theatreDrape', 2); from(R, 3).line('theatreDrape', 2); F.put('piano', m, F.D - 2);
  F.put('theatreTimpani', m - 2, 1.5); F.put('classDrums', m + 1.5, 1.6); F.put('theatreSpot', 1.5, F.D - 1.2, 1); F.put('theatreSpot', F.L - 1.5, F.D - 1.2, 3);
  for (const [o, n] of [[3.2, 5], [5, 4], [6.8, 3]]) for (let i = 0; i < n; i++) for (const s of [-1, 1]) F.put((i + n) % 2 ? 'classStand' : 'theatreCello', m + s * (0.9 + (o > 6 ? 1.2 : 0) + i * 1.4), o);
}
function tier(R, depth = 1.25) { for (let v = R.V - 0.6; v > 0.6; v -= depth) for (let u = 1.6; u <= R.U - 1.3; u += 2.6) if (Math.abs(u - R.U / 2) > 1.7 || R.U < 9) R.put('seats', u, v, 2); }

export function furnish(R) {
  R.lights(6); const t = R.rnd();
  if (R.high >= 12 && R.U > 15 && R.V > 3.5) return R.size > 150 ? greatStage(R) : tier(R);
  if (corridor(R) && R.high >= 6 && R.high < 12 && R.U > 20) return tier(R, 1.8);
  if (corridor(R)) {
    const [a, b] = t < 0.5 ? flanks(R) : flanks(R).reverse(); if (R.short >= 2) for (let q = 2.1; q <= a.L - 2; q += 4) a.put('theatreCarpet', q, a.D / 2);
    R.hang('theatrePoster', 4); R.hang('theatreMasks', 1); a.line('sofa', Math.max(1, Math.round(R.long / 9)), 2); if (R.short >= 2.4) b.line('theatreRope', 1, 1); a.line('plant', 3, 3); if (t < 0.3) a.line('theatreCostumes', 1); return;
  }
  if (R.size < 14 || R.short < 3) return dressing(R);
  if (R.size < 40) return t < 0.3 ? dressing(R) : t < 0.5 ? backstage(R) : t < 0.72 ? rehearsal(R) : t < 0.86 ? studio(R) : foyer(R);
  if (R.size < 80) return t < 0.4 ? auditorium(R) : t < 0.58 ? foyer(R) : t < 0.76 ? rehearsal(R) : t < 0.88 ? backstage(R) : studio(R);
  return t < 0.62 ? auditorium(R) : t < 0.76 ? foyer(R) : t < 0.88 ? rehearsal(R) : backstage(R);
}
