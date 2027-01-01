// Tools, cooldowns, rockets and the kick. Damage always goes through destruction.js.
import { TOOLS, KICK, SHOP } from '../config.js';

export function createTools({ collision, destruction, registry, repairs, scaffolds, camps = null, shop = null, ignite = null, rivals = () => [], events }) { // ignite: see fire.js. rivals(): everybody a blow may fling
  const rockets = [], strikes = [], blows = [];
  const ready = new Map(); // `${actor}/${tool}` -> time it can be used again
  let now = 0;
  const key = (actor, tool) => `${actor.id}/${tool}`;
  const mega = (actor) => !!shop?.holds(actor, 'megamissile');
  const wait = (actor, tool) => tool === 'missile' && mega(actor) ? 0 : Math.max(0, (ready.get(key(actor, tool)) ?? 0) - now);

  // eye: where the ray starts; dir: unit direction
  function use(actor, tool, eye, dir, muzzle = eye, from = muzzle) {
    const t = TOOLS[tool];
    if (!t || t.team !== actor.team || wait(actor, tool) > 0 || (t.power && shop?.power(actor)?.item !== t.power)) return null;
    if (t.blow) { // of the Colossus: ahead of its feet, a moment later
      const l = Math.hypot(dir.x, dir.z) || 1, [ahead, up] = t.blow; ready.set(key(actor, tool), now + t.cooldown); events.emit('swing', { actor, tool });
      const sweep = t.sweep ?? [0], flung = new Set(); // nobody is flung twice by one sweep
      sweep.forEach((a, i) => { const x = (dir.x * Math.cos(a) - dir.z * Math.sin(a)) / l, z = (dir.z * Math.cos(a) + dir.x * Math.sin(a)) / l; blows.push({ actor, t, x, z, flung, loud: i === sweep.length >> 1, at: { x: from.x + x * ahead, y: from.y + up, z: from.z + z * ahead }, due: now + t.delay + i * 0.1 }); }); return 0;
    }
    if (tool === 'wrench') return wrench(actor, eye, dir, from);
    if (tool === 'pickaxe') {
      ready.set(key(actor, tool), now + t.swing);
      events.emit('swing', { actor, tool });
      const h = collision.raycast(eye, dir, 14), w = scaffolds?.raycast(eye, dir, h?.t ?? 14);
      if (w && Math.hypot(w.point.x - from.x, w.point.y - from.y - 1, w.point.z - from.z) <= t.reach) { events.emit('hit', { point: w.point, structure: null, scaffold: w.scaffold, actor }); scaffolds.hit(w.scaffold, actor); return 0; }
      const c = camps?.raycast(eye, dir, h?.t ?? 14); if (c && Math.hypot(c.point.x - from.x, c.point.y - from.y - 1, c.point.z - from.z) <= t.reach) { events.emit('hit', { point: c.point, structure: null, scaffold: true, actor }); camps.hit(c.camp, actor); return 0; }
      if (!h || Math.hypot(h.point.x - from.x, h.point.y - from.y - 1, h.point.z - from.z) > t.reach) return null;
      events.emit('hit', { point: h.point, structure: h.structure, actor });
      return h.structure ? destruction.blast({ x: h.point.x + dir.x * 0.3, y: h.point.y + dir.y * 0.3, z: h.point.z + dir.z * 0.3 }, t.radius, t.damage, actor, 'pickaxe') : 0;
    }
    const h = [collision.raycast(eye, dir, t.reach), t.speed && scaffolds?.raycast(eye, dir, t.reach), camps?.raycast(eye, dir, t.reach)].filter(Boolean).sort((a, b) => a.t - b.t)[0];
    const goal = h ? h.point : { x: eye.x + dir.x * t.reach, y: eye.y + dir.y * t.reach, z: eye.z + dir.z * t.reach };
    if (t.speed) {
      const d = { x: goal.x - muzzle.x, y: goal.y - muzzle.y, z: goal.z - muzzle.z }, l = Math.hypot(d.x, d.y, d.z) || 1;
      const rocket = { actor, tool, x: muzzle.x, y: muzzle.y, z: muzzle.z, dx: d.x / l, dy: d.y / l, dz: d.z / l, left: t.reach }; rockets.push(rocket);
      events.emit('launch', { actor, tool, rocket });
    } else if (tool === 'missile') {
      if (!h) return null; // nothing to call it down on
      strike(actor, h.point, shop?.take(actor, 'megamissile') ? SHOP.megamissile.radius : t.radius);
    }
    ready.set(key(actor, tool), now + t.cooldown);
    return 0;
  }

  function strike(actor, at, radius = TOOLS.missile.radius) { const { delay } = TOOLS.missile; strikes.push({ actor, at, radius, due: now + delay }); events.emit('strike', { actor, at, radius, delay }); }

  // Points at a building and joins its crew. Returns the structure if there is something to repair, false if it is whole, null if nothing is in reach
  function wrench(actor, eye, dir, from) {
    const t = TOOLS.wrench, h = collision.raycast(eye, dir, t.reach + 80, true); let s = h?.structure; // how far you are from the building's edge counts, not how deep a hole you look into
    const off = (b) => Math.hypot(registry.distanceTo(b, from.x, from.z), Math.max(0, from.y - b.box.y1, b.box.y0 - from.y));
    if (!s || off(s) > t.reach) { // the view may go past what is left of a flattened building, or into the slope before it: then the nearest damaged one ahead
      s = null; let d = t.reach; const l = Math.hypot(dir.x, dir.z) || 1;
      for (const b of registry.near(from.x, from.z, t.reach)) { const x = b.place.x - from.x, z = b.place.z - from.z, e = off(b); if (e <= d && repairs.needs(b) && (x * dir.x + z * dir.z) / l > 0.7 * Math.hypot(x, z)) { d = e; s = b; } }
      if (!s) return null;
    }
    return repairs.join(s, actor, from) ? s : false;
  }

  // Flings rivals in front of the kicker. No damage: there is no health to lose.
  function kick(actor, at, facing, others) {
    if (wait(actor, 'kick') > 0) return 0;
    ready.set(key(actor, 'kick'), now + KICK.cooldown);
    events.emit('swing', { actor, tool: 'kick' });
    let n = 0;
    for (const o of others) {
      if (o.actor.team === actor.team || shop?.body(o.actor)) continue; // too heavy
      const dx = o.mover.state.x - at.x, dz = o.mover.state.z - at.z, d = Math.hypot(dx, dz);
      if (d > KICK.reach || Math.abs(o.mover.state.y - at.y) > 2 || (d > 0.4 && (dx * facing.x + dz * facing.z) / d < 0.3)) continue;
      o.mover.fling(facing.x, facing.z, KICK.push, KICK.lift); o.onFlung?.(actor); n++;
      events.emit('kick', { actor, target: o.actor, at: o.mover.state });
    }
    return n;
  }

  function update(dt) {
    now += dt;
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i], t = TOOLS[r.tool ?? 'rpg'], step = t.speed * dt, d = { x: r.dx, y: r.dy, z: r.dz }, h = r.told ? null : scaffolds?.raycast(r, d, step + 0.1) ?? camps?.raycast(r, d, step + 0.1) ?? collision.raycast(r, d, step + 0.1); // told: another player's, online; the server says where it ends
      if (h) {
        rockets.splice(i, 1); events.emit('explosion', { at: h.point, radius: t.radius, actor: r.actor });
        destruction.blast(h.point, t.radius, t.damage, r.actor, r.tool ?? 'rpg', !!t.power); if (t.fuel && h.structure) ignite?.(h.structure, h.point, r.actor, true, t.fuel); continue;
      }
      r.x += r.dx * step; r.y += r.dy * step; r.z += r.dz * step; r.left -= step;
      if (r.left < 0) rockets.splice(i, 1);
    }
    for (let i = blows.length - 1; i >= 0; i--) if (now >= blows[i].due) land(blows.splice(i, 1)[0]);
    for (let i = strikes.length - 1; i >= 0; i--) if (now >= strikes[i].due) {
      const [s] = strikes.splice(i, 1); events.emit('explosion', { at: s.at, radius: s.radius, actor: s.actor });
      const big = s.radius > TOOLS.missile.radius; destruction.blast(s.at, s.radius, big ? SHOP.megamissile.damage : TOOLS.missile.damage, s.actor, 'missile', big); events.emit('landed', { at: s.at, actor: s.actor, unpaid: big }); // a bought one earns nothing
    }
  }
  function land(b) { // breaks what is there and flings whoever is near
    if (b.loud) events.emit('explosion', { at: b.at, radius: b.t.radius, actor: b.actor }); const broke = destruction.blast(b.at, b.t.radius, b.t.damage, b.actor, 'blow', true);
    if (b.t.fuel && broke) for (const s of registry.near(b.at.x, b.at.z, b.t.radius)) ignite?.(s, b.at, b.actor, true, b.t.fuel);
    for (const o of rivals()) { if (o.actor.team === b.actor.team || shop?.body(o.actor) || b.flung.has(o)) continue; const s = o.mover.state, dx = s.x - b.at.x, dz = s.z - b.at.z, d = Math.hypot(dx, dz) || 1; if (d > b.t.radius + 3 || Math.abs(s.y - b.at.y) > 10) continue; b.flung.add(o); o.mover.fling(dx / d + b.x, dz / d + b.z, b.t.push, KICK.lift * 1.6); o.onFlung?.(b.actor); events.emit('kick', { actor: b.actor, target: o.actor, at: s }); }
  }
  return { use, strike, kick, update, wait, rockets, strikes, get now() { return now; } };
}
