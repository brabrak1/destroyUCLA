// Serves the built game (dist/) next to the game server, so one address has both. Only files that were there at the start are ever served.
import { createReadStream, existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative, sep } from 'node:path';
import { gzipSync } from 'node:zlib';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.bin': 'application/octet-stream', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.m4a': 'audio/mp4', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const PACKED = new Set(['.html', '.js', '.css', '.json', '.svg']);

// -> (req, res) => whether it was one of these files
export function createFiles(dir) {
  const files = new Map(); if (existsSync(dir)) for (const e of readdirSync(dir, { recursive: true, withFileTypes: true })) if (e.isFile()) { const path = join(e.parentPath, e.name), { size, mtimeMs } = statSync(path); files.set(`/${relative(dir, path).split(sep).join('/')}`, { path, size, tag: `"${size.toString(36)}-${Math.round(mtimeMs).toString(36)}"`, type: extname(path), zip: null }); }
  if (files.has('/index.html')) files.set('/', files.get('/index.html'));
  return (req, res) => {
    let name; try { name = decodeURIComponent(req.url.split('?')[0]); } catch { return false; } const f = files.get(name); if (!f || (req.method !== 'GET' && req.method !== 'HEAD')) return false;
    const head = { 'content-type': TYPES[f.type] ?? 'application/octet-stream', 'x-content-type-options': 'nosniff', etag: f.tag, 'cache-control': name.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache' }, end = (code, body) => { res.writeHead(code, head); res.end(req.method === 'HEAD' ? undefined : body); return true; }; // names in assets/ change with what is in them
    if (req.headers['if-none-match']?.includes(f.tag)) return end(304);
    if (PACKED.has(f.type)) { head.vary = 'accept-encoding'; if (/\bgzip\b/.test(req.headers['accept-encoding'] ?? '')) { f.zip ??= gzipSync(readFileSync(f.path)); head['content-encoding'] = 'gzip'; head['content-length'] = f.zip.length; return end(200, f.zip); } }
    head['accept-ranges'] = 'bytes'; let from = 0, to = f.size - 1, code = 200; const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? ''); // Safari plays films only in ranges
    if (r && (r[1] || r[2])) { if (r[1]) { from = +r[1]; if (r[2]) to = Math.min(to, +r[2]); } else from = Math.max(0, f.size - r[2]); if (from > to) { head['content-range'] = `bytes */${f.size}`; return end(416); } code = 206; head['content-range'] = `bytes ${from}-${to}/${f.size}`; }
    head['content-length'] = Math.max(0, to - from + 1); if (req.method === 'HEAD' || !f.size) return end(code); res.writeHead(code, head); createReadStream(f.path, { start: from, end: to }).on('error', () => res.destroy()).pipe(res); return true;
  };
}
