// The show around a building: blocks flying into place, flames, smoke and the crew's water.
import * as THREE from 'three';
import { cellCenter } from '../sim/voxels.js';

const BLOCKS = 2400, FLAMES = 900, SMOKE = 260, DROPS = 500;
const pool = (scene, geometry, material, n) => { const x = new THREE.InstancedMesh(geometry, material, n); x.count = 0; x.frustumCulled = false; scene.add(x); return x; };

export function createCrewShow(scene, events, fires, terrain) {
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), turn = new THREE.Quaternion(), e = new THREE.Euler(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3(), color = new THREE.Color(); let clock = 0;

  // Blocks on their way: up from the ground beside the building, over and down into their place
  const blocks = pool(scene, new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.9 }), BLOCKS); blocks.setColorAt(0, color); const flying = [];
  events.on('placing', ({ structure: st, cells, time }) => {
    const g = st.grid; for (const k of cells) {
      if (flying.length >= BLOCKS) break; const c = cellCenter(g, k), a = Math.atan2(c.z - st.place.z, c.x - st.place.x) + (Math.random() - 0.5), r = 5 + Math.random() * 7, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r, v = g.color[k];
      flying.push({ x, y: Math.max(terrain.heightAt(x, z), c.y - 14), z, c, t: 0, time, size: g.c * 0.96, angle: -st.place.angle, spin: (Math.random() - 0.5) * 9, r: ((v >> 11) & 31) / 31, g: ((v >> 5) & 63) / 63, b: (v & 31) / 31 });
    }
  });

  // Flames: rounded cones that lick and sway, yellow at the heart and red at the edge
  const shape = new THREE.LatheGeometry([[0, 0], [0.34, 0.06], [0.5, 0.26], [0.44, 0.5], [0.24, 0.78], [0, 1.12]].map(([x, y]) => new THREE.Vector2(x, y)), 10);
  const time = { value: 0 }, flames = pool(scene, shape, new THREE.ShaderMaterial({ uniforms: { time }, fog: false,
    vertexShader: 'uniform float time; varying float h; varying float edge; void main() { h = position.y; vec4 o = instanceMatrix * vec4(0., 0., 0., 1.); float f = o.x * 1.7 + o.z * 2.3 + o.y; vec3 q = position; float w = h * h; q.x += sin(time * 7. + f + h * 4.) * .2 * w; q.z += cos(time * 6. + f * 1.3 + h * 3.) * .2 * w; q.y *= .85 + .25 * sin(time * 9. + f * 2.); vec4 e = modelViewMatrix * instanceMatrix * vec4(q, 1.); vec3 n = normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * normal); edge = abs(dot(n, normalize(e.xyz))); gl_Position = projectionMatrix * e; }',
    fragmentShader: 'varying float h; varying float edge; void main() { float heat = edge * 1.1 - h * .7; vec3 c = heat > .52 ? vec3(1., .86, .32) : heat > .16 ? vec3(1., .5, .06) : vec3(.86, .16, .03); gl_FragColor = vec4(c, 1.);\n#include <colorspace_fragment>\n}' }), FLAMES);
  const smoke = pool(scene, new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45, depthWrite: false }), SMOKE), puffs = []; smoke.setColorAt(0, color); let owed = 0;

  // Water from the crew's hands to the fire
  const water = pool(scene, new THREE.SphereGeometry(0.13, 6, 5), new THREE.MeshBasicMaterial({ color: '#9adcff' }), DROPS), drops = [];
  events.on('spray', ({ point, from }) => { for (let i = 0; i < 2 && drops.length < DROPS; i++) drops.push({ ax: from.x, ay: from.y + 1.3, az: from.z, bx: point.x + (Math.random() - 0.5) * 3, by: point.y + (Math.random() - 0.5) * 2, bz: point.z + (Math.random() - 0.5) * 3, t: Math.random() * 0.05, time: 0.7 + Math.random() * 0.15 }); });

  function drawFlames(dt) {
    let n = 0, spots = 0; for (const f of fires.all.values()) for (const b of f.burning.values()) spots += b.spots.length;
    const every = Math.max(1, spots / FLAMES); let i = 0, next = 0; owed = Math.min(30, owed + Math.min(45, 8 + spots * 0.4) * dt * (spots ? 1 : 0));
    for (const [st, f] of fires.all) for (const b of f.burning.values()) for (const k of b.spots) {
      if (i++ < next || n >= FLAMES) continue; next += every; const c = cellCenter(st.grid, k), size = (2.6 + ((k * 7919) % 100) / 40) * Math.min(1, 0.3 + b.age / 2.5);
      flames.setMatrixAt(n++, m.compose(p.set(c.x, c.y - 0.8, c.z), q.identity(), s.set(size, size * 1.5, size)));
      if (owed >= 1 && Math.random() < 0.06 + owed / Math.max(1, spots) && puffs.length < SMOKE) { owed--; puffs.push({ x: c.x, y: c.y + size, z: c.z, r: 2.2 + Math.random() * 2.4, age: 0, life: 4 + Math.random() * 3, shade: 0.04 + Math.random() * 0.1 }); }
    }
    flames.count = n; if (n) flames.instanceMatrix.needsUpdate = true;
  }

  function update(dt) {
    clock += dt; time.value = clock; let n = 0;
    for (let i = flying.length - 1; i >= 0; i--) if ((flying[i].t += dt) >= flying[i].time) { flying[i] = flying[flying.length - 1]; flying.pop(); }
    for (const o of flying) {
      const t = o.t / o.time, k = 1 - (1 - t) ** 2, hop = Math.sin(t * Math.PI) * 5, left = 1 - t;
      q.setFromAxisAngle(up, o.angle).multiply(turn.setFromEuler(e.set(o.spin * left, o.spin * left * 0.7, 0)));
      blocks.setMatrixAt(n, m.compose(p.set(o.x + (o.c.x - o.x) * k, o.y + (o.c.y - o.y) * k + hop, o.z + (o.c.z - o.z) * k), q, s.setScalar(o.size * Math.min(1, 0.35 + t)))); blocks.setColorAt(n++, color.setRGB(o.r, o.g, o.b));
    }
    blocks.count = n; if (n) { blocks.instanceMatrix.needsUpdate = true; blocks.instanceColor.needsUpdate = true; }
    drawFlames(dt); n = 0;
    for (let i = puffs.length - 1; i >= 0; i--) if ((puffs[i].age += dt) > puffs[i].life) puffs.splice(i, 1);
    for (const o of puffs) { const t = o.age / o.life; smoke.setMatrixAt(n, m.compose(p.set(o.x + t * t * 9, o.y + t * 26, o.z + t * 3), q.identity(), s.setScalar(o.r * (0.5 + t * 2.4) * (1 - t ** 4)))); smoke.setColorAt(n++, color.setScalar(o.shade + t * 0.25)); }
    smoke.count = n; if (n) { smoke.instanceMatrix.needsUpdate = true; smoke.instanceColor.needsUpdate = true; } n = 0;
    for (let i = drops.length - 1; i >= 0; i--) if ((drops[i].t += dt) > drops[i].time) { drops[i] = drops[drops.length - 1]; drops.pop(); }
    for (const o of drops) { const t = o.t / o.time, far = Math.hypot(o.bx - o.ax, o.bz - o.az); water.setMatrixAt(n++, m.compose(p.set(o.ax + (o.bx - o.ax) * t, o.ay + (o.by - o.ay) * t + Math.sin(t * Math.PI) * far * 0.14, o.az + (o.bz - o.az) * t), q.identity(), s.setScalar(1 + t))); }
    water.count = n; if (n) water.instanceMatrix.needsUpdate = true;
  }
  return { update, get counts() { return { blocks: flying.length, flames: flames.count, smoke: puffs.length, drops: drops.length }; } };
}
