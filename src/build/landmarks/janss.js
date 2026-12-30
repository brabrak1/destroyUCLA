// Janss Steps, from the 2023 lidar and photos (research/place-janss-steps.md): 87 brick steps in three flights (33, 27, 27)
// between low cast-stone walls, a long sloping landing, a small one with benches, and the balustrade round the terrace on top.
// Drawn in world metres: x east (uphill), z south.
import * as THREE from 'three';
import { KIND } from '../mesh.js';
import { Builder, circle } from '../kit.js';

const CX = -96, CZ = 17.8, HALF = 3, N = CZ - HALF, S = CZ + HALF; // middle of the site; the inner faces of the side walls
// The 1 m cells: columns centred on whole metres of x (where the ground is measured), rows changing at z .8, levels at y .02.
// So each side wall and pier has a row to itself, which takes the clear width from the measured 5.6 m to 6 m.
// The foot piers' caps (x -126.48) and the ends of the donors' wall (z 1.82) set that grid.
const LOW = -14.96, LEVEL = 0.02;
// Each flight starts just before a new column of cells: a riser cuts its cell short, and a landing ending in that cell could not be walked on.
const FLIGHTS = [{ x0: -126.2, x1: -112.2, y0: -12.82, y1: -8.17, n: 33 }, { x0: -92.65, x1: -81.55, y0: -6.74, y1: -3, n: 27 }, { x0: -76.65, x1: -65.75, y0: -3, y1: 0.86, n: 27 }];
const END = -64.55; // the paving runs this far onto the terrace
const line = (y) => Math.floor(y - LEVEL) + LEVEL; // bottom of the layer of cells a height is in
const COLORS = { step: ['brick', '#9C6452'], paver: ['brick', '#9A6A5D'], panel: ['stone', '#B8AD9A'], corner: ['stone', '#A87968'], wall: ['stone', '#C6AE8E'], cap: ['stone', '#D0BC9A'], iron: ['plain', '#2B2A2C'], globe: ['plain', '#EFE3C4'], core: ['brick', '#8C5B4B'], earth: ['gravel', '#6B5138'] };

const lerp = (a, b, t) => a + (b - a) * t;
const flight = (x) => FLIGHTS.find((f) => x >= f.x0 && x < f.x1);
// Height of the walking surface. smooth: along the edges of the steps, as the side walls run
function surface(x, smooth = false) {
  const f = flight(x);
  if (f) { const s = ((x - f.x0) / (f.x1 - f.x0)) * f.n, rise = (f.y1 - f.y0) / f.n; return smooth ? Math.min(f.y1, f.y0 + (s + 1) * rise) : f.y0 + (Math.floor(s + 1e-6) + 1) * rise; }
  const [a, m, c] = FLIGHTS;
  if (x < a.x0) return a.y0; if (x < m.x0) return lerp(a.y1, m.y0, (x - a.x1) / (m.x0 - a.x1));
  return x < c.x0 ? m.y1 : c.y1;
}

// A four-sided face lit, and given to a cell, by the direction n instead of its own: a cell owns what lies 0.2 m behind it along n. n: one for all, or one for each corner
export const leaning = (mesh, colors) => (layer, q, n) => {
  const [kind, hex] = colors[layer], k = new THREE.Color(hex), N = (Array.isArray(n[0]) ? n : [n, n, n, n]).map((a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }), [a, c, d] = q, u = [0, 1, 2].map((i) => c[i] - a[i]), v = [0, 1, 2].map((i) => d[i] - a[i]);
  const flip = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]].reduce((o, w, i) => o + w * (N[0][i] + N[1][i] + N[2][i]), 0) < 0;
  for (const g of flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) { const p = q[g]; mesh.position.push(p[0], p[1], p[2]); mesh.normal.push(...N[g]); mesh.color.push(k.r, k.g, k.b); mesh.face.push(p[3] ?? 0, p[4] ?? 0, 0, 0); mesh.kind.push(KIND[kind]); }
};

