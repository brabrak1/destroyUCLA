// Loads the campus headlessly, for the checks.
import { readFileSync } from 'node:fs';
import { decodeTerrain } from '../src/sim/terrain.js';
import { createRegistry } from '../src/sim/structures.js';
import { buildCampus } from '../src/build/campus.js';
const f = (n) => readFileSync(new URL(`../public/data/${n}`, import.meta.url));
export async function loadWorld() {
  const data = JSON.parse(f('campus.json')), terrain = await decodeTerrain(f('terrain.bin'), data.terrain, data.extent);
  const registry = createRegistry(terrain), t = performance.now(), meshes = buildCampus(data, terrain, registry);
  return { data, terrain, registry, meshes, buildMs: performance.now() - t };
}
