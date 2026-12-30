import * as THREE from 'three';
import '@fontsource/barlow-condensed/500.css'; import '@fontsource/barlow-condensed/700.css';
import { createStage } from '../../../src/render/stage.js';
import { createFigure } from './old-figures.js';
import * as A from './heroes.js?v=2'; import * as B from './blocks.js?v=2'; import * as C from './people.js?v=3';

const now = { trojan: (o) => createFigure('usc', { tool: 'pickaxe' }), bear: (o) => createFigure('ucla', o.builder ? { hat: '#FFD100', tool: 'wrench' } : { tool: 'wrench' }) };
export const LOOKS = { now, a: A, b: B, c: C };
const TEXT = { now: ['In the game now', 'Plain boxes, one joint in each arm and leg.'], a: ['A. Title screen', 'The Trojan and bear from your title art, with hard shading and ink outlines.'], b: ['B. Toy blocks', 'The same cast in chunky bevelled blocks, nearest to the current style.'], c: ['C. Game day', 'People: a football player and fans against a campus repair crew.'], all: ['Side by side', 'Both player characters in every style.'] };
const ROLE = [['USC player', 'trojan', {}], ['USC raider', 'trojan', { raider: true }], ['UCLA player', 'bear', {}], ['UCLA builder', 'bear', { builder: true, fur: 1 }]];

const stage = createStage(document.querySelector('canvas')), { scene, camera, sun } = stage; Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias = 0.02;
const floor = document.createElement('canvas'); floor.width = floor.height = 256; const x = floor.getContext('2d'); x.fillStyle = '#b9a995'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = ['#c4b39c', '#bba992', '#c9baa5', '#b6a48e'][(i * 3 + j * 5) % 4]; x.fillRect(i * 64 + 1, j * 64 + 1, 62, 62); }
const tex = new THREE.CanvasTexture(floor); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(60, 60); tex.anisotropy = 8; const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 })); ground.receiveShadow = true; scene.add(ground);

const q = new URLSearchParams(location.search), state = { look: q.get('look') ?? 'a', move: q.get('move') ?? 'idle', yaw: +(q.get('yaw') ?? 0.3), pitch: 0.1, zoom: +(q.get('zoom') ?? 1), spin: 0 };
const cast = new THREE.Group(), tags = document.querySelector('#tags'); scene.add(cast); let list = [];
function show(look) {
  state.look = look; cast.clear(); tags.replaceChildren(); list = [];
  const rows = look === 'all' ? Object.entries(LOOKS).flatMap(([k, L]) => [0, 2].map((i) => [L, ROLE[i], TEXT[k][0]])) : ROLE.map((r) => [LOOKS[look], r, r[0]]), gap = look === 'all' ? 1.25 : 1.45;
  rows.forEach(([L, [, kind, o], label], i) => { const f = L[kind]({ ...o, idle: i * 1.3 }), st = { x: (i - (rows.length - 1) / 2) * gap, y: 0, z: 0, vy: 0, moved: 0, grounded: true, flung: 0 }; f.root.traverse((m) => { if (m.isMesh && !m.material.transparent) m.castShadow = true; }); cast.add(f.root); const tag = document.createElement('span'); if (look !== 'all' || i % 2 === 0) tag.textContent = label; tags.append(tag); list.push({ f, st, tag, off: look === 'all' ? gap / 2 : 0, next: 0.4 + i * 0.25 }); });
  document.querySelector('h1').textContent = TEXT[look][0]; document.querySelector('p').textContent = TEXT[look][1]; mark();
}
function mark() { for (const b of document.querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.look ? b.dataset.look === state.look : b.dataset.move ? b.dataset.move === state.move : String(state.yaw) === b.dataset.yaw); }
document.addEventListener('click', (e) => { const d = e.target.dataset ?? {}; if (d.look) show(d.look); if (d.move) { state.move = d.move; mark(); } if (d.yaw) { state.yaw = +d.yaw; mark(); } });
const cv = stage.renderer.domElement; cv.addEventListener('pointerdown', (e) => cv.setPointerCapture(e.pointerId)); cv.addEventListener('pointermove', (e) => { if (e.buttons) { state.yaw -= e.movementX * 0.008; state.pitch = Math.min(1.2, Math.max(0.02, state.pitch + e.movementY * 0.005)); mark(); } }); cv.addEventListener('wheel', (e) => { e.preventDefault(); state.zoom = Math.min(2.5, Math.max(0.35, state.zoom * Math.exp(e.deltaY * 0.001))); }, { passive: false });

const head = document.querySelector('header'), foot = document.querySelector('footer'), speed = { idle: 0, walk: 4.2, run: 9, swing: 0, work: 0, fly: 10 }, v = new THREE.Vector3(); let last = performance.now();
export function tick(dt) {
  for (const o of list) { // each walks on the spot, turned instead of the camera, so the light stays put
    o.st.moved = speed[state.move] * dt; o.st.grounded = state.move !== 'fly'; o.st.y = state.move === 'fly' ? 0.45 + Math.sin(performance.now() / 500 + o.st.x) * 0.08 : 0; o.f.jetpack(state.move === 'fly');
    if (state.move === 'swing' && (o.next -= dt) < 0) { o.f.swing(); o.next = 1.15; } o.f.root.rotation.y = state.yaw; o.f.update(dt, o.st, state.yaw, state.move === 'work');
  }
  const wide = (list.length * (state.look === 'all' ? 1.25 : 1.45) + 0.3) / 2, fov = 28, t = Math.tan((fov * Math.PI) / 360), top = head.offsetTop + head.offsetHeight, low = foot.offsetHeight, room = Math.max(0.3, 1 - (top + low) / innerHeight), d = Math.max(wide / (t * camera.aspect), 1.3 / (t * room)) * state.zoom; // keep clear of the title and the buttons
  camera.setViewOffset(innerWidth, innerHeight, 0, (low - top) / 2, innerWidth, innerHeight);
  if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); } camera.position.set(0, 0.95 + Math.sin(state.pitch) * d, Math.cos(state.pitch) * d); camera.lookAt(0, 0.86, 0); camera.updateMatrixWorld();
  stage.damaged(); stage.render(dt, { x: 0, y: 0, z: 0 }, { x: 0, z: 0 });
  for (const o of list) { v.set(o.st.x + o.off, -0.12, 0.3).project(camera); o.tag.style.transform = `translate(${((v.x + 1) / 2) * innerWidth}px, ${((1 - v.y) / 2) * innerHeight}px) translate(-50%, 0)`; }
}
show(state.look); window.mock = { state, show, tick, LOOKS, stage, list: () => list };
(function loop() { const n = performance.now(); tick(Math.min(0.05, (n - last) / 1000)); last = n; requestAnimationFrame(loop); })();
