// The title music, and the way out for every other sound. Small and on its own, so it can load and play while the campus is still being built.
// Browsers may keep a page silent until the first click or key; then the music begins right at that click.
const TITLE = { gain: 0.7, start: 2, length: 48 }; // the march repeats after 48 s; two more seconds of it stand either side, so the join is never at the edge of the file
const ctx = globalThis.AudioContext ? new AudioContext() : null, master = ctx && new GainNode(ctx), loud = (v) => v ** 1.6; let buffer = null, march = null, wanted = true;

function saved() { try { const s = JSON.parse(localStorage.getItem('destroy-ucla/settings')) ?? {}; return s.sound === false ? 0 : s.volume >= 0 && s.volume <= 10 ? s.volume / 10 : 0.8; } catch { return 0.8; } } // as in ui/settings.js, which comes later
function wake() { if (ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {}); }
function strikeUp() {
  if (!wanted || march || !buffer) return; const amp = new GainNode(ctx, { gain: TITLE.gain }), src = new AudioBufferSourceNode(ctx, { buffer, loop: true, loopStart: TITLE.start, loopEnd: TITLE.start + TITLE.length });
  src.connect(amp).connect(master); src.start(0, TITLE.start); src.onended = () => amp.disconnect(); march = { amp, src }; performance.mark('title music');
}
if (ctx) {
  const limit = new DynamicsCompressorNode(ctx, { threshold: -9, knee: 6, ratio: 12, attack: 0.002, release: 0.18 }); master.gain.value = loud(saved()); master.connect(limit); limit.connect(ctx.destination);
  for (const e of ['pointerdown', 'pointerup', 'keydown']) addEventListener(e, wake, true);
  document.addEventListener('visibilitychange', () => { document.hidden ? ctx.suspend() : wake(); }); if (document.hidden) ctx.suspend();
  fetch(`${import.meta.env.BASE_URL}sounds/title.m4a`).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)).then((b) => { buffer = b; strikeUp(); }).catch((e) => console.warn(`No title music: ${e.message}`)); // the page asks for this file before anything else, see index.html
}
export const music = {
  ctx, master, get playing() { return !!march; },
  level(v) { if (!ctx) return; const g = master.gain, t = ctx.currentTime, was = g.value; g.cancelScheduledValues(t); g.setValueAtTime(was, t); g.linearRampToValueAtTime(loud(v), t + 0.05); }, // a ramp with an end time: a browser may not run an open-ended fade while all is silent, and the next sound would slip through a mute
  title(yes, fade = 0.7) { // it goes round until it is not wanted
    wanted = yes; if (yes) { if (ctx) strikeUp(); return; } if (!march) return; const { amp, src } = march, t = ctx.currentTime; march = null;
    amp.gain.setTargetAtTime(0, t, fade / 3); src.stop(t + fade * 1.6);
  },
};
