# Boulder beyond campus: the Hill, Broadway, Boulder Creek, Pearl Street and Chautauqua

Researched December 27, 2026 on commit `d7bc74a`. This is a plan. No game file was changed.

**Recommendation:** add one 512 m strip to the west edge, then open it in four stages: the Hill, Broadway to the creek, Pearl Street, Chautauqua. One change to the bounds covers all four. The Hill comes first because it touches ground the game already has and makes a full loop with the UMC.

How sure each figure is:

- **Measured**: computed for this report from the named public data.
- **Estimate**: worked out from a measured figure. The working is shown.
- **Guess**: a starting target. Test it before relying on it.

## 1. What must change first

1. **The walker stops at the Hill's edge.** `WALK_LIMITS.left` is −505 in `src/motion.ts`. Broadway and University is at x −512, and 13th and Pennsylvania is just inside at −457. Pearl and Broadway (−778) and 9th and Baseline (−947) are well outside.
2. **There is no real ground there.** The land net starts at x −640, but its outer height grid (`districts/heights.json`, 24 m cells) starts at x −576. `scripts/ground/heights.ts` repeats the last value west of that.
3. **The mountain land already fills that space.** `scripts/ground/country.ts` joins campus at `SEAM = -576`. New ground without a new seam would overlap it.
4. **The skateboard will not roll down Boulder's hills.** `src/rides/skateboard.ts` slows by 0.52 m/s² and gains `5 * sin(pitch)`. Coasting needs a grade over about 10% (0.52 / 5). 9th Street from Baseline to College is 4.7 to 7.3%, so a rider would stop on the best downhill in the plan.

## 2. What the game has now

The frame is local metres from 40.00868, −105.27086: x east, z south, y 0 at 1,646.9 m.

| Thing | West | East | North | South | Source |
|---|---:|---:|---:|---:|---|
| Walking limits | −505 | 2720 | −1100 | 1740 | `src/motion.ts` |
| Ground paint | −576 | 2781 | −1170 | 1818 | `src/districts.ts` |
| Land net, 28 × 24 tiles of 128 m | −640 | 2944 | −1216 | 1856 | `src/ground/heights.json` |
| Laser scan ground, 1 m | −420 | 1000 | −330 | 950 | `scan/ground.json` |
| Mountain and plains seam | −576 | | | | `scripts/ground/country.ts` |

| Data | Holds | Use here |
|---|---|---|
| `districts/sites.json` | 3,097 building outlines, 747 KB | Has part of every stage area. None of the 234 outlines reaching west of x −400 has a name |
| `districts/surfaces.json` | 5,045 street and path lines, 385 parking areas, 32 water areas | Some lines run on to x −1568, but coverage is patchy. 15 of the 54 Broadway pieces in the study area are present. The Broadway bridge over the creek is missing |
| `main-campus/grounds/roads.geojson` | Named campus paths | Broadway Path starts at (−489, −187), a good join |
| `scan/` | 2020 ground, roofs and trees | Same method can go west |
| `src/rides/loop.json` | One closed campus bus loop | The code expects a closed line, so a route that leaves the map needs new handling |

### Buildings and trees in each stage

Boxes are x west, z north, x east, z south. They do not overlap.

| Area | Box | OSM building ways | Already in game | City outlines | City garages and sheds | City trees |
|---|---|---:|---:|---:|---:|---:|
| 1 Hill | −1000, −560, −300, 520 | 720 | 104 | 941 | 326 | 1,424 |
| 2 Broadway and creek | −1000, −900, −300, −560 | 66 | 33 | 134 | 12 | 952 |
| 3 Downtown | −1250, −1250, −300, −900 | 295 | 38 | 372 | 76 | 817 |
| 4 Chautauqua | −1350, 520, −300, 1400 | 689 | 136 | 858 | 280 | 2,260 |
| **Total** | | **1,770** | **311** | **2,305** | **694** | **5,453** |

Measured. City outline counts include any that cross a box edge. The boxes for stages 3 and 4 reach past the proposed west edge, so the real build is a little smaller.

**Heights:** 2,302 of the 2,305 City outlines carry a height. Only 90 OSM records in these boxes have floor counts. City heights are the better default.

## 3. New bounds

| Setting | Now | Proposed | Why |
|---|---:|---:|---|
| Land net west edge | −640 | −1152 | Four more columns of 128 m |
| Mountain seam | −576 | −1088 | Exactly one 512 m tile of the west mountain net, and keeps today's 64 m overlap |
| `WALK_LIMITS.left` | −505 | −1040 | Takes in 9th and Baseline, 11th and Pearl, and the Dining Hall |
| `WALK_LIMITS.top` | −1100 | −1150 | Reaches 15th and Pearl at z −1113 |
| South edge | 1740 | no change | Chautauqua Auditorium is at z 1218 |

