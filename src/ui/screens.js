// The full-page screens: welcome, choose, film, deploy, pause and the pamphlet. One is open at a time; 'play' means none is.
import { createFilms, titleLoop, loadFilms } from './films.js';
import { standing } from './situation.js';
import { VIEW, TONE, paintCampus, outline, drawCamp, drawBus } from './campus-map.js';
import { at } from './sideways.js';
const $ = (q, r = document) => r.querySelector(q), make = (tag, cls, text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; return e; }, set = (el, text) => { if (el.textContent !== text) el.textContent = text; };
const FAMOUS = ['Royce Hall', 'Powell Library', 'Edwin W. Pauley Pavilion', 'Ackerman Union', 'Kerckhoff Hall', 'Bunche Hall'];

// join(team) puts the player on a side; deploy({ building } or { x, z }) puts them on campus; openAt(x, z) is the nearest open ground or null
export function createScreens({ data, structures, aerial, openAt, nearest, team, join, deploy, camps, outposts, situation, stats, sound, guide, changed }) {
  const pages = { welcome: $('#welcome'), choose: $('#choose'), deploy: $('#deploy'), pause: $('#pause'), guide: $('#guide') }, first = { welcome: '#start', choose: '.usc', deploy: '#go', pause: '#resume', guide: '.go' }, films = createFilms(sound);
  let now = 'welcome', back = { choose: 'welcome', deploy: 'choose' };
  function open(name) {
    if (name === 'play' && !guide.seen) name = 'guide'; // once, before the first game
    const from = now; now = name; if (from === 'play') sound.ui(name === 'pause' ? 'back' : 'tap');
    if (name === 'choose' && from !== 'choose') { back.choose = from === 'pause' ? 'pause' : 'welcome'; loadFilms(); }
    if (name === 'deploy' && from !== 'deploy') back.deploy = from === 'pause' || from === 'play' ? from : 'choose';
    for (const [k, el] of Object.entries(pages)) el.hidden = k !== name;
    titleLoop(name === 'welcome'); if (name === 'welcome') sound.title(true); else if (name !== 'choose') sound.title(false); // the march carries on while you choose a side
    if (name === 'deploy') { openDeploy(); if (!guide.seen) guide.fetch(team()); } if (name === 'guide') { back.guide = from === 'pause' ? 'pause' : 'play'; guide.open(team(), from === 'pause'); } if (name === 'pause') tally();
    if (name === 'play') document.activeElement?.blur(); else if (pages[name]) $(first[name], pages[name]).focus({ preventScroll: true });
    changed(name);
  }
  $('#start').onclick = () => open('choose'); $('#unchoose').onclick = () => open(back.choose);
  for (const b of pages.choose.querySelectorAll('[data-team]')) b.onclick = () => { if (b.dataset.team !== team()) picked = false; join(b.dataset.team); open('film'); films.play(b.dataset.team, () => open('deploy')); };
  $('#resume').onclick = () => open('play'); $('#redeploy').onclick = () => open('deploy'); $('#swap').onclick = () => open('choose'); $('#quit').onclick = () => open('welcome'); $('[data-guide]').onclick = () => open('guide');
  function tally() { // both teams and their best players
    for (const [side, kind] of [['usc', 'destroyed'], ['ucla', 'restored']]) { set($(`#pause .${side} b`), stats.total(kind).toLocaleString()); $(`#pause .${side} ol`).replaceChildren(...stats.board(kind).slice(0, 3).map((r) => { const li = make('li'); li.append(make('span', '', r.actor.name), make('span', '', r[kind].toLocaleString())); return li; })); }
  }

  // ---- deploy: a live map to click, and the same places as a list
  const page = pages.deploy, canvas = $('canvas', page), ctx = canvas.getContext('2d'), input = $('input', page), lists = $('#lists'), marks = $('#marks'), head = $('.map header', page), legend = $('.key', page);
  const byName = new Map(); for (const s of structures) if (s.nameSource !== 'generated' && !(byName.get(s.name)?.area >= s.area)) byName.set(s.name, s); // one entry for a place mapped in several pieces
  const places = [...byName.values()].sort((a, b) => a.name.localeCompare(b.name)), famous = FAMOUS.map((n) => byName.get(n)).filter(Boolean);
  let chosen = famous[0] ? { building: famous[0], name: famous[0].name } : { x: 3, z: 34, name: 'Royce Quad' }, picked = false, hover = null, news = [], W = 0, H = 0, k = 1, base = null;
  // The view: zoom 1 shows all of campus, mid is what lies in the middle
  const CLOSEST = 7, mid = { x: VIEW.x, z: VIEW.z }, fit = () => Math.min(W / VIEW.w, H / VIEW.h); let zoom = 1, moving = false;
  const px = (x) => W / 2 + (x - mid.x) * k, pz = (z) => H / 2 + (z - mid.z) * k, view = { get W() { return W; }, get H() { return H; }, get k() { return k; }, px, pz };
  const within = (v, c, room) => Math.max(c - room, Math.min(c + room, v)), home = () => zoom <= 1 && Math.hypot(mid.x - VIEW.x, mid.z - VIEW.z) < 1;
  function measure() { // what changes only with the window
    const { clientWidth: w, clientHeight: h } = canvas.parentElement, d = Math.min(devicePixelRatio, 2); if (!w || !h) return;
    W = w; H = h; base ??= document.createElement('canvas'); for (const c of [canvas, base]) { c.width = Math.round(W * d); c.height = Math.round(H * d); } moveTo(mid.x, mid.z);
  }
  // Any spot on campus can be brought to the middle, at every zoom. back: zooming out, which leads back to all of campus in the middle
  function moveTo(x, z, back = false) {
    k = fit() * zoom; const room = (all, seen) => (back ? Math.max(0, all - seen) : all) / 2; mid.x = within(x, VIEW.x, room(VIEW.w, W / k)); mid.z = within(z, VIEW.z, room(VIEW.h, H / k)); moving = true;
    $('#closer').disabled = zoom >= CLOSEST; $('#wider').disabled = home(); canvas.parentElement.classList.toggle('near', !home());
  }
  const pan = (dx, dy) => moveTo(mid.x - dx / k, mid.z - dy / k);
  function scale(by, x = W / 2, y = H / 2) { const gx = mid.x + (x - W / 2) / k, gz = mid.z + (y - H / 2) / k; zoom = Math.max(1, Math.min(CLOSEST, zoom * by)); const n = fit() * zoom; moveTo(gx - (x - W / 2) / n, gz - (y - H / 2) / n, by < 1); } // what is under the pointer stays there
  function settle() { // draws a view that has moved
    if (!moving || !base) return; moving = false; const c = base.getContext('2d'), d = canvas.width / W; c.setTransform(d, 0, 0, d, 0, 0); paintCampus(c, { data, structures, aerial, places }, view);
    for (const o of news) { const e = [...marks.children].find((m) => m.dataset.key === String(o.structure.id)); if (e) pinTo(e, o.structure); } spread(); draw();
  }
  const pinTo = (e, s) => { e.style.left = `${px(s.place.x)}px`; e.style.top = `${pz(s.place.z)}px`; };
  function draw() {
    if (!base || !W) return; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(base, 0, 0); ctx.scale(canvas.width / W, canvas.height / H);
    for (const o of news) outline(ctx, o.structure, view, TONE[o.kind], '#0b0709'); if (hover) outline(ctx, hover, view, null, '#ffd100'); if (chosen.building) outline(ctx, chosen.building, view, null, '#ffffff');
    for (const c of camps) drawCamp(ctx, px(c.x), pz(c.z), c.down);
    if (!news.some((o) => o.structure === chosen.building)) { // a pin, where no marker stands already
      const at = chosen.building?.place ?? chosen, x = px(at.x), y = pz(at.z);
      ctx.fillStyle = '#ffd100'; ctx.strokeStyle = '#0b0709'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 10, y - 20); ctx.arc(x, y - 25, 11, Math.PI * 0.85, Math.PI * 0.15); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    const bus = (x, z, gone, label) => { const x0 = px(x), y0 = pz(z), X = Math.max(28, Math.min(W - 28, x0)); let Y = Math.max(24, Math.min(H - 24, y0)); if ((X !== x0 || Y !== y0) && X < head.offsetLeft + head.offsetWidth) Y = Math.max(head.offsetTop + head.offsetHeight + 24, Math.min(legend.offsetTop - 24, Y)); else if ((X !== x0 || Y !== y0) && X > W - 90) Y = Math.min(H - 150, Y); drawBus(ctx, X, Y, { gone, size: 1.1, label, left: X > W * 0.7 }); }; // one out of the view shows at its edge, clear of the words there
    for (const o of outposts.drops) bus(o.x, o.z, true, 'Trojans got off here'); for (const o of outposts.buses) bus(o.state.x, o.state.z, false, 'Trojan bus');
  }
  // Keeps the elements that are already there, so a click or the focus is never lost while the news changes
  function sync(parent, items, create, update) {
    const old = new Map([...parent.children].map((e) => [e.dataset.key, e]));
    items.forEach((it, i) => { let e = old.get(it.key); if (e) old.delete(it.key); else { e = create(it); e.dataset.key = it.key; } update(e, it); if (parent.children[i] !== e) parent.insertBefore(e, parent.children[i] ?? null); });
    for (const e of old.values()) e.remove();
  }
  const pick = (s) => { sound.ui('choose'); chosen = { building: s, name: s.name }; picked = true; const x = px(s.place.x), y = pz(s.place.z); if (x < 30 || x > W - 30 || y < 45 || y > H - 30) moveTo(s.place.x, s.place.z); refresh(); };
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
      const s = o.structure; e.className = `${o.kind}${s === chosen.building ? ' on' : ''}`; pinTo(e, s); set($('b', e), o.count ? String(o.count) : ''); set(e.lastChild, s.name); e.setAttribute('aria-label', `${s.name}, ${o.left}% life, ${o.note}`); e.onclick = () => pick(s);
    });
    settle(); spread(); draw();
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
    $('#undeploy').hidden = back.deploy === 'choose'; input.value = ''; hover = null; say(''); zoom = 1; mid.x = VIEW.x; mid.z = VIEW.z; fingers.clear(); measure(); refresh(); lists.scrollTop = 0;
  }
  const say = (t) => { set($('#hover'), t); $('#hover').hidden = !t; };
  const spot = (e) => ({ x: mid.x + (e.offsetX - W / 2) / k, z: mid.z + (e.offsetY - H / 2) / k });
  const inRing = (f, x, z) => { let hit = false; for (let i = 0, j = f.length - 2; i < f.length; j = i, i += 2) if (f[i + 1] > z !== f[j + 1] > z && x < f[i] + ((z - f[i + 1]) * (f[j] - f[i])) / (f[j + 1] - f[i + 1])) hit = !hit; return hit; };
  const under = ({ x, z }) => structures.find((s) => s.footprint.some((f) => inRing(f, x, z))) ?? null;
  // Moving the map: drag it. Closer: scroll with a wheel or two fingers, pinch, or the buttons. It starts at the page's corner, so at() is a place on it
  const map = canvas.parentElement, fingers = new Map(); let dragged = false, wheel = { mouse: false, at: -1e9 }, pinch = 1;
  map.addEventListener('pointerdown', (e) => { if (e.button || e.target.closest('#zoom')) return; if (!fingers.size) dragged = false; fingers.set(e.pointerId, { ...at(e), from: at(e) }); });
  addEventListener('pointermove', (e) => {
    const f = fingers.get(e.pointerId); if (!f || now !== 'deploy') return; const p = at(e), other = [...fingers.values()].find((o) => o !== f);
    if (!dragged && !other && Math.hypot(p.x - f.from.x, p.y - f.from.y) < (e.pointerType === 'mouse' ? 4 : 9)) return; dragged = true; map.classList.add('held');
    if (other) { const was = Math.hypot(f.x - other.x, f.y - other.y), is = Math.hypot(p.x - other.x, p.y - other.y); pan((p.x - f.x) / 2, (p.y - f.y) / 2); if (was > 10 && is > 10) scale(is / was, (p.x + other.x) / 2, (p.y + other.y) / 2); } else pan(p.x - f.x, p.y - f.y);
    f.x = p.x; f.y = p.y;
  });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (e) => { fingers.delete(e.pointerId); if (!fingers.size) map.classList.remove('held'); });
  map.addEventListener('click', (e) => { if (dragged) { e.stopPropagation(); dragged = false; } }, true); // letting go of the map chooses nothing
  map.addEventListener('wheel', (e) => {
    e.preventDefault(); const p = at(e), t = performance.now(); if (e.ctrlKey) { scale(Math.exp(-Math.max(-50, Math.min(50, e.deltaY)) * 0.012), p.x, p.y); return; } // browsers report a pinch this way
    if (t - wheel.at > 250) wheel.mouse = !!e.deltaMode || (!e.deltaX && !!e.wheelDeltaY && Math.abs(e.wheelDeltaY + 3 * e.deltaY) > 1); wheel.at = t; // a trackpad reports exactly three to one
    if (!e.deltaY) return; scale(wheel.mouse ? (e.deltaY < 0 ? 1.18 : 1 / 1.18) : Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * 0.005), p.x, p.y);
  }, { passive: false });
  map.addEventListener('gesturestart', (e) => { e.preventDefault(); pinch = 1; }); map.addEventListener('gesturechange', (e) => { e.preventDefault(); if (fingers.size) return; const p = at(e); scale(e.scale / pinch, p.x, p.y); pinch = e.scale; }); // Safari's own way for a trackpad
  $('#closer').onclick = () => scale(1.6); $('#wider').onclick = () => scale(1 / 1.6);
  canvas.onmousemove = (e) => { if (fingers.size) return; const s = under(spot(e)); if (s !== hover) { hover = s; say(s?.name ?? ''); draw(); } };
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
  return { open, back() { open(back[now]); }, get now() { return now; }, update(dt) { if (now !== 'deploy') return; if ((since += dt) > 0.4) { since = 0; refresh(); } else if (moving) settle(); else if (outposts.buses.length) draw(); } };
}
