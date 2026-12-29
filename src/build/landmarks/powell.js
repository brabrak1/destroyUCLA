// Powell Library. From the 2023 lidar: octagonal tower centred at local (2.3, -22) to 31.7 m, wings to 18 m,
// a front range, two wings running south and the reading room between them. The front faces north (-z), to Royce.
import { circle, rectangle } from '../kit.js';
import { wall, banded, room, row, stripes } from '../kit-walls.js';
import { builderFor } from '../buildings.js';

const GROUND = -2;
const cream = { frame: 0.18, frameLayer: 'castStone', reveal: 'castStone' };
const upper = (n, l) => row(n, 0.8, l - 0.8, { y: 7.6, w: 1.7, h: 5.0, arch: 'round', depth: 0.4, bars: { across: 2, up: 4 }, ...cream });
const lower = (n, l) => row(n, 0.8, l - 0.8, { y: 1.8, w: 1.4, h: 3.0, depth: 0.3, bars: { across: 2, up: 3 }, ...cream });
const both = (l, n = Math.round(l / 3.4)) => [...upper(n, l), ...lower(n, l)];
const zones = [[GROUND, 1.2, 'stone'], [1.2, 6.2, 'brick'], [6.2, 6.7, 'stone'], [6.7, 13.9, 'brick'], [13.9, 14.8, 'stone']];

function ring(b, layer, cx, cz, r, y0, y1, openings, n = 8) { // a many-sided drum with openings in every face
  const p = circle(cx, cz, r, n, Math.PI / n);
  for (let i = 0; i < n; i++) { const a = p[i], q = p[(i + 1) % n]; wall(b, layer, a, q, y0, y1, openings ? openings(Math.hypot(a[0] - q[0], a[1] - q[1])) : []); }
}

