// UCLA cogeneration plant: a long red brick wall lifted off a cream plinth, tan louvred screens and boxes standing on it, two tall
// exhaust stacks over the boilers, a block of cooling towers with fans, and a dark metal hall with two high cabins along the north side.
// Sources and guesses: research/way-422876557.md. Local metres: u east, v south, y absolute. Heights read from the lidar.
import * as THREE from 'three';
import { KIND } from '../mesh.js';
import { STYLE_NAMES } from '../styles.js';
import { builderFor } from '../buildings.js';

const C = (h) => new THREE.Color(h), BRICK = C('#A9705D'), BUFF = C('#C19A75'), DUSK = C('#655854'), TAN = C('#B5A48A'), CREAM = C('#DDD3B8'), DARK = C('#4C5054'), SLATE = C('#5C6166'), GRAVEL = C('#A9A69C'), CAP = C('#8D857B'), PIPE = C('#CDBFA2'), STEEL = C('#8F8B82'), BLACK = C('#2C2D2F'), DOOR = C('#4C5A6B'), DRUM = C('#A7A08F'), SOFFIT = C('#6E6558');
// Lines of the 1 m blocks: u -70.02 + k, v -31.72 + k, y -27.92 + k. Walls stand 7 cm in front of the nearest one, on whichever side they face
const FOOT = -27.9, U = -70.02, V = -31.72, snap = (o, s) => (x) => o + Math.round(x - o - s * 0.07) + s * 0.07, W = snap(U, -1), E = snap(U, 1), N = snap(V, -1), S = snap(V, 1);
const LIFT = -23.9, BASE = -15.2, HALL = -9, e = E(68), w = -70, s = S(26.4), mid = -5; // underside of the brick, its flat roof, the north hall's roof; the brick block's walls and where the hall begins

