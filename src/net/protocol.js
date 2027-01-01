// What the page and the game server say to each other. Both sides use this file. Messages are JSON, with long lists of cells packed small.
//
// From the page:   hello { v, name, team, token, me }   move { p: [x, y, z, heading, pitch, flags, tool] }   team { team }   name { name }
//                  use { tool, eye, dir, from }    kick { dir }    work { s, pace } the building you repair, -1 for none, and how fast your rhythm makes you
//                  buy { item, s } from the shop, s the building it is for or -1
//                  stow { item } puts something bought away, or takes it out again
//                  resync { s, shape } a building that came out differently here
// From the server: welcome { v, id, token, name, players, bots, scaffolds, shields, powers, squads, camps, world, flames, weak, ledger, free? }   error { text }   join { player }   leave { id }   team { id, team }   name { id, name }
//                  tick { e: [[type, data]], p: [[id, ...move]] who moved, b: bots that did, see packBot }  fling { dx, dz, push, lift }   raise { y }   purse { points, charges, stow } what you have to spend
import { TOOLS } from '../config.js';
import { rude } from './names.js';

export const VERSION = 6; // raise it when either side would misread the other
export const PATH = '/live', PORT = 8787;
export const RATE = 20; // times a second the server steps and speaks, and a page says where it is
export const MAX_PLAYERS = 40;
export const NAME_LENGTH = 16;
export function cleanName(name) { const n = typeof name === 'string' ? name.replace(/[^\p{L}\p{N} ._'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, NAME_LENGTH).trim() : ''; return rude(n) ? '' : n; } // '' gets a numbered name
export const FLYING = 1, USING = 2, GROUNDED = 4;
export const TOOL_IDS = [null, ...Object.keys(TOOLS)];

// Events the server passes on, and which of their fields. 'cells' has its own form, see packCells
export const EVENTS = {
  swing: ['actor', 'tool'], hit: ['point', 'structure', 'actor', 'scaffold'], launch: ['actor', 'tool', 'rocket'], strike: ['actor', 'at', 'radius'], explosion: ['at', 'radius', 'actor'], blasted: ['at', 'radius', 'actor', 'cause'], kick: ['actor', 'target', 'at'],
  damage: ['structure', 'actor', 'cells'], repair: ['structure', 'actor', 'cells'], level: ['structure', 'level', 'actor'], restored: ['structure', 'actor'], placing: ['structure', 'cells', 'time'], fix: ['point', 'actor'],
  bought: ['actor', 'item', 'structure', 'left', 'off'], camp: ['camp', 'up', 'actor'], bus: ['x', 'z', 'angle', 'riders'], stowed: ['actor', 'item', 'off', 'left'], fire: ['structure', 'actor'], doused: ['structure', 'actor'], burnt: ['structure'], spray: ['structure', 'point', 'from'], deflected: ['structure', 'at', 'actor'],
  exposed: ['structure', 'points'], weakhit: ['structure', 'point', 'actor', 'left'], demolished: ['structure', 'actor', 'falling'],
};
export const OWN = new Set(['swing', 'hit', 'launch', 'strike']); // your page has shown these already, so they only go to the others

// Whole numbers as the steps between them, a byte or two each, in base64. Keeps their order
export function packList(list) {
  const out = []; let last = 0;
  for (const k of list) { let d = k - last; last = k; d = d < 0 ? -d * 2 - 1 : d * 2; while (d > 127) { out.push((d % 128) | 128); d = Math.floor(d / 128); } out.push(d); }
  let s = ''; for (let i = 0; i < out.length; i += 8192) s += String.fromCharCode(...out.slice(i, i + 8192)); return btoa(s);
}
export function unpackList(text) {
  const s = atob(text), list = []; let last = 0, d = 0, m = 1;
  for (let i = 0; i < s.length; i++) { const b = s.charCodeAt(i); d += (b & 127) * m; if (b & 128) { m *= 128; continue; } last += d % 2 ? -(d + 1) / 2 : d / 2; list.push(last); d = 0; m = 1; }
  return list;
}

const cm = (n) => Math.round(n * 100) / 100, spot = (p) => [cm(p.x), cm(p.y), cm(p.z)], place = ([x, y, z]) => ({ x, y, z });
const WRITE = {
  structure: (s) => (s ? s.index : -1), camp: (c) => c.id, actor: (a) => a?.id ?? null, at: spot, point: spot, points: (l) => l.map(spot), cells: (c) => (Array.isArray(c) ? packList(c) : c), scaffold: (c) => (c ? 1 : 0),
  rocket: (r) => [...spot(r), ...[r.dx, r.dy, r.dz].map((n) => Math.round(n * 1e4) / 1e4), r.left],
};
WRITE.target = WRITE.actor; WRITE.from = spot;
export const packEvent = (type, data) => EVENTS[type].map((f) => (WRITE[f] ? WRITE[f](data[f]) : data[f]));
export function unpackEvent(type, list, { structures, actorOf, camps = [] }) {
  const READ = { structure: (i) => structures[i] ?? null, camp: (i) => camps[i], actor: actorOf, target: actorOf, at: place, point: place, from: place, points: (l) => l.map(place), cells: (c) => (typeof c === 'string' ? unpackList(c) : c), scaffold: Boolean, rocket: ([x, y, z, dx, dy, dz, left]) => ({ x, y, z, dx, dy, dz, left }) };
  return Object.fromEntries(EVENTS[type].map((f, i) => [f, READ[f] ? READ[f](list[i]) : list[i]]));
}
// A bot in seven whole numbers: which one, where to 5 cm, which way in 256ths of a turn, what it is doing, and the building it is after. A tick has them one after the other
const ACTS = ['scan', 'walk', 'work', 'climb', 'flung'], TURN = 256 / (Math.PI * 2);
export const packBot = (n, i) => { const s = n.mover.state; return [i, Math.round(s.x * 20), Math.round(s.y * 20), Math.round(s.z * 20), Math.round(n.heading * TURN) & 255, (n.active ? 1 : 0) | (n.busy ? 2 : 0) | (s.grounded ? 4 : 0) | (Math.max(0, ACTS.indexOf(n.state)) << 3), n.target?.index ?? -1]; };
export function unpackBots(l) { const out = []; for (let i = 0; i + 6 < l.length; i += 7) out.push({ index: l[i], x: l[i + 1] / 20, y: l[i + 2] / 20, z: l[i + 3] / 20, heading: l[i + 4] / TURN, active: !!(l[i + 5] & 1), busy: !!(l[i + 5] & 2), grounded: !!(l[i + 5] & 4), state: ACTS[l[i + 5] >> 3], target: l[i + 6] }); return out; }
// The builder teams' scaffolding, each time it is a level higher or lower
export const packScaffold = (c) => [c.id, ...[c.x, c.z, c.angle, c.nx, c.nz, c.base].map((n) => Math.round(n * 1000) / 1000), c.levels, c.state === 'packing' ? 1 : 0];
export const unpackScaffold = ([id, x, z, angle, nx, nz, base, levels, packing]) => ({ id, x, z, angle, nx, nz, base, levels, part: 0, state: packing ? 'packing' : 'up', riders: new Set() });
// Besides those: 'scaffold' see above, 'toppled' [scaffold, actor, how many were on it], 'cells', 'weak' [structure, points], 'flames' [structure, burning segments], 'check' [structure, stateOf, shapeOf] and 'whole' [structure, broken, hurt, their hp, shape or null]
// Changed cells: [structure, broken, rebuilt, hurt, their hp, cause, still to fall]
export const packCells = (s, { broken = [], rebuilt = [], hurt = [], cause = '' }) => [s.index, packList(broken), packList(rebuilt), packList(hurt), packList(hurt.map((k) => s.grid.hp[k])), cause, s.cells.falling];
export const unpackCells = ([i, broken, rebuilt, hurt, hp, cause, falling]) => ({ index: i, falling, broken: unpackList(broken), rebuilt: unpackList(rebuilt), hurt: unpackList(hurt), hp: unpackList(hp), cause });
// All that is broken or hurt in a structure, and with shape every cell it has
export function packWhole(s, shape = false) {
  const broken = [], hurt = [], cells = [], { hp, n } = s.grid; for (let k = 0; k < n; k++) { const v = hp[k]; if (!v) continue; if (shape) cells.push(k); if (v === 1) broken.push(k); else if (v < 255) hurt.push(k); }
  return [s.index, packList(broken), packList(hurt), packList(hurt.map((k) => hp[k])), shape ? packList(cells) : null];
}
export const unpackWhole = ([i, broken, hurt, hp, shape]) => ({ index: i, broken: unpackList(broken), hurt: unpackList(hurt), hp: unpackList(hp), shape: shape && unpackList(shape) });
