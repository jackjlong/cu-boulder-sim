import {
  beside, blocks, box, chimney, flat, hallSite, paired, punched, railing, row, scanned, steps, woodDoors,
  type Mass, type Part, type Pt, type Row,
} from "../kit/index.ts";
import { paint, slab } from "./parts/west.ts";

// Albert and Vera Ramirez Temporary Building 1, the University Hospital of 1898. Red painted brick with grooved corners, a
// deep white eave and a hipped shingle roof. Outline: survey way/46275953, which is the edge of the roof. Roof: laser scan, 2020.
// South front and west side: photograph "temporary_building_no._1" (2016), camera solved to about 0.15 m. The low window left
// of the door is hidden by a tree there and comes from a photograph of about 1910, which also shows the east side in part.
// The far windows of the west side, the east side and the north side are a guess.

const floor = -2.9; // photo: foot of the door
const up = (y: number) => y - floor;
const west = 20.87, east = 33.37, south = -187.95, north = -209.4, mid = 27.2;
const xs = (...list: number[]) => beside(...list.map((x) => [x, 0] as const));
const zs = (...list: number[]) => beside(...list.map((z) => [0, z] as const));

const red = blocks({
  high: 0.068, long: 0.21, gap: 0.008, rough: 0, vary: 0.12, joint: [0.26, 0.085, 0.05],
  mix: [{ color: [0.4, 0.125, 0.07], share: 5 }, { color: [0.35, 0.105, 0.06], share: 3 }, { color: [0.45, 0.15, 0.085], share: 2 }],
});
const white = paint(0.72, 0.71, 0.66), tan = paint(0.42, 0.31, 0.22);

const frame = { finish: white, frame: 0.07, bar: 0.05 } as const;
/** Two lights under two small ones, in white wood. */
const cross = (w: number, h: number) => paired({ w, h, deep: 0.14, cols: 2, rows: [h * 0.68, h * 0.32], stone: 0.1, stoneFinish: white, surround: null, sill: { high: 0.1, out: 0.07, horn: 0.06, finish: red }, sash: { ...frame, lights: [1, 1] } });
const single = (w: number, h: number) => punched({ w, h, deep: 0.14, surround: null, sill: { high: 0.1, out: 0.07, horn: 0.05, finish: red }, sash: { ...frame, lights: [1, 2] } });
const door = woodDoors({ w: 2.0, h: 3.08, deep: 0.55, surround: { finish: red, wide: 0.42, head: 0.42, out: 0.1 }, doors: { finish: "black", style: "glazed", leaf: 2.25 } });

const front = [23.75, 27.12, 30.52] as const;
const upperZ = [-193, -195.8, -197.7, -200.9, -203, -206.4], lowerZ = [-193.1, -195.6, -200.1, -202.5, -206.4], cellarZ = [-191.4, -194.2, -197.4, -200.6, -204, -207.4];
const flank = (stairWindow: boolean): Row[] => [
  row(up(1.62), zs(...upperZ), single(1.1, 1.78)), row(up(-2.1), zs(...lowerZ), single(1.15, 2.28)), row(up(-4.05), zs(...cellarZ), single(1.1, 0.78)),
  ...(stairWindow ? [row(up(-0.7), zs(-189.75), single(1.05, 2.2))] : []),
];

/** Bands of brick that stand out a little, as at the foot of the walls and up the corners. */
const course = (y: number) => ({ y: up(y), high: 0.36, out: 0.05, finish: red });
const corners: Part[] = ([[west, south, 180, -1], [east, south, 180, 1], [west, north, 0, 1], [east, north, 0, -1], [west, south, 270, 1], [west, north, 270, -1], [east, south, 90, -1], [east, north, 90, 1]] as const)
  .flatMap(([x, z, faces, side]) => Array.from({ length: 13 }, (_, i) => {
    const y = -1.85 + i * 0.41;
    return slab({ at: [x, z] as Pt, faces, u: side < 0 ? [-0.05, 0.95] : [-0.95, 0.05], y: [y, y + 0.33], out: [0, 0.05], finish: red, far: false });
  }));
/** A white shelf on two small brackets over a window. */
const shelf = (at: Pt, faces: number, half: number, y: number): Part[] => [slab({ at, faces, u: [-half, half], y: [y, y + 0.16], out: [0, 0.26], finish: white, far: false }), slab({ at, faces, u: [-half + 0.1, half - 0.1], y: [y - 0.12, y], out: [0, 0.12], finish: red, far: false })];

