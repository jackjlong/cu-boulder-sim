import { Box3, Vector3 } from "three";
import {
  arc, beside, block, blocks, box, chimney, even, flat, glassDoors, hallSite, louvred, middle, open, plant, portal, punched, railing, row,
  scanned, shed, steps, storefront, turnedShaft, vent, vents, wall, type Band, type FaceSpec, type Frame, type Mass, type Opening, type Part, type Pt, type Row, type Sink, type Vec,
} from "../kit/index.ts";
import { carved, lantern, own, pot, standing } from "./parts/quad.ts";

// Norlin Library, 1939, with the east side of 1977. Outline: survey way of the campus map. Roof and terrace heights: laser scan, 2020.
// West front: LIBR-norlin-15 and -10, camera solved, good to 0.15 m. Wings: a Commons photograph of 2020, good to 0.4 m.
// East front: a Commons photograph of 2007 and a panorama of 2013, good to 0.2 m.
// Handrails, wall fixtures, sign, plates and the low openings beside the porch: LIBR-norlin-10 (2011) and -west (2013), cameras solved
// together. The two agree to about 0.15 m. The south rail is edge-on in the photograph of 2011, so its length is from 2013 alone.
// Guesses: the windows of the north and south sides, the light courts and the north side of the 1977 block. They carry on the
// pattern of the sides that show.

const floor = 1.6; // scan: the terrace in front of the west doors
const up = (y: number) => y - floor;
/** Middle line of the 1939 building. Everything on its west side mirrors about it. */
const mid = -1.95;

const stone = "limestone";
/** Sawn slabs of many reds behind the piers, each about 1.35 by 0.62 m in the photograph. */
const slabs = blocks({
  high: 0.62, long: 1.35, gap: 0.012, rough: 0.12, vary: 0.24, joint: [0.5, 0.33, 0.22],
  mix: [{ color: [0.52, 0.24, 0.13], share: 4 }, { color: [0.56, 0.3, 0.16], share: 5 }, { color: [0.58, 0.35, 0.21], share: 3 }, { color: [0.5, 0.25, 0.17], share: 2 }, { color: [0.38, 0.21, 0.16], share: 1 }],
});

// Windows. Steel sashes in flat limestone frames.
const framed = { finish: stone, wide: 0.15, head: 0.42, out: 0.03 } as const;
const top = punched({ w: 1.3, h: 2.05, surround: framed, sill: { high: 0.13, out: 0.05 }, fill: { kind: "sash", lights: [2, 4], frame: 0.05 } });
const middleFloor = punched({ w: 1.1, h: 1.95, surround: { ...framed, head: 0.2, wide: 0.13 }, sill: { high: 0.12 }, fill: { kind: "sash", lights: [2, 4], frame: 0.05 } });
const ground = punched({ w: 1.4, h: 2.95, surround: { ...framed, head: 0.22 }, sill: { high: 0.14 }, fill: { kind: "sash", lights: [2, 5], frame: 0.05 } });
const attic = punched({ w: 0.95, h: 1.4, surround: { ...framed, head: 0.18, wide: 0.12 }, sill: { high: 0.1 }, fill: { kind: "sash", lights: [2, 3], frame: 0.05 } });
const small = punched({ w: 0.88, h: 1.0, surround: { ...framed, head: 0.13, wide: 0.12 }, sill: { high: 0.1 }, fill: { kind: "sash", lights: [2, 2], frame: 0.05 } });
const cellar = punched({ w: 1.3, h: 1.1, surround: null, sill: { high: 0.1 }, fill: { kind: "sash", lights: [2, 2], frame: 0.05 } });
const slot = vent({ w: 0.42, h: 1.25 });
/** Long dark openings at the foot of the wall on both sides of the porch, seen over the planters. What is in them does not show. */
const low = vent({ w: 4.2, h: 0.8, deep: 0.35, sill: { high: 0.08 } });

// Porch: seven tall windows, a door in the middle with a small window on each side, and a stair door at each end.
const [porchN, porchS] = [mid - 14.02, mid + 14.02];
const high = punched({ w: 1.38, h: 4.85, deep: 0.35, surround: { ...framed, head: 0.12, wide: 0.13 }, sill: { high: 0.14, finish: stone }, fill: { kind: "sash", lights: [4, 10], frame: 0.06, bar: 0.035 } });
const lower = punched({ w: 1.3, h: 1.95, deep: 0.3, surround: { ...framed, head: 0.26, wide: 0.1 }, sill: { high: 0.1 }, fill: { kind: "sash", lights: [2, 4], frame: 0.06 } });
const stairDoor = glassDoors({ w: 1.35, h: 2.85, deep: 0.3, surround: { ...framed, head: 0.25, wide: 0.12 }, doors: { leaves: 2, leaf: 2.2, finish: "metal" } });
/** The doorway stands open here. Its two leaves swing, so they belong to src/interiors/norlinLibrary.ts. */
const mainDoor: Opening = { w: 1.62, h: 2.3, deep: 0.45, surround: null, sill: null, fill: { kind: "void" } };
const overDoor: Opening = { w: 1.62, h: 1.25, deep: 0.45, surround: null, sill: null, fill: { kind: "blind", finish: "metal" } };
const inPorch = (z: number) => z - porchN;
const porch = portal({
  w: porchS - porchN, h: 10, head: "flat", surround: null,
  room: {
    deep: 3.97, walls: slabs, ceiling: "boarding", floor: "panels", high: 10,
    back: [
      ...[-13.1, -7.9, -2.66, 0, 2.66, 7.9, 13.1].map((d) => ({ at: inPorch(mid + d), sill: up(6.4), put: high })),
      ...[-7.9, -2.66, 2.66, 7.9].map((d) => ({ at: inPorch(mid + d), sill: up(2.55), put: lower })),
      ...[-13.1, 13.1].map((d) => ({ at: inPorch(mid + d), sill: 0, put: stairDoor })),
      { at: inPorch(mid), sill: 0, put: mainDoor },
      { at: inPorch(mid), sill: 2.3, put: overDoor },
    ],
  },
});

