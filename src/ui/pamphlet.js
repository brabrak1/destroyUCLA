// The pamphlet: controls, a map, how to win, landmarks and fun facts, in an edition for each side. It opens by itself the first time anybody plays in this browser, and from the pause menu after that.
// The pages are laid out in pamphlet.css. Any key, the cross, the big button or a click beside it closes it.
import { thumbs } from './touch.js';
import { size } from './sideways.js';
import { VIEW } from './campus-map.js';
import { CAMPS } from '../config.js';
const KEY = 'destroy-ucla/guide', ART = `${import.meta.env.BASE_URL}guide/`, WIDE = 1260, HIGH = 720, PLAN = 412; // pixels, as drawn
const SIGHTS = [ // picture, name, for Trojans, for Bruins, x, z
  ['royce', 'Royce Hall', 'The famous one. Its two towers don’t quite match.', 'The famous one. Its two towers don’t quite match.', -5, -56], ['powell', 'Powell Library', 'Right across from Royce. Very handy.', 'Right across from Royce, so guard both.', -2, 83], ['pauley', 'Pauley Pavilion', 'Basketball arena. Lots of glass.', 'Basketball arena. Mind the glass.', -427, 219],
  ['kerckhoff', 'Kerckhoff Hall', 'Looks like a castle. Falls like one too.', 'Looks like a castle. Defend it like one.', -131, 212], ['bunche', 'Bunche Hall', 'Standing on stilts. You know what to do.', 'Standing on stilts. Watch the stilts.', 173, -222]];
const K = (s) => s.split(' ').map((k) => `<kbd>${k}</kbd>`).join(''), left = (x) => ((x - VIEW.x) / VIEW.w + 0.5) * 100, top = (z) => ((z - VIEW.z) / VIEW.h + 0.5) * 100, spot = (x, z) => `left:${left(x).toFixed(1)}%;top:${top(z).toFixed(1)}%`;

