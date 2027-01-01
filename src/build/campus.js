// Turns campus.json into registered structures with their meshes, landmarks included.
// No drawing here, so the checks run it in Node too.
import { useOf } from './uses.js';
import { StructureMesh, KIND } from './mesh.js';
import * as THREE from 'three';
import { buildGeneric } from './buildings.js';
import { styleFor } from './styles.js';
import { CANOPIES } from './canopies.js';
import { buildRoyce } from './landmarks/royce.js';
import { buildPowell } from './landmarks/powell.js';
import { buildKerckhoff } from './landmarks/kerckhoff.js';
import { buildBunche } from './landmarks/bunche.js';
import { buildDrake } from './landmarks/drake.js';
import { buildPauley } from './landmarks/pauley.js';
import { buildAckerman, buildAckermanBridge } from './landmarks/ackerman.js';
import { buildMurphy } from './landmarks/murphy.js';
import { buildHaines } from './landmarks/haines.js';
import { buildEngineeringVI } from './landmarks/engineering-vi.js';
import { buildMoore } from './landmarks/moore.js';
import { buildKaplan } from './landmarks/kaplan.js';
import { buildBoelter } from './landmarks/boelter.js';
import { buildLuskin } from './landmarks/luskin.js';
import { buildFowler } from './landmarks/fowler.js';
import { buildWasserman } from './landmarks/wasserman.js';
import { janssSteps, bruinPlaza, shapiroFountain } from './landmarks/grounds.js';
import { buildBroad } from './landmarks/broad.js';
import { buildLaw } from './landmarks/law.js';
import { buildYrl } from './landmarks/yrl.js';
import { buildReagan } from './landmarks/reagan.js';
import { buildCnsi } from './landmarks/cnsi.js';
import { buildFactor } from './landmarks/factor.js';
import { buildCogen } from './landmarks/cogen.js';
import { buildSac } from './landmarks/sac.js';
import { buildWooden } from './landmarks/wooden.js';
import { buildHedrick } from './landmarks/hedrick.js';
import { buildStraus } from './landmarks/straus.js';

// Each hand-made building: (mesh, d) => draw it; a build function may carry .interior = (d) => plan (see readPlan in sim/voxels.js)
export const LANDMARKS = {
  'osm/way/422876632': buildRoyce,
  'osm/way/422876626': buildPowell,
  'osm/way/422876581': buildKerckhoff,
  'osm/relation/12967374': buildBunche,
  'osm/way/232480959': buildDrake,
  'osm/way/422876622': buildPauley,
  'osm/way/422876518': buildAckerman,
  'osm/way/422876519': buildAckermanBridge,
  'osm/way/422876600': buildMurphy,
  'osm/way/422876570': buildHaines,
  'osm/way/184444681': buildEngineeringVI,
  'osm/way/422876599': buildMoore,
  'osm/way/422876575': buildKaplan,
  'osm/relation/6287582': buildBoelter,
  'osm/way/407528998': buildLuskin,
  'osm/relation/6287586': buildFowler,
  'osm/way/590016847': buildWasserman,
  'osm/way/422876535': buildYrl,
  'osm/relation/12967372': buildBroad,
  'osm/way/422876640': buildLaw,
  'osm/relation/2389785': buildReagan,
  'osm/relation/13007994': buildCnsi,
  'osm/way/184480980': buildFactor,
  'osm/way/422876557': buildCogen,
  'osm/way/422876645': buildSac,
  'osm/way/422876578': buildWooden,
  'osm/way/422876571': buildHedrick,
  'osm/way/188532291': buildStraus,
};

// The outdoor landmarks, placed by code. Each may carry its own .grade and .stairs, as below
export const sites = (data) => [janssSteps(data), bruinPlaza(), shapiroFountain()].filter(Boolean);

// A landmark with its own outside steps carries .stairs = [mapped stair ids it replaces] and .grade = (u, v, h) => height,
// which shapes the ground around it in its local metres. Runs first, so everything else sees the finished ground.
function gradeGround(d, fn, terrain) {
  const { heights, W, H, x0, z0 } = terrain, [cx, cz] = d.center, c = Math.cos(d.angle), s = Math.sin(d.angle), R = 100;
  for (let j = Math.max(0, Math.ceil(cz - R - z0)); j <= Math.min(H - 1, cz + R - z0); j++) for (let i = Math.max(0, Math.ceil(cx - R - x0)); i <= Math.min(W - 1, cx + R - x0); i++) {
    const dx = i + x0 - cx, dz = j + z0 - cz, k = j * W + i; heights[k] = fn(dx * c + dz * s, dz * c - dx * s, heights[k]);
  }
}

