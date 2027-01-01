// What a newcomer has to know, one line at a time. Each side's tips are shown once in this browser: the first until you have done it, the others for a while.
import { thumbs } from './touch.js';
const KEY = 'destroy-ucla/tips', LONGEST = 40, READ = 9; // seconds
// A tip that depends on it is [with keys and a mouse, with thumbs]
const TIPS = {
  usc: [['Hold the mouse button to smash. Aim low: the ground floor holds a building up', 'Hold the big button to smash. Aim low: the ground floor holds a building up'], ['Press Space twice to fly', 'Tap the arrow twice to fly'], ['2 is the RPG, 3 calls in a missile. Both have to reload', 'The RPG and the missile hit from far away. Both have to reload'], 'At half life a building shows its weak points. Hit them all and it collapses', ['Press M for the map. The blue tents are Bruin camps: wreck one and no bots come from it for two minutes', 'The blue tents on the deploy map are Bruin camps. Wreck one and no bots come from it for two minutes'], ['Every block you destroy is money. Press B for the shop', 'Every block you destroy is money. The bag is the shop']],
  ucla: [['Click a damaged building, then hit A, S and D in time. The better you play, the faster it rebuilds', 'Aim at a damaged building and press the big button, then tap the notes in time. The better you play, the faster it rebuilds'], ['Press Space twice to fly', 'Tap the arrow twice to fly'], ['Press M for the map to see where Trojans are attacking', 'Pause and open the deploy map to see where Trojans are attacking'], 'Raiders come by bus to the edge of campus, more of them as time goes on', ['Kick a raider with F and it leaves for another building', 'Kick a raider and it leaves for another building'], ['Every block you rebuild is money. Press B for the shop', 'Every block you rebuild is money. The bag is the shop']],
};
const FREE = ['Playing offline, everything in the shop is free. Press B', 'Playing offline, everything in the shop is free. Tap the bag']; // in place of the last one
const words = (t) => (Array.isArray(t) ? t[thumbs() ? 1 : 0] : t);

export function createTips(events, free = false) {
  const box = document.querySelector('#tip'); let seen = {}, team = null, at = 0, left = 0;
  try { seen = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { /* shown again */ }
  function show(i) {
    at = i; if (i < TIPS[team].length) { left = i ? READ : LONGEST; box.textContent = words(free && i === TIPS[team].length - 1 ? FREE : TIPS[team][i]); box.hidden = false; return; }
    box.hidden = true; seen[team] = true; try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch { /* not kept */ }
  }
  const did = (side) => ({ actor }) => { if (actor.kind === 'player' && team === side && !box.hidden && at === 0) show(1); };
  events.on('damage', did('usc')); events.on('repair', did('ucla'));
  return {
    flew() { if (!box.hidden && at === 1) show(2); },
    start(side) { if (team === side && !box.hidden) return; team = side; if (seen[side]) box.hidden = true; else show(0); },
    update(dt) { if (!box.hidden && (left -= dt) <= 0) show(at + 1); },
  };
}
