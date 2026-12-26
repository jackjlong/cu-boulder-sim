import {
  blocks, box, flat, glassDoors, hallSite, louvred, plant, portal, punched, railing, ribbon, row, scanned, wall,
  type FaceSpec, type Opening, type Part, type Pt, type ScanPlane, type Vec,
} from "../kit/index.ts";
import { framed, post } from "./parts/science.ts";

// Benson Earth Sciences, 1997. Outline: survey way/46493421. Roofs: laser scan, 2020.
// One solved photograph of the south front, BESC-benson-cu (to 0.15 m near the entrance, 0.4 m at the far end).
// Guesses: the north, west and east sides, which repeat the south windows, and the far half of the east block.

const floor = -7.55;
const up = (y: number) => y - floor;
const stone = "limestone" as const, concrete = "concrete" as const;
const edge = { over: 0.35, edge: "clayDark", spouts: [] } as const;

// Photo: windows of two by three panes in thin stone frames.
const pane = (w = 1.15, h = 1.55, more: Partial<Opening> = {}): Opening =>
  punched({ w, h, deep: 0.16, surround: { finish: stone, wide: 0.13, out: 0.03, foot: true }, sill: null, fill: { kind: "sash", frame: 0.05, lights: [2, 3] }, ...more });
const high = pane(1.02, 1.32), low = pane(1.2, 1.67);
const storeys = [up(-2.16), up(2.17)];

const slopes: ScanPlane[] = [[415.58, 11.03, 69.24, 29.3, 0], [415.92, 11.33, 85.98, 26, 180], [416, 13.15, 77.7, 0, 0]];
const south = 92, back = 88.4;
/** Places on a south side that starts at `west`. */
const from = (west: number, ...xs: number[]) => xs.map((x) => x - west);

/** Photo: the plinths of the two stone globes, and the ground they stand on. */
const plinths = [[436.7, 102.75, -7.65], [445, 102.5, -7.85]] as const;
const stoop: Part = ({ sink, wall: stop }) => {
  // Two stone globes on plinths before the entrance.
  for (const [x, z, y0] of plinths) {
    const ring = (r: number, y: number, n: number): Vec[] => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * Math.PI * 2), y, z + r * Math.sin((i / n) * Math.PI * 2)]);
    const n = sink.far ? 6 : 20, m = sink.far ? 3 : 12, r = 0.47, mid = y0 + 1.78;
    for (let j = 0; j < m; j++) {
      const a = (j / m) * Math.PI, b = ((j + 1) / m) * Math.PI, A = ring(r * Math.sin(a), mid + r * Math.cos(a), n), B = ring(r * Math.sin(b), mid + r * Math.cos(b), n);
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n, c = ((i + 0.5) / n) * Math.PI * 2, t = (a + b) / 2, out: Vec = [Math.cos(c) * Math.sin(t), Math.cos(t), Math.sin(c) * Math.sin(t)];
        sink.face(globe, j === 0 ? [A[i], B[i], B[k]] : j === m - 1 ? [A[i], B[i], A[k]] : [A[i], B[i], B[k], A[k]], out);
      }
    }
    sink.face(stone, [[x - 0.64, y0 + 0.83, z - 0.64], [x - 0.64, y0 + 0.83, z + 0.64], [x + 0.64, y0 + 0.83, z + 0.64], [x + 0.64, y0 + 0.83, z - 0.64]], [0, 1, 0]);
    if (!sink.far) {
      const drum = (r0: number, r1: number, low: number, top: number) => {
        const A = ring(r0, low, 16), B = ring(r1, top, 16);
        for (let i = 0; i < 16; i++) { const k = (i + 1) % 16, c = ((i + 0.5) / 16) * Math.PI * 2; sink.face(stone, [A[i], B[i], B[k], A[k]], [Math.cos(c), 0, Math.sin(c)]); }
        sink.face(stone, B, [0, 1, 0]);
      };
      drum(0.5, 0.42, y0 + 0.82, y0 + 1.12); drum(0.2, 0.14, y0 + 1.12, mid - r + 0.02);
    }
    stop([[x - 0.6, z - 0.6], [x + 0.6, z - 0.6], [x + 0.6, z + 0.6], [x - 0.6, z + 0.6]] as const satisfies readonly Pt[]);
  }
};
const globe = blocks({ high: 2, long: 2, mix: [{ color: [0.1, 0.065, 0.06], share: 1 }], joint: [0.1, 0.065, 0.06], gap: 0.001, rough: 0, vary: 0.05 });