export function buildCogen(mesh, d) {
  const b = builderFor(mesh, d), dir = (m) => [m[0] * b.cos + m[2] * b.sin, m[1], -m[0] * b.sin + m[2] * b.cos], style = (x) => KIND.facade + STYLE_NAMES.indexOf(x);
  const brick = [KIND.brick, BRICK], buff = [KIND.brick, BUFF], dusk = [KIND.brick, DUSK], louvre = [style('cogenLouvre'), TAN], dark = [style('cogenDark'), DARK], ribs = [style('cogenRibs'), PIPE], stone = (c) => [KIND.stone, c], joint = [KIND.plain, BLACK];
  const flat = (pts, y, color, kind = KIND.stone, up = 1) => { for (const f of THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(...p)), [])) mesh.triangle(...f.map((i) => b.corner([pts[i][0], y, pts[i][1], ...pts[i]])), 0, up, 0, kind, color); };
  const rect = (u0, u1, v0, v1) => [[u0, v0], [u0, v1], [u1, v1], [u1, v0]];
  // The wall from p to q, left to right as seen from outside. at(o, y, t): o along it, t out of it
  const plane = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), x = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], m = [-x[1], 0, x[0]]; return { l, n: m, at: (o, y, t = 0) => [p[0] + x[0] * o + m[0] * t, y, p[1] + x[1] * o + m[2] * t] }; };
  const quad = (F, pts, [kind, color], n = F.n) => { const f = kind >= KIND.facade; mesh.quad(...pts.map(([o, y, t = 0]) => b.corner([...F.at(o, y, t), f ? o + 50 : o, y + 60])), dir(n), kind, color, f ? [400, 240] : undefined); }; // facade patterns run on over a huge imaginary wall: no top or bottom course
  const piece = (F, s0, s1, y0, y1, look, t = 0) => { if (s1 - s0 > 0.01 && y1 - y0 > 0.01) quad(F, [[s0, y0, t], [s1, y0, t], [s1, y1, t], [s0, y1, t]], look); };
  const wall = (p, q, y0, y1, look, parts = []) => { // parts: [s0, s1, look, top, look above it]; without a top, over the full height
    const F = plane(p, q); let o = 0; for (const [a, z, own, h = y1, over] of parts.sort((m, n) => m[0] - n[0])) { piece(F, o, a, y0, y1, look); piece(F, a, z, y0, h, own); if (over) piece(F, a, z, h, y1, over); o = z; } piece(F, o, F.l, y0, y1, look); return F;
  };
  const prism = (pts, y0, y1, look, { top = look[1], bottom = null, kind = KIND.stone } = {}) => { pts.forEach((p, i) => wall(p, pts[(i + 1) % pts.length], y0, y1, look)); flat(pts, y1, top, kind); if (bottom) flat(pts, y0, bottom, KIND.stone, -1); };
  // An upright slab in the u-y plane with a sloping edge: corners [u, y] anticlockwise as seen from the south
  const slab = (pts, v0, v1, look) => {
    const F = plane([0, v1], [1, v1]), B = plane([0, v0], [1, v0]);
    for (const [P, k] of [[F, 1], [B, -1]]) for (const f of THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(...p)), [])) mesh.triangle(...f.map((i) => b.corner([...P.at(...pts[i]), pts[i][0] + 100, pts[i][1] + 60])), ...dir([0, 0, k]), look[0], look[1], [400, 240]);
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], n = [q[1] - p[1], p[0] - q[0]]; if (n[1] < -0.01 && n[0] === 0) return; mesh.quad(...[[p, v1], [p, v0], [q, v0], [q, v1]].map(([c, v]) => b.corner([c[0], c[1], v, v + 100, c[1] + 60])), dir([n[0], n[1], 0]), look[0], look[1], [400, 240]); });
  };
  const drum = (cu, cv, r, y0, y1, color, { top = color, sides = 12, tip = r } = {}) => { const ring = (q) => Array.from({ length: sides }, (_, i) => { const a = -((i + 0.5) * 2 * Math.PI) / sides; return [cu + Math.cos(a) * q, cv + Math.sin(a) * q]; }), A = ring(r), B = ring(tip); A.forEach((p, i) => { const j = (i + 1) % sides; mesh.quad(b.corner([p[0], y0, p[1], i, 0]), b.corner([A[j][0], y0, A[j][1], i + 1, 0]), b.corner([B[j][0], y1, B[j][1], i + 1, y1 - y0]), b.corner([B[i][0], y1, B[i][1], i, y1 - y0]), dir([p[0] + A[j][0] - 2 * cu, 0, p[1] + A[j][1] - 2 * cv]), KIND.stone, color); }); flat(B, y1, top); };

  // ---- the long brick block: brick standing out over a cream plinth, split by dark joints, with doors in between
  const SW = [w, s], SE = [e, s], NE = [e, mid], gates = [[-52, -48], [-25, -21], [-2, 2], [23, 26], [57, 61]], o = (u) => u - w;
  const F = wall(SW, SE, LIFT, BASE, brick, [...gates.flatMap(([a, z]) => [[o(a), o(a) + 0.25, joint], [o(a) + 0.25, o(z), [style('cogenRibs'), DOOR], -18.6, dusk]]), ...[-61, -40, -31, -11, 9, 16.5, 33, 41, 49].map((u) => [o(u) - 0.1, o(u) + 0.1, joint])]);
  const i = 1, G = wall(SE, NE, LIFT, BASE, brick, [[14.8, 15.1, joint], [24.4, 30.4, dusk, -17.2, brick]]); // the plinth stands one block back
  wall([w, s - i], [e - i, s - i], FOOT, LIFT, stone(CREAM), gates.map(([a, z]) => [o(a), o(z), stone(DOOR)])); wall([e - i, s - i], [e - i, mid], FOOT, LIFT, stone(CREAM)); flat([[w, s - i], [w, s], [e, s], [e, mid], [e - i, mid], [e - i, s - i]], LIFT, SOFFIT, KIND.stone, -1);
  wall([w, mid], [w, s], LIFT, BASE, brick); wall([w, mid], [w, s - i], FOOT, LIFT, stone(CREAM)); flat(rect(w, e, mid, s), BASE, GRAVEL, KIND.gravel);
  for (const u of [-61, -31, 16.5, 41]) { const P = (k, y) => b.corner([...F.at(o(u) + k, y, 0.008), k, y]); mesh.triangle(P(0.1, LIFT + 2), P(1.7, BASE), P(0.1, BASE), ...dir(F.n), KIND.brick, DUSK); } // dark brick wedges
  for (const u of [-47, -20, 3, 50.5]) { // brick panels leaning out towards the street
    const a = o(u), z = a + 6, T = 1.3, y0 = LIFT + 1, y1 = -17; quad(F, [[a, y0, 0.008], [z, y0, 0.008], [z, y1, T], [a, y1, T]], brick, [F.n[0], -0.2, F.n[2]]); quad(F, [[a, y1, 0], [z, y1, 0], [z, y1, T], [a, y1, T]], stone(CAP), [0, 1, 0]);
    for (const [q, k] of [[a, -1], [z, 1]]) mesh.triangle(b.corner([...F.at(q, y0, 0), 0, y0]), b.corner([...F.at(q, y1, 0), 0, y1]), b.corner([...F.at(q, y1, T), T, y1]), ...dir([k, 0, 0]), KIND.brick, DUSK);
  }

  // ---- louvred screens and boxes on top of it
  slab([[61.5, BASE], [e, BASE], [e, -3.3], [64.6, -3.3]], N(10.8), s, louvre); for (const [a, z, y] of [[0, 0.35, 0], [15.2, 15.55, 0]]) piece(G, a, z, BASE, -3.2, stone(PIPE), 0.09);
  slab([[35, BASE], [43.4, BASE], [42.6, -3.2], [36.4, -3.2]], s - 1.1, s, louvre); slab([[14.5, BASE], [32.5, BASE], [32.5, -1.6], [28.4, -1.6]], s - 1.1, s, louvre);
  slab([[-68, BASE], [-34.5, BASE], [-34.5, -3.3], [-68, -3.3]], s - 1.1, s, louvre); prism(rect(W(-69), W(-69) + 1.1, 16.6, s - 1.1), BASE, -3.3, louvre, { top: CAP }); slab([[-1, BASE], [13, BASE], [13, -7], [-1, -3.4]], 22.4, 23.5, louvre);

  // ---- boilers and stacks: two lines side by side
  for (const v of [13.5, 21.8]) {
    prism(rect(33, 43, v - 2.6, v + 2.6), BASE, -1, ribs, { top: STEEL }); prism(rect(43, 49, v - 1.9, v + 1.9), BASE, -3, ribs, { top: STEEL }); prism(rect(49, 55, v - 1.4, v + 1.4), BASE, -9, ribs, { top: STEEL }); // boiler, duct, turbine
    drum(29.3, v, 1.9, BASE, 0, PIPE); drum(29.3, v, 1.45, 0, 13.4, PIPE, { tip: 1.45 }); drum(29.3, v, 1.75, 9.6, 10.4, STEEL); drum(29.3, v, 0.9, 13.4, 14.4, PIPE);
    drum(38.3, v, 0.95, -1, 5.4, PIPE); drum(v < 20 ? 48 : 46.6, v, 0.9, -3, 5.2, PIPE);
    const P = rect(26.6, 32, v - 2.8, v + 2.8); for (const y of [0.6, 7]) prism(P, y, y + 0.6, stone(STEEL), { bottom: BLACK }); prism(rect(32, 45, v - 3.2, v + 3.2), -1, -0.6, stone(STEEL), { bottom: BLACK }); // platforms round them
    for (const [x, z] of [[27, v - 2.4], [27, v + 2.4], [31.5, v - 2.4], [31.5, v + 2.4]]) prism(rect(x - 0.3, x + 0.3, z - 0.3, z + 0.3), BASE, 7, stone(STEEL)); for (const x of [36, 40.8, 44.4]) prism(rect(x - 0.25, x + 0.25, v + 2.7, v + 3.2), -0.6, 3.6, stone(STEEL)); prism(rect(35.7, 44.7, v + 2.7, v + 3.2), 3.2, 3.7, stone(STEEL), { bottom: STEEL });
  }
  prism(rect(25.4, 26.6, 13, 22.4), -2, -0.8, stone(PIPE), { bottom: PIPE }); prism(rect(24, 25.4, 12, 24.2), BASE, -0.4, ribs, { top: STEEL }); // the pipe between the two stacks
  prism(rect(38, 53, 0, 7), BASE, -10, ribs, { top: STEEL }); for (const u of [42, 49]) drum(u, 3.5, 2.8, -10, -8.4, DRUM, { top: BLACK });
  for (const [u0, u1, v0, v1, y] of [[4, 12, 2, 9, -12.4], [15, 20, 8, 20, -11.6], [19, 21, -4, 8, -8.6], [58, 63, -3, 4, -12], [-33, -24, -4, -0.4, -12.2], [-56, -47, -4, -0.4, -12.6], [26, 31, -3, 2, -8.8], [3, 9, 12, 19, -13]]) prism(rect(u0, u1, v0, v1), BASE, y, ribs, { top: STEEL });

  // ---- cooling towers with their fans
  prism(rect(W(-67.4), E(-21), N(1.2), S(21.4)), BASE, -8.4, ribs, { top: DRUM }); prism(rect(E(-21) - 0.1, E(-12), N(2.2), S(13.4)), BASE, -7.6, ribs, { top: DRUM }); prism(rect(W(-10.6), E(-1.6), N(1.2), S(21.4)), BASE, -6.6, ribs, { top: DRUM });
  for (const [u, v, y, r] of [...[-61, -50.5, -40, -28].flatMap((u) => [[u, 6.4, -8.4, 4.1], [u, 16.3, -8.4, 4.1]]), [-16.8, 7.8, -7.6, 3.9], [-6.1, 6.4, -6.6, 3.7], [-6.1, 16.3, -6.6, 3.7]]) { drum(u, v, r, y, y + 1.9, DRUM, { top: BLACK, sides: 14, tip: r * 0.94 }); drum(u, v, 0.8, y + 1.9, y + 2.2, PIPE, { sides: 8 }); for (const k of [0, 1]) flat(k ? rect(u - 0.25, u + 0.25, v - r * 0.85, v + r * 0.85) : rect(u - r * 0.85, u + r * 0.85, v - 0.25, v + 0.25), y + 1.93 + k * 0.03, STEEL); }

  // ---- the hall along the north: dark metal over a recessed foot, with two high cabins, two angled buff brick towers and a low store
  const H = [[w, mid], [e + 1, mid], [e + 1, N(-21.3)], [E(24), N(-21.3)], [E(24), N(-25.2)], [W(9), N(-25.2)], [W(9), N(-21.3)], [W(-11), N(-21.3)], [W(-11), N(-25.8)], [W(-50), N(-25.8)], [W(-50), N(-22.8)], [w, N(-22.8)]];
  H.forEach((p, k) => { const q = H[(k + 1) % H.length], south = k === 0, east = k === 1; if (south) return void wall(p, q, BASE - 0.1, HALL + 0.9, dark); wall(p, q, FOOT, -21, east ? brick : dusk); wall(p, q, -21, HALL + 0.9, east ? brick : dark); });
  wall([e - i, mid], [e + 1, mid], FOOT, LIFT, stone(CREAM)); wall([e, mid], [e + 1, mid], LIFT, BASE, brick); flat(H, HALL, GRAVEL, KIND.gravel); { const n = H.length, I = H.map((p, k) => { const A = plane(H[(k + n - 1) % n], p), B = plane(p, H[(k + 1) % n]), q = 1 + A.n[0] * B.n[0] + A.n[2] * B.n[2]; return [p[0] - (A.n[0] + B.n[0]) / q, p[1] - (A.n[2] + B.n[2]) / q]; }); H.forEach((p, k) => { const j = (k + 1) % n; flat([p, H[j], I[j], I[k]], HALL + 0.9, SLATE); wall(I[j], I[k], HALL, HALL + 0.9, stone(SLATE)); }); }
  for (const [u0, u1, v0, v1, y] of [[W(-49), E(-40), N(-26.8), S(-11), -2.8], [W(10), E(19), N(-26.2), S(-11.2), -3.4]]) {
    prism(rect(u0, u1, v0, v1), HALL - 1.8, y, dark, { top: SLATE, bottom: BLACK }); prism(rect(u1 - 2, u1 + 0.9, v0 + 4, v1 - 3), HALL, y + 2, dark, { top: SLATE }); // cabin and its lift house
    for (const u of [u0 + 0.6, u1 - 1.8]) prism([[u, v0 - 0.2], [u, v0 + 2.5], [u + 1.1, v0 + 2.5], [u + 1.1, v0 - 0.2]], FOOT, HALL - 1.8, louvre, { top: SLATE });
  }
  // Their backs run on into the hall, so that no pit is left between the two
  for (const [p, q, h, k] of [[[-56, -28.1], [-50.7, -30.2], [-53.6, -18.9], [-48.15, -20.9]], [[1.4, -29.4], [6.9, V + 0.02], [4.3, -17.6], [9.8, -19.9]]]) prism([p, h, k, q], FOOT, HALL + 1.6, buff, { top: CAP });
  prism(rect(31, E(64.6), N(-29.9), N(-21.3)), FOOT, -18, buff, { top: GRAVEL, kind: KIND.gravel }); for (const u of [40, 56]) drum(u, -25.6, 1.3, -18, -17.2, DRUM, { top: BLACK });
  for (const [u, v] of [[-30, -15], [-20, -12], [27, -13], [58, -12], [62, -17], [58, -17]]) prism(rect(u, u + 3, v, v + 2.4), HALL, HALL + 1.6, stone(DRUM), { top: CAP });
}

// One tall machine floor under the brick block, three floors in the hall and cabins. The rooms are a guess.
buildCogen.interior = () => {
  const walls = [], line = (u0, v0, u1, v1, y0, y1) => { const l = Math.hypot(u1 - u0, v1 - v0), m = Math.max(1, Math.round(l / 9)), at = (t) => [u0 + ((u1 - u0) * t) / m, v0 + ((v1 - v0) * t) / m], k = 1.1 / (l / m); for (let i = 0; i < m; i++) walls.push([...at(i), ...at(i + 0.5 - k), y0, y1], [...at(i + 0.5 + k), ...at(i + 1), y0, y1]); };
  line(-70, -5.6, 68, -5.6); line(-70, -14, 68, -14, FOOT, HALL); for (const u of [-56, -42, -28, -14, 0, 14, 28, 42, 56]) line(u, -30, u, 26, FOOT, BASE);
  return { floors: [-25, -20.1, BASE, HALL, -6], halls: [[-69, -4, 67, 25, -24.9, -16.3]], walls, columns: [], floorColor: C('#95938D').toArray(), wallColor: C('#C9C2B4').toArray() };
};
