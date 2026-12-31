// A structure's breakable cells, made from its own detailed mesh.
//
// The grid is turned to the building's main walls. hp holds one byte a cell:
//   0 = nothing was ever here   1 = destroyed   2..255 = standing (255 = undamaged)
// Every surface point p with normal n belongs to the cell holding p - n * PUSH.
// The cut shader (render/materials.js) uses the same rule, so what is drawn, what
// can be hit and what blocks walking always agree.
// Inside the shell, floors and partition walls are filled in, so a hole shows rooms.
import { CELL, FOUNDATION } from '../config.js';
import { kitOf, layout } from './layouts.js';

export const PUSH = 0.2;
const LO = 40, HI = 200; // clip codes: (offset in cells + 0.25) * 160
const pack = (r, g, b) => (Math.min(31, r * 31.5) << 11) | (Math.min(63, g * 63.5) << 5) | Math.min(31, b * 31.5);

export function buildGrid(s, terrain) {
  const { x: cx, z: cz, angle } = s.place, ca = Math.cos(angle), sa = Math.sin(angle);
  const P = s.tris.position, N = s.tris.normal, C = s.tris.color, count = P.length / 9;
  // local coordinates: u along the main wall, v across it
  let u0 = Infinity, v0 = Infinity, y0 = Infinity, u1 = -Infinity, v1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < P.length; i += 3) {
    const dx = P[i] - cx, dz = P[i + 2] - cz, u = dx * ca + dz * sa, v = -dx * sa + dz * ca, y = P[i + 1];
    if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  let c = s.landmark ? CELL.landmark : CELL.normal;
  if (((u1 - u0) * (v1 - v0) * (y1 - y0)) / c ** 3 > CELL.largeAt) c = CELL.large;
  u0 -= 0.02 + c; v0 -= 0.02 + c; y0 -= 0.02;
  const nu = Math.ceil((u1 - u0) / c) + 1, nv = Math.ceil((v1 - v0) / c) + 1, ny = Math.ceil((y1 - y0) / c) + 1;
  const layer = nu * nv, n = layer * ny;
  const hp = new Uint8Array(n), color = new Uint16Array(n), clip = new Uint8Array(n * 6).fill(255), ext = new Uint8Array(n * 6).fill(255), skin = new Uint8Array(n), votes = new Float32Array(n), inmost = new Uint8Array(n * 6).fill(255); // 255 = nothing yet

  // 1. the shell: sample every triangle closely enough to touch every cell it crosses
  const step = c * 0.42;
  for (let t = 0; t < count; t++) {
    const o = t * 9, nx = N[o], nyy = N[o + 1], nz = N[o + 2], nu_ = nx * ca + nz * sa, nv_ = -nx * sa + nz * ca;
    const L = (k) => { const dx = P[o + k] - cx, dz = P[o + k + 2] - cz; return [dx * ca + dz * sa, P[o + k + 1], -dx * sa + dz * ca]; };
    const a = L(0), b = L(3), d = L(6);
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const l = Math.max(Math.hypot(...e1), Math.hypot(...e2), Math.hypot(e1[0] - e2[0], e1[1] - e2[1], e1[2] - e2[2]));
    const area = Math.hypot(e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]);
    const m = Math.max(1, Math.ceil(l / step)), share = (area / ((m + 1) * (m + 2))) * (Math.abs(nyy) > 0.7 ? 0.25 : 1), col = pack(C[o], C[o + 1], C[o + 2]);
    const au = Math.abs(nu_), ay = Math.abs(nyy), av = Math.abs(nv_), axis = ay >= au && ay >= av ? 1 : au >= av ? 0 : 2;
    const positive = (axis === 0 ? nu_ : axis === 1 ? nyy : nv_) > 0;
    for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) {
      const f = i / m, g = j / m;
      const p = [a[0] + e1[0] * f + e2[0] * g, a[1] + e1[1] * f + e2[1] * g, a[2] + e1[2] * f + e2[2] * g];
      const w0 = 1 / 3 - f, w1 = 1 / 3 - g, dx = e1[0] * w0 + e2[0] * w1, dy = e1[1] * w0 + e2[1] * w1, dz = e1[2] * w0 + e2[2] * w1, far = Math.hypot(dx, dy, dz);
      if (far > 0.004) { p[0] += (dx / far) * 0.002; p[1] += (dy / far) * 0.002; p[2] += (dz / far) * 0.002; } // just inside its own edges, or an edge right on a cell line makes a cell with nothing in it
      const iu = Math.floor((p[0] - nu_ * PUSH - u0) / c), iy = Math.floor((p[1] - nyy * PUSH - y0) / c), iv = Math.floor((p[2] - nv_ * PUSH - v0) / c);
      if (iu < 0 || iv < 0 || iy < 0 || iu >= nu || iv >= nv || iy >= ny) continue;
      const k = iu + nu * iv + layer * iy;
      if (color[k] === col) votes[k] += share; else if ((votes[k] -= share) < 0) { color[k] = col; votes[k] = -votes[k]; } // the material with the most surface names the block
      hp[k] = 255;
      // the cell only reaches as far as the surface that faces out of it
      const at = axis === 0 ? (p[0] - u0) / c - iu : axis === 1 ? (p[1] - y0) / c - iy : (p[2] - v0) / c - iv;
      const code = Math.max(0, Math.min(250, Math.round((at + 0.25) * 160))), q = k * 6 + axis * 2 + (positive ? 1 : 0);
      for (let a = 0; a < 3; a++) { // how much of the cell the surface really fills
        const w = Math.max(LO, Math.min(HI, Math.round(((a === 0 ? (p[0] - u0) / c - iu : a === 1 ? (p[1] - y0) / c - iy : (p[2] - v0) / c - iv) + 0.25) * 160))), e = k * 6 + a * 2;
        if (ext[e] === 255) ext[e] = ext[e + 1] = w; else { if (w < ext[e]) ext[e] = w; if (w > ext[e + 1]) ext[e + 1] = w; }
      }
      if (inmost[q] === 255 || (positive ? code < inmost[q] : code > inmost[q])) inmost[q] = code;
      if (clip[q] === 255 || (positive ? code > clip[q] : code < clip[q])) clip[q] = code;
    }
  }
  for (let q = 0; q < n * 6; q++) if (inmost[q] !== 255) { const k = (q / 6) | 0; skin[k] = Math.max(skin[k], Math.abs(clip[q] - inmost[q])); } // how far windows are set back in this cell
  // 2. what is inside: everything the open air cannot reach from the sides or above
  const open = new Uint8Array(n), stack = new Int32Array(n);
  let top = 0;
  const visit = (k) => { if (!open[k] && !hp[k]) { open[k] = 1; stack[top++] = k; } };
  for (let iy = 0; iy < ny; iy++) {
    for (let iu = 0; iu < nu; iu++) { visit(iu + layer * iy); visit(iu + nu * (nv - 1) + layer * iy); }
    for (let iv = 0; iv < nv; iv++) { visit(nu * iv + layer * iy); visit(nu - 1 + nu * iv + layer * iy); }
  }
  for (let k = layer * (ny - 1); k < n; k++) visit(k);
  while (top) {
    const k = stack[--top], r = k % layer, iu = r % nu, iv = (r / nu) | 0;
    if (iu > 0) visit(k - 1); if (iu < nu - 1) visit(k + 1);
    if (iv > 0) visit(k - nu); if (iv < nv - 1) visit(k + nu);
    if (k >= layer) visit(k - layer); if (k < n - layer) visit(k + layer);
  }
  // Surveyed buildings: everything under a measured roof is inside, even if a seam lets air in
  if (!s.landmark && s.parts?.length) {
    const roof = new Float32Array(layer).fill(-Infinity);
    for (const p of s.parts) for (let iv = 0; iv < nv; iv++) {
      const v = v0 + (iv + 0.5) * c, xs = [];
      for (const r of p.rings) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > v !== r[j + 1] > v) xs.push(r[i] + ((v - r[i + 1]) * (r[j] - r[i])) / (r[j + 1] - r[i + 1]));
      xs.sort((a, b) => a - b);
      for (let q = 0; q + 1 < xs.length; q += 2) for (let iu = Math.max(0, Math.ceil((xs[q] - u0) / c - 0.5)); iu < nu && u0 + (iu + 0.5) * c < xs[q + 1]; iu++) roof[iu + nu * iv] = Math.max(roof[iu + nu * iv], p.top);
    }
    for (let k = 0; k < n; k++) if (open[k] && y0 + (((k / layer) | 0) + 1) * c < roof[k % layer]) open[k] = 0;
  }
  // Towards open air a cell ends where its surface ends: a stair riser, the top of a wall, the side of a window frame
  const next = [1, layer, nu];
  for (let k = 0; k < n; k++) if (hp[k]) for (let a = 0; a < 3; a++) {
    const q = k * 6 + a * 2, i = a === 0 ? k % nu : a === 1 ? (k / layer) | 0 : ((k % layer) / nu) | 0, m = a === 0 ? nu : a === 1 ? ny : nv;
    if (clip[q] === 255 && i > 0 && a !== 1 && open[k - next[a]]) clip[q] = ext[q];
    if (clip[q + 1] === 255 && (i === m - 1 || open[k + next[a]])) clip[q + 1] = ext[q + 1];
  }
  for (let k = 0; k < n; k++) for (let a = 0; a < 3; a++) {
    const q = k * 6 + a * 2;
    if (clip[q] === 255) clip[q] = LO;
    if (clip[q + 1] === 255) clip[q + 1] = HI;
    if (clip[q + 1] - clip[q] < 12) { const m = (clip[q] + clip[q + 1]) >> 1; clip[q] = Math.max(0, m - 8); clip[q + 1] = m + 8; } // thin things keep some thickness
  }
  const plan = s.interior ? readPlan(s.interior, { u0, v0, y0, c, nu, nv, ny, layer, n }) : null;
  const kit = kitOf(s.kit), base = kit ?? kitOf('office'), own = s.interior, fc = pack(...(own?.floorColor ?? base.floor)), wc = pack(...(own?.wallColor ?? base.wall)), band = kit ? pack(...kit.band) : wc;
  // 3. the ground: cells under it hold everything up and cannot be dug out
  const ground = new Float32Array(layer);
  for (let iv = 0; iv < nv; iv++) for (let iu = 0; iu < nu; iu++) {
    const u = u0 + (iu + 0.5) * c, v = v0 + (iv + 0.5) * c;
    ground[iu + nu * iv] = terrain.heightAt(cx + u * ca - v * sa, cz + u * sa + v * ca);
  }
  // The ground floor lies on the higher side of the slope, so the hill does not fill it; lower where the roof would leave no room to stand
  const under = [], tops = []; for (let r = 0; r < layer; r++) { let top = 0; for (let k = r + layer; k < n - layer; k += layer) if (!hp[k] && !open[k]) top = (k / layer) | 0; if (top) { under.push(ground[r]); tops.push(top); } }
  under.sort((a, b) => a - b); let from = 0;
  if (!plan) for (const q of [0.97, 0.75, 0.5, 0.25]) { from = under.length ? Math.max(0, Math.round((under[Math.floor(under.length * q)] - y0) / c)) : 0; if (tops.filter((t) => t >= from + 2).length > tops.length * 0.7) break; }
  const rooms = plan ? null : layout(base, { nu, nv, ny, c, from });
  const inner = new Uint8Array(n); // 1 = air inside, 2 = a floor or partition: drawn only once a hole shows it
  let total = 0, footing = 0;
  const anchors = [], segU = Math.ceil(nu / 4), segV = Math.ceil(nv / 4), segY = Math.ceil(ny / 4);
  const segTotal = new Uint8Array(segU * segV * segY);
  for (let iy = 0, k = 0; iy < ny; iy++) for (let iv = 0; iv < nv; iv++) for (let iu = 0; iu < nu; iu++, k++) {
    if (!hp[k] && !open[k]) {
      inner[k] = 1;
      const what = plan ? plan[k] : rooms(iu, iv, iy);
      if (what) { hp[k] = 255; color[k] = what === 1 ? fc : iy > 0 && (plan ? plan[k - layer] : rooms(iu, iv, iy - 1)) === 1 ? band : wc; }
    }
    if (inner[k] && hp[k]) inner[k] = 2;
    if (!hp[k]) continue;
    const g = ground[iu + nu * iv];
    if (y0 + (iy + 0.5) * c < g + 0.35 || iy === 0) anchors.push(k);
    if (y0 + (iy + 1) * c > g + 0.05) { total++; if (y0 + (iy + 0.5) * c < g + FOUNDATION.height) footing++; segTotal[(iu >> 2) + segU * ((iv >> 2) + segV * (iy >> 2))]++; }
  }
  return {
    u0, v0, y0, c, nu, nv, ny, layer, n, ca, sa, cx, cz, hp, color, clip, skin, inner, plaster: wc, ground, total, footing, anchors: Int32Array.from(anchors),
    segU, segV, segTotal, segAlive: segTotal.slice(), offset: -1,
  };
}

