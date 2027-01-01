// The shield over a building: a clear blue dome with a bright rim, that ripples where it is hit and blinks in its last seconds.
// It is a whole ellipsoid with its middle on the ground, so that it meets the ground on a slope too; the ground hides the lower half.
import * as THREE from 'three';

const ROOM = 2, WIDE = 0.7; // metres clear of the walls; how much of the way out a corner may use on the plan, the rest is left for its height
function fit(s) { // turned along the building's longest wall, and as small as holds all of it
  let long = 0, a = 0; for (const f of s.footprint) for (let i = 0, j = f.length - 2; i < f.length; j = i, i += 2) { const dx = f[i] - f[j], dz = f[i + 1] - f[j + 1], l = Math.hypot(dx, dz); if (l > long) { long = l; a = Math.atan2(dz, dx); } }
  const ca = Math.cos(a), sa = Math.sin(a), at = []; for (const f of s.footprint) for (let i = 0; i < f.length; i += 2) at.push([f[i] * ca + f[i + 1] * sa, f[i + 1] * ca - f[i] * sa]);
  const side = (n) => [Math.min(...at.map((p) => p[n])), Math.max(...at.map((p) => p[n]))], [u0, u1] = side(0), [v0, v1] = side(1), u = (u0 + u1) / 2, v = (v0 + v1) / 2, hu = (u1 - u0) / 2 + ROOM, hv = (v1 - v0) / 2 + ROOM;
  const out = Math.sqrt(Math.max(...at.map(([p, q]) => ((Math.abs(p - u) + ROOM) / hu) ** 2 + ((Math.abs(q - v) + ROOM) / hv) ** 2)) / WIDE), high = (s.box.y1 - s.box.y0 + ROOM) / Math.sqrt(1 - WIDE);
  return { x: u * ca - v * sa, y: s.box.y0, z: u * sa + v * ca, angle: -a, rx: hu * out, ry: Math.max(high, Math.min(hu, hv) * out * 0.6), rz: hv * out };
}

export function createShieldShow(scene, events, shop) {
  const shown = new Map(), ball = new THREE.SphereGeometry(1, 64, 40), time = { value: 0 };
  function raise(s) {
    const d = fit(s), look = { time, hit: { value: new THREE.Vector3() }, since: { value: 9 }, strength: { value: 0 } };
    const mesh = new THREE.Mesh(ball, new THREE.ShaderMaterial({ uniforms: look, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'varying vec3 w; varying vec3 n; void main() { vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; n = mat3(modelMatrix) * (normal / vec3(dot(modelMatrix[0].xyz, modelMatrix[0].xyz), dot(modelMatrix[1].xyz, modelMatrix[1].xyz), dot(modelMatrix[2].xyz, modelMatrix[2].xyz))); gl_Position = projectionMatrix * viewMatrix * p; }',
      fragmentShader: `uniform float time, since, strength; uniform vec3 hit; varying vec3 w; varying vec3 n;
      void main() {
        float rim = pow(1. - abs(dot(normalize(n), normalize(cameraPosition - w))), 2.5), band = smoothstep(.96, 1., sin(w.y * .35 - time * 1.3));
        float ring = (1. - smoothstep(0., 2.5, abs(distance(w, hit) - since * 45.))) * max(0., 1. - since * 1.4), flash = max(0., 1. - since * 3.) * (1. - smoothstep(0., 14., distance(w, hit)));
        float a = (.2 + .55 * rim + .07 * band + .6 * ring + .5 * flash) * strength;
        gl_FragColor = vec4(mix(vec3(.05, .32, 1.), vec3(.75, .92, 1.), clamp(rim * .5 + ring + flash, 0., 1.)), min(a, .85));
        #include <colorspace_fragment>
      }` }));
    mesh.scale.set(d.rx, d.ry, d.rz); mesh.rotation.y = d.angle; mesh.position.set(d.x, d.y, d.z); mesh.renderOrder = 5; scene.add(mesh); return { mesh, look, up: 0 };
  }
  events.on('deflected', ({ structure, at }) => { const o = shown.get(structure); if (o) { o.look.hit.value.set(at.x, at.y, at.z); o.look.since.value = 0; } });
  return { shown, fit, update(dt) {
    time.value += dt; for (const [s, left] of shop.shields) { if (!shown.has(s)) shown.set(s, raise(s)); const o = shown.get(s); o.up = Math.min(1, o.up + dt * 2); o.look.since.value += dt; o.look.strength.value = o.up * (left < 10 ? 0.6 + 0.4 * Math.sin(left * 9) : 1); }
    for (const [s, o] of shown) if (!shop.shields.has(s)) { scene.remove(o.mesh); o.mesh.material.dispose(); shown.delete(s); }
  } };
}
