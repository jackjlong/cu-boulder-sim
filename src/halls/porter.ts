import { box, flat, glassDoors, loggia, plant, ribbon, row, scanned, serviceDoor, storefront, turnedShaft, type Opening, type Part, type Row } from "../kit/index.ts";
import { arcades, framed, openHall, piers } from "./parts/science.ts";

// Porter Biosciences. Outline: survey way/28828203. Roofs: laser scan, 2020.
// Photographs, both weak: "Pathway between Carlson Gymnasium and Porter Biosciences" for the make-up of a bay on the north side
// (open walk behind square columns, deep concrete bands, stone with narrow windows), and MUEN-from-above for the top of the
// south side (rows of narrow lights in concrete, white tanks on the roof).
// Guesses: bay widths and window heights, which follow Muenzinger next door, and everything else at street level.

const floor = -6.65;
const up = (y: number) => y - floor;
const concrete = "concrete" as const;
const band = (y0: number, y1: number, out = 0.06) => ({ y: up(y0), high: y1 - y0, out, finish: concrete });
const edge = { over: 0.42, overRake: 0.06, edge: "metal" } as const;
const slit = (w: number, h: number): Opening => framed(w, h, { surround: { finish: concrete, wide: 0.12, out: 0.04, foot: true }, sill: { finish: concrete, high: 0.22, out: 0.14, horn: 0.06 } });
const bays = (long: number, n: number) => Array.from({ length: n }, (_, i) => (i * long) / n);
/** Five narrow lights in one concrete frame. */
const comb = (n = 5): Opening => framed(n * 0.75, 2, { cols: n, stone: 0.3, surround: { finish: concrete, wide: 0.12, out: 0.04, foot: true } });
const southRows = (long: number, feet: readonly number[]): Row[] => [row(feet.map(up), Array.from({ length: Math.floor(long / 5.2) }, (_, i) => 2.9 + i * 5.2).filter((u) => u < long - 2), comb())];

const east = 38.75, west = 39.5;
const storeys = [-1.55, 2.3, 6.15];
const north = (long: number, n: number, feet: readonly number[]): Row[] => [
  row(feet.map(up), bays(long, n).flatMap((u) => [u + 2.35, u + 5.6]), slit(0.62, 2.25)),
  row(up(10), bays(long, n).flatMap((u) => [u + long / n * 0.28, u + long / n * 0.76]), ribbon({ w: (long / n) * 0.42, h: 0.8, cols: 2, deep: 0.22, surround: null, sill: null })),
];

const tank = (x: number, z: number): Part => ({ sink }) => { turnedShaft(sink, "limestone", [x, 18.6, z], [[0, 1.35], [3.3, 1.35], [3.45, 1.2], [3.45, 0]], sink.far ? 6 : 20); };

/** The covered walk along the north side. */
const walk = arcades({ box: [172.4, 211.15, -36.65, -28.7], on: "n", proud: 0.38, runs: [{ mid: (172.4 + 211.15) / 2, w: 7.15, bays: 5, pier: 0.6, deep: 2.6, sill: floor + 0.02 }] });

