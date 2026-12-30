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
  wrench: { name: 'Wrench', team: 'ucla', reach: 30, cooldown: 0, rate: 8, radius: 3.5 },
};
export const LOADOUT = { usc: ['pickaxe', 'rpg', 'missile'], ucla: ['wrench'] };
export const KICK = { reach: 2.6, cooldown: 1.5, push: 13, lift: 7 };
export const BUILDERS = { count: 8, secondsPerCell: 4, speed: 4.5, search: 420 };
export const RAIDERS = { count: 3, secondsPerSwing: 2.2, speed: 4.2 };
export const TEAMS = { usc: { name: 'USC', color: '#990000', accent: '#FFC72C' }, ucla: { name: 'UCLA', color: '#2774AE', accent: '#FFD100' } };