const mainRoof = { cover: "tile", over: 0.35, thick: 0.18, spouts: [] } as const;
const course: Band = { y: up(10.65), high: 0.14, out: 0.04, finish: "sandstone" };

/** The wings west of the light courts. `far` and `gable` are z from the survey, `s` is -1 on the north and 1 on the south. */
const wings = (s: -1 | 1): Mass[] => {
  const n = s < 0;
  const span = (a: number, b: number): [number, number] => (n ? [a, b] : [b, a]);
  const [inner, gable, end, porchEnd] = n ? [-21.25, -31.4, -46.88, -52.6] : [17.12, 27.4, 43.04, 48.49];
  const away = n ? "n" : "s", back = n ? "s" : "n";
  // Middles of the window bays, 5.25 m apart, from the photograph of the south wing.
  const bays = [19.35, 24.55, 29.9, 35.3, 40.4].map((z) => (n ? 2 * mid - z : z));
  const west = -31.6;
  const columnsOf = (list: number[]): Row[] => [row(up(2.05), beside(...list.map((z): Pt => [west, z])), ground), row(up(6.8), beside(...list.map((z): Pt => [west, z])), middleFloor)];
  const sideBays = (y: number, count: number): Row[] => [row(up(2.05), even(count, 1.2, 1.2), ground), row(up(y), even(count, 1.2, 1.2), middleFloor)];
  const midZ = (inner + gable) / 2;
  const court: Pt[] = n ? [[-17.5, -47.12], [21, -47.25], [21, -30.5], [-5, -30.5], [-5, -35.5], [-17.5, -35.5]] : [[-17.5, 31.8], [-5, 31.8], [-5, 26.6], [21, 26.6], [21, 42.69], [-17.5, 42.67]];
  return [
    {
      // Scan: ridge 15.36, eaves 13.35.
      name: `${away} gable`, outline: box(west, -13, ...span(gable, inner)),
      roof: scanned(n ? [[-25.26, 14.32, -28.99, 21.9, 0], [-28.57, 14.36, -23.91, 21.7, 180]] : [[-24.8, 14.36, 24.82, 21.8, 180], [-27.88, 14.39, 19.88, 21.7, 0]], { over: 0.3, overRake: 0.12 }),
      bands: [],
      faces: [
        { on: "w", bands: [course], rows: [...columnsOf(bays.slice(0, 2)), row(up(11.55), beside(...[-2.67, 0, 2.67].map((d): Pt => [west, midZ - 0.25 * s + d])), attic)] },
        { on: back, rows: [row(up(11.35), beside([-28.6, 0]), attic), row(up(6.8), beside([-29.3, 0]), middleFloor)] },
      ],
    },
    {
      // Scan: eave 9.6 on the west wall.
      name: `${away} aisle`, outline: box(west, -26, ...span(end, gable - 0.3 * s)),
      roof: shed({ eave: 9.68, pitch: 20.8, falls: "w", over: 0.35 }),
      faces: [{ on: "w", rows: [...columnsOf(bays.slice(2)), ...(n ? [row(up(-0.6), beside(...bays.slice(2).map((z): Pt => [west, z])), cellar)] : [])] }, { on: away, rows: [row(up(2.05), beside([-29.2, 0]), ground), row(up(6.8), beside([-29.2, 0]), middleFloor)] }],
    },
    {
      // Scan: ridge 14.64 at x -23.5, west eave 13.1.
      name: `${away} attic`, outline: box(-27.3, -16, ...span(end, gable - 0.3 * s)),
      roof: scanned(n ? [[-25.5, 13.88, -38.09, 20.9, 270], [-20.49, 13.43, -39.42, 21.7, 90]] : [[-25.56, 13.86, 34.33, 21.2, 270], [-20.32, 13.39, 34.84, 21.6, 90]], { over: 0.3, overRake: 0.12 }),
      faces: [
        { on: "w", rows: [row(up(11.8), beside(...[30.2, 32.87, 35.54, 38.2, 40.87].map((z): Pt => [-27.3, n ? 2 * mid - z : z])), small)] },
        { on: away, rows: [row(up(11.7), middle(-2.2, 2.2), small)] },
        { on: "e", rows: [row(up(7), even(2, 1, 4), middleFloor)] },
      ],
    },
    {
      // Scan: 8.5 at the end wall, 10.7 where it meets the attic.
      name: `${away} end bay`, outline: box(-26.55, -16.77, ...span(porchEnd, end - 0.8 * s)),
      roof: shed({ eave: n ? 8.51 : 8.48, pitch: 21.4, falls: away, over: 0.35 }),
      faces: [{ on: away, rows: sideBays(5.9, 3) }, { on: ["e", "w"], rows: [row(up(2.05), middle(), ground), row(up(5.9), middle(), middleFloor)] }],
    },
    {
      // Scan: ridge 13.4 at 9.5 m from the outer wall, eaves 9.6 outside and 10.6 inside.
      name: `${away} wing`, outline: court,
      roof: scanned(n ? [[1.81, 11.6, -41.97, 21.9, 0], [10.25, 12.03, -34.12, 21.5, 180]] : [[2.58, 11.48, 38.27, 21.9, 180], [10.41, 12.16, 30.17, 22, 0]], { over: 0.35 }),
      faces: [
        { on: away, rows: [...sideBays(6.2, 7), row(up(-0.9), even(7, 1.2, 1.2), cellar)] },
        { on: [back, "w"], rows: [row(up(6.9), even(3, 0.5, 0.5), middleFloor)] },
      ],
    },
    {
      name: `${away} wing end`, outline: box(20, 25.08, ...span(n ? -47.2 : 42.69, n ? -31 : 27)),
      roof: shed({ eave: 6.95, pitch: 21.5, falls: "e", over: 0.3 }),
      faces: [{ on: away, rows: [row(up(2.05), middle(), ground)] }, { on: "e", rows: n ? [] : [row(up(1.2), even(3, 1, 1), ground)] }],
    },
    {
      // Scan: ridge 13.4 at x -3.1.
      name: `${away} link`, outline: box(-6.2, 3, ...span(n ? -38 : 34, n ? -25.5 : 22)),
      roof: scanned([[-0.25, 12.24, 0, 21.6, 90], [-5.17, 12.57, 0, 21.1, 270]], { over: 0.25 }),
      faces: [{ on: "w", rows: [row(up(7.2), even(3, 1, 1), middleFloor)] }],
    },
    { name: `${away} light court`, outline: box(-16.6, -4.5, ...span(n ? -36 : 32.3, n ? -26 : 22.5)), roof: flat({ y: n ? 6.0 : 6.5, parapet: 0 }) },
    {
      name: `${away} roof end`, outline: box(-23.55, -12.5, ...span(n ? -26.5 : 22.9, n ? -17 : 14.2)), foot: 19.3,
      // Scan: this end runs on up to 22.8 at x -14.7, 0.9 m over the ridge between.
      roof: scanned([[-22.16, 19.93, 0, 21.9, 270], [-12.5, 22.15, 0, 19, 90]], { over: 0.1, overRake: 0.12, gutter: null }),
      faces: [{ on: "e", rows: [row(up(20.95), even(4, 0.8, 0.8), punched({ w: 0.9, h: 0.6, deep: 0.2, surround: null, sill: null, fill: { kind: "sash", lights: [2, 1], frame: 0.05 } }))] }],
    },
    // Scan: 24.95 at the top.
    chimney({ at: [-20.45, n ? -16.6 : 13.0], size: [4.3, 1.45], top: 24.95, foot: 17.5, openings: [3, 1], roof: { over: 0.16 } }),
  ];
};

