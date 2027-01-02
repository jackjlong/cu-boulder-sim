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

Both are licensed under the [SIL Open Font License 1.1](https://openfontlicense.org). Its full text is at the end of this file.

The buffalo in `public/logo.svg` and `public/mark.svg` is a registered trademark of the University of Colorado.

## Rendering

[Three.js](https://github.com/mrdoob/three.js) powers the renderer.
[three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) finds walls and floors for walking indoors.
Three.js contains [Earcut](https://github.com/mapbox/earcut) by Mapbox, which cuts outlines into triangles, and the sharpening of
[FidelityFX Super Resolution 1](https://github.com/GPUOpen-Effects/FidelityFX-FSR) by AMD. Their licenses are at the end of this file.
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

## License of Earcut

ISC License

Copyright (c) 2024, Mapbox

Permission to use, copy, modify, and/or distribute this software for any purpose
with or without fee is hereby granted, provided that the above copyright notice
and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND
FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS
OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER
TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF
THIS SOFTWARE.

## License of the sharpening

Copyright (c) 2021 Advanced Micro Devices, Inc. All rights reserved.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.  IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

## License of the lettering

Archivo: Copyright 2020 The Archivo Project Authors (https://github.com/Omnibus-Type/Archivo)
Big Shoulders: Copyright 2019 The Big Shoulders Project Authors (https://github.com/xotypeco/big_shoulders)

SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded, 
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.
