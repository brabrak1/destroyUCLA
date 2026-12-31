// Scaffolding the builder teams put up against a wall to reach high places: a tower of levels that rises, packs up, or is knocked down.
// Scaffold { x, z, angle (along the wall), nx, nz (away from it), base, levels (finished), part (of the next one, 0 to 1), hp, state: 'up' | 'packing' | 'gone' }
// Events: 'scaffold' { scaffold } a level more or less, 'toppled' { scaffold, actor }
import { SCAFFOLD } from '../config.js';

export function createScaffolds({ registry, terrain, paths, inside, events }) {
  let serial = 0; const list = [], { length, depth, level } = SCAFFOLD;
  const top = (c) => c.base + c.levels * level;

  // Room for one against a building, as near as can be to a point of it: { x, z, angle, nx, nz } or null
  function room(s, near, open = () => true) {
    const spots = [];
    for (const f of s.footprint) for (let i = 0, j = f.length - 2; i < f.length; j = i, i += 2) {
      const dx = f[i] - f[j], dz = f[i + 1] - f[j + 1], l = Math.hypot(dx, dz), n = Math.max(1, Math.round(l / 3)); if (l < 1.5) continue;
      for (let q = 0; q < n; q++) { const t = (q + 0.5) / n, x = f[j] + dx * t, z = f[j + 1] + dz * t; spots.push([Math.hypot(x - near.x, z - near.z), x, z, dx / l, dz / l]); }
    }
    spots.sort((a, b) => a[0] - b[0]);
    for (const [, x, z, tx, tz] of spots.slice(0, 80)) for (const side of [1, -1]) {
      const nx = -tz * side, nz = tx * side; if (registry.distanceTo(s, x + nx * 0.6, z + nz * 0.6) <= 0) continue;
      const off = 0.7 + depth / 2, c = { x: x + nx * off, z: z + nz * off, angle: Math.atan2(tz, tx), nx, nz }; let clear = true, lo = Infinity, hi = -Infinity;
      for (const [u, v] of [[0, 0], [-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5], [0, 1.4]]) {
        const px = c.x + tx * u * length + nx * v * depth, pz = c.z + tz * u * length + nz * v * depth, y = terrain.heightAt(px, pz); lo = Math.min(lo, y); hi = Math.max(hi, y);
        if (!clear || !inside(px, pz) || registry.nearest(px, pz, 0.35)) { clear = false; break; }
      }
      const ground = clear && hi - lo < 2.2 && paths.free(c.x + nx * 2.5, c.z + nz * 2.5, 3); if (ground && open(c, ground)) return c;
    }
    return null;
  }
  function add(spot) { const c = { id: ++serial, ...spot, base: terrain.heightAt(spot.x, spot.z), levels: 0, part: 0, hp: SCAFFOLD.hits, state: 'up', packing: 0, riders: new Set() }; list.push(c); return c; }
  function raise(c, by) { c.part += by; if (c.part >= 1) { c.part = 0; c.levels++; events.emit('scaffold', { scaffold: c }); } }
  // A point on it: u metres along the wall from the middle, v away from the wall
  const spot = (c, u, v = 0) => ({ x: c.x + Math.cos(c.angle) * u + c.nx * v, z: c.z + Math.sin(c.angle) * u + c.nz * v });

  function topple(c, actor) {
    if (c.state === 'gone') return; c.state = 'gone'; list.splice(list.indexOf(c), 1); events.emit('toppled', { scaffold: c, actor });
    for (const npc of [...c.riders]) { npc.mover.fling(c.nx + (Math.random() - 0.5), c.nz + (Math.random() - 0.5), 6, 3); npc.onFlung(); } c.riders.clear();
  }
  // Distance along a unit ray to the nearest one, for rockets and pickaxes: { scaffold, t, point } or null
  function raycast(o, d, max) {
    let best = null;
    for (const c of list) {
      const h = c.levels * level + c.part * level; if (h < 0.3) continue; const ca = Math.cos(c.angle), sa = Math.sin(c.angle), ox = o.x - c.x, oz = o.z - c.z; let t0 = 0, t1 = best?.t ?? max;
      for (const [p, q, lo, hi] of [[ox * ca + oz * sa, d.x * ca + d.z * sa, -length / 2, length / 2], [ox * c.nx + oz * c.nz, d.x * c.nx + d.z * c.nz, -depth / 2, depth / 2], [o.y - c.base, d.y, 0, h + 1]]) {
        if (Math.abs(q) < 1e-9) { if (p < lo || p > hi) t1 = -1; continue; } const a = (lo - p) / q, b = (hi - p) / q; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
      }
      if (t0 <= t1) best = { scaffold: c, t: t0, point: { x: o.x + d.x * t0, y: o.y + d.y * t0, z: o.z + d.z * t0 } };
    }
    return best;
  }
  const hit = (c, actor) => { if (--c.hp <= 0) topple(c, actor); };
  events.on('explosion', ({ at, radius, actor }) => { for (const c of [...list]) if (Math.hypot(at.x - c.x, at.z - c.z, Math.max(0, c.base - at.y, at.y - top(c))) < radius + length / 2) topple(c, actor); });

  events.on('demolished', ({ structure, actor }) => { for (const c of [...list]) if (registry.distanceTo(structure, c.x, c.z) < 3) topple(c, actor); });

  function update(dt) {
    for (const c of [...list]) if (c.state === 'packing' && !c.riders.size) { // taken down from the top once everybody is off
      c.packing += dt / SCAFFOLD.pack; if (c.packing < 1) continue; c.packing = 0; c.part = 0;
      if (c.levels > 0) { c.levels--; events.emit('scaffold', { scaffold: c }); } else { c.state = 'gone'; list.splice(list.indexOf(c), 1); }
    }
  }
  return { list, room, add, raise, spot, top, hit, topple, raycast, update };
}
