import {
  beside, block, blocks, box, curtain, facing, flat, hallSite, louvred, paired, punched, railing, ribbon, row, steps, storefront,
  type Mass, type Opening, type Part, type Pt, type Row, type ScanPlane,
} from "../kit/index.ts";
import { bearingOf } from "../kit/plan.ts";
import { deck, letters, parapet, slab, under } from "./parts/south.ts";

// Center for Academic Success and Engagement, 2018, on the deck of the Euclid garage. Three blocks of sandstone under
// tile roofs without overhang, with pale metal gable walls that face each other over the plaza and two dark bridges between.
// Outline and roofs: laser scan, 2020. The survey line of way/542955658 stands up to 3 m inside the scan on the north side.
// North and Euclid Avenue fronts: the photographer's pictures case-mundus-1 and case-mundus-3, cameras solved to about 0.4 m.
// The two agree on all window heights to 0.1 m. The east and west sides are a GUESS that repeats the same windows.

const floor = 0; // Every height is a scene height. The plaza is at 6.6 and Euclid Avenue at 2.7.

/** Metal wall panels in upright strips, two pale shades. */
const pale = blocks({ high: 1.75, long: 0.62, gap: 0.008, rough: 0, vary: 0.05, joint: [0.3, 0.25, 0.18], mix: [{ color: [0.6, 0.5, 0.36], share: 4 }, { color: [0.52, 0.41, 0.28], share: 2 }] });
const brown = blocks({ high: 1.75, long: 0.62, gap: 0.008, rough: 0, vary: 0.06, joint: [0.05, 0.045, 0.04], mix: [{ color: [0.13, 0.115, 0.1], share: 1 }] });
const edges = { over: 0.06, overRake: 0.02, edge: "metal", gutter: null, thick: 0.16 } as const;
const stone = "sandstoneThin" as const;

// Tall lights in threes, with a dark panel at the floor between two storeys.
const [sill, high] = [8.5, 5.92], step = 1.72;
const slit: Opening = punched({ w: 0.92, h: high, deep: 0.24, surround: { wide: 0.12, out: 0.03, foot: true }, sill: null, fill: { kind: "sash", frame: 0.045, lights: [1, 1] } });
const pair = paired({ w: 2.3, h: 1.95, stone: 0.3, stoneFinish: stone, deep: 0.2, surround: null, sill: null, fill: { kind: "sash", frame: 0.05, lights: [1, 1] } });
const one = punched({ w: 1.02, h: 1.95, deep: 0.2, surround: null, sill: null, fill: { kind: "sash", frame: 0.05, lights: [1, 1] } });
const shop = storefront({ w: 4.6, h: 3.2, cols: 3, stone: 0.09, deep: 0.3, surround: { wide: 0.12, out: 0.03 } });

type Walls = { from: Pt; to: Pt; middles: readonly number[]; count?: number };
/** Threes on one wall, as points. The wall runs from left to right as seen from outside, and `middles` are metres along it. */
const threes = ({ from, to, middles, count = 3 }: Walls): Pt[] => {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]), x = (to[0] - from[0]) / long, z = (to[1] - from[1]) / long;
  return middles.flatMap((m) => Array.from({ length: count }, (_, i): Pt => { const u = m + (i - 1) * step; return [from[0] + x * u, from[1] + z * u]; }));
};
const darkPanels = (points: readonly Pt[], way: number | string): Part => ({ sink }) => {
  for (const [x, z] of points) {
    const f = facing(x, 0, z, bearingOf(way));
    if (sink.far) sink.face("metal", [f.at(-0.42, 10.42, 0.03), f.at(0.42, 10.42, 0.03), f.at(0.42, 12.48, 0.03), f.at(-0.42, 12.48, 0.03)], f.out);
    else block(sink, "metal", f, [-0.45, 0.45], [10.42, 12.48], [-0.24, -0.11], { left: false, right: false });
  }
};
const north = 237.4, south = 292.3;
const eastNorth = threes({ from: [96.4, north], to: [62.9, north], middles: [3.1, 9.75, 16.3, 22.75, 29.4] });
const westNorth = threes({ from: [43.1, north], to: [17, north], middles: [4.4, 11, 17.6] });
const eastSouth = threes({ from: [55.4, south], to: [96.2, south], middles: [4.4, 11.9, 19.5, 27.4, 35.1] });
const westSouth = threes({ from: [12.1, 289.2], to: [35.8, 289.2], middles: [19.2, 11, 3.6] });
const eastLine = [[101.6, 243.2], [104.3, 274.6]] as const; // scan: it leans out toward the south
const eastEast = threes({ from: [eastLine[1][0], eastLine[1][1]], to: [eastLine[0][0], eastLine[0][1]], middles: [4.2, 11.8, 19.4, 27] });
const westWest = threes({ from: [12.1, 242.8], to: [12.1, 259.6], middles: [4.4, 12] }), farWest = threes({ from: [10.1, 259.6], to: [10.1, 275.9], middles: [4.2, 12] });
const lights = (points: readonly Pt[]): Row => row(sill, beside(...points), slit);