export const porter = openHall(
  {
    name: "Porter Biosciences", floor, walls: "sandstone",
    masses: [
      {
        name: "east range", outline: box(172.4, 211.15, -36.65, -28.7), roof: scanned([[191.68, 12.78, -32.67, 23.4, 0]], edge),
        bands: [band(8.45, 9.95), band(4.6, 6.1), band(0.75, 2.25), band(-3.45, -1.6)],
        faces: [
          {
            on: "n",
            rows: [...north(east, 5, storeys), row(0.02, [east / 2], loggia({
              w: 7.15, h: 3.2, bays: 5, pier: 0.6, columns: null, deep: 2.6,
              room: { walls: "sandstone", ceiling: concrete, floor: concrete, back: [
                ...[0, 1, 3, 4].map((i) => ({ at: 3.6 + i * 7.75, sill: 0.95, put: storefront({ w: 5.4, h: 1.75, cols: 4 }) })), { at: 19.1, put: glassDoors({ w: 2, h: 2.6, surround: null }) },
              ] },
            }))],
          },
          { on: ["e", "w", "s"], rows: [] },
        ],
      },
      { name: "east plant floor", outline: box(172.4, 211.1, -28.8, -25.1), walls: concrete, roof: flat({ y: 13.95, parapet: 0.3, coping: concrete }) },
      { name: "east plant screen", outline: box(172.4, 205.3, -28.6, -27.2), foot: 13, walls: "metal", roof: flat({ y: 15.75 }) },
      // Scan: a plant room and a stair head at the east end, against Gold.
      { name: "east plant room", outline: box(205.2, 211.1, -28.5, -25.3), foot: 13, walls: concrete, roof: flat({ y: 14.95, parapet: 0.75, coping: concrete }) },
      { name: "east stair head", outline: box(207.6, 211.1, -25.35, -22.6), foot: 8.9, walls: concrete, roof: flat({ y: 15.05, parapet: 0.7, coping: concrete }) },
      { name: "east stair head, south", outline: box(207.6, 211.12, -22.7, -18.06), foot: 8.9, walls: concrete, roof: flat({ y: 12.9, parapet: 1.1, coping: concrete }) },
      { name: "east lift house", outline: box(198.4, 205.3, -28.3, -25.4), foot: 13.5, walls: concrete, roof: flat({ y: 18.75, parapet: 0.2, coping: concrete }) },
      { name: "south range", outline: box(172.4, 211.15, -25.2, -18.02), roof: flat({ y: 8.95, parapet: 0.95, coping: concrete }), bands: [band(8.6, 9.9), band(4.6, 6.1), band(0.75, 2.25), band(-3.45, -1.6)], faces: [{ on: "s", rows: [...southRows(38.7, [6.2, 2.35, -1.5]), row(up(-6.5), [6, 31], serviceDoor({ w: 1.8, doors: { leaves: 2 } })), row(up(-5.8), [13, 20], framed(3, 1.9))] }] },
      {
        name: "north-east corner", outline: [[211.1, -36.6], [212.6, -36.6], [212.6, -31.7], [217.67, -31.7], [217.67, -28.85], [211.1, -28.85]], roof: scanned([[213.73, 13.64, -31.34, 23.3, 0]], edge), walls: "sandstoneRose",
      },
      // The middle: a high block between the ranges.
      { name: "middle tower", outline: box(158.5, 161.9, -39.6, -20.6), walls: concrete, roof: flat({ y: 16.45, parapet: 0.5, coping: concrete }), faces: [{ on: ["n", "s"], rows: [row([up(9.9), up(6.05), up(2.2), up(-1.65)], [1.7], slit(0.9, 2))] }] },
      { name: "entrance", outline: box(161.8, 164.4, -36.45, -30.8), roof: scanned([[163.17, 13.02, -34.53, 22.5, 0]], { ...edge, over: 0.25 }), faces: [{ on: "n", rows: [row(up(-6.35), [1.3], glassDoors({ w: 1.8, h: 2.7, surround: null })), row([up(6.15), up(2.3), up(-1.55)], [1.3], slit(1, 2.2))] }] },
      { name: "middle block", outline: box(164.2, 172.5, -36.7, -24.5), walls: concrete, bases: [{ to: up(12.6), finish: "sandstone" }], bands: [band(8.45, 9.95), band(4.6, 6.1), band(0.75, 2.25)], roof: flat({ y: 16.2, parapet: 0.35, coping: concrete }), faces: [{ on: "n", rows: [row([up(6.15), up(2.3), up(-1.55)], [2.4, 5.8], slit(0.62, 2.25))] }] },
      { name: "middle deck", outline: box(161.8, 164.3, -31, -24.3), roof: flat({ y: 14.4 }) },
      { name: "middle, south", outline: box(161.8, 172.3, -24.7, -20.95), roof: scanned([[166.75, 13.58, -22.35, 23.4, 180]], edge), bands: [band(8.45, 9.95), band(4.6, 6.1), band(0.75, 2.25)], faces: [{ on: "s", rows: southRows(10.5, [10, 6.2, 2.35, -1.5]) }] },
      // West range, higher on the slope.
      {
        name: "west range", outline: box(119.1, 158.6, -39.52, -31.3), roof: scanned([[137.93, 14.02, -35.32, 23.3, 0]], edge), bands: [band(8.45, 9.95), band(4.6, 6.1), band(0.75, 2.25)],
        faces: [
          { on: "n", rows: [...north(west, 5, [2.3, 6.15]), row(up(-1.7), bays(west, 5).map((u) => u + 3.9).slice(0, 5), storefront({ w: 4.2, h: 1.9, cols: 4, surround: { finish: concrete, wide: 0.2, out: 0.05, foot: true } })), row(up(-3.15), [38.55], glassDoors({ w: 0.95, h: 2.6, surround: null }))] },
          { on: "w", rows: [row([up(6.15), up(2.3), up(-1.55)], [4.1], slit(1, 2.2))] },
        ],
      },
      {
        name: "west block", outline: box(121.86, 158.6, -23.8, -20.55), walls: concrete, roof: scanned([[142.05, 17.71, -21.96, 20.1, 180]], { ...edge, over: 0.35 }),
        faces: [{ on: "s", rows: southRows(36.7, [13.6, 9.75, 5.9, 2.05, -1.8]), bases: [{ to: up(12.4), finish: "sandstone" }], bands: [band(8.2, 9.2), band(4.4, 5.4), band(0.5, 1.5)] }],
      },
      { name: "west deck", outline: box(121.86, 158.6, -31.4, -23.7), walls: concrete, bases: [{ to: up(12.4), finish: "sandstone" }], roof: flat({ y: 18.55, parapet: 0.12, coping: concrete }) },
      { name: "west stair", outline: box(118.6, 122, -29, -24.1), bases: [{ to: up(12.4), finish: "sandstone" }], walls: concrete, roof: flat({ y: 17.3, parapet: 0.3, coping: concrete }), faces: [{ on: "w", rows: [row([up(10), up(6.15), up(2.3), up(-1.55)], [2.45], slit(0.9, 2))] }] },
    ],
    parts: [
      ...walk.floors,
      piers({ line: [211.15, -36.65, 172.4, -36.65], at: [0.32, 7.75, 15.5, 23.25, 31, 38.45].map((u) => [u, 0.6] as const), from: -6.9, to: 10.6, out: 0.38 }),
      piers({ line: [158.6, -39.52, 119.1, -39.52], at: [0.32, 7.9, 15.8, 23.7, 31.6, 39.2].map((u) => [u, 0.6] as const), from: -6.6, to: 11.8, out: 0.38 }),
      ...[140.9, 143.9, 146.9, 149.9].map((x) => tank(x, -25.6)),
      plant({ at: [128, -27], y: 18.6, size: [4, 1.6, 2.6], kind: "unit" }), plant({ at: [185, -21.5], y: 8.95, size: [4, 1.5, 2.6], kind: "unit" }), plant({ at: [198, -21.5], y: 8.95, size: [2.4, 1.1, 2] }),
    ],
  },
  { footprints: ["Porter Biosciences"], clear: [[139, 150, -62, -40]], clearPlanted: [{ x: 191.7, z: -42, r: 3 }, { x: 179, z: -14, r: 3 }, { x: 203, z: -14.5, r: 4.8 }, { x: 163, z: -42, r: 4.5 }, { x: 119, z: -42, r: 3 }] },
  { "east range": walk.walls },
);
