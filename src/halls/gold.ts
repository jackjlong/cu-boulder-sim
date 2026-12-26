import { box, flat, hallSite, plant, punched, row, scanned, serviceDoor, vents, wall, type FaceSpec, type Opening, type Part, type Row } from "../kit/index.ts";
import { framed, piers, post } from "./parts/science.ts";

// Gold Biosciences, on the plaza at Colorado Avenue. Outline: survey way/206450882. Roofs: laser scan, 2020.
// Two solved photographs: GOLD-gold-cu for the east front (to 0.1 m) and MUEN-from-above for the south gable (to 0.3 m).
// Guesses: the west side in the court, and the north side.

const floor = -7.15; // scan: plaza
const up = (y: number) => y - floor;
const concrete = "concrete" as const;
const band = (y0: number, y1: number, out = 0.05) => ({ y: up(y0), high: y1 - y0, out, finish: concrete });
const edge = { over: 0.35, overRake: 0.1, edge: "metal" } as const;
const pane = (w: number, h: number, wide = 0.17): Opening => punched({ w, h, deep: 0.26, surround: { finish: concrete, wide, out: 0.03, foot: true }, sill: null, lintel: null, fill: { kind: "sash", frame: 0.055, lights: [1, 1] } });
const hole = (w: number, h: number, deep: number, more: Partial<Opening> = {}): Opening => ({ w, h, surround: null, fill: { kind: "room", deep, walls: concrete, ceiling: concrete, floor: concrete }, ...more });

// Photo: thirteen windows, 3.12 m apart from 5 m, in three rows, and eleven large ones in a concrete frame above.
const thirteen = Array.from({ length: 13 }, (_, i) => 4.97 + i * 3.12);
const eleven = Array.from({ length: 11 }, (_, i) => 8.05 + i * 3.1);
const large = framed(2.16, 2.15, { surround: null, sill: null, deep: 0.45, fill: { kind: "sash", frame: 0.07, lights: [1, 1], transom: 0.24, upper: [3, 1] } });

const east: FaceSpec = {
  on: "e",
  rows: [
    row([up(6.15), up(2.35), up(-1.45)], thirteen, pane(1.2, 1.63)),
    row(up(10.5), [thirteen[0], thirteen[12]], pane(1.1, 1.05)),
    row(up(9.97), eleven, large),
    row(up(-6.3), thirteen.slice(0, 9), pane(1.25, 2.2, 0.02)),
    // The way through to the court behind, under a flat arch, and the open corner beyond it.
    row(0.02, [35.5], hole(4.9, 4.7, 5, { head: "segment", rise: 0.5, surround: { finish: concrete, wide: 0.12, out: 0.04 } })),
    row(0.02, [42.6, 45.3], hole(2.1, 3.65, 3)),
  ],
  bases: [{ to: up(-2.44), finish: concrete, out: 0.06 }],
  bands: [band(13.25, 14.1), band(9.4, 9.96)],
};
const gableRows: Row[] = [
  row(up(9.46), [2.27, 4.97], pane(1.42, 2.15, 0.02)),
  row([up(4.25), up(0.35), up(-3.55)], [4.65], pane(1.45, 2.3, 0.1)),
  row([up(9.36), up(4.5), up(0.6), up(-3.3)], [8.2], pane(1.35, 2.2)),
];

/** The lantern boxes on the ridge. Scan: they stand turned by half a right angle. */
const lantern = (z: number) => ({ name: "lantern " + z, outline: [[225, z + 0.5], [227.9, z - 2.2], [231, z - 0.4], [228.2, z + 2.3]] as const, foot: 15.5, walls: concrete, roof: flat({ y: 19.5, parapet: 0.06, coping: concrete, copingHigh: 0.05 }) });

