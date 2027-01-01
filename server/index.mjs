// The game server: one campus that everybody shares, over WebSockets, and the built game itself if there is one in dist/. Run: npm run server
//   PORT  default 8787.   HOST  default 127.0.0.1, this computer only; 0.0.0.0 lets others in
//   DATA  a folder to keep the count of players in; without it the count starts again each time
//   FREE_SHOP=1  everything in the shop costs nothing, for trying it out. Only on this computer, so never for the real game. Run: npm run test:shop
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { loadWorld } from '../scripts/world.mjs';
import { createBounds } from '../src/sim/bounds.js';
import { createPaths } from '../src/sim/paths.js';
import { VERSION, PATH, PORT, RATE } from '../src/net/protocol.js';
import { createVisitors } from './visitors.mjs';
import { createFiles } from './files.mjs';
import { createGame, prepare } from './game.mjs';

const EMPTY = 120, HELLO = 10_000, PING = 15_000, PER_SECOND = 200, BEHIND = 16 * 1024 * 1024; // EMPTY: seconds the campus keeps its damage with nobody on it. BEHIND: bytes a slow connection may have waiting

export async function startServer({ port = PORT, host = '127.0.0.1', log = console.log, data: folder = null, keep = EMPTY, bots = true, free = false, dist = fileURLToPath(new URL('../dist', import.meta.url)) } = {}) {
  const files = createFiles(dist), visitors = createVisitors(folder, log); let campus = null, game = null, empty = 0, open; const ready = new Promise((r) => { open = r; }); // The page is served from the start; players wait until the campus is ready
  const http = createServer((req, res) => { if (files(req, res)) return; const ok = req.url === '/health'; res.writeHead(ok ? 200 : 404, { 'content-type': 'application/json' }); res.end(ok ? JSON.stringify({ ok, ready: !!campus, everJoined: visitors.count, version: VERSION, players: game?.players.size ?? 0 }) : '{}'); });
  const tally = () => `${game.players.size} online, ${visitors.count} unique ever`; // on every line about a player, so the end of the log always has the count
  const wss = new WebSocketServer({ server: http, path: PATH, maxPayload: 4096 });

  wss.on('connection', (ws) => {
    let me = null, budget = PER_SECOND, alive = true, greeted = false, counted = false, id = null; const refuse = (text) => { ws.send(JSON.stringify({ t: 'error', text })); ws.close(); };
    const send = (text) => { if (ws.readyState !== ws.OPEN) return; if (ws.bufferedAmount > BEHIND) ws.terminate(); else ws.send(text); };
    const late = setTimeout(() => { if (!me) ws.close(); }, HELLO), refill = setInterval(() => { budget = PER_SECOND; }, 1000), ping = setInterval(() => { if (!alive) { ws.terminate(); return; } alive = false; ws.ping(); }, PING);
    ws.on('pong', () => { alive = true; }); ws.on('error', () => {});
    ws.on('close', () => { clearTimeout(late); clearInterval(refill); clearInterval(ping); if (me) { me.leave(); log(`${me.id} left (${tally()})`); } });
    ws.on('message', async (raw) => {
      if (budget-- <= 0) return; let m; try { m = JSON.parse(raw); } catch { return; } if (me) { me.receive(m); if (m?.t === 'team' && !counted) { counted = true; const first = visitors.saw(id); log(`${me.id} is playing, ${first ? 'new' : 'been here before'} (${tally()})`); } return; } // counted once they pick a side, not for looking at the title
      if (m?.t !== 'hello' || greeted) return; greeted = true; clearTimeout(late); if (m.v !== VERSION) return refuse('The game has been updated. Reload the page.');
      if (!campus) await ready; if (ws.readyState !== ws.OPEN) return;
      const joined = game.join(send, m); if (!joined) return refuse('The online game is full. Try again in a little while.'); me = joined; id = m.me; log(`${me.id} joined (${tally()})`);
    });
  });

  let last = performance.now(), owed = 0; const dt = 1 / RATE;
  const clock = setInterval(() => {
    const now = performance.now(); owed = Math.min(owed + (now - last) / 1000, dt * 5); last = now;
    for (; game && owed >= dt; owed -= dt) {
      if (game.players.size) empty = 0; else if ((empty += dt) > keep) { empty = 0; if (game.world.stats.ledger.size) { game = createGame(campus, { bots, free }); log('Nobody left: a fresh campus'); } continue; }
      try { game.step(dt); } catch (e) { log(`the game failed: ${e.stack}`); for (const p of game.players.values()) p.send(JSON.stringify({ t: 'error', text: 'The online game has crashed. Reload the page to join again.' })); game = createGame(campus, { bots, free }); }
    }
  }, 1000 / RATE / 2);
  await new Promise((done, fail) => { http.once('error', fail); http.listen(port, host, done); });
  { const { data, terrain, registry } = await loadWorld(), inside = createBounds(data); campus = await prepare({ registry, terrain, inside, boundary: data.boundary, paths: createPaths(registry, terrain, inside) }); game = createGame(campus, { bots, free }); last = performance.now(); open(); }
  log(`Game server on ${host}:${http.address().port}`);
  return { port: http.address().port, get game() { return game; }, visitors, close() { clearInterval(clock); for (const c of wss.clients) c.terminate(); wss.close(); http.close(); } };
}
const local = (process.env.HOST ?? '127.0.0.1') === '127.0.0.1';
if (import.meta.main) await startServer({ port: +(process.env.PORT ?? PORT), host: process.env.HOST ?? '127.0.0.1', data: process.env.DATA || null, free: process.env.FREE_SHOP === '1' && local });
