// The page around the game: target name, stats, feed, toolbar. The full-page screens are in screens.js.
import { TOOLS, LOADOUT } from '../config.js';
import { standing } from './situation.js';
const $ = (q, r = document) => r.querySelector(q);
const svg = (d) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${d}</svg>`;
const ICONS = {
  pickaxe: svg('<path d="M3 9.5C7 3 15 1.500 21.500 5.500L20 8C15.500 5.800 9 6.500 5 11Z"/><path d="M12.200 6.200l2.600 1-5.300 14.300-2.700-1Z"/>'),
  rpg: svg('<path d="M1.500 17.500L14 8.200l2 2.700L3.500 20.200Z"/><path d="M14.800 6.800L19 4.200l3.800-.7-1.900 3.400-3.500 3.500Z"/><path d="M8 15.500l2.500-1.800 1.700 5.300H9.600Z"/>'),
  missile: svg('<path d="M12 1.500c2 2 2.600 4.200 2.600 6.500v5l3.400 3.500v3l-3.700-1.700h-4.600L6 19.500v-3L9.400 13V8c0-2.300.6-4.500 2.600-6.500Z"/><path d="M10.300 19h3.400L12 23Z"/>'),
  wrench: svg('<path d="M21.500 6.200l-3.700 2.100-2.100-2.100L17.800 2.500A5.600 5.600 0 0 0 10.600 9.600L2.300 17.900a2.700 2.700 0 0 0 3.800 3.800l8.300-8.300a5.600 5.600 0 0 0 7.100-7.200Z"/>'),
};
const set = (el, text) => { if (el.textContent !== text) el.textContent = text; };

export function createHud({ stats, tools, events }) {
  const target = $('#target'), feed = $('#feed'), bar = $('#tools'), toast = $('#toast'), lists = { destroyed: $('#stats .usc ol'), restored: $('#stats .ucla ol') }, war = $('#war'), log = $('#log');
  let slots = [], toastAt = 0, busy = null;
  function board(kind) {
    set($('b', lists[kind].parentElement), stats.total(kind).toLocaleString());
    lists[kind].replaceChildren(...stats.board(kind).slice(0, 3).map((r) => { const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('span'); a.textContent = r.actor.name; b.textContent = r[kind].toLocaleString(); li.append(a, b); return li; }));
  }
  // The bar is how much of what was destroyed has been repaired: all red is nothing, all blue is everything. It starts in the middle and moves gently over the first blocks
  const EVEN = 2000;
  function drawWar() { const down = stats.total('destroyed'), up = stats.total('restored'); war.style.setProperty('--red-share', `${(100 * (1 - (up + EVEN / 2) / (down + EVEN))).toFixed(1)}%`); set($('.usc b', war), down.toLocaleString()); set($('.ucla b', war), up.toLocaleString()); }
  const drawBoards = () => { board('destroyed'); board('restored'); drawWar(); };
  drawBoards(); let boardsStale = false; for (const e of ['damage', 'repair']) events.on(e, () => { boardsStale = true; });
  const note = (kind) => ({ structure, actor }) => { if (actor.kind === 'player') busy = { structure, kind, until: performance.now() + 1500 }; };
  events.on('damage', note('Damaging')); events.on('repair', note('Repairing'));

  function setTeam(team, tool) { bar.replaceChildren(); slots = LOADOUT[team].map((id, i) => { const d = document.createElement('div'); d.innerHTML = `${ICONS[id] ?? ''}<span></span><i></i><kbd>${i + 1}</kbd><em></em>`; $('span', d).textContent = TOOLS[id].name; d.classList.toggle('on', id === tool); bar.append(d); return { id, d, fill: $('i', d), left: $('em', d) }; }); }
  function setTool(tool) { for (const s of slots) s.d.classList.toggle('on', s.id === tool); }
  function say(text, seconds = 1.8) { set(toast, text); toast.classList.add('on'); toastAt = performance.now() + seconds * 1000; }

  // The name to show: what you are changing, else what you aim at, else what you stand beside
  // weak: how many weak points a structure still has, for Trojans
  // job: what your crew is doing, while you repair a building. shields: structure -> seconds left
  function showTarget(aimed, near, job = null, burning = false, weak = null, shields = null) {
    $('#hud').classList.toggle('site', !!job); target.classList.toggle('fire', burning);
    const now = performance.now(), b = busy && now < busy.until ? busy : null, s = job?.structure ?? b?.structure ?? aimed ?? near;
    target.classList.toggle('on', !!s); if (!s) return null;
    const kind = job ? job.text : b ? b.kind : aimed ? 'Aiming at' : 'Next to', c = s.cells, left = standing(s), points = weak?.(s) ?? 0, safe = shields?.get(s); $('i i', target).style.width = `${left}%`;
    set($('b', target), s.name); set($('span', target), (c.missing ? `${kind}, ${left}% life` : kind) + (points ? `, ${points} weak point${points === 1 ? '' : 's'} left` : '') + (safe ? `, shield ${Math.floor(Math.ceil(safe) / 60)}:${String(Math.ceil(safe) % 60).padStart(2, '0')}` : '')); return { name: s.name, kind };
  }
  let slow = 0;
  function update(dt, actor) {
    for (const s of slots) { const t = TOOLS[s.id], w = t.cooldown ? tools.wait(actor, s.id) : 0; s.fill.style.transform = `scaleY(${w ? w / t.cooldown : 0})`; set(s.left, w > 0 ? String(Math.ceil(w)) : ''); }
    if (toastAt && performance.now() > toastAt) { toast.classList.remove('on'); toastAt = 0; }
    if ((slow += dt) < 0.2) return; slow = 0;
    if (boardsStale) { drawBoards(); boardsStale = false; }
    const rows = stats.feed.filter((f) => stats.clock - f.at < 9).slice(0, 4);
    while (feed.children.length > rows.length) feed.lastChild.remove(); while (feed.children.length < rows.length) feed.append(document.createElement('li'));
    rows.forEach((f, i) => { const li = feed.children[i]; set(li, f.text); li.className = `${f.team}${stats.clock - f.at > 8 ? ' old' : ''}`; });
  }

  return { setTeam, setTool, say, showTarget, update, log(on) { log.classList.toggle('off', !on); set($('p span', log), on ? 'Hide events' : 'Show events'); }, act(text) { const p = $('#act'); p.hidden = !text; if (text) set($('span', p), text); }, jet(on) { $('#jet').hidden = !on; }, show(on) { $('#hud').hidden = !on; } };
}
