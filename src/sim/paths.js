// Route finding for the campus characters: A* on a 2 m grid of open ground.
const C = 2;
export function createPaths(registry, terrain, inside) {
  const W = Math.floor(terrain.W / C), H = Math.floor(terrain.H / C), solid = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (!inside(terrain.x0 + (i + 0.5) * C, terrain.z0 + (j + 0.5) * C)) solid[j * W + i] = 1;
  for (const s of registry.list) if (!s.walkable) for (const f of s.footprint) { // scan-fill each outline
    let z0 = Infinity, z1 = -Infinity; for (let i = 1; i < f.length; i += 2) { z0 = Math.min(z0, f[i]); z1 = Math.max(z1, f[i]); }
    for (let j = Math.max(0, Math.floor((z0 - terrain.z0) / C)); j <= Math.min(H - 1, Math.floor((z1 - terrain.z0) / C)); j++) {
      const z = terrain.z0 + (j + 0.5) * C, xs = [];
      for (let i = 0, k = f.length - 2; i < f.length; k = i, i += 2) if (f[i + 1] > z !== f[k + 1] > z) xs.push(f[i] + ((z - f[i + 1]) * (f[k] - f[i])) / (f[k + 1] - f[i + 1]));
      xs.sort((a, b) => a - b);
      for (let n = 0; n + 1 < xs.length; n += 2) for (let i = Math.max(0, Math.floor((xs[n] - terrain.x0 - 0.8) / C)); i <= Math.min(W - 1, Math.floor((xs[n + 1] - terrain.x0 + 0.8) / C)); i++) solid[j * W + i] = 1;
    }
  }
  const hgt = new Float32Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) hgt[j * W + i] = terrain.heightAt(terrain.x0 + (i + 0.5) * C, terrain.z0 + (j + 0.5) * C);
  // Which ground is connected: cells with the same number can be walked between, by the same rules as find()
  const area = new Int32Array(W * H), todo = new Int32Array(W * H); let areas = 0;
  for (let start = 0; start < area.length; start++) if (!solid[start] && !area[start]) {
    let n = 0; todo[n++] = start; area[start] = ++areas;
    while (n) { const k = todo[--n], i = k % W, j = (k / W) | 0; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (i + di < 0 || j + dj < 0 || i + di >= W || j + dj >= H) continue; const q = k + di + dj * W; if (!solid[q] && !area[q] && Math.abs(hgt[q] - hgt[k]) <= C) { area[q] = areas; todo[n++] = q; } } }
  }
  const cost = new Float32Array(W * H), from = new Int32Array(W * H), mark = new Uint32Array(W * H), done = new Uint32Array(W * H); let stamp = 0;
  const cell = (x, z) => { const i = Math.floor((x - terrain.x0) / C), j = Math.floor((z - terrain.z0) / C); return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i; };
  const pos = (k) => ({ x: terrain.x0 + ((k % W) + 0.5) * C, z: terrain.z0 + (((k / W) | 0) + 0.5) * C });
  function free(x, z, reach = 14) { // nearest open cell
    const k = cell(x, z); if (k >= 0 && !solid[k]) return k;
    let best = -1, d = Infinity; const n = Math.ceil(reach / C), ci = Math.floor((x - terrain.x0) / C), cj = Math.floor((z - terrain.z0) / C);
    for (let j = Math.max(0, cj - n); j <= Math.min(H - 1, cj + n); j++) for (let i = Math.max(0, ci - n); i <= Math.min(W - 1, ci + n); i++) { const e = (i - ci) ** 2 + (j - cj) ** 2; if (!solid[j * W + i] && e < d) { d = e; best = j * W + i; } }
    return best;
  }
  function find(x0, z0, x1, z1, limit = 400000) {
    const a = free(x0, z0), b = free(x1, z1, 40); if (a < 0 || b < 0) return null; if (a === b) return [pos(b)]; if (area[a] !== area[b]) return null;
    stamp++; const heap = [], F = [], bi = b % W, bj = (b / W) | 0;
    const guess = (k) => Math.hypot((k % W) - bi, ((k / W) | 0) - bj);
    const push = (k, f) => { let i = heap.length; heap.push(k); F.push(f); while (i) { const p = (i - 1) >> 1; if (F[p] <= f) break; heap[i] = heap[p]; F[i] = F[p]; i = p; } heap[i] = k; F[i] = f; };
    const pop = () => { const k = heap[0], x = heap.pop(), f = F.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && F[c + 1] < F[c]) c++; if (F[c] >= f) break; heap[i] = heap[c]; F[i] = F[c]; i = c; } heap[i] = x; F[i] = f; } return k; };
    cost[a] = 0; mark[a] = stamp; from[a] = -1; push(a, guess(a));
    while (heap.length && limit--) {
      const k = pop(); if (done[k] === stamp) continue; done[k] = stamp; if (k === b) { const out = []; for (let q = b; q >= 0; q = from[q]) out.push(pos(q)); return smooth(out.reverse()); }
      const i = k % W, j = (k / W) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if ((!di && !dj) || i + di < 0 || j + dj < 0 || i + di >= W || j + dj >= H) continue;
        const q = k + di + dj * W; if (solid[q] || done[q] === stamp || (di && dj && (solid[k + di] || solid[k + dj * W]))) continue;
        const l = di && dj ? 1.414 : 1, rise = Math.abs(hgt[q] - hgt[k]) / (l * C); if (rise > 1) continue;
        const c = cost[k] + l * (1 + rise * 2); if (mark[q] === stamp && cost[q] <= c) continue;
        mark[q] = stamp; cost[q] = c; from[q] = k; push(q, c + guess(q));
      }
    }
    return null;
  }
  const smooth = (p) => p.filter((q, i) => i === 0 || i === p.length - 1 || Math.abs((p[i + 1].x - q.x) * (q.z - p[i - 1].z) - (p[i + 1].z - q.z) * (q.x - p[i - 1].x)) > 1e-6);
  const joined = (x0, z0, x1, z1) => { const a = free(x0, z0), b = free(x1, z1); return a >= 0 && b >= 0 && area[a] === area[b]; };
  return { find, joined, free: (x, z, reach) => { const k = free(x, z, reach); return k < 0 ? null : pos(k); } };
}
