# Shared issues found while upgrading buildings

- Open: set-back windows leave narrow slits a rocket can pass through before it hits an inside wall (5 to 16% of rays at Royce and Kerckhoff, under 5% at Powell with its inner wall layer).
- Open: a wall face exactly on a cell edge loses its window recess; offset that building's grid by about 5 cm.
- Fixed: opened rooms were drawn only 14 cells deep; now 32.
- Fixed: labels could linger in screenshots taken without them.
- Fixed: a mapped stair in front of a landmark was burned into the ground as a ramp and drawn as a pale 3 m flight. A landmark can now carry `.stairs` (ids it replaces) and `.grade` (ground shape); see `src/build/campus.js` and Powell.
- Open: tree crowns right beside a building reach through its walls into opened rooms (Powell east wing).
- Open: some surfaces deep inside holes show as flat pale grey; cause not confirmed.
- Open: thin pale lines on intact roof near a blast (Powell rotunda); cause not confirmed.
- Lesson: the northernmost, westernmost and lowest points of a mesh set its block grid. Moving them shifts every block, so recheck blasts afterwards.
- Fixed: trim or a tread just above a cell line stayed hanging when the block it stood in was destroyed (`materials.js`).
- Fixed: a mesh edge exactly on a cell line made phantom blocks beside it (`voxels.js`).
- Lesson for Builders: keep each pier, jamb and recess inside one row of cells. A projecting porch needs an inner face where it crosses a cell line, or it leaves open, paper-thin stubs.
- Fixed for Powell, watch elsewhere: steps can look right but be too steep to walk, because each 1 m row of cells is climbed at the height of its tallest tread (limit 0.6 m). Add a walk to `scripts/check.mjs` for each new flight.
- Open: Kerckhoff fails the hole test (8.9% of sight lines pass through, worst 43%). Not new; its rebuild must fix it.

## From Kerckhoff's review 1

- A wall face standing a few millimetres inside a cell line may let the exposed blocks beside a hole show in front of intact wall (likely cause, being confirmed). Keep wall faces well clear of cell lines.
- Two surfaces at the same height flicker (arch reveal bottoms against the floor). Keep one, or part them by 2 cm.
- Round shafts and turrets leave paper-thin tubes unless they fit one cell.
- Shared, still open: the Ackerman bridge (osm/way/422876519) is a solid box down to the ground and blocks the lane; the ground south of Kerckhoff's south tower is a steep mound; hairline gaps show between blocks at some inner corners.

## From Royce's review 1

- An attached column drawn as a whole cylinder has a hidden back inside its pier, which shrinks the solid block there to almost nothing. Draw only the part in front of the wall.
- Treads that run a few centimetres into the cells of a side block leave it hollow after a hit. End them at the cell line.

## Blank plates over intact walls (found on Kerckhoff, fixed in shared code)

Cause: a wall on a cell line, with trim in front of it falling in the next cell, which was drawn as a thin blank slab. `plate` in `src/render/rubble.js` now skips cells under 0.35 m deep while the wall behind them stands. Powell had the same fault; a few plates remain at its hole edges, where the wall behind is gone or the trim is deeper.

## Trim in front of a wall (Bunche)

Trim standing in the same row of cells as its wall cuts those wall blocks short, and rockets slip through beside it (15 to 26% of the tower's walls). `check-building.mjs` shoots low and can miss it. Put the cell line about 7 cm inside the wall face, so window boxes and uprights get the row in front.

Pauley found the same with square-edged slabs and fins: splay their edges wider than they are deep, and fire at every kind of wall, not only where `check-building.mjs` aims.

## Lettering

`b.sign` records its text but nothing draws it, so names made with it do not show. Draw letters as small strokes, as murphy.js and bunche.js do.

## Left for later (ordinary buildings)

- Open shelters: done. Eight of them are drawn as a roof on posts by src/build/canopies.js. Post positions are guessed, and so are the roof heights of the ones where the lidar fell through the roof or hit trees.
- Football practice field east of Wasserman: the 2023 lidar has it level at -18.6, but the ground drawn falls from -18.6 at z 290 to about -24.5 at z 390. Level it, then raise the bottoms of Wasserman's ground floor (see way-590016847.md).
