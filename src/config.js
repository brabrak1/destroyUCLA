// Shared numbers. 1 unit = 1 metre; x east, z south, y up. (0, 0, 0) is Royce Quad.
export const PLAYER = { radius: 0.32, height: 1.75, walk: 4.2, run: 9, gravity: 22, jump: 7.2, step: 0.6, maxClimb: 1.3 };

export const JETPACK = { speed: 14, fast: 45, lift: 10, fastLift: 28, ceiling: 260 }; // provisional, for looking at buildings. ceiling: metres above the ground

export const CELL = { landmark: 1, normal: 1, large: 1.5, largeAt: 700_000 }; // cell size in metres; big buildings use the larger one
export const SEGMENT = 4; // a segment is 4 x 4 x 4 cells: it gives way as a whole once under FAIL_BELOW of it is left
export const FAIL_BELOW = 0.25;
export const CELL_HP = 100;

// One row per tool: everything the toolbar, cooldowns and damage code need.
export const TOOLS = {
  pickaxe: { name: 'Pickaxe', team: 'usc', reach: 4.5, swing: 0.35, cooldown: 0, radius: 0.9, damage: 110 },
  rpg: { name: 'RPG', team: 'usc', reach: 400, cooldown: 6, radius: 4, damage: 260, speed: 60 },
  missile: { name: 'Missile strike', team: 'usc', reach: 400, cooldown: 45, radius: 12, damage: 420, delay: 3 },
  wrench: { name: 'Wrench', team: 'ucla', reach: 60, cooldown: 0 },
};
export const LOADOUT = { usc: ['pickaxe', 'rpg', 'missile'], ucla: ['wrench'] };
export const KICK = { reach: 2.6, cooldown: 1.5, push: 13, lift: 7 };
// Rebuilding a whole building takes one player `least` seconds plus `perRoot` for the square root of its missing blocks, `most` at the longest.
// Strength 1 = one player. helper: what each bot adds beside a player. alone, hose: a bot without players, rebuilding and at a fire. top: the most a crew reaches
export const REPAIR = { least: 3.5, perRoot: 0.27, most: 42, flight: 0.7, helper: 0.5, alone: 0.09, hose: 0.15, top: 5 };
// chance: that a missile starts a fire. engulf: about how many seconds until all of a building burns. burn: seconds a segment lasts.
// One player puts out `hose` segments a second, and a big fire's worth in about `beat` seconds more. wet: seconds a doused segment cannot catch fire again
export const FIRE = { chance: 0.15, start: 5, engulf: 150, spread: 1, burn: 16, hose: 1, beat: 2.5, wet: 25 };
export const BUILDERS = { count: 8, speed: 4.5, search: 420, help: 160, crew: 3 }; // help: how far they come to join a player's crew or a fire, crew: the most on one building
export const RAIDERS = { count: 3, secondsPerSwing: 2.2, speed: 4.2, strikeEvery: 80, chase: 60, kickEvery: 25 }; // chase: how far off one of them sees you repairing and comes to kick you, kickEvery: seconds of peace after that; strikeEvery: seconds between the missiles they call in while you play UCLA, 0 for none
export const TEAMS = { usc: { name: 'USC', color: '#990000', accent: '#FFC72C' }, ucla: { name: 'UCLA', color: '#2774AE', accent: '#FFD100' } };
