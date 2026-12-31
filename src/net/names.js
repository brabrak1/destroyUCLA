// Keeps slurs out of usernames, on the page and on the server. The words are in ROT13, so that they need not be read here.
const plain = (t) => t.replace(/[a-z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 84) % 26) + 97));
const spread = (word) => plain(word).replace(/(.)\1*/g, (run) => `${run[0]}{${run.length},}`); // each letter may be drawn out
const ANYWHERE = new RegExp(['avttre', 'avttn', 'snttbg', 'ergneq', 'genaal', 'uvgyre'].map(spread).join('|'));
const ALONE = new RegExp(`^(${['snt', 'snttl', 'xvxr', 'puvax', 'fcvp', 'tbbx', 'pbba', 'phag', 'anmv', 'encvfg'].map(spread).join('|')})s*$`); // these are also parts of harmless words
const DIGITS = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't' };

export function rude(name) {
  const words = name.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[013457]/g, (d) => DIGITS[d]).split(/[^\p{L}]+/u);
  return ANYWHERE.test(words.join('')) || ALONE.test(words.join('')) || words.some((w) => ALONE.test(w));
}
