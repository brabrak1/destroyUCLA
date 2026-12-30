// The moving pictures: the title loop, and the short film of the side you picked, which then opens onto the deploy map.
const $ = (q, r = document) => r.querySelector(q), calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const run = (v) => v.play()?.catch?.(() => {}); // a browser that refuses to play leaves the still picture

export function titleLoop(on) { const v = $('#welcome video'); if (on && !calm()) run(v); else v.pause(); }
export function loadFilms() { for (const v of document.querySelectorAll('#film video')) if (v.preload !== 'auto') { v.preload = 'auto'; v.load(); } }

// sound: film(team, seconds in) starts its sound with the picture, filmEnd(fade) stops it
export function createFilms(sound) {
  const root = $('#film'), video = { usc: $('.usc', root), ucla: $('.ucla', root) }; let timer = 0, stop = null;
  // open() shows the page underneath. It is called once, whether the film ends, is skipped or cannot play.
  function play(team, open) {
    stop?.(); const v = video[team]; let phase = 'film';
    const later = (fn, ms) => { clearTimeout(timer); timer = setTimeout(fn, ms); };
    const end = () => { clearTimeout(timer); v.onended = v.onerror = v.onplaying = null; v.pause(); root.hidden = true; root.className = ''; stop = null; };
    const reveal = () => { if (phase !== 'film') return; phase = 'reveal'; open(); if (calm()) return end(); root.className = `${team} reveal`; later(end, team === 'usc' ? 980 : 1400); };
    stop = end; root.hidden = false; root.className = team;
    $('#skip').onclick = () => { if (phase === 'film') { phase = 'done'; sound.filmEnd(0.25); end(); open(); } };
    if (calm()) { root.className = `${team} still`; later(reveal, 1200); return; }
    v.onplaying = () => { v.onplaying = null; sound.film(team, v.currentTime); }; v.currentTime = 0; v.onended = v.onerror = reveal; v.play()?.catch?.(reveal); later(reveal, 15000);
    $('#skip').focus({ preventScroll: true });
  }
  return { play };
}