const topRow = [-16.1, -10.1, -5.05, 0, 5.05, 10.1, 16.1].map((d): Pt => [-26.97, mid + d]);
const gableEnd = (n: boolean): FaceSpec => ({
  on: n ? 2 : 17,
  rows: [row(up(19.95), beside([-18.42, 0], [-17.62, 0]), slot), row(up(16.6), middle(-6, -2, 2, 6), small), row(up(12.6), middle(-6, -2, 2, 6), attic)],
});

const old: Mass[] = [
  {
    // Scan: 17.9 at the west eave, 21.9 degrees up to a ridge of 21.9 at x -16.2.
    name: "main",
    outline: [
      [-26.97, -22.13], [-23.7, -22.13], [-23.7, -26.5], [-5, -26.5], [-5, -19], [4.5, -19],
      ...arc(4.5, -1.3, 7.6, 25, 155, 8), [4.5, 15.2], [-5, 15.2], [-5, 22.9], [-23.7, 22.9], [-23.7, 18.6], [-26.97, 18.6],
    ],
    roof: scanned([[-22.16, 19.85, -2.09, 21.9, 270], [-5.84, 17.97, -2.07, 19.8, 90]], { ...mainRoof, overRake: 0.12 }),
    faces: [
      {
        on: 20,
        rows: [
          row(0, beside([-26.97, mid]), porch),
          row(up(13.92), beside(...topRow), top),
          row(up(1.67), beside([-26.97, -18.95], [-26.97, 15.0]), low),
          row(up(11.5), beside([-26.97, mid - 18.55], [-26.97, mid + 18.55]), punched({ w: 0.8, h: 1.05, surround: { ...framed, head: 0.14, wide: 0.12 }, sill: { high: 0.1 }, fill: { kind: "sash", lights: [2, 3], frame: 0.05 } })),
        ],
      },
      gableEnd(true), gableEnd(false),
    ],
  },
  { name: "north dormer", outline: box(-5.2, 4.6, -19.2, -11.6), foot: 9, roof: scanned([[-0.42, 17.71, -15.7, 21.8, 180]], { over: 0.15 }), faces: [{ on: "n", rows: [row(up(12.5), even(3, 0.8, 0.8), attic)] }] },
  { name: "south dormer", outline: box(-5.2, 4.6, 7.6, 15.4), foot: 9, roof: scanned([[-0.47, 17.69, 11.38, 22.2, 0]], { over: 0.15 }), faces: [{ on: "s", rows: [row(up(12.5), even(3, 0.8, 0.8), attic)] }] },
  { name: "book stack", outline: box(3, 24.6, -31, 24), roof: flat({ y: 10.63, parapet: 0.25, coping: "metal" }), faces: [{ on: ["s", "e"], rows: [row(up(6.8), even(2, 1, 1), middleFloor)] }] },
];

// The east side of 1977: rough stone, smooth concrete and steep tile.
const face = "concrete";
const eastFloor = up(-3.0);
const slit = punched({ w: 0.42, h: 3.0, deep: 0.3, surround: null, sill: null, fill: { kind: "sash", lights: [1, 1], frame: 0.03 } });
const clerestory = punched({ w: 0.6, h: 1.2, deep: 0.4, surround: null, sill: null, fill: { kind: "sash", lights: [1, 1], frame: 0.03 } });
const strip = punched({ w: 1.5, h: 10.9, deep: 0.5, surround: null, sill: null, fill: { kind: "sash", lights: [1, 6], frame: 0.05 } });
const roomEast: Pt[] = Array.from({ length: 7 }, (_, i) => [61.3, -41.8 + i * 5.45]);
const recess = punched({ w: 1.5, h: 3.1, deep: 0.55, surround: null, sill: { finish: face, high: 0.35, out: 0 }, fill: { kind: "sash", lights: [1, 2], frame: 0.05 } });