export function buildCampus(data, terrain, registry) {
  const meshes = [];
  const places = sites(data);
  for (const d of data.structures) if (LANDMARKS[d.id]?.grade) gradeGround(d, LANDMARKS[d.id].grade, terrain);
  for (const d of places) if (d.grade) gradeGround(d, d.grade, terrain);
  const add = (d, draw) => {
    const m = new StructureMesh(); draw(m);
    const tris = { position: Float32Array.from(m.position), normal: Float32Array.from(m.normal), color: Float32Array.from(m.color) };
    const { center, base, angle, walls, draw: _, grade: _g, stairs: _s, ...rest } = d;
    const s = registry.register({ ...rest, style: d.parts.length ? styleFor(d) : null, ...(useOf(d.name) ?? { use: 'office', kit: 'office' }), landmark: !!d.landmark || d.id in LANDMARKS, ...(LANDMARKS[d.id]?.sign && { sign: LANDMARKS[d.id].sign(d) }), interior: LANDMARKS[d.id]?.interior?.(d) ?? d.interior ?? null, ...(d.canopy && { parts: [], top: d.canopy.top }), place: { x: center[0], y: base, z: center[1], angle } }, tris);
    meshes.push({ structure: s, tris, face: Float32Array.from(m.face), kind: Uint8Array.from(m.kind) });
  };
  for (const d of data.structures) add(d, (m) => (LANDMARKS[d.id] ?? CANOPIES[d.id] ?? buildGeneric)(m, d));
  for (const d of places) add(d, (m) => d.draw(m, terrain));
  return meshes;
}

// Every other mapped stairway: treads on the real slope. Scenery, not destructible.
export function buildStairs(data, terrain) {
  const m = new StructureMesh(), top = new THREE.Color('#CFC6B6'), front = new THREE.Color('#A79E90');
  const replaced = new Set([...Object.values(LANDMARKS), ...sites(data)].flatMap((b) => b.stairs ?? []));
  for (const s of data.stairs) {
    if (s.name === 'Janss Steps' || replaced.has(s.id)) continue;
    const p = []; for (let i = 0; i < s.line.length; i += 2) p.push([s.line[i], s.line[i + 1]]);
    let total = 0; for (let i = 1; i < p.length; i++) total += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    const n = Math.max(2, Math.min(400, Math.round(Math.abs(s.y1 - s.y0) / 0.16))), up = s.y1 > s.y0;
    const at = (d) => { for (let i = 1; i < p.length; i++) { const dx = p[i][0] - p[i - 1][0], dz = p[i][1] - p[i - 1][1], l = Math.hypot(dx, dz); if (d <= l || i === p.length - 1) return { x: p[i - 1][0] + (dx / l) * d, z: p[i - 1][1] + (dz / l) * d, nx: -dz / l, nz: dx / l, dx: dx / l, dz: dz / l }; d -= l; } };
    const w = s.width / 2;
    for (let i = 0; i < n; i++) {
      const a = at((total * i) / n), b = at((total * (i + 1)) / n), y = s.y0 + ((s.y1 - s.y0) * (up ? i + 1 : i)) / n, r = Math.abs(s.y1 - s.y0) / n;
      const A = [a.x + a.nx * w, y, a.z + a.nz * w], B = [a.x - a.nx * w, y, a.z - a.nz * w], C = [b.x - b.nx * w, y, b.z - b.nz * w], D = [b.x + b.nx * w, y, b.z + b.nz * w];
      m.quad([...A, 0, 0], [...B, s.width, 0], [...C, s.width, 1], [...D, 0, 1], [0, 1, 0], KIND.stone, top);
      const [E, F, k] = up ? [A, B, -1] : [D, C, 1], down = (q) => [q[0], q[1] - r - 0.05, q[2], 0, 0];
      m.quad([...E, 0, 1], [...F, 1, 1], down(F), down(E), [a.dx * k, 0, a.dz * k], KIND.stone, front);
      for (const [P, Q, k2] of [[A, D, 1], [B, C, -1]]) m.quad([...P, 0, 0], [...Q, 0, 0], [Q[0], Q[1] - 0.5, Q[2], 0, 0], [P[0], P[1] - 0.5, P[2], 0, 0], [a.nx * k2, 0, a.nz * k2], KIND.stone, front);
    }
  }
  return m;
}
