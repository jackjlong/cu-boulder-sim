import {
  box, flat, glassDoors, middle, open, plant, punched, ribbon, row, scanned, serviceDoor, storefront, vents,
  type FaceSpec, type Mass, type Opening, type Row,
} from "../kit/index.ts";
import { arcades, framed, legs, mast, openHall, piers, post, tower, type TowerSide } from "./parts/science.ts";

// Duane Physics, 1971, with the George Gamow Tower. Outline: survey way/46371901. Roofs: laser scan, 2020.
// Three solved photographs: DUAN-gamow-b from the west (tower, to 0.1 m), DUAN-gamow from the JILA tower (tower's south and
// west sides, to about 0.4 m) and "Duane Physics Laboratory" from the south-east (the laboratory, to 0.2 m).
// No photograph shows the laboratory's north side. Its windows repeat the south side, which is a guess.

// ---------------------------------------------------------------- Gamow Tower
const towerBox = [248.9, 266.57, 55.92, 73.9] as const;
// Photo from the west: five columns of windows, 18 m of wall. They stand the same way from both ends, so the east repeats them.
const long: TowerSide = {
  columns: [[2.28, 0.86], [4.85, 0.87], [8.99, 0.86], [13.05, 0.87], [15.6, 0.86]],
  panes: [[0.98, 1.26], [3.57, 1.24], [6.92, 2.46], [10.97, 2.52], [14.33, 1.2], [16.88, 1.2]],
  piers: [[0.15, 0.4], [5.49, 0.42], [12.4, 0.42], [17.83, 0.4]],
};
// Photo from the JILA tower: four columns on the south. The north repeats them, which is a guess.
const short: TowerSide = {
  columns: [[2.8, 0.86], [7.6, 0.87], [10.06, 0.87], [14.86, 0.86]],
  panes: [[1.35, 1.55], [4.35, 1.65], [6.4, 1.05], [8.83, 1.1], [11.26, 1.05], [13.31, 1.65], [16.31, 1.55]],
  piers: [[0.15, 0.4], [5.55, 0.34], [12.11, 0.34], [17.51, 0.4]],
};
const shaft = tower({
  name: "Gamow Tower", box: towerBox, soffit: -2.4, first: -1.05, storey: 3.03, count: 9, eave: 29.36, pitch: 25.2,
  window: [0.2, 1.75, 0.12, 0.44], attic: [28.75, 0.2, 0.63], course: 0.45, sides: { n: short, e: long, s: short, w: long },
  house: { box: [254.4, 261.9, 61.6, 68.7], top: 34.25 },
});

/** The tower stands apart from the laboratory, so it is drawn as its own hall. */
export const gamowTower = openHall({
  name: "Gamow Tower",
  floor: -7.65, // scan: ground -7.7 on all sides
  walls: "sandstone",
  masses: [
    ...shaft.masses,
    {
      // Photo: a plain concrete core stands back behind the legs. Its glass is a guess.
      name: "tower lobby", outline: box(253.4, 262.1, 60.4, 77.5), walls: "concrete", roof: open(-2.38),
      faces: [
        { on: "n", rows: [row(0, middle(-1.6, 1.6), glassDoors({ w: 2.2, h: 3, surround: null, doors: { leaf: 2.3 } }))] },
        { on: ["e", "w"], rows: [row(0.5, [3, 6.6], storefront({ w: 2.8, h: 2.7, surround: null }))] },
      ],
    },
    // Scan: a flat link at 4.0 from the tower to the laboratory. The survey marks doors on both of its sides.
    {
      name: "link", outline: box(255.74, 259.68, 73.7, 77.6), walls: "concrete", foot: -2.6, roof: flat({ y: 3.95, parapet: 0.25, coping: "concrete", copingHigh: 0.08 }),
    },
  ],
  parts: [
    ...shaft.parts,
    legs({ box: towerBox, soffit: -2.39, inset: 2.9, reach: 4.75 }),
    mast({ at: [259.6, 66.8], foot: 33.7, top: 46.2, wide: 0.5 }), // photo: 8 m over the roof house in 2020, more in the older view
    mast({ at: [255.6, 63.4], foot: 33.7, top: 42, wide: 0.4 }),
    plant({ at: [258.2, 63.6], y: 33.9, size: [1.6, 1.2, 1.2] }),
  ],
});

// ---------------------------------------------------------------- Laboratory
const floor = -6.05; // scan: -6.1 along the south, -7.7 on the north
const up = (y: number) => y - floor;
const concrete = "concrete" as const;
const roofEdge = { over: 0.3, overRake: 0.08, edge: "metal" } as const;

