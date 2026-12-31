// Development only: repeatable screenshots and test blasts for the building upgrades. Not in the production build.
//   await campus.shot('royce/front', [x, y, z], [x, y, z], { fov, labels })   saves research/shots/royce/front.jpg
//   await campus.sheet('batch/1', [ids])   two views and a blast for each building, all in one picture
//   await campus.peek('kits/dorm-1', id, { level: 1, zoom: 1, side: [1, 1], at: [0.5, 0.5] })   lifts everything above that floor off and looks down into its rooms;
//                                       zoom in on a part of it with zoom and at (shares of its length and width), look from another corner with side
//   await campus.gallery('kits/dorm-props', 'dorm')   every piece of furniture of a kit ('shared' for the common ones), close up
//   campus.fire([from], [to], 'rpg')    one RPG hit where that line meets a building, collapse finished
//   campus.heal(id)                     puts a structure back
//   campus.cost(id)                     triangles, cells, and milliseconds to draw the current view
import * as THREE from 'three';
import { TOOLS } from './config.js';
import { KITS, PROPS } from './sim/kits/index.js';
import { propMesh, place } from './render/furniture.js';
export function addDevTools(c) {
  const W = 1280, H = 800, actor = { id: 'dev', name: 'Test', team: 'usc', kind: 'dev' }, find = (id) => c.registry.byId.get(id) ?? c.registry.list.find((s) => s.name === id);
  const xyz = (p) => ({ x: p[0], y: p[1], z: p[2] });
  function draw(at, to, fov, labels) {
    const { camera, renderer } = c.stage, was = [camera.fov, camera.aspect, renderer.getPixelRatio(), c.labels.on];
    c.look(at, to); c.labels.toggle(labels); renderer.setPixelRatio(1); renderer.setSize(W, H, false); camera.fov = fov; camera.aspect = W / H; camera.updateProjectionMatrix();
    c.ground.update({ x: at[0], y: at[1], z: at[2] }, Infinity); c.stage.damaged();
    for (let i = 0; i < 30; i++) c.frame(0.04); // labels settle, shadows and nearby trees follow the camera
    return () => { [camera.fov, camera.aspect] = was; camera.updateProjectionMatrix(); c.stage.setScale(was[2]); c.labels.toggle(was[3]); c.look(null); };
  }
  c.shot = async (name, at, to, { fov = 55, labels = false } = {}) => {
    const player = c.player.mover.state, back = { ...player }; // stay out of the picture, but nearby
    const done = draw(at, to, fov, labels), url = c.renderer.domElement.toDataURL('image/jpeg', 0.86); done(); Object.assign(player, back);
    const r = await fetch(`/__shot?name=${encodeURIComponent(name)}`, { method: 'POST', body: url }); if (!r.ok) throw new Error(await r.text()); return r.text();
  };
  // One picture for a whole batch: a row per building, seen from the south-east, from the north-west, and with a hole blown in it
  c.sheet = async (name, ids) => {
    const w = 640, h = 400, sheet = Object.assign(document.createElement('canvas'), { width: w * 3, height: h * ids.length }), x = sheet.getContext('2d'), out = [], player = c.player.mover.state, back = { ...player }; x.font = '22px sans-serif';
    c.forest.group.visible = false; // trees hide too much from up here
    for (const [row, id] of ids.entries()) {
      const s = find(id), B = s.box, m = [(B.x0 + B.x1) / 2, (B.y0 + B.y1) / 2, (B.z0 + B.z1) / 2], R = Math.hypot(B.x1 - B.x0, B.z1 - B.z0) / 2, from = (a, b, far, up) => [m[0] + a * far, B.y1 + up, m[2] + b * far];
      const view = (col, at, to, fov) => { const done = draw(at, to, fov, false); x.drawImage(c.renderer.domElement, col * w, row * h, w, h); done(); };
      const clear = (a, b) => { for (let up = R * 0.45 + 5; ; up += 8) { const p = from(a, b, R * 1.35 + 14, up), d = m.map((v, i) => v - p[i]), l = Math.hypot(...d), h = c.collision.raycast(xyz(p), xyz(d.map((v) => v / l)), 400); if (!h?.structure || h.structure === s || up > R + 60) return p; } }; // climb until no neighbour is in the way
      view(0, clear(0.7, 0.7), m, 55); view(1, clear(-0.7, -0.7), m, 55);
      let hit = null; for (const [a, b] of [[0.7, 0.7], [0, 1], [1, 0], [-0.7, -0.7], [0, -1], [-1, 0]]) { const p = [m[0] + a * (R + 12), Math.min(B.y1 + 3, m[1] + 8), m[2] + b * (R + 12)], r = c.fire(p, m); if (r?.id === s.id) { hit = r; const q = [hit.at.x + a * 13, hit.at.y + 4, hit.at.z + b * 13]; view(2, q, [hit.at.x, hit.at.y, hit.at.z], 60); break; } for (const t of [...c.destruction.damaged]) c.heal(t.id); }
      for (const t of [...c.destruction.damaged]) c.heal(t.id); x.fillStyle = '#000a'; x.fillRect(0, row * h, w, 32); x.fillStyle = '#fff'; x.fillText(`${row + 1}. ${s.name}`, 10, row * h + 23); out.push(`${s.name}: ${hit ? `${hit.blocks} blocks` : 'no clear shot'}, missing ${s.cells.missing}`);
    }
    c.forest.group.visible = true; Object.assign(player, back); const r = await fetch(`/__shot?name=${encodeURIComponent(name)}`, { method: 'POST', body: sheet.toDataURL('image/jpeg', 0.82) }); if (!r.ok) throw new Error(await r.text()); return out;
  };
  c.peek = async (name, id, { level = 1, zoom = 1, side = [1, 1], at = [0.5, 0.5], fov = 50 } = {}) => {
    const s = find(id), g = c.registry.ensureGrid(s), floors = []; // rows that are mostly floor
    for (let iy = 0; iy < g.ny; iy++) { let a = 0, b = 0; for (let k = iy * g.layer; k < (iy + 1) * g.layer; k++) if (g.inner[k]) { b++; if (g.inner[k] === 2) a++; } if (b > 6 && a > b * 0.6) floors.push(iy); }
    const lo = floors[Math.min(level, floors.length - 1)] ?? 0, hi = floors.find((f) => f > lo) ?? g.ny, list = [], bodies = c.destruction.bodies.splice(0); for (let k = Math.min(hi, lo + 5) * g.layer; k < g.n; k++) if (g.hp[k] > 1) list.push(k);
    c.destruction.burn(s, list, actor); c.debris.update(99); const u = g.u0 + g.nu * g.c * at[0], v = g.v0 + g.nv * g.c * at[1], R = (Math.max(g.nu, g.nv) * g.c * 0.62) / zoom, [x, z] = c.destruction.toWorld(g, u, v), [ex, ez] = c.destruction.toWorld(g, u + side[0] * R * 0.6, v + side[1] * R * 0.6), y = g.y0 + (lo + 1) * g.c;
    c.forest.group.visible = false; const pic = await c.shot(name, [ex, y + R + 3, ez], [x, y, z], { fov }), out = { pic, building: s.name, kit: s.kit, floors: floors.length, shown: c.furniture.count, pieces: {} };
    for (const o of c.furniture.homes.get(s)?.list ?? []) out.pieces[o.prop] = (out.pieces[o.prop] ?? 0) + 1; c.forest.group.visible = true; c.heal(id); c.destruction.bodies.push(...bodies); return out;
  };
  c.gallery = async (name, kit) => {
    const names = Object.keys(kit === 'shared' ? PROPS : KITS[kit].props).filter((n) => kit !== 'shared' || !Object.values(KITS).some((k) => n in k.props)), { renderer } = c, W0 = 1600, col = Math.ceil(Math.sqrt(names.length * 1.6)), cell = Math.floor(W0 / col), rows = Math.ceil(names.length / col), sheet = Object.assign(document.createElement('canvas'), { width: col * cell, height: rows * cell }), x = sheet.getContext('2d'), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
    scene.background = new THREE.Color('#aeb7bf'); scene.add(new THREE.HemisphereLight('#cfe0f2', '#a89878', 2.3)); const sun = new THREE.DirectionalLight('#fff0d6', 3); sun.position.set(2, 4, 3); scene.add(sun); const was = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setSize(cell, cell, false); x.font = '18px sans-serif';
    for (const [i, n] of names.entries()) { const p = PROPS[n], m = propMesh(n, 1), r = Math.hypot(p.w, p.h, p.d) / 2; place(m, 0, 0, 0, 0, 0, 0.05 + ((i * 0.37) % 1)); m.count = 1; scene.add(m); cam.position.set(r * 1.7, p.h / 2 + r * 1.7, r * 3.4); cam.lookAt(0, p.h / 2, 0); renderer.render(scene, cam); x.drawImage(renderer.domElement, (i % col) * cell, Math.floor(i / col) * cell); x.fillStyle = '#000'; x.fillText(n, (i % col) * cell + 8, Math.floor(i / col) * cell + 22); scene.remove(m); }
    c.stage.setScale(was); const r = await fetch(`/__shot?name=${encodeURIComponent(name)}`, { method: 'POST', body: sheet.toDataURL('image/jpeg', 0.88) }); return r.text();
  };
  c.settle = () => { for (let i = 0; i < 4000 && !c.destruction.settled(); i++) c.destruction.update(0.05); for (let i = 0; i < 9; i++) c.debris.update(1); };
  c.fire = (from, to, tool = 'rpg') => {
    const d = to.map((v, i) => v - from[i]), l = Math.hypot(...d), h = c.collision.raycast(xyz(from), xyz(d.map((v) => v / l)), 400); if (!h?.structure) return h && { ground: h.point };
    const n = c.destruction.blast(h.point, TOOLS[tool].radius, TOOLS[tool].damage, actor, tool); c.settle(); return { hit: h.structure.name, id: h.structure.id, at: h.point, blocks: n, cells: { ...h.structure.cells } };
  };
  c.heal = (id) => { const s = find(id), g = c.registry.ensureGrid(s); for (let i = 0; i < 9 && c.destruction.damaged.has(s); i++) { const l = []; for (let k = 0; k < g.n; k++) if (g.hp[k] && g.hp[k] < 255) l.push(k); c.destruction.rebuild(s, l, actor); } return s.cells; };
  c.cost = (id) => { const s = find(id), gl = c.renderer.getContext(), px = new Uint8Array(4), t = []; for (let i = 0; i < 40; i++) { const a = performance.now(); c.renderer.render(c.stage.scene, c.stage.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t.push(performance.now() - a); } t.sort((a, b) => a - b); return { triangles: s.tris.position.length / 9, cells: c.registry.ensureGrid(s).total, drawMs: +t[20].toFixed(2), calls: c.renderer.info.render.calls, exposed: c.exposed.count }; };
}
