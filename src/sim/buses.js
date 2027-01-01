// The Trojans come by bus: it drives along the edge of campus, lets its raiders out and drives on. More follow while there are seats to fill, see BUSES.
// Event: 'bus' { x, z, angle, riders } one is on its way: it stops at x, z after BUSES.drive seconds, heading along angle
import { BUSES } from '../config.js';

export function createBuses({ registry, terrain, paths, inside, events, random = Math.random }) {
  const stops = [], due = []; let on = false, clock = 0, next = 0, first = false, turn = 0;
  // Whether a bus can drive past here along a line: level, and nothing built on it
  function clear(x, z, tx, tz) {
    let last = terrain.heightAt(x - tx * BUSES.run, z - tz * BUSES.run);
    for (let u = -BUSES.run + 6; u <= BUSES.run; u += 6) { const px = x + tx * u, pz = z + tz * u, y = terrain.heightAt(px, pz); if (Math.abs(y - last) > 1 || registry.nearest(px, pz, 4)) return false; last = y; } return true;
  }
  // Near somebody on campus, or else the stop nearest to them
  function near(at) {
    for (let r = 25; r <= 145; r += 20) for (let i = 0; i < 10; i++) { const a = i * 0.628 + r, x = at.x + Math.cos(a) * r, z = at.z + Math.sin(a) * r; if (inside(x, z) && paths.joined(at.x, at.z, x, z)) for (let q = 0; q < 6; q++) { const angle = q * 0.524; if (clear(x, z, Math.sin(angle), Math.cos(angle))) return { x, z, angle }; } }
    return stops.reduce((a, p) => (!a || Math.hypot(p.x - at.x, p.z - at.z) < Math.hypot(a.x - at.x, a.z - at.z) ? p : a), null);
  }
  // The places along the edge
  function plan(boundary, from) {
    stops.length = 0; const pool = []; for (let i = 0, j = boundary.length - 2; i < boundary.length; j = i, i += 2) {
      const ax = boundary[j], az = boundary[j + 1], l = Math.hypot(boundary[i] - ax, boundary[i + 1] - az), tx = (boundary[i] - ax) / (l || 1), tz = (boundary[i + 1] - az) / (l || 1);
      for (let d = 0; d < l; d += 12) for (const side of [1, -1]) for (const off of [4, 10]) { const x = ax + tx * d - tz * side * off, z = az + tz * d + tx * side * off; if (!inside(x, z) || !paths.joined(from.x, from.z, x, z)) continue; if (clear(x, z, tx, tz)) pool.push({ x, z, angle: Math.atan2(tx, tz), d: Infinity }); } }
    let at = pool.reduce((a, p) => (!a || Math.hypot(p.x - from.x, p.z - from.z) > Math.hypot(a.x - from.x, a.z - from.z) ? p : a), null);
    while (at && stops.length < BUSES.stops) { stops.push(at); for (const p of pool) p.d = Math.min(p.d, Math.hypot(p.x - at.x, p.z - at.z)); at = pool.reduce((a, p) => (p.d > a.d ? p : a)); }
  }
  function send(waiting, s = stops[turn++ % (stops.length || 1)]) { // with raiders who are not there yet
    const riders = waiting.slice(0, BUSES.seats); if (!riders.length || !s) return;
    riders.forEach((npc, i) => { due.push({ npc, at: clock + BUSES.drive + 0.4 + i * 0.5, s }); npc.aboard = true; }); events.emit('bus', { x: s.x, z: s.z, angle: s.angle, riders: riders.length });
  }
  function start(go, raiders) { if (go === on) return; on = go; first = true; next = clock; for (let i = due.length - 1; i >= 0; i--) if (raiders.includes(due[i].npc)) due.splice(i, 1); if (stops.length) turn = Math.floor(random() * stops.length); for (const n of raiders) n.aboard = false; }
  function cancel(npc) { npc.aboard = false; const i = due.findIndex((o) => o.npc === npc); if (i >= 0) due.splice(i, 1); }
  function update(dt, raiders, off) { // off(npc, x, z): one gets out there
    clock += dt;
    if (on && clock >= next && !raiders.every((n) => n.active || n.aboard)) { next = clock + BUSES.every; for (let i = first ? BUSES.first : 1; i > 0; i--) send(raiders.filter((n) => !n.active && !n.aboard)); first = false; }
    for (let i = due.length - 1; i >= 0; i--) if (clock >= due[i].at) { const [{ npc, s }] = due.splice(i, 1); npc.aboard = false; const side = inside(s.x + Math.cos(s.angle) * 12, s.z - Math.sin(s.angle) * 12) ? 1 : -1; off(npc, s.x + Math.cos(s.angle) * 3.2 * side + (random() - 0.5) * 2, s.z - Math.sin(s.angle) * 3.2 * side + (random() - 0.5) * 2); }
  }
  return { stops, plan, near, cancel, start, update, send, get on() { return on; } };
}
