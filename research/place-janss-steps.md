# Janss Steps (place/janss-steps)

World metres (x east, z south, y up). The stair runs east-west and climbs east.
Tags: [L] 2023 lidar, [P] photo, [D] written source, [G] guess. The [L] corner points also fit the two cameras solved below within 5 px, so plan, heights and width agree with the photos.

## References (Wikimedia Commons, saved in `research/refs/place-janss-steps/`)

| | 1 Front, from Wilson Plaza | 2 Middle and upper flights | 3 From the top, looking down |
|---|---|---|---|
| Page (commons.wikimedia.org/wiki/) | File:Janss_Steps,_UCLA.jpg | File:Janss_Steps.jpg | File:View_looking_down_Janss_Steps_towards_soccer_field,_UCLA.jpg |
| Author, licence | b r e n t, CC BY 2.0 | Kris Huynh, CC BY 2.0 | Neeta Lind, CC BY 2.0 |
| File | `janss-steps-ucla.jpg` | `janss-steps.jpg` | `view-looking-down-janss-steps-...jpg` |
| Stands, points | on the walk west of the stair, east | on the long landing, east | top of the upper flight, west |
| Game `at` | [-204, -11.8, 18.9] (solved) | [-109.4, -6.4, 18.4] (solved) | [-65.6, 2.1, 15.2] (rough solve) |
| Game `to` | [-164, -9.6, 18.5] | [-69.5, -7.6, 16.6] | [-104.5, -3, 23] |
| fov | 13 (use 16) | 35 | 41 |

4, south-west corner: File:Janss_Steps_at_Sunset.jpg, asianjournalusa, CC BY-SA 2.0, `janss-steps-at-sunset.jpg`; about [-141, -12, 32.7] to [-105, -4.7, 16], fov 40 (rough solve). Best view of the foot, piers and donor wall.
5, aerial from the west: File:Ucladowntownla.jpg, uploader Leahcim506, marked public domain, no author stated, `ucladowntownla.jpg`. Shows all three flights and both landings.
Also saved: `janss-steps-royce-hall-in-background-ucla.jpg` (b r e n t, CC BY 2.0), `walking-down-the-steps.jpg` (Josh Lee, CC BY-SA 3.0; the small landing), `ucla-wilson-plaza.jpg` (Ray Tsang, CC BY-SA 2.0). Page = "File:" plus the title on Commons, category Janss Steps.

## Plan and heights

**87 steps: 33, then 27, then 27** [D]: a UCLA writer who ran them, https://newsroom.ucla.edu/stories/i-survived-the-12-staircases-of-249720. Two other pages also say 87. My count of brick courses in ref 1 gives 33 to 37 for the lower flight and 25 or 26 clear ones in the middle flight, which fits. The rise divides evenly too.

| Part | x | y | Steps, riser, tread |
|---|---|---|---|
| Foot, Wilson Plaza | west of -126.2 | -12.82 | |
| Lower flight | -126.2 to -112.2 | -12.82 to -8.17 | 33, 0.141, 0.43 |
| Long landing, **sloping** 4.2 degrees | -112.2 to -92.8 | -8.17 to -6.74 | none |
| Middle flight | -92.8 to -81.7 | -6.74 to -3.00 | 27, 0.139, 0.42 |
| Small landing, level | -81.7 to -76.8 | -3.00 | none |
| Upper flight | -76.8 to -65.9 | -3.00 to 0.85 | 27, 0.143, 0.41 |
| Terrace | east of -65.9 | 0.84, falling to 0.77 at x -55 | |

All [L], ends good to about 0.3 m. Flight slope 18 to 19 degrees. The three flights are straight and in line.
- **Clear width 5.6 m**: z 15.0 to 20.6, centre **17.8** [L, confirmed by both solved cameras]. Same width on every flight and landing.
- Cheek walls: 0.6 wide (z 14.4 to 15.0 and 20.6 to 21.2) [L, P], 7 m overall. They follow the slope as **smooth ramps**, not stepped. Top only about 0.3 above the step edges [L, G to 0.1].
- Lawn meets the outside of the walls nearly flush, except the south side of the middle and small landings, where it is 0.3 to 0.5 lower [L].

