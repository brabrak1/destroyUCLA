// The Bruins' camps, flat and grey while they are wrecked, and the Trojans' buses on their way in and out.
import * as THREE from 'three';
import { BUSES, CAMPS } from '../config.js';

const flat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true });
const part = (g, mat, x, y, z, parent) => { const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; }, box = (x, y, z) => new THREE.BoxGeometry(x, y, z);

export function createOutposts(scene, events, camps, terrain) {
  // ---- camps
  const wedge = (w, h, l) => new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]), { depth: l, bevelEnabled: false }).translate(0, 0, -l / 2);
  const cloth = flat('#2774AE'), gold = flat('#FFD100'), dark = flat('#10304a'), ash = flat('#4c4a48'), wood = flat('#8a6238'), steel = flat('#d8dde2'), tent = wedge(3.6, 2.5, 4.4), trim = wedge(3.8, 2.66, 0.35), door = wedge(1.5, 1.7, 0.1), crate = box(0.9, 0.7, 0.9), pole = new THREE.CylinderGeometry(0.06, 0.08, 6.5, 8), flag = box(2.2, 1.2, 0.05).translate(1.1, 0, 0), shown = [];
  function pitch(c) {
    const root = new THREE.Group(), tents = [], lie = (o, a) => { o.position.set(Math.cos(a) * CAMPS.size, 0, Math.sin(a) * CAMPS.size); o.position.y = terrain.heightAt(c.x + o.position.x, c.z + o.position.z) - c.y - 0.05; }; root.position.set(c.x, c.y, c.z); scene.add(root);
    for (let i = 0; i < 5; i++) { const g = new THREE.Group(), a = 0.5 + i * 1.257; lie(g, a); g.rotation.y = -a - Math.PI / 2; root.add(g); part(tent, cloth, 0, 0, 0, g); part(trim, gold, 0, 0, 2.05, g); part(trim, gold, 0, 0, -2.05, g); part(door, dark, 0, 0, 2.22, g); part(door, dark, 0, 0, -2.22, g); tents.push(g); }
    const goods = new THREE.Group(); lie(goods, 0.5 + 0.63); root.add(goods); part(crate, wood, 0, 0.35, 0, goods); part(crate, wood, 1, 0.35, 0.2, goods).rotation.y = 0.4; part(crate, wood, 0.4, 1.05, 0.1, goods).rotation.y = 0.2;
    const mast = new THREE.Group(); root.add(mast); part(pole, steel, 0, 3.25, 0, mast); const cloths = part(flag, cloth, 0, 5.8, 0, mast); part(box(2.2, 0.25, 0.07).translate(1.1, 0, 0), gold, 0, 5.8, 0, mast);
    return { c, root, tents, mast, cloths, up: c.down ? 0 : 1, was: null };
  }
  function drawCamps(dt) {
    let stale = false; while (shown.length > camps.list.length || shown.some((o, i) => o.c !== camps.list[i])) { scene.remove(shown.pop().root); } while (shown.length < camps.list.length) { shown.push(pitch(camps.list[shown.length])); stale = true; }
    for (const o of shown) {
      const down = o.c.down > 0, to = down ? 0 : 1; if (o.up !== to) { o.up = to > o.up ? Math.min(1, o.up + dt * 1.2) : Math.max(0, o.up - dt * 4); stale = true; }
      if (o.was !== down) { o.was = down; stale = true; o.root.traverse((m) => { if (!m.isMesh) return; m.userData.own ??= m.material; m.material = down ? ash : m.userData.own; }); }
      if (!stale) continue; o.tents.forEach((t, i) => { t.scale.set(1 + (1 - o.up) * 0.35, 0.14 + 0.86 * o.up, 1); t.rotation.z = (1 - o.up) * (i % 2 ? 0.1 : -0.1); }); o.mast.rotation.x = (1 - o.up) * 1.45;
    }
    return stale;
  }
  // ---- buses, along the z axis
  const red = flat('#990000'), glass = new THREE.MeshStandardMaterial({ color: '#1c2833', roughness: 0.25 }), tyre = flat('#1a1a1c'), yellow = flat('#FFC72C'), wheel = new THREE.CylinderGeometry(0.55, 0.55, 0.35, 14).rotateZ(Math.PI / 2), buses = [], drops = []; // drops: where one let its raiders out a short while ago, for the maps
  function coach() {
    const g = new THREE.Group(); part(box(2.7, 2.5, 11), red, 0, 1.95, 0, g); part(box(2.5, 0.25, 10.4), yellow, 0, 3.3, 0, g); part(box(2.76, 0.3, 11.06), yellow, 0, 1.35, 0, g); part(box(2.4, 1.3, 0.1), glass, 0, 2.35, 5.5, g); part(box(2, 0.9, 0.1), glass, 0, 2.45, -5.5, g);
    for (let i = 0; i < 6; i++) part(box(2.78, 0.95, 1.3), glass, 0, 2.5, -4.4 + i * 1.6, g); part(box(2.8, 2, 1), glass, 0, 1.75, 4.55, g); for (const x of [-0.85, 0.85]) part(box(0.5, 0.3, 0.1), yellow, x, 1, 5.55, g); for (const x of [-1.2, 1.2]) for (const z of [-3.4, 3.3]) part(wheel, tyre, x, 0.55, z, g); return g;
  }
  events.on('bus', (e) => { const root = coach(); scene.add(root); buses.push({ ...e, root, age: 0, state: { x: e.x, y: 0, z: e.z, moved: 0 } }); });
  function drawBuses(dt) {
    for (const o of drops) o.left -= dt; while (drops[0]?.left <= 0) drops.shift(); const { drive, stay, run } = BUSES; for (let i = buses.length - 1; i >= 0; i--) {
      const b = buses[i]; b.age += dt; const out = b.age - drive - stay; if (out > drive) { scene.remove(b.root); buses.splice(i, 1); drops.push({ x: b.x, z: b.z, left: BUSES.seen }); continue; }
      const at = b.age < drive ? -run * (1 - b.age / drive) ** 2 : out < 0 ? 0 : run * (out / drive) ** 2, sx = Math.sin(b.angle), sz = Math.cos(b.angle), x = b.x + sx * at, z = b.z + sz * at, lo = terrain.heightAt(x - sx * 3.4, z - sz * 3.4), hi = terrain.heightAt(x + sx * 3.4, z + sz * 3.4);
      b.state.moved = Math.hypot(x - b.state.x, z - b.state.z); Object.assign(b.state, { x, y: (lo + hi) / 2, z }); b.root.position.set(x, (lo + hi) / 2, z); b.root.rotation.set(-Math.atan2(hi - lo, 6.8), b.angle, 0, 'YXZ');
    } return buses.length > 0;
  }
  return { buses, drops, update(dt) { const a = drawCamps(dt), b = drawBuses(dt); return a || b; } };
}
