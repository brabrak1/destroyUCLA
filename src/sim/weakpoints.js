// The way to finish a building off. Once half of its life is gone (see lifeLost) a few weak points show, more on a bigger building, low down where a pickaxe
// can reach them. When Trojans have hit every one, with any weapon, all that is left comes down.
// Events: 'exposed' { structure, points }, 'weakhit' { structure, point, actor, left }, 'demolished' { structure, actor }
import { WEAK } from '../config.js';
import { cellCenter, buried, lifeLost } from './voxels.js';

const LOOK = 0.5; // seconds between looks at the damaged buildings

export function createWeakPoints({ destruction, collision, terrain, events }) {
  const all = new Map(); // structure -> { points: [{ k, x, y, z, hit }], down }  down: finished off, and not yet rebuilt far enough to do it again
  let since = 0;
  const count = (s) => 1 + WEAK.sizes.filter((n) => s.cells.total >= n).length;

  // Places on what still stands: { k, x, y, z } on the face of the block. The good ones are at arm's height with room to stand in front
  function places(s) {
    const g = s.grid, good = [], poor = [], sides = [[1, g.ca, g.sa], [-1, -g.ca, -g.sa], [g.nu, -g.sa, g.ca], [-g.nu, g.sa, -g.ca]];
    for (let k = 0; k < g.n; k++) {
      if (g.hp[k] < 2 || buried(g, k)) continue; const r = k % g.layer, iu = r % g.nu, y = g.y0 + (((k / g.layer) | 0) + 0.5) * g.c, high = y - g.ground[r]; if (high > 3.5 && good.length) continue;
      for (const [d, nx, nz] of sides) {
        const edge = d === 1 ? iu === g.nu - 1 : d === -1 ? iu === 0 : d > 0 ? r >= g.layer - g.nu : r < g.nu; if (!edge && (g.hp[k + d] > 1 || (g.hp[k + d] === 0 && g.inner[k + d]))) continue;
        const c = cellCenter(g, k), p = { k, x: c.x + nx * g.c * 0.5, y: c.y, z: c.z + nz * g.c * 0.5, high }; poor.push(p);
        const fx = c.x + nx * 2.6, fz = c.z + nz * 2.6, up = c.y - terrain.heightAt(fx, fz); if (up < 0.4 || up > 2.5) continue;
        const h = collision.raycast({ x: fx, y: c.y, z: fz }, { x: -nx, y: 0, z: -nz }, 3.4); if (h?.structure === s && h.t > 1.3) { good.push(p); break; }
      }
    }
    if (good.length) return good; poor.sort((a, b) => a.high - b.high); return poor.slice(0, 400);
  }
  function choose(s) { // as far from each other as they can be
    const from = places(s); if (!from.length) return []; const far = (p, q) => Math.hypot(p.x - q.x, p.z - q.z), gap = from.map((p) => far(p, s.place)), points = [];
    for (let n = count(s); n > 0; n--) {
      let best = 0; for (let i = 1; i < from.length; i++) if (gap[i] > gap[best]) best = i; if (points.length && gap[best] < WEAK.apart) break;
      const { k, x, y, z } = from[best]; points.push({ k, x, y, z, hit: false }); for (let i = 0; i < from.length; i++) gap[i] = points.length === 1 ? far(from[i], from[best]) : Math.min(gap[i], far(from[i], from[best]));
    }
    return points;
  }

  events.on('blasted', ({ at, radius, actor, unpaid }) => {
    for (const [s, w] of all) if (!destruction.guarded.has(s)) for (const p of w.points) {
      if (p.hit || Math.hypot(p.x - at.x, p.y - at.y, p.z - at.z) > radius + WEAK.slack) continue; p.hit = true;
      const left = w.points.filter((o) => !o.hit).length; events.emit('weakhit', { structure: s, point: p, actor, left }); if (!left) { finish(s, w, actor, unpaid); break; }
    }
  });
  function finish(s, w, actor, unpaid) { // it goes from the weak points outwards, and from the bottom up
    const g = s.grid, list = [], at = new Map(), points = w.points; w.points = []; w.down = true;
    for (let k = 0; k < g.n; k++) if (g.hp[k] > 1 && !buried(g, k)) { const r = k % g.layer, iu = r % g.nu, u = g.u0 + (iu + 0.5) * g.c, v = g.v0 + ((r - iu) / g.nu + 0.5) * g.c, x = g.cx + u * g.ca - v * g.sa, z = g.cz + u * g.sa + v * g.ca; let d = Infinity; for (const p of points) d = Math.min(d, Math.hypot(p.x - x, p.z - z)); at.set(k, d + ((k / g.layer) | 0) * g.c * 0.6 + Math.random() * 4); list.push(k); }
    list.sort((a, b) => at.get(a) - at.get(b)); destruction.demolish(s, list, actor, WEAK.time, unpaid); events.emit('demolished', { structure: s, actor });
  }

  function update(dt) {
    if ((since += dt) < LOOK) return; since = 0;
    for (const [s, w] of all) if (lifeLost(s) < WEAK.gone) all.delete(s); // rebuilt far enough to hold again
      else if (!s.cells.falling && w.points.some((p) => !p.hit && s.grid.hp[p.k] < 2)) { // its block fell or burnt: the weak point is now the nearest place that stands
        const from = places(s); if (!from.length) { w.points = []; continue; }
        for (const p of w.points) if (!p.hit && s.grid.hp[p.k] < 2) { let best = null, d = Infinity; for (const q of from) { const e = Math.hypot(p.x - q.x, p.z - q.z); if (e < d && !w.points.some((o) => o.k === q.k)) { d = e; best = q; } } if (best) Object.assign(p, { k: best.k, x: best.x, y: best.y, z: best.z }); }
      }
    for (const s of destruction.damaged) if (!s.cells.falling && lifeLost(s) >= WEAK.at && !all.get(s)?.down && !all.get(s)?.points.length) { // not in the middle of a fall
      const points = choose(s); if (!points.length) continue; all.set(s, { points, down: false }); events.emit('exposed', { structure: s, points });
    }
  }
  return { all, update, left: (s) => all.get(s)?.points.filter((p) => !p.hit).length ?? 0 };
}
