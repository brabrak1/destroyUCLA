// Furnishes every building and reports. node scripts/check-kits.mjs [kit]
import { loadWorld } from './world.mjs';
import { furnish } from '../src/sim/rooms.js';
import { KITS, PROPS } from '../src/sim/kits/index.js';
const only = process.argv[2], { registry } = await loadWorld(), used = new Map(), rows = [], bad = [];
for (const [n, p] of Object.entries(PROPS)) { // drawn size against the room it claims
  let x = 0, y = 0, z = 0; for (const q of p.parts) { const [a, b, c, d, e, f] = typeof q[0] === 'string' ? q.slice(1) : q; if (!(d > a && e > b && f > c)) bad.push(`${n}: a part is inside out ${q}`); x = Math.max(x, -a, d); y = Math.max(y, e); z = Math.max(z, -c, f); }
  if (x > p.w / 2 + 0.05 || z > p.d / 2 + 0.05 || y > p.h + 0.05) bad.push(`${n}: drawn ${(x * 2).toFixed(2)} x ${(z * 2).toFixed(2)} x ${y.toFixed(2)}, claims ${p.w} x ${p.d} x ${p.h}`); if (p.parts.length > 60) bad.push(`${n}: ${p.parts.length} parts, 60 at most`);
}
for (const s of registry.list) {
  if (only && s.kit !== only) continue; registry.ensureGrid(s); const t = performance.now(), list = furnish(s), ms = performance.now() - t, kinds = new Set();
  for (const o of list) { used.set(o.prop, (used.get(o.prop) ?? 0) + 1); kinds.add(o.prop); if (!(s.grid.hp[o.k] > 0)) bad.push(`${s.name}: ${o.prop} stands on nothing`); }
  if (s.kit) rows.push({ kit: s.kit, name: s.name, id: s.id, pieces: list.length, kinds: kinds.size, floor: Math.round(s.area), ms: +ms.toFixed(1) });
}
rows.sort((a, b) => b.floor - a.floor); console.table(rows.slice(0, only ? 40 : 12));
console.log('pieces', rows.reduce((a, r) => a + r.pieces, 0), '| slowest', Math.max(...rows.map((r) => r.ms)), 'ms | bare:', rows.filter((r) => !r.pieces).length);
console.log([...used].sort((a, b) => b[1] - a[1]).map((x) => x.join(' ')).join(', ')); console.log('never used:', Object.keys(only ? KITS[only].props : PROPS).filter((p) => !used.has(p)).join(', ') || 'none');
console.log(bad.length ? `PROBLEMS\n${[...new Set(bad)].slice(0, 30).join('\n')}` : 'all fine'); process.exitCode = bad.length ? 1 : 0;
