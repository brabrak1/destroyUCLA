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

## Build notes

Model: `src/build/landmarks/janss.js`. Shots in `research/shots/place-janss-steps/`.

| Shot | Camera | Points at | fov | Fire line |
|---|---|---|---|---|
| 1 | -204, -11.8, 18.9 | -164, -9.6, 18.5 | 16 | |
| 2 | -109.4, -6.4, 18.4 | -69.5, -7.6, 16.6 | 35 | |
| 3 (moved: the top pedestal blocked the first one) | -65.6, 2.4, 16.3 | -104.5, -3, 20.5 | 45 | |
| cut-wall (lower flight) | -126, -8, 14.5 | -118, -11.5, 18 | 60 | -125, -6, 17.5 to -118, -11.2, 17.5 (130 blocks) |
| cut-roof (wall and pier) | -87, -0.5, 26 | -81, -3.5, 20.5 | 55 | -85, -1, 25 to -81, -2.6, 21 (62 blocks) |

`campus.cost`: 14,982 triangles, 1,183 cells, drawMs 1.5 (1.6 beside a hole).
The hole test fails (2 holes, 19% of sight lines): it fires level shots 3 to 9 m above the ground, which here meet only lamp posts, and then looks past them at open sky.
Differences from the references: clear width 6.0 m, not 5.6, so walls own a row of cells; upper two flights 0.15 m further east; foot piers 0.96 m square, not about 1.5; north half of the donors' wall mirrored, no names; the balustrade's straight runs north and south left out; lamps on the north side placed from the photo cameras.
In holes: pale strips of `ground.png` path between the earth terraces, and small wall stubs in the lawn.

## Review 1

The five required shots were retaken at the Build notes cameras; extra views are `review-1-*`. Verdict: **not approved, gate 2 fails.**

| Gate | Result | Evidence |
|---|---|---|
| 1 Visual fidelity | pass | `1`, `2`, `3` against refs 1 to 3, and `review-1-sunset` against ref 4: three straight brick flights in line, sloping long landing, small landing with benches and bins, smooth buff walls, capped piers, lamps, taller top pedestals, curved balustrade, donors' wall with plaque pier all match in place and proportion. |
| 2 Destruction integrity | **fail** | Nine blasts: lower flight, wall and pier on the middle flight, long landing, upper flight, foot pier, north wall, top corner, balustrade, donors' wall. All healed to 0 missing. No voids; brick lip over earth reads well, and the long landing's hole is clean. Faults below. |
| 3 Performance | pass | 14,982 triangles. Same view: 2.8 ms and 56 calls intact, 2.6 ms and 57 calls with a hole. |
| 4 Name, label, placement | pass | "Janss Steps" label correct. Foot, both walls, top and donors' wall meet the ground with no gap or buried tread (`review-1-foot-n`, `-foot-s`, `-pad-s`, `-top-n`). |

`npm run check`: all passed. `check-building`: building ok (10 holes, 0.0% of sight lines pass through).

Walking, with the game's mover: up and down at z 16, 17.8 and 19.5, and a diagonal run at 9 m/s, no sticking. At z 15.3 and 20.3 (0.5 m from the walls) the body stops at the bins on the small landing, as it should.

### Blocking fixes (gate 2)

1. **Pale paving strips across every hole in a flight** (`cut-wall`, `review-1-hole-lower-close`, `-hole-upper`, `-hole-wall-n`). Between the earth terraces the sloping ground is drawn as near-white paving, so a crater looks like a second, concrete stair. White slivers also show between the earth blocks. Everything under the bricks should be earth `#6B5138`. Cause: `ground.png` paints the old path there. **Shared**: best fixed by letting a landmark paint its cut ground as earth (`src/render/ground.js`); otherwise cover the slopes in `janss.js`.
2. **Loose pieces of side wall left in the lawn**: wedges beside the lower flight about x -120 to -118 (`cut-wall`, `review-1-hole-lower-close`), and a larger chunk beside the middle flight at about x -83, z 21 (`cut-roof`, `review-1-hole-wall-in`). They stand alone, joined to nothing. The wall should be gone down to the lawn, or stay as a full block joined to its neighbour.
3. **Shards at a broken balustrade** (`review-1-hole-balustrade-close`, about x -59 to -57, z 28 to 29; the same at the north side, `-hole-top`): paper-thin plates stick out into the air and one baluster stands alone. The break should end at a post or in a solid block.

### Non-blocking

- Small upright slivers of coping lie on the wall ends beside holes (`review-1-hole-upper`, left wall; `cut-roof`, bottom left).
- After a hit on the donors' wall a short piece stays by itself (`review-1-hole-donor`).
- Pale paving shows in the lawn beside the small landing, at the foot's south pier and under the balustrade (`review-1-pad-s`, `-foot-s`, `-balustrade-out`); the photos show grass. Shared: `ground.png`.
- Brick joints are wide and pale, so the steps look striped close up; the photos are darker and more even.

### Not verified

Lamp positions on the north side, donors' names, everything under the surface, flicker in motion (stills only).

## Revision 1

Shots 1, 2, 3, `cut-wall`, `cut-roof` retaken at the Build notes cameras; extra views are `rev-1-*`.

