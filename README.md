# Destroy UCLA

A browser sandbox on the real UCLA campus: USC breaks buildings, UCLA puts them back. Play alone, or online with everybody else.

    npm install
    npm run dev      # play
    npm run server   # the game server, for online play next to npm run dev
    npm run check    # headless checks of the data and simulation
    npm run check:net  # online play, with a real server and several players
    npm run check:bots # the bots of the online game
    npm run check:shop # the repair rhythm and the shop
    npm run check:camps # camps, buses, reinforcements, and fires put out flame by flame
    npm run test:shop  # the online game on http://localhost:8790 with a shop where everything is free
    npm run bench:net  # how heavy a full game is
    npm run test:load  # a real battle of 15 against 15, watched over good and bad connections
    npm run build    # static site in dist/

## Where things are

- `pipeline/` turns OpenStreetMap, USGS 3DEP and NAIP data into `public/data/`. After changing `process.py`, run `npm run data`. Raw downloads go to `source-data/` (not in git); refetch them with the `fetch_*.py` scripts.
- `src/sim/` is the simulation, with no drawing code. Only `destruction.js` changes cells; everything else listens to its events. The structure schema is at the top of `structures.js`.
- `src/build/` makes the meshes: `buildings.js` for surveyed buildings, `styles.js` for facade styles, `landmarks/` for hand-made ones.
- `src/render/` draws it, `src/ui/` is the HUD and the full-page screens (their pictures and films are in `public/art/`). Every key goes through `press()` in `src/main.js`; the buttons for phones (`src/ui/touch.js`) stand for the same keys, `src/config.js` holds the tuning numbers.

## Repairing and the shop

Click a damaged building as a Bruin and play a rhythm on A, S and D (`src/sim/rhythm.js`, `RHYTHM` in `src/config.js`). How well it goes sets how fast they rebuild. Online the page says how well, within limits the server sets.

The first time anybody plays in a browser, a pamphlet explains the controls and the campus, in an edition for each side (`src/ui/pamphlet.js`, pictures in `public/guide`, made by `research/ui-mockups/pamphlet/ink.py`). After that it is in the pause menu.

Players are paid a point for every block they destroy as Trojans or rebuild as Bruins, and spend them in the shop (B). Playing offline, everything in it is free. `SHOP` in `src/config.js` is the list; `src/sim/shop.js` sells, and says how to add an item. Items marked `soon` are shown but cannot be bought. Points last as long as the visit: loading the page again starts from nothing. Fireballs, the bulldozer, the Colossus and the repair crew are powers: one is in use at a time, for some seconds. Buying one again adds its time; another one waits with its clock stopped. Reinforcements are a busload of raiders that stay near the Trojan who bought them. `src/sim/powers.js` lets the big ones break what they walk into, `src/render/forms.js` and `src/render/mates.js` draw them. Nothing a bought thing destroys is paid for.

## Bots

Bruin teams wait in camps (`src/sim/camps.js`, `CAMPS`) and walk from there to a building that is damaged or on fire. A Trojan can wreck a camp; nobody sets out from it until it stands again. Trojan raiders come by bus (`src/sim/buses.js`, `BUSES`) to the edge of campus and work their way in, with more buses until `RAIDERS.count` are there. All of them come when a player is a Bruin. Without one, and with at most `RAIDERS.few` Trojan players, a few come to help those. Whoever a player kicks goes to another building; a Bruin takes their team along.

Every flame of a fire (`src/sim/fire.js`, `FIRE`) spreads and is put out by itself, and a big fire can reach the building next door. Bots have to stand near a flame to put it out, and go through the building to reach one inside (`src/sim/inside.js`). Players can fight a whole fire from one spot.

## Phones

The game is always wide. On a phone that is held upright `src/ui/sideways.js` turns the whole page a quarter, as iPhones cannot be told to; Android goes to full screen and turns for good. So sizes in `style.css` are `cqw` and `cqh`, those of the game's own screen, and whatever reads the pointer goes through `at()`.

## Maps

`src/ui/campus-map.js` draws the campus flat for the deploy map (`screens.js`), which can be dragged and zoomed, and for the minimap (`minimap.js`), which computers show in the corner. Both show the buses, the camps and the buildings that are being fought over.

## Online play

The game is online unless the address has `?offline`: everybody shares one campus, up to `MAX_PLAYERS` at a time. Without a server the title screen says so, and Play offline still works. The server (`server/`) runs the same simulation as the page (`src/sim/`) and alone decides about every block. Pages (`src/net/`) show their own shots at once and apply the exact changes the server sends. For each building that changes, the server also sends a fingerprint; a page whose copy differs asks for that building again. A lost connection is taken up again as the same player. The server also runs the bots and their scaffolding; pages only show them. They wait while nobody is on campus.

Hosted on Fly.io as `destroy-ucla` (`fly.toml`, `Dockerfile`): `fly deploy --ha=false`. Keep it at one machine, as the game lives in its memory. Two minutes after the last player leaves the campus is whole again, and the machine sleeps while nobody is connected.

`/health` says how many are playing and, as `everJoined`, how many different browsers have ever picked a side online. That count is kept on the Fly volume in `/data/players.txt`, one hashed random id and a date per line.

## Data

- Buildings, names, paths: © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright)
- Terrain and 2023 lidar heights: USGS 3DEP (public domain)
- Aerial imagery: USDA NAIP 2024 (public domain)

Facade styles and landmark window layouts are by eye, not surveyed. Buildings with no name in OpenStreetMap are called "Building by ..." after their nearest named neighbour. An unofficial fan project, not affiliated with UCLA or USC.

## Fight songs

The short fight songs on the side-select films are excerpts from recordings owned by others, credited on the game's credits page. To take them out, delete `src/audio/songs/` (or one file in it) and build again: the films play with their sound effects alone, and the credits entry goes too. Nothing else needs to change. The files stay in git history until that is rewritten.

The title music, `public/sounds/title.m4a`, uses no recording of either song: it is a new march on their two melodies, played with the CC0 samples of VSCO 2 Community Edition. It is one 48-second loop with two spare seconds at each end (`TITLE` in `src/audio/sound.js`). Delete the file and the title screen is silent.
