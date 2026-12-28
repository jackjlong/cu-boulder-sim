# The party house and University Hill

Where the numbers behind `src/hill/`, `src/chapterHouse.ts` and `src/halls/chapterHouse.ts` come from. Checked December 27, 2026.

The house stands on Pleasant Street, west of Broadway. Its name, letters and badge in the game are invented and live in one file, `src/hill/chapter.ts`. The neighbours have no names and no house numbers, and nothing about the people who live there was looked up.

## Measured

| What | Source | How good |
| --- | --- | --- |
| Land from Broadway to past 10th Street | USGS 3DEP bare earth, 1 m | The net keeps to it within 6 mm at half of the points people can reach, and within 9 cm at 99 in 100. It takes over from the land of campus over 48 m, and keeps to that within 3 mm east of x -512. |
| Streets, alleys, walks, crossings, signals | OpenStreetMap lines and tags | Middle lines as mapped. Streets that the map of campus already had keep their width. The others have the usual width of their kind. |
| Outlines and storeys of the houses | OpenStreetMap | As mapped. Where no storeys are mapped, the size of the outline decides. |
| Street trees | City of Boulder tree inventory, CC0 | Place, kind and trunk as listed. |
| Outline of the party house | OpenStreetMap | About 0.5 m. |

## Read from photographs

About a dozen photographs of the party house from outside and one from the air were used for measuring, most of them from 2005 to 2014. None is in this repository. They give the two front gables with crossed timbers, the porch under a wide deck, the stone base, the sun room, the rail fence with its hedge, the arched sign, the pergola, the flagpoles, the basketball court and the sand court. Heights and widths were read by eye against the outline, the steps and the doors, and are good to about 0.5 m.

## Guessed

- The windows of the north and east sides behind the ivy, and the size of the sun room and the west deck.
- The fronts of all other houses: porches, colours, dormers, doors. They follow the kinds of house on such streets, from the mapped outline and height. They are not portraits of the real ones.
- Parked cars, street lamps, alley poles and wires. Their spacing is ordinary, not surveyed.
- Trees in back yards that the city does not list.

## Baking it again

`scripts/ground/hill.py <folder>` downloads the map, the heights and the tree list. `node --experimental-strip-types scripts/ground/hill.ts <folder>` turns them into `src/hill/land.json`, `map.json`, `marks.json`, `turf.json` and `tex/ground.png` in a few seconds.
