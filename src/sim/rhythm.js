// The repair rhythm: notes come down three lanes and are hit in time with A, S and D. How well that goes, the groove, sets how fast you rebuild.
// No drawing and no keys here. A note: { lane, at, state } with at in seconds on the rhythm's own clock, state null, 'perfect', 'good' or 'missed'
// A key hit too early or too late costs very little and leaves the streak alone, as the note it was meant for may still be hit or is missed already
import { RHYTHM } from '../config.js';

export const LANES = ['A', 'S', 'D'];
export function createRhythm({ random = Math.random } = {}) {
  const step = 30 / RHYTHM.bpm; let on = false, clock = 0, next = 0, count = 0, lane = 1, same = 0, groove = 0, streak = 0, best = 0, hits = 0, misses = 0, notes = [], last = null; // step: half a beat. last: { lane, how, at } for the picture
  const judge = (at, how) => { last = { lane: at, how, at: clock }; if (how === 'missed') { misses++; streak = 0; } else if (how === 'perfect' || how === 'good') { hits++; best = Math.max(best, ++streak); } const by = RHYTHM[how] ?? RHYTHM.stray; groove = Math.max(0, groove + (by > 0 ? by * (1 - groove) : by)); return how; };
  function add() { // on every beat, and in between more often the better it goes
    if (count++ % 2 === 0 || random() < RHYTHM.more[0] + (RHYTHM.more[1] - RHYTHM.more[0]) * groove) { let l = Math.floor(random() * 3); if (l === lane && ++same > 1) l = (l + 1 + Math.floor(random() * 2)) % 3; if (l !== lane) same = 0; lane = l; notes.push({ lane, at: next, state: null }); } next += step;
  }
  return {
    start() { on = true; clock = 0; next = RHYTHM.lead; count = streak = best = hits = misses = same = 0; groove = RHYTHM.start; notes = []; last = null; },
    stop() { on = false; notes = []; },
    rest() { next = Infinity; notes = notes.filter((n) => n.state); }, // the work is done: no more notes
    update(dt) {
      if (!on) return; clock += dt; while (next < clock + RHYTHM.fall) add();
      for (const n of notes) if (!n.state && clock - n.at > RHYTHM.window) { n.state = 'missed'; judge(n.lane, 'missed'); }
      while (notes.length && clock - notes[0].at > 0.6) notes.shift();
    },
    press(l) { // the nearest note of that lane, if one is near enough
      if (!on || next === Infinity) return null; let n = null; for (const o of notes) if (!o.state && o.lane === l && Math.abs(o.at - clock) <= RHYTHM.window && (!n || Math.abs(o.at - clock) < Math.abs(n.at - clock))) n = o;
      if (!n) { const by = notes.filter((o) => o.lane === l && (!o.state || o.state === 'missed') && Math.abs(o.at - clock) < 0.6).sort((a, b) => Math.abs(a.at - clock) - Math.abs(b.at - clock))[0]; return judge(l, !by ? 'stray' : by.at > clock ? 'early' : 'late'); }
      return (n.state = judge(l, Math.abs(n.at - clock) <= RHYTHM.exact ? 'perfect' : 'good'));
    },
    get on() { return on; }, get clock() { return clock; }, get notes() { return notes; }, get last() { return last; }, get groove() { return groove; }, get streak() { return streak; }, get best() { return best; }, get hits() { return hits; }, get misses() { return misses; },
    get pace() { return RHYTHM.slow + (RHYTHM.fast - RHYTHM.slow) * groove; },
  };
}
