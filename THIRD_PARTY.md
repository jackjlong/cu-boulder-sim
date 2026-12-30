# CU Boulder Sim credits

## Campus data

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
The OpenStreetMap-derived database, including building outlines, paths and
landscape polygons, is available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
The source tree includes processed records in `data/processed/boulder/main-campus/`
and local coordinates in `src/`. The simulation adapts heights, entrances and
surfaces for walking. Distances and routes are approximate.

The [University Hill street survey](docs/BOULDER_STREETS.md) uses City of Boulder
street centerlines, city limits, impervious areas, bicycle and pedestrian routes,
building footprints and street trees under the [City’s CC0 terms](https://bouldercolorado.gov/services/open-data).
The City does not endorse the simulation. Clipped OpenStreetMap paths and streets
remain under the ODbL.

## Elevation

Campus ground heights use [USGS 3DEP](https://www.usgs.gov/3d-elevation-program)
samples. See `data/processed/boulder/main-campus/grounds/sources.json` for the
grid and local origin.

The files in `data/processed/boulder/main-campus/scan/` are measured from the
[USGS 3DEP](https://www.usgs.gov/3d-elevation-program) laser scan
CO_DRCOG_2020_B20, flown in May 2020. Data courtesy of the U.S. Geological Survey,
public domain. Building records there use outlines, ids and names
© OpenStreetMap contributors, ODbL 1.0. The broadleaf or conifer guess was
trained on the City of Boulder [tree inventory](https://gis.bouldercolorado.gov/ags_svr2/rest/services/parks/TreesOpenData/MapServer/0), CC0.

The land round campus and the Front Range use bare-earth heights of the
[USGS 3D Elevation Program](https://www.usgs.gov/3d-elevation-program), which are
in the public domain. Rock, trees and grass there were told apart in the
public-domain [NAIP aerial](https://naip-usdaonline.hub.arcgis.com/) of the US
Department of Agriculture. The game holds only that sorting, not the picture.

Kinds of 632 street trees come from the City of Boulder's open tree inventory
(CC0).

## Materials

Tree bark uses strips of two [Poly Haven CC0 assets](https://polyhaven.com/license),
repacked by `scripts/surfaces/bark.py`.

- [Pine Bark](https://polyhaven.com/a/pine_bark) by Dimitrios Savva covers pines.
- [Tree Bark 03](https://polyhaven.com/a/tree_bark_03) by Rob Tuytel covers the other trees.

All other surface textures are drawn from random numbers by the scripts in `scripts/surfaces/`.

## People

The walking and running curves in `src/people/data/gaits.json` are averages of recordings in the
[CMU Graphics Lab Motion Capture Database](http://mocap.cs.cmu.edu/). The data used in this project was
obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. Its site says
the data is free for all uses and may be included in products, but may not be resold directly, even in converted
form. `scripts/people/motion.py` lists the recordings and turns them into six waves per joint. The original
files are not in this repository. The figures, clothes and other poses are made by the scripts in `scripts/people/`.

## Lettering

The name in `public/logo.svg` is drawn from [Big Shoulders](https://github.com/xotypeco/big_shoulders) Black,
Copyright 2019 The Big Shoulders Project Authors. The letters are outlines, and the font itself is not included.

`src/title.woff2` holds the basic Latin letters of [Archivo](https://github.com/Omnibus-Type/Archivo),
Copyright 2020 The Archivo Project Authors. It sets the words on the title screen.

Both are licensed under the [SIL Open Font License 1.1](https://openfontlicense.org).

The buffalo in `public/logo.svg` and `public/mark.svg` is a registered trademark of the University of Colorado.

## Rendering

[Three.js](https://github.com/mrdoob/three.js) powers the renderer.
[three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) finds walls and floors for walking indoors.
The static JavaScript bundle and standalone HTML include these credits and
the MIT licenses from both installed packages.

## Additional districts

The files in `data/processed/boulder/districts/` include OpenStreetMap-derived
geometry © OpenStreetMap contributors, ODbL 1.0, and a separate USGS 3DEP
height grid. See [district data and reconstruction](docs/DISTRICTS.md).

Building search uses selected public identifiers from the University of
Colorado Boulder [July 2026 Master Building List](https://www.colorado.edu/space-optimization/media/150).
The links to modeled places are interpretive. CU does not endorse the simulation.

## Chat filter

`server/blocked.ts` is made in part from the [List of Dirty, Naughty, Obscene, and Otherwise Bad Words](https://github.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words), CC BY 4.0. Ordinary swear words were taken out, others were added, and the words are stored as numbers.
