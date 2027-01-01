// Fires. A missile may set the building it hit alight. Fire lives in segments (4 x 4 x 4 cells): each burns its own cells away and
// catches on to its neighbours, like an infection: each is put out by itself, and while one is left it can all start again. One beside another building may set that alight too.
// Events: 'fire' { structure, actor } as one starts, 'doused' { structure, actor } when a crew has put it out, 'burnt' { structure } when it ran out of building
import { FIRE, FAIL_BELOW } from '../config.js';
import { toLocal, toWorld, buried } from './voxels.js';

const TICK = 0.5;

export function createFires({ registry, destruction, events, random = Math.random, chance = FIRE.chance }) {
  const all = new Map(); // structure -> { burning: q -> { age, spots }, ash, wet, actor, pace, clock }
  const struck = new Map(); // structure -> blocks the missile now landing has broken
  events.on('cells', ({ structure, broken, cause }) => { if (cause === 'missile' && broken.length) struck.set(structure, (struck.get(structure) ?? 0) + broken.length); });
  events.on('landed', ({ at, actor, unpaid }) => { // one roll a missile, for the building it hit hardest
    let worst = null, most = 0; for (const [s, n] of struck) if (n > most) { most = n; worst = s; }
    struck.clear(); if (worst && random() < chance) ignite(worst, at, actor, unpaid);
  });

  function cellsOf(g, q) {
    const qu = q % g.segU, r = (q / g.segU) | 0, qv = r % g.segV, qy = (r / g.segV) | 0, out = [];
    for (let iy = qy * 4; iy < Math.min(g.ny, qy * 4 + 4); iy++) for (let iv = qv * 4; iv < Math.min(g.nv, qv * 4 + 4); iv++) for (let iu = qu * 4; iu < Math.min(g.nu, qu * 4 + 4); iu++) { const k = iu + g.nu * iv + g.layer * iy; if (g.hp[k] > 1 && !buried(g, k)) out.push(k); }
    return out;
  }
  const bare = (g, k) => { // beside the open air, so flames there can be seen
    const r = k % g.layer, iu = r % g.nu, air = (n) => g.hp[n] === 1 || (g.hp[n] === 0 && !g.inner[n]);
    return (iu > 0 && air(k - 1)) || (iu < g.nu - 1 && air(k + 1)) || (r >= g.nu && air(k - g.nu)) || (r < g.layer - g.nu && air(k + g.nu)) || (k < g.n - g.layer && air(k + g.layer));
  };
  function light(f, g, q) {
    if (f.fuel <= 0 || f.burning.has(q) || f.ash.has(q) || (f.wet.get(q) ?? 0) > f.clock || !g.segAlive[q]) return false;
    const cells = cellsOf(g, q); if (!cells.length) return false;
    const seen = cells.filter((k) => bare(g, k)), spots = []; for (let i = 0; i < 3 && seen.length; i++) spots.push(seen.splice(Math.floor(random() * seen.length), 1)[0]);
    f.burning.set(q, { age: 0, spots }); f.fuel--; return true;
  }

  // fuel: how many segments it may burn at most, all of it if not said. Lighting it again adds to that
  function ignite(s, at, actor, unpaid = false, fuel = Infinity) {
    if (destruction.guarded.has(s)) return false;
    const g = registry.ensureGrid(s), [u, v] = toLocal(g, at.x, at.z), w = g.c * 4, near = [];
    for (let q = 0; q < g.segAlive.length; q++) if (g.segAlive[q]) { const r = (q / g.segU) | 0; near.push([Math.hypot(g.u0 + ((q % g.segU) + 0.5) * w - u, g.v0 + ((r % g.segV) + 0.5) * w - v, g.y0 + (((r / g.segV) | 0) + 0.5) * w - at.y), q]); }
    if (!near.length) return false; let f = all.get(s); const fresh = !f;
    if (fresh) f = { burning: new Map(), ash: new Set(), wet: new Map(), actor, unpaid, fuel: 0, size: near.length, pace: Math.max(g.segU, g.segV, 5) / FIRE.engulf, clock: 0, due: TICK, owed: 0 };
    f.fuel += fuel; f.unpaid ||= unpaid; let lit = 0; near.sort((a, b) => (g.segTotal[a[1]] < 10) - (g.segTotal[b[1]] < 10) || a[0] - b[0]); // not in a sliver that is gone in a second
    for (const [, q] of near) { if (light(f, g, q)) lit++; if (lit >= Math.min(FIRE.start, fuel / 3)) break; }
    if (!lit) return false; if (fresh) { all.set(s, f); events.emit('fire', { structure: s, actor }); } return true;
  }

  function creep(f, g, from) { // all ash around it: the fire smoulders on to the nearest part still standing
    const at = (q) => [q % g.segU, ((q / g.segU) | 0) % g.segV, (q / (g.segU * g.segV)) | 0], a = at(from); let best = -1, d = Infinity;
    for (let q = 0; q < g.segAlive.length; q++) if (g.segAlive[q] > g.segTotal[q] * FAIL_BELOW && !f.ash.has(q) && !((f.wet.get(q) ?? 0) > f.clock)) { const b = at(q), e = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (e < d) { d = e; best = q; } }
    if (best >= 0 && !light(f, g, best)) f.ash.add(best);
  }

  function leap(s, f, g) { // on to the building next door
    if (!f.burning.size || all.size >= FIRE.most || random() >= FIRE.catch * TICK * f.burning.size) return;
    const list = [...f.burning.keys()], m = middle(g, list[Math.floor(random() * list.length)]), near = registry.near(m.x, m.z, FIRE.leap).filter((o) => o !== s && !all.has(o) && !o.walkable && !destruction.guarded.has(o) && o.box.y1 > m.y - 4 && registry.distanceTo(o, m.x, m.z) < FIRE.leap); if (!near.length) return;
    const fuel = Math.min(f.fuel, 9); if (fuel < 1) return; if (ignite(near[Math.floor(random() * near.length)], m, f.actor, f.unpaid, f.fuel === Infinity ? Infinity : fuel)) f.fuel -= f.fuel === Infinity ? 0 : fuel;
  }

  function step(s, f) {
    let last = -1; const g = s.grid, gone = [], next = [], up = g.segU * g.segV;
    for (const [q, b] of f.burning) {
      b.age += TICK; const cells = cellsOf(g, q), left = Math.ceil((g.segTotal[q] * TICK) / FIRE.burn), qu = q % g.segU, r = q % up;
      if (cells.length - left <= g.segTotal[q] * FAIL_BELOW) { gone.push(...cells); f.burning.delete(q); f.ash.add(q); last = q; }
      else for (let i = 0; i < left; i++) gone.push(cells.splice(Math.floor(random() * cells.length), 1)[0]);
      if (b.age < 1.5) continue; const p = f.pace * TICK * FIRE.spread;
      if (qu > 0 && random() < p) next.push(q - 1); if (qu < g.segU - 1 && random() < p) next.push(q + 1); if (r >= g.segU && random() < p) next.push(q - g.segU); if (r < up - g.segU && random() < p) next.push(q + g.segU);
      if (q + up < g.segAlive.length && random() < p * 2) next.push(q + up); if (q >= up && random() < p * 0.7) next.push(q - up);
    }
    for (const q of next) light(f, g, q); leap(s, f, g);
    if (gone.length) destruction.burn(s, gone, f.actor, f.unpaid);
    for (const [q, b] of f.burning) { // what fell down stops burning; flames move off blocks that are gone
      if (!g.segAlive[q]) { f.burning.delete(q); f.ash.add(q); last = q; continue; }
      if (b.spots.some((k) => g.hp[k] < 2) || !b.spots.length) { const seen = cellsOf(g, q).filter((k) => bare(g, k)); b.spots = b.spots.map((k) => (g.hp[k] > 1 ? k : seen[Math.floor(random() * seen.length)])).filter((k) => k !== undefined); if (!b.spots.length && seen.length) b.spots.push(seen[0]); }
    }
    if (!f.burning.size && last >= 0 && s.cells.missing < s.cells.total * 0.85) for (let i = 0; i < 20 && !f.burning.size; i++) creep(f, g, last);
  }

  // A crew at work on it for dt seconds with this much strength (1 = one player). Returns a cell to aim the water at, or -1
  function douse(s, strength, dt, actor) {
    const f = all.get(s); if (!f) return -1;
    f.owed += (FIRE.hose + f.burning.size / FIRE.beat) * strength * dt; let spot = -1;
    const newest = [...f.burning.keys()].reverse(); // the edge of the fire first, so it stops growing
    for (const q of newest) { const b = f.burning.get(q); if (spot < 0 && b.spots.length) spot = b.spots[0]; if (f.owed < 1) { if (spot >= 0) break; continue; } f.owed--; f.burning.delete(q); f.wet.set(q, f.clock + FIRE.wet); }
    if (!f.burning.size) { all.delete(s); events.emit('doused', { structure: s, actor }); }
    return spot;
  }

  function quench(s, actor) { if (all.delete(s)) events.emit('doused', { structure: s, actor }); } // all of it at once

  const middle = (g, q) => { const r = (q / g.segU) | 0, w = g.c * 4, [x, z] = toWorld(g, g.u0 + ((q % g.segU) + 0.5) * w, g.v0 + ((r % g.segV) + 0.5) * w); return { x, y: g.y0 + (((r / g.segV) | 0) + 0.5) * w, z }; };
  // The flame nearest to somebody, { q, x, y, z, d } or null. skip(q): leave this one out
  function nearest(s, from, skip = () => false) {
    const f = all.get(s); let best = null; if (f) for (const q of f.burning.keys()) { if (skip(q)) continue; const m = middle(s.grid, q), d = Math.hypot(m.x - from.x, m.y - from.y - 1, m.z - from.z); if (!best || d < best.d) best = { q, ...m, d }; } return best;
  }
  const flame = (s, q) => (all.get(s)?.burning.has(q) ? middle(s.grid, q) : null);
  // A bot at work on the one flame nearest to it, if that is within reach metres. Two at the same are twice as fast. Returns the cell it aims at, or -1
  function douseNear(s, dt, actor, from, reach = FIRE.near) {
    const f = all.get(s), n = nearest(s, from); if (!n || n.d > reach) return -1;
    const b = f.burning.get(n.q), spot = b.spots[0] ?? -1; b.soaked = (b.soaked ?? 0) + dt;
    if (b.soaked >= FIRE.each) { f.burning.delete(n.q); f.wet.set(n.q, f.clock + FIRE.wet); if (!f.burning.size) { all.delete(s); events.emit('doused', { structure: s, actor }); } }
    return spot;
  }

  // Playing online: the server says which segments of it burn
  function told(s, list) {
    if (!list.length) { all.delete(s); return; } const g = registry.ensureGrid(s), now = new Set(list); let f = all.get(s); if (!f) all.set(s, f = { burning: new Map(), size: g.segAlive.length });
    for (const q of f.burning.keys()) if (!now.has(q)) f.burning.delete(q);
    for (const q of now) { let b = f.burning.get(q); if (!b) f.burning.set(q, b = { age: 0, spots: [] }); if (!b.spots.length || b.spots.some((k) => g.hp[k] < 2)) { const seen = cellsOf(g, q).filter((k) => bare(g, k)); b.spots = []; for (let i = 0; i < 3 && seen.length; i++) b.spots.push(seen.splice(Math.floor(random() * seen.length), 1)[0]); } }
  }
  const grow = (dt) => { for (const f of all.values()) for (const b of f.burning.values()) b.age += dt; };

  function update(dt) {
    for (const [s, f] of all) {
      f.clock += dt; if (f.clock < f.due) continue; f.due += TICK; step(s, f);
      if (!f.burning.size) { all.delete(s); events.emit('burnt', { structure: s }); }
    }
  }
  return { all, told, grow, ignite, quench, douse, douseNear, nearest, flame, update, on: (s) => all.has(s), share: (s) => { const f = all.get(s); return f ? Math.min(1, f.burning.size / f.size) : 0; } };
}
