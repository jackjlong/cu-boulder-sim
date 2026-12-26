import {
  beside, box, chimney, curtain, even, every, flat, glassDoors, hallSite, louvred, plant, portal, punched, row, scanned, steps, tall, vents,
  type FaceSpec, type Mass, type Pt, type Row, type ScanPlane,
} from "../kit/index.ts";
import { slab } from "./parts/west.ts";

// Ramaley Biology and its Integrative Physiology addition of 2019, which is not on the survey map.
// Outline of Ramaley: survey way/46275944. Roofs and levels of both: laser scan, May 2020.
// North side of Ramaley: photograph "ramaley_tnail" (2017), camera solved to about 0.1 m. The other sides of the newer part
// repeat its storeys. No picture of the old building of the south half was found: its windows are a guess.
// Addition: the four elevations in CU's own drawings (ramy_addition_scope.pdf), which fit the scan to about 0.4 m.

const floor = -3.1;
const up = (y: number) => y - floor;
const xs = (...list: number[]) => beside(...list.map((x) => [x, 0] as const));
const zs = (...list: number[]) => beside(...list.map((z) => [0, z] as const));
const ring = (...a: Parameters<typeof box>) => box(...a).map(([x, z]) => ({ x, z }));

// Ramaley, newer part: three storeys of small dark windows over two concrete bands.
const dark = { finish: "metal", frame: 0.07, bar: 0.06 } as const;
const light = (w: number, n: number) => punched({ w, h: 1.5, deep: 0.16, surround: null, sill: { high: 0.12, out: 0.04, horn: 0.05 }, sash: { ...dark, lights: [n, 1] } });
const one = light(1.1, 2), two = light(2.2, 4), five = light(4.75, 8);
const bands = [{ y: up(-0.25), high: 0.62, out: 0.02, finish: "concrete" as const }, { y: up(3.62), high: 0.6, out: 0.02, finish: "concrete" as const }];
const levels = [up(-2.86), up(0.58), up(4.42)];
const plain = (at: Row["at"], put = one): Row[] => [row(levels, at, put)];
const skirt = { over: 0.22, overRake: 0.04, gutter: "metal" } as const;

// Old Ramaley.
const wood = { finish: "limestone", frame: 0.06, bar: 0.03 } as const;
const old = tall({ w: 1.35, h: 2.25, surround: { wide: 0.18, head: 0.28, out: 0.035 }, sash: { ...wood, lights: [3, 4] } });
const oldTop = punched({ w: 1.35, h: 1.75, surround: { wide: 0.16 }, sash: { ...wood, lights: [3, 3] } });
const oldBands = [{ y: up(0.75), high: 0.16, out: 0.05 }];
const oldRows = (at: Row["at"], third = 5.45): Row[] => [row([up(-2.1), up(1.65)], at, old), row(up(third), at, oldTop)];
const oldEaves = { over: 0.4, overRake: 0.14 } as const;

/** Scan: the two end blocks, 14.9 at the ridge, with a wide stack across each end at 17.4. */
function endBlock(name: string, z0: number, z1: number, planes: ScanPlane[], open: FaceSpec): Mass[] {
  const c = (z0 + z1) / 2;
  return [
    { name, outline: box(93.57, 107.6, z0, z1), bands: [...oldBands, { y: up(8.55), high: 0.16, out: 0.05 }], roof: scanned(planes, oldEaves), faces: [{ on: ["w", "e"], rows: [...oldRows(zs(c - 3.2, c, c + 3.2)), row(up(9.0), zs(c - 3.2, c, c + 3.2), { ...oldTop, h: 1.4 })] }, open] },
    { name: name + ", east part", outline: box(107.5, 110.4, z0 + 0.2, z1 - 1.1), bands: oldBands, roof: flat({ y: 8.62, parapet: 0.35, coping: "limestone" }), faces: [{ on: "e", rows: oldRows(zs(c - 3.4, c + 2.6), 5.2) }] },
    ...[z0 + 0.62, z1 - 0.62].map((z) => chimney({ at: [104.8, z] as Pt, size: [4.4, 1.15], foot: 11, top: 17.4, openings: [5, 1] })),
  ];
}

