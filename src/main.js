// Loads the campus, wires the simulation to the drawing, and runs the frame loop.
import * as THREE from 'three';
import { PLAYER, JETPACK, LOADOUT, TOOLS, SHOP, CAMPS } from './config.js';
import { decodeTerrain } from './sim/terrain.js';
import { createEvents } from './sim/events.js';
import { createRegistry } from './sim/structures.js';
import { createMover } from './sim/mover.js';
import { createBounds } from './sim/bounds.js';
import { createWorld } from './sim/world.js';
import { createSign } from './sim/sign.js';
import { browserId, savedName, saveName } from './net/me.js';
import { connect, serverUrl } from './net/link.js';
import { createReplica } from './net/replica.js';
import { RATE, FLYING, USING, GROUNDED, TOOL_IDS, cleanName } from './net/protocol.js';
import { createOthers } from './render/others.js';
import { buildCampus, buildStairs } from './build/campus.js';
import { createStage } from './render/stage.js';
import { createCellsTexture } from './render/cells-texture.js';
import { createMaterials } from './render/materials.js';
import { createFurniture } from './render/furniture.js';
import { createCampusMesh } from './render/campus-mesh.js';
import { createGround } from './render/ground.js';
import { decodeTrees, treeObstacles, createTrees } from './render/trees.js';
import { createExposed, createDebris, createGhosts } from './render/rubble.js';
import { createLabels } from './render/labels.js';
import { createFigure } from './render/figures.js';
import { createEffects } from './render/effects.js';
import { createCrewShow } from './render/crew.js';
import { createScaffoldShow } from './render/scaffolds.js';
import { createOutposts } from './render/outposts.js';
import { clock } from './ui/icons.js';
import { createWeakShow } from './render/weak.js';
import { createSignShow } from './render/sign.js';
import { createSiteCamera } from './render/site-camera.js';
import { createHud } from './ui/hud.js';
import { createScreens } from './ui/screens.js';
import { createMinimap } from './ui/minimap.js';
import { createSettings } from './ui/settings.js';
import { createPamphlet } from './ui/pamphlet.js';
import { createRhythm, LANES } from './sim/rhythm.js';
import { createBeat } from './ui/beat.js';
import { createShopPanel } from './ui/shop.js';
import { createForms } from './render/forms.js';
import { createMates } from './render/mates.js';
import { createShieldShow } from './render/shields.js';
import { createCredits } from './ui/credits.js';
import { createSituation } from './ui/situation.js';
import { titleLoop } from './ui/films.js';
import { createSound } from './audio/sound.js';
import { createClicks } from './ui/clicks.js';
import { createTouch, thumbs } from './ui/touch.js';
import { createSurface } from './audio/surface.js';

const online = !new URLSearchParams(location.search).has('offline'); // online unless the address says ?offline
const $ = (q) => document.querySelector(q), base = `${import.meta.env.BASE_URL}data/`;
const status = (t) => { $('#status').textContent = t; return new Promise((r) => setTimeout(r)); };
const get = async (name, as) => { const r = await fetch(base + name); if (!r.ok) throw new Error(`${name}: ${r.status}`); return r[as](); };

