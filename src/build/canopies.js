// Open shelters: a thin roof on posts, following the mapped outline. People walk under them.
// top: height of the roof; the survey's own where that is sound (lidar falls through mesh and glass, and trees hang over some).
import * as THREE from 'three';
import { KIND } from './mesh.js';
import { builderFor } from './buildings.js';

const SHELTERS = {
  'osm/way/422876533': { top: -21.14, roof: '#C6B48F', post: '#8F8B82' }, // Campus Services: tan roof over the yard
  'osm/way/1025625379': { top: -12.61, roof: '#8A939A', post: '#C9C5BC' }, // the walkway roofs at the Center for Health Sciences
  'osm/way/1560039651': { top: -17.9, roof: '#C9C9BC', post: '#A5A59C' }, // by Mo Ostin
  'osm/way/422876678': { top: -28.4, roof: '#B9AE98', post: '#8D7B66' }, // by the Goldberg Medical Building
  'osm/way/1019348613': { top: -0.46, roof: '#A9A398', post: '#8F8B82' }, // by Franz Hall
  'osm/way/1081958241': { top: -13, roof: '#33475C', post: '#9BA0A2', glass: true }, // La Kretz Garden Pavilion: steel under solar glass
  'osm/way/1081958233': { top: -15.9, roof: '#5C615A', post: '#7A7466' }, // the garden's two shade houses, dark mesh
  'osm/way/1081958234': { top: -16.2, roof: '#5C615A', post: '#7A7466' },
};
const THICK = 0.3, POST = 0.24, INSET = 0.55, EVERY = 5.5, ROW = 0.45; // ROW: how far the roof's row of cells reaches down; more, and its blocks show around the posts

function buildCanopy(mesh, d) {
  const { top, roof, post, glass } = SHELTERS[d.id], c = Math.cos(d.angle), s = Math.sin(d.angle);
  d.walkable = true; d.canopy = { top };
  for (const [name, kind, hex, k] of [['roofTop', glass ? KIND.glass : KIND.gravel, roof, 1], ['roofEdge', KIND.plain, glass ? post : roof, 0.9], ['roofUnder', KIND.plain, glass ? post : roof, 0.75], ['posts', KIND.plain, post, 1]]) {
    const color = new THREE.Color(hex).multiplyScalar(k); mesh.layers[name] = { triangle: (...a) => mesh.triangle(...a.slice(0, 6), kind, color) };
  }
  const b = builderFor(mesh, d), ring = d.footprint.reduce((a, f) => (f.length > a.length ? f : a)), P = [];
  for (let i = 0; i < ring.length; i += 2) { const x = ring[i] - d.center[0], z = ring[i + 1] - d.center[1]; P.push([x * c + z * s, z * c - x * s]); }
  if (P.reduce((a, p, i) => { const q = P[(i + 1) % P.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) < 0) P.reverse(); // now the outside is at [dv, -du]
  b.flat('roofTop', P, top); b.flat('roofUnder', P, top - THICK, -1);
  const E = P.map((p, i) => { const q = P[(i + 1) % P.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return { p, q, l, t: [(q[0] - p[0]) / l, (q[1] - p[1]) / l] }; });
  for (const { p, q, t } of E) b.quad('roofEdge', [p[0], top - THICK, p[1]], [q[0], top - THICK, q[1]], [q[0], top, q[1]], [p[0], top, p[1]], [t[1], 0, -t[0]]);
  // Posts: at the corners and every few metres between them, set in from the edge. Each stands in the middle of a 1 m cell, and
  // their feet are a whole number of cells under the roof, so the roof fills one row of cells and every post one column
  const inside = (u, v) => { let hit = false; for (const { p, q } of E) if (p[1] > v !== q[1] > v && u < p[0] + ((v - p[1]) * (q[0] - p[0])) / (q[1] - p[1])) hit = !hit; return hit; };
  const u0 = Math.min(...P.map((p) => p[0])) - 0.02, v0 = Math.min(...P.map((p) => p[1])) - 0.02, mid = (x, o) => o + Math.floor((x - o)) + 0.5;
  const foot = top - ROW - Math.ceil(top - ROW - (d.base - 0.6)), stood = [];
  const stand = (u, v) => {
    u = mid(u, u0); v = mid(v, v0); if (![-1, 1].every((a) => [-1, 1].every((e) => inside(u + a * 0.2, v + e * 0.2))) || stood.some((q) => Math.hypot(q[0] - u, q[1] - v) < 2.5)) return;
    stood.push([u, v]); b.box('posts', u - POST / 2, u + POST / 2, foot, top - THICK + 0.01, v - POST / 2, v + POST / 2, { skip: 'top' });
  };
  const turns = E.map((e, i) => { const o = E[(i + E.length - 1) % E.length]; return Math.abs(o.t[0] * e.t[1] - o.t[1] * e.t[0]) > 0.45; });
  E.forEach((e, i) => { if (!turns[i]) return; const o = E[(i + E.length - 1) % E.length]; stand(e.p[0] + (-e.t[1] - o.t[1]) * INSET, e.p[1] + (e.t[0] + o.t[0]) * INSET); });
  let run = 0; for (let n = 0, i = Math.max(0, turns.indexOf(true)); n < E.length; n++, i = (i + 1) % E.length) { // along the edges, also round a curve
    const e = E[i]; if (turns[i]) run = 0;
    for (let a = EVERY - (run % EVERY); a < e.l; a += EVERY) stand(e.p[0] + e.t[0] * a - e.t[1] * INSET, e.p[1] + e.t[1] * a + e.t[0] * INSET); run += e.l;
  }
}
export const CANOPIES = Object.fromEntries(Object.keys(SHELTERS).map((id) => [id, buildCanopy]));
