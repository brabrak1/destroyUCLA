// Breaking and rebuilding: the only code that changes cells.
// Events: 'cells' { structure, broken: [k], rebuilt: [k], hurt: [k], cause }  for drawing
//         'damage' { structure, actor, cells, unpaid }, unpaid: nothing is earned by it in the shop, nor by what falls or burns because of it
//         'repair' { structure, actor, cells }
//         'level' { structure, level, actor }  as a structure passes 25 / 50 / 75 / 90 % destroyed
//         'blasted' { at, radius, actor, cause } after every blow or explosion
//         'restored' { structure, actor }      when the last cell is back
//         'deflected' { structure, at, actor } a blow on a building under a shield
import { CELL_HP, FAIL_BELOW } from '../config.js';
import { toLocal, toWorld, segmentOf, buried, isFooting, cellBox } from './voxels.js';

export function createDestruction(registry, events) {
  const checks = new Map(); // structure -> { actor to credit, unpaid }: supports to look at again
  const falls = []; // { structure, actor, unpaid, list, at }
  const damaged = new Set(); // structures with anything missing or hurt
  const guarded = new Set(); // structures under a shield: nothing breaks them, see shop.js
  const bodies = []; // things a wall must not be rebuilt on top of: { x, y, z }

  function breakCell(s, k) {
    const g = s.grid;
    if (!(g.hp[k] > 1)) return false;
    if (g.hp[k] < 255) s.cells.hurt--;
    g.hp[k] = 1; s.cells.missing++; if (isFooting(g, k)) s.cells.footing++; g.segAlive[segmentOf(g, k)]--;
    return true;
  }
  function mendCell(s, k) { const g = s.grid; s.cells.missing--; if (isFooting(g, k)) s.cells.footing--; g.segAlive[segmentOf(g, k)]++; g.hp[k] = 255; }
  function changed(s, actor, broken, cause, unpaid = false) {
    if (!broken.length) return;
    damaged.add(s);
    const before = s.level ?? 0;
    events.emit('cells', { structure: s, broken, rebuilt: [], hurt: [], cause });
    events.emit('damage', { structure: s, actor, cells: broken.length, unpaid });
    const share = s.cells.missing / s.cells.total; s.level = share >= 0.9 ? 90 : share >= 0.75 ? 75 : share >= 0.5 ? 50 : share >= 0.25 ? 25 : 0;
    if (s.level > before) events.emit('level', { structure: s, level: s.level, actor });
    checks.set(s, { actor, unpaid: unpaid || !!checks.get(s)?.unpaid }); if (s.grid.broke) for (const k of broken) s.grid.broke.push(k);
  }

  // A blast (or a pickaxe blow) at a point: full damage at the middle, 40 % at the edge
  function blast(at, radius, power, actor, cause = 'blast', unpaid = false) {
    let count = 0;
    for (const s of registry.near(at.x, at.z, radius)) {
      if (at.y < s.box.y0 - radius || at.y > s.box.y1 + radius) continue;
      if (guarded.has(s)) { events.emit('deflected', { structure: s, at, actor }); continue; }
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
      const marked = hurt.filter((k) => g.hp[k] > 1); // without those that gave way after all: they are told of as broken, and a page that heard both would count them wrong
      if (marked.length) { damaged.add(s); events.emit('cells', { structure: s, broken: [], rebuilt: [], hurt: marked, cause }); }
      count += broken.length;
      changed(s, actor, broken, cause, unpaid);
    }
    events.emit('blasted', { at, radius, actor, cause, unpaid });
    return count;
  }

  // Cells no longer joined to the ground come down. What stood before can only have lost its hold beside a cell that broke since, so from each of those
  // the way down is looked for, downwards first, which is short. Only the first time, or after a lot broke at once, is everything gone over from the ground up
  const HELD = 0xffffffff; let stack = new Int32Array(1024), seen = new Uint32Array(1024), stamp = 0; // shared by all buildings, as they are as big as the largest
  function loose(g, broke = null) { // the cells that hang in the air, lowest first. broke: null for the whole building
    const { hp, layer, nu, nv, n } = g; if (stack.length < n) { stack = new Int32Array(n); seen = new Uint32Array(n); } if (stamp > 4e9) { seen.fill(0); stamp = 0; }
    for (const k of g.anchors) seen[k] = HELD; const done = () => { for (const k of g.anchors) seen[k] = 0; return list; };
    const base = ++stamp, list = []; let top = 0, mark = base, held = false;
    const visit = (k) => { if (hp[k] <= 1) return; const v = seen[k]; if (v >= base) { if (v !== mark) held = true; return; } seen[k] = mark; stack[top++] = k; };
    const around = (k) => { const r = k % layer, iu = r % nu; if (k < n - layer) visit(k + layer); if (iu > 0) visit(k - 1); if (iu < nu - 1) visit(k + 1); if (r >= nu) visit(k - nu); if (r < nu * (nv - 1)) visit(k + nu); if (k >= layer) visit(k - layer); };
    if (!broke) { for (const k of g.anchors) if (hp[k] > 1) around(k); while (top) around(stack[--top]); for (let k = 0; k < n; k++) if (hp[k] > 1 && seen[k] < base) list.push(k); return done(); }
    const from = (k) => { // a search of its own: it ends at the ground or at cells an earlier one found to be held, or it has the whole loose piece
      if (hp[k] <= 1 || seen[k] >= base) return; mark = ++stamp; held = false; top = 0; const piece = []; visit(k); while (top && !held) { const c = stack[--top]; piece.push(c); around(c); } if (!held) for (const c of piece) list.push(c);
    };
    for (const k of broke) { const r = k % layer, iu = r % nu; from(k); if (k >= layer) from(k - layer); if (iu > 0) from(k - 1); if (iu < nu - 1) from(k + 1); if (r >= nu) from(k - nu); if (r < nu * (nv - 1)) from(k + nu); if (k < n - layer) from(k + layer); }
    list.sort((a, b) => a - b); return done();
  }
  function checkSupport(s, { actor, unpaid }) {
    const g = s.grid, broke = g.broke; g.broke = []; const list = loose(g, broke && broke.length < 600 ? broke : null);
    if (list.length) { falls.push({ structure: s, actor, unpaid, list, at: 0 }); s.cells.falling += list.length; }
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
      if (g.hp[k] === 1) { mendCell(s, k); back.push(k); }
      else if (g.hp[k] < 255) { s.cells.hurt--; g.hp[k] = 255; healed.push(k); }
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
  // Playing online: does to these cells what the server says happened to them. hp: what is left of each of the hurt ones
  function apply(s, { broken, rebuilt, hurt, hp, cause }) {
    const g = registry.ensureGrid(s), down = broken.filter((k) => breakCell(s, k)), up = rebuilt.filter((k) => g.hp[k] === 1 && (mendCell(s, k), true)), marks = [];
    hurt.forEach((k, i) => { if (!(g.hp[k] > 1)) return; s.cells.hurt += (hp[i] < 255) - (g.hp[k] < 255); g.hp[k] = hp[i]; marks.push(k); });
    if (s.cells.missing || s.cells.hurt) damaged.add(s); else damaged.delete(s);
    events.emit('cells', { structure: s, broken: down, rebuilt: up, hurt: marks, cause });
  }
  // The same for a whole structure at once, whatever state it was in here. shape: every cell it has, if this copy was built differently
  function restate(s, { broken, hurt, hp, shape = null, cause = 'join' }) {
    const g = registry.ensureGrid(s), c = s.cells, want = new Map(), has = shape && new Set(shape), down = [], up = [], marks = []; for (const k of broken) want.set(k, 1); hurt.forEach((k, i) => want.set(k, hp[i]));
    for (let k = 0; k < g.n; k++) {
      const was = g.hp[k], to = (has ? has.has(k) : was > 0) ? want.get(k) ?? 255 : 0; if (was === to) continue;
      if (!was) g.color[k] = g.plaster; g.hp[k] = to; (to === 1 ? down : was === 1 && to ? up : marks).push(k);
    }
    if (has) g.shape = undefined; g.segAlive.fill(0); g.segTotal.fill(0); g.total = g.footing = 0; Object.assign(c, { missing: 0, hurt: 0, footing: 0 }); // counted afresh
    for (let k = 0; k < g.n; k++) { const v = g.hp[k]; if (!v || buried(g, k)) continue; const q = segmentOf(g, k), low = isFooting(g, k); g.total++; g.segTotal[q]++; if (low) g.footing++; if (v === 1) { c.missing++; if (low) c.footing++; } else { g.segAlive[q]++; if (v < 255) c.hurt++; } }
    c.total = g.total; if (c.missing || c.hurt) damaged.add(s); else damaged.delete(s);
    if (down.length || up.length || marks.length) events.emit('cells', { structure: s, broken: down, rebuilt: up, hurt: marks, cause });
  }
  // Brings all of these down, in this order
  function demolish(s, list, actor, time, unpaid = false) { if (list.length) { falls.push({ structure: s, actor, unpaid, list, at: 0, time }); s.cells.falling += list.length; } }
  // Blocks eaten away by fire
  function burn(s, list, actor, unpaid = false) { if (!guarded.has(s)) changed(s, actor, list.filter((k) => breakCell(s, k)), 'fire', unpaid); }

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
    for (const [s, credit] of checks) { if (!budget--) break; if (falls.some((f) => f.structure === s)) continue; checks.delete(s); checkSupport(s, credit); }
    for (let i = falls.length - 1; i >= 0; i--) {
      const f = falls[i], n = Math.max(4, Math.ceil((f.list.length * dt) / (f.time ?? 1.4))), broken = [];
      for (const end = Math.min(f.list.length, f.at + n); f.at < end; f.at++) { f.structure.cells.falling--; if (breakCell(f.structure, f.list[f.at])) broken.push(f.list[f.at]); }
      changed(f.structure, f.actor, broken, 'collapse', f.unpaid);
      if (f.at >= f.list.length) falls.splice(i, 1);
    }
  }
  return { blast, loose, apply, restate, burn, demolish, rebuild, announce, buildable, occupied, lift, nextRepairs, lowestRepair, update, damaged, guarded, bodies, falls, toWorld, settled: () => !checks.size && !falls.length };
}
