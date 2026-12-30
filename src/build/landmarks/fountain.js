// Shapiro Fountain, from the lidar levels and photos in research/way-44653986.md: water rises in a small half-round bowl on the
// terrace, fills an upper pool and runs east down four drops of dark slate into a half-round pool a little above Royce Quad.
// World metres, x east, z south; heights are absolute.
import * as THREE from 'three';
import { KIND } from '../mesh.js';
import { Builder } from '../kit.js';
import { leaning } from './janss.js';

const CX = -37, CZ = 17.4, PX = -36, RIN = 4.15, ROUT = 4.85; // the axis, and the lower pool's round rim
// The 1 m cells: columns change at x .5, rows at z .9 (the same either side of the axis), layers at -0.88, 0.12 and 1.12. The low
// wall's face, the north end of the walls and the deep footing below set that grid; each wall and pier has cells to itself.
const LOW = -1.86, BED = -0.88, NORTH = 4.92, SOUTH = 28.88;
const LAWN = 0.135, POOL = 0.35, UPPER = 0.76, BOWL = 0.85, SOIL = 0.66; // the lawn hides what stays of the walls' footings, to 0.12
const COLORS = { cope: ['stone', '#BFA982'], panel: ['stone', '#AF9D7C'], course: ['brick', '#94503B'], wet: ['plain', '#2C3336'], stone: ['plain', '#343B3E'], drop: ['plain', '#5B696D'], foam: ['plain', '#8E9B9D'], pool: ['plain', '#40565F'], shell: ['stone', '#9F9A90'], earth: ['gravel', '#6B5138'], nozzle: ['plain', '#4A3528'] };
const DROPS = [[-38, UPPER], [-37.6, 0.66], [-37.2, 0.555], [-36.8, 0.45]]; // each drop's edge, and the level it falls from
const far = (x, z) => Math.hypot(x - PX, z - CZ), bowl = (x, z, k = 0) => x < -40.5 && ((x + 40.5) / (1.8 - k)) ** 2 + ((z - CZ) / (2.3 - k)) ** 2 < 1;

// The height of the top surface anywhere on the plan, or null outside it
function level(x, z, k = 0) { // k: metres in from the outside of the round walls
  const side = Math.abs(z - CZ);
  if (x > -36.5) { const r = far(x, z); return r < RIN ? POOL : r < ROUT - k ? 0.6 : null; }
  if (side < 3.5) {
    if (x < -40.5) return bowl(x, z, 0.45) ? BOWL : bowl(x, z, k) ? 1.1 : null;
    if (x < -38.5) return side > 2.5 ? 1.42 : UPPER;
    for (const [e, y] of DROPS) if (x < e) return y; return POOL;
  }
  if (side < 4.5) return x < -40.5 ? null : x < -38.5 ? 1.11 : 0.92;
  if (z < NORTH || z > SOUTH || x < -42.5 || x > -37.5) return null;
  return x < -41.5 ? 1.11 : x < -39.5 ? SOIL : 1.27;
}

export function shapiroFountain() {
  const half = []; for (let i = 0; i <= 14; i++) { const a = -Math.PI / 2 + (Math.PI * i) / 14; half.push(PX + ROUT * Math.cos(a), CZ + ROUT * Math.sin(a)); }
  const box = (x0, x1, z0, z1) => [x0, z0, x1, z0, x1, z1, x0, z1], earth = new THREE.Color('#6B5138').toArray();
  const round = arc(0).flat(), walls = [box(-42.5, -37.5, NORTH, 12.9), box(-42.5, -37.5, 21.9, SOUTH)], core = box(-40.5, -36, 12.9, 21.9), neck = box(-41, -40, CZ - 2.2, CZ + 2.2); // neck: where bowl and pool join
  const def = { id: 'osm/way/44653986', name: 'Shapiro Fountain', nameSource: 'osm', landmark: true, walkable: false, center: [CX, CZ], angle: 0, base: 0.1, groundHigh: 0.72, top: 1.42, heightSource: 'usgs-3dep', area: 0, footprint: [half, core, round, ...walls], earth: [half, core, neck, round, ...walls], parts: [], walls: [] };
  def.interior = { floors: [BED, 0.12, 1.12], floorColor: earth, wallColor: earth }; // earth fill
  def.grade = (u, v, h) => { // the survey's ground is the fountain itself: a pit under the pools, the terrace and the lawn level round them, a bank of earth between the long walls
    const x = Math.round(u + CX), z = Math.round(v + CZ), r = far(x, z), is = (a, b, c, d) => x >= a && x <= b && z >= c && z <= d;
    if (is(-39, -37, 14, 21) || is(-40, -40, 16, 19) || (x > -36.5 && r < 3.8)) return BED - 0.04;
    if (is(-42, -40, 13, 22) || is(-42, -42, 5, 29)) return 0.7;
    if (is(-41, -40, 6, 28)) return SOIL - 0.06; if (is(-39, -39, 6, 28)) return 0.4;
    if (is(-38, -36, 5, 29) || (x > -36.5 && r < 6)) return LAWN;
    return x > -36.5 && r < 8 ? LAWN + ((r - 6) / 2) * (h - LAWN) : h;
  };
  def.draw = draw; return def;
}

