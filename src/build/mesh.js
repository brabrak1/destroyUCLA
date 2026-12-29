// Collects one structure's triangles: position, normal, colour, facade coordinates and surface kind.
// Works with the landmark kit (kit.js), whose layers are thin views onto one collector,
// so a landmark costs no extra draw calls.
import * as THREE from 'three';

// What the building shader draws on a surface (render/materials.js). 10 and up are facade styles.
export const KIND = { plain: 0, brick: 1, stone: 2, tile: 3, gravel: 4, glass: 5, facade: 10 };
const col = (hex) => new THREE.Color(hex);
const LAYERS = {
  brick: [KIND.brick, col('#B0705A')], stone: [KIND.stone, col('#DCCDB2')], roof: [KIND.tile, col('#B4603F')], concrete: [KIND.stone, col('#C9C3B8')], gravel: [KIND.gravel, col('#A9A398')],
};

export class StructureMesh {
  constructor() {
    this.position = []; this.normal = []; this.color = []; this.face = []; this.kind = []; this.signs = [];
    this.layers = { signs: this.signs };
    for (const [name, [kind, color]] of Object.entries(LAYERS)) { const l = { color, triangle: (a, b, c, x, y, z) => this.triangle(a, b, c, x, y, z, kind, l.color) }; this.layers[name] = l; }
    const d = { color: col('#ffffff'), triangle: (a, b, c, x, y, z) => this.triangle(a, b, c, x, y, z, KIND.plain, d.color) }; this.layers.detail = d;
  }
  // Corners [x, y, z, u, v]; turned to face (fx, fy, fz). size: [length, height] of a facade wall
  triangle(a, b, c, fx, fy, fz, kind, color, size = null) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz);
    if (l < 1e-9) return;
    nx /= l; ny /= l; nz /= l; const flip = nx * fx + ny * fy + nz * fz < 0; if (flip) { nx = -nx; ny = -ny; nz = -nz; }
    for (const p of flip ? [a, c, b] : [a, b, c]) {
      this.position.push(p[0], p[1], p[2]); this.normal.push(nx, ny, nz); this.color.push(color.r, color.g, color.b);
      this.face.push(p[3] ?? 0, p[4] ?? 0, size ? size[0] : 0, size ? size[1] : 0); this.kind.push(kind);
    }
  }
  quad(a, b, c, d, f, kind, color, size) { this.triangle(a, b, c, ...f, kind, color, size); this.triangle(a, c, d, ...f, kind, color, size); }
}
