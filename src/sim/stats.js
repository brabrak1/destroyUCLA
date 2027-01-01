// Who did what: live totals per actor, leaderboards, and the event feed's wording.
// Everything comes from events, so a server can keep the same ledger later.
import { SHOP } from '../config.js';
const plural = (n) => (n === 1 ? '1 block' : `${n.toLocaleString()} blocks`);

export function createStats(events) {
  const ledger = new Map(), feed = [];
  let clock = 0, serial = 0;
  const row = (a) => { if (!ledger.has(a.id)) ledger.set(a.id, { actor: a, destroyed: 0, restored: 0, byStructure: new Map() }); return ledger.get(a.id); };
  // Repeated actions on one building become one growing line
  function say(key, text, team) {
    const last = feed.find((f) => f.key === key && clock - f.at < 12);
    if (last) { last.text = text(last.n = (last.n ?? 0) + 1, last); last.at = clock; } else {
      const line = { id: ++serial, key, at: clock, team, n: 1, sum: 0 }; line.text = text(1, line); feed.unshift(line); feed.length = Math.min(feed.length, 40);
    }
    events.emit('feed', feed);
  }
  const tally = (kind, verb) => ({ structure, actor, cells }) => {
    const r = row(actor); r[kind] += cells;
    const b = r.byStructure.get(structure.id) ?? { name: structure.name, destroyed: 0, restored: 0 }; b[kind] += cells; r.byStructure.set(structure.id, b);
    say(`${actor.id}/${kind}/${structure.id}`, (n, line) => { line.sum = (line.sum ?? 0) + cells; return `${actor.name} ${verb} ${plural(line.sum)} of ${structure.name}`; }, actor.team);
  };
  events.on('damage', tally('destroyed', 'destroyed'));
  events.on('repair', tally('restored', 'rebuilt'));
  events.on('level', ({ structure, level, actor }) => say(`level/${structure.id}/${level}`, () => (level >= 90 ? `${structure.name} has been flattened` : `${structure.name} is ${level}% destroyed`), actor.team));
  events.on('restored', ({ structure }) => say(`restored/${structure.id}/${clock}`, () => `${structure.name} is fully restored`, 'ucla'));
  events.on('fire', ({ structure, actor }) => say(`fire/${structure.id}/${clock}`, () => `${structure.name} is on fire`, actor.team));
  events.on('doused', ({ structure, actor }) => say(`doused/${structure.id}/${clock}`, () => `${actor.name} put out the fire at ${structure.name}`, 'ucla'));
  events.on('burnt', ({ structure }) => say(`burnt/${structure.id}/${clock}`, () => `${structure.name} has burnt ${structure.cells.missing > structure.cells.total * 0.6 ? 'down' : 'out'}`, 'usc'));
  events.on('toppled', ({ scaffold, actor }) => { if (actor) say(`toppled/${actor.id}/${clock}`, () => `${actor.name} knocked down ${scaffold.riders.size ? 'a scaffold with Bruins on it' : 'a scaffold'}`, actor.team); });
  events.on('exposed', ({ structure, points }) => say(`exposed/${structure.id}/${clock}`, () => `${structure.name} is failing: ${points.length} weak point${points.length === 1 ? '' : 's'}`, 'usc'));
  events.on('weakhit', ({ structure, actor, left }) => { if (left) say(`weak/${structure.id}/${clock}`, () => `${actor.name} broke a weak point of ${structure.name}, ${left} left`, actor.team); });
  events.on('demolished', ({ structure, actor }) => say(`down/${structure.id}/${clock}`, () => `${actor.name} brought down ${structure.name}`, actor.team));
  events.on('bought', ({ actor, item, structure }) => say(`bought/${actor.id}/${clock}`, () => (structure ? `${actor.name} put a shield on ${structure.name}` : `${actor.name} bought: ${SHOP[item].name}`), actor.team));
  events.on('camp', ({ camp, actor, up }) => say(`camp/${camp.id}/${clock}`, () => (up ? 'A Bruin camp is back up' : `${actor.name} wrecked a Bruin camp`), up ? 'ucla' : 'usc'));
  events.on('bus', ({ riders }) => say(`bus/${clock}`, () => `A bus brings ${riders} Trojan${riders === 1 ? '' : 's'}`, 'usc'));
  events.on('unshielded', ({ structure }) => say(`unshielded/${structure.id}/${clock}`, () => `The shield on ${structure.name} is gone`, 'usc'));
  events.on('kick', ({ actor, target }) => say(`kick/${actor.id}/${clock}`, () => `${actor.name} kicked ${target.kind === 'player' ? 'you' : target.name} across campus`, actor.team));
  return {
    ledger, feed, row, tick(dt) { clock += dt; }, get clock() { return clock; },
    board(kind) { return [...ledger.values()].filter((r) => r[kind] > 0).sort((a, b) => b[kind] - a[kind]); },
    total(kind) { let n = 0; for (const r of ledger.values()) n += r[kind]; return n; },
  };
}
