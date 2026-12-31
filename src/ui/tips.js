// What a newcomer has to know, one line at a time. Each side's tips are shown once in this browser: the first until you have done it, the others for a while.
const KEY = 'destroy-ucla/tips', LONGEST = 40, READ = 9; // seconds
const TIPS = {
  usc: ['Hold the mouse button to smash. Aim low: the ground floor holds a building up', '2 is the RPG, 3 calls in a missile. Both have to reload', 'At half life a building shows its weak points. Hit them all and it collapses'],
  ucla: ['Hold the mouse button on a damaged building to rebuild it', 'Press M for the map: it shows where Trojans are attacking', 'Raiders will try to kick you off a repair. Kick them first with F'],
};

export function createTips(events) {
  const box = document.querySelector('#tip'); let seen = {}, team = null, at = 0, left = 0;
  try { seen = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { /* shown again */ }
  function show(i) {
    at = i; if (i < TIPS[team].length) { left = i ? READ : LONGEST; box.textContent = TIPS[team][i]; box.hidden = false; return; }
    box.hidden = true; seen[team] = true; try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch { /* not kept */ }
  }
  const did = (side) => ({ actor }) => { if (actor.kind === 'player' && team === side && !box.hidden && at === 0) show(1); };
  events.on('damage', did('usc')); events.on('repair', did('ucla'));
  return {
    start(side) { if (team === side && !box.hidden) return; team = side; if (seen[side]) box.hidden = true; else show(0); },
    update(dt) { if (!box.hidden && (left -= dt) <= 0) show(at + 1); },
  };
}
