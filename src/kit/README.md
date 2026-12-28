# Building kit

A hall is one file in `src/halls/`, mostly data. The kit turns it into walls with real openings, roofs that close, a light
version for the distance, outlines that stop the walker, and stairs that carry the walker. `src/halls/hale.ts` is the
fullest example.

## How it works
- A hall is a list of **masses**. A mass is a simple outline with one roof. Let masses run into each other: that makes
  valleys, wings and towers. The kit leaves out walls, windows and eaves that end up inside another mass.
- **Roof and mass heights are scene heights**, straight from the scan. **Sills, courses and bases are metres above `floor`.**
- x is east, z is south. Ways are compass letters or bearings: 0 north, 90 east, 180 south, 270 west.
- `box(west, east, north, south)` has sides 0 north, 1 east, 2 south, 3 west. Any outline works. Sides are numbered in the
  order you wrote its corners: side 0 runs from the first corner to the second.
- `at` counts metres from the **left end of a side as seen from outside**. Below 0 counts from the right end. Or use
  `even(5)`, `every(3.2)`, `middle(-2, 2)`, or `beside([x, z])` for a survey point such as an entrance.
- Where walls of two masses lie in one plane, the mass **listed first** draws the wall and its windows. Walls from 3 mm
  to 6 cm apart also count as one, but there the wall in front is drawn. It hides the other's windows, and the page names them.
- A compass letter in `on` names every side that faces within 45 degrees of it. On an outline with cut corners that can be
  several sides, so use side numbers there.
- In `faces`, the last entry that names a side wins, and it replaces the earlier rows for that side.

## What there is
- Windows: `tall`, `punched`, `paired`, `triple`, `arched`, `ribbon`, `curtain`, `storefront`, `louvred`, `vent`, `panel`.
  Doors: `glassDoors`, `woodDoors`, `serviceDoor`, `portal`, `loggia`. Each takes changes: `tall({ w: 1.2, sash: { lights: [2, 5] } })`.
- Fields of an opening: `w`, `h`, `head` (flat, round, segment, point), `deep`, `cols`, `rows`, `stone` (bar width),
  `surround` (`wide`, `head`, `out`, `moulded`, `stones` for a laid arch), `sill`, `lintel`, `fill`, `bays`, `columns`,
  `rail`, `relief` (laid on the wall, cuts nothing), `cross` (width of level stone bars between the rows), `barsBack` (how far the bars of `cols` and `rows`
  stand behind the wall; without it they are nearly flush, which suits stone but not wood or metal).
- `w` is the whole width of a `ribbon`, `curtain` or `storefront`, but one bay of a `loggia`.
- A row with `far: false` is left out of the far version. Use it for windows that hardly show from 100 m. `far: punched({ ... })`
  draws that opening there in place of `put`, and `near: false` draws the row in the far version only.