const east: Mass[] = [
  {
    // Scan: flat at 14.2 behind steep tile, 14.35 down to 9.0 on the east.
    name: "stacks", outline: box(24, 50, -46.85, -6.88),
    roof: scanned([[50, 9.0, 0, 62.4, 90], [0, 9.1, -6.9, 65.7, 180], [0, 9.0, -46.8, 64.7, 0]], { flatAt: 14.21, over: 0.25, thick: 0.16, caps: "metal", gutter: null }),
    faces: [
      { on: "e", rows: [row(up(7.6), even(26, 4.6, 4.2), clerestory)] },
      { on: "n", rows: [row(up(7.6), even(13, 1, 5.5), clerestory), row(up(2.4), even(6, 1, 5.5), slit), row(up(-2.4), even(6, 1, 5.5), slit)] },
      { on: "s", rows: [row(up(7.6), beside([43.9, 0]), clerestory)] },
    ],
  },
  { name: "stacks edge", outline: box(23.8, 29.6, -46.9, 19.9), roof: flat({ y: 14.9, parapet: 0.25, coping: "metal", copingHigh: 0.1 }), walls: face },
  {
    // Scan: 15.9 on the west rising to 16.95.
    name: "plant house", outline: box(24.2, 30.1, -3.8, 14.2), foot: 14.5, walls: face,
    roof: shed({ eave: 15.9, pitch: 10, falls: "w", cover: "gravel", over: 0.03, overRake: 0.03, gutter: null, thick: 0.14, caps: null }),
    faces: [{ on: "e", rows: [row(up(14.8), middle(), louvred({ w: 16.6, h: 1.4, deep: 0.2 }))] }],
  },
  ...([[-47.2, -42.6, [[47.69, 14.94, -45.81, 27.7, 0], [48.05, 15.22, -43.56, 22.1, 180]]], [-10.5, -6.1, [[48.2, 15.32, -8.6, 26.7, 180], [48.2, 15.3, -9.8, 24, 0]]]] as const).map(([n, s, planes]): Mass => ({
    name: "stair tower", outline: box(45.3, 51.95, n, s), roof: scanned(planes, { over: 0.15, overRake: 0.12, gutter: null }),
  })),
  {
    // Scan: 6.2 at the tall wall down to 1.9 at the east wall.
    name: "reading room", outline: box(49.6, 61.3, -45.21, -5.02),
    roof: scanned([[55.58, 3.91, -24.59, 19.4, 90]], { over: 0.35, overRake: 0.12 }),
    faces: [
      { on: "e", rows: [row(up(-2.3), beside(...roomEast), recess)] },
      {
        on: "s",
        rows: [
          row(eastFloor + 0.05, beside([55.15, 0]), glassDoors({ w: 2.3, h: 4.7, deep: 0.6, surround: { finish: face, wide: 0.72, head: 0.75, out: 0.06 }, doors: { leaves: 2, leaf: 2.3, finish: "metal" } })),
          row(up(-2.3), beside([60.25, 0]), punched({ w: 1.3, h: 3.1, deep: 0.5, surround: { finish: face, wide: 0.1, head: 0.95, out: 0.05 }, sill: null, fill: { kind: "sash", lights: [1, 2], frame: 0.05 } })),
        ],
      },
      { on: "n", rows: [row(up(-2.3), beside([60.25, 0]), recess)] },
    ],
  },
  {
    // Scan: 14.04 at x 30 down 22 degrees to 8.95 at the east eave.
    name: "south-east roof", outline: box(28.86, 42.75, -7.4, 22.93), foot: 8.82, soffit: face,
    roof: scanned([[36.16, 11.55, 7.41, 22, 90]], { over: 0.35, overRake: 0.04, thick: 0.2, pipes: [] }),
  },
  { name: "concrete box", walls: face, outline: [[37, -7], [42.6, -7], [42.6, 9.75], [40.7, 11.5], [37, 11.5]], foot: 1.25, soffit: face, roof: open(8.9),
    faces: [{ on: 1, rows: [row(up(7.17), beside(...Array.from({ length: 13 }, (_, i): Pt => [42.6, 9.16 - 1.25 * i])), clerestory), row(up(2.46), beside(...[6.8, 4.35, 1.87, -0.55, -3.0].map((z): Pt => [42.6, z])), slit)] }] },
  {
    name: "south-east wing", outline: [[28.86, -7.4], [38.5, -7.4], [38.5, 11.4], [40.7, 11.4], [40.7, 22.93], [28.86, 22.93]], roof: open(8.9),
    faces: [
      { on: 1, rows: [row(eastFloor, middle(-0.4), storefront({ w: 15.6, h: 4.2, cols: 12, rows: [2.35, 1.3], cross: 0.09, stone: 0.09, deep: 0.1 }))] },
      { on: 3, rows: [row(up(-2.1), beside([40.7, 20.85]), strip)] },
      { on: 5, rows: [] },
    ],
  },
];

// Terrace and porch. Scan: walk 0.65 at x -35.2, terrace 1.6 at x -31.7, planters 2.3.
const west = -26.97;
const slabTones: Vec[] = [[1.06, 1, 0.96], [0.98, 0.9, 1.08], [1.12, 1.12, 1.06], [1.04, 0.86, 0.86], [1.0, 0.98, 1.14], [1.1, 1.0, 0.94], [0.92, 0.84, 0.98]];
const oneSlab = blocks({ high: 40, long: 40, gap: 0, rough: 0.1, vary: 0, joint: [0.4, 0.24, 0.15], mix: [{ color: [0.5, 0.25, 0.135], share: 1 }] });
const piers = [-12.45, -7.47, -2.49, 2.49, 7.47, 12.45];
/** The limestone of the porch has weathered warmer than the window frames. */
const cream: Vec = [1.07, 1.01, 0.9];
const plain: Vec = [1, 1, 1];
const shade = ([r, g, b]: Vec, k: number): Vec => [r * k, g * k, b * k];
/** Changes from stone to stone, the same on every visit. */
const chance = (n: number) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

