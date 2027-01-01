// Rockets in flight, the missile's target ring and its fall, and wrench sparks.
import * as THREE from 'three';
export function createEffects(scene, events, tools) {
  const rocket = () => { const g = new THREE.Group(), a = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.8, 8).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#4d5a3c' })), b = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffb84d' })); b.position.z = -0.5; const c = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 8).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#b3101c' })); c.position.z = 0.55; g.add(a, b, c); return g; };
  const ball = () => { const g = new THREE.Group(); for (const [r, color] of [[0.42, '#ff6a12'], [0.28, '#ffd86b']]) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), new THREE.MeshBasicMaterial({ color, transparent: r > 0.4, opacity: r > 0.4 ? 0.7 : 1 })); g.add(m); } return g; };
  const pool = [], strikes = new Map(), v = new THREE.Vector3();
  const ring = new THREE.RingGeometry(0.88, 1, 48).rotateX(-Math.PI / 2), red = new THREE.MeshBasicMaterial({ color: '#ff3b2f', transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthTest: false });
  const sparks = [], points = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), new THREE.MeshBasicMaterial({ color: '#8fd4ff' }), 80); points.frustumCulled = false; points.count = 0; scene.add(points); const m = new THREE.Matrix4();
  events.on('fix', ({ point }) => { for (let i = 0; i < 4 && sparks.length < 80; i++) sparks.push({ x: point.x, y: point.y, z: point.z, vx: (Math.random() - 0.5) * 4, vy: 1 + Math.random() * 3, vz: (Math.random() - 0.5) * 4, t: 0.5 }); });
  return { update(dt) {
    tools.rockets.forEach((r, i) => { const kind = r.tool === 'fireball' ? 'ball' : 'rocket'; if (pool[i]?.kind !== kind) { if (pool[i]) scene.remove(pool[i]); pool[i] = kind === 'ball' ? ball() : rocket(); pool[i].kind = kind; scene.add(pool[i]); } const g = pool[i]; if (kind === 'ball') g.scale.setScalar(1 + Math.random() * 0.25); g.visible = true; g.position.set(r.x, r.y, r.z); g.lookAt(v.set(r.x + r.dx, r.y + r.dy, r.z + r.dz)); }); for (let i = tools.rockets.length; i < pool.length; i++) pool[i].visible = false;
    for (const s of tools.strikes) { if (!strikes.has(s)) { const g = new THREE.Mesh(ring, red); g.position.set(s.at.x, s.at.y + 0.3, s.at.z); g.renderOrder = 4; const f = rocket(); f.scale.setScalar(s.radius > 12 ? 9 : 5); f.lookAt(0, -1, 0); scene.add(g, f); strikes.set(s, [g, f]); } const [g, f] = strikes.get(s), left = s.due - tools.now; g.scale.setScalar(s.radius * (0.85 + 0.15 * Math.sin(left * 12))); f.position.set(s.at.x, s.at.y + left * 110, s.at.z); }
    for (const [s, list] of strikes) if (!tools.strikes.includes(s)) { scene.remove(...list); strikes.delete(s); }
    for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; if ((s.t -= dt) <= 0) { sparks.splice(i, 1); continue; } s.vy -= 9 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; }
    points.count = sparks.length; sparks.forEach((s, i) => points.setMatrixAt(i, m.makeTranslation(s.x, s.y, s.z))); if (sparks.length) points.instanceMatrix.needsUpdate = true;
  } };
}
