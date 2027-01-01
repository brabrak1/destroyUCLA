// The full-page screens: welcome, choose, film, deploy and pause. One is open at a time; 'play' means none is.
import { createFilms, titleLoop, loadFilms } from './films.js';
import { standing } from './situation.js';
const $ = (q, r = document) => r.querySelector(q), make = (tag, cls, text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; return e; }, set = (el, text) => { if (el.textContent !== text) el.textContent = text; };
const FAMOUS = ['Royce Hall', 'Powell Library', 'Edwin W. Pauley Pavilion', 'Ackerman Union', 'Kerckhoff Hall', 'Bunche Hall'];
const VIEW = { x: -393, z: 158.7, w: 1740, h: 1600 }; // the part of campus the map shows, in metres around its middle

// join(team) puts the player on a side; deploy({ building } or { x, z }) puts them on campus; openAt(x, z) is the nearest open ground or null
export function createScreens({ data, structures, aerial, openAt, nearest, team, join, deploy, camps, situation, stats, sound, changed }) {
  const pages = { welcome: $('#welcome'), choose: $('#choose'), deploy: $('#deploy'), pause: $('#pause') }, first = { welcome: '#start', choose: '.usc', deploy: '#go', pause: '#resume' }, films = createFilms(sound);
  let now = 'welcome', back = { choose: 'welcome', deploy: 'choose' };
  function open(name) {
    const from = now; now = name; if (from === 'play') sound.ui(name === 'pause' ? 'back' : 'tap');
    if (name === 'choose' && from !== 'choose') { back.choose = from === 'pause' ? 'pause' : 'welcome'; loadFilms(); }
    if (name === 'deploy' && from !== 'deploy') back.deploy = from === 'pause' || from === 'play' ? from : 'choose';
    for (const [k, el] of Object.entries(pages)) el.hidden = k !== name;
    titleLoop(name === 'welcome'); if (name === 'welcome') sound.title(true); else if (name !== 'choose') sound.title(false); // the march carries on while you choose a side
    if (name === 'deploy') openDeploy(); if (name === 'pause') tally();
    if (name === 'play') document.activeElement?.blur(); else if (pages[name]) $(first[name], pages[name]).focus({ preventScroll: true });
    changed(name);
  }
  $('#start').onclick = () => open('choose'); $('#unchoose').onclick = () => open(back.choose);
  for (const b of pages.choose.querySelectorAll('[data-team]')) b.onclick = () => { if (b.dataset.team !== team()) picked = false; join(b.dataset.team); open('film'); films.play(b.dataset.team, () => open('deploy')); };
  $('#resume').onclick = () => open('play'); $('#redeploy').onclick = () => open('deploy'); $('#swap').onclick = () => open('choose'); $('#quit').onclick = () => open('welcome');
  function tally() { // both teams and their best players
    for (const [side, kind] of [['usc', 'destroyed'], ['ucla', 'restored']]) { set($(`#pause .${side} b`), stats.total(kind).toLocaleString()); $(`#pause .${side} ol`).replaceChildren(...stats.board(kind).slice(0, 3).map((r) => { const li = make('li'); li.append(make('span', '', r.actor.name), make('span', '', r[kind].toLocaleString())); return li; })); }
  }

  // ---- deploy: a live map to click, and the same places as a list
  const page = pages.deploy, canvas = $('canvas', page), ctx = canvas.getContext('2d'), input = $('input', page), lists = $('#lists'), marks = $('#marks'), [x0, z0, x1, z1] = data.extent;
  const byName = new Map(); for (const s of structures) if (s.nameSource !== 'generated' && !(byName.get(s.name)?.area >= s.area)) byName.set(s.name, s); // one entry for a place mapped in several pieces
  const places = [...byName.values()].sort((a, b) => a.name.localeCompare(b.name)), famous = FAMOUS.map((n) => byName.get(n)).filter(Boolean);
  let chosen = famous[0] ? { building: famous[0], name: famous[0].name } : { x: 3, z: 34, name: 'Royce Quad' }, picked = false, hover = null, news = [], W = 0, H = 0, k = 1, base = null;
  const px = (x) => W / 2 + (x - VIEW.x) * k, pz = (z) => H / 2 + (z - VIEW.z) * k;
  const trace = (c, ring) => { for (let i = 0; i < ring.length; i += 2) c[i ? 'lineTo' : 'moveTo'](px(ring[i]), pz(ring[i + 1])); c.closePath(); };
  function measure() { // the parts that change only with the window
    const r = canvas.parentElement.getBoundingClientRect(), d = Math.min(devicePixelRatio, 2); if (!r.width || !r.height) return;
    W = r.width; H = r.height; k = Math.min(W / VIEW.w, H / VIEW.h); canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
    base = Object.assign(document.createElement('canvas'), { width: canvas.width, height: canvas.height }); const c = base.getContext('2d'); c.scale(d, d);
    c.fillStyle = '#0c0d10'; c.fillRect(0, 0, W, H); c.drawImage(aerial, px(x0), pz(z0), (x1 - x0) * k, (z1 - z0) * k);
    c.globalCompositeOperation = 'saturation'; c.fillStyle = 'rgba(128,128,128,.75)'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'multiply'; c.fillStyle = '#6b6b6e'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over';
    c.fillStyle = 'rgba(12,13,16,.8)'; c.beginPath(); c.rect(0, 0, W, H); trace(c, data.boundary); c.fill('evenodd'); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5; c.beginPath(); trace(c, data.boundary); c.stroke();
    c.fillStyle = 'rgba(214,216,214,.88)'; for (const s of structures) { c.beginPath(); for (const f of s.footprint) trace(c, f); c.fill(); }
  }
  const TONE = { attack: '#ff4a3a', rebuild: '#4aa8ff', damaged: '#ffb35c' };
  function draw() {
    if (!base) return; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(base, 0, 0); ctx.scale(canvas.width / W, canvas.height / H);
    const paint = (s, color, line) => { ctx.beginPath(); for (const f of s.footprint) trace(ctx, f); if (color) { ctx.fillStyle = color; ctx.fill(); } if (line) { ctx.strokeStyle = line; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke(); } };
    for (const o of news) paint(o.structure, TONE[o.kind], '#0b0709'); if (hover) paint(hover, null, '#ffd100'); if (chosen.building) paint(chosen.building, null, '#ffffff');
    for (const c of camps) { const x = px(c.x), y = pz(c.z); ctx.globalAlpha = c.down ? 0.45 : 1; ctx.fillStyle = '#4aa8ff'; ctx.strokeStyle = '#0b0709'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x - 10, y + 7); ctx.lineTo(x, y - 9); ctx.lineTo(x + 10, y + 7); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.fillStyle = '#0b0709'; ctx.beginPath(); ctx.moveTo(x - 3.5, y + 7); ctx.lineTo(x, y - 1); ctx.lineTo(x + 3.5, y + 7); ctx.fill(); ctx.globalAlpha = 1; } // tents
    if (!news.some((o) => o.structure === chosen.building)) { // a pin, where no marker stands already
      const at = chosen.building?.place ?? chosen, x = px(at.x), y = pz(at.z);
      ctx.fillStyle = '#ffd100'; ctx.strokeStyle = '#0b0709'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 10, y - 20); ctx.arc(x, y - 25, 11, Math.PI * 0.85, Math.PI * 0.15); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }
  // Keeps the elements that are already there, so a click or the focus is never lost while the news changes
  function sync(parent, items, create, update) {
    const old = new Map([...parent.children].map((e) => [e.dataset.key, e]));
    items.forEach((it, i) => { let e = old.get(it.key); if (e) old.delete(it.key); else { e = create(it); e.dataset.key = it.key; } update(e, it); if (parent.children[i] !== e) parent.insertBefore(e, parent.children[i] ?? null); });
    for (const e of old.values()) e.remove();
  }
  const pick = (s) => { sound.ui('choose'); chosen = { building: s, name: s.name }; picked = true; refresh(); };
  const found = () => { const q = input.value.trim().toLowerCase(); return q ? places.filter((s) => s.name.toLowerCase().includes(q)) : null; };
  const row = () => { const b = make('button', 'row'), t = make('span'); t.append(make('strong'), make('small')); b.append(t, make('em')); return b; };
  function refresh() {
    news = situation.read(); const hit = found(), about = new Map(news.map((o) => [o.structure, o])), of = (kind) => news.filter((o) => o.kind === kind), items = [];
    if (!picked && team() === 'ucla' && news.length) chosen = { building: (of('attack')[0] ?? news[0]).structure, name: (of('attack')[0] ?? news[0]).structure.name };
    const group = (title, tone, list) => { if (list.length) items.push({ key: `h/${title}`, title, tone }, ...list.map((s) => ({ key: s.id, s, note: about.get(s)?.note ?? 'Untouched' }))); };
    if (hit) { group(hit.length === 1 ? '1 building' : `${hit.length} buildings`, '', hit); if (!hit.length) items.push({ key: 'h/none', title: 'No building by that name', tone: '' }); } else {
      group('Under attack', 'usc', of('attack').map((o) => o.structure)); group('Being rebuilt', 'ucla', of('rebuild').map((o) => o.structure)); group('Damaged', '', of('damaged').map((o) => o.structure)); group('Landmarks', '', famous.filter((s) => !about.has(s)));
    }
    sync(lists, items, (it) => (it.s ? row() : make('h2')), (e, it) => {
      if (!it.s) { set(e, it.title); e.className = it.tone; return; }
      set($('strong', e), it.s.name); set($('small', e), it.note); set($('em', e), `${standing(it.s)}%`); e.setAttribute('aria-pressed', it.s === chosen.building); e.onclick = () => pick(it.s); e.ondblclick = go;
    });
    sync(marks, news.map((o) => ({ key: o.structure.id, ...o })), () => { const b = make('button'); b.tabIndex = -1; const i = make('i'); i.append(make('b')); b.append(i, make('span')); return b; }, (e, o) => {
      const s = o.structure; e.className = `${o.kind}${s === chosen.building ? ' on' : ''}`; e.style.left = `${px(s.place.x)}px`; e.style.top = `${pz(s.place.z)}px`; set($('b', e), o.count ? String(o.count) : ''); set(e.lastChild, s.name); e.setAttribute('aria-label', `${s.name}, ${o.left}% life, ${o.note}`); e.onclick = () => pick(s);
    });
    spread(); draw();
    const a = of('attack').length, r = news.length - a, n = (c) => `${c} building${c === 1 ? '' : 's'}`;
    set($('#sum'), a || r ? [a && `${n(a)} under attack`, r && (a ? `${r} damaged` : `${n(r)} damaged`)].filter(Boolean).join(', ') : 'Every building is standing');
    const s = chosen.building, left = s ? standing(s) : 100, o = about.get(s);
    set($('#where'), chosen.name); set($('#left'), s ? `${left}% life` : ''); $('#bar').style.width = `${left}%`; $('#bar').parentElement.hidden = !s;
    set($('#go'), team() === 'usc' ? (s ? 'Deploy to attack' : 'Deploy here') : !s ? 'Deploy here' : o && o.kind !== 'attack' ? 'Deploy to rebuild' : 'Deploy to defend');
  }
  function spread() { // each name goes right of its marker, else left, else waits until its marker is chosen
    const taken = [...marks.children].map((e) => ({ x: parseFloat(e.style.left) - 16, y: parseFloat(e.style.top) - 14, w: 32, h: 28 })), clash = (a) => a.x < 4 || a.x + a.w > W - 4 || taken.some((b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h);
    for (const e of [...marks.children].sort((a, b) => b.classList.contains('on') - a.classList.contains('on'))) {
      const x = parseFloat(e.style.left), y = parseFloat(e.style.top), w = e.lastChild.offsetWidth, right = { x: x + 20, y: y - 13, w, h: 26 }, left = { x: x - 20 - w, y: y - 13, w, h: 26 }, to = !clash(right) ? right : !clash(left) ? left : null;
      e.dataset.side = to ? (to === right ? 'right' : 'left') : e.classList.contains('on') ? (right.x + w > W ? 'left' : 'right') : 'none'; if (to) taken.push(to);
    }
  }
  function openDeploy() {
    const side = team(); page.dataset.team = side; set($('#ask'), side === 'usc' ? 'Where will you strike?' : 'Where will you defend?'); set($('#side'), side === 'usc' ? 'Trojans' : 'Bruins'); $('#portrait').src = `${import.meta.env.BASE_URL}art/cut-${side === 'usc' ? 'trojan' : 'bear'}.webp`;
    $('#undeploy').hidden = back.deploy === 'choose'; input.value = ''; hover = null; say(''); measure(); refresh(); lists.scrollTop = 0;
  }
  const say = (t) => { set($('#hover'), t); $('#hover').hidden = !t; };
  const spot = (e) => { const r = canvas.getBoundingClientRect(); return { x: VIEW.x + (e.clientX - r.left - W / 2) / k, z: VIEW.z + (e.clientY - r.top - H / 2) / k }; };
  const inRing = (f, x, z) => { let hit = false; for (let i = 0, j = f.length - 2; i < f.length; j = i, i += 2) if (f[i + 1] > z !== f[j + 1] > z && x < f[i] + ((z - f[i + 1]) * (f[j] - f[i])) / (f[j + 1] - f[i + 1])) hit = !hit; return hit; };
  const under = ({ x, z }) => structures.find((s) => s.footprint.some((f) => inRing(f, x, z))) ?? null;
  canvas.onmousemove = (e) => { const s = under(spot(e)); if (s !== hover) { hover = s; say(s?.name ?? ''); draw(); } };
  canvas.onmouseleave = () => { hover = null; say(''); draw(); };
  canvas.onclick = (e) => {
    const p = spot(e), s = under(p); if (s) return pick(s);
    const q = openAt(p.x, p.z); if (!q) { sound.ui('nope'); return say('That is outside the campus'); }
    const by = nearest(q.x, q.z, 80); chosen = { ...q, name: by ? `Open ground by ${by.name}` : 'Open ground' }; picked = true; sound.ui('choose'); refresh();
  };
  canvas.ondblclick = () => go();
  function go() { sound.ui('deploy'); picked = true; deploy(chosen); open('play'); }
  input.oninput = () => { refresh(); lists.scrollTop = 0; };
  input.onkeydown = (e) => { if (e.key !== 'Enter') return; const s = found()?.[0]; if (s) { input.value = ''; pick(s); $('#go').focus(); } };
  $('#go').onclick = go; $('#undeploy').onclick = () => open(back.deploy); $('#sides').onclick = () => open('choose');
  addEventListener('resize', () => { if (now === 'deploy') { measure(); refresh(); } });
  pages.deploy.addEventListener('keydown', (e) => { if (e.code !== 'KeyM' || e.repeat || e.metaKey || e.ctrlKey || e.target === input || back.deploy !== 'play') return; e.preventDefault(); e.stopPropagation(); open('play'); }); // the key that opened the map closes it
  for (const [name, el] of Object.entries(pages)) el.addEventListener('keydown', (e) => { if (e.key !== 'Escape' || !back[name]) return; e.stopPropagation(); if (name === 'deploy' && input.value) { input.value = ''; refresh(); } else open(back[name]); }); // or the game would take the same key press as a pause
  let since = 0;
  return { open, get now() { return now; }, update(dt) { if (now === 'deploy' && (since += dt) > 0.4) { since = 0; refresh(); } } };
}