export const benson = hallSite(
  {
    name: "Benson Earth Sciences", floor, walls: "sandstoneThin",
    masses: [
      {
        // Three stone blocks stand forward of the south wall, each with a lower one at its side.
        name: "west range", outline: [[393.6, 64.6], [438, 64.6], [438, south], [430, south], [430, back], [419.7, back], [419.7, south], [411.9, south], [411.9, back], [401.7, back], [401.7, south], [393.6, south]],
        roof: scanned(slopes, edge),
        faces: [
          { on: 2, rows: [row(storeys, from(430, 432.3, 435.3), pane()), row(up(6.45), from(430, 432.4, 435.5), high)] },
          { on: 6, rows: [row(storeys, from(411.9, 413.9, 417.1), pane()), row(up(6.45), from(411.9, 414.35, 417.4), high)] },
          { on: 10, rows: [row(storeys, from(393.6, 395.6, 398.8), pane()), row(up(6.45), from(393.6, 396, 399.1), high)] },
          // Photo: dark louvres in the wall between the blocks.
          { on: [4, 8], rows: [row(up(5.1), [5.45], louvred({ w: 3.3, h: 3.9, surround: { finish: stone, wide: 0.15 } }))] },
          { on: 0, rows: [row([up(-6.42), ...storeys, up(6.45)], Array.from({ length: 14 }, (_, i) => 2.2 + i * 3.08), pane())] },
          { on: 11, rows: [row([up(-6.42), ...storeys, up(6.45)], [3, 6.2, 17.5, 20.7, 24], pane())] },
          { on: 1, rows: [row([up(6.45)], [3.2, 23.4], high)] },
        ],
      },
      { name: "west range deck", outline: box(393.75, 437.85, 74.6, 80.9), foot: 12.9, walls: "metal", roof: flat({ y: 13.2, parapet: 0.08, coping: "metal" }) },
      ...([[401.6, 405.4, 403.3], [409.3, 412, 410.7], [419.6, 423.1, 420.4], [426.9, 430.1, 429]] as const).map(([w, e, x], i) => ({
        name: "low block " + (i + 1), outline: box(w, e, back - 0.1, south), roof: scanned([[420.86, 4.74, 90.71, 25, 180]], { ...edge, overRake: 0.1 }), faces: [{ on: "s" as const, rows: [row(storeys, [x - w], pane())] }],
      })),
      ...[405.3, 423].map((w) => ({ name: "recess", outline: box(w, w + 4.1, back - 0.1, 90.3), walls: concrete, roof: flat({ y: 1.95, parapet: 0.1, coping: "metal" }) })),
      {
        // Photo: a low aisle of tile along the south foot.
        name: "south aisle", outline: box(393.6, 437.3, back + 0.1, 94.5), roof: scanned([[416.54, -3.79, 93.13, 16.7, 180]], { ...edge, overRake: 0.1, gutter: "metal" }),
        bands: [{ y: up(-4.55), high: 0.3, out: 0.03, finish: stone }],
        faces: [
          { on: "s", rows: [row(up(-6.42), from(393.6, 395.8, 399, 402.2, 405.4, 408.7, 412.1, 415.45, 418.6, 428.3, 431.5, 434.7), low), row(up(-7.27), from(393.6, 421.9, 425.15), pane(1.95, 2.5, { fill: { kind: "sash", frame: 0.05, lights: [2, 2] } }))] },
          { on: "w", rows: [row(up(-6.42), [3], low)] },
        ],
      },
      // Scan: this one is roofed round an open well.
      { name: "west plant house", outline: [[394, 73.2], [402.6, 73.2], [402.6, 81], [400.8, 81], [400.8, 77], [396, 77], [396, 81], [394, 81]], foot: 12.5, walls: "sandstoneThin", roof: flat({ y: 17.55, parapet: 0.12, coping: stone, copingHigh: 0.12 }), faces: [{ on: 0, rows: [row(up(14.6), [2.6, 5.8], louvred({ w: 2, h: 1.8 }))] }] },
      { name: "west plant house, south", outline: box(394, 402.6, 81, 82.6), foot: 12.5, walls: "sandstoneThin", roof: flat({ y: 17.55, parapet: 0.12, coping: stone, copingHigh: 0.12 }), faces: [{ on: "s", rows: [row(up(14.6), [2.8, 6], louvred({ w: 2, h: 1.8 }))] }] },
      { name: "west plant well", outline: box(395.9, 400.9, 76.9, 81.1), foot: 12.5, walls: "metal", roof: flat({ y: 13.7 }) },
      { name: "east plant house", outline: box(430.3, 438, 73.6, 82.7), foot: 12.5, walls: "sandstoneThin", roof: flat({ y: 17.3, parapet: 0.25, coping: stone, copingHigh: 0.12 }), faces: [{ on: ["n", "s"], rows: [row(up(14.6), [2.4, 5.3], louvred({ w: 2, h: 1.8 }))] }] },
      // The entrance: a concrete front with one tall arch, a terrace on it, and a glazed hall behind.
      {
        name: "south entrance", outline: box(437.2, 445.1, back, 91.8), walls: concrete, roof: flat({ y: 0.72, parapet: 0.2, coping: concrete, copingHigh: 0.2, copingOut: 0.16 }),
        bands: [{ y: up(-2.35), high: 0.03, out: 0.012, finish: stone }, { y: up(-4.8), high: 0.03, out: 0.012, finish: stone }],
        faces: [{
          on: "s", rows: [row(up(-7.55), [3.95], portal({
            w: 4.1, h: 6.55, surround: { finish: stone, wide: 0.42, out: 0.09, moulded: true },
            room: { deep: 0.5, walls: concrete, ceiling: concrete, floor: concrete, back: [{ at: 2.05, put: glassDoors({ w: 4.06, h: 6.51, deep: 0.05, head: "round", surround: null, doors: { leaves: 4, leaf: 2.42 } }) }] },
          }))],
        }],
      },
      { name: "hall between", outline: box(437.9, 445.1, 78.4, back + 0.1), walls: concrete, roof: flat({ y: 5.2, parapet: 0.12, coping: "metal" }), faces: [{ on: "s", rows: [row(up(1.05), [3.6], ribbon({ w: 6.2, h: 3.7, cols: 5, sill: null }))] }] },
      { name: "skylight", outline: box(441.1, 443.7, 78.4, back), foot: 5, walls: "metal", roof: flat({ y: 9.2, parapet: 0.06, coping: "metal" }), faces: [{ on: "s", rows: [row(up(5.5), [1.3], ribbon({ w: 2.1, h: 3.3, cols: 2, surround: null, sill: null }))] }, { on: ["e", "w"], rows: [row(up(5.7), [2.6, 7.4], ribbon({ w: 4.3, h: 2.9, cols: 4, surround: null, sill: null }))] }] },
      { name: "link", outline: box(437.9, 445.1, 71, 78.5), walls: concrete, roof: flat({ y: 9.45, parapet: 0.15, coping: "metal" }), faces: [{ on: "n", rows: [row(up(1.3), [3.6], ribbon({ w: 6.2, h: 3.2, cols: 5, sill: null })), row(up(5.4), [3.6], ribbon({ w: 6.2, h: 3.2, cols: 5, sill: null }))] }] },
      { name: "north entrance", outline: box(437.9, 445.1, 64.7, 71.1), walls: concrete, roof: flat({ y: 0.75, parapet: 0.2, coping: concrete }), faces: [{ on: "n", rows: [row(up(-8.05), [4.3], glassDoors({ w: 3.6, h: 3, doors: { leaves: 3 } })), row(up(-3.8), [3.6], framed(4.6, 2.6, { cols: 3, stone: 0.1 }))] }] },
      {
        name: "east block", outline: [[445, 64.6], [458.9, 64.6], [458.9, 74.26], [455.74, 74.26], [455.74, 80.78], [458.9, 80.78], [458.9, south], [445, south]],
        roof: scanned([[451.93, 8.09, 69.69, 29.5, 0], [451.96, 8, 86.31, 26.2, 180], [452, 9.52, 77.7, 0, 0]], edge),
        faces: [
          { on: 6, rows: [row(up(1.95), [2.3, 5.4, 8.5, 11.6], pane())] },
          { on: 0, rows: [row([up(-6.42), ...storeys], [2.3, 5.4, 8.5, 11.6], pane())] },
          { on: [1, 5], rows: [row([up(-6.42), ...storeys], [2.5, 6.6], pane())] },
          { on: 3, rows: [row(up(-7.65), [3.24], glassDoors({ w: 2.4, h: 3, doors: { leaves: 2 } })), row([up(-2.4), up(1.95)], [3.24], framed(3.6, 2.6, { cols: 2, stone: 0.1 }))] },
        ],
      },
      { name: "east block deck", outline: box(445.05, 458.75, 75.1, 80.6), foot: 9.3, walls: "metal", roof: flat({ y: 9.55, parapet: 0.08, coping: "metal" }) },
      {
        name: "south-east aisle", outline: box(445, 458.95, south - 0.1, 94.75), roof: scanned([[453.12, 0.2, 93.46, 15.5, 180]], { ...edge, overRake: 0.1, gutter: "metal" }), bands: [{ y: up(-0.72), high: 0.42, out: 0.03, finish: stone }],
        faces: [{ on: "s", rows: [row([up(-6.42), up(-2.16)], [2.3, 5.4, 8.5, 11.6], low)] }],
      },
    ],
    parts: [
      stoop,
      ...plinths.flatMap(([x, z, y0]): Part[] => [post({ at: [[x, z]], size: 1.16, from: -8.4, to: y0 + 0.55, finish: "sandstoneThin", solid: false }), post({ at: [[x, z]], size: 1.28, from: y0 + 0.55, to: y0 + 0.83, finish: stone, solid: false })]),
      railing({ path: [[437.5, 0.72, 91.5], [444.8, 0.72, 91.5]], high: 1.05, finish: "black" }),
      // Photo: a low concrete kerb, 0.4 m high, beside the walk to the door.
      wall({ from: [420, 100], to: [434.5, 101], thick: 0.4, top: -7.4, finish: concrete }),
      plant({ at: [410, 77.6], y: 13.2, size: [3, 1.4, 2.2], kind: "unit" }), plant({ at: [421.5, 77.4], y: 13.2, size: [2.6, 1.6, 2.4], kind: "unit" }), plant({ at: [427, 78], y: 13.2, size: [2, 1, 2], kind: "unit" }),
    ],
  },
  { footprints: ["Benson Earth Sciences"] },
);
