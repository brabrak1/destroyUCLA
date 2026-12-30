// How a building's walls look. The shader draws windows, bands and brickwork from these numbers;
// colours and rhythms are by building family (from general knowledge of the campus, not surveyed).
//   bay, storey: metres between windows / floors   win: [width, height] share of the bay / storey
//   arch: round tops (0..1)   band: stone course at each floor   ribbon: windows run on without piers
import * as THREE from 'three';
import { LOOKS } from './looks.js';
const c = (h) => new THREE.Color(h);
export const STYLES = {
  romanesque: { bay: 3.4, storey: 4.6, win: [0.46, 0.62], arch: 1, band: 0.22, frame: 0.12, trim: c('#E2D3B6'), glass: c('#2E3A45'), brick: 1, walls: ['#B5735B', '#BC7D63', '#AE6C57'] },
  collegiate: { bay: 3.6, storey: 4.2, win: [0.5, 0.55], arch: 0, band: 0.3, frame: 0.08, trim: c('#DDD2BE'), glass: c('#34424E'), brick: 1, walls: ['#A9654F', '#B57862', '#9F5F4C'] },
  waffle: { bay: 2.6, storey: 3.7, win: [0.66, 0.7], arch: 0, band: 0.34, frame: 0.05, trim: c('#D9D2C4'), glass: c('#2A333C'), brick: 0, walls: ['#CFC7B8', '#C9C2B5'] },
  medical: { bay: 5.5, storey: 4.3, win: [0.9, 0.42], arch: 0, band: 0, frame: 0.06, trim: c('#E9E4D9'), glass: c('#3B5163'), brick: 0, walls: ['#DDD5C4', '#E4DED0', '#D2C8B4'] },
  glassy: { bay: 1.9, storey: 4.2, win: [0.93, 0.84], arch: 0, band: 0.18, frame: 0.05, trim: c('#C9CDD0'), glass: c('#4A6577'), brick: 0, walls: ['#C4C7C9'] },
  parking: { bay: 9, storey: 3.2, win: [0.94, 0.5], arch: 0, band: 0, frame: 0, trim: c('#BDB6AA'), glass: c('#1C1B1A'), brick: 0, walls: ['#C2B9AA', '#B9AF9F'] },
  hall: { bay: 3.2, storey: 3.1, win: [0.42, 0.5], arch: 0, band: 0.16, frame: 0.08, trim: c('#E3D8C5'), glass: c('#37454F'), brick: 1, walls: ['#C08A6E', '#D3BFA0', '#B77A62'] },
  plain: { bay: 6, storey: 4.2, win: [0.28, 0.3], arch: 0, band: 0, frame: 0.05, trim: c('#CFC8BB'), glass: c('#39434B'), brick: 0, walls: ['#C8BFAF', '#BDB4A6', '#D2C6B2'] },
  blank: { bay: 9, storey: 4.5, win: [0.2, 0.35], arch: 0, band: 0, frame: 0.05, trim: c('#DDD6C9'), glass: c('#39434B'), brick: 0, walls: ['#D8D0C2'] }, // nearly windowless: halls, gyms, stages
  blankBrick: { bay: 9, storey: 4.5, win: [0.2, 0.35], arch: 0, band: 0, frame: 0.05, trim: c('#DDD6C9'), glass: c('#39434B'), brick: 1, walls: ['#AE7966'] },
  stucco: { bay: 3.2, storey: 3.1, win: [0.42, 0.5], arch: 0, band: 0, frame: 0.05, trim: c('#E3D8C5'), glass: c('#2E3A45'), brick: 0, walls: ['#D9CDB8'] },
  brickRibbon: { bay: 5.5, storey: 4.2, win: [0.94, 0.4], arch: 0, band: 0, frame: 0.05, trim: c('#DDD2BE'), glass: c('#34424E'), brick: 1, walls: ['#B07A66'] },
  fins: { bay: 1.6, storey: 4, win: [0.74, 0.9], arch: 0, band: 0, frame: 0, trim: c('#E8E5DD'), glass: c('#34424E'), brick: 0, walls: ['#E5E3DC'] }, // slim uprights in front of glass
  gallery: { bay: 5.2, storey: 3.9, win: [0.97, 0.6], arch: 0, band: 0, frame: 0, trim: c('#BCA680'), glass: c('#2B3032'), brick: 0, walls: ['#6A5A50'] }, // open galleries: dark ribbons between brown parapets (Bunche's low wing)
  murphy: { bay: 3.8, storey: 4.47, win: [0.4, 0.52], arch: 0, band: 0, frame: 0.16, trim: c('#D9CDB8'), glass: c('#35434E'), brick: 1, walls: ['#A97F73'] }, // Murphy Hall: stone-framed windows in red-brown brick
  engviBrick: { bay: 5, storey: 4.6, win: [0.54, 0.62], arch: 0, band: 0, frame: 0.1, trim: c('#5A6465'), glass: c('#3F7276'), brick: 1, walls: ['#B57C66'] }, // Engineering VI: teal windows in dark frames
  engviGlass: { bay: 1.5, storey: 4.6, win: [0.93, 0.88], arch: 0, band: 0, frame: 0, trim: c('#A7B5B3'), glass: c('#4A8385'), brick: 0, walls: ['#9FB0AE'] }, // its glass corners and bays
  engviMetal: { bay: 3.9, storey: 4.6, win: [0.88, 0.62], arch: 0, band: 0, frame: 0.05, trim: c('#8F9593'), glass: c('#3D5A62'), brick: 0, walls: ['#A5A6A2'] }, // its metal panels with paired windows
  engviLouvre: { bay: 1.3, storey: 4.6, win: [0.88, 0.5], arch: 0, band: 0, frame: 0, trim: c('#9DA39E'), glass: c('#3F7276'), brick: 0, walls: ['#B9B497'] }, // its corner tower: glass between louvred bands
  boelter: { bay: 7.4, storey: 4.3, win: [0.97, 0.42], arch: 0, band: 0, frame: 0.05, trim: c('#D8D3C4'), glass: c('#34424E'), brick: 1, walls: ['#A76F62'] }, // Boelter Hall: window ribbons between red-brown brick spandrels
  luskin: { bay: 2.7, storey: 3.05, win: [0.52, 0.55], arch: 0, band: 0, frame: 0.13, trim: c('#D3C5A7'), glass: c('#3A4A5A'), brick: 1, walls: ['#BA8B73'] }, // Luskin Conference Center: stone-framed hotel windows in brick
  luskinStone: { bay: 2.7, storey: 3.05, win: [0.52, 0.55], arch: 0, band: 0, frame: 0.05, trim: c('#8E8672'), glass: c('#3A4A5A'), brick: 0, walls: ['#D3C5A7'] }, // the same in its buff stone
  luskinHall: { bay: 3.6, storey: 4.8, win: [0.56, 0.58], arch: 0, band: 0, frame: 0.2, trim: c('#D3C5A7'), glass: c('#34424E'), brick: 1, walls: ['#BA8B73'] }, // its big windows on the lower floors
  luskinMetal: { bay: 4.05, storey: 2.7, win: [0.4, 0.62], arch: 0, band: 0, frame: 0.05, trim: c('#7E8484'), glass: c('#3A5468'), brick: 0, walls: ['#A3A8A8'] }, // its metal top floor
  luskinGlass: { bay: 1.6, storey: 4.5, win: [0.94, 0.96], arch: 0, band: 0, frame: 0, trim: c('#4A4D4F'), glass: c('#3E5668'), brick: 0, walls: ['#4A5156'] }, // its lobby glass in dark bars
  wassermanGlass: { bay: 1.7, storey: 5, win: [0.94, 0.94], arch: 0, band: 0, frame: 0, trim: c('#C9CDCE'), glass: c('#36506A'), brick: 0, walls: ['#9AA2A8'] }, // Wasserman Football Center: tall glass in thin pale bars
  wassermanFins: { bay: 1.5, storey: 5, win: [0.72, 0.96], arch: 0, band: 0, frame: 0, trim: c('#DDDCD6'), glass: c('#2E4256'), brick: 0, walls: ['#D5D4CF'] }, // its glass behind broad pale uprights
  wassermanBase: { bay: 2.4, storey: 1.7, win: [0.95, 0.94], arch: 0, band: 0, frame: 0, trim: c('#5A5E60'), glass: c('#2F3B42'), brick: 0, walls: ['#4B5052'] }, // its ground floor glass in dark bars
  yrlGlass: { bay: 1.6, storey: 3.9, win: [0.95, 0.93], arch: 0, band: 0, frame: 0, trim: c('#4A4F52'), glass: c('#222B33'), brick: 0, walls: ['#3C4144'] }, // Young Research Library: dark glass set back under the lattice
  broad: { bay: 2.7, storey: 3.45, win: [0.8, 0.66], arch: 0, band: 0, frame: 0.06, trim: c('#8E9699'), glass: c('#34444F'), brick: 0, walls: ['#E2E1DB'] }, // Broad Art Center: grey-framed windows behind the louvres
  broadGlass: { bay: 1.5, storey: 4.2, win: [0.95, 0.94], arch: 0, band: 0, frame: 0, trim: c('#6A7276'), glass: c('#334049'), brick: 0, walls: ['#5B6266'] }, // its lobby and storefront glass
  broadNorth: { bay: 1.6, storey: 2.8, win: [0.96, 0.94], arch: 0, band: 0, frame: 0, trim: c('#A9B6B8'), glass: c('#5F8490'), brick: 0, walls: ['#A9B6B8'] }, // its blue-green window bands on the north side
  law: { bay: 3.5, storey: 4, win: [0.4, 0.5], arch: 0, band: 0.24, frame: 0.13, trim: c('#DCCFB4'), glass: c('#34424E'), brick: 1, walls: ['#AC7C6A'] }, // School of Law: stone-framed windows and cream courses in brick
  reaganPanel: { bay: 1.6, storey: 1.6, win: [-0.125, 1.2], arch: 0, band: 0.09, frame: 0.135, trim: c('#8B8A86'), glass: c('#5F6B70'), brick: 0, walls: ['#E3DCCE'] }, // Ronald Reagan UCLA Medical Center: stone panels, dark joints, no windows (a window of negative width leaves only its frame, the upright joint)
  reaganWindow: { bay: 2.4, storey: 4.8, win: [1, 0.42], arch: 0, band: 0.09, frame: 0.09, trim: c('#8B8A86'), glass: c('#33505C'), brick: 0, walls: ['#E3DCCE'] }, // its square windows
  reaganGrid: { bay: 1.15, storey: 1.3, win: [0.9, 0.9], arch: 0, band: 0, frame: 0, trim: c('#85898A'), glass: c('#23292D'), brick: 0, walls: ['#3B4143'] }, // its big dark window grids
  reaganGlass: { bay: 1.6, storey: 2.4, win: [0.95, 0.93], arch: 0, band: 0, frame: 0, trim: c('#A9B6B5'), glass: c('#4E7580'), brick: 0, walls: ['#5F8A92'] }, // its glass walls between the towers
  reaganPlant: { bay: 3, storey: 1.2, win: [0, 0], arch: 0, band: 0.05, frame: 0, trim: c('#8F9392'), glass: c('#8F9392'), brick: 0, walls: ['#A9ADAC'] }, // the metal walls round its roof plant
  cnsiMetal: { bay: 3.4, storey: 1.25, win: [-0.06, 1.2], arch: 0, band: 0.03, frame: 0.115, trim: c('#A7A8A5'), glass: c('#5E7378'), brick: 0, walls: ['#D3D2CC'] }, // California NanoSystems Institute: white metal panels with fine joints, no windows
  cnsiGlass: { bay: 1.5, storey: 2.6, win: [0.95, 0.97], arch: 0, band: 0, frame: 0, trim: c('#8E9594'), glass: c('#3F5A62'), brick: 0, walls: ['#5E7378'] }, // its window ribbons
  cnsiBrick: { bay: 2.6, storey: 6, win: [-0.08, 1.2], arch: 0, band: 0.14, frame: 0.16, trim: c('#8A6A5E'), glass: c('#5E7378'), brick: 1, walls: ['#B08372'] }, // its brick piers with their joints
  cnsiClay: { bay: 3, storey: 1.3, win: [-0.07, 1.2], arch: 0, band: 0.05, frame: 0.125, trim: c('#D9B49C'), glass: c('#5E7378'), brick: 0, walls: ['#BC6B48'] }, // its terracotta entrance wall
  cnsiGarage: { bay: 6, storey: 4, win: [0.92, 1], arch: 0, band: 0, frame: 0, trim: c('#8E8B84'), glass: c('#1F1F1E'), brick: 0, walls: ['#C2BDB0'] }, // the parking floors under it
  factorBands: { bay: 1.5, storey: 4.4, win: [0.95, 0.42], arch: 0, band: 0, frame: 0, trim: c('#2A303B'), glass: c('#66737C'), brick: 0, walls: ['#3A4252'] }, // Factor Building: pale window rows between dark blue glass bands
  factorGlass: { bay: 1.3, storey: 1.47, win: [0.94, 0.94], arch: 0, band: 0, frame: 0, trim: c('#27303B'), glass: c('#2F5478'), brick: 0, walls: ['#27303B'] }, // its narrow blue glass walls
  factorShaft: { bay: 1.6, storey: 2.2, win: [-0.05, 1.2], arch: 0, band: 0.05, frame: 0.07, trim: c('#33312F'), glass: c('#4E4C4D'), brick: 0, walls: ['#4E4C4D'] }, // its bronze shafts: panels only
  cogenLouvre: { bay: 8, storey: 0.62, win: [1, 0.36], arch: 0, band: 0, frame: 0, trim: c('#5A5044'), glass: c('#5A5044'), brick: 0, walls: ['#B5A48A'] }, // UCLA cogeneration plant: tan louvres
  cogenDark: { bay: 2.4, storey: 1.1, win: [-0.05, 1.2], arch: 0, band: 0.05, frame: 0.08, trim: c('#36393C'), glass: c('#4C5054'), brick: 0, walls: ['#4C5054'] }, // its dark metal hall: panels only
  cogenRibs: { bay: 1.25, storey: 2.4, win: [-0.12, 1.2], arch: 0, band: 0.12, frame: 0.16, trim: c('#93866E'), glass: c('#CDBFA2'), brick: 0, walls: ['#CDBFA2'] }, // its boilers and cooling towers: ribbed plate
  sacStripe: { bay: 9, storey: 0.95, win: [-1, -1], arch: 0, band: 0.36, frame: 0, trim: c('#DCCBAE'), glass: c('#34424E'), brick: 1, walls: ['#B58673'] }, // Student Activities Center: brick striped with cream stone, no windows
  sacBay: { bay: 3.1, storey: 4.1, win: [0.44, 0.56], arch: 0, band: 0, frame: 0.06, trim: c('#CDBFA4'), glass: c('#38444E'), brick: 0, walls: ['#DBCDB3'] }, // its cream wing walls
  sacAnnex: { bay: 4.4, storey: 3.5, win: [0.52, 0.72], arch: 0, band: 0, frame: 0.05, trim: c('#CDBFA4'), glass: c('#38444E'), brick: 0, walls: ['#DBCDB3'] }, // the low wing by its pool
};
export const STYLE_NAMES = Object.keys(STYLES);

