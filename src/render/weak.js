// Marks the weak points of a failing building for Trojans: pulsing targets, seen through walls, that burst when hit.
import * as THREE from 'three';

const MAX = 64, REACH = 320, BURST = 0.45;

export function createWeakShow(scene, events, weak) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0;
  const at = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3), look = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 2), 2); g.setAttribute('at', at); g.setAttribute('look', look); // look: strength, burst (0 to 1)
  const time = { value: 0 }, aspect = { value: 1.6 }, least = { value: 0.03 };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { time, aspect, least }, transparent: true, depthWrite: false, depthTest: false,
    vertexShader: `attribute vec3 at; attribute vec2 look; uniform float aspect, least; varying vec2 vP; varying vec2 vL;
      void main() { vP = position.xy; vL = look; vec4 c = projectionMatrix * viewMatrix * vec4(at, 1.); float h = max(1.1 * projectionMatrix[1][1], least * c.w) * (1. + look.y * 1.6); c.xy += vec2(position.x / aspect, position.y) * h; gl_Position = c; }`,
    fragmentShader: `uniform float time; varying vec2 vP; varying vec2 vL;
      float ring(float d, float r, float w) { return 1. - smoothstep(w, w + .05, abs(d - r)); }
      void main() { float d = length(vP), beat = fract(time * .9), core = 1. - smoothstep(.2, .26, d);
        float wave = ring(d, mix(.95, .3, beat), .03) * beat, cross = (1. - smoothstep(.035, .07, min(abs(vP.x), abs(vP.y)))) * step(.62, d) * step(d, .92);
        float line = max(max(ring(d, .55, .07), cross), core), edge = max(ring(d, .55, .13), 1. - smoothstep(.27, .33, d));
        vec3 col = mix(vec3(.25, 0., .01), mix(vec3(1., .13, .05), vec3(1., .62, .05), core), line); float a = max(max(line, edge * .75), wave * .8);
        if (vL.y > 0.) { a = ring(d, .35 + vL.y * .5, .12) * (1. - vL.y); col = vec3(1., .8, .3); }
        a *= vL.x; if (a < .01) discard; gl_FragColor = vec4(col, a);
        #include <colorspace_fragment>
      }` }));
  mesh.frustumCulled = false; mesh.renderOrder = 6; scene.add(mesh);
  const bursts = []; events.on('weakhit', ({ point }) => bursts.push({ ...point, t: 0 }));
  return { get count() { return g.instanceCount; }, update(dt, camera, on) {
    time.value += dt; aspect.value = camera.aspect; let n = 0; const c = camera.position;
    const put = (p, a, burst) => { if (n < MAX && a > 0) { at.setXYZ(n, p.x, p.y, p.z); look.setXY(n++, a, burst); } };
    if (on) for (const w of weak.all.values()) for (const p of w.points) if (!p.hit) put(p, Math.min(1, (1 - Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z) / REACH) * 4), 0);
    for (let i = bursts.length - 1; i >= 0; i--) { const b = bursts[i]; if ((b.t += dt) > BURST) bursts.splice(i, 1); else if (on) put(b, 1, b.t / BURST); }
    g.instanceCount = n; if (n) at.needsUpdate = look.needsUpdate = true;
  } };
}