## Details [P]

- Piers: a plain square block with a thin flat cap at each end of each flight, both sides: 12 in all. About 1.0 to 1.3 wide, 0.5 to 0.8 above the steps beside it. The four at the foot and the long landing's west end are widest (about 1.5). At the top, taller pedestals (top about y 2.1 [L]) end the terrace balustrade.
- Walls and piers are smooth buff cast stone from top to bottom. No brick on them. The coping is a slab with a slight overhang, joints about every 1.2 m.
- Steps: all brick, tread and riser. Bricks stand on edge, so each step shows one row of narrow upright brick ends. **No pale treads.**
- Landings: pale concrete panels in a brick grid, 5 panels across, each about 0.9 by 0.6, with brick bands about 0.25 wide and small square tiles where bands cross.
- Long landing: low walls each side, 0.3 to 0.45 high, following the slope. No benches.
- Small landing: a backless stone bench on two scroll feet along each wall (2 to 2.5 m long, 0.45 high) and black metal bins at the corners.
- Lamps stand in the lawn about 1.5 m outside the walls: dark fluted post, one acorn globe, stone foot, about 4.5 tall. South side at x -124, -112 and -79, z 22.7 [L]; pairs on the north side in the photos.
- Terrace edge [L]: a buff stone balustrade (turned balusters between square posts), top y 2.0 to 2.2, curves away from the top pedestals: a half circle about 12 m in radius centred near (-55, 17.5), then straight north and south along x -55.5. OSM way 1067733259 gives the outline.
- Foot, south and north: a low limestone donor wall with carved names, about 0.8 high, along x -126 [L, P]; OSM calls this the Court of Philanthropy.

Colours in daylight: brick `#AD7662`, coping and piers `#C8B09A` to `#D2BE9C`, landing panels `#C9BFAE`, landing brick `#A9796B`, lamps `#2B2A2C`.

## What is solid underneath

It is a stair on a natural slope, so there are no rooms. No construction drawing was found, so thicknesses are [G]:
- brick on edge 0.1, reinforced concrete slab and steps 0.3 to 0.4, then **solid earth** down to the ground line. In 1 m cells: top cell brick over concrete, everything below earth (`#6B5138`).
- cheek walls and piers: solid concrete with a cast stone face, going about 1 m into the ground. Make them one full cell thick (z 14.0 to 15.0 and 20.6 to 21.6) even though the visible wall is 0.6.
- A blast should leave a brown earth crater with a ragged brick and concrete lip, never a hollow.

## What the current model gets wrong

1. Step count: rise / 0.155 gives 26 + 23 + 23 = 72. It should be 33 + 27 + 27 = 87.
2. Far too wide: 8.6 m clear (z 12.8 to 21.4). It should be 5.6 m (z 15.0 to 20.6), with the axis at z 17.8, not 17.1.
3. Flights sit 1 to 1.8 m too far west, and rises are short (4.10, 3.50, 3.58; true 4.65, 3.74, 3.85), so the first landing starts 0.55 m low.
4. Treads are striped pale stone. They should be all brick.
5. Side walls are brick with a stepped top 0.55 to 0.69 above the slope. They should be buff stone, smooth, about 0.3 above.
6. Piers rise 1.6 m; about 0.5 to 0.8 is right. Benches, bins and the panel grid are missing.

## Needs a decision

`terrain.bin` has the old stair slopes burned in at the OSM positions, 8.5 m wide. At x -120 that ground is about 0.45 m **above** the true treads, so it would poke through a correct stair. The new `.grade` hook in `src/build/campus.js` could cut it, but it only runs for structures from campus.json, not for the ones in grounds.js. The lead should extend it, or the Builder must keep the old flight positions.
`scripts/check.mjs` walks along z 17 from x -52 to -132; that line stays inside the new width.

## Unverified

Coping height to better than 0.1 m, pier sizes, lamp positions on the north side, everything under the surface, any change after the 2004 to 2012 photos (lidar 2023 and NAIP 2024 show the same layout). Built 1928-29, architect George W. Kelham [D, alumni.ucla.edu/then-and-now-on-janss-steps].
