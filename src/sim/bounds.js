// The playable area: the mapped campus outline plus a margin. Looked up on a 4 m grid.
const C = 4;
export function createBounds(data, margin = 25) {
  const [x0, z0, x1, z1] = data.extent, b = data.boundary, W = Math.ceil((x1 - x0) / C), H = Math.ceil((z1 - z0) / C), ok = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = x0 + (i + 0.5) * C, z = z0 + (j + 0.5) * C; let inside = false, d = Infinity;
    for (let k = 0, p = b.length - 2; k < b.length; p = k, k += 2) {
      const ax = b[p], az = b[p + 1], dx = b[k] - ax, dz = b[k + 1] - az, l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0;
      d = Math.min(d, (x - ax - t * dx) ** 2 + (z - az - t * dz) ** 2);
      if (az > z !== b[k + 1] > z && x < (dx * (z - az)) / dz + ax) inside = !inside;
    }
    ok[j * W + i] = inside || d < margin * margin ? 1 : 0;
  }
  return (x, z) => { const i = Math.floor((x - x0) / C), j = Math.floor((z - z0) / C); return i >= 0 && j >= 0 && i < W && j < H && ok[j * W + i] === 1; };
}
