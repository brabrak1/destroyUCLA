# "Palms" that are really light poles

The lidar reads thin floodlight masts as thin tall trees. `pipeline/process.py` (MASTS, NOT_TREES) turns the ones below into masts, drawn in `src/render/trees.js`.
Told apart on the 2024 aerial photo: a thin straight shadow or a lamp head, and no crown.

- East edge of the turf field, five in a line, 28 m, facing west: x -366, z -51, -14, 31, 49, 86.
- West edge of the same field, six in a line, 27 m, facing east: x -508, z -51, -15, 31, 45, 86, 122.
- Drake Stadium, east side: (-511, 118), 37 m. Its two at the grandstand's corners, (-616, -41) and (-616, 124), are part of `src/build/landmarks/drake.js`, so their trees are removed.
- Wallis Annenberg Stadium: (-354, -67) and (-351, 7) facing east, (-263, -68) and (-259, 44) facing west, 29 to 34 m.
- Football practice field: (-479, 287), 27 m.

Also removed: the tree at Royce Hall's east tower (14.75, -14.25). It was the tower's own edge.

Not clear on the photo, left as trees: (-498, -92), (-384, 307), (-356, 193), (-328, 222).
