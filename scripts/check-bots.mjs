// Checks the bots of the online game: the server runs them, and every page sees the same. Game time runs as fast as it can. Run: npm run check:bots
import { loadWorld } from './world.mjs';
import { createBounds } from '../src/sim/bounds.js';
import { createPaths } from '../src/sim/paths.js';
import { createEvents } from '../src/sim/events.js';
import { createWorld } from '../src/sim/world.js';
import { createReplica } from '../src/net/replica.js';
import { RATE, GROUNDED } from '../src/net/protocol.js';
import { BUILDERS, BUSES, RAIDERS } from '../src/config.js';
import { createGame, prepare } from '../server/game.mjs';

let seed = 11; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647); // the same every time
let bad = 0; const ok = (name, pass, more = '') => { console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${more ? `: ${more}` : ''}`); if (!pass) bad++; };
const { data, terrain, registry } = await loadWorld(), inside = createBounds(data), campus = await prepare({ registry, terrain, inside, boundary: data.boundary, paths: createPaths(registry, terrain, inside) }), game = createGame(campus), w = game.world, bots = w.npcs.all, pages = [];
async function page(name, team, x, z) {
  const inbox = [], seen = {}, events = createEvents(), sim = createWorld({ registry: (await loadWorld()).registry, terrain, inside, events, paths: campus.paths, replica: true }); let welcome = null, link = null;
  link = game.join((text) => { const m = JSON.parse(text); if (m.t === 'welcome') welcome = m; else inbox.push(m); }, { name, team }); const p = { sim, seen, link, flung: 0, actor: { id: 'player', name: 'You', team, kind: 'player' }, state: { x, y: terrain.heightAt(x, z), z }, at(a, b, c) { Object.assign(p.state, { x: a, y: b, z: c }); link.receive({ t: 'move', p: [a, b, c, 0, 0, GROUNDED, 1] }); } };
  for (const e of ['toppled', 'scaffold', 'kick']) events.on(e, () => { seen[e] = (seen[e] ?? 0) + 1; });
  p.replica = createReplica({ world: sim, welcome, me: () => p.actor, body: { state: p.state, fling() {} }, send: (m) => link.receive(m), onFling() { p.flung++; } }); p.take = () => { p.replica.update(1 / RATE, inbox); sim.step(1 / RATE); }; pages.push(p); return p;
}
const run = (secs, until = () => false) => { for (let i = 0; i < secs * RATE; i++) { game.step(1 / RATE); for (const p of pages) p.take(); if (until()) return true; } return false; };
const gap = (p) => Math.max(...bots.filter((n) => n.active).map((n) => { const a = n.mover.state, b = p.sim.npcs.all[bots.indexOf(n)].mover.state; return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); }));
const differ = (p) => { let n = 0; for (const s of w.registry.list) { const o = p.sim.registry.list[s.index]; if (!s.cells.missing && !o.cells.missing) continue; p.sim.registry.ensureGrid(o); for (let k = 0; k < s.grid.n; k++) if (s.grid.hp[k] !== o.grid.hp[k]) n++; } return n; };
const towers = (l) => JSON.stringify(l.filter((c) => c.levels).map((c) => [c.id, c.levels]).sort((a, b) => a[0] - b[0]));

const a = await page('Ann', 'usc', 3, 34), was = bots.map((n) => n.mover.state.x).join(); run(3);
ok('a page gets every bot, and they wait while nobody is on campus', a.sim.npcs.all.length === BUILDERS.count + RAIDERS.count + RAIDERS.squads * BUSES.seats && a.sim.npcs.all.every((n, i) => n.actor.name === bots[i].actor.name) && gap(a) < 0.1 && bots.map((n) => n.mover.state.x).join() === was);
a.at(3, a.state.y, 34); run(10); ok('a few raiders come by bus to help a Trojan alone', a.sim.npcs.all.filter((n) => n.active).length === BUILDERS.count + RAIDERS.helpers);
const b = await page('Bo', 'ucla', 8, 34); b.at(8, b.state.y, 34); run(330); const work = w.npcs.all.filter((n) => n.active && !n.team && n.state === 'work').length, shown = b.sim.npcs.all.filter((n) => n.actor.team === 'usc' && n.state === 'work' && n.target).length;
ok('with a Bruin there they do, and break the same blocks for everybody', b.sim.npcs.all.filter((n) => n.active).length === BUILDERS.count + RAIDERS.count && work > 5 && shown > 5 && w.stats.total('destroyed') > 500 && !differ(a) && !differ(b), `${w.stats.total('destroyed')} blocks, ${work} at work, ${shown} shown so`);
ok('they are shown where they are, a moment later', gap(a) < 4 && gap(b) < 4, `${gap(b).toFixed(1)} m off at most`); ok('their totals agree', a.sim.stats.total('destroyed') === w.stats.total('destroyed'));

{ // high damage near a team, so it has to build scaffolding
  const team = w.npcs.teams[0], lead = team.members[0].mover.state, s = w.registry.near(lead.x, lead.z, 400).filter((t) => t.nameSource !== 'generated' && !t.walkable && t.area > 600 && t.box.y1 - t.box.y0 > 14 && !t.cells.missing).sort((p, q) => w.registry.distanceTo(p, lead.x, lead.z) - w.registry.distanceTo(q, lead.x, lead.z))[0], f = s.footprint[0], x = (f[0] + f[2]) / 2, z = (f[1] + f[3]) / 2;
  w.destruction.blast({ x, y: s.box.y1 - 4, z }, 5, 400, game.players.get(a.link.id).actor, 'rpg'); const up = run(240, () => w.scaffolds.list.some((c) => c.levels && c.state === 'up')); run(0.2);
  ok('scaffolding goes up for everybody', up && a.seen.scaffold > 0 && towers(w.scaffolds.list) === towers(a.sim.scaffolds.list), towers(w.scaffolds.list)); const c = await page('Cy', 'usc', 12, 34); c.take(); ok('a latecomer gets the bots, the scaffolding and the damage', gap(c) < 4 && towers(w.scaffolds.list) === towers(c.sim.scaffolds.list) && !differ(c) && !c.seen.scaffold);
  const t = w.scaffolds.list.find((o) => o.levels), y = t.base + 1.6; a.at(t.x + t.nx * 2.5, t.base, t.z + t.nz * 2.5); const n = a.seen.toppled ?? 0;
  for (let i = 0; i < 40 && t.state !== 'gone'; i++) { a.link.receive({ t: 'use', tool: 'pickaxe', eye: [t.x + t.nx * 2.5, y, t.z + t.nz * 2.5], dir: [-t.nx, 0, -t.nz], from: [t.x + t.nx * 2.5, y, t.z + t.nz * 2.5] }); run(0.5); } run(0.2);
  ok('and can be knocked down, for everybody', t.state === 'gone' && a.seen.toppled > n && c.seen.toppled > 0 && towers(w.scaffolds.list) === towers(b.sim.scaffolds.list), `by a player: ${t.hp <= 0}`);
}
{ // kicks, both ways
  const n = bots.find((o) => o.active && !o.team && o.state === 'work'), s = n.mover.state, site = n.post; b.at(s.x + 1, s.y, s.z); const k = a.seen.kick ?? 0; b.link.receive({ t: 'kick', dir: [-1, 0, 0] }); const high = s.y; run(0.6); /* pages show bots up to 0.55 s late */ ok('a player can kick a bot, and all see it', n.state === 'flung' && a.seen.kick > k && a.sim.npcs.all[bots.indexOf(n)].state === 'flung', `${(s.y - high).toFixed(1)} m up`); run(30, () => n.post); ok('and it goes to another building', site && n.post && n.post !== site, `from ${site?.name} to ${n.post?.name}`);
  const foe = bots.find((o) => o.active && !o.team && o !== n && o.state === 'work' && o.post.grid), t = foe.post, q = campus.paths.free(foe.mover.state.x, foe.mover.state.z, 6); b.at(q.x, terrain.heightAt(q.x, q.z), q.z); b.link.receive({ t: 'work', s: t.index }); const got = run(60, () => { if (!w.repairs.working(game.players.get(b.link.id).actor)) b.link.receive({ t: 'work', s: t.index }); return b.flung > 0; }); ok('a raider comes to kick a player off a repair', got);
}
{ // no way to the player it is sent after: it walks on, and the game with it
  const find = campus.paths.find, act = game.players.get(b.link.id).actor, working = w.repairs.working, walking = () => bots.find((o) => o.active && !o.team && o.state === 'walk' && o.path?.length > 1); let asked = 0, fine = true;
  w.repairs.working = (x) => x === act || working(x); campus.paths.find = (x0, z0, x1, z1) => { if (x1 === b.state.x && z1 === b.state.z) { asked++; return null; } return find(x0, z0, x1, z1); };
  try { for (let i = 0; i < 80; i++) { const o = walking()?.mover.state; if (o) b.at(o.x + 3, o.y, o.z); run(0.5); } } catch (e) { fine = false; console.log(e.stack.split('\n').slice(0, 2).join('\n')); } campus.paths.find = find; w.repairs.working = working; ok('a raider with no way to a player walks on', fine && asked > 3, `sent ${asked} times`);
}
run(20); ok('still the same blocks everywhere', pages.every((p) => !differ(p)), `${w.stats.total('destroyed')} destroyed, ${w.stats.total('restored')} restored, ${pages.reduce((n, p) => n + p.replica.mended, 0)} put right`);
b.link.leave(); run(1); ok('without a Bruin only the helpers stay', a.sim.npcs.all.filter((n) => n.active).length === BUILDERS.count + RAIDERS.helpers && w.npcs.players.length === 1);
{ const again = game.join(() => {}, { name: 'x' }); again.leave(); } for (const p of [...pages]) p.link.leave(); const still = bots.map((n) => n.mover.state.x).join(); run(1); ok('and with nobody left everything rests', bots.map((n) => n.mover.state.x).join() === still && w.destruction.bodies.length === bots.length);
console.log(bad ? `\n${bad} failed` : '\nall passed'); process.exit(bad ? 1 : 0);
