// Draws the repair rhythm: three lanes of glass, the notes coming down them to the letters, and how well it goes.
import { RHYTHM } from '../config.js';

const COLORS = ['#ffd100', '#7cc4ff', '#ffffff'], WORDS = { perfect: 'Perfect', good: 'Good', missed: 'Miss', early: 'Early', late: 'Late', stray: '' }, HIT = { perfect: true, good: true };
export function createBeat() {
  const root = document.querySelector('#beat'), canvas = root.querySelector('canvas'), word = root.querySelector('p b'), speed = root.querySelector('p span'), lanes = [...root.querySelectorAll('button')], c = canvas.getContext('2d'); let W = 0, H = 0;
  new ResizeObserver(() => { const d = Math.min(devicePixelRatio, 2); W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * d; canvas.height = H * d; c.setTransform(d, 0, 0, d, 0, 0); }).observe(canvas);
  const set = (el, text) => { if (el.textContent !== text) el.textContent = text; };
  return { draw(r, boost = 1) { // boost: from a bought crew
    if (root.hidden === r.on) root.hidden = !r.on; if (!r.on || !W) return; c.clearRect(0, 0, W, H); const since = r.last ? r.clock - r.last.at : 9, line = H - 42, wide = (W - 20) / 3;
    lanes.forEach((b, l) => { const now = r.last?.lane === l && since < 0.16; b.classList.toggle('hit', now && !!HIT[r.last.how]); b.classList.toggle('bad', now && r.last.how === 'missed'); });
    for (const n of r.notes) {
      const y = line * (1 - (n.at - r.clock) / RHYTHM.fall); if (n.state === 'perfect' || n.state === 'good' || y < 14) continue; c.globalAlpha = (n.state ? 0.25 : 1) * Math.min(1, (y - 14) / 16); c.fillStyle = COLORS[n.lane]; const x = n.lane * (wide + 10) + wide / 2; // they come into sight inside the round top of the lane
      c.shadowColor = 'rgba(0, 0, 0, .35)'; c.shadowBlur = 8; c.shadowOffsetY = 2; c.beginPath(); c.roundRect(x - 26, y - 11, 52, 22, 11); c.fill(); c.shadowColor = 'transparent';
    }
    c.globalAlpha = 1; set(speed, `${(r.pace * boost).toFixed(1)}× speed`); if (r.last) set(word, HIT[r.last.how] && r.streak >= 5 ? `${WORDS[r.last.how]} ×${r.streak}` : WORDS[r.last.how]); word.style.opacity = since < 0.6 ? 1 : 0;
  } };
}
