// Real ground heights: USGS 3DEP bare earth on a 1 m grid (see pipeline/process.py).
import { unpack } from './unpack.js';

export async function decodeTerrain(gz, info, extent) {
  const raw = new Uint8Array(await unpack(gz));
  const { width: W, height: H, min } = info, n = W * H, h = new Float32Array(n);
  for (let j = 0, k = 0; j < H; j++) {
    let v = 0;
    for (let i = 0; i < W; i++, k++) { v += ((raw[k] | (raw[k + n] << 8)) << 16) >> 16; h[k] = v / 100 + min; }
  }
  return createTerrain(h, W, H, extent[0], extent[1]);
}

export function createTerrain(h, W, H, x0, z0) {
  function heightAt(x, z) {
    let fx = x - x0, fz = z - z0;
    fx = fx < 0 ? 0 : fx > W - 1.001 ? W - 1.001 : fx; fz = fz < 0 ? 0 : fz > H - 1.001 ? H - 1.001 : fz;
    const i = fx | 0, j = fz | 0, a = fx - i, b = fz - j, k = j * W + i;
    return (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + W] * (1 - a) + h[k + W + 1] * a) * b;
  }
  // First ground hit along a unit ray, as a distance (Infinity = none)
  function raycast(o, d, max) {
    let last = 0;
    for (let t = 0; t <= max; t += t < 40 ? 0.5 : 2) {
      if (o.y + d.y * t < heightAt(o.x + d.x * t, o.z + d.z * t)) {
        let a = last, b = t;
        for (let k = 0; k < 10; k++) { const m = (a + b) / 2; if (o.y + d.y * m < heightAt(o.x + d.x * m, o.z + d.z * m)) b = m; else a = m; }
        return b;
      }
      last = t;
    }
    return Infinity;
  }
  return { heights: h, W, H, x0, z0, heightAt, raycast };
}