// A building's own floors and inside walls, in its local metres (y absolute), instead of the usual 4 m floors and 8 m rooms:
//   { floors: [y], walls: [[u0, v0, u1, v1, y0, y1]], columns: [[u, v, y0, y1]], halls: [[u0, v0, u1, v1, y0, y1]], floorColor, wallColor }
// floors: slab tops, one cell thick, across the whole inside. halls: tall spaces no floor crosses. walls and columns may stand
// in halls. y0 / y1 may be left out for full height. Colours are [r, g, b], 0..1 linear. Doorways are gaps between wall pieces.
function readPlan(P, g) {
  const out = new Uint8Array(g.n), at = (x, o) => Math.floor((x - o) / g.c), within = (i, n) => i >= 0 && i < n;
  const rows = (a, b) => [Math.max(0, a === undefined ? 0 : at(a + 0.01, g.y0)), Math.min(g.ny - 1, b === undefined ? g.ny - 1 : at(b - 0.01, g.y0))];
  for (const y of P.floors ?? []) { const iy = at(y - 0.01, g.y0); if (within(iy, g.ny)) out.fill(1, iy * g.layer, (iy + 1) * g.layer); }
  for (const [a, b, d, e, lo, hi] of P.halls ?? []) { const [r0, r1] = rows(lo, hi); for (let iy = r0; iy <= r1; iy++) for (let iv = Math.max(0, at(b, g.v0)); iv <= Math.min(g.nv - 1, at(e, g.v0)); iv++) for (let iu = Math.max(0, at(a, g.u0)); iu <= Math.min(g.nu - 1, at(d, g.u0)); iu++) out[iu + g.nu * iv + g.layer * iy] = 0; }
  const post = (iu, iv, r0, r1) => { if (within(iu, g.nu) && within(iv, g.nv)) for (let iy = r0; iy <= r1; iy++) { const k = iu + g.nu * iv + g.layer * iy; if (!out[k]) out[k] = 2; } };
  for (const [a, b, d, e, lo, hi] of P.walls ?? []) {
    const [r0, r1] = rows(lo, hi), m = Math.max(1, Math.ceil(Math.hypot(d - a, e - b) / (g.c * 0.5))); let pu = null, pv = null;
    for (let i = 0; i <= m; i++) { const iu = at(a + ((d - a) * i) / m, g.u0), iv = at(b + ((e - b) * i) / m, g.v0); if (pu !== null && iu !== pu && iv !== pv) post(pu, iv, r0, r1); post(iu, iv, r0, r1); pu = iu; pv = iv; }
  }
  for (const [u, v, lo, hi] of P.columns ?? []) post(at(u, g.u0), at(v, g.v0), ...rows(lo, hi));
  return out;
}

