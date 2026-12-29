// Development only: repeatable screenshots and test blasts for the building upgrades. Not in the production build.
//   await campus.shot('royce/front', [x, y, z], [x, y, z], { fov, labels })   saves research/shots/royce/front.jpg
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
    for (let i = 0; i < 12; i++) c.frame(0.02); // labels settle, shadows and nearby trees follow the camera
    return () => { [camera.fov, camera.aspect] = was; camera.updateProjectionMatrix(); c.stage.setScale(was[2]); c.labels.toggle(was[3]); c.look(null); };
  }
  c.shot = async (name, at, to, { fov = 55, labels = false } = {}) => {
    const player = c.player.mover.state, back = { ...player }; // stay out of the picture, but nearby
    const done = draw(at, to, fov, labels), url = c.renderer.domElement.toDataURL('image/jpeg', 0.86); done(); Object.assign(player, back);
    const r = await fetch(`/__shot?name=${encodeURIComponent(name)}`, { method: 'POST', body: url }); if (!r.ok) throw new Error(await r.text()); return r.text();
  };
  c.settle = () => { for (let i = 0; i < 4000 && !c.destruction.settled(); i++) c.destruction.update(0.05); for (let i = 0; i < 9; i++) c.debris.update(1); };
  c.fire = (from, to, tool = 'rpg') => {
    const d = to.map((v, i) => v - from[i]), l = Math.hypot(...d), h = c.collision.raycast(xyz(from), xyz(d.map((v) => v / l)), 400); if (!h?.structure) return h && { ground: h.point };
    const n = c.destruction.blast(h.point, TOOLS[tool].radius, TOOLS[tool].damage, actor, tool); c.settle(); return { hit: h.structure.name, at: h.point, blocks: n, cells: { ...h.structure.cells } };
  };
  c.heal = (id) => { const s = find(id), g = c.registry.ensureGrid(s); for (let i = 0; i < 9 && c.destruction.damaged.has(s); i++) { const l = []; for (let k = 0; k < g.n; k++) if (g.hp[k] && g.hp[k] < 255) l.push(k); c.destruction.rebuild(s, l, actor); } return s.cells; };
  c.cost = (id) => { const s = find(id), gl = c.renderer.getContext(), px = new Uint8Array(4), t = []; for (let i = 0; i < 40; i++) { const a = performance.now(); c.renderer.render(c.stage.scene, c.stage.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t.push(performance.now() - a); } t.sort((a, b) => a - b); return { triangles: s.tris.position.length / 9, cells: c.registry.ensureGrid(s).total, drawMs: +t[20].toFixed(2), calls: c.renderer.info.render.calls, exposed: c.exposed.count }; };
}
