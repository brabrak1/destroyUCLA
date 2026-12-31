// The page's connection to the game server.
import { VERSION, PATH } from './protocol.js';

export const serverUrl = () => import.meta.env?.VITE_GAME_SERVER || `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}${PATH}`;

// Resolves once the server lets you in: { welcome, inbox, send, open }. Messages wait in the inbox until the game takes them
// token: from an earlier welcome, to come back as the same player. me: this browser's id, for the count of players
export function connect({ url, name, team, token, me, Socket = WebSocket, timeout = 45_000 /* a sleeping server first has to wake and load the campus */ }) {
  return new Promise((resolve, reject) => {
    const ws = new Socket(url), link = { welcome: null, inbox: [], error: null, get open() { return ws.readyState === 1; }, send(m) { if (ws.readyState === 1) ws.send(JSON.stringify(m)); }, close() { ws.close(); } };
    const fail = (text, final = false) => { link.error ??= text; clearTimeout(timer); reject(Object.assign(new Error(link.error), { final })); }, timer = setTimeout(() => { fail('The game server does not answer.'); ws.close(); }, timeout);
    ws.onopen = () => link.send({ t: 'hello', v: VERSION, name, team, token, me }); ws.onerror = () => {}; /* onclose follows */ ws.onclose = () => fail(link.welcome ? 'The connection to the game was lost.' : 'The game server cannot be reached.');
    ws.onmessage = ({ data }) => { const m = JSON.parse(data); if (m.t === 'error') fail(m.text, true); /* no use trying again */ else if (m.t === 'welcome') { clearTimeout(timer); link.welcome = m; resolve(link); } else link.inbox.push(m); };
  });
}