export const gold = hallSite(
  {
    name: "Gold Biosciences", floor, walls: "sandstoneRose",
    masses: [
      {
        name: "east range", outline: box(219.96, 235.54, -15.3, 31.55), roof: scanned([[223.15, 16.81, 7.8, 23.4, 270], [231.98, 16.83, 9.09, 23.6, 90]], edge),
        faces: [east, { on: "s", rows: gableRows, bands: [band(-7.4, -5.2)] }, { on: "n", rows: [], bands: [band(13.25, 14.1)] }, { on: "w", rows: [], walls: concrete }],
      },
      ...[-6.9, -1.3, 5.6, 10.9, 17.7, 23.2].map(lantern),
      { name: "joint", outline: box(218, 235.38, -18.1, -15.2), roof: flat({ y: 12.6, parapet: 0.25, coping: concrete }), faces: [{ on: "e", rows: [row(0.02, [1.45], hole(1.9, 3.65, 3)), row(up(10.3), [0.9], pane(0.7, 1.05))], bands: [band(7.5, 8.35), band(3.65, 4.5), band(-0.2, 0.6)], bases: [{ to: up(-2.44), finish: concrete }] }] },
      // The north end on the plaza: a concrete gable with three open bays at the top.
      {
        name: "north pavilion", outline: box(227.4, 236, -28.9, -18), walls: concrete, roof: scanned([[232.02, 14.51, -25.65, 23.3, 0], [231.47, 14.57, -20.59, 23.5, 180]], { ...edge, over: 0.2, overRake: 0.1 }),
        faces: [
          {
            on: "e",
            rows: [
              row(up(10.2), [2.9, 9.1], hole(1.65, 2, 1.4)), row(up(10.2), [6], hole(2.3, 2, 1.4)),
              row([up(5.55), up(1.7), up(-2.15)], [3.15, 9.2], framed(1.6, 2.28, { surround: null })),
              row(0.02, [1.9, 5.45, 9], hole(2.7, 3.3, 3.2)),
            ],
          },
          { on: "n", rows: [row([up(9.6), up(5.55), up(1.7), up(-2.15), up(-6)], [2.6, 6], framed(1.5, 2.1, { surround: null }))] },
          { on: "s", rows: [], walls: "sandstoneRose" },
        ],
      },
      {
        name: "north block", outline: box(219.4, 227.6, -28.86, -18), roof: scanned([[225.25, 17.89, -23.46, 23, 90], [221.43, 17.93, -23.1, 22.9, 270]], edge),
        faces: [{ on: "n", rows: [row([up(13.6), up(9.6), up(5.55), up(1.7), up(-2.15), up(-6)], [2.3, 5.9], pane(1.2, 1.7))], bands: [band(12.2, 12.9), band(-2.7, -2.2)] }, { on: "e", rows: [] }],
      },
      { name: "north-west block", outline: box(211.17, 219.5, -28.85, -18), walls: concrete, roof: flat({ y: 17.65, parapet: 0.35, coping: concrete }), faces: [{ on: "n", rows: [row([up(9.6), up(5.55), up(1.7), up(-2.15)], [2.4, 5.6], pane(1.2, 1.7)), row(up(-6.45), [4], serviceDoor())] }] },
      // West side: an open plant court behind a tall concrete screen.
      {
        name: "west range", outline: box(211.25, 220, -18.1, 16.4), walls: concrete, roof: flat({ y: 12.8 }),
        faces: [{ on: "w", rows: [row([up(8.2), up(4.3), up(0.4), up(-3.5)], [3, 6.2, 9.4, 12.6, 15.8, 19, 22.2, 25.4, 28.6], pane(1.2, 1.7, 0.02))] }],
      },
      { name: "west screen", outline: box(211.25, 212.3, -18.1, 16.4), foot: 12.4, walls: concrete, roof: flat({ y: 18.05, parapet: 0.08, coping: concrete }) },
      ...([[213, 219.6, -14.4, -9.9, 18.7], [213.2, 219.4, -8, -3.2, 17.25], [213.2, 219.8, -2, 3, 17.25]] as const).map(([w, e, n, s, y]) => ({ name: "plant room " + n, outline: box(w, e, n, s), foot: 12.5, walls: "metal" as const, roof: flat({ y }) })),
      { name: "lift house", outline: box(211.3, 218.5, 16.2, 21.15), walls: concrete, roof: flat({ y: 20.7, parapet: 0.42, coping: concrete }) },
      { name: "lift house court", outline: box(211.3, 220, 21, 26.4), walls: concrete, roof: flat({ y: 15.9, parapet: 2.2, coping: concrete }) },
      {
        name: "south-west corner", outline: box(211.36, 220, 26.2, 29.95), roof: scanned([[214.81, 14.31, 28.66, 22.8, 180]], edge),
        faces: [{ on: "s", rows: [row([up(10.42), up(5.92), up(2.05), up(-1.95)], [0.95], pane(0.8, 0.95)), row(0.02, [4.4], hole(7, 2.9, 5))], bands: [band(12.6, 13.4), band(7.45, 8.6), band(3.6, 4.7), band(-0.25, 0.85), band(-4.1, -3)] }],
      },
    ],
    parts: [
      // Photo: the concrete frame of the top floor, with a bracket under the eave over each upright.
      piers({ line: [235.54, 31.55, 235.54, -15.3], at: [6.5, ...eleven.map((u) => u + 1.55)].map((u) => [u, 0.92] as const), from: 9.96, to: 13.25, out: 0.12 }),
      piers({ line: [235.54, 31.55, 235.54, -15.3], at: eleven.map((u) => [u, 2.18] as const), from: 12.13, to: 13.25, out: 0.05 }),
      piers({ line: [235.54, 31.55, 235.54, -15.3], at: [[23.55, 35.2]], from: 14.1, to: 15.1, out: 0.05 }),
      piers({ line: [235.54, 31.55, 235.54, -15.3], at: [6.5, ...eleven.map((u) => u + 1.55)].map((u) => [u, 0.95] as const), from: 14.12, to: 14.75, out: 0.34 }),
      // The concrete bay on the south gable.
      ((site) => { for (const [u0, u1, y0, y1] of [[0.3, 1.52, 9.46, 11.63], [3.02, 4.22, 9.46, 11.63], [5.72, 6.25, 9.46, 11.63], [0.3, 6.25, 11.63, 12.35], [0.3, 6.25, 8.9, 9.46]] as const) piers({ line: [219.96, 31.55, 235.54, 31.55], at: [[(u0 + u1) / 2, u1 - u0]], from: y0, to: y1, out: 0.06 })(site); }) satisfies Part,
      ((site) => { for (const [u0, u1, y0, y1] of [[0.02, 3.8, -7.4, 8.95], [5.5, 6.25, -7.4, 8.95], [3.8, 5.5, 6.65, 8.95], [3.8, 5.5, 2.75, 4.15], [3.8, 5.5, -1.15, 0.25], [3.8, 5.5, -7.4, -3.65]] as const) piers({ line: [219.96, 31.55, 235.54, 31.55], at: [[(u0 + u1) / 2, u1 - u0]], from: y0, to: y1, out: 0.3 })(site); }) satisfies Part,
      post({ at: [[235.7, -21.6], [235.7, -25.2]], size: 0.7, from: -7.3, to: -3.8, solid: false }),
      // Benches along the foot of the front.
      ...([[23, 28], [15.8, 21], [7, 12]] as const).map(([a, b]) => wall({ from: [235.95, b], to: [235.95, a], thick: 0.6, top: -6.72, finish: concrete })),
      plant({ at: [224, -5], y: 12.9, size: [1, 0.4, 1] }), vents({ at: [[215, 6], [217, 8], [215, 10]], y: 12.8, high: 1.8, radius: 0.28, finish: "steel" }), plant({ at: [215.6, 13], y: 12.8, size: [3, 1.6, 2.4], kind: "unit" }), plant({ at: [215, -23], y: 17.65, size: [4, 1.3, 3], kind: "unit" }),
    ],
  },
  { footprints: ["Gold Biosciences Building"] },
);
