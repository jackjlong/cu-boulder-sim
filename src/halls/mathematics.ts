import {
  box, flat, glassDoors, loggia, plant, punched, ribbon, row, scanned, steps, storefront, wall,
  type Mass, type Opening, type Pt,
} from "../kit/index.ts";
import { arcades, openHall, piers, post } from "./parts/science.ts";

// Mathematics Building with the Gemmill Library, 1992. Outline: survey way/46493395. Roofs: laser scan, 2020.
// Two solved photographs: MATH-math-cu (to 0.15 m) for the south and east sides, and the Wikimedia view of the court (to 0.5 m)
// for the library and its colonnade.
// Guesses: the north and west sides, the west end of the library, and everything under the colonnades but the columns.

const floor = -9.5;
const up = (y: number) => y - floor;
const stone = "limestone" as const, concrete = "concrete" as const;
const edge = { over: 0.4, edge: "metal" } as const;

const pane = (w = 1.36, h = 1.45, more: Partial<Opening> = {}): Opening =>
  punched({ w, h, deep: 0.18, surround: { finish: stone, wide: 0.1, head: 0.24, out: 0.04, foot: true }, sill: null, fill: { kind: "sash", frame: 0.05, lights: [1, 1] }, ...more });
const W = 517.9, E = 573.8, N = 89.9, S = 103;
const bays = Array.from({ length: 11 }, (_, i) => 1.88 + i * 3.06);
const top = up(0.95), mid = up(-3.12), terrace = -8.87;
const dark = (w: number, h = 2.7) => storefront({ w, h, cols: Math.max(2, Math.round(w / 1.3)) });

/** The paved yard before the covered walks. */
const yard: readonly Pt[] = [[549.3, 108.7], [560.4, 108.7], [560.4, 112.2], [551.2, 112.2], [551.2, 126.6], [549.3, 126.6]];

/** Low roofs that step down on the north side, on both sides of the north wing. */
const steppes = (w: number, e: number, n: number): Mass[] => [
  {
    name: "north step, upper", outline: box(w, e, 83.6, N + 0.1), roof: scanned([[535.49, -0.04, 84.93, 23.1, 0], [535, 0.12, 87, 0, 0]], edge),
    faces: [{ on: "n", rows: [row(up(-3.4), Array.from({ length: n }, (_, i) => 1.9 + i * ((e - w - 3.8) / Math.max(1, n - 1))), pane())] }],
  },
  { name: "north step, upper deck", outline: box(w + 0.1, e - 0.1, 85.3, N), foot: -0.4, walls: "metal", roof: flat({ y: 0.1, parapet: 0.12, coping: stone }) },
  {
    name: "north step, lower", outline: box(w, e, 78.9, 83.7), roof: scanned([[535.41, -4.29, 80.16, 20.6, 0], [535, -4, 82, 0, 0]], edge),
    faces: [{ on: "n", rows: [row(up(-8), Array.from({ length: n }, (_, i) => 1.9 + i * ((e - w - 3.8) / Math.max(1, n - 1))), pane(1.6, 1.9))] }],
  },
  { name: "north step, lower deck", outline: box(w + 0.1, e - 0.1, 81, 83.65), foot: -4.4, walls: "metal", roof: flat({ y: -3.98, parapet: 0.1, coping: stone }) },
];

/** An open porch: a stone beam and tile roof on square posts, with room to walk through. */
const porch = (name: string, w: number, e: number, z: readonly [number, number, number, number, number], beam: number): Mass => ({
  name, outline: box(w, e, 101.1, 105.3), foot: beam, soffit: concrete, walls: stone, roof: scanned([z], { over: 0.3, overRake: 0.1, edge: stone }),
});

// Bays of the library walk: how many, where their middle is from the south end, and their clear width. Photo: a pair of
// columns stands close together at a joint between the two runs.
const south = 141.35, walk = [[3, 4.62, 2.14], [7, 19.95, 2.26]] as const;