const masses: Mass[] = [
  // The west bar: level at 7.2 behind stone edges, with a tiled strip to the north and a wider one to the south.
  {
    name: "north strip", outline: box(58.24, 84.05, -74.4, -72.05), bands, roof: scanned([[69.47, 8.16, -73.39, 40.5, 0]], skirt),
    faces: [{ on: "n", rows: [
      row(levels[2], xs(81.65, 77.95, 63.55, 60), one), row(levels[2], xs(72.45, 68.9), two), row(levels[1], xs(79.7, 61.8), five), row(levels[1], xs(74.8, 66.4), two), row(levels[1], xs(71.75, 69.4), one),
      row(levels[0], xs(79.65), five), row(levels[0], xs(74.7, 66.25), two), row(-0.66, xs(60.2), glassDoors({ w: 1.7, h: 2.35, deep: 0.3, surround: null, doors: { finish: "metal", leaf: 2.2 } })),
    ] }, { on: "e", rows: [row(levels.slice(1), zs(-73.05), light(1.0, 2))] }],
  },
  { name: "west bar", outline: box(58.24, 84.05, -72.05, -57), bands, roof: flat({ y: 7.23, parapet: 1.77, coping: "metal", copingHigh: 0.1 }), faces: [{ on: "w", rows: [row(levels.slice(1), zs(-68, -65.4), one)] }] },
  { name: "south strip", outline: box(58.24, 84.05, -57.05, -52.8), bands, roof: scanned([[77.2, 8.14, -55.43, 36.5, 180]], { ...skirt, spouts: [[2, 8], [2, 17]] }), faces: [{ on: "s", rows: [...plain(xs(60.2, 66.6, 69, 81.8)), row(levels, xs(63.4, 72.2), two), row(levels, xs(77.2), five)] }] },
  { name: "west end", outline: box(52.38, 59.4, -63.7, -52.85), bands, roof: scanned([[55.77, 9.35, -58.88, 34.9, 270]], skirt), faces: [{ on: "s", rows: plain(xs(55.4)) }, { on: "w", rows: [row(up(4.42), zs(-55), one)] }] },
  // The glass link stands over an open way through the building. Photo: glass from -0.3 to 7.5, its floor at -1.1.
  {
    name: "glass link", outline: box(84, 94.8, -65.95, -57), foot: -1.08, soffit: "boards", roof: flat({ y: 7.23, parapet: 0.3, coping: "metal", copingHigh: 0.08 }),
    faces: [{ on: "n", rows: [row(up(-0.26), xs(89.42), curtain({ w: 10.55, h: 7.62, deep: 0.06, cols: 8, rows: [2.36, 1.56, 2.2, 1.5], stone: 0.07, stoneFinish: "black", surround: null, fill: { kind: "sash", finish: "black", frame: 0.03 } }))] }],
  },
  { name: "link strip", outline: box(84, 93.65, -57.05, -52.8), foot: -1.08, soffit: "boards", bands: bands.slice(1), roof: scanned([[77.2, 8.14, -55.43, 36.5, 180]], skirt), faces: [{ on: "s", rows: [row(levels.slice(1), xs(86.5, 91), two)] }] },
  // The north block.
  { name: "north block", outline: box(94.77, 104.25, -67.6, -52.9), bands, roof: flat({ y: 11.1, parapet: 0.4, coping: "metal", copingHigh: 0.12 }), faces: [{ on: "n", rows: plain(xs(101.9, 97.2)) }, { on: "w", rows: [row(levels, zs(-66.6), light(0.8, 1))] }] },
  {
    // Photo: a dark metal screen stands behind the tiles.
    name: "roof screen", outline: box(104.2, 112.55, -66.15, -47.4), foot: 7, walls: "metal", roof: flat({ y: 11.1, parapet: 0.4, coping: "metal", copingHigh: 0.08 }),
  },
  {
    name: "north block, east part", outline: [[104.2, -67.6], [114.2, -67.6], [114.2, -42], [112.35, -42], [112.35, -47.35], [104.2, -47.35]], bands, roof: scanned([[109, 7.95, -66.85, 38, 0], [113.4, 7.95, -55, 34, 90]], { ...skirt, flatAt: 8.45, spouts: [[1, 8], [1, 18]] }),
    faces: [{ on: 0, rows: plain(xs(105, 108.4, 111.8)) }, { on: 1, rows: [row(levels, zs(-65, -58.9, -52.8, -46.7, -44), one), row(levels, zs(-62, -55.8, -49.7), two)] }, ],
  },
  { name: "north block, south part", outline: box(104.2, 112.4, -47.45, -42), bands, roof: flat({ y: 7.25, parapet: 1.7, coping: "metal" }), faces: [{ on: "s", rows: plain(xs(107.8, 110.8)) }] },
  // The wing that joins it to old Ramaley.
  { name: "west wing", outline: box(93.6, 98.95, -57, -32.5), bands, roof: scanned([[95.67, 8, -43.97, 36.6, 270]], { ...skirt, spouts: [[3, 7], [3, 16]] }), faces: [{ on: "w", rows: [row(levels, zs(-50.8, -44.6, -38.4), two), row(levels, zs(-47.6, -41.4, -35.2), one)] }] },
  { name: "wing roof", outline: box(98.9, 105.8, -53, -32.5), bands, roof: flat({ y: 7.24, parapet: 0.35, coping: "metal" }), faces: [{ on: "e", rows: plain(zs(-39.6, -36)) }] },
  // Old Ramaley.
  ...endBlock("north end", -32.5, -21.6, [[98.19, 13.12, -27.32, 23.4, 270], [104.37, 14.16, -27.43, 22.9, 90]], { on: "n", rows: [] }),
  ...endBlock("south end", 17.45, 28.5, [[98.29, 13.18, 22.69, 23.5, 270], [104.49, 14.16, 22.34, 22.6, 90]], { on: "s", rows: [...oldRows(xs(96, 99.2, 102.4, 105.6)), row(up(9.0), xs(96.6, 100.6), { ...oldTop, h: 1.4 })] }),
  {
    name: "old bar", outline: box(94.9, 110.4, -21.7, 17.5), bands: oldBands, roof: scanned([[98.64, 10.2, -2.71, 23.4, 270], [104.84, 10.83, -1.95, 23.7, 90]], { ...oldEaves, spouts: [[3, 10], [3, 29]] }),
    faces: [
      // Survey: the west door. The window over it is kept from the older model.
      { on: "w", rows: [...oldRows(zs(...[-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6].map((i) => -2.1 + i * 3.0))), row(0.02, zs(-2.58), portal({ w: 2.0, h: 3.0, surround: { wide: 0.55, out: 0.08, stones: 13 }, room: { deep: 0.9 } })), row(up(1.95), zs(-2.4), tall({ w: 1.9, h: 5.2, surround: { wide: 0.26, head: 0.36, out: 0.05 }, sash: { ...wood, lights: [4, 8] } }))] },
      { on: "e", rows: [...oldRows(zs(-18.6, -15.4, -12.2, 8.4, 11.6), 5.2), row(0.02, zs(16.24), glassDoors({ w: 1.7, h: 2.5, surround: { wide: 0.24 } })), row(up(1.65), zs(15.2), old)] },
    ],
  },
  ...[[-14.6, -6.4], [3.4, 11.1]].map(([z0, z1]): Mass => ({ name: "flat dormer", outline: box(106.2, 109.75, z0, z1), foot: 7, roof: flat({ y: 10.15, parapet: 0, edge: "metal" }), faces: [{ on: "e", rows: [{ ...row(up(8.75), every(2.4, 0.9), punched({ w: 1.5, h: 0.95, surround: null, sash: { ...wood, lights: [3, 1] } })), far: false }] }] })),
  // The hall on the east. Scan: a gable at 12.1 over a lower part that runs round it at 6.45.
  { name: "east hall", outline: box(105, 122.9, -8.55, 4.95), foot: 5, roof: scanned([[116.07, 10.41, -5.31, 26.8, 0], [116.29, 10.4, 0.93, 27, 180]], oldEaves), faces: [{ on: ["n", "s"], rows: [row(up(6.95), every(2.6, 1.2), punched({ w: 1.3, h: 1.2, surround: { wide: 0.14 }, sash: { ...wood, lights: [3, 2] } }))] }, { on: "e", rows: [row(up(8.7), zs(-1.8), louvred({ w: 1.2, h: 1.7, surround: { finish: "limestone", wide: 0.2, out: 0.03 } }))] }] },
  { name: "east hall, lower part", outline: box(110.3, 124.65, -10.3, 5.85), bands: oldBands, roof: flat({ y: 6.4, parapet: 0.25, coping: "limestone" }), faces: [{ on: ["n", "s"], rows: [row([up(-2.1), up(1.95)], every(2.6, 1.6), old)] }, { on: "e", rows: [row([up(-2.1), up(1.95)], zs(-8, 3.6), old)] }] },
  { name: "east bay", outline: box(124.4, 125.5, -5.05, 0.72), bands: oldBands, roof: flat({ y: 7.25, parapet: 0.2, coping: "limestone" }), faces: [{ on: "e", rows: [row(up(1.9), zs(-3.9, -2.15, -0.4), tall({ w: 1.2, h: 3.4, sash: { ...wood, lights: [3, 5] } }))] }] },
];