type Span = readonly [number, number];
/**
 * A moulding with mitred corners around a block. `rows` are [height, how far out]. `cuts` are the joints between the
 * stones of its front, each stone a little different.
 */
function moulding(sink: Sink, f: Frame, [u0, u1]: Span, [w0, w1]: Span, rows: readonly Span[], o: { back?: boolean; cuts?: readonly number[]; tone?: Vec } = {}) {
  const tone = o.tone ?? cream, ends = [u0, ...(o.cuts ?? []), u1];
  for (let i = 1; i < rows.length; i++) {
    const [[v0, a], [v1, b]] = [rows[i - 1], rows[i]];
    const back0 = w0 - (o.back ? a : 0), back1 = w0 - (o.back ? b : 0);
    for (let k = 1; k < ends.length; k++) {
      const first = k === 1, last = k === ends.length - 1, l = ends[k - 1] + (first ? 0 : 0.007), r = ends[k] - (last ? 0 : 0.007);
      sink.tone = o.cuts ? shade(tone, 0.93 + 0.11 * chance(k + ends.length)) : tone;
      sink.face(stone, [f.at(l - (first ? a : 0), v0, w1 + a), f.at(r + (last ? a : 0), v0, w1 + a), f.at(r + (last ? b : 0), v1, w1 + b), f.at(l - (first ? b : 0), v1, w1 + b)]);
      if (last) continue;
      sink.tone = shade(tone, 0.62);
      sink.face(stone, [f.at(r, v0, w1 + a), f.at(r + 0.014, v0, w1 + a), f.at(r + 0.014, v1, w1 + b), f.at(r, v1, w1 + b)]);
    }
    sink.tone = tone;
    sink.face(stone, [f.at(u0 - a, v0, back0), f.at(u0 - a, v0, w1 + a), f.at(u0 - b, v1, w1 + b), f.at(u0 - b, v1, back1)]);
    sink.face(stone, [f.at(u1 + a, v0, w1 + a), f.at(u1 + a, v0, back0), f.at(u1 + b, v1, back1), f.at(u1 + b, v1, w1 + b)]);
    if (o.back) sink.face(stone, [f.at(u1 + a, v0, back0), f.at(u0 - a, v0, back0), f.at(u0 - b, v1, back1), f.at(u1 + b, v1, back1)]);
  }
  sink.tone = plain;
}

/** One square pier. Every second course is a framed slab: a wide middle stone between two narrow ones. */
function pier(sink: Sink, f: Frame, u: number, half: number, k: number) {
  const [w0, w1] = [-1.3, 0.02];
  if (sink.far) {
    block(sink, oneSlab, f, [u - half, u + half], [1.3, 11.25], [w0, w1], { back: true, top: false, bottom: false });
    sink.tone = cream;
    block(sink, stone, f, [u - half - 0.08, u + half + 0.08], [11.23, 11.6], [w0 - 0.08, w1 + 0.08], { back: true, top: false });
    sink.tone = plain;
    return;
  }
  // Slab joints from the photographs.
  const cuts = [1.3, 3.2, 4.95, 6.6, 8.35, 9.95, 11.25], gap = 0.014, stile = 0.15;
  for (let i = 1; i < cuts.length; i++) {
    const v0 = cuts[i - 1] + (i > 1 ? gap : 0), v1 = cuts[i];
    const tone = slabTones[(i * 5 + k * 3 + ((i * k) % 4)) % slabTones.length];
    if (i % 2 || half < 0.4) {
      sink.tone = tone;
      block(sink, oneSlab, f, [u - half, u + half], [v0, v1], [w0, w1], { back: true, top: false, bottom: false });
      continue;
    }
    const a = u - half + stile, b = u + half - stile;
    sink.tone = slabTones[(i + k * 2 + 4) % slabTones.length];
    block(sink, oneSlab, f, [u - half, a - gap], [v0, v1], [w0, w1], { back: true, right: false, top: false, bottom: false });
    block(sink, oneSlab, f, [b + gap, u + half], [v0, v1], [w0, w1], { back: true, left: false, top: false, bottom: false });
    sink.tone = tone;
    block(sink, oneSlab, f, [a, b], [v0, v1], [w0, w1], { back: true, left: false, right: false, top: false, bottom: false });
  }
  // Pale mortar shows between the slabs.
  sink.quiet = true;
  sink.tone = shade(cream, 0.74);
  block(sink, stone, f, [u - half + 0.008, u + half - 0.008], [3.1, 11.2], [w0 + 0.008, w1 - 0.008], { back: true, top: false, bottom: false });
  sink.quiet = false;
  // Cap: a flat neck, a hollow, a round and a square slab.
  moulding(sink, f, [u - half, u + half], [w0, w1], [[11.2, 0], [11.2, 0.015], [11.27, 0.015], [11.31, 0.03], [11.35, 0.065], [11.38, 0.11], [11.42, 0.135], [11.47, 0.14], [11.5, 0.125], [11.5, 0.15], [11.6, 0.15]], { back: true });
}

/** Cornice stones are about 1.65 m long. The beam has its joints near the piers. */
const corniceCuts = Array.from({ length: 16 }, (_, i) => -13.6 + i * 1.7 + 0.85 + (chance(i) - 0.5) * 0.3);
const beamCuts = piers.flatMap((d) => [d - 0.55, d + 0.55]).slice(1, -1);

