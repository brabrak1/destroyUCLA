// One building's upgrade checks. node scripts/check-building.mjs <id or name>
// Registration unchanged, breaks and repairs exactly, no void behind holes, sensible size.
import { loadWorld } from './world.mjs';
import { createEvents } from '../src/sim/events.js';
import { createDestruction } from '../src/sim/destruction.js';
import { createCollision } from '../src/sim/collision.js';
import { readFileSync } from 'node:fs';
import { TOOLS } from '../src/config.js';
const PEAKS = JSON.parse(readFileSync(new URL('./lidar-peaks.json', import.meta.url)));
const who = process.argv[2], { data, terrain, registry } = await loadWorld(), s = registry.byId.get(who) ?? registry.list.find((x) => x.name === who); if (!s) throw new Error(`no building ${who}`);
let bad = 0; const ok = (n, pass, more = '') => { console.log(`${pass ? 'ok  ' : 'FAIL'} ${n}${more ? `: ${more}` : ''}`); if (!pass) bad++; };
const d = data.structures.find((x) => x.id === s.id), g = registry.ensureGrid(s), tris = s.tris.position.length / 9, B = s.box;
console.log(`${s.name} (${s.id}), centre ${s.place.x}, ${s.place.z}, base ${s.place.y}, cells ${g.c} m, ${s.cells.total} blocks`);
if (d) {
  ok('place, base and footprint are the surveyed ones', s.place.x === d.center[0] && s.place.z === d.center[1] && s.place.y === d.base && s.place.angle === d.angle && JSON.stringify(s.footprint) === JSON.stringify(d.footprint));
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const f of d.footprint) for (let i = 0; i < f.length; i += 2) { x0 = Math.min(x0, f[i]); x1 = Math.max(x1, f[i]); z0 = Math.min(z0, f[i + 1]); z1 = Math.max(z1, f[i + 1]); }
  const over = Math.max(x0 - B.x0, B.x1 - x1, z0 - B.z0, B.z1 - z1); ok('mesh stays on its footprint (steps and eaves up to 4 m)', over < 4, `${over.toFixed(1)} m over`);
  const peak = Math.max(d.top, PEAKS[s.id] ?? d.top); ok('top is between the main roof and the highest lidar return, within 2.5 m', B.y1 > d.top - 2.5 && B.y1 < peak + 2.5, `mesh top ${B.y1.toFixed(1)}, roof ${d.top}, highest return ${peak}`);
}
ok('triangles within budget (60,000)', tris <= 60000, String(tris));
const events = createEvents(), D = createDestruction(registry, events), col = createCollision(registry, terrain), actor = { id: 't', name: 't', team: 'usc' }, before = g.hp.slice();
const settle = () => { for (let i = 0; i < 4000 && !D.settled(); i++) D.update(0.05); }, heal = () => { for (let i = 0; i < 9 && D.damaged.size; i++) for (const t of [...D.damaged]) { const l = [], q = t.grid; for (let k = 0; k < q.n; k++) if (q.hp[k] && q.hp[k] < 255) l.push(k); D.rebuild(t, l, actor); } };
const ring = s.footprint.reduce((a, f) => (f.length > a.length ? f : a)); let len = 0; const seg = []; for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) { const l = Math.hypot(ring[i] - ring[j], ring[i + 1] - ring[j + 1]); seg.push([ring[j], ring[j + 1], ring[i], ring[i + 1], l]); len += l; }
let holes = 0, rays = 0, empty = 0, worst = [0, ''], thin = 0;
for (let n = 0; d && n < 24; n++) { // shoot the outside at 24 places and look in
  let t = (len * (n + 0.5)) / 24, e = seg[0]; for (e of seg) { if (t <= e[4]) break; t -= e[4]; }
  const px = e[0] + ((e[2] - e[0]) * t) / e[4], pz = e[1] + ((e[3] - e[1]) * t) / e[4]; let nx = (e[3] - e[1]) / e[4], nz = -(e[2] - e[0]) / e[4]; if (registry.distanceTo(s, px + nx, pz + nz) === 0) { nx = -nx; nz = -nz; }
  const y = Math.max(terrain.heightAt(px + nx * 6, pz + nz * 6) + 3 + (n % 3) * 3, B.y0 + 1), from = { x: px + nx * 9, y, z: pz + nz * 9 }, h = col.raycast(from, { x: -nx, y: 0, z: -nz }, 40); if (h?.structure !== s) continue;
  const looks = []; // sight lines that meet the building while it is whole; the rest pass over or beside it and prove nothing
  for (let a = -4; a <= 4; a++) for (let b = -3; b <= 3; b++) { const o = { x: h.point.x + nx * 5 - nz * a * 0.6, y: h.point.y + b * 0.6, z: h.point.z + nz * 5 + nx * a * 0.6 }, q = [-nx - nz * a * 0.08, b * 0.06, -nz + nx * a * 0.08], l = Math.hypot(...q), dir = { x: q[0] / l, y: q[1] / l, z: q[2] / l }; if (col.raycast(o, dir, 300)?.structure === s) looks.push([o, dir]); }
  D.blast(h.point, TOOLS.rpg.radius, TOOLS.rpg.damage, actor, 'rpg'); settle(); holes++; let v = 0; const r = Math.max(1, looks.length); for (const [o, dir] of looks) if (!col.raycast(o, dir, 300)) v++;
  rays += r; empty += v; if (v / r > worst[0]) worst = [v / r, `${px.toFixed(0)}, ${y.toFixed(0)}, ${pz.toFixed(0)}`]; heal();
}
if (!d) for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { // outdoors: shoot straight down, and nothing seen may lie deeper than the crater
  const x = B.x0 + ((B.x1 - B.x0) * (i + 0.5)) / 6, z = B.z0 + ((B.z1 - B.z0) * (j + 0.5)) / 6, down = { x: 0, y: -1, z: 0 }, h = col.raycast({ x, y: B.y1 + 5, z }, down, 100); if (h?.structure !== s) continue;
  D.blast(h.point, TOOLS.rpg.radius, TOOLS.rpg.damage, actor, 'rpg'); settle(); holes++; let r = 0, v = 0;
  for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) { const hit = col.raycast({ x: x + a * 0.5, y: B.y1 + 5, z: z + b * 0.5 }, down, 300); r++; if (!hit || hit.point.y < Math.min(h.point.y, terrain.heightAt(x + a * 0.5, z + b * 0.5)) - TOOLS.rpg.radius - 1) v++; }
  rays += r; empty += v; if (v / r > worst[0]) worst = [v / r, `${x.toFixed(0)}, ${h.point.y.toFixed(0)}, ${z.toFixed(0)}`]; heal();
}
if (s.canopy) console.log('     an open shelter: nothing solid behind its holes, so that is not tested'); else ok(d ? 'holes show solid structure, not sky' : 'holes show solid ground, not a void', (holes || B.y1 - terrain.heightAt(s.place.x, s.place.z) < 5) && empty / Math.max(1, rays) < 0.06 && worst[0] < 0.35, `${holes} holes, ${((100 * empty) / Math.max(1, rays)).toFixed(1)}% of sight lines pass through; worst ${(worst[0] * 100).toFixed(0)}% at ${worst[1]}`);
ok('repairs back to exactly what it was', !s.cells.missing && before.every((v, k) => v === g.hp[k]));
const floors = []; for (let iy = 0; iy < g.ny; iy++) { let f = 0, air = 0; for (let k = iy * g.layer; k < (iy + 1) * g.layer; k++) { if (g.inner[k] === 2) f++; else if (g.inner[k] === 1) air++; } if (f > air * 1.5 && f > 30) floors.push((g.y0 + (iy + 1) * g.c).toFixed(1)); }
console.log(`     floor slabs at y ${floors.join(', ') || 'none'}; ${s.interior ? 'own interior plan' : 'standard interior'}`);
console.log(bad ? `${bad} failed` : 'building ok'); process.exit(bad ? 1 : 0);
