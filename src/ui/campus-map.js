// The campus drawn flat, for the deploy map and the minimap, with the markers both use.
export const VIEW = { x: -393, z: 158.7, w: 1740, h: 1600 }; // the part of campus the map shows, in metres around its middle
export const TONE = { attack: '#ff4a3a', rebuild: '#4aa8ff', damaged: '#ffb35c' };
const INK = '#0b0709', FONT = '"Barlow Condensed", "Arial Narrow", system-ui, sans-serif';

// at: { W, H, k, px(x), pz(z) }, the size of the picture, its pixels for each metre, and metres to pixels
export const trace = (c, ring, at) => { for (let i = 0; i < ring.length; i += 2) c[i ? 'lineTo' : 'moveTo'](at.px(ring[i]), at.pz(ring[i + 1])); c.closePath(); };
export function outline(c, s, at, color, line) { c.beginPath(); for (const f of s.footprint) trace(c, f, at); if (color) { c.fillStyle = color; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = 3; c.lineJoin = 'round'; c.stroke(); } }
export function paintCampus(c, { data, structures, aerial, places = [] }, at) {
  const { W, H, k, px, pz } = at, [x0, z0, x1, z1] = data.extent;
  c.fillStyle = '#0c0d10'; c.fillRect(0, 0, W, H); c.drawImage(aerial, px(x0), pz(z0), (x1 - x0) * k, (z1 - z0) * k);
  c.globalCompositeOperation = 'saturation'; c.fillStyle = 'rgba(128,128,128,.75)'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'multiply'; c.fillStyle = '#6b6b6e'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over';
  c.fillStyle = 'rgba(12,13,16,.8)'; c.beginPath(); c.rect(0, 0, W, H); trace(c, data.boundary, at); c.fill('evenodd'); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5; c.beginPath(); trace(c, data.boundary, at); c.stroke();
  const seen = ({ box: b }) => px(b.x1) > 0 && px(b.x0) < W && pz(b.z1) > 0 && pz(b.z0) < H;
  for (const s of structures) if (seen(s)) outline(c, s, at, 'rgba(214,216,214,.88)');
  c.font = `700 15px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = INK; // names, on the buildings that have come big enough for theirs
  for (const s of places) if (seen(s) && (s.box.z1 - s.box.z0) * k > 20 && c.measureText(s.name).width < (s.box.x1 - s.box.x0) * k * 0.95) c.fillText(s.name, px(s.place.x), pz(s.place.z));
}
export function drawCamp(c, x, y, down, size = 1) { // a tent
  c.save(); c.translate(x, y); c.scale(size, size); c.globalAlpha = down ? 0.45 : 1; c.fillStyle = TONE.rebuild; c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-10, 7); c.lineTo(0, -9); c.lineTo(10, 7); c.closePath(); c.stroke(); c.fill(); c.fillStyle = INK; c.beginPath(); c.moveTo(-3.5, 7); c.lineTo(0, -1); c.lineTo(3.5, 7); c.fill(); c.restore();
}
// gone: it has left, and this is where its raiders got off. Else rings spread from it
export function drawBus(c, x, y, { gone = false, size = 1, label = '', left = false } = {}) {
  c.save(); c.translate(x, y); c.scale(size, size); if (gone) c.globalAlpha = 0.6;
  if (!gone) for (const o of [0, 0.5]) { const t = (performance.now() / 1500 + o) % 1; c.strokeStyle = `rgba(255,74,58,${1 - t})`; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 16 + t * 26, 0, 7); c.stroke(); }
  const block = (color, bx, by, w, h, r, line) => { c.beginPath(); c.roundRect(bx, by, w, h, r); if (line) { c.strokeStyle = line; c.lineWidth = 5; c.stroke(); } c.fillStyle = color; c.fill(); };
  block('#1a1a1c', -14, 6, 8, 9, 3, '#fff'); block('#1a1a1c', 6, 6, 8, 9, 3, '#fff'); block('#c4141f', -19, -12, 38, 22, 5, '#fff'); block('#1a1a1c', -14, 6, 8, 9, 3); block('#1a1a1c', 6, 6, 8, 9, 3);
  for (let i = 0; i < 4; i++) block('#fff', -15 + i * 8, -8, 6, 7, 1.5); block('#ffc72c', -19, 2, 38, 3, 0);
  if (label) { c.font = `700 17px ${FONT}`; c.textBaseline = 'middle'; c.textAlign = 'left'; const w = c.measureText(label).width + 16, from = left ? -26 - w : 26; c.globalAlpha = gone ? 0.8 : 1; block('#c4141f', from, -14, w, 27, 0); c.fillStyle = '#fff'; c.fillText(label, from + 8, 0); }
  c.restore();
}
