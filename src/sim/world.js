// Puts the whole simulation together, without any drawing. The page, the game server and the checks can all run it.
// replica: the page's copy when playing online. The server decides what happens; the copy only guesses at your own swings, rockets
// and cooldowns, and is told the rest (see net/replica.js). So nothing in it reacts to events by itself, and its blasts break nothing.
import { createDestruction } from './destruction.js';
import { createCollision } from './collision.js';
import { createPaths } from './paths.js';
import { createFires } from './fire.js';
import { createRepairs } from './repair.js';
import { createScaffolds } from './scaffolds.js';
import { createWeakPoints } from './weakpoints.js';
import { createCamps } from './camps.js';
import { createBuses } from './buses.js';
import { createTools } from './tools.js';
import { createShop } from './shop.js';
import { createPowers } from './powers.js';
import { createStats } from './stats.js';
import { createNpcs } from './npc.js';

const GUESSED = new Set(['swing', 'hit', 'launch', 'strike']); // what a replica's tools may announce

// boundary: the edge of campus, [x, z, ...], for the Trojans' buses. fires: false for none at all, 'thrown' for only those of fireballs. paths: may be shared between worlds of the same campus
export function createWorld({ registry, terrain, inside, events, boundary = null, trees = null, replica = false, fires: burn = true, paths = createPaths(registry, terrain, inside) }) {
  const deaf = replica ? { on() {}, emit: events.emit } : events;
  const collision = createCollision(registry, terrain, trees), destruction = createDestruction(registry, events), fires = createFires({ registry, destruction, events: deaf, ...(burn === 'thrown' ? { chance: 0 } : burn ? {} : { random: () => 1 }) }), repairs = createRepairs({ destruction, fires, events: deaf, boost: (a) => shop.boost(a) }), scaffolds = createScaffolds({ registry, terrain, paths, inside, events: deaf }), weak = createWeakPoints({ destruction, collision, terrain, events: deaf });
  const shop = createShop({ registry, destruction, fires, events: deaf });
  const camps = createCamps({ terrain, events }), buses = createBuses({ registry, terrain, paths, inside, events: deaf });
  const tools = createTools({ shop, camps: replica ? { raycast: camps.raycast, hit() {} } : camps, ignite: replica || !burn ? null : fires.ignite, rivals: () => (replica ? [] : [...npcs.all.filter((n) => n.active), ...npcs.players]), collision, destruction: replica ? { blast: () => 0 } : destruction, registry, repairs, scaffolds: replica ? { ...scaffolds, hit() {} } : scaffolds, events: replica ? { emit(type, data) { if (GUESSED.has(type)) events.emit(type, data); } } : events });
  const stats = createStats(events), npcs = createNpcs({ camps, buses, shop, boundary, registry, destruction, repairs, fires, scaffolds, tools, collision, terrain, paths, inside, events: deaf }), powers = createPowers({ shop, destruction, registry, camps, people: npcs.players });
  // focus: where the players are, one place or a list. Bots stand still without any
  function step(dt, focus) {
    shop.update(dt); if (replica) { tools.update(dt); fires.grow(dt); stats.tick(dt); return; }
    if (focus) npcs.update(dt, focus); powers.update(dt); camps.update(dt); tools.update(dt); fires.update(dt); repairs.update(dt); destruction.update(dt); weak.update(dt); stats.tick(dt);
  }
  return { registry, terrain, inside, events, paths, collision, destruction, fires, repairs, scaffolds, camps, buses, weak, shop, tools, stats, npcs, step };
}