- This adds 1.57 km² of land (512 × 3,072 m) to today's 11.0 km².
- 9th Street at the creek (x −1083) and 9th and Pearl (−1106) stay out of reach. End the creek walk at the library, near x −960.
- Hotel Boulderado's centre is at z −1202, against the −1216 land edge. Show its south side from the street and do not open it to walkers.
- Do not just widen `extent`. The finished paint picture is already 3357 × 5628 pixels. Give the west its own sheet.

## 4. Street alignment

Straight-line street grids will be wrong. The Hill follows the compass, Broadway cuts across it, and downtown is turned: Pearl Street shifts 121 m north over 450 m east, about 15 degrees.

Check a build against these mapped junctions (OSM nodes, scene metres):

| Junction | x | z | Ground, m above sea level |
|---|---:|---:|---:|
| 13th and Pennsylvania | −457 | −1 | |
| 13th and College | −457 | 152 | 1,662.8 |
| Broadway and College | −324 | 161 | 1,659.9 |
| Broadway and University (two carriageways) | −512, −524 | −203 | 1,649.0 |
| Broadway and Arapahoe | −668 | −601 | |
| Broadway and Canyon | −717, −720 | −793, −805 | 1,629.7 |
| Broadway and Walnut | −749 | −909 | |
| Broadway and Pearl, estimated between mapped points | −778 | −1005 | 1,632.2 |
| 11th and Pearl | −893 | −992 | 1,633.6 |
| 15th and Pearl | −443 | −1113 | 1,627.7 |
| 9th and College | −951 | 156 | 1,670.7 |
| 9th and Baseline | −947 | 955 | 1,720.7 |

**The sources line up well.** I matched 1,241 City outlines to OSM by centre and area. The typical OSM centre is 0 to 0.24 m east and 0.18 to 0.57 m south of the City one, and nine in ten are within 1.3 to 2.6 m. Keep OSM as the frame, because campus uses it, and do not shift City data by hand. Laser scan points still need the −0.85, −0.50 m shift in `scripts/scan/common.py`.

102 City outlines of 60 m² or more have no OSM building within 15 m, 36 of them on the Hill and 32 by the creek. Look at each: some are new, some are gone. The City layer comes from 2016 roofprints plus older data, so it can miss newer hotels.

## 5. Routes and gradients

Distances follow OSM ways. Heights are USGS 3DEP bare earth on a 2 m grid. Grades are over 30 m, or 50 m where marked. Game time uses the walker's 1.95 m/s. A real walk at 1.35 m/s takes about 45% longer.

| Route | Length | Climb / drop | Steepest | Game walk |
|---|---:|---:|---:|---:|
| **1 Hill loop**: Broadway and Pleasant, 13th, College, underpass, UMC | 859 m | 16 / 17 m | about 10% at the underpass | 7 min |
| **2a Broadway**: University to the creek path | 514 m | 2 / 20 m | −9.6% | 4 min |
| **2b Creek path**: 19th Street link to Broadway | 849 m | ends 8 m higher | 5.2% (50 m) | 7 min |
| **3a Broadway**: University to Pearl | 865 m | 7 / 24 m | see note | 7 min |
| **3b Pearl Street**: 11th to 15th | 509 m | 1 / 7 m | −2.7% | 4 min |
| **4a 9th Street way**: 13th and College to the Dining Hall | 1,634 m | 75 / 2 m | 10.2% | 14 min |
| **4b Shorter way**: 13th, 12th, 11th, has one set of steps | 1,306 m | 72 / 0 m | 11.9% | 11 min |
| **4c** Dining Hall to the Auditorium, has steps | 154 m | 10 / 0 m | 16.7% | 1 min |
| **Full walk**: UMC, Hill, Broadway, Pearl | 1,780 m | 24 / 44 m | see note | 15 min |

**Note on bridges.** Bare-earth data drops into the creek under a bridge. Routes over Broadway show false grades of about 11% there. Bridge decks and underpasses need their own heights, as `src/ground/bridges.ts` does now.

### Skating

| Line | Length | Grade | Verdict |
|---|---:|---|---|
| Broadway and College to the creek | 964 m | drops 30 m, steepest −7.9% | Best first line |
| Creek path, 19th to 9th | 1,339 m | −4.2 to 5.7% (50 m), 4 bridges or tunnels | Easy cruise |
| 9th Street, Baseline to College | 800 m | drops 50 m, 4.7 to 7.3% throughout | Best downhill. Needs speed control |
| 9th Street, College to Arapahoe | 762 m | drops 34 m, 2.0 to 7.0% | Continues it, but its foot is past the west limit |
| 13th Street, creek to Pearl | 426 m | under 3.5% | Flat link to downtown |

