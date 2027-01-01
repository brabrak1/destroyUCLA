// Campus characters, spread over the whole campus. UCLA builders work in teams, see builders.js. USC raiders, when you play UCLA: each picks a
// building and keeps at it, spot after spot along its walls, until it is down, a repair team comes or a player kicks it away. Now and then one of them calls in a missile, or comes over to kick you off a repair.
import { BUILDERS, RAIDERS, TOOLS, KICK } from '../config.js';
import { createMover } from './mover.js';
import { createBuilders } from './builders.js';

const KICKED = 120; // seconds a raider stays away from the building a player kicked it off

export function createNpcs({ registry, destruction, repairs, fires, scaffolds, tools, collision, terrain, paths, inside, events, random = Math.random }) {
  const all = [], players = []; // players: { actor, mover, onFlung }, for the raiders to kick
  const names = ['Bo', 'Josie', 'Westwood Wes', 'Powell', 'Hilgard', 'Gayley', 'Ackerman', 'Janss', 'Sunset', 'Strathmore', 'Bruin Bear', 'Kerckhoff', 'Royce', 'Haines', 'Moore', 'Rolfe', 'Bunche', 'Murphy', 'Pauley', 'Wooden'], foes = ['Tommy', 'Traveler', 'Figueroa', 'Hecuba', 'Trousdale', 'Bovard', 'Doheny', 'Mudd', 'Tirebiter', 'Exposition', 'Hoover', 'Jefferson'];

  function add(team, i, x, z) {
    const mover = createMover(collision, terrain, inside), p = paths.free(x, z, 40) ?? { x, z };
    mover.place(p.x, p.z);
    const npc = { actor: { id: `${team}-npc-${i}`, name: team === 'ucla' ? `Builder ${names[i % names.length]}` : `Raider ${foes[i % foes.length]}`, team, kind: 'npc' }, mover, state: 'scan', wait: random() * (team === 'ucla' ? 2 : 5), path: null, goal: null, target: null, work: 0, heading: 0, busy: false, still: 0, active: true, avoid: new Map(), on: null, post: null, tried: [], idle: 0 };
    npc.onFlung = (by) => { if (!npc.team && npc.post && by && by.kind !== 'npc') { npc.avoid.set(npc.post.id, KICKED); npc.post = npc.target = null; } npc.state = 'flung'; npc.path = null; npc.busy = false; npc.wait = 2.5; npc.on?.riders.delete(npc); npc.on = null; };
    if (team === 'ucla') builders.enlist(npc, i); all.push(npc); return npc;
  }

  function route(npc, x, z) { const s = npc.mover.state; npc.path = paths.find(s.x, s.z, x, z); npc.still = 0; return !!npc.path; }
  const builders = createBuilders({ registry, destruction, repairs, fires, scaffolds, collision, paths, events, route, random, quarter: (x, z) => quarter(x, z) });

  // The campus in quarters, 0 to 3, cut so that each has about as many buildings. Bots belong to one: raiders stay in it, builder teams see to it first
  const sites = registry.list.filter((s) => s.nameSource !== 'generated' && !s.walkable && s.area > 600), half = (l) => l.sort((a, b) => a - b)[l.length >> 1] ?? 0;
  const midZ = half(sites.map((s) => s.place.z)), midX = [half(sites.filter((s) => s.place.z < midZ).map((s) => s.place.x)), half(sites.filter((s) => s.place.z >= midZ).map((s) => s.place.x))];
  const quarter = (x, z) => { const south = z >= midZ ? 1 : 0; return south * 2 + (x >= midX[south] ? 1 : 0); };
  function spread(n, q, taken) { // n places in a quarter, each as far as can be from all those taken before it, the very first in its middle
    const pool = sites.filter((s) => quarter(s.place.x, s.place.z) === q).map((s) => paths.free(s.place.x, s.place.z, 80)).filter((p) => p && quarter(p.x, p.z) === q && paths.joined(0, 20, p.x, p.z)).map((p) => ({ x: p.x, z: p.z, d: Infinity })); if (!pool.length) return Array(n).fill({ x: 0, z: 20 });
    const mx = pool.reduce((a, p) => a + p.x, 0) / pool.length, mz = pool.reduce((a, p) => a + p.z, 0) / pool.length, out = []; for (const p of pool) for (const o of taken) p.d = Math.min(p.d, Math.hypot(p.x - o.x, p.z - o.z)); const far = (a, b) => (b.d > a.d ? b : a); let at = taken.length ? pool.reduce(far) : pool.reduce((a, b) => (Math.hypot(b.x - mx, b.z - mz) < Math.hypot(a.x - mx, a.z - mz) ? b : a));
    while (out.length < n) { out.push(at); taken.push(at); for (const p of pool) p.d = Math.min(p.d, Math.hypot(p.x - at.x, p.z - at.z)); at = pool.reduce(far); } return out;
  }
  function populate() { // as many in every quarter
    const crews = Math.ceil(BUILDERS.count / BUILDERS.team), taken = [], a = [[], [], [], []], b = [[], [], [], []], fill = (to, n) => { for (let i = 0; i < n; i++) to[i % 4].push(...spread(1, i % 4, taken)); }; fill(a, crews); fill(b, RAIDERS.count);
    for (let i = 0; i < BUILDERS.count; i++) { const c = Math.floor(i / BUILDERS.team), p = a[c % 4][c >> 2]; add('ucla', i, p.x + (i % BUILDERS.team) * 2, p.z).team.zone = c % 4; } for (let i = 0; i < RAIDERS.count; i++) { const p = b[i % 4][i >> 2]; add('usc', i, p.x, p.z).zone = i % 4; }
  }

  // ---- the raiders
  const standing = (t) => t.cells.missing < (t.cells.total || 1) * 0.95 && !t.cells.falling && !destruction.guarded.has(t), raiders = () => all.filter((n) => n.active && !n.team);
  const driven = (t) => builders.teams.some((o) => o.target === t && o.members.some((m) => m.state !== 'flung' && registry.distanceTo(t, m.mover.state.x, m.mover.state.z) < RAIDERS.off)); // a repair team is there
  function quit(npc, secs) { npc.avoid.set(npc.post.id, secs); npc.post = npc.target = null; npc.state = 'scan'; npc.busy = false; npc.wait = 0.5; }
  function pick(npc) { // a building to take on, away from those the others are at
    const s = npc.mover.state, taken = raiders().filter((n) => n !== npc && n.post).map((n) => n.post), list = [];
    for (const t of registry.near(s.x, s.z, RAIDERS.range)) {
      if (t.nameSource === 'generated' || t.walkable || t.area < 150 || npc.avoid.has(t.id) || t.cells.missing > (t.cells.total || 1) * 0.5 || t.cells.falling || destruction.guarded.has(t) || taken.includes(t) || driven(t) || (npc.zone !== undefined && quarter(t.place.x, t.place.z) !== npc.zone)) continue;
      list.push([registry.distanceTo(t, s.x, s.z) + (taken.some((o) => Math.hypot(o.place.x - t.place.x, o.place.z - t.place.z) < RAIDERS.apart) ? 400 : 0), t]);
    }
    list.sort((a, b) => a[0] - b[0]); return list[Math.floor(random() * Math.min(4, list.length))]?.[1] ?? null;
  }
  function along(npc) { // the nearest stretch of its walls it has not been at yet
    const s = npc.mover.state, spots = [];
    for (const f of npc.post.footprint) for (let i = 0, j = f.length - 2; i < f.length; j = i, i += 2) { const dx = f[i] - f[j], dz = f[i + 1] - f[j + 1], n = Math.max(1, Math.round(Math.hypot(dx, dz) / 5)); for (let q = 0; q < n; q++) { const x = f[j] + (dx * (q + 0.5)) / n, z = f[j + 1] + (dz * (q + 0.5)) / n; if (!npc.tried.some((p) => Math.hypot(p.x - x, p.z - z) < 4)) spots.push([Math.hypot(x - s.x, z - s.z), x, z]); } }
    spots.sort((a, b) => a[0] - b[0]);
    for (const [, x, z] of spots) { npc.tried.push({ x, z }); const p = paths.free(x, z, 6); if (p && paths.joined(s.x, s.z, p.x, p.z) && route(npc, p.x, p.z)) { npc.wall = { x, z }; return true; } } return false;
  }
  function scan(npc) {
    npc.target = null; npc.busy = false; if (npc.post && (!standing(npc.post) || driven(npc.post))) { quit(npc, 120); return; }
    if (!npc.post) { npc.post = pick(npc); npc.tried = []; npc.idle = 0; if (npc.post && !npc.post.grid) api.build?.(npc.post); }
    if (npc.post) {
      if (along(npc)) { npc.target = npc.post; npc.state = 'walk'; return; }
      if (npc.idle && npc.tried.length) { npc.tried = []; npc.idle = 0; npc.wait = 0.5; return; } // all the way round, and it got something: again
      quit(npc, 120); return; // nothing left that it can reach
    }
    const s = npc.mover.state, a = random() * 6.28, r = 15 + random() * 40; npc.state = route(npc, s.x + Math.cos(a) * r, s.z + Math.sin(a) * r) ? 'walk' : 'scan'; npc.wait = 3 + random() * 4; // nothing to do: stroll
  }
  function swing(npc) { // at the wall it stands by, a little to the sides and up if that is gone. False when there is nothing left here
    const t = npc.target, s = npc.mover.state, eye = { x: s.x, y: s.y + 1.3, z: s.z }, w = Math.hypot(npc.wall.x - s.x, npc.wall.z - s.z) > 0.6 ? npc.wall : t.place, to = Math.atan2(w.x - s.x, w.z - s.z);
    for (const up of [0, 0.45]) for (const side of [0, 0.4, -0.4, 0.8, -0.8]) {
      const h = collision.raycast(eye, { x: Math.sin(to + side) * Math.cos(up), y: Math.sin(up), z: Math.cos(to + side) * Math.cos(up) }, 7); if (h?.structure !== t) continue;
      npc.heading = to + side; npc.idle++; destruction.blast(h.point, RAIDERS.radius, RAIDERS.damage, npc.actor, 'pickaxe'); return true;
    }
    return false;
  }

  let strikeIn = RAIDERS.strikeEvery * 0.5;
  function callStrike(focus) { // on a building you can see but do not stand beside
    const by = all.filter((n) => n.active && n.actor.team === 'usc'); if (!by.length) return;
    const near = registry.near(focus.x, focus.z, 140).filter((t) => t.area > 300 && !destruction.guarded.has(t) && (t.grid || !api.build) && registry.distanceTo(t, focus.x, focus.z) > 25 && t.cells.missing < (t.cells.total || 1) * 0.3); if (!near.length) return;
    const t = near[Math.floor(random() * near.length)], a = random() * 6.28, y = t.box.y1 + 30, h = collision.raycast({ x: t.place.x + Math.cos(a) * 6, y, z: t.place.z + Math.sin(a) * 6 }, { x: 0, y: -1, z: 0 }, 200);
    if (h?.structure) tools.strike(by[Math.floor(random() * by.length)].actor, h.point);
  }

  let peace = 6;
  function hunt(dt) { // send the nearest raider after a player who is repairing
    if ((peace -= dt) > 0 || all.some((n) => n.state === 'hunt')) return;
    for (const p of players) if (p.actor.team === 'ucla' && repairs.working(p.actor)) {
      const at = p.mover.state, off = (n) => Math.hypot(n.mover.state.x - at.x, n.mover.state.z - at.z);
      const n = all.filter((o) => o.active && o.actor.team === 'usc' && o.state !== 'flung' && off(o) < RAIDERS.chase).sort((a, b) => off(a) - off(b))[0];
      const way = n?.path; if (n && !route(n, at.x, at.z)) n.path = way; // no way there: it goes on with what it was doing
      else if (n) { n.state = 'hunt'; n.prey = p; n.target = null; n.busy = false; n.work = 0; n.wait = 20; return; }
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

  function update(dt, focus) { // focus: a player's place, or a list of them
    const eyes = Array.isArray(focus) ? focus : [focus]; if (!eyes.length) return;
    hunt(dt); scaffolds.update(dt); builders.update(dt);
    if (RAIDERS.strikeEvery && all.some((n) => n.active && n.actor.team === 'usc') && (strikeIn -= dt) <= 0) { strikeIn = RAIDERS.strikeEvery * (0.7 + random() * 0.6); callStrike(eyes[Math.floor(random() * eyes.length)]); }
    for (const npc of all) {
      if (!npc.active) continue;
      const s = npc.mover.state, intent = { x: 0, z: 0, speed: 0, jump: false };
      for (const [id, t] of npc.avoid) t - dt > 0 ? npc.avoid.set(id, t - dt) : npc.avoid.delete(id);
      npc.wait -= dt;
      if (npc.state === 'flung') { if (npc.wait <= 0 && s.grounded) { npc.state = 'scan'; npc.wait = 0.5; } }
      else if (npc.team) { if (builders.think(npc, dt, intent)) continue; }
      else if (npc.state === 'scan') { if (npc.wait <= 0) scan(npc); }
      else if (npc.state === 'hunt') chase(npc, dt, intent);
      else if (npc.state === 'walk') {
        if (npc.target && driven(npc.target)) { quit(npc, 120); continue; }
        const p = npc.path[0], dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz);
        if (d < 0.9) { npc.path.shift(); if (!npc.path.length) { npc.state = npc.target ? 'work' : 'scan'; npc.work = 0; npc.wait = npc.target ? 0 : 2 + random() * 5; npc.swings = 0; } }
        else { intent.x = dx; intent.z = dz; intent.speed = RAIDERS.speed; npc.heading = Math.atan2(dx, dz); }
      } else if (npc.state === 'work') {
        const t = npc.target; npc.busy = true; npc.work += dt;
        if (!standing(t) || driven(t)) quit(npc, 120);
        else if (npc.work >= RAIDERS.secondsPerSwing) {
          npc.work = 0; if (!t.grid && api.build) api.build(t); // its cells are still being made
          else if (!swing(npc) || ++npc.swings >= RAIDERS.swings) { npc.state = 'scan'; npc.wait = 0; npc.busy = false; } // on along the wall
        }
      }
      // far from every player a body simply follows its route
      const far = eyes.every((e) => Math.hypot(s.x - e.x, s.z - e.z) > 150);
      if (far && npc.state !== 'flung') {
        const l = Math.hypot(intent.x, intent.z); s.moved = 0;
        if (l) { const m = Math.min(l, intent.speed * dt); s.x += (intent.x / l) * m; s.z += (intent.z / l) * m; s.y = collision.standAt(s.x, s.z); s.moved = m; }
      } else npc.mover.step(dt, intent);
      if (npc.state === 'walk' && s.moved < intent.speed * dt * 0.2) { npc.still += dt; if (npc.still > 1.5 && !npc.team) { if (npc.target && registry.distanceTo(npc.target, s.x, s.z) < 8) { npc.state = 'work'; npc.work = 0; npc.swings = 0; } else { npc.path.shift(); npc.still = 1; if (!npc.path.length) { npc.state = 'scan'; npc.wait = 1; } } } } else npc.still = 0;
    }
  }
  // A building near one of the bots whose cells are not made yet, the nearest first. Making them only when a bot gets there would hold up a frame
  function unready() {
    let best = null, d = 60; for (const t of registry.list) if (!t.grid) for (const n of all) { if (!n.active) continue; const s = n.mover.state, b = t.box, e = Math.hypot(Math.max(b.x0 - s.x, 0, s.x - b.x1), Math.max(b.z0 - s.z, 0, s.z - b.z1)); if (e < d) { d = e; best = t; } } return best;
  }
  // build(structure): set by the page, asks for a building's cells to be made in the background
  const api = { all, players, teams: builders.teams, build: null, add, populate, quarter, unready, update, setRaiders(on) { for (const n of all) if (n.actor.team === 'usc' && n.active !== on) { n.active = on; n.post = n.target = null; n.state = 'scan'; n.wait = random() * 5; n.busy = false; } } };
  return api;
}