export function janssSteps() {
  const rect = [-126.5, 13.8, END, 13.8, END, 21.8, -126.5, 21.8], levels = Array.from({ length: 18 }, (_, i) => -14 + i + LEVEL);
  const def = { id: 'place/janss-steps', name: 'Janss Steps', nameSource: 'osm', landmark: true, walkable: true, center: [CX, CZ], angle: 0, base: FLIGHTS[0].y0, groundHigh: 0.86, top: 2.1, heightSource: 'usgs-3dep', area: 0, footprint: [rect], earth: [[-126.4, N - 0.6, END, N - 0.6, END, S + 0.6, -126.4, S + 0.6]], parts: [], walls: [] };
  const earth = new THREE.Color('#6B5138').toArray(); def.interior = { floors: levels, floorColor: earth, wallColor: earth }; // solid earth under the brick
  def.grade = grade; def.draw = draw; return def;
}

// The survey smoothed the old stair outlines into 8.5 m wide ramps. Lawn beside the walls again (its height every 4 m from x -128,
// just clear of the ramps), and under the brick a bed of terraces, each level with the top of a layer of cells: a blast opens onto earth blocks.
const LAWN = {
  n: [-12.82, -12.15, -11, -9.7, -8.66, -7.98, -7.49, -7.13, -6.85, -6.29, -5.18, -3.98, -3.05, -2.6, -1.55, -0.08, 0.8],
  s: [-12.82, -12.06, -10.74, -9.46, -8.26, -7.85, -7.53, -7.23, -6.88, -6.41, -5.4, -4.24, -3.32, -2.91, -1.34, -0.14, 0.8],
};
const lawn = (side, x) => { if (x < -125.5) return -12.8; const q = Math.max(0, Math.min(15.999, (x + 128) / 4)), i = q | 0; return lerp(LAWN[side][i], LAWN[side][i + 1], q - i); };
const bedAt = (x) => line(surface(x - 0.5) - 0.6) - 0.04;
function grade(u, v, h) {
  const x = Math.round(u + CX), z = Math.round(v + CZ); if (x < -129 || x > -65 || z < 13 || z > 22) return h;
  if (x < -126) return -12.81;
  if (x === -65) return 0.8;
  const L = lawn(z < 15 ? 'n' : 's', x); if (z === 13 || z === 22) return L;
  if (x === -126) return z === 14 || z === 21 ? -12.8 : -12.9;
  const tread = surface(x - 0.5), bed = bedAt(x); // the lowest tread in this column of cells
  if (z !== 14 && z !== 21) return bed;
  // Under the side walls: a layer of cells may not end just above the lawn, or a strip of wall could never break
  const far = 0.3 * (z === 14 ? bed : L), top = Math.min(L, tread - (z === 14 ? 0 : 0.2)); let mid = Math.min(far + 0.7 * top, line(tread - 0.2) + 0.93);
  if (mid + 0.05 - line(mid + 0.05) < 0.2) mid = line(mid + 0.05) - 0.06; return (mid - far) / 0.7;
}

