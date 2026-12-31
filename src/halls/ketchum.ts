import {
  arched, beside, box, chimney, even, flat, glassDoors, hallSite, lamp, loggia, middle, panel, portal, punched, railing, ramp, row, scanned, steps, tall, triple, wall, woodDoors,
  type Mass, type Part, type Row, type ScanPlane,
} from "../kit/index.ts";
import { slab } from "./parts/west.ts";

// Ketchum Arts and Sciences, 1938. A long hall with the same tall front at both ends: two towers, an entrance between them
// and a colonnade under a tile skirt. Outline: survey way/46223800. Roofs: laser scan, 2020.
// East front: photograph KTCH-ketchum-east. West front: KTCH-ketchum. Both cameras solved, good to 0.3 m. North side:
// KTCH-ketchum-cu, read by eye against the known eave. The south side copies the north, which is a guess.

const floor = -0.8; // scan: ground -0.9 at the west door, -1.2 on the north, -2.1 at the east door
const up = (y: number) => y - floor;
const xs = (...list: number[]) => beside(...list.map((x) => [x, 0] as const));
const zs = (...list: number[]) => beside(...list.map((z) => [0, z] as const));

/** Middle of the hall. Both ends are written as distances from it. */
const mid = 54.41;
const steel = { finish: "black", bar: 0.03 } as const;
const great = punched({ w: 1.55, h: 5.0, deep: 0.25, surround: { wide: 0.2, head: 0.42, out: 0.02 }, sill: { high: 0.14 }, sash: { ...steel, lights: [4, 9], transom: 0.5, upper: [4, 4] } });
const relieving = arched({ w: 2.55, h: 1.35, relief: true, surround: { finish: "sandstone", wide: 0.45, out: 0.05, stones: 19 } });
const slot = punched({ w: 1.15, h: 0.65, surround: null, sill: { high: 0.08 }, sash: { ...steel, lights: [2, 1] } });
const cellar = punched({ w: 1.25, h: 0.45, surround: null, sill: null, sash: { ...steel, lights: [2, 1] } });
const inner = punched({ w: 1.62, h: 2.5, deep: 0.12, surround: null, sill: { high: 0.1, out: 0.04 }, sash: { ...steel, lights: [4, 5] } });

