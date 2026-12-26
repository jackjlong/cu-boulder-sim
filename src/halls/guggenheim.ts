import {
  arched, beside, box, columns, even, flat, gable, glassDoors, hallSite, louvred, panel, punched, railing, row, scanned, steps, woodDoors, chimney,
  type Mass, type Pt, type ScanPlane,
} from "../kit/index.ts";
import type { Site } from "../site.ts";
import { buffBrick, cornice, ionic, slab } from "./parts/west.ts";

// Guggenheim Geography, 1909, the old law school. Two storeys of buff brick over a stone basement, a slate hip and an Ionic
// portico on the north side. Outline: survey way/46197734, which follows the roof edge. Walls, roofs, stairs: laser scan, 2020.
// Photograph GUGG-guggenheim-cu: camera solved to about 0.1 m, and all heights and the window grid of the front come from it.
// GUGG-guggenheim shows the portico close up. The windows of the other three sides copy the front, which is a guess. The
// scan has the three south dormers, the two at the ends and the south stairs; their windows are guesses.

const floor = 11.1; // photo and scan: floor of the portico
const up = (y: number) => y - floor;
const mid = -287.95, north = 49.4, south = 66.1, west = -305.7, east = -269.9;
const xs = (...list: number[]) => beside(...list.map((x) => [x, 0] as const));
const both = (...list: number[]) => xs(...list.flatMap((d) => [mid - d, mid + d]));

const cream = { finish: "limestone", frame: 0.08 } as const;
const upper = punched({ w: 1.35, h: 2.95, deep: 0.24, surround: null, sill: null, sash: { ...cream, lights: [1, 2], transom: 0.27, upper: [1, 1] } });
const lower = punched({ w: 1.4, h: 2.45, deep: 0.24, surround: null, sill: { high: 0.17, out: 0.07, horn: 0.12 }, sash: { ...cream, lights: [1, 2] } });
const cellar = punched({ w: 1.15, h: 1.75, deep: 0.3, surround: null, sill: { high: 0.12, out: 0.04 }, sash: { ...cream, lights: [2, 2] } });
const sunk = panel({ w: 1.3, h: 1.0, deep: 0.04, fill: { kind: "blind", finish: buffBrick } });

const out = [9.7, 12.85, 16.0], near = [2.9, 6.35];
const hipped: ScanPlane[] = [[-287.58, 24.11, 53.42, 30.3, 0], [-288.94, 24.18, 61.71, 30.1, 180], [-272.31, 23.02, 57.9, 29.7, 90], [-303.01, 23.42, 57.99, 29.5, 270]];
const coal = { edge: "black", soffit: "black", gutter: "black" } as const;
const slate = { cover: "slate", ...coal } as const;

/** South dormers. Scan: hipped roofs from 23.9 to 26.5. */
const dormer = (x0: number, x1: number, planes: ScanPlane[], count: number, high: number): Mass => ({
  name: "south dormer", outline: box(x0, x1, 59, 65.7), foot: 21, walls: buffBrick, roof: scanned(planes, { ...slate, over: 0.3, overRake: 0.3, gutter: null }),
  faces: [{ on: "s", rows: [row(up(22.35), even(count, 0.3, 0.3), punched({ w: 1.05, h: high, deep: 0.15, surround: { wide: 0.1 }, sill: { high: 0.1 }, sash: { ...cream, lights: [1, 2] } }))] }],
});
const endDormer = (x0: number, x1: number, side: "e" | "w"): Mass => ({
  name: "end dormer", outline: box(x0, x1, 57.05, 59.15), foot: 22, walls: "slate", roof: gable({ eave: 23.95, ridge: 24.45, along: 90, ...slate, over: 0.15, overRake: 0.12, gutter: null }),
  faces: [{ on: side, rows: [row(up(22.75), even(1), louvred({ w: 1.5, h: 1.0 }))] }],
});
const cheek = (x0: number, x1: number, n: number, s: number, y: number): Mass => ({ name: "stair wall", outline: box(x0, x1, n, s), walls: buffBrick, bands: [{ y: y - floor - 0.2, high: 0.2, out: 0.06 }], roof: flat({ y, cover: "limestone", coping: "limestone" }) });

