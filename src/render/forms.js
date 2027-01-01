// What a Trojan with a power looks like: the bulldozer around them, or the Colossus: the same Trojan as tall as a building, with a flaming sword.
import * as THREE from 'three';
import { SHOP } from '../config.js';

const mat = (color, more = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...more });
export function createForms(scene, shop) {
  const shown = new Map(), red = mat('#990000'), gold = mat('#FFC72C'), dark = mat('#2b2f33'), steel = mat('#aab3bb', { metalness: 0.5, roughness: 0.4 });
  const box = (to, w, h, d, m, x, y, z, turn = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.x = turn; o.castShadow = true; to.add(o); return o; };

  function dozer() { // facing +z, like the figures
    const g = new THREE.Group(), belts = []; box(g, 2, 1, 3.4, red, 0, 1.25, -0.2); box(g, 1.5, 0.8, 1.5, red, 0, 2, 0.75); box(g, 1.55, 0.12, 1.55, gold, 0, 2.42, 0.75);
    for (const s of [-1, 1]) { box(g, 0.62, 1.05, 3.9, dark, s * 1.25, 0.6, -0.1); for (let i = 0; i < 9; i++) belts.push(Object.assign(box(g, 0.7, 0.1, 0.22, steel, s * 1.25, 1.15, 0), { i })); box(g, 0.16, 0.2, 2.6, gold, s * 1.62, 0.75, 1.3); box(g, 0.1, 1.7, 0.1, dark, s * 0.9, 2.6, -1.6); box(g, 0.1, 1.7, 0.1, dark, s * 0.9, 2.6, -0.1); }
    box(g, 2.1, 0.12, 1.9, gold, 0, 3.5, -0.85); const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.1, 10), steel); pipe.position.set(0.5, 2.9, 1.1); g.add(pipe);
    box(g, 3.9, 1.5, 0.16, steel, 0, 0.95, 2.7, -0.12); box(g, 3.9, 0.3, 0.4, gold, 0, 0.25, 2.85, 0.3); box(g, 3.9, 0.22, 0.4, gold, 0, 1.7, 2.75, -0.5); return { g, belts };
  }
  const hot = mat('#ffb25e', { emissive: '#ff5a10', emissiveIntensity: 1.1, roughness: 0.4 }), flame = [['#ff5a12', 0.55], ['#ffc23d', 0.85]].map(([color, opacity]) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })), tongue = new THREE.ConeGeometry(0.1, 1, 7).translate(0, 0.5, 0);
  function sword() { // in the hand, the blade along +z
    const g = new THREE.Group(), fire = [], blade = new THREE.Shape([[-0.075, 0.2], [-0.085, 1.15], [0, 1.42], [0.085, 1.15], [0.075, 0.2]].map(([x, y]) => new THREE.Vector2(x, y)));
    const b = new THREE.Mesh(new THREE.ExtrudeGeometry(blade, { depth: 0.03, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1 }).translate(0, 0, -0.015).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), hot); b.castShadow = true; g.add(b);
    box(g, 0.05, 0.05, 0.36, dark, 0, 0, 0.02); box(g, 0.08, 0.4, 0.07, gold, 0, 0, 0.19); box(g, 0.09, 0.09, 0.08, gold, 0, 0, -0.18);
    for (let i = 0; i < 22; i++) { const m = new THREE.Mesh(tongue, flame[i % 2]); m.position.set((i % 3 - 1) * 0.02, ((i * 7) % 5 - 2) * 0.03, 0.28 + (i / 21) * 1.08); m.renderOrder = 2 + (i % 2); g.add(m); fire.push(m); } return { g, fire };
  }
  const up = new THREE.Vector3(), turned = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
  function burn(w) { // flames point up however the sword is held
    w.g.getWorldQuaternion(turned).invert(); w.fire.forEach((m, i) => { up.set(Math.sin(clock * 5 + i) * 0.25, 1, Math.cos(clock * 4 + i * 2) * 0.25).normalize().applyQuaternion(turned); m.quaternion.setFromUnitVectors(Y, up); const n = (i % 2 ? 0.2 : 0.34) * (0.75 + 0.35 * Math.sin(clock * 13 + i * 2.4)); m.scale.set(i % 2 ? 0.6 : 1, n, i % 2 ? 0.6 : 1); });
  }

  let clock = 0;
  return {
    // Call for every figure after it has been drawn as a person. at: { x, y, z, moved }
    dress(figure, actor, dt) {
      const item = shop.power(actor)?.item, body = SHOP[item]?.body; let o = shown.get(figure); if (!o) { if (!body) return; shown.set(figure, o = { roll: 0 }); } o.seen = true;
      const big = body?.size ?? 1; figure.grow(big); if (big > 1 && !o.sword) { o.sword = sword(); figure.hand.add(o.sword.g); } if (o.sword) { o.sword.g.visible = big > 1; if (big > 1) burn(o.sword); }
      const drive = item === 'bulldozer'; if (drive && !o.dozer) { o.dozer = dozer(); scene.add(o.dozer.g); } if (!o.dozer) return; const g = o.dozer.g, r = figure.root; g.visible = drive && r.visible; if (!drive) return;
      g.position.copy(r.position); g.rotation.y = r.rotation.y; g.position.y += Math.sin(clock * 38) * 0.012; r.position.y += 1.35; r.translateZ(-0.85); // up in the cab
      o.roll += figure.moved * 1; for (const b of o.dozer.belts) b.position.z = 1.75 - (((b.i * 0.42 - o.roll) % 3.78) + 3.78) % 3.78;
    },
    update(dt) { clock += dt; for (const [f, o] of shown) { if (!o.seen || !f.root.visible) { if (o.dozer) o.dozer.g.visible = false; } if (!o.seen && !f.root.parent) { if (o.dozer) scene.remove(o.dozer.g); shown.delete(f); } o.seen = false; } },
  };
}