/** The limestone door frame and the slab of dark veined marble over the doors. */
function doorway(sink: Sink, f: Frame) {
  const back = -3.95;
  sink.tone = cream;
  for (const s of [-1, 1] as const) block(sink, stone, f, s < 0 ? [-1.42, -0.81] : [0.81, 1.42], [1.6, 5.16], [back, back + 0.24], { top: false, bottom: false });
  block(sink, stone, f, [-1.42, 1.42], [5.16, 6.2], [back, back + 0.24], { top: false });
  moulding(sink, f, [-1.42, 1.42], [back, back + 0.24], [[6.17, 0], [6.17, 0.015], [6.21, 0.02], [6.25, 0.045], [6.28, 0.07], [6.3, 0.07], [6.3, 0.085], [6.37, 0.085], [6.37, 0]]);
  // A shallow tablet high on each jamb. The photographs show the north one. The south one, behind a pier, mirrors it.
  sink.quiet = true;
  for (const s of [-1, 1]) {
    const m = s * 1.16, w: Span = [back + 0.24, back + 0.252];
    sink.tone = shade(cream, 0.72);
    for (const [u0, u1, v0, v1] of [[m - 0.13, m + 0.13, 5.3, 5.33], [m - 0.13, m + 0.13, 6.05, 6.08], [m - 0.13, m - 0.105, 5.33, 6.05], [m + 0.105, m + 0.13, 5.33, 6.05]]) block(sink, stone, f, [u0, u1], [v0, v1], w);
  }
  // Dark green marble with pale upright veins. The frame around it is bronze.
  const slabFace = back - 0.05;
  sink.tone = [0.17, 0.18, 0.135];
  block(sink, stone, f, [-0.81, 0.81], [4.02, 5.16], [back - 0.3, slabFace], { top: false });
  for (let i = 0; i < 60; i++) {
    const u = -0.76 + 1.52 * chance(i * 3 + 1), v = 4.06 + 0.8 * chance(i * 3 + 2), high = Math.min(5.13 - v, 0.12 + 0.4 * chance(i * 3 + 3));
    const lean = (chance(i + 200) - 0.5) * 0.09, wide = 0.003 + 0.008 * chance(i + 300), pale = 0.24 + 0.3 * chance(i + 400);
    sink.tone = [pale, pale * 0.94, pale * 0.72];
    sink.face(stone, [f.at(u, v, slabFace + 0.004), f.at(u + lean * 0.4 + wide, v + high * 0.45, slabFace + 0.004), f.at(u + lean, v + high, slabFace + 0.004), f.at(u + lean * 0.4 - wide, v + high * 0.55, slabFace + 0.004)], f.out);
  }
  sink.tone = plain;
  block(sink, "metal", f, [-0.81, 0.81], [3.9, 4.02], [back - 0.3, back - 0.02]);
  sink.quiet = false;
}

/** Darkness far behind the open doorway, for the moments before the rooms are built. They hide it once they stand. */
const backdrop: Part = ({ sink }) => {
  if (sink.far) return;
  sink.quiet = true;
  sink.face("dark", [[15.6, 1, mid - 14], [15.6, 1, mid + 14], [15.6, 8, mid + 14], [15.6, 8, mid - 14]], [-1, 0, 0]);
  sink.quiet = false;
};

/** Iron rosettes where the bars of the tall windows cross. */
function rosettes(sink: Sink, f: Frame) {
  const w = -3.97 - 0.35 + 0.056, [cols, rows] = [4, 10], frame = 0.06, r = 0.055;
  sink.quiet = true;
  for (const d of [-13.1, -7.9, -2.66, 0, 2.66, 7.9, 13.1])
    for (let i = 1; i < cols; i++)
      for (let j = 1; j < rows; j++) {
        const u = d - 0.69 + frame + (i * (1.38 - 2 * frame)) / cols, v = 6.4 + frame + (j * (4.85 - 2 * frame)) / rows;
        sink.face("metal", Array.from({ length: 8 }, (_, n) => f.at(u + r * Math.cos(((n + 0.5) * Math.PI) / 4), v + r * Math.sin(((n + 0.5) * Math.PI) / 4), w)), f.out);
      }
  sink.quiet = false;
}

/** The square piers, the beam with the inscription and its cornice, and the doorway behind them. */
const portico: Part = ({ sink, wall: solid }) => {
  // The frame faces west, so its right is south.
  own([west, mid], "w", (_, f) => {
    piers.forEach((d, k) => pier(sink, f, d, 0.66, k));
    // Half piers against the ends of the porch.
    pier(sink, f, -13.86, 0.16, 7);
    pier(sink, f, 13.86, 0.16, 8);
    // Scan: 13.4 at the top of the cornice, 0.35 m out from the wall.
    if (sink.far) {
      sink.tone = cream;
      block(sink, stone, f, [-14.12, 14.12], [11.58, 12.9], [-1.3, 0.06], { back: true });
      block(sink, stone, f, [-14.45, 14.45], [12.95, 13.36], [0, 0.45]);
      sink.tone = plain;
      block(sink, "metal", f, [-14.52, 14.52], [13.36, 13.41], [0, 0.52]);
      return;
    }
    sink.tone = cream;
    block(sink, stone, f, [-14.12, 14.12], [11.58, 12.8], [-1.3, 0.04], { back: true, front: false, top: false });
    // A low band runs along the foot of the beam.
    moulding(sink, f, [-14.12, 14.12], [0, 0.04], [[11.58, 0], [11.58, 0.035], [11.73, 0.035], [11.745, 0.02], [12.72, 0.02], [12.74, 0.05], [12.8, 0.07], [12.84, 0.08], [12.84, 0]], { cuts: beamCuts });
    // Long flat blocks with narrow gaps under the cornice, 0.48 m apart in the photograph.
    sink.tone = shade(cream, 0.6);
    block(sink, stone, f, [-14.12, 14.12], [12.84, 12.95], [0, 0.05], { top: false, bottom: false });
    sink.tone = cream;
    for (let i = 0; i < 59; i++) block(sink, stone, f, [-14.1 + i * 0.48, -13.74 + i * 0.48], [12.86, 12.95], [0.05, 0.22], { top: false });
    moulding(sink, f, [-14.12, 14.12], [0, 0.06], [[12.95, 0], [12.95, 0.33], [13.16, 0.33], [13.19, 0.35], [13.23, 0.39], [13.28, 0.43], [13.31, 0.44], [13.36, 0.44]], { cuts: corniceCuts });
    block(sink, "metal", f, [-14.58, 14.58], [13.36, 13.4], [0, 0.52]);
    // Inner cornice under the porch ceiling.
    sink.tone = shade(cream, 0.95);
    for (const [v0, v1, w] of [[11.25, 11.36, -3.86], [11.36, 11.46, -3.8], [11.46, 11.58, -3.7]]) block(sink, stone, f, [-13.95, 13.95], [v0, v1], [-3.97, w], { top: false });
    sink.tone = plain;
    doorway(sink, f);
    rosettes(sink, f);
  })({ sink } as never);
  for (const d of [...piers.map((p) => [p, 0.66]), [-13.86, 0.16], [13.86, 0.16]]) solid(box(west, west + 1.3, mid + d[0] - d[1], mid + d[0] + d[1]));
};