// Where the words "You are here" go: the first side of the place that covers no number and stays on the map
function here({ x, z }) {
  const px = Math.max(3, Math.min(97, left(x))) * PLAN / 100, py = Math.max(3, Math.min(97, top(z))) * PLAN / 100 * (VIEW.h / VIEW.w), pins = SIGHTS.map((s) => [left(s[4]) * PLAN / 100, top(s[5]) * PLAN / 100 * (VIEW.h / VIEW.w)]);
  const clear = ([, dx, dy]) => { const X = px + dx, Y = py + dy; return X > 54 && X < PLAN - 54 && Y > 16 && Y < 360 && pins.every(([a, b]) => Math.abs(a - X) > 66 || Math.abs(b - Y) > 29); }, sides = [['up', 0, -26], ['left', -66, 0], ['right', 66, 0], ['down', 0, 26]];
  const [name] = sides.find(clear) ?? sides[px > PLAN / 2 ? 1 : 2]; return `<span class="you ${name}" style="left:${(px / PLAN * 100).toFixed(1)}%;top:${(py / PLAN * (VIEW.w / VIEW.h) * 100).toFixed(1)}%"><i></i><b>You are here</b></span>`;
}
function pages({ usc, touch, free, camps, at, buildings }) {
  const say = (keys, fingers) => (touch ? fingers : keys), side = (a, b) => (usc ? a : b), ed = side('usc', 'ucla');
  const controls = touch ? [['Left thumb', 'Move. Push all the way to run'], ['Right thumb', 'Drag to look and aim'], ['Big button', side('Smash or shoot', 'Start repairing')], ['Arrow', 'Jump. Tap it twice to fly'], ['Boot', side('Kick a Bruin off a repair', 'Kick a Trojan away')], ['Bag', 'Shop']]
    : [['W A S D', 'Move'], ['Mouse', 'Look and aim'], ['Click', side('Smash or shoot. Hold to keep going', 'Start repairing. Click again to stop')], ['Space', 'Jump. Press it twice to fly'], ['Shift', 'Run, or fly down'], side(['1 2 3', 'Pickaxe, RPG, missile'], ['A S D', 'Hit the notes while you repair']), ['F', side('Kick a Bruin off a repair', 'Kick a Trojan away')], ['B', 'Shop'], ['M', 'Big map'], ['Esc', 'Pause, and this guide']];
  const shop = say(`Press ${K('B')}`, 'Tap the bag'), how = usc ? [['Aim low', 'The ground floor holds everything else up.'], ['Find the weak points', 'They show at half life. Hit them all and it collapses.'], ['Let it burn', 'Missiles can start fires, and fires spread.'], ['Spend your blocks', `Each one you break is money. ${shop} to buy a bulldozer, or turn into a giant.`]]
    : [['Find the trouble', `${say(`Press ${K('M')}`, 'Pause and open the map')}. Red diamonds are buildings under attack.`], ['Repair to the beat', `${say(`Click it, then hit ${K('A S D')}`, 'Press the big button, then hit the notes')} in time. Better rhythm, faster repairs.`], ['Fires come first', 'Repairing a burning building puts out the flames.'], ['Spend your blocks', `Each one you rebuild is money. ${shop} for a shield or a repair crew.`]];
  const facts = [['4', 'buildings were all there was when the Westwood campus opened in 1929. Royce and Powell are two of them.'], ['451', 'Ray Bradbury wrote an early draft of Fahrenheit 451 in Powell Library. Please mind the fires.'], ['87', 'steps led up to the first campus. They are the Janss Steps, and you can still climb them.'], ['1', 'bronze bear gets covered up in rivalry week, to keep USC fans off it.'], [buildings, 'real buildings and landmarks are on this campus. Every one of them breaks.']];
  return `<div class="leaf a"><section class="face controls"><h2>How to move</h2><dl class="${say('keys', 'thumbs')}">${controls.map(([k, t]) => `<dt>${touch ? k : K(k)}</dt><dd>${t}</dd>`).join('')}</dl><div class="note"><h3>${free ? 'Go shopping' : 'Broke?'}</h3>${free ? 'You are playing offline, so everything in the shop is free.' : 'Play offline. Everything in the shop is free there.'}<img src="${ART}fig-${side('raider', 'builder')}.webp" alt=""></div></section>
<section class="face rear cover"><div class="art" style="background-image:url(${ART}clash.webp)"></div><hgroup><p>${side('So you want to', 'So you have to')}</p><h1>${side('DESTROY', 'DEFEND')}<br>UCLA</h1></hgroup><div class="foot"><b>A field guide for ${side('Trojans', 'Bruins')}</b>Controls, map, tips and fun facts</div></section></div>
<div class="leaf b"><section class="face area"><h2>${side('Your targets', 'Your campus')} <span>North is up</span></h2><div class="plan" style="background-image:url(${ART}plan-${ed}.webp)">${camps.map((c) => `<i class="tent" style="${spot(c.x, c.z)}"></i>`).join('')}${SIGHTS.map((s, i) => `<b class="pin" style="${spot(s[4], s[5])}">${i + 1}</b>`).join('')}${here(at)}<small>© OpenStreetMap contributors</small></div>
<ul class="list">${SIGHTS.map((s, i) => `<li><b class="pin">${i + 1}</b>${s[1]}</li>`).join('')}<li><i class="tent"></i>Bruin camp</li></ul><p>${side(`Wreck a camp and no computer Bruins come from it for ${CAMPS.down / 60} minutes.`, 'Trojans arrive by bus at the edge of campus. Keep an eye on the map.')}</p></section>
<section class="face rear facts"><h2>Fun facts</h2><ul>${facts.map(([n, t]) => `<li><b>${n}</b><span>${t}</span></li>`).join('')}</ul>${usc ? `<div class="secret"><h3>Psst.</h3>Find the Wasserman Football Center and ${say(`press ${K('E')}`, 'tap the button')} at its sign.</div>` : ''}</section></div>
<div class="leaf c"><section class="face how"><div class="art" style="background-image:url(${ART}${ed}-fire.webp)"><img src="${ART}fig-${side('trojan', 'bear')}.webp" alt=""></div><h2>${side('How to flatten a building', 'How to save a building')}</h2><ol>${how.map(([h, t]) => `<li><h3>${h}</h3><p>${t}</p></li>`).join('')}</ol><div class="note"><h3>${side('Bruin in the way?', 'Trojan in the way?')}</h3>${side(`${say(`Press ${K('F')}`, 'Tap the boot')} to kick them off the repair.`, `${say(`Press ${K('F')}`, 'Tap the boot')}. Kicked raiders leave for another building.`)}</div></section>
<section class="face rear sights"><h2>${side('Things to knock down', 'Things worth saving')}</h2><ul>${SIGHTS.map((s, i) => `<li><img src="${ART}${ed}-${s[0]}.webp" alt=""><div><h3><i>${i + 1}</i>${s[1]}</h3>${side(s[2], s[3])}</div></li>`).join('')}</ul></section></div>`;
}

