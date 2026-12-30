// The full-page screens: welcome, deploy and pause. One is open at a time; 'play' means none is.
const $ = (q, r = document) => r.querySelector(q);
const CONTROLS = [['W A S D', 'Move, Shift to run, Space to jump'], ['Mouse', 'Aim, hold the button to use a tool'], ['1 2 3', 'Choose a tool'], ['J', 'Jetpack on or off. In the air: Space up, C down, Shift fast'], ['F', 'Kick a rival'], ['M', 'Deploy somewhere else'], ['T', 'Switch sides'], ['L', 'Building names on or off'], ['Esc', 'Pause']];

// deploy({ team, building } or { team, x, z }) puts the player there; openAt(x, z) is the nearest open ground or null
export function createScreens({ data, structures, aerial, openAt, nearest, team, deploy, changed }) {
  const pages = { welcome: $('#welcome'), deploy: $('#deploy'), pause: $('#pause') }; let now = 'welcome', back = 'welcome';
  function open(name) {
    if (name === 'deploy' && now !== 'deploy') { back = now; side = team(); input.value = ''; fill(); draw(); }
    now = name; for (const [k, el] of Object.entries(pages)) el.hidden = k !== name;
    if (name === 'play') document.activeElement?.blur(); else $(name === 'deploy' ? '#go' : 'button', pages[name])?.focus();
    changed(name);
  }
  for (const dl of document.querySelectorAll('.controls')) for (const [key, what] of CONTROLS) { const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = key; b.textContent = what; dl.append(a, b); }

  // ---- deploy: a map to click, and the same places as a list
  const page = pages.deploy, canvas = $('canvas', page), ctx = canvas.getContext('2d'), input = $('input', page), ul = $('ul', page), [x0, z0, x1, z1] = data.extent, W = canvas.width = 1400, H = canvas.height = Math.round((W * (z1 - z0)) / (x1 - x0));
  const px = (x) => ((x - x0) / (x1 - x0)) * W, pz = (z) => ((z - z0) / (z1 - z0)) * H;
  const byName = new Map(); for (const s of structures) if (s.nameSource !== 'generated' && !(byName.get(s.name)?.area >= s.area)) byName.set(s.name, s); // one entry for a place mapped in several pieces
  const places = [...byName.values()].sort((a, b) => a.name.localeCompare(b.name)), START = { x: 3, z: 34, name: 'Royce Quad' };
  let side = 'usc', chosen = START, hover = null;

  const trace = (c, ring) => { for (let i = 0; i < ring.length; i += 2) c[i ? 'lineTo' : 'moveTo'](px(ring[i]), pz(ring[i + 1])); c.closePath(); };
  const base = Object.assign(document.createElement('canvas'), { width: W, height: H }); { // the parts that never change
    const c = base.getContext('2d'); c.drawImage(aerial, 0, 0, W, H); c.fillStyle = '#0c1622b8'; c.beginPath(); c.rect(0, 0, W, H); trace(c, data.boundary); c.fill('evenodd');
    c.strokeStyle = '#ffffffb0'; c.lineWidth = 1.2; c.beginPath(); for (const s of structures) for (const f of s.footprint) trace(c, f); c.stroke();
  }
  function draw() {
    ctx.drawImage(base, 0, 0);
    for (const [s, color] of [[hover, '#ffffff66'], [chosen.building, '#ffd100b0']]) if (s) { ctx.fillStyle = color; ctx.beginPath(); for (const f of s.footprint) trace(ctx, f); ctx.fill(); }
    const at = chosen.building?.place ?? chosen, x = px(at.x), y = pz(at.z);
    ctx.fillStyle = '#ffd100'; ctx.strokeStyle = '#0c1622'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 11, y - 22); ctx.arc(x, y - 27, 12, Math.PI * 0.85, Math.PI * 0.15); ctx.closePath(); ctx.fill(); ctx.stroke();
    $('#where').textContent = chosen.name; $('#hover').textContent = hover?.name ?? '\u00a0';
    for (const b of page.querySelectorAll('[data-team]')) b.setAttribute('aria-pressed', b.dataset.team === side);
    for (const b of ul.querySelectorAll('button')) b.setAttribute('aria-pressed', b.textContent === chosen.building?.name);
  }
  const pick = (s) => { chosen = { building: s, name: s.name }; draw(); };
  function fill() {
    const q = input.value.trim().toLowerCase(), found = places.filter((s) => s.name.toLowerCase().includes(q));
    ul.replaceChildren(...found.map((s) => { const li = document.createElement('li'), b = document.createElement('button'); b.textContent = s.name; b.onclick = () => pick(s); b.ondblclick = go; li.append(b); return li; }));
    if (!found.length) { const li = document.createElement('li'); li.textContent = 'No building by that name'; ul.append(li); } return found;
  }
  const spot = (e) => { const r = canvas.getBoundingClientRect(); return { x: x0 + ((e.clientX - r.left) / r.width) * (x1 - x0), z: z0 + ((e.clientY - r.top) / r.height) * (z1 - z0) }; };
  const inRing = (f, x, z) => { let hit = false; for (let i = 0, k = f.length - 2; i < f.length; k = i, i += 2) if (f[i + 1] > z !== f[k + 1] > z && x < f[i] + ((z - f[i + 1]) * (f[k] - f[i])) / (f[k + 1] - f[i + 1])) hit = !hit; return hit; };
  const under = ({ x, z }) => structures.find((s) => s.footprint.some((f) => inRing(f, x, z))) ?? null;
  canvas.onmousemove = (e) => { const s = under(spot(e)); if (s !== hover) { hover = s; draw(); } };
  canvas.onmouseleave = () => { hover = null; draw(); };
  canvas.onclick = (e) => {
    const p = spot(e), s = under(p); if (s) return pick(s);
    const q = openAt(p.x, p.z); if (!q) { $('#where').textContent = 'That is outside the campus'; return; }
    const by = nearest(q.x, q.z, 80); chosen = { ...q, name: by ? `Open ground by ${by.name}` : 'Open ground' }; draw();
  };
  canvas.ondblclick = () => go();
  function go() { deploy({ team: side, ...chosen }); open('play'); }
  input.oninput = () => { fill(); draw(); };
  input.onkeydown = (e) => { if (e.key !== 'Enter') return; const [s] = fill(); if (s) { pick(s); go(); } };
  for (const b of page.querySelectorAll('[data-team]')) b.onclick = () => { side = b.dataset.team; draw(); };
  $('#go').onclick = go; $('#back').onclick = () => open(back);
  $('#start').onclick = () => open('deploy'); $('#resume').onclick = () => open('play'); $('#redeploy').onclick = () => open('deploy');
  page.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); open(back); } }); // or the game would take the same key press as a pause
  return { open, get now() { return now; } };
}
