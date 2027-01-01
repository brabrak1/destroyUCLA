// The round map in the corner, on computers: what is around you, with the way you look at the top.
import { VIEW, TONE, paintCampus, outline, drawCamp, drawBus } from './campus-map.js';
const RANGE = 170, DETAIL = 1.5, TEAM = { usc: '#ff5a4c', ucla: '#6cbcff' }; // RANGE: metres from you to its edge, DETAIL: pixels for each metre in the picture it turns

// people() -> [{ x, z, team }] without yourself
export function createMinimap({ data, structures, aerial, camps, outposts, situation, people }) {
  const root = document.querySelector('#mini'), canvas = root.querySelector('canvas'), c = canvas.getContext('2d'); let sheet = null, news = [], since = 1;
  const at = { W: VIEW.w * DETAIL, H: VIEW.h * DETAIL, k: DETAIL, px: (x) => (x - VIEW.x + VIEW.w / 2) * DETAIL, pz: (z) => (z - VIEW.z + VIEW.h / 2) * DETAIL };
  function update(dt, me, yaw) {
    const size = canvas.clientWidth; if (!size) return; const d = Math.min(devicePixelRatio, 2), px = Math.round(size * d); if (canvas.width !== px) canvas.width = canvas.height = px;
    if (!sheet) { sheet = document.createElement('canvas'); sheet.width = at.W; sheet.height = at.H; paintCampus(sheet.getContext('2d'), { data, structures, aerial }, at); }
    if ((since += dt) > 0.5) { since = 0; news = situation.read(); }
    const R = size / 2, k = R / RANGE, m = k / DETAIL, sin = Math.sin(yaw), cos = Math.cos(yaw), spot = (x, z) => { const dx = (x - me.x) * k, dz = (z - me.z) * k; return [dx * cos - dz * sin, dx * sin + dz * cos]; }, edge = (x, z, pad) => { const [a, b] = spot(x, z), l = Math.hypot(a, b), f = Math.min(1, (R - pad) / (l || 1)); return [a * f, b * f]; };
    c.setTransform(d, 0, 0, d, px / 2, px / 2); c.fillStyle = '#0c0d10'; c.fillRect(-R, -R, size, size);
    c.save(); c.rotate(yaw); c.scale(m, m); c.translate(-at.px(me.x), -at.pz(me.z)); c.drawImage(sheet, 0, 0); for (const o of news) outline(c, o.structure, at, TONE[o.kind]); c.restore();
    for (const o of camps) { const [x, y] = spot(o.x, o.z); if (Math.hypot(x, y) < R) drawCamp(c, x, y, o.down, 0.8); }
    for (const p of people()) { const [x, y] = spot(p.x, p.z); if (Math.hypot(x, y) > R) continue; c.fillStyle = TEAM[p.team]; c.strokeStyle = '#0b0709'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, 3.6, 0, 7); c.fill(); c.stroke(); }
    for (const o of outposts.drops) drawBus(c, ...edge(o.x, o.z, 17), { gone: true, size: 0.55 }); for (const o of outposts.buses) drawBus(c, ...edge(o.state.x, o.state.z, 17), { size: 0.7 }); // a bus far off shows at the edge, on its side
    c.fillStyle = '#ffd100'; c.strokeStyle = '#0b0709'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -9); c.lineTo(6.5, 7); c.lineTo(0, 3.5); c.lineTo(-6.5, 7); c.closePath(); c.stroke(); c.fill(); // you
    const n = R - 11; c.fillStyle = '#fff'; c.font = '700 14px "Barlow Condensed", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 4; c.strokeStyle = '#0b0709'; c.strokeText('N', sin * n, -cos * n); c.fillText('N', sin * n, -cos * n);
  }
  return { update };
}
