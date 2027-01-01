// Floating building names: one draw call. Names keep a readable size, fade with distance, and never overlap.
import * as THREE from 'three';

const W = 512, H = 48, COLS = 4, REACH = 380, REACH_LANDMARK = 900;
// Roof heights on a 3 m grid, to tell whether another building stands in front of a name
function roofMap(structures, terrain) {
  const C = 3, W = Math.ceil(terrain.W / C), H = Math.ceil(terrain.H / C), top = new Float32Array(W * H).fill(-Infinity), who = new Int16Array(W * H).fill(-1);
  for (const s of structures) if (!s.walkable) { const c = Math.cos(s.place.angle), n = Math.sin(s.place.angle);
    for (const p of s.parts) { const r = p.rings[0].reduce((o, v, i, a) => (i % 2 ? o : (o.push(s.place.x + v * c - a[i + 1] * n - terrain.x0, s.place.z + v * n + a[i + 1] * c - terrain.z0), o)), []); let z0 = Infinity, z1 = -Infinity; for (let i = 1; i < r.length; i += 2) { z0 = Math.min(z0, r[i]); z1 = Math.max(z1, r[i]); }
      for (let j = Math.max(0, Math.floor(z0 / C)); j <= Math.min(H - 1, Math.floor(z1 / C)); j++) { const z = (j + 0.5) * C, xs = []; for (let i = 0, k = r.length - 2; i < r.length; k = i, i += 2) if (r[i + 1] > z !== r[k + 1] > z) xs.push(r[i] + ((z - r[i + 1]) * (r[k] - r[i])) / (r[k + 1] - r[i + 1])); xs.sort((a, b) => a - b); for (let q = 0; q + 1 < xs.length; q += 2) for (let i = Math.max(0, Math.round(xs[q] / C)); i < Math.min(W, Math.round(xs[q + 1] / C)); i++) if (p.top > top[j * W + i]) { top[j * W + i] = p.top; who[j * W + i] = s.index; } } } }
  return (a, b, own) => { const l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(l / C); for (let i = 1; i < n; i++) { const t = i / n, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, z = a.z + (b.z - a.z) * t, k = Math.floor((z - terrain.z0) / C) * W + Math.floor((x - terrain.x0) / C); if ((top[k] > y && who[k] !== own) || (i % 4 === 0 && terrain.heightAt(x, z) > y)) return true; } return false; };
}
export function createLabels(scene, structures, terrain) {
  const hidden = roofMap(structures, terrain);
  // one label for a building mapped in several pieces: the largest piece gets it
  const twin = (s) => structures.some((o) => o !== s && o.name === s.name && (o.area > s.area || (o.area === s.area && o.index < s.index)) && Math.hypot(o.place.x - s.place.x, o.place.z - s.place.z) < 150);
  const list = structures.filter((s) => s.nameSource !== 'generated' && !twin(s)), canvas = document.createElement('canvas'), rows = Math.ceil(list.length / COLS);
  canvas.width = W * COLS; canvas.height = rows * H; const ctx = canvas.getContext('2d'), widths = [];
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  list.forEach((s, i) => {
    let size = 33; do { ctx.font = `600 ${size}px "Barlow Condensed", system-ui, sans-serif`; } while (ctx.measureText(s.name).width > W - 40 && --size > 14);
    const w = ctx.measureText(s.name).width + 28, x = (i % COLS) * W + W / 2, y = Math.floor(i / COLS) * H + H / 2; widths.push(w);
    ctx.fillStyle = 'rgba(11,7,9,.8)'; ctx.beginPath(); ctx.rect(x - w / 2, y - 20, w, 40); ctx.fill(); ctx.fillStyle = s.landmark ? '#FFD75A' : '#fff'; ctx.fillText(s.name, x, y + 1);
  });
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const at = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 3), 3), box = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 4), 4), fade = new THREE.InstancedBufferAttribute(new Float32Array(list.length), 1);
  list.forEach((s, i) => { const w = widths[i]; at.setXYZ(i, s.place.x, s.top + 4, s.place.z); box.setXYZW(i, ((i % COLS) * W + W / 2 - w / 2) / canvas.width, 1 - (Math.floor(i / COLS) + 1) * H / canvas.height, w / canvas.width, H / canvas.height); });
  g.setAttribute('at', at); g.setAttribute('slot', box); g.setAttribute('fade', fade); g.instanceCount = list.length;
  const px = { value: 26 / 800 }, aspect = { value: 1.6 };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { map: { value: tex }, px, aspect, ratio: { value: canvas.width / canvas.height } }, transparent: true, depthWrite: false, depthTest: false,
    vertexShader: 'attribute vec3 at; attribute vec4 slot; attribute float fade; uniform float px, aspect, ratio; varying vec2 vUv; varying float vA; void main() { vUv = slot.xy + (position.xy + vec2(.5, 0.)) * slot.zw; vA = fade; vec4 c = projectionMatrix * viewMatrix * vec4(at, 1.); float h = px * 2.; c.xy += vec2(position.x * h * (slot.z / slot.w) * ratio / aspect, position.y * h) * c.w * step(.01, fade); gl_Position = fade < .01 ? vec4(2., 2., 2., 1.) : c; }',
    fragmentShader: 'uniform sampler2D map; varying vec2 vUv; varying float vA; void main() { vec4 t = texture2D(map, vUv); gl_FragColor = vec4(t.rgb, t.a * vA); if (gl_FragColor.a < .01) discard; #include <colorspace_fragment>\n }'.replace('#include', '\n#include') }));
  mesh.frustumCulled = false; mesh.renderOrder = 5; scene.add(mesh);
  const want = new Float32Array(list.length), v = new THREE.Vector3(); let on = true, since = 1;
  function choose(camera, w, h, but) { // nearest first; anything that would overlap waits
    const c = camera.position, seen = [];
    list.forEach((s, i) => { want[i] = 0; if (s === but) return; const d = Math.hypot(s.place.x - c.x, s.place.z - c.z), reach = s.landmark ? REACH_LANDMARK : REACH + Math.max(0, c.y - s.top) * 2; if (d > reach) return; v.set(s.place.x, s.top + 4, s.place.z).project(camera); if (v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1 || hidden(c, { x: s.place.x, y: s.top + 4, z: s.place.z }, s.index)) return; seen.push({ i, d: s.landmark ? d * 0.4 : d, x: (v.x * w) / 2, y: (v.y * h) / 2, w: (widths[i] / H) * 26, a: Math.min(1, (1 - d / reach) * 3 + 0.35) }); });
    seen.sort((a, b) => a.d - b.d); const kept = []; for (const s of seen) if (!kept.some((k) => Math.abs(k.x - s.x) < (k.w + s.w) / 2 + 6 && Math.abs(k.y - s.y) < 28)) { kept.push(s); want[s.i] = s.a; }
  }
  return {
    mesh, list, get on() { return on; }, toggle(to = !on) { on = to; return on; }, get shown() { return want.reduce((n, a) => n + (a > 0 ? 1 : 0), 0); },
    update(dt, camera, w, h, but = null) { /* but: the one named at the top of the screen already */ aspect.value = w / h; px.value = 26 / h; if ((since += dt) > 0.15) { since = 0; if (on) choose(camera, w, h, but); else want.fill(0); } let moving = false; for (let i = 0; i < want.length; i++) { const f = fade.array[i], n = f + (want[i] - f) * Math.min(1, dt * 9); if (Math.abs(n - f) > 0.002) { fade.array[i] = n; moving = true; } else if (!want[i] && f) { fade.array[i] = 0; moving = true; } } if (moving) fade.needsUpdate = true; mesh.visible = on || moving; },
  };
}