// Scan: the two metal walls over the plaza are not square to the rest.
const westWall = [[43.1, 242.7], [43.1, 253.6], [38.7, 275.9]] as const;
const middleWall = [[51.8, 248], [48.05, 268.5], [47.7, 283.2]] as const;
const on = (a: readonly [number, number], b: readonly [number, number], z: number): Pt => [a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]), z];

const middlePlanes: ScanPlane[] = [[59.96, 25.18, 256.75, 18.4, 0], [59.75, 25.34, 276.56, 22.5, 180]];
const bridge = (name: string, outline: readonly Pt[], foot: number, top: number, glass: readonly [number, number], finish: typeof brown | "black"): Mass => ({
  name, outline, foot, walls: finish, soffit: finish, roof: flat({ y: top - 0.35, parapet: 0.33, wall: 0.25, coping: "black", copingHigh: 0.06, copingOut: 0.01 }),
  faces: [{ on: [0, 2], rows: [row(glass[0], (l) => [l / 2], ribbon({ w: 6.6, h: glass[1] - glass[0], cols: [1.6, 1, 1, 0.7, 1.3, 1], stone: 0.06, sill: null }))] }],
});

const westPlanes: ScanPlane[] = [[29.91, 24.52, 248.73, 22.6, 0], [27.76, 23.81, 265.34, 18.4, 180]];
const masses: Mass[] = [
  // The west block, over the garage entrance on Euclid Avenue.
  under("west block", [[17.1, 242.7], westWall[0], westWall[1], westWall[2], [17.1, 275.9]], westPlanes, {
    edges, faces: [
      { on: [1, 2], walls: pale, rows: [] },
      { on: 2, rows: [row(13.05, beside(on(westWall[1], westWall[2], 263.6)), ribbon({ w: 5, h: 1.9, cols: 4 })), row(6.7, beside(on(westWall[1], westWall[2], 264.5)), storefront({ w: 5.6, h: 3.1, cols: 4 }))] },
    ],
  }),
  under("west block, north strip", box(17.1, 43.1, north, 243), [[29.79, 19.72, 240.83, 22.3, 0]], {
    edges, faces: [{ on: 0, rows: [lights(westNorth), row(16.4, beside(...westNorth.slice(0, 3)), louvred({ w: 1.08, h: 1.7 }))] }, { on: 1, walls: pale }],
  }),
  under("west block, west strip", box(12.1, 17.4, 242.8, 259.8), [[14.84, 18.49, 251.98, 24.2, 270]], { edges, faces: [{ on: 3, rows: [lights(westWest)] }] }),
  under("west block, west gable", box(10.1, 17.4, 259.6, 275.9), [[14.71, 22.1, 263.43, 22.4, 0], [27.76, 23.81, 265.34, 18.4, 180]], { edges, faces: [{ on: 3, rows: [lights(farWest)] }] }),
  {
    name: "west block, south", outline: box(12.1, 35.8, 275.7, 289.2), roof: flat({ y: 15.77, parapet: 0.8, wall: 0.4 }),
    faces: [{ on: 2, rows: [lights(westSouth)] }, { on: 1, rows: [row(13.05, beside([35.8, 282.5]), pair)] }],
  },
  {
    // The garage door is partly hidden by a tree in the photograph. Its width is a GUESS.
    name: "garage front", outline: box(12.1, 30.2, 288.9, 292.3), roof: flat({ y: 7.2, parapet: 0.2, wall: 0.35 }),
    faces: [{ on: 2, rows: [row(2.75, (l) => [l - 5.4], { w: 5.6, h: 3.6, deep: 0.4, surround: null, fill: { kind: "room", deep: 3, walls: "concrete", ceiling: "concrete", floor: "concrete" } })] }],
  },
  // The middle block, with metal walls over the plaza.
  under("middle block", [middleWall[0], [73.8, 248], [73.8, 283.2], middleWall[2], middleWall[1]], middlePlanes, {
    edges, faces: [
      { on: 0, rows: [
        ...[17.05, 13.02, 8.98].flatMap((y) => [row(y, beside([60.95, 248]), one), row(y, beside([58.2, 248], [54.8, 248]), pair)]),
      ] },
      { on: 2, rows: [
        row(16.05, beside([50.05, 283.2], [51.95, 283.2], [53.85, 283.2]), { ...one, w: 1.0, h: 2.8, surround: { wide: 0.1, out: 0.02, foot: true } }),
        row(sill, beside([50.05, 283.2], [51.95, 283.2], [53.85, 283.2]), slit),
        row(17.4, beside([59.6, 283.2]), ribbon({ w: 5.6, h: 2, cols: 5 })), row(6.62, beside([54, 283.2]), storefront({ w: 2.4, h: 1.75, cols: 2, fill: { kind: "sash", frame: 0.05 } })),
      ] },
      { on: 3, walls: pale, bases: [{ to: 12.15, finish: brown, out: 0.02 }], rows: [
        row(12.2, beside(on(middleWall[1], middleWall[2], 279)), curtain({ w: 6.3, h: 6.35, cols: 6, rows: [1.3, 0.35, 1.1, 1.1], stone: 0.07 })),
        row(6.62, beside(on(middleWall[1], middleWall[2], 278)), storefront({ w: 6.4, h: 3.1, cols: 5 })),
      ] },
      { on: 4, walls: pale, rows: [
        row(17.05, beside(on(middleWall[0], middleWall[1], 250.6)), ribbon({ w: 3.4, h: 1.85, cols: 4 })), row(17.05, beside(on(middleWall[0], middleWall[1], 257.6)), ribbon({ w: 7, h: 1.85, cols: 7 })),
        row(6.62, beside(on(middleWall[0], middleWall[1], 250.9)), curtain({ w: 4, h: 7.95, cols: 3, rows: [1.35, 1, 1], stone: 0.08 })),
        row(6.62, beside(on(middleWall[0], middleWall[1], 263.4)), storefront({ w: 5, h: 3.1, cols: 4 })),
      ] },
    ],
  }),
  bridge("north bridge", [[42.4, 254.8], [51, 254.8], [51, 259.7], [41.4, 259.7]], 10.95, 16.35, [12.2, 14.9], "black"),
  bridge("south bridge", [[39.8, 267.6], [48.6, 267.6], [48.6, 272.2], [39, 272.2]], 14.7, 21, [16.2, 19.15], brown),
  // The east block: gabled ranges north and south, and one long slope to the east.
  under("east block, north", box(62.9, 96.4, north, 254.5), [[79.53, 19.16, 243.72, 20.4, 0], [92.93, 19.81, 251.39, 20.3, 180]], {
    edges, faces: [{ on: 0, rows: [lights(eastNorth)] }, { on: 3, rows: [row(13.02, beside([62.9, 240.65], [62.9, 245.4]), pair), row(8.98, beside([62.9, 240.65], [62.9, 245.4]), pair)] }],
  }),
  under("east block, south", box(63, 96.2, 277.5, south), [[78.56, 18.98, 287.5, 20.3, 180], [92.74, 19.98, 279.82, 20.2, 0]], {
    edges, faces: [{ on: 2, rows: [lights(eastSouth.slice(3)), row(2.62, beside([67.2, south], [74.75, south], [82.55, south], [90.3, south]), shop)] }],
  }),
  {
    name: "south bay", outline: box(55.4, 63.2, 282.8, south), roof: flat({ y: 15.78, parapet: 0.8, wall: 0.4 }),
    faces: [
      { on: 2, rows: [lights(eastSouth.slice(0, 3)), row(2.62, beside([60, south]), { ...shop, w: 3 })] },
      { on: 3, rows: [row(12.1, beside([55.4, 285.2]), { ...one, h: 2.2 }), row(12.1, beside([55.4, 288.9]), { ...pair, w: 2.5, h: 2.2 }), row(7.98, beside([55.4, 288.9]), pair)] },
    ],
  },
  under("east block, east", [[86.2, 243.2], [eastLine[0][0], 243.2], [eastLine[1][0], eastLine[1][1]], [101.4, eastLine[1][1]], [101.4, 283.1], [86.2, 283.1]], [[94.73, 18, 264.49, 20.4, 90]], {
    edges, faces: [{ on: 1, rows: [lights(eastEast), row(0.9, beside(eastEast[1], eastEast[4], eastEast[7], eastEast[10]), shop)] }],
  }),
  { name: "deck", outline: box(73.5, 86.6, 246, 284), foot: 15, walls: "metal", roof: flat({ y: 20.5 }) },
  {
    // The terrace in the corner, over a black doorway from the street.
    name: "terrace", outline: box(45, 55.6, 283, 292.2), roof: flat({ y: 6.62, parapet: 0.92, wall: 0.4 }),
    faces: [{ on: 2, rows: [row(2.7, beside([51.7, 0]), storefront({ w: 4.5, h: 3.9, cols: [1, 1, 1.9], deep: 0.7, surround: { finish: "metal", wide: 0.14, out: 0.06 }, fill: { kind: "sash", frame: 0.07, lights: [1, 1], transom: 0.24 } }))] }],
  },
];

