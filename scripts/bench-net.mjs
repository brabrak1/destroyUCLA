// How heavy a full game is: as many players as fit at it without a pause for a minute of game time. Run: npm run bench:net
import { loadWorld } from './world.mjs';
import { createBounds } from '../src/sim/bounds.js';
import { createPaths } from '../src/sim/paths.js';
import { createEvents } from '../src/sim/events.js';
import { createWorld } from '../src/sim/world.js';
import { createReplica } from '../src/net/replica.js';
import { MAX_PLAYERS, RATE, GROUNDED } from '../src/net/protocol.js';
import { createGame, prepare } from '../server/game.mjs';

const SECONDS = 60, { data, terrain, registry } = await loadWorld(), inside = createBounds(data), campus = { registry, terrain, inside, boundary: data.boundary, paths: createPaths(registry, terrain, inside) };
{ const t = performance.now(); await prepare(campus); console.log(`getting the campus ready, once: ${((performance.now() - t) / 1000).toFixed(1)} s`); }
let t = performance.now(); const room = createGame(campus); console.log(`starting a game: ${(performance.now() - t).toFixed(0)} ms`);
const targets = room.world.registry.list.filter((s) => !s.walkable && s.area > 600 && s.box.y1 - s.box.y0 > 10), players = [], bytes = new Array(MAX_PLAYERS).fill(0), kinds = new Map(); let welcome = null; const inbox = [];
for (let i = 0; i < MAX_PLAYERS; i++) {
  const p = { i, team: i % 2 ? 'ucla' : 'usc' }; p.link = room.join((text) => { bytes[i] += text.length; if (i) return; const m = JSON.parse(text); if (m.t === 'welcome') welcome = m; else inbox.push(m); if (m.t === 'tick') { for (const [k, d] of m.e) kinds.set(k, (kinds.get(k) ?? 0) + JSON.stringify(d).length); kinds.set('places', (kinds.get('places') ?? 0) + JSON.stringify(m.p).length); } }, { name: `Bench ${i}`, team: p.team }); players.push(p);
}
const mine = (await loadWorld()).registry, wanted = []; // the page makes cells in a worker; here one building at a time between the steps, not counted
const sim = createWorld({ registry: mine, terrain, inside, events: createEvents(), paths: campus.paths, replica: true }), replica = createReplica({ world: sim, welcome, me: () => ({ id: 'player', name: 'You', team: 'usc', kind: 'player' }), body: { state: { y: 0 }, fling() {} }, send: (m) => players[0].link.receive(m), build: (s) => wanted.push(s) });
const steps = [], takes = []; let seed = 5; const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
for (let n = 0; n < SECONDS * RATE; n++) {
  for (const p of players) {
    if (n % (RATE * 12) === p.i) { p.goal = targets[Math.floor(random() * (p.team === 'usc' ? targets.length : 1e9)) % targets.length]; if (p.team === 'ucla') p.goal = [...room.world.destruction.damaged][0] ?? p.goal; } if (!p.goal) continue;
    const s = p.goal, a = p.i + n * 0.004, R = Math.hypot(s.box.x1 - s.box.x0, s.box.z1 - s.box.z0) / 2 + 6, x = s.place.x + Math.cos(a) * R, z = s.place.z + Math.sin(a) * R, y = terrain.heightAt(x, z); p.link.receive({ t: 'move', p: [x, y, z, a, 0, GROUNDED, 1] });
    const eye = [x, y + 1.6, z], dir = [-Math.cos(a), 0.08, -Math.sin(a)]; if (p.team === 'ucla') p.link.receive({ t: 'work', s: s.index }); else for (const tool of ['rpg', 'missile', 'pickaxe']) p.link.receive({ t: 'use', tool, eye, dir, from: eye });
  }
  if (wanted.length) mine.ensureGrid(wanted.shift());
  t = performance.now(); room.step(1 / RATE); steps.push(performance.now() - t); t = performance.now(); replica.update(1 / RATE, inbox); sim.step(1 / RATE); takes.push(performance.now() - t);
}
while (wanted.length) mine.ensureGrid(wanted.shift()); replica.update(1 / RATE, inbox); let wrong = 0; for (const s of room.world.registry.list) { const o = sim.registry.list[s.index]; if (!s.cells.missing && !o.cells.missing) continue; sim.registry.ensureGrid(o); for (let k = 0; k < s.grid.n; k++) if (s.grid.hp[k] !== o.grid.hp[k]) wrong++; }
const line = (l) => { const s = [...l].sort((a, b) => a - b); return `${(s.reduce((a, b) => a + b) / s.length).toFixed(2)} ms on average, 99 in 100 under ${s[Math.floor(s.length * 0.99)].toFixed(1)}, worst ${s.at(-1).toFixed(1)}`; };
console.log(`${MAX_PLAYERS} players, ${SECONDS} s: ${room.world.stats.total('destroyed')} blocks destroyed, ${room.world.stats.total('restored')} restored`); console.log(`server step (50 ms to spare): ${line(steps)}`); console.log(`a page taking it in: ${line(takes)}`);
console.log(`sent to each player: ${(bytes.reduce((a, b) => a + b) / MAX_PLAYERS / SECONDS / 1024).toFixed(1)} KB/s. By kind, KB/s: ${[...kinds].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => `${k} ${(n / SECONDS / 1024).toFixed(1)}`).join(', ')}`);
t = performance.now(); let size = 0; players[0].link.leave(); room.join((text) => { size = Math.max(size, text.length); }, { name: 'Late', team: 'usc' }); console.log(`a latecomer: ${(performance.now() - t).toFixed(1)} ms, ${(size / 1024).toFixed(0)} KB`); console.log(`cells that differ: ${wrong}; buildings put right: ${replica.mended}`);
