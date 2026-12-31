// What stands in a building's rooms. Works from the cells alone, so it suits hand-made interiors as well as standard ones,
// and always gives the same furniture for the same building. No drawing here: render/furniture.js does that.
//   furnish(structure) => [{ prop, k, see, u, y, v, turn, tint }]   k: the cell it stands on (or hangs from); see: the air it is in; turn: quarter turns; tint: 0..1
import { KITS, PROPS } from './kits/index.js';

const hash = (t) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };
const random = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// The open floor of every level, cut into rectangles: { iu, iv, w, d, iy, h } in cells
function rooms(g, most) {
  const out = [], { nu, nv, ny, layer, hp, inner } = g, used = new Uint8Array(layer), open = new Uint8Array(layer), across = new Uint16Array(layer), along = new Uint16Array(layer), free = (iu, iv) => open[iu + nu * iv] === 1 && !used[iu + nu * iv], door = 3.1 / g.c;
  const runs = (into, a, b, da, db) => { for (let j = 0; j < b; j++) for (let i = 0, n = 0; i <= a; i++) { if (i < a && open[i * da + j * db]) n++; else { for (let q = i - n; q < i; q++) into[q * da + j * db] = n; n = 0; } } }; // how long the open stretch through each cell is
  for (let iy = 1; iy < ny - 1; iy++) {
    used.fill(0); let any = false;
    for (let r = 0; r < layer; r++) { const k = r + layer * iy; open[r] = inner[k] === 1 && hp[k] === 0 && inner[k + layer] === 1 && hp[k + layer] === 0 && hp[k - layer] > 0 && g.ground[r] < g.y0 + iy * g.c + 0.8 ? 1 : 0; if (open[r]) any = true; }
    if (!any) continue; runs(across, nu, nv, 1, nu); runs(along, nv, nu, nu, 1);
    for (let r = nu; r < layer - nu; r++) if (open[r] && ((across[r] <= door && across[r - nu] > across[r] && across[r + nu] > across[r]) || (along[r] <= door && along[r - 1] > along[r] && along[r + 1] > along[r]))) used[r] = 1; // doorways belong to no room
    for (let iv = 0; iv < nv; iv++) for (let iu = 0; iu < nu; iu++) {
      if (!free(iu, iv)) continue; let w = 1, d = 1; while (w < most && iu + w < nu && free(iu + w, iv)) w++;
      grow: while (d < most && iv + d < nv) { for (let i = 0; i < w; i++) if (!free(iu + i, iv + d)) break grow; d++; }
      for (let j = 0; j < d; j++) used.fill(1, iu + nu * (iv + j), iu + nu * (iv + j) + w);
      if (Math.min(w, d) * g.c < 1.9 || w * d * g.c * g.c < 5) continue;
      let h = 2; const mid = iu + (w >> 1) + nu * (iv + (d >> 1)); while (iy + h < ny && inner[mid + layer * (iy + h)] === 1 && hp[mid + layer * (iy + h)] === 0) h++;
      out.push({ iu, iv, w, d, iy, h, roofed: iy + h < ny && hp[mid + layer * (iy + h)] > 0 });
    }
  }
  return out;
}

export function furnish(s) {
  const g = s.grid, plan = KITS[s.kit]; if (!g || !plan) return [];
  const out = [], seed = hash(s.id);
  for (const [i, r] of rooms(g, Math.round((plan.layout.most ?? 14) / g.c)).entries()) plan.furnish(space(g, r, out, random(seed + i * 7919)));
  return out;
}

