// The destructible structure schema and the registry of every one on campus.
//
//   Structure {
//     id          'osm/way/422876632'      the OpenStreetMap id, stable for saves and multiplayer
//     index       0..n                     its row in the GPU table
//     name        'Royce Hall'             shown on labels, the HUD, the feed and the stats
//     nameSource  'osm' | 'osm-point' | 'osm-area' | 'osm-wikipedia' | 'manual' | 'generated'
//     landmark    true when hand-modelled
//     use, kit    what it is for, and how its inside is laid out and furnished (build/uses.js)
//     place       { x, y, z, angle }       y = measured ground height at the base; angle = main wall direction
//     top, groundHigh, heightSource        measured roof top, and where the height came from
//     sign        letters that can be rearranged (sim/sign.js), on one building only
//     footprint, parts                     outline and roof levels
//     tris        { position, normal, color }   its slice of the detailed mesh (world metres)
//     grid        null until first needed, then the cells (see voxels.js)
//     cells       { total, missing, hurt, falling, footing }  footing: how many of the missing ones are ground floor
//   }
import { buildGrid, copyGrid } from './voxels.js';

const BUCKET = 40;

// from: another registry with the same structures, all undamaged, whose cells are copied instead of made again
export function createRegistry(terrain, from = null) {
  const list = [], byId = new Map(), buckets = new Map();
  const key = (i, j) => (i + 5000) * 10000 + j + 5000;

  function register(def, tris) {
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    const p = tris.position;
    for (let i = 0; i < p.length; i += 3) {
      if (p[i] < x0) x0 = p[i]; if (p[i] > x1) x1 = p[i];
      if (p[i + 1] < y0) y0 = p[i + 1]; if (p[i + 1] > y1) y1 = p[i + 1];
      if (p[i + 2] < z0) z0 = p[i + 2]; if (p[i + 2] > z1) z1 = p[i + 2];
    }
    const s = { ...def, index: list.length, tris, box: { x0, y0, z0, x1, y1, z1 }, grid: null, cells: { total: 0, missing: 0, hurt: 0, falling: 0, footing: 0 } };
    list.push(s); byId.set(s.id, s);
    for (let i = Math.floor(x0 / BUCKET); i <= Math.floor(x1 / BUCKET); i++) for (let j = Math.floor(z0 / BUCKET); j <= Math.floor(z1 / BUCKET); j++) {
      if (!buckets.has(key(i, j))) buckets.set(key(i, j), []);
      buckets.get(key(i, j)).push(s);
    }
    return s;
  }

  // Makes the cells the first time anything needs them (a few milliseconds)
  function ensureGrid(s) {
    if (!s.grid) { const g = from?.list[s.index].grid; s.grid = g ? copyGrid(g) : buildGrid(s, terrain); s.cells.total = s.grid.total; }
    return s.grid;
  }

  // Structures whose bounding box is within r of a point on the plan
  function near(x, z, r, out = []) {
    out.length = 0;
    for (let i = Math.floor((x - r) / BUCKET); i <= Math.floor((x + r) / BUCKET); i++) for (let j = Math.floor((z - r) / BUCKET); j <= Math.floor((z + r) / BUCKET); j++) {
      const b = buckets.get(key(i, j));
      if (b) for (const s of b) if (s.box.x0 - r < x && s.box.x1 + r > x && s.box.z0 - r < z && s.box.z1 + r > z && !out.includes(s)) out.push(s);
    }
    return out;
  }

  // Distance on the plan from a point to a structure's outline (0 = inside)
  function distanceTo(s, x, z) {
    let best = Infinity;
    for (const ring of s.footprint) {
      let inside = false;
      for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
        const ax = ring[j], az = ring[j + 1], bx = ring[i], bz = ring[i + 1], dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz;
        const t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0;
        best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz));
        if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
      }
      if (inside) return 0;
    }
    return best;
  }
  function nearest(x, z, within) {
    let best = null, d = within;
    for (const s of near(x, z, within)) { const e = distanceTo(s, x, z); if (e < d || (e === d && best && s.area < best.area)) { d = e; best = s; } }
    return best;
  }
  return { list, byId, register, ensureGrid, near, distanceTo, nearest, terrain };
}
