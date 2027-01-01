// Draws the repair rhythm: three lanes, the notes coming down them, and how fast you are rebuilding.
import { RHYTHM } from '../config.js';
import { LANES } from '../sim/rhythm.js';

const W = 300, H = 300, LINE = 236, LANE = 72, LEFT = 24, COLORS = ['#ffd100', '#8cc8ff', '#ffffff'], WORDS = { perfect: 'Perfect', good: 'Good', missed: 'Miss', early: 'Early', late: 'Late', stray: '' }, HIT = { perfect: true, good: true };
export function createBeat() {
  const canvas = document.querySelector('#beat'), c = canvas.getContext('2d'); let scale = 0;
  const box = (x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); }, mid = (l) => LEFT + LANE * (l + 0.5), text = (t, x, y, font, color) => { c.font = font; c.fillStyle = color; c.fillText(t, x, y); };
  return { draw(r, boost = 1) { // boost: from a bought crew
    canvas.hidden = !r.on; if (!r.on) return; const d = Math.min(devicePixelRatio, 2); if (d !== scale) { scale = d; canvas.width = W * d; canvas.height = H * d; } c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = 'rgba(11, 7, 9, .82)'; c.fillRect(0, 0, W, H); const since = r.last ? r.clock - r.last.at : 9;
    for (let l = 0; l < 3; l++) {
      const hit = r.last?.lane === l && since < 0.16; c.fillStyle = hit ? (r.last.how === 'missed' ? 'rgba(226, 54, 28, .4)' : HIT[r.last.how] ? 'rgba(255, 255, 255, .24)' : 'rgba(255, 255, 255, .12)') : 'rgba(255, 255, 255, .06)'; c.fillRect(LEFT + LANE * l + 2, 0, LANE - 4, LINE + 26);
      box(mid(l) - 31, LINE - 20, 62, 40, 6); c.lineWidth = 3; c.strokeStyle = COLORS[l]; c.stroke(); text(LANES[l], mid(l), LINE + 1, '700 26px "Barlow Condensed", sans-serif', COLORS[l]);
    }
    for (const n of r.notes) {
      const y = LINE * (1 - (n.at - r.clock) / RHYTHM.fall); if (n.state === 'perfect' || n.state === 'good' || y < -12) continue; c.globalAlpha = n.state ? 0.25 : 1; c.fillStyle = COLORS[n.lane]; box(mid(n.lane) - 28, y - 10, 56, 20, 5); c.fill(); c.lineWidth = 2; c.strokeStyle = '#0b0709'; c.stroke(); c.globalAlpha = 1;
    }
    const share = r.groove; c.fillStyle = '#3a2f34'; c.fillRect(W - 40, 20, 16, LINE); c.fillStyle = share > 0.75 ? '#ffd100' : share > 0.35 ? '#4aa8ff' : '#e2361c'; c.fillRect(W - 40, 20 + LINE * (1 - share), 16, LINE * share); // how well it goes
    text(`${(r.pace * boost).toFixed(1)}x speed`, 74, H - 18, '700 21px "Barlow Condensed", sans-serif', '#fff'); text('W to stop', W - 62, H - 18, '600 18px "Barlow Condensed", sans-serif', '#c9c2c5');
    if (since < 0.5) { const big = HIT[r.last.how] && r.streak >= 5 ? `${WORDS[r.last.how]} x${r.streak}` : WORDS[r.last.how]; c.globalAlpha = 1 - since * 2; c.lineWidth = 6; c.strokeStyle = '#0b0709'; c.font = 'italic 800 34px "Barlow Condensed", sans-serif'; c.strokeText(big, LEFT + LANE * 1.5, 34 - since * 20); text(big, LEFT + LANE * 1.5, 34 - since * 20, c.font, r.last.how === 'missed' ? '#ff8a7a' : r.last.how === 'perfect' ? '#ffd100' : r.last.how === 'good' ? '#fff' : '#c9c2c5'); c.globalAlpha = 1; }
  } };
}
