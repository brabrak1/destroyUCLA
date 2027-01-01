// A phone that is held upright gets everything turned a quarter, so the game is always wide: iPhones cannot be told to turn the page, and most have turning switched off.
// The body is what turns. Inside it all is as on a wide screen, and sizes come from it (cqw, cqh), not from the window. Only what reads the pointer has to ask here.
const upright = matchMedia('(orientation: portrait) and (pointer: coarse) and (max-width: 600px)'), root = document.documentElement;
export const turned = () => upright.matches;
export const size = () => (turned() ? [innerHeight, innerWidth] : [innerWidth, innerHeight]);
// Where something in the window, { clientX, clientY }, is on the game's own screen
export const at = (e) => (turned() ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY });

const typed = [...document.querySelectorAll('#username, #deploy input')];
function fit() { const [w, h] = size(); root.classList.toggle('sideways', turned()); root.style.setProperty('--wide', `${w}px`); root.style.setProperty('--high', `${h}px`); for (const i of typed) i.readOnly = turned(); }
fit(); addEventListener('resize', fit); upright.addEventListener('change', () => dispatchEvent(new Event('resize')));
// The keyboard of an upright phone is upright and would cover half of it, so the phone asks in a box of its own
for (const i of typed) i.addEventListener('click', () => {
  if (!turned()) return; const text = prompt(i.id === 'username' ? 'Username' : 'Find a building', i.value); if (text === null) return;
  i.value = text.slice(0, i.maxLength > 0 ? i.maxLength : 60); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true }));
});
