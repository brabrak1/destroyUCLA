// What the GPU knows about broken cells: one byte a cell in a shared texture, filled in only for
// structures that have been damaged, and a small table that says where each structure's cells are.
import * as THREE from 'three';

export const ATLAS_W = 2048, ATLAS_H = 2560; // texels of four cells each: room for every cell on campus at once
const ROW = ATLAS_W * 4;

export function createCellsTexture(count, events) {
  const data = new Uint8Array(ROW * ATLAS_H), cells = new THREE.DataTexture(data, ATLAS_W, ATLAS_H, THREE.RGBAIntegerFormat, THREE.UnsignedByteType);
  cells.internalFormat = 'RGBA8UI'; cells.needsUpdate = true;
  const info = new Float32Array(count * 3 * 4), table = new THREE.DataTexture(info, 3, count, THREE.RGBAFormat, THREE.FloatType); table.needsUpdate = true;
  let used = 0, dirty = new Set();

  function admit(s) { // first damage: copy the structure's cells in
    const g = s.grid; if (g.offset >= 0) return;
    if (used + g.n > data.length) { console.warn('cell texture full: damage to', s.name, 'will not be drawn'); return; }
    g.offset = used; used += g.n; data.set(g.hp, g.offset);
    info.set([g.cx, g.cz, g.ca, g.sa, g.u0, g.v0, g.y0, g.c, g.nu, g.nv, g.ny, g.offset + 1], s.index * 12); table.needsUpdate = true;
    for (let r = Math.floor(g.offset / ROW); r <= Math.floor((g.offset + g.n - 1) / ROW); r++) dirty.add(r);
  }
  events.on('cells', ({ structure: s, broken, rebuilt, hurt }) => {
    admit(s); const g = s.grid; if (g.offset < 0) return;
    for (const list of [broken, rebuilt, hurt]) for (const k of list) { data[g.offset + k] = g.hp[k]; dirty.add(Math.floor((g.offset + k) / ROW)); }
  });
  function flush() { // upload only the rows that changed
    if (!dirty.size) return;
    if (dirty.size < 600) for (const r of dirty) cells.addUpdateRange(r * ROW, ROW); // more than that: send it all
    dirty.clear();
    cells.needsUpdate = true;
  }
  return { cells, table, flush, get used() { return used / data.length; } };
}
