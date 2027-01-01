// The shop: players are paid a point for every block, Trojans for those they destroy and Bruins for those they rebuild, and spend them here. What there is to buy is in SHOP
// in config.js. What bought things destroy pays nothing, or it would buy the next one. An item with `soon` is only shown. To make one work: give it a `kind` handled in buy(), or a new kind, and take `soon` away.
//   kind 'charge': kept until used, see take().   kind 'shield': on a building at once, for `seconds`.   kind 'power': on the player at once, for `seconds`, see power(). Powers and charges can be put away and taken out again, see stow().
// Playing online the server has the real one. The page's copy earns nothing by itself and is told what you have.
// Events: 'bought' { actor, item, structure }, 'unshielded' { structure }, 'ended' { key, item } a power ran out, 'stowed' { actor, item, off, left } a power was put away or taken out
import { SHOP, SHIELD_REACH } from '../config.js';

export function createShop({ registry, destruction, fires, events }) {
  let free = false; const purses = new Map(), shields = new Map(), powers = new Map(); // powers: `${team}/${player}` -> { item, left, off } off: put away, its clock stands still
  // `${team}/${player}` -> { points, charges: { item: how many } }; structure -> seconds left. stow: charges are put away
  const purse = (a) => { const key = `${a.team}/${a.id}`; if (!purses.has(key)) purses.set(key, { points: 0, charges: {} }); return purses.get(key); };
  const earn = (actor, n) => { if (actor && actor.kind !== 'npc') purse(actor).points += n; };
  events.on('damage', ({ actor, cells, unpaid }) => { if (actor?.team === 'usc' && !unpaid) earn(actor, cells); }); events.on('repair', ({ actor, cells }) => { if (actor?.team === 'ucla') earn(actor, cells); });

  // Why this cannot be bought now, in words for the player, or null if it can. at: where they stand
  function why(actor, id, structure, at) {
    const item = Object.hasOwn(SHOP, id) ? SHOP[id] : null; if (!item || item.team !== actor.team) return 'That is not for sale here'; if (item.soon) return `${item.name} is coming soon`;
    if (item.kind === 'shield') {
      if (!structure || structure.walkable || registry.distanceTo(structure, at.x, at.z) > SHIELD_REACH) return 'Look at a building near you first'; if (shields.has(structure)) return `${structure.name} already has a shield`; if (structure.cells.falling) return `${structure.name} is coming down`;
    }
    if (item.kind === 'power' && power(actor)) return `Press X to put your ${SHOP[power(actor).item].name} away first`;
    const short = free ? 0 : item.price - purse(actor).points; return short > 0 ? `${short.toLocaleString()} more blocks to go` : null;
  }
  function buy(actor, id, structure = null, at = null) {
    if (why(actor, id, structure, at)) return false; const item = SHOP[id], p = purse(actor), on = item.kind === 'shield' ? structure : null; if (!free) p.points -= item.price;
    if (item.kind === 'charge') { p.charges[id] = (p.charges[id] ?? 0) + 1; p.stow = false; } else if (item.kind === 'power') grant(`${actor.team}/${actor.id}`, id); else if (on) { shield(on, item.seconds); fires.quench(on, actor); }
    events.emit('bought', { actor, item: id, structure: on }); return true;
  }
  const owned = (a) => powers.get(`${a.team}/${a.id}`) ?? null, power = (a) => { const p = owned(a); return p && !p.off ? p : null; }; // power: only while it is in use
  function grant(key, item, left = SHOP[item].seconds, off = false) { powers.set(key, { item, left, off }); } // in place of one put away
  function stow(actor, id) { // puts it away, or takes it out again
    const p = owned(actor), c = purse(actor); if (p?.item === id) { p.off = !p.off; events.emit('stowed', { actor, item: id, off: p.off, left: p.left }); return true; }
    if (!Object.hasOwn(c.charges, id) || !c.charges[id]) return false; c.stow = !c.stow; return true;
  }
  function shield(s, seconds) { shields.set(s, seconds); destruction.guarded.add(s); }
  function drop(s) { shields.delete(s); destruction.guarded.delete(s); }
  const holds = (actor, id) => { const p = purses.get(`${actor.team}/${actor.id}`); return !!p && !p.stow && (p.charges[id] ?? 0) > 0; }; // and has it out
  return {
    get free() { return free; }, set free(on) { free = on; }, // free: for trying things out, see FREE_SHOP in server/index.mjs
    why, buy, earn, shield, shields, holds, purse, power, owned, stow, grant, powers,
    body: (a) => SHOP[power(a)?.item]?.body ?? null, // what they have turned into
    boost: (a) => SHOP[power(a)?.item]?.boost ?? 1, // how many times faster they repair
    take(actor, id) { if (!holds(actor, id)) return false; purse(actor).charges[id]--; return true; }, // uses one up
    told(actor, points, charges, stow = false) { Object.assign(purse(actor), { points, charges, stow }); }, // by the server
    clear() { for (const s of [...shields.keys()]) drop(s); powers.clear(); },
    update(dt) { for (const [s, left] of shields) if (left > dt) shields.set(s, left - dt); else { drop(s); events.emit('unshielded', { structure: s }); }
      for (const [key, p] of powers) if (!p.off && (p.left -= dt) <= 0) { powers.delete(key); events.emit('ended', { key, item: p.item }); } },
  };
}
