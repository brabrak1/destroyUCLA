// Development only: repeatable screenshots and test blasts for the building upgrades. Not in the production build.
//   await campus.shot('royce/front', [x, y, z], [x, y, z], { fov, labels })   saves research/shots/royce/front.jpg
//   await campus.sheet('batch/1', [ids])   two views and a blast for each building, all in one picture
//   campus.fire([from], [to], 'rpg')    one RPG hit where that line meets a building, collapse finished
//   campus.heal(id)                     puts a structure back
//   campus.cost(id)                     triangles, cells, and milliseconds to draw the current view
import { TOOLS } from './config.js';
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
  c.settle = () => { for (let i = 0; i < 4000 && !c.destruction.settled(); i++) c.destruction.update(0.05); for (let i = 0; i < 9; i++) c.debris.update(1); };
  c.fire = (from, to, tool = 'rpg') => {
    const d = to.map((v, i) => v - from[i]), l = Math.hypot(...d), h = c.collision.raycast(xyz(from), xyz(d.map((v) => v / l)), 400); if (!h?.structure) return h && { ground: h.point };
    const n = c.destruction.blast(h.point, TOOLS[tool].radius, TOOLS[tool].damage, actor, tool); c.settle(); return { hit: h.structure.name, id: h.structure.id, at: h.point, blocks: n, cells: { ...h.structure.cells } };
  };
  c.heal = (id) => { const s = find(id), g = c.registry.ensureGrid(s); for (let i = 0; i < 9 && c.destruction.damaged.has(s); i++) { const l = []; for (let k = 0; k < g.n; k++) if (g.hp[k] && g.hp[k] < 255) l.push(k); c.destruction.rebuild(s, l, actor); } return s.cells; };
  c.cost = (id) => { const s = find(id), gl = c.renderer.getContext(), px = new Uint8Array(4), t = []; for (let i = 0; i < 40; i++) { const a = performance.now(); c.renderer.render(c.stage.scene, c.stage.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t.push(performance.now() - a); } t.sort((a, b) => a - b); return { triangles: s.tris.position.length / 9, cells: c.registry.ensureGrid(s).total, drawMs: +t[20].toFixed(2), calls: c.renderer.info.render.calls, exposed: c.exposed.count }; };
}