/** A planted bed held by stone walls. */
const bed = (x0: number, x1: number, z0: number, z1: number, y: number): Part[] => {
  const t = 0.4;
  return [
    wall({ from: [x0 + t / 2, z0], to: [x0 + t / 2, z1], thick: t, top: y, finish: "sandstone", cap: "buffRock" }),
    wall({ from: [x1 - t / 2, z0], to: [x1 - t / 2, z1], thick: t, top: y, finish: "sandstone", cap: "buffRock" }),
    wall({ from: [x0 + t, z0 + t / 2], to: [x1 - t, z0 + t / 2], thick: t, top: y, finish: "sandstone", cap: "buffRock" }),
    wall({ from: [x0 + t, z1 - t / 2], to: [x1 - t, z1 - t / 2], thick: t, top: y, finish: "sandstone", cap: "buffRock" }),
    ({ sink }) => {
      sink.tone = [0.5, 0.42, 0.34];
      sink.face("gravel", [[x0 + 0.3, y - 0.16, z0 + 0.3], [x1 - 0.3, y - 0.16, z0 + 0.3], [x1 - 0.3, y - 0.16, z1 - 0.3], [x0 + 0.3, y - 0.16, z1 - 0.3]], [0, 1, 0]);
      sink.tone = [1, 1, 1];
    },
  ];
};

/** The iron handrail on the end wall of a planter, beside the steps. `s` is the way from the wall to the steps: 1 south, -1 north. */
const wallRail = (z: number, s: -1 | 1): Part => own([-32.2, z], "w", (sink, f) => {
  const u = s * 0.08, t = 0.02;
  // Distance out from the back end of the wall, and height. It runs level, then falls with the steps, and turns down at both ends.
  const line: Span[] = [[0.55, 1.95], [0.55, 2.13], [1.35, 2.13], [2.95, 1.47], [2.95, 1.27]];
  for (let i = 1; i < line.length; i++) {
    const [[w0, v0], [w1, v1]] = [line[i - 1], line[i]];
    if (w0 === w1) {
      block(sink, "black", f, [u - t, u + t], [Math.min(v0, v1), Math.max(v0, v1) + (v0 > v1 ? 0 : t)], [w0 - t, w0 + t], { back: true });
      continue;
    }
    const ends = [[w0, v0], [w1, v1]].map(([w, v]) => [[-t, -t], [t, -t], [t, t], [-t, t]].map(([a, b]) => f.at(u + a, v + b, w)));
    for (let k = 0; k < 4; k++) {
      const j = (k + 1) % 4, [a, b] = ([[0, -1], [1, 0], [0, 1], [-1, 0]] as const)[k];
      sink.face("black", [ends[0][k], ends[0][j], ends[1][j], ends[1][k]], [f.right[0] * a, b, f.right[2] * a]);
    }
  }
  // Brackets back to the wall.
  for (const [w, v] of [[0.7, 2.13], [1.35, 2.13], [2.7, 1.573]]) {
    block(sink, "black", f, s > 0 ? [0, u] : [u, 0], [v - 0.1, v - 0.075], [w - 0.0125, w + 0.0125], { back: true });
    block(sink, "black", f, [u - 0.0125, u + 0.0125], [v - 0.1, v], [w - 0.0125, w + 0.0125], { back: true, top: false });
  }
}, false);

/** What hangs on the west wall beside the porch, and the plates in the ends of the planters. */
const wallPieces: Part = own([-26.97, 0], "w", (sink, f) => {
  // Three grey fixtures on each side. Their use does not show, so they are plain plates with a round head.
  for (const z of [-19.7, -18.84, -17.98, 14.13, 14.98, 15.8]) {
    block(sink, "steel", f, [z - 0.15, z + 0.15], [3.83, 4.13], [0, 0.04]);
    turnedShaft(sink, "steel", f.at(z, 3.84, 0.2), [[0, 0.001], [0, 0.09], [0.04, 0.12], [0.2, 0.12], [0.25, 0.05]], 12, true);
    block(sink, "steel", f, [z - 0.03, z + 0.03], [3.92, 3.98], [0.04, 0.12], { front: false });
  }
  // The red sign north of the porch. Its words cannot be read in the photographs, so it has none.
  sink.tone = [1.3, 0.45, 0.8];
  block(sink, "clay", f, [-17.42, -16.62], [5.23, 5.52], [0, 0.04]);
  sink.tone = plain;
  // On the planter fronts, x -35.2: a framed plate on the north and a dark vent on the south.
  const g = f.shift(0, 0, 8.23);
  block(sink, "copper", g, [-14.5, -13.84], [1.58, 1.98], [0, 0.02]);
  sink.tone = [0.45, 0.42, 0.4];
  block(sink, "copper", g, [-14.47, -13.87], [1.61, 1.95], [0.02, 0.025]);
  sink.tone = plain;
  block(sink, "dark", g, [10.3, 10.6], [1.13, 1.47], [0, 0.008]);
}, false);

const masses: Mass[] = [...old, ...wings(-1), ...wings(1), ...east];

