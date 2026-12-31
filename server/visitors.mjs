// How many different players have ever played online. Each browser has a random id of its own (src/net/me.js), with nothing about the person in it.
// Only a hash of it is kept, a line each in players.txt with the day of the first visit, in the folder given: on Fly.io the volume, which outlives restarts and deploys.
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const ID = /^[0-9a-f]{32}$/, MOST = 1_000_000; // more than this is somebody making ids up

// dir: null counts without keeping
export function createVisitors(dir, log = console.log) {
  const file = dir && join(dir, 'players.txt'), seen = new Set(); let torn = false;
  if (file) { mkdirSync(dir, { recursive: true }); if (existsSync(file)) { const text = readFileSync(file, 'utf8'); torn = !!text && !text.endsWith('\n'); for (const l of text.split('\n')) if (/^[0-9a-f]{32} /.test(l)) seen.add(l.slice(0, 32)); } } // torn: stopped in the middle of a line
  return {
    get count() { return seen.size; },
    // True if this is somebody new
    saw(id) {
      if (typeof id !== 'string' || !ID.test(id) || seen.size >= MOST) return false; const key = createHash('sha256').update(id).digest('hex').slice(0, 32); if (seen.has(key)) return false; seen.add(key);
      if (file) try { appendFileSync(file, `${torn ? '\n' : ''}${key} ${new Date().toISOString().slice(0, 10)}\n`); torn = false; } catch (e) { log(`could not save a new player: ${e.message}`); } return true;
    },
  };
}
