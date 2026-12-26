import {
  block, blocks, box, flat, Frame, glassDoors, lamp, middle, open, plant, ramp, row, scanned, serviceDoor, steps, storefront, vents, balcony,
  type FaceSpec, type Opening, type Row, type ScanPlane,
} from "../kit/index.ts";
import { bare, framed, grid, gridRows, legs, linesOf, openHall, piers, post, tower, type TowerSide } from "./parts/science.ts";

// JILA: the tower and laboratory range of 1966, and the X-Wing of 1988 with its stair tower. Outline: survey way/28828204.
// Roofs: laser scan, 2020. Three solved photographs: DUAN-tower (which shows this tower's east side, not Duane, to 0.1 m),
// JILA-jila-cu (X-Wing from the west, to 0.2 m) and JILA-jila-xwing (from the south, widths only).
// Guesses: the tower's south and west sides, which repeat the two in the photographs, and the west side of the low range.

const concrete = "concrete" as const;

// ---------------------------------------------------------------- Tower
const towerBox = [197.46, 214.74, 130.13, 147.44] as const;
const side: TowerSide = {
  columns: [[2.48, 0.82], [5.42, 0.52], [8.24, 0.49], [8.93, 0.49], [11.76, 0.52], [14.73, 0.87]],
  panes: [[1.19, 1.4], [3.96, 1.36], [6.88, 1.8], [10.44, 1.8], [13.41, 1.36], [16.16, 1.36]],
  piers: [[0.17, 0.42], [4.94, 0.42], [12.3, 0.44], [17.13, 0.42]],
};
const shaft = tower({
  name: "JILA tower", box: towerBox, soffit: -1.53, first: -0.74, storey: 3.03, count: 8, eave: 26.78, pitch: 23.4,
  window: [0.17, 1.63, 0.22, 0.44], attic: [25.5, 0.4, 0.8], thin: true, course: 0.39, sides: { n: side, e: side, s: side, w: side },
  house: { box: [202.5, 209.7, 135.3, 142.3], top: 29.5 }, hidden: { w: 3.3 },
});

/** The tower stands on legs beside the range and is drawn as its own hall. */
export const jilaTower = openHall({
  name: "JILA Tower",
  floor: -3.75, // scan: ground -3.8
  walls: "sandstone",
  masses: [
    ...shaft.masses.slice(0, -1),
    // Scan: the house on the roof is open in its west half, behind a high parapet.
    { name: "roof house", outline: box(202.5, 210.9, 135.2, 142.5), foot: 27.6, walls: concrete, roof: flat({ y: 29.35, parapet: 1.45, wall: 0.2, coping: concrete, copingHigh: 0.06, copingOut: 0.02 }) },
    { name: "roof house, east half", outline: box(207.1, 210.72, 135.38, 142.32), foot: 29.2, walls: concrete, roof: flat({ y: 30.72 }) },
    {
      name: "tower lobby", outline: box(201.9, 210.3, 134.6, 143), walls: "boards", roof: open(-1.51),
      faces: [{ on: ["n", "e", "s"], rows: [row(0, middle(-1.9), glassDoors({ w: 1.9, h: 2.1, surround: null, doors: { leaf: 2.05 } })), row(0.4, middle(1.7), storefront({ w: 3, h: 1.7 }))] }],
    },
    { name: "link", outline: box(193.5, 202.2, 133.9, 142.6), roof: flat({ y: 3.2, parapet: 0.25, coping: concrete, copingHigh: 0.1 }), faces: [{ on: ["n", "s"], rows: [row([0.9, 4.1], [2.2], framed(0.6, 1.8))], bands: [{ y: 3.0, high: 0.4, finish: concrete }] }] },
  ],
  parts: [...shaft.parts, legs({ box: towerBox, soffit: -1.52, inset: 2.9, reach: 4.75 }), vents({ at: [[208.4, 138]], y: 30.72, high: 1.7, radius: 0.06, finish: "steel" })],
});