export function buildPowell(mesh, d) {
  const b = builderFor(mesh, d), faces = (x0, x1, z0, z1, on) => {
    if (on.front) banded(b, zones, [x0, z1], [x1, z1], both(x1 - x0)); if (on.back) banded(b, zones, [x1, z0], [x0, z0], both(x1 - x0));
    if (on.right) banded(b, zones, [x1, z1], [x1, z0], both(z1 - z0)); if (on.left) banded(b, zones, [x0, z0], [x0, z1], both(z1 - z0));
  };
  // front range and wings, tiled roofs
  banded(b, zones, [33, -32.5], [9.5, -32.5], both(23.5)); banded(b, zones, [-5, -32.5], [-33.5, -32.5], both(28.5));
  faces(-33.5, 33, -32.5, -12.6, { right: true, left: true });
  faces(-33.5, -18, -12.6, 42.4, { front: true, left: true, right: true }); faces(18, 33, -12.6, 42.4, { front: true, left: true, right: true });
  b.hipRoof(-33.5, 33, -32.5, -12.6, 14.8, 3.4, { overhang: 0.9, soffit: 'castStone' });
  b.hipRoof(-33.5, -18, -16, 42.4, 14.8, 3.0, { overhang: 0.9, soffit: 'castStone' }); b.hipRoof(18, 33, -16, 42.4, 14.8, 3.0, { overhang: 0.9, soffit: 'castStone' });
  // reading room and stacks between the wings
  room(b, 'brick', -18, 18, -12.6, 19.5, GROUND, 13.2, { front: both(36, 9), left: false, right: false, back: false });
  b.flat('gravel', rectangle(-18, 18, -12.6, 19.5), 13.2);
  ring(b, 'brick', 1.5, 2, 9, 13.2, 17.4, (l) => row(2, 0.8, l - 0.8, { y: 14, w: 1.3, h: 2.6, arch: 'round', depth: 0.3, ...cream }));
  b.pyramid('roof', circle(1.5, 2, 9.7, 8, Math.PI / 8), 17.4, [1.5, 21, 2]); b.flat('castStone', circle(1.5, 2, 9.7, 8, Math.PI / 8), 17.38, -1);
  // the entrance: a tall block with a deep arched portal and slim corner turrets
  const x0 = -5, x1 = 9.5, z = -36.2, l = x1 - x0, door = { at: l / 2, y: 0.4, w: 5.2, h: 9.0, arch: 'round', depth: 1.8, fill: 'door', frame: 0.8, frameLayer: 'castStone', reveal: 'castStone', bars: { across: 4, up: 5 } };
  banded(b, [[GROUND, 10.6, 'brick'], [10.6, 11.2, 'stone'], [11.2, 17.6, 'brick'], [17.6, 18.6, 'stone']], [x1, z], [x0, z], [door, ...row(5, 1.6, l - 1.6, { y: 12.2, w: 1.3, h: 4.2, arch: 'round', depth: 0.4, bars: { across: 2, up: 3 }, ...cream })]);
  for (const [a, c] of [[[x0, z], [x0, -32.5]], [[x1, -32.5], [x1, z]]]) wall(b, 'brick', a, c, GROUND, 18.6, row(1, 0.3, 3.4, { y: 12.4, w: 1.2, h: 3.6, arch: 'round', depth: 0.3, ...cream }));
  wall(b, 'brick', [x0, -14], [x1, -14], 14.8, 18.6); wall(b, 'brick', [x0, -32.5], [x0, -14], 14, 18.6); wall(b, 'brick', [x1, -14], [x1, -32.5], 14, 18.6);
  b.flat('paving', rectangle(x0, x1, z, -14), 18.6);
  for (const x of [x0, x1]) {
    ring(b, 'brick', x, z, 1.35, GROUND, 20.6, (w) => row(1, 0.05, w - 0.05, { y: 16.4, w: 0.5, h: 2.6, arch: 'round', depth: 0.3, fill: 'shadow' }));
    b.prism('castStone', circle(x, z, 1.55, 8, Math.PI / 8), 20.2, 20.8); b.pyramid('roof', circle(x, z, 1.6, 8, Math.PI / 8), 20.8, [x, 23, z]);
  }
  // the octagonal tower
  const cx = 2.3, cz = -22, arches = (y, w, h, n) => (len) => row(n, 0.5, len - 0.5, { y, w, h, arch: 'round', depth: 0.6, bars: { across: 2, up: 3 }, ...cream });
  ring(b, 'brick', cx, cz, 8.6, 18.2, 22.4, arches(18.9, 1.1, 2.8, 3)); ring(b, 'stone', cx, cz, 8.8, 22.4, 23.0);
  ring(b, 'brick', cx, cz, 8.2, 23.0, 26.8, arches(23.5, 1.5, 2.7, 2)); b.prism('castStone', circle(cx, cz, 8.7, 8, Math.PI / 8), 26.6, 27.2);
  for (const [x, y] of circle(cx, cz, 8.5, 8, Math.PI / 8)) b.box('castStone', x - 0.35, x + 0.35, 18.4, 28.2, y - 0.35, y + 0.35);
  b.loft('roof', circle(cx, cz, 8.4, 8, Math.PI / 8).map(([x, y]) => [x, 27.2, y]), circle(cx, cz, 5.2, 8, Math.PI / 8).map(([x, y]) => [x, 29.6, y]));
  b.pyramid('roof', circle(cx, cz, 5.2, 8, Math.PI / 8), 29.6, [cx, 31.1, cz]); b.cylinder('castStone', cx, cz, 0.5, 30.6, 31.7, { sides: 8 });
  // steps up to the door
  for (let i = 0; i < 5; i++) b.box('stone', x0 + 1, x1 - 1, GROUND, 0.75 - i * 0.15, z - 1.2 - (i + 1) * 0.4, z - (i ? 1.2 + i * 0.4 : 0));
  stripes(b, 'castStone', [-33.5, -12.6], [-33.5, 42.4], [6.3], 0.3, []);
}
