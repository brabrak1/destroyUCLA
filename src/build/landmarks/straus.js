// Straus Stadium, the bowl of the Los Angeles Tennis Center, from the 2023 lidar and photos (research/way-188532291.md): benches on
// three sides of the courts, stepping 9 m down from a level walk. West and north lean on the hillside, the south side stands free.
// Local metres: u east, v south. Every row is one line of 1 m blocks, half a metre above the next, so all of it can be walked.
import * as THREE from 'three';
import { KIND } from '../mesh.js';
import { leaning } from './janss.js';
import { parts, C as color } from './parts.js';

const WALK = -9.65, RISE = 0.5, COURT = -19.6, LOW = -21.4, W = -27, N = -37, S = 34; // outer edges of the rows
const FRONT = { w: -8, n: -22, s: 17 }, EAST = { n: 40, s: 24 }, BACK = { w: -31, n: -39, s: 36 };
const AISLE = 9, FOOT = 0.45, SEAT = 0.36;
const C = Object.fromEntries(Object.entries({ bench: '#CBB690', blue: '#2F5AA6', floor: '#A9A294', step: '#BDB6A6', walk: '#A7A093', wall: '#CFC8B9', navy: '#24365C', dark: '#2A3036', deck: '#B9B2A3' }).map(([k, v]) => [k, color(v)]));
const EARTH = new THREE.Color('#8D7C63').toArray();

// Rows down from the walk at the middle of a block; 0 and less is the walk itself. null: no stand here
const rows = (u, v) => {
  const west = u < FRONT.w, north = v < FRONT.n, south = v > FRONT.s;
  if (u < BACK.w || v < BACK.n || v > BACK.s || !(west || north || south) || (north && u > EAST.n) || (south && u > EAST.s)) return null;
  if (u + v < -58 || v - u > 59) return null; // the two cut corners
  return Math.min(Math.floor(u - W) + 1, Math.floor(v - N) + 1, Math.floor(S - v) + 1);
};
const height = (k) => WALK - RISE * Math.max(0, k);
const side = (u, v) => { const w = u - W, n = v - N, s = S - v, m = Math.min(w, n, s); return m === w ? 'w' : m === n ? 'n' : 's'; }; // which way a row faces

