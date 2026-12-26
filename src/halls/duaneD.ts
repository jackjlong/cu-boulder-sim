import {
  box, flat, glassDoors, plant, row, scanned, serviceDoor, steps, vents, wall,
  type FaceSpec, type Opening, type Row,
} from "../kit/index.ts";
import { bare, framed, observatory, openHall, piers, post } from "./parts/science.ts";

// Duane D-Wing, with a small observatory on its roof. Outline: survey way/46371891. Roofs: laser scan, 2020.
// Three solved photographs: "Duane Physics Laboratory" from the south-east (south and east sides, to 0.3 m), DUAN-gamow-b
// from the west (north side, to 0.4 m) and DUAN-gamow from the JILA tower (roofs and the observatory, to 0.4 m).
// Guesses: the west side, the back of the south porch, and the windows of the south side that trees hide.

const floor = -3.9; // scan: the terrace before the porch
const up = (y: number) => y - floor;
const concrete = "concrete" as const;
const band = (y0: number, y1: number) => ({ y: up(y0), high: y1 - y0, out: 0.05, finish: concrete });
const edge = { over: 0.4, overRake: 0.08, edge: "metal" } as const;
const slit = (h: number, w = 0.52, more: Partial<Opening> = {}) => framed(w, h, more);

// Photo from the west. Narrow lights on the ground floor, then pairs and wide windows by turns, then narrow ones under the eave.
const northWest = (long: number): Row[] => {
  // Metres from the west end, turned to places from the left as seen from the north.
  const at = (list: readonly number[]) => list.map((x) => long - (x - 179.13));
  return [
    row(up(-3.7), at([184, 187.5, 191, 194.6, 197.2, 198.2, 199.1, 200.5, 201.6, 202.6, 204.8, 207.4]), slit(2.33)),
    row(up(-0.35), at([184.2, 189.4, 194.3, 201.7, 207.8]), framed(1.35, 1.9, { fill: { kind: "sash", frame: 0.05, lights: [2, 1] } })),
    row(up(-0.35), at([186.4, 187.3, 191.4, 192.3, 197.4, 198.4, 204.6, 205.6]), slit(1.9)),
    row(up(4.25), at([180.5, 183.1, 188.4, 191.2, 196.4, 199.2, 204.4, 207.2]), slit(1.9, 0.6)),
  ];
};
const slits: FaceSpec["rows"] = [
  row([up(4.35), up(0.6)], (long: number) => { const n = Math.max(1, Math.round(long / 6.6)); return Array.from({ length: n }, (_, i) => long - 0.35 - 6.55 * (n - 1 - i) - (n > 2 ? 0.6 : long / 2)).filter((u) => u > 0.7); }, slit(2.05)),
];

