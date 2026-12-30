import { defineConfig } from 'vite';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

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
// The fight songs are recordings we may not publish: the dev server plays them from local-audio/ (not in git), and a build never contains them
const songs = { name: 'songs', apply: 'serve', configureServer(server) {
  server.middlewares.use('/__song', (req, res) => {
    const file = resolve('local-audio', `song-${/^\/(usc|ucla)\.m4a$/.exec(req.url)?.[1]}.m4a`); if (!existsSync(file)) { res.statusCode = 204; return res.end(); }
    res.setHeader('Content-Type', 'audio/mp4'); res.end(readFileSync(file));
  });
} };
export default defineConfig({ base: './', plugins: [shots, songs], server: { watch: { ignored: [`${resolve('.claude')}/**`, '**/research/**', '**/source-data/**', '**/pipeline/**'] } }, build: { chunkSizeWarningLimit: 1200 } });
