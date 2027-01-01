// The sound of every button, box and slider. Choosing a place and deploying have sounds of their own, see screens.js.
const BACK = '#unchoose, #undeploy, #quit', OWN = '#go, #lists button, #marks button, dialog button, #hud button';

export function createClicks(sound) {
  document.addEventListener('click', (e) => { const b = e.target.closest?.('button'); if (b && !b.matches(OWN)) sound.ui(b.matches(BACK) ? 'back' : 'tap'); }, true);
  document.addEventListener('close', () => sound.ui('back'), true); // a dialog, however it was closed
  document.addEventListener('input', (e) => { if (e.target.matches('[type=range], [type=checkbox]')) sound.ui('tick'); }, true);
}
