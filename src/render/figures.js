// The cast from the title screen: armoured Trojans against armoured bears, cel shaded with ink outlines.
// Parts are placed standing at rest: feet at y 0, facing +z, right hand at -x.
import { createRig, finish, detail, loft, shell, box, ball, cyl, cone, ring, slab } from './rig.js';
const G = { gold: '#c97f14', light: '#eda422', deep: '#a5661a', red: '#b3101c', dark: '#5e070f', skin: '#c98558', leather: '#5a2c1a', steel: '#c4ccd6' };
const TAU = Math.PI * 2, H = Math.PI / 2;

const crest = (from, to, rIn, rOut, n, cy, cz) => { const pts = []; for (let i = 0; i <= n * 2; i++) { const a = from + ((to - from) * i) / (n * 2), r = i % 2 ? rOut : rOut - 0.045; pts.push([cz + Math.cos(a) * r, cy + Math.sin(a) * r]); } for (let i = 12; i >= 0; i--) { const a = from + ((to - from) * i) / 12; pts.push([cz + Math.cos(a) * rIn, cy + Math.sin(a) * rIn]); } return pts; };

function trojan({ raider = false, tool = 'pickaxe', skin = G.skin, idle = 0 } = {}) {
  const r = createRig({ look: 'toon', ink: 0.011, cape: raider ? 0 : 3, shoulderX: raider ? 0.27 : 0.31, spread: 0.16, scale: raider ? 0.97 : 1.03 }), { put, both } = r, metal = raider ? '#a9642a' : G.gold, hi = raider ? '#cf8b40' : G.light;
  put('hips', loft([[0.78, 0.15, 0.12], [0.88, 0.19, 0.145], [0.97, 0.17, 0.13]]), G.dark);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, x = Math.sin(a) * 0.2, z = Math.cos(a) * 0.155, c = i % 2 ? G.red : raider ? '#7c3f22' : '#8d0d17'; put('hips', box(0.095, 0.25, 0.028, 0.01, [0.86, 1]), c, [x * 1.13, 0.82, z * 1.13], [0, a, 0]); put('hips', box(0.075, 0.035, 0.036, 0.008), metal, [x * 1.16, 0.725, z * 1.16], [0, a, 0]); }
  const body = [[0.93, 0.18, 0.135, 0, 2.4], [1.02, 0.172, 0.13, 0, 2.4], [1.16, 0.225, 0.155, 0.005, 2.5], [1.29, 0.27, 0.17, 0, 2.6], [1.39, 0.22, 0.14, -0.01, 2.3], [1.45, 0.1, 0.09, 0, 2]];
  put('spine', loft(body, { seg: 20 }), raider ? G.leather : metal);
  put('spine', shell([[0.92, 0.196, 0.15], [0.98, 0.19, 0.147]], 0, TAU, 0.02), raider ? G.gold : G.red); put('spine', cyl(0.045, 0.045, 0.03), raider ? G.red : hi, [0, 0.95, 0.155], [H, 0, 0]);
  if (raider) { // segmented leather and one bronze plate across the chest
    for (const y of [1.03, 1.12, 1.21]) put('spine', shell([[y - 0.032, 0.2 + (y - 1.03) * 0.33, 0.15 + (y - 1.03) * 0.13], [y + 0.032, 0.21 + (y - 1.03) * 0.33, 0.153 + (y - 1.03) * 0.13]], 0, TAU, 0.02, { seg: 20 }), y === 1.12 ? '#7c3f22' : '#8a4a28');
    both((s) => put('spine', box(0.075, 0.24, 0.03, 0.01), G.red, [s * 0.12, 1.31, 0.145], [-0.25, 0, 0])); put('spine', cyl(0.075, 0.075, 0.03, 18), metal, [0, 1.27, 0.172], [H, 0, 0]); put('spine', ball(0.035, 1, 1, 0.6), hi, [0, 1.27, 0.19]);
    put('spine', cyl(0.29, 0.29, 0.04, 28), G.red, [0, 1.16, -0.21], [H, 0, 0]); put('spine', ring(0.28, 0.022, 1, 1, 28), metal, [0, 1.16, -0.225], [H, 0, 0]); put('spine', ball(0.08, 1, 1, 0.55), metal, [0, 1.16, -0.235]); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; put('spine', box(0.035, 0.13, 0.015, 0.006, [0.3, 1]), hi, [Math.sin(a) * 0.16, 1.16 + Math.cos(a) * 0.16, -0.235], [0, 0, -a]); }
  } else {
    both((s) => { put('spine', ball(0.115, 1, 0.78, 0.5), hi, [s * 0.103, 1.275, 0.125], [0, s * 0.2, 0]); for (const [y, w] of [[1.13, 0.062], [1.065, 0.056]]) put('spine', ball(w, 1, 0.55, 0.45), hi, [s * 0.058, y, 0.128]); put('spine', box(0.03, 0.19, 0.02, 0.008), G.deep, [s * 0.165, 1.1, 0.11], [0, s * 0.7, s * 0.2]); put('spine', ball(0.1, 0.9, 1.2, 0.4), G.deep, [s * 0.1, 1.24, -0.125]); });
  }
  put('spine', ring(0.125, 0.05, 1.12, 0.95), G.red, [0, 1.445, 0.005], [0.12, 0, 0]);
  put('spine', cyl(0.06, 0.07, 0.12), skin, [0, 1.46, 0]);
  both((s, K) => {
    const x = s * r.c.shoulderX, a = `arm${K}`, f = `fore${K}`, l = `leg${K}`, h = `shin${K}`, hx = s * 0.12;
    put(a, loft([[1.08, 0.055], [1.16, 0.075], [1.25, 0.078], [1.38, 0.07]]), skin, [x, 0, 0]);
    for (const [y, w, c] of raider ? [[1.29, 0.105, G.red], [1.36, 0.115, metal]] : [[1.22, 0.115, G.gold], [1.29, 0.13, G.gold], [1.36, 0.145, hi]]) put(a, loft([[y - 0.05, w, w * 1.02], [y, w * 0.98, w], [y + 0.055, w * 0.72, w * 0.76], [y + 0.085, 0.02, 0.02]]), c, [x + s * 0.012, 0, 0], [0, 0, 0]);
    put(f, ball(0.06), skin, [x, 1.09, 0]); put(f, loft([[0.86, 0.05], [0.93, 0.056], [1.02, 0.074], [1.08, 0.072]]), raider ? G.leather : metal, [x, 0, 0]); put(f, cyl(0.079, 0.077, 0.03), raider ? metal : G.red, [x, 1.05, 0]); put(f, cyl(0.06, 0.06, 0.025), raider ? metal : G.red, [x, 0.885, 0]);
    put(`hand${K}`, box(0.09, 0.11, 0.115, 0.035), skin, [x, 0.79, 0.015]); put(`hand${K}`, box(0.035, 0.07, 0.045, 0.016), skin, [x - s * 0.045, 0.81, 0.055], [0.3, 0, s * 0.3]);
    put(l, loft([[0.46, 0.068], [0.6, 0.092], [0.76, 0.105], [0.88, 0.1]]), skin, [hx, 0, 0]);
    put(h, loft([[0.1, 0.052, 0.056], [0.2, 0.062, 0.068, -0.005], [0.34, 0.082, 0.09, -0.012], [0.47, 0.077, 0.082]]), raider ? skin : metal, [hx, 0, 0]);
    if (raider) { for (const y of [0.16, 0.24, 0.32]) put(h, cyl(0.094, 0.09, 0.024), G.leather, [hx, y, -0.005]); } else put(h, box(0.03, 0.27, 0.03, 0.01), hi, [hx, 0.29, 0.078], [-0.05, 0, 0]);
    put(h, ball(0.075, 1, 0.95, 0.8), raider ? metal : hi, [hx, 0.475, 0.03]); put(h, box(0.135, 0.09, 0.27, 0.035, [0.82, 0.8]), G.leather, [hx, 0.055, 0.045]); put(h, box(0.145, 0.03, 0.29, 0.012), '#2c1410', [hx, 0.017, 0.045]); put(h, box(0.142, 0.03, 0.05, 0.01), metal, [hx, 0.085, 0.09], [0.25, 0, 0]);
  });
  // head: shadow, angry eyes, and the helmet round them
  const y = 1.625; put('head', loft([[1.47, 0.07, 0.085, 0.03], [1.53, 0.105, 0.125, 0.015], [1.62, 0.122, 0.142, 0.005], [1.72, 0.12, 0.14], [1.78, 0.06, 0.07]]), raider ? skin : '#3a120d');
  both((s) => { put('head', ball(0.03, 1.15, 0.62, 0.5), '#fff6ea', [s * 0.052, y + 0.012, 0.14], [0, s * 0.3, s * 0.25], 'glow'); put('head', ball(0.0135, 1, 1, 0.6), raider ? '#2a1410' : '#e0141e', [s * 0.049, y + 0.01, 0.156], [0, 0, 0], 'glow'); if (raider) put('head', box(0.065, 0.02, 0.02, 0.006), '#23100c', [s * 0.054, y + 0.045, 0.145], [0, s * 0.3, s * 0.3]); });
  if (raider) { put('head', box(0.036, 0.07, 0.05, 0.014, [0.6, 0.5]), skin, [0, 1.605, 0.155]); put('head', box(0.075, 0.016, 0.02, 0.006), '#5e2418', [0, 1.535, 0.135]); }
  const brow = [[1.665, 0.152, 0.172], [1.76, 0.138, 0.158], [1.83, 0.085, 0.1], [1.86, 0.006, 0.006]]; put('head', loft(brow, { seg: 20 }), metal); put('head', shell([[1.655, 0.165, 0.187], [1.69, 0.162, 0.184]], 0, TAU, 0.02, { seg: 22 }), hi);
  put('head', shell([[1.45, 0.155, 0.185, -0.015], [1.55, 0.143, 0.165], [1.67, 0.15, 0.17]], raider ? 1.35 : 1.0, TAU - (raider ? 1.35 : 1.0), 0.02, { seg: 18 }), metal);
  if (raider) both((s) => put('head', shell([[1.485, 0.12, 0.14, 0.01], [1.56, 0.145, 0.168], [1.67, 0.15, 0.17]], s > 0 ? 0.92 : -1.4, s > 0 ? 1.4 : -0.92, 0.02, { seg: 5 }), hi));
  else { both((s) => put('head', shell([[1.43, 0.115, 0.165, 0.02], [1.52, 0.143, 0.18, 0.005], [1.6, 0.152, 0.176]], s > 0 ? 0.2 : -1.05, s > 0 ? 1.05 : -0.2, 0.02, { seg: 7 }), hi)); put('head', box(0.036, 0.14, 0.03, 0.01, [1.4, 1]), hi, [0, 1.6, 0.183]); }
  const tall = raider ? 0.26 : 0.345; put('head', slab(crest(raider ? 1.0 : 0.62, raider ? 2.9 : 3.95, 0.165, tall, raider ? 8 : 15, 1.665, -0.01), raider ? 0.05 : 0.075), G.red); put('head', slab(crest(raider ? 1.0 : 0.62, raider ? 2.9 : 3.95, 0.16, 0.205, 40, 1.665, -0.01), raider ? 0.06 : 0.088), metal);
  if (!raider) for (let i = 0; i < 3; i++) { const top = 1.42 - i * 0.32, w = [0.2, 0.26, 0.32, 0.36]; put(`cape${i}`, shell([[top - 0.33, w[i + 1], 0.09, 0.02, 2.2], [top, w[i], 0.08, 0.02, 2.2]], H + 0.1, 3 * H - 0.1, 0.022, { seg: 12 }), i === 2 ? '#a00e19' : G.red, [0, 0, -0.14]); if (i === 2) put('cape2', shell([[top - 0.335, w[3] + 0.006, 0.098, 0.02, 2.2], [top - 0.285, w[3], 0.096, 0.02, 2.2]], H + 0.1, 3 * H - 0.1, 0.034, { seg: 12 }), G.gold, [0, 0, -0.14]); }
  if (!raider) both((s) => put('spine', ball(0.045, 1, 1, 0.6), hi, [s * 0.17, 1.41, 0.09]));
  return finish(r, { tool, idle, team: { main: '#b3101c', trim: G.gold, dark: G.dark } });
}