const Q = 0.5; // metres: how finely a room's floor is shared out
function space(g, r, out, rnd) {
  const U = r.w * g.c, V = r.d * g.c, u0 = g.u0 + r.iu * g.c, v0 = g.v0 + r.iv * g.c, y = g.y0 + r.iy * g.c, nu = Math.floor(U / Q), nv = Math.floor(V / Q), full = new Uint8Array(nu * nv);
  const cell = (u, v, up) => Math.floor((u - g.u0) / g.c) + g.nu * Math.floor((v - g.v0) / g.c) + g.layer * (r.iy + up), solid = (u, v) => g.hp[cell(u, v, 0)] > 0 && g.hp[cell(u, v, 1)] > 0;
  const area = (cu, cv, w, d) => [Math.max(0, Math.round((cu - w / 2) / Q)), Math.min(nu, Math.round((cu + w / 2) / Q)), Math.max(0, Math.round((cv - d / 2) / Q)), Math.min(nv, Math.round((cv + d / 2) / Q))];
  const taken = (b) => { for (let j = b[2]; j < b[3]; j++) for (let i = b[0]; i < b[1]; i++) if (full[i + nu * j]) return true; return false; }, take = (b) => { for (let j = b[2]; j < b[3]; j++) full.fill(1, b[0] + nu * j, Math.max(b[0], b[1]) + nu * j); };
  const add = (prop, cu, cv, up, turn, k = cell(u0 + cu, v0 + cv, -1)) => out.push({ prop, k, // where the ground comes up through the lowest floor, things stand on the ground
    see: cell(u0 + cu, v0 + cv, Math.min(r.h - 1, Math.floor(up / g.c))), u: u0 + cu, y: up ? y + up : Math.max(y, g.ground[k % g.layer]), v: v0 + cv, turn, tint: rnd() });
  // side 0: the wall at low v, 1: low u, 2: high v, 3: high u; furniture on it looks into the room
  const sides = [[U, (t, o) => [t, o]], [V, (t, o) => [o, t]], [U, (t, o) => [t, V - o]], [V, (t, o) => [U - o, t]]];
  for (const [l, at] of sides) { // keep doorways clear; a wider opening is just more of the same room
    let gap = []; for (let t = g.c / 2; ; t += g.c) { const [a, b] = at(t, -0.1), wall = t >= l || solid(u0 + a, v0 + b); if (!wall) { gap.push(t); continue; } if (gap.length * g.c <= 3.1) for (const q of gap) { const [c, d] = at(q, 0.5); take(area(c, d, 1, 1)); } gap = []; if (t >= l) break; }
  }
  const hung = [];
  const R = {
    U, V, size: U * V, short: Math.min(U, V), long: Math.max(U, V), high: r.h * g.c, rnd, any: (...l) => l[Math.floor(rnd() * l.length)],
    put(prop, cu, cv, turn = 0) { const p = PROPS[prop], w = turn % 2 ? p.d : p.w, d = turn % 2 ? p.w : p.d; if (p.h > R.high || cu - w / 2 < -0.01 || cv - d / 2 < -0.01 || cu + w / 2 > U + 0.01 || cv + d / 2 > V + 0.01) return false; const b = area(cu, cv, w, d); if (!p.flat && taken(b)) return false; if (!p.flat) take(b); add(prop, cu, cv, 0, turn); return true; },
    // up to `max` of these along the walls, the emptiest-looking start chosen at random
    line(prop, max = 1, gap = 0, from = Math.floor(rnd() * 4), all = 4) { const p = PROPS[prop]; let n = 0; for (let i = 0; i < all && n < max; i++) { const side = (from + i) % 4, [l, at] = sides[side]; for (let t = p.w / 2; t + p.w / 2 <= l + 0.01 && n < max; t += n ? 0.5 : 0.5) { const [a, b] = at(t, p.d / 2 + 0.05), [e, f] = at(t - p.w / 2 + 0.1, -0.1), [m, o] = at(t + p.w / 2 - 0.1, -0.1); if (!solid(u0 + e, v0 + f) || !solid(u0 + m, v0 + o)) continue; if (R.put(prop, Math.min(Math.max(a, 0), U), Math.min(Math.max(b, 0), V), side)) { n++; t += p.w + gap - 0.5; } } } return n; },
    hang(prop, max = 1) { const p = PROPS[prop], up = p.up ?? 1.5; if (up + p.h > R.high) return; let n = 0; const from = Math.floor(rnd() * 4); for (let i = 0; i < 4 && n < max; i++) { const side = (from + i) % 4, [l, at] = sides[side]; if (l < p.w + 0.4) continue; const t = p.w / 2 + 0.2 + rnd() * (l - p.w - 0.4); if (hung.some((q) => q[0] === side && Math.abs(q[1] - t) < (q[2] + p.w) / 2 + 0.1 && up < q[4] && up + p.h > q[3])) continue; const [a, b] = at(t, 0.04), [e, f] = at(t - p.w / 2, -0.1), [m, o] = at(t + p.w / 2, -0.1), [x, z] = at(t, -0.1); if (!solid(u0 + e, v0 + f) || !solid(u0 + m, v0 + o) || !solid(u0 + x, v0 + z)) continue; add(prop, a, b, up, side, cell(u0 + x, v0 + z, 1)); hung.push([side, t, p.w, up, up + p.h]); n++; } },
    rows(prop, du, dv, turn = 0, edge = 1) { for (let v = edge + dv / 2; v <= V - edge - dv / 2 + 0.01; v += dv) for (let u = edge + du / 2; u <= U - edge - du / 2 + 0.01; u += du) R.put(prop, u, v, turn); },
    middle(prop, turn = U >= V ? 0 : 1) { return R.put(prop, U / 2, V / 2, turn); },
    lights(every = 4) { if (!r.roofed) return; const a = Math.max(1, Math.round(U / every)), b = Math.max(1, Math.round(V / every)); for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const cu = ((i + 0.5) * U) / a, cv = ((j + 0.5) * V) / b, k = cell(u0 + cu, v0 + cv, r.h); if (g.hp[k] > 0) add('light', cu, cv, R.high - 0.02, U >= V ? 0 : 1, k); } },
  };
  return R;
}
