# University Hill streets

The December 27, 2026 extract covers 0.698 km² from 9th Street to just east of 12th, between Arapahoe Avenue and Baseline Road. It includes the bend of Broadway at Arapahoe. The [original districts](DISTRICTS.md) carry the streets east toward campus. Roads that continue west, north or south beyond these blocks end at the survey edge unless an existing district covers the next block.

## What the map measures

The [City of Boulder open data terms](https://bouldercolorado.gov/services/open-data) permit use and adaptation under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The City provides the following layers and does not endorse this project.

| Source | Use and limits |
| --- | --- |
| [City Limits](https://www.arcgis.com/home/item.html?id=955e7a0f52474b60a9866950daf10acb) and [Street Centerlines](https://www.arcgis.com/home/item.html?id=02ff7a69de4040e7a26ce8401506d495) | Active streets inside the study polygon, including alleys. One record per source segment. Separate directions on divided roads count separately. Lane counts, class and recorded one-way directions come from the City. Unknown direction stays unmarked. |
| [Impervious Areas](https://www.arcgis.com/home/item.html?id=2251990c0ba1452ba84253644c507f5a) | Road edges, islands, intersections, sidewalks, drives and parking. The importer simplifies the polygons by 3 cm and rounds coordinates to 1 cm. Source accuracy varies. Kerb heights, drops and gaps are inferred. |
| [Bike and Pedestrian On-Street Network](https://www.arcgis.com/home/item.html?id=e20bc9b72c3b4d0fac167d722a7cf1b7) | Crossing locations and bike lanes. The paint pattern, lane spacing and symbols are estimates. |
| [Building Footprints](https://www.arcgis.com/home/item.html?id=0d43652d038a4a0dbca68f0501151bb0) and [Tree Inventory](https://www.arcgis.com/home/item.html?id=dbbae8bdb0a44d17934243b88e85ef2b) | Surrounding building outlines and heights where available, street tree locations, kinds and trunk diameters. Missing heights, residential details and tree forms are estimates. |

The [USGS 3D Elevation Program](https://www.usgs.gov/3d-elevation-program) supplies public-domain bare-earth heights. The game smooths the 1 m grid, samples it every 2 m and fits it to the campus terrain. The street data have no bridge or deck heights. No two street lines cross away from a shared junction in this extract. At Arapahoe over Boulder Creek and Broadway over the College pedestrian underpass the game interpolates the road deck between approaches. The ground model has one height at each point, so it cannot also route a player beneath those decks. The new buildings are exterior estimates. The importer trims overhangs where they obstruct alleys. Window locations and finishes are estimates.

Of the 942 Hill footprints in this extract, ten belong to buildings with models of their own. The other 932 keep the surveyed outline. The shops on 13th Street, College and Pennsylvania are modeled one by one too, on outlines of the original districts. Five along University Avenue have custom rooflines and rear elevations. The [2020 USGS Denver scan](https://usgs-lidar-public.s3.amazonaws.com/CO_DRCOG_1_2020/ept.json) supplies heights, slope and ridge placement for 374 more. Two other fits overlap custom profiles, which take precedence. A fit requires returns within 20 cm over at least 55% of the plan and support along the ridge. One fitted roof may cover several wings. The remaining roofs use the City heights and estimated shapes.

Another 351 homes, flats and shops keep their older OpenStreetMap outlines, from campus and Boulder Creek to the first row south of Baseline Road. The same scan supplies their heights and 130 of their roofs. A building newer than the scan gets a height from its floors. Finishes, windows and doors are estimates here too.

Backyards have 2,166 additional trees estimated from the 2020 scan. The importer looks for peaks with returns at different heights, avoiding mapped trunks, buildings and paving. Each trunk may move a few metres clear of an obstruction. Species and the separation of overlapping crowns are approximate.

The inherited street and path clips in `src/ground/boulder.json` under `tails` are © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The 136 clipped ways retain their original IDs. City streets use −10,000,000 minus the City's object ID for this extract. Recheck object IDs when updating the source.

## Coverage

The importer projects the City's longitude and latitude to the same local metres as `projectToLocal`, with the Norlin lawn at 40.00868° N, 105.27086° W. Positive x points east and positive z south. It clips active centerlines to the intersection of the city and the `HILL` polygon in [boulder.py](../scripts/ground/boulder.py). An explicit `ONEWAY=N` excludes motor traffic. All 233 qualifying source segments have a corresponding street in the game.

| City class | Segments | Source length (m) | Within previous paint bounds (m) | On modeled road polygons (m) |
| --- | ---: | ---: | ---: | ---: |
| Residential | 126 | 8,831.85 | 1,284.97 | 8,831.83 |
| Collector | 38 | 2,413.43 | 60.01 | 2,403.97 |
| Principal arterial | 13 | 731.67 | 149.54 | 731.67 |
| Minor arterial | 9 | 561.90 | 30.94 | 554.72 |
| Alley | 47 | 5,486.92 | 89.50 | 5,446.71 |
| **Total** | **233** | **18,025.78** | **1,614.95** | **17,968.92** |

The old bounds give an upper limit on what the previous ground texture could show. Some district centerlines continued past that texture. The last column intersects the original City lines with the new road polygons, including the paved links across sidewalks and a parking lot. This measures agreement between two layers. It cannot establish that every route is open to vehicles.

Three alley lines follow the paving more closely in the game. Object 2313 bends into Grandview, 4494 passes through the narrow entrance on Euclid and 4881 passes through the middle of the parking lot entrance on Marine. These fits bring modeled length to 18,042.44 m. On University at 9th and Arapahoe at 13th, 16.66 m of modeled centerline runs through traffic islands. The islands stay in place and riders pass to either side.

The road polygon determines the edge. For 226 segments the width for the map and lane geometry comes from a median of up to nine perpendicular cuts through that polygon, rejecting broad junctions and splitting shared spans on dual carriageways. Seven widths are estimates. Four alleys use 3.5 m. Short links on Grandview, Arapahoe and Marine use 8.6, 9.0 and 9.7 m respectively.

## Regenerating the data

Run the commands at the project root with Python, Shapely 2 (GEOS 3.11 or newer), NumPy, SciPy and laspy with lazrs. The importer caches raw GIS responses in a private folder. Use a fresh folder for a new snapshot. Live datasets change, so the processed files in this revision define the game.

```sh
python3 scripts/ground/boulder.py checks.local/gis
python3 scripts/ground/hillBlocks.py checks.local/gis
SCAN_WORK=checks.local/hill python3 scripts/scan/hill.py
python3 scripts/scan/hillCloud.py checks.local/hill/blocks
python3 scripts/scan/hillRoofs.py checks.local/hill/blocks/cloud.npy
python3 scripts/scan/hillHeights.py
node --experimental-strip-types scripts/ground/heights.ts
python3 scripts/ground/country.py checks.local/hill/country --heights-only
node --experimental-strip-types scripts/ground/country.ts checks.local/hill/country --heights-only
node --experimental-strip-types scripts/ground/paint.ts
python3 scripts/scan/hillCanopy.py checks.local/hill/blocks/cloud.npy
```

`hillHeights.py` reads the raw tiles of the campus scan from `$SCAN_WORK/raw`, by default `checks.local/work/scan/raw`. The two country steps are needed only when the terrain edge changes. The [route tests](../src/ground/boulderRoutes.test.ts) exercise the ground, obstacles and paving together. Inspect the rendered street at player height after rebaking.
