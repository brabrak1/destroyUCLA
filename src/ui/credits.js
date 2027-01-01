// The credits. A fight song is credited only while its recording is in the game (see src/audio/songs.js).
import { SONGS } from '../audio/songs.js';

export function createCredits() {
  const dialog = document.querySelector('#credits');
  for (const e of dialog.querySelectorAll('[data-song]')) e.hidden = !SONGS[e.dataset.song];
  dialog.querySelector('#songs').hidden = !Object.keys(SONGS).length;
  dialog.querySelector('button').onclick = () => dialog.close(); dialog.onclick = (e) => { if (e.target === dialog) dialog.close(); };
  for (const b of document.querySelectorAll('[data-open=credits]')) b.onclick = () => { dialog.showModal(); dialog.firstElementChild.scrollTop = 0; };
}