const arc = (k, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI / 2 + (Math.PI * i) / n; return [-40.5 + (1.8 - k) * Math.cos(a), CZ + (2.3 - k) * Math.sin(a)]; }); // the bowl's outline, k metres in

function draw(mesh, terrain) {
  for (const [name, [kind, hex]] of Object.entries(COLORS)) { const c = new THREE.Color(hex); mesh.layers[name] = { triangle: (...a) => mesh.triangle(...a.slice(0, 6), KIND[kind], c) }; }
  const b = new Builder(mesh.layers, { x: 0, y: 0, z: 0, angle: 0 }, 0), UP = [0, 1, 0];
  const flat = (layer, x0, x1, z0, z1, y) => b.quad(layer, [x0, y, z0, x0, z0], [x1, y, z0, x1, z0], [x1, y, z1, x1, z1], [x0, y, z1, x0, z1], UP);
  // Below the lawn nothing breaks, so nothing is drawn there: a broken wall leaves no outline in the ground
  const floor = (x, z) => (terrain.heightAt(x, z) + 0.05 >= 0.12 ? 0.122 : BED + 0.004);
  const soft = leaning(mesh, COLORS);
  // One cell of wall: buff panels, a band of red brick, a thick coping. The letters say which sides show, small ones where water meets them. The other sides are closed
  // a little inside the cell, while what shows runs on to its edge: solid at a hole, and no slits between the blocks
  const block = (x0, x1, z0, z1, y, show, { cap = 0.2, brick = 0.2 } = {}) => {
    const sides = [['W', 'left'], ['E', 'right'], ['N', 'back'], ['S', 'front']], on = sides.map(([k]) => show.toUpperCase().includes(k)), wet = sides.map(([k]) => show.includes(k.toLowerCase())), skip = (v) => sides.filter((_, i) => on[i] === v).map((q) => q[1]).join(' '), low = floor((x0 + x1) / 2, (z0 + z1) / 2);
    const s = (d, o) => [0, 1, 2, 3].map((i) => [x0, x1, z0, z1][i] + (i % 2 ? -1 : 1) * (wet[i] ? 0 : on[i] ? d : o));
    for (const [layer, lo, hi, d] of [['panel', low, y - cap - brick, 0.07], ['course', y - cap - brick, y - cap, 0.07], ['cope', y - cap, y, 0.02]]) {
      if (layer === 'cope' && y > 1.2 && y < 1.3) continue;
      const [a, c, e, f] = s(d, 0), top = layer === 'cope' ? '' : ' top', [A, C, G, H] = s(d, 0.012);
      b.box(layer, a, c, lo, hi, e, f, { skip: skip(false) + top, bottom: !top }); b.box(layer, A, C, lo, hi - (top ? 0 : 0.01), G, H, { skip: skip(true) + ' top' });
    }
    if (y > 1.2 && y < 1.3) { // this coping crosses into the next layer of cells: its sides lean up, so that it all goes with the wall below
      const [a, c, e, f] = s(0.02, 0), [A, C, G, H] = s(0.02, 0.012), lo = y - cap, up = 1.4; flat('cope', a, c, e, f, y); b.quad('cope', [a, lo, e], [c, lo, e], [c, lo, f], [a, lo, f], [0, -1, 0]);
      on.forEach((shows, i) => { const [p, q, g, h] = shows ? [a, c, e, f] : [A, C, G, H], x = [p, q][i], z = [g, h][i - 2]; soft('cope', i < 2 ? [[x, lo, g, g, lo], [x, lo, h, h, lo], [x, y, h, h, y], [x, y, g, g, y]] : [[p, lo, z, p, lo], [q, lo, z, q, lo], [q, y, z, q, y], [p, y, z, p, y]], [[-1, up, 0], [1, up, 0], [0, up, -1], [0, up, 1]][i]); });
    }
    if (y > 1.3) { const [A, C, G, H] = s(0.07, 0.012); flat('panel', A, C, G, H, 1.112); b.quad('panel', [A, 1.128, G], [C, 1.128, G], [C, 1.128, H], [A, 1.128, H], [0, -1, 0]); } // closed between the two layers
  };
  for (const [from, rows] of [[4.9, 8], [21.9, 7]]) for (let i = 0; i < rows; i++) { // the long walls, with a trough of soil between them, closed at both ends
    const z = from + i, end = i === 0 ? 'N' : i === rows - 1 ? 'S' : '', out = (from < 17) === (end === 'N') ? end : ''; // only the far ends stand free
    block(-42.5, -41.5, z, z + 1, 1.11, 'WE' + end); block(-39.5, -38.5, z, z + 1, 1.27, 'W' + end); block(-38.5, -37.5, z, z + 1, 1.27, 'E' + out);
    if (end) for (const x of [-41.5, -40.5]) block(x, x + 1, z, z + 1, 0.92, 'NS', { brick: 0 });
    else flat('earth', -41.55, -39.45, z, z + 1, SOIL);
  }
  for (const m of [-1, 1]) { // piers beside the bowl, and the walls that step down to the rim
    const row = (k) => (m < 0 ? [CZ - k - 1, CZ - k] : [CZ + k, CZ + k + 1]), pool = m < 0 ? 's' : 'n', out = m < 0 ? 'N' : 'S';
    block(-40.5, -39.5, ...row(2.5), 1.42, 'W' + pool); block(-39.5, -38.5, ...row(2.5), 1.42, 'E' + pool);
    block(-40.5, -39.5, ...row(3.5), 1.11, 'W'); block(-39.5, -38.5, ...row(3.5), 1.11, '');
    block(-38.5, -37.5, ...row(3.5), 0.92, pool); block(-37.5, -36.5, ...row(3.5), 0.92, 'E' + pool + out);
  }

  // The bowl in the terrace
  const wall = (layer, ring, y0, y1, inward) => { for (let i = 0; i + 1 < ring.length; i++) { const [p, q] = [ring[i], ring[i + 1]], c = [(p[0] + q[0]) / 2 - inward[0], (p[1] + q[1]) / 2 - inward[1]], s = inward[2], u = i * 0.45; b.quad(layer, [p[0], y0, p[1], u, y0], [q[0], y0, q[1], u + 0.45, y0], [q[0], y1, q[1], u + 0.45, y1], [p[0], y1, p[1], u, y1], [c[0] * s, 0, c[1] * s]); } };
  const lid = (layer, A, B, y) => { for (let i = 0; i + 1 < A.length; i++) { const at = (p) => [p[0], y, p[1], p[0], p[1]]; b.quad(layer, at(A[i]), at(A[i + 1]), at(B[i + 1]), at(B[i]), UP); } };
  const out = arc(0), rib = arc(0.05), inn = arc(0.45), mid = [-40.5, CZ, 1], back = [-40.5, CZ, -1];
  lid('cope', out, inn, 1.1); wall('cope', out, 0.92, 1.1, mid); wall('course', rib, 0.6, 0.92, mid); wall('stone', inn, 0.7, 1.1, back);
  for (let i = 0; i + 1 < inn.length; i++) b.tri('pool', [inn[i][0], BOWL, inn[i][1]], [inn[i + 1][0], BOWL, inn[i + 1][1]], [-40.5, BOWL, CZ], UP);
  for (const m of [-1, 1]) { const z = CZ + m * 1.85, e = CZ + m * 2.3; b.quad('cope', [-40.49, UPPER, z], [-40.49, UPPER, e], [-40.49, 1.1, e], [-40.49, 1.1, z], [1, 0, 0]); }

  // Upper pool and the cascade: slate steps under a sheet of water, whiter where it lands
  const fall = (x, z0, z1, y0, y1) => { b.quad('wet', [x, y0, z0, z0, y0], [x, y0, z1, z1, y0], [x, y1, z1, z1, y1], [x, y1, z0, z0, y1], [1, 0, 0]); for (let z = z0 + 0.08, i = Math.round(-x * 10); z < z1 - 0.22; i++) { const q = Math.abs(Math.sin(i * 12.9898) * 43758.5) % 1, w = 0.04 + q * 0.16; b.quad('drop', [x + 0.012, y0, z], [x + 0.012, y0, z + w], [x + 0.012, y1 - 0.004, z + w], [x + 0.012, y1 - 0.004, z], [1, 0, 0]); z += w + 0.03 + ((q * 7) % 1) * 0.12; } if (x > -40) flat('foam', x + 0.012, x + 0.06, z0, z1, y0 + 0.006); };
  fall(-40.49, CZ - 1.85, CZ + 1.85, UPPER, BOWL);
  for (let i = -3; i < 4; i++) { const z0 = CZ + i - 0.5, z1 = z0 + 1; if (Math.abs(i) < 3) for (const [x, e] of [[-40.5, -39.5], [-39.5, -38.5]]) flat('pool', x, e, z0, z1, UPPER); flat('pool', -38.5, -38.15, z0, z1, UPPER); flat('wet', -38.15, -38, z0, z1, UPPER + 0.004); }
  DROPS.forEach(([x, y], i) => { const next = DROPS[i + 1]; fall(x, CZ - 3.5, CZ + 3.5, next ? next[1] : POOL, y); if (next) for (let k = -3; k < 4; k++) flat('wet', x, next[0], CZ + k - 0.5, CZ + k + 0.5, next[1]); });

  // The lower pool, its round rim and the bare nozzle of the jet, which seldom runs
  const ring = (r, n = 30) => { const a = Math.acos(-0.5 / r); return Array.from({ length: n + 1 }, (_, i) => { const t = -a + (2 * a * i) / n; return [PX + r * Math.cos(t), CZ + r * Math.sin(t)]; }); };
  const o = ring(ROUT), p = ring(ROUT - 0.05), q = ring(RIN), hub = [PX, CZ, 1];
  lid('cope', q, o, 0.6); wall('cope', o, 0.4, 0.6, hub); lid('cope', p, o, 0.4); wall('panel', p, 0.122, 0.4, hub); wall('wet', q, 0.25, 0.42, [PX, CZ, -1]); wall('cope', q, 0.42, 0.6, [PX, CZ, -1]);
  for (const m of [0, 30]) b.quad('cope', [q[m][0], 0.122, q[m][1]], [o[m][0], 0.122, o[m][1]], [o[m][0], 0.6, o[m][1]], [q[m][0], 0.6, q[m][1]], [-1, 0, 0]);
  for (let x = -36.5; x < PX + RIN; x++) { // water, in one strip to each column of cells
    const e = Math.min(x + 1, PX + RIN - 0.001), n = 3; for (let i = 0; i < n; i++) { const s = x + ((e - x) * i) / n, t = x + ((e - x) * (i + 1)) / n, w = (v) => Math.sqrt(Math.max(0, RIN * RIN - (v - PX) ** 2)); for (let k = -4; k < 4; k++) b.quad('pool', [s, POOL, CZ + (w(s) * k) / 4], [t, POOL, CZ + (w(t) * k) / 4], [t, POOL, CZ + (w(t) * (k + 1)) / 4], [s, POOL, CZ + (w(s) * (k + 1)) / 4], UP); }
  }
  flat('pool', -36.8, -36.5, CZ - 3.5, CZ + 3.5, POOL); b.cylinder('nozzle', -35.8, CZ, 0.13, 0.2, 0.5, { sides: 10 });

  // Hidden faces round every cell, following whatever its edge crosses (rim, water, open lawn): a concrete shell over earth, so a hole
  // shows solid blocks a full cell thick. Then the earth itself, on the floor of the pit
  const blocks = (x, z) => { const k = Math.abs(z - CZ); return k > 3.5 ? x < -36.5 : k > 2.5 && x < -38.5; }; // built as closed blocks above
  for (let i = -43; i <= -31; i++) for (let j = 8; j < 17; j++) {
    const z = 5.4 + j, low = floor(i, z), G = 0.49;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const at = (k) => [i + (dx ? dx * G : k), z + (dz ? dz * G : k)], top = (k) => { const p = at(k); return blocks(...p) ? null : level(...p, 0.06); }, M = 40, K = (n) => -0.499 + (0.998 * n) / M;
      let from = -0.499, y = top(from); const put = (to) => {
        if (y !== null && to - from > 1e-4) { const A = at(from), B = at(to), Y = y - 0.012, d = Math.max(low, Y - 0.3), f = (lo, hi, layer) => hi - lo > 0.005 && b.quad(layer, [A[0], lo, A[1], A[0] + A[1], lo], [B[0], lo, B[1], B[0] + B[1], lo], [B[0], hi, B[1], B[0] + B[1], hi], [A[0], hi, A[1], A[0] + A[1], hi], [dx, 0, dz]); f(low, d, 'earth'); f(d, Y, 'shell'); }
      };
      for (let n = 1; n <= M; n++) { const next = top(K(n)); if (next === y) continue; let p = K(n - 1), q = K(n); for (let g = 0; g < 12; g++) { const h = (p + q) / 2; if (top(h) === y) p = h; else q = h; } put(p); from = q; y = next; }
      put(0.499);
    }
    if (low < 0 && terrain.heightAt(i, z) < BED + 0.01) flat('earth', i - 0.5, i + 0.5, z - 0.5, z + 0.5, BED - 0.02);
  }
  b.box('shell', -38.4, -37.6, LOW, LOW + 0.9, CZ - 0.4, CZ + 0.4); // the deep footing
}