export const toLocal = (g, x, z) => { const dx = x - g.cx, dz = z - g.cz; return [dx * g.ca + dz * g.sa, -dx * g.sa + dz * g.ca]; };
export const toWorld = (g, u, v) => [g.cx + u * g.ca - v * g.sa, g.cz + u * g.sa + v * g.ca];
export const segmentOf = (g, k) => { const r = k % g.layer; return ((r % g.nu) >> 2) + g.segU * ((((r / g.nu) | 0) >> 2) + g.segV * (((k / g.layer) | 0) >> 2)); };
// On the ground floor, see FOUNDATION; grid.footing counts them
export const isFooting = (g, k) => g.y0 + (((k / g.layer) | 0) + 0.5) * g.c < g.ground[k % g.layer] + FOUNDATION.height;
// Share of a structure's life that is gone, 0 to 1: its missing blocks, and more for those of the ground floor
export const lifeLost = ({ cells: c, grid: g }) => (c.total ? 1 - (1 - c.missing / c.total) * (1 - (g?.footing ? (FOUNDATION.share * c.footing) / g.footing : 0)) : 0);
// A fresh copy of undamaged cells. Only what play changes is copied, the rest is shared
export const copyGrid = (g) => ({ ...g, hp: g.hp.slice(), segAlive: g.segTotal.slice(), offset: -1 });
// Fingerprints, to tell whether two copies of a structure are the same: stateOf of what is broken or hurt, shapeOf of which cells there are at all
const mix = (h, n) => Math.imul(h ^ n, 16777619) >>> 0;
export function stateOf({ hp, n }) { let h = 2166136261; for (let k = 0; k < n; k++) { const v = hp[k]; if (v && v !== 255) h = mix(mix(h, k), v); } return h; }
export function shapeOf(g) { if (g.shape === undefined) { let h = mix(2166136261, g.n); for (let k = 0; k < g.n; k++) if (g.hp[k]) h = mix(h, k); g.shape = h; } return g.shape; }
// Under the ground: never destroyed, never counted
export const buried = (g, k) => g.y0 + (((k / g.layer) | 0) + 1) * g.c <= g.ground[k % g.layer] + 0.05;