export function buildStraus(mesh, d) {
  const P = parts(mesh, d), at = (u, y, v) => P.b.corner([u, y, v, u + v, y]), edge = (x, lo) => (x === lo ? lo + 0.02 : x); // the grid of blocks starts 2 cm outside the mesh, so this puts its lines on whole metres
  // Risers count as facing up (and are drawn darker instead), or a block with an upright face in it could not be walked on: see drake.js
  const lean = leaning(mesh, { edge: ['plain', '#A6946F'], blue: ['plain', '#234784'], riser: ['stone', '#8F887B'] });
  const cells = new Map(), key = (u, v) => `${u},${v}`;
  for (let v = BACK.n; v < BACK.s; v++) for (let u = BACK.w; u < EAST.n; u++) { const k = rows(u + 0.5, v + 0.5); if (k !== null) cells.set(key(u, v), { k: Math.max(0, k), s: side(u + 0.5, v + 0.5) }); }
  const flat = (u0, u1, v0, v1, y, c, kind = KIND.stone) => P.flat(P.rect(edge(u0, BACK.w), u1, edge(v0, BACK.n), v1), y, c, kind);
  // One stretch of a row, [a, b] along it and from its lower edge (t 0) to its upper edge (t 1)
  const place = { w: (l) => (a, t) => [l + 1 - t, a], n: (l) => (a, t) => [a, l + 1 - t], s: (l) => (a, t) => [a, l + t] };
  const DOWN = { w: [1, 0], n: [0, 1], s: [0, -1] };
  const strip = (s, l, a, b, k, aisle) => {
    const q = place[s](l), y = height(k), [du, dv] = DOWN[s], n = [du * P.b.cos * 0.6 - dv * P.b.sin * 0.6, 0.8, du * P.b.sin * 0.6 + dv * P.b.cos * 0.6];
    const top = (t0, t1, h, c, kind) => { const [p, r] = [q(a, t0), q(b, t1)]; flat(Math.min(p[0], r[0]), Math.max(p[0], r[0]), Math.min(p[1], r[1]), Math.max(p[1], r[1]), h, c, kind); };
    const rise = (name, t, y0, y1) => { const p = q(a, t), r = q(b, t); lean(name, [at(p[0], y0, p[1]), at(r[0], y0, r[1]), at(r[0], y1, r[1]), at(p[0], y1, p[1])], n); };
    if (aisle) { top(0, 0.5, y - RISE / 2, C.step); rise('riser', 0.5, y - RISE / 2, y); top(0.5, 1, y, C.step); rise('riser', 0, y - RISE, y - RISE / 2); return; }
    const near = s === 'w' ? k > 12 : k > 8 && a >= -10 && a < 20, seat = near ? C.blue : C.bench, edge = near ? 'blue' : 'edge';
    top(0, FOOT, y - SEAT, C.floor); rise('riser', 0, y - RISE, y - SEAT); rise(edge, FOOT, y - SEAT, y); top(FOOT, 1, y, seat, KIND.plain);
  };
  const aisle = (s, a) => (((a - (s === 'w' ? -3 : -10)) % AISLE) + AISLE) % AISLE === 0;
  for (const s of ['w', 'n', 's']) for (let l = s === 'w' ? BACK.w : BACK.n; l < (s === 'w' ? FRONT.w : BACK.s); l++) {
    let run = null;
    for (let a = -40; a <= 41; a++) {
      const c = cells.get(s === 'w' ? key(l, a) : key(a, l)), ok = c && c.s === s && c.k > 0, i = ok && aisle(s, a);
      if (run && (!ok || i || run.aisle || c.k !== run.k)) { strip(s, l, run.a, a, run.k, run.aisle); run = null; }
      if (ok && !run) run = { a, k: c.k, aisle: i };
    }
  }
  // The walk along the top, in one strip per line of blocks
  for (let v = BACK.n; v < BACK.s; v++) for (let u = BACK.w, from = null; u <= EAST.n; u++) { const w = cells.get(key(u, v))?.k === 0; if (w && from === null) from = u; if (!w && from !== null) { flat(from, u, v, v + 1, WALK, C.walk); from = null; } }
  // Riser of the walk itself
  for (const [k, c] of cells) if (c.k === 1) { const [u, v] = k.split(',').map(Number), q = place[c.s](c.s === 'w' ? u : v), a = c.s === 'w' ? v : u, [du, dv] = DOWN[c.s], p = q(a, 1), r = q(a + 1, 1); lean('riser', [at(p[0], WALK - RISE, p[1]), at(r[0], WALK - RISE, r[1]), at(r[0], WALK, r[1]), at(p[0], WALK, p[1])], [(du * P.b.cos - dv * P.b.sin) * 0.6, 0.8, (du * P.b.sin + dv * P.b.cos) * 0.6]); }
  // Outer faces: navy towards the courts, concrete elsewhere, each as high as the row behind it, with a kerb round the walk
  const sides = [[-1, 0, (u, v) => [[u, v], [u, v + 1]]], [1, 0, (u, v) => [[u + 1, v + 1], [u + 1, v]]], [0, -1, (u, v) => [[u + 1, v], [u, v]]], [0, 1, (u, v) => [[u, v + 1], [u + 1, v + 1]]]];
  for (const [du, dv, line] of sides) for (let a = -40; a <= 41; a++) {
    let run = null; const flush = () => { if (!run) return; const [[p], [, q]] = [line(...run.first), line(...run.last)], [m, n] = du < 0 || dv > 0 ? [p, q] : [line(...run.last)[0], line(...run.first)[1]]; P.wall([edge(m[0], BACK.w), edge(m[1], BACK.n)], [edge(n[0], BACK.w), edge(n[1], BACK.n)], LOW, run.y, KIND.stone, run.navy ? C.navy : C.wall); run = null; };
    for (let b = -40; b <= 41; b++) {
      const [u, v] = du ? [a, b] : [b, a], c = cells.get(key(u, v)), out = c && !cells.has(key(u + du, v + dv));
      const y = c && height(c.k), navy = out && ((du > 0 && c.s === 'w') || (dv > 0 && c.s === 'n') || (dv < 0 && c.s === 's'));
      if (run && (!out || y !== run.y || navy !== run.navy)) flush();
      if (out) { if (!run) run = { first: [u, v], y, navy }; run.last = [u, v]; }
    }
    flush();
  }
  // The free south side: tall dark openings between piers, under the walk
  const F = P.plane([-14, BACK.s], [EAST.s, BACK.s]);
  for (let i = 0; i < 7; i++) { P.piece(F, 2 + i * 5.2, 5.6 + i * 5.2, -20.2, -16.4, KIND.glass, C.dark, 0.01); P.piece(F, 2 + i * 5.2, 5.6 + i * 5.2, -14.6, -12.2, KIND.glass, C.dark, 0.01); }
  P.rail(F, 0, F.l, -15.9, -15.3, 0.5, C.deck);
  // The step from the courts up to the lowest west row
  for (const v of [-12, -3, 6]) P.box(FRONT.w, FRONT.w + 1, v, v + 1, LOW, COURT + 0.3, C.step);
}

// The ground is cut back under the seats, so a blast opens onto earth blocks; outside it stays as surveyed
buildStraus.grade = (u, v, h) => {
  if (u > -36.5 && u < BACK.w + 1.3 && v > -26 && v < 14) return Math.max(h, WALK - 0.1); // the path from the hill comes in level with the walk
  for (const [a, b] of [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) if (rows(u + a, v + b) === null) return h;
  return Math.max(-20.6, Math.min(h, height(rows(u, v)) - 5));
};
buildStraus.interior = () => ({ floors: Array.from({ length: 24 }, (_, i) => LOW + 0.5 + i * 0.5), floorColor: EARTH, wallColor: EARTH }); // solid all through
