// The online game: the campus, the people in it, and the rules. Knows nothing about sockets: each player comes with a send(text) function.
// The server decides about every block. Where a player stands is taken from their own page, as anyone may deploy anywhere anyway.
import { createEvents } from '../src/sim/events.js';
import { createRegistry } from '../src/sim/structures.js';
import { createWorld } from '../src/sim/world.js';
import { stateOf, shapeOf } from '../src/sim/voxels.js';
import { TOOLS, LOADOUT, RHYTHM } from '../src/config.js';
import { VERSION, EVENTS, OWN, MAX_PLAYERS, FLYING, USING, GROUNDED, TOOL_IDS, cleanName, packBot, packScaffold, packEvent, packCells, packWhole, packList } from '../src/net/protocol.js';

const NEAR = 8; // metres from their body a player's shot may start
const LATE = 0.25; // a shot that comes this many seconds before the tool is ready waits for it, as messages do not arrive evenly
const CHECK = 1.5, CHECKS = 3; // seconds between checks that every copy of a changing building is still the same, and how many a step
const REPLAYS = 6; // whole buildings a player may ask for a second
const BOTS = 4; // steps between two messages about the same bot. A quarter of them go out each step
const TEAMS = Object.keys(LOADOUT), nums = (a, n) => Array.isArray(a) && a.length === n && a.every((v) => Number.isFinite(v) && Math.abs(v) < 1e5), xyz = ([x, y, z]) => ({ x, y, z });
const unit = (a) => { if (!nums(a, 3)) return null; const l = Math.hypot(...a); return l > 0.5 && l < 2 ? { x: a[0] / l, y: a[1] / l, z: a[2] / l } : null; };