export const ramaley = hallSite(
  {
    name: "Ramaley Biology",
    floor,
    walls: "sandstone",
    masses,
    parts: [
      steps({ at: [94.9, -2.58], faces: "w", wide: 3.4, top: floor, landing: 1, cheeks: null, rails: null }),
      steps({ at: [110.4, 16.24], faces: "e", wide: 2.6, top: floor, landing: 1, cheeks: null, rails: null }),
     
      vents({ at: [[70, -61], [72, -61], [101.6, -59]], y: 7.2, high: 1.6 }),
    ],
  },
  {
    footprints: ["Ramaley Biology"],
    // People walk under the glass link, so the walls stop them and not the mapped outline.
    ownWalls: true,
    rings: [
      ring(58.24, 84.05, -74.4, -52.8), ring(52.38, 58.3, -63.7, -52.85), ring(94.77, 114.2, -67.6, -42), ring(93.6, 105.8, -57, -32.5), ring(93.57, 110.4, -32.5, -21.6), ring(94.9, 110.4, -21.7, 17.5),
      ring(93.57, 107.6, 17.45, 28.5), ring(107.5, 110.4, 17.6, 27.4), ring(110.3, 124.65, -10.3, 5.85), ring(124.4, 125.5, -5.05, 0.72),
    ],
  },
);

