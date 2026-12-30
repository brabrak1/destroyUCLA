// Blocky people: the player, the builders and the raiders.
import * as THREE from 'three';
import { TEAMS } from '../../../src/config.js';
const cube = new THREE.BoxGeometry(1, 1, 1), mats = new Map(), mat = (c) => { if (!mats.has(c)) mats.set(c, new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 })); return mats.get(c); };
export function createFigure(team, { hat = null, tool = null } = {}) {
  const root = new THREE.Group(), t = TEAMS[team], part = (c, w, h, d, x, y, z, to = root) => { const m = new THREE.Mesh(cube, mat(c)); m.scale.set(w, h, d); m.position.set(x, y, z); to.add(m); return m; };
  const limb = (x, y) => { const g = new THREE.Group(); g.position.set(x, y, 0); root.add(g); return g; };
  part(t.color, 0.5, 0.62, 0.28, 0, 1.12, 0); part(t.accent, 0.51, 0.1, 0.29, 0, 1.2, 0); part('#d9a47c', 0.32, 0.32, 0.32, 0, 1.6, 0); part('#22262b', 0.05, 0.05, 0.02, -0.08, 1.62, 0.165); part('#22262b', 0.05, 0.05, 0.02, 0.08, 1.62, 0.165);
  if (hat) { part(hat, 0.38, 0.14, 0.38, 0, 1.8, 0); part(hat, 0.44, 0.04, 0.5, 0, 1.74, 0.04); } else part('#4a3526', 0.35, 0.12, 0.35, 0, 1.79, 0);
  const legs = [-0.13, 0.13].map((x) => { const g = limb(x, 0.82); part('#2d3440', 0.21, 0.74, 0.24, 0, -0.37, 0, g); part('#f0f0f0', 0.22, 0.1, 0.32, 0, -0.77, 0.03, g); return g; });
  const arms = [-0.33, 0.33].map((x) => { const g = limb(x, 1.38); part(t.color, 0.15, 0.34, 0.2, 0, -0.14, 0, g); part('#d9a47c', 0.13, 0.32, 0.16, 0, -0.44, 0, g); return g; });
  const hand = new THREE.Group(); hand.position.set(0, -0.58, 0.05); arms[0].add(hand); // the right hand, seen from behind facing +z
  const tools = { pickaxe() { part('#7a5a3a', 0.05, 0.05, 0.8, 0, 0, 0.3, hand); part('#8d959c', 0.09, 0.62, 0.09, 0, 0, 0.68, hand); }, rpg() { part('#4c5638', 0.16, 0.16, 1.2, 0, 0.1, 0.2, hand); part('#8a2b22', 0.2, 0.2, 0.26, 0, 0.1, 0.86, hand); }, missile() { part('#30363d', 0.2, 0.28, 0.08, 0, 0.05, 0.15, hand); part('#ff4a3d', 0.05, 0.05, 0.03, 0, 0.12, 0.2, hand); }, wrench() { part('#aeb7bf', 0.07, 0.07, 0.62, 0, 0, 0.26, hand); part('#aeb7bf', 0.22, 0.08, 0.14, 0, 0, 0.58, hand); part(TEAMS.ucla.accent, 0.08, 0.08, 0.2, 0, 0, 0.06, hand); } };
  const pack = new THREE.Group(), flames = [-0.12, 0.12].map((x) => { part('#8d959c', 0.18, 0.5, 0.18, x, 1.15, -0.24, pack); part('#3a4046', 0.12, 0.1, 0.12, x, 0.86, -0.24, pack); return part('#ff9a2e', 0.1, 0.3, 0.1, x, 0.66, -0.24, pack); }); pack.visible = false; root.add(pack); // the jetpack
  let phase = 0, swing = 0, held = null;
  const shade = new THREE.Mesh(new THREE.CircleGeometry(0.42, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.28, depthWrite: false })); shade.position.y = 0.04; root.add(shade);
  const api = { root, swing() { swing = 1; }, jetpack(on) { pack.visible = on; }, hold(name) { if (name === held) return; held = name; hand.clear(); tools[name]?.(); },
    update(dt, st, heading, busy = false) {
      root.position.set(st.x, st.y, st.z); const d = Math.atan2(Math.sin(heading - root.rotation.y), Math.cos(heading - root.rotation.y)); root.rotation.y += d * Math.min(1, dt * 14);
      const v = dt > 0 ? st.moved / dt : 0; phase += st.moved * 2.1; const a = Math.min(0.9, v * 0.13) * Math.sin(phase); swing = Math.max(0, swing - dt * 3.4); const s = busy ? 0.5 + 0.5 * Math.sin(performance.now() / 130) : Math.sin(swing * Math.PI);
      legs[0].rotation.x = st.grounded ? a : 0.5; legs[1].rotation.x = st.grounded ? -a : -0.4; arms[1].rotation.x = -a; arms[0].rotation.x = busy || swing ? -1.6 + s * 1.1 : held ? -0.85 : a;
      if (pack.visible) for (const f of flames) { f.scale.y = 0.22 + Math.random() * 0.12 + Math.max(0, st.vy) * 0.02; f.position.y = 0.81 - f.scale.y / 2; }
      root.rotation.x = 0; root.rotation.z = 0; if (st.flung > 0) root.rotation.z = st.flung * 5.7; shade.visible = st.grounded;
    } };
  api.hold(tool); return api;
}
