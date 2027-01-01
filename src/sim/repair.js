// Whole-building repair. Bruins join the crew of a building; the crew first puts out any fire, then rebuilds everything from the ground up.
// A bigger crew is faster. Blocks are picked a moment before they land, so they can be seen flying in.
// Events: 'placing' { structure, cells, time } blocks on their way, 'spray' { structure, point, from }, 'fix' { point, actor }
import { REPAIR } from '../config.js';
import { cellCenter } from './voxels.js';

const HOLD = 0.4; // seconds a Bruin stays on the crew without asking again
const hash = (k) => ((k * 2654435761) >>> 0) / 4294967296;

export function createRepairs({ destruction, fires, events, boost = () => 1 }) {
  const crews = new Map(); // structure -> { members, total, owed, flying: [{ k, due }], held: Set, clock, turn, stuck }
  events.on('cells', ({ structure, broken }) => { if (broken.length) { const c = crews.get(structure); if (c) c.from = 0; } });
  events.on('kick', ({ target }) => { for (const c of crews.values()) c.members.delete(target.id); }); // knocked off the job
  const needs = (s) => destruction.damaged.has(s) || fires.on(s);
  const seconds = (blocks) => Math.min(REPAIR.most, REPAIR.least + Math.sqrt(blocks) * REPAIR.perRoot); // for one player alone

  function join(s, actor, from, reach = Infinity, pace = 1) { // ask again every step to stay on. pace: how fast a player works, see rhythm.js
    if (!needs(s)) return false;
    let c = crews.get(s); if (!c) crews.set(s, c = { members: new Map(), total: 0, owed: 0, flying: [], held: new Set(), clock: 0, turn: 0, stuck: 0, from: 0 });
    c.members.set(actor.id, { actor, from, reach, pace, until: c.clock + HOLD }); return true;
  }
  function strength(c) {
    let players = 0; for (const m of c.members.values()) if (m.actor.kind !== 'npc') players += m.pace * boost(m.actor); return Math.min(REPAIR.top, players); // builder bots lay their own blocks, see builders.js, and fight only the flames beside them
  }

  function pick(s, c, count) { // the lowest blocks that would hold, in no obvious order within a few layers
    const g = s.grid, found = [], loose = []; let first = -1, stop = g.n;
    for (let k = c.from; k < stop; k++) {
      const h = g.hp[k]; if (!h || h === 255 || c.held.has(k)) continue; if (first < 0) first = k;
      if (h > 1) { loose.push(k); continue; }
      if (!destruction.buildable(g, k, c.held) || destruction.occupied(g, k)) continue;
      found.push(k); if (found.length >= count * 3 && stop === g.n) stop = Math.min(g.n, ((k / g.layer) | 0) * g.layer + g.layer * 2);
      if (loose.length > 400) break;
    }
    c.from = first < 0 ? 0 : first - (first % g.layer);
    found.sort((a, b) => ((a / g.layer) | 0) + hash(a) * 2 - ((b / g.layer) | 0) - hash(b) * 2); return { found: found.slice(0, count), loose };
  }

  function work(s, c, dt) {
    const g = s.grid, list = [...c.members.values()], lead = list.find((m) => m.actor.kind !== 'npc') ?? list[0];
    if (fires.on(s)) {
      const spray = (k, m) => { if (k >= 0 && m.from) events.emit('spray', { structure: s, point: cellCenter(g, k), from: m.from }); }, players = list.filter((m) => m.actor.kind !== 'npc');
      if (players.length) { const k = fires.douse(s, strength(c), dt, lead.actor); for (const m of players) spray(k, m); }
      for (const m of list) if (m.actor.kind === 'npc') spray(fires.douseNear(s, REPAIR.hose, dt, m.actor, m.from, m.reach), m);
      return;
    }
    const hands = list.filter((m) => m.actor.kind !== 'npc'); if (!hands.length || s.cells.falling || !destruction.damaged.has(s)) return;
    c.total = Math.max(c.total, s.cells.missing); c.owed = Math.min(600, c.owed + (Math.max(40, c.total) / seconds(c.total)) * strength(c) * dt);
    if (c.owed < 1) return;
    const n = Math.floor(c.owed), { found, loose } = pick(s, c, n); c.owed -= n;
    if (loose.length) destruction.rebuild(s, loose, lead.actor);
    if (found.length) { c.stuck = 0; const who = hands[c.turn++ % hands.length].actor; for (const k of found) { c.held.add(k); c.flying.push({ k, due: c.clock + REPAIR.flight, who }); } events.emit('placing', { structure: s, cells: found, time: REPAIR.flight }); }
    else if (!c.flying.length && (c.stuck += dt) > 0.05) { destruction.lift(s); c.from = 0; } // only blocks somebody stands in are left: up they go
  }

  function update(dt) {
    for (const [s, c] of crews) {
      c.clock += dt; for (const [id, m] of c.members) if (m.until < c.clock) c.members.delete(id);
      const by = new Map();
      while (c.flying.length && c.flying[0].due <= c.clock) {
        const { k, who } = c.flying.shift(), g = s.grid; c.held.delete(k);
        if (g.hp[k] !== 1 || !destruction.buildable(g, k) || destruction.occupied(g, k)) { c.from = 0; continue; } // what it was to rest on is gone again
        destruction.rebuild(s, [k], who, true); by.has(who) ? by.get(who).push(k) : by.set(who, [k]);
      }
      for (const [who, landed] of by) { destruction.announce(s, landed, who); events.emit('fix', { point: cellCenter(s.grid, landed[0]), actor: who }); }
      if (c.members.size) work(s, c, dt); else if (!c.flying.length) { crews.delete(s); continue; }
      if (!needs(s)) crews.delete(s);
    }
  }
  const working = (actor) => { for (const c of crews.values()) if (c.members.has(actor.id)) return true; return false; };
  return { join, update, needs, working, crew(s) { const c = crews.get(s); return c ? { size: fires.on(s) ? c.members.size : [...c.members.values()].filter((m) => m.actor.kind !== 'npc').length, speed: strength(c) } : { size: 0, speed: 0 }; }, crews, seconds };
}
