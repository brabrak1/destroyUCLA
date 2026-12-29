// Royce Hall. Positions and heights from the 2023 lidar (y is absolute scene height; the quad is y = 0):
// towers 8 x 7 m to 33.9 m, auditorium roof 20.7 m, wings with tiled roofs to about 14 m, arcades 5.9 m.
// Local x runs along the front (which faces south, +z). Window layout is by eye, not surveyed.
import { rectangle } from '../kit.js';
import { wall, banded, room, row, stripes } from '../kit-walls.js';
import { builderFor } from '../buildings.js';

const GROUND = -9;
const FRONT = 38.6; // face of the entrance between the towers
const cream = { frame: 0.18, frameLayer: 'castStone', reveal: 'castStone' };
const arched = (n, l, y, w, h, more = {}) => row(n, 0.6, l - 0.6, { y, w, h, arch: 'round', depth: 0.35, bars: { across: 2, up: 3 }, ...cream, ...more });
const flatW = (n, l, y, w, h) => row(n, 0.6, l - 0.6, { y, w, h, depth: 0.25, bars: { across: 2, up: 2 }, ...cream });

function block(b, x0, x1, z0, z1, top, faces) { room(b, 'brick', x0, x1, z0, z1, GROUND, top, faces); }

function tower(b, x0, x1) {
  const z0 = 33.6, z1 = 40.8, w = x1 - x0, d = z1 - z0, sides = [[[x0, z1], [x1, z1], w], [[x1, z1], [x1, z0], d], [[x1, z0], [x0, z0], w], [[x0, z0], [x0, z1], d]];
  const zones = [[GROUND, 1.0, 'stone'], [1.0, 23.6, 'brick'], [23.6, 24.2, 'stone'], [24.2, 30.6, 'brick'], [30.6, 31.5, 'stone']];
  sides.forEach(([from, to, l], i) => {
    const o = [...row(3, l / 2 - 2.7, l / 2 + 2.7, { y: 24.8, w: 1.25, h: 4.6, arch: 'round', depth: 0.9, fill: 'shadow', ...cream })]; // belfry
    o.push(...row(2, l / 2 - 1.7, l / 2 + 1.7, { y: 18.2, w: 1.0, h: 3.4, arch: 'round', depth: 0.35, ...cream }));
    if (i !== 2) o.push(...row(2, l / 2 - 1.7, l / 2 + 1.7, { y: 12.4, w: 1.0, h: 3.0, arch: 'round', depth: 0.35, ...cream }), { at: l / 2, y: 7.4, w: 1.1, h: 2.6, arch: 'round', depth: 0.35, ...cream });
    if (i === 0) o.push({ at: l / 2, y: 0.3, w: 2.2, h: 4.4, arch: 'round', depth: 0.7, fill: 'door', ...cream });
    banded(b, zones, from, to, o); stripes(b, 'castStone', from, to, [6.2, 11.4, 17.2], 0.28, o);
  });
  for (const x of [x0, x1]) for (const z of [z0, z1]) b.box('castStone', x - 0.28, x + 0.28, 1, 30.6, z - 0.28, z + 0.28, { bottom: true }); // corner strips
  b.box('castStone', x0 - 0.4, x1 + 0.4, 30.9, 31.5, z0 - 0.4, z1 + 0.4, { bottom: true });
  b.pyramid('roof', rectangle(x0 - 0.8, x1 + 0.8, z0 - 0.8, z1 + 0.8), 31.5, [(x0 + x1) / 2, 33.9, (z0 + z1) / 2]);
  b.flat('castStone', rectangle(x0 - 0.8, x1 + 0.8, z0 - 0.8, z1 + 0.8), 31.48, -1);
}

function arcade(b, x0, x1) { // the open ground-floor walks either side
  const l = x1 - x0, n = Math.round(l / 3.6), o = row(n, 0.3, l - 0.3, { y: 0.1, w: 2.5, h: 4.1, arch: 'round', depth: 0.6, fill: null, frame: 0.22, frameLayer: 'castStone', reveal: 'brick' });
  wall(b, 'brick', [x0, 39.2], [x1, 39.2], GROUND, 5.3, o);
  wall(b, 'brick', [x1, 38.6], [x0, 38.6], 0, 5.3, o.map((p) => ({ ...p, frame: 0, depth: 0.01 })));
  const left = x0 < 0 ? x0 : x1; wall(b, 'brick', x0 < 0 ? [left, 35] : [left, 39.2], x0 < 0 ? [left, 39.2] : [left, 35], GROUND, 5.3, [{ at: 2.1, y: 0.1, w: 2.4, h: 4.0, arch: 'round', depth: 0.5, fill: null, ...cream }]);
  b.box('castStone', x0 - 0.15, x1 + 0.15, 5.3, 5.9, 35, 39.5, { bottom: true, topLayer: 'paving' });
  b.flat('paving', rectangle(x0, x1, 35, 39.2), 0.12);
  for (let i = 0; i <= n * 3; i++) { const x = x0 + (l * i) / (n * 3); b.box('castStone', x - 0.09, x + 0.09, 5.9, 6.7, 39.1, 39.3); } // balustrade
  b.box('castStone', x0, x1, 6.7, 6.9, 39.0, 39.4, { bottom: true });
}