/** One end of the hall. `door` is the scene height of its entrance floor. */
function front(name: string, s: 1 | -1, door: number): Mass[] {
  const at = (d: number) => mid + s * d, out = s > 0 ? "e" : "w", fall = s > 0 ? 90 : 270;
  const boxed = (d0: number, d1: number, n: number, z: number) => box(Math.min(at(d0), at(d1)), Math.max(at(d0), at(d1)), n, z);
  const plane = (d: number, y: number, slope: number, away = false): ScanPlane => [at(d), y, 68.6, slope, away ? (fall + 180) % 360 : fall];
  const entry = s > 0 ? 37.21 : 37.56;
  const tower = (north: number, south: number, light: number): Mass => ({
    // Scan: ridge 15.6, eave 12.1 on the outside. Photo: the outer eave is 20 cm deep.
    name: name + " tower", outline: boxed(21.7, 32.2, north, south),
    roof: scanned([plane(27.28, 14.21, 22.6), plane(22.6, 15.07, 21, true)], { over: 0.22, overRake: 0.12, edge: "limestone", gutter: "limestone" }),
    faces: [
      { on: out, rows: [row(up(5.0), zs(light), great), row(up(10.05), zs(light), relieving)] },
      { on: ["n", "s"], rows: [row(up(8.2), xs(at(26.5)), tall({ w: 1.0, h: 2.2, surround: { wide: 0.14, head: 0.3 }, sash: { ...steel, lights: [3, 4] } }))] },
    ],
  });
  const stone = up(2.2) - up(door), high = 1.25 - door;
  return [
    {
      name: name + " entrance", outline: boxed(20, entry, 66.19, 71.03),
      roof: scanned([plane(31.1, 10.57, 22.8), plane(23, 13.07, 24, true)], { over: 0.3, overRake: 0.12, edge: "limestone", gutter: "limestone", pipes: s < 0 ? [[3, 0.25]] : [] }),
      faces: [{
        on: out,
        rows: [
          row(up(door), zs(68.7), portal({
            w: 1.75, h: high, head: "flat", deep: 0.2, surround: { wide: 0.6, head: stone - high, out: 0.09, stones: undefined },
            room: { deep: 0.9, walls: "limestone", ceiling: "limestone", back: [{ at: 0.875, put: woodDoors({ w: 1.7, h: high - 0.05, deep: 0.1, surround: null, doors: { finish: "black", leaves: 2, leaf: Math.min(2.6, high - 0.3) } }) }] },
          })),
          row(up(2.95), zs(68.65), punched({ w: 1.65, h: 3.85, deep: 0.25, surround: { wide: 0.2, head: 0.5, out: 0.04 }, sill: null, sash: { ...steel, lights: [5, 8], transom: 0.5, upper: [5, 4] } })),
        ],
      }],
    },
    tower(59.35, 66.65, 62.75),
    tower(70.5, 77.6, 74.3),
    {
      // Scan: skirt from 4.75 at the towers down to 3.85. Photo: four windows behind three round columns.
      name: name + " colonnade", outline: boxed(28, 34.13, 54.46, 83.3),
      roof: scanned([plane(33.32, 4.21, 21)], { over: 0.35, overRake: 0.12, edge: "limestone", gutter: "limestone", caps: null }),
      faces: [{
        on: out,
        rows: [
          row(up(-0.45), zs(60.15, 77.05), loggia({
            w: 2.12, h: 3.7, bays: 4, pier: 0.34, head: "flat", surround: { wide: 0.2, head: 0.28, out: 0.03 }, columns: { finish: "limestone", radius: 0.25, base: 0.14, capital: 0.2 }, sill: { high: 0.16, out: 0.08 },
            room: { deep: 0.55, walls: "limestone", ceiling: "limestone", back: [0, 1, 2, 3].map((i) => ({ at: 1.06 + i * 2.46, sill: 0.62, put: inner })) },
          })),
          ...(s > 0 ? [{ ...row(up(-1.62), zs(56.5, 58.95, 61.4, 63.8, 73.3, 75.8, 78.2, 80.7), cellar), far: false }] : []),
        ],
      }],
    },
    ...([[53.75, 60.6], [76.6, 83.3]] as const).map(([n, z], i): Mass => ({
      // Scan: ridge 7.1, eaves 6.2 outside and 3.9 inside.
      name: name + " wing", outline: boxed(21.72, 31.69, n, z),
      roof: scanned([plane(30.62, 6.61, 20.6), plane(25.57, 5.56, 22.8, true)], { over: 0.3, overRake: 0.12, edge: "limestone", gutter: "limestone" }),
      faces: [
        { on: out, rows: [row(up(5.12), zs(...(i ? [78.75, 80.45, 82.15] : [54.9, 56.6, 58.3])), slot)] },
        // The low windows on the ends follow the one that shows at the edge of KTCH-ketchum-cu.
        { on: [0, 2], rows: [row(up(0.4), xs(at(24), at(27), at(30)), tall({ w: 1.5, h: 2.3, surround: { wide: 0.18, head: 0.35 }, sash: { ...steel, lights: [4, 4] } }))] },
        { on: s > 0 ? "w" : "e", rows: [row(up(0.4), middle(), tall({ w: 1.5, h: 2.3, surround: { wide: 0.18, head: 0.35 }, sash: { ...steel, lights: [4, 4] } }))] },
      ],
    })),
    // Scan: 17.9 at the top, about 2.8 m deep.
    ...[65.75, 71.3].map((z) => chimney({ at: [at(23.6), z], size: [2.7, 1.55], foot: 12.5, top: 18.25, openings: [2, 1] })),
  ];
}

// Long sides. Photo: six bays each way from the door, about 3.15 m apart.
const bays = [1, 2, 3, 4, 5, 6].flatMap((i) => [54.2 - 0.15 - 3.17 * i, 54.2 + 0.15 + 3.17 * i]);
const long: Row[] = [
  row(up(4.25), xs(...bays), punched({ w: 1.85, h: 2.2, deep: 0.2, surround: { wide: 0.2, head: 0.38, out: 0.03 }, sill: { high: 0.1 }, sash: { ...steel, lights: [5, 5] } })),
  row(up(3.45), xs(...bays), panel({ w: 2.2, h: 0.72, deep: 0.02 })),
  row(up(1.05), xs(...bays.flatMap((x) => [x - 0.62, x + 0.62])), punched({ w: 0.72, h: 1.65, surround: null, sill: { high: 0.1, horn: 0.04 }, sash: { ...steel, lights: [2, 4] } })),
  row(up(4.0), xs(54.13), punched({ w: 2.7, h: 2.5, deep: 0.25, surround: { wide: 0.3, head: 0.45, out: 0.05 }, sill: null, sash: { ...steel, lights: [7, 5] } })),
  row(up(-0.3), xs(54.13), glassDoors({ w: 2.3, h: 3.2, deep: 0.6, surround: { wide: 0.6, head: 0.8, out: 0.12, moulded: true }, doors: { finish: "black", leaf: 2.5 } })),
];

