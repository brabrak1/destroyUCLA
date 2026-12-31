// Every kit: how one kind of building is laid out (layout), what its furniture looks like (props) and where it goes (furnish)
import * as shared from './shared.js';
import * as dorm from './dorm.js';
import * as class_ from './class.js';
import * as lab from './lab.js';
import * as hospital from './hospital.js';
import * as gym from './gym.js';
import * as theatre from './theatre.js';
import * as library from './library.js';
import * as museum from './museum.js';
import * as union from './union.js';
import * as office from './office.js';
import * as store from './store.js';
import * as parking from './parking.js';
export const KITS = { dorm, class: class_, lab, hospital, gym, theatre, library, museum, union, office, store, parking };
export const PROPS = {};
for (const k of [shared, ...Object.values(KITS)]) for (const [n, p] of Object.entries(k.props)) { if (PROPS[n]) throw new Error(`two pieces of furniture called ${n}`); PROPS[n] = p; }