- Loose wall wedges: gone (`cut-wall`, `cut-roof`). Walls and piers now start at the top of the highest cells that never break, and their ends are closed.
- Balustrade shards: the break now closes in a solid block or post, south and north (`rev-1-balustrade-south`, `-south1`, `-north`, `-north1`, `-top`). Rail and posts are slightly lower and slimmer; four to six balusters a bay, spacing uneven where a cell edge falls.
- Stumps of piers and walls are closed on top (`rev-1-balustrade-mid`). `earth` ring added for the dug-out area.
- Still there: a thin upright sliver beside the top pedestal's stump when the balustrade's first bay is hit (`rev-1-balustrade-mid`), and small pale coping slivers by broken steps (`cut-roof`). Pale paving in the lawn is shared `ground.png`.

`check-building`: building ok (10 holes, 0.0%). 17,472 triangles, 1,013 cells, drawMs 2.5. All blasts healed to 0 missing.
The long landing's own blast was not repeated.

## Review 2

Views are `review-2-*`; the five required shots were retaken at the Build notes cameras. Verdict: **not approved, gate 2 fails** on the balustrade only.

| Gate | Verdict | Evidence |
|---|---|---|
| 1 Visual fidelity | pass | `1`, `2`, `3`, `review-2-sunset` still match the references. Slimmer posts and rail look even from inside and out (`-balustrade-in`, `-balustrade-out`). No earth shows round the intact site (`-foot-n`, `-foot-s`, `-wall-n`, `-wall-s`, `-top-edge`, `-foot-line`). |
| 2 Destruction integrity | **fail** | The two flight faults of review 1 are fixed. The balustrade can no longer be shot, see below. All blasts healed to 0 missing. |
| 3 Performance | pass | `campus.cost`: 1.6 ms, 56 calls intact; 1.4 ms, 57 calls, 56 exposed blocks with the `cut-wall` hole open. |
| 4 Name, label, placement | pass | Label right (`-label`). Walked up and down at z 16, 17.8, 19.5 and on a 9 m/s diagonal, largest step 0.46 m; z 15.3 and 20.3 stop at the landing bins, as expected. |

**Blocking fix**

1. **Shots pass through the balusters.** Review 1's line [-55,3,22] to [-62,1.5,27.5] hit the balustrade then; now it flies through and lands on the lawn far below, leaving it whole. So do [-57.5,2.45,20] to [-61.5,1.4,28.3], [-59,2.45,22] to [-60.4,1.45,28.7] and the north side's [-55,1.6,14] to [-60,.7,6.9]. Aiming from eye height at 180 points between base and rail on the south side, 9 registered. Only the rail (y 1.8 and up), the base and some posts can be hit. The game's own aim uses the same ray test. Likely cause: the upper cells' boxes are now only as tall as the rail (1.8 to 1.96), so the balusters have no solid cell. The upper cells need to cover y 1.0 to 1.96 again, without bringing back the loose plates.
2. **Hairline upright beside the break** (do it with fix 1). Fire [-60,2.8,17] to [-65.6,1.6,14]: a thread stands from floor to rail at the broken end, with loose chips at the rail (`-hole-pedestal`, `-hole-pedestal-out`).

**Checked and good:** lower flight (`cut-wall`, `-hole-lower-close`), middle flight wall (`cut-roof`, `-hole-wall-in`), long landing [-100,0,17.8] to [-103,-7.5,17] (`-hole-landing`, `-landing-w`), upper flight, foot pier, north wall, new: middle of flight [-92,-1,17] to [-87,-4.9,16] (`-hole-middle`). Earth in the holes, solid brick ends, no paving strips, no loose wedges. Rail hits [-57,2.6,22] to [-62,1.9,27.4] and [-57,2.6,14] to [-60,1.88,7.3] end in solid posts and base (`-hole-balustrade`, `-close`, `-out`, `-n`).

**Not blocking:** small pale coping slivers at broken steps and the walls' cut tops (`cut-roof`, `-hole-landing-w`); two tiny marks on a broken base (`-hole-balustrade-close`); pale paving in the lawn, shared `ground.png`.

Checks: `npm run check` "all passed"; `check-building` "building ok", 17,472 triangles, 1013 blocks, 10 holes, 0.0%. These do not notice that the balusters cannot be hit.
Not verified: the donors' wall blast [-134,-10.5,29] to [-126,-12.3,27] took 16 blocks and left clean stumps, but its hole was seen from one side only.

## Revision 2

- Shots through the balusters: cause confirmed, the upper cells were only as tall as the rail. They now reach from the base to the rail. Aims from eye height at 180 points between base and rail: 37 hit before and 180 after, on the south and on the north side (own set of points; review 2 counted 9 with its set). All four lines in review 2 now hit. In the running game [-55, 1.6, 14] to [-60, 0.7, 6.9] meets the paving first.
- Hairline and chips after [-60, 2.8, 17] to [-65.6, 1.6, 14]: gone (`rev-2-pedestal`, `-pedestal1`). They were slices of a post that stood across a cell edge. Every post now stands in the middle of a cell.
- This moved the balustrade by up to about 0.5 m and made it six bays of 2.0 to 3.2 m instead of seven equal ones. The balusters stand on a kerb 0.18 high (`rev-2-balustrade-whole`, `-close`). The grid has not moved.
- Holes: `rev-2-balusters-south`, `-south1`, `-north`, `-north1`; north fire line [-55, 3, 13.6] to [-62, 1.5, 8.1].

`check-building`: building ok (10 holes, 0.0%). 17,160 triangles, 1,005 cells, drawMs 4.3 on a busy computer. All blasts healed to 0 missing.

## Review 3

Approved by the lead, who looked only at the review 2 faults: all fixed (`review-3-*`), checks pass.
