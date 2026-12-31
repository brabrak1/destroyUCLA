// The letters over the Wasserman Football Center's door: anyone standing at them can press E to rearrange them, and again to put them back.
import { toLocal } from './voxels.js';

export const SIGN = { reach: 6.5, time: 1.7 }; // how close you must stand (metres), seconds the letters take
export function createSign({ registry, terrain, events }) {
  const building = registry.list.find((s) => s.sign); if (!building) return { building: null, near: () => false, use: () => false, update() {} };
  const { p, e, n, letters } = building.sign, at = (s, y, t = 0) => ({ x: p[0] + e[0] * s + n[0] * t, y, z: p[1] + e[1] * s + n[1] * t });
  const mid = at((letters[0].s + letters.at(-1).s) / 2, letters[0].y), sign = { building, letters, at, mid, swapped: false, clock: 0 }; // clock: 0 as built, SIGN.time rearranged
  // Whether the wall at a place on the sign still stands
  sign.holds = (s, y) => { const g = building.grid; if (!g) return true; const q = at(s, y, -0.2), [u, v] = toLocal(g, q.x, q.z), i = Math.floor((u - g.u0) / g.c), j = Math.floor((v - g.v0) / g.c), l = Math.floor((y - g.y0) / g.c); return i < 0 || j < 0 || l < 0 || i >= g.nu || j >= g.nv || g.hp[i + g.nu * j + g.layer * l] !== 1; };
  sign.whole = () => letters.every((c) => sign.holds(c.s, c.y));
  sign.near = (st) => { const dx = st.x - mid.x, dz = st.z - mid.z; return Math.hypot(dx, dz) < SIGN.reach && dx * n[0] + dz * n[1] > 0 && Math.abs(st.y - mid.y) < 5 && sign.whole(); };
  sign.use = (actor, st) => {
    if (!sign.near(st) || (sign.clock > 0 && sign.clock < SIGN.time)) return false;
    sign.swapped = !sign.swapped; events.emit('sign', { sign, swapped: sign.swapped, actor, at: mid }); return true;
  };
  sign.update = (dt) => { sign.clock = Math.max(0, Math.min(SIGN.time, sign.clock + (sign.swapped ? dt : -dt))); };
  sign.ground = (s, t) => { const q = at(s, 0, t); return terrain.heightAt(q.x, q.z); };
  return sign;
}
