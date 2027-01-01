import {
  arched, beside, box, chimney, every, flat, gable, glassDoors, hallSite, panel, plant, punched, ribbon, row, scanned, serviceDoor, steps, vents,
  type Mass, type Pt, type Row, type ScanPlane,
} from "../kit/index.ts";
import { slab } from "./parts/west.ts";

// Ekeley Sciences: two gabled wings of the 1920s with taller blocks at their north ends, joined later by concrete and stone
// bars on the north and south. Outline: survey way/46217914. Roofs: laser scan, 2020.
// Photograph EKLC-ekeley-cu, from the roof of Norlin, camera solved to about 0.3 m: the north bar, the east wing's north
// end and the tall block. The two end towers of the north bar are in the scan and not in that older photograph, so their
// windows are a guess. So are the west wing (copies the east one), the long sides, the south bar and the south-east block.

const floor = 2.35; // scan: ground 0.8 at the east wing, 2.4 at the south door, 3.2 at the west wing
const up = (y: number) => y - floor;
const xs = (...list: number[]) => beside(...list.map((x) => [x, 0] as const));

// Old wings: tall windows over each other with stone between them.
const lintel = { finish: "limestone", high: 0.42, horn: 0.06, out: 0.03 } as const;
const old = (head: boolean) => punched({ w: 1.32, h: 2.65, surround: null, lintel: head ? lintel : null, sill: { high: 0.14, out: 0.04, horn: 0.04 }, sash: { lights: [3, 5] } });
const spandrel = panel({ w: 1.32, h: 1.3, deep: 0.07 });
const cellar = punched({ w: 1.32, h: 1.7, surround: null, sill: { high: 0.14 }, sash: { lights: [3, 3] } });
/** The windows of one bay from the ground up. `low` leaves out the lowest where the ground is too high. */
const stack = (at: Row["at"], low = true): Row[] => [
  row(up(8.45), at, old(true)), row(up(7.08), at, spandrel), { ...row(up(4.35), at, old(false)), far: true },
  ...(low ? [{ ...row(up(1.1), at, cellar), far: false }] : []),
];
const slit = punched({ w: 0.4, h: 0.95, surround: null, sill: null, sash: { lights: [1, 1] } });
const tiny = punched({ w: 0.45, h: 0.6, surround: null, sill: null, sash: { lights: [1, 1] } });

/** One old wing. `m` is its middle line and `s` the side that faces away from the building. */
function wing(name: string, m: number, west: number, east: number, north: number, south: number, planes: ScanPlane[], bay: ReturnType<typeof box>, out: "e" | "w"): Mass[] {
  const low = out === "e";
  return [
    {
      name, outline: box(west, east, north, south),
      roof: scanned(planes, { over: 0.35, overRake: 0.15, pipes: [[out === "e" ? 1 : 3, 0.4], [out === "e" ? 1 : 3, -0.4]] }),
      faces: [
        { on: "n", rows: [...stack(xs(m - 1.45, m + 1.45), low), row(up(12.6), xs(m - 1.45, m, m + 1.45), slit), { ...row([up(9.5), up(5.4)], xs(m), tiny), far: false }] },
        { on: "s", rows: stack(xs(m - 1.45, m + 1.45), false) },
        { on: [1, 3], rows: stack(every(3.2, 1.4), low) },
      ],
    },
    { name: name + " bay", outline: bay, roof: scanned(planes, { over: 0.35, overRake: 0.15 }), faces: [{ on: out, rows: stack(every(2.9, 1), low) }] },
  ];
}

/** The tall block behind the north end of a wing. Scan: ridge 19.6 at z 51.6. */
const block = (name: string, west: number, east: number, planes: ScanPlane[], mid: number, stackAt: Pt, stackSize: [number, number], gable: "e" | "w"): Mass[] => [
  {
    name, outline: box(west, east, 43.72, 59.4), roof: scanned(planes, { over: 0.3, overRake: 0.15 }),
    faces: [
      {
        on: "n",
        rows: [
          row(up(8.3), xs(mid - 1.1, mid + 1.1), old(false)), row(up(4.12), xs(mid - 1.1, mid + 1.1), old(false)), row(up(6.95), xs(mid - 1.1, mid + 1.1), spandrel),
          // Photo: a relieving arch of thin stones over the pair, with a carved shield in it.
          row(up(11.42), xs(mid), arched({ w: 3.8, h: 1.95, relief: true, surround: { finish: "sandstone", wide: 0.45, out: 0.03, stones: 21 } })),
        ],
      },
      { on: gable, rows: [row(up(16.35), beside([0, 51.5]), arched({ w: 2.7, h: 1.35, surround: { finish: "sandstone", wide: 0.3, out: 0.02 }, sill: { high: 0.14 } })), row(up(13.95), beside([0, 45.7], [0, 57.3]), punched({ w: 1.0, h: 1.35, surround: null, sill: { high: 0.12 }, sash: { lights: [2, 3] } }))] },
    ],
  },
  chimney({ at: stackAt, size: stackSize, foot: 16, top: 21.75, openings: [2, 3] }),
];

