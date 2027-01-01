// Moves one body: walking on real slopes, stairs and rubble, jumping, falling, and being flung by a kick.
import { PLAYER, JETPACK } from '../config.js';

export function createMover(collision, terrain, inside = () => true, solid = () => true) { // solid(structure): whether it stops even a bulldozer or a giant, which go through all others
  const s = { x: 0, y: 0, z: 0, vy: 0, vx: 0, vz: 0, kx: 0, kz: 0, grounded: true, moved: 0, flung: 0 };
  let body = null; // see SHOP in config.js

  function slide(dx, dz) {
    for (const [mx, mz] of [[dx, dz], [dx, 0], [0, dz]]) {
      if (!mx && !mz) continue;
      const low = s.grounded ? PLAYER.step : 0.05; // things no higher than a step are walked up, not into
      const to = body ? collision.resolve(s.x + mx, s.z + mz, body.radius, s.y + low, s.y + body.height, solid) : collision.resolve(s.x + mx, s.z + mz, PLAYER.radius, s.y + low, s.y + PLAYER.height);
      if (!inside(to.x, to.z)) continue;
      const run = Math.hypot(to.x - s.x, to.z - s.z), rise = terrain.heightAt(to.x, to.z) - s.y;
      if (!body && s.grounded && run > 1e-4 && rise > 0.05 && rise / run > PLAYER.maxClimb) continue; // too steep: a retaining wall
      s.x = to.x; s.z = to.z; return;
    }
  }

  // intent: { x, z } direction, speed, jump, body if you are more than a person; with a jetpack: fly, and lift = metres a second up or down
  function step(dt, intent) {
    body = intent.body ?? null; const x0 = s.x, z0 = s.z, l = Math.hypot(intent.x, intent.z) || 1;
    s.flung = Math.max(0, s.flung - dt); const fly = !!intent.fly; if (fly) s.grounded = false;
    const hold = s.flung > 0 ? 0 : 1, ease = Math.min(1, dt * (s.grounded ? 14 : fly ? 7 : 4));
    s.vx += ((intent.x / l) * intent.speed * hold - s.vx) * ease; s.vz += ((intent.z / l) * intent.speed * hold - s.vz) * ease;
    const drag = Math.exp(-dt * (s.grounded ? 5 : fly ? 3 : 0.5)); s.kx *= drag; s.kz *= drag; // the kick's push fades separately from walking
    if (intent.jump && s.grounded && hold) { s.vy = PLAYER.jump; s.grounded = false; }
    if (fly) s.vy += (intent.lift - s.vy) * ease;
    const dx = (s.vx + s.kx) * dt, dz = (s.vz + s.kz) * dt, n = Math.max(1, Math.ceil(Math.max(Math.hypot(dx, dz), Math.abs(s.vy) * dt) / 0.25)), h = dt / n;
    for (let i = 0; i < n; i++) {
      slide(dx / n, dz / n);
      const floor = collision.floorAt(s.x, s.z, s.y, s.grounded ? PLAYER.step : 0.1);
      if (s.grounded) {
        if (floor < s.y - 0.7) s.grounded = false; else { s.y = floor; s.vy = 0; }
      }
      if (!s.grounded) {
        s.y += s.vy * h; if (!fly) s.vy -= PLAYER.gravity * h; else s.y = Math.min(s.y, terrain.heightAt(s.x, s.z) + JETPACK.ceiling);
        if (s.vy > 0) { const c = collision.ceilingAt(s.x, s.z, s.y + PLAYER.height); if (s.y + PLAYER.height > c) { s.y = c - PLAYER.height; s.vy = 0; } }
        if (s.vy <= 0 && s.y <= floor) { s.y = floor; s.vy = 0; s.grounded = !fly; }
      }
    }
    s.moved = Math.hypot(s.x - x0, s.z - z0);
    return s;
  }
  function place(x, z, y = 1e4) { Object.assign(s, { x, z, vx: 0, vz: 0, kx: 0, kz: 0, vy: 0, flung: 0, grounded: true }); s.y = y < 1e4 ? y : collision.standAt(x, z); }
  function fling(dx, dz, push, lift) { const l = Math.hypot(dx, dz) || 1; s.kx = (dx / l) * push; s.kz = (dz / l) * push; s.vy = lift; s.grounded = false; s.flung = 1.1; }
  return { state: s, step, place, fling };
}
