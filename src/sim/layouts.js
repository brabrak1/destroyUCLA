import { KITS } from './kits/index.js';
// How the inside of a building with no plan of its own is divided, by kit. Metres:
//   storey: floor to floor. hall: corridor width, with rooms `deep` deep and `wide` wide on both sides of it
//   grid: no corridor, just square rooms this wide with doorways. posts: only columns, this far apart
//   most: the longest side of one furnished area. colours: floor, wall, and the band along the foot of each wall
const lin = (h) => [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v < 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }), done = new Map();
export function kitOf(name) { if (!KITS[name]) return null; if (!done.has(name)) { const k = KITS[name].layout; done.set(name, { ...k, floor: lin(k.floor), wall: lin(k.wall), band: lin(k.band) }); } return done.get(name); }

// (iu, iv, iy) => 0 air, 1 floor, 2 wall, for a grid of cells. from: the row of the ground floor
export function layout(kit, { nu, nv, ny, c, from = 0 }) {
  const cells = (m, least = 1) => Math.max(least, Math.round(m / c)), storey = cells(kit.storey && ny * c >= 9 ? kit.storey : 4, 3), mod = (a, n) => ((a % n) + n) % n, floor = (iy) => iy === 0 || mod(iy - from, storey) === 0;
  if (kit.posts) { const p = cells(kit.posts); return (iu, iv, iy) => (floor(iy) ? 1 : iu % p === 0 && iv % p === 0 ? 2 : 0); }
  if (kit.grid) { const r = cells(kit.grid); return (iu, iv, iy) => (floor(iy) ? 1 : (iu % r === 0 && (iv + 2) % r > 1) || (iv % r === 0 && (iu + 2) % r > 1) ? 2 : 0); }
  const H = cells(kit.hall, 2), D = cells(kit.deep, 3), W = cells(kit.wide, 4) + 1, period = H + 2 * D + 3, long = nu >= nv, mid = Math.floor((long ? nv : nu) / 2) - (H >> 1); // the corridor runs along the middle of the longer way
  return (iu, iv, iy) => {
    if (floor(iy)) return 1; const a = mod(long ? iu : iv, W), b = mod((long ? iv : iu) - mid, period);
    if (b < H) return 0; if (b === H || b === period - 1) return a === W >> 1 ? 0 : 2; // a door for each room
    return b === H + 1 + D || a === 0 ? 2 : 0;
  };
}
