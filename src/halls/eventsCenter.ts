import { beside, block, box, facing, glassDoors, hallSite, louvred, punched, row, scanned, serviceDoor, flat, type Mass, type Opening, type Part, type Pt } from "../kit/index.ts";
import { duct, solar } from "./parts/engineering.ts";

// CU Events Center, 1979: an eight-sided concrete arena over a ring of tile roof, with a low block on every corner. Outline:
// survey way/46938886. Roofs: laser scan, 2020. Walls, doors and solar panels: the aerial the university published in 2018,
// taken from the south-east and solved to 0.2 m. The north and west sides repeat what it shows: GUESS.

const floor = -6.5;
const ring: readonly Pt[] = [[854.2, 400], [897.7, 400], [915.6, 418], [915.6, 474.4], [897.3, 492.7], [854.2, 492.7], [835.6, 474.3], [835.6, 418]];
const outer: readonly Pt[] = [[851.6, 394.6], [898.9, 394.6], [921.1, 416.8], [921.1, 476], [899.1, 498], [851.7, 498], [829.7, 476.2], [829.7, 416.6]];
const terrace = -2.1;
const roof = () => flat({ y: terrace, parapet: 0.35, cover: "gravel", coping: "concrete" });

/** Black doors at the back of a deep porch. */
const porch: Opening = glassDoors({ w: 4.4, h: 2.75, deep: 1, surround: null, doors: { leaves: 6, leaf: 2.2, finish: "black" } });
/** A place `u` metres along the side from a to b. */
const along = ([ax, az]: Pt, [bx, bz]: Pt, u: number): Pt => { const l = Math.hypot(bx - ax, bz - az); return [ax + ((bx - ax) * u) / l, az + ((bz - az) * u) / l]; };
const porches = (a: Pt, b: Pt, ...at: number[]) => row(0.05, beside(...at.map((u) => along(a, b, u))), porch);
const plant = louvred({ w: 10.4, h: 2.6, cols: 4, stone: 0.06, stoneFinish: "concrete", fill: { kind: "louvre", finish: "steel", pitch: 0.24 } });

// Corner blocks. The survey draws only what stands in front of the ring, so each reaches half a metre back under the tiles.
const ne: Pt[] = [[898.4, 395.2], [902.65, 391.29], [924.7, 413.27], [920.6, 417.4]];
const se: Pt[] = [[920.6, 475.5], [929.56, 484.38], [907.8, 506.4], [898.6, 497.4]];
const sw: Pt[] = [[852.2, 497.6], [848.18, 501.79], [826.53, 479.55], [830.3, 475.8]];
const nw: Pt[] = [[848.86, 380.9], [858, 391], [858, 395.2], [851.8, 395.2], [830.1, 417.1], [821.39, 408.25]];

const masses: Mass[] = [
  {
    name: "arena", outline: ring, foot: -2.6, roof: flat({ y: 4.65, parapet: 0.65, cover: "gravel", coping: "concrete" }),
    faces: [
      { on: 3, rows: [row(7.1, beside(along(ring[4], ring[3], 6.2)), plant)] },
      { on: 5, rows: [row(7.1, beside(along(ring[5], ring[6], 6.2)), plant)] },
    ],
  },
  {
    // Scan: eight planes of 26 to 27 degrees, 0.3 high at the arena and 2.4 low at the outer wall.
    name: "tile ring", outline: outer, foot: floor - 3,
    roof: scanned([
      [875.5, -0.9, 397.72, 26.5, 0], [908.1, -0.89, 407.72, 26.5, 45], [918.31, -0.96, 446.7, 26.2, 90], [908, -0.97, 485.6, 26.5, 135],
      [876.2, -0.97, 495.38, 26.3, 180], [842.84, -0.93, 485.51, 26.5, 225], [832.41, -0.97, 444.52, 26, 270], [842.54, -0.96, 407.68, 26.5, 315],
    ], { over: 0.25, thick: 0.2, edge: "metal", soffit: "concrete", gutter: null, caps: null, flatAt: 0.7, flatCover: "gravel" }),
  },
  { name: "north-east block", outline: ne, roof: roof(), faces: [{ on: 1, rows: [porches(ne[2], ne[1], 7, 12.2, 19, 24.2)] }] },
  {
    name: "south-east block", outline: se, roof: roof(),
    faces: [
      { on: 1, rows: [porches(se[2], se[1], 7, 12.2)] },
      { on: 2, rows: [row(0.05, beside(along(se[2], se[3], 6.5)), serviceDoor({ w: 1, h: 2.1 }))] },
    ],
  },
  {
    name: "south-west block", outline: sw, roof: roof(),
    faces: [
      { on: 1, rows: [porches(sw[1], sw[2], 5.4, 10.6, 21)] },
      { on: 0, rows: [row(0.32, beside(along(sw[1], sw[0], 2.8)), serviceDoor({ w: 1, h: 2.1, doors: { finish: "concrete" } }))] },
    ],
  },
  { name: "north-west block", outline: nw, roof: roof(), faces: [{ on: 5, rows: [porches(nw[5], nw[0], 4, 9.2, 14.36, 24)] }] },
  { name: "north walk", outline: box(857.5, 899, 392.3, 395.2), roof: roof() },
  // The ring steps out in the middle of the other three sides.
  { name: "east porch", outline: box(920.6, 922.85, 440.44, 452.5), roof: flat({ y: -2.2, parapet: 0.12, coping: "concrete" }), faces: [{ on: "e", rows: [row(0.1, beside([922.85, 446.5]), garage(8.6))] }] },
  { name: "west porch", outline: box(828.05, 830.2, 440.33, 452.3), roof: flat({ y: -2.2, parapet: 0.12, coping: "concrete" }), faces: [{ on: "w", rows: [row(0.1, beside([828.05, 446.3]), garage(8.6))] }] },
  { name: "south porch", outline: box(869.4, 881.8, 497.5, 499.65), roof: flat({ y: -2.17, parapet: 0.12, coping: "concrete" }), faces: [{ on: "s", rows: [row(0.1, beside([875.6, 499.65]), garage(10.2))] }] },
];
/** A wide dark opening for lorries. */
function garage(w: number): Opening {
  return punched({ w, h: 2.7, deep: 1.4, surround: null, sill: null, fill: { kind: "sash", frame: 0.08, lights: [Math.round(w / 1.7), 1], finish: "black", glass: "glassOffice" } });
}