// ---- Integrative Physiology ----

const ground = -3.71; // drawing: level 1 is 11.81 m under the flat roof, which the scan has at 8.1
const on = (y: number) => y - ground;
const glazed = { finish: "black", frame: 0.06, bar: 0.045 } as const;
/** One bay: two storeys of glass in one stone frame, with a metal plate between them. */
const pair = (w = 1.32) => punched({ w, h: 5.95, deep: 0.2, surround: { wide: 0.12, out: 0.04 }, sill: { high: 0.14, out: 0.05, horn: 0.1 }, rows: [1.95, 1.9, 2.1], stone: 0.05, stoneFinish: "black", sash: { ...glazed, lights: [2, 2] } });
const foot = punched({ w: 1.05, h: 1.55, deep: 0.18, surround: null, lintel: { finish: "limestone", high: 0.2, horn: 0.06, out: 0.03 }, sill: { high: 0.12, out: 0.05 }, sash: { ...glazed, lights: [2, 2] } });
const shop = punched({ w: 1.35, h: 2.3, deep: 0.18, surround: null, lintel: { finish: "limestone", high: 0.22, horn: 0.06, out: 0.03 }, sill: { high: 0.12, out: 0.05 }, sash: { ...glazed, lights: [2, 3] } });
const slats = louvred({ w: 1.5, h: 2.75, surround: null });
const north = [50.8, 48.05, 45.3, 42.55, 39.8], south = [38.6, 41.6, 44.75, 47.9, 51.0], west = [-71.9, -68.6, -65.3, -62.05, -58.8, -55.5];
const belt = [{ y: on(0.45), high: 0.22, out: 0.06 }];
const roofs = { over: 0.32, overRake: 0.12 } as const;
const plate = (at: Pt, faces: number, w = 1.32) => slab({ at, faces, u: [-w / 2, w / 2], y: [2.68, 4.58], out: [-0.2, -0.1], finish: "steel" });

