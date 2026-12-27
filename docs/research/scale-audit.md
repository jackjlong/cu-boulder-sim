# Scale audit, December 27, 2026

Is one unit in the game one real metre, and are things where they should be?

**Yes, within the accuracy of the public data.** Twelve buildings spread over 2.5 km sit 0.5 to 1.8 m from the City of Boulder's outlines. The 66 distances between them differ by 0.67 m RMS and 1.74 m at worst. Overall scale is 0.99997. No scale correction is justified by this data.

This checks building outlines and the map projection on the ground plane. It does not check heights, doors, paths, trees, interiors or anything modelled by hand on top of an outline.

## Run it

```sh
node --experimental-strip-types scripts/scale/verify.mjs
```

It needs no network and no packages, and takes under a second. It exits with 1 if a limit is broken. It runs as part of `npm run check`. Reference data is in [controls.json](../../scripts/scale/controls.json). The script reads the game's own projection code and committed outlines, and fits nothing.

## What the game does

- Scene units are metres: x east, z south. A search of `src` found no scale factor on the whole world.
- The origin is 40.00868, −105.27086, on the Norlin lawn. It agrees in both projection files, the scan, the grounds record and both core building files.
- Degrees become metres with two fixed numbers, 111,034.772 per degree north and 85,383.013 per degree east. `grounds/coordinates.ts` and `landscape/coordinates.ts` use different formulas. They agree to 1 mm at the map corners. `districts.py`, `country.py`, `country.ts` and `compare-plan.py` repeat the same numbers.
- Building outlines come from OpenStreetMap longitude and latitude, treated as they are, with no datum change.
- The 2020 laser scan is in NAD83(2011) and is moved 0.85 m west and 0.50 m north to meet those outlines. That shift was fitted to the game's own outlines, so it is not used as evidence here.

## References

