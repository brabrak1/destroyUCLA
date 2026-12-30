// Several buildings' checks at once, one line each. node scripts/check-batch.mjs <id> <id> ...
import { execFile } from 'node:child_process';
const ids = process.argv.slice(2), file = new URL('./check-building.mjs', import.meta.url).pathname; let bad = 0;
const run = (id) => new Promise((done) => execFile(process.execPath, [file, id], (e, out, err) => { const l = out.split('\n'), fails = l.filter((x) => x.startsWith('FAIL')); if (e) bad++; console.log(`${e ? 'FAIL' : 'ok  '} ${l[0]?.split(',')[0] || id}${e ? `\n     ${(fails.length ? fails : [err.split('\n').find((x) => /Error/.test(x)) ?? 'stopped']).join('\n     ')}` : ''}`); done(); }));
await Promise.all(Array.from({ length: 4 }, async () => { while (ids.length) await run(ids.shift()); })); // four at a time
process.exit(bad ? 1 : 0);
