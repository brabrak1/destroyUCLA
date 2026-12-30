// Sets how ordinary buildings look (src/build/looks.js). node scripts/look.mjs <file.json>   { "<id>": { "style", "wall", "roof", "tile", "note" }, ... }
import { readFileSync, writeFileSync, mkdirSync, rmdirSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
import { STYLES } from '../src/build/styles.js';
const FILE = new URL('../src/build/looks.js', import.meta.url), LOCK = new URL('../node_modules/.looks-lock', import.meta.url), add = JSON.parse(readFileSync(process.argv[2]));
const known = new Set(JSON.parse(readFileSync(new URL('../public/data/campus.json', import.meta.url))).structures.map((s) => s.id));
for (const [id, l] of Object.entries(add)) {
  if (!known.has(id)) throw new Error(`no building ${id}`); if (l.style && !STYLES[l.style]) throw new Error(`${id}: style must be one of ${Object.keys(STYLES).join(', ')}`);
  for (const k of Object.keys(l)) if (!['style', 'wall', 'roof', 'tile', 'note'].includes(k)) throw new Error(`${id}: unknown field ${k}`); for (const k of ['wall', 'roof']) if (l[k] && !/^#[0-9a-f]{6}$/i.test(l[k])) throw new Error(`${id}: ${k} is not a colour`);
}
for (let i = 0; ; i++) { try { mkdirSync(LOCK); break; } catch (e) { if (i > 100) throw new Error('looks.js is locked'); await wait(50); } } // several batches may write at once
try {
  const src = readFileSync(FILE, 'utf8'), at = src.indexOf('export const LOOKS = {'), { LOOKS } = await import(`${FILE.href}?${Date.now()}`), all = { ...LOOKS, ...add };
  writeFileSync(FILE, `${src.slice(0, at)}export const LOOKS = {\n${Object.entries(all).map(([id, l]) => `  '${id}': ${JSON.stringify(l)},\n`).join('')}};\n`); console.log(`${Object.keys(add).length} set, ${Object.keys(all).length} in all`);
} finally { rmdirSync(LOCK); }
