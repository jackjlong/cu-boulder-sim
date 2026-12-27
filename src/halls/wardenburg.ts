import {
  box, chimney, curtain, flat, glassDoors, plant, punched, ribbon, row, scanned,
  type Opening, type ScanPlane,
} from "../kit/index.ts";
import { framed, openHall } from "./parts/science.ts";

// Wardenburg Health Center, 1959. Outline: survey way/46371932. Roofs: laser scan, 2020.
// One solved photograph across the field, WARD-wardenburg-cu (to 0.15 m), for the north and east sides.
// Guesses: the south and west sides and the parts of the north side behind trees, which repeat the known windows.

const floor = 2.8;
const up = (y: number) => y - floor;
const stone = "limestone" as const;
const edge = { over: 0.4, edge: "metal" } as const;
const W = 128.9, E = 196.35, N = 366.3, S = 380.4;

const pane = (w = 1.35, h = 1.65, more: Partial<Opening> = {}): Opening =>
  punched({ w, h, deep: 0.14, surround: { finish: stone, wide: 0.15, out: 0.04, foot: true }, sill: null, fill: { kind: "sash", frame: 0.06, lights: [1, 1] }, ...more });
const upper = up(8.87), lower = up(5.15);
/** Places on a north side whose left end, seen from outside, is at `east`. */
const north = (east: number, ...xs: number[]) => xs.map((x) => east - x);
const slopes: ScanPlane[] = [[151.66, 12.83, 369.5, 22.4, 0], [148.31, 12.85, 377.16, 22.3, 180], [131.61, 12.66, 372.54, 22.2, 270], [194.17, 12.33, 373.6, 21.7, 90]];
const many = (first: number, last: number, gap: number) => Array.from({ length: Math.floor((last - first) / gap + 1.001) }, (_, i) => first + i * gap);