const eastPlanes: ScanPlane[] = [[-46.48, 13.86, 58.07, 22.3, 89.7], [-51.28, 13.96, 57.45, 22.6, 270]];
const westPlanes: ScanPlane[] = [[-108.97, 13.81, 61.13, 22.1, 89.8], [-114.24, 13.8, 58.57, 22.4, 270]];

// Concrete bar of offices over the stone wall. Photo: bays of 2.82 m.
const office = ribbon({ w: 37.9, h: 2.45, cols: 14, stone: 0.36, stoneFinish: "boards", deep: 0.25, sill: null, fill: { kind: "sash", finish: "black", frame: 0.07, lights: [2, 1], transom: 0.86 } });
const slot = punched({ w: 2.0, h: 2.85, deep: 0.3, surround: null, sill: null, sash: { finish: "black", lights: [2, 1] } });

/** End towers. Scan: a part that slopes down to the north, then a low gable. */
const endTower = (name: string, west: number, east: number, ridge: number): Mass[] => [
  {
    name, outline: box(west, east, 35.4, 38.4), roof: scanned([[ridge, 17.4, 36.4, 22.6, 0]], { over: 0.12, overRake: 0.12 }),
    faces: [{ on: "n", rows: [row([up(3.6), up(7.4), up(11.2)], xs((west + east) / 2), punched({ w: 1.1, h: 2.2, surround: null, sill: null, sash: { finish: "black", lights: [1, 2] } }))] }],
  },
  { name: name + " gable", outline: box(west + 0.35, east - 0.25, 38, 46), roof: scanned([[ridge, 17.55, 41, 22, 90], [ridge, 17.55, 41, 22, 270]], { over: 0.1, overRake: 0.12, gutter: null }) },
];