// The solid part of a cell in local metres: [u0, u1, y0, y1, v0, v1]
export function cellBox(g, k, out = []) {
  const r = k % g.layer, i = [r % g.nu, (k / g.layer) | 0, (r / g.nu) | 0], o = [g.u0, g.y0, g.v0];
  for (let a = 0; a < 3; a++) {
    out[a * 2] = o[a] + (i[a] + g.clip[k * 6 + a * 2] / 160 - 0.25) * g.c;
    out[a * 2 + 1] = o[a] + (i[a] + g.clip[k * 6 + a * 2 + 1] / 160 - 0.25) * g.c;
  }
  return out;
}
// The same, kept just behind its own outer faces and set-back windows, for drawing inside the detailed mesh
export function coreBox(g, k, out = []) {
  cellBox(g, k, out); const pull = (g.skin[k] / 160) * g.c + 0.05;
  for (let a = 0; a < 3; a++) {
    const lo = g.clip[k * 6 + a * 2] !== LO, hi = g.clip[k * 6 + a * 2 + 1] !== HI, w = out[a * 2 + 1] - out[a * 2], d = Math.min(pull, (w - 0.08) / ((lo ? 1 : 0) + (hi ? 1 : 0) || 1));
    if (d > 0) { if (lo) out[a * 2] += d; if (hi) out[a * 2 + 1] -= d; }
  }
  return out;
}
export function cellCenter(g, k, b = cellBox(g, k)) {
  const [x, z] = toWorld(g, (b[0] + b[1]) / 2, (b[4] + b[5]) / 2);
  return { x, y: (b[2] + b[3]) / 2, z };
}

