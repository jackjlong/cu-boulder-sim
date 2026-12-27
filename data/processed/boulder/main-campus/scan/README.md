# Main Campus laser scan

Measured from the public USGS laser scan flown on May 29, 2020. `scripts/leeds/bake.py` turns the part around Leeds into `../leeds/site.json`, which the game reads. Sources, licences and the frame are in `sources.json`. The scripts are in `scripts/scan/`.

All positions are scene metres: x east, y up, z south, the same frame as the building footprints. y 0 is 1646.9 m above sea level (NAVD88).

## Ground

`ground.json` lists two bare-earth grids. `ground.bin.gz` covers x -420 to 1000 and z -330 to 950 at 1 m. `ground-leeds.bin.gz` covers x 530 to 730 and z 200 to 440 at 0.5 m.

To load a grid, unzip it and read little-endian int16 values, row by row from the north-west corner. Each value is the change in centimetres from the cell to its west. The first value in a row is the change from the first cell of the row above. The first value of all starts from 0. Cell `[row, column]` is centred on `x0 + column * step`, `z0 + row * step`. Read heights between centres with bilinear interpolation. `scripts/scan/ground.ts` is a working loader with no dependencies.

The `-filled` files hold one bit per cell, high bit first. A set bit means no ground was measured there, mostly under buildings, and the height is a smooth fill from the edges. Do not treat those cells as measured.

Measured cells agree with ground points held back from the grid to 0.03 m for nine in ten. Retaining walls and steps are softened to one cell.

## Buildings

`buildings.json` has one record per footprint outline (`part` numbers the outlines that share an id).

- `ground`: low, middle and high ground around the outside wall.
- `eaves`: wall-top heights with the length of wall at each, longest first. `parapet` is how far the edge stands above the roof behind it. `eave` is the longest one.
- `gable_walls`: metres of wall that rise to a gable and so are left out of the eaves.
- `ridge`: top of the highest sloped plane. `roof`: top of the highest plane of any kind. `top`: highest point, with its place in `top_at`. `top_is_thin` marks a mast or pole.
- `planes`: roof planes of 3 m2 or more. `slope` is in degrees. `fall` is the way the plane runs down, in degrees clockwise from north, or null when flat. `low` and `high` are its end heights, `rms` its misfit in metres. `plane` is [a, b, c] in `y = a + b * (x - cx) + c * (z - cz)`, with `centre` as [cx, cz].
- `confidence`: high, medium or low, from how much of the roof the planes explain, how much of the outline stands, and tree cover. `checks` holds those figures.
- `note`: what changed after the scan. Read it before you use a record.

## Trees

`trees.json` rows are x, z, ground height, tree height, crown radius, kind and the chance of a conifer. Leaves were on. Kind is a guess: in a test on trees left out of the training, a conifer label was right 76% of the time and a broadleaf label 98%. The rest are marked unknown. Trees whose crowns touch may be joined or split.