// The panels spell the letters C and U, one inside the other. Traced from the aerial, laid flat on the roof.
const letters: readonly (readonly [number, number, number, number])[] = [
  [846.4, 853.4, 418.4, 446.8], [853.4, 856.5, 418.2, 419.9], [843.3, 846.4, 427.5, 429.4], [853.4, 856.5, 427, 428.9], [843.4, 846.4, 437.9, 439.8], [853.4, 856.5, 437.3, 439.2],
  [846.6, 853.5, 448.3, 463.3], [843.7, 846.6, 456, 457.8], [853.5, 856.6, 455.4, 457.3],
  [858.6, 864.6, 408.7, 445.7], [864.6, 868.9, 408.6, 415.9], [864.6, 870.2, 415.9, 417.9], [864.6, 868.9, 427.2, 445.5],
  [859, 870.5, 447.8, 465.1], [857.6, 859, 458.2, 465.1],
  [870, 875, 407.8, 414.2], [871.6, 875, 414.2, 418.7], [876.5, 892.5, 408, 419.2], [870, 875, 425.5, 445.2], [871.5, 875, 447.8, 465.8],
  [876.5, 893.7, 425.8, 445.9], [876.5, 893.7, 447.8, 465.9], [885, 893.7, 465.9, 471.6], [886.6, 893.7, 471.6, 475],
  [860.3, 875, 474.6, 476.6], [861.9, 875, 476.6, 483.6], [876.5, 893.7, 475, 483.2], [880, 893.7, 483.2, 485.5],
  [898.6, 905.5, 427.3, 446.4], [898.6, 905.5, 448.2, 476.3],
  ...[[426.8, 428.7], [437, 438.9], [456.6, 458.5], [465.3, 467.2], [474.3, 476.2]].map(([n, s]) => [893.7, 898.6, n, s] as const),
  ...[[427.2, 429.1], [438, 439.8], [457.2, 459.1], [465.9, 467.8]].map(([n, s]) => [905.5, 909.4, n, s] as const),
];

/** The pipe along the middle of the roof, the cable tray across it, and the units on the south-west block. */
const pipes: Part = ({ sink }) => {
  block(sink, "limestone", facing(875.75, 0, 446.3, 90), [-46, 46], [4.65, 5.05], [-0.25, 0.25], { back: true, bottom: false });
  block(sink, "steel", facing(875.6, 0, 446.9, 180), [-39.8, 39.8], [4.65, 4.88], [-0.22, 0.22], { back: true, bottom: false });
};

export const eventsCenter = hallSite(
  {
    name: "CU Events Center", floor, walls: "boards", masses,
    parts: [
      solar(4.68, letters), pipes,
      ...[846.6, 848, 849.4].map((x) => duct(x, x + 1, 495.4 + (x - 846.6) * 0.3, 496.4 + (x - 846.6) * 0.3, terrace, -1.05, "limestone")),
      ...[[899.6, 403.2], [911.6, 415.4], [903.4, 485], [896.8, 490.5], [888, 489.8], [846, 409]].map(([x, z]) => duct(x - 0.6, x + 0.6, z - 0.45, z + 0.45, 4.65, 5.2, "limestone")),
    ],
  },
  { footprints: [46938886] },
);
