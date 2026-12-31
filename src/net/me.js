// Who you are to the game server, kept in this browser: the username you chose, and a random id so that the count of players counts you once.
import { cleanName } from './protocol.js';

const NAME = 'destroy-ucla/name', ID = 'destroy-ucla/id';
const read = (key) => { try { return localStorage.getItem(key) ?? ''; } catch { return ''; } }, write = (key, value) => { try { localStorage.setItem(key, value); } catch { /* not kept */ } };

export const savedName = () => cleanName(read(NAME));
export const saveName = (name) => write(NAME, name);
export function browserId() {
  let id = read(ID); if (!/^[0-9a-f]{32}$/.test(id)) { id = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join(''); write(ID, id); } return id;
}
