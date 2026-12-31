// Plays the game's sounds: listens to the simulation's events and places each sound around the player.
// The files in public/sounds are made by scripts/game-sounds.py, but for the Wilhelm scream (CC0) and title.m4a, a march on both fight songs. The fight songs are recordings, kept apart in songs.js.
import { TOOLS, SCAFFOLD } from '../config.js';
import { cellCenter } from '../sim/voxels.js';
import { SONGS } from './songs.js';

const COUNT = { 'pick-brick': 5, 'pick-stone': 5, 'pick-glass': 4, 'pick-dirt': 3, swish: 3, launch: 2, motor: 1, boom: 3, blast: 2, call: 1, whistle: 1, crack: 3, rumble: 1, block: 5, settle: 3, fly: 3, snap: 5, done: 1, ignite: 2, flames: 1, hose: 1, steam: 3, 'step-grass': 5, 'step-path': 5, land: 2, punt: 3, scream: 1, clank: 3, scaffold: 3, topple: 2, finale: 2, 'ui-tap': 1, 'ui-back': 1, 'ui-tick': 1, 'ui-choose': 1, 'ui-deploy': 1, 'ui-nope': 1, 'film-usc': 1, 'film-ucla': 1 };
// gain; near: metres within which it is at full level; gap: least seconds between two of them
const MIX = { pick: { gain: 0.8, near: 5, gap: 0.05 }, swish: { gain: 0.16 }, launch: { gain: 0.7, near: 12 }, motor: { gain: 0.4, near: 10 }, boom: { gain: 0.95, near: 38 }, blast: { gain: 1.25, near: 90 }, call: { gain: 0.4 }, whistle: { gain: 0.8, near: 55 },
  crack: { gain: 1.1, near: 28, gap: 0.12 }, rumble: { gain: 1.7, near: 34 }, block: { gain: 0.8, near: 18, gap: 0.05 }, settle: { gain: 0.75, near: 26, gap: 0.15 },
  fly: { gain: 0.22, near: 40, gap: 0.16 }, snap: { gain: 0.5, near: 40, gap: 0.075 }, done: { gain: 0.6, near: 55, gap: 0.5 }, ignite: { gain: 0.9, near: 45 }, flames: { gain: 1.4, near: 26 }, hose: { gain: 0.32, near: 30 }, steam: { gain: 0.3, near: 30, gap: 0.3 },
  step: { gain: 0.2, near: 3 }, land: { gain: 0.4, near: 5 }, punt: { gain: 0.75, near: 12 }, scream: { gain: 0.8, near: 18 },
  clank: { gain: 0.6, near: 5, gap: 0.05 }, scaffold: { gain: 0.45, near: 14, gap: 0.12 }, topple: { gain: 0.9, near: 26, gap: 0.12 }, finale: { gain: 1.3, near: 75 } };
const UI = { tap: 0.4, back: 0.4, tick: 0.16, choose: 0.4, deploy: 0.6, nope: 0.35 };
// The campus behind it all: a breeze and birds, on a loop. PAD: seconds of the loop repeated at each end of its file, so the join is never at the edge
const AIR = 0.8, PAD = 1;
const TITLE = { gain: 0.7, start: 2, length: 48 }; // the march repeats after 48 s; two more seconds of it stand either side, so the join is never at the edge of the file
const VOICES = 26, RUMBLES = 4, FIRES = 3;

// What a cell is made of, from its colour (red wins: brick and tile; dark or blue: glass; the rest: stone, concrete, plaster)
export function material(grid, k) {
  const c = grid.color[k], r = ((c >> 11) & 31) / 31, g = ((c >> 5) & 63) / 63, b = (c & 31) / 31;
  return r > 1.35 * g && r > 1.6 * b && r > 0.09 ? 'brick' : r + g + b < 0.24 || b > r * 1.15 ? 'glass' : 'stone';
}