const RULES = [
  [/^Parking|Parking structure/i, 'parking'],
  [/Bunche|Math Sciences|Knudsen|Slichter|Life Sciences|Young Research Library|Melnitz|Macgowan|Campbell|Franz|Semel|Brain Research/i, 'waffle'],
  [/Royce|Haines|Kaplan|Kinsey|Powell|Moore|Perloff|Dodd|Kaufman|Physics|Men's|Student Activities|Rolfe|Murphy|Hershey|Guest House|Fowler|Faculty Center|University Residence/i, 'romanesque'],
  [/Medical|Medicine|Reagan|Stein|Health|Cancer|Morton|Factor|Reed|Neuro|Geffen|Orthop|Gonda|MacDonald|Dentistry|Clinical|Hospital|Mapping|Rosenfeld Hall/i, 'medical'],
  [/Nanosystems|Terasaki|Pauley|Ostin|Engineering (V|VI)$|Luskin|Broad Art|Molecular|La Kretz|Football/i, 'glassy'],
  [/Residential|Hedrick|Rieber|Sproul|Dykstra|De Neve|Saxon|Hitch|Delta|Canyon Point|Courtside|Olympic|Centennial|Covel|Evergreen|Bradley/i, 'hall'],
  [/Cogen|Services|Safety|Stadium|Aquatics|Recreation|Library Facility|Plant|Police|Tennis|Intramural|Building by|Kiosk|Units|Locker/i, 'plain'],
];
export function styleFor(def) {
  const own = LOOKS[def.id]?.style; if (own) { if (!STYLES[own]) throw new Error(`no style ${own}`); return own; }
  for (const [re, name] of RULES) if (re.test(def.name)) return name;
  return 'collegiate';
}
export const hash = (t) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return ((h >>> 0) % 1000) / 1000; };