// campus: { registry, terrain, inside, paths }, the undamaged one a game starts from. Have its cells made beforehand (prepare), or the first hit on a building holds everybody up
export async function prepare(campus) { for (const s of campus.registry.list) { shapeOf(campus.registry.ensureGrid(s)); await new Promise(setImmediate); } return campus; } // lets go between buildings, so pages are served meanwhile
export function createGame(campus, { bots = true, free = false } = {}) {
  const registry = createRegistry(campus.terrain, campus.registry); for (const s of campus.registry.list) registry.register(s, s.tris);
  const events = createEvents(), world = createWorld({ ...campus, registry, events, fires: 'thrown' }), { destruction, fires, tools, repairs, weak, shop, stats, npcs, scaffolds, camps } = world; shop.free = free; // a missile's fires stay with playing alone, a fireball's are for everybody
  if (bots) { npcs.populate(); destruction.bodies.push(...npcs.all.map((n) => n.mover.state)); } const told = npcs.all.map(() => ''); let turn = 0
  const players = new Map(); let serial = 0, out = [], sent = new Map(), since = 0, purses = 0, clock = 0;
  const changing = new Map(), known = new Map(); // structure -> when to check it; token -> id, for players who come back

  const tell = (type, data, skip = null) => out.push([JSON.stringify([type, data]), skip]);
  events.on('cells', (e) => { tell('cells', packCells(e.structure, e)); if (!changing.has(e.structure)) changing.set(e.structure, clock + CHECK); });
  for (const type of Object.keys(EVENTS)) events.on(type, (e) => (type !== 'spray' || Math.random() < 0.35) && tell(type, packEvent(type, type === 'demolished' ? { ...e, falling: e.structure.cells.falling } : e), OWN.has(type) ? e.actor?.id : null)); // water is sent now and then, not every step
  events.on('scaffold', ({ scaffold: c }) => tell('scaffold', packScaffold(c))); events.on('toppled', ({ scaffold: c, actor }) => tell('toppled', [c.id, actor?.id ?? null, c.riders.size]));
  function tellWeak() { // where the weak points are, whenever that changes
    const now = new Map(); for (const [s, w] of weak.all) now.set(s, JSON.stringify([s.index, w.points.filter((p) => !p.hit).map((p) => [p.x, p.y, p.z].map((n) => Math.round(n * 100) / 100))]));
    for (const [s, t] of now) if (sent.get(s) !== t) tell('weak', JSON.parse(t)); for (const s of sent.keys()) if (!now.has(s)) tell('weak', [s.index, []]); sent = now;
  }
  const flames = () => new Map([...fires.all].map(([s, f]) => [s, JSON.stringify([s.index, packList([...f.burning.keys()].sort((a, b) => a - b))])])); let lit = new Map();
  function tellFlames() { const now = flames(); for (const [s, t] of now) if (lit.get(s) !== t) tell('flames', JSON.parse(t)); for (const s of lit.keys()) if (!now.has(s)) tell('flames', [s.index, '']); lit = now; }
  const all = (message, but = null) => { const text = JSON.stringify(message); for (const p of players.values()) if (p !== but) p.send(text); };
  const about = (p) => ({ id: p.actor.id, name: p.actor.name, team: p.actor.team, at: p.at });

  function snapshot() {
    for (const s of destruction.damaged) if (!changing.has(s)) changing.set(s, clock); // so a newcomer whose copy is built differently finds out at once
    return { bots: npcs.all.map((n, i) => [n.actor.id, n.actor.name, n.actor.team, packBot(n, i)]), scaffolds: scaffolds.list.filter((c) => c.levels).map(packScaffold), shields: [...shop.shields].map(([s, left]) => [s.index, Math.round(left * 10) / 10]), powers: [...shop.powers].map(([key, list]) => [key, list.map((o) => [o.item, Math.round(o.left * 10) / 10, o.off ? 1 : 0, Math.round(o.total)])]), squads: [...shop.squads], camps: camps.list.map((c) => [c.x, c.z, Math.ceil(c.down)]), flames: [...lit.values()].map((t) => JSON.parse(t)), world: [...destruction.damaged].map((s) => packWhole(s)), weak: [...sent.values()].map((t) => JSON.parse(t)), ledger: [...stats.ledger.values()].map((r) => [r.actor.id, r.actor.name, r.actor.team, r.destroyed, r.restored]) };
  }

  function join(send, { name, team, token }) {
    const back = typeof token === 'string' ? known.get(token) : null; players.get(back)?.drop(); // the same page again, before its old connection was found dead
    if (players.size >= MAX_PLAYERS) return null;
    flush(); // the newcomer gets the campus as it is, not what led up to it
    const id = back ?? `p${++serial}`, pass = back ? token : crypto.randomUUID(), state = { x: 0, y: 0, z: 0 }, p = { send, state, at: null, pending: null, job: null, pace: 1, purse: '', moved: false, replays: 0, renamed: -1, asked: new Map(), actor: { id, name: cleanName(name) || `Player ${id.slice(1)}`, team: TEAMS.includes(team) ? team : 'usc', kind: 'remote' } };
    p.mover = { state, fling(dx, dz, push, lift) { p.send(JSON.stringify({ t: 'fling', dx, dz, push, lift })); } };
    p.onFlung = () => { p.job = null; };
    send(JSON.stringify({ t: 'welcome', v: VERSION, id, token: pass, name: p.actor.name, players: [...players.values()].map(about), ...snapshot(), ...(free && { free }) }));
    all({ t: 'join', player: about(p) }); players.set(id, p); known.set(pass, id);
    p.drop = () => { if (players.get(id) !== p) return; players.delete(id); const i = destruction.bodies.indexOf(state); if (i >= 0) destruction.bodies.splice(i, 1); const j = npcs.players.indexOf(p); if (j >= 0) npcs.players.splice(j, 1); all({ t: 'leave', id }); };
    return { id, receive(m) { if (players.get(id) === p) receive(p, m); }, leave: p.drop };
  }

  function receive(p, m) { // anything malformed is ignored
    if (m?.t === 'move') {
      if (!nums(m.p, 7) || !campus.inside(m.p[0], m.p[2]) || Math.abs(m.p[1]) > 2000) return; if (!p.at) { destruction.bodies.push(p.state); npcs.players.push(p); }
      const [x, y, z, heading, pitch, flags, tool] = m.p; p.heading = heading; Object.assign(p.state, { x, y, z, grounded: !!(flags & GROUNDED) }); const at = [x, y, z, heading, pitch, flags & (FLYING | USING | GROUNDED), TOOL_IDS[tool] ? tool : 0].map((n) => Math.round(n * 100) / 100); if (!p.at?.every((n, i) => n === at[i])) p.moved = true; p.at = at;
    } else if (m?.t === 'team') {
      if (!TEAMS.includes(m.team) || m.team === p.actor.team) return; p.actor = { ...p.actor, team: m.team }; p.job = p.pending = null; all({ t: 'team', id: p.actor.id, team: m.team });
    } else if (m?.t === 'name') {
      const name = cleanName(m.name) || `Player ${p.actor.id.slice(1)}`; if (name === p.actor.name || clock - p.renamed < 0.25) return; p.renamed = clock; p.actor = { ...p.actor, name }; const r = stats.ledger.get(p.actor.id); if (r) r.actor = p.actor; all({ t: 'name', id: p.actor.id, name });
    } else if (m?.t === 'resync') { const s = registry.list[m.s]; if (s?.grid && p.replays < REPLAYS) { p.replays++; p.asked.set(s, m.shape === true || p.asked.get(s) === true); }
    } else if (!p.at) return; // everything else needs a place to do it from
    else if (m?.t === 'use') {
      const dir = unit(m.dir), t = m.tool !== 'wrench' && (LOADOUT[p.actor.team].includes(m.tool) || (Object.hasOwn(TOOLS, m.tool) && TOOLS[m.tool].power && shop.power(p.actor)?.item === TOOLS[m.tool].power)) ? TOOLS[m.tool] : null; if (!t || !dir || !nums(m.eye, 3) || !nums(m.from, 3)) return;
      const eye = xyz(m.eye), from = xyz(m.from); if ([eye, from].some((q) => Math.hypot(q.x - p.state.x, q.y - p.state.y, q.z - p.state.z) > NEAR)) return;
      const wait = tools.wait(p.actor, m.tool); if (wait <= LATE) p.pending = { tool: m.tool, eye, dir, from };
    } else if (m?.t === 'kick') { const d = unit(m.dir); if (d) tools.kick(p.actor, p.state, d, [...[...players.values()].filter((o) => o !== p && o.at), ...npcs.all.filter((n) => n.active)]); }
    else if (m?.t === 'work') { p.job = p.actor.team === 'ucla' ? registry.list[m.s] ?? null : null; p.pace = Number.isFinite(m.pace) ? Math.max(RHYTHM.slow, Math.min(RHYTHM.fast, m.pace)) : 1; }
    else if (m?.t === 'stow' && typeof m.item === 'string') shop.stow(p.actor, m.item);
    else if (m?.t === 'buy' && typeof m.item === 'string') shop.buy(p.actor, m.item, registry.list[m.s] ?? null, p.state);
  }

  function step(dt) {
    clock += dt; for (const p of players.values()) {
      p.replays = Math.max(0, p.replays - REPLAYS * dt);
      const u = p.pending; if (u && tools.wait(p.actor, u.tool) <= 0) { p.pending = null; tools.use(p.actor, u.tool, u.eye, u.dir, u.from, p.state); }
      if (p.job && registry.distanceTo(p.job, p.state.x, p.state.z) <= TOOLS.wrench.reach + 2 && !repairs.join(p.job, p.actor, p.state, Infinity, p.pace)) p.job = null;
      p.y = p.state.y;
    }
    const here = [...players.values()].filter((p) => p.at); npcs.rally(); // raiders come when there is a Bruin to face them, and a few when there are not many Trojans
    world.step(dt, here.length ? here.map((p) => p.state) : null);
    for (const p of players.values()) if (p.at && p.state.y !== p.y) p.send(JSON.stringify({ t: 'raise', y: p.state.y })); // a block was put where they stand
    if ((purses += dt) > 0.25) { purses = 0; for (const p of players.values()) { const { points, charges, stow } = shop.purse(p.actor), t = JSON.stringify({ t: 'purse', points, charges, stow }), key = p.actor.team + t; if (key !== p.purse) { p.purse = key; p.send(t); } } }
    if ((since += dt) > 0.25 || out.length) { since = 0; tellWeak(); tellFlames(); }
    let n = 0; if (players.size) for (const [s, due] of changing) if (due <= clock) { changing.delete(s); tell('check', [s.index, stateOf(s.grid), shapeOf(s.grid)]); if (++n >= CHECKS) break; } // last of the step, so it speaks of all that came before
    flush();
  }
  function flush() { // one message a step to each player, and none if nothing happened
    const at = `[${[...players.values()].filter((p) => p.moved).map((p) => JSON.stringify([p.actor.id, ...p.at])).join(',')}]`, common = out.some(([, skip]) => skip) ? null : out.map(([t]) => t).join(','); for (const p of players.values()) p.moved = false; let b = '';
    for (let i = turn = (turn + 1) % BOTS; i < npcs.all.length; i += BOTS) { const t = packBot(npcs.all[i], i).join(','); if (t !== told[i]) { told[i] = t; b += (b && ',') + t; } } // the ones that did something
    for (const p of players.values()) {
      const e = common ?? out.filter(([, skip]) => skip !== p.actor.id).map(([t]) => t).join(','), own = [...p.asked].map(([s, shape]) => JSON.stringify(['whole', packWhole(s, shape)])).join(','); p.asked.clear();
      if (e || own || b || at !== '[]') p.send(`{"t":"tick","e":[${e}${e && own ? ',' : ''}${own}],"p":${at}${b && `,"b":[${b}]`}}`);
    }
    out = [];
  }
  return { world, players, join, step };
}
