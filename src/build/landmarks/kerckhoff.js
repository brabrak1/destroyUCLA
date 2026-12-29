// Kerckhoff Hall: collegiate gothic. The massing (every wall and level) is the measured one;
// this adds real pointed windows, buttresses, battlements and the tower's pinnacles.
import * as THREE from 'three';
import { KIND } from '../mesh.js';
import { wall, row, banded } from '../kit-walls.js';
import { Builder, circle, rectangle } from '../kit.js';
import { wallPieces, drawRoofs, builderFor } from '../buildings.js';

export function buildKerckhoff(mesh, d) {
  mesh.layers.brick.color = new THREE.Color('#A8644F');
  const b = new Builder(mesh.layers, { x: 0, y: 0, z: 0, angle: 0 }, 0); // walls are given in scene metres
  const tallest = d.parts.reduce((m, p) => Math.max(m, p.top), -99);
  for (const w of wallPieces(d)) {
    if (d.parts[w.part].top === tallest) continue; // the tower is drawn below
    // left to right as seen from outside
    const right = (w.x1 - w.x0) * -w.n[2] + (w.z1 - w.z0) * w.n[0] < 0, A = right ? [w.x0, w.z0] : [w.x1, w.z1], B = right ? [w.x1, w.z1] : [w.x0, w.z0];
    const y0 = w.outside ? w.low - 0.8 : w.low - 0.05, h = w.top - w.low, o = [];
    if (w.l > 3.4 && h > 3.6) {
      const n = Math.max(1, Math.floor(w.l / 3.3)), floors = Math.max(1, Math.round(h / 4.3)), sh = h / floors;
      for (let f = 0; f < floors; f++) { const topFloor = f === floors - 1; o.push(...row(n, 0.35, w.l - 0.35, { y: w.low + f * sh + 1.1, w: topFloor ? 1.7 : 1.5, h: Math.min(sh - 1.5, topFloor ? 3.0 : 2.4), arch: topFloor ? 'pointed' : undefined, depth: 0.35, frame: 0.16, frameLayer: 'limestone', reveal: 'limestone', bars: { across: 3, up: 3 }, barLayer: 'limestone' })); }
      if (w.l > 6) for (let i = 0; i <= n; i++) { // buttresses between the bays
        const s = Math.min(w.l - 0.3, Math.max(0.3, 0.35 + ((w.l - 0.7) * i) / n)), x = A[0] + ((B[0] - A[0]) * s) / w.l + w.n[0] * 0.25, z = A[1] + ((B[1] - A[1]) * s) / w.l + w.n[2] * 0.25;
        b.box('brick', x - 0.3, x + 0.3, y0, w.top - 1.6, z - 0.3, z + 0.3, { topLayer: 'limestone' }); b.box('limestone', x - 0.2, x + 0.2, w.top - 1.6, w.top + 0.9, z - 0.2, z + 0.2);
      }
    }
    wall(b, 'brick', A, B, y0, w.top, o);
    // battlements
    if (w.l > 1.2) {
      const at = (s, t, y) => [A[0] + ((B[0] - A[0]) * s) / w.l + w.n[0] * t, y, A[1] + ((B[1] - A[1]) * s) / w.l + w.n[2] * t], n = Math.max(1, Math.round(w.l / 1.7));
      for (let i = 0; i < n; i++) for (const [s0, s1, top] of [[(i * w.l) / n, ((i + 0.55) * w.l) / n, 1.25], [((i + 0.55) * w.l) / n, ((i + 1) * w.l) / n, 0.6]]) {
        const c = mesh.layers.brick.color, L = new THREE.Color('#E6DBC6'), k = KIND.brick, y1 = w.top + top;
        mesh.quad(at(s0, 0.05, w.top - 0.3), at(s1, 0.05, w.top - 0.3), at(s1, 0.05, y1), at(s0, 0.05, y1), w.n, k, c); mesh.quad(at(s0, -0.35, w.top), at(s1, -0.35, w.top), at(s1, -0.35, y1), at(s0, -0.35, y1), w.n.map((v) => -v), k, c);
        mesh.quad(at(s0, 0.1, y1), at(s1, 0.1, y1), at(s1, -0.4, y1), at(s0, -0.4, y1), [0, 1, 0], KIND.stone, L);
      }
    }
  }
  drawRoofs(mesh, d, (p) => p.top === tallest);
  // The tower: measured plan and height, with its bay jogs straightened. Tall traceried windows, corner turrets and pinnacles.
  const r = d.parts.find((p) => p.top === tallest).rings[0], us = r.filter((_, i) => i % 2 === 0), vs = r.filter((_, i) => i % 2);
  const x0 = Math.min(...us) + 0.4, x1 = Math.max(...us) - 0.4, z0 = Math.min(...vs) + 0.4, z1 = Math.max(...vs) - 0.4, t = builderFor(mesh, d), low = d.base - 0.8, trim = { frame: 0.22, frameLayer: 'limestone', reveal: 'limestone', barLayer: 'limestone' };
  const zones = [[low, d.base + 1.2, 'stone'], [d.base + 1.2, 4.6, 'brick'], [4.6, 5.2, 'stone'], [5.2, tallest - 0.8, 'brick'], [tallest - 0.8, tallest, 'stone']];
  for (const [from, to] of [[[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]], [[x1, z0], [x0, z0]], [[x0, z0], [x0, z1]]]) {
    const l = Math.hypot(to[0] - from[0], to[1] - from[1]), m = [1.6, l - 1.6];
    banded(t, zones, from, to, [
      ...row(3, ...m, { y: 6.2, w: 2.0, h: 6.4, arch: 'pointed', depth: 0.5, bars: { across: 3, up: 5 }, ...trim }),
      ...row(3, ...m, { y: 0.4, w: 1.7, h: 3.2, arch: 'pointed', depth: 0.4, bars: { across: 3, up: 3 }, ...trim }),
      ...row(3, ...m, { y: -4.6, w: 1.7, h: 3.2, depth: 0.4, bars: { across: 3, up: 3 }, ...trim }),
    ]);
    const n = Math.round(l / 1.8), at = (q) => [from[0] + ((to[0] - from[0]) * q) / l, from[1] + ((to[1] - from[1]) * q) / l]; // battlements
    for (let i = 0; i < n; i++) { const [ax, az] = at((i * l) / n), [bx, bz] = at(((i + 0.55) * l) / n), [cx, cz] = at(((i + 1) * l) / n); t.box('brick', Math.min(ax, bx) - 0.2, Math.max(ax, bx) + 0.2, tallest, tallest + 1.5, Math.min(az, bz) - 0.2, Math.max(az, bz) + 0.2, { topLayer: 'limestone' }); t.box('brick', Math.min(bx, cx) - 0.2, Math.max(bx, cx) + 0.2, tallest, tallest + 0.7, Math.min(bz, cz) - 0.2, Math.max(bz, cz) + 0.2, { topLayer: 'limestone' }); }
  }
  t.flat('gravel', rectangle(x0, x1, z0, z1), tallest);
  for (const u of [x0, x1]) for (const v of [z0, z1]) {
    const o = circle(u, v, 1.15, 8, Math.PI / 8); t.prism('brick', o, low, tallest + 1.8); t.prism('limestone', circle(u, v, 1.3, 8, Math.PI / 8), 4.6, 5.2);
    t.prism('limestone', circle(u, v, 1.3, 8, Math.PI / 8), tallest + 1.8, tallest + 2.3); t.pyramid('limestone', circle(u, v, 0.95, 8, Math.PI / 8), tallest + 2.3, [u, tallest + 5.4, v]);
  }
}