// First cell a unit ray meets: { k, t } or null. ghosts: destroyed cells count too (aiming a wrench at a hole).
export function raycastGrid(g, o, d, max, ghosts = false) {
  const [ou, ov] = toLocal(g, o.x, o.z), O = [ou - g.u0, o.y - g.y0, ov - g.v0];
  const D = [d.x * g.ca + d.z * g.sa, d.y, -d.x * g.sa + d.z * g.ca], dim = [g.nu, g.ny, g.nv], c = g.c;
  let t0 = 0, t1 = max;
  for (let a = 0; a < 3; a++) {
    if (Math.abs(D[a]) < 1e-9) { if (O[a] < 0 || O[a] > dim[a] * c) return null; continue; }
    let p = -O[a] / D[a], q = (dim[a] * c - O[a]) / D[a]; if (p > q) [p, q] = [q, p];
    t0 = Math.max(t0, p); t1 = Math.min(t1, q);
  }
  if (t0 >= t1) return null;
  const i = [], st = [], tm = [], td = [];
  for (let a = 0; a < 3; a++) {
    const p = O[a] + D[a] * (t0 + 1e-5);
    i[a] = Math.max(0, Math.min(dim[a] - 1, Math.floor(p / c))); st[a] = D[a] > 0 ? 1 : -1;
    tm[a] = Math.abs(D[a]) < 1e-9 ? Infinity : ((i[a] + (D[a] > 0 ? 1 : 0)) * c - O[a]) / D[a]; td[a] = Math.abs(c / D[a]);
  }
  const box = [];
  for (let guard = 0; guard < 4000; guard++) {
    const k = i[0] + g.nu * i[2] + g.layer * i[1], h = g.hp[k];
    if (h > 1 || (ghosts && h === 1)) {
      cellBox(g, k, box); let a0 = 0, a1 = max; const off = [g.u0, g.y0, g.v0];
      for (let a = 0; a < 3 && a0 <= a1; a++) {
        const lo = box[a * 2] - off[a], hi = box[a * 2 + 1] - off[a];
        if (Math.abs(D[a]) < 1e-9) { if (O[a] < lo || O[a] > hi) a1 = -1; continue; }
        let p = (lo - O[a]) / D[a], q = (hi - O[a]) / D[a]; if (p > q) [p, q] = [q, p];
        a0 = Math.max(a0, p); a1 = Math.min(a1, q);
      }
      if (a0 <= a1) return { k, t: a0 };
    }
    const a = tm[0] < tm[1] ? (tm[0] < tm[2] ? 0 : 2) : tm[1] < tm[2] ? 1 : 2;
    if (tm[a] > t1) return null;
    i[a] += st[a]; tm[a] += td[a];
    if (i[a] < 0 || i[a] >= dim[a]) return null;
  }
  return null;
}