export const duaneD = openHall(
  {
    name: "Duane D-Wing",
    floor,
    walls: "sandstone",
    masses: [
      // The roof cab of the observatory.
      {
        name: "observatory", outline: box(220, 228.5, 78.5, 87.4), foot: 8.3, walls: concrete,
        roof: scanned([[220.85, 13.3, 83.06, 14.8, 270], [228.15, 13.3, 82.91, 14.5, 90], [224.3, 13.3, 86.9, 14.6, 180], [224.3, 13.3, 79.1, 14.6, 0]], { ...edge, spouts: [[2, 0.2], [2, 8.2]] }),
        faces: [{ on: "s", rows: [row(up(8.6), [3.75], bare(2.15, 1.95)), row(up(10.75), [3.75], { ...bare(2.15, 1.55), fill: { kind: "blind", finish: "steel" } })] }, { on: "e", rows: [row(up(8.45), [7.2], serviceDoor())] }],
      },
      { name: "observatory plinth", outline: box(221.4, 227.2, 80.3, 86.1), foot: 13.2, walls: concrete, roof: flat({ y: 14.45, parapet: 0.08, coping: concrete, copingHigh: 0.06 }) },
      {
        // Photo: a concrete parapet with upright slots, and stone between two courses below it.
        name: "main block", outline: box(212.6, 237.5, 75.5, 94.45), roof: flat({ y: 8.4, parapet: 1.25, coping: concrete, copingHigh: 0.08, copingOut: 0.02 }),
        bases: [{ to: up(0.6), finish: concrete }, { to: up(7.75), finish: "sandstone" }], walls: concrete,
        bands: [band(2.88, 3.52), band(7.1, 7.8)],
        faces: [
          { on: "s", rows: [row([up(4.2), up(0.6)], [4.8, 11.25, 17.9, 24.4], slit(2.2)), row(0, [3.2, 7.2, 15.2], glassDoors({ w: 1.9, h: 2.5, surround: null })), row(up(-3.2), [11.2, 23], framed(2.6, 1.8))] },
          { on: "e", rows: [row([up(4.2), up(0.6)], [4.9], slit(2.2)), row(up(-3.2), [2.6], framed(1.4, 1.8))] },
        ],
      },
      {
        name: "west range", outline: box(179.13, 210.4, 68.53, 87.02),
        roof: scanned([[194.74, 7.65, 70.09, 22.5, 0], [196.14, 7.7, 85.37, 22.7, 180], [180.58, 7.67, 77.15, 22.2, 270], [208.71, 7.71, 77, 20.1, 90], [195, 8.5, 78, 0, 0]], { ...edge, spouts: [[0, 0.3], [0, 30.9], [3, 0.3], [3, 18.2]] }),
        bands: [band(6.3, 6.7), band(3.57, 4.02), band(-0.62, -0.2)],
        faces: [
          { on: "n", rows: northWest(31.27) },
          { on: "w", rows: [row(up(4.3), [9.24], slit(1.9)), row(up(-3.9), [4.6], serviceDoor()), row(up(0.3), [9.24], slit(2))] },
          { on: "s", rows: [...slits, row(up(-3.9), [11.3], serviceDoor())] },
        ],
      },
      // Scan: a sunk deck at 8.7 behind a concrete parapet, above the tile.
      { name: "west range deck", outline: box(182.9, 210.4, 72.6, 83.6), foot: 7.6, walls: concrete, roof: flat({ y: 8.7, parapet: 0.75, coping: concrete, copingHigh: 0.08, copingOut: 0.02 }) },
      { name: "joint", outline: box(210.3, 212.7, 73, 83.6), roof: flat({ y: 8.95, parapet: 0.15, coping: concrete }) },
      { name: "joint, south", outline: box(207.6, 212.7, 83.6, 87.02), roof: scanned([[210, 7.74, 85.37, 22.7, 180]], edge), bands: [band(6.3, 6.7), band(3.57, 4.02)] },
      {
        name: "north range", outline: box(210.4, 243.9, 71.38, 76.5), roof: scanned([[218.74, 7.78, 73.3, 23, 0]], { ...edge, over: 0.45 }),
        bands: [band(6.35, 6.75), band(3.57, 4.02), band(-0.62, -0.2)],
        faces: [
          { on: "n", rows: [row([up(6.05 - 1.9), up(-0.35), up(-3.8)], [2, 5.4, 16.6, 19.2, 22.6, 25.2, 28.6, 31.4], slit(1.95)), row(up(-3), [13], bare(1.2, 3.9)), row(up(2), [13], bare(1.2, 3.4)), row(up(-6.8), [22.2], glassDoors({ w: 1.8, h: 2.3 }))] },
          { on: "e", rows: [], bands: [band(6.35, 6.75)] },
        ],
      },
      { // Photo: a taller bay beside the glass strip.
        name: "stair bay", outline: box(231.08, 235.73, 68.92, 77.2), roof: scanned([[233.03, 10.42, 73.24, 23.5, 0]], edge), bands: [band(-0.62, -0.2)],
        faces: [{ on: ["e", "s"], rows: [] }, { on: "n", rows: [row(up(5), [2.3], slit(1.9))] }, { on: "w", rows: [] }],
      },
      {
        name: "east range", outline: box(237.3, 243.9, 73, 87.1), roof: scanned([[241.46, 7.97, 76.91, 22.5, 90], [240.58, 7.82, 85.22, 22.2, 180]], { ...edge, spouts: [[1, 0.3], [1, 13.6]] }),
        bands: [band(6.35, 6.75), band(2.88, 3.52), band(-0.62, -0.2)],
        faces: [{ on: "e", rows: [row([up(4.2), up(0.6)], [2.6, 6.9, 11.2], slit(2.05)), row(up(-3.4), [2.6, 6.9, 11.2], framed(1.3, 1.9))] }, { on: "s", rows: [row([up(4.2), up(0.6)], [3.6], slit(2.05)), row(up(-3.8), [3.4], framed(1.3, 2))] }],
      },
      // The tile skirt over the porch, round the south side.
      {
        name: "porch roof", outline: box(209.23, 240.4, 90.8, 98.1), foot: -1.75, soffit: "boarding", walls: concrete,
        roof: scanned([[217.89, -0.45, 96.1, 24, 180], [210.77, -0.68, 92.66, 22.8, 270], [237.87, -0.5, 91.07, 22.7, 90]], edge),
      },
      { name: "porch roof, west", outline: box(194.55, 212.7, 86.9, 90.85), foot: -1.75, soffit: "boarding", walls: concrete, roof: scanned([[202.64, -0.67, 89.31, 23.7, 180]], edge) },
      { name: "porch roof, east", outline: box(237.3, 243.9, 87, 90.97), foot: -1.75, soffit: "boarding", walls: concrete, roof: scanned([[239.89, -0.58, 89.1, 23.5, 180]], edge) },
    ],
    parts: [
      observatory({ at: [224.3, 83.2], foot: 14.45, radius: 2.4, drum: 0.6, faces: 100 }),
      piers({ line: [212.6, 94.45, 237.5, 94.45], at: [[0.2, 0.42], [8, 0.4], [14.6, 0.4], [21.2, 0.4], [24.7, 0.42]], from: 0.6, to: 7.8 }),
      piers({ line: [237.5, 94.45, 237.5, 87], at: [[0.2, 0.42]], from: 0.6, to: 7.8 }),
      piers({ line: [212.6, 94.45, 237.5, 94.45], at: Array.from({ length: 6 }, (_, i) => [1.2 + i * 4.5, 0.16] as const), from: 7.8, to: 9.6, out: 0.09 }),
      piers({ line: [210.4, 68.53, 179.13, 68.53], at: [[0.2, 0.42], [7.8, 0.35], [15.6, 0.35], [23.4, 0.35], [31.05, 0.42]], from: -0.4, to: 6.6 }),
      piers({ line: [179.13, 68.53, 179.13, 87.02], at: [[0.2, 0.42], [9.24, 1.5], [18.3, 0.42]], from: -0.4, to: 6.6 }),
      piers({ line: [179.13, 87.02, 210.4, 87.02], at: [[0.2, 0.42], [7.8, 0.35], [15.6, 0.35], [23.4, 0.35]], from: 0, to: 6.6 }),
      piers({ line: [243.9, 87.1, 243.9, 73], at: [[0.2, 0.42], [4.7, 0.35], [9.1, 0.35], [13.9, 0.42]], from: -0.4, to: 6.6 }),
      // Photo: porch columns 4 m apart.
      post({ at: [212.2, 216.25, 220.2, 224.25, 228.3, 232.3, 236.4, 240].map((x) => [x, 97.75] as const), size: 0.42, from: -4.4, to: -1.7 }),
      post({ at: [195, 199.6, 204.3, 208.9].map((x) => [x, 90.45] as const), size: 0.42, from: -4.4, to: -1.7 }),
      post({ at: [[243.6, 90.7]], size: 0.42, from: -6.4, to: -1.7 }),
      // Photo: a broad flight with concrete cheeks goes down from the terrace to the lawn in the east.
      steps({ at: [240.6, 102.2], faces: "e", wide: 6.5, top: floor, landing: 2.4, finish: concrete, cheeks: { wide: 0.4, finish: concrete, high: 0.35, level: true }, rails: "middle" }),
      wall({ from: [240.55, 94.4], to: [240.55, 98.4], thick: 0.3, top: -2.95, foot: -6.4, finish: concrete }),
      plant({ at: [195, 78], y: 8.7, size: [6, 1.3, 2.4], kind: "unit" }), plant({ at: [231.6, 80.4], y: 8.4, size: [2.4, 2.1, 5], kind: "unit" }), plant({ at: [203, 80.6], y: 8.7, size: [2, 1.1, 2] }),
      vents({ at: [[187, 80], [188.4, 80], [215, 90]], y: 8.6, high: 1, radius: 0.12, finish: "steel" }),
    ],
  },
  { footprints: ["Duane D-Wing"], clearPlanted: [{ x: 175.5, z: 73.6, r: 2.5 }] },
);