export function buildRoyce(mesh, d) {
  const b = builderFor(mesh, d);
  // auditorium, with tall arched windows above the side aisles
  block(b, -12, 19.5, -22, 34, 20.7, { front: [], back: arched(5, 31.5, 15, 1.4, 3.6), left: arched(11, 56, 14.8, 1.8, 4.2), right: arched(11, 56, 14.8, 1.8, 4.2) });
  b.flat('gravel', rectangle(-12, 19.5, -22, 34), 20.2);
  for (const [x0, x1, z0, z1] of [[-12.2, 19.7, -22.2, -21.7], [-12.2, -11.7, -21.7, 34], [19.2, 19.7, -21.7, 34]]) b.box('castStone', x0, x1, 20.4, 21.1, z0, z1, { bottom: true });
  block(b, -22, -12, -22, 24, 12.6, { front: [], right: false, left: [...arched(9, 46, 7.4, 1.5, 3.4), ...flatW(9, 46, 2.2, 1.4, 2.4)] });
  block(b, 19.5, 28, -22, 24, 12.6, { front: [], left: false, right: [...arched(9, 46, 7.4, 1.5, 3.4), ...arched(9, 46, 1.2, 1.5, 3.2)] });
  b.flat('gravel', rectangle(-22, -12, -22, 24), 12.6); b.flat('gravel', rectangle(19.5, 28, -22, 24), 12.6);
  // front wings
  for (const [x0, x1] of [[-34, -14.5], [19.5, 42]]) {
    const l = x1 - x0, n = Math.round(l / 2.9);
    block(b, x0, x1, 24, 35, 11.4, { front: [...arched(n, l, 6.6, 1.5, 3.7), ...row(Math.round(l / 3.6), 0.3, l - 0.3, { y: 0.15, w: 1.6, h: 3.2, arch: 'round', depth: 0.3, fill: 'door', ...cream })], left: [...arched(4, 11, 6.6, 1.4, 3.6), ...flatW(4, 11, 1.4, 1.2, 2.4)], right: [...arched(4, 11, 6.6, 1.4, 3.6), ...flatW(4, 11, 1.4, 1.2, 2.4)], back: arched(n, l, 6.6, 1.4, 3.4) });
    b.box('castStone', x0 - 0.2, x1 + 0.2, 11.0, 11.4, 23.8, 35.2, { bottom: true }); b.hipRoof(x0, x1, 24, 35, 11.4, 2.7, { overhang: 0.8, soffit: 'castStone' });
  }
  arcade(b, -33, -14.5); arcade(b, 19.5, 41);
  // the entrance: three portals, a gallery of windows, and a gabled roof between the towers
  const w = 15.9, x0 = -4.5, x1 = 11.4;
  const portals = row(3, 0.7, w - 0.7, { y: 0.25, w: 3.2, h: 6.2, arch: 'round', depth: 1.6, fill: 'door', frame: 0.4, frameLayer: 'castStone', reveal: 'castStone', bars: { across: 4, up: 4 } });
  const gallery = row(7, 0.8, w - 0.8, { y: 8.4, w: 1.25, h: 3.0, arch: 'round', depth: 0.5, ...cream }), great = row(3, 0.7, w - 0.7, { y: 13.0, w: 2.9, h: 5.2, arch: 'round', depth: 0.5, bars: { across: 3, up: 4 }, ...cream, frame: 0.3 });
  banded(b, [[GROUND, 0.9, 'stone'], [0.9, 7.6, 'brick'], [7.6, 8.0, 'stone'], [8.0, 12.2, 'brick'], [12.2, 12.6, 'stone'], [12.6, 19.2, 'brick'], [19.2, 20, 'stone']], [x0, FRONT], [x1, FRONT], [...portals.map((p) => ({ ...p, y: 0.95, h: 5.5 })), ...gallery, ...great]);
  for (const p of portals) b.box('stone', x0 + p.at - 1.6, x0 + p.at + 1.6, 0, 0.95, FRONT - 0.05, FRONT + 0.9);
  b.gableRoof(x0, x1, 33.5, FRONT, 20, 1.7, { overhang: 0.5, ridge: 'x' });
  b.stairs('stone', x0 - 0.5, x1 + 0.5, FRONT + 0.9, 0.95, { steps: 6, run: 0.42 });
  b.box('stone', x0 - 0.5, x1 + 0.5, 0, 0.95, FRONT, FRONT + 0.9, { skip: 'back' });
  tower(b, -14.5, -4.5); tower(b, 11.4, 19.5);
  // rear range and the north-east wing
  block(b, -34, 36, -35, -22, 11.4, { front: [...arched(4, 12, 6.6, 1.4, 3.4)].map((o) => ({ ...o, at: o.at })), back: [...arched(22, 70, 6.6, 1.5, 3.4), ...flatW(22, 70, 1.6, 1.3, 2.6), ...flatW(22, 70, -3.4, 1.3, 2.6)], left: [...arched(4, 13, 6.6, 1.4, 3.4), ...flatW(4, 13, 1.6, 1.3, 2.6)], right: false });
  b.hipRoof(-34, 36, -35, -22, 11.4, 2.6, { overhang: 0.7, soffit: 'castStone' });
  block(b, 36, 48, -51, -16, 11.4, { front: [...arched(4, 12, 6.6, 1.4, 3.4), ...flatW(4, 12, 1.6, 1.3, 2.6)], back: arched(4, 12, 6.6, 1.4, 3.4), right: [...arched(12, 35, 6.6, 1.4, 3.4), ...flatW(12, 35, 1.6, 1.3, 2.6)], left: arched(12, 35, 6.6, 1.4, 3.4) });
  b.hipRoof(36, 48, -51, -16, 11.4, 2.6, { overhang: 0.7, soffit: 'castStone' });
  // the terrace on the downhill (west) side
  block(b, -42, -22, -19, 23.5, 0.7, { left: flatW(12, 42.5, -5.4, 1.6, 3), right: false });
  b.flat('paving', rectangle(-42, -22, -19, 23.5), 0.7);
  for (const [ax, bx, az, bz] of [[-42.2, -41.8, -19, 23.5], [-41.8, -34, 23.2, 23.6]]) b.box('castStone', ax, bx, 0.7, 1.6, az, bz);
}
