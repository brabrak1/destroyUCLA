// Prints where the Bruins' camps fit, for CAMPS.spots in src/config.js: open, level ground well inside campus and clear of trees,
// spread so that every building has one as near as can be. Run it again when the campus data changes: node scripts/place-camps.mjs
import { readFileSync } from 'node:fs';
import { loadWorld } from './world.mjs';
import { createBounds } from '../src/sim/bounds.js';
import { createPaths } from '../src/sim/paths.js';
import { decodeTrees } from '../src/render/trees.js';
import { CAMPS } from '../src/config.js';
const COUNT = 6, APART = 150, QUAD = 70, { data, terrain, registry } = await loadWorld(), inside = createBounds(data), paths = createPaths(registry, terrain, inside), trees = await decodeTrees(readFileSync(new URL('../public/data/trees.bin', import.meta.url)));
const from = paths.free(0, 20), { x0, z0, W, H } = terrain, around = (r, n, fn) => { for (let i = 0; i < n; i++) if (!fn(Math.cos((i * 6.283) / n) * r, Math.sin((i * 6.283) / n) * r)) return false; return true; }, pool = [];
for (let x = x0 + 6; x < x0 + W; x += 6) for (let z = z0 + 6; z < z0 + H; z += 6) {
  if (!inside(x, z) || Math.hypot(x - from.x, z - from.z) < QUAD || !around(70, 8, (a, b) => inside(x + a, z + b)) || registry.nearest(x, z, CAMPS.size + 3)) continue;
  if (trees.some((t) => Math.hypot(t.x - x, t.z - z) < CAMPS.size + 2.5)) continue; // no trunk among the tents
  const y = terrain.heightAt(x, z); if (around(CAMPS.size, 8, (a, b) => Math.abs(terrain.heightAt(x + a, z + b) - y) < 1.6) && paths.joined(from.x, from.z, x, z)) pool.push({ x, z });
}
const homes = registry.list.filter((b) => b.nameSource !== 'generated' && !b.walkable && b.area > 600).map((b) => ({ x: b.place.x, z: b.place.z, d: 900 })), out = [];
while (out.length < COUNT) {
  let best = null, most = 0; for (const p of pool) { if (out.some(([x, z]) => Math.hypot(p.x - x, p.z - z) < APART)) continue; let gain = 0; for (const b of homes) gain += Math.max(0, b.d - Math.hypot(b.x - p.x, b.z - p.z)); if (gain > most) { most = gain; best = p; } }
  if (!best) break; out.push([Math.round(best.x), Math.round(best.z)]); for (const b of homes) b.d = Math.min(b.d, Math.hypot(b.x - best.x, b.z - best.z));
}
console.log(`${pool.length} places fit`); for (const [x, z] of out) console.log(x, z, registry.nearest(x, z, 90)?.name); console.log(JSON.stringify(out));