const covered = arcades({ box: [545.45, 560.4, S - 0.1, 109.05], on: "s", runs: [{ mid: 551.5, w: 2.85, deep: 3.2, sill: terrace }, { mid: 556.8, w: 5.4, deep: 3.2, sill: terrace }] });
const cloister = arcades({ box: [545.5, 549.45, 105, south], on: "e", runs: walk.map(([bays, at, w]) => ({ mid: south - at, w, bays, pier: 0.74, deep: 2.9, sill: terrace })) });

export const mathematics = openHall(
  {
    name: "Mathematics Building", floor, walls: "sandstoneThin",
    masses: [
      {
        name: "main range", outline: box(W, E, N, S), roof: scanned([[545.83, 4.91, 99.37, 22.2, 180], [535.89, 4.84, 92.34, 22.1, 0]], { ...edge, overRake: 0.12 }), bands: [{ y: up(3.15), high: 0.22, out: 0.04, finish: stone }],
        faces: [
          { on: "s", rows: [row([mid, top], [...bays, 51.1, 54.15], pane()), row(up(-9.2), [51.1, 54.15], pane(1.36, 1.9))] },
          { on: "e", rows: [row([mid, up(0.6)], [3.2, 6.1, 10], pane(1.5, 1.7)), row(up(-9.2), [6.1, 10], pane(1.5, 1.9))] },
          { on: "w", rows: [row([mid, up(0.6)], [3.1, 7, 9.9], pane(1.5, 1.7)), row(up(-9.38), [12], glassDoors({ w: 1.8, h: 2.9 }))] },
          { on: "n", rows: [row(top, [2, 5.1, ...Array.from({ length: 11 }, (_, i) => 23.4 + i * 3.06)], pane())] },
        ],
      },
      {
        name: "north wing", outline: box(551.7, 564.4, 78.2, 92), roof: scanned([[554.46, 4.87, 85.35, 22.3, 270], [561.39, 4.85, 85.21, 22.4, 90]], { ...edge, overRake: 0.12 }), bands: [{ y: up(3.15), high: 0.22, out: 0.04, finish: stone }],
        faces: [
          { on: "n", rows: [row([mid, up(0.6)], [2.6, 6.35, 10.1], pane(1.5, 1.7)), row(up(-10.36), [7], glassDoors({ w: 3.2, h: 3, doors: { leaves: 2 } }))] },
          { on: "w", rows: [row(top, [2.2, 5.26, 8.3], pane())] }, { on: "e", rows: [row(top, [3.6, 6.7, 9.7], pane())] },
        ],
      },
      // Photo: a pale stone spine stands along each ridge, with a taller block at its end.
      { name: "spine", outline: box(W + 0.6, E - 0.2, 95.3, 96.6), foot: 5, walls: stone, roof: flat({ y: 7.1, parapet: 0.1, coping: stone, copingOut: 0.05 }) },
      { name: "spine, west end", outline: box(W + 0.1, W + 1.7, 94.6, 97.3), foot: 4, walls: stone, roof: flat({ y: 7.4, parapet: 0.1, coping: stone, copingOut: 0.08 }) }, { name: "spine, east end", outline: box(E - 1.6, E + 0.12, 94.9, 97), foot: 4, walls: stone, roof: flat({ y: 7.4, parapet: 0.1, coping: stone, copingOut: 0.08 }) },
      { name: "north spine", outline: box(557.3, 558.5, 78.5, 95.4), foot: 5, walls: stone, roof: flat({ y: 7.1, parapet: 0.1, coping: stone, copingOut: 0.05 }) },
      ...steppes(519, 551.8, 10), ...steppes(564.3, 573.2, 3),
      {
        // The tower. Its tile falls to the east from a flat stone ledge.
        name: "tower", outline: box(560.3, 567.65, 104.7, 111.1), roof: scanned([[564.56, 11.41, 108.77, 38.3, 90]], { over: 0.35, overRake: 0.1, edge: stone }),
        faces: [
          {
            on: "e", rows: [
              row(up(4.4), [1.32], punched({ w: 0.92, h: 2.15, deep: 0.3, surround: { finish: stone, wide: 0.24, head: 0.2, out: 0.04, foot: true }, sill: null, fill: { kind: "sash", frame: 0.05, lights: [1, 2] } })), row(up(4.4), [2.75], punched({ w: 0.92, h: 2.85, deep: 0.3, surround: { finish: stone, wide: 0.24, head: 0.2, out: 0.04, foot: true }, sill: null, fill: { kind: "sash", frame: 0.05, lights: [1, 2] } })),
              row(up(4.4), [4.18], punched({ w: 0.92, h: 2.15, deep: 0.3, surround: { finish: stone, wide: 0.24, head: 0.2, out: 0.04, foot: true }, sill: null, fill: { kind: "sash", frame: 0.05, lights: [1, 2] } })), row([up(-2.25), up(1.05)], [2.55], pane(0.95, 1.75)),
            ],
          },
          { on: "w", rows: [row(up(4.4), [3.2], pane(1, 2.4))] },
        ],
      },
      { name: "tower ledge", outline: box(560.15, 560.95, 104.6, 111.22), foot: 13.7, walls: stone, roof: flat({ y: 14.75, parapet: 0.18, coping: stone, copingHigh: 0.16, copingOut: 0.12 }) },
      { name: "tower link", outline: box(560.4, 567.6, S - 0.1, 104.8), roof: flat({ y: 3.4, parapet: 0.3, coping: stone }) },
      // The covered walk along the main range, and the one before the library.
      {
        name: "south walk", outline: box(545.45, 560.4, S - 0.1, 109.05), roof: scanned([[558.02, -4.53, 106.34, 23.9, 180]], { ...edge, overRake: 0.1 }), walls: stone,
        faces: [{ on: "s", rows: [row(up(terrace), [6.05], loggia({ w: 2.85, h: 2.95, bays: 1, columns: null, deep: 3.2, room: { walls: concrete, ceiling: concrete, floor: concrete, back: [{ at: 1.42, sill: 0.1, put: glassDoors({ w: 2.2, h: 2.7, surround: null, doors: { leaves: 2 } }) }] } })), row(up(terrace), [11.35], loggia({ w: 5.4, h: 2.95, bays: 1, columns: null, deep: 3.2, room: { walls: concrete, ceiling: concrete, floor: concrete, back: [{ at: 2.7, sill: 0.3, put: dark(4.6, 2.4) }] } }))] }],
      },
      {
        name: "library walk", outline: box(545.5, 549.45, 105, south), roof: scanned([[547.5, -4.5, 125, 22.5, 90], [544.28, -4.34, 139.44, 21.9, 180]], edge), walls: stone,
        faces: [
          {
            on: "e",
            rows: walk.map(([bays, at, w]) => row(up(terrace), [at], loggia({
              w, h: 2.95, bays, pier: 0.74, columns: null, deep: 2.9,
              room: { walls: concrete, ceiling: concrete, floor: concrete, back: Array.from({ length: bays }, (_, i) => ({ at: w / 2 + i * (w + 0.74), sill: 0.1, put: dark(w - 0.1, 2.7) })) },
            }))),
          },
          { on: "s", rows: [row(up(terrace), [1.95], loggia({ w: 2.9, h: 2.95, bays: 1, columns: null, deep: 2.2, room: { walls: concrete, ceiling: concrete, floor: concrete } }))] },
        ],
      },
      { name: "library walk, south end", outline: box(542.3, 545.6, 138.4, south), roof: scanned([[544.28, -4.32, 139.44, 21.9, 180]], edge), walls: stone },
      // Scan: a sunk roof between the tile and the library.
      { name: "library walk deck", outline: box(541.6, 545.6, S - 0.1, 138.5), walls: stone, roof: flat({ y: -5.1 }) },
      { name: "low hall", outline: [[523.6, S - 0.1], [543.2, S - 0.1], [543.2, 118.4], [541.7, 118.4], [541.7, 121], [523.6, 121.2]], roof: flat({ y: -4.15, parapet: 0.35, coping: stone, copingHigh: 0.14 }), faces: [{ on: 5, rows: [row(up(-8), [4, 8, 12, 15.5], pane(1.6, 2))] }] },
      {
        // Gemmill Library: a wedge that rises from west to east.
        name: "library", outline: [[540.95, 115.7], [543.1, 126.2], [542.3, 141.3], [538.6, 141.34], [518.14, 134.72], [517.95, 123.54], [523.6, 121.29]], bands: [{ y: up(2.35), high: 0.5, out: 0.05, finish: stone }],
        roof: scanned([[530.49, -1.24, 128.61, 22.7, 270]], { over: 0.3, overRake: 0.1, edge: stone }),
        faces: [
          { on: 1, rows: [row(up(-1.1), [9.6, 13.55], pane(0.9, 2.85)), row(up(-1.1), [11.6], pane(1.5, 2.85, { fill: { kind: "sash", frame: 0.05, lights: [2, 1] } }))] },
          { on: 3, rows: [row(up(-8), [3, 7.2, 11.4, 15.6], pane(1.7, 2.2))] },
          { on: 6, rows: [row(up(-3.6), [4, 9], pane(1.5, 1.9))] },
        ],
      },
      { name: "library parapet", outline: [[538.2, 116.5], [541, 115.62], [543.18, 126.2], [542.38, 141.38], [538.5, 141.38], [538.5, 138.9], [540.3, 138.9], [540.9, 126.4], [539.7, 121.5], [539.7, 117.1], [538.2, 117.55]], foot: 2.7, walls: stone, roof: flat({ y: 3.85, parapet: 0.1, coping: stone, copingHigh: 0.12, copingOut: 0.1 }) },
      {
        name: "library west end", outline: [[507.47, 120.31], [518, 123.54], [518.14, 134.72], [507.66, 138.43]], walls: concrete, roof: flat({ y: -5.9, parapet: 0.3, coping: stone }),
        faces: [{ on: 3, rows: [row(up(-8.5), [9.05], ribbon({ w: 16, h: 2.1, cols: 9, sill: null }))] }, { on: [0, 2], rows: [row(up(-8.5), [5.5], ribbon({ w: 8.6, h: 2.1, cols: 5, sill: null }))] }],
      },
      porch("east porch", 573.15, 582.62, [579.7, -4.15, 102.46, 27.6, 180], -6.42), porch("west porch", 511.15, 518, [514.07, -4.31, 102.7, 22.9, 180], -5.75),
      // The terrace before the walks.
      { name: "terrace", outline: yard, roof: flat({ y: terrace - 0.02 }) },
    ],
    parts: [
      ({ step }) => step(yard, () => terrace), ...covered.floors, ...cloister.floors,
      // The library walk goes on past the yard, 60 cm above the lawn. Nobody steps off there.
      ({ low }) => low(box(549.35, 549.5, 126.6, south)),
      post({ at: [576.13, 579.18, 582.1].flatMap((x) => [[x, 104.85] as const, [x, 101.6] as const]), size: 0.78, from: -11.1, to: -6.4, finish: stone }), post({ at: [511.6, 514.5].flatMap((x) => [[x, 104.45] as const, [x, 101.55] as const]), size: 0.78, from: -9.2, to: -5.73, finish: stone }),
      // Photo: a stone strip runs down the east gable from the end of the spine.
      piers({ line: [E, S, E, N], at: [[7.05, 0.5]], from: -1, to: 5.6, out: 0.05, finish: stone }),
      steps({ at: [552.75, 109.05], faces: "s", wide: 6.4, top: terrace, landing: 3.2, tread: 0.42, riser: 0.15, finish: concrete, cheeks: { wide: 0.5, finish: "sandstoneThin", cap: stone, high: 0.45, level: true }, rails: "sides" }),
      wall({ from: [550.95, 126.5], to: [550.95, 112.6], thick: 0.5, top: -8.35, finish: "sandstoneThin", cap: stone }), wall({ from: [556.5, 112], to: [567.6, 112], thick: 0.5, top: -8.45, finish: "sandstoneThin", cap: stone }),
      plant({ at: [530, 109], y: -4.15, size: [3, 1.3, 2.2], kind: "unit" }), plant({ at: [537, 111], y: -4.15, size: [2, 2, 3.4], kind: "unit" }), plant({ at: [537, 117], y: -4.15, size: [2, 1.6, 2.4], kind: "unit" }),
    ],
  },
  { footprints: ["Mathematics Building"], clearPlanted: [[549, 578, 108, 138], { x: 557, z: 74, r: 4 }] },
  { "south walk": covered.walls, "library walk": cloister.walls, terrace: [] },
);
