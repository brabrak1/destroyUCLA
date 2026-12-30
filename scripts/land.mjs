// The lead's last step for a batch: node scripts/land.mjs <region.json> [id ...]
// For each building: its line goes into looks.js, the queue says approved, one commit. Only looks.js, the queue and the map are committed.
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync as run } from 'node:child_process';
const [file, ...only] = process.argv.slice(2), root = new URL('..', import.meta.url).pathname, looks = JSON.parse(readFileSync(file)), tmp = `${root}node_modules/.land.json`, go = (c, ...a) => run(c, a, { cwd: root, encoding: 'utf8' });
if (go('git', 'status', '--porcelain', '--untracked-files=no').trim()) throw new Error('commit or put away the changes here first');
const queue = JSON.parse(readFileSync(`${root}buildings-queue.json`)), todo = (only.length ? only : Object.keys(looks)).filter((id) => queue.find((e) => e.id === id)?.status !== 'approved');
for (const [i, id] of todo.entries()) {
  const e = queue.find((q) => q.id === id); if (!e || !looks[id]) throw new Error(`nothing to land for ${id}`);
  writeFileSync(tmp, JSON.stringify({ [id]: looks[id] })); go('node', 'scripts/look.mjs', tmp); go('node', 'scripts/queue.mjs', 'set', e.slug ?? id, 'approved', 'Batch look');
  if (i === todo.length - 1) go('node', 'scripts/progress-map.mjs');
  go('git', 'add', 'src/build/looks.js', 'buildings-queue.json', 'research/progress-map.html');
  go('git', 'commit', '-q', '-m', `building: upgrade ${e.slug ?? id}`, '-m', `${e.name}: ${looks[id].note ?? looks[id].style}`, '-m', 'Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>');
}
rmSync(tmp, { force: true }); console.log(`${todo.length} landed`);
