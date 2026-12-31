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
import { createTools } from './tools.js';
import { createShop } from './shop.js';
import { createStats } from './stats.js';
import { createNpcs } from './npc.js';

const GUESSED = new Set(['swing', 'hit', 'launch', 'strike']); // what a replica's tools may announce

// fires: false keeps missiles from starting any. paths: may be shared between worlds of the same campus
export function createWorld({ registry, terrain, inside, events, trees = null, replica = false, fires: burn = true, paths = createPaths(registry, terrain, inside) }) {
  const deaf = replica ? { on() {}, emit: events.emit } : events;
  const collision = createCollision(registry, terrain, trees), destruction = createDestruction(registry, events), fires = createFires({ registry, destruction, events: deaf, ...(burn ? {} : { random: () => 1 }) }), repairs = createRepairs({ destruction, fires, events: deaf }), scaffolds = createScaffolds({ registry, terrain, paths, inside, events: deaf }), weak = createWeakPoints({ destruction, collision, terrain, events: deaf });
  const shop = createShop({ registry, destruction, fires, events: deaf });
  const tools = createTools({ shop, collision, destruction: replica ? { blast: () => 0 } : destruction, registry, repairs, scaffolds: replica ? { ...scaffolds, hit() {} } : scaffolds, events: replica ? { emit(type, data) { if (GUESSED.has(type)) events.emit(type, data); } } : events });
  const stats = createStats(events), npcs = createNpcs({ registry, destruction, repairs, fires, scaffolds, tools, collision, terrain, paths, inside, events: deaf });
  // focus: where the players are, one place or a list. Bots stand still without any
  function step(dt, focus) {
    shop.update(dt); if (replica) { tools.update(dt); stats.tick(dt); return; }
    if (focus) npcs.update(dt, focus); tools.update(dt); fires.update(dt); repairs.update(dt); destruction.update(dt); weak.update(dt); stats.tick(dt);
  }
  return { registry, terrain, inside, events, paths, collision, destruction, fires, repairs, scaffolds, weak, shop, tools, stats, npcs, step };
}