const FUR = [['#7a4322', '#b0692f', '#3a1c10'], ['#8f5a30', '#c98a4c', '#4a2814'], ['#5b3420', '#8c5530', '#2b150d'], ['#a56a34', '#dba25c', '#5a3216']];
function bear({ builder = false, tool = 'wrench', fur = 0, idle = 0 } = {}) {
  const [F, L, D] = FUR[fur % FUR.length], blue = '#2b83cf', navy = '#155090', gold = '#ffb800';
  const r = createRig({ look: 'toon', ink: 0.012, hipY: 0.64, hipX: 0.165, thigh: 0.27, shoulderY: 1.27, shoulderX: builder ? 0.35 : 0.39, upper: 0.3, fore: 0.28, neckY: 1.36, neckZ: 0.05, capeZ: -0.3, lean: builder ? 0.03 : 0.1, spread: 0.2, scale: builder ? 0.92 : 1 }), { put, both } = r;
  const tuft = (b, x, y, z, rot, size = 1, c = F) => put(b, cone(0.055 * size, 0.17 * size, 0.55, 5), c, [x, y, z], rot);
  put('hips', loft([[0.46, 0.19, 0.17], [0.58, 0.28, 0.25], [0.72, 0.315, 0.275]]), builder ? '#31506f' : F); put('hips', ball(0.085), builder ? F : L, [0, 0.66, -0.29]);
  put('spine', loft([[0.64, 0.29, 0.255], [0.78, 0.33, 0.29, 0.01], [0.98, 0.345, 0.285, 0.01], [1.17, 0.345, 0.265], [1.32, 0.26, 0.22], [1.43, 0.13, 0.13, 0.02]], { seg: 20 }), F);
  if (builder) {
    put('spine', loft([[0.7, 0.2, 0.05, 0.255], [0.95, 0.22, 0.06, 0.265], [1.2, 0.15, 0.05, 0.235], [1.27, 0.04, 0.02, 0.21]]), L); // belly
    const vest = [[0.76, 0.345, 0.305, 0.01], [0.98, 0.362, 0.302, 0.01], [1.17, 0.36, 0.282], [1.32, 0.275, 0.235], [1.37, 0.2, 0.18]]; put('spine', shell(vest, 0.62, TAU - 0.62, 0.02, { seg: 24 }), blue);
    for (const y of [0.86, 1.05]) put('spine', shell([[y - 0.035, 0.366, 0.312, 0.01], [y + 0.035, 0.37, 0.31, 0.008]], 0.62, TAU - 0.62, 0.02, { seg: 24 }), gold); both((s) => { put('spine', box(0.06, 0.42, 0.02, 0.008), gold, [s * 0.215, 1.04, 0.255], [-0.12, s * 0.62, 0]); put('spine', box(0.06, 0.3, 0.02, 0.008), gold, [s * 0.14, 1.2, -0.268], [0.4, 0, -s * 0.1]); });
    put('hips', shell([[0.66, 0.335, 0.295], [0.73, 0.34, 0.3]], 0, TAU, 0.03, { seg: 24 }), '#6b3d1e'); put('hips', box(0.09, 0.08, 0.03, 0.01), gold, [0, 0.695, 0.3]); both((s) => { put('hips', box(0.14, 0.17, 0.09, 0.025, [1.12, 1.1]), '#8a5228', [s * 0.27, 0.6, 0.19], [0, s * 0.8, 0]); put('hips', box(0.15, 0.05, 0.1, 0.015), '#6b3d1e', [s * 0.272, 0.68, 0.192], [0, s * 0.8, 0]); }); put('hips', cyl(0.014, 0.014, 0.2, 8), '#e0402a', [0.3, 0.72, 0.2], [0.1, 0, -0.1]); put('hips', box(0.1, 0.05, 0.04, 0.01), '#c4ccd6', [-0.3, 0.76, 0.2], [0, -0.8, 0]); put('hips', cyl(0.014, 0.014, 0.16, 8), '#8a5228', [-0.3, 0.7, 0.2]);
  } else {
    const plate = [[0.74, 0.342, 0.3, 0.01], [0.9, 0.36, 0.31, 0.012], [1.05, 0.365, 0.3, 0.01], [1.17, 0.355, 0.28]]; put('spine', shell(plate, 0, TAU, 0.02, { seg: 26 }), blue); for (const [y, w, d] of [[0.76, 0.352, 0.31], [1.16, 0.366, 0.29]]) put('spine', shell([[y - 0.028, w, d, 0.01], [y + 0.028, w, d, 0.01]], 0, TAU, 0.02, { seg: 26 }), gold);
    put('spine', slab([[0, 1.1], [0.02, 0.95], [0, 0.8], [-0.02, 0.95]], 0.1, 0.006), gold, [0, 0, 0.318]); both((s) => { put('spine', box(0.2, 0.05, 0.03, 0.012), navy, [s * 0.16, 0.99, 0.3], [0, s * 0.45, s * 0.3]); put('spine', box(0.18, 0.05, 0.03, 0.012), navy, [s * 0.155, 0.87, 0.3], [0, s * 0.45, s * 0.2]); put('spine', box(0.07, 0.42, 0.03, 0.012), navy, [s * 0.13, 0.97, -0.3], [0.05, 0, s * 0.5]); }); put('spine', cyl(0.075, 0.075, 0.04, 18), gold, [0, 0.98, -0.31], [H, 0, 0]);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, w = 0.31; put('hips', box(0.18, 0.21, 0.03, 0.012, [0.86, 1]), i % 2 ? navy : blue, [Math.sin(a) * w * 1.08, 0.6, Math.cos(a) * w * 0.95], [0, a, 0]); put('hips', box(0.15, 0.03, 0.038, 0.008), gold, [Math.sin(a) * w * 1.1, 0.515, Math.cos(a) * w * 0.97], [0, a, 0]); }
    for (const [x, y, z] of [[-0.14, 1.2, 0.235], [0.14, 1.2, 0.235], [0, 1.18, 0.265], [-0.07, 1.26, 0.225], [0.07, 1.26, 0.225]]) tuft('spine', x, y, z, [Math.PI - 0.25, 0, 0], 1.2, L);
    for (const [y, n, w] of [[1.3, 5, 0.24], [1.2, 6, 0.3]]) for (let i = 0; i < n; i++) { const a = Math.PI + ((i / (n - 1)) - 0.5) * 1.9; tuft('spine', Math.sin(a) * w, y, Math.cos(a) * w * 0.9, [Math.PI + 0.45 * Math.cos(a) * -1, 0, Math.sin(a) * 0.45], 1.25, i % 2 ? F : L); }
  }
  both((s, K) => {
    const x = s * r.c.shoulderX, a = `arm${K}`, f = `fore${K}`, l = `leg${K}`, h = `shin${K}`, hx = s * 0.165;
    put(a, loft([[0.92, 0.09], [1.02, 0.115], [1.15, 0.13], [1.28, 0.125], [1.36, 0.06]]), F, [x, 0, 0]);
    if (!builder) { put(a, loft([[1.14, 0.185, 0.19], [1.2, 0.182, 0.187], [1.3, 0.15, 0.155], [1.39, 0.08, 0.085], [1.41, 0.01, 0.01]], { seg: 18 }), blue, [x + s * 0.02, 0, 0]); put(a, shell([[1.12, 0.198, 0.203], [1.175, 0.195, 0.2]], 0, TAU, 0.02, { seg: 18 }), gold, [x + s * 0.02, 0, 0]); for (let i = 0; i < 5; i++) { const t = (i / 5) * TAU; tuft(a, x + Math.sin(t) * 0.1, 1.05, Math.cos(t) * 0.1, [Math.PI, t, 0], 0.9, i % 2 ? L : F); } }
    put(f, loft([[0.68, 0.085], [0.78, 0.105], [0.9, 0.118], [0.98, 0.1]]), F, [x, 0, 0]);
    if (!builder) { put(f, shell([[0.76, 0.115], [0.85, 0.128], [0.93, 0.134]], 0, TAU, 0.02, { seg: 16 }), blue, [x, 0, 0]); put(f, shell([[0.825, 0.137], [0.865, 0.139]], 0, TAU, 0.02, { seg: 16 }), gold, [x, 0, 0]); } else put(f, cyl(0.108, 0.105, 0.03), gold, [x, 0.76, 0]);
    put(`hand${K}`, ball(0.1, 1, 1.05, 1.05), F, [x, 0.63, 0.015]); put(`hand${K}`, ball(0.058, 0.5, 1, 1), D, [x - s * 0.075, 0.62, 0.02]); for (let i = 0; i < 4; i++) put(`hand${K}`, cone(0.017, builder ? 0.045 : 0.085, 1, 6), '#fff3da', [x + s * (i * 0.034 - 0.05), 0.55 + (i === 0 || i === 3 ? 0.012 : 0), 0.075], [Math.PI - 0.5, 0, 0]);
    put(l, loft([[0.34, 0.118], [0.46, 0.145], [0.6, 0.15], [0.68, 0.12]]), builder ? '#31506f' : F, [hx, 0, 0]); put(h, loft([[0.1, 0.105], [0.2, 0.112], [0.32, 0.125], [0.41, 0.11]]), builder ? '#31506f' : F, [hx, 0, 0]);
    if (builder) { put(h, box(0.23, 0.14, 0.33, 0.05, [0.9, 0.8]), '#8a5228', [hx, 0.085, 0.05]); put(h, box(0.245, 0.045, 0.35, 0.015), '#2c1a12', [hx, 0.024, 0.05]); put(h, cyl(0.125, 0.12, 0.05), '#c98a4c', [hx, 0.18, 0]); }
    else { put(h, shell([[0.13, 0.12], [0.24, 0.13], [0.35, 0.14]], -1.9, 1.9, 0.02), blue, [hx, 0, 0]); put(h, shell([[0.33, 0.148], [0.37, 0.15]], -1.9, 1.9, 0.02), gold, [hx, 0, 0]); put(h, ball(0.135, 0.95, 0.55, 1.35), F, [hx, 0.07, 0.06]); for (let i = 0; i < 4; i++) put(h, cone(0.02, 0.08, 1, 6), '#fff3da', [hx + (i - 1.5) * 0.052, 0.045, 0.24 - Math.abs(i - 1.5) * 0.014], [H + 0.25, 0, 0]); }
  });
  // head
  const y = 1.56, z = 0.09; put('head', loft([[1.38, 0.13, 0.12, z - 0.03], [1.46, 0.185, 0.17, z - 0.01], [1.57, 0.2, 0.19, z], [1.68, 0.165, 0.165, z - 0.01], [1.755, 0.07, 0.08, z - 0.02]], { seg: 18 }), F);
  put('head', loft([[0, 0.12, 0.1], [0.09, 0.098, 0.078], [0.18, 0.08, 0.06], [0.215, 0.05, 0.036]]), L, [0, y - 0.02, z + 0.13], [H, 0, 0]); put('head', ball(0.042, 1.25, 0.85, 0.8), '#140c0c', [0, y + 0.03, z + 0.335]); put('head', ball(0.012, 1.5, 0.7, 0.6), '#ffffff', [-0.018, y + 0.05, z + 0.36], [0, 0, 0], 'glow');
  if (builder) { put('head', ball(0.075, 1, 0.5, 1.1), L, [0, y - 0.09, z + 0.21]); both((s) => { put('head', ball(0.034, 0.9, 1.1, 0.6), '#fffdf4', [s * 0.09, y + 0.055, z + 0.165], [0, s * 0.35, 0], 'glow'); put('head', ball(0.02, 0.9, 1.1, 0.7), '#1d1210', [s * 0.086, y + 0.05, z + 0.183], [0, 0, 0], 'glow'); put('head', box(0.065, 0.018, 0.02, 0.006), D, [s * 0.095, y + 0.108, z + 0.165], [0, s * 0.35, -s * 0.12]); }); }
  else {
    put('head', loft([[0, 0.095, 0.045], [0.1, 0.08, 0.036], [0.17, 0.045, 0.024]]), D, [0, y - 0.145, z + 0.1], [H + 0.35, 0, 0]); put('head', box(0.13, 0.065, 0.16, 0.02), '#7d1018', [0, y - 0.09, z + 0.185], [0.18, 0, 0]); put('head', ball(0.05, 0.9, 0.3, 1.3), '#ea5a5a', [0, y - 0.105, z + 0.23], [0.25, 0, 0]);
    both((s) => { put('head', cone(0.017, 0.065, 1, 6), '#fff8e6', [s * 0.048, y - 0.09, z + 0.32], [Math.PI, 0, 0]); put('head', cone(0.013, 0.04, 1, 6), '#fff8e6', [s * 0.068, y - 0.085, z + 0.26], [Math.PI, 0, 0]); put('head', cone(0.015, 0.055, 1, 6), '#fff8e6', [s * 0.04, y - 0.135, z + 0.27], [0.2, 0, 0]);
      put('head', ball(0.032, 1.15, 0.7, 0.5), '#fffdf4', [s * 0.088, y + 0.055, z + 0.165], [0, s * 0.35, s * 0.35], 'glow'); put('head', ball(0.015, 1, 1, 0.6), '#1f8ff0', [s * 0.08, y + 0.052, z + 0.182], [0, 0, 0], 'glow'); put('head', box(0.105, 0.032, 0.045, 0.012), D, [s * 0.088, y + 0.093, z + 0.168], [0, s * 0.35, s * 0.42]);
      for (const [dy, dz, a] of [[0.02, 0.0, 1.9], [-0.05, 0.02, 2.2], [-0.12, 0.03, 2.5]]) tuft('head', s * 0.205, y + dy, z + dz - 0.03, [0, 0, -s * a], 1.05, dy < -0.03 && dy > -0.1 ? L : F); });
  }
  both((s) => { const ex = s * (builder ? 0.185 : 0.145), ey = builder ? y + 0.11 : y + 0.185; put('head', ball(0.066, 1, 1.05, 0.55), F, [ex, ey, z - 0.03], [0, 0, -s * 0.35]); put('head', ball(0.042, 1, 1.05, 0.5), L, [ex, ey, z - 0.005], [0, 0, -s * 0.35]); });
  if (builder) { put('head', loft([[1.675, 0.185, 0.2, z], [1.75, 0.172, 0.187, z], [1.83, 0.12, 0.13, z - 0.005], [1.865, 0.01, 0.01, z]], { seg: 20 }), gold); put('head', loft([[1.66, 0.205, 0.255, z + 0.025], [1.682, 0.203, 0.25, z + 0.025]], { seg: 22 }), gold); put('head', slab([[-0.17, 1.72], [-0.13, 1.82], [-0.05, 1.885], [0.05, 1.885], [0.13, 1.82], [0.17, 1.72]], 0.055, 0.012), '#ffd21f', [0, 0, z]); put('head', box(0.09, 0.06, 0.02, 0.008), blue, [0, 1.75, z + 0.195], [-0.15, 0, 0]); }
  return finish(r, { tool, idle, team: { main: blue, trim: gold, dark: navy } });
}

// npc: a raider or a builder, cut more coarsely than the player since a dozen can be in view. seed varies skin and fur.
const SKINS = [G.skin, '#8a5636', '#e0a67c', '#6b4029'];
export function createFigure(team, { npc = false, tool = null, seed = 0 } = {}) {
  const was = detail(npc ? 0.55 : 0.85), idle = seed * 1.7;
  const f = team === 'usc' ? trojan({ raider: npc, tool, skin: npc ? SKINS[seed % 4] : G.skin, idle }) : bear({ builder: npc, tool, fur: npc ? seed + 1 : 0, idle }); detail(was); return f;
}
