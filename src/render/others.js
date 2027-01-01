// The other people in an online game: their figures, and their names over their heads.
import * as THREE from 'three';
import { TEAMS, TOOLS } from '../config.js';
import { createFigure } from './figures.js';

const REACH = 400;
function nameTag({ name, team }) {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 256; c.height = 48; x.font = '600 32px "Barlow Condensed", system-ui, sans-serif'; const w = Math.min(250, x.measureText(name).width + 24);
  x.fillStyle = 'rgba(11,7,9,.8)'; x.fillRect(128 - w / 2, 2, w, 44); x.fillStyle = TEAMS[team].accent; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(name, 128, 25, 236);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthWrite: false })); s.scale.set(1.9, 0.36, 1); s.position.y = 2.35; return s;
}
export function createOthers(scene, events, replica, forms) {
  const shown = new Map(); // player -> { figure, tag }
  const remove = (p) => { const o = shown.get(p); if (!o) return; scene.remove(o.figure.root); o.tag.material.map.dispose(); o.tag.material.dispose(); shown.delete(p); };
  const add = (p) => { remove(p); const figure = createFigure(p.actor.team, { tool: p.tool }), tag = nameTag(p.actor); figure.root.add(tag); figure.root.visible = false; scene.add(figure.root); shown.set(p, { figure, tag }); };
  for (const p of replica.others.values()) add(p);
  events.on('joined', ({ player }) => add(player)); events.on('switched', ({ player }) => add(player)); events.on('left', ({ player }) => remove(player));
  const of = (actor) => shown.get(replica.others.get(actor?.id))?.figure;
  events.on('swing', ({ actor, tool }) => { const f = of(actor); if (TOOLS[tool]?.blow) f?.act(tool); else f?.swing(); }); for (const e of ['launch', 'strike']) events.on(e, ({ actor, tool }) => { if (tool === 'fireball') of(actor)?.swing(); else of(actor)?.fire(); });
  return { shown, update(dt, at, hidden, walk) {
    for (const [p, { figure, tag }] of shown) {
      const s = p.state, far = Math.hypot(s.x - at.x, s.z - at.z), show = !hidden && p.here && far < REACH; figure.root.visible = show; if (!show) continue;
      figure.hold(p.tool); figure.jetpack(p.flying); figure.outline(far < 50); figure.update(dt, s, p.heading, p.using && p.tool === 'wrench', p.pitch); forms.dress(figure, p.actor, dt);
      const n = Math.sqrt(figure.root.scale.x); tag.scale.set(1.9 / n, 0.36 / n, 1); // a giant's name is bigger, but not a giant's size
      walk?.(s, figure.phase, figure.root.scale.x > 2);
    }
  } };
}
