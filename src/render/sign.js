// Draws the letters that can be rearranged: the spare ones drop off and lie on the ground, the ones that stay slide together.
import * as THREE from 'three';

const DEEP = 0.08, ease = (t) => t * t * (3 - 2 * t), part = (t, a, l) => Math.max(0, Math.min(1, (t - a) / l));
export function createSignShow(scene, sign) {
  if (!sign.building) return { update() {} };
  const { letters, at } = sign, n = letters.reduce((k, c) => k + c.bars.length, 0), o = at(0, 0), a = at(1, 0), b = at(0, 0, 1);
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#3A3330', roughness: 0.8 }), n); mesh.castShadow = mesh.receiveShadow = true;
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(sign.mid.x, sign.mid.y, sign.mid.z), 6); scene.add(mesh);
  const frame = new THREE.Matrix4().makeBasis(new THREE.Vector3(a.x - o.x, 0, a.z - o.z), new THREE.Vector3(0, 1, 0), new THREE.Vector3(b.x - o.x, 0, b.z - o.z)).setPosition(o.x, 0, o.z); // along the wall, up, out of it
  const rest = letters.map((c, i) => { const t = 0.75 + ((i * 37) % 10) / 12, s = c.s + (((i * 53) % 10) - 5) / 25; return { s, t, y: sign.ground(s, t) + 0.06, turn: (((i * 71) % 10) - 5) / 6 }; }); // where a spare letter comes to lie
  const m = new THREE.Matrix4(), l = new THREE.Matrix4(), box = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1); let drawn = -1;
  function draw() {
    let k = 0;
    letters.forEach((c, i) => {
      let s = c.s, y = c.y, t = DEEP / 2; e.set(0, 0, 0);
      if (c.to === null) { // hangs loose for a moment, then falls on its back and bounces once
        const from = i * 0.06, loose = part(sign.clock, from, 0.22), f = part(sign.clock, from + 0.22, 0.55), hop = part(sign.clock, from + 0.77, 0.25), r = rest[i];
        s += (r.s - s) * f; y += (r.y - y) * f * f + Math.sin(hop * Math.PI) * 0.1; t += (r.t - t) * f; e.set((-Math.PI / 2) * ease(f), r.turn * f, Math.sin(loose * Math.PI * 3) * 0.22 * (1 - f));
      } else { const f = part(sign.clock, 0.75 + i * 0.09, 0.6); s += (c.to - s) * ease(f); y += Math.sin(f * Math.PI) * 0.1; t += Math.sin(f * Math.PI) * 0.12; e.z = Math.sin(f * Math.PI * 2) * 0.12; }
      const there = sign.holds(c.s, c.y); l.compose(v.set(s, y, t), q.setFromEuler(e), one).premultiply(frame); // a letter goes with the wall it was fixed to
      for (const [x0, x1, y0, y1] of c.bars) { box.makeScale(there ? x1 - x0 : 0, there ? y1 - y0 : 0, there ? DEEP : 0).setPosition((x0 + x1) / 2, (y0 + y1) / 2, 0); mesh.setMatrixAt(k++, m.multiplyMatrices(l, box)); }
    });
    mesh.instanceMatrix.needsUpdate = true;
  }
  let look = 0;
  return { mesh, update(dt) { if ((look += dt) > 0.15) { look = 0; drawn = -1; } if (sign.clock === drawn) return false; const moving = drawn >= 0; drawn = sign.clock; draw(); return moving; } };
}
