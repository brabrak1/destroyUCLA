import { defineConfig } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { PATH, PORT } from './src/net/protocol.js';

// Lets src/dev.js save screenshots into research/shots/ while developing
const shots = { name: 'shots', apply: 'serve', configureServer(server) {
  server.middlewares.use('/__shot', (req, res) => {
    const name = new URL(req.url, 'http://x').searchParams.get('name') ?? '', fail = (t) => { res.statusCode = 400; res.end(t); };
    if (req.method !== 'POST' || !/^[a-z0-9-]+(\/[a-z0-9-]+)*$/.test(name)) return fail('bad name');
    const body = []; req.on('data', (d) => body.push(d)); req.on('end', () => {
      const m = /^data:image\/jpeg;base64,(.+)$/.exec(Buffer.concat(body).toString()); if (!m) return fail('bad image');
      const file = resolve('research/shots', `${name}.jpg`); mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, Buffer.from(m[1], 'base64')); res.end(`research/shots/${name}.jpg`);
    });
  });
} };
export default defineConfig({ base: './', plugins: [shots], server: { proxy: { [PATH]: { target: `ws://127.0.0.1:${process.env.GAME_PORT ?? PORT}`, ws: true } }, watch: { ignored: [`${resolve('.claude')}/**`, '**/research/**', '**/source-data/**', '**/pipeline/**'] } }, build: { chunkSizeWarningLimit: 1200 } });
