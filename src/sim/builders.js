// The UCLA builder teams. A team keeps together: it picks a building, walks there, puts it back one block at a time and moves on.
// Blocks out of reach need scaffolding first. Fires come before everything: each goes for a flame, into the building if it is in there. With nothing to do they wait at their camp, see camps.js, and nobody sets out from one that is wrecked.
import { BUILDERS, FIRE, SCAFFOLD } from '../config.js';
import { cellCenter, toLocal } from './voxels.js';
import { cellAt, standIn, wayIn } from './inside.js';

const SLOTS = [-1.5, -0.5, 0.5, 1.5], CLIMB = 1.7;

export function createBuilders({ registry, destruction, repairs, fires, scaffolds, collision, terrain, paths, events, route, random }) {
  const teams = [];
  function enlist(npc, i) { const t = Math.floor(i / BUILDERS.team); teams[t] ??= { members: [], target: null, site: null, wait: 1 + random() * 2, avoid: new Map(), check: 0, regroup: null, cell: -1, look: 0, camp: null, home: { x: npc.mover.state.x, z: npc.mover.state.z } }; teams[t].members.push(npc); npc.team = teams[t]; npc.slot = i % BUILDERS.team; }
  const middle = (team) => { let x = 0, z = 0; for (const m of team.members) { x += m.mover.state.x; z += m.mover.state.z; } return { x: x / team.members.length, z: z / team.members.length }; };
  const busyElsewhere = (team, s) => { const f = fires.all.get(s), most = f ? Math.min(BUILDERS.crews, Math.ceil(f.burning.size / BUILDERS.flames)) : 1; let n = 0; for (const t of teams) if (t !== team && t.target === s) n++; return n >= most; };
  const atHome = (team) => Math.hypot(team.home.x - middle(team).x, team.home.z - middle(team).z) < 30, held = (team) => !!team.camp?.down && atHome(team); // their camp is wrecked: they have to put it up again first
  const urgent = (s) => fires.on(s) || [...(repairs.crews.get(s)?.members.values() ?? [])].some((m) => m.actor.kind !== 'npc');

  function leave(team) { if (team.site?.scaffold?.state === 'up') team.site.scaffold.state = 'packing'; team.site = null; team.target = null; team.cell = -1; for (const m of team.members) { m.target = null; m.goal = null; } }
  function driveOff(team, seconds) { const s = team.target; if (!s) return; team.avoid.set(s, seconds); leave(team); team.regroup = null; team.wait = 1; } // a player kicked one of them: they all go to another building, or back to camp if there is none
  function choose(team) {
    const at = middle(team); let best = null, score = Infinity;
    for (const s of destruction.damaged) {
      if (team.avoid.has(s) || busyElsewhere(team, s) || (s.cells.falling && !fires.on(s))) continue;
      const d = Math.hypot(s.place.x - at.x, s.place.z - at.z); if (teams.some((t) => { if (t === team || t.target || t.avoid.has(s) || held(t)) return false; const o = middle(t); return Math.hypot(s.place.x - o.x, s.place.z - o.z) < d - 5; })) continue; // for the idle team that is nearest
      const v = d * (1 - 0.4 * (s.cells.missing / s.cells.total)) - (d < BUILDERS.help && urgent(s) ? 500 : 0); if (d < BUILDERS.search * 5 && v < score) { score = v; best = s; }
    }
    if (best) { team.target = best; team.regroup = null; for (const m of team.members) m.target = best; return; }
    team.regroup = team.home; team.wait = 14 + random() * 8; // nothing to do: back to camp
  }

  // The cells of a building that need something, looked for all over it every two seconds at most, as they are asked for at every block
  let clock = 0; const holes = new Map(); const wanting = (s) => { let h = holes.get(s); if (!h || clock > h.until) { const { hp, n } = s.grid, list = []; for (let k = 0; k < n; k++) if (hp[k] && hp[k] !== 255) list.push(k); holes.set(s, h = { until: clock + 2, list }); } return h.list; };
  // The next block: near the scaffold and low down first, only what would hold
  function next(s, at) {
    const g = s.grid, held = repairs.crews.get(s)?.held, [u, v] = toLocal(g, at.x, at.z); let best = -1, score = Infinity;
    for (const k of wanting(s)) {
      const h = g.hp[k]; if (!h || h === 255 || held?.has(k)) continue; const r = k % g.layer, iu = r % g.nu, far = Math.hypot(g.u0 + (iu + 0.5) * g.c - u, g.v0 + ((r - iu) / g.nu + 0.5) * g.c - v), y = ((k / g.layer) | 0) * g.c, q = far + y * 1.5;
      if (q < score && (h > 1 || (destruction.buildable(g, k) && !destruction.occupied(g, k)))) { score = q; best = k; }
    }
    return best;
  }
  function beside(s, c, reach) { // the nearest open ground along it that they can walk to
    const spots = []; for (const f of s.footprint) for (let i = 0, j = f.length - 2; i < f.length; j = i, i += 2) { const dx = f[i] - f[j], dz = f[i + 1] - f[j + 1], n = Math.max(1, Math.round(Math.hypot(dx, dz) / 4)); for (let q = 0; q < n; q++) { const x = f[j] + (dx * q) / n, z = f[j + 1] + (dz * q) / n; spots.push([Math.hypot(x - c.x, z - c.z), x, z]); } }
    let best = null, d = Infinity; spots.sort((a, b) => a[0] - b[0]);
    for (const [far, x, z] of spots) { if (far > d + 8) break; const p = paths.free(x, z, 12), e = p && Math.hypot(p.x - c.x, p.z - c.z); if (p && e < d && reach(p)) { d = e; best = p; } } return best;
  }
  // ---- a fire. Each goes to a flame of its own, outside along the wall and then in through the building, and has to stand by it to put it out
  const claimed = (s, npc) => { const l = new Set(); for (const t of teams) if (t.target === s) for (const m of t.members) if (m !== npc && m.flame !== undefined) l.add(m.flame); return l; };
  function aim(npc, s, at) { // the nearest flame nobody else is at, or together with others at a much nearer one
    const held = claimed(s, npc), no = npc.hopeless, any = fires.nearest(s, at, (q) => no?.has(q)), own = any && fires.nearest(s, at, (q) => held.has(q) || no?.has(q)), n = own && own.d < any.d + 12 ? own : any; if (!n) npc.hopeless = null; npc.flame = n?.q; return n;
  }
  function firefight(npc, team, dt, intent) { // on the ground outside. Returns true when it has moved the body itself
    const s = team.target, at = npc.mover.state; npc.busy = false;
    let f = npc.flame === undefined ? null : fires.flame(s, npc.flame); if (!f) { f = aim(npc, s, at); npc.door = null; } if (!f) { npc.state = 'scan'; return false; }
    if (repairs.join(s, npc.actor, at, FIRE.near) && fires.nearest(s, at)?.d <= FIRE.near) { npc.busy = true; npc.state = 'work'; npc.path = null; npc.heading = Math.atan2(f.x - at.x, f.z - at.z); npc.door = null; return false; }
    if (!npc.door) { // the open ground nearest to it
      const p = beside(s, f, (q) => paths.joined(at.x, at.z, q.x, q.z)) ?? paths.free(f.x, f.z, 60); if (!p) { (npc.hopeless ??= new Set()).add(npc.flame); npc.flame = undefined; return false; }
      npc.door = { x: p.x + (random() - 0.5) * 1.6, z: p.z + (random() - 0.5) * 1.6 };
    }
    if (Math.hypot(npc.door.x - at.x, npc.door.z - at.z) < 1.6 || (registry.distanceTo(s, at.x, at.z) === 0 && at.grounded)) { enter(npc, s, f); return !!npc.in; }
    walk(npc, npc.door, dt, intent, BUILDERS.run); return false;
  }
  function enter(npc, s, f) {
    const g = s.grid, at = npc.mover.state, way = wayIn(g, cellAt(g, at), f, FIRE.near - 1); if (!way) { (npc.hopeless ??= new Set()).add(npc.flame); npc.flame = undefined; npc.door = null; return; }
    npc.in = { s, way, i: 0, k: way[0], door: { ...npc.door }, out: false }; npc.path = npc.goal = null;
  }
  function indoors(npc, team, dt) { // through the building, cell by cell
    const o = npc.in, g = o.s.grid, s = npc.mover.state, mine = team.target === o.s && fires.on(o.s); npc.busy = false; let moved = 0;
    if (mine && !o.s.cells.falling) {
      o.out = false; if (repairs.join(o.s, npc.actor, s, FIRE.near)) { const n = fires.nearest(o.s, s); if (n && n.d <= FIRE.near) { npc.busy = true; npc.state = 'work'; npc.flame = n.q; npc.heading = Math.atan2(n.x - s.x, n.z - s.z); s.moved = 0; s.vx = s.vz = s.vy = 0; s.grounded = true; o.way = null; return; } }
      if ((!o.way || fires.flame(o.s, npc.flame) === null) && (o.rest = (o.rest ?? 0) - dt) <= 0) { o.rest = 0.3; const f = aim(npc, o.s, s); o.way = f && wayIn(g, o.k, f, FIRE.near - 1); o.i = 0; if (f && !o.way) { (npc.hopeless ??= new Set()).add(f.q); npc.flame = undefined; } }
    } else if (!o.out) { o.out = true; npc.flame = undefined; o.i = 0; o.way = wayIn(g, o.k, { ...o.door, y: collision.standAt(o.door.x, o.door.z) + 1 }, 2.5) ?? [o.k]; }
    const to = o.way && o.i < o.way.length ? standIn(g, o.way[o.i], terrain) : o.out ? { x: o.door.x, y: collision.standAt(o.door.x, o.door.z), z: o.door.z } : null;
    if (to) { const dx = to.x - s.x, dy = to.y - s.y, dz = to.z - s.z, flat = Math.hypot(dx, dz), t = Math.max(flat / BUILDERS.indoors, Math.abs(dy) / BUILDERS.climb, 1e-6), k = Math.min(1, dt / t);
      s.x += dx * k; s.y += dy * k; s.z += dz * k; moved = Math.hypot(dx * k, dz * k) + Math.abs(dy * k); if (flat > 0.1) npc.heading = Math.atan2(dx, dz); npc.state = Math.abs(dy) > flat ? 'climb' : 'walk';
      if (k >= 1) { if (o.way && o.i < o.way.length) o.k = o.way[o.i++]; else if (o.out) { npc.in = null; npc.door = null; npc.state = 'scan'; npc.mover.place(s.x, s.z); } } }
    else npc.state = 'scan'; Object.assign(s, { vx: 0, vz: 0, kx: 0, kz: 0, vy: 0, grounded: true, moved });
  }
  function settle(team, s) { // where to work from
    const k = next(s, middle(team)); if (k < 0) return false; const c = cellCenter(s.grid, k), at = team.members[0].mover.state, reach = (p) => paths.joined(at.x, at.z, p.x, p.z);
    const spot = scaffolds.room(s, c, (p, ground) => reach(ground) && !teams.some((t) => t !== team && t.site && Math.hypot(t.site.x - p.x, t.site.z - p.z) < 6)), free = spot ?? beside(s, c, reach); if (!free) return false; team.site = { x: free.x, z: free.z, spot, scaffold: null, nx: spot?.nx ?? 0, nz: spot?.nz ?? 1, angle: spot?.angle ?? 0, slack: Math.hypot(c.x - free.x, c.z - free.z) }; team.cell = k; return true;
  }
  const height = (team) => { const c = team.site.scaffold; return c ? scaffolds.top(c) : collision.standAt(team.site.x, team.site.z); };

  function plan(team, dt) {
    for (const [s, t] of team.avoid) t - dt > 0 ? team.avoid.set(s, t - dt) : team.avoid.delete(s);
    team.wait -= dt; const s = team.target;
    if (!s) { if (held(team)) return; if (team.wait <= 0 || (team.regroup && destruction.damaged.size && team.wait < 12)) choose(team); return; }
    if (!repairs.needs(s)) { leave(team); team.wait = 1.5; return; }
    if ((team.check += dt) > 5) { team.check = 0; const at = middle(team); if (!urgent(s) && [...destruction.damaged].some((o) => o !== s && urgent(o) && !busyElsewhere(team, o) && !team.avoid.has(o) && Math.hypot(o.place.x - at.x, o.place.z - at.z) < BUILDERS.help)) { leave(team); team.wait = 0; return; } } // called away
    if (fires.on(s)) { if (team.site?.scaffold?.state === 'up') team.site.scaffold.state = 'packing'; team.site = null; team.cell = -1; team.look = 0; return; } // each for itself, see firefight()
    if (!team.site && busyElsewhere(team, s)) { leave(team); team.wait = 1; return; }
    if (s.cells.falling || team.wait > 0) { team.cell = -1; return; }
    if ((team.look -= dt) > 0) return; team.look = 0.5;
    if (!team.site && !settle(team, s)) { team.avoid.set(s, 25); leave(team); team.wait = 0.5; return; }
    const site = team.site; team.cell = next(s, site); if (team.cell < 0) { if (!s.cells.falling && !repairs.crews.get(s)?.held.size) { team.avoid.set(s, 25); leave(team); team.wait = 0.5; } return; } // somebody stands where the last blocks go
    const c = cellCenter(s.grid, team.cell);
    if (Math.hypot(c.x - site.x, c.z - site.z) > site.slack + SCAFFOLD.reach) { // done here: along the wall to the next hole
      const was = team.site; team.site = null; if (settle(team, s) && Math.hypot(team.site.x - was.x, team.site.z - was.z) > 5) { if (was.scaffold?.state === 'up') was.scaffold.state = 'packing'; return; } team.site = was; was.slack = Math.hypot(c.x - was.x, c.z - was.z);
    }
    site.high = c.y;
  }
  const outOfReach = (team) => team.site.spot && team.cell >= 0 && team.site.high > height(team) + BUILDERS.armReach;

  function place(npc, team) { // one block
    const s = team.target, g = s.grid, k = next(s, team.site); if (k < 0) return; const c = cellCenter(g, k); if (team.site.spot && c.y > height(team) + BUILDERS.armReach) { team.cell = k; team.site.high = c.y; return; }
    destruction.rebuild(s, [k], npc.actor); events.emit('fix', { point: c, actor: npc.actor });
  }
  function labour(npc, team, dt) {
    npc.busy = true; npc.state = 'work'; const s = team.target;
    if (s.cells.falling || team.cell < 0 || team.wait > 0) { npc.busy = false; return; }
    const site = team.site;
    if (outOfReach(team)) { site.scaffold ??= scaffolds.add(site.spot); if (site.scaffold.state === 'up') scaffolds.raise(site.scaffold, dt / SCAFFOLD.build); npc.work = 0; return; }
    if ((npc.work += dt) >= BUILDERS.secondsPerCell) { npc.work = 0; place(npc, team); }
  }

  // Moves one along a scaffold, up and down its ladder. Bodies on it are not walked by the mover
  function aloft(npc, dt) {
    const c = npc.on, team = npc.team, s = npc.mover.state, mine = team.site?.scaffold === c && c.state === 'up' && team.target && !fires.on(team.target), want = mine ? c.levels * SCAFFOLD.level : 0, end = SCAFFOLD.length / 2 + 0.25, off = Math.abs(npc.high - want) > 0.02, to = off ? end : SLOTS[npc.slot];
    let moved = 0; npc.busy = false;
    if (Math.abs(npc.along - to) > 0.05) { const m = Math.min(Math.abs(to - npc.along), 1.8 * dt); npc.along += Math.sign(to - npc.along) * m; moved = m; npc.heading = Math.atan2(Math.cos(c.angle) * Math.sign(to - npc.along), Math.sin(c.angle) * Math.sign(to - npc.along)); npc.state = 'climb'; }
    else if (off) { const m = Math.min(Math.abs(want - npc.high), CLIMB * dt); npc.high += Math.sign(want - npc.high) * m; moved = m * 1.5; npc.heading = Math.atan2(-Math.cos(c.angle), -Math.sin(c.angle)); npc.state = 'climb'; }
    else if (!mine) { c.riders.delete(npc); npc.on = null; npc.state = 'scan'; const p = scaffolds.spot(c, end + 0.4, 0.6); s.x = p.x; s.z = p.z; s.y = collision.standAt(p.x, p.z); return; }
    else { npc.heading = Math.atan2(-c.nx, -c.nz); labour(npc, team, dt); }
    const p = scaffolds.spot(c, npc.along); Object.assign(s, { x: p.x, z: p.z, y: c.base + npc.high, vx: 0, vz: 0, kx: 0, kz: 0, vy: 0, grounded: true, moved });
  }

  function walk(npc, to, dt, intent, speed) {
    const s = npc.mover.state, d = Math.hypot(to.x - s.x, to.z - s.z);
    npc.state = 'walk'; if (!npc.goal || Math.hypot(npc.goal.x - to.x, npc.goal.z - to.z) > 0.5 || (npc.retry -= dt) <= 0) { npc.goal = to; npc.retry = 6; if (d > 5) route(npc, to.x, to.z); else npc.path = null; }
    while (npc.path?.length && Math.hypot(npc.path[0].x - s.x, npc.path[0].z - s.z) < 0.9) npc.path.shift();
    const p = npc.path?.[0] ?? to; intent.x = p.x - s.x; intent.z = p.z - s.z; npc.heading = Math.atan2(intent.x, intent.z);
    intent.speed = speed;
    if ((npc.since = (npc.since ?? 0) + dt) > 4) { // no nearer after a while: wedged behind something the route does not know of, so lift them past it
      const got = Math.hypot(s.x - (npc.was?.x ?? 1e9), s.z - (npc.was?.z ?? 1e9)); npc.since = 0; npc.was = { x: s.x, z: s.z }; npc.stuck = got < 2 ? (npc.stuck ?? 0) + 1 : 0;
      if (npc.stuck > 1) { const past = npc.path?.[Math.min(npc.path.length - 1, npc.stuck - 2)] ?? to, l = Math.hypot(past.x - s.x, past.z - s.z), k = npc.path?.length && l > 9 ? 9 / l : 1, x = s.x + (past.x - s.x) * k, z = s.z + (past.z - s.z) * k, open = k < 1 ? paths.free(x, z, 6) ?? past : past; npc.mover.place(open.x, open.z); npc.goal = null; }
    }
  }

  // Returns true when it has moved the body itself
  function think(npc, dt, intent) {
    if (npc.on) { if (npc.on.state === 'gone') npc.on = null; else { aloft(npc, dt); return true; } }
    if (npc.in) { indoors(npc, npc.team, dt); return true; }
    const team = npc.team, s = npc.mover.state, site = team.site; let to = null; if (team.target && fires.on(team.target)) return firefight(npc, team, dt, intent); npc.flame = undefined; npc.door = null; npc.busy = false;
    if (team.target && site) { const u = SLOTS[npc.slot], v = site.scaffold || site.spot ? 1.9 + (npc.slot % 2) * 0.5 : 1.2 + npc.slot * 0.4; to = { x: site.x + Math.cos(site.angle) * u * 1.3 + site.nx * v, z: site.z + Math.sin(site.angle) * u * 1.3 + site.nz * v }; }
    else if (team.regroup) to = { x: team.regroup.x + SLOTS[npc.slot] * 1.3, z: team.regroup.z + (npc.slot % 2) * 1.6 };
    if (!to) { npc.state = 'scan'; return false; }
    const d = Math.hypot(to.x - s.x, to.z - s.z);
    if (d < 1.1) {
      npc.path = null; npc.stuck = 0; npc.state = 'scan'; if (!team.target) return false; npc.heading = Math.atan2(team.target.place.x - s.x, team.target.place.z - s.z); if (site.spot) npc.heading = Math.atan2(-site.nx, -site.nz);
      if (site.scaffold?.levels && site.scaffold.state === 'up' && !fires.on(team.target)) { npc.on = site.scaffold; site.scaffold.riders.add(npc); npc.high = 0; npc.along = SCAFFOLD.length / 2 + 0.25; return true; } // up the ladder
      labour(npc, team, dt); return false;
    }
    const ahead = d < Math.max(...team.members.map((m) => (m.on || m.state === 'flung' ? 0 : Math.hypot(to.x - m.mover.state.x, to.z - m.mover.state.z)))) - 7; walk(npc, to, dt, intent, BUILDERS.speed * (ahead ? 0.55 : 1)); // wait for the others
    return false;
  }
  events.on('toppled', ({ scaffold }) => { for (const t of teams) if (t.site?.scaffold === scaffold) { t.site = null; t.cell = -1; t.wait = 3; } }); // they have to begin again
  return { teams, enlist, driveOff, think, update(dt) { clock += dt; for (const [s, h] of holes) if (clock > h.until + 10) holes.delete(s); for (const t of teams) plan(t, dt); } };
}
