// The way through a building on foot, over its own cells: in by openings and holes where there are any, else through a wall or floor, as if by a door or the stairs.
const WALL = 7, HANG = 7; // what it costs to pass a standing cell, and to climb where there is only open air, in steps
let cost = new Float32Array(0), from = new Int32Array(0), mark = new Uint32Array(0), done = new Uint32Array(0), stamp = 0;

export const middleOf = (g, k) => { const r = k % g.layer, iu = r % g.nu; return [iu, (r - iu) / g.nu, (k / g.layer) | 0]; };
// Where somebody stands who is in cell k
export function standIn(g, k, terrain) { const [iu, iv, iy] = middleOf(g, k), u = g.u0 + (iu + 0.5) * g.c, v = g.v0 + (iv + 0.5) * g.c, x = g.cx + u * g.ca - v * g.sa, z = g.cz + u * g.sa + v * g.ca; return { x, y: Math.max(terrain.heightAt(x, z), g.y0 + iy * g.c), z }; }
// The cell of a place, the nearest at the edge for one outside
export function cellAt(g, { x, y, z }) { const dx = x - g.cx, dz = z - g.cz, f = (v, n) => Math.max(0, Math.min(n - 1, Math.floor(v / g.c))); return f(dx * g.ca + dz * g.sa - g.u0, g.nu) + g.nu * f(-dx * g.sa + dz * g.ca - g.v0, g.nv) + g.layer * f(y + 0.3 - g.y0, g.ny); }

// Cells from a to one within reach metres of goal { x, y, z }, or null. limit: cells to look at
export function wayIn(g, a, goal, reach, limit = 60000) {
  if (cost.length < g.n) { cost = new Float32Array(g.n); from = new Int32Array(g.n); mark = new Uint32Array(g.n); done = new Uint32Array(g.n); stamp = 0; } stamp++;
  const dx = goal.x - g.cx, dz = goal.z - g.cz, gu = (dx * g.ca + dz * g.sa - g.u0) / g.c - 0.5, gv = (-dx * g.sa + dz * g.ca - g.v0) / g.c - 0.5, gy = (goal.y - 1 - g.y0) / g.c - 0.5, near = reach / g.c, { nu, nv, ny, layer, hp, inner } = g;
  const off = (k) => { const r = k % layer, iu = r % nu; return Math.hypot(iu - gu, (r - iu) / nu - gv, ((k / layer) | 0) - gy); }, solid = (k) => k < g.n && hp[k] > 1, under = (k) => g.y0 + (((k / layer) | 0) + 0.6) * g.c < g.ground[k % layer];
  const heap = [], F = [], push = (k, f) => { let i = heap.length; heap.push(k); F.push(f); while (i) { const p = (i - 1) >> 1; if (F[p] <= f) break; heap[i] = heap[p]; F[i] = F[p]; i = p; } heap[i] = k; F[i] = f; };
  const pop = () => { const k = heap[0], x = heap.pop(), f = F.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && F[c + 1] < F[c]) c++; if (F[c] >= f) break; heap[i] = heap[c]; F[i] = F[c]; i = c; } heap[i] = x; F[i] = f; } return k; };
  while (under(a) && a + layer < g.n) a += layer; // not below the ground
  cost[a] = 0; mark[a] = stamp; from[a] = -1; push(a, off(a) * 1.5);
  while (heap.length && limit--) {
    const k = pop(); if (done[k] === stamp) continue; done[k] = stamp;
    if (off(k) <= near && !solid(k)) { const out = []; for (let q = k; q >= 0; q = from[q]) out.push(q); return out.reverse(); }
    const r = k % layer, iu = r % nu, iv = (r - iu) / nu, iy = (k / layer) | 0;
    for (const [q, ok, up] of [[k - 1, iu > 0, 0], [k + 1, iu < nu - 1, 0], [k - nu, iv > 0, 0], [k + nu, iv < nv - 1, 0], [k - layer, iy > 0, 1], [k + layer, iy < ny - 1, 1]]) {
      if (!ok || done[q] === stamp || under(q)) continue; const open = !inner[q] && !hp[q], floor = q < layer || solid(q - layer) || under(q - layer);
      const c = cost[k] + (up ? 2 : 1) + (solid(q) ? WALL : 0) + (solid(q + layer) && !up ? WALL * 0.5 : 0) + (floor ? 0 : open ? HANG : 0.8); if (mark[q] === stamp && cost[q] <= c) continue;
      mark[q] = stamp; cost[q] = c; from[q] = k; push(q, c + off(q) * 1.5);
    }
  }
  return null;
}