// where() is the player's place on campus; close() is asked when they have had enough
export function createPamphlet({ free, camps, buildings, where, close }) {
  const box = document.querySelector('#guide'), $ = (q) => box.querySelector(q), fit = $('.fit'), sheet = $('.sheet'), go = $('.go'); let seen = false, side = 'cover', small = false, at = 0;
  try { seen = !!localStorage.getItem(KEY); } catch { /* shown on every visit */ }
  const cards = () => [...sheet.querySelectorAll('.face')].sort((a, b) => a.offsetLeft - b.offsetLeft);
  function turn(to) {
    side = to; sheet.dataset.side = to; $('.open').hidden = small || to !== 'cover'; $('.turn').hidden = small ? sheet.scrollLeft + sheet.clientWidth > sheet.scrollWidth - 40 : to === 'cover'; $('.turn').textContent = small ? 'Next' : 'Turn it over';
    if (small) { sheet.style.transform = ''; return; } const high = (size()[1] - 162) / HIGH, k = Math.min(1.3, high, to === 'cover' ? high : (fit.clientWidth - 40) / WIDE); sheet.style.transform = `scale(${k}) rotateY(${to === 'back' ? 180 : 0}deg)`;
    go.focus({ preventScroll: true });
  }
  function measure() {
    const [w, h] = size(), css = getComputedStyle(box), edge = (parseFloat(css.getPropertyValue('--sl')) || 0) + (parseFloat(css.getPropertyValue('--sr')) || 0), was = small; small = h < 560 || w < 900; box.classList.toggle('phone', small);
    const k = small ? Math.min((w - edge) / 810, h / 390) : 1; fit.style.cssText = small ? `width:${(w - edge) / k}px;height:${h / k}px;transform:scale(${k})` : ''; if (was !== small) sheet.scrollLeft = 0; turn(side);
  }
  function next() { const seen = sheet.scrollLeft + sheet.clientWidth + 4, all = cards(), to = all.find((c) => c.offsetLeft + c.offsetWidth > seen) ?? all.at(-1); sheet.scrollTo({ left: to.offsetLeft - (sheet.clientWidth - to.offsetWidth) / 2, behavior: 'smooth' }); }
  $('.x').onclick = go.onclick = () => close(); $('.open').onclick = () => turn('inside'); $('.turn').onclick = () => (small ? next() : turn(side === 'inside' ? 'back' : 'inside')); sheet.onscroll = () => { if (small) turn(side); };
  sheet.onclick = (e) => { if (e.target.closest('.cover')) { if (small) next(); else if (side === 'cover') turn('inside'); } };
  $('.stage').onclick = (e) => { if (e.target === e.currentTarget && performance.now() - at > 500) close(); }; // not by the second half of the double click that deployed you
  addEventListener('keydown', (e) => { // the key does nothing else, in the page or in the game
    if (box.hidden) return; e.stopImmediatePropagation(); if (e.repeat) { e.preventDefault(); return; } if ( e.metaKey || e.ctrlKey || e.altKey || e.key === 'Shift' || e.key === 'Tab' || (/^(Enter| )$/.test(e.key) && e.target.matches?.('.open, .turn'))) return; e.preventDefault(); close();
  }, true);
  addEventListener('resize', () => { if (!box.hidden) measure(); });
  return {
    get seen() { return seen; },
    fetch(team) { for (const f of ['clash', `plan-${team}`, `${team}-fire`, team === 'usc' ? 'fig-trojan' : 'fig-bear', team === 'usc' ? 'fig-raider' : 'fig-builder']) new Image().src = `${ART}${f}.webp`; document.fonts.load('61px Graduate').catch(() => {}); }, // while you choose where to deploy
    open(team, again) {
      const usc = team === 'usc'; box.classList.toggle('usc', usc); box.classList.toggle('ucla', !usc); go.innerHTML = `${again ? 'Done' : usc ? 'Start smashing' : 'Start saving'}${thumbs() ? '' : ' <small>any key</small>'}`;
      sheet.innerHTML = pages({ usc, touch: thumbs(), free, camps, at: where(), buildings }); sheet.scrollLeft = 0; side = 'cover'; at = performance.now(); measure(); seen = true; try { localStorage.setItem(KEY, '1'); } catch { /* not kept */ }
    },
  };
}
