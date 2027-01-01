// The player's own settings, kept in this browser. The dialog also lists the controls.
import { thumbs } from './touch.js';
const KEY = 'destroy-ucla/settings', DEFAULTS = { mouse: 5, fov: 62, names: true, feed: true, volume: 8, sound: true, effects: true };
const CONTROLS = [['W A S D', 'Move'], ['Mouse', 'Look and aim'], ['Click', 'Use your tool, hold to keep going'], ['Space', 'Jump, twice to fly or land'], ['Shift', 'Run, or fly down'], ['1 2 3', 'Choose a tool, again to put it away'], ['4', 'Use or put away what you bought (2 as a Bruin)'], ['B', 'Shop, then a number to buy'], ['F', 'Kick'], ['E', 'Use what is in front of you'], ['A S D', 'Hit the notes while you repair, click to stop'], ['M', 'Map'], ['Esc', 'Pause']];
const THUMBS = [['Left thumb', 'Move, all the way out to run'], ['Right thumb', 'Drag to look and aim'], ['Big button', 'Use your tool. Drag on it to aim'], ['Arrow', 'Jump, twice to fly or land'], ['Boot', 'Kick'], ['Tools', 'Tap to choose, again to put it away'], ['Bag', 'Shop'], ['Lanes', 'Tap the notes while you repair']];

export function createSettings(changed) {
  const dialog = document.querySelector('#settings'), field = (name) => dialog.querySelector(`[name=${name}]`), value = { ...DEFAULTS };
  try { // anything odd in storage falls back to the default
    const saved = JSON.parse(localStorage.getItem(KEY)) ?? {}, inside = (n, lo, hi) => Number.isFinite(n) && n >= lo && n <= hi;
    if (inside(saved.mouse, 1, 10)) value.mouse = saved.mouse; if (inside(saved.fov, 50, 90)) value.fov = saved.fov; if (typeof saved.names === 'boolean') value.names = saved.names; if (typeof saved.feed === 'boolean') value.feed = saved.feed;
    if (inside(saved.volume, 0, 10)) value.volume = saved.volume; if (typeof saved.sound === 'boolean') value.sound = saved.sound; if (typeof saved.effects === 'boolean') value.effects = saved.effects;
  } catch { /* storage is blocked: play with the defaults */ }
  const show = () => { field('mouse').value = value.mouse; field('fov').value = value.fov; field('names').checked = value.names; field('feed').checked = value.feed; field('volume').value = value.volume; field('sound').checked = value.sound; field('effects').checked = value.effects; };
  function set(part) { Object.assign(value, part); try { localStorage.setItem(KEY, JSON.stringify(value)); } catch { /* not kept */ } show(); changed(value); }
  field('mouse').oninput = (e) => set({ mouse: +e.target.value }); field('fov').oninput = (e) => set({ fov: +e.target.value }); field('names').onchange = (e) => set({ names: e.target.checked }); field('feed').onchange = (e) => set({ feed: e.target.checked });
  field('volume').oninput = (e) => set({ volume: +e.target.value, sound: true }); field('sound').onchange = (e) => set({ sound: e.target.checked }); field('effects').onchange = (e) => set({ effects: e.target.checked });
  dialog.querySelector('button').onclick = () => dialog.close(); dialog.onclick = (e) => { if (e.target === dialog) dialog.close(); };
  for (const b of document.querySelectorAll('[data-open=settings]')) b.onclick = () => { dialog.querySelector('dl').replaceChildren(...(thumbs() ? THUMBS : CONTROLS).flatMap(([key, what]) => { const a = document.createElement('dt'), d = document.createElement('dd'); a.textContent = key; d.textContent = what; return [a, d]; })); dialog.showModal(); dialog.firstElementChild.scrollTop = 0; };
  show(); return { value, set };
}
