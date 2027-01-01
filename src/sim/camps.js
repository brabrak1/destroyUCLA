// The Bruins' camps, where their builder teams wait until something is hit. Trojans can wreck one: nobody sets out from it until it is back up.
// Camp { id, x, z, y, hp, down } down: seconds until it stands again, 0 while it does
// Events: 'camp' { camp, actor, up } when one is wrecked, and when it is back
import { CAMPS } from '../config.js';

export function createCamps({ terrain, events }) {
  const list = [];
  const set = (spots) => { list.length = 0; for (const [i, [x, z, down = 0]] of spots.entries()) list.push({ id: i, x, z, y: terrain.heightAt(x, z), hp: CAMPS.hits, down }); };
  function hit(c, actor, by = 1) { if (c.down || actor?.team !== 'usc' || (c.hp -= by) > 0) return; c.down = CAMPS.down; c.hp = CAMPS.hits; events.emit('camp', { camp: c, actor, up: false }); }
  // Whatever goes off at a place. r: how far it reaches
  function blow(at, r, actor, by = r >= 7 ? CAMPS.hits : 4) { for (const c of list) if (Math.hypot(at.x - c.x, at.z - c.z) < r + CAMPS.size * 0.6 && Math.abs(at.y - c.y) < r + 4) hit(c, actor, by); }
  events.on('explosion', ({ at, radius, actor }) => blow(at, radius, actor));
  // Distance along a unit ray to the nearest tent: { camp, t, point } or null. A camp is as good as a low drum
  function raycast(o, d, max) {
    let best = null; for (const c of list) { if (c.down) continue; const r = CAMPS.size * 0.6, ox = o.x - c.x, oz = o.z - c.z, a = d.x * d.x + d.z * d.z, b = ox * d.x + oz * d.z, q = b * b - a * (ox * ox + oz * oz - r * r); if (a < 1e-9 || q < 0) continue;
      const t = Math.max(0.3, (-b - Math.sqrt(q)) / a), y = o.y + d.y * t; if (t > (best?.t ?? max) || (-b + Math.sqrt(q)) / a < 0 || y < c.y - 1 || y > c.y + 3) continue; best = { camp: c, t, point: { x: o.x + d.x * t, y, z: o.z + d.z * t } }; } return best;
  }
  function update(dt) { for (const c of list) if (c.down && (c.down -= dt) <= 0) { c.down = 0; events.emit('camp', { camp: c, actor: null, up: true }); } }
  return { list, set, hit, blow, raycast, update };
}
