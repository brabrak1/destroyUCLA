// Drake Stadium's grandstand, from the 2023 lidar and photos (research/way-232480959.md): 36 curved rows of benches on the
// hillside in 14 sections, a low concrete wall along the track, a level walk behind the top row and a tall retaining wall.
// Drawn in world metres by r (distance uphill from the front of the stand) and a (angle round the centre of its curve, south positive).
import * as THREE from 'three';
import { KIND } from '../mesh.js';
import { leaning } from './janss.js';

const CX = -296.16, CZ = 41.48, R0 = 329.7; // circle through the surveyed front edge (fits it within 0.15 m)
const A0 = -14.07 * Math.PI / 180, A1 = 14.04 * Math.PI / 180, SECTIONS = 14, SECTION = (A1 - A0) / SECTIONS;
const ROWS = 36, RUN = 0.85, FIRST = 1.3, Y0 = -17.42, RISE = 0.2908; // two rows together rise less than the 0.6 m a player can step, as a 1 m block may hold the edge of two
const LAST = FIRST + ROWS * RUN, WALK = Y0 + ROWS * RISE; // the walk behind the top row, -6.95
const TRACK = -17.84, LOW = -18.75, WALL = -16.85, BACK = [39.6, 41.6], TOP = 0.3, AISLE = 1.2, END = 0.7;
const FOOT = 0.47, SEAT = 0.38; // a row: a strip of floor, then the bench
const EARTH = new THREE.Color('#8D7C63').toArray();
const C = Object.fromEntries(Object.entries({ bench: '#CDBF9F', edge: '#BFAF8C', under: '#6A6255', floor: '#A8A193', step: '#B9B2A3', wall: '#BDB4A3', walk: '#9A948A', back: '#B4AB9C', booth: '#C9BEA8', blue: '#3D6C9C', mast: '#8E9296', lamp: '#E4E6E2' }).map(([k, v]) => [k, new THREE.Color(v)]));

const polar = (x, z) => [Math.hypot(x - CX, z - CZ) - R0, Math.atan2(z - CZ, CX - x)];
const tread = (r) => (r < FIRST ? Y0 : r >= LAST ? WALK : Y0 + Math.floor((r - FIRST) / RUN) * RISE);

