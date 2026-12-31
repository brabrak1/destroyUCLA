// What is happening where: which buildings are being attacked or rebuilt right now, and by how many. Reads the simulation, never changes it.
const FRESH = 20; // seconds a hit still counts as an attack
import { lifeLost } from '../sim/voxels.js';
const people = (n, who) => `${n ? n : 'no'} ${who}${n === 1 ? '' : 's'}`;
export const standing = (s) => Math.floor(100 * (1 - lifeLost(s)));

export function createSituation({ destruction, fires, npcs, events, stats }) {
  const hits = new Map(); // structure -> actor id -> when
  events.on('damage', ({ structure, actor }) => { if (!hits.has(structure)) hits.set(structure, new Map()); hits.get(structure).set(actor.id, stats.clock); });
  events.on('restored', ({ structure }) => hits.delete(structure));

  function read() {
    const all = new Map(), at = (s) => { if (!all.has(s)) all.set(s, { structure: s, attackers: new Set(), coming: 0, bruins: 0 }); return all.get(s); };
    for (const s of destruction.damaged) at(s);
    for (const [s, by] of hits) for (const [id, when] of by) if (stats.clock - when < FRESH) at(s).attackers.add(id);
    for (const n of npcs.all) if (n.active && n.target && (n.state === 'work' || n.state === 'walk' || n.state === 'climb')) {
      if (n.actor.team === 'ucla') at(n.target).bruins++; else if (n.state === 'work') at(n.target).attackers.add(n.actor.id); else if (!at(n.target).attackers.has(n.actor.id)) at(n.target).coming++;
    }
    return [...all.values()].map(({ structure, attackers, coming, bruins }) => {
      const n = attackers.size, kind = n || coming || fires.on(structure) ? 'attack' : bruins ? 'rebuild' : 'damaged';
      const note = n ? `${people(n, 'Trojan')} attacking, ${people(bruins, 'Bruin')} there` : coming ? `${people(coming, 'Trojan')} closing in` : fires.on(structure) ? `On fire, ${people(bruins, 'Bruin')} there` : bruins ? `${people(bruins, 'Bruin')} rebuilding` : 'No Bruins there yet';
      return { structure, kind, count: n || coming || bruins, note, left: standing(structure) };
    }).sort((a, b) => a.left - b.left || a.structure.name.localeCompare(b.structure.name));
  }
  return { read };
}