- Roofs: `hip`, `gable`, `shed`, `flat`, `scanned([[x, y, z, slope, fall], ...])`, `open`. Edges: `cover`, `over`, `overRake`,
  `gutter`, `tails` (spacing), `caps`, `raised` (stone gable ends), `pipes`, `pipe` (their finish, where it is not the gutter's), `spouts` (short water spouts, `[side, metres]`),
  `sideEaves` (sides with an overhang of their own, `[["s", 2.1], [1, 0.8]]`). Tile with dark gutters is the default.
- Small masses, for `masses`: `chimney` (dovecote or plain), `cupola`, `dormer`.
- Parts, for `parts`: `steps`, `ramp`, `railing`, `columns`, `pier`, `balcony`, `lamp`, `plant`, `vents`, `wall`. `steps` have
  rails unless `rails: null`, and `at` is where the landing meets the wall, not the top step. A part is a function, so you can write your own with `block`, `Frame` and `facing`.
- Houses: `clapboard`, `wallShingles`, `stucco` and `paintedWood` are names for the usual white, and makers for any other
  colour: `clapboard(0x59655a)`, `wallShingles(0x8a6d50, { stain: true })`. A colour is a paint chart's 0xrrggbb or linear
  `[r, g, b]`. Every colour shares the same shaders. Laps and shingles draw their own edges and shade, so build a flat wall.
  `fieldstone` is a base of round stones in mortar, and `fieldstone({ size, gap, joint, mix })` another mix of them.
- Roofs: `"asphalt"` is a shingle roof some years old, `asphaltShingles(0x5a5d61)` one of another colour, and `"tileQuiet"` the
  clay tile of the houses on University Hill, duller than on campus. The ridge follows the cover unless `caps` says otherwise.
- `paintedRail(colour)` is gloss paint on iron, for `railing({ finish })` and fire stairs. `"metal"` is dark bronze.
- Weather comes by itself: splashed dirt at the foot of brick, boards, plaster, fieldstone, limestone and smooth concrete, and
  faint runs under the ends of some sills. Walls under a porch stay clean. `sandstone` and rough blocks have none.
- Windows show a room, a blind or curtains of their own size. A painted sash with `hung` gets a bedroom, `"glassHome"`, and all
  others a study, `"glass"`. Set `glass: "glassHome"` or `glass: "glass"` in the fill to choose. Each pane keeps its place in
  the window in its vertex colours, so a tone does nothing on glass.
- Blocks of the size of a brick are drawn as brick, flat with sunk mortar, whatever their `rough` says.
- Finishes: names in `finish.ts`, or your own with `blocks({ ... })` of up to 8 colours. All `blocks` share the same shaders, so
  they cost nothing at load. `boarding` is red-brown stained wood, `whitePaint` painted wood. A flat roof's deck is its `cover`, and
  `scanned(planes, { flatCover: "gravel" })` gives level planes a finish of their own. `tileMixed` is the roof of many colours on Aden, Brackett and Crosman. `sandstone` is the wall of the older halls,
  `sandstoneThin` the long thin slabs of halls from about 2000 on.

## Look at it
`npm run dev`, then `lab.html?hall=<file name>`. Add `&sides` to see side numbers, `&trees`, `&paved`, `&near`, `&far`,
`&copies=110` for a speed test, or
`&when=2025-06-21T01:20Z` for the sun of a photograph. W A S D to walk, Q and E for height. Mistakes such as an opening past
the end of a wall are listed on the page, and `halls.test.ts` fails on them. The page also
lists notes, such as an opening left out because both its ends lie behind other masses. The test lets those pass.

## Do not
- Do not copy one mass per roof plane. One mass takes all planes of one hip or gable.
- Do not leave two walls of different masses in the same plane by accident. Overlap them, or set one back 10 cm or more.
- Do not stop a wing at the face of its neighbour. Run it well inside, or a gap shows under the roof.
- Do not put a wide opening across the top of a `base` unless it has a surround.
- Do not import pictures, `finishes.ts`, `campus.ts`, `terrain.ts` or `sites.ts` in a hall file. Tests read it without a renderer.
- Do not add materials in a hall file. Ask for a finish.
- Do not model below what a walker can see at 2 m. Budget: 60,000 triangles near, 5,000 far.

## Example
```ts
import { chimney, even, flat, glassDoors, hallSite, hip, middle, box, punched, row, serviceDoor, steps, tall } from "../kit/index.ts";

// Example Hall, 1938. Outline: survey way/0. Heights: laser scan, 2020. Windows: photograph EXMP-front.
const floor = 1.2; // scan: ground 0.3 on the south, 1.0 on the north

const classroom = tall({ w: 1.25, h: 2.5 }); // photo: 5 panes across two storeys of 3.6 m
const upstairs = punched({ w: 1.0, h: 1.5 });

export const example = hallSite(
  {
    name: "Example Hall",
    floor,
    walls: "sandstone",
    masses: [
      {
        name: "main",
        outline: box(0, 34, 0, 13), // west, east, north, south
        roof: hip({ eave: 9.6, pitch: 21, over: 0.6, tails: 0.6, pipes: [[2, 0.4], [2, -0.4]] }), // scan: eave 9.6, 21 degrees
        bands: [{ y: 4.1, high: 0.25 }],
        faces: [
          { on: ["n", "s"], rows: [row(1.0, even(9), classroom), row(5.2, even(9), upstairs)] },
          { on: "s", rows: [row(1.0, [2, 5.6, 9.3, 24.7, 28.4, 32], classroom), row(0, middle(), glassDoors({ w: 2.4, h: 3 })), row(5.2, even(9), upstairs)] },
          { on: ["e", "w"], rows: [row(5.2, even(3), upstairs)] },
        ],
      },
      {
        name: "stair wing",
        outline: box(26, 34, -7, 2), // runs into the main mass, which makes the valley
        roof: hip({ eave: 7.2, pitch: 21 }),
        faces: [{ on: "n", rows: [row(0, [1.5], serviceDoor()), row(3.4, middle(1), upstairs)] }],
      },
      { name: "porch", outline: box(-5, 0.2, 4, 9), roof: flat({ y: 4.2, parapet: 0.5 }) },
      chimney({ at: [8, 6.5], size: [2.2, 1.1], foot: 10, top: 14.2 }),
    ],
    parts: [steps({ at: [17, 13], faces: "s", wide: 5, top: floor, landing: 1.6, cheeks: {} })],
  },
  { footprints: ["Example Hall"] },
);
```

## For the game's entry
Call `installFinishes()` from `finishes.ts` once before any site is built, and add `finishSamples()` to the scene before
shaders are linked. `HallModel` changes between near and far by itself, from 95 to 125 m.
