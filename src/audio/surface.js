// What is underfoot: 'grass' on planted ground, 'path' on paving, roads, floors and roofs. Read once from the map that also colours the ground (green = planted).
export function createSurface(image, [x0, z0, x1, z1], terrain) {
  const w = Math.round(x1 - x0), h = Math.round(z1 - z0), c = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d', { willReadFrequently: true }); // one sample a metre
  c.drawImage(image, 0, 0, w, h); const rgba = c.getImageData(0, 0, w, h).data, green = new Uint8Array(w * h); for (let i = 0; i < green.length; i++) green[i] = rgba[i * 4 + 1] > 127 && rgba[i * 4 + 2] < 128 && rgba[i * 4] < 128;
  return ({ x, y, z }) => { const i = Math.floor(x - x0), j = Math.floor(z - z0); return i >= 0 && j >= 0 && i < w && j < h && green[j * w + i] && y < terrain.heightAt(x, z) + 0.35 ? 'grass' : 'path'; };
}
