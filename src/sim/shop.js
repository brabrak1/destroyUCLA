// The shop: players are paid a point for every block, Trojans for those they destroy and Bruins for those they rebuild, and spend them here. What there is to buy is in SHOP
// in config.js. What a mega missile destroys pays nothing, or it would buy the next one. An item with `soon` is only shown. To make one work: give it a `kind` handled in buy(), or a new kind, and take `soon` away.
//   kind 'charge': kept until used, see take().   kind 'shield': on a building at once, for `seconds`.
// Playing online the server has the real one. The page's copy earns nothing by itself and is told what you have.
// Events: 'bought' { actor, item, structure }, 'unshielded' { structure }
import { SHOP, SHIELD_REACH } from '../config.js';

export function createShop({ registry, destruction, fires, events }) {
  const purses = new Map(), shields = new Map(); // `${team}/${player}` -> { points, charges: { item: how many } }; structure -> seconds left
  const purse = (a) => { const key = `${a.team}/${a.id}`; if (!purses.has(key)) purses.set(key, { points: 0, charges: {} }); return purses.get(key); };
  const earn = (actor, n) => { if (actor && actor.kind !== 'npc') purse(actor).points += n; };
  events.on('damage', ({ actor, cells, unpaid }) => { if (actor?.team === 'usc' && !unpaid) earn(actor, cells); }); events.on('repair', ({ actor, cells }) => { if (actor?.team === 'ucla') earn(actor, cells); });

  // Why this cannot be bought now, in words for the player, or null if it can. at: where they stand
  function why(actor, id, structure, at) {
    const item = Object.hasOwn(SHOP, id) ? SHOP[id] : null; if (!item || item.team !== actor.team) return 'That is not for sale here'; if (item.soon) return `${item.name} is coming soon`;
    if (item.kind === 'shield') {
      if (!structure || structure.walkable || registry.distanceTo(structure, at.x, at.z) > SHIELD_REACH) return 'Look at a building near you first'; if (shields.has(structure)) return `${structure.name} already has a shield`; if (structure.cells.falling) return `${structure.name} is coming down`;
    }
    const short = item.price - purse(actor).points; return short > 0 ? `${short.toLocaleString()} more blocks to go` : null;
  }
  function buy(actor, id, structure = null, at = null) {
    if (why(actor, id, structure, at)) return false; const item = SHOP[id], p = purse(actor), on = item.kind === 'shield' ? structure : null; p.points -= item.price;
    if (item.kind === 'charge') p.charges[id] = (p.charges[id] ?? 0) + 1; else if (on) { shield(on, item.seconds); fires.quench(on, actor); }
    events.emit('bought', { actor, item: id, structure: on }); return true;
  }
  function shield(s, seconds) { shields.set(s, seconds); destruction.guarded.add(s); }
  function drop(s) { shields.delete(s); destruction.guarded.delete(s); }
  const holds = (actor, id) => (purses.get(`${actor.team}/${actor.id}`)?.charges[id] ?? 0) > 0;
  return {
    why, buy, earn, shield, shields, holds, purse,
    take(actor, id) { if (!holds(actor, id)) return false; purse(actor).charges[id]--; return true; }, // uses one up
    told(actor, points, charges) { Object.assign(purse(actor), { points, charges }); }, // by the server
    clear() { for (const s of [...shields.keys()]) drop(s); },
    update(dt) { for (const [s, left] of shields) if (left > dt) shields.set(s, left - dt); else { drop(s); events.emit('unshielded', { structure: s }); } },
  };
}