function draw(mesh, terrain) {
  for (const [name, [kind, hex]] of Object.entries(COLORS)) { const c = new THREE.Color(hex); mesh.layers[name] = { triangle: (...a) => mesh.triangle(...a.slice(0, 6), KIND[kind], c) }; }
  const b = new Builder(mesh.layers, { x: 0, y: 0, z: 0, angle: 0 }, 0), UP = [0, 1, 0];
  // Bricks on edge, one brick long: w0, w1 span the length of a single brick in the pattern, so no cross joint shows. K: bricks 0.11 m wide
  const K = 0.73, w0 = 0.016, w1 = 0.104, across = (layer, xa, ya, xb, yb, z0, z1, n, o = 0) => b.quad(layer, [xa, ya, z0, w0, z0 * K + o], [xa, ya, z1, w0, z1 * K + o], [xb, yb, z1, w1, z1 * K + o], [xb, yb, z0, w1, z0 * K + o], n);

  // --- steps, brick on edge ---
  const z0 = N + 0.005, z1 = S - 0.005;
  FLIGHTS.forEach((f, k) => {
    const run = (f.x1 - f.x0) / f.n, rise = (f.y1 - f.y0) / f.n;
    for (let i = 0; i < f.n; i++) {
      const x = f.x0 + i * run, y = f.y0 + (i + 1) * rise, o = 50 + ((i * 7 + k * 3) % 11) * 0.48 + i * 0.035;
      across('step', x, y, x + run, y, z0, z1, UP, o); across('step', x, y - rise - 0.03, x, y, z0, z1, [-1, 0, 0], o);
    }
  });
  b.quad('core', [FLIGHTS[0].x0, LOW, z0], [FLIGHTS[0].x0, LOW, z1], [FLIGHTS[0].x0, -12.8, z1], [FLIGHTS[0].x0, -12.8, z0], [-1, 0, 0]);

  // --- landings: five concrete panels across in a grid of brick bands, with a small tile where bands cross ---
  const BAND = 0.22, wide = (2 * HALF - 6 * BAND) / 5;
  const paving = (xa, xb, rows) => {
    const y = (x) => surface(Math.min(x, xb - 1e-4)), long = (xb - xa - (rows + 1) * BAND) / rows;
    const flat = (layer, a, e, p, q, lift = 0) => b.quad(layer, [a, y(a) + lift, p, a, p], [e, y(e) + lift, p, e, p], [e, y(e) + lift, q, e, q], [a, y(a) + lift, q, a, q], UP);
    for (let r = 0; r <= rows; r++) {
      const a = xa + r * (long + BAND), e = a + BAND, g = e + long;
      for (let c = 0; c <= 5; c++) {
        const p = c ? N + c * (wide + BAND) : z0, q = c < 5 ? N + c * (wide + BAND) + BAND : z1, t = q + wide;
        if (c && c < 5) { flat('corner', a, e, p, q); flat('iron', a + 0.08, e - 0.08, p + 0.08, q - 0.08, 0.006); } else across('paver', a, y(a), e, y(e), p, q, UP, 9);
        if (c < 5) across('paver', a, y(a), e, y(e), q, t, UP, 9 + r * 0.37);
        if (r < rows) { b.quad('paver', [e, y(e), p, w0, e * K + 200 + c], [g, y(g), p, w0, g * K + 200 + c], [g, y(g), q, w1, g * K + 200 + c], [e, y(e), q, w1, e * K + 200 + c], UP); if (c < 5) flat('panel', e, g, q, t); }
      }
    }
  };
  paving(FLIGHTS[0].x1, FLIGHTS[1].x0, 22); paving(FLIGHTS[1].x1, FLIGHTS[2].x0, 5); paving(FLIGHTS[2].x1, END, 1);
  b.quad('core', [END, LOW, z0], [END, LOW, z1], [END, 0.86, z1], [END, 0.86, z0], [1, 0, 0]);

  // The blocks drawn beside a hole shrink by the depth between faces that look the same way. One small hidden face deep inside a
  // wall shrinks its topmost block to almost nothing: where the slope crosses into the next layer that would stick out of the coping.
  const shy = (x, y, z, n) => { const l = line(y - 0.02); if (y - l > 0.05) b.quad('core', [x - 0.1, l + 0.01, z], [x - 0.05, l + 0.01, z], [x - 0.05, y - 0.03, z], [x - 0.1, y - 0.03, z], [0, 0, n]); };
  // Hidden faces round every block of brick, just inside its cell, so what is left beside a hole is solid; and the earth bed below
  const first = -125, last = -65;
  for (let c = first - 1; c <= last; c++) {
    let xa = Math.max(c - 0.497, FLIGHTS[0].x0 + 0.03); const near = flight(xa), run = near && (near.x1 - near.x0) / near.n, past = near && (xa - near.x0) % run; if (near && past < 0.03) xa += 0.03 - past; // not in the same plane as a riser
    let xb = Math.min(c + 0.497, END - 0.01); const g = flight(xb), left = g && (xb - g.x0) % run; if (g && run && run - left < 0.03) xb -= 0.03; else if (g && run && left < 0.02) xb -= left + 0.03;
    const low = line(surface(xa) - 0.2) + 0.01, f = flight(c) ?? flight(xa) ?? flight(xb), cuts = [xa];
    if (f) for (let i = 0; i <= f.n; i++) { const x = f.x0 + (i * (f.x1 - f.x0)) / f.n; if (x > xa + 1e-3 && x < xb - 1e-3) cuts.push(x); } cuts.push(xb);
    for (const [x, n] of [[xa, -1], [xb, 1]]) { const y = surface(x) - 0.01; b.quad('core', [x, low, z0, z0, low], [x, low, z1, z1, low], [x, y, z1, z1, y], [x, y, z0, z0, y], [n, 0, 0]); }
    for (let i = 0; i + 1 < cuts.length; i++) {
      const p = cuts[i], q = cuts[i + 1], yp = surface(p + 1e-4) - 0.01, yq = surface(q - 1e-4) - 0.01;
      for (let r = 0; r < 6; r++) for (const [z, n] of [[N + r + 0.003, -1], [N + r + 0.997, 1]]) b.quad('core', [p, low, z, p, low], [q, low, z, q, low], [q, yq, z, q, yq], [p, yp, z, p, yp], [0, 0, n]);
    }
    if (c >= first && c < last) { const y = bedAt(c) + 0.015; b.quad('earth', [c - 0.5, y, N + 0.3], [c + 0.5, y, N + 0.3], [c + 0.5, y, S - 0.3], [c - 0.5, y, S - 0.3], UP); }
  }

  // Walls start on the topmost layer of cells that never breaks: drawn any deeper, a wedge of wall would stay in the lawn. z: middle of the row
  const foot = (x, z) => line(terrain.heightAt(x, z) + 0.05) + 0.002;
  // --- side walls: smooth, following the slope, a closed block to each column of cells, and piers where the slope changes ---
  const block = (layer, xa, ya, xb, yb, p, q, la, lb) => {
    const c = (x, y, z, u = x, v = y) => [x, y, z, u, v];
    b.quad(layer, c(xa, ya, p, xa, p), c(xb, yb, p, xb, p), c(xb, yb, q, xb, q), c(xa, ya, q, xa, q), UP);
    for (const [z, n] of [[p, -1], [q, 1]]) b.quad(layer, c(xa, la, z), c(xb, lb, z), c(xb, yb, z), c(xa, ya, z), [0, 0, n]);
    // the hidden ends, just inside the cell; what shows runs on, so there is no slit of daylight
    const e = 0.004, k = (yb - ya) / (xb - xa) * e; for (const [x, l, y, n] of [[xa + e, la, ya + k, -1], [xb - e, lb, yb - k, 1]]) b.quad(layer, c(x, l, p, p, l), c(x, l, q, q, l), c(x, y, q, q, y), c(x, y, p, p, y), [n, 0, 0]);
    if (layer === 'cap') b.quad(layer, c(xa, la, p), c(xb, lb, p), c(xb, lb, q), c(xa, la, q), [0, -1, 0]);
  };
  // Closed at every line between two layers of cells too, or a wall that loses its top would be an open tray. ya, yb: where its top stands at each end
  const lids = (xa, ya, xb, yb, p, q, low) => { for (let l = line(low + 0.1) + 1; l < Math.max(ya, yb) - 0.03; l++) { const y = l - 0.008, at = (h) => xa + ((h - ya) / (yb - ya)) * (xb - xa), a = ya < y ? at(y) : xa, e = yb < y ? at(y) : xb; if (e - a > 0.02) b.flat('wall', [[a, p], [e, p], [e, q], [a, q]], y); } };
  const PIERS = new Map([[-126, -11.98], [-112, -7.4], [-93, -6.02], [-81, -2.32], [-77, -2.32], [-65, 2.1]]); // column -> top; each has a flat cap
  for (const m of [-1, 1]) {
    const z = (d) => CZ + m * (HALF + d), zz = (d, e) => [Math.min(z(d), z(e)), Math.max(z(d), z(e))]; // d: metres out from the inner face of the wall
    for (let c = first - 1; c <= last; c++) {
      const low = foot(c, z(0.5)), top = PIERS.get(c); if (top !== undefined) { b.box('wall', c - 0.44, c + 0.44, low, top - 0.13, ...zz(0, 0.92)); b.box('cap', c - 0.48, c + 0.48, top - 0.13, top, ...zz(0, 0.96), { bottom: true }); lids(c - 0.435, top - 0.13, c + 0.435, top - 0.13, ...zz(0.005, 0.915), low); continue; }
      const xa = c - 0.5, xb = c + 0.5, up = flight(c) ? 0.3 : 0.41, ya = surface(xa, true) + up, yb = surface(xb, true) + up;
      block('wall', xa, ya - 0.12, xb, yb - 0.12, ...zz(0, 0.6), low, low); block('cap', xa, ya, xb, yb, ...zz(0, 0.65), ya - 0.12, yb - 0.12); shy(xb, yb, z(0.54), -m); lids(xa + 0.005, ya - 0.12, xb - 0.005, yb - 0.12, ...zz(0.005, 0.595), low);
    }

    // small landing: a backless bench on two scroll feet, and iron bins in the corners
    const [p, q] = zz(-0.15, -0.6); b.box('cap', -80.3, -77.9, -2.64, -2.52, p, q, { bottom: true });
    for (const x of [-79.95, -78.2]) { b.box('wall', x - 0.14, x + 0.14, -2.97, -2.93, p + 0.02, q - 0.02); b.box('wall', x - 0.09, x + 0.09, -2.93, -2.74, p + 0.1, q - 0.1); b.box('wall', x - 0.13, x + 0.13, -2.74, -2.64, p + 0.03, q - 0.03, { bottom: true }); }
    for (const x of [-81, -77]) { const c = z(-0.5); b.cylinder('iron', x, c, 0.23, -2.97, -2.25, { sides: 12, r1: 0.25 }); b.cylinder('iron', x, c, 0.25, -2.25, -2.12, { sides: 12, r1: 0.29 }); b.flat('shadow', circle(x, c, 0.21, 12), -2.112); }

    // lamps on the lawn: stone foot, fluted iron post, one acorn globe
    for (const x of [-124, -112, -90, -79]) {
      const c = z(2.5), y = lawn(m < 0 ? 'n' : 's', x); b.box('cap', x - 0.27, x + 0.27, y - 0.6, y + 0.3, c - 0.27, c + 0.27);
      for (const [r, a, e, r1] of [[0.2, 0.3, 0.42, 0.2], [0.16, 0.42, 0.95, 0.09], [0.075, 0.95, 3.45, 0.055], [0.06, 3.45, 3.6, 0.13]]) b.cylinder('iron', x, c, r, y + a, y + e, { sides: 8, r1 });
      b.cylinder('globe', x, c, 0.13, y + 3.6, y + 3.85, { sides: 10, r1: 0.21, cap: false }); b.cylinder('globe', x, c, 0.21, y + 3.85, y + 4.05, { sides: 10, r1: 0.17, cap: false }); b.cylinder('iron', x, c, 0.18, y + 4.05, y + 4.2, { sides: 10, r1: 0.04 }); b.cylinder('iron', x, c, 0.035, y + 4.2, y + 4.36, { sides: 6, r1: 0.015 });
    }

    // foot: a low wall, a pier with a bronze plaque, then the donors' wall; a closed block to each row of cells
    for (let r = 1; r < 13; r++) {
      const [half, over, top] = r === 5 ? [0.4, 0.05, -11.9] : r < 5 ? [0.25, 0.05, -12.3] : [0.28, 0.05, -12.02], d = r === 1 ? 0.97 : r + 0.003, e = r === 12 ? r + 0.98 : r + 0.997;
      b.box('wall', -126 - half, -126 + half, foot(-126, z(r + 0.5)), top - 0.1, ...zz(d, e)); b.box('cap', -126 - half - over, -126 + half + over, top - 0.1, top, ...zz(d, e), { bottom: true });
    }
    b.box('bronze', -126.42, -126.38, -12.45, -12.12, ...zz(5.25, 5.75));

    // top: the balustrade curving away round the terrace
    // Every post stands in the middle of a cell, so a break ends at a whole post and never slices one
    const posts = [[-65, 3.5], [-65, 5.5], [-64, 7.5], [-62, 9.5], [-60, 10.5], [-58, 11.5], [-55, 12.5]].map(([x, d]) => [x, CZ + m * d]), bays = posts.length - 1; // x, metres out from the axis
    // Everything along a bar goes with the cell its middle line is in: tops are lit like a rounded coping, which also turns them to that
    // cell. Where the line passes into the next cell a hidden end closes the bar: along the cell's edge on the side where that cuts the bar
    // short, square on the other side. What is left beside a hole is then always a solid block
    const soft = leaning(mesh, COLORS);
    const crossings = (P, d, l) => { const out = []; for (const [a, o] of [[0, 0.5], [1, 0.8]]) if (Math.abs(d[a]) > 1e-6) for (let k = Math.ceil(Math.min(P[a], P[a] + d[a] * l) - o); k + o < Math.max(P[a], P[a] + d[a] * l); k++) out.push([(k + o - P[a]) / d[a], a]); return out.filter(([t]) => t > 0.02 && t < l - 0.02).sort((a, b) => a[0] - b[0]).flatMap((c, i, all) => (all[i - 1]?.[0] > c[0] - 1e-3 ? [] : [all[i + 1]?.[0] < c[0] + 1e-3 ? [c[0]] : c])); }; // [where, across which edge]; through a corner: just where
    const cells = new Map(); // how far the bars reach in each column of cells, as [x0, x1, z0, z1] of their middle lines
    const reach = (p, q) => { const i = Math.floor((p[0] + q[0]) / 2 - 0.5), k = Math.floor((p[1] + q[1]) / 2 - 0.8), id = `${i} ${k}`, o = cells.get(id) ?? [9e9, -9e9, 9e9, -9e9, i + 0.5, k + 0.8]; for (const [x, z] of [p, q]) { o[0] = Math.min(o[0], x); o[1] = Math.max(o[1], x); o[2] = Math.min(o[2], z); o[3] = Math.max(o[3], z); } cells.set(id, o); };
    const bar = (layer, P, Q, w, y0, y1) => {
      const l = Math.hypot(Q[0] - P[0], Q[1] - P[1]), d = [(Q[0] - P[0]) / l, (Q[1] - P[1]) / l], c = (t, side, y) => [P[0] + d[0] * t - d[1] * side, y, P[1] + d[1] * t + d[0] * side, t, y + side], cross = crossings(P, d, l), T = [[0], ...cross, [l]];
      for (const m of [-1, 1]) {
        const out = [-d[1] * m, d[0] * m]; b.quad(layer, c(0, m * w, y0), c(l, m * w, y0), c(l, m * w, y1), c(0, m * w, y1), [out[0], 0, out[1]]);
        const lid = (y, up) => { const lean = [out[0] * 0.97, up * 0.24, out[1] * 0.97], flat = [0, up, 0]; soft(layer, [c(0, m * w, y), c(l, m * w, y), c(l, 0, y), c(0, 0, y)], [lean, lean, flat, flat]); }; lid(y1, 1); lid(y0, -1);
        if (y0 < 1 && y1 > 1.1) lid(1.012, 1); // closed between the two layers of cells as well
        for (let i = 0; i + 1 < T.length; i++) for (const e of [-1, 1]) { // e: which end of this piece
          const room = T[i + 1][0] - T[i][0], [q, a] = T[i + (e > 0)], t = q - (a === undefined ? 0 : 0.004 * e), k = Math.min(1, room * 2.5), up = Math.sqrt(1 - k * k), slope = a === undefined ? 0 : -[-d[1], d[0]][a] / d[a]; if (room < 0.02) continue;
          if (slope * m * e < 0) { const far = e < 0 ? l : 0, s = Math.min(w, Math.abs((far - t) / slope)), u = t + slope * m * s, n = [0, 0, 0]; n[a * 2] = Math.sign(d[a]) * e; b.quad(layer, c(t, 0, y0), c(u, m * s, y0), c(u, m * s, y1), c(t, 0, y1), n); }
          else { const A = [d[0] * e * k, up, d[1] * e * k], B = [d[0] * e * k * 0.4 + out[0] * 0.9, up, d[1] * e * k * 0.4 + out[1] * 0.9]; soft(layer, [c(t, m * w, y0), c(t, 0, y0), c(t, 0, y1), c(t, m * w, y1)], [B, A, A, B]); }
        }
      }
      for (let i = 0; i + 1 < T.length; i++) { const p = c(T[i][0], 0, 0), q = c(T[i + 1][0], 0, 0); reach([p[0], p[2]], [q[0], q[2]]); }
    };
    for (let i = 0; i < bays; i++) {
      const P = posts[i], Q = posts[i + 1], l = Math.hypot(Q[0] - P[0], Q[1] - P[1]), d = [(Q[0] - P[0]) / l, (Q[1] - P[1]) / l], along = (t) => [P[0] + d[0] * t, P[1] + d[1] * t];
      const low = Math.min(...[0, 0.25, 0.5, 0.75, 1].map((t) => terrain.heightAt(...along(t * l)))) > 0.3 ? 0.03 : -1; // as deep as the cells that break
      bar('wall', P, Q, 0.198, low, 1); bar('wall', P, Q, 0.198, 1, 1.18); bar('cap', P, Q, 0.198, 1.8, 1.96);
      const o = along(l - 0.26), e = along(l + 0.26); bar('wall', o, e, 0.25, low, 1.9); bar('cap', along(l - 0.29), along(l + 0.29), 0.27, 1.9, 2.01);
      // balusters stand evenly between the cell edges and clear of them, so each goes or stays whole
      const stops = crossings(P, d, l).map(([t, a]) => [t, a === undefined ? 0.2 : Math.min(0.2, 0.14 / Math.abs(d[a]))]), from = [0.38, ...stops.map(([t, w]) => t + w)], to = [...stops.map(([t, w]) => t - w), l - 0.38];
      const baluster = ([x, z]) => { for (const [r, y0, y1, r1, up] of [[0.07, 1.17, 1.3, 0.11, -0.4], [0.11, 1.3, 1.46, 0.07, 0.4], [0.07, 1.46, 1.8, 0.06, 0.4]]) for (let k = 0; k < 6; k++) { const A = (k * Math.PI) / 3, B = A + Math.PI / 3, q = (r, a, y) => [x + r * Math.cos(a), y, z + r * Math.sin(a), 0, y], n = (a) => [Math.cos(a), up, Math.sin(a)]; soft('cap', [q(r, A, y0), q(r, B, y0), q(r1, B, y1), q(r1, A, y1)], [n(A), n(B), n(B), n(A)]); } };
      from.forEach((a, j) => { const len = to[j] - a, n = len < -0.02 ? 0 : len < 0.12 ? 1 : Math.round(len / 0.27) + 1; for (let k = 0; k < n; k++) baluster(along(n === 1 ? a + len / 2 : a + (len * k) / (n - 1))); });
    }
    // Specks too small to see tell each cell how much it holds. It is solid to a shot right up to the rail, balusters and gaps alike; and the
    // plain block drawn beside a hole shrinks to a hand's width at the cell's foot, out of sight in the kerb the balusters stand on
    const speck = (x, y, z, n) => { const g = 0.0004, u = Math.abs(n[1]) > 0.6 ? [g, 0, 0] : [0, g, 0], v = Math.abs(n[0]) > 0.6 ? [0, 0, g] : Math.abs(n[1]) > 0.6 ? [0, 0, g] : [g, 0, 0], q = (a, e) => [x + u[0] * a + v[0] * e, y + u[1] * a + v[1] * e, z + u[2] * a + v[2] * e]; soft('wall', [q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)], n); };
    for (let [x0, x1, z0, z1, X, Z] of cells.values()) {
      const mid = (a, e, lo) => [Math.min(Math.max(a, lo + 0.01), lo + 0.79), Math.max(Math.min(e, lo + 0.99), lo + 0.21)]; [x0, x1] = mid(x0, x1, X); [z0, z1] = mid(z0, z1, Z);
      const x = (x0 + x1) / 2, z = (z0 + z1) / 2, dx = x - X - 0.5, dz = z - Z - 0.5, l = Math.hypot(dx, dz) || 1;
      for (const [y, top, foot] of [[0.6, 0.99, 0.25], [1.5, 1.95, 1.175]]) {
        speck(x0, y, z, [-1, 0, 0]); speck(x1, y, z, [1, 0, 0]); speck(x, y, z0, [0, 0, -1]); speck(x, y, z1, [0, 0, 1]);
        speck(x, top, z, UP); speck(x, foot, z, [(dx / l) * 0.65, 0.76, (dz / l) * 0.65]);
      }
    }
  }
}
