// A full game for real: a game server in a process of its own, and players over real connections who fly from building to building, destroy, rebuild, kick and use the shop.
// Run: npm run test:load [-- players=30 seconds=60 shop=yes port=8795 keep=no]     half of the players on each side
//   shop=no  ordinary weapons only.   keep=yes  the server and players go on until you stop it, to join with a browser
// Says how busy the server is, how late things arrive and what it sends. Meanwhile five pages take it all in, over good and bad connections, one of them coming late; at the end each
// must have the same campus as the server: every block, who is where, shields, powers, fires, scaffolding and the score.
import { fork } from 'node:child_process';
import { createHash } from 'node:crypto';
import { monitorEventLoopDelay } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { WebSocket } from 'ws';
import { loadWorld } from './world.mjs';
import { createBounds } from '../src/sim/bounds.js';
import { VERSION, PATH, RATE, TOOL_IDS, FLYING, USING, GROUNDED } from '../src/net/protocol.js';
import { TOOLS, SHOP, KICK } from '../src/config.js';

const options = Object.fromEntries(process.argv.slice(2).filter((a) => a.includes('=')).map((a) => a.split('='))), role = process.env.LOAD_ROLE, PLAYERS = +(options.players ?? 30), SECONDS = +(options.seconds ?? 60), SHOPPING = options.shop !== 'no', KEEP = options.keep === 'yes', port = +(options.port ?? 8795), url = `ws://127.0.0.1:${port}${PATH}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), at = (sorted, q) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))] ?? 0;
const sum = (l) => { const s = [...l].sort((a, b) => a - b); return { n: s.length, mean: s.reduce((a, b) => a + b, 0) / (s.length || 1), p50: at(s, 0.5), p95: at(s, 0.95), p99: at(s, 0.99), worst: s.at(-1) ?? 0 }; };
// lag: ms on the way each way. jitter: up to so much more, still in order. stall: every 7 s nothing comes for so long. drop: the connection is cut so often, in s. late: joins so many s into it
const PAGES = [{ name: 'good connection' }, { name: 'slow', lag: 120, jitter: 120 }, { name: 'stalling', lag: 60, jitter: 60, stall: 1500 }, { name: 'dropping out', lag: 60, jitter: 40, drop: 11 }, { name: 'late and slow', lag: 100, jitter: 80, late: 25 }];
const near = (n) => Math.round(n * 10) / 10, state = ({ registry, shop, fires, scaffolds, stats }, people, bots) => ({
  blocks: registry.list.filter((s) => s.grid && (s.cells.missing || s.cells.hurt)).map((s) => [s.index, createHash('md5').update(Uint8Array.from(s.grid.hp)).digest('hex')]), shields: [...shop.shields.keys()].map((s) => [s.index, 1]), powers: [...shop.powers].map(([k, p]) => [k, `${p.item} ${!!p.off}`]),
  fires: [...fires.all].map(([s, f]) => [s.index, [...f.burning.keys()].sort((a, b) => a - b).join()]), scaffolding: scaffolds.list.filter((c) => c.levels).map((c) => [c.id, c.levels]), score: [...stats.ledger.values()].filter((r) => r.destroyed || r.restored).map((r) => [r.actor.id, `${r.destroyed}/${r.restored}`]), people, bots, soon: [...shop.shields].filter(([, left]) => left < 6).map(([s]) => s.index).concat([...shop.powers].filter(([, p]) => p.left < 6).map(([k]) => k)) }); // soon: about to run out, which a page does by itself
const differ = (a, b, far = 0) => { const x = new Map(a), y = new Map(b); let n = 0; for (const k of new Set([...x.keys(), ...y.keys()])) { const p = x.get(k), q = y.get(k); if (far && p && q ? Math.hypot(...p.map((v, i) => v - q[i])) > far : p !== q) n++; } return n; };

if (role === 'server') {
  const { startServer } = await import('../server/index.mjs'), server = await startServer({ port, log(t) { if (/fail|fresh/.test(t)) console.log(`SERVER: ${t}`); }, free: SHOPPING }), game = server.game, real = game.step, loop = monitorEventLoopDelay({ resolution: 5 }); let steps = [], frozen = false, cpu, began, peak = 0;
  game.step = (dt) => { if (frozen) return; const t = performance.now(); real(dt); steps.push(performance.now() - t); };
  process.on('message', (m) => {
    if (m === 'begin') { steps = []; loop.enable(); loop.reset(); cpu = process.cpuUsage(); began = performance.now(); setInterval(() => { peak = Math.max(peak, process.memoryUsage().rss); }, 500).unref(); }
    if (m === 'end') { const u = process.cpuUsage(cpu), s = (performance.now() - began) / 1000, { stats, npcs } = game.world; process.send({ steps: sum(steps), over: steps.filter((t) => t > 1000 / RATE).length, rate: steps.length / s, cpu: (u.user + u.system) / 1e6 / s, loop: loop.percentile(99) / 1e6, peak, players: game.players.size, bots: npcs.all.filter((n) => n.active).length, destroyed: stats.total('destroyed'), restored: stats.total('restored') }); }
    if (m === 'freeze') { frozen = true; process.send(state(game.world, [...game.players.values()].filter((p) => p.at).map((p) => [p.actor.id, p.at.slice(0, 3)]), game.world.npcs.all.map((n) => [n.actor.id, [n.mover.state.x, n.mover.state.y, n.mover.state.z].map(near)]))); }
  });
  process.send('ready');
} else if (role === 'page') { // one page with the whole campus, as a browser has it, but for the drawing. Connects again by itself as main.js does
  const [{ createEvents }, { createWorld }, { createReplica }, { connect }] = await Promise.all(['../src/sim/events.js', '../src/sim/world.js', '../src/net/replica.js', '../src/net/link.js'].map((f) => import(f)));
  const net = JSON.parse(process.env.LOAD_PAGE), { data, terrain, registry } = await loadWorld(), inside = createBounds(data), wanted = [], delay = () => (net.lag ?? 0) + Math.random() * (net.jitter ?? 0), stalled = () => (net.stall && Date.now() % 7000 < net.stall ? net.stall - (Date.now() % 7000) : 0);
  class Line { // a WebSocket over a bad connection: everything is late, and in order
    constructor(address) { this.ws = new WebSocket(address); this.at = { in: 0, out: 0 }; const line = { in: [], out: [] }, pass = (way, f) => { const now = performance.now(), at = this.at[way] = Math.max(this.at[way], now + delay() + stalled()); line[way].push(f); setTimeout(() => line[way].shift()(), Math.max(0, at - now)); }; // each timer takes the oldest, so nothing overtakes
      this.pass = pass; this.ws.on('open', () => pass('in', () => this.onopen?.())); this.ws.on('error', () => {}); this.ws.on('close', () => this.onclose?.()); this.ws.on('message', (m) => { const text = m.toString(); pass('in', () => { if (!this.cut) this.onmessage?.({ data: text }); }); }); }
    get readyState() { return this.cut ? 3 : this.ws.readyState; } send(t) { this.pass('out', () => { if (this.ws.readyState === 1) this.ws.send(t); }); } close() { this.ws.close(); } break() { this.cut = true; this.ws.terminate(); }
  }
  let socket, link, replica, sim, retry = false, drops = 0, back = 0, takes = [], last = 0, over = false; const open = (token) => connect({ url, name: net.name, team: 'usc', token, Socket: class extends Line { constructor(a) { super(a); socket = this; } } });
  async function join() {
    link = await open(); const body = { state: { y: 0 }, fling() {} }; sim = createWorld({ registry, terrain, inside, events: createEvents(), replica: true }); replica = createReplica({ world: sim, welcome: link.welcome, me: () => ({ id: link.welcome.id, name: 'You', team: 'usc', kind: 'player' }), body, send: (m) => link.send(m), build: (s) => wanted.push(s) }); last = performance.now();
    setInterval(() => { if (wanted.length) registry.ensureGrid(wanted.shift()); const t = performance.now(), dt = Math.min(0.05, (t - last) / 1000); last = t; replica.update(dt, link.inbox); sim.step(dt); takes.push(performance.now() - t); if (!link.open && !retry) again(link.welcome.token); }, 1000 / 60); if (net.drop) setInterval(() => { if (link.open && !over) { drops++; socket.break(); } }, net.drop * 1000);
  }
  async function again(token) { retry = true; await sleep(500 + Math.random() * 2500); const next = await open(token).catch(() => null); if (!next) return again(token); link = next; replica.enter(link.welcome); back++; retry = false; }
  process.on('message', (m) => { if (m === 'begin') { takes = []; if (net.late) setTimeout(join, net.late * 1000); } if (m === 'end') { over = true; process.send({ takes: sum(takes), mended: replica.mended, drops, back }); } if (m === 'freeze') { while (wanted.length) registry.ensureGrid(wanted.shift()); replica.update(0.05, link.inbox);
    process.send({ id: replica.id, open: link.open, ...state(sim, [...replica.others].map(([id, p]) => [id, [p.state.x, p.state.y, p.state.z]]), [...replica.bots].map(([id, n]) => [id, [n.mover.state.x, n.mover.state.y, n.mover.state.z]])) }); } });
  if (!net.late) await join(); process.send('ready');
} else if (role === 'players') {
  const { data, terrain, registry } = await loadWorld(), inside = createBounds(data), goals = registry.list.filter((s) => !s.walkable && s.area > 500 && s.box.y1 - s.box.y0 > 8 && inside(s.place.x, s.place.z)), royce = registry.list.find((s) => s.name === 'Royce Hall'), damaged = new Map(), where = new Map(), probes = new Map();
  let bytes = 0, messages = 0, gaps = [], late = [], trips = [], lost = [], did = {}, biggest = 0, measuring = false; const count = (k) => { did[k] = (did[k] ?? 0) + 1; }, pick = (l) => l[Math.floor(Math.random() * l.length)], POWERS = ['fireball', 'bulldozer', 'colossus'];
  const near = (x, z) => [...damaged.keys()].map((i) => registry.list[i]).filter((s) => !s.walkable).sort((a, b) => Math.hypot(a.place.x - x, a.place.z - z) - Math.hypot(b.place.x - x, b.place.z - z)); // what Bruins have to do
  class Player {
    constructor(i) { this.i = i; this.team = i % 2 ? 'ucla' : 'usc'; this.ready = {}; this.power = null; this.until = 0; this.sent = new Map(); const a = Math.random() * 6.28; this.x = royce.place.x + Math.cos(a) * 60; this.z = royce.place.z + Math.sin(a) * 60; this.y = terrain.heightAt(this.x, this.z); this.heading = 0; this.flags = GROUNDED; this.tool = this.team === 'usc' ? 'rpg' : 'wrench'; this.goal = null; this.phase = 'choose'; this.end = 0; }
    join() { return new Promise((done, fail) => { const ws = this.ws = new WebSocket(url); this.tick = 0; ws.on('open', () => this.send({ t: 'hello', v: VERSION, name: `Load ${this.i}`, team: this.team })); ws.on('error', fail); ws.on('close', (c) => { if (!this.done) lost.push(`${this.i}: ${c}`); }); ws.on('pong', () => { if (measuring) trips.push(performance.now() - this.pinged); });
      ws.on('message', (raw) => { if (measuring) { bytes += raw.length; messages++; biggest = Math.max(biggest, raw.length); } const m = JSON.parse(raw); if (m.t === 'error') fail(new Error(m.text)); else if (m.t === 'welcome') { this.id = m.id; this.send({ t: 'team', team: this.team }); done(); } else this.take(m); }); }); }
    send(m) { if (this.ws.readyState === 1) this.ws.send(JSON.stringify(m)); }
    take(m) {
      const now = performance.now(); if (m.t === 'fling') { this.x += m.dx * 3; this.z += m.dz * 3; this.phase = 'choose'; count('thrown by a kick or blow'); }
      if (m.t !== 'tick') return; if (this.tick && measuring) gaps.push(now - this.tick); this.tick = now;
      if (this.i === 0) for (const [type, d] of m.e) { if (type === 'cells') damaged.set(d[0], 1); if (type === 'restored') damaged.delete(d[0]); if (type === 'kick') count('kicks that landed'); if (type === 'demolished') count('buildings brought down'); }
      if (this.i === 0) for (const [id, x, , z] of m.p) { where.set(id, [x, z]); const k = `${id}/${x}/${z}`, t = probes.get(k); if (!t) continue; probes.set(k, 0); if (measuring) late.push(now - t); } // how long after one moved another is told
    }
    use(tool, dx, dz, up = 0.08, cost = 1) { const now = performance.now(), t = TOOLS[tool]; if ((this.ready[tool] ?? 0) > now) return false; this.ready[tool] = now + Math.max(t.cooldown ?? 0, 0.1) * 1000 * cost; const eye = [this.x, this.y + 1.6, this.z]; this.send({ t: 'use', tool, eye, dir: [dx, up, dz], from: eye }); count(t.name); return true; } // one a step: the server keeps only the last
    buy(item, s = -1) { this.send({ t: 'buy', item, s }); count(`bought: ${SHOP[item].name}`); }
    toward(x, z, speed, dt) { const dx = x - this.x, dz = z - this.z, d = Math.hypot(dx, dz), n = Math.min(d, speed * dt); if (d > 0.01) { this.heading = Math.atan2(dx, dz); const nx = this.x + (dx / d) * n, nz = this.z + (dz / d) * n; if (inside(nx, nz)) { this.x = nx; this.z = nz; } else return 0; } return d; }
    act(dt) {
      const now = performance.now(), usc = this.team === 'usc'; if (this.power && now > this.until) this.power = null; const big = this.power === 'colossus' || this.power === 'bulldozer';
      if (this.phase === 'choose') {
        const jobs = usc ? null : near(this.x, this.z); this.goal = usc ? (Math.random() < 0.4 ? pick(goals.filter((s) => Math.hypot(s.place.x - this.x, s.place.z - this.z) < 250)) : pick(goals)) ?? pick(goals) : jobs[Math.floor(Math.random() * Math.min(8, jobs.length))] ?? pick(goals);
        const b = this.goal.box, r = Math.hypot(b.x1 - b.x0, b.z1 - b.z0) / 2 + 5, a = Math.random() * 6.28; this.to = [this.goal.place.x + Math.cos(a) * r, this.goal.place.z + Math.sin(a) * r]; this.phase = 'go'; this.end = now + 20000; this.send({ t: 'work', s: -1, pace: 1 });
      }
      if (this.phase === 'go') { // by jetpack, or on foot for what cannot fly
        const d = this.toward(...this.to, big ? SHOP[this.power].body.run : 38, dt), ground = terrain.heightAt(this.x, this.z), high = big ? ground : ground + Math.min(45, d * 0.8); this.y += Math.max(-28 * dt, Math.min(28 * dt, high - this.y)); this.flags = big || this.y < ground + 0.3 ? GROUNDED : FLYING; if (big) this.y = ground;
        if (d < 1.5 && this.y < ground + 0.5) { this.y = ground; this.flags = GROUNDED; this.phase = 'do'; this.end = now + 7000 + Math.random() * 9000; this.side = 1; count('flights to a building');
          if (SHOPPING && usc && !this.power && Math.random() < 0.6) { this.power = pick(POWERS); this.until = now + SHOP[this.power].seconds * 1000; this.buy(this.power); } else if (SHOPPING && usc && Math.random() < 0.3) this.buy('megamissile');
          if (SHOPPING && !usc) { if (!this.power && Math.random() < 0.5) { this.power = 'crew'; this.until = now + SHOP.crew.seconds * 1000; this.buy('crew'); } if (Math.random() < 0.12) this.buy('shield', this.goal.index); } }
        else if (now > this.end) this.phase = 'choose';
      } else if (this.phase === 'do') {
        const s = this.goal, dx = s.place.x - this.x, dz = s.place.z - this.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
        if (usc && big) { const far = Math.hypot(s.box.x1 - s.box.x0, s.box.z1 - s.box.z0) / 2, x = s.place.x + this.side * far * Math.cos(this.i), z = s.place.z + this.side * far * Math.sin(this.i); if (this.toward(x, z, SHOP[this.power].body.speed, dt) < 2) this.side *= -1; this.y = terrain.heightAt(this.x, this.z); if (this.power === 'colossus') { const hx = Math.sin(this.heading), hz = Math.cos(this.heading); this.tool = 'sword'; this.use('stomp', hx, hz, 0.08, 3) || this.use('boot', hx, hz, 0.08, 2) || this.use('sword', hx, hz); } }
        else if (usc) { const a = now / 4000 + this.i; this.toward(this.to[0] + Math.cos(a) * 4, this.to[1] + Math.sin(a) * 4, 4, dt); this.y = terrain.heightAt(this.x, this.z); this.heading = Math.atan2(ux, uz); this.tool = this.power === 'fireball' ? 'fireball' : 'rpg'; this.use('missile', ux, uz, 0.05) || (this.power === 'fireball' && this.use('fireball', ux, uz)) || this.use('rpg', ux, uz, 0.02 + Math.random() * 0.15) || this.use('pickaxe', ux, uz); }
        else { // Bruins repair, and go after a Trojan who comes near
          const foe = [...where].map(([id, p]) => [id, p, Math.hypot(p[0] - this.x, p[1] - this.z)]).filter(([id, , r]) => players.find((p) => p.id === id)?.team === 'usc' && r < 25).sort((a, b) => a[2] - b[2])[0];
          if (foe && (this.ready.kick ?? 0) < now) { this.toward(...foe[1], 9, dt); this.y = terrain.heightAt(this.x, this.z); this.flags = GROUNDED; if (foe[2] < KICK.reach) { this.ready.kick = now + 6000; this.send({ t: 'kick', dir: [Math.sin(this.heading), 0, Math.cos(this.heading)] }); count('Kick'); } }
          else { this.flags = GROUNDED | USING; this.heading = Math.atan2(ux, uz); this.send({ t: 'work', s: s.index, pace: 0.8 + Math.random() * 0.9 }); if (!damaged.has(s.index)) this.end = Math.min(this.end, now + 1500); }
        }
        if (now > this.end) this.phase = 'choose';
      }
      const p = [this.x, this.y, this.z, this.heading, 0, this.flags, Math.max(0, TOOL_IDS.indexOf(this.tool))].map((n) => Math.round(n * 100) / 100); this.send({ t: 'move', p }); if (this.i >= 4 && this.i < 12) { const k = `${this.id}/${p[0]}/${p[2]}`; if (!probes.has(k)) probes.set(k, now); if (probes.size > 4000) probes.delete(probes.keys().next().value); }
    }
  }
  const players = Array.from({ length: PLAYERS }, (_, i) => new Player(i)); for (const p of players) { await p.join(); await sleep(60); }
  players.forEach((p, i) => setTimeout(() => setInterval(() => { if (!still) p.act(1 / RATE); }, 1000 / RATE), (i * 50) / PLAYERS)); setInterval(() => { for (const p of players) if (p.ws.readyState === 1) { p.pinged = performance.now(); p.ws.ping(); } }, 1000); // not all in the same instant
  let still = false; process.on('message', (m) => { if (m === 'still') { still = true; process.send('still'); } if (m === 'begin') { bytes = messages = biggest = 0; gaps = []; late = []; trips = []; did = {}; measuring = true; } if (m === 'end') { measuring = false; process.send({ bytes, messages, biggest, gaps: sum(gaps), late: sum(late), trips: sum(trips), lost, did, open: players.filter((p) => p.ws.readyState === 1).length }); } });
  process.send('ready');
} else {
  const children = []; const start = (r, net) => { const c = fork(fileURLToPath(import.meta.url), process.argv.slice(2), { env: { ...process.env, LOAD_ROLE: r, LOAD_PAGE: JSON.stringify(net ?? null) } }); children.push(c); c.on('exit', (code) => { if (code) { console.log(`${r} stopped with ${code}`); stop(1); } }); return new Promise((done) => c.once('message', () => done(c))); }, ask = (c, m) => new Promise((r) => { c.once('message', r); c.send(m); }), stop = (code) => { for (const c of children) c.kill(); process.exit(code); }; process.on('SIGTERM', () => stop(0)); process.on('SIGINT', () => stop(0));
  const server = await start('server'), pages = KEEP ? [] : await Promise.all(PAGES.map((n) => start('page', n))), players = await start('players'); if (KEEP) { console.log(`${PLAYERS} players on port ${port} until stopped`); await new Promise(() => {}); }
  await sleep(6000); for (const c of children) c.send('begin'); await sleep(SECONDS * 1000); const [s, p, ...w] = await Promise.all([server, players, ...pages].map((c) => ask(c, 'end')));
  await ask(players, 'still'); await sleep(4000); const mine = await ask(server, 'freeze'); await sleep(3000); const theirs = await Promise.all(pages.map((c) => ask(c, 'freeze'))); // the players stand still first, and what is under way arrives
  const ms = (l) => `${l.mean.toFixed(2)} ms on average, 95 in 100 under ${l.p95.toFixed(1)}, 99 in 100 under ${l.p99.toFixed(1)}, worst ${l.worst.toFixed(1)}`;
  console.log(`${PLAYERS} players (${PLAYERS / 2} a side) and ${s.bots} bots for ${SECONDS} s, ${SHOPPING ? 'with the shop' : 'ordinary weapons'}: ${s.destroyed} blocks destroyed, ${s.restored} rebuilt`);
  console.log(`still connected: ${p.open} of ${PLAYERS}${p.lost.length ? `, lost ${p.lost.join(', ')}` : ''}`); console.log(`server step (50 ms to spare): ${ms(s.steps)}; ${s.over} of ${s.steps.n} too slow; ${s.rate.toFixed(1)} steps a second (should be ${RATE})`); console.log(`server load: ${(s.cpu * 100).toFixed(1)}% of one core, ${(s.peak / 1048576).toFixed(0)} MB at most`);
  console.log(`there and back to the server: ${ms(p.trips)}`); console.log(`others see you move after: ${ms(p.late)}`); console.log(`time between updates: ${ms(p.gaps)}`); console.log(`sent to each player: ${(p.bytes / PLAYERS / SECONDS / 1024).toFixed(1)} KB/s, in all ${(p.bytes * 8 / SECONDS / 1e6).toFixed(1)} Mbit/s, biggest message ${(p.biggest / 1024).toFixed(0)} KB`);
  console.log(`a page taking it in, each frame: ${ms(w[0].takes)}`); let wrong = 0; console.log(`compared at the end: ${Object.entries(mine).filter(([k]) => k !== 'soon').map(([k, l]) => `${k} ${l.length}`).join(', ')}`);
  for (const [i, t] of theirs.entries()) { const only = (k, l) => l.filter(([id]) => (k === 'people' ? id !== t.id && mine.people.some(([o]) => o === id) : k === 'shields' || k === 'powers' ? !mine.soon.includes(id) : true)), bad = Object.keys(mine).filter((k) => k !== 'soon').map((k) => [k, differ(only(k, mine[k]), only(k, t[k]), { people: 0.1, bots: 2 }[k])]).filter(([, n]) => n); if (bad.length) wrong++; console.log(`${bad.length ? 'DIFFERS' : 'the same'}  ${PAGES[i].name}: ${bad.map(([k, n]) => `${n} of ${k}`).join(', ') || 'everything'}; connected ${t.open}, cut off ${w[i].drops} times and back ${w[i].back}, buildings asked for again ${w[i].mended}`); }
  console.log(`what they did: ${Object.entries(p.did).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ')}`); stop(wrong || p.lost.length || s.over > s.steps.n / 100 ? 1 : 0); // a late step now and then is caught up by the next
}
