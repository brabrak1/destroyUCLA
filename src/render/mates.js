// The three Bruins of a bought repair crew. They follow whoever bought them and wrench along; how much faster that makes the repair is in shop.js.
// Every page moves its own, as nothing depends on where they stand.
import { createFigure } from './figures.js';
import { createMover } from '../sim/mover.js';

const PLACES = [[-2.6, 1.2], [2.4, 1.2], [-3.6, 2.6]], LOST = 25; // metres to the side and ahead of the player
export function createMates(scene, { shop, collision, terrain, inside }, walk = () => {}) {
  const crews = new Map(), spare = []; let made = 0;
  const hire = (s) => PLACES.map(() => { const m = spare.pop() ?? { figure: createFigure('ucla', { npc: true, seed: made++ + 3, tool: 'wrench' }), mover: createMover(collision, terrain, inside), heading: 0 }; m.mover.place(s.x, s.z); scene.add(m.figure.root); return m; });
  const dismiss = (key) => { for (const m of crews.get(key)) { scene.remove(m.figure.root); spare.push(m); } crews.delete(key); };
  return { crews, update(dt, people, eye, hidden) { // people: { actor, state, heading, busy, at: the building they repair }
    const here = new Set(); for (const p of people) {
      if (shop.boost(p.actor) <= 1 || Math.hypot(p.state.x - eye.x, p.state.z - eye.z) > 260) continue; const key = p.actor.id; here.add(key); if (!crews.has(key)) crews.set(key, hire(p.state));
      crews.get(key).forEach((m, i) => {
        const s = m.mover.state, [side, ahead] = PLACES[i], sin = Math.sin(p.heading), cos = Math.cos(p.heading), x = p.state.x + sin * ahead + cos * side, z = p.state.z + cos * ahead - sin * side, dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz);
        if (d > LOST) m.mover.place(x, z); m.going = d > (m.going ? 0.4 : 1.3); const speed = m.going ? Math.min(10, 2 + d * 2.2) : 0; m.mover.step(dt, { x: dx, z: dz, speed, jump: false }); m.heading = m.going ? Math.atan2(dx, dz) : p.heading;
        m.figure.root.visible = !hidden; m.figure.outline(Math.hypot(s.x - eye.x, s.z - eye.z) < 50); m.figure.update(dt, s, m.heading, p.busy && !m.going); if (!hidden) walk(s, m.figure.phase);
      });
    }
    for (const key of [...crews.keys()]) if (!here.has(key)) dismiss(key);
  } };
}