/** West, east, north and south of the windows that look at the quad. They mirror it, see src/reflections.ts. */
export const quadGlass = [-33, -22, -47, 43.5] as const;

/**
 * Solid sections behind the west front, below every roof. What they hide from the quad is not drawn. They go down into
 * the ground, because the campus falls away to the east: what stands there has its foot below the lawn of the quad.
 */
export const norlinScreens = [
  new Box3(new Vector3(-22.5, -3, -22), new Vector3(-22.3, 19, 22)),
  new Box3(new Vector3(-22.5, -3, -46), new Vector3(-22.3, 13.6, 42)),
];

export const norlin = hallSite(
  {
    name: "Norlin Library",
    floor,
    walls: "sandstone",
    masses,
    parts: [
      portico,
      backdrop,
      carved({ text: "WHO KNOWS ONLY HIS OWN GENERATION REMAINS ALWAYS A CHILD", at: [west - 0.06, -2.05], y: 12.06, high: 0.3, wide: 15.9, stroke: 0.075, faces: "w" }),
      ...["ENTER HERE THE", "TIMELESS FELLOWSHIP", "OF THE HUMAN SPIRIT"].map((text, i) => carved({ text, at: [west + 3.95 - 0.24, mid], y: 5.84 - i * 0.155, high: 0.1, stroke: 0.08, wide: [1.38, 1.78, 1.78][i], faces: "w" })),
      lantern({ at: [-10.75, -5.35, 5.35, 10.75].map((d): Pt => [west + 3.95, mid + d]), faces: "w", y: 3.85, high: 0.95, radius: 0.27 }),
      pot({ at: [[-28.4, mid - 3.2], [-28.4, mid + 2.6]], y: 1.62, radius: 0.55, high: 0.95 }),
      // Broad steps the whole width of the porch. Scan: 0.65 to 1.6 in 3.5 m.
      steps({ at: [west + 0.2, -1.95], faces: "w", wide: 22.2, top: 1.62, landing: 4.95, bottom: 0.66, tread: 0.62, finish: "panels", cheeks: null, rails: null }),
      wallRail(-13.1, 1),
      wallRail(9.3, -1),
      wallPieces,
      ...bed(-35.2, -32.2, -21.3, -13.1, 2.32),
      ...bed(-35.2, -32.2, 9.3, 16.0, 2.32),
      ...bed(-35.2, -33.3, -46.6, -21.4, 2.32),
      ...bed(-35.2, -33.4, 16.1, 31.1, 2.32),
      ...bed(-35.2, -33.4, 32.4, 42.6, 2.32),
      wall({ from: [-33.4, 42.75], to: [-31.6, 42.75], thick: 0.4, top: 2.35, finish: "sandstone", cap: "buffRock" }),
      wall({ from: [-33.3, -46.4], to: [-31.65, -46.4], thick: 0.4, top: 2.32, finish: "sandstone", cap: "buffRock" }),
      railing({ path: [[40.5, 0.75, 20.1], [40.5, 0.75, 21.6]], high: 1.0, stops: false }),
      railing({ path: [[40.5, 4.9, 20.1], [40.5, 4.9, 21.6]], high: 1.0, stops: false }),
      plant({ at: [9.2, -25], y: 10.6, size: [9, 1.3, 9], kind: "screen" }),
      plant({ at: [16.8, -25], y: 10.6, size: [6, 4.0, 13], kind: "unit" }),
      vents({ at: [[8, 18], [14, 14], [19, 6], [20, -8]], y: 10.6, high: 0.9, radius: 0.2 }),
    ],
  },
  {
    ownWalls: true,
    footprints: ["Norlin Library"],
    // The porch is open: its front wall is cut back to the doors, and the piers stop the walker by themselves.
    rings: [
      ...standing(masses.filter(({ name }) => name !== "main")),
      [
        [west, -22.13], [-23.7, -22.13], [-23.7, -26.5], [-5, -26.5], [-5, 22.9], [-23.7, 22.9], [-23.7, 18.6], [west, 18.6],
        [west, porchS], [west + 3.97, porchS], [west + 3.97, porchN], [west, porchN],
      ].map(([x, z]) => ({ x, z })),
    ],
    walk: (base) => (x, z) => (x > west - 0.1 && x < west + 3.97 && z > porchN && z < porchS ? 1.62 : base(x, z)),
    // Moved from the older builder: the terrace, the open lawn and the trees of the west front.
    clear: [[-36.6, -26.8, -46, 46]],
    clearPlanted: [
      [-125, -31, -31, 28],
      [-199, -125, -13, 13],
    ],
    trees: [
      { x: -40, z: -16.8, height: 15, crown: 5.5, detailed: true },
      { x: -39.8, z: 14.6, height: 12, crown: 4.6, detailed: true },
      { x: -37.3, z: 21, height: 14, crown: 3.1, form: "conifer", detailed: true },
      { x: -76, z: -21, height: 19, crown: 8 },
      { x: -84, z: 17, height: 18, crown: 8.3 },
      { x: -91, z: -15, height: 17, crown: 7.4 },
      { x: -100, z: 13, height: 18, crown: 7 },
      { x: -52, z: 23, height: 15, crown: 5.1, form: "conifer" },
      { x: -113, z: -12, height: 17, crown: 6.9 },
    ],
    // The measured ground is a smooth slope here. Stay under the terrace and the steps, which are built above.
    grade: (base) => (x, z) => {
      const y = base(x, z);
      // The ends of the porch reach past the steps.
      if (x >= -27 && x <= -23 && z >= -16 && z <= 13) return Math.min(y, 1.5);
      if (z < -13.1 || z > 9.2 || x < -35 || x > -23) return y;
      // Keep the foot of the steps at the measured walk even when the terrain
      // mesh puts a vertex here. Recess the ground only beneath the treads.
      if (x <= -34.9) return Math.min(y, 0.66);
      return Math.min(y, x < -31.8 ? 0.55 : 1.5);
    },
  },
);
