// The view while you repair: the camera pulls back until the whole building is in the picture, then moves in on the work, follows it and swings round it, shows the whole building again once it is done, and comes back when you stop.
import * as THREE from 'three';
import { toWorld, cellCenter } from '../sim/voxels.js';

const OUT = 1.1, BACK = 0.7, WIDE = 1.8, NEAR = 0.66, SWING = 0.6; // seconds out, back, and before it moves in; how close it goes; radians to each side
const smooth = (t) => t * t * (3 - 2 * t);

export function createSiteCamera(camera, collision, terrain, events) {
  let on = null, blend = 0, angle = 0, rise = 0, away = 0, age = 0, zoom = 1, over = 0, looked = 0, blocked = false, done = false, back = BACK, reach = 1, turn = 1; const work = new THREE.Vector3(), look = new THREE.Vector3(); const mid = new THREE.Vector3(), at = new THREE.Vector3(), dir = new THREE.Vector3(), view = new THREE.Object3D(), home = new THREE.Vector3(), homeTurn = new THREE.Quaternion();
  const place = (a, h, out, from = mid, far = away) => out.set(from.x + Math.cos(a) * Math.cos(h) * far, from.y + Math.sin(h) * far, from.z + Math.sin(a) * Math.cos(h) * far);
  events.on('placing', ({ structure: s, cells }) => { // where the work is now
    if (s !== on) return; let x = 0, y = 0, z = 0, n = 0; for (let i = 0; i < cells.length; i += Math.max(1, cells.length >> 3)) { const c = cellCenter(s.grid, cells[i]); x += c.x; y += c.y; z += c.z; n++; } work.lerp(at.set(x / n, y / n, z / n), 0.25);
  });
  events.on('spray', ({ structure, point }) => { if (structure === on) work.lerp(at.set(point.x, point.y, point.z), 0.05); });

  function hurtSide(s) { // which way the damage lies from the middle, 0 to 1 strong
    const g = s.grid; let u = 0, v = 0, n = 0; if (!g) return [0, 0];
    for (let k = 0; k < g.n; k++) if (g.hp[k] === 1) { const r = k % g.layer; u += r % g.nu; v += (r / g.nu) | 0; n++; }
    if (!n) return [0, 0]; const [x, z] = toWorld(g, g.u0 + (u / n + 0.5) * g.c, g.v0 + (v / n + 0.5) * g.c), R = Math.hypot(s.box.x1 - s.box.x0, s.box.z1 - s.box.z0) / 4;
    return [Math.max(-1, Math.min(1, (x - mid.x) / R)), Math.max(-1, Math.min(1, (z - mid.z) / R))];
  }
  function start(s, from) {
    on = s; age = 0; const B = s.box, base = Math.max(B.y0, s.place.y - 2); mid.set((B.x0 + B.x1) / 2, base + (B.y1 - base) * 0.42, (B.z0 + B.z1) / 2);
    const half = THREE.MathUtils.degToRad(camera.fov) / 2, wide = Math.atan(Math.tan(half) * camera.aspect), R = Math.hypot(B.x1 - B.x0, B.z1 - B.z0) / 2;
    reach = R; away = Math.max(18, (R * 0.85) / Math.sin(wide), ((B.y1 - base) / 2 + R * 0.4) / Math.sin(half));
    const [hx, hz] = hurtSide(s), l = Math.hypot(from.x - mid.x, from.z - mid.z) || 1, wx = hx * 1.4 + (from.x - mid.x) / l, wz = hz * 1.4 + (from.z - mid.z) / l, w = Math.hypot(wx, wz) || 1; let best = -Infinity;
    for (let i = 0; i < 16; i++) for (const h of [0.5, 0.75, 1]) { // the side with the damage and you in it, unless something stands in the way
      const a = (i / 16) * Math.PI * 2; place(a, h, at); let score = (Math.cos(a) * wx + Math.sin(a) * wz) / w - h * 0.5; if (at.y < terrain.heightAt(at.x, at.z) + 3) score -= 4;
      for (const [x, z] of [[0, 0], [R * 0.6, 0], [-R * 0.6, 0], [0, R * 0.6], [0, -R * 0.6]]) { dir.set(mid.x + x - at.x, mid.y - at.y, mid.z + z - at.z); const d = dir.length(), hit = collision.raycast(at, dir.divideScalar(d), d); if (hit && hit.structure !== s && hit.t < d - 2) score -= x || z ? 0.35 : 0.9; }
      if (score > best) { best = score; angle = a; rise = h; }
    }
    if (!blend) look.copy(mid); work.copy(mid); zoom = 1; over = 0; looked = 0; blocked = false; done = false; turn = Math.random() < 0.5 ? -1 : 1;
  }
  // Call after the ordinary view has been set. Returns how far out it is, 0 to 1
  function update(dt) {
    blend = Math.max(0, Math.min(1, blend + (on ? dt / OUT : -dt / back))); if (!blend) return 0; age += dt;
    home.copy(camera.position); homeTurn.copy(camera.quaternion); const t = smooth(blend);
    const close = age > WIDE && !done, ease = (rate) => 1 - Math.exp(-dt * rate);
    zoom += ((close ? NEAR + 0.07 * Math.sin(age * 0.5) : 1) - zoom) * ease(0.9); look.lerp(close ? at.lerpVectors(mid, work, 0.75) : mid, ease(1.3));
    const ox = work.x - mid.x, oz = work.z - mid.z; // go round to the side being worked on
    if (close && Math.hypot(ox, oz) > reach * 0.25) { let d = Math.atan2(oz, ox) - angle; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) > 0.5) angle += Math.sign(d) * Math.min(0.22, Math.abs(d) - 0.5) * dt; }
    const a = angle + turn * SWING * Math.sin(age * 0.3), h = rise + 0.1 * Math.sin(age * 0.42), far = away * zoom;
    if ((looked -= dt) < 0) { looked = 0.2; place(a, Math.min(1.25, h + over), at, look, far); dir.copy(look).sub(at); const d = dir.length(), hit = collision.raycast(at, dir.divideScalar(d), d); blocked = at.y < terrain.heightAt(at.x, at.z) + 4 || !!(hit && hit.structure !== on && hit.t < d - 2); }
    over = Math.max(0, Math.min(0.8, over + (blocked ? 0.5 : -0.06) * dt)); // something in the way: rise above it
    place(a, Math.min(1.25, h + over), view.position, look, far); view.position.y = Math.max(view.position.y, terrain.heightAt(view.position.x, view.position.z) + 3);
    camera.position.copy(view.position); camera.lookAt(look); view.quaternion.copy(camera.quaternion);
    camera.position.lerpVectors(home, view.position, t); camera.quaternion.slerpQuaternions(homeTurn, view.quaternion, t);
    return t;
  }
  return { start, stop(seconds = BACK) { if (on) back = seconds; on = null; }, finish() { done = true; }, update, mid, get on() { return on; }, get out() { return blend > 0; } };
}