const light = (w: number, h: number): Opening => framed(w, h, { surround: { finish: concrete, wide: 0.2, out: 0.05, foot: true }, fill: { kind: "sash", frame: 0.05, lights: [1, 2] } });
/** Two narrow lights either side of a concrete upright. */
const twins = (sill: number, us: readonly number[], h: number, apart = 0.56): Row => row(sill, us.flatMap((u) => [u - apart, u + apart]), light(0.62, h));
const slit = framed(0.36, 3, { surround: null, deep: 0.3 });
const course = (y0: number, y1: number) => ({ y: up(y0), high: y1 - y0, out: 0.05, finish: concrete });

// The upper storey, along x from 273 to 322.46. Photo: pairs about 7 m apart and one light at each end.
const west = 273, east = 322.46, wide = east - west;
const pairs = [280.7, 287.4, 293.9, 300.2, 307.65, 315.1].map((x) => x - west);
const mirrored = (us: readonly number[], length: number) => us.map((u) => length - u);

const front: FaceSpec = {
  on: "s",
  rows: [
    twins(up(4.2), pairs, 1.85),
    row(up(4.2), [0.72, wide - 0.72], light(0.62, 1.85)),
    row(up(2.72), [288.9, 301.95, 309.4].map((x) => x - west), ribbon({ w: 2.8, h: 0.62, cols: 3, surround: { finish: concrete, wide: 0.1, out: 0.05, foot: true }, sill: null })),
  ],
  bands: [course(1.9, 2.5), course(3.5, 4.0), course(6.25, 6.95)],
};

/** A bay of the south hall: dark glass from the paving to the concrete fascia, with a rail at waist height. */
const glassBay = (w: number, cols: number): Opening => storefront({ w, h: 2.3, deep: 0.3, cols, surround: null, sill: null, fill: { kind: "sash", frame: 0.05, transom: 0.62 } });
const recess = (w: number, deep: number, door: number): Opening => ({
  w, h: 2.35, surround: null,
  fill: { kind: "room", deep, walls: "boards", ceiling: concrete, floor: concrete, back: [{ at: door, put: glassDoors({ w: 1.9, h: 2.25, surround: null, deep: 0.1, doors: { leaf: 2.15 } }) }] },
});
const southHall = 280.77;
const at = (x0: number, x1: number) => (x0 + x1) / 2 - southHall;

/** The open recesses of the south hall, with doors at their backs. */
const recesses = arcades({ box: [southHall, east, 90.5, 102.43], on: "s", runs: ([[288.5, 293.6, 2.6], [299.85, 301.85, 1.8], [308.5, 313.9, 2.6], [320.2, 321.75, 1.8]] as const).map(([a, b, deep]) => ({ mid: (a + b) / 2, w: b - a, deep, sill: floor + 0.02 })) });

