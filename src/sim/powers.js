// What Trojans turn into for a while, see the items with a `body` in SHOP: whatever stands where they go is crushed. The bodies themselves are moved by mover.js, through walls,
// as a page hears a moment late what broke. people: { actor, mover, heading }, everybody who may have such a body
import { SHOP } from '../config.js';

const EVERY = 0.1, FAR = 0.3; // seconds and metres between two looks at what is in the way
export function createPowers({ shop, destruction, registry, camps, people }) {
  const last = new Map(); // actor id -> { x, z, wait, knock }
  function update(dt) {
    for (const p of people) {
      const body = shop.body(p.actor), was = last.get(p.actor.id); if (!body) { if (was) last.delete(p.actor.id); continue; }
      const s = p.mover.state, l = was ?? { x: Infinity, z: 0, wait: 0, knock: 0 }; if (!was) last.set(p.actor.id, l); l.knock -= dt; if ((l.wait -= dt) > 0 || Math.hypot(s.x - l.x, s.z - l.z) < FAR) continue; Object.assign(l, { x: s.x, z: s.z, wait: EVERY });
      for (const [ahead, up, r] of body.crush) {
        const at = { x: s.x + Math.sin(p.heading) * ahead, y: s.y + up, z: s.z + Math.cos(p.heading) * ahead }, near = registry.near(at.x, at.z, r); camps.blow(at, 1, p.actor, 99); if (!near.length) continue;
        if (near.every((o) => destruction.guarded.has(o))) { if (l.knock > 0) continue; l.knock = 1; } // up against a shield: not ten blows a second
        destruction.blast(at, r, 1000, p.actor, shop.power(p.actor).item, true);
      }
    }
  }
  return { update };
}
