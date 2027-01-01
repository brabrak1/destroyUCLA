// Renderer, sky, sun and the one shadow map, which is redrawn only when the view has moved or something broke.
import * as THREE from 'three';
import { size } from '../ui/sideways.js';

const SUN = new THREE.Vector3(-0.52, 0.74, 0.43).normalize(), REACH = 95;
export function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, 0.2, 3600); camera.rotation.order = 'YXZ';
  scene.fog = new THREE.Fog('#cfdbe4', 350, 2300);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sun: { value: SUN } },
    vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec3 d; uniform vec3 sun; void main() { vec3 n = normalize(d); float h = max(n.y, 0.); vec3 c = mix(vec3(.63, .72, .79), vec3(.13, .32, .66), pow(h, .55)); float s = max(dot(n, sun), 0.); c += vec3(1., .8, .5) * (pow(s, 900.) * 6. + pow(s, 12.) * .16); gl_FragColor = vec4(c, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
  sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky);
  scene.add(new THREE.HemisphereLight('#cfe0f2', '#a89878', 2.3));
  const sun = new THREE.DirectionalLight('#fff0d6', 3.0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.12;
  Object.assign(sun.shadow.camera, { left: -REACH, right: REACH, top: REACH, bottom: -REACH, near: 1, far: 520 }); scene.add(sun, sun.target);
  const at = new THREE.Vector3(1e9, 0, 0), want = new THREE.Vector3(); let since = 0, stale = true;
  function resize() { const [w, h] = size(); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  function setScale(s) { renderer.setPixelRatio(s); resize(); }
  setScale(Math.min(devicePixelRatio, 1.5)); addEventListener('resize', resize);
  return {
    renderer, scene, camera, sun, setScale, damaged() { stale = true; },
    render(dt, focus, ahead) {
      since += dt; want.set(focus.x + ahead.x * 45, focus.y, focus.z + ahead.z * 45); // more of the map in front than behind
      if ((stale && since > 0.12) || at.distanceTo(want) > 9) {
        const t = (REACH * 2) / 2048; at.set(Math.round(want.x / t) * t, want.y, Math.round(want.z / t) * t);
        sun.target.position.copy(at); sun.position.copy(at).addScaledVector(SUN, 260); sun.target.updateMatrixWorld(); renderer.shadowMap.needsUpdate = true; stale = false; since = 0;
      }
      sky.position.copy(camera.position); renderer.render(scene, camera);
    },
  };
}
