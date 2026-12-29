// Makes structures' cells off the main thread, so walking up to a big building never stutters.
import { buildGrid } from './voxels.js';
import { createTerrain } from './terrain.js';
let terrain = null;
onmessage = ({ data }) => {
  if (data.heights) { terrain = createTerrain(data.heights, data.W, data.H, data.x0, data.z0); return; }
  const grid = buildGrid(data.structure, terrain);
  postMessage({ index: data.index, grid }, ['hp', 'color', 'clip', 'skin', 'inner', 'ground', 'anchors', 'segTotal', 'segAlive'].map((k) => grid[k].buffer));
};
