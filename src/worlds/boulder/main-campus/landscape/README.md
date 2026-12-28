# Main campus lawns and trees

Green space for the historic core: Norlin, Old Main, Macky, the UMC, and the quads. This folder draws lawns and trees only. Buildings and roads are left to the other campus areas.

## Extent

The shared origin is inside Norlin Library at 40.00868, -105.27086. X is east meters, Z is south meters, Y is up.

The original planting dataset runs from the campus side of Broadway to the campus side of Folsom Street, and from the south side of University Avenue to about 470 m south of the origin, through Farrand Field and the south dorm lawns. That is about 1.08 km east-west and 0.67 km north-south. The creek park north of University Avenue, the Hill west of Broadway, Folsom Field, and the recreation center are outside this planting dataset. The integrated scene extends beyond it, including the stadium and the recreation center.

Norlin Quadrangle opens immediately west of the library. The origin lies about 27 m east of the west wall.

## What a student should recognize

- **Norlin Quad** and **Norlin Quadrangle**: the broad lawn west of the library, left open in the middle, with trees along the edges.
- **Sewall Field**: the open grass north of the library, in front of Sewall Hall.
- **Hawthorne Lawn**: the small lawn on the south side of the library.
- **Farrand Field**: the recreation lawn by Farrand Hall.
- **Engebretson Quad**: the named quad just west of Folsom Street.
- **Varsity Lake**: the lawn cutout west of Macky. The integrated scene adds banks, water and a traversable bridge in `src/varsity.ts`.

## How the trees are planted

`scripts/ground/paint.ts` chooses the trees, and `src/ground/trees.json` holds them. On campus they stand where the laser scan of 2020 saw them, with its height and crown, moved off the paving by up to 2.6 m where a crown leans over it. Beyond the scan they stand at the places of the city's tree inventory on the Hill, and elsewhere they are invented. `scripts/ground/treeNames.py` gives 2,174 trees their kind from the same inventory, in `src/ground/treeNames.json`. Run it again after the trees change. The other kinds are guesses in the mix of the inventory. `scripts/scan/treeBases.py` measures in the scan where the leaves of a tree begin, in `src/ground/treeBases.json`, for the 3,675 trees that the laser saw well enough. Run it after the trees change too. Trees that were looked at one by one, and one that is open toward a porch, are listed in `src/ground/trees.ts`. The generator of the older planting dataset is still in the data folder, but the game no longer reads it.

## Rendering

`asPlanting()` in `species.ts` gives each planted tree a species and the colour of late September: most are green, about one in fifteen has turned gold, and only maples known to be of a red sort turn red. The game grows nine kinds, and each stands for others that look like it, as the script lists. Then `createForest()` in `src/surfaces/` draws them all. Trees within 22 m use the full model, those to 44 m a lighter one, and the rest flat pictures of the same models. Neighboring levels share a tree for a few metres while it changes. Trees out to 260 m throw shadows, from lighter models still. `clearView.ts` opens the branches between the student and the camera.

The continuous terrain in `src/terrain.ts` draws both lawn and paths. The starting point on the quad is approximately 101 metres west of the origin.

Blades of grass stand within about 20 m of the eye, over a lawn material that keeps the same color from afar. `src/ground/turf.json` says where they stand.

Around Leeds, `src/leedsGround.ts` replaces the ground with the scanned surface on a 1 m grid, blended into the older ground over 16 m. `src/leeds/grounds.ts` levels it under the courts, stairs and paving of the new buildings. `leedsGround.ts` also holds the traced kerbs, walks, beds and parking lines.

Data and OpenStreetMap attribution live in `data/processed/boulder/main-campus/landscape/`.