export const ekeley = hallSite(
  {
    name: "Ekeley Sciences",
    floor,
    walls: "sandstone",
    masses: [
      ...wing("east wing", -48.75, -54.55, -43.2, 42.05, 74.2, eastPlanes, box(-45, -41.08, 48.05, 56.72), "e"),
      ...wing("west wing", -111.6, -117.42, -105.4, 41.97, 74.8, westPlanes, box(-119.1, -115.5, 48.06, 56.61), "w"),
      ...block("east block", -60.75, -53.0, [[-57.69, 18.07, 47.81, 22.3, 0], [-57.33, 17.82, 55.6, 22.3, 180]], -57.05, [-60, 54.8], [2.45, 3.4], "e"),
      ...block("west block", -105.95, -97.6, [[-103, 17.98, 47.6, 22.4, 0], [-103.11, 17.95, 55.6, 22.3, 180]], -102.4, [-98.5, 54.95], [2.8, 3.7], "w"),
      { name: "west stack", outline: box(-105.4, -103.1, 56, 59.4), foot: 15, roof: flat({ y: 20.45, parapet: 0.25, coping: "limestone" }) },
      ...endTower("east end tower", -62.65, -59.6, -61.2),
      ...endTower("west end tower", -99.6, -95.25, -97.35),
      {
        // Photo: concrete from 10.35 up, 0.9 m in front of the stone. Scan: 14.5 at the eave, 17.4 at the top.
        name: "north offices", outline: box(-99.2, -61.15, 36.4, 43.4), foot: 10.35, soffit: "boards", walls: "boards",
        roof: scanned([[-80.34, 15.76, 39.44, 21.8, 0]], { over: 0.25, overRake: 0.05, edge: "boards", caps: null }),
        faces: [{ on: "n", rows: [row(up(11.22), xs(...Array.from({ length: 11 }, (_, i) => -65.29 - i * 2.82)), punched({ w: 2.45, h: 2.45, deep: 0.25, surround: null, sill: null, fill: office.fill }))] }],
      },
      {
        name: "north bar", outline: box(-98.6, -61.9, 37.3, 44.5), roof: flat({ y: 10.5, parapet: 0 }), bases: [{ to: up(2.75), finish: "boards", out: 0.05 }],
        faces: [{ on: "n", rows: [row([up(7.05), up(3.05)], xs(-71.2, -91.2), slot), row(up(6.0), xs(-71.2, -91.2), panel({ w: 2.0, h: 0.95, deep: 0.1, fill: { kind: "blind", finish: "boards" } }))] }],
      },
      { name: "middle", outline: box(-99, -60.2, 43.2, 71), walls: "boards", roof: flat({ y: 15.45, parapet: 0.12, coping: "metal" }) },
      {
        // Photo: a pale metal roof at 45 degrees behind the east wing.
        name: "sloped roof", outline: box(-58.5, -53.7, 58.9, 75.2), walls: "boards", roof: scanned([[-55.38, 15.53, 65.53, 44.9, 90]], { flatAt: 17.45, cover: "steel", over: 0.05, overRake: 0.02, gutter: null, caps: null }),
      },
      { name: "sloped roof, back", outline: box(-62.3, -58.4, 58.9, 75.2), walls: "boards", roof: flat({ y: 16.2, parapet: 0.1, coping: "metal" }) },
      { name: "west link", outline: box(-105.5, -99.3, 60.5, 78), walls: "boards", roof: flat({ y: 15.35, parapet: 0.15, coping: "metal" }) },
      {
        name: "south-west wing", outline: box(-114.27, -103.4, 74, 80.56), roof: scanned([[-111.18, 12.45, 77.4, 22.8, 270], [-105.6, 12.85, 77, 22.5, 90]], { over: 0.35, overRake: 0.15 }),
        faces: [{ on: "s", rows: [row([up(9), up(4.6)], xs(-111.6, -108.9, -106.2), old(true))] }, { on: "w", rows: [row([up(8.4), up(4.6)], every(3, 1.2), old(true))] }],
      },
      { name: "south-west link", outline: box(-104, -98.9, 76, 80.5), roof: flat({ y: 11.3, parapet: 0.3 }), faces: [{ on: "s", rows: [row([up(8), up(4.6)], every(2.4, 0.8), old(true))] }] },
      {
        // Scan: 12.5 at the eave, level from 14.5. Guess: the same concrete band and stone wall as on the north.
        name: "south offices", outline: box(-99.21, -61.45, 80.2, 89.95), foot: 8.9, soffit: "boards", walls: "boards",
        roof: scanned([[-80.73, 13.35, 88.04, 23.3, 180]], { flatAt: 14.5, over: 0.2, overRake: 0.05, edge: "boards", caps: null }),
        faces: [{ on: "s", rows: [row(up(9.55), beside([-80.3, 0]), ribbon({ ...office, w: 36.6, h: 2.35 }))] }, { on: ["w"], rows: [row(up(9.55), beside([0, 87]), ribbon({ ...office, w: 4.6, h: 2.35, cols: 2 }))] }],
      },
      {
        name: "south bar", outline: box(-98.6, -62, 80.4, 89.1), roof: flat({ y: 9.1, parapet: 0 }), bases: [{ to: up(3), finish: "boards", out: 0.05 }],
        faces: [
          { on: "s", rows: [row(up(5.95), xs(-95.4, -90.4, -85.4, -75.5, -70.5, -65.5), slot), row(up(3.1), xs(-95.4, -90.4, -85.4, -75.5, -70.5, -65.5), punched({ w: 2.0, h: 2.1, deep: 0.3, surround: null, sill: null, sash: { finish: "black", lights: [2, 1] } })), row(0.5, xs(-80.47), glassDoors({ w: 3.6, h: 2.8, deep: 0.8, surround: { finish: "boards", wide: 0.35, out: 0.08 }, cols: 2 }))] },
          { on: "w", rows: [row(up(3.4), beside([0, 85.5]), slot)] },
        ],
      },
      { name: "court roof", outline: box(-91, -68.5, 70, 81), roof: flat({ y: 11.2, parapet: 0 }) },
      { name: "west stair", outline: box(-98.75, -90.6, 76.4, 81.45), foot: 11, roof: scanned([[-96.54, 16.14, 79.74, 21.5, 180], [-96.5, 16.1, 77.7, 21.5, 0]], { over: 0.15, gutter: null }) },
      { name: "west shaft", outline: box(-92.4, -90.55, 76.3, 81.35), foot: 11, roof: flat({ y: 18.45, parapet: 0.2 }) },
      { name: "east stair", outline: box(-69.35, -61.6, 76.6, 81.0), foot: 11, roof: scanned([[-64.38, 16.11, 79.78, 22.2, 180], [-64.44, 16.18, 77.73, 22.5, 0]], { over: 0.15, gutter: null }) },
      { name: "east shaft", outline: box(-69.4, -67.55, 76.5, 80.9), foot: 11, roof: flat({ y: 18.4, parapet: 0.2 }) },
      {
        name: "south-east link", outline: box(-62, -56, 74, 86.61), roof: scanned([[-58.15, 15.21, 84.54, 21.8, 180]], { flatAt: 15.9, over: 0.25, caps: null }),
        faces: [{ on: "s", rows: [row([up(10.2), up(6.2)], xs(-59.15), punched({ w: 2.2, h: 2.4, surround: null, sash: { lights: [2, 2] } })), row(up(2.05), xs(-59.15), glassDoors({ w: 2.2, h: 2.8, surround: { finish: "limestone", wide: 0.2 } }))] }],
      },
      {
        // Scan: level at 16.45 with tiles falling east and west along its edges.
        name: "south-east block", outline: box(-56.88, -34.05, 73.95, 89.86),
        roof: scanned([[-37.7, 15.37, 87.7, 22.1, 90], [-55.9, 14.58, 88.3, 22.1, 270]], { flatAt: 16.45, over: 0.3, overRake: 0.15 }),
        faces: [
          { on: "s", rows: stack(xs(-54.6, -51.2, -47.8, -44.4, -41, -37.6)) },
          { on: "n", rows: stack(xs(-41, -37.6)) },
          { on: "e", rows: stack(beside([0, 75.6], [0, 88.4])) },
          { on: "w", rows: [row(up(9.6), beside([0, 88.2]), old(true))] },
        ],
      },
      {
        name: "south-east bay", outline: box(-37, -32.5, 77.12, 86.9), roof: scanned([[-36.34, 15.65, 79.6, 22.7, 0], [-35.94, 15.67, 84.69, 22.2, 180]], { over: 0.3, overRake: 0.15 }),
        faces: [{ on: "e", rows: [...stack(beside([0, 79.2], [0, 82], [0, 84.8])), row(up(12.9), beside([0, 82]), arched({ w: 1.6, h: 1.5, sill: { high: 0.12 } }))] }],
      },
      { name: "plant room north", outline: box(-47.6, -42, 74.1, 77.1), foot: 16, walls: "boards", roof: flat({ y: 18.4, parapet: 0.15, coping: "metal" }) },
      { name: "plant room south", outline: box(-54.6, -42.8, 86.3, 89.3), foot: 16, walls: "boards", roof: flat({ y: 18.1, parapet: 0.15, coping: "metal" }) },
      { name: "plant room", outline: box(-86, -78.4, 46.2, 51), foot: 15, walls: "boards", roof: flat({ y: 17.95, parapet: 0.15, coping: "metal" }) },
    ],
    parts: [
      // The carved shields.
      ...[-57.05, -102.4].flatMap((x) => [slab({ at: [x, 43.72], faces: 0, u: [-0.5, 0.5], y: [12.75, 14.0], out: [0, 0.2], finish: "limestone" }), slab({ at: [x, 43.72], faces: 0, u: [-0.32, 0.32], y: [12.4, 12.75], out: [0, 0.16], finish: "limestone", far: false })]),
      // Fans and ducts. Scan: 17 to 18.1. Photo: white stacks about 4 m tall.
      plant({ at: [-90.2, 64.9], y: 15.45, size: [9.4, 2.05, 2.2] }),
      plant({ at: [-69.8, 65], y: 15.45, size: [13.4, 2.05, 2] }),
      plant({ at: [-67, 57.7], y: 15.45, size: [8.6, 1.95, 1.5] }),
      plant({ at: [-79.9, 65.1], y: 15.45, size: [4.6, 2.6, 4.2] }),
      plant({ at: [-81.6, 59.3], y: 15.45, size: [6, 1.5, 2.4] }),
      plant({ at: [-92, 57.9], y: 15.45, size: [6, 1.6, 2.6] }),
      plant({ at: [-68.1, 55.6], y: 15.45, size: [4.4, 1.6, 2.6] }),
      plant({ at: [-74.4, 57.8], y: 15.45, size: [4.2, 1.9, 2.8] }),
      plant({ at: [-90, 44.8], y: 15.45, size: [5, 1.4, 1.8] }),
      plant({ at: [-66, 48.4], y: 15.45, size: [7, 0.8, 2.6], kind: "screen" }),
      vents({ at: [[-68.6, 46.4], [-70.4, 46.4], [-72.2, 46.4], [-86.5, 55], [-88.4, 55]], y: 15.45, high: 3.4, radius: 0.55 }),
      steps({ at: [-80.47, 89.15], faces: "s", wide: 7, top: 2.85, landing: 2, cheeks: null, rails: null }),
      steps({ at: [-59.15, 86.61], faces: "s", wide: 3, top: 2.05, landing: 1.6, cheeks: null, rails: null }),
    ],
  },
  { footprints: ["Ekeley Sciences Building"], asDrawn: true },
);
