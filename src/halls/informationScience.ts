import { box, flat, glassDoors, hallSite, middle, plant, punched, row, steps, type Mass, type Part, type ScanPlane } from "../kit/index.ts";
import { deck, parapet, under } from "./parts/south.ts";

// Department of Information Science: a two-storey block under a hipped tile ring round a flat well.
// Outline: survey, way 1246144743. Roof, eaves and the walled terrace on the east side: laser scan, 2020.
// GUESS: every wall. No photograph was found, so they carry the plain campus pattern of sandstone and limestone frames.

const [west, east, north, south] = [74.3, 100.5, 184.55, 201.4];
const ground = -0.15; // the terrace and the main floor

const pair = (h: number) => punched({ w: 1.7, h, cols: 2, deep: 0.2, surround: { finish: "limestone", wide: 0.16, head: 0.24, out: 0.02 }, fill: { kind: "sash", frame: 0.05, lights: [1, 2] } });
const upper = pair(1.6), lower = pair(1.8);
/** The same number of windows on both floors, in line. */
const bays = (count: number, skip: readonly number[] = []) => (l: number) => Array.from({ length: count }, (_, i) => (l * (i + 0.5)) / count).filter((_, i) => !skip.includes(i));

const top = 7.0, [w0, w1, w2, w3] = [79.6, 95.9, 190, 196.8]; // the well
const planes: ScanPlane[] = [[86.54, 8.23, 186.49, 25.8, 0], [86.26, 8.44, 199.35, 25.8, 180], [76.07, 8.26, 192.6, 25.7, 270], [98.3, 8.34, 192.39, 26.1, 90]];
/** One side of the hipped ring. */
const ring = (name: string, w: number, e: number, n: number, s: number): Mass =>
  under(name, box(w, e, n, s), planes, { foot: top, edges: { over: 0.6, overRake: 0, soffit: "wood", thick: 0.16 } });
const masses: Mass[] = [
  {
    name: "block", outline: box(west, east, north, south), roof: flat({ y: top, parapet: 0 }), bases: [{ to: 0.42, out: 0.05, finish: "limestone" }],
    faces: [
      { on: 0, rows: [row(4.2, bays(9), upper), row(0.85, bays(9), lower)] },
      { on: 1, rows: [row(4.2, bays(5), upper), row(0.85, bays(5, [2]), lower), row(ground, middle(), glassDoors({ w: 1.9, h: 2.75 }))] },
      { on: 2, rows: [row(4.2, bays(9), upper), row(0.85, bays(9, [4]), lower), row(-0.2, middle(), glassDoors({ w: 1.9, h: 2.8 }))] },
      { on: 3, rows: [row(4.2, bays(5), upper), row(0.85, bays(5), lower)] },
    ],
  },
  ring("north roof", west, east, north, w2), ring("south roof", west, east, w3, south), ring("west roof", west, w0, w2, w3), ring("east roof", w1, east, w2, w3),
  { name: "well", outline: box(w0, w1, w2, w3), foot: top, roof: flat({ y: 7.55, parapet: 0 }) },
];

const parts: Part[] = [
  deck({ patches: [[[east - 0.1, ground, 185], [103.7, ground, 185], [103.7, ground, 196.6], [east - 0.1, ground, 196.6]]], finish: "concrete" }),
  // The low wall round the terrace, open to the north where the steps go down.
  parapet({ path: [[102.9, 0.85, 185.05], [103.75, 0.85, 185.05], [103.75, 0.85, 196.6], [100.7, 0.85, 196.6]], thick: 0.4 }),
  steps({ at: [101.7, 185], faces: "n", wide: 2, top: ground, bottom: -1.3, landing: 0.02, tread: 0.32, finish: "concrete", cheeks: null, rails: "sides" }),
  plant({ at: [91.4, 194.1], y: 7.55, size: [1.9, 0.55, 1.6] }),
];

export const informationScience = hallSite(
  { name: "Department of Information Science", floor: 0, walls: "sandstone", masses, parts },
  { footprints: ["Department of Information Science"], asDrawn: true },
);