export const engagementCenter = hallSite(
  {
    name: "The Center for Academic Success and Engagement", floor, walls: stone, masses,
    parts: [
      darkPanels(eastNorth, "n"), darkPanels(westNorth, "n"), darkPanels(eastSouth, "s"), darkPanels(westSouth, "s"), darkPanels(westWest, "w"), darkPanels(farWest, "w"),
      darkPanels(eastEast, (Math.atan2(eastLine[1][1] - eastLine[0][1], eastLine[1][0] - eastLine[0][0]) * 180) / Math.PI),
      // The steps from the street, in three flights as the scan has them.
      ...([[280.2, 6.62, 5.42], [286.4, 5.4, 4.38], [291.1, 4.36, 3.1]] as const).map(([z, top, bottom], i) =>
        steps({ at: [i === 2 ? 41.8 : 40.4, z], faces: "s", wide: i === 2 ? 6.2 : 8.4, top, bottom, landing: 0.35, tread: 0.36, finish: "concrete", cheeks: null, rails: "both" })),
      deck({ patches: [[[36.2, 5.43, 282.8], [44.6, 5.43, 282.8], [44.6, 5.41, 286.5], [36.2, 5.41, 286.5]], [[36.2, 4.4, 288.9], [44.9, 4.4, 288.9], [44.9, 4.37, 291.2], [36.2, 4.37, 291.2]]], finish: "concrete", skirt: "concrete", skirts: [[1, 2]] }),
      ...[[36.6, 293.4, 3.55, 3.4], [37.3, 290.4, 4.2, 2.4]].map(([x, z, y, wide]) => slab({ at: [x, z], faces: "s", wide, y: [1.6, y], deep: 0.95, finish: "concrete", stops: true })),
      // The wall with the name.
      parapet({ path: [[29.3, 5.05, 293.9], [34.6, 5.05, 293.9]], thick: 0.7, finish: stone }), parapet({ path: [[34.3, 5.05, 293.6], [34.3, 5.05, 289.4]], thick: 0.6, finish: stone }),
      letters({ text: "CENTER FOR ACADEMIC SUCCESS & ENGAGEMENT", at: [32, 294.25], faces: "s", y: 4.42, high: 0.17, wide: 4.4, finish: "metal", stroke: 0.13 }),
      railing({ path: [[45.3, 7.55, 284], [45.3, 7.55, 291.9], [55.2, 7.55, 291.9]], high: 0.4, gap: 1.6 }),
    ],
  },
  { footprints: ["The Center for Academic Success and Engagement"], asDrawn: true },
);
