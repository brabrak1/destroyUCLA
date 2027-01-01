// What bodies bump into and stand on: the real ground, and the standing cells of structures.
import { PLAYER } from '../config.js';
import { cellBox, raycastGrid, toLocal, toWorld } from './voxels.js';

export function createCollision(registry, terrain, trees = null) {
  const found = [], box = [];

  function eachCell(g, u, v, r, y0, y1, fn) {
    const c = g.c, a = Math.max(0, Math.floor((u - r - g.u0) / c - 0.25)), b = Math.min(g.nu - 1, Math.floor((u + r - g.u0) / c + 0.25));
    const d = Math.max(0, Math.floor((v - r - g.v0) / c - 0.25)), e = Math.min(g.nv - 1, Math.floor((v + r - g.v0) / c + 0.25));
    const f = Math.max(0, Math.floor((y0 - g.y0) / c - 0.25)), h = Math.min(g.ny - 1, Math.floor((y1 - g.y0) / c + 0.25));
    for (let iy = f; iy <= h; iy++) for (let iv = d; iv <= e; iv++) for (let iu = a; iu <= b; iu++) {
      const k = iu + g.nu * iv + g.layer * iy;
      if (g.hp[k] > 1) fn(cellBox(g, k, box));
    }
  }

  // Pushes an upright body (circle r, from y0 to y1) out of walls and tree trunks
  function resolve(x, z, r, y0, y1, only = null) { // only: the structures that count; trees then do not
    for (const s of registry.near(x, z, r + 0.5, found)) {
      if (only && !only(s)) continue; if (y1 < s.box.y0 || y0 > s.box.y1) continue;
      const g = registry.ensureGrid(s); let [u, v] = toLocal(g, x, z), moved = false;
      for (let pass = 0; pass < 4; pass++) {
        let deep = 1e-4, pu = 0, pv = 0; // the deepest overlap first, so bodies slide along walls
        eachCell(g, u, v, r, y0, y1, (b) => {
          if (b[3] <= y0 || b[2] >= y1) return;
          const nu = Math.max(b[0], Math.min(b[1], u)), nv = Math.max(b[4], Math.min(b[5], v)), du = u - nu, dv = v - nv, d = Math.hypot(du, dv);
          if (d >= r) return;
          if (d > 1e-6) { if (r - d > deep) { deep = r - d; pu = (du / d) * deep; pv = (dv / d) * deep; } return; }
          const w = [u - b[0], b[1] - u, v - b[4], b[5] - v], m = Math.min(...w), q = m + r; // middle inside: out by the nearest side
          if (q > deep) { deep = q; pu = m === w[0] ? -q : m === w[1] ? q : 0; pv = pu ? 0 : m === w[2] ? -q : q; }
        });
        if (!pu && !pv) break;
        u += pu; v += pv; moved = true;
      }
      if (moved) [x, z] = toWorld(g, u, v);
    }
    if (trees && !only) ({ x, z } = trees.resolve(x, z, r, y0));
    return { x, z };
  }

  // The highest thing to stand on that is at most a step above the feet
  function floorAt(x, z, feet, step = PLAYER.step) {
    let best = terrain.heightAt(x, z);
    for (const s of registry.near(x, z, 0.5, found)) {
      if (feet + step < s.box.y0) continue;
      const g = registry.ensureGrid(s), [u, v] = toLocal(g, x, z), iu = Math.floor((u - g.u0) / g.c), iv = Math.floor((v - g.v0) / g.c);
      for (let a = iu - 1; a <= iu + 1; a++) for (let b = iv - 1; b <= iv + 1; b++) {
        if (a < 0 || b < 0 || a >= g.nu || b >= g.nv) continue;
        for (let iy = Math.min(g.ny - 1, Math.floor((feet + step - g.y0) / g.c)); iy >= 0; iy--) {
          const k = a + g.nu * b + g.layer * iy;
          if (g.y0 + (iy + 1.3) * g.c < best) break;
          if (g.hp[k] < 2) continue;
          cellBox(g, k, box);
          if (box[3] > feet + step || u < box[0] - 0.15 || u > box[1] + 0.15 || v < box[4] - 0.15 || v > box[5] + 0.15) continue;
          if (box[3] > best) best = box[3];
          break;
        }
      }
    }
    return best;
  }
  function ceilingAt(x, z, head) {
    let low = Infinity;
    for (const s of registry.near(x, z, 0.5, found)) {
      const g = registry.ensureGrid(s), [u, v] = toLocal(g, x, z);
      eachCell(g, u, v, 0.15, head - 0.3, head + 1.2, (b) => { if (b[2] >= head - 0.3 && b[2] < low && u > b[0] - 0.15 && u < b[1] + 0.15 && v > b[4] - 0.15 && v < b[5] + 0.15) low = b[2]; });
    }
    return low;
  }

  // First thing along a unit ray: { t, point, structure, cell } (structure null = the ground) or null
  function raycast(o, d, max, ghosts = false) {
    const hits = [];
    for (const s of registry.list) {
      const b = s.box; let t0 = 0, t1 = max;
      for (const [p, q, lo, hi] of [[o.x, d.x, b.x0, b.x1], [o.y, d.y, b.y0, b.y1], [o.z, d.z, b.z0, b.z1]]) {
        if (Math.abs(q) < 1e-9) { if (p < lo - 0.3 || p > hi + 0.3) t1 = -1; continue; }
        let a = (lo - 0.3 - p) / q, c = (hi + 0.3 - p) / q; if (a > c) [a, c] = [c, a];
        t0 = Math.max(t0, a); t1 = Math.min(t1, c);
      }
      if (t0 <= t1) hits.push([t0, s]);
    }
    hits.sort((a, b) => a[0] - b[0]);
    let best = terrain.raycast(o, d, max), structure = null, cell = -1;
    for (const [t, s] of hits) {
      if (t > best) break;
      const h = raycastGrid(registry.ensureGrid(s), o, d, Math.min(max, best), ghosts);
      if (h && h.t < best) { best = h.t; structure = s; cell = h.k; }
    }
    return best === Infinity ? null : { t: best, structure, cell, point: { x: o.x + d.x * best, y: o.y + d.y * best, z: o.z + d.z * best } };
  }
  // Where a body put down at x, z stands: on paving or steps laid over the ground, not sunk into them
  const standAt = (x, z) => floorAt(x, z, terrain.heightAt(x, z) + 0.6);

  return { resolve, floorAt, standAt, ceilingAt, raycast };
}
