// Breaking and rebuilding: the only code that changes cells.
// Events: 'cells' { structure, broken: [k], rebuilt: [k], hurt: [k], cause }  for drawing
//         'damage' { structure, actor, cells }, 'repair' { structure, actor, cells }
//         'level' { structure, level, actor }  as a structure passes 25 / 50 / 75 / 90 % destroyed
//         'blasted' { at, radius, actor, cause } after every blow or explosion
//         'restored' { structure, actor }      when the last cell is back
import { CELL_HP, FAIL_BELOW } from '../config.js';
import { toLocal, toWorld, segmentOf, buried, cellBox } from './voxels.js';

export function createDestruction(registry, events) {
  const checks = new Map(); // structure -> actor to credit: supports to look at again
  const falls = []; // { structure, actor, list, at }
  const damaged = new Set(); // structures with anything missing or hurt
  const bodies = []; // things a wall must not be rebuilt on top of: { x, y, z }

  function breakCell(s, k) {
    const g = s.grid;
    if (g.hp[k] < 2) return false;
    if (g.hp[k] < 255) s.cells.hurt--;
    g.hp[k] = 1; s.cells.missing++; g.segAlive[segmentOf(g, k)]--;
    return true;
  }
  function changed(s, actor, broken, cause) {
    if (!broken.length) return;
    damaged.add(s);
    const before = s.level ?? 0;
    events.emit('cells', { structure: s, broken, rebuilt: [], hurt: [], cause });
    events.emit('damage', { structure: s, actor, cells: broken.length });
    const share = s.cells.missing / s.cells.total; s.level = share >= 0.9 ? 90 : share >= 0.75 ? 75 : share >= 0.5 ? 50 : share >= 0.25 ? 25 : 0;
    if (s.level > before) events.emit('level', { structure: s, level: s.level, actor });
    checks.set(s, actor);
  }

  // A blast (or a pickaxe blow) at a point: full damage at the middle, 40 % at the edge
  function blast(at, radius, power, actor, cause = 'blast') {
    let count = 0;
    for (const s of registry.near(at.x, at.z, radius)) {
      if (at.y < s.box.y0 - radius || at.y > s.box.y1 + radius) continue;
      const g = registry.ensureGrid(s), [u, v] = toLocal(g, at.x, at.z), broken = [], hurt = [], box = [];
      const lo = (p, o) => Math.max(0, Math.floor((p - radius - o) / g.c)), hi = (p, o, n) => Math.min(n - 1, Math.floor((p + radius - o) / g.c));
      for (let iy = lo(at.y, g.y0); iy <= hi(at.y, g.y0, g.ny); iy++) for (let iv = lo(v, g.v0); iv <= hi(v, g.v0, g.nv); iv++) for (let iu = lo(u, g.u0); iu <= hi(u, g.u0, g.nu); iu++) {
        const k = iu + g.nu * iv + g.layer * iy;
        if (g.hp[k] < 2 || buried(g, k)) continue;
        cellBox(g, k, box); // to the nearest point of the cell
        const d = Math.hypot(Math.max(box[0] - u, 0, u - box[1]), Math.max(box[2] - at.y, 0, at.y - box[3]), Math.max(box[4] - v, 0, v - box[5]));
        if (d > radius) continue;
        const left = g.hp[k] - (power * (1 - 0.6 * (d / radius)) * 254) / CELL_HP;
        if (left < 2) { if (breakCell(s, k)) broken.push(k); }
        else { if (g.hp[k] === 255) s.cells.hurt++; g.hp[k] = left; hurt.push(k); }
      }
      // what is left of a mostly destroyed segment gives way too
      const segs = new Set(broken.map((k) => segmentOf(g, k)));
      for (const q of segs) {
        if (g.segTotal[q] < 8 || g.segAlive[q] === 0 || g.segAlive[q] >= g.segTotal[q] * FAIL_BELOW) continue;
        const qu = q % g.segU, r = (q / g.segU) | 0, qv = r % g.segV, qy = (r / g.segV) | 0;
        for (let iy = qy * 4; iy < Math.min(g.ny, qy * 4 + 4); iy++) for (let iv = qv * 4; iv < Math.min(g.nv, qv * 4 + 4); iv++) for (let iu = qu * 4; iu < Math.min(g.nu, qu * 4 + 4); iu++) {
          const k = iu + g.nu * iv + g.layer * iy;
          if (g.hp[k] > 1 && !buried(g, k) && breakCell(s, k)) broken.push(k);
        }
      }
      if (hurt.length) { damaged.add(s); events.emit('cells', { structure: s, broken: [], rebuilt: [], hurt, cause }); }
      count += broken.length;
      changed(s, actor, broken, cause);
    }
    events.emit('blasted', { at, radius, actor, cause });
    return count;
  }

  // Cells no longer joined to the ground come down
  function checkSupport(s, actor) {
    const g = s.grid; g.seen ??= new Uint8Array(g.n); g.stack ??= new Int32Array(g.n);
    if (++g.stamp > 250) { g.seen.fill(0); g.stamp = 1; }
    const { hp, seen, stamp, stack, layer, nu, nv, n } = g;
    let top = 0;
    const visit = (k) => { if (hp[k] > 1 && seen[k] !== stamp) { seen[k] = stamp; stack[top++] = k; } };
    for (const k of g.anchors) visit(k);
    while (top) {
      const k = stack[--top], r = k % layer, iu = r % nu;
      if (iu > 0) visit(k - 1); if (iu < nu - 1) visit(k + 1);
      if (r >= nu) visit(k - nu); if (r < nu * (nv - 1)) visit(k + nu);
      if (k >= layer) visit(k - layer); if (k < n - layer) visit(k + layer);
    }
    const list = [];
    for (let k = 0; k < n; k++) if (hp[k] > 1 && seen[k] !== stamp) list.push(k); // already lowest first
    if (list.length) { falls.push({ structure: s, actor, list, at: 0 }); s.cells.falling += list.length; }
  }

  // also: cells on their way, which count as standing
  const buildable = (g, k, also = null) => {
    const r = k % g.layer, iu = r % g.nu, up = (n) => g.hp[n] > 1 || also?.has(n);
    return k < g.layer || up(k - g.layer) || (iu > 0 && up(k - 1)) || (iu < g.nu - 1 && up(k + 1)) || (r >= g.nu && up(k - g.nu)) || (r < g.nu * (g.nv - 1) && up(k + g.nu))
      || (k < g.n - g.layer && up(k + g.layer)) || g.y0 + (((k / g.layer) | 0) + 0.5) * g.c < g.ground[r] + 1;
  };
  const inside = (g, k, p, b = cellBox(g, k)) => { const [u, v] = toLocal(g, p.x, p.z); return u > b[0] - 0.4 && u < b[1] + 0.4 && v > b[4] - 0.4 && v < b[5] + 0.4 && p.y < b[3] && p.y + 1.8 > b[2]; };
  const close = []; let closeTo = null; // the bodies near the structure last asked about, as this is asked for every cell
  function occupied(g, k) {
    if (closeTo !== g) gather(g); if (!close.length) return false;
    const b = cellBox(g, k); return close.some((p) => inside(g, k, p, b));
  }
  function gather(g) { closeTo = g; close.length = 0; for (const p of bodies) { const [u, v] = toLocal(g, p.x, p.z); if (u > g.u0 - 1 && u < g.u0 + g.nu * g.c + 1 && v > g.v0 - 1 && v < g.v0 + g.nv * g.c + 1) close.push(p); } }
  // Whoever stands where a block has to go is raised on top of it
  function lift(s) { const g = s.grid; gather(g); for (const p of close) for (let k = 0; k < g.n; k++) if (g.hp[k] === 1 && inside(g, k, p)) p.y = cellBox(g, k)[3] + 0.02; }

  // quiet: only put the cells back; the caller tells the others with announce(), many at a time
  function rebuild(s, list, actor, quiet = false) {
    const g = s.grid; if (!list.length) return 0;
    const back = [], healed = [];
    for (const k of list) {
      if (g.hp[k] === 1) { s.cells.missing--; g.segAlive[segmentOf(g, k)]++; back.push(k); }
      else if (g.hp[k] < 255) { s.cells.hurt--; healed.push(k); } else continue;
      g.hp[k] = 255;
    }
    if (!quiet) announce(s, back, actor, healed);
    return back.length;
  }
  function announce(s, back, actor, healed = []) {
    events.emit('cells', { structure: s, broken: [], rebuilt: back, hurt: healed, cause: 'repair' });
    if (back.length) events.emit('repair', { structure: s, actor, cells: back.length });
    const share = s.cells.missing / s.cells.total; s.level = share >= 0.9 ? 90 : share >= 0.75 ? 75 : share >= 0.5 ? 50 : share >= 0.25 ? 25 : 0;
    if (!s.cells.missing && !s.cells.hurt && damaged.delete(s)) { events.emit('restored', { structure: s, actor }); }
  }
  // Brings all of these down, in this order
  function demolish(s, list, actor, time) { if (list.length) { falls.push({ structure: s, actor, list, at: 0, time }); s.cells.falling += list.length; } }
  // Blocks eaten away by fire
  function burn(s, list, actor) { changed(s, actor, list.filter((k) => breakCell(s, k)), 'fire'); }

  // The next cells to put back around a point: supported ones only, lowest first
  function nextRepairs(s, at, radius, count) {
    const g = s.grid; if (!g) return [];
    const [u, v] = toLocal(g, at.x, at.z), found = [], c = g.c;
    const lo = (p, o) => Math.max(0, Math.floor((p - radius - o) / c)), hi = (p, o, n) => Math.min(n - 1, Math.floor((p + radius - o) / c));
    for (let iy = lo(at.y, g.y0); iy <= hi(at.y, g.y0, g.ny) && found.length < count; iy++) {
      const row = [];
      for (let iv = lo(v, g.v0); iv <= hi(v, g.v0, g.nv); iv++) for (let iu = lo(u, g.u0); iu <= hi(u, g.u0, g.nu); iu++) {
        const k = iu + g.nu * iv + g.layer * iy, h = g.hp[k];
        if (h === 0 || h === 255 || (h === 1 && (!buildable(g, k) || occupied(g, k)))) continue;
        const d = Math.hypot(g.u0 + (iu + 0.5) * c - u, g.v0 + (iv + 0.5) * c - v, g.y0 + (iy + 0.5) * c - at.y);
        if (d <= radius + c * 0.5) row.push([d, k]);
      }
      row.sort((a, b) => a[0] - b[0]); for (const [, k] of row) if (found.length < count) found.push(k);
    }
    return found;
  }
  // The lowest cell anywhere that can be rebuilt now (for the builders)
  function lowestRepair(s, skip = null) {
    const g = s.grid; if (!g) return -1;
    for (let k = 0; k < g.n; k++) { const h = g.hp[k]; if (h && h < 255 && !skip?.has(k) && (h > 1 || (buildable(g, k) && !occupied(g, k)))) return k; }
    return -1;
  }

  function update(dt) {
    closeTo = null;
    let budget = 2; // support checks a step
    for (const [s, actor] of checks) { if (!budget--) break; if (falls.some((f) => f.structure === s)) continue; checks.delete(s); checkSupport(s, actor); }
    for (let i = falls.length - 1; i >= 0; i--) {
      const f = falls[i], n = Math.max(4, Math.ceil((f.list.length * dt) / (f.time ?? 1.4))), broken = [];
      for (const end = Math.min(f.list.length, f.at + n); f.at < end; f.at++) { f.structure.cells.falling--; if (breakCell(f.structure, f.list[f.at])) broken.push(f.list[f.at]); }
      changed(f.structure, f.actor, broken, 'collapse');
      if (f.at >= f.list.length) falls.splice(i, 1);
    }
  }
  return { blast, burn, demolish, rebuild, announce, buildable, occupied, lift, nextRepairs, lowestRepair, update, damaged, bodies, falls, toWorld, settled: () => !checks.size && !falls.length };
}