export const duane = openHall(
  {
    name: "Duane Physics",
    floor,
    walls: "sandstone",
    masses: [
      {
        name: "laboratory, south", outline: box(west, east, 84.6, 91), bases: [{ to: up(-3.9), finish: "sandstone" }],
        roof: scanned([[297.78, 8.12, 88.27, 23.2, 180]], roofEdge),
        faces: [
          front,
          // Photo: smooth concrete up here, and stone only on the end of the low hall.
          { on: "e", walls: concrete, rows: [row(up(-0.4), [0.9, 4.2], slit), row(up(-4.4), [0.9, 2.6, 4.2], slit)], bands: [course(3.4, 4.1), course(-3.95, -3.35)] },
          { on: "w", rows: [], bands: [course(3.5, 4), course(6.25, 6.9)] },
        ],
      },
      // Scan: a sunk deck at 8.4 behind a concrete parapet at 10.1, then the plant floor's roof at 11.4.
      { name: "south parapet", outline: box(west, east, 84.35, 84.75), foot: 8.2, walls: concrete, roof: flat({ y: 10.02, parapet: 0.08, coping: concrete, copingHigh: 0.06, copingOut: 0.02 }) },
      { name: "sunk deck", outline: box(west, east, 79.6, 84.8), roof: flat({ y: 8.4 }), faces: [{ on: "e", rows: [], walls: concrete }] },
      {
        name: "plant floor", outline: box(west, east + 0.35, 72.3, 80.1), roof: flat({ y: 11.42, parapet: 0.38, coping: concrete, copingHigh: 0.08, copingOut: 0.02 }),
        faces: [
          { on: "s", rows: [], walls: concrete },
          // Photo: a deep concrete upright runs the full height where the sunk deck ends, with slits beyond it.
          { on: "e", rows: [row(up(5.2), [3.6, 5.6], framed(0.36, 2.4, { surround: null })), row([up(-0.4), up(-4.4)], [3.6, 5.6], slit)], bands: [course(3.4, 4.1), course(-3.95, -3.35), course(8.2, 8.7)] },
        ],
      },
      { name: "stair head", outline: box(272.46, 277.2, 71, 77.5), roof: scanned([[274.87, 13.14, 74.47, 23.4, 0]], { ...roofEdge, over: 0.1 }), faces: [{ on: "n", rows: [row([up(-2.6), up(1.4), up(5.4), up(9)], middle(), light(0.62, 1.85))] }] },
      {
        name: "laboratory, north", outline: [[275.5, 68.59], [280.03, 68.59], [280.03, 66.61], [285.4, 66.6], [285.4, 68.55], [318.4, 68.55], [318.4, 72.6], [275.5, 72.6]],
        roof: scanned([[295.97, 8.65, 69.9, 22.7, 0]], roofEdge),
        faces: [
          { on: 0, rows: [row(up(4.6), middle(), light(0.62, 1.85)), row(up(-7.65), middle(), glassDoors({ w: 2, h: 2.9, surround: { finish: concrete, wide: 0.2, out: 0.05 } }))], bands: [course(3.5, 4)] },
          { on: 2, rows: [row([up(-3.9), up(0.2), up(4.3)], middle(-1.3, 1.3), light(0.62, 1.85))], bands: [course(3.4, 3.9), course(-0.8, -0.3)] },
          { on: 4, rows: [twins(up(5.1), [3.6, 10.2, 16.8, 23.4, 30], 1.85)], bands: [course(7.2, 7.9)] },
        ],
      },
      {
        name: "laboratory, north aisle", outline: box(284.07, 319, 65.6, 69), roof: scanned([[300.48, 4.17, 67.29, 20, 0]], roofEdge),
        faces: [{ on: "n", rows: [twins(up(0.6), mirrored([3.6, 10.2, 16.8, 23.4, 30], 34.93), 1.85), twins(up(-3.4), mirrored([3.6, 10.2, 16.8, 23.4, 30], 34.93), 1.85), row(up(-6.9), [2.4, 9, 15.6, 22.2, 28.8], punched({ w: 1.6, h: 1.2, surround: { finish: concrete, wide: 0.15 }, sill: null }))], bands: [course(-0.6, -0.1), course(-4.6, -4.1), course(3, 3.5)] }],
      },
      {
        name: "north-east tower", outline: box(318.2, east, 65.6, 72.7), roof: scanned([[320.75, 11.2, 70.15, 22.2, 0]], roofEdge),
        faces: [
          { on: "n", rows: [row([up(-3.4), up(0.6), up(5.6)], middle(), light(0.8, 1.85))], bands: [course(-0.6, -0.1), course(4, 4.5), course(8.4, 9)] },
          { on: "e", rows: [row([up(-4.4), up(-0.4), up(5.2)], [2.2, 4.8], slit), row(up(-7.7), [1], serviceDoor())], bands: [course(3.4, 4.1), course(-3.95, -3.35)] },
        ],
      },
      // The low hall along the lawn. Photo: concrete uprights, glass bays and two open recesses under one deep tile slope.
      {
        name: "south hall", outline: box(southHall, east, 90.5, 102.43), walls: concrete,
        roof: scanned([[301.62, -0.5, 97.14, 23.3, 180]], { over: 0.35, overRake: 0.25, edge: concrete, pipes: [[2, 4.55], [2, 34.9]] }),
        faces: [
          {
            on: "s",
            rows: [
              row(0.02, at(280.95, 285.15), glassBay(4.2, 4)), row(0.02, at(285.55, 288.2), glassBay(2.65, 2)),
              row(0.02, at(288.5, 293.6), recess(5.1, 2.6, 1.3)), row(0.02, at(293.85, 294.95), glassBay(1.1, 1)),
              row(0.02, at(295.45, 299.25), glassBay(3.8, 4)), row(0.02, at(299.85, 301.85), recess(2, 1.8, 1)),
              row(0.02, at(302.2, 306.15), glassBay(3.95, 4)), row(0.02, at(306.6, 308.2), glassBay(1.6, 1)),
              row(0.02, at(308.5, 313.9), recess(5.4, 2.6, 1.3)), row(0.02, at(314.2, 315.6), glassBay(1.4, 1)),
              row(0.02, at(315.98, 319.85), glassBay(3.87, 4)), row(0.02, at(320.2, 321.75), recess(1.55, 1.8, 0.78)),
            ],
          },
          { on: "e", rows: [], walls: "sandstone", bands: [course(-3.95, -3.35)] },
          { on: "w", rows: [row(0, [8], glassDoors({ w: 2, h: 2.6, surround: null }))], walls: "sandstone" },
        ],
      },
      // The link west to the D-Wing: a storey on columns under a tile slope, and a taller range behind it.
      {
        name: "arcade storey", outline: box(243.91, 273.1, 87.2, 90.97), foot: -1.16, soffit: concrete, walls: "sandstone",
        roof: scanned([[257.84, 3.69, 89.44, 23.5, 180]], roofEdge), bases: [{ to: up(-0.85), finish: concrete, out: 0.05 }],
        faces: [{
          on: "s",
          rows: [row(up(0.62), [1.25, 8.8, 16.35, 23.95], light(1.15, 1.5)), twins(up(0.62), [5, 12.55, 20.1, 27.4], 1.5, 0.5)],
          bands: [course(-0.1, 0.42), course(2.35, 3)],
        }],
      },
      {
        name: "arcade back", outline: box(243.91, 273.1, 81.2, 87.6), walls: "sandstone", roof: scanned([[257.86, 7.72, 85.38, 21.8, 180]], roofEdge),
        faces: [{
          on: "s", bands: [course(4.4, 4.75), course(6.45, 6.95)], bases: [{ to: 1.9, finish: concrete, out: 0.12 }],
          rows: [row(1.95, [7.2, 9.7, 14.6, 17.2, 22.2, 24.8], framed(0.6, 2.6, { surround: null })), row(0, [2.2], glassDoors({ w: 1.9, h: 2.6, surround: null }))],
        }],
      },
      { name: "range parapets", outline: box(243.91, 273.1, 81.05, 83.35), foot: 7.9, walls: concrete, roof: flat({ y: 8.75, parapet: 0.8, wall: 0.25, coping: concrete, copingHigh: 0.06, copingOut: 0.02 }) },
      {
        name: "range, north", outline: box(243.91, 273.1, 76.95, 82), walls: "sandstone", roof: scanned([[258.18, 7.82, 78.98, 22.4, 0]], roofEdge),
        faces: [{
          on: "n", bands: [course(6.3, 6.85), course(3.5, 3.95), course(-0.6, -0.1)],
          rows: [twins(up(4.4), [3.6, 9.4, 21, 26], 1.75, 0.5), twins(up(0.6), [3.6, 9.4, 21, 26], 1.75, 0.5), twins(up(-3.6), [3.6, 9.4, 21, 26], 1.75, 0.5)],
        }],
      },
      { name: "porch roof west", outline: box(247.6, 255.8, 75.9, 77.1), foot: 4.2, walls: concrete, roof: flat({ y: 4.6 }), far: false },
    ].map((mass) => mass as Mass),
    parts: [
      ...recesses.floors,
      piers({ line: [west, 91, east, 91], at: [[0.15, 0.4], ...pairs.map((u) => [u, 0.45] as const), [wide - 0.15, 0.4]], from: 2.4, to: 6.4 }),
      piers({ line: [243.91, 90.97, 273, 90.97], at: [[0.2, 0.42], ...[5, 12.55, 20.1, 27.4].map((u) => [u, 0.42] as const)], from: -1.1, to: 2.5 }),
      piers({ line: [243.91, 87.6, 273, 87.6], at: [5, 12.55, 20.1, 27.4].map((u) => [u, 0.35] as const), from: 4.6, to: 6.6 }),
      // Photo: the upright at the end of the plant floor stands about half a metre proud and rises past the roof.
      piers({ line: [east + 0.35, 81, east + 0.35, 76.6], at: [[2.2, 3.6]], from: -7.9, to: 12.25, out: 0.45 }),
      post({ at: [244.15, 248.9, 256.46, 264.01, 271.3].map((x) => [x, 90.7] as const), size: 0.48, from: -6.6, to: -1.1 }),
      vents({ at: [[304, 77]], y: 11.4, high: 1.9, radius: 0.28, finish: "steel" }),
      vents({ at: [[285, 82], [297, 82.4], [311, 82]], y: 8.4, high: 0.9, radius: 0.16, finish: "steel" }),
      plant({ at: [283, 75], y: 11.4, size: [3.4, 0.75, 2.4] }), plant({ at: [299, 81.8], y: 8.4, size: [5, 0.9, 1.6] }),
      plant({ at: [258, 82.2], y: 8.75, size: [4, 0.9, 1.2] }),
    ],
  },
  { footprints: ["Duane Physics and Astrophysics"], clear: [[244, 268, 38, 56]], clearPlanted: [[280, 323, 102, 111.5], { x: 277.5, z: 65, r: 3.5 }, { x: 275, z: 100, r: 2 }, { x: 248, z: 93.5, r: 2.5 }] },
  { "south hall": recesses.walls },
);
