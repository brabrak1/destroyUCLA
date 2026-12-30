// Campus characters. UCLA builders work in teams, see builders.js. USC raiders: walk -> pickaxe, when you play UCLA,
// and now and then one of them calls in a missile, or comes over to kick you off a repair.
import { RAIDERS, TOOLS, KICK } from '../config.js';
import { createMover } from './mover.js';
import { createBuilders } from './builders.js';

export function createNpcs({ registry, destruction, repairs, fires, scaffolds, tools, collision, terrain, paths, inside, events, random = Math.random }) {
  const all = [], players = []; // players: { actor, mover, onFlung }, for the raiders to kick
  const names = ['Bo', 'Josie', 'Westwood Wes', 'Powell', 'Hilgard', 'Gayley', 'Ackerman', 'Janss', 'Sunset', 'Strathmore'], foes = ['Tommy', 'Traveler', 'Figueroa', 'Hecuba'];

  function add(team, i, x, z) {
    const mover = createMover(collision, terrain, inside), p = paths.free(x, z, 40) ?? { x, z };
    mover.place(p.x, p.z);
    const npc = { actor: { id: `${team}-npc-${i}`, name: team === 'ucla' ? `Builder ${names[i % names.length]}` : `Raider ${foes[i % foes.length]}`, team, kind: 'npc' }, mover, state: 'scan', wait: random() * 2, path: null, goal: null, target: null, work: 0, heading: 0, busy: false, still: 0, active: true, avoid: new Map(), on: null };
    npc.onFlung = () => { npc.state = 'flung'; npc.path = null; npc.busy = false; npc.wait = 2.5; npc.on?.riders.delete(npc); npc.on = null; };
    if (team === 'ucla') builders.enlist(npc, i); all.push(npc); return npc;
  }

  function route(npc, x, z) { const s = npc.mover.state; npc.path = paths.find(s.x, s.z, x, z); npc.still = 0; return !!npc.path; }
  const builders = createBuilders({ registry, destruction, repairs, fires, scaffolds, collision, paths, events, route, random });

  function scan(npc, focus) {
    const s = npc.mover.state; npc.target = null; npc.busy = false;
    const near = registry.near(focus.x, focus.z, 90).filter((t) => t.nameSource !== 'generated' && !npc.avoid.has(t.id) && t.cells.missing < (t.cells.total || 1) * 0.5);
    const t = near[Math.floor(random() * near.length)];
    if (t) { const f = t.footprint[0], i = Math.floor(random() * (f.length / 2)) * 2; if (route(npc, f[i], f[i + 1])) { npc.target = t; npc.state = 'walk'; return; } npc.avoid.set(t.id, 20); }
    // nothing to do: stroll
    const a = random() * 6.28, r = 15 + random() * 40;
    npc.state = route(npc, focus.x + Math.cos(a) * r, focus.z + Math.sin(a) * r) ? 'walk' : 'scan'; npc.wait = 3 + random() * 4;
  }

  let strikeIn = RAIDERS.strikeEvery * 0.5;
  function callStrike(focus) { // on a building you can see but do not stand beside
    const by = all.filter((n) => n.active && n.actor.team === 'usc'); if (!by.length) return;
    const near = registry.near(focus.x, focus.z, 140).filter((t) => t.area > 300 && registry.distanceTo(t, focus.x, focus.z) > 25 && t.cells.missing < (t.cells.total || 1) * 0.3); if (!near.length) return;
    const t = near[Math.floor(random() * near.length)], a = random() * 6.28, y = t.box.y1 + 30, h = collision.raycast({ x: t.place.x + Math.cos(a) * 6, y, z: t.place.z + Math.sin(a) * 6 }, { x: 0, y: -1, z: 0 }, 200);
    if (h?.structure) tools.strike(by[Math.floor(random() * by.length)].actor, h.point);
  }

  let peace = 6;
  function hunt(dt) { // send the nearest raider after a player who is repairing
    if ((peace -= dt) > 0 || all.some((n) => n.state === 'hunt')) return;
    for (const p of players) if (p.actor.team === 'ucla' && repairs.working(p.actor)) {
      const at = p.mover.state, off = (n) => Math.hypot(n.mover.state.x - at.x, n.mover.state.z - at.z);
      const n = all.filter((o) => o.active && o.actor.team === 'usc' && o.state !== 'flung' && off(o) < RAIDERS.chase).sort((a, b) => off(a) - off(b))[0];
      if (n && route(n, at.x, at.z)) { n.state = 'hunt'; n.prey = p; n.target = null; n.busy = false; n.work = 0; n.wait = 20; return; }
    }
    peace = Math.max(peace, 1);
  }
  function chase(npc, dt, intent) {
    const s = npc.mover.state, p = npc.prey, at = p.mover.state, dx = at.x - s.x, dz = at.z - s.z, d = Math.hypot(dx, dz) || 1;
    if (npc.wait <= 0 || p.actor.team !== 'ucla' || (!repairs.working(p.actor) && d > 8)) { npc.state = 'scan'; npc.wait = 1; peace = 5; return; } // you stopped, or are out of reach
    if (d < KICK.reach * 0.75 && Math.abs(at.y - s.y) < 2) {
      npc.heading = Math.atan2(dx, dz); if (tools.kick(npc.actor, s, { x: dx / d, z: dz / d }, [p, ...all.filter((n) => n.active)])) { npc.state = 'scan'; npc.wait = 2; peace = RAIDERS.kickEvery; } return;
    }
    if ((npc.work += dt) > 1) { npc.work = 0; route(npc, at.x, at.z); }
    while (npc.path?.length > 1 && Math.hypot(npc.path[0].x - s.x, npc.path[0].z - s.z) < 0.9) npc.path.shift();
    const to = d < 5 || !npc.path?.length ? at : npc.path[0]; intent.x = to.x - s.x; intent.z = to.z - s.z; intent.speed = RAIDERS.speed * 1.25; npc.heading = Math.atan2(intent.x, intent.z);
  }

  function update(dt, focus) {
    hunt(dt); scaffolds.update(dt); builders.update(dt);
    if (RAIDERS.strikeEvery && all.some((n) => n.active && n.actor.team === 'usc') && (strikeIn -= dt) <= 0) { strikeIn = RAIDERS.strikeEvery * (0.7 + random() * 0.6); callStrike(focus); }
    for (const npc of all) {
      if (!npc.active) continue;
      const s = npc.mover.state, intent = { x: 0, z: 0, speed: 0, jump: false };
      for (const [id, t] of npc.avoid) t - dt > 0 ? npc.avoid.set(id, t - dt) : npc.avoid.delete(id);
      npc.wait -= dt;
      if (npc.state === 'flung') { if (npc.wait <= 0 && s.grounded) { npc.state = 'scan'; npc.wait = 0.5; } }
      else if (npc.team) { if (builders.think(npc, dt, intent)) continue; }
      else if (npc.state === 'scan') { if (npc.wait <= 0) scan(npc, focus); }
      else if (npc.state === 'hunt') chase(npc, dt, intent);
      else if (npc.state === 'walk') {
        const p = npc.path[0], dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz);
        if (d < 0.9) { npc.path.shift(); if (!npc.path.length) { npc.state = npc.target ? 'work' : 'scan'; npc.work = 0; npc.wait = npc.target ? 0 : 2 + random() * 5; } }
        else { intent.x = dx; intent.z = dz; intent.speed = RAIDERS.speed; npc.heading = Math.atan2(dx, dz); }
      } else if (npc.state === 'work') {
        const t = npc.target;
        npc.busy = true; npc.work += dt; npc.heading = Math.atan2(t.place.x - s.x, t.place.z - s.z);
        if (npc.work >= RAIDERS.secondsPerSwing) {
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
      if (npc.state === 'walk' && s.moved < intent.speed * dt * 0.2) { npc.still += dt; if (npc.still > 1.5 && !npc.team) { if (npc.target && registry.distanceTo(npc.target, s.x, s.z) < 8) { npc.state = 'work'; npc.work = 0; } else { npc.path.shift(); npc.still = 1; if (!npc.path.length) { npc.state = 'scan'; npc.wait = 1; } } } } else npc.still = 0;
    }
  }
  return { all, players, teams: builders.teams, add, update, setRaiders(on) { for (const n of all) if (n.actor.team === 'usc') n.active = on; } };
}
