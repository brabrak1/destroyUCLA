// The page around the game: target name, stats, feed, toolbar. The full-page screens are in screens.js.
import { TOOLS, LOADOUT } from '../config.js';
const $ = (q, r = document) => r.querySelector(q);
const set = (el, text) => { if (el.textContent !== text) el.textContent = text; };

export function createHud({ stats, tools, events }) {
  const target = $('#target'), feed = $('#feed'), bar = $('#tools'), toast = $('#toast'), lists = { destroyed: $('#stats .usc ol'), structuresRestored: $('#stats .ucla ol') };
  let slots = [], toastAt = 0, busy = null;
  function board(kind, unit) {
    const rows = stats.board(kind).slice(0, 3), el = lists[kind];
    el.replaceChildren(...(rows.length ? rows : [null]).map((r) => { const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('span'); a.textContent = r ? r.actor.name : 'Nobody yet'; b.textContent = r ? `${r[kind].toLocaleString()} ${unit(r[kind])}` : ''; li.append(a, b); return li; }));
  }
  const drawBoards = () => { board('destroyed', (n) => (n === 1 ? 'block' : 'blocks')); board('structuresRestored', (n) => (n === 1 ? 'building' : 'buildings')); };
  drawBoards(); let boardsStale = false; for (const e of ['damage', 'restored']) events.on(e, () => { boardsStale = true; });
  const note = (kind) => ({ structure, actor }) => { if (actor.kind === 'player') busy = { structure, kind, until: performance.now() + 1500 }; };
  events.on('damage', note('Damaging')); events.on('repair', note('Repairing'));

  function setTeam(team, tool) { bar.replaceChildren(); slots = LOADOUT[team].map((id, i) => { const d = document.createElement('div'); d.innerHTML = `<i></i><kbd>${i + 1}</kbd><span></span><em></em>`; $('span', d).textContent = TOOLS[id].name; d.classList.toggle('on', id === tool); bar.append(d); return { id, d, fill: $('i', d), left: $('em', d) }; }); }
  function setTool(tool) { for (const s of slots) s.d.classList.toggle('on', s.id === tool); }
  function say(text) { set(toast, text); toast.classList.add('on'); toastAt = performance.now() + 1800; }

  // The name to show: what you are changing, else what you aim at, else what you stand beside
  function showTarget(aimed, near) {
    const now = performance.now(), b = busy && now < busy.until ? busy : null, s = b?.structure ?? aimed ?? near;
    target.classList.toggle('on', !!s); if (!s) return null;
    const kind = b ? b.kind : aimed ? 'Aiming at' : 'Next to', c = s.cells, left = c.total ? Math.floor(100 * (1 - c.missing / c.total)) : 100;
    set($('b', target), s.name); set($('span', target), c.missing ? `${kind}, ${left}% standing` : kind); return { name: s.name, kind };
  }
  let slow = 0;
  function update(dt, actor) {
    for (const s of slots) { const t = TOOLS[s.id], w = t.cooldown ? tools.wait(actor, s.id) : 0; s.fill.style.transform = `scaleX(${w ? w / t.cooldown : 0})`; set(s.left, w > 0 ? String(Math.ceil(w)) : ''); }
    if (toastAt && performance.now() > toastAt) { toast.classList.remove('on'); toastAt = 0; }
    if ((slow += dt) < 0.2) return; slow = 0;
    if (boardsStale) { drawBoards(); boardsStale = false; }
    const rows = stats.feed.filter((f) => stats.clock - f.at < 9).slice(0, 7);
    while (feed.children.length > rows.length) feed.lastChild.remove(); while (feed.children.length < rows.length) feed.append(document.createElement('li'));
    rows.forEach((f, i) => { const li = feed.children[i]; set(li, f.text); li.className = `${f.team}${stats.clock - f.at > 8 ? ' old' : ''}`; });
  }

  return { setTeam, setTool, say, showTarget, update, jet(on) { $('#jet').hidden = !on; }, show(on) { $('#hud').hidden = !on; } };
}
