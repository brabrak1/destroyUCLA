// Landmarks that are not buildings: Janss Steps, Bruin Plaza with the Bruin Bear, and Shapiro Fountain.
// Each returns a structure definition like the surveyed buildings', plus how to draw it.
import * as THREE from 'three';
import { KIND } from '../mesh.js';
import { Builder, circle } from '../kit.js';

const BRICK = new THREE.Color('#A8644F'), PALE = new THREE.Color('#D8CDB9'), EDGE = new THREE.Color('#C9BCA6');
const rect = (x0, x1, z0, z1) => [x0, z0, x1, z0, x1, z1, x0, z1];
const base = (id, name, x, z, y, footprint, extra) => ({ id, name, nameSource: 'osm', landmark: true, walkable: true, center: [x, z], angle: 0, base: y, groundHigh: y, top: y, heightSource: 'usgs-3dep', area: 0, footprint, parts: [], walls: [], ...extra });

// The three flights and their heights are the mapped stairs with 3DEP ground levels; 8.6 m wide from the aerial photo
export function janssSteps(data) {
  const flights = data.stairs.filter((s) => s.name === 'Janss Steps').map((s) => { const [x0, , x1] = [s.line[0], 0, s.line[s.line.length - 2]]; return x0 < x1 ? { x0, x1, y0: s.y0, y1: s.y1, z: s.line[1] } : { x0: x1, x1: x0, y0: s.y1, y1: s.y0, z: s.line[1] }; }).sort((a, b) => a.x0 - b.x0);
  if (!flights.length) return null;
  const first = flights[0], last = flights[flights.length - 1], z = first.z, W = 4.3;
  const def = base('place/janss-steps', 'Janss Steps', (first.x0 + last.x1) / 2, z, first.y0, [rect(first.x0 - 1, last.x1 + 1, z - W - 0.8, z + W + 0.8)], { top: last.y1 });
  def.draw = (mesh, terrain) => {
    const b = new Builder(mesh.layers, { x: 0, y: 0, z: 0, angle: 0 }, 0);
    const strip = (x0, x1, ya, yb, za, zb, c, k) => mesh.quad([x0, ya, za, za, x0], [x1, yb, za, za, x1], [x1, yb, zb, zb, x1], [x0, ya, zb, zb, x0], [0, 1, 0], k, c);
    flights.forEach((f, i) => {
      const n = Math.max(3, Math.round((f.y1 - f.y0) / 0.155)), run = (f.x1 - f.x0) / n, rise = (f.y1 - f.y0) / n;
      for (let s = 0; s < n; s++) {
        const x = f.x0 + s * run, y = f.y0 + (s + 1) * rise;
        strip(x, x + run, y, y, z - W, z + W, s % 2 ? PALE : EDGE, KIND.stone);
        mesh.quad([x, y - rise - 0.02, z - W, z - W, 0], [x, y - rise - 0.02, z + W, z + W, 0], [x, y, z + W, z + W, rise], [x, y, z - W, z - W, rise], [-1, 0, 0], KIND.brick, BRICK);
      }
      const next = flights[i + 1];
      if (next) { // brick landings with pale bands, never lower than the lawn beside them
        const m = Math.max(1, Math.round(next.x0 - f.x1)), l = (next.x0 - f.x1) / m, q = 6, h = (x, zz) => Math.max(f.y1 + ((next.y0 - f.y1) * (x - f.x1)) / (next.x0 - f.x1), terrain.heightAt(x, zz) + 0.07);
        for (let s = 0; s < m; s++) for (let j = 0; j < q; j++) {
          const xa = f.x1 + s * l, xb = xa + l, za = z - W + (j * 2 * W) / q, zb = za + (2 * W) / q, pale = s % 4 === 3;
          mesh.quad([xa, h(xa, za), za, za, xa], [xb, h(xb, za), za, za, xb], [xb, h(xb, zb), zb, zb, xb], [xa, h(xa, zb), zb, zb, xa], [0, 1, 0], pale ? KIND.stone : KIND.brick, pale ? PALE : BRICK);
        }
      }
    });
    // side walls stepping down the hill, with lamps' piers at each landing
    const y = (x) => { for (let i = 0; i < flights.length; i++) { const f = flights[i], g = flights[i + 1]; if (x <= f.x1) return f.y0 + ((f.y1 - f.y0) * Math.max(0, x - f.x0)) / (f.x1 - f.x0); if (g && x < g.x0) return f.y1 + ((g.y0 - f.y1) * (x - f.x1)) / (g.x0 - f.x1); } return last.y1; };
    for (const s of [-1, 1]) {
      const a = z + s * (W + 0.3);
      for (let x = first.x0; x < last.x1 - 0.1; x += 2) { const e = Math.min(last.x1, x + 2), top = y(e) + 0.55; b.box('brick', x, e, y(x) - 1.4, top, a - 0.28, a + 0.28); b.box('castStone', x, e, top, top + 0.14, a - 0.36, a + 0.36, { bottom: true }); }
      for (const f of flights) for (const x of [f.x0, f.x1]) { b.box('brick', x - 0.5, x + 0.5, y(x) - 1.4, y(x) + 1.35, a - 0.5, a + 0.5); b.box('castStone', x - 0.62, x + 0.62, y(x) + 1.35, y(x) + 1.6, a - 0.62, a + 0.62, { bottom: true }); }
    }
  };
  return def;
}

