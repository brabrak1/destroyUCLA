// Headless checks of the data and the simulation. Run: npm run check
import { loadWorld } from './world.mjs';
import { lifeLost, copyGrid } from '../src/sim/voxels.js';
import { createEvents } from '../src/sim/events.js';
import { createDestruction } from '../src/sim/destruction.js';
import { createCollision } from '../src/sim/collision.js';
import { createMover } from '../src/sim/mover.js';
import { createBounds } from '../src/sim/bounds.js';
import { createPaths } from '../src/sim/paths.js';
import { createFires } from '../src/sim/fire.js';
import { createRepairs } from '../src/sim/repair.js';
import { createScaffolds } from '../src/sim/scaffolds.js';
import { TOOLS, RAIDERS, BUILDERS } from '../src/config.js';
import { createWeakPoints } from '../src/sim/weakpoints.js';
import { createTools } from '../src/sim/tools.js';
import { furnish } from '../src/sim/rooms.js';
import { PROPS } from '../src/sim/kits/index.js';
import { useOf, USES } from '../src/build/uses.js';
import { createStats } from '../src/sim/stats.js';
import { createNpcs } from '../src/sim/npc.js';
import { ATLAS_W, ATLAS_H } from '../src/render/cells-texture.js';
import { createExposed } from '../src/render/rubble.js';
import { Scene } from 'three';
let bad = 0; const ok = (name, pass, more = '') => { console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${more ? `: ${more}` : ''}`); if (!pass) bad++; };
const { data, terrain, registry, meshes, buildMs } = await loadWorld(), L = registry.list;

ok('every surveyed building is registered', data.structures.every((d) => registry.byId.get(d.id)?.name === d.name), `${data.structures.length} buildings, ${L.length} structures`);
ok('ids are unique and every name is filled in', registry.byId.size === L.length && L.every((s) => s.name?.trim()));
ok('landmarks are present', ['Royce Hall', 'Powell Library', 'Kerckhoff Hall', 'Janss Steps', 'Bruin Plaza'].every((n) => L.some((s) => s.name === n && s.landmark)));
const off = data.structures.filter((d) => { let lo = Infinity, hi = -Infinity; for (const f of d.footprint) for (let i = 0; i < f.length; i += 2) { const y = terrain.heightAt(f[i], f[i + 1]); lo = Math.min(lo, y); hi = Math.max(hi, y); } return d.base < lo - 1.5 || d.base > hi + 0.5; });
ok('every base sits on the measured ground', !off.length, off.map((d) => d.name).slice(0, 5).join(', '));
ok('no vertex is broken', meshes.every((m) => m.tris.position.every(Number.isFinite) && m.tris.normal.every(Number.isFinite) && m.face.every(Number.isFinite)), `${meshes.reduce((n, m) => n + m.kind.length / 3, 0)} triangles in ${Math.round(buildMs)} ms`);
let t = performance.now(), cells = 0; for (const s of L) cells += registry.ensureGrid(s).n;
ok('all cells fit the GPU texture', cells <= ATLAS_W * ATLAS_H * 4, `${Math.round((100 * cells) / (ATLAS_W * ATLAS_H * 4))}% used, ${Math.round(performance.now() - t)} ms`);
ok('every structure has breakable cells', L.every((s) => s.cells.total > 0));
const untyped = L.filter((s) => !useOf(s.name)).map((s) => s.name); ok('every building has a type', !untyped.length, untyped.length ? untyped.slice(0, 5).join(', ') : Object.entries(USES).map(([k, n]) => `${L.filter((s) => s.use === k).length} ${n.toLowerCase()}`).join(', '));
{ let pieces = 0, wrong = [], slow = 0; for (const s of L) { const t = performance.now(), list = furnish(s); slow = Math.max(slow, performance.now() - t); pieces += list.length; for (const o of list) if (!(s.grid.hp[o.k] > 0) || !PROPS[o.prop] || !Number.isFinite(o.u + o.y + o.v)) wrong.push(`${s.name}: ${o.prop}`); if (list.length !== furnish(s).length) wrong.push(`${s.name} differs`); } ok('furniture stands on floors or hangs from something, the same every time', !wrong.length, wrong.slice(0, 5).join(', ') || `${pieces} pieces, ${slow.toFixed(0)} ms at most for a building`); }

let t0 = performance.now(); const events = createEvents(), inside = createBounds(data), paths = createPaths(registry, terrain, inside), made = performance.now() - t0, scaffolds = createScaffolds({ registry, terrain, paths, inside, events }), destruction = createDestruction(registry, events), collision = createCollision(registry, terrain), stats = createStats(events), roll = { next: 1 }; let dice = 11; const chance = () => (roll.next !== null ? roll.next : (dice = (dice * 16807) % 2147483647) / 2147483647), fires = createFires({ registry, destruction, events, random: chance }), repairs = createRepairs({ destruction, fires, events }), tools = createTools({ collision, destruction, registry, repairs, scaffolds, events });
const usc = { id: 'a', name: 'Attacker', team: 'usc' }, ucla = { id: 'b', name: 'Builder', team: 'ucla' };
const settle = () => { for (let i = 0; i < 4000 && !destruction.settled(); i++) destruction.update(0.05); };
const same = (s) => { let m = 0, h = 0; for (let k = 0; k < s.grid.n; k++) { if (s.grid.hp[k] === 1) m++; else if (s.grid.hp[k] > 1 && s.grid.hp[k] < 255) h++; } return m === s.cells.missing && h === s.cells.hurt && !s.cells.falling; };

// Nothing may fall down by itself, and every structure must break, collapse and come back whole
t = performance.now(); let untouched = 0, broke = 0, restored = 0; const wrong = []; let floating = 0; const spared = [], whole = L.map((s) => s.grid.hp.slice());
for (const s of L) {
  const g = s.grid, hp = whole[s.index]; let joined = 0; const first = s.cells.missing; // neighbours' blasts may have reached it already
  const f = s.footprint[0]; let hit = 0; // corner after corner, as part of a building can lie under a hillside
  for (let i = 0; i < f.length && !hit; i += 2) { const x = Math.max(s.box.x0, Math.min(s.box.x1, f[i])), z = Math.max(s.box.z0, Math.min(s.box.z1, f[i + 1])); hit = destruction.blast({ x, y: Math.min(s.box.y1, Math.max(terrain.heightAt(x, z) + 1.5, s.box.y0 + 0.5)), z }, 5, 400, usc, 'rpg'); } settle();
  if (hit || first) broke++; else spared.push(s.name); if (!same(s)) wrong.push(s.name); joined = s.cells.missing;
  for (let i = 0; i < 4000 && destruction.damaged.has(s); i++) { const list = []; for (let k = 0; k < g.n; k++) if (g.hp[k] && g.hp[k] < 255) list.push(k); destruction.rebuild(s, list, ucla); }
  let equal = !s.cells.missing; for (let k = 0; k < g.n && equal; k++) equal = g.hp[k] === hp[k]; if (equal) restored++;
  if (joined > Math.max(hit * 4, s.cells.total * 0.5)) { floating++; untouched++; }
}
ok('every structure can be damaged', broke === L.length, `${broke} of ${L.length} ${spared}`); ok('cell counts stay right through collapse', !wrong.length, wrong.slice(0, 4).join(', '));
ok('every structure repairs back to exactly what it was', restored === L.length, `${restored} of ${L.length}, ${Math.round(performance.now() - t)} ms`);
console.log(`     ${floating} structures lost more than half from one corner blast`);
let loose = []; for (const s of L) { const before = s.cells.missing; destruction.blast({ x: s.place.x, y: s.box.y1 + 0.2, z: s.place.z }, 0.3, 1, usc, 'pickaxe'); const g = s.grid; let k = -1; for (let i = g.n - 1; i >= 0; i--) if (g.hp[i] > 1) { k = i; break; } destruction.blast((() => { const r = k % g.layer, u = g.u0 + ((r % g.nu) + 0.5) * g.c, v = g.v0 + (((r / g.nu) | 0) + 0.5) * g.c; return { x: g.cx + u * g.ca - v * g.sa, y: g.y0 + (((k / g.layer) | 0) + 0.5) * g.c, z: g.cz + u * g.sa + v * g.ca }; })(), 0.4, 400, usc, 'pickaxe'); settle(); if (s.cells.missing - before > Math.max(60, s.cells.total * 0.02)) loose.push([s.name, s.cells.missing, s.cells.total]); }
ok('a tap on the roof brings nothing else down', !loose.length, loose.slice(0, 8).map((l) => `${l[0]} ${l[1]}/${l[2]}`).join('; '));

// The wrench on its own, block by block in the supported order
const royce = L.find((s) => s.name === 'Royce Hall'); destruction.blast({ x: 4, y: 4, z: -16 }, 6, 420, usc, 'missile'); settle(); const lost = royce.cells.missing; let taps = 0, stuck = false;
while (destruction.damaged.has(royce) && taps++ < 60000) { const k = destruction.lowestRepair(royce); if (k < 0) { stuck = true; break; } destruction.rebuild(royce, [k], ucla); }
ok('Royce Hall can be rebuilt one block at a time', !stuck && !royce.cells.missing, `${lost} blocks`);
ok('feed and stats use the building names', stats.feed.some((f) => f.text.includes('Royce Hall')) && stats.row(usc).byStructure.get(royce.id).name === 'Royce Hall', stats.feed[0].text);

// Walking
const me = createMover(collision, terrain, inside), walk = (x, z, to, secs, y) => { me.place(x, z, y); for (let i = 0; i < secs * 60; i++) { const dx = to[0] - me.state.x, dz = to[1] - me.state.z; if (Math.hypot(dx, dz) < 0.6) break; me.step(1 / 60, { x: dx, z: dz, speed: 4.2, jump: false }); } return Math.hypot(to[0] - me.state.x, to[1] - me.state.z); };
const down = walk(-52, 17, [-132, 17], 40), low = me.state.y, up = walk(-132, 17, [-52, 17], 40); ok('Janss Steps can be walked down and up', down < 1 && up < 1, `down stops ${down.toFixed(1)} m short at ${low.toFixed(1)}, up ${up.toFixed(1)} m`);
const lanes = [15.7, 16.4, 17.8, 18.9, 19.9].map((z) => [z, Math.max(walk(-60, z, [-130, z], 30), walk(-130, z, [-60, z], 30))]), caught = lanes.filter((q) => q[1] >= 0.7); ok('Janss Steps can be walked all across', !caught.length, caught.map(([z, d]) => `z ${z}: ${d.toFixed(1)} m short`).join(', ') || `${lanes.length} places`);
const over = Math.max(walk(-240, 130, [-240, 169], 20), walk(-219, 150, [-256, 150], 20)), stopped = walk(-262, 146, [-262, 162], 10); ok('Bruin Plaza can be walked across, and the Bear stands in the way', over < 1 && stopped > 5, `${over.toFixed(1)} m short; stops ${stopped.toFixed(1)} m short at the Bear`);
const wade = Math.max(walk(-46, 17.4, [-28, 17.4], 15), walk(-28, 17.4, [-46, 17.4], 15), walk(-35, 10, [-35, 25], 15)); ok('Shapiro Fountain can be waded through, up and down the cascade', wade < 1, `${wade.toFixed(1)} m short`);
const steps = [-9, -7, -5, -3, -1.3, 1, 3, 5, 7].map((x) => [x, Math.max(walk(x, 40, [x, 48.3], 6), walk(x, 48.3, [x, 40], 6))]), halted = steps.filter((q) => q[1] >= 0.7); ok('Powell front steps can be walked up and down, all along', !halted.length, halted.map(([x, d]) => `x ${x}: ${d.toFixed(1)} m short`).join(', ') || `${steps.length} places`);
const front = [-10.6, -9, -7.5, -4.5, -1.9, 1, 3.4, 5, 6.8].map((x) => { const up = walk(x, -8.8, [x, -14.3], 6), y = me.state.y; return [x, Math.max(up, walk(x, -14, [x, -8.8], 6, 0.9)), y]; }), balked = front.filter((q) => q[1] >= 0.7 || q[2] < 0.75); ok('Royce front steps can be walked up and down, all along', !balked.length, balked.map(([x, d, y]) => `x ${x}: ${d.toFixed(1)} m short, at ${y.toFixed(2)}`).join(', ') || `${front.length} places`);
const porch = walk(-2, -8.8, [-2, -18.5], 8), cloister = [walk(-2, -18.5, [-38.5, -19], 20, 0.9), walk(-38.5, -19, [35, -19], 30, 0.9)]; ok('Royce porch and both arcades can be walked through', porch < 1 && cloister.every((q) => q < 1), `${porch.toFixed(1)}, ${cloister.map((q) => q.toFixed(1)).join(' and ')} m short, at x ${me.state.x.toFixed(1)}`);
const K = registry.list.find((s) => s.name === 'Kerckhoff Hall').place, ker = (u, v) => [K.x + u * Math.cos(K.angle) - v * Math.sin(K.angle), K.z + u * Math.sin(K.angle) + v * Math.cos(K.angle)];
const kSteps = [[-6.8, -25.6], [-6.3, -23.2], [-5.4, -25.6], [-4, -25.6], [-3.2, -23.2], [-2.4, -25.6], [-0.9, -25.6], [-0.1, -23.2], [0.8, -25.6]].map(([u, v]) => { const a = ker(u, -31), e = ker(u, v); return [u, Math.max(walk(...a, e, 6), walk(...e, a, 6))]; }), kHalted = kSteps.filter((q) => q[1] >= 0.7); ok('Kerckhoff entrance steps can be walked up and down, through all three arches', !kHalted.length, kHalted.map(([u, d]) => `u ${u}: ${d.toFixed(1)} m short`).join(', ') || `${kSteps.length} places`);
const kEnd = [-9.9, -9.7, -9.5].map((v) => { const a = ker(23, v), e = ker(30, v); return [v, walk(...a, e, 6), walk(...e, a, 6)]; }), kShut = kEnd.filter((q) => Math.max(q[1], q[2]) >= 0.7); ok('Kerckhoff arcade can be walked in and out through its east end arch', !kShut.length, kShut.map(([v, o, i]) => `v ${v}: out ${o.toFixed(1)} m short, in ${i.toFixed(1)}`).join(', ') || `${kEnd.length} lines`);
const mur = data.structures.find((s) => s.id === 'osm/way/422876600'), mAt = (u, v) => [mur.center[0] + u * Math.cos(mur.angle) - v * Math.sin(mur.angle), mur.center[1] + u * Math.sin(mur.angle) + v * Math.cos(mur.angle)];
const mSteps = [20, 21.5, 23, 24.5, 26].map((v) => { const a = mAt(-65, v), e = mAt(-54.6, v), up = walk(...a, e, 8), rise = me.state.y; return [v, up, walk(...e, a, 8), rise]; }), mShut = mSteps.filter((q) => Math.max(q[1], q[2]) >= 0.7); ok('Murphy Hall front steps can be walked up and down', !mShut.length, mShut.map((q) => q.map((n) => n.toFixed(1)).join('/')).join(', '));
const wallStop = walk(-30, 30, [-30, -80], 40); ok('walls stop you', wallStop > 20, `${wallStop.toFixed(0)} m short, at z ${me.state.z.toFixed(1)}`);
// The jetpack
const fly = (secs, x, z, lift, speed = 14) => { for (let i = 0; i < secs * 60; i++) me.step(1 / 60, { x, z, speed: x || z ? speed : 0, jump: false, fly: true, lift }); return me.state; }, fall = () => { for (let i = 0; i < 900 && !me.state.grounded; i++) me.step(1 / 60, { x: 0, z: 0, speed: 0, jump: false }); return me.state; };
me.place(3, 34); const g0 = me.state.y, rose = fly(3, 0, 0, 10).y - g0, h0 = fly(1, 0, 0, 0).y, held = Math.abs(fly(3, 0, 0, 0).y - h0); ok('the jetpack rises and then hovers', rose > 25 && held < 0.05, `${rose.toFixed(1)} m up, drifts ${held.toFixed(2)} m`);
me.place(-20, 10); fly(0.6, 0, 0, 10); const wallZ = fly(5, 0, -1, 0, 45).z; ok('the jetpack does not pass through walls, even fast', wallZ > -25, `stops at z ${wallZ.toFixed(1)}`);
me.place(-20, 10); fly(5, 0, 0, 10); fly(3, 0, -1, 0); const roof = fall(); ok('switching the jetpack off over Royce Hall lands you on its roof', roof.grounded && roof.y > 8, `at height ${roof.y.toFixed(1)}`);
fly(20, 0, 0, 28); ok('the jetpack has a height limit', me.state.y < 300, `${me.state.y.toFixed(0)} m`); const back = fly(30, 0, 0, -28).y; ok('and it does not sink into the ground', back >= terrain.heightAt(me.state.x, me.state.z) - 0.01);
t0 = performance.now(); const p = paths.find(0, 20, -450, 160); ok('builders can find a way across campus', !!p, `${p?.length} points, ${Math.round(performance.now() - t0)} ms (grid ${Math.round(made)} ms)`);
const unreachable = L.filter((s) => !paths.free(s.footprint[0][0], s.footprint[0][1], 40)); ok('there is ground to stand on beside every structure', !unreachable.length, unreachable.map((s) => s.name).join(', '));

// Builders on their own
let seed = 7; const npcs = createNpcs({ registry, destruction, repairs, fires, scaffolds, tools, collision, terrain, paths, inside, events, random: () => ((seed = (seed * 16807) % 2147483647) / 2147483647) }); for (const s of [...destruction.damaged]) while (destruction.damaged.has(s)) { const l = []; for (let k = 0; k < s.grid.n; k++) if (s.grid.hp[k] && s.grid.hp[k] < 255) l.push(k); destruction.rebuild(s, l, ucla); }
for (let i = 0; i < 8; i++) npcs.add('ucla', i, (i < 4 ? -25 : 45) + (i % 4) * 2, 28); const [crewA, crewB] = npcs.teams;
const live = (secs, until = () => false, each = () => {}) => { let t = 0; for (; t < secs && !until(); t += 1 / 20) { npcs.update(1 / 20, { x: 0, y: 0, z: 0 }); repairs.update(1 / 20); destruction.update(1 / 20); tools.update(1 / 20); each(); } return t; };
destruction.blast({ x: 4, y: 3, z: -16 }, 3, 420, usc, 'rpg'); settle(); const gone = royce.cells.missing; t0 = performance.now(); let apart = 0, looks = 0; const sim = live(900, () => !destruction.damaged.has(royce), () => { looks++; const m = crewA.members.map((n) => n.mover.state); if (Math.max(...m.map((a) => Math.hypot(a.x - m[0].x, a.z - m[0].z))) > 14) apart++; });
ok('a builder team repairs Royce Hall without help, block by block', !destruction.damaged.has(royce) && sim > (gone * BUILDERS.secondsPerCell) / BUILDERS.team, `${gone} blocks in ${Math.round(sim)} game seconds; ${((performance.now() - t0) / (sim * 20)).toFixed(2)} ms a step`); ok('a team keeps together', apart / looks < 0.1, `apart ${Math.round((100 * apart) / looks)}% of the time`);
live(30); { // a hole up high needs scaffolding; it can be knocked down, and is packed up at the end
  const f = royce.footprint[0], far = f.reduce((a, _, i) => (i % 2 ? a : [...a, [f[i], f[i + 1]]]), []).sort((a, b) => Math.hypot(a[0] - 4, a[1] + 20) - Math.hypot(b[0] - 4, b[1] + 20))[0]; destruction.blast({ x: far[0], y: 13, z: far[1] }, 2.5, 420, usc, 'rpg'); settle(); const holes = royce.cells.missing;
  const up = () => crewA.members.concat(crewB.members).filter((n) => n.on && n.high > 3); const t = live(400, () => up().length >= 3); ok('builders put up scaffolding for a high hole and climb it', holes > 0 && up().length >= 3, `${holes} blocks, ${scaffolds.list[0]?.levels ?? 0} levels after ${Math.round(t)} s`);
  const c = scaffolds.list[0], on = up(); events.emit('explosion', { at: { x: c.x + c.nx * 2, y: c.base + 2, z: c.z + c.nz * 2 }, radius: 3, actor: usc }); ok('an explosion brings it down with the Bruins on it', !scaffolds.list.includes(c) && on.every((n) => !n.on && n.mover.state.flung > 0));
  const more = live(1500, () => !destruction.damaged.has(royce)); live(40); ok('they put it up again, finish, and pack it away', !destruction.damaged.has(royce) && !scaffolds.list.length && !npcs.all.some((n) => n.on), `${Math.round(more)} s`);
}

// The tools
const eye = { x: 3, y: 1.6, z: 10 }, north = { x: 0, y: 0, z: -1 }; ok('the RPG fires and then has to reload', tools.use(usc, 'rpg', eye, north) === 0 && tools.use(usc, 'rpg', eye, north) === null); const b4 = royce.cells.missing; for (let i = 0; i < 120; i++) { tools.update(0.05); destruction.update(0.05); } ok('the rocket hits what it was aimed at', royce.cells.missing > b4, `${royce.cells.missing - b4} blocks`);
ok('teams cannot use each other\'s tools', tools.use(ucla, 'missile', eye, north) === null && tools.use(usc, 'wrench', eye, north) === null);

{ // At half destroyed the weak points show; hitting them all, with any weapon, brings the rest down
  const log = []; for (const e of ['exposed', 'weakhit', 'demolished']) events.on(e, () => log.push(e)); const weak = createWeakPoints({ destruction, collision, terrain, events }), bad = [], counts = []; let within = 0, points = 0;
  const fix = (s) => { settle(); for (let i = 0; i < 40 && destruction.damaged.has(s); i++) { const l = []; for (let k = 0; k < s.grid.n; k++) if (s.grid.hp[k] && s.grid.hp[k] < 255) l.push(k); destruction.rebuild(s, l, ucla); } weak.update(1); };
  for (const s of L.filter((o, i) => i % 9 === 0 || o === royce)) {
    log.length = 0; const g = s.grid, standing = []; for (let k = g.n - 1; k >= 0; k--) if (g.hp[k] > 1 && g.y0 + (((k / g.layer) | 0) + 1) * g.c > g.ground[k % g.layer] + 0.05) standing.push(k); // from the top down, as if shot away
    destruction.burn(s, standing.slice(0, Math.floor(s.cells.total * 0.45)), usc); settle(); weak.update(1); const early = weak.left(s); destruction.burn(s, standing.filter((k) => g.hp[k] > 1).slice(0, Math.ceil(s.cells.total * 0.51) - s.cells.missing), usc); settle(); weak.update(1);
    const w = weak.all.get(s), n = w?.points.length ?? 0; counts.push([s.cells.total, n]); if (early && lifeLost(s) < 0.5) bad.push(`${s.name} early`); if (!n) { bad.push(`${s.name} none`); fix(s); continue; }
    const list = [...w.points]; points += n; for (const [i, p] of list.entries()) { const high = p.y - terrain.heightAt(p.x, p.z); if (high < 3.6) within++; if (!p.hit) destruction.blast(p, TOOLS[['pickaxe', 'rpg', 'missile'][i % 3]].radius, 420, usc, 'x'); }
    settle(); if (s.cells.missing !== s.cells.total || log.at(-1) !== 'demolished' || !same(s)) bad.push(`${s.name} ${s.cells.missing}/${s.cells.total}`); weak.update(1); if (weak.left(s)) bad.push(`${s.name} again`); fix(s); if (weak.all.has(s) || s.cells.missing) bad.push(`${s.name} kept`);
  }
  for (const s of [...destruction.damaged]) fix(s); counts.sort((a, b) => a[0] - b[0]);
  ok('hitting every weak point brings the whole building down', !bad.length, bad.slice(0, 5).join('; ') || `${counts.length} buildings`); ok('bigger buildings have more weak points, 1 to 6', counts[0][1] === 1 && counts.at(-1)[1] === 6 && counts.every((c) => c[1] >= 1 && c[1] <= 6), counts.map((c) => c[1]).join(' ')); ok('nearly all are low enough for a pickaxe', within / points > 0.9, `${within} of ${points}`);
}
{ // The ground floor counts for more: the same hit costs more life there, and repairs give it all back
  const put = (s) => { settle(); for (let i = 0; i < 40 && destruction.damaged.has(s); i++) { const l = []; for (let k = 0; k < s.grid.n; k++) if (s.grid.hp[k] && s.grid.hp[k] < 255) l.push(k); destruction.rebuild(s, l, ucla); } }, out = {}; let wrong = 0; for (const s of [...destruction.damaged]) put(s);
  for (const tool of ['pickaxe', 'rpg', 'missile']) { const sum = [0, 0, 0, 0]; let n = 0; for (const s of L.filter((o) => o.box.y1 - o.box.y0 > 20)) {
    const hit = (up) => { const x = s.box.x1 + 1, z = (s.box.z0 + s.box.z1) / 2, h = collision.raycast({ x, y: terrain.heightAt(x, z) + up, z }, { x: -1, y: 0, z: 0 }, 60); if (h?.structure !== s) return null; destruction.blast({ x: h.point.x - 0.3, y: h.point.y, z }, TOOLS[tool].radius, TOOLS[tool].damage, usc, tool); settle(); const r = [s.cells.missing / s.cells.total, lifeLost(s)]; for (const o of [...destruction.damaged]) put(o); if (s.cells.footing || lifeLost(s)) wrong++; return r; };
    const a = hit(1.5), b = hit(TOOLS[tool].radius + 5); if (a?.[0] && b?.[0]) { n++; [...a, ...b].forEach((v, i) => { sum[i] += v; }); } } out[tool] = [...sum.map((v) => (100 * v) / n), n]; }
  ok('a hit at the ground floor costs more life than the same blocks higher up', !wrong && Object.values(out).every(([a, b, c, d, n]) => n > 9 && b / a > 1.5 * (d / c)), Object.entries(out).map(([t, [a, b, c, d]]) => `${t} ${a.toFixed(2)}% of blocks, ${b.toFixed(2)}% of life; high ${c.toFixed(2)}%, ${d.toFixed(2)}%`).join('. '));
}
{ // Trojans against scaffolding
  const put = () => { const c = scaffolds.add(scaffolds.room(royce, { x: 26, z: -10 })); c.levels = 2; return c; }, aim = (c, far, h) => [{ x: c.x + c.nx * far, y: c.base + h, z: c.z + c.nz * far }, { x: -c.nx, y: 0, z: -c.nz }];
  let c = put(); for (let i = 0; i < 400; i++) tools.update(0.05); tools.use(usc, 'rpg', ...aim(c, 18, 2)); for (let i = 0; i < 60; i++) tools.update(0.05); ok('a rocket brings scaffolding down', !scaffolds.list.includes(c));
  c = put(); let swings = 0; for (; swings < 10 && scaffolds.list.includes(c); swings++) { const [eye, dir] = aim(c, 2, 1.5); tools.use(usc, 'pickaxe', eye, dir, eye, { ...eye, y: eye.y - 1.5 }); for (let i = 0; i < 40; i++) tools.update(0.05); } ok('so does a pickaxe, after a few swings', swings === 3, `${swings}`); settle();
}

// Crews and fires
const step = (dt) => { fires.update(dt); repairs.update(dt); destruction.update(dt); }, was = whole[royce.index], asWas = () => royce.grid.hp.every((v, k) => v === was[k]);
const crew = (n, kind = 'player') => Array.from({ length: n }, (_, i) => ({ id: `${kind}${i}`, name: `${kind} ${i}`, team: 'ucla', kind })), at = { x: 0, y: 0, z: 10 };
const mend = (who, max = 300) => { let t = 0; for (; t < max && repairs.needs(royce); t += 1 / 30) { for (const a of who) repairs.join(royce, a, at); step(1 / 30); } return t; };
mend(crew(1)); const times = [crew(1), crew(2), [...crew(1), ...crew(4, 'npc')]].map((who) => { destruction.blast({ x: 4, y: 4, z: -16 }, 12, 420, usc, 'x'); settle(); return mend(who); });
ok('one Bruin rebuilds a missile hole in a few seconds, and it is exactly as it was', times[0] > 10 && times[0] < 25 && asWas(), `${times[0].toFixed(1)} s`); ok('more players are faster, builder bots are not', times[1] < times[0] * 0.65 && Math.abs(times[2] - times[0]) < 1, times.map((v) => `${v.toFixed(1)} s`).join(', '));
destruction.blast({ x: 4, y: 4, z: -16 }, 5, 420, usc, 'x'); settle(); const reply = tools.use(ucla, 'wrench', { x: 3, y: 1.6, z: 15 }, north, null, { x: 3, y: 0, z: 15 }); ok('pointing the wrench anywhere at a building joins its crew', reply === royce); ok('but not from too far away', tools.use(ucla, 'wrench', { x: 3, y: 1.6, z: 45 }, north, null, { x: 3, y: 0, z: 45 }) === null); mend(crew(1));
let lit = 0; roll.next = null; for (let i = 0; i < 2000; i++) { events.emit('cells', { structure: royce, broken: [0], rebuilt: [], hurt: [], cause: 'missile' }); events.emit('landed', { at: { x: 4, y: 4, z: -16 }, actor: usc }); if (fires.on(royce)) { lit++; fires.all.clear(); } } ok('about 15% of missiles start a fire', Math.abs(lit / 2000 - 0.15) < 0.025, `${(lit / 20).toFixed(1)}%`);
{ // a raider comes over and kicks you off the job
  const hit = { actor: crew(1)[0], mover: createMover(collision, terrain, inside), flung: 0, onFlung() { this.flung++; } }; hit.mover.place(3, 20); npcs.players.push(hit); for (const n of npcs.all) n.active = false; const foe = npcs.add('usc', 0, 30, 30);
  destruction.blast({ x: 4, y: 4, z: -16 }, 12, 420, usc, 'x'); settle(); let t = 0; for (; t < 40 && !hit.flung; t += 1 / 30) { if (!repairs.needs(royce)) { destruction.blast({ x: 4, y: 4, z: -16 }, 12, 420, usc, 'x'); settle(); } repairs.join(royce, hit.actor, hit.mover.state); npcs.update(1 / 30, hit.mover.state); tools.update(1 / 30); repairs.update(1 / 30); destruction.update(1 / 30); }
  ok('a raider kicks you off a repair', hit.flung === 1 && !repairs.working(hit.actor) && hit.mover.state.flung > 0, `after ${t.toFixed(1)} s`); foe.active = false; npcs.players.length = 0; settle(); mend(crew(2));
}
{ // a raider keeps at one building, along its walls, until a repair team comes
  for (const n of npcs.all) n.active = false; const mates = crewA.members, foe = npcs.add('usc', 1, 30, 60), spots = new Set(); foe.wait = 0; let post = null, strayed = 0, t = 0; const go = (secs, until = () => false) => { for (const end = t + secs; t < end && !until(); t += 1 / 20) { npcs.update(1 / 20, { x: 0, y: 0, z: 0 }); repairs.update(1 / 20); destruction.update(1 / 20); tools.update(1 / 20); if (foe.post) { post ??= foe.post; if (foe.post !== post) strayed++; if (foe.busy) spots.add(`${Math.round(foe.mover.state.x / 4)} ${Math.round(foe.mover.state.z / 4)}`); } } };
  for (const o of npcs.teams) { o.target = null; o.site = null; o.wait = 1e9; o.regroup = null; } go(150); const lost = post?.cells.missing; ok('a raider keeps at the same building, moving along its walls', post && !strayed && spots.size >= 3 && lost > 20, `${post?.name}: ${lost} blocks from ${spots.size} places`);
  foe.onFlung(); go(12, () => foe.busy); ok('thrown off by anything else, it comes back to it', foe.post === post);
  for (const s of [...destruction.damaged]) if (s !== post) { const l = []; for (let k = 0; k < s.grid.n; k++) if (s.grid.hp[k] && s.grid.hp[k] < 255) l.push(k); destruction.rebuild(s, l, ucla); } // nothing else for them to see to
  for (const n of mates) { n.active = true; n.on = null; } crewA.wait = 0; crewB.avoid.set(post, 1e9); /* the idle crew must not count as the nearer one */ const from = t; go(400, () => foe.post !== post); const near = Math.min(...mates.map((n) => registry.distanceTo(post, n.mover.state.x, n.mover.state.z))); go(6); ok('it leaves when a repair team gets there, for another building', crewA.target === post && near < 13 && foe.post !== post, `after ${Math.round(t - from)} s, on to ${foe.post?.name}`);
  for (const n of mates) n.active = false; go(60, () => foe.busy && foe.post); const left = foe.post, at = foe.mover.state; tools.update(5); const kicked = tools.kick({ ...ucla, kind: 'player' }, { x: at.x + 1, y: at.y, z: at.z }, { x: -1, z: 0 }, [foe]); let again = false; go(60, () => { again ||= foe.post === left; return foe.busy && foe.post; }); ok('kicked by a player, it goes to another building', left && kicked === 1 && !again && foe.post && foe.post !== left, `from ${left?.name} to ${foe.post?.name}`);
  foe.active = false; for (const o of npcs.teams) o.wait = 1; for (const n of npcs.all) n.active = n.team === crewA || n.team === crewB; for (const s of [...destruction.damaged]) if (s !== royce) { const l = []; for (let k = 0; k < s.grid.n; k++) if (s.grid.hp[k] && s.grid.hp[k] < 255) l.push(k); destruction.rebuild(s, l, ucla); } live(5); for (const n of npcs.all) n.active = false;
}
{ // the quick look at what lost its hold finds the same as going over the whole building
  let off = 0, fell = 0, rounds = 0, seed = 3; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const name of ['Royce Hall', 'Bunche Hall', 'Powell Library', 'Haines Hall']) {
    const g = copyGrid(registry.ensureGrid(L.find((s) => s.name === name))); for (let k = 0; k < g.n; k++) if (g.hp[k]) g.hp[k] = 255; const held = new Set(g.anchors); for (const k of destruction.loose(g)) g.hp[k] = 1;
    for (let i = 0; i < 40; i++) {
      let c = 0; do c = Math.floor(rnd() * g.n * (i % 2 ? 1 : 0.4)); while (g.hp[c] < 2); const R = 2 + Math.floor(rnd() * 6), r = c % g.layer, iu = r % g.nu, iv = (r - iu) / g.nu, iy = (c / g.layer) | 0, broke = [];
      for (let y = Math.max(0, iy - R); y <= Math.min(g.ny - 1, iy + R); y++) for (let v = Math.max(0, iv - R); v <= Math.min(g.nv - 1, iv + R); v++) for (let u = Math.max(0, iu - R); u <= Math.min(g.nu - 1, iu + R); u++) { const k = u + g.nu * v + g.layer * y; if (g.hp[k] > 1 && !held.has(k)) { g.hp[k] = 1; broke.push(k); } }
      const quick = destruction.loose(g, broke), whole = destruction.loose(g); if (quick.join() !== whole.join()) off++; fell += whole.length; rounds++; for (const k of whole) g.hp[k] = 1;
    }
  }
  ok('the quick check of what still holds agrees with the thorough one', !off && fell > 100, `${rounds} holes, ${fell} blocks left hanging, ${off} times different`);
}
{ // everybody starts all over campus, as many in every quarter
  const all = createNpcs({ registry, destruction, repairs, fires, scaffolds, tools, collision, terrain, paths, inside, events: createEvents() }); all.populate(); const gap = (l) => Math.min(...l.map((a, i) => Math.min(...l.filter((_, j) => j !== i).map((b) => Math.hypot(a.mover.state.x - b.mover.state.x, a.mover.state.z - b.mover.state.z))))), foes = all.all.filter((n) => !n.team), leads = all.teams.map((o) => o.members[0]), per = (l) => [0, 1, 2, 3].map((q) => l.filter((n) => all.quarter(n.mover.state.x, n.mover.state.z) === q).length);
  ok('bots start spread over campus, as many in every quarter', new Set(per(foes)).size === 1 && new Set(per(leads)).size === 1 && foes.length === RAIDERS.count && all.all.length === RAIDERS.count + BUILDERS.count && gap(leads) > 80 && gap(foes) > 50, `${per(leads).join('/')} teams at least ${Math.round(gap(leads))} m apart, ${per(foes).join('/')} raiders ${Math.round(gap(foes))} m`);
}
{ // builder bots have to be beside the flames
  const b = royce.box, west = { x: b.x0 + 3, y: 4, z: (b.z0 + b.z1) / 2 }, bot = crew(1, 'npc'), n = () => fires.all.get(royce)?.burning.size ?? 0; fires.ignite(royce, west, usc); const had = n(); let sprayed = 0, wrongSide = 0; const heard = (e) => { sprayed++; if (Math.hypot(e.point.x - e.from.x, e.point.z - e.from.z) > 21) wrongSide++; }; events.on('spray', heard);
  for (let t = 0; t < 1; t += 0.05) { repairs.join(royce, bot[0], { x: b.x1 + 2, y: 0, z: west.z }, 9); repairs.update(0.05); } ok('a builder bot cannot put out a fire from the other side of the building', n() === had && !sprayed);
  for (const m of npcs.all) m.active = m.actor.team === 'ucla'; const t = live(400, () => !fires.on(royce), () => fires.update(1 / 20)); ok('a team goes round to the flames and puts them out there', !fires.on(royce) && sprayed > 0 && !wrongSide, `${Math.round(t)} s, ${royce.cells.missing} blocks lost, ${wrongSide} of ${sprayed} from afar`); for (const m of npcs.all) m.active = false; settle(); mend(crew(4));
}
fires.ignite(royce, { x: 4, y: 4, z: -16 }, usc); for (let t = 0; t < 15; t += 0.05) step(0.05); const early = royce.cells.missing; for (const a of crew(1)) repairs.join(royce, a, at); step(0.05); ok('a crew fights the fire before it rebuilds', fires.on(royce) && !repairs.crews.get(royce).flying.length); const saved = mend(crew(1)); ok('a fire caught early is put out and the building saved', early < royce.cells.total * 0.1 && !fires.on(royce) && asWas(), `${early} blocks lost, whole again after ${saved.toFixed(0)} s`);
fires.ignite(royce, { x: 4, y: 4, z: -16 }, usc); let burnt = 0; for (; burnt < 600 && fires.on(royce); burnt += 0.05) step(0.05); settle(); ok('a fire nobody fights takes the whole building', royce.cells.missing > royce.cells.total * 0.8, `${Math.round((100 * royce.cells.missing) / royce.cells.total)}% in ${Math.round(burnt)} s`); mend(crew(4)); ok('and it can still be rebuilt', asWas());
{ // what a page hears must add up: a block is told of as hurt or as broken, never both
  const { registry: own } = await loadWorld(), heard = createEvents(), d = createDestruction(own, heard), s = own.list.find((o) => o.name === 'Powell Library'), g = own.ensureGrid(s); let hurt = 0, wrong = 0; heard.on('cells', (e) => { for (const k of e.hurt) { hurt++; if (g.hp[k] < 2) wrong++; } });
  for (let i = 0; i < 60; i++) d.blast({ x: s.box.x0 + (i % 12) * 3, y: s.box.y0 + 2 + (i % 5) * 2, z: s.place.z + (i % 7) * 2 }, 5, 130, usc, 'rpg'); ok('a block that gives way is not also told of as hurt', hurt > 100 && !wrong, `${hurt} hurt, ${wrong} wrong`);
  const scene = new Scene(), news = createEvents(), seen = createExposed(scene, news), other = (await loadWorld()).registry.list.find((o) => !o.grid); let fine = true; try { news.emit('restored', { structure: other }); } catch { fine = false; } ok('a building mended before this page knew its cells does no harm', fine && !other.grid && !seen.count);
}
console.log(bad ? `\n${bad} failed` : '\nall passed'); process.exit(bad ? 1 : 0);