export const wardenburg = openHall(
  {
    name: "Wardenburg Health Center", floor, walls: "sandstoneThin",
    masses: [
      {
        name: "long range", outline: box(W, E, N, S), roof: scanned(slopes, edge),
        faces: [
          {
            on: "n",
            rows: [
              row(upper, north(E, 169.6, 172.7), pane(1.05)), row(upper, north(E, 165.4, 161.1, 151.8, 149.05, 144.05, 141.3, 136.5, 132.4), pane()), row(upper, north(E, 185.6, 189.4, 193.2), pane()),
              row(lower, north(E, 185.6, 189.4, 193.2), pane(1.35, 1.55)), row(up(5.4), north(E, 171.2), ribbon({ w: 6.2, h: 1.95, cols: 7, sill: null, surround: null })),
              row(up(5.45), north(E, 164.5, 161.9, 155.6, 151.8, 147.6, 143.8, 134.2, 131.4), pane(1.15, 1.85)), row(up(2.95), north(E, 172.3, 169.3), pane(0.95, 1.1)), row(up(3.07), north(E, 137.9), glassDoors({ w: 2, h: 2.7 })),
            ],
          },
          {
            on: "e", bands: [{ y: up(7.4), high: 0.18, out: 0.05, finish: stone }],
            rows: [row(lower, [2.8, 6.85, 10.95], pane(1.35, 1.55)), row(up(1.72), [6.9], ribbon({ w: 11.4, h: 1.95, cols: 3, stone: 0.42, deep: 0.5, sill: null, surround: null, fill: { kind: "sash", frame: 0.06, lights: [4, 2] } }))],
          },
          { on: "s", rows: [row(upper, [...many(2.6, 32, 3.6), 53.5, 57.2, 60.9, 64.6], pane()), row([lower, up(1.95)], [53.5, 57.2, 60.9, 64.6], pane(1.35, 1.55))] },
          { on: "w", rows: [row([upper, lower], [3, 7, 11], pane())] },
        ],
      },
      // Photo: a flat canopy over the three wide lights on the east side.
      { name: "east canopy", outline: box(E - 0.1, E + 1.15, 366.9, 379.7), foot: 3.95, soffit: "limestone", walls: "metal", roof: flat({ y: 4.12, parapet: 0.05, coping: "metal" }) },
      // Photo: a band of tile runs above the ground storey of the west range.
      { name: "tile band", outline: box(129.4, 176.2, N - 1.05, N + 0.05), foot: 7.42, soffit: "boarding", walls: stone, roof: scanned([[152, 8.1, N - 0.5, 38, 0]], { over: 0.15, overRake: 0.05, edge: "metal", gutter: null }) },
      {
        name: "south wing", outline: box(163.2, 178.5, 373.5, 417.45), roof: scanned([[166.6, 12.91, 396.53, 22.4, 270], [174.75, 12.96, 396.82, 22.6, 90], [170.71, 12.41, 415.15, 22.3, 180]], edge),
        faces: [
          {
            on: "e", bands: [{ y: up(7.4), high: 0.18, out: 0.05, finish: stone }],
            rows: [
              row(up(9.2), [5.4], ribbon({ w: 7, h: 1.45, cols: 5, stone: 0.14, sill: null, surround: { finish: stone, wide: 0.14, out: 0.04, foot: true } })), row(up(6.55), [10.95], pane(1, 2.65, { fill: { kind: "sash", frame: 0.06, lights: [1, 2] } })),
              row(upper, many(14.6, 34.6, 4), pane()), row(lower, [2.6, 6.8, ...many(14.6, 34.6, 4)], pane(1.35, 1.55)), row(up(1.95), many(18.6, 34.6, 4), pane(1.35, 1.4)),
            ],
          },
          { on: "w", rows: [row(upper, many(24, 41, 4), pane()), row(lower, many(24, 41, 4), pane(1.35, 1.55)), row(upper, [8.6, 12.6, 16.6, 20], pane())] },
          { on: "s", rows: [row([upper, lower], [3.4, 7.65, 11.9], pane())] },
        ],
      },
      {
        name: "court range", outline: [[W, S - 0.1], [163.3, S - 0.1], [163.3, 395.6], [158.42, 395.6], [158.42, 386.7], [W, 386.7]], roof: flat({ y: 8.1, parapet: 1.05, coping: stone, copingHigh: 0.12 }),
        faces: [{ on: 4, rows: [row(up(5.35), many(2.6, 27, 3.6), pane(1.6, 1.6))] }, { on: 3, rows: [row(up(5.35), [2.3, 6], pane(1.6, 1.6))] }, { on: 2, rows: [row(up(4.75), [2.4], glassDoors({ w: 1.9, h: 2.5 }))] }, { on: 5, rows: [row(up(5.35), [3.2], pane())] }],
      },
      {
        // The entrance: one tall sheet of glass in a stone frame, under a roof that climbs to two chimneys.
        name: "entrance bay", outline: box(176.15, 182.4, 364.75, 369.95), roof: scanned([[176.21, 15.16, 370.58, 22.6, 0]], { ...edge, overRake: 0.12, edge: stone }),
        faces: [{
          on: "n", rows: [
            row(up(3.02), [3.28], glassDoors({ w: 3.1, h: 1.94, deep: 0.5, surround: null, doors: { leaves: 2 } })), row(up(5.2), [3.28], curtain({ w: 4.25, h: 4.1, cols: 5, rows: 3, deep: 0.3, surround: { finish: stone, wide: 0.34, head: 0.8, out: 0.06 } })),
            row(up(11.05), [3.2], ribbon({ w: 3.85, h: 1.25, cols: 3, stone: 0.18, sill: null, surround: { finish: stone, wide: 0.14, out: 0.04, foot: true } })),
          ],
        }],
      },
      { name: "entrance canopy", outline: box(176.6, 181.6, 363.5, 364.8), foot: 4.95, walls: "metal", soffit: "metal", roof: flat({ y: 5.12, parapet: 0.04, coping: "metal" }) },
      {
        name: "upper house", outline: box(165.4, 183.1, 369.9, 378.7), foot: 11, roof: scanned([[176.21, 15.16, 370.58, 22.6, 0], [173.83, 15.87, 376.49, 21.8, 180]], { ...edge, over: 0.25, overRake: 0.15, edge: stone }),
        faces: [{ on: "n", rows: [row(up(13.55), [12.7, 9.4], framed(2.3, 1.05, { cols: 2, stone: 0.12 }))] }],
      },
      chimney({ at: [181.75, 374.7], size: [2.7, 4], foot: 12, top: 18.85, openings: [2, 4], roof: { edge: stone } }), chimney({ at: [166.75, 374.6], size: [2.7, 4], foot: 12, top: 18.85, openings: [2, 4], roof: { edge: stone } }),
      chimney({ at: [171.2, 400.4], size: [3.6, 2.3], foot: 12.5, top: 16.85, openings: [3, 2] }),
    ],
    parts: [plant({ at: [140, 383.5], y: 8.1, size: [2.8, 1.3, 2.2], kind: "unit" }), plant({ at: [152, 383.5], y: 8.1, size: [2.8, 1.3, 2.2], kind: "unit" })],
  },
  { footprints: ["Wardenburg Health Center"], clear: [[181, 191, 418, 430], { x: 290.5, z: 255.1, r: 1 }], clearPlanted: [[152, 178, 351, 364], { x: 180, z: 359, r: 4 }] },
);
