// The lead's last step for a hand-built building: node scripts/land-major.mjs <copy> <slug> <file.js> <export> [id=export ...]
// Takes its files from .claude/worktrees/<copy>, registers it, marks it approved and makes one commit. Extra id=export pairs register more entries from the same file.
import { readFileSync, writeFileSync, copyFileSync, mkdirSync, existsSync } from 'node:fs';
import { execFileSync as run } from 'node:child_process';
const [copy, slug, file, fn, ...more] = process.argv.slice(2), root = new URL('..', import.meta.url).pathname, from = `${root}.claude/worktrees/${copy}/`, go = (c, ...a) => run(c, a, { cwd: root, encoding: 'utf8' });
const e = JSON.parse(readFileSync(`${root}buildings-queue.json`)).find((q) => q.slug === slug); if (!e || !fn) throw new Error('usage: <copy> <slug> <file.js> <export>');
const files = [`src/build/landmarks/${file}`, `research/${slug}.md`, ...['1', '2', '3', 'cut-wall', 'cut-roof'].map((n) => `research/shots/${slug}/${n}.jpg`)];
mkdirSync(`${root}research/shots/${slug}`, { recursive: true }); for (const f of files) if (existsSync(from + f)) copyFileSync(from + f, root + f); else console.log('not there:', f);
const pairs = [[e.id, fn], ...more.map((p) => { const i = p.lastIndexOf('='); return [p.slice(0, i), p.slice(i + 1)]; })], path = `${root}src/build/campus.js`; let s = readFileSync(path, 'utf8');
const imp = `import { ${[...new Set(pairs.map((p) => p[1]))].join(', ')} } from './landmarks/${file}';\n`, A = "import { janssSteps", B = '\n};\n\n// The outdoor landmarks';
if (!s.includes(imp)) { if (s.split(A).length !== 2 || s.split(B).length !== 2) throw new Error('campus.js changed'); s = s.replace(A, imp + A).replace(B, pairs.map(([id, f]) => `\n  '${id}': ${f},`).join('') + B); writeFileSync(path, s); }
// new wall patterns the builder added at the end of STYLES
const sp = `${root}src/build/styles.js`, END = '\n};\nexport const STYLE_NAMES', have = readFileSync(sp, 'utf8'), key = (l) => /^  (\w+): \{/.exec(l)?.[1], known = new Set(have.split('\n').map(key));
const fresh = readFileSync(`${from}src/build/styles.js`, 'utf8').split('\n').filter((l) => key(l) && !known.has(key(l))); if (fresh.length) { if (have.split(END).length !== 2) throw new Error('styles.js changed'); writeFileSync(sp, have.replace(END, '\n' + fresh.join('\n') + END)); console.log('new styles:', fresh.map(key).join(', ')); }
go('node', 'scripts/queue.mjs', 'set', slug, 'approved', 'Major lane, one review'); go('node', 'scripts/progress-map.mjs');
go('git', 'add', ...files.filter((f) => existsSync(root + f)), 'src/build/campus.js', 'src/build/styles.js', 'buildings-queue.json', 'research/progress-map.html');
go('git', 'commit', '-q', '-m', `building: upgrade ${slug}`, '-m', `${e.name}, hand-built.`, '-m', 'Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>'); console.log(`${e.name} landed`);
