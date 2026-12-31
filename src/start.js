// What the page runs first: the title music, and then the game, which is far bigger and takes a while to build the campus
import './audio/music.js';
const $ = (q) => document.querySelector(q);
if (matchMedia('(any-pointer: fine)').matches) import('./main.js');
else { // a phone or tablet: say so before it downloads a game it cannot play
  $('#touch').hidden = false; $('#status').hidden = $('#welcome nav').hidden = true;
  $('#touch button').onclick = () => { $('#touch').hidden = true; $('#status').hidden = $('#welcome nav').hidden = false; import('./main.js'); };
}