| Source | Used for | Quality |
| --- | --- | --- |
| [NOAA National Geodetic Survey](https://geodesy.noaa.gov/api/nde/bounds?minlat=39.985&maxlat=40.025&minlon=-105.285&maxlon=-105.23), six marks with adjusted NAD83(2011) positions | The projection | Published horizontal accuracy 0.25 to 0.60 cm |
| [City of Boulder Building Footprints](https://gis.bouldercolorado.gov/ags_svr3/rest/services/pw/BuildingFootprints/MapServer/0), CC0 | Positions and distances | The city says they were built from DRCOG 2016 roofprints and, where needed, older city outlines. It states no accuracy. [Golden's record](https://data.cityofgolden.net/server/rest/services/Building_Roofprints/MapServer/info/metadata) for the same DRCOG programme gives a 1:1200 map standard, about 1.0 m for 90% of clear points |

City coordinates were taken in their native system, EPSG:2876 in US survey feet, and converted by the script. The conversion returns the game origin to better than 0.1 mm from the [NGS converter's](https://geodesy.noaa.gov/api/ncat/llh?lat=40.00868&lon=-105.27086&eht=1630&inDatum=nad83(2011)&outDatum=nad83(2011)&spcZone=0501) state plane values.

**Independence.** OSM and the city are separate datasets. I read the change history of 11 of the 12 controls, and the current version only of Stearns Tower Commons. Where a source is named it is aerial imagery, not the city. Many changes name no source, so city influence cannot be ruled out. One edit to Williams Village North does name the city, so that building is not a control. Both datasets come from aerial photographs, so they could share small errors such as roof lean.

## Results

### Projection

Game distance minus true distance on the ellipsoid, for NGS marks. The marks surround the map; three lie south of it and one west.

| From | To | True, m | Game, m | Error, m |
| --- | --- | ---: | ---: | ---: |
| K 440 | WARE GPS | 3112.34 | 3112.24 | −0.10 |
| AUSTIN RM 1 | WARE GPS | 2936.46 | 2936.34 | −0.12 |
| R 405 | K 440 | 2633.43 | 2633.00 | −0.43 |
| DICKERSON | K 440 | 2063.63 | 2063.44 | −0.19 |
| DICKERSON | WARE GPS | 1192.69 | 1192.69 | −0.01 |

The worst of all 15 is −0.43 m. The worst between corners of the walking limits is 0.80 m. This error is real and comes from using one east-west number at every latitude. True lengths were checked against NGS's own UTM coordinates and agree to 1 mm. These marks test the maths only. They are not objects in the game.

### Building positions

Game minus city, measured at the middle of each outline. Negative dx is west, negative dz is north.

| Building | x, z | dx | dz | Total, m | E-W size error | N-S size error |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 1111 Broadway | −382, 132 | −1.79 | −0.29 | 1.81 | −0.41 | −0.56 |
| Buchanan | −230, 138 | −0.71 | −0.75 | 1.03 | −0.41 | −0.63 |
| Athens North Court | 0, −470 | −1.12 | 0.38 | 1.19 | 0.44 | −0.05 |
| Balch Fieldhouse | 250, −84 | −0.07 | −0.66 | 0.67 | 0.37 | −0.19 |
| Benson Earth Sciences | 426, 79 | −0.91 | −0.40 | 1.00 | 0.36 | 0.07 |
| Willard Hall | 392, 389 | −0.78 | −0.22 | 0.81 | −0.11 | −0.99 |
| Buckingham Hall | 856, 692 | −0.47 | −0.36 | 0.59 | −1.18 | −0.11 |
| Smith Hall | 765, 722 | −1.76 | −0.25 | 1.78 | −0.19 | 1.52 |
| Research Laboratory No. 1 | 1524, −504 | −0.48 | −0.07 | 0.49 | −0.49 | −0.32 |
| Research Park Greenhouse | 1570, −219 | −0.74 | −0.26 | 0.78 | 0.00 | 0.03 |
| Space Science Building | 2143, −346 | −1.59 | 0.02 | 1.59 | 0.24 | 0.21 |
| Stearns Tower Commons | 1610, 1077 | −0.38 | −0.40 | 0.55 | −1.50 | −0.65 |

RMS error is 1.12 m. The mean is 0.90 m west and 0.27 m north, and 0.61 m RMS remains around that mean.

As a wider look, 273 larger outlines had a city outline within 25 m, and 92 of those matched in size. Their median offset is 0.84 m west and 0.19 m north. The median distance is 0.98 m, 90% are within 1.70 m and the worst is 3.81 m. That worst case is over the limit used for the controls. I did not investigate it. The other 181 differ in size, often because one source splits a building or includes a wing, so this comparison says nothing about them.

### Distances

| From | To | City, m | Game, m | Error, m |
| --- | --- | ---: | ---: | ---: |
| 1111 Broadway | Space Science | 2569.9 | 2570.1 | 0.17 |
| Buchanan | Space Science | 2423.6 | 2422.6 | −0.99 |
| Athens North Court | Stearns Tower Commons | 2232.9 | 2232.8 | −0.04 |
| 1111 Broadway | Stearns Tower Commons | 2203.7 | 2204.8 | 1.09 |
| Buchanan | Willard | 671.5 | 671.6 | 0.11 |
| 1111 Broadway | Balch | 665.9 | 667.6 | 1.74 |

All 66 distances run from 94 to 2570 m. RMS error is 0.67 m and the median is −0.03 m. These are computed from map coordinates. Nobody taped them on site.

## Why everything sits slightly west

Most of it is probably the datum. The city and NGS use NAD83, which is fixed to North America. OSM nominally uses WGS84. Using the published [ITRF2014 to NAD83(2011) transformation](https://apps.epsg.org/api/v1/Transformation/8970/export/?format=wkt), the same spot at this origin has a WGS84 position about 1.1 to 1.3 m west and 0.5 to 0.6 m north of its NAD83 one, depending on the year. The measured offset has the same direction and similar size. Imagery alignment in OSM can also be off by a metre or more, so the two causes cannot be separated here. The offset is common to the whole map, so it barely affects distances. I left it in every figure above.

## Uncertainty and limits

- **Limits in the script.** 1 m for projection, 3 m for building position and distance. The 3 m allows for about 1 m in the city outlines, 1.2 m of datum difference, 0.6 m of outline simplification and alignment error in OSM imagery. I set them after a first look at the data, so they guard against future mistakes. They are not a blind test.
- **What it catches.** In temporary copies, a 0.2% change in the north-south constant, outlines enlarged by 0.2%, and an origin moved 3.4 m each made it fail. A uniform error under about 0.1% could pass.
- **How the twelve were chosen.** By spread, and by matching size: area within 5% and each side within about 1.5 m. Smith Hall just misses at 1.52 m. Matching position was not a rule, but the offsets were visible when I chose. Because size was a rule, the size columns do not show how accurate the other buildings are.
- **Roofs and walls.** The city maps roof edges. OSM may follow walls or roofs. Eaves can explain differences of up to a metre or so in size.
- **Dates.** The city layer was reloaded in September 2026 and does not give a survey date for each outline.
- **NAD83 versions.** The city uses the HARN version and NGS the 2011 one. NGS puts the gap here at about 2 cm. The script ignores it.
- **Ground distance.** Boulder is about 1.65 km up, so a tape on the ground reads 0.26 m per kilometre longer than map distance. The game uses map distance. Over the 2.6 km span that is 0.7 m, too small to notice.
- **Folsom Field.** The pitch is set in code to 109.72 by 48.77 m, the regulation 120 by 53⅓ yards. That is right by construction and is not counted as evidence.

## Repeat the wider comparison

This fetches the city outlines, then compares them. The result can change if the city updates its layer. The response used here has SHA-256 `630443806cb68123a2b69b2533c36007eca51ff71c8136740043e3ec85416206`.

```sh
curl -G -A photo-measure/1.0 https://gis.bouldercolorado.gov/ags_svr3/rest/services/pw/BuildingFootprints/MapServer/0/query \
  -d f=json -d outSR=2876 -d inSR=4326 -d geometryType=esriGeometryEnvelope \
  --data-urlencode geometry=-105.278,39.990,-105.238,40.017 \
  --data-urlencode "where=Shape.STArea()>8000" \
  -d outFields=OBJECTID,FACILITYID,DRCOGID,SHORTNAME,LONGNAME,BLDGTYPE,BUILDYEAR,OWNEDBY,LIFECYCLE,CREATED_DATE,LAST_EDITED_DATE \
  -o city.json
node --experimental-strip-types scripts/scale/verify.mjs --population city.json
```
