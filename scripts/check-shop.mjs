// Checks the repair rhythm and the shop, without a page or a server. Run: npm run check:shop
import { loadWorld } from './world.mjs';
import { createBounds } from '../src/sim/bounds.js';
import { createEvents } from '../src/sim/events.js';
import { createWorld } from '../src/sim/world.js';
import { createRhythm } from '../src/sim/rhythm.js';
import { createMover } from '../src/sim/mover.js';
import { SHOP, RHYTHM, TOOLS } from '../src/config.js';

let bad = 0; const ok = (name, pass, more = '') => { console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${more ? `: ${more}` : ''}`); if (!pass) bad++; };
let seed = 5; const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647); Math.random = random; // the same every time

// ---- the rhythm. A player who is `off` seconds out at random, and lets `skip` of the notes go
function play(secs, off, skip = 0, each = () => {}) {
  const r = createRhythm({ random }), plan = new Map(); r.start(); let n = 0;
  for (let t = 0; t < secs; t += 1 / 60) { r.update(1 / 60); for (const o of r.notes) { if (!plan.has(o)) { n++; plan.set(o, random() < skip ? Infinity : o.at + (random() * 2 - 1) * off); } if (r.clock >= plan.get(o)) { plan.set(o, Infinity); r.press(o.lane); } } each(r, 1 / 60); } r.count = n; return r;
}
{
  const good = play(30, 0.03), fair = play(30, 0.1, 0.12), idle = play(30, 0, 1), mash = createRhythm({ random }); mash.start(); for (let t = 0; t < 30; t += 1 / 60) { mash.update(1 / 60); if (Math.round(t * 60) % 6 === 0) for (const l of [0, 1, 2]) mash.press(l); }
  ok('the better you play the faster you are', good.pace > fair.pace && fair.pace > idle.pace && good.pace > RHYTHM.fast - 0.1 && idle.pace === RHYTHM.slow, `${good.pace.toFixed(2)}, ${fair.pace.toFixed(2)}, ${idle.pace.toFixed(2)} times the speed`);
  const loose = play(30, 0.19, 0.1); ok('a sloppy player still beats the ordinary speed', loose.pace > 1.15, `${loose.pace.toFixed(2)}`);
  { const r = createRhythm({ random }), hit = () => { r.update(1 / 60); for (const o of r.notes) if (!o.state && r.clock >= o.at) r.press(o.lane); }, soon = () => r.notes.find((o) => !o.state && o.at - r.clock > 0.25 && o.at - r.clock < 0.3 && !r.notes.some((p) => !p.state && p.lane === o.lane && p.at < o.at)); r.start(); while (r.streak < 3 || !soon()) hit();
    const n = soon(), g = r.groove, k = r.streak, how = r.press(n.lane), cost = g - r.groove, kept = r.streak === k; while (r.clock < n.at) r.update(1 / 60); const then = r.press(n.lane); ok('too early costs little, keeps the streak, and the note can still be hit', how === 'early' && cost < 0.03 && kept && then === 'perfect', `${how}, then ${then}`); }
  ok('hammering all the keys does not pay', mash.pace < 0.7, `${mash.pace.toFixed(2)}`); ok('nothing is missed when all is hit, and all when nothing is', good.misses === 0 && good.best === good.hits && idle.hits === 0 && idle.misses > 30, `${good.hits} hits, ${idle.misses} misses`);
  const gaps = []; const seen = new Set(); play(40, 0.02, 0, (r) => { for (const n of r.notes) seen.add(n); }); const all = [...seen]; for (let i = 1; i < all.length; i++) gaps.push(all[i].at - all[i - 1].at); ok('no two notes come at once', Math.min(...gaps) > 0.25, `${Math.min(...gaps).toFixed(2)} s apart at least`);
}

// ---- the same at work on a building
const { data, terrain, registry } = await loadWorld(), events = createEvents(), w = createWorld({ registry, terrain, inside: createBounds(data), events, fires: false }), { shop, destruction, repairs, tools } = w;
const usc = { id: 'a', name: 'Ann', team: 'usc', kind: 'player' }, ucla = { id: 'b', name: 'Bo', team: 'ucla', kind: 'player' }, royce = registry.list.find((s) => s.name === 'Royce Hall'), at = { x: 3, y: 1, z: 10 }, run = (secs, until = () => false) => { let t = 0; for (; t < secs && !until(); t += 0.05) w.step(0.05, null); return t; };
const seen = {}; for (const e of ['bought', 'unshielded', 'deflected']) events.on(e, () => { seen[e] = (seen[e] ?? 0) + 1; });
const hole = () => { destruction.blast({ x: 4, y: 4, z: -16 }, 12, 420, usc, 'x'); run(5, destruction.settled); }, mend = (pace) => { hole(); return run(200, () => !repairs.join(royce, ucla, at, Infinity, pace)); };
registry.ensureGrid(royce); const [slow, plain, fast] = [RHYTHM.slow, 1, RHYTHM.fast].map(mend); ok('and the building is up sooner', slow > plain * 1.7 && fast < plain * 0.75, `${slow.toFixed(0)} s, ${plain.toFixed(0)} s, ${fast.toFixed(0)} s`);

// ---- money
const has = (a) => shop.purse(a).points; { const a = has(usc), b = has(ucla), m = royce.cells.missing; hole(); const broke = royce.cells.missing - m; ok('Trojans are paid for what they destroy', has(usc) === a + broke && has(ucla) === b, `${broke}`); run(200, () => !repairs.join(royce, ucla, at)); ok('and Bruins for what they rebuild', has(ucla) === b + broke && has(usc) === a + broke); }
{ const bot = { id: 'n', name: 'Raider', team: 'usc', kind: 'npc' }; destruction.blast({ x: 4, y: 4, z: -16 }, 4, 420, bot, 'x'); run(3); ok('bots earn nothing', has(bot) === 0); run(200, () => !repairs.join(royce, ucla, at)); }
shop.purse(usc).points = SHOP.megamissile.price - 1; ok('nothing is sold to those who are short of it', !shop.buy(usc, 'megamissile') && shop.why(usc, 'megamissile') === '1 more blocks to go' && has(usc) === SHOP.megamissile.price - 1);
shop.purse(usc).points = shop.purse(ucla).points = 1e6; ok('nor the other side\'s things, or nonsense', !shop.buy(usc, 'shield', royce, at) && !shop.buy(ucla, 'megamissile') && !shop.buy(ucla, 'colossus') && !shop.buy(usc, 'constructor') && has(usc) === 1e6 && has(ucla) === 1e6 && !seen.bought);

// ---- the mega missile
const down = { x: 4, y: 60, z: -30 }, below = { x: 0, y: -1, z: 0 }, strike = () => { const m = royce.cells.missing, used = tools.use(usc, 'missile', down, below); run(8, () => !tools.strikes.length && destruction.settled()); return used === null ? 0 : royce.cells.missing - m; };
{ const small = strike(); run(200, () => !repairs.join(royce, ucla, at)); tools.update(1); shop.take(usc, 'megamissile'); const waits = tools.wait(usc, 'missile'); const bought = shop.buy(usc, 'megamissile'), now = tools.wait(usc, 'missile'), purse0 = has(usc), big = strike(), paid = has(usc) - purse0; ok('a mega missile is ready at once and does far more', bought && waits >= 0 && now === 0 && big > small * 2 && has(usc) >= 1e6 - SHOP.megamissile.price, `${small} blocks, ${big} blocks`); ok('and earns nothing', paid === 0, `${paid}`); ok('there is one for the price of one', !shop.holds(usc, 'megamissile') && tools.wait(usc, 'missile') > 20); run(300, () => !repairs.join(royce, ucla, at)); }

{ // nor what burns or falls because of it. The last weak point hit by one is not paid either; an ordinary missile still is
  const o = registry.list.find((s) => s.name === 'Haines Hall'), g = registry.ensureGrid(o), up = () => { const l = []; for (let k = g.n - 1; k >= 0; k--) if (g.hp[k] > 1 && g.y0 + (((k / g.layer) | 0) + 1) * g.c > g.ground[k % g.layer] + 0.05) l.push(k); return l; }, p = has(usc);
  destruction.burn(o, up().slice(0, Math.ceil(o.cells.total * 0.52)), usc, true); run(8, () => destruction.settled() && w.weak.left(o)); const fire = has(usc) === p, n = w.weak.left(o); for (const q of [...w.weak.all.get(o).points]) destruction.blast(q, 20, 600, usc, 'missile', true); run(20, destruction.settled); ok('nor by the fire and the collapse it causes', fire && n > 0 && o.cells.missing === o.cells.total && has(usc) === p, `${o.cells.total} blocks`);
  destruction.blast({ x: 4, y: 4, z: -16 }, 12, 420, usc, 'missile'); run(5, destruction.settled); ok('an ordinary missile still pays', has(usc) > p); run(200, () => !repairs.join(royce, ucla, at));
}
{ const p = has(usc); shop.purse(usc).points = 0; shop.free = true; const got = shop.buy(usc, 'megamissile') && has(usc) === 0 && !shop.buy(usc, 'shield', royce, at); shop.free = false; ok('a free shop asks nothing, and only while it is free', got && shop.take(usc, 'megamissile') && !shop.buy(usc, 'megamissile')); shop.purse(usc).points = p; }
// ---- the shield
{
  ok('a shield needs a building nearby', !shop.buy(ucla, 'shield', null, at) && !shop.buy(ucla, 'shield', royce, { x: 500, y: 0, z: 500 })); destruction.blast({ x: 4, y: 4, z: -16 }, 6, 420, usc, 'x'); run(5, destruction.settled); const m = royce.cells.missing, h = royce.cells.hurt;
  ok('it goes up', shop.buy(ucla, 'shield', royce, at) && shop.shields.has(royce) && !shop.buy(ucla, 'shield', royce, at)); const eye = { x: 3, y: 1.6, z: 10 }, north = { x: 0, y: 0, z: -1 };
  for (const [r, p, c] of [[TOOLS.pickaxe.radius, 110, 'pickaxe'], [4, 260, 'rpg'], [12, 420, 'missile'], [20, 600, 'missile']]) destruction.blast({ x: 4, y: 4, z: -16 }, r, p, usc, c); destruction.burn(royce, [0, 1, 2, 3, 4, 5].map((i) => royce.grid.hp.findIndex((v, k) => v > 1 && k > i * 900)), usc); tools.update(60); tools.use(usc, 'rpg', eye, north); run(3);
  ok('nothing gets through it', royce.cells.missing === m && royce.cells.hurt === h && seen.deflected >= 5, `${seen.deflected} blows`); ok('it can be repaired under it', (run(200, () => !repairs.join(royce, ucla, at)), !royce.cells.missing));
  const left = shop.shields.get(royce); run(left - 1); const still = shop.shields.has(royce); run(2); ok('it lasts three minutes, and then blows count again', SHOP.shield.seconds === 180 && still && !shop.shields.has(royce) && seen.unshielded === 1 && destruction.blast({ x: 4, y: 4, z: -16 }, 4, 260, usc, 'rpg') > 0);
}
{ // weak points
  const s = registry.list.find((o) => o.name === 'Pritzker Hall'), g = registry.ensureGrid(s), l = []; for (let k = g.n - 1; k >= 0; k--) if (g.hp[k] > 1 && g.y0 + (((k / g.layer) | 0) + 1) * g.c > g.ground[k % g.layer] + 0.05) l.push(k); destruction.burn(s, l.slice(0, Math.ceil(s.cells.total * 0.52)), usc); run(8, () => destruction.settled() && w.weak.left(s)); const n = w.weak.left(s), pts = [...w.weak.all.get(s).points]; shop.shield(s, 60);
  for (const p of pts) destruction.blast(p, 4, 260, usc, 'rpg'); ok('weak points are safe under it', n > 0 && w.weak.left(s) === n && !s.cells.falling); shop.clear(); for (const p of pts) destruction.blast(p, 4, 260, usc, 'rpg'); ok('and count again without it', w.weak.left(s) === 0);
}
{ // ---- the powers. Somebody who may have a body of their own, walking north through whatever stands there
  const F = createEvents(), again = await loadWorld(), W = createWorld({ registry: again.registry, terrain: again.terrain, inside: createBounds(again.data), events: F }), S = W.shop, R = again.registry.list.find((s) => s.name === 'Royce Hall'), inside = createBounds(again.data);
  const man = (id, team) => { const mover = createMover(W.collision, again.terrain, inside, (s) => W.destruction.guarded.has(s)); return { actor: { id, name: id, team, kind: 'player' }, mover, heading: Math.PI, flung: 0, onFlung() { this.flung++; } }; }, go = (p, secs, z = -1) => { for (let t = 0; t < secs; t += 0.05) { const b = S.body(p.actor); p.mover.step(0.05, { x: 0, z, speed: z ? b?.speed ?? 4 : 0, body: b }); W.step(0.05, null); } };
  const t = man('t', 'usc'), b = man('b', 'ucla'); W.npcs.players.push(t, b); again.registry.ensureGrid(R); t.mover.place(3, 6); b.mover.place(60, 40); const start = () => { t.mover.place(3, 6); for (const f of [...W.fires.all.keys()]) W.fires.all.delete(f); for (let i = 0; i < 400 && !W.destruction.settled(); i++) W.step(0.05, null); W.destruction.rebuild(R, [...R.grid.hp.keys()].filter((k) => R.grid.hp[k] && R.grid.hp[k] < 255), b.actor); S.purse(b.actor).points = 1e6; }, purse = () => S.purse(t.actor).points;
  go(t, 8); const wall = t.mover.state.z; ok('a person is stopped by a wall', !R.cells.missing && wall > R.box.z0 + 5, `${wall.toFixed(0)}`); S.purse(t.actor).points = 1e6;
  for (const [item, secs] of [['bulldozer', 5], ['colossus', 5]]) {
    start(); const had = purse(), bought = S.buy(t.actor, item), twice = S.buy(t.actor, 'fireball'), paid = had - purse(); go(t, secs); const d = R.cells.missing; ok(`the ${SHOP[item].name} goes through the building and breaks it`, bought && !twice && paid === SHOP[item].price && t.mover.state.z < wall - 15 && d > 300, `${d} blocks, ${(wall - t.mover.state.z).toFixed(0)} m further`); ok('and is not paid for it', purse() === had - paid);
    start(); S.shield(R, 60); go(t, secs); ok('a shield stops it', !R.cells.missing && t.mover.state.z > wall - 4, `${t.mover.state.z.toFixed(0)}`); S.clear();
  }
  start(); S.grant('usc/t', 'colossus'); b.mover.place(3, -2); t.mover.place(3, 6); const eye = { x: 3, y: 2, z: 6 }, north = { x: 0, y: 0, z: -1 }; ok('others cannot stomp', W.tools.use(b.actor, 'stomp', eye, north) === null); const s1 = W.tools.use(t.actor, 'stomp', eye, north, eye, t.mover.state), s2 = W.tools.use(t.actor, 'stomp', eye, north, eye, t.mover.state); go(t, 0.6, 0); ok('a stomp flings the Bruins around it, and takes a second', s1 === 0 && s2 === null && b.flung === 1 && b.mover.state.vy > 0);
  t.mover.place(3, -6); const m0 = R.cells.missing, p0 = purse(); W.tools.use(t.actor, 'boot', eye, north, eye, t.mover.state); go(t, 6, 0); ok('a giant kick breaks a building, unpaid', R.cells.missing > m0 + 300 && purse() === p0, `${R.cells.missing - m0} blocks`); const k = t.mover.state.vy; W.tools.kick(b.actor, t.mover.state, north, [t]); ok('and nobody kicks the giant', !t.flung && t.mover.state.vy === k);
  start(); const f0 = b.flung; b.mover.place(9, -1); const north2 = { ...north }, p2 = purse(), swing = () => { for (let i = 0; i < 40 && W.tools.wait(t.actor, 'sword') > 0; i++) W.step(0.05, null); return W.tools.use(t.actor, 'sword', eye, north2, eye, t.mover.state); }; t.mover.place(3, 6); swing(); go(t, 0.6, 0); ok('the sword flings a Bruin once in a sweep', b.flung === f0 + 1, `${b.flung - f0}`); t.mover.place(3, -6); const m1 = R.cells.missing, hitIt = swing(); go(t, 0.6, 0); const cut = R.cells.missing - m1; ok('and cuts a building and sets it alight, unpaid', hitIt === 0 && cut > 30 && W.fires.on(R) && purse() === p2, `${cut} blocks`);
  start(); S.shield(R, 60); t.mover.place(3, -6); swing(); go(t, 0.6, 0); ok('but not through a shield', !R.cells.missing && !W.fires.on(R)); S.clear(); S.grant('usc/t', 'colossus'); ok('others have no sword', W.tools.use(b.actor, 'sword', eye, north) === null);
  { const p = S.owned(t.actor), was = p.left, off = S.stow(t.actor, 'colossus'); for (let i = 0; i < 100; i++) S.update(0.05); ok('a power can be put away, and its clock stops', off && !S.power(t.actor) && !S.body(t.actor) && p.left === was && W.tools.use(t.actor, 'sword', eye, north) === null); S.stow(t.actor, 'colossus'); ok('and taken out again', !!S.body(t.actor) && S.power(t.actor).left === was && !S.stow(t.actor, 'bulldozer') && !S.stow(t.actor, '__proto__'));
    const blocked = S.buy(t.actor, 'bulldozer'); S.stow(t.actor, 'colossus'); ok('another can be bought once it is put away', !blocked && S.buy(t.actor, 'bulldozer') && S.power(t.actor).item === 'bulldozer'); S.grant('usc/t', 'colossus');
    S.buy(t.actor, 'megamissile'); const has = S.holds(t.actor, 'megamissile'); S.stow(t.actor, 'megamissile'); const kept = !S.holds(t.actor, 'megamissile') && !S.take(t.actor, 'megamissile') && S.purse(t.actor).charges.megamissile === 1; S.stow(t.actor, 'megamissile'); ok('a mega missile can be saved for later', has && kept && S.holds(t.actor, 'megamissile')); S.take(t.actor, 'megamissile'); }
  for (let i = 0; i < SHOP.colossus.seconds * 20 + 5 && S.power(t.actor); i++) S.update(0.05); ok('it lasts two and a half minutes', SHOP.colossus.seconds === 150 && !S.power(t.actor) && W.tools.use(t.actor, 'stomp', eye, north) === null);
  start(); const no = W.tools.use(t.actor, 'fireball', eye, north, eye, t.mover.state); S.grant('usc/t', 'fireball'); const p1 = purse(), throwOne = () => { W.tools.use(t.actor, 'fireball', eye, north, eye, t.mover.state); go(t, 1.2, 0); }; throwOne(); ok('a fireball sets a building alight', no === null && W.fires.on(R)); go(t, 90, 0); const burnt = R.cells.missing; ok('its fire dies down by itself', !W.fires.on(R) && burnt > 40 && burnt < R.cells.total * 0.1 && purse() === p1, `${burnt} blocks`);
  start(); S.shield(R, 60); S.grant('usc/t', 'fireball'); throwOne(); ok('and does nothing to a shield', !W.fires.on(R) && !R.cells.missing); S.clear();
  const mendIt = () => { start(); W.destruction.blast({ x: 4, y: 4, z: -16 }, 12, 420, t.actor, 'x'); for (let i = 0; i < 100 && !W.destruction.settled(); i++) W.step(0.05, null); let n = 0; while (W.repairs.join(R, b.actor, b.mover.state) && n < 60) { W.step(0.05, null); n += 0.05; } return n; }; b.mover.place(60, 40); const alone = mendIt(), hired = S.buy(b.actor, 'crew'), helped = mendIt(); ok('a repair crew doubles your speed', hired && helped < alone * 0.65, `${alone.toFixed(1)} s, ${helped.toFixed(1)} s`);
}
{ // raiders
  w.npcs.populate(); w.npcs.setRaiders(true); const step = (secs, until = () => false) => { for (let t = 0; t < secs && !until(); t += 0.05) w.step(0.05, { x: 3, y: 0, z: 34 }); }; let foe; step(60, () => (foe = w.npcs.all.find((n) => !n.team && n.state === 'work' && n.post))); const s = foe.post; shop.shield(s, 60); step(3); ok('raiders leave a shielded building', foe.post !== s && !w.npcs.all.some((n) => n.post === s), s.name);
}
console.log(bad ? `\n${bad} failed` : '\nall passed'); process.exit(bad ? 1 : 0);
