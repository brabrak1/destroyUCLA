// Shared numbers. 1 unit = 1 metre; x east, z south, y up. (0, 0, 0) is Royce Quad.
export const PLAYER = { radius: 0.32, height: 1.75, walk: 4.2, run: 9, gravity: 22, jump: 7.2, step: 0.6, maxClimb: 1.3 };

export const JETPACK = { speed: 14, fast: 45, lift: 10, fastLift: 28, ceiling: 260 }; // provisional, for looking at buildings. ceiling: metres above the ground

export const CELL = { landmark: 1, normal: 1, large: 1.5, largeAt: 700_000 }; // cell size in metres; big buildings use the larger one
export const SEGMENT = 4; // a segment is 4 x 4 x 4 cells: it gives way as a whole once under FAIL_BELOW of it is left
export const FAIL_BELOW = 0.25;
export const CELL_HP = 100;
// The ground floor holds a building up, so losing it costs more life than losing the same blocks higher up. height: metres above the ground that count as ground floor,
// share: how much of its life a building loses with the whole ground floor, on top of the blocks themselves
export const FOUNDATION = { height: 4, share: 0.75 };

// One row per tool: everything the toolbar, cooldowns and damage code need.
export const TOOLS = {
  pickaxe: { name: 'Pickaxe', team: 'usc', reach: 4.5, swing: 0.35, cooldown: 0, radius: 0.9, damage: 110 },
  rpg: { name: 'RPG', team: 'usc', reach: 400, cooldown: 6, radius: 4, damage: 260, speed: 60 },
  missile: { name: 'Missile strike', team: 'usc', reach: 400, cooldown: 45, radius: 12, damage: 420, delay: 3 },
  wrench: { name: 'Wrench', team: 'ucla', reach: 35, cooldown: 0 },
};
export const LOADOUT = { usc: ['pickaxe', 'rpg', 'missile'], ucla: ['wrench'] };
export const KICK = { reach: 2.6, cooldown: 1.5, push: 13, lift: 7 };
// Rebuilding a whole building takes one player `least` seconds plus `perRoot` for the square root of its missing blocks, `most` at the longest.
// Strength 1 = one player. hose: a bot at a fire, on the flames near it. top: the most a crew reaches. Bots do not speed up the rebuilding, see BUILDERS
export const REPAIR = { least: 3.5, perRoot: 0.27, most: 42, flight: 0.7, hose: 0.4, top: 5 };
// The rhythm Bruins play while they repair, see sim/rhythm.js. fall: seconds a note is on its way, lead: before the first one, window and exact: seconds a hit may be off to count, and to be perfect.
// start: the groove you begin with, 0 to 1; perfect and good: how much of what is still lacking each adds, missed: what one takes away, and stray: a key hit with no note near enough. more: how often a note comes between the beats, with none and with all of the groove.
// slow and fast: times the ordinary speed with none and with all of it
export const RHYTHM = { bpm: 96, fall: 1.9, lead: 1.6, window: 0.2, exact: 0.08, start: 0.5, perfect: 0.1, good: 0.06, missed: -0.08, stray: -0.02, more: [0.04, 0.3], slow: 0.5, fast: 1.7 };
// What the shop sells, in the order of the keys that buy it, see sim/shop.js. price: in blocks. soon: shown, but not made yet
export const SHOP = {
  megamissile: { name: 'Mega missile', team: 'usc', price: 10000, kind: 'charge', radius: 20, damage: 600, about: 'Your next missile strike is far bigger and ready at once, but earns no blocks' },
  fireball: { name: 'Fireballs', team: 'usc', price: 6000, soon: true, about: 'Set buildings alight from afar' },
  bulldozer: { name: 'Bulldozer', team: 'usc', price: 10000, soon: true, about: 'Drive through walls for a while' },
  shield: { name: 'Building shield', team: 'ucla', price: 6000, kind: 'shield', seconds: 180, about: 'Nothing can damage the building you look at for 3 minutes' },
  crew: { name: 'Repair crew', team: 'ucla', price: 8000, soon: true, about: 'Three Bruins follow you and speed up your repairs' },
};
export const SHIELD_REACH = 60; // metres from the building you may shield
// chance: that a missile starts a fire. engulf: about how many seconds until all of a building burns. burn: seconds a segment lasts.
// near: metres from which a builder bot can put flames out, far: at most, where there is no getting closer.
// One player puts out `hose` segments a second, and a big fire's worth in about `beat` seconds more. wet: seconds a doused segment cannot catch fire again
export const FIRE = { chance: 0.15, start: 5, engulf: 150, spread: 1, burn: 16, hose: 1, beat: 2.5, wet: 25, near: 9, far: 15 };
// count: shared evenly by the four quarters of campus, as are the raiders. team: how many keep together, secondsPerCell: for each builder to place one block, armReach: metres above its feet it can build. run: their speed to a fire. help: how far they come to a fire or a building a player repairs
export const BUILDERS = { count: 48, team: 4, secondsPerCell: 0.6, speed: 4.5, run: 8, search: 420, help: 160, armReach: 3.6 };
// level: height of one, build: seconds one builder needs for it, pack: seconds to take one down, hits: with a pickaxe to bring it down (one explosion will do), reach: metres sideways before they move it along
export const SCAFFOLD = { length: 4.6, depth: 1.5, level: 2.2, build: 10, pack: 0.35, hits: 3, reach: 9 };
export const RAIDERS = { count: 24, range: 350, apart: 90, swings: 10, off: 12, secondsPerSwing: 1.8, radius: 1.5, damage: 160, speed: 4.2, strikeEvery: 80, chase: 60, kickEvery: 25 }; // chase: how far off one of them sees you repairing and comes to kick you, kickEvery: seconds of peace after that; strikeEvery: seconds between the missiles they call in while you play UCLA, 0 for none.
// range: how far one goes for its next building, apart: metres they like to keep between their buildings, swings: at one spot before it moves along the wall, radius, damage: of each swing, more than a player's pickaxe as they swing slower; off: how close to the building a repair team is when it drives them off
// at: share of its life gone when a building's weak points show, gone: they are forgotten when it is repaired to less than this. sizes: blocks from which it has 2, 3, 4, 5 and 6 of them.
// apart: least metres between two, slack: metres a blow may land beside one, time: seconds the final collapse takes
export const WEAK = { at: 0.5, gone: 0.4, sizes: [1500, 6000, 14000, 25000, 40000], apart: 6, slack: 0.7, time: 3.2 };
export const TEAMS = { usc: { name: 'USC', color: '#990000', accent: '#FFC72C' }, ucla: { name: 'UCLA', color: '#2774AE', accent: '#FFD100' } };