**Rules in the real city**, as quoted by [Downtown Boulder](https://boulderdowntown.com/about/boulder-faqs/rules-for-the-mall):

- B.R.C. 5-6-8: no riding skateboards or skates on the mall.
- B.R.C. 7-5-10: no bicycles on the mall. Skateboards and bicycles are allowed on sidewalks only in listed residential and public zones, or where the sidewalk is a designated path.

I read these on Downtown Boulder's page and not in the city code itself. The rules for riding in the street, and the zoning of the Hill's shops, were not checked.

**In the game:** make the player step off at 11th and 15th and carry the board along the mall. Put skating goals on the creek path and the Broadway line.

**Slope fix:** raise the slope term toward 9.8, lower the 0.52 drag, and add foot braking. Then retest campus tricks, because this changes every ride on campus.

## 6. Transit

| Service | Facts | In the game |
|---|---|---|
| [HOP](https://bouldercolorado.gov/services/hop-bus) | City loop. Weekdays every 12 min from 7 am to 7 pm, then 20 min to 10 pm. Since December 17, 2026 the stop at Walnut and 14th is Gate J at Downtown Boulder Station | Best fit. The mapped loop is 12.1 km and runs north to z −1634 and east to x 1475, so only part of it fits |
| SKIP | RTD on Broadway. Mapped stops at Canyon, Walnut and Spruce | Passing bus and stops |
| [Park-to-Park](https://bouldercolorado.gov/services/park-to-park-shuttle) | Free shuttle to Chautauqua on summer weekends and holidays. The 2026 season ended September 7. Returns May 2027 | Good later ride to Chautauqua. Say it is seasonal |
| Downtown Boulder Station | (−479, −920), with separately mapped gates | Stage 3 bus stop |

- From January 21 to 31, 2027 the HOP uses Broadway and 11th instead of 9th for the Sundance festival. Build the normal route.
- Start with a one-way ride: UMC, College, Broadway, Downtown Station. Fade out at the map edge and return the same way. Do not present it as the full HOP.
- Stop positions can come from OSM. That avoids both RTD's feed terms and a [reported gap](https://github.com/datapolitical/rtd-system-map/issues/347): the HOP is not in RTD's feed.

## 7. Landmarks

Positions are outline centres from OSM. "Landmark" means a record in the City's landmark layer that I saw. A blank does not mean unlisted.

| Stage | Place | x, z | Notes |
|---|---|---|---|
| 1 | Fox Theatre | −495, 72 | Hill anchor |
| 1 | The Sink | −475, 11 | Mapped as a point. Match it to an outline |
| 1 | Broadway/College Underpass | −349, 141 | Needs two walking levels |
| 1 | Limelight Boulder and Moxy | −499, −270 and −544, −138 | New hotels. Check outlines and heights |
| 1 | Harbeck-Bergheim House | −535, 398 | City landmark, 1206 Euclid |
| 2 | Glen Huntington Bandshell | −667, −787 | City landmark |
| 2 | Dushanbe Tea House | −540, −753 | Its painted work needs care, see section 8 |
| 2 | Main Library | −927, −593 and −962, −642 | Two sides of the creek |
| 2 | Municipal Building | −764, −741 | |
| 3 | Boulder County Courthouse | −629, −1122 | Centre of the mall |
| 3 | Boulder Theater | −551, −1166 | Seen from the street, past the walking limit |
| 3 | Hotel Boulderado | −729, −1202 | South side only, five floors in OSM |
| 4 | Chautauqua Dining Hall | −834, 1137 | |
| 4 | Chautauqua Auditorium | −792, 1218 | 1898 in OSM |
| 4 | Community House and Ranger Cottage | −896, 1201 and −1005, 1105 | |

**Places that are changing.** Pick a date for the model and write it down.

- Boulder Creek Park, the new name for the Civic Area and Central Park: [construction is planned](https://bouldercolorado.gov/projects/boulder-creek-park-phase-2) from late 2027 to late 2028. Model it as it is now.
- [Pearl Street Mall](https://bouldercolorado.gov/projects/pearl-street-mall-refresh): planting beds and lighting are being renewed for its 50th year in 2027.
- [Chautauqua Auditorium](https://www.chautauqua.com/): a major preservation project is under way.
- A second hotel is reported at Broadway and University, across from the Limelight. That comes from [a real estate blog](https://thebernardigroup.com/blog/the-hill-is-rebuilding-itself-before-sundance-ever-arrives), so check it first.

## 8. Sources and licences

| Source | Use | Licence and care |
|---|---|---|
| [OpenStreetMap](https://www.openstreetmap.org/copyright) | Streets, paths, outlines, stops, names | ODbL 1.0. Credit it, and publish adapted data under ODbL |
| [City building footprints](https://gis.bouldercolorado.gov/ags_svr3/rest/services/pw/BuildingFootprints/MapServer/0) | Heights and missing outlines | CC0. Heights are in feet |
| [City off-street network](https://gis.bouldercolorado.gov/ags_svr3/rest/services/trans/BikePedOffStreetOpenData/MapServer/0) | Sidewalk material, path type, whether bicycles are allowed | CC0 |
| [City street centerlines](https://services.arcgis.com/ePKBjXrBZ2vEEgWd/arcgis/rest/services/StreetCenterlinesOpenData/FeatureServer/0) | Speed limits, lanes, one-way streets | The entry points to the [open data terms](https://bouldercolorado.gov/services/open-data), which state CC0, but the exact link is dead. Save a copy of the terms |
| [City trees](https://gis.bouldercolorado.gov/ags_svr2/rest/services/parks/TreesOpenData/MapServer/0) | Positions and kinds | CC0. Mostly city-managed trees, so private yards are missing |
| [City landmarks and districts](https://gis.bouldercolorado.gov/ags_svr1/rest/services/plan/HistoricLandmarks/MapServer) | Names, addresses, styles | CC0 |
| [USGS 3DEP](https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits) | Ground and laser scan | Public domain. Credit it |
| [RTD schedule feed](https://www.rtd-denver.com/open-records/open-spatial-information/gtfs) | Not needed | Has a licence to accept, and RTD's logo and maps need permission. I found only the realtime licence text, not the schedule one |

**Rules to follow**

- **Keep OSM and City data in separate files with their ids.** CC0 data can be mixed into OSM data, but the mixed result falls under ODbL. OSM's own [guidance](https://osmfoundation.org/wiki/Licence/Community_Guidelines/Produced_Work_-_Guideline) says publishing a finished work also means publishing the database behind it.
- **No logos, menus, murals or shop signs copied from photos.** Use plain original lettering. Decide with Jack whether to use real business names or generic ones.
- **The Tea House's painted panels, public art and building designs may be protected.** Draw simple original patterns. Get legal advice before any commercial release.
- **Do not imply approval** by the City, RTD, CU or Chautauqua.
- **Photos are for measuring only.** None go in the game or git.
- Do not copy from Google Maps, Street View or Apple Maps.

**Not usable:** the City's transport, planning and utility folders that ask for a login. Do not try to get around it.

## 9. Laser scan

The 2020 scan tiles are 1 km squares. Campus already uses columns `w0476` and `w0477`. The new boundary falls at about x −885.

| Need | Tile | Size |
|---|---|---:|
| Hill and creek west of x −885 | `w0475n4428`, `w0475n4429` | 208 MB, 212 MB |
| 9th Street near Baseline | `w0475n4427` | not confirmed, the server limited my requests |
| Most of Pearl Street, the Dining Hall, the Auditorium | tiles campus already uses | none |

Do not trust the scan for the new Hill hotels or anything built after May 2020. The first version can use the 3DEP ground model. One request for the whole study area took 6 MB.

## 10. Performance budget

**What is known.** The overhaul notes record worst 1% frames of 10 to 14 ms at 1920 × 1080 for an earlier build, at Norlin, the quad, Leeds and Folsom. I did not time the current build. The offline file is 36.4 MB and the main script 14.0 MB.

| Item | Working | Budget | Kind |
|---|---|---:|---|
| Plain city blocks | City outlines have 35,460 corners. Walls and a flat roof need about 3 triangles each | 110,000 triangles in all four areas | Estimate |
| Block data | 1,459 new OSM buildings at today's 241 bytes each | 0.35 MB | Estimate |
| Ground paint, west | 712 × 2,688 m at 1 m, four channels | 7.7 MB of graphics memory | Estimate |
| Same at 0.5 m | Four times as much | 31 MB. Use only along the routes | Estimate |
| Today's `campus.png`, for scale | 3357 × 5628 × 4 | 76 MB | Measured size |
| Offline file growth, all stages | | 4 MB at most | Guess |
| Landmark model | | 15,000 triangles near, 500 far | Guess |
| Added draw calls in any view | | 60 at most | Guess |
| Frame time | Same computer, same view, before and after | At most 1.5 ms more at the median, worst 1% under 16.7 ms | Guess |

How to stay inside it:

1. Load the west only when the player comes within about 300 m. Unload it well past that so it does not flicker.
2. Split it into 128 m squares and hide them with the existing `src/visibility.ts`.
3. Draw doors, windows and signs only on route streets. Elsewhere use plain walls and roofs.
4. Skip the 694 garages and sheds unless they can be seen from a route.
5. Crowds stay near the player. Pearl Street gets no extra allowance.
6. Keep the west sheet in its own material. The docs say one material may read only sixteen pictures.

**Stop rule:** if a stage misses the frame budget, fix it before starting the next.

## 11. Stages

Size is relative to the other stages. I have no basis for a calendar estimate. Stage 0 will show the real pace.

### Stage 0: ground (medium)

- Write a new OSM extract and City extract with date, box and checksum, as `docs/DISTRICTS.md` does. Box: west −105.2880, south 39.9950, east −105.2700, north 40.0215.
- Remove duplicates by OSM id: 311 outlines are already present.
- Replace the 24 m grid west of x −420 with 3DEP ground, then rebake `heights.ts`, `country.ts` and `paint.ts`.
- Move the seam, edges and limits from section 3 together.
- Fix the skateboard slope.

**Done when:** no gap or flicker shows along the old and new seams, the junctions in section 4 are within 2 m, ground is within 0.3 m of 3DEP away from bridges, and campus pictures away from the west edge have not changed.

### Stage 1: the Hill (large)

- Open 13th Street from University to College, Pennsylvania, College, and the underpass to the UMC.
- Detail two block faces on 13th, the Fox and The Sink. Everything else is plain blocks with City heights.
- Build the underpass with its own floor and ceiling, using the indoor walking code.

**Done when:** a player walks the 859 m loop both ways without getting stuck, passes under Broadway while buses cross above, and Jack approves pictures beside real photos.

### Stage 2: Broadway and the creek (medium)

- Open Broadway to Canyon and the creek path from 19th Street to the library.
- Build the Broadway and Arapahoe bridges, the path bridges, water, banks and cottonwoods.
- Detail the bandshell and Tea House. Keep the library and Municipal Building simple.
- Add the two skate lines.

**Done when:** both levels at each crossing work, the player cannot fall into a gap, and the board rolls from College to the creek with little pushing.

### Stage 3: Pearl Street (large)

- Open 13th Street and Broadway to Pearl, and the four mall blocks from 11th to 15th.
- Detail the Courthouse and both sides of the mall. Show the Theater and Boulderado from outside.
- Brick paving, planters, benches, trees and strolling people. Step off the board at each end.
- Add the short bus ride and the station stop.

**Done when:** the walk from the UMC to Pearl works end to end, and the mall meets the frame budget with its crowd.

### Stage 4: Chautauqua (medium)

- Open 9th Street, a short piece of Baseline, the park green, Dining Hall and Auditorium.
- Use plain houses along 9th, with City trees and heights.
- Stop at the trailhead. Trails up the Flatirons need finer ground and rock, and are a separate project.
- Check the mountains from the green. The player is about 86 m above Norlin and 1.4 km from the centre that `src/foothills.ts` assumes.

**Done when:** the climb works on foot, the 9th Street descent can be controlled on a board, and the view from the green matches a real photo.

### Smallest useful version

Stage 0 plus stage 1. It gives students the Hill and proves the seam, the loading and the underpass.

## 12. Decisions for Jack

1. Real business names on the Hill and Pearl Street, or made-up ones? Recommended: real names for public landmarks, generic signs for shops until permission is clear.
2. Which date should the city show? Recommended: fall 2026, before the park rebuild.
3. Make players carry the board on the mall? Recommended: yes.

No new package is needed for stage 0. The scan tools are already approved for use on this Mac.

## 13. What was not checked

- No site visit, no photo comparison and no rendering. Shop fronts and heights need photos.
- 13th Street is not one unbroken street between College and University in OSM: my street-only search failed there, while the walking route got through on footways. Look at that block first.
- Curb ramps, crosswalk timing and wheelchair access were not measured. Do not describe any route as accessible.
- Current closures on the creek path and 13th Street were not found.
- Routes were found by a script on OSM ways. Walk them on a current map before building.
- `HANDOFF.md` is missing from this worktree because git ignores it. I read the copy in the main checkout.
- Requests I sent from scripts used `photo-measure/1.0`. Web searches ran through the search tool, which does not let me set that.
