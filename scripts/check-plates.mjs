// Blocks that would show in front of the wall they stand behind (blank plates over brick). node scripts/check-plates.mjs [ids]
import { loadWorld } from './world.mjs';
import { coreBox, toLocal } from '../src/sim/voxels.js';
const { registry } = await loadWorld(), ids = process.argv.slice(2), list = registry.list.filter((s) => !s.landmark && s.tris && (!ids.length || ids.includes(s.id)));
let bad = 0;
for (const s of list) {
  const g = registry.ensureGrid(s), P = s.tris.position, N = s.tris.normal, box = []; let out = 0, seen = 0;
  for (let t = 0; t < P.length; t += 9) { // walls that face along the grid: is the block behind the middle of the triangle really behind it?
    const nu = N[t] * g.ca + N[t + 2] * g.sa, nv = -N[t] * g.sa + N[t + 2] * g.ca, au = Math.abs(nu) > 0.98; if (!au && Math.abs(nv) < 0.98) continue;
    for (const [a, b, c] of [[1 / 3, 1 / 3, 1 / 3], [0.7, 0.2, 0.1], [0.1, 0.7, 0.2], [0.2, 0.1, 0.7]]) {
      const x = P[t] * a + P[t + 3] * b + P[t + 6] * c, y = P[t + 1] * a + P[t + 4] * b + P[t + 7] * c, z = P[t + 2] * a + P[t + 5] * b + P[t + 8] * c, [u, v] = toLocal(g, x, z);
      const iu = Math.floor((u - nu * 0.2 - g.u0) / g.c), iv = Math.floor((v - nv * 0.2 - g.v0) / g.c), iy = Math.floor((y - g.y0) / g.c), k = iu + g.nu * iv + g.layer * iy; if (!(g.hp[k] > 1)) continue;
      coreBox(g, k, box); seen++; const over = au ? (nu > 0 ? box[1] - u : u - box[0]) : (nv > 0 ? box[5] - v : v - box[4]); if (over > 0.01) out++;
    }
  }
  if (seen && out / seen > 0.03) { bad++; console.log(`FAIL ${s.name} (${s.id}): ${((100 * out) / seen).toFixed(0)}% of wall points covered by a plate`); }
}
console.log(`${list.length - bad} of ${list.length} fine`);
