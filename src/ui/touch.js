// Playing with thumbs: a stick on the left, and dragging anywhere else turns the view. The buttons stand for keys, so what they do is in one place, see press() in main.js.
import { at, size } from './sideways.js';
const $ = (q) => document.querySelector(q), coarse = matchMedia('(pointer: coarse)').matches;
const REACH = 44; // pixels from the middle of the stick to all the way out
let on = false; const set = (to) => { if (to !== on) { on = to; document.body.classList.toggle('touch', on); } };
set(coarse); addEventListener('pointerdown', (e) => set(e.pointerType === 'touch' || coarse), true); // a laptop can have both: whatever was used last

export const thumbs = () => on;
// press, release(code): a key. fire(down): the big button. turn(dx, dy): the view, in pixels. stop(): leaves the repair
export function createTouch({ canvas, press, release, fire, turn, stop }) {
  const stick = { x: 0, y: 0, push: 0 }, base = $('#stick'), knob = $('#stick i'), held = new Map(); // held: pointer -> what it is doing, { kind, x, y, code }
  function lean(dx, dy) { const l = Math.hypot(dx, dy), k = l > REACH ? REACH / l : 1; knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`; stick.push = l < 6 ? 0 : Math.min(1, l / REACH); stick.x = stick.push ? dx / l : 0; stick.y = stick.push ? -dy / l : 0; }
  function home() { base.style.transform = ''; lean(0, 0); }
  function down(e, what) { if (!on) return; e.preventDefault(); held.set(e.pointerId, { ...at(e), ...what }); }
  function end(e) {
    const h = held.get(e.pointerId); if (!h) return; held.delete(e.pointerId);
    if (h.kind === 'stick') home(); else if (h.kind === 'fire') fire(false); else if (h.code) release(h.code);
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (!on) return; const walking = [...held.values()].some((h) => h.kind === 'stick'), p = at(e), left = p.x < size()[0] * 0.42 && !walking; down(e, { kind: left ? 'stick' : 'look' }); canvas.setPointerCapture?.(e.pointerId);
    if (left) { base.style.transform = ''; const b = base.getBoundingClientRect(), c = at({ clientX: b.x + b.width / 2, clientY: b.y + b.height / 2 }); base.style.transform = `translate(${p.x - c.x}px, ${p.y - c.y}px)`; } // the stick comes to the thumb
  });
  $('#hud').addEventListener('pointerdown', (e) => {
    const b = e.target.closest('button'); if (!b || !on) return;
    if (b.id === 'fire') { down(e, { kind: 'fire' }); fire(true); } else if (b.id === 'stop') { e.preventDefault(); stop(); } else if (b.dataset.key) { down(e, { code: b.dataset.key }); press(b.dataset.key); }
  });
  addEventListener('pointermove', (e) => {
    const h = held.get(e.pointerId); if (!h || h.code) return; const p = at(e), dx = p.x - h.x, dy = p.y - h.y; if (h.kind === 'stick') { lean(dx, dy); return; }
    h.x = p.x; h.y = p.y; turn(dx, dy); // the thumb on the big button aims as well
  });
  for (const e of ['pointerup', 'pointercancel']) addEventListener(e, end);
  // The whole screen, and the page turned for good, where the browser allows it. It may not, and the game does not need it
  async function fill() { if (!on || document.fullscreenElement) return; try { await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch { /* as it is, then */ } }
  return { stick, fill, reset() { held.clear(); home(); } };
}
