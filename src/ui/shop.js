// The shop, and what you have bought: that stands beside the tools, and its key puts it away and takes it out again. B opens the shop and the number keys buy, as the mouse is busy aiming.
import { SHOP } from '../config.js';
import { ICONS, clock } from './icons.js';

export function createShopPanel({ shop, actor, tool }) {
  const $ = (q) => document.querySelector(q), panel = $('#shop'), list = $('#shop ol'), badge = $('#purse b'), items = () => Object.keys(SHOP).filter((id) => SHOP[id].team === actor().team); let was = '';
  const make = (tag, text) => { const e = document.createElement(tag); e.textContent = text; return e; };
  function draw() {
    const { points, charges } = shop.purse(actor()), now = JSON.stringify([actor().team, points, charges, shop.free]); if (now === was) return; was = now; badge.textContent = shop.free ? 'Free' : points.toLocaleString(); $('#shop header b').textContent = shop.free ? 'Everything is free' : `${points.toLocaleString()} blocks`;
    list.replaceChildren(...items().map((id, i) => {
      const t = SHOP[id], li = document.createElement('li'), b = document.createElement('button'), have = charges[id] ?? 0; b.dataset.key = `Digit${i + 1}`; b.innerHTML = ICONS[id] ?? '<i></i>'; b.append(make('b', t.name + (have ? ` ×${have}` : '')), make('span', t.about), make('em', t.soon ? 'Soon' : shop.free ? 'Free' : t.price.toLocaleString()), make('kbd', i + 1));
      li.className = t.soon || (!shop.free && points < t.price) ? 'no' : ''; li.append(b); return li;
    }));
  }
  return {
    get open() { return !panel.hidden; }, show(on) { panel.hidden = !on; $('#hud').classList.toggle('shopping', on); draw(); },
    item: (n) => items()[n - 1] ?? null, update: draw,
    // What you have bought, in the order of its keys. on: in use, share and left: of its time, low: nearly over
    bought() {
      const c = shop.purse(actor()), mega = c.charges.megamissile ?? 0, all = [];
      for (const p of shop.all(actor())) all.push({ id: p.item, name: SHOP[p.item].name, on: !p.off && (p.item !== 'fireball' || tool() === 'fireball'), share: p.left / p.total, left: clock(p.left), low: p.left <= 10 });
      if (mega) all.push({ id: 'megamissile', name: SHOP.megamissile.name, on: !c.stow && tool() === 'missile', share: 0, left: mega > 1 ? `×${mega}` : '', low: false }); return all;
    },
  };
}
