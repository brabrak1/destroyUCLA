// What lies over the game: how the fight stands, the building you aim at, events, tools and hints. The full-page screens are in screens.js.
import { TOOLS, LOADOUT } from '../config.js';
import { standing } from './situation.js';
import { ICONS, clock } from './icons.js';
import { thumbs } from './touch.js';
const $ = (q, r = document) => r.querySelector(q);
const set = (el, text) => { if (el.textContent !== text) el.textContent = text; };

export function createHud({ stats, tools, events }) {
  const root = $('#hud'), target = $('#target'), feed = $('#feed'), bar = $('#tools'), toast = $('#toast'), hint = $('#hint'), war = $('#war');
  let slots = [], extra = [], toastAt = 0, hintAt = 0, busy = null;
  // The bar is how much of what was destroyed has been repaired: all red is nothing, all blue is everything. It starts in the middle and moves gently over the first blocks
  const EVEN = 2000;
  function drawWar() { const down = stats.total('destroyed'), up = stats.total('restored'); war.style.setProperty('--red-share', `${(100 * (1 - (up + EVEN / 2) / (down + EVEN))).toFixed(1)}%`); set($('.usc', war), down.toLocaleString()); set($('.ucla', war), up.toLocaleString()); }
  drawWar(); let stale = false; for (const e of ['damage', 'repair']) events.on(e, () => { stale = true; });
  const note = ({ structure, actor }) => { if (actor.kind === 'player') busy = { structure, until: performance.now() + 1500 }; };
  events.on('damage', note); events.on('repair', note);

  // A round button for a tool or a bought thing, with a ring that shows the wait or the time left
  const RING = '<svg class="ring" viewBox="0 0 58 58" aria-hidden="true"><circle cx="29" cy="29" r="26.5" pathLength="100" stroke-linecap="round" stroke-dasharray="0 200"/></svg>';
  function slot(id, n, name) { const b = document.createElement('button'); b.dataset.key = `Digit${n}`; b.setAttribute('aria-label', name); b.innerHTML = `<span>${ICONS[id] ?? ''}<em></em>${RING}</span><small>${n}</small>`; const face = $('span', b); return { id, n, b, face, text: $('em', b), key: $('small', b), ring: $('circle', b) }; }
  const fill = (s, share) => { const d = `${share > 0 ? Math.max(0.1, share * 100).toFixed(1) : 0} 200`; if (s.dash !== d) s.ring.setAttribute('stroke-dasharray', s.dash = d); s.ring.style.opacity = share > 0 ? 1 : 0; };
  function setTeam(team, tool) { root.classList.toggle('ucla', team === 'ucla'); slots = LOADOUT[team].map((id, i) => slot(id, i + 1, TOOLS[id].name)); extra = []; bar.replaceChildren(...slots.map((s) => s.b)); setTool(tool); }
  function setTool(tool) { for (const s of slots) s.face.classList.toggle('on', s.id === tool); const d = $('#fire'), now = tool ?? ''; if (d.dataset.tool !== now) { d.dataset.tool = now; d.innerHTML = ICONS[now] ?? ''; } }
  // list: see bought() in shop.js
  function bought(list) {
    if (list.map((o) => o.id).join() !== extra.map((s) => s.id).join()) { for (const s of extra) s.b.remove(); extra = list.map((o, i) => slot(o.id, slots.length + i + 1, o.name)); for (const s of extra) s.b.classList.add('bought'); bar.append(...extra.map((s) => s.b)); }
    list.forEach((o, i) => { const s = extra[i]; s.face.classList.toggle('on', o.on); s.b.classList.toggle('time', !!o.left); s.b.classList.toggle('low', o.low); fill(s, o.share); set(s.key, thumbs() ? o.left : o.left ? `${s.n}  ${o.left}` : String(s.n)); });
  }
  function say(text, seconds = 1.8) { set(toast, text); toast.classList.add('on'); toastAt = performance.now() + seconds * 1000; }
  // What the keys do now: [[key, what], ...] for some seconds, or null. Buttons under your thumbs explain themselves
  function keys(list, seconds = 7) { hint.hidden = !list || thumbs(); hintAt = performance.now() + seconds * 1000; if (!hint.hidden) hint.replaceChildren(...list.map(([k, what]) => { const p = document.createElement('span'), b = document.createElement('kbd'); b.textContent = k; p.append(b, ` ${what}`); return p; })); }

  // The building to name: what you are changing, else what you aim at, with what matters about it below
  // weak: how many weak points a structure still has, for Trojans
  // job: what your crew is doing, while you repair a building. shields: structure -> seconds left
  function showTarget(aimed, job = null, burning = false, weak = null, shields = null) {
    root.classList.toggle('site', !!job); target.classList.toggle('fire', burning);
    const now = performance.now(), s = job?.structure ?? (busy && now < busy.until ? busy.structure : null) ?? aimed;
    target.classList.toggle('on', !!s); if (!s) return null;
    const left = standing(s), points = weak?.(s) ?? 0, safe = shields?.get(s), more = [job?.text, burning && !job && 'On fire', points && `${points} weak point${points === 1 ? '' : 's'} left`, safe && `Shield ${clock(safe)}`].filter(Boolean).join(', '); $('i i', target).style.width = `${left}%`;
    set($('b', target), s.name); set($('span', target), `${left}%`); set($('small', target), more); return { structure: s, name: s.name, more };
  }
  let slow = 0;
  function update(dt, actor) {
    for (const s of slots) { const t = TOOLS[s.id], w = t.cooldown ? tools.wait(actor, s.id) : 0; fill(s, w ? w / t.cooldown : 0); s.face.classList.toggle('wait', w > 0); set(s.text, w > 0 ? String(Math.ceil(w)) : ''); }
    if (toastAt && performance.now() > toastAt) { toast.classList.remove('on'); toastAt = 0; } if (!hint.hidden && performance.now() > hintAt) hint.hidden = true;
    if ((slow += dt) < 0.2) return; slow = 0;
    if (stale) { drawWar(); stale = false; }
    const rows = stats.feed.filter((f) => stats.clock - f.at < 9).slice(0, 2);
    while (feed.children.length > rows.length) feed.lastChild.remove(); while (feed.children.length < rows.length) feed.append(document.createElement('li'));
    rows.forEach((f, i) => { const li = feed.children[i]; set(li, f.text); li.className = `${f.team}${stats.clock - f.at > 8 ? ' old' : ''}`; });
  }

  return { setTeam, setTool, bought, say, keys, showTarget, update, feed(on) { feed.classList.toggle('off', !on); }, act(text) { const p = $('#act'); p.hidden = !text; if (text) set($('span', p), text); }, flying(on) { root.classList.toggle('flying', on); }, show(on) { root.hidden = !on; } };
}