export function createSound({ events, tools, fires, surface }) {
  const buffers = new Map(), last = new Map(), world = new Set(), motors = new Map(), whistles = new Map(), falls = new Map(), burning = new Map(), hoses = new Map(), holes = new Map(), feet = new WeakMap(), finals = new Map(), screams = new Map(), ear = { x: 0, y: 0, z: 0, yaw: 0 };
  let ctx = null, master = null, fx = null, bus = null, level = 0.8, effects = true, on = false, film = null, march = null, wanted = false;

  // Files are fetched and decoded before anyone may hear them; the audio itself starts with the first click or key, as browsers ask
  const decoder = globalThis.OfflineAudioContext && new OfflineAudioContext(1, 1, 48000);
  async function load(name, url) { try { const r = await fetch(url); if (r.status === 200) buffers.set(name, await decoder.decodeAudioData(await r.arrayBuffer())); } catch (e) { console.warn(`No sound ${name}: ${e.message}`); } }
  if (decoder) {
    for (const [name, n] of Object.entries(COUNT)) for (let i = 1; i <= n; i++) { const f = n > 1 ? `${name}-${i}` : name; load(f, `${import.meta.env.BASE_URL}sounds/${f}.m4a`); }
    load('air-quad', `${import.meta.env.BASE_URL}sounds/air-quad.m4a`);
    for (const [team, url] of Object.entries(SONGS)) load(`song-${team}`, url);
    load('title', `${import.meta.env.BASE_URL}sounds/title.m4a`).then(strikeUp);
    for (const e of ['pointerdown', 'pointerup', 'keydown']) addEventListener(e, wake, true);
    document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
  }
  function wake() {
    if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); return; }
    ctx = new AudioContext(); const limit = new DynamicsCompressorNode(ctx, { threshold: -9, knee: 6, ratio: 12, attack: 0.002, release: 0.18 });
    master = new GainNode(ctx, { gain: loud() }); fx = new GainNode(ctx, { gain: effects ? 1 : 0 }); fx.connect(master); bus = new GainNode(ctx, { gain: 1 }); bus.connect(fx); // fx: all but the music
    master.connect(limit); limit.connect(ctx.destination); strikeUp();
  }
  const loud = () => level ** 1.6, ramp = (g, to) => { const t = ctx.currentTime, was = g.value; g.cancelScheduledValues(t); g.setValueAtTime(was, t); g.linearRampToValueAtTime(to, t + 0.05); };

  const pickOne = (name) => { const n = COUNT[name]; if (n === 1) return buffers.get(name); let i = 1 + Math.floor(Math.random() * n); if (i === last.get(name)) i = (i % n) + 1; last.set(name, i); return buffers.get(`${name}-${i}`); }; // never the same take twice running
  // Level, side, dullness and lateness of something at a point. Without a point it is simply where you are.
  function place(at, near) {
    if (!at) return { gain: 1, pan: 0, tone: 20000, late: 0 };
    const dx = at.x - ear.x, dy = at.y - ear.y, dz = at.z - ear.z, d = Math.hypot(dx, dy, dz), side = d > 0.5 ? (dx * Math.cos(ear.yaw) - dz * Math.sin(ear.yaw)) / d : 0;
    return { gain: d <= near ? 1 : (near / d) ** 1.25, pan: side * 0.75 * Math.min(1, d / 6), tone: Math.max(500, 20000 / (1 + (Math.max(0, d - near * 0.5) / 45) ** 1.3)), late: Math.min(0.9, d / 343) };
  }
  // Starts a sound; returns a handle that can move, change level and stop, or null when it would not be heard
  function start(name, { at = null, mix = MIX[name.split('-')[0]], gain = 1, rate = 1, loop = false, offset = 0, delay = 0, must = false } = {}) {
    if (at && !Number.isFinite(at.x + at.y + at.z)) return null; // a sound is never worth stopping the game for
    const buffer = on && ctx?.state === 'running' && pickOne(name); if (!buffer) return null;
    const key = name.split('-')[0], now = ctx.currentTime, p = place(at, mix.near); if (mix.gap && now - (last.get(`t/${key}`) ?? -9) < mix.gap) return null;
    if (!loop && (p.gain * gain * mix.gain < 0.004 || (world.size >= VOICES && !must))) return null; if (mix.gap) last.set(`t/${key}`, now);
    const src = new AudioBufferSourceNode(ctx, { buffer, loop, playbackRate: rate }), low = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: p.tone, Q: 0.3 }), amp = new GainNode(ctx, { gain: loop ? 0 : p.gain * gain * mix.gain }), pan = new StereoPannerNode(ctx, { pan: p.pan });
    src.connect(low).connect(amp).connect(pan).connect(bus); src.start(now + p.late + delay, offset);
    const h = {
      set(to, g = 1) { const q = place(to, mix.near), t = ctx.currentTime; amp.gain.setTargetAtTime(q.gain * g * mix.gain, t, 0.05); pan.pan.setTargetAtTime(q.pan, t, 0.05); low.frequency.setTargetAtTime(q.tone, t, 0.05); },
      stop(fade = 0.05) { const t = ctx.currentTime; amp.gain.cancelScheduledValues(t); amp.gain.setTargetAtTime(0, t, fade / 3); src.stop(t + fade * 1.6); world.delete(h); },
    };
    world.add(h); src.onended = () => { world.delete(h); pan.disconnect(); }; return h;
  }
  const vary = (n = 0.06) => 1 + (Math.random() * 2 - 1) * n;

  // ---- what happens in the game
  events.on('swing', ({ actor, tool }) => { if (actor.kind === 'player') start('swish', { rate: tool === 'kick' ? 0.75 : vary() }); });
  events.on('hit', ({ point, structure, scaffold }) => { if (scaffold) start('clank', { at: point, rate: vary() }); else if (!structure) start('pick-dirt', { at: point, rate: vary() }); });
  events.on('launch', ({ actor }) => start('launch', { rate: vary(0.04), must: actor.kind === 'player' }));
  events.on('strike', ({ actor }) => { if (actor.kind === 'player') start('call'); });
  events.on('explosion', ({ at, radius }) => start(radius >= TOOLS.missile.radius ? 'blast' : 'boom', { at, rate: vary(0.05), must: true }));
  events.on('cells', ({ structure: s, broken, rebuilt, hurt, cause }) => {
    if (cause === 'repair') return void mended(s, rebuilt); if (broken.length) holes.delete(s); if (!on) return; const list = broken.length ? broken : hurt; if (!list.length) return; const g = s.grid, mid = cellCenter(g, list[list.length >> 1]);
    if (cause === 'pickaxe') return void start(`pick-${material(g, list[0])}`, { at: cellCenter(g, list[0]), rate: vary() });
    if (cause !== 'collapse') { if (broken.length > 25) start('settle', { at: mid, delay: 0.45, rate: vary(0.12), gain: Math.min(1, broken.length / 250) }); return; }
    if (!broken.length) return; let f = falls.get(s);
    if (!f) { const size = Math.min(1, Math.log10(broken.length + s.cells.falling) / 4); falls.set(s, f = { at: mid, size, fresh: 0, rate: 0, idle: 0, rumble: null, final: finals.get(s) > ctx.currentTime }); finals.delete(s); if (size > 0.27 && !f.final) start('crack', { at: mid, rate: 1.2 - 0.45 * size, gain: 0.5 + 0.5 * size, must: size > 0.5 }); }
    f.fresh += broken.length; f.idle = 0; f.at = mid;
  });

  events.on('weakhit', ({ point }) => start('crack', { at: point, rate: vary(0.1), gain: 1.2, must: true }));
  // The last of a building has one long sound of its own, deeper and louder the more there was left, in place of the usual crack and settling
  events.on('demolished', ({ structure: s }) => {
    const size = Math.min(1, Math.log10(1 + s.cells.falling) / 4), b = s.place, h = start('finale', { at: { x: b.x, y: b.y, z: b.z }, rate: (1.25 - 0.4 * size) * vary(0.03), gain: 0.55 + 0.45 * size, must: true }); if (h) { finals.set(s, ctx.currentTime + 2); const f = falls.get(s); if (f) f.final = true; }
  });
  // The letters of a sign: the loose ones clatter down one by one, the rest click into place
  events.on('sign', ({ swapped, at }) => { for (let i = 0; i < 6; i++) start('block', { at, delay: swapped ? 0.75 + i * 0.09 : 0.1 + i * 0.09, rate: vary(0.2) + 0.5, gain: 0.8, mix: { ...MIX.block, gap: 0 } }); for (let i = 0; i < 3; i++) start('snap', { at, delay: (swapped ? 1.35 : 0.35) + i * 0.09, rate: 0.9 + i * 0.12, mix: { ...MIX.snap, gap: 0 } }); });
  // Scaffolding: every level clicks together, or comes apart a little lower, and the whole tower clatters down
  const mast = (c, y) => ({ x: c.x, y: c.base + y * SCAFFOLD.level, z: c.z });
  events.on('scaffold', ({ scaffold: c }) => start('scaffold', { at: mast(c, c.levels), rate: (c.state === 'packing' ? 0.82 : 1) * vary(0.05) }));
  events.on('toppled', ({ scaffold: c }) => start('topple', { at: mast(c, c.levels / 2), rate: Math.max(0.8, 1.15 - 0.05 * c.levels) * vary(0.04), gain: Math.min(1, 0.6 + 0.12 * c.levels), must: true }));

  // Whoever is kicked goes off with a Wilhelm scream, which flies along with them
  events.on('kick', ({ at }) => { start('punt', { at, rate: vary(), must: true }); const h = start('scream', { at, delay: 0.06, rate: screams.size ? vary(0.09) : 1, must: true }); if (h) screams.set(h, at); });
  // One body's feet, once a frame: a step each time a foot comes down in its walk, and a thud after a jump, a fall or a kick
  function walk(st, phase) {
    let f = feet.get(st); const n = Math.floor(phase / Math.PI - 0.5); if (!f) feet.set(st, f = { n, fall: 0 }); // a foot is furthest forward every half turn
    if (!st.grounded) f.fall = Math.min(0, st.vy);
    else if (f.fall) { const hard = -f.fall; f.fall = 0; f.n = n; if (hard > 3) start('land', { at: st, gain: Math.min(1.6, hard / 8), rate: vary(0.05) }); }
    else if (n !== f.n && st.moved) start(`step-${surface(st)}`, { at: st, rate: vary(0.08), gain: 0.8 + Math.random() * 0.4 });
    f.n = n;
  }

  // Repairs: blocks fly in and pop into place, higher and higher until the building is whole
  function mended(s, rebuilt) {
    if (!rebuilt.length) return; const left = s.cells.missing, most = Math.max(holes.get(s) ?? 0, left + rebuilt.length); holes.set(s, most);
    if (left && Math.random() < 0.3) return; // an uneven patter, not a drill
    start('snap', { at: cellCenter(s.grid, rebuilt[0]), rate: (0.82 + 0.6 * (1 - left / most)) * vary(0.03), gain: Math.min(1, 0.7 + rebuilt.length / 30) });
  }
  events.on('placing', ({ structure: s, cells }) => start('fly', { at: cellCenter(s.grid, cells[0]), rate: vary(0.12) }));
  events.on('restored', ({ structure: s }) => { holes.delete(s); start('done', { at: s.place, must: true }); });

  // Fires crackle as loudly as they are big; the crew's water rushes and hisses until they are out
  events.on('fire', ({ structure: s }) => start('ignite', { at: flame(s) ?? s.place, rate: vary(0.05), must: true }));
  events.on('spray', ({ structure: s, point }) => { const h = hoses.get(s); if (h) { h.at = point; h.idle = 0; } else hoses.set(s, { at: point, idle: 0, sound: null }); });
  events.on('doused', ({ structure: s }) => { const at = hoses.get(s)?.at ?? s.place; for (const [delay, rate] of [[0, 0.8], [0.32, 0.65]]) start('steam', { at, rate, gain: 1.8, delay, must: true, mix: { ...MIX.steam, gap: 0 } }); });
  function flame(s) { // the nearest flames of a burning building
    let best = null, d = Infinity; for (const b of fires.all.get(s)?.burning.values() ?? []) if (b.spots.length) { const c = cellCenter(s.grid, b.spots[0]), e = Math.hypot(c.x - ear.x, c.y - ear.y, c.z - ear.z); if (e < d) { d = e; best = { ...c, d }; } } return best;
  }
  function blaze(dt) {
    for (const [s, f] of burning) if (!fires.on(s)) { f.sound?.stop(0.9); burning.delete(s); }
    for (const [s, f] of fires.all) { let b = burning.get(s); if (!b) burning.set(s, b = { at: null, look: 0, sound: null, size: 0 }); b.size = Math.min(1, 0.45 + f.burning.size / 40); if ((b.look -= dt) <= 0) { b.look = 0.3; b.at = flame(s) ?? b.at; } }
    const near = [...burning.values()].filter((b) => b.at).sort((a, b) => a.at.d - b.at.d); // only the nearest few are heard
    near.forEach((b, i) => { if (i >= FIRES) { b.sound?.stop(0.6); b.sound = null; return; } b.sound ??= start('flames', { at: b.at, loop: true, rate: vary(0.08), offset: Math.random() * 3 }); b.sound?.set(b.at, b.size); });
    for (const [s, h] of hoses) { if ((h.idle += dt) > 0.25) { h.sound?.stop(0.3); hoses.delete(s); continue; } h.sound ??= start('hose', { at: h.at, loop: true, rate: vary(0.05), offset: Math.random() * 2 }); h.sound?.set(h.at); if (Math.random() < dt * 1.6) start('steam', { at: h.at, rate: vary(0.2), gain: 0.7 }); }
  }

  // The campus itself, for as long as the game is played
  let air = null;
  function breathe() {
    const buffer = !air && buffers.get('air-quad'); if (!buffer) return;
    const amp = new GainNode(ctx, { gain: 0 }), src = new AudioBufferSourceNode(ctx, { buffer, loop: true, loopStart: PAD, loopEnd: buffer.duration - PAD });
    src.connect(amp).connect(fx); src.start(0, PAD + Math.random() * (buffer.duration - 2 * PAD)); src.onended = () => amp.disconnect(); amp.gain.setTargetAtTime(AIR, ctx.currentTime, 0.9); air = { src, amp };
  }
  function hush() { if (!air) return; const t = ctx.currentTime; air.amp.gain.cancelScheduledValues(t); air.amp.gain.setTargetAtTime(0, t, 0.15); air.src.stop(t + 1); air = null; }

  // Menus: heard whether or not the game is running
  function ui(name) { const buffer = ctx && buffers.get(`ui-${name}`); if (!buffer || (name === 'tick' && ctx.currentTime - (last.get('ui') ?? -9) < 0.04)) return; last.set('ui', ctx.currentTime); const src = new AudioBufferSourceNode(ctx, { buffer }), amp = new GainNode(ctx, { gain: UI[name] }); src.connect(amp).connect(fx); src.start(); src.onended = () => amp.disconnect(); }

  function update(dt, at, yaw) {
    ear.x = at.x; ear.y = at.y + 1.6; ear.z = at.z; ear.yaw = yaw; if (!on || ctx?.state !== 'running') return;
    follow(motors, tools.rockets, (r) => start('motor', { at: r, loop: true }), (h, r) => h.set(r));
    follow(whistles, tools.strikes, (s) => { const len = buffers.get('whistle')?.duration, left = s.due - tools.now; return len && left > 0.1 ? start('whistle', { at: s.at, rate: len / TOOLS.missile.delay, offset: Math.max(0, len * (1 - left / TOOLS.missile.delay)), must: true }) : null; });
    breathe(); blaze(dt); for (const [h, to] of screams) if (world.has(h)) h.set(to); else screams.delete(h);
    for (const [s, f] of falls) { // a fall rumbles as loudly as blocks come down, knocks while it lasts, and ends with the last bits settling
      f.rate += (f.fresh / Math.max(dt, 0.001) - f.rate) * Math.min(1, dt * 9); f.fresh = 0; f.idle += dt; const g = Math.min(1, Math.log10(1 + f.rate) / 3.6);
      if (f.size > 0.3 && !f.rumble && [...falls.values()].filter((o) => o.rumble).length < RUMBLES) f.rumble = start('rumble', { at: f.at, loop: true, rate: 1.25 - 0.55 * f.size, offset: Math.random() * 2, must: true });
      f.rumble?.set(f.at, g ** 1.3 * (0.35 + 0.65 * f.size) * (f.final ? 0.55 : 1));
      if (Math.random() < dt * (3 + 14 * g)) start('block', { at: f.at, rate: (1.35 - 0.6 * f.size) * vary(0.18), gain: 0.4 + 0.6 * g });
      if (f.idle > 0.2) { f.rumble?.stop(0.4 + 0.9 * f.size); if (f.size > 0.35 && !f.final) start('settle', { at: f.at, rate: (1.25 - 0.45 * f.size) * vary(0.08), gain: 0.3 + 0.7 * f.size }); falls.delete(s); }
    }
  }
  function follow(map, list, make, move) { // one sound for as long as its thing exists
    for (const it of list) { let h = map.get(it); if (!h && (h = make(it))) map.set(it, h); if (h) move?.(h, it); }
    for (const [it, h] of map) if (!list.includes(it)) { h.stop(0.04); map.delete(it); }
  }
  function quiet() { for (const h of [...world]) h.stop(0.12); motors.clear(); whistles.clear(); falls.clear(); burning.clear(); hoses.clear(); finals.clear(); hush(); }

  // ---- the film of the side you picked: its effects, and the fight song when there is one
  function filmEnd(fade = 0.6) { if (!film) return; const f = film, t = ctx.currentTime; film = null; for (const { s, amp } of f) { amp.gain.setTargetAtTime(0, t, fade / 3); s.stop(t + fade * 1.6); } }

  // ---- the title music: it begins as soon as it is wanted, loaded and allowed, and goes round until it is not wanted
  function strikeUp() {
    if (!wanted || march || !ctx || !buffers.has('title')) return; const amp = new GainNode(ctx, { gain: TITLE.gain }), src = new AudioBufferSourceNode(ctx, { buffer: buffers.get('title'), loop: true, loopStart: TITLE.start, loopEnd: TITLE.start + TITLE.length });
    src.connect(amp).connect(master); src.start(0, TITLE.start); src.onended = () => amp.disconnect(); march = { amp, src };
  }
  function title(yes, fade = 0.7) {
    wanted = yes; if (yes) return strikeUp(); if (!march) return; const { amp, src } = march, t = ctx.currentTime; march = null;
    amp.gain.setTargetAtTime(0, t, fade / 3); src.stop(t + fade * 1.6);
  }
  if (decoder && navigator.userActivation?.hasBeenActive) wake(); // clicked while the campus was still loading
  return {
    update, walk, ui, filmEnd, title,
    level(v) { // a ramp with an end time: a browser may not run an open-ended fade while all is silent, and the next sound would slip through a mute
      level = v; if (ctx) ramp(master.gain, loud());
    },
    effects(yes) { effects = yes; if (ctx) ramp(fx.gain, yes ? 1 : 0); }, // everything but the music
    playing(yes) { if (on && !yes) quiet(); on = yes; if (yes) filmEnd(0.8); }, // the game stands still, or carries on behind the map: either way its sounds stop
    film(team, from = 0) {
      filmEnd(0.05); if (!ctx) return; film = [];
      for (const n of [`film-${team}`, `song-${team}`]) if (buffers.has(n)) { const s = new AudioBufferSourceNode(ctx, { buffer: buffers.get(n) }), amp = new GainNode(ctx, { gain: 1 }); s.connect(amp).connect(n.startsWith('song') ? master : fx); s.start(0, from); film.push({ s, amp }); }
    },
    get state() { return { context: ctx?.state ?? 'none', loaded: buffers.size, voices: world.size, motors: motors.size, whistles: whistles.size, falls: falls.size, fires: [...burning.values()].filter((b) => b.sound).length, hoses: hoses.size, film: !!film, title: !!march, air: !!air, level, effects }; }, get context() { return ctx; }, get out() { return master; },
  };
}