// The plaza floor follows the real ground; the star paving is drawn from the 2024 aerial photo by eye
export function bruinPlaza() {
  const cx = -238, cz = 153, R = 21, bear = { x: -264, z: 156 };
  const def = base('osm/way/44632480', 'Bruin Plaza', cx, cz, 0, [rect(cx - R, cx + R, cz - R + 4, cz + R - 4), rect(bear.x - 3, bear.x + 3, bear.z - 3, bear.z + 3)]);
  def.draw = (mesh, terrain) => {
    const step = 0.6, y = (x, z) => terrain.heightAt(x, z) + 0.07; let lo = Infinity;
    for (let x = cx - R; x < cx + R; x += step) for (let z = cz - R + 4; z < cz + R - 4; z += step) {
      const u = x + step / 2 - cx, v = z + step / 2 - cz, r = Math.hypot(u, v), a = Math.atan2(v, u), star = 11 + 3.2 * Math.cos(8 * a), grid = Math.abs(((u + 40) % 8) - 4) < 0.6 || Math.abs(((v + 40) % 8) - 4) < 0.6;
      const pale = r < 3 || Math.abs(r - star) < 0.7 || (r > 5 && r < 8 && Math.abs(Math.sin(4 * a)) < 0.22) || Math.abs(r - 5) < 0.4 || (r > 15 && grid), h = y(x, z); lo = Math.min(lo, h);
      mesh.quad([x, h, z, x, z], [x + step, y(x + step, z), z, x + step, z], [x + step, y(x + step, z + step), z + step, x + step, z + step], [x, y(x, z + step), z + step, x, z + step], [0, 1, 0], pale ? KIND.stone : KIND.brick, pale ? PALE : BRICK);
    }
    const b = new Builder(mesh.layers, { x: bear.x, y: terrain.heightAt(bear.x, bear.z), z: bear.z, angle: Math.PI / 2 }, 0);
    drawBear(b); def.base = lo; def.top = b.place.y + 3.2;
    for (const [px, pz] of [[-15, -12], [15, -12], [-15, 12], [15, 12]]) { // planters
      const q = new Builder(mesh.layers, { x: cx + px, y: terrain.heightAt(cx + px, cz + pz), z: cz + pz, angle: 0 }, 0);
      q.box('brick', -1.8, 1.8, -0.5, 0.6, -1.8, 1.8, { topLayer: 'castStone' }); q.box('hedge', -1.5, 1.5, 0.6, 1.2, -1.5, 1.5);
    }
  };
  return def;
}

function drawBear(b) { // a walking bear in bronze on a granite plinth, about 3 m long
  b.box('granite', -2.2, 2.2, -0.6, 0.75, -1.2, 1.2, { topLayer: 'paleGranite' }); b.box('darkStone', -2.4, 2.4, -0.6, 0.2, -1.4, 1.4);
  const oval = (x, y, ry, rz, n = 10) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [x, y + Math.sin(a) * ry, Math.cos(a) * rz]; });
  const body = [[-1.55, 1.95, 0.2, 0.22], [-1.4, 1.95, 0.5, 0.45], [-0.8, 2.0, 0.62, 0.55], [0, 1.98, 0.58, 0.55], [0.6, 2.1, 0.66, 0.56], [1.05, 2.12, 0.5, 0.42], [1.35, 2.1, 0.4, 0.36], [1.7, 2.02, 0.34, 0.32], [1.95, 1.92, 0.2, 0.19], [2.2, 1.86, 0.13, 0.13]];
  const skin = (p, q) => { const A = oval(...p), B = oval(...q); for (let i = 0; i < A.length; i++) { const j = (i + 1) % A.length, m = [0, (A[i][1] + A[j][1]) / 2 - p[1], (A[i][2] + A[j][2]) / 2]; b.quad('bronze', A[i], A[j], B[j], B[i], [(p[2] - q[2]) * 0.6, m[1], m[2]]); } };
  for (let i = 0; i + 1 < body.length; i++) skin(body[i], body[i + 1]);
  for (const [x, z, lean] of [[-1.15, 0.34, 0.25], [-0.85, -0.34, -0.2], [0.55, 0.36, -0.22], [0.9, -0.36, 0.28]]) { b.cylinder('bronze', x + lean * 0.5, z, 0.2, 0.75, 1.7, { sides: 8, r1: 0.27 }); b.box('bronze', x + lean * 0.5 - 0.2, x + lean * 0.5 + 0.34, 0.75, 0.92, z - 0.19, z + 0.19); }
  for (const z of [-0.24, 0.24]) b.cylinder('bronze', 1.45, z, 0.11, 2.36, 2.58, { sides: 6 });
}

export function shapiroFountain() {
  const x = -39, z = 17, R = 5.5, def = base('osm/way/44653986', 'Shapiro Fountain', x, z, 0, [circle(x, z, R + 0.6, 16).flat()]);
  def.draw = (mesh, terrain) => {
    const b = new Builder(mesh.layers, { x, y: terrain.heightAt(x, z), z, angle: 0 }, 0), rim = (r, y) => circle(0, 0, r, 24).map(([a, c]) => [a, y, c]);
    b.loft('castStone', rim(R + 0.5, -0.6), rim(R + 0.5, 0.65)); b.loft('castStone', rim(R + 0.5, 0.65), rim(R, 0.68));
    b.flat('water', circle(0, 0, R + 0.05, 24), 0.5); b.cylinder('castStone', 0, 0, 0.9, 0.2, 1.1, { sides: 12 }); b.cylinder('castStone', 0, 0, 1.7, 1.1, 1.3, { sides: 16 }); b.cylinder('water', 0, 0, 0.25, 1.3, 2.6, { sides: 8, r1: 0.08 });
    def.base = b.place.y; def.top = b.place.y + 2.6;
  };
  return def;
}
