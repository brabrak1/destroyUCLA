// The player's own settings, kept in this browser. The dialog also lists the controls.
const KEY = 'destroy-ucla/settings', DEFAULTS = { mouse: 5, fov: 62, names: true, feed: true, volume: 8, sound: true, effects: true };
const CONTROLS = [['W A S D', 'Move'], ['Shift', 'Run'], ['Space', 'Jump'], ['Mouse', 'Aim, hold to use a tool, click to repair'], ['A S D', 'Hit the notes while you repair, W to stop'], ['1 2 3', 'Choose a tool, again to put it away'], ['F', 'Kick a rival'], ['E', 'Use what is in front of you'], ['H', 'Show or hide events'], ['J', 'Jetpack: Space up, Shift down, C fast'], ['B', 'Shop, then a number to buy'], ['4', 'Fireballs, while you have them'], ['X', 'Put away what you bought, again to use it'], ['M', 'Deploy map'], ['L', 'Building names on or off'], ['Esc', 'Pause']];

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
  for (const [key, what] of CONTROLS) { const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = key; b.textContent = what; dialog.querySelector('dl').append(a, b); }
  dialog.querySelector('button').onclick = () => dialog.close(); dialog.onclick = (e) => { if (e.target === dialog) dialog.close(); };
  for (const b of document.querySelectorAll('[data-open=settings]')) b.onclick = () => dialog.showModal();
  show(); return { value, set };
}
