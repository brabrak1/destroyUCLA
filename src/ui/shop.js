// The shop as a panel over the game. It needs no mouse, which is busy aiming: B opens it, and the number keys buy.
import { SHOP } from '../config.js';

export function createShopPanel({ shop, actor, tool }) {
  const $ = (q) => document.querySelector(q), panel = $('#shop'), list = $('#shop ol'), badge = $('#purse b'), power = $('#power'), items = () => Object.keys(SHOP).filter((id) => SHOP[id].team === actor().team); let slow = 0, was = '';
  const make = (tag, text) => { const e = document.createElement(tag); e.textContent = text; return e; };
  function draw() {
    const { points, charges } = shop.purse(actor()), now = JSON.stringify([actor().team, points, charges, shop.free]); if (now === was) return; was = now; badge.textContent = points.toLocaleString(); $('#shop header b').textContent = `${points.toLocaleString()} blocks`;
    list.replaceChildren(...items().map((id, i) => { const t = SHOP[id], li = document.createElement('li'), what = document.createElement('div'), have = charges[id] ?? 0; what.append(make('b', t.name + (have ? ` (${have} ready)` : '')), make('span', t.about)); li.append(make('kbd', i + 1), what, make('em', t.soon ? 'Soon' : shop.free ? 'Free' : t.price.toLocaleString())); li.className = t.soon || (!shop.free && points < t.price) ? 'no' : ''; return li; }));
  }
  return {
    get open() { return !panel.hidden; }, show(on) { panel.hidden = !on; $('#hud').classList.toggle('shopping', on); draw(); },
    stowable() { const mega = shop.purse(actor()).charges.megamissile > 0, p = shop.owned(actor()); return mega && tool() === 'missile' ? 'megamissile' : p?.item ?? null; }, // what X puts away: the mega missile with missiles in hand, otherwise the power
    item: (n) => items()[n - 1] ?? null, update(dt) {
      if ((slow += dt) <= 0.15) return; slow = 0; draw(); const p = shop.owned(actor()), c = shop.purse(actor()), mega = this.stowable() === 'megamissile'; power.hidden = !p && !mega; power.classList.toggle('off', !mega && !!p?.off); if (power.hidden) return; // what you have bought, what to press, and how long it lasts
      if (mega) { power.firstChild.textContent = c.stow ? 'Normal missile' : 'Mega missile'; power.lastChild.textContent = c.stow ? 'X: use the mega missile' : 'X: save it, use a normal one'; power.classList.remove('low'); return; }
      const t = SHOP[p.item], left = Math.ceil(p.left); power.firstChild.textContent = `${t.name} ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; power.lastChild.textContent = p.off ? 'Put away, clock stopped. X: use it again' : `${t.how}, X: put away`; power.classList.toggle('low', left <= 10 && !p.off);
    },
  };
}
