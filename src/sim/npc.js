// Campus characters. UCLA builders: scan -> walk -> repair, very slowly. USC raiders: walk -> pickaxe, when you play UCLA.
import { BUILDERS, RAIDERS, TOOLS } from '../config.js';
import { createMover } from './mover.js';
import { cellCenter } from './voxels.js';

export function createNpcs({ registry, destruction, collision, terrain, paths, inside, events, random = Math.random }) {
  const all = [];
  const names = ['Bo', 'Josie', 'Westwood Wes', 'Powell', 'Hilgard', 'Gayley', 'Ackerman', 'Janss', 'Sunset', 'Strathmore'], foes = ['Tommy', 'Traveler', 'Figueroa', 'Hecuba'];

  function add(team, i, x, z) {
    const mover = createMover(collision, terrain, inside), p = paths.free(x, z, 40) ?? { x, z };
    mover.place(p.x, p.z);
    const npc = { actor: { id: `${team}-npc-${i}`, name: team === 'ucla' ? `Builder ${names[i % names.length]}` : `Raider ${foes[i % foes.length]}`, team, kind: 'npc' }, mover, state: 'scan', wait: random() * 2, path: null, goal: null, target: null, work: 0, heading: 0, busy: false, still: 0, active: true, avoid: new Map() };
    npc.onFlung = () => { npc.state = 'flung'; npc.path = null; npc.busy = false; npc.wait = 2.5; };
    all.push(npc); return npc;
  }

  function route(npc, x, z) { const s = npc.mover.state; npc.path = paths.find(s.x, s.z, x, z); npc.still = 0; return !!npc.path; }
  const claimed = (npc, s) => all.reduce((n, o) => n + (o !== npc && o.target === s ? 1 : 0), 0);

  function scan(npc, focus) {
    const s = npc.mover.state; npc.target = null; npc.busy = false;
    if (npc.actor.team === 'ucla') {
      let best = null, score = Infinity; // near and badly hurt first, and spread out
      for (const t of destruction.damaged) {
        if (npc.avoid.has(t.id) || t.cells.falling) continue;
        const d = Math.hypot(t.place.x - s.x, t.place.z - s.z), v = d * (1 - 0.4 * (t.cells.missing / t.cells.total)) + 90 * claimed(npc, t);
        if (d < BUILDERS.search * 5 && v < score) { score = v; best = t; }
      }
      if (best) {
        const k = destruction.lowestRepair(best); if (k >= 0) { const c = cellCenter(best.grid, k); if (route(npc, c.x, c.z)) { npc.target = best; npc.state = 'walk'; return; } }
        npc.avoid.set(best.id, 20);
      }
    } else {
      const near = registry.near(focus.x, focus.z, 90).filter((t) => t.nameSource !== 'generated' && !npc.avoid.has(t.id) && t.cells.missing < (t.cells.total || 1) * 0.5);
      const t = near[Math.floor(random() * near.length)];
      if (t) { const f = t.footprint[0], i = Math.floor(random() * (f.length / 2)) * 2; if (route(npc, f[i], f[i + 1])) { npc.target = t; npc.state = 'walk'; return; } npc.avoid.set(t.id, 20); }
    }
    // nothing to do: stroll
    const a = random() * 6.28, r = 15 + random() * 40, cx = npc.actor.team === 'usc' ? focus.x : s.x, cz = npc.actor.team === 'usc' ? focus.z : s.z;
    npc.state = route(npc, cx + Math.cos(a) * r, cz + Math.sin(a) * r) ? 'walk' : 'scan'; npc.wait = 3 + random() * 4;
  }

  function update(dt, focus) {
    for (const npc of all) {
      if (!npc.active) continue;
      const s = npc.mover.state, intent = { x: 0, z: 0, speed: 0, jump: false };
      for (const [id, t] of npc.avoid) t - dt > 0 ? npc.avoid.set(id, t - dt) : npc.avoid.delete(id);
      npc.wait -= dt;
      if (npc.state === 'flung') { if (npc.wait <= 0 && s.grounded) { npc.state = 'scan'; npc.wait = 0.5; } }
      else if (npc.state === 'scan') { if (npc.wait <= 0) scan(npc, focus); }
      else if (npc.state === 'walk') {
        const p = npc.path[0], dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz);
        if (d < 0.9) { npc.path.shift(); if (!npc.path.length) { npc.state = npc.target ? 'work' : 'scan'; npc.work = 0; npc.wait = npc.target ? 0 : 2 + random() * 5; } }
        else { intent.x = dx; intent.z = dz; intent.speed = npc.actor.team === 'ucla' ? BUILDERS.speed : RAIDERS.speed; npc.heading = Math.atan2(dx, dz); }
      } else if (npc.state === 'work') {
        const t = npc.target;
        npc.busy = true; npc.work += dt; npc.heading = Math.atan2(t.place.x - s.x, t.place.z - s.z);
        if (npc.actor.team === 'ucla') {
          if (!destruction.damaged.has(t)) { npc.state = 'scan'; npc.wait = 1; npc.busy = false; }
          else if (npc.work >= BUILDERS.secondsPerCell) {
            npc.work = 0; const k = destruction.lowestRepair(t);
            if (k < 0) { npc.avoid.set(t.id, 15); npc.state = 'scan'; npc.busy = false; }
            else { const c = cellCenter(t.grid, k); destruction.rebuild(t, [k], npc.actor); npc.heading = Math.atan2(c.x - s.x, c.z - s.z); events.emit('fix', { point: c, actor: npc.actor }); if (Math.hypot(c.x - s.x, c.z - s.z) > 14 && route(npc, c.x, c.z)) { npc.state = 'walk'; npc.busy = false; } }
          }
        } else if (npc.work >= RAIDERS.secondsPerSwing) {
          npc.work = 0; const eye = { x: s.x, y: s.y + 1.3, z: s.z }, l = Math.hypot(t.place.x - s.x, t.place.z - s.z) || 1;
          const h = collision.raycast(eye, { x: (t.place.x - s.x) / l, y: 0, z: (t.place.z - s.z) / l }, 7);
          npc.swings = (npc.swings ?? 0) + 1;
          if (h?.structure) destruction.blast(h.point, TOOLS.pickaxe.radius, TOOLS.pickaxe.damage, npc.actor, 'pickaxe');
          if (!h?.structure || npc.swings > 10) { npc.swings = 0; npc.avoid.set(t.id, 30); npc.state = 'scan'; npc.busy = false; }
        }
      }
      // far from the player a body simply follows its route
      const far = Math.hypot(s.x - focus.x, s.z - focus.z) > 150;
      if (far && npc.state !== 'flung') {
        const l = Math.hypot(intent.x, intent.z); s.moved = 0;
        if (l) { const m = Math.min(l, intent.speed * dt); s.x += (intent.x / l) * m; s.z += (intent.z / l) * m; s.y = collision.standAt(s.x, s.z); s.moved = m; }
      } else npc.mover.step(dt, intent);
      if (npc.state === 'walk' && s.moved < intent.speed * dt * 0.2) { npc.still += dt; if (npc.still > 1.5) { if (npc.target && registry.distanceTo(npc.target, s.x, s.z) < 8) { npc.state = 'work'; npc.work = 0; } else { npc.path.shift(); npc.still = 1; if (!npc.path.length) { npc.state = 'scan'; npc.wait = 1; } } } } else npc.still = 0;
    }
  }
  return { all, add, update, setRaiders(on) { for (const n of all) if (n.actor.team === 'usc') n.active = on; } };
}