// ---------------------------------------------------------------- X-Wing and the low range
const floor = -1.0; // photo: the entrance, four steps above the plaza
const up = (y: number) => y - floor;
const course = (y0: number, y1: number, out = 0.05) => ({ y: up(y0), high: y1 - y0, out, finish: concrete });
const edge = { over: 0.35, overRake: 0.1, edge: "metal" } as const;
const pane = (w: number, h: number): Opening => framed(w, h, { surround: { finish: concrete, wide: 0.13, out: 0.05, foot: true } });

const signRed = blocks({ high: 3, long: 3, mix: [{ color: [0.24, 0.036, 0.018], share: 1 }], joint: [0.24, 0.036, 0.018], gap: 0.001, rough: 0, vary: 0 });

/** The window rhythm of the X-Wing: three in the middle, then two, one and one. Photo, in metres from the middle. */
const rhythm = [-10.4, -7.1, -4.62, -3.38, -1.24, 0, 1.24, 3.38, 4.62, 7.1, 10.4];
const centre = 201.5;
/** Places on a side that runs along z, from its left end. */
const westward = (z0: number) => rhythm.map((d) => centre + d - z0);
const eastward = (z1: number) => rhythm.map((d) => z1 - centre - d);

// The stair tower. Photo from the west: rows of lights in one concrete frame.
const stairBox = [184.95, 197.89, 217, 227.29] as const;
const stairLines = linesOf(stairBox);
const floors = [[4.26, 6.07], [6.31, 7.45], [8.15, 9.95], [10.17, 11.45], [11.85, 13.9]] as const;
const sideCols = [[2.55, 1.75], [7.72, 1.75]] as const;
const southCols = [[3.32, 2.1], [5.78, 1.12], [7.16, 1.12], [9.62, 2.1]] as const;
const attic = (wide: number, across: number, cols: readonly number[], ends: number): Row[] => [
  // Two rows under one low arch. The upper one has a small light more at each end.
  row(up(15.72), [across / 2], bare(wide, 1.88, { cols, stone: 0.28 })),
  row(up(17.82), [across / 2], bare(wide + ends * 2 + 0.56, 1.95, { head: "segment", rise: 1.15, cols: [ends, ...cols, ends], stone: 0.28 })),
];
const stairFace = (on: string, door: boolean): FaceSpec => ({
  on,
  rows: [
    ...gridRows(sideCols, floors, floor), ...attic(6.92, 10.29, [1.75, 0.92, 0.92, 1.75], 0.75),
    row(up(-1), [2.55], bare(1.75, 3.86)), row(up(-1), [4.6, 5.69], bare(0.92, 3.86)),
    row(up(-1), [7.72], door ? glassDoors({ w: 1.75, h: 3.86, deep: 0.2, surround: null, doors: { leaf: 2.3, finish: "black" } }) : bare(1.75, 3.86)),
  ],
});

const long = (planes: readonly ScanPlane[]) => scanned(planes, edge);
const westPlane: ScanPlane = [182.13, 17.73, 202.44, 23.3, 270], eastPlane: ScanPlane = [192.5, 17.73, 201.85, 23.3, 90];