export function buildDrake(mesh) {
  const at = (r, a, y, u, v) => [CX - (R0 + r) * Math.cos(a), y, CZ + (R0 + r) * Math.sin(a), u, v];
  const flat = (c, r0, r1, a0, a1, y, kind = KIND.stone) => mesh.quad(at(r0, a0, y, a0 * R0, r0), at(r0, a1, y, a1 * R0, r0), at(r1, a1, y, a1 * R0, r1), at(r1, a0, y, a0 * R0, r1), [0, 1, 0], kind, c);
  // Upright along the curve; dir -1 looks down at the track, 1 uphill
  const face = (c, r, a0, a1, y0, y1, dir, kind = KIND.stone) => { const m = (a0 + a1) / 2; mesh.quad(at(r, a0, y0, a0 * R0, y0), at(r, a1, y0, a1 * R0, y0), at(r, a1, y1, a1 * R0, y1), at(r, a0, y1, a0 * R0, y1), [-Math.cos(m) * dir, 0, Math.sin(m) * dir], kind, c); };
  // Upright straight up the slope; dir -1 looks north, 1 south. Its top may slope
  const side = (c, a, r0, r1, y0, y1, dir, kind = KIND.stone, y2 = y1) => mesh.quad(at(r0, a, y0, r0, y0), at(r1, a, y0, r1, y0), at(r1, a, y2, r1, y2), at(r0, a, y1, r0, y1), [Math.sin(a) * dir, 0, Math.cos(a) * dir], kind, c);
  // Risers and bench ends count as facing up (and are coloured darker instead): a block with an upright face inside it ends there, and the floor before it could not be walked on
  const lean = leaning(mesh, { edge: ['plain', '#A89A7C'], under: ['plain', '#6A6255'], riser: ['stone', '#8F887B'] });
  const rise = (c, r, a0, a1, y0, y1) => { const m = (a0 + a1) / 2; lean(c, [at(r, a0, y0, a0 * R0, y0), at(r, a1, y0, a1 * R0, y0), at(r, a1, y1, a1 * R0, y1), at(r, a0, y1, a0 * R0, y1)], [Math.cos(m) * 0.6, 0.8, -Math.sin(m) * 0.6]); };
  const end = (c, a, r0, r1, y0, y1, dir) => lean(c, [at(r0, a, y0), at(r1, a, y0), at(r1, a, y1), at(r0, a, y1)], [Math.sin(a) * dir * 0.6, 0.8, Math.cos(a) * dir * 0.6]);
  const block = (c, r0, r1, a0, a1, y0, y1, top = c, kind = KIND.stone) => { flat(top, r0, r1, a0, a1, y1, kind); face(c, r0, a0, a1, y0, y1, -1, kind); face(c, r1, a0, a1, y0, y1, 1, kind); side(c, a0, r0, r1, y0, y1, -1, kind); side(c, a1, r0, r1, y0, y1, 1, kind); };

  for (let s = 0; s < SECTIONS; s++) {
    const a = A0 + s * SECTION, b = a + SECTION, half = (r) => AISLE / (R0 + r);
    const p = (r) => a + (s ? half(r) : END / (R0 + r)), q = (r) => b - (s < SECTIONS - 1 ? half(r) : END / (R0 + r));
    // the wall along the track, open at every aisle
    block(C.wall, 0.35, 1, p(0), q(0), LOW, WALL); flat(C.floor, 1, FIRST, p(0), q(0), Y0);
    for (let i = 0; i < ROWS; i++) {
      const r = FIRST + i * RUN, y = Y0 + i * RISE, l = p(r), m = q(r), f = r + FOOT, e = r + RUN, t = y + SEAT;
      flat(C.floor, r, f + 0.07, l, m, y); rise('under', f + 0.07, l, m, y, t - 0.09);
      rise('edge', f, l, m, t - 0.09, t); flat(C.bench, f, e - 0.08, l, m, t, KIND.plain);
      mesh.quad(at(e - 0.08, l, t), at(e - 0.08, m, t), at(e + 0.05, m, y + RISE - 0.005), at(e + 0.05, l, y + RISE - 0.005), [0, 1, 0], KIND.plain, C.edge); // a gentle slant, not an upright: a block facing both ways would shrink to a sliver
      end('edge', l, f, e, y, t, -1); end('edge', m, f, e, y, t, 1);
    }
    // the aisle south of this section: two steps to a row
    if (s < SECTIONS - 1) {
      const n = (r) => b - half(r), o = (r) => b + half(r);
      flat(C.step, 0.3, 0.8, n(0), o(0), TRACK + 0.21); rise('riser', 0.3, n(0), o(0), LOW, TRACK + 0.21); flat(C.step, 0.8, FIRST, n(0), o(0), Y0); rise('riser', 0.8, n(0), o(0), TRACK + 0.21, Y0);
      for (let i = 0; i < ROWS; i++) {
        const r = FIRST + i * RUN, y = Y0 + i * RISE, h = r + RUN / 2, k = y + RISE / 2;
        flat(C.step, r, h, n(r), o(r), y); rise('riser', h, n(r), o(r), y, k); flat(C.step, h, r + RUN, n(r), o(r), k); rise('riser', r + RUN, n(r), o(r), k, y + RISE);
      }
    }
    // the walk behind the top row, and the retaining wall
    flat(C.walk, LAST, BACK[0], a, b, WALK); face(C.back, BACK[0], a, b, WALK - 0.2, TOP, -1); face(C.back, BACK[1], a, b, LOW, TOP, 1); flat(C.wall, BACK[0], BACK[1], a, b, TOP);
  }
  // Both ends: a low sloping wall beside the rows, then the end of the walk and of the retaining wall
  for (const [edge, dir] of [[A0, -1], [A1, 1]]) {
    const inner = edge - dir * END / R0, [lo, hi] = dir < 0 ? [edge, inner] : [inner, edge], y1 = Y0 + 0.62, y2 = WALK + 0.55;
    side(C.wall, edge, 0.35, LAST, LOW, y1, dir, KIND.stone, y2); side(C.wall, inner, 0.35, LAST, Y0 - 0.3, y1, -dir, KIND.stone, y2);
    mesh.quad(at(0.35, lo, y1, lo * R0, 0), at(0.35, hi, y1, hi * R0, 0), at(LAST, hi, y2, hi * R0, 32), at(LAST, lo, y2, lo * R0, 32), [0, 1, 0], KIND.stone, C.wall);
    face(C.wall, 0.35, lo, hi, LOW, y1, -1); face(C.wall, LAST, lo, hi, WALK - 0.1, y2, 1);
    side(C.back, edge, LAST, BACK[0], LOW, WALK, dir); side(C.back, edge, BACK[0], BACK[1], LOW, TOP, dir);
  }
  // Two small booths on the walk, where the lidar shows flat tops 2.3 m up
  for (const [deg, w] of [[2.85, 2.6], [11.2, 1.5]]) {
    const m = (deg * Math.PI) / 180, h = w / (R0 + 33);
    block(C.booth, LAST + 0.5, LAST + 2.9, m - h, m + h, WALK - 0.1, -4.8); block(C.blue, LAST + 0.3, LAST + 3.1, m - h * 1.08, m + h * 1.08, -4.8, -4.6, C.blue, KIND.plain);
    face(C.under, LAST + 0.47, m - h * 0.8, m + h * 0.8, -5.95, -5.05, -1, KIND.glass);
  }
  // A floodlight mast at each front corner, 36 m tall, its lamps turned to the field
  const post = (x, z, ux, uz, w, d, y0, y1, c) => { // an upright box, w wide along (ux, uz) and d deep
    const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + (ux * i * w - uz * j * d) / 2, z + (uz * i * w + ux * j * d) / 2]);
    for (let i = 0; i < 4; i++) { const [p, q] = [P[i], P[(i + 1) % 4]]; mesh.quad([...[p[0], y0, p[1]], 0, y0], [q[0], y0, q[1], 1, y0], [q[0], y1, q[1], 1, y1], [p[0], y1, p[1], 0, y1], [(p[0] + q[0]) / 2 - x, 0, (p[1] + q[1]) / 2 - z], KIND.plain, c); }
    for (const [y, n] of [[y1, 1], [y0, -1]]) mesh.quad(...P.map((p) => [p[0], y, p[1], 0, 0]), [0, n, 0], KIND.plain, c);
  };
  const S = Math.SQRT1_2;
  for (const [x, z, bx, bz, ux, uz] of [[-616.25, -40.75, -617.3, -39.4, -S, S], [-615.75, 123.75, -616.5, 122.8, S, S]]) {
    post(x, z, 1, 0, 0.8, 0.8, LOW, 18.4, C.mast);
    for (let i = 0; i < 3; i++) post(bx, bz, ux, uz, 6, 0.9, 16.35 + i * 0.95, 17.05 + i * 0.95, C.lamp);
    post(bx, bz, ux, uz, 5.8, 0.5, 16.2, 18.8, C.mast);
  }
}

// The slope is cut back under the stand, so a blast opens onto earth and not onto bare ground; behind the retaining wall it is filled up
buildDrake.grade = (u, v, h) => {
  const [r, a] = polar(u - 642.76, v + 40.89); // the survey's 0.05 degree turn is left out
  if (a < A0 || a > A1 || r < 0.35 || r > 46) return h;
  if (r > 41.05) return Math.max(h, -0.6);
  return Math.max(-17.95, Math.min(h, (r > BACK[0] ? WALK : tread(r)) - 5.5));
};
buildDrake.interior = () => ({ floors: Array.from({ length: 40 }, (_, i) => LOW + 0.5 + i), floorColor: EARTH, wallColor: EARTH }); // solid all through
