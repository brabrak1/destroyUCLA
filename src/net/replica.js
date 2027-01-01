// Keeps the page's copy of the campus in step with the server, and knows the other players and the bots. No drawing here: the same events
// come out as when playing alone, so everything that listens to them works online too.
// Events of its own: 'joined' { player }, 'left' { player }, 'switched' { player } a new team or name, 'arrived' { player } on campus for the first time
import { SHOP, CAMPS } from '../config.js';
import { stateOf, shapeOf } from '../sim/voxels.js';
import { EVENTS, FLYING, USING, GROUNDED, TOOL_IDS, unpackBots, unpackCells, unpackEvent, unpackList, unpackScaffold, unpackWhole } from './protocol.js';

const BEHIND = 0.12; // seconds the others are shown in the past, so there is always a next place to move them to
const BOTS_BEHIND = 0.35; // the same for bots, which are told of four times less often
const TRIES = 3; // times in a row to ask for a building that will not come out the same
const turn = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;

// The server sends fingerprints of the buildings that change. If one does not match here, the whole building is asked for again.
// world: made with replica: true. send(message): to the server.
// build(structure): asks for its cells to be made in the background, as that would hold up a frame; what happens to it waits until then me(): your actor as it is now. body: your mover
export function createReplica({ world, welcome, me, body, send, build = null, onFling = () => {} }) {
  const { events, destruction, fires, tools, weak, shop, stats, registry, npcs, scaffolds, camps } = world, others = new Map(), bots = new Map(), gone = new Map(), tries = new Map(), waiting = new Map(); let clock = 0, mended = 0;
  const actorOf = (id) => (id === welcome.id ? me() : others.get(id)?.actor ?? bots.get(id)?.actor ?? gone.get(id) ?? { id, name: 'Somebody', team: 'usc', kind: 'remote' }), look = { structures: registry.list, actorOf, camps: camps.list };

  function add({ id, name, team, at }, quiet = false) {
    const p = { actor: { id, name, team, kind: 'remote' }, trail: [], state: { x: 0, y: 0, z: 0, moved: 0, grounded: true, flung: 0, vy: 0 }, heading: 0, pitch: 0, flying: false, using: false, tool: null, here: false };
    others.set(id, p); p.new = !quiet || !at; if (at) p.trail.push({ t: clock, at }); events.emit('joined', { player: p, quiet });
  }
  // The bots stand in the same list as when playing alone, so they are drawn and counted the same way, but only do what the server says
  function enlist([id, name, team, at], i) {
    const n = npcs.all[i] ??= { mover: { fling() {}, state: { x: 0, y: 0, z: 0, moved: 0, grounded: true, flung: 0, vy: 0 } }, onFlung() {}, heading: 0, active: false, busy: false, state: 'scan', target: null };
    n.actor = { id, name, team, kind: 'npc' }; n.here = false; n.trail = [{ t: clock, at: unpackBots(at)[0] }]; bots.set(id, n);
  }
  function told(list) { for (const at of unpackBots(list)) { const q = npcs.all[at.index]?.trail; if (!q) continue; if (clock - q.at(-1).t > 0.3) q.push({ t: clock - 0.2, at: q.at(-1).at }); q.push({ t: clock, at }); } }
  function moveBots(dt) {
    const when = clock - BOTS_BEHIND;
    for (const n of bots.values()) {
      const q = n.trail; while (q.length > 1 && q[1].t <= when) q.shift(); const { at: A, t: from } = q[0], { at: B, t: to } = q[1] ?? q[0], t = to > from ? Math.max(0, Math.min(1, (when - from) / (to - from))) : 1, s = n.mover.state, jump = !n.here || Math.hypot(B.x - A.x, B.z - A.z) > 12;
      const x = jump ? B.x : A.x + (B.x - A.x) * t, y = jump ? B.y : A.y + (B.y - A.y) * t, z = jump ? B.z : A.z + (B.z - A.z) * t, now = t < 1 ? A : B;
      s.moved = jump ? 0 : Math.hypot(x - s.x, z - s.z); s.vy = dt > 0 && !jump ? (y - s.y) / dt : 0; Object.assign(s, { x, y, z, grounded: now.grounded, flung: now.state !== 'flung' ? 0 : n.state !== 'flung' ? 1.1 : Math.max(0, s.flung - dt) }); // as in mover.js
      Object.assign(n, { here: true, heading: turn(A.heading, B.heading, t), active: now.active, busy: now.busy, state: now.state, target: registry.list[now.target] ?? null });
    }
  }
  function scaffold(data, quiet = false) { // a level more or less
    const c = unpackScaffold(data), i = scaffolds.list.findIndex((o) => o.id === c.id); if (c.levels) { if (i >= 0) scaffolds.list[i] = c; else scaffolds.list.push(c); } else if (i >= 0) scaffolds.list.splice(i, 1); if (!quiet) events.emit('scaffold', { scaffold: c });
  }
  function toppled([id, actor, riders]) { const i = scaffolds.list.findIndex((o) => o.id === id); if (i < 0) return; const [c] = scaffolds.list.splice(i, 1); c.riders = { size: riders }; events.emit('toppled', { scaffold: c, actor: actor && actorOf(actor) }); }
  // True if this has to wait for the building's cells
  function waits(type, data) {
    const s = registry.list[data[0]]; if (!s || !build || (s.grid && !waiting.has(s))) return false;
    if (!waiting.has(s)) { waiting.set(s, []); build(s); } waiting.get(s).push([type, data]); return true;
  }
  const catchUp = () => { for (const [s, l] of waiting) if (s.grid) { waiting.delete(s); for (const [type, data] of l) happen(type, type === 'cells' ? data.with(5, 'join') : data); } };
  const cells = (c) => { const e = unpackCells(c), s = registry.list[e.index]; if (s) { s.cells.falling = e.falling; destruction.apply(s, e); } };
  const whole = (c) => { const e = unpackWhole(c), s = registry.list[e.index]; if (s) destruction.restate(s, e); };
  function check([i, state, shape]) {
    const s = registry.list[i]; if (!s) return; const g = registry.ensureGrid(s), other = shapeOf(g) !== shape; if (!other && stateOf(g) === state) { tries.delete(s); return; }
    const n = (tries.get(s) ?? 0) + 1; tries.set(s, n); if (n > TRIES) { if (n === TRIES + 1) console.warn(`${s.name} does not match the server's`); return; } mended++; send({ t: 'resync', s: i, shape: other });
  }
  const points = ([i, list]) => { const s = registry.list[i]; if (!s) return; if (list.length) weak.all.set(s, { points: list.map(([x, y, z]) => ({ x, y, z, hit: false })), down: false }); else weak.all.delete(s); };

  function happen(type, data) {
    if ((type === 'cells' || type === 'check' || type === 'whole' || type === 'flames') && waits(type, data)) return;
    if (type === 'cells') return cells(data); if (type === 'weak') return points(data); if (type === 'flames') { const s = registry.list[data[0]]; if (s) fires.told(s, unpackList(data[1])); return; } if (type === 'check') return check(data); if (type === 'whole') return whole(data); if (type === 'scaffold') return scaffold(data); if (type === 'toppled') return toppled(data); if (!EVENTS[type]) return;
    const e = unpackEvent(type, data, look); if (type === 'placing' && !e.structure.grid) return;
    if (type === 'strike') { tools.strike(e.actor, e.at, e.radius); return; }
    if (type === 'bought' && e.structure) shop.shield(e.structure, e.left); // says so itself
    if (type === 'bought' && SHOP[e.item].kind === 'power') shop.grant(`${e.actor.team}/${e.actor.id}`, e.item, e.left, e.off);
    if (type === 'bought' && SHOP[e.item].kind === 'squad') shop.squads.set(`${e.actor.team}/${e.actor.id}`, e.left);
    if (type === 'stowed') shop.grant(`${e.actor.team}/${e.actor.id}`, e.item, e.left, e.off);
    if (type === 'camp') { if (!e.camp) return; e.camp.down = e.up ? 0 : CAMPS.down; }
    if (type === 'launch') tools.rockets.push({ ...e.rocket, tool: e.tool, actor: e.actor, told: true });
    if (type === 'explosion') { const i = tools.rockets.findIndex((r) => r.told && r.actor.id === e.actor?.id); if (i >= 0) tools.rockets.splice(i, 1); }
    if (type === 'demolished') e.structure.cells.falling = e.falling;
    events.emit(type, e);
  }
  function take(m) {
    if (m.t === 'tick') {
      for (const [type, data] of m.e) happen(type, data);
      if (m.b) told(m.b);
      for (const [id, ...at] of m.p) { const q = others.get(id)?.trail; if (!q) continue; if (q.length && clock - q.at(-1).t > 0.15) q.push({ t: clock - 0.05, at: q.at(-1).at }); q.push({ t: clock, at }); } // only who moved is sent: they stood still until now
    } else if (m.t === 'join') add(m.player);
    else if (m.t === 'leave') { const p = others.get(m.id); if (p) { others.delete(m.id); gone.set(m.id, p.actor); events.emit('left', { player: p }); } }
    else if (m.t === 'team') { const p = others.get(m.id); if (p) { p.actor = { ...p.actor, team: m.team }; events.emit('switched', { player: p }); } }
    else if (m.t === 'name') { const p = others.get(m.id); if (m.id === welcome.id) welcome.name = m.name; if (p) { p.actor = { ...p.actor, name: m.name }; const r = stats.ledger.get(m.id); if (r) r.actor = p.actor; events.emit('switched', { player: p }); } }
    else if (m.t === 'fling') { body.fling(m.dx, m.dz, m.push, m.lift); onFling(); }
    else if (m.t === 'purse') shop.told(me(), m.points, m.charges, m.stow);
    else if (m.t === 'raise') body.state.y = Math.max(body.state.y, m.y);
  }

  function update(dt, inbox) {
    clock += dt; catchUp(); for (const m of inbox.splice(0)) take(m);
    moveBots(dt); const when = clock - BEHIND;
    for (const p of others.values()) {
      const q = p.trail; while (q.length > 2 && q[1].t <= when) q.shift(); if (!q.length) continue;
      const a = q[0], b = q[1] ?? a, t = b.t > a.t ? Math.max(0, Math.min(1, (when - a.t) / (b.t - a.t))) : 1, [A, B] = [a.at, b.at], mix = (i) => A[i] + (B[i] - A[i]) * t, s = p.state, jump = !p.here || Math.hypot(B[0] - A[0], B[2] - A[2]) > 12; // deployed somewhere else
      const x = jump ? B[0] : mix(0), y = jump ? B[1] : mix(1), z = jump ? B[2] : mix(2), flags = t < 0.5 ? A[5] : B[5];
      s.moved = jump ? 0 : Math.hypot(x - s.x, z - s.z); s.vy = dt > 0 && !jump ? (y - s.y) / dt : 0; Object.assign(s, { x, y, z, grounded: !!(flags & GROUNDED) });
      Object.assign(p, { here: true, heading: turn(A[3], B[3], t), pitch: mix(4), flying: !!(flags & FLYING), using: !!(flags & USING), tool: TOOL_IDS[t < 0.5 ? A[6] : B[6]] }); if (p.new) { p.new = false; events.emit('arrived', { player: p }); }
    }
  }

  // Takes over everything as the server has it: on joining, and again after a lost connection
  function enter(w) {
    welcome = w; tries.clear(); waiting.clear(); tools.rockets.length = tools.strikes.length = 0; for (const p of others.values()) events.emit('left', { player: p, quiet: true }); others.clear(); for (const p of w.players) add(p, true);
    bots.clear(); w.bots.forEach(enlist); npcs.all.length = w.bots.length; moveBots(0); scaffolds.list.length = 0; for (const c of w.scaffolds) scaffold(c, true);
    const there = new Set(w.world.map((c) => registry.list[c[0]])); for (const c of w.world) happen('whole', c); for (const s of [...destruction.damaged]) if (!there.has(s)) destruction.restate(s, { broken: [], hurt: [], hp: [] });
    shop.clear(); shop.free = !!w.free; for (const [i, left] of w.shields) shop.shield(registry.list[i], left);
    for (const [key, list] of w.powers) for (const [item, left, off, total] of list) { shop.grant(key, item, left, !!off); shop.powers.get(key).find((o) => o.item === item).total = total; } camps.set(w.camps); for (const [key, left] of w.squads) shop.squads.set(key, left); fires.all.clear(); for (const f of w.flames) happen('flames', f);
    weak.all.clear(); for (const p of w.weak) points(p); stats.ledger.clear();
    for (const [id, name, team, destroyed, restored] of w.ledger) { if (!others.has(id) && !bots.has(id)) gone.set(id, { id, name, team, kind: 'remote' }); Object.assign(stats.row(actorOf(id)), { destroyed, restored }); }
  }
  enter(welcome);
  return { others, bots, update, enter, get id() { return welcome.id; }, get name() { return welcome.name; }, get mended() { return mended; } };
}