export const physiology = hallSite(
  {
    name: "Integrative Physiology",
    floor: ground,
    walls: "sandstoneThin",
    masses: [
      {
        name: "tall block", outline: box(24.55, 38.3, -78, -56.6), bands: belt, roof: scanned([[33.25, 14.2, -67, 22.3, 90], [26.1, 15.42, -67, 22.3, 270]], roofs),
        faces: [
          { on: "n", rows: [
            row(on(0.68), xs(30.15), pair()), row(on(-2.45), xs(30.15), foot), row(on(-2.72), xs(34.85), curtain({ w: 3.3, h: 10.8, deep: 0.25, cols: 2, stone: 0.22, stoneFinish: "limestone", rows: [3.15, 4.1, 3.55], surround: { finish: "limestone", wide: 0.14, out: 0.05 }, fill: { kind: "sash", finish: "black", frame: 0.06, lights: [2, 2] } })),
          ] },
          { on: "w", rows: [row(on(10.9), zs(-75.1, ...west.slice(0, 5)), slats), row(on(-2.1), zs(-75.86), foot)] },
          { on: "s", rows: [row(on(9.3), xs(34.2), louvred({ w: 3.6, h: 1.9, surround: null }))] },
          { on: "e", rows: [row(on(8.7), zs(-72.4), glassDoors({ w: 1.1, h: 2.2, surround: null, doors: { leaves: 1 } }))] },
        ],
      },
      chimney({ at: [26.4, -77.3], size: [3.75, 1.4], foot: 12, top: 19.05, openings: [4, 1], walls: "sandstoneThin" }), chimney({ at: [26.4, -57.3], size: [3.75, 1.4], foot: 12, top: 19.0, openings: [4, 1], walls: "sandstoneThin" }),
      { name: "west strip", outline: box(22.05, 24.6, -74.25, -56.6), bands: belt, roof: scanned([[23, 9.0, -65, 22.3, 270]], roofs), faces: [{ on: "w", rows: [row(on(0.68), zs(...west.slice(0, 5)), pair()), row(on(-2.1), zs(...west.slice(0, 5)), foot)] }] },
      { name: "south gable", outline: box(22.05, 35.9, -56.7, -53.1), bands: belt, roof: scanned([[25.4, 10.0, -55, 22.3, 270], [32.8, 10.15, -55, 22.6, 90]], roofs), faces: [{ on: "s", rows: [row(on(0.68), xs(29), pair())] }, { on: "w", rows: [row(on(0.68), zs(west[5]), pair()), row(on(-2.1), zs(west[5]), foot)] }] },
      { name: "north strip", outline: box(38.25, 53, -75.85, -69.75), bands: [], roof: scanned([[45, 9.52, -72.75, 22.3, 0]], roofs), faces: [{ on: "n", rows: [row(on(0.68), xs(...north), pair())] }] },
      { name: "ground floor", outline: box(38.25, 53.4, -76.4, -75.7), roof: flat({ y: 0.62, parapet: 0, cover: "limestone", coping: "limestone" }), faces: [{ on: "n", rows: [row(on(-3.0), xs(...north.filter((_, i) => i !== 2)), shop), row(0.02, xs(north[2]), glassDoors({ w: 1.95, h: 2.7, deep: 0.55, surround: { wide: 0.78, head: 1.4, out: 0.1, moulded: true }, doors: { finish: "black", leaf: 2.3 } }))] }] },
      { name: "laboratories", outline: box(35.8, 53, -69.9, -54.9), bands: belt, roof: flat({ y: 8.1, parapet: 0.55, coping: "limestone" }), faces: [{ on: "s", rows: [row(on(0.68), xs(...south), pair()), row(on(-2.65), xs(...south), foot)] }] },
      { name: "neck", outline: box(52.9, 58.3, -71.6, -63.6), bands: belt, roof: flat({ y: 8.1, parapet: 0.9, coping: "limestone" }), faces: [{ on: "n", rows: [row(on(0.68), xs(56), pair(0.85))] }] },
      { name: "fan room", outline: box(41.7, 46.4, -62.5, -57.2), foot: 8, walls: "steel", roof: flat({ y: 10.3, parapet: 0 }), faces: [{ on: ["n", "s", "e", "w"], rows: [{ ...row(on(8.7), even(2), louvred({ w: 1.6, h: 1.1 })), far: false }] }] },
    ],
    parts: [
      ...north.map((x) => plate([x, -75.85], 0)), ...south.map((x) => plate([x, -54.9], 180)), ...west.map((z) => plate([22.05, z], 270)), plate([29, -53.1], 180), plate([30.15, -78], 0), plate([56, -71.6], 0, 0.85),
      // Two stone panels over the tall window, and the oval beside them.
      slab({ at: [34.85, -78], faces: 0, u: [-1.79, 1.79], y: [8.2, 9.3], out: [0, 0.05], finish: "limestone" }),
      slab({ at: [30.15, -78], faces: 0, u: [-0.36, 0.36], y: [9.35, 10.95], out: [0, 0.1], finish: "limestone", far: false }), slab({ at: [30.15, -78], faces: 0, u: [-0.48, 0.48], y: [9.65, 10.65], out: [0, 0.1], finish: "limestone", far: false }),
      vents({ at: [[43.3, -60.7], [44.9, -60.7]], y: 10.3, high: 6.1, radius: 0.45, finish: "steel" }),
      steps({ at: [north[2], -76.4], faces: "n", wide: 3.4, top: ground, landing: 1.2, cheeks: null, rails: null }),
    ],
  },
  { ownWalls: true, rings: [ring(24.55, 38.3, -78, -56.6), ring(22.05, 24.6, -74.25, -53.1), ring(22.05, 35.9, -56.7, -53.1), ring(38.25, 53.4, -76.4, -69.75), ring(35.8, 53, -69.9, -54.9), ring(52.9, 58.3, -71.6, -63.6)] },
);