titleLoop(true);
async function start() {
  const loader = new THREE.TextureLoader();
  const [data, tgz, fgz, weights, aerial] = await Promise.all([get('campus.json', 'json'), get('terrain.bin', 'arrayBuffer'), get('trees.bin', 'arrayBuffer'), loader.loadAsync(`${base}ground.png`), loader.loadAsync(`${base}aerial.jpg`)]);
  await status('Shaping the hills…');
  const terrain = await decodeTerrain(tgz, data.terrain, data.extent), trees = await decodeTrees(fgz);
  await status(`Putting up ${data.structures.length} buildings…`);
  const events = createEvents(), registry = createRegistry(terrain), meshes = buildCampus(data, terrain, registry), stairs = buildStairs(data, terrain), inside = createBounds(data);
  // Online everybody is on the same campus. The server decides what happens; this page has a copy, see net/replica.js
  const query = new URLSearchParams(location.search);
  const sim = createWorld({ registry, terrain, inside, events, boundary: data.boundary, trees: treeObstacles(trees), replica: online }), { collision, destruction, fires, repairs, paths, scaffolds, weak, shop, tools, stats, npcs, camps } = sim;
  await status('Planting trees…'); await document.fonts.load('600 30px "Barlow Condensed"').catch(() => {}); // the building names are drawn once, so their font has to be there
  const stage = createStage($('#view')), { scene, camera, renderer } = stage;
  const texture = createCellsTexture(registry.list.length, events), materials = createMaterials(texture);
  scene.add(createCampusMesh(meshes, materials, [{ tris: { position: stairs.position, normal: stairs.normal, color: stairs.color }, face: stairs.face, kind: stairs.kind, structure: null }]));
  const ground = createGround(terrain, data, { weights, aerial }); scene.add(ground.group);
  const forest = createTrees(trees, terrain); scene.add(forest.group);
  const exposed = createExposed(scene, events), furniture = createFurniture(scene, events, materials.uniforms), debris = createDebris(scene, events, terrain), ghosts = createGhosts(scene), labels = createLabels(scene, registry.list, terrain), effects = createEffects(scene, events, tools), show = createCrewShow(scene, events, fires, terrain), towers = createScaffoldShow(scene, events, scaffolds, terrain), outposts = createOutposts(scene, events, camps, terrain), marks = createWeakShow(scene, events, weak), domes = createShieldShow(scene, events, shop), forms = createForms(scene, shop), site = createSiteCamera(camera, collision, terrain, events);
  const hud = createHud({ stats, tools, events }), rhythm = createRhythm(), beat = createBeat(), sign = createSign({ registry, terrain, events }), plaque = createSignShow(scene, sign); // the letters are this page's own: online the others do not see them move

  // The player
  const wanted = []; // buildings somebody hit, whose cells are needed next
  if (online) await status('Joining the others…'); let link = online ? await connect({ url: serverUrl(), name: cleanName(query.get('name')) || savedName(), me: browserId(), team: 'usc' }).catch((e) => { e.joining = true; throw e; }) : null;
  const player = { actor: { id: 'player', name: 'You', team: 'usc', kind: 'player' }, mover: createMover(collision, terrain, inside, (s) => destruction.guarded.has(s)), yaw: 0, pitch: -0.03, tool: 'pickaxe', heading: Math.PI, using: false, tapped: false, flying: false, onFlung() {} }; // tapped: pressed since the last frame, even if let go again before it
  player.mover.place(3, 34); const bodies = { usc: createFigure('usc', { tool: 'pickaxe' }), ucla: createFigure('ucla', { tool: 'wrench' }) }; let figure = bodies.usc; scene.add(figure.root);
  if (!online) { shop.free = true; /* prices are for playing online, where the server says what they are */ npcs.populate(); npcs.build = (s) => { if (!wanted.includes(s)) wanted.push(s); }; }
  destruction.bodies.push(player.mover.state, ...npcs.all.map((n) => n.mover.state)); npcs.setRaiders(false); npcs.players.push(player);
  player.onFlung = () => { player.using = false; const flew = player.flying; if (flew) { setFlying(false); player.downed = true; } hud.say(job ? 'You got kicked off the repair' : flew ? 'You got kicked out of the air' : 'You got kicked'); if (job) player.mover.state.flung = 1.8; leaveJob(0.3); };
  const replica = online ? createReplica({ world: sim, welcome: link.welcome, me: () => player.actor, body: player.mover, send: (m) => link.send(m), build: (s) => wanted.push(s), onFling: () => player.onFlung() }) : null, crowd = online ? createOthers(scene, events, replica, forms) : null, mates = createMates(scene, sim, (s, phase) => sound.walk(s, phase));
  for (const [seed, n] of npcs.all.entries()) { n.figure = createFigure(n.actor.team, { npc: true, seed, tool: n.actor.team === 'ucla' ? 'wrench' : 'pickaxe' }); scene.add(n.figure.root); } // online the server moves them
  if (online) { events.on('arrived', ({ player: p }) => hud.say(`${p.actor.name} joined`)); events.on('left', ({ player: p, quiet }) => { if (!quiet && p.here) hud.say(`${p.actor.name} left`); }); }
  events.on('swing', ({ actor, tool }) => { if (actor !== player.actor) return; if (TOOLS[tool]?.blow) figure.act(tool); else figure.swing(); });
  for (const e of ['launch', 'strike']) events.on(e, ({ actor, tool }) => { if (actor !== player.actor) return; if (tool === 'fireball') figure.swing(); else figure.fire(); });

  const spots = (n) => `${n} weak point${n === 1 ? '' : 's'}`;
  events.on('exposed', ({ structure: s, points }) => { if (player.actor.team === 'usc' && registry.distanceTo(s, player.mover.state.x, player.mover.state.z) < 200) hud.say(`Hit ${points.length === 1 ? 'the weak point' : `all ${spots(points.length)}`} to bring down ${s.name}`, 4); });
  events.on('weakhit', ({ actor, left }) => { if (actor === player.actor && left) hud.say(`${spots(left)} left`); });
  events.on('demolished', ({ structure }) => hud.say(`${structure.name} is coming down`, 3));
  events.on('sign', ({ swapped, actor }) => { if (actor === player.actor) hud.say(swapped ? 'Ass Football Center' : 'Wasserman Football Center', 3); });
  events.on('fire', ({ structure }) => hud.say(`${structure.name} is on fire`));

  events.on('deflected', ({ structure, actor }) => { if (actor === player.actor) hud.say(`${structure.name} is shielded`); });
  events.on('bus', () => { if (player.actor.team === 'ucla') hud.say('A Trojan bus is at the edge of campus', 3); }); events.on('camp', ({ up, actor }) => { if (!up && (player.actor.team === 'ucla' || actor === player.actor)) hud.say(actor === player.actor ? `Camp wrecked. No Bruins from there for ${clock(CAMPS.down)}` : 'A Bruin camp has been wrecked', 3); });
  events.on('ended', ({ key, item }) => { if (item === 'reinforcements' && key === `${player.actor.team}/${player.actor.id}`) hud.say('Your reinforcements have left', 3); });
  events.on('bought', ({ actor, item, structure, left, off }) => { if (actor !== player.actor) return; sound.ui('choose'); store.show(false); hud.say(structure ? `${structure.name} is shielded for ${clock(left)}` : SHOP[item].kind !== 'power' ? SHOP[item].kind === 'squad' ? `${SHOP[item].name} on the way, for ${clock(left)}` : `${SHOP[item].name}: aim and fire` : off ? `${SHOP[item].name}: ${clock(left)} saved for later` : left > SHOP[item].seconds ? `${SHOP[item].name}: ${clock(left)} in all` : SHOP[item].name, 3); if (item === 'megamissile' && !SHOP[power]?.body) setTool('missile'); });

  function setTeam(team) {
    leaveJob(); store.show(false);
    player.actor = { id: online ? replica.id : `player-${team}`, name: 'You', team, kind: 'player' }; player.tool = LOADOUT[team][0];
    scene.remove(figure.root); figure = bodies[team]; figure.hold(player.tool); scene.add(figure.root); figure.root.rotation.y = player.heading; figure.jetpack(player.flying);
    if (!online) npcs.rally(); link?.send({ t: 'team', team }); hud.setTeam(team, player.tool); ghosts.show(null, []); hud.say(team === 'usc' ? 'You are a Trojan' : 'You are a Bruin');
  }
  // The shop. Online the server sells; here is only asked whether there is any point in asking it
  const store = createShopPanel({ shop, actor: () => player.actor, tool: () => player.tool });
  function buy(id) {
    const s = job ?? aim?.structure ?? near, at = player.mover.state, no = shop.why(player.actor, id, s, at); if (no) { hud.say(no); sound.ui('nope'); return; }
    if (online) link.send({ t: 'buy', item: id, s: s?.index ?? -1 }); else shop.buy(player.actor, id, s, at);
  }
  // A power, see SHOP: what is in your hands and what you are changes when it starts and when it is over
  let power = null; const keyOf = (id) => LOADOUT[player.actor.team].length + 1 + Math.max(0, store.bought().findIndex((o) => o.id === id));
  function empower(next) {
    const was = power, body = SHOP[next]?.body; power = next; $('#hud').classList.toggle('form', !!body); $('#hud').classList.toggle('colossus', next === 'colossus'); if (body && player.flying) setFlying(false); if (SHOP[next]?.how) hud.keys([...SHOP[next].how, [keyOf(next), 'put away']], 9); else if (!job) hud.keys(null);
    if (body) setTool(next === 'colossus' ? 'sword' : null); else if (next === 'fireball') setTool('fireball'); else if (was && player.actor.team === 'usc' && (!player.tool || TOOLS[player.tool].power)) setTool('pickaxe');
    if (was && !next) hud.say(shop.owned(player.actor, was) ? `${SHOP[was].name} put away. ${thumbs() ? 'Tap it' : `Press ${keyOf(was)}`} to use it again` : `${SHOP[was].name}: time is up`);
  }
  // Repairing: click any part of a building with the wrench, then play the rhythm. It stays on that building while the view is pulled back, until you stop or it is whole
  let job = null, rest = 0;
  function startJob(s) { job = s; rest = 2; player.using = false; site.start(s, player.mover.state); rhythm.start(); hud.keys([['Click', 'stop']], 3600); }
  function leaveJob(seconds) { if (job && rhythm.best >= 5) hud.say(`Best streak: ${rhythm.best}`); if (job) hud.keys(null); job = null; rhythm.stop(); site.stop(seconds); }
  function work(dt) {
    if (!job) return; if (!playing) { leaveJob(); return; } rhythm.update(dt); const more = repairs.join(job, player.actor, player.mover.state, Infinity, rhythm.pace);
    if (more) rest = 2; else { site.finish(); rhythm.rest(); } if (!more && (rest -= dt) <= 0) leaveJob(); // a moment to look at the finished building
  }
  function setFlying(on) { if (on && player.downed) { hud.say('Your jetpack is out until you land'); return; } player.flying = on; figure.jetpack(on); hud.flying(on); hud.keys(on ? [['Space', 'up'], ['Shift', 'down'], ['Space twice', 'drop']] : null); }
  function setTool(id) { player.tool = id; figure.hold(id); hud.setTool(id); if (!id) { player.using = false; if (job) leaveJob(); ghosts.show(null, []); } } // null: empty-handed
  function goTo(s) { // stand on open ground beside it, looking at it
    let best = null, d = Infinity; for (const f of s.footprint) for (let i = 0; i < f.length; i += 2) { const dx = f[i] - s.place.x, dz = f[i + 1] - s.place.z, l = Math.hypot(dx, dz) || 1, p = paths.free(f[i] + (dx / l) * 22, f[i + 1] + (dz / l) * 22, 20); if (!p || registry.distanceTo(s, p.x, p.z) < 6) continue; const score = Math.abs(registry.distanceTo(s, p.x, p.z) - 22) + Math.abs(terrain.heightAt(p.x, p.z) - s.place.y) + (registry.nearest(p.x, p.z, 4) ? 40 : 0); if (score < d) { d = score; best = p; } }
    if (!best) best = paths.free(s.place.x, s.place.z, 80); if (!best) return;
    player.mover.place(best.x, best.z); player.yaw = Math.atan2(best.x - s.place.x, best.z - s.place.z); player.pitch = 0.08; hud.say(s.name);
  }

  // Input
  const engines = []; // whoever drives a bulldozer, for its sound
  const keys = new Set(), canvas = $('#view'); let playing = false;
  const sound = createSound({ events, tools, fires, surface: createSurface(weights.image, data.extent, terrain), engines }), settings = createSettings(applySettings); createCredits(); createClicks(sound);
  function applySettings(v) { camera.fov = v.fov; camera.updateProjectionMatrix(); labels.toggle(v.names); hud.feed(v.feed); sound.level(v.sound ? v.volume / 10 : 0); sound.effects(v.effects); if (screens.now === 'pause') frame(0); }
  const lock = () => { if (thumbs()) return; try { const p = canvas.requestPointerLock(); p?.catch?.(() => { if (playing) hud.say('Click to look around'); }); } catch { /* dragging still turns the view */ } };
  const maps = { data, structures: registry.list, aerial: aerial.image, camps: camps.list, outposts, situation: createSituation({ destruction, fires, npcs, events, stats }) };
  const mini = createMinimap({ ...maps, people: () => [...npcs.all.filter((n) => n.active).map((n) => ({ x: n.mover.state.x, z: n.mover.state.z, team: n.actor.team })), ...[...(replica?.others.values() ?? [])].filter((p) => p.here).map((p) => ({ x: p.state.x, z: p.state.z, team: p.actor.team }))] });
  const screens = createScreens({
    ...maps, nearest: registry.nearest, stats, sound, guide: createPamphlet({ free: !online, camps: camps.list, buildings: registry.list.length, where: () => player.mover.state, close: () => screens.back() }), team: () => player.actor.team, openAt: (x, z) => (inside(x, z) ? paths.free(x, z, 20) : null),
    join(team) { if (player.actor.team !== team || player.actor.id === 'player') setTeam(team); },
    deploy({ building, x, z }) {
      if (building) goTo(building); else { player.mover.place(x, z); const s = registry.nearest(x, z, 80); if (s) player.yaw = Math.atan2(x - s.place.x, z - s.place.z); player.pitch = 0.05; }
      player.heading = player.yaw + Math.PI;
    },
    changed(name) { playing = name === 'play'; sound.playing(playing); hud.show(playing); if (!playing) { store.show(false); if (job) leaveJob(); } player.using = player.tapped = false; keys.clear(); touch.reset(); if (name !== 'welcome') touch.fill(); if (name === 'guide') frame(0); /* the place you deployed to, behind it */ if (playing) lock(); else document.exitPointerLock?.(); },
  });
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && playing) screens.open('pause'); });
  const turn = () => settings.value.mouse * 0.00046; // radians for each pixel
  addEventListener('mousemove', (e) => { if (!playing || !(document.pointerLockElement || e.buttons & 2) || site.out) return; player.yaw -= e.movementX * turn(); player.pitch = Math.max(-1.35, Math.min(1.35, player.pitch - e.movementY * turn())); });
  canvas.addEventListener('mousedown', (e) => { if (!playing || thumbs()) return; if (!document.pointerLockElement) lock(); if (e.button !== 0) return; if (job) { if (rhythm.clock > 0.8) leaveJob(); } /* not by the second half of a double click */ else if (player.tool) player.using = player.tapped = true; }); addEventListener('mouseup', () => { if (!thumbs()) player.using = false; });
  addEventListener('contextmenu', (e) => e.preventDefault()); addEventListener('blur', () => { keys.clear(); player.using = false; });
  addEventListener('keyup', (e) => keys.delete(e.code)); document.addEventListener('visibilitychange', () => { if (document.hidden && playing && thumbs()) screens.open('pause'); });
  addEventListener('keydown', (e) => {
    if (!playing || e.metaKey || e.ctrlKey) return; if (e.code === 'Space' || e.code === 'Tab') e.preventDefault(); /* Tab would move to the browser's own buttons, let go of the mouse and so pause */ if (!e.repeat) press(e.code);
  });
  // A key, or the button that stands for it under your thumb
  let spaceAt = -1e9;
  function press(code) {
    if (!playing) return; if (code === 'Escape') { screens.open('pause'); return; }
    const l = job ? LANES.indexOf(code.replace('Key', '')) : -1; if (l >= 0) { const how = rhythm.press(l); if (how) sound.beat(l, how); return; } // the keys that walk are for the rhythm now
    const body = SHOP[power]?.body, team = player.actor.team, n = /^Digit\d$/.test(code) ? +code[5] : 0;
    if (code === 'KeyM') { screens.open('deploy'); return; } if (code === 'KeyB') { store.show(!store.open); sound.ui('tap'); return; } if (n && store.open) { const id = store.item(n); if (id) buy(id); return; }
    keys.add(code);
    if (code === 'KeyF') { if (power === 'colossus') { blow('boot'); return; } if (body) return; if (!tools.wait(player.actor, 'kick')) link?.send({ t: 'kick', dir: [-Math.sin(player.yaw), 0, -Math.cos(player.yaw)] }); tools.kick(player.actor, player.mover.state, { x: -Math.sin(player.yaw), z: -Math.cos(player.yaw) }, npcs.all.filter((o) => o.active)); }
    else if (code === 'KeyE') { if (!site.out) sign.use(player.actor, player.mover.state); }
    else if (code === 'Space') { if (power === 'colossus') blow('stomp'); if (body || job) return; const now = performance.now(), twice = now - spaceAt < 320; spaceAt = twice ? -1e9 : now; if (twice) { setFlying(!player.flying); if (!player.flying) keys.delete('Space'); } }
    else if (n > LOADOUT[team].length) { const o = store.bought()[n - 1 - LOADOUT[team].length]; if (o) { stow(o); sound.ui('tap'); } }
    else if (n && !body) { const id = LOADOUT[team][n - 1]; setTool(id === player.tool ? null : id); }
  }
  // Puts away what you bought, or takes it out again
  function stow({ id, on }) {
    if (id === 'megamissile' && SHOP[power]?.body) return; if (!on && (id === 'megamissile' || (id === 'fireball' && power === 'fireball'))) { setTool(id === 'fireball' ? id : 'missile'); if (id === 'fireball' || !shop.purse(player.actor).stow) return; } // it was only not in your hands
    if (online) link.send({ t: 'stow', item: id }); else shop.stow(player.actor, id);
  }
  const touch = createTouch({ canvas, press, release: (code) => keys.delete(code), fire(down) { player.using = down && !!player.tool && !job; if (player.using) player.tapped = true; }, stop: () => leaveJob(), turn(dx, dy) { if (!playing || site.out) return; const k = turn() * 2.6; player.yaw -= dx * k; player.pitch = Math.max(-1.35, Math.min(1.35, player.pitch - dy * k)); } });
  let going = 0, rising = 0; // seconds you have kept flying on, and up or down: the jetpack gathers speed
  const gather = (from, to, t) => from + (to - from) * Math.max(0, Math.min(1, (t - JETPACK.wait) / JETPACK.build));

  // One frame
  const eye = new THREE.Vector3(), dir = new THREE.Vector3(), pivot = new THREE.Vector3(), v = new THREE.Vector3(); let named = null, storeSince = 1, aim = null, aimSince = 1, near = null, free = null, camDist = 4;
  function blow(tool) { // of the Colossus
    const s = player.mover.state, d = { x: -Math.sin(player.yaw), y: 0, z: -Math.cos(player.yaw) }, at = { x: s.x, y: s.y + 1, z: s.z }; player.heading = player.yaw + Math.PI; if (tools.use(player.actor, tool, at, d, at, s) !== null && online) link.send({ t: 'use', tool, eye: list(at), dir: list(d), from: list(at) });
  }
  function world(dt) { sim.step(dt, player.mover.state); sign.update(dt); }
  // Online: takes in what the server says, and tells it where you are and what you work on
  let tellIn = 0, told = -1, toldPace = 1, paceIn = 0, retry = 0, tries = 0, entered = false; /* nobody sees you before you are on campus */ const list = (p) => [p.x, p.y, p.z];
  function sync(dt) {
    replica.update(dt, link.inbox); const s = player.mover.state, on = playing && job ? job.index : -1; paceIn -= dt; if (on !== told || (on >= 0 && paceIn <= 0 && Math.abs(rhythm.pace - toldPace) > 0.03)) { paceIn = 0.2; link.send({ t: 'work', s: told = on, pace: toldPace = Math.round(rhythm.pace * 100) / 100 }); }
    if (playing) entered = true; if (entered && (tellIn -= dt) <= 0) { tellIn = Math.max(0, tellIn + 1 / RATE); link.send({ t: 'move', p: [...list(s), player.heading, player.pitch, (player.flying ? FLYING : 0) | ((player.using || job) && playing ? USING : 0) | (s.grounded ? GROUNDED : 0), Math.max(0, TOOL_IDS.indexOf(player.tool))] }); }
    if (!link.open && !retry) { retry = 1; hud.say('Connection lost. Joining again…', 3600); rejoin(link.welcome.token); }
  }
  async function rejoin(token) {
    const next = await connect({ url: serverUrl(), name: replica.name, me: browserId(), team: player.actor.team, token }).catch((e) => { if (e.final) hud.say(e.message, 3600); else retry = setTimeout(rejoin, Math.min(8000, 1000 * 2 ** Math.min(3, tries++)), token); return null; });
    if (!next) return; link = next; replica.enter(link.welcome); player.actor = { ...player.actor, id: replica.id }; told = -1; tellIn = retry = tries = 0; hud.say('You are back');
  }
  function frame(dt) {
    const now = shop.power(player.actor)?.item ?? null; if (now !== power) empower(now); const body = shop.body(player.actor);
    const s = player.mover.state; if (player.downed && s.grounded) player.downed = false; const shift = keys.has('ShiftLeft') || keys.has('ShiftRight'), stick = touch.stick, run = shift || stick.push > 0.9, f = stick.y + (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0), r = stick.x + (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0), sy = Math.sin(player.yaw), cy = Math.cos(player.yaw);
    const still = site.out, up = playing && !still && player.flying ? (keys.has('Space') ? 1 : 0) - (shift ? 1 : 0) : 0; going = playing && !still && player.flying && (f || r) ? going + dt : 0; rising = up ? rising + dt : 0; const intent = { x: -sy * f + cy * r, z: -cy * f - sy * r, speed: playing && !still && (f || r) ? (body ? (run ? body.run : body.speed) : player.flying ? gather(JETPACK.speed, JETPACK.fast, going) * (stick.push || 1) : run ? PLAYER.run : PLAYER.walk) : 0, jump: playing && !still && !body && keys.has('Space'), body,
      fly: player.flying, lift: up * gather(JETPACK.lift, JETPACK.fastLift, rising) };
    player.mover.step(dt, intent); if (up < 0 && s.vy === 0) setFlying(false); // down on the ground
    dir.set(-sy * Math.cos(player.pitch), Math.sin(player.pitch), -cy * Math.cos(player.pitch));
    const aiming = player.tool === 'rpg' || player.tool === 'missile' || player.tool === 'fireball'; // these are held up to the target, so the body keeps facing it
    if (player.using || aiming || !intent.speed) player.heading = player.using || aiming || player.flying ? player.yaw + Math.PI : player.heading; else player.heading = Math.atan2(intent.x, intent.z);
    work(dt); world(dt); if (!free) { const to = site.out ? camera.getWorldDirection(v) : null; sound.update(dt, s, to ? Math.atan2(-to.x, -to.z) : player.yaw); } // left and right are those of the picture

    const aside = body ? 0 : 0.75, away = body?.back ?? 4; pivot.set(s.x + cy * aside, s.y + (body?.eye ?? 1.62), s.z - sy * aside);
    const back = collision.raycast(pivot, v.copy(dir).negate(), away + 0.4), room = back ? Math.max(body ? away * 0.45 : 0.3, back.t - 0.35) : away; camDist = camDist > away + 0.5 ? Math.max(away, camDist - dt * 30) : Math.min(room, camDist + dt * 2 * away); // back out, or in again after a giant's view
    camera.position.copy(pivot).addScaledVector(dir, -camDist); camera.rotation.set(player.pitch, player.yaw, 0); eye.copy(pivot);
    const pressed = player.using || player.tapped; player.tapped = false;
    if (pressed && playing && power === 'colossus') blow('sword');
    else if (pressed && playing && !job && !s.flung && player.tool) { const muzzle = player.tool === 'rpg' ? figure.muzzle(v) : v.set(s.x + cy * 0.4 + dir.x * 0.8, s.y + 1.45 + dir.y * 0.8, s.z - sy * 0.4 + dir.z * 0.8); const ready = !tools.wait(player.actor, player.tool), did = tools.use(player.actor, player.tool, { x: eye.x, y: eye.y, z: eye.z }, { x: dir.x, y: dir.y, z: dir.z }, { x: muzzle.x, y: muzzle.y, z: muzzle.z }, s);
      if (online && ready && player.tool !== 'wrench' && (did !== null || player.tool === 'pickaxe')) link.send({ t: 'use', tool: player.tool, eye: list(eye), dir: list(dir), from: list(muzzle) });
      if (player.tool === 'wrench' && !site.out) { if (did) startJob(did); else { hud.say(did === false ? 'Nothing to repair here' : 'Get closer to a building'); player.using = false; } } }
    if ((aimSince += dt) > 0.08) {
      aimSince = 0; aim = collision.raycast(eye, dir, 260, player.actor.team === 'ucla'); near = registry.nearest(s.x, s.z, 14);
      if (player.tool === 'wrench') ghosts.show(aim?.structure, aim?.structure && !job && registry.distanceTo(aim.structure, s.x, s.z) < TOOLS.wrench.reach ? destruction.nextRepairs(aim.structure, aim.point, 5, 200) : []);
    }
    figure.load(tools.wait(player.actor, player.tool) === 0); figure.update(dt, s, player.heading, !!job, player.pitch); forms.dress(figure, player.actor, dt); const pulled = free ? 0 : site.update(dt); figure.root.visible = !free && (camDist > 0.9 || pulled > 0.1);
    for (const n of npcs.all) { const far = Math.hypot(n.mover.state.x - s.x, n.mover.state.z - s.z), show = !free && n.active && far < 260; n.figure.root.visible = show; n.figure.outline(far < 50); if (show) { n.figure.update(dt, n.mover.state, n.heading, n.busy); sound.walk(n.mover.state, n.figure.phase); } } if (!free && power !== 'bulldozer') sound.walk(s, figure.phase, power === 'colossus');
    crowd?.update(dt, s, !!free, sound.walk); const people = [{ actor: player.actor, state: s, heading: player.yaw + Math.PI, /* where you look, so your crew stays out of the picture */ busy: !!job }, ...[...(replica?.others.values() ?? [])].filter((p) => p.here).map((p) => ({ actor: p.actor, state: p.state, heading: p.heading, busy: p.using && p.tool === 'wrench' }))];
    mates.update(dt, people, s, !!free); forms.update(dt); engines.splice(0, Infinity, ...outposts.buses.map((b) => b.state), ...people.filter((p) => shop.power(p.actor)?.item === 'bulldozer').map((p) => p.state));
    if (free) { camera.position.set(...free.at); camera.lookAt(...free.to); }
    camera.updateMatrixWorld();
    if (exposed.flush()) stage.damaged(); texture.flush(); furniture.update(dt, camera.position); debris.update(dt); effects.update(dt); show.update(dt); marks.update(dt, camera, player.actor.team === 'usc'); domes.update(dt); beat.draw(rhythm, shop.boost(player.actor)); if ((storeSince += dt) > 0.1) { storeSince = 0; store.update(); hud.bought(store.bought()); } if (towers.update(dt)) stage.damaged(); if (plaque.update(dt)) stage.damaged(); if (outposts.update(dt)) stage.damaged();
    ground.update(camera.position); forest.update(camera.position); labels.update(dt, camera, renderer.domElement.width / renderer.getPixelRatio(), renderer.domElement.height / renderer.getPixelRatio(), named);
    const crew = job && repairs.crew(job), others = crew?.size > 1 ? ` with ${crew.size - 1} other${crew.size > 2 ? 's' : ''}` : '', seen = job ?? aim?.structure;
    const shown = hud.showTarget(aim?.structure ?? null, job && { structure: job, text: !repairs.needs(job) ? 'Fully restored' : `${fires.on(job) ? 'Putting out the fire' : 'Rebuilding'}${others}` }, !!seen && fires.on(seen), player.actor.team === 'usc' ? weak.left : null, shop.shields); hud.update(dt, player.actor); if (playing) mini.update(dt, s, player.yaw);
    if (free) stage.render(dt, { x: free.to[0], y: free.to[1], z: free.to[2] }, { x: 0, z: 0 }); else if (pulled > 0.5) stage.render(dt, site.mid, { x: 0, z: 0 }); else stage.render(dt, s, { x: -sy, z: -cy });
    hud.act(playing && !site.out && sign.near(s) ? (sign.swapped ? 'Put the letters back' : 'Rearrange the letters') : null);
    named = shown?.structure ?? null; return shown;
  }

  // Cells for the buildings around you are made ahead of time in the background, nearest first
  const worker = new Worker(new URL('./sim/grid-worker.js', import.meta.url), { type: 'module' }); let making = -1;
  worker.postMessage({ heights: terrain.heights, W: terrain.W, H: terrain.H, x0: terrain.x0, z0: terrain.z0 });
  worker.onmessage = ({ data: { index, grid } }) => { making = -1; const t = registry.list[index]; if (!t.grid) { t.grid = grid; t.cells.total = grid.total; } };
  const prepare = () => {
    if (making >= 0) return; const s = player.mover.state; let best = null, d = 300;
    while (wanted[0]?.grid) wanted.shift(); if (wanted.length) best = wanted.shift(); else for (const t of registry.list) if (!t.grid) { const e = Math.hypot(Math.max(t.box.x0 - s.x, 0, s.x - t.box.x1), Math.max(t.box.z0 - s.z, 0, s.z - t.box.z1)); if (e < d) { d = e; best = t; } }
    if (!best) best = npcs.unready(); // then what the bots are coming to
    if (best) { making = best.index; worker.postMessage({ index: best.index, structure: { place: best.place, landmark: best.landmark, parts: best.parts, tris: best.tris, interior: best.interior, kit: best.kit } }); }
  };
  // Fewer pixels if the computer cannot keep up; put back if that did not help (the browser itself was the limit)
  let scale = Math.min(devicePixelRatio, 1.5), sum = 0, count = 0, before = 0; const full = scale;
  function adapt(ms) {
    if (ms > 200 || document.hidden || before < 0) return; sum += ms; if (++count < 120) return; const mean = sum / count; sum = count = 0;
    if (before) { if (mean > before * 0.88) { scale = full; document.body.classList.remove('plain'); stage.setScale(scale); before = -1; return; } before = 0; }
    if (mean > 21 && scale > 0.8) { before = mean; scale = Math.max(0.8, scale - 0.35); stage.setScale(scale); document.body.classList.add('plain'); }
  }
  let last = performance.now(), n = 0; const times = [];
  function loop(now) {
    requestAnimationFrame(loop); // first, so an error in one frame does not stop the game for good
    const ms = now - last, dt = Math.min(0.05, ms / 1000); last = now; if (online) sync(dt);
    if (playing) { const t = performance.now(); frame(dt); times[n++ % 240] = [ms, performance.now() - t]; adapt(ms); }
    else if (screens.now === 'deploy') { world(dt); debris.update(dt); effects.update(dt); show.update(dt); towers.update(dt); outposts.update(dt); screens.update(dt); n++; } // the fight goes on behind the map; every other screen stops the game
    else if (online) { world(dt); outposts.update(dt); } // the others play on while you look at a menu
    if (n % 2 === 0) prepare();
  }
  ground.update(player.mover.state, Infinity); hud.setTeam('usc', 'pickaxe'); addEventListener('resize', () => { if (screens.now === 'pause' || screens.now === 'guide') frame(0); });
  applySettings(settings.value); frame(0.016); last = performance.now(); requestAnimationFrame(loop); // the first picture is slow, so it is made while the title still says it is loading
  const username = $('#username'), rename = () => { const name = cleanName(username.value); username.value = name; saveName(name); link?.send({ t: 'name', name }); }; username.value = (online && cleanName(query.get('name'))) || savedName(); username.placeholder = online ? link.welcome.name : 'For online games';
  username.onchange = rename; username.onkeydown = (e) => { if (e.key === 'Enter') { rename(); $('#start').focus(); } }; $('#who').hidden = false;
  const crowdSize = () => { const n = [...replica.others.values()].filter((p) => p.here).length; if (screens.now === 'welcome') $('#status').textContent = n ? `${n} other${n > 1 ? 's' : ''} playing now` : 'Nobody else is here yet'; }; 
  await status(''); if (online) { crowdSize(); setInterval(crowdSize, 1000); } sound.title(true); $('#start').hidden = false; $('#start').focus();
  if (import.meta.env.DEV) {
    window.campus = { camps, outposts, touch, press, sign, plaque, sim, shop, store, rhythm, buy, get job() { return job; }, get link() { return link; }, replica, crowd, sound, data, registry, destruction, fires, repairs, scaffolds, weak, marks, show, site, collision, tools, stats, npcs, player, labels, ground, forest, texture, exposed, furniture, debris, renderer, stage, terrain, keys, times, setTeam, setTool, setFlying, goTo, screens, frame, paths, look: (at, to) => { free = at ? { at, to } : null; }, get scale() { return scale; } };
    (await import('./dev.js')).addDevTools(window.campus);
  }
}
{ const b = $('#play-online'); $('#start').textContent = online ? 'Play online' : 'Play offline'; b.textContent = online ? 'Play offline' : 'Play online'; b.onclick = () => { location.href = online ? `${location.pathname}?offline` : location.pathname; }; b.hidden = false; } // loads the page again. Before the campus, so there is a way out if joining fails
start().catch((e) => { console.error(e); $('#status').textContent = e.joining ? e.message : `Could not load the campus: ${e.message}`; });