const lion = (x: number, faces: number, y: number): Part => slab({ at: [x, 68.7], faces, u: [-0.42, 0.42], y: [y + 0.02, y + 0.85], out: [0.09, 0.17], finish: "limestone", far: false });

export const ketchum = hallSite(
  {
    name: "Ketchum Arts and Sciences",
    floor,
    walls: "sandstone",
    masses: [
      ...front("east", 1, -2.05),
      ...front("west", -1, -0.8),
      {
        // Scan: eaves 8.1 on the north and 9.0 on the south, ridge 12.
        name: "long hall", outline: box(31.9, 76.3, 60.45, 76.85),
        roof: scanned([[54.17, 11.22, 71.6, 22.6, 180], [54.94, 9.48, 63.77, 22.5, 0]], { over: 0.3, edge: "limestone", gutter: "limestone", pipes: [[0, 13.8], [0, 30.6], [2, 13.8], [2, 30.6]] }),
        bands: [{ y: up(3.3), high: 0.12, out: 0.04 }],
        faces: [{ on: ["n", "s"], rows: long }],
      },
      {
        // Scan: the south slope runs on past the ridge and ends at 13.4, over a row of north windows.
        name: "north lights", outline: box(37.7, 70.7, 66.45, 69.6), foot: 9.5,
        roof: scanned([[54.17, 11.24, 71.6, 22.6, 180]], { over: 0.25, overRake: 0.1, edge: "limestone", gutter: null, caps: null }),
        faces: [{ on: "n", rows: [row(up(11.35), even(8, 0.8, 0.8), triple({ w: 3.1, h: 1.2, stone: 0.22, surround: { wide: 0.12, foot: true }, sash: { ...steel, lights: [2, 2] } }))] }],
      },
    ],
    parts: [
      lion(91.62, 90, 1.25), lion(16.85, 270, 1.25),
      ...[66.65, 70.7].map((z) => lamp({ at: [91.64, z], faces: "e", style: "wall", y: 0.05 })),
      lamp({ at: [16.83, 66.65], faces: "w", style: "wall", y: 0.5 }),
      // East terrace. Scan: a wall along the front at -1.2, a second one at -1.9 by the walk, and stairs between them.
      steps({ at: [91.62, 68.7], faces: "e", wide: 3.4, top: -2.05, landing: 0.7, cheeks: null, rails: null, finish: "panels" }),
      steps({ at: [97.9, 68.55], faces: "e", wide: 4.7, top: -2.32, landing: 0.3, tread: 0.4, cheeks: null, rails: null }),
      ...([[57.3, 65.6], [71.6, 83.6]] as const).map(([a, b]) => wall({ from: [92.3, a], to: [92.3, b], thick: 0.5, top: -1.2 })),
      ...([[58, 65.6], [71.5, 79.4]] as const).map(([a, b]) => wall({ from: [99.2, a], to: [99.2, b], thick: 0.5, top: -1.9 })),
      ...[65.9, 71.2].map((z) => wall({ from: [99.2, z - 0.45], to: [99.2, z + 0.45], thick: 0.9, top: -1.78 })),
      // West: a low wall under the colonnade and a short ramp to the door.
      ...([[54.6, 65.9], [71.4, 82.8]] as const).map(([a, b]) => wall({ from: [19.2, a], to: [19.2, b], thick: 0.4, top: -0.18 })),
      ramp({ path: [[16.85, -0.8, 68.7], [14.4, -0.93, 68.7]], wide: 1.75, rails: false }),
      ...[67.75, 69.65].map((z) => railing({ path: [[16.7, -0.8, z], [14.6, -0.9, z]], high: 0.95, gap: 2, stops: false })),
      steps({ at: [54.13, 60.4], faces: "n", wide: 9, top: -0.3, landing: 1.5, cheeks: null, rails: null, finish: "panels" }),
      steps({ at: [54.13, 76.9], faces: "s", wide: 9, top: -0.3, landing: 1.5, cheeks: null, rails: null, finish: "panels" }),
    ],
  },
  { footprints: ["Ketchum Arts and Sciences Building"] },
);
