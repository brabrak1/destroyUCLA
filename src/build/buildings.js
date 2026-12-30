// Draws a building from its surveyed footprint and roof levels (pipeline/process.py):
// every wall that stands above its neighbour, flat or tiled roofs, and pitched roofs where the lidar shows one.
import * as THREE from 'three';
import { KIND } from './mesh.js';
import { Builder } from './kit.js';
import { LOOKS } from './looks.js';
import { STYLES, STYLE_NAMES, styleFor, hash } from './styles.js';

export const localToWorld = (d) => { const c = Math.cos(d.angle), s = Math.sin(d.angle); return (u, v) => [d.center[0] + u * c - v * s, d.center[1] + u * s + v * c]; };
export const builderFor = (mesh, d, y = 0) => new Builder(mesh.layers, { x: d.center[0], y, z: d.center[1], angle: -d.angle }, 0);

function covers(d, p, x, z) { // is this spot under the roof part?
  const c = Math.cos(d.angle), s = Math.sin(d.angle), dx = x - d.center[0], dz = z - d.center[1], u = dx * c + dz * s, v = dz * c - dx * s; let inside = false;
  for (const r of p.rings) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > v !== r[j + 1] > v && u < r[i] + ((v - r[i + 1]) * (r[j] - r[i])) / (r[j + 1] - r[i + 1])) inside = !inside;
  return inside;
}

export function wallPieces(d) {
  const all = d.walls.map(([x0, z0, x1, z1, low, top, part, ccw]) => {
    const l = Math.hypot(x1 - x0, z1 - z0) || 1; let k = ccw ? 1 : -1;
    const side = (o) => covers(d, d.parts[part], (x0 + x1) / 2 + ((z1 - z0) / l) * k * o, (z0 + z1) / 2 - ((x1 - x0) / l) * k * o); if (side(0.15) && !side(-0.15)) k = -k; // a wall faces away from its own roof, also around a courtyard
    return { x0, z0, x1, z1, l, outside: low === null, low: low ?? d.base, top, part, n: [((z1 - z0) / l) * k, 0, (-(x1 - x0) / l) * k] };
  });
  // Walls between roof levels come in 1 m pieces: join the ones in line, so they are wide enough for windows
  const lines = new Map(), out = [];
  for (const w of all) {
    if (w.outside) { out.push(w); continue; }
    const tx = -w.n[2], tz = w.n[0], a = w.x0 * tx + w.z0 * tz, b = w.x1 * tx + w.z1 * tz, off = w.x0 * w.n[0] + w.z0 * w.n[2];
    const key = `${w.part}|${w.top}|${w.low}|${w.n[0].toFixed(1)}|${w.n[2].toFixed(1)}|${off.toFixed(1)}`;
    if (!lines.has(key)) lines.set(key, []); lines.get(key).push({ w, a: Math.min(a, b), b: Math.max(a, b), tx, tz, off });
  }
  for (const list of lines.values()) {
    list.sort((p, q) => p.a - q.a); let run = null;
    const end = () => { if (run) { const { w, tx, tz, off, a, b } = run, X = (t) => tx * t + w.n[0] * off, Z = (t) => tz * t + w.n[2] * off; out.push({ ...w, x0: X(a), z0: Z(a), x1: X(b), z1: Z(b), l: b - a }); } };
    for (const p of list) { if (run && p.a <= run.b + 0.05) run.b = Math.max(run.b, p.b); else { end(); run = { ...p }; } }
    end();
  }
  // Windows are laid out along the whole face, even where the roof below it steps up and down
  const faces = new Map();
  for (const w of out) {
    w.s0 = 0; w.runL = w.l; w.runLow = w.low; if (w.outside) continue;
    const tx = -w.n[2], tz = w.n[0]; w.a = Math.min(w.x0 * tx + w.z0 * tz, w.x1 * tx + w.z1 * tz);
    const key = `${w.part}|${w.n[0].toFixed(1)}|${w.n[2].toFixed(1)}|${(w.x0 * w.n[0] + w.z0 * w.n[2]).toFixed(1)}`; if (!faces.has(key)) faces.set(key, []); faces.get(key).push(w);
  }
  for (const list of faces.values()) {
    list.sort((p, q) => p.a - q.a); let run = [];
    const end = () => { if (!run.length) return; const a = run[0].a, L = Math.max(...run.map((w) => w.a + w.l)) - a, low = Math.min(...run.map((w) => w.low)); for (const w of run) { w.s0 = w.a - a; w.runL = L; w.runLow = low; } };
    for (const w of list) { if (run.length && w.a > Math.max(...run.map((q) => q.a + q.l)) + 0.05) { end(); run = []; } run.push(w); }
    end();
  }
  return out;
}

export function drawWalls(mesh, d, style, color, skip = () => false) {
  const kind = KIND.facade + STYLE_NAMES.indexOf(style);
  for (const w of wallPieces(d)) {
    if (skip(w)) continue;
    const y0 = w.outside ? w.low - 0.8 : w.low - 0.05, h = w.top - w.runLow, size = [w.runL, h], a = w.s0, b = a + w.l, v = y0 - w.runLow;
    mesh.quad([w.x0, y0, w.z0, a, v], [w.x1, y0, w.z1, b, v], [w.x1, w.top, w.z1, b, h], [w.x0, w.top, w.z0, a, h], w.n, kind, color, size);
  }
}

export function drawRoofs(mesh, d, skip = () => false) {
  const world = localToWorld(d), b = builderFor(mesh, d), look = LOOKS[d.id] ?? {};
  d.parts.forEach((p, i) => {
    if (skip(p, i)) return;
    const color = new THREE.Color().setRGB(p.color[0] / 255, p.color[1] / 255, p.color[2] / 255, THREE.SRGBColorSpace);
    const tile = look.tile ?? p.tile;
    if (look.roof) color.set(look.roof).multiplyScalar(0.96 + 0.08 * hash(`${d.id}${i}`)); else if (tile) color.lerp(new THREE.Color('#B4603F'), 0.45); else color.lerp(new THREE.Color('#A9A398'), 0.15);
    if (p.hip) { // measured eaves and ridge
      const [u0, v0, u1, v1] = p.hip.box; mesh.layers.roof.color = color;
      b.hipRoof(u0, u1, v0, v1, p.top - 0.05, p.hip.ridge - p.top, { overhang: 0.5, soffit: 'castStone', fascia: 0.2 });
    }
    const rings = p.rings.map((r) => { const o = []; for (let k = 0; k < r.length; k += 2) o.push(new THREE.Vector2(r[k], r[k + 1])); return o; });
    const all = rings.flat();
    for (const f of THREE.ShapeUtils.triangulateShape(rings[0], rings.slice(1))) {
      const q = f.map((k) => { const [x, z] = world(all[k].x, all[k].y); return [x, p.top, z, all[k].x, all[k].y]; });
      mesh.triangle(q[0], q[1], q[2], 0, 1, 0, tile ? KIND.tile : KIND.gravel, color);
    }
  });
}

export function buildGeneric(mesh, d) {
  const style = styleFor(d), s = STYLES[style], h = hash(d.name);
  const own = LOOKS[d.id]?.wall, color = own ? new THREE.Color(own) : new THREE.Color(s.walls[Math.floor(h * s.walls.length)]).multiplyScalar(0.94 + 0.12 * hash(d.id));
  drawWalls(mesh, d, style, color); drawRoofs(mesh, d);
}