const cols: Pt[] = [-4.85, -1.6, 1.6, 4.85].map((d) => [mid + d, 46.68] as const);
const inner = [cols[1], cols[2]], outer = [cols[0], cols[3]];
const ring = (w: number, e: number, n: number, s: number) => box(w, e, n, s).map(([x, z]) => ({ x, z }));

export const guggenheim: Site = hallSite(
  {
    name: "Guggenheim Geography",
    floor,
    walls: buffBrick,
    masses: [
      {
        name: "hall", outline: box(west, east, north, south),
        roof: scanned(hipped, { ...slate, over: 0.85, thick: 0.34, tails: 0.62, caps: "tiles", pipes: [[0, 1.5], [0, 10.9], [0, 24.8], [0, 34.2], [2, 1.5], [2, 34.2]] }),
        bases: [{ to: up(11.25), finish: "buffAshlar", out: 0.1 }],
        bands: [{ y: up(11.25), high: 0.14, out: 0.13 }, { y: up(16.36), high: 0.22, out: 0.05 }, { y: up(20.12), high: 0.12, out: 0.05 }, { y: up(20.75), high: 0.5, out: 0.24, finish: "black" }],
        faces: [
          {
            on: "n",
            rows: [
              row(up(16.58), both(...out, ...near), upper), row(up(12.15), both(...out, ...near), lower), 
              row(up(8.5), both(...out), cellar), row(up(15.3), both(...near), { ...sunk, h: 0.9 }),
              row(up(16.58), xs(mid), upper), row(up(15.0), xs(mid), panel({ w: 1.9, h: 1.2, deep: 0.05 })), 
              row(0.03, xs(mid), woodDoors({ w: 1.95, h: 3.2, deep: 0.4, surround: { wide: 0.14, moulded: false }, doors: { finish: "black", style: "glazed", leaf: 2.3 } })),
            ],
          },
          { on: ["e", "w"], rows: [row(up(16.58), even(5), upper), row(up(12.15), even(5), lower), row(up(8.7), even(5), cellar)] },
          {
            on: "s",
            rows: [
              row(up(16.58), both(...out, 3.3, 6.35), upper), row(up(12.15), both(...out, 3.3, 6.35), lower), row(up(8.85), both(...out, 6.35), { ...cellar, h: 1.6 }),
              row(up(16.58), xs(-287.5), upper), row(up(10.7), xs(-287.5), glassDoors({ w: 1.9, h: 3.0, surround: { wide: 0.25 } })),
            ],
          },
        ],
      },
      {
        // Scan: ridge 23.75, its edge at z 45.5. Photo: a small round window with four long stones.
        name: "pediment", outline: box(mid - 5.2, mid + 5.2, 46.2, 53), foot: 20.5, soffit: "limestone",
        roof: scanned([[-285.88, 22.77, 48.51, 22.8, 90], [-290.05, 22.77, 48.35, 22.8, 270]], { ...slate, over: 0.75, overRake: 0.72, thick: 0.34, tails: 0.62, caps: null }),
        faces: [{ on: "n", rows: [row(up(21.95), beside([mid, 0]), arched({ w: 0.72, h: 0.72, deep: 0.2, surround: { wide: 0.24, out: 0.04, stones: 9 }, sill: { high: 0.2, out: 0.04, horn: 0.24 } }))] }],
      },
      { name: "entablature", outline: box(mid - 5.2, mid + 5.2, 46.2, north), foot: 19.62, soffit: "limestone", walls: "limestone", bands: [{ y: up(20.02), high: 0.08, out: 0.04 }], roof: flat({ y: 20.6 }) },
      // Scan: 11.95 at the top, z 42.4 to 45.7. The outer columns stand on these walls.
      cheek(-294.05, -291.45, 42.4, north, 11.95), cheek(-284.45, -281.85, 42.4, north, 11.95),
      cheek(-289.6, -288.6, south, 69.4, 11.35), cheek(-289.6, -288.6, 69.4, 71.2, 10.25), cheek(-286.4, -285.4, south, 69.4, 11.35), cheek(-286.4, -285.4, 69.4, 71.2, 10.25),
      dormer(-297.25, -292.15, [[-296.39, 24.59, 62.93, 30.3, 270], [-293.12, 24.65, 62.87, 28.9, 90], [-294.68, 24.23, 65.11, 29.5, 180]], 3, 1.45),
      dormer(-283.35, -278.1, [[-282.9, 25.64, 62.08, 29.5, 270], [-279.64, 25.63, 61.83, 31.1, 90], [-280.6, 25.1, 65.6, 29.5, 180]], 3, 2.1),
      dormer(-289.25, -286.15, [[-288.6, 24.35, 63, 27, 270], [-286.7, 24.35, 63, 27, 90], [-287.6, 24.1, 65.6, 29.5, 180]], 2, 1.45),
      endDormer(-303.6, -299, "w"), endDormer(-275, -271.1, "e"),
      chimney({ at: [-298.1, 60.9], size: [1.35, 1.2], foot: 22, top: 28.45, style: "plain" }),
    ],
    parts: [
      // The moulded shelf over each lower window.
      ...[...out, ...near].flatMap((d) => [-d, d]).map((d) => slab({ at: [mid + d, north], faces: 0, u: [-0.9, 0.9], y: [14.92, 15.06], out: [0, 0.14], finish: "limestone", far: false })),
      ...[...out, 3.3, 6.35].flatMap((d) => [-d, d]).map((d) => slab({ at: [mid + d, south], faces: 180, u: [-0.9, 0.9], y: [14.92, 15.06], out: [0, 0.14], finish: "limestone", far: false })),
      ...[0, 1, 2, 3, 4].flatMap((i) => [[west, 270], [east, 90]].map(([x, faces]) => slab({ at: [x, north + 1.67 + 3.34 * i], faces, u: [-0.9, 0.9], y: [14.92, 15.06], out: [0, 0.14], finish: "limestone", far: false }))),
      slab({ at: [mid, north], faces: 0, u: [-1.3, 1.3], y: [14.66, 14.84], out: [0, 0.16], finish: "limestone", far: false }),
      columns({ at: inner, foot: 11.4, top: 19.35, radius: 0.52, base: 0.35, capital: 0.12, solid: true }),
      columns({ at: outer, foot: 11.95, top: 19.35, radius: 0.52, base: 0.35, capital: 0.12 }),
      ionic({ at: cols, faces: 0, top: 19.62, radius: 0.5 }),
      ...inner.map((at) => slab({ at, faces: 0, u: [-0.68, 0.68], y: [11.05, 11.42], out: [-0.68, 0.68], finish: "limestone" })),
      // Brick piers on the wall behind the columns.
      ...[-4.75, -1.6, 1.6, 4.75].flatMap((d) => [
        slab({ at: [mid + d, north], faces: 0, u: [-0.5, 0.5], y: [11.1, 18.95], out: [0, 0.24], finish: buffBrick }),
        slab({ at: [mid + d, north], faces: 0, u: [-0.58, 0.58], y: [18.95, 19.62], out: [0, 0.34], finish: "limestone" }),
      ]),
      cornice({ at: [mid, 46.2], faces: 0, u: [-5.2, 5.2], y: 20.58, high: 0.85, out: 0.72, finish: "black" }),
      ...[90, 270].map((faces) => cornice({ at: [mid + (faces === 90 ? 5.2 : -5.2), 47.6], faces, u: [-1.4, 1.4], y: 20.58, high: 0.5, out: 0.3, finish: "black" })),
      // The lamp in the ceiling.
      slab({ at: [mid, 47.6], faces: 0, u: [-0.16, 0.16], y: [19.3, 19.62], out: [-0.16, 0.16], finish: "limestone", far: false }),
      steps({ at: [mid, north], faces: "n", wide: 7.0, top: floor, landing: 3.8, cheeks: null, rails: null }),
      ...[-1.5, 1.5].map((d) => railing({ path: [[mid + d, 11.1, 45.4], [mid + d, 8.95, 40.9]], gap: 2 })),
      steps({ at: [-287.5, south], faces: "s", wide: 2.2, top: 10.7, landing: 1.0, cheeks: null, rails: null }),
    ],
  },
  {
    footprints: ["Guggenheim Geography"],
    clear: [[-295, -281, 36, 47], [-291, -284, 68, 77]],
    // The portico is open, so the walls stop the walker and not the mapped outline.
    ownWalls: true,
    rings: [ring(west, east, north, south), ring(-294.05, -291.45, 42.4, north), ring(-284.45, -281.85, 42.4, north), ring(-289.6, -288.6, south, 71.2), ring(-286.4, -285.4, south, 71.2)],
  },
);