/** Stepped brick walls of the front stairs. Scan: tops at -2.1, -2.8 and -3.5. */
const cheeks = [24.95, 29.45].flatMap((x) => ([[south, -186.15, -2.1], [-186.15, -185.05, -2.8], [-185.05, -183.75, -3.5]] as const).map(([z0, z1, y]): Mass => ({
  name: "stair wall", outline: box(x - 0.33, x + 0.33, z0, z1), walls: red, roof: flat({ y, cover: tan, coping: tan }),
})));
const rail = (x: number): Part => railing({ path: [[x, floor, -187.6], [x, floor, -186.9], [x, -4.3, -183.9]], high: 0.92, gap: 1.2, finish: "black" });

export const ramirez = hallSite(
  {
    name: "Ramirez Temporary Building 1",
    floor,
    walls: red,
    masses: [
      {
        name: "hall", outline: box(west, east, north, south),
        roof: scanned([[23.18, 6.21, -197.72, 28.9, 270], [29.75, 6.83, -199.46, 29.2, 90], [26.36, 5.71, -189.96, 29.3, 180], [27.64, 5.84, -208.42, 28.6, 0]], {
          over: 0.82, cover: "shingle", soffit: white, edge: white, thick: 0.2, gutter: white, pipes: [[2, 1.55], [2, 11.4], [3, 4.4], [1, 4.4]],
        }),
        bands: [course(-4.45), course(-4.04), course(-3.63), course(-3.22), course(-2.81), { y: up(-2.4), high: 0.2, out: 0.09, finish: red }, { y: up(1.36), high: 0.14, out: 0.05, finish: red }, { y: up(3.52), high: 0.5, out: 0.06, finish: white }, { y: up(3.9), high: 0.2, out: 0.14, finish: white }],
        faces: [
          { on: "s", rows: [row(up(1.62), xs(...front), cross(1.72, 1.72)), row(up(-2.08), xs(front[2]), cross(1.76, 2.26)), row(up(-1.0), xs(front[0]), cross(1.72, 1.18)), row(0.01, xs(mid), door), row(up(-4.2), xs(front[0], front[2]), single(1.7, 0.85))] },
          { on: "w", rows: flank(true) }, { on: "e", rows: flank(false) },
          { on: "n", rows: [row(up(1.62), xs(23.4, 27.1, 30.8), single(1.15, 1.78)), row(up(-2.1), xs(23.4, 27.1, 30.8), single(1.15, 2.28)), row(up(-4.05), xs(23.4, 30.8), single(1.1, 0.78))] },
        ],
      },
      // Scan: two stacks near the front at 9.3 and one on the west wall at 9.1.
      ...([[25.85, -195.25, 0.95, 0.95, 9.25], [29.0, -195.25, 0.95, 0.95, 9.3], [21.75, -205.8, 0.85, 1.7, 9.1]] as const).map(([x, z, w, d, top]) => chimney({ at: [x, z], size: [w, d], foot: 4.6, top, style: "plain", walls: red })),
      ...cheeks,
    ],
    parts: [
      ...corners,
      ...shelf([front[2], south], 180, 1.25, 0.72), ...shelf([front[0], south], 180, 1.25, 0.72),
      ...lowerZ.flatMap((z) => [...shelf([west, z], 270, 0.85, 0.72), ...shelf([east, z], 90, 0.85, 0.72)]), ...shelf([west, -189.75], 270, 0.8, 1.9),
      // The brick hood over the door.
      slab({ at: [mid, south], faces: 180, u: [-1.6, 1.6], y: [0.72, 1.02], out: [0, 0.2], finish: red }),
      slab({ at: [mid, south], faces: 180, u: [-1.75, 1.75], y: [1.02, 1.14], out: [0, 0.32], finish: red }),
      steps({ at: [mid, south], faces: "s", wide: 3.82, top: floor, landing: 1.05, tread: 0.33, finish: tan, cheeks: null, rails: null }),
      rail(25.5), rail(27.2), rail(28.9),
    ],
  },
  {
    footprints: ["Albert and Vera Ramírez Temporary Building 1"],
    ownWalls: true,
    rings: [box(west, east, north, south), ...cheeks.map(({ outline }) => outline)].map((ring) => ring.map(([x, z]) => ({ x, z }))),
  },
);
