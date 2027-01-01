// Checks online play for real: a game server on a free port, and players with their own copies of the campus. Without bots, those are in check-bots.mjs. Run: npm run check:net
import { WebSocket } from 'ws';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createVisitors } from '../server/visitors.mjs';
import { startServer } from '../server/index.mjs';
import { loadWorld } from './world.mjs';
import { createEvents } from '../src/sim/events.js';
import { createBounds } from '../src/sim/bounds.js';
import { createWorld } from '../src/sim/world.js';
import { createMover } from '../src/sim/mover.js';
import { connect } from '../src/net/link.js';
import { createReplica } from '../src/net/replica.js';
import { packList, unpackList, TOOL_IDS, GROUNDED } from '../src/net/protocol.js';
import { cellCenter } from '../src/sim/voxels.js';
import { TOOLS, RHYTHM } from '../src/config.js';

let bad = 0; const ok = (name, pass, more = '') => { console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${more ? `: ${more}` : ''}`); if (!pass) bad++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), until = async (fn, ms = 8000) => { for (const t = Date.now(); Date.now() - t < ms; await sleep(20)) if (fn()) return true; return false; };
{ const l = [5, 3, 3, 900000, 0, 12, 13, 1]; ok('lists of cells come back as they were', JSON.stringify(unpackList(packList(l))) === JSON.stringify(l) && !unpackList(packList([])).length); }

const folder = mkdtempSync(join(tmpdir(), 'destroy-ucla-')), server = await startServer({ port: 0, log() {}, data: folder, keep: 1, bots: false }), url = `ws://127.0.0.1:${server.port}/live`, everyone = [];
const idOf = (name) => Buffer.from(name.padEnd(16)).toString('hex').slice(0, 32);
async function player(name, team = 'usc') {
  const { data, terrain, registry } = await loadWorld(), events = createEvents(), inside = createBounds(data), sim = createWorld({ registry, terrain, inside, events, replica: true }), seen = [], link = await connect({ url, name, team, me: idOf(name), Socket: WebSocket });
  for (const e of ['explosion', 'swing', 'launch', 'kick', 'damage', 'repair', 'exposed', 'demolished', 'joined', 'left', 'doused']) events.on(e, (d) => seen.push([e, d]));
  const p = { ...sim, name, sim, link, seen, actor: { id: 'player', name: 'You', team, kind: 'player' }, mover: createMover(sim.collision, terrain, inside), flung: 0, at(x, z) { p.mover.place(x, z); p.tell(); }, tell() { const s = p.mover.state; p.link.send({ t: 'move', p: [s.x, s.y, s.z, 0, 0, GROUNDED, 1] }); }, use(tool, eye, dir) { p.link.send({ t: 'use', tool, eye, dir, from: eye }); }, count: (e) => seen.filter(([t]) => t === e).length };
  p.replica = createReplica({ world: sim, welcome: link.welcome, me: () => p.actor, body: p.mover, send: (m) => p.link.send(m), onFling() { p.flung++; } }); p.timer = setInterval(() => { p.replica.update(0.02, p.link.inbox); sim.step(0.02); }, 20); everyone.push(p); link.send({ t: 'team', team }); return p;
}
// Every block of every building the same on both sides
function differ(p, room) {
  let n = 0; for (const s of room.world.registry.list) { const o = p.registry.list[s.index]; if (!s.cells.missing && !s.cells.hurt && !o.cells.missing && !o.cells.hurt) continue; p.registry.ensureGrid(o); for (let k = 0; k < s.grid.n; k++) if (s.grid.hp[k] !== o.grid.hp[k]) n++; for (const f of ['missing', 'hurt', 'footing', 'total']) if (s.cells[f] !== o.cells[f]) n++; } return n;
}

const a = await player('Ann'), b = await player('Bo <b>', 'ucla'), room = server.game; await until(() => a.replica.others.size);
ok('two players meet', a.replica.others.size === 1 && b.replica.others.size === 1); ok('names are cleaned', [...a.replica.others.values()][0].actor.name === 'Bo b', [...a.replica.others.values()][0].actor.name);
b.use('rpg', [3, 1.6, 10], [0, 0, -1]); a.at(3, 10); b.at(8, 12); await until(() => [...b.replica.others.values()][0].here); await sleep(300); const seenA = [...b.replica.others.values()][0].state; ok('they see each other where they are', Math.hypot(seenA.x - 3, seenA.z - 10) < 0.1);

const royce = room.world.registry.list.find((s) => s.name === 'Royce Hall'), eye = () => { const s = a.mover.state; return [s.x, s.y + 1.6, s.z]; };
a.use('rpg', eye(), [0, 0, -1]); a.use('rpg', eye(), [0, 0, -1]); await until(() => royce.cells.missing && room.world.destruction.settled()); await sleep(300);
ok('a rocket breaks the building for both', royce.cells.missing > 50 && !differ(a, room) && !differ(b, room), `${royce.cells.missing} blocks`); ok('both see it go off, once, though it was fired twice', a.count('explosion') === 1 && b.count('explosion') === 1); ok('the other one sees it launched, the shooter only once', b.count('launch') === 1 && a.count('launch') === 0);
ok('totals and names agree', a.stats.total('destroyed') === royce.cells.missing && b.stats.board('destroyed')[0].actor.name === 'Ann');

const before = royce.cells.missing; for (const m of [{ t: 'use', tool: 'missile', eye: [300, 5, 300], dir: [0, -1, 0], from: [300, 5, 300] }, { t: 'use', tool: 'wrench', eye: eye(), dir: [0, 0, -1], from: eye() }, { t: 'use', tool: '__proto__', eye: eye(), dir: [0, 0, -1], from: eye() }, { t: 'move', p: [1e9, 0, 0, 0, 0, 0, 0] }, { t: 'move', p: [null, 0, 0, 0, 0, 0, 0] }, { t: 'move', p: 'x' }, { t: 'team', team: 'constructor' }, { t: 'work', s: 1e9 }, null, 7, [], { t: 'kick', dir: [0, 0, 0] }]) a.link.send(m);
b.use('rpg', [8, 2, 12], [0, 0, -1]); await sleep(500); ok('nonsense, far-off shots and the other team\'s tools do nothing', royce.cells.missing === before && server.game === room && a.link.open && Math.hypot(room.players.get(a.replica.id).state.x - 3) < 0.1);

const c = await player('Cy'); ok('a latecomer gets the damage and the totals', !differ(c, room) && c.stats.total('destroyed') === a.stats.total('destroyed') && c.destruction.damaged.size === room.world.destruction.damaged.size);
{ const l = await connect({ url, name: 'Looker', me: idOf('Looker'), Socket: WebSocket }), n = server.visitors.count; await sleep(200); ok('looking at the title does not count, or put you on campus', n === 3 && server.visitors.count === 3 && ![...a.replica.others.values()].some((p) => p.actor.name === 'Looker' && p.here)); l.close(); }
const d = await player('Di'); d.link.close(); await until(() => server.visitors.count === 4 && a.replica.others.size === 2); // comes, and goes again

b.link.send({ t: 'work', s: royce.index }); await sleep(300); ok('wrenching starts the repair', b.count('repair') > 0 || royce.cells.missing > 0);
b.at(4, 9); a.link.send({ t: 'kick', dir: [0.7, 0, -0.7] }); await until(() => b.flung); await sleep(200); ok('a kick reaches the one kicked', b.flung === 1 && b.count('kick') === 1 && !room.world.repairs.working(room.players.get(b.replica.id).actor));
b.at(8, 12); b.link.send({ t: 'work', s: royce.index }); await until(() => !royce.cells.missing && !royce.cells.hurt, 25000); await sleep(400); ok('a Bruin rebuilds it for everybody', !royce.cells.missing && !differ(a, room) && !differ(c, room) && !a.destruction.damaged.size, `${b.stats.total('restored')} blocks`);

{ // the shop: the server sells, and everybody sees the shield
  const me = room.players.get(b.replica.id), w = room.world, o = (p) => p.registry.list[royce.index], all = [a, b, c]; b.link.send({ t: 'work', s: -1, pace: 99 }); await sleep(150); const quick = me.pace; b.link.send({ t: 'work', s: -1, pace: 'x' }); await sleep(150); ok('how fast you say you play is kept within limits', quick === RHYTHM.fast && me.pace === 1);
  await until(() => b.shop.purse(b.actor).points > 0); ok('a page is told what it has earned', b.shop.purse(b.actor).points === w.shop.purse(me.actor).points && b.shop.purse(b.actor).points > 100, `${b.shop.purse(b.actor).points}`);
  w.shop.purse(me.actor).points = 0; b.link.send({ t: 'buy', item: 'shield', s: royce.index }); await sleep(250); const none = !w.shop.shields.size; w.shop.earn(me.actor, 7000); for (const m of [{ item: 'shield', s: 1e9 }, { item: '__proto__', s: royce.index }, { item: 7 }, { item: 'megamissile' }]) b.link.send({ t: 'buy', ...m }); await sleep(200); ok('no money, no shield, and no nonsense', none && !w.shop.shields.size && w.shop.purse(me.actor).points === 7000);
  b.link.send({ t: 'buy', item: 'shield', s: royce.index }); await until(() => all.every((p) => p.shop.shields.has(o(p)))); await until(() => b.shop.purse(b.actor).points === 1000); ok('a shield goes up for everybody, and is paid for', all.every((p) => p.shop.shields.has(o(p))) && b.shop.purse(b.actor).points === 1000);
  a.at(3, 10); await sleep(100); w.destruction.blast({ x: 4, y: 4, z: -16 }, 12, 420, room.players.get(a.replica.id).actor, 'missile'); await sleep(300); ok('and holds for everybody', !royce.cells.missing && !differ(a, room)); const e = await player('Di'); /* been here before, so not counted again */ ok('a latecomer sees it', Math.abs(e.shop.shields.get(o(e)) - w.shop.shields.get(royce)) < 2); e.link.close(); everyone.splice(everyone.indexOf(e), 1); clearInterval(e.timer); w.shop.clear(); for (const p of all) p.shop.clear();
  // the powers: what one player has, all see
  const ann = room.players.get(a.replica.id), key = `usc/${a.replica.id}`, of = (p, id = null) => { const l = p.shop.powers.get(p === a ? 'usc/player' : key); return l && (l.find((q) => (id ? q.item === id : !q.off)) ?? l[0]); }; /* a page knows itself by its own actor */ ann.heading = Math.PI; a.use('stomp', eye(), [0, 0, -1]); await sleep(150); const early = !royce.cells.missing; w.shop.earn(ann.actor, 50000); a.link.send({ t: 'buy', item: 'colossus', s: -1 }); await until(() => all.every(of)); ok('a Colossus is one for everybody', early && all.every((p) => of(p)?.item === 'colossus'));
  { const s = a.mover.state; for (let z = 8; z > -34; z -= 0.7) { a.link.send({ t: 'move', p: [3, s.y, z, Math.PI, 0, GROUNDED, 0] }); await sleep(25); } } await until(() => w.destruction.settled()); await sleep(400); const walked = royce.cells.missing; ok('and what it walks into breaks for all', walked > 300 && !differ(a, room) && !differ(b, room) && !differ(c, room), `${walked} blocks`);
  a.link.send({ t: 'stow', item: 'colossus' }); await until(() => all.every((p) => of(p)?.off)); const away = all.every((p) => of(p)?.off) && !w.shop.power(ann.actor); a.link.send({ t: 'stow', item: 'colossus' }); await until(() => all.every((p) => !of(p).off)); ok('putting it away and back is seen by all', away && all.every((p) => of(p)?.item === 'colossus' && !of(p).off));
  const late = await player('Di'); ok('a latecomer sees the giant', late.shop.powers.get(key)?.[0].item === 'colossus'); late.link.close(); everyone.splice(everyone.indexOf(late), 1); clearInterval(late.timer); w.shop.clear(); for (const p of all) p.shop.clear();
  a.at(3, 10); await sleep(150); a.link.send({ t: 'buy', item: 'fireball', s: -1 }); await until(() => of(a)); a.use('fireball', eye(), [0, 0, -1]); await until(() => all.every((p) => p.fires.on(o(p)))); const same = () => all.every((p) => [...(p.fires.all.get(o(p))?.burning.keys() ?? [])].sort().join() === [...(w.fires.all.get(royce)?.burning.keys() ?? [])].sort().join()); ok('a fireball\'s fire burns for everybody', all.every((p) => p.fires.on(o(p))) && await until(same, 3000));
  b.at(8, 12); w.shop.earn(me.actor, 9000); b.link.send({ t: 'buy', item: 'crew', s: -1 }); await until(() => w.shop.boost(me.actor) === 2); b.link.send({ t: 'work', s: royce.index }); await until(() => !w.fires.on(royce) && all.every((p) => !p.fires.on(o(p)))); ok('and a Bruin puts it out for everybody', !w.fires.on(royce) && all.every((p) => !p.fires.on(o(p))) && b.count('doused') === 1); await until(() => !royce.cells.missing && !royce.cells.hurt, 25000); w.shop.clear(); for (const p of all) p.shop.clear(); await sleep(200);
}
{ // a building brought to its weak points and down
  const s = room.world.registry.list.find((o) => o.name === 'Pritzker Hall'), w = room.world, g = w.registry.ensureGrid(s), l = [], actor = room.players.get(a.replica.id).actor; for (let k = g.n - 1; k >= 0; k--) if (g.hp[k] > 1 && g.y0 + (((k / g.layer) | 0) + 1) * g.c > g.ground[k % g.layer] + 0.05) l.push(k);
  w.destruction.burn(s, l.slice(0, Math.ceil(s.cells.total * 0.52)), actor); await until(() => a.count('exposed')); await sleep(200); const o = a.registry.list[s.index], n = a.weak.left(o); ok('weak points show for everybody', n > 0 && n === c.weak.left(c.registry.list[s.index]) && n === w.weak.left(s), `${n}`);
  for (const p of [...w.weak.all.get(s).points]) if (!p.hit) w.destruction.blast(p, TOOLS.rpg.radius, TOOLS.rpg.damage, actor, 'rpg'); await until(() => s.cells.missing === s.cells.total); await sleep(400); ok('and the whole building comes down for everybody', s.cells.missing === s.cells.total && a.count('demolished') === 1 && !differ(a, room) && !differ(b, room) && !differ(c, room), `${s.cells.total} blocks`);
}
{ // copies that went wrong are found and put right, even one whose browser built the walls differently
  const s = room.world.registry.list.find((o) => o.name === 'Powell Library'), actor = room.players.get(a.replica.id).actor; a.registry.ensureGrid(a.registry.list[s.index]); const g = a.registry.list[s.index].grid, h = c.registry.ensureGrid(c.registry.list[s.index]); let n = 0;
  for (let k = 0; k < g.n && n < 40; k += 7) if (g.hp[k] === 255) { g.hp[k] = 1; n++; } n = 0; for (let k = h.n - 1; k > 0 && n < 25; k -= 11) if (h.hp[k]) { h.hp[k] = 0; n++; } for (let k = 0; k < h.n && n < 50; k += 13) if (!h.hp[k]) { h.hp[k] = 255; n++; }
  const sg = room.world.registry.ensureGrid(s); room.world.destruction.blast(cellCenter(sg, sg.hp.findLastIndex((v) => v === 255)), 4, 400, actor, 'rpg'); const was = differ(a, room) + differ(c, room); await until(() => a.replica.mended && c.replica.mended && !differ(a, room) && !differ(c, room)); ok('a copy that differs is found and put right', was > 0 && !differ(a, room) && !differ(c, room) && !b.replica.mended, `${was} differences`);
}
{ // a lost connection: the same player again, with everything that happened meanwhile
  const id = c.replica.id, token = c.link.welcome.token; c.link.close(); await until(() => !room.players.has(id)); const s = room.world.registry.list.find((o) => o.name === 'Haines Hall'); room.world.registry.ensureGrid(s); room.world.destruction.blast({ x: s.place.x, y: s.box.y0 + 5, z: s.box.z1 }, 9, 400, room.players.get(a.replica.id).actor, 'missile'); const p = room.world.registry.list.find((o) => o.name === 'Powell Library'), l = []; for (let k = 0; k < p.grid.n; k++) if (p.grid.hp[k] && p.grid.hp[k] < 255) l.push(k); await until(() => room.world.destruction.settled()); room.world.destruction.rebuild(p, l, room.players.get(b.replica.id).actor);
  c.link = await connect({ url, name: 'Cy', token, Socket: WebSocket }); c.replica.enter(c.link.welcome); await sleep(300); ok('coming back after a lost connection catches up, as the same player', c.replica.id === id && s.cells.missing > 0 && !differ(c, room) && c.stats.total('destroyed') === a.stats.total('destroyed'));
}
b.link.send({ t: 'team', team: 'usc' }); await until(() => [...a.replica.others.values()].find((p) => p.actor.id === b.replica.id).actor.team === 'usc'); ok('switching sides is seen', [...a.replica.others.values()].some((p) => p.actor.id === b.replica.id && p.actor.team === 'usc'));
b.link.send({ t: 'name', name: '  <i>Bruin</i>   Bo ' }); await until(() => [...a.replica.others.values()].some((p) => p.actor.name === 'iBruini Bo')); ok('a new username is cleaned and seen by all, the scoreboard too', [...a.replica.others.values()].some((p) => p.actor.name === 'iBruini Bo') && b.replica.name === 'iBruini Bo' && c.stats.board('restored')[0].actor.name === 'iBruini Bo');
{ // the count of players: once each, however often they come, and still there after a restart
  const again = await connect({ url, name: 'Ann too', me: idOf('Ann'), Socket: WebSocket }), odd = await connect({ url, me: 'x\n', Socket: WebSocket }), n = (odd.send({ t: 'team', team: 'usc' }), again.send({ t: 'team', team: 'ucla' }), await sleep(200), server.visitors.count), kept = createVisitors(folder); again.close(); odd.close();
  ok('everybody is counted once, and it is kept', n === 4 && kept.count === 4 && !kept.saw(idOf('Ann')) && !readFileSync(join(folder, 'players.txt'), 'utf8').includes(idOf('Ann')), `${n}`);
}
b.link.close(); await until(() => a.replica.others.size === 1); ok('leaving is seen', a.replica.others.size === 1 && room.world.destruction.bodies.length === 1, `${a.replica.others.size}, ${room.world.destruction.bodies.length}`);
for (const [name, hello] of [['another version', { v: 0 }]]) { const ws = new WebSocket(url), text = await new Promise((r) => { ws.on('open', () => ws.send(JSON.stringify({ t: 'hello', ...hello }))); ws.on('message', (d) => r(JSON.parse(d).text)); }); ok(`${name} is turned away`, !!text, text); }
{ let text = ''; try { await connect({ url: 'ws://127.0.0.1:9/live', Socket: WebSocket }); } catch (e) { text = e.message; } ok('no server is said plainly', /cannot be reached/.test(text), text); }
for (const p of everyone) { clearInterval(p.timer); p.link.close(); } await until(() => server.game !== room); ok('when everybody has left, the campus is whole again', server.game !== room && !server.game.world.destruction.damaged.size && server.visitors.count === 4); server.close(); rmSync(folder, { recursive: true }); console.log(bad ? `\n${bad} failed` : '\nall passed'); process.exit(bad ? 1 : 0);