export const jila = openHall(
  {
    name: "JILA",
    floor,
    walls: "sandstone",
    masses: [
      {
        name: "stair tower", outline: box(...stairBox), bases: [{ to: up(4.14), finish: concrete, out: 0.04 }, { to: up(17.68), finish: "sandstone" }], walls: concrete,
        roof: scanned([[186.37, 22.1, 222.12, 22.7, 270], [194.77, 22.7, 222.51, 22.8, 90], [190.95, 22.32, 218.1, 23.1, 0], [190.39, 22.45, 226.2, 23, 180]], { ...edge, over: 0.45, spouts: [[3, 1], [3, 9], [2, 1], [2, 11.9]] }),
        bands: [course(4.14, 4.24, 0.09)],
        faces: [
          stairFace("w", true), stairFace("e", false),
          {
            on: "s",
            rows: [...gridRows(southCols, floors, floor), ...attic(8.4, 12.94, [2.1, 1.12, 1.12, 2.1], 1),
              ...southCols.map(([u, w]) => row(up(-1), u, bare(w, 3.86)))],
          },
        ],
      },
      // The high range. Scan: two tile slopes with a sunk deck between them.
      {
        name: "high range, west", outline: box(178.55, 186.3, 188, 217.05), roof: long([westPlane]),
        faces: [
          { on: "w", rows: [row(up(14.33), westward(188), pane(0.72, 1.02))], bands: [course(11.45, 12), course(8, 8.4), course(15.6, 16.1), course(4.4, 4.8)] },
          { on: ["n", "s"], rows: [], bands: [course(11.45, 12), course(8, 8.4), course(15.4, 15.9), course(4.4, 4.8)] },
        ],
      },
      {
        name: "high range, east", outline: box(188.7, 196.5, 188, 217.05), roof: long([eastPlane]),
        faces: [
          { on: "e", rows: [row(up(14.33), eastward(217.05), pane(0.72, 1.02))], bands: [course(11.45, 12), course(15.6, 16.1), course(4.4, 4.8), course(8, 8.4)] },
          { on: ["n", "s"], rows: [], bands: [course(11.45, 12), course(8, 8.4), course(15.4, 15.9)] },
        ],
      },
      { name: "high range deck", outline: box(186.3, 188.7, 188, 217.05), foot: 4, roof: flat({ y: 19.3, parapet: 0.12, coping: concrete }) },
      {
        name: "west tier", outline: box(174.95, 179, 190.2, 214.05), roof: long([[176.71, 13.08, 202.14, 21.8, 270]]),
        faces: [
          { on: "w", rows: [row(up(10.44), westward(190.2), pane(0.85, 1.08)), row(up(8.2), westward(190.2), pane(0.85, 1.85))], bands: [course(11.85, 12.3), course(7.45, 7.95)] },
          { on: ["n", "s"], rows: [], bands: [course(11.45, 12), course(7.45, 7.95)] },
        ],
      },
      {
        name: "east tier", outline: box(196, 199.7, 189.4, 213.55), roof: long([[198, 12.78, 201, 22, 90]]),
        faces: [
          { on: "e", rows: [row([up(10.44), up(6.42)], eastward(213.55), pane(0.6, 1.08)), row([up(8.2), up(4.2)], eastward(213.55), pane(0.6, 1.85)), row(up(-0.2), eastward(213.55).filter((_, i) => i % 2 === 0), pane(1, 1.7))], bands: [course(11.6, 12), course(7.6, 7.98), course(2.3, 2.8)] },
          { on: ["n", "s"], rows: [], bands: [course(11.45, 12), course(7.45, 7.95), course(2.3, 2.8)] },
        ],
      },
      // The upper gallery on the west: deep square piers under a tile slope. Scan: 18 m long. Photo: five bays.
      {
        name: "gallery roof", outline: box(171.32, 175.3, 193.3, 211.35), foot: 7.6, soffit: "limestone", walls: concrete, roof: long([[172.5, 9.13, 200.66, 20.8, 270]]),
        faces: [{ on: ["n", "s"], rows: [], bases: [{ to: up(8.15), finish: concrete }], walls: "sandstone" }],
      },
      {
        name: "gallery foot", outline: box(171.32, 175.3, 193.3, 211.4), roof: flat({ y: 4.47 }), bases: [{ to: up(-0.25), finish: concrete, out: 0.04 }],
        faces: [
          { on: "w", rows: [row(up(0.1), [0.9, 3.85, 7.25, 10.65], pane(1.05, 2.05))], bands: [course(2.45, 2.75), course(3.7, 4.45)] },
          { on: "n", rows: [], bands: [course(2.45, 2.75), course(3.7, 4.45)] },
        ],
      },
      {
        name: "gallery back", outline: box(174.95, 178.7, 193.3, 213), roof: open(9), faces: [{ on: "w", rows: [row(up(4.5), [2.15, 5.55, 8.95, 12.35, 15.8], bare(1.9, 2.4))] }],
      },
      // The corner porch. Photo: a level floor behind a concrete parapet, two bays west and two south, one deep tile slope.
      { name: "porch roof", outline: box(171.32, 178.9, 211.05, 216.98), foot: 3.5, soffit: "limestone", walls: "sandstone", bases: [{ to: up(4.05), finish: concrete }], roof: scanned([[174.07, 5.87, 215.05, 23, 270]], { ...edge, overRake: 0.06, edge: "clayDark" }) },
      { name: "porch foot", outline: box(171.32, 184.95, 211.3, 216.98), walls: concrete, roof: flat({ y: 0.35 }) },
      { name: "porch back", outline: box(178.9, 185.2, 211, 216.95), roof: open(8), faces: [{ on: "s", rows: [], bands: [course(3.55, 4.05), course(7, 7.4)] }, { on: "w", rows: [row(up(0.36), [4], bare(1.8, 2.3))] }] },
      // The middle range, a storey lower.
      {
        name: "middle range, west", outline: box(178.55, 186.1, 164.85, 188.5), roof: long([[182.43, 12.22, 176, 23.3, 270]]),
        faces: [
          { on: "w", rows: [row(up(8.6), [2.6, 6.2, 9.8, 13.4, 17, 20.6], pane(1.3, 1.3)), row(up(5), [2.6, 6.2, 9.8, 13.4, 17, 20.6], pane(1.3, 1.3))], bands: [course(7.1, 7.7), course(10, 10.4)] },
          { on: "n", rows: [], bands: [course(9.6, 10), course(6.2, 7)] },
        ],
      },
      {
        name: "middle range, east", outline: box(188.7, 196.42, 164.8, 188.5), roof: scanned([[192.35, 12.18, 176.05, 23.3, 90]], edge),
        faces: [
          // Photo: twin windows up here and single square ones below, against the lower roof.
          { on: "e", rows: [row(up(8.1), [3.2, 9.6, 15.9, 21.3].flatMap((u) => [u - 0.6, u + 0.6]), pane(1.02, 1.9)), row(up(4.75), [1.4, 5, 8.6, 12.2, 15.8, 19.4, 22.6], pane(0.95, 1.15))], bands: [course(6.9, 7.5), course(6.15, 6.35), course(10.15, 10.55)] },
          { on: "n", rows: [], bands: [course(9.6, 10), course(6.2, 7)] },
        ],
      },
      { name: "middle range deck", outline: box(186.1, 188.7, 164.83, 188.5), foot: 3, roof: flat({ y: 13.55, parapet: 0.3, coping: concrete }) },
      {
        name: "east aisle", outline: box(196, 200.08, 164.76, 217.01), roof: scanned([[198.19, 3.77, 177.66, 22.9, 90]], edge),
        faces: [
          { on: "e", rows: [row(up(1), [28.7, 32.4, 36, 39.6, 43.2, 46.8, 50.4], pane(0.95, 1.35)), row(up(-2.4), [28.7, 32.4, 36, 39.6, 43.2, 46.8, 50.4], pane(0.95, 1.35)), row(up(-2.75), [14.5], serviceDoor())], bands: [course(-0.3, 0.1), course(2.55, 2.95)] },
          { on: ["n", "s"], rows: [], bands: [course(2.55, 2.95)] },
        ],
      },
      { name: "west aisle, end", outline: box(171.32, 179, 188.3, 193.35), roof: scanned([[176.82, 3.92, 168.12, 23, 270]], edge) },
      {
        name: "west aisle", outline: box(175.44, 179, 164.85, 188.3), roof: scanned([[176.82, 3.9, 168.12, 23, 270]], edge),
        faces: [{ on: "w", rows: [row(up(0.9), [2.6, 6.2, 9.8, 13.4, 17, 20.6], pane(0.95, 1.35))], bands: [course(2.8, 3.25), course(0, 0.4)] }],
      },
      // The low range of 1966, 78 m long, with a flat plant strip on its ridge.
      {
        name: "low range, west", outline: [[179.15, 87.02], [187.5, 87.02], [187.5, 165.5], [180.64, 165.5], [180.64, 160.82], [179.15, 160.82]], roof: scanned([[182.17, 4.44, 126.42, 23.4, 270]], edge),
        faces: [{ on: [3, 5], rows: [row(up(0.2), (length) => Array.from({ length: Math.max(1, Math.floor(length / 7.4)) }, (_, i) => 3.6 + i * 7.4).flatMap((u) => [u - 0.55, u + 0.55]).filter((u) => u < length - 0.6), pane(0.6, 1.75)), row(up(-3), (length) => Array.from({ length: Math.max(1, Math.floor(length / 7.4)) }, (_, i) => 3.6 + i * 7.4).filter((u) => u < length - 1), pane(1.3, 1.5))], bands: [course(-0.85, -0.35), course(2.55, 3)] }],
      },
      {
        name: "low range, east", outline: [[187.3, 87.02], [194.55, 87.02], [194.55, 165.5], [187.3, 165.5]], roof: scanned([[192.32, 4.54, 126.06, 23.5, 90]], { ...edge, over: 1.35, soffit: concrete }),
        faces: [{
          on: "e", bands: [course(-0.85, -0.35), course(2.55, 3)],
          // Photo: narrow windows above and pairs of wide ones at the lawn.
          rows: [
            row(up(0.2), [3, 8.2, 13.4, 18.6, 36.5, 41.7, 46.9, 52.1, 57.3, 62.5, 67.7], pane(0.72, 1.75)),
            row(up(-3.2), [36.5, 41.7, 46.9, 52.1, 57.3, 62.5].flatMap((u) => [u - 0.85, u + 0.85]), pane(1.35, 1.75)), row(up(-3.2), [3, 8.2, 13.4, 18.6], pane(1.35, 1.75)),
            row(up(-3.75), [71], serviceDoor()),
          ],
        }],
      },
      { name: "plant strip", outline: box(185.2, 189.4, 87.2, 165), foot: 4.6, walls: concrete, roof: flat({ y: 6.8, parapet: 0.18, coping: concrete, copingHigh: 0.08, copingOut: 0.02 }) },
      { name: "range door", outline: box(194, 195.9, 149.35, 160.78), roof: flat({ y: 3.3 }), faces: [{ on: "e", rows: [row(up(0.2), [3, 8], pane(0.72, 1.75)), row(up(-3.2), [3, 8], pane(1.35, 1.75))], bands: [course(-0.85, -0.35), course(2.55, 3)] }] },
    ],
    parts: [
      // The concrete frames of the stair tower.
      ...(["w", "e"] as const).flatMap((way) => sideCols.map(([u, w]) => grid({ line: stairLines[way], u: [u - w / 2 - 0.25, u + w / 2 + 0.25], y: [4.24, 14.94], cols: [[u, w]], rows: floors }))),
      ...(["w", "e"] as const).map((way) => piers({ line: stairLines[way], at: [[5.14, 0.24]], from: 4.24, to: 14.94 })),
      grid({ line: stairLines.s, u: [southCols[0][0] - 1.3, southCols[3][0] + 1.3], y: [4.24, 14.94], cols: southCols, rows: floors }),
      // Photo: concrete round the glass under the arch, with stone left only at the corners.
      ...(["w", "e"] as const).map((way) => grid({ line: stairLines[way], u: [1.35, 8.95], y: [13.95, 17.7], cols: [[5.14, 6.92]], rows: [[15.72, 17.6]] })),
      grid({ line: stairLines.s, u: [1.75, 11.2], y: [14.94, 17.7], cols: [[6.47, 8.4]], rows: [[15.72, 17.6]] }),
      // Uprights of the X-Wing.
      piers({ line: [178.55, 188, 178.55, 217.05], at: [[28.8, 0.5]], from: 0, to: 15.6 }),
      piers({ line: [178.55, 217.05, 187.6, 217.05], at: [[0.2, 0.42], [5.2, 0.4]], from: 3, to: 15.4 }),
      piers({ line: [174.95, 189.4, 174.95, 214.05], at: [[24.4, 0.45]], from: 0, to: 11.85 }),
      piers({ line: [174.95, 214.05, 178.6, 214.05], at: [[0.2, 0.42]], from: 0, to: 11.5 }),
      piers({ line: [171.32, 193.3, 171.32, 211.05], at: [0.25, 2.15, 5.55, 8.95, 12.35, 15.8, 17.5].map((u) => [u, 0.45] as const), from: -0.25, to: 3.7 }),
      piers({ line: [196.42, 188.5, 196.42, 164.8], at: [[0.3, 0.5], [6.45, 0.35], [12.75, 0.35], [18.7, 0.35], [23.5, 0.45]], from: 3.6, to: 10.2 }),
      piers({ line: [196.42, 164.8, 187.4, 164.8], at: [[0.25, 0.45], [4.6, 0.35], [8.7, 0.45]], from: 3.6, to: 9.8 }),
      piers({ line: [187.6, 164.85, 178.55, 164.85], at: [[1.3, 0.45], [5, 0.35], [8.8, 0.45]], from: 3.6, to: 9.8 }),
      piers({ line: [199.7, 213.55, 199.7, 189.4], at: [[0.35, 0.6], [23.8, 0.6]], from: 0, to: 11.6 }),
      // Gallery piers and rails. Photo: 0.95 m wide along the front.
      ...[193.75, 197.15, 200.55, 203.95, 207.35, 210.9].map((z) => piers({ line: [171.34, z - 0.45, 171.34, z + 0.45], at: [[0.45, 0.8]], from: 4.4, to: 7.65, out: 0.001 })),
      post({ at: [193.75, 197.15, 200.55, 203.95, 207.35, 210.9].map((z) => [171.78, z] as const), size: 0.84, from: 4.4, to: 7.65, solid: false }),
      ...[195.45, 198.85, 202.25, 205.65, 209.12].map((z) => balcony({ at: [171.75, z], faces: "w", y: 4.47, wide: 2.6, deep: 0.35, guard: "rail", finish: concrete })),
      post({ at: [[171.78, 211.5], [171.78, 213.95], [171.78, 216.52], [175.75, 216.6]], size: 0.8, from: 0.3, to: 3.55, solid: false }),
      ...([[212.72, 1.65], [215.25, 1.75]] as const).map(([z, wide]) => balcony({ at: [171.72, z], faces: "w", y: 0.35, wide, deep: 0.35, guard: "rail", finish: concrete })),
      ...([[173.77, 3.1], [177.5, 2.7]] as const).map(([x, wide]) => balcony({ at: [x, 216.6], faces: "s", y: 0.35, wide, deep: 0.35, guard: "rail", finish: concrete })),
      // The entrance: four broad red steps, a stone wall at the corner and a ramp in front of the porch.
      steps({ at: [184.95, 223.6], faces: "w", wide: 6.6, top: floor, landing: 2.6, finish: "panels", cheeks: { wide: 0.5, finish: "sandstone", cap: "limestone", high: 0.75, level: true }, rails: "middle" }),
      ramp({ path: [[184.9, floor, 218.7], [181.8, floor, 218.7], [173.2, -1.68, 219.1]], wide: 1.6, rails: true }),
      ...[219.6, 226.6].map((z) => lamp({ at: [184.95, z - 2], faces: "w", style: "wall", y: 2.4, finish: "black" })),
      // Photo: a red board in a black frame before the porch. Its lettering is too small to read.
      ({ sink, low }) => {
        const f = new Frame([170.35, 0, 215.3], -1, 0);
        block(sink, "black", f, [-0.93, 0.93], [-1.2, -0.42], [-0.05, 0.05], { back: true, bottom: true });
        block(sink, signRed, f, [-0.82, 0.82], [-1.1, -0.52], [0.05, 0.055]);
        low([[170.25, 214.35], [170.45, 214.35], [170.45, 216.25], [170.25, 216.25]]);
        if (sink.far) return;
        block(sink, "whitePaint", f, [-0.72, 0.72], [-0.79, -0.775], [0.055, 0.058]);
        for (const u of [-0.88, 0.88]) block(sink, "black", f, [u - 0.05, u + 0.05], [-1.95, -1.2], [-0.05, 0.05], { back: true });
      },
      plant({ at: [187.4, 200], y: 19.3, size: [1.4, 0.9, 5], kind: "unit" }), plant({ at: [187.3, 176], y: 13.6, size: [1.4, 0.8, 4] }),
      plant({ at: [187.3, 102], y: 6.6, size: [2, 0.9, 5] }), plant({ at: [187.3, 143], y: 6.6, size: [2, 0.8, 4] }),
      vents({ at: [[187.2, 170], [187.2, 172]], y: 13.5, high: 2.6, radius: 0.16, finish: "steel" }),
    ],
  },
  { footprints: ["Joint Institute for Lab Astrophysics"], clear: [[172, 185, 218.73, 224.73]], clearPlanted: [[155, 172, 206, 229], { x: 204.8, z: 202.8, r: 2.5 }] },
);
