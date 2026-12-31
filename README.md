# Destroy UCLA

A browser sandbox on the real UCLA campus: USC breaks buildings, UCLA puts them back. Single-player, no server.

    npm install
    npm run dev      # play
    npm run check    # headless checks of the data and simulation
    npm run build    # static site in dist/

## Where things are

- `pipeline/` turns OpenStreetMap, USGS 3DEP and NAIP data into `public/data/`. After changing `process.py`, run `npm run data`. Raw downloads go to `source-data/` (not in git); refetch them with the `fetch_*.py` scripts.
- `src/sim/` is the simulation, with no drawing code. Only `destruction.js` changes cells; everything else listens to its events. The structure schema is at the top of `structures.js`.
- `src/build/` makes the meshes: `buildings.js` for surveyed buildings, `styles.js` for facade styles, `landmarks/` for hand-made ones.
- `src/render/` draws it, `src/ui/` is the HUD and the full-page screens (their pictures and films are in `public/art/`), `src/config.js` holds the tuning numbers.

## Data

- Buildings, names, paths: © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright)
- Terrain and 2023 lidar heights: USGS 3DEP (public domain)
- Aerial imagery: USDA NAIP 2024 (public domain)

Facade styles and landmark window layouts are by eye, not surveyed. Buildings with no name in OpenStreetMap are called "Building by ..." after their nearest named neighbour. An unofficial fan project, not affiliated with UCLA or USC.

## Fight songs

The short fight songs on the side-select films are excerpts from recordings owned by others, credited on the game's credits page. To take them out, delete `src/audio/songs/` (or one file in it) and build again: the films play with their sound effects alone, and the credits entry goes too. Nothing else needs to change. The files stay in git history until that is rewritten.

The title music, `public/sounds/title.m4a`, uses no recording of either song: it is a new march on their two melodies, played with the CC0 samples of VSCO 2 Community Edition. It is one 48-second loop with two spare seconds at each end (`TITLE` in `src/audio/sound.js`). Delete the file and the title screen is silent.
