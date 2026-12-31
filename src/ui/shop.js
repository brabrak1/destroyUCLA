// The shop as a panel over the game. It needs no mouse, which is busy aiming: B opens it, and the number keys buy.
import { SHOP } from '../config.js';

export function createShopPanel({ shop, actor }) {
  const $ = (q) => document.querySelector(q), panel = $('#shop'), list = $('#shop ol'), badge = $('#purse b'), items = () => Object.keys(SHOP).filter((id) => SHOP[id].team === actor().team); let slow = 0, was = '';
  const make = (tag, text) => { const e = document.createElement(tag); e.textContent = text; return e; };
  function draw() {
    const { points, charges } = shop.purse(actor()), now = JSON.stringify([actor().team, points, charges]); if (now === was) return; was = now; badge.textContent = points.toLocaleString(); $('#shop header b').textContent = `${points.toLocaleString()} blocks`;
    list.replaceChildren(...items().map((id, i) => { const t = SHOP[id], li = document.createElement('li'), what = document.createElement('div'), have = charges[id] ?? 0; what.append(make('b', t.name + (have ? ` (${have} ready)` : '')), make('span', t.about)); li.append(make('kbd', i + 1), what, make('em', t.soon ? 'Soon' : t.price.toLocaleString())); li.className = t.soon || points < t.price ? 'no' : ''; return li; }));
  }
  return {
    get open() { return !panel.hidden; }, show(on) { panel.hidden = !on; $('#hud').classList.toggle('shopping', on); draw(); },
    item: (n) => items()[n - 1] ?? null, update(dt) { if ((slow += dt) > 0.15) { slow = 0; draw(); } },
  };
}
