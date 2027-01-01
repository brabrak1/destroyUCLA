// What a newcomer has to know, one line at a time. Each side's tips are shown once in this browser: the first until you have done it, the others for a while.
const KEY = 'destroy-ucla/tips', LONGEST = 40, READ = 9; // seconds
const TIPS = {
  usc: ['Hold the mouse button to smash. Aim low: the ground floor holds a building up', '2 is the RPG, 3 calls in a missile. Both have to reload', 'At half life a building shows its weak points. Hit them all and it collapses', 'Every block you destroy is money. Press B for the shop'],
  ucla: ['Click a damaged building, then hit A, S and D in time. The better you play, the faster it rebuilds', 'Press M for the map: it shows where Trojans are attacking', 'Kick a raider with F and it leaves for another building', 'Every block you rebuild is money. Press B for the shop'],
};

const FREE = 'Playing offline, everything in the shop is free. Press B'; // in place of the last one

export function createTips(events, free = false) {
  const box = document.querySelector('#tip'); let seen = {}, team = null, at = 0, left = 0;
  try { seen = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { /* shown again */ }
  function show(i) {
    at = i; if (i < TIPS[team].length) { left = i ? READ : LONGEST; box.textContent = free && i === TIPS[team].length - 1 ? FREE : TIPS[team][i]; box.hidden = false; return; }
    box.hidden = true; seen[team] = true; try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch { /* not kept */ }
  }
  const did = (side) => ({ actor }) => { if (actor.kind === 'player' && team === side && !box.hidden && at === 0) show(1); };
  events.on('damage', did('usc')); events.on('repair', did('ucla'));
  return {
    start(side) { if (team === side && !box.hidden) return; team = side; if (seen[side]) box.hidden = true; else show(0); },
    update(dt) { if (!box.hidden && (left -= dt) <= 0) show(at + 1); },
  };
}
