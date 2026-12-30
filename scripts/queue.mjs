// The building upgrade queue. node scripts/queue.mjs [next | show | batch [n] | set <id> <status> [note]]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const FILE = new URL('../buildings-queue.json', import.meta.url), STATUS = ['pending', 'researching', 'building', 'review', 'approved', 'needs-human'];
export const slug = (id) => id.replace(/^osm\//, '').replaceAll('/', '-');
const TIER1 = ['Royce Hall', 'Powell Library', 'Kerckhoff Hall', 'Janss Steps', 'Bruin Plaza', 'Shapiro Fountain'];
const TIER2 = ['Edwin W. Pauley Pavilion', 'Ackerman Union', 'Murphy Hall', 'Bunche Hall', 'Boelter Hall', 'Engineering VI', 'Haines Hall', 'Fowler Museum', 'Moore Hall', 'Kaplan Hall', 'Drake Stadium', 'Luskin Conference Center'];
const EXTRA = [['place/janss-steps', 'Janss Steps'], ['osm/way/44632480', 'Bruin Plaza'], ['osm/way/44653986', 'Shapiro Fountain']];
function create() {
  const { structures } = JSON.parse(readFileSync(new URL('../public/data/campus.json', import.meta.url)));
  const all = [...structures.map((s) => ({ id: s.id, name: s.name, area: Math.round(s.area), source: s.nameSource })), ...EXTRA.map(([id, name]) => ({ id, name, area: 0, source: 'osm' }))];
  const missing = [...TIER1, ...TIER2].filter((n) => !all.some((s) => s.name === n)); if (missing.length) throw new Error(`not on the map: ${missing}`);
  const rank = (s) => (TIER1.includes(s.name) ? [1, TIER1.indexOf(s.name)] : TIER2.includes(s.name) ? [2, TIER2.indexOf(s.name)] : [s.source === 'generated' ? 4 : 3, 0]);
  const list = all.map((s) => ({ s, r: rank(s) })).sort((a, b) => a.r[0] - b.r[0] || a.r[1] - b.r[1] || b.s.area - a.s.area);
  return list.map(({ s, r }, i) => ({ order: i + 1, tier: r[0], id: s.id, slug: slug(s.id), name: s.name, area: s.area, status: 'pending', rounds: 0 }));
}
const save = (q) => writeFileSync(FILE, `[\n${q.map((e) => `  ${JSON.stringify(e)}`).join(',\n')}\n]\n`);
if (!existsSync(FILE)) save(create());
const q = JSON.parse(readFileSync(FILE)), [cmd = 'show', id, status, ...note] = process.argv.slice(2);
if (cmd === 'next') console.log(JSON.stringify(q.find((e) => !['approved', 'needs-human'].includes(e.status)) ?? null, null, 2));
else if (cmd === 'batch') { // the next ordinary buildings, nearest neighbours together
  const all = new Map(JSON.parse(readFileSync(new URL('../public/data/campus.json', import.meta.url))).structures.map((s) => [s.id, s])), left = q.filter((e) => e.tier > 2 && e.status === 'pending' && all.has(e.id)), n = Number(id ?? 10); if (left.length) {
    const at = (e) => all.get(e.id).center, first = left[0], near = left.map((e) => [Math.hypot(at(e)[0] - at(first)[0], at(e)[1] - at(first)[1]), e]).sort((a, b) => a[0] - b[0]).slice(0, n);
    for (const [, e] of near) { const s = all.get(e.id); console.log(JSON.stringify({ id: e.id, name: e.name, center: s.center, area: e.area, height: +(s.top - s.base).toFixed(1), roofs: s.parts.length, tile: s.parts.some((p) => p.tile) })); } }
} else if (cmd === 'set') {
  const e = q.find((x) => x.id === id || x.slug === id); if (!e || !STATUS.includes(status)) throw new Error(`usage: set <id> <${STATUS.join(' | ')}>`);
  if (e.status === 'review' && status === 'building') e.rounds++; // sent back
  e.status = status; if (note.length) e.note = note.join(' '); save(q); console.log(e);
} else for (const t of [1, 2, 3, 4]) { const l = q.filter((e) => e.tier === t); console.log(`tier ${t}: ${l.length} entries, ${l.filter((e) => e.status === 'approved').length} approved; first: ${l.slice(0, 6).map((e) => e.name).join(', ')}`); }
