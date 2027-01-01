// The little pictures on the buttons, one for every tool and everything in the shop.
const svg = (d) => `<svg class="full" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, path = (d, more = '') => `<path d="${d}"${more}/>`;
const missile = path('M12 1.500c2 2 2.600 4.200 2.600 6.500v5l3.400 3.500v3l-3.700-1.700h-4.600L6 19.500v-3L9.400 13V8c0-2.300.6-4.500 2.600-6.500Z') + path('M10.300 19h3.400L12 23Z'), flame = path('M13 1.500c.6 4-5.800 6.300-5.800 12 0 1-.9.800-1.400-.9C4.600 14 4.500 15.300 4.500 16c0 4 3.400 6.500 7.500 6.500s7.500-2.600 7.500-7c0-4.300-2.700-5.600-3-9-1.300.7-1.700 2-1.700 3.300C13.300 7.800 14.300 4 13 1.500Z'), sword = path('M20.500 2L22 3.500 11.200 15.800 8.200 12.800Z') + path('M5.300 12.300l1.500-1.500 6.400 6.400-1.500 1.500-2.300-2.300L5.200 20.600a1.300 1.300 0 0 1-1.800-1.800l4.200-4.200Z');
export const ICONS = {
  pickaxe: svg(path('M3 9.5C7 3 15 1.500 21.500 5.500L20 8C15.500 5.800 9 6.500 5 11Z') + path('M12.200 6.200l2.600 1-5.300 14.300-2.700-1Z')),
  rpg: svg(path('M1.500 17.500L14 8.200l2 2.700L3.500 20.200Z') + path('M14.800 6.800L19 4.200l3.800-.7-1.900 3.400-3.500 3.500Z') + path('M8 15.500l2.500-1.800 1.700 5.300H9.600Z')),
  missile: svg(missile), megamissile: svg(missile + path('M3.800 3.500v3M2.300 5h3M20.200 3.500v3M18.700 5h3', ' stroke="currentColor" stroke-width="1.600" stroke-linecap="round"')),
  wrench: svg(path('M21.500 6.200l-3.700 2.100-2.100-2.100L17.800 2.500A5.600 5.600 0 0 0 10.600 9.600L2.300 17.900a2.700 2.700 0 0 0 3.800 3.800l8.300-8.300a5.600 5.600 0 0 0 7.100-7.200Z')),
  fireball: svg(flame), sword: svg(sword), colossus: svg(sword),
  reinforcements: svg(path('M4 4h16a2 2 0 0 1 2 2v11h-2a2.500 2.500 0 0 1-5 0H9a2.500 2.500 0 0 1-5 0H2V6a2 2 0 0 1 2-2Zm.5 3v4h4V7Zm5.500 0v4h4V7Zm5.500 0v4h4V7Z', ' fill-rule="evenodd"')),
  bulldozer: svg(path('M7 5h7v6h4v5H5v-5h2Zm2 2v4h3V7Z', ' fill-rule="evenodd"') + path('M19.500 9l2.500 9h-3Z') + path('M5.500 17.500h11a2 2 0 0 1 0 4h-11a2 2 0 0 1 0-4Z')),
  shield: svg(path('M12 1.800l8.500 3v6.700c0 5-3.600 8.700-8.500 10.700-4.900-2-8.500-5.700-8.500-10.700V4.800Z')),
  crew: svg(path('M6.500 12.500a5.500 5.500 0 0 1 11 0h1.500v2H5v-2Z') + path('M7.500 15.500h9a4.500 4.500 0 0 1-9 0Z') + path('M10.800 5.500h2.400v5h-2.400Z')),
};
export const clock = (seconds) => { const t = Math.ceil(seconds); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
