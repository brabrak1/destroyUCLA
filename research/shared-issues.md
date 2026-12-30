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
