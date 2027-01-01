import { Box3, Vector3 } from "three";
import {
  beside, block, box, facing, Frame, flat, glassDoors, hallSite, loggia, louvred, open, paired, plant, punched, railing, ribbon, row, serviceDoor, storefront, triple,
  type FaceSpec, type Mass, type Opening, type Part, type Pt, type Row, type ScanPlane, type Surround, type Vec,
} from "../kit/index.ts";
import { capped, deck, fanSteps, joints, letters, oval, parapet, pierced, sconce, slab, stack, stackHoles, under, type Stack } from "./parts/south.ts";
import type { Room } from "../kit/openings.ts";

// University Memorial Center, 1953, with the west ranges of 2002. Outline: survey, building "University Memorial Center".
// Roofs, walls and chimneys: laser scan, 2020. Windows: photographs whose cameras were solved to 0.2 to 0.4 m, from the west
// (2011), the north door (2012), the south terrace (skydb-164 and -894) and Colorado Avenue. The east side is read from one
// photograph at 90 m (UMC-umc-east). GUESS marks what no photograph shows.

const floor = 0; // Every height below is a scene height. The ground runs from 2.2 in the north to 7.4 on the south terrace.

const stone: Surround = { finish: "limestone", wide: 0.13, out: 0.04, foot: true };
/** A window in a flat limestone frame. */
const pane = (w: number, h: number, lights: readonly [number, number] = [2, 2], surround: Partial<Surround> = {}): Opening => {
  const wide = surround.wide ?? 0.13;
  return punched({ w, h, deep: 0.18, surround: { finish: "limestone", wide, out: 0.04 }, sill: { high: wide, horn: wide, out: 0.045 }, fill: { kind: "sash", frame: 0.05, lights } });
};
/** The back of a deep porch: a row of glass doors under a tall grid of lights. `at` is its middle, from the left end of the room. */
const doorScreen = (at: number, o: { w: number; h: number; doors: number; door: number; cols: number; rows: number; finish: "steel" | "metal" }): NonNullable<Room["back"]> => [
  { at, put: storefront({ w: o.w, h: o.door, cols: o.doors, stone: 0.09, stoneFinish: o.finish, fill: { kind: "doors", style: "glazed", leaves: 1, finish: o.finish } }) },
  { at, sill: o.door, put: storefront({ w: o.w, h: o.h - o.door, cols: o.cols, rows: o.rows, stone: 0.07, stoneFinish: o.finish, fill: { kind: "sash", frame: 0.05, finish: o.finish, lights: [1, 1] } }) },
];
const string = { y: 14.25, high: 0.38, out: 0.05, finish: "limestone" as const };
const ledge = { y: 6.85, high: 0.22, out: 0.1, finish: "limestone" as const };

// The west ranges mirror about z 221.5. `m` turns a place in the south range into the same place in the north one.
type Half = "south" | "north";
const m = (half: Half, z: number) => (half === "south" ? z : 443 - z);
const bx = (half: Half, w: number, e: number, z0: number, z1: number): Pt[] => box(w, e, Math.min(m(half, z0), m(half, z1)), Math.max(m(half, z0), m(half, z1)));
const out = (half: Half) => (half === "south" ? 2 : 0);

const westSlope: ScanPlane = [-100.23, 18.86, 250, 23.4, 270];
/** A limestone panel two storeys high with a square window over a narrow one. Photograph of 2011. */
const panelRows = (at: Row["at"]): Row[] => [
  row(12.1, at, paired({ w: 2.35, h: 1.62, deep: 0.2, stone: 0.12, surround: { ...stone, wide: 0.145, head: 0.38 }, fill: { kind: "sash", frame: 0.05, lights: [1, 1] } })),
  row(8.1, at, punched({ w: 1.45, h: 2, deep: 0.2, surround: { finish: "limestone", wide: 0.595, head: 1.855, out: 0.04 }, sill: { high: 1.05, horn: 0.595, out: 0.04 }, fill: { kind: "sash", frame: 0.05, lights: [2, 2] } })),
];
const clerestory = (count: number) =>
  ribbon({ w: count * 1.535, h: 1.65, cols: count, stone: 0.4, stoneFinish: "limestone", deep: 0.2, surround: { ...stone, wide: 0.17, head: 0.3 }, sill: null, fill: { kind: "sash", frame: 0.05, lights: [1, 1] } });

/** Seven bays of glass behind six columns, over a ledge. */
const colonnade = (at: Row["at"], w: number) =>
  row(7.07, at, loggia({
    w: (w - 6 * 0.6) / 7, h: 3.45, bays: 7, pier: 0.6, columns: { radius: 0.29, base: 0.2, capital: 0.28 }, deep: 3.4,
    surround: { finish: "limestone", wide: 0.35, head: 0.62, out: 0.05 },
    room: { walls: "limestone", ceiling: "limestone", floor: "concrete", back: [{ at: w / 2, put: storefront({ w: w - 0.5, h: 3.2, cols: 7, stone: 0.14, fill: { kind: "sash", frame: 0.06, lights: [1, 3] } }) }] },
  }));

// Chimneys. Places and tops from the scan, openings counted in photographs.
const stacks: Stack[] = [
  { at: [-93.55, 256.62], size: [4.5, 1.8], foot: 14, top: 24.1, openings: [3, 1] },
  { at: [-93.55, 443 - 256.62], size: [4.5, 1.8], foot: 14, top: 24.1, openings: [3, 1] },
  { at: [-93.6, 209.85], size: [4.2, 2.1], foot: 20, top: 27.4, openings: [3, 1] },
  { at: [-93.6, 229.25], size: [4.2, 2.1], foot: 20, top: 27.4, openings: [3, 1] },
  { at: [-84.75, 229.15], size: [2.3, 3.9], foot: 22, top: 29.6, openings: [1, 4] },
  { at: [-73.05, 225.25], size: [4.1, 4.7], foot: 22, top: 30.3, openings: [1, 3] },
  { at: [-34.6, 225], size: [4.4, 4.5], foot: 15, top: 21.5, openings: [3, 3] },
];

const range = (half: Half): Mass[] => {
  const s = half === "south", o = out(half), z = (v: number) => m(half, v);
  const planes = (list: readonly ScanPlane[]) => list.map(([x, y, zz, slope, fall]): ScanPlane => [x, y, z(zz), slope, fall % 180 ? fall : s ? 180 : 0]);
  return [
    {
      // The west wall stands in front of three roofs, so it is a thin mass of its own.
      name: half + " west wall", outline: bx(half, -103.07, -102.5, 230.3, 257.4), roof: open(17.3), bands: [ledge],
      faces: [{
        on: 3,
        rows: s
          ? [...panelRows(beside(...[0, 1, 2, 3, 4].map((i) => [-103, 235.4 + 4.7 * i] as const))), row(15.12, beside([-103, 241.2]), clerestory(12)), row(14.97, beside([-103, 254.4]), paired({ w: 2.4, h: 1.68, stone: 0.1, surround: stone, fill: { kind: "sash", frame: 0.05, lights: [1, 1] } }))]
          : [
              ...panelRows(beside(...[0, 1, 2].map((i) => [-103, 202.9 - 4.7 * i] as const))), row(15.12, beside([-103, 200.5]), clerestory(10)),
              row(14.97, beside([-103, 188.6]), paired({ w: 2.4, h: 1.68, stone: 0.1, surround: stone, fill: { kind: "sash", frame: 0.05, lights: [1, 1] } })),
              // Survey: an entrance. Its look is a GUESS, a tree covers it.
              row(3.08, beside([-103.01, 188.6]), glassDoors({ w: 1.9, h: 3.2, surround: { wide: 0.37, head: 0.5, out: 0.05 } })),
              row(3.7, beside([-103, 206.3]), serviceDoor({ w: 0.8, h: 1.4 })),
            ],
      }],
    },
    stack(stacks[s ? 0 : 1]),
    under(half + " end gable", bx(half, -103.07, -91.4, 250.4, 257.4), [westSlope, [-93, 20.72, 250, 11.6, 90]], {
      edges: { over: 0.4, overRake: 0.08 },
      faces: [{ on: o, rows: s ? [row(18.05, beside([-96.15, 257.4]), pane(0.42, 0.78, [1, 1]))] : [] }],
    }),
    under(half + " tile strip", bx(half, -103.07, -100.9, 230.3, 250.4), [westSlope], { edges: { over: 0.4, overRake: 0 } }),
    // Tile runs along the end wall beside the stack.
    s
      ? capped("south tile step", box(-91.6, -84.95, 255.6, 257.4), [-88, 257.4], 180, 17.9, [], { foot: 14 })
      : capped("north tile step", box(-93.5, -85.9, 183.5, 186), [-90, 183.5], 0, 17.0, [], { foot: 12, edges: { over: 0.35, gutter: "metal" } }),
    // Colonnade wing in front of the gable.
    under(half + " colonnade", s ? box(-103.07, -84.95, 257.3, 265.68) : [[-103.07, 177.4], [-86.06, 177.4], [-86.06, 185.7], [-103.07, 185.7]], planes([[-93.74, 13.21, 261.57, 23.5, 180]]), {
      bands: [ledge],
      faces: [
        { on: o, bands: [ledge], rows: [
          colonnade(beside([s ? -94 : -94.75, 0]), s ? 15.1 : 13.9),
          ...(s ? [] : [row(3.25, beside([-89.7, 0], [-94.6, 0], [-99.4, 0]), pane(1.4, 2.45, [2, 2], { wide: 0.16 }))]),
        ] },
        // Two small windows under the slope of the roof, seen from the terrace.
        ...(s ? [{ on: 1, rows: [{ far: false, ...row(11.6, beside([-85, 258.4], [-85, 260.1]), pane(0.5, 0.9, [1, 2])) }] }] : []),
      ],
    }),
  ];
};

// The bay in the middle of the west side: seven flat faces that bulge 1.7 m. Scan: the roof edge. Photograph: the lights.
const bow: Pt[] = [[-109.2, 213.45], [-109.85, 215.2], [-110.35, 217.35], [-110.58, 219.05], [-110.58, 220.95], [-110.35, 222.65], [-109.85, 224.8], [-109.2, 226.55]];
const bowOutline: Pt[] = [[-102.9, 208.79], [-109.2, 208.79], ...bow.map(([x, z]): Pt => [x, z - 0.3]), [-109.2, 230.04], [-102.9, 230.04], [-102.9, 224.8], [-106.3, 224.8], [-106.3, 214.5], [-102.9, 214.5]];
const bayLight = (w: number) => storefront({
  w, h: 6.75, cols: 2, rows: [2.55, 0.55, 0.95, 0.95, 0.42, 0.95], stone: 0.1, deep: 0.16, stoneFinish: "black", surround: null, fill: { kind: "sash", frame: 0.05, finish: "black", lights: [1, 1] },
});
const between = (i: number): Pt => [(bow[i][0] + bow[i + 1][0]) / 2, (bow[i][1] + bow[i + 1][1]) / 2 - 0.3];

const centre: Mass[] = [
  under("centre block", bowOutline, [[-107.47, 15.72, 219.41, 23.9, 270]], {
    bands: [ledge], edges: { over: 0.35 },
    faces: [
      { on: [0, 10], bands: [ledge], rows: [row(12.25, beside([-107.55, 0], [-105.94, 0], [-104.3, 0]), pane(1.0, 1.4, [1, 1]))] },
      { on: [2, 3, 4, 5, 6, 7, 8], walls: "limestone", bands: [] },
      ...[3, 5, 7].map((side): FaceSpec => ({ on: side, walls: "limestone", bands: [], rows: [row(7.52, (l) => [l / 2], bayLight(side === 5 ? 1.82 : 2.0))] })),
    ],
  }),
  { name: "gutter behind the bay", outline: box(-106.3, -105, 214.5, 224.8), foot: 13, roof: flat({ y: 14.5 }), far: false },
  { name: "podium pier north", outline: box(-111.88, -110.6, 210.78, 212.3), walls: "limestone", roof: flat({ y: 8.6, parapet: 0, coping: "limestone" }) },
  { name: "podium pier south", outline: box(-111.88, -110.6, 226.9, 228.14), walls: "limestone", roof: flat({ y: 8.6, parapet: 0, coping: "limestone" }) },
  {
    name: "podium", outline: box(-111.88, -109.1, 210.78, 228.14), walls: "limestone", roof: flat({ y: 7.5, coping: "limestone", copingOut: 0.08 }), bands: [{ y: 6.5, high: 0.04, out: 0.015, finish: "concrete" }],
    faces: [{ on: 3, bands: [{ y: 6.5, high: 0.04, out: 0.015, finish: "concrete" }], rows: [row(4.9, beside(...[213, 216.5, 220.2, 223.7, 226.1].map((z) => [-111.9, z] as const)), punched({ w: 1.2, h: 1.45, surround: null, sill: null, fill: { kind: "sash", lights: [1, 1] } }))] }],
  },
  stack(stacks[2]),
  stack(stacks[3]),
  under("upper block", [[-103.07, 208.79], [-103.07, 213.4], [-105.05, 213.4], [-105.05, 225.8], [-103.07, 225.8], [-103.07, 230.3], [-90.8, 230.3], [-90.8, 208.79]], [[-100.23, 21.82, 219.38, 23.5, 270], [-93.59, 23.58, 219.37, 11.5, 90]], {
    edges: { over: 0.35, overRake: 0.08 },
    faces: [{
      on: 2,
      rows: [
        row(17.6, beside([-105, 219.6]), louvred({ w: 7, h: 1.72, cols: 5, stone: 0.14, deep: 0.16, surround: { ...stone, wide: 0.12 }, fill: { kind: "louvre", finish: "black" } })),
        row(15.0, beside([-105, 219.6]), triple({ w: 7, h: 1.75, stone: 0.48, surround: { ...stone, wide: 0.48, head: 0.5 }, fill: { kind: "sash", frame: 0.08, finish: "black", lights: [2, 1] } })),
      ],
    }],
  }),
  { name: "west roof", outline: box(-102.6, -84.95, 186.2, 256.8), foot: 12, roof: flat({ y: 17.8 }) },
];

// The side toward the terrace. Campus drawing of the terrace, checked against the photograph from the rose garden: five
// columns of windows, then a stair with a door at its foot and its windows half a storey lower.
const wingZ = [239.85, 242.7, 245.55, 248.4, 251.25], stairZ = 254.6;
const wing = (z: number) => [-85, z] as const;
const eastWindows: Row[] = [
  row(14.77, beside(...wingZ.map(wing)), pane(0.8, 1.5, [1, 3])),
  row(11.72, beside(...wingZ.map(wing)), pane(0.8, 1.5, [1, 3])),
  // On the terrace each window stands on a limestone panel.
  { far: false, ...row(8.55, beside(...wingZ.map(wing)), punched({ w: 0.86, h: 1.7, deep: 0.2, surround: { finish: "limestone", wide: 0.15, head: 0.3, out: 0.04 }, sill: { high: 0.8, horn: 0.15, out: 0.045 }, fill: { kind: "sash", frame: 0.05, lights: [2, 3] } })) },
  row(13.05, beside(wing(stairZ)), pane(0.95, 1.5, [2, 3])),
  row(10.75, beside(wing(stairZ)), pane(0.95, 1.4, [2, 3])),
  { far: false, ...row(7.14, beside(wing(stairZ)), glassDoors({ w: 1.15, h: 2.7, deep: 0.28, doors: { leaves: 1, leaf: 2.2 }, surround: { wide: 0.24, head: 0.36, out: 0.05 } })) },
];

const eastSide = capped("range, east side", box(-85.95, -84.95, 238, 257.4), [-84.95, 248], 90, 17.9, [{ on: 1, rows: eastWindows }]);

// The south tower. Scan: x -85.07 to -70.8, ridge 26.45. Photograph from Colorado Avenue: everything on its front.
const mid = -77.93;
const tower: Mass[] = [
  stack(stacks[4]),
  stack(stacks[5]),
  under("south tower", [[-85.07, 222.6], [-85.07, 238.88], [-70.8, 238.82], [-70.8, 222.6]], [[-78.17, 23.76, 233.28, 23.5, 180], [-80.81, 25.57, 224.71, 23.1, 0]], {
    bands: [string], edges: { over: 0.42, overRake: 0.08, pipes: [] },
    faces: [{
      on: "s", bands: [string],
      rows: [
        row(16.95, beside([mid, 0]), loggia({
          w: 1.5, h: 3.05, head: "round", bays: 3, pier: 0.44, columns: { radius: 0.15, base: 0.14, capital: 0.2 }, deep: 1.9, surround: { finish: "limestone", wide: 0.36, head: 0.36, out: 0.05 },
          room: { walls: "limestone", floor: "concrete", back: [{ at: 2.69, put: storefront({ w: 5.2, h: 2.9, cols: 3, stone: 0.3, fill: { kind: "sash", frame: 0.05, lights: [3, 3] } }) }] },
        })),
        row(14.7, beside([mid - 1.96, 0], [mid, 0], [mid + 1.96, 0]), pane(0.98, 1.5, [2, 2])),
        row(14.78, beside([mid - 5.3, 0], [mid + 5.3, 0]), pane(1.0, 1.52, [2, 3])),
        row(11.75, beside([mid - 5.3, 0], [mid + 5.3, 0]), pane(1.0, 1.5, [2, 3])),
        row(8.05, beside([mid - 5.3, 0], [mid + 5.3, 0]), pane(1.0, 1.5, [2, 3])),
        // The door stands deep in a plain limestone frame that runs up to the string course.
        row(7.42, beside([mid, 0]), {
          w: 4.75, h: 5.8, surround: { finish: "limestone", wide: 0.42, head: 1.03, out: 0.05 },
          fill: { kind: "room", deep: 3.2, walls: "limestone", ceiling: "limestone", floor: "concrete", back: doorScreen(2.375, { w: 4.5, h: 5.3, doors: 3, door: 2.3, cols: 4, rows: 4, finish: "steel" }) },
        }),
      ],
    }],
  }),
];

// The two adjoining shells overlap the first-floor dining corridor. It has the width in interiors/umc/plan.ts.
const diningPassage = row(2.64, beside([0, 191.1]), {
  w: 4.04, h: 3.4, deep: 0, surround: null, sill: null, fill: { kind: "void" },
});
const spine: Mass[] = [
  { name: "roof light on the spine", outline: box(-82.3, -78.4, 191.5, 215), foot: 22, walls: "black", roof: flat({ y: 24.05, coping: "metal", copingHigh: 0.06 }) },
  under("spine", box(-86.08, -75.2, 177.5, 223), [[-83, 22.7, 200, 23.8, 270], [-78.3, 22.7, 200, 23.8, 90]], {
    edges: { over: 0.35, overRake: 0.08 },
    faces: [
      { on: 0, rows: [row(19.05, beside([-80.5, 0]), pane(1.75, 1.7, [2, 2], { wide: 0.16 }))] },
      { on: 1, rows: [diningPassage, row(18.75, beside(...[0, 1, 2, 3, 4, 5, 6].map((i) => [0, 183.2 + 4.95 * i] as const)), pane(1.15, 1.35, [2, 2])), row(13.2, beside(...[0, 1, 2].map((i) => [0, 183.2 + 4.95 * i] as const)), pane(1.5, 2.6, [2, 3], { wide: 0.18 }))] },
    ],
  }),
  under("north porch", box(-86.08, -74.6, 170.87, 178), [[-80.85, 15.98, 173.53, 23.7, 0]], {
    edges: { over: 0.4, overRake: 0.1 },
    faces: [
      {
        on: 0,
        rows: [
          row(11.95, beside([-80.35, 0]), pane(1.95, 2.0, [2, 2], { wide: 0.32 })),
          row(2.15, beside([-80.45, 0]), {
            w: 4.65, h: 7.75, surround: { finish: "limestone", wide: 0.55, head: 1.3, out: 0.07 },
            fill: { kind: "room", deep: 5, slopes: true, floor: "concrete", ceiling: "limestone", back: [
              // The middle pair swings open. Keep the fixed outer leaves and transom.
              ...[1.0025, 4.0775].map(at => ({ at, put: glassDoors({ w: 1.025, h: 2.4, doors: { leaves: 1 } }) })),
              { at: 2.54, put: { w: 2.05, h: 2.4, fill: { kind: "void" } } },
              { at: 2.54, sill: 2.4, put: storefront({ w: 4.1, h: 5, cols: 5, rows: 5, stone: 0.07, stoneFinish: "metal", fill: { kind: "sash", frame: 0.05, finish: "metal", lights: [1, 1] } }) },
            ] },
          }),
        ],
      },
      { on: 1, rows: [row(11.95, beside([0, 174.2]), pane(1.3, 2.05, [2, 2], { wide: 0.2 }))] },
    ],
  }),
];

// The arcade on the south terrace. Photograph skydb-894: ten arches 4.55 m apart, the first two closed with limestone.
const arches = Array.from({ length: 10 }, (_, i) => -66.7 + 4.55 * i);
const arch: Surround = { finish: "limestone", wide: 0.46, out: 0.05 };
/** The limestone starts at the spring of the arch. Below it the piers are sandstone. */
const spring = 7.42 + 1.55;
/** The front of the arcade runs a little askew. */
const arcadeFront = (x: number): Pt => [x, 238.82 - (0.21 * (x + 71.5)) / 48.78];
const archStones = (at: Row["at"], bays: number) => row(spring, at, { w: 3.1, h: 1.55, head: "round", bays, pier: 1.45, columns: null, relief: true, surround: arch });
/** Behind the first two open arches are doors, behind the others windows. */
const behindArch = (i: number): Opening =>
  i < 2
    ? glassDoors({ w: i ? 1.9 : 2.8, h: 2.7, deep: 0.25, surround: null, doors: { leaves: i ? 2 : 3, leaf: 2.15 } })
    : storefront({ w: 2.9, h: 2.7, cols: 3, fill: { kind: "sash", frame: 0.06, lights: [1, 1], upper: [1, 1], transom: 0.2 } });
const arcade: Mass[] = [
  stack(stacks[6]),
  under("loft", box(-36.4, -26.3, 222.6, 230.8), [[-31.25, 18.64, 228.98, 22.7, 180], [-29.4, 18.7, 224.57, 23.2, 0]], {
    foot: 12, edges: { over: 0.3, overRake: 0.08 },
    faces: [{ on: 2, rows: [row(16.5, beside([-33, 0], [-30.2, 0], [-27.4, 0]), pane(0.75, 0.85, [1, 1]))] }, { on: 1, rows: [row(16.5, beside([0, 226.6]), pane(0.75, 0.85, [1, 1]))] }],
  }),
  under("south arcade", [[-71.5, 226.31], [-71.5, 238.82], [-22.72, 238.61], [-22.72, 226.31]], [[-48.3, 14.32, 233.19, 23.6, 180], [-48.3, 16.6, 228, 60, 0]], {
    edges: { over: 0.42, overRake: 0.08 },
    faces: [
      {
        on: "s",
        rows: [
          row(7.42, beside(...arches.slice(0, 2).map((x) => [x, 238.8] as const)), { w: 3.1, h: 3.1, head: "round", surround: null, deep: 0.12, fill: { kind: "blind", finish: "limestone" } }),
          archStones(beside(...arches.slice(0, 2).map((x) => [x, 238.8] as const)), 1),
          archStones(beside([(arches[2] + arches[9]) / 2, 238.7]), 8),
          row(7.42, beside([(arches[2] + arches[9]) / 2, 238.7]), {
            w: 3.1, h: 3.1, head: "round", bays: 8, pier: 1.45, columns: null, surround: null,
            fill: { kind: "room", deep: 3.2, walls: "limestone", ceiling: "limestone", floor: "concrete", back: arches.slice(2).map((x, i) => ({ at: x - arches[2] + 1.55, put: behindArch(i) })) },
          }),
        ],
      },
      { on: "e", rows: [row(8.6, beside([0, 235.2]), { w: 2.4, h: 2.4, head: "round", surround: { ...arch, wide: 0.3 }, deep: 0.2, fill: { kind: "sash", lights: [3, 2] } }), row(12.3, beside([0, 229.6], [0, 232.4]), pane(0.9, 1.3, [1, 2]))] },
    ],
  }),
];

/** Stones around round arches, laid on the wall and left out from afar. */
const voussoirs = (spring: number, at: Pt, o: { w: number; bays: number; pier: number }, wide: number, stones: number): Row =>
  ({ ...row(spring, beside(at), { ...o, h: o.w / 2, head: "round", columns: null, relief: true, surround: { finish: "sandstone", wide, out: 0.03, stones } }), far: false });
const eastArch = (w: number, h: number): Opening => ({ w, h, head: "round", surround: null, deep: 0.5, sill: null, fill: { kind: "sash", finish: "metal", lights: [2, 1], upper: [2, 1], transom: 0.45 } });
const low: Mass[] = [
  // The gallery along the north side, open in round arches. Photograph UMC-umc-back looks along it from the inside.
  capped("north gallery, east end", box(-25.4, -24.1, 170.62, 177.6), [-24.1, 174], 90, 8.0, [
    { on: 1, rows: [row(2.0, beside([-24.1, 174.1]), { w: 4.6, h: 3.6, head: "segment", rise: 1.6, surround: { finish: "sandstone", wide: 0.4, out: 0.03 }, fill: { kind: "room", deep: 3.2, ceiling: "concrete", floor: "concrete" } })] },
  ]),
  capped("north gallery", box(-74.7, -25.4, 170.62, 171.9), [-50, 170.62], 0, 8.0, [
    {
      on: 0,
      rows: [row(2.15, beside([-50.7, 170.6]), {
        w: 3.9, h: 4.4, head: "round", bays: 9, pier: 0.9, columns: null, surround: null,
        fill: { kind: "room", deep: 6.2, ceiling: "concrete", floor: "concrete", high: 4.9, back: Array.from({ length: 9 }, (_, i) => ({ at: 1.95 + 4.8 * i, sill: 0.8, put: punched({ w: 1.9, h: 2.3, surround: { ...stone, wide: 0.2 }, sill: null, fill: { kind: "sash", lights: [2, 2] } }) })) },
      }), voussoirs(2.15 + 2.45, [-50.7, 170.6], { w: 3.9, bays: 9, pier: 0.9 }, 0.4, 13)],
    },
  ], { edges: { over: 0.3, gutter: "metal" } }),
  capped("north-east strip", box(-25, -19.63, 177.55, 178.7), [-22, 177.55], 0, 8.0),
  capped("inner east strip", box(-20.7, -19.63, 178.7, 191), [-19.63, 185], 90, 8.0),
  capped("north-east front", box(-19.7, -8.52, 190.3, 191.4), [-14, 190.3], 0, 8.0, [
    { on: 0, rows: [row(2.92, beside([-13.4, 190.3]), glassDoors({ w: 3.4, h: 2.9, doors: { leaves: 4 }, surround: { finish: "limestone", wide: 0.3, out: 0.05 } }))] },
  ]),
  capped("east strip, north", box(-9.6, -8.52, 191.4, 207), [-8.52, 200], 90, 8.0),
  under("east arcade", box(-8.6, -6.65, 206.1, 231.12), [[-7.47, 7.44, 218.74, 20, 90]], {
    edges: { over: 0.3, overRake: 0.05 },
    faces: [{ on: 1, rows: [row(2.1, beside(...[0, 1, 2, 3, 4, 5, 6].map((i) => [0, 207.9 + 3.57 * i] as const)), eastArch(2.5, 3.9)), voussoirs(2.1 + 2.65, [0, 218.6], { w: 2.5, bays: 7, pier: 1.07 }, 0.35, 11)] }],
  }),
  capped("east strip, south", box(-9.6, -8.58, 230.5, 243.6), [-8.58, 238], 90, 8.0),
  capped("south-east strip", box(-23.16, -8.58, 243.6, 244.66), [-16, 244.66], 180, 8.0),
  { name: "low roofs", faces: [{ on: 11, rows: [diningPassage] }], outline: [[-75, 171.9], [-24.6, 171.9], [-24.6, 178.4], [-20.4, 178.4], [-20.4, 191.1], [-8.9, 191.1], [-8.9, 244], [-23.16, 244], [-23.16, 235.2], [-71.5, 235.2], [-71.5, 236], [-75, 236]], roof: flat({ y: 8.08 }) },
];

// GUESS: a low house with a hipped tile roof beside the north range. Only the scan shows it: eave 7.3, ridge 8.4.
const annex: Mass[] = [
  under("west annex", box(-114.2, -105.8, 189.5, 205.2), [[-106.3, 7.36, 197, 15, 90], [-113.7, 7.36, 197, 15, 270], [-110, 7.36, 190, 14, 0], [-110, 7.36, 204.7, 14, 180]], { edges: { over: 0.15, gutter: null } }),
  { name: "annex link", outline: box(-106, -103, 200.9, 205.9), roof: flat({ y: 7.2, parapet: 0.1 }) },
];

const core: Mass[] = [
  under("core, east slope", box(-33, -23.2, 203.5, 222), [[-27.82, 13.27, 212.23, 23.4, 90]], {
    foot: 7.5, edges: { over: 0.35, overRake: 0.08 }, faces: [{ on: 1, rows: [row(9.7, (l) => [l / 2], ribbon({ w: 15, h: 1.1, cols: 10 }))] }],
  }),
  under("core, north slope", [[-62.2, 195.8], [-46.6, 195.8], [-46.6, 198.9], [-42, 198.9], [-42, 202], [-66, 202], [-66, 198.9], [-62.2, 198.9]], [[-54.31, 14.2, 198.72, 23.5, 0]], {
    foot: 7.5, edges: { over: 0.35, overRake: 0.08 }, faces: [{ on: 0, rows: [row(10.6, (l) => [l / 2], ribbon({ w: 13, h: 1.4, cols: 9 }))] }], // GUESS: the windows
  }),
  under("north-east roof", box(-33.2, -23.5, 196, 203), [[-28.47, 10.74, 198.72, 11.1, 0]], { foot: 7.5, edges: { over: 0.2, overRake: 0.05, gutter: null } }),
  { name: "stair head", outline: box(-23.4, -21.5, 203.5, 208.3), foot: 7.5, roof: flat({ y: 11.0 }) },
  { name: "core", outline: box(-75, -32.6, 201.5, 228), foot: 7.5, roof: flat({ y: 15.5, parapet: 0.12 }) },
];

const spread = (centreX: number, w: number) => Array.from({ length: 7 }, (_, i) => centreX - w / 2 + ((w - 3.6) / 7 + 0.6) * i + (w - 3.6) / 14);
const screens = (centreX: number, w: number, z: number, faces: "n" | "s"): Part =>
  pierced({ at: spread(centreX, w).map((x): Pt => [x, z]), faces, wide: (w - 3.6) / 7 - 0.02, y: [7.09, 8.15] });

// The south terrace. The measured ground leaves it out, so it is a deck here. Scan: paving 7.4 at the arcade to 7.0 at the
// south wall, a walk down to 6.6 at the head of the steps, wall tops 7.6 to 8. Photograph skydb-894: seven steps that fan out.
const pavers = [1.0, 0.8, 0.72] as const;
/** A square pipe rail on posts, one bar high as in the photographs. Points are on the floor. Like the rails of `steps` it does not stop anyone. */
const pipeRail = (path: readonly Vec[], high = 0.9, posts = true): Part => ({ sink }) => {
  if (sink.far) return;
  const t = 0.022;
  path.forEach(([x1, y1, z1], i) => {
    if (posts) block(sink, "black", facing(x1, y1, z1, 0), [-t, t], [-0.03, high], [-t, t], { back: true, top: false, bottom: false });
    if (!i) return;
    const [x0, y0, z0] = path[i - 1], f = new Frame([x0, 0, z0], -(z1 - z0), x1 - x0), long = Math.hypot(x1 - x0, z1 - z0);
    const p = (end: 0 | 1, v: number, w: number) => f.at(end ? long + t : -t, (end ? y1 : y0) + high + v, w);
    for (const s of [-1, 1]) {
      sink.face("black", [p(0, -t, s * t), p(1, -t, s * t), p(1, t, s * t), p(0, t, s * t)], [f.nx * s, 0, f.nz * s]);
      sink.face("black", [p(0, s * t, -t), p(1, s * t, -t), p(1, s * t, t), p(0, s * t, t)], [0, s, 0]);
    }
    for (const [end, s] of [[0, -1], [1, 1]] as const) sink.face("black", [p(end, -t, -t), p(end, -t, t), p(end, t, t), p(end, t, -t)], [f.right[0] * s, 0, f.right[2] * s]);
  });
};
/** Down the middle of one flight of the fan. Its top and bottom ends run on level. */
const fanRail = (bearing: number) => {
  const a = (bearing * Math.PI) / 180, p = (r: number, y: number): Vec => [-76.2 + Math.sin(a) * r, y, 262.2 - Math.cos(a) * r];
  return pipeRail([p(8.5, 6.76), p(8.85, 6.76), p(10.15, 6.25), p(11.45, 5.74), p(11.8, 5.74)]);
};
const terrace: Part[] = [
  deck({
    finish: "concrete", tone: pavers,
    patches: [
      [[-85.2, 7.41, 238.5], [-22.3, 7.41, 238.5], [-20.8, 7.28, 244.5], [-85.2, 7.28, 244.5]],
      [[-85.2, 7.28, 244.5], [-20.8, 7.28, 244.5], [-20.7, 7.096, 256], [-21.4, 7.08, 257], [-85.2, 7.08, 257]],
      [[-85.2, 7.08, 257], [-82, 7.08, 257], [-82, 7.0, 264.3], [-85.2, 7.0, 264.3]],
      [[-70.4, 7.08, 257], [-21.4, 7.08, 257], [-24.4, 7.0, 264.3], [-70.4, 7.0, 264.3]],
      [[-82, 7.08, 257], [-70.4, 7.08, 257], [-70.4, 6.76, 264.8], [-82, 6.76, 264.8]],
    ],
    // The walk down to the steps sinks below the paving on both sides of it.
    skirts: [[2, 1], [3, 3]],
  }),
  // Pale concrete at the head of the steps, where the red paving ends.
  deck({
    finish: "concrete",
    patches: [
      [[-82, 6.76, 264.8], [-70.4, 6.76, 264.8], [-69.7, 6.76, 268.4], [-73, 6.76, 270.6], [-76.2, 6.76, 271.1], [-79.4, 6.76, 270.6], [-82.7, 6.76, 268.4]],
    ],
  }),
  fanSteps({ at: [-76.2, 262.2], radius: 8.9, from: 133, to: 227, top: 6.76, bottom: 5.74, count: 7, tread: 0.42 }),
  fanRail(152),
  fanRail(208),
  // Rails fixed to the inner faces of the cheek walls.
  pipeRail([[-81.97, 7.4, 268.52], [-85.27, 6.7, 271.92]], 0, false),
  pipeRail([[-70.43, 7.4, 268.52], [-67.13, 6.7, 271.92]], 0, false),
  // Cheek walls beside the walk and the steps.
  parapet({ path: [[-82.3, 7.75, 264], [-82.3, 7.55, 268.2], [-85.6, 6.85, 271.6]], thick: 0.75 }),
  parapet({ path: [[-70.1, 7.75, 264], [-70.1, 7.55, 268.2], [-66.8, 6.85, 271.6]], thick: 0.75 }),
  parapet({ path: [[-84.7, 7.6, 264.1], [-82.6, 7.6, 264.1]] }),
  parapet({ path: [[-69.8, 7.55, 264.15], [-24.5, 7.55, 264.15], [-23.3, 7.7, 260.6], [-21.2, 7.85, 256.2], [-20.55, 7.85, 251.5], [-20.75, 7.85, 244.9]] }),
  // A bed of stone in the middle of the steps. Scan: its top falls from 7.6 to 6.2.
  parapet({ path: [[-78.4, 7.5, 270.8], [-73.6, 7.5, 270.8]], thick: 0.45 }),
  parapet({ path: [[-78.6, 7.4, 271], [-78.6, 6.5, 275.3], [-73.4, 6.4, 275.3], [-73.4, 7.4, 271]], thick: 0.45 }),
  deck({ finish: "gravel", tone: [0.5, 0.42, 0.34], patches: [[[-78.5, 7.2, 270.9], [-73.5, 7.2, 270.9], [-73.5, 6.2, 275.3], [-78.5, 6.2, 275.3]]] }),
];

/** Under the open arches one walks on the floor as drawn, and the piers between them stop people and the camera. */
const underArches: Part = ({ wall, step }) => {
  const [west, east] = [arches[2] - 1.55, arches[9] + 1.55];
  step([[west, 235.5], [west, 238.8], [east, 238.7], [east, 235.4]], () => spring - 1.55, () => spring - 1.55);
  for (const x of arches.slice(2, 9)) {
    const [[w, z0], [e, z1]] = [arcadeFront(x + 1.55), arcadeFront(x + 3)];
    wall([[w, z0], [e, z1], [e, z1 - 0.45], [w, z0 - 0.45]]);
  }
};

const parts: Part[] = [
  stackHoles(stacks),
  ...terrace,
  underArches,
  screens(-94, 15.1, 265.56, "s"),
  screens(-94.75, 13.9, 177.5, "n"),
  letters({ text: "UNIVERSITY MEMORIAL CENTER", at: [-94, 265.73], faces: "s", y: 10.66, high: 0.36, wide: 14.4, finish: "steel", tone: [0.75, 0.72, 0.68] }),
  ...[211.1, 228.0].map((z) => oval({ at: [-103.07, z], faces: "w", y: 19.15, wide: 1.25, high: 1.6 })),
  // Lights on the bay, between its windows and behind its roof.
  ...[0, 2, 4, 6].map((i) => joints({ from: [bow[i][0], bow[i][1] - 0.3], to: [bow[i + 1][0], bow[i + 1][1] - 0.3], y: 7.96, step: 0.46, count: 15 })),
  ...[0, 2, 4, 6].map((i) => sconce({ at: [between(i)], faces: 270 + [-20, 0, -10, 0, 10, 0, 20][i], y: 9.3, high: 0.6 })),
  sconce({ at: [216, 218.4, 220.8, 223.2].map((z): Pt => [-105.05, z]), faces: "w", y: 16.0, high: 0.5 }),
  // Joints of the podium between its windows, and of the two piers.
  ...[[213.6, 215.9], [217.1, 219.6], [220.8, 223.1], [224.3, 225.5]].map(([a, b]) => joints({ from: [-111.88, a], to: [-111.88, b], y: 5.12, step: 0.46, count: 3 })),
  joints({ from: [-111.88, 212.3], to: [-111.88, 226.9], y: 6.94, step: 0.46, count: 1 }),
  ...[[210.78, 212.3], [226.9, 228.14]].map(([a, b]) => joints({ from: [-111.88, a], to: [-111.88, b], y: 5.12, step: 0.46, count: 8 })),
  railing({ path: [[-111.75, 7.5, 212.3], [-111.75, 7.5, 226.9]], stops: false }),
  // The north porch: a cornice over the doorway, and two tall lights.
  slab({ at: [-80.45, 170.8], faces: "n", wide: 6.2, y: [11.15, 11.45], deep: 0.26, finish: "limestone", far: false }),
  slab({ at: [-80.45, 170.8], faces: "n", wide: 5.96, y: [11.02, 11.15], deep: 0.17, finish: "limestone", far: false }),
  // Inside it, a limestone pier beside the glass and a rail on each side.
  slab({ at: [-78.36, 175.87], faces: "n", wide: 0.46, y: [2.15, 9.9], deep: 0.16, finish: "limestone", far: false }),
  ...[-78.24, -82.66].map((x) => pipeRail([[x, 2.18, 171.3], [x, 2.18, 172.7], [x, 2.18, 174.1]])),
  // The red name sign and the bronze tablets. Places and sizes from the photograph of 2012.
  slab({ at: [-84.75, 170.87], faces: "n", wide: 1.25, y: [4.42, 4.79], deep: 0.05, finish: "concrete", tone: [0.62, 0.1, 0.08], far: false }),
  letters({ text: "UNIVERSITY MEMORIAL", at: [-84.75, 170.82], faces: "n", y: 4.63, high: 0.085, finish: "limestone", tone: [1.25, 1.25, 1.25], stroke: 0.15, out: 0.01 }),
  letters({ text: "CENTER", at: [-84.75, 170.82], faces: "n", y: 4.5, high: 0.085, finish: "limestone", tone: [1.25, 1.25, 1.25], stroke: 0.15, out: 0.01 }),
  ...([[-84.75, 0.6], [-75.6, 0.48], [-76.7, 0.48]] as const).map(([x, wide]) => slab({ at: [x, 170.87], faces: "n", wide, y: [3.68, 4.02], deep: 0.035, finish: "metal", tone: [1.25, 1.1, 0.8], far: false })),
  sconce({ at: [[-75.95, 170.87], [-84.8, 170.87]], faces: "n", y: 6.15, high: 1.5, wide: 0.32 }),
  // The balcony over the south door, and the carved shield under it.
  slab({ at: [mid, 238.85], faces: "s", wide: 6.5, y: [16.68, 16.9], deep: 1.05, finish: "limestone" }),
  pierced({ at: [[mid - 2.12, 239.86], [mid, 239.86], [mid + 2.12, 239.86]], faces: "s", wide: 1.98, y: [16.9, 17.95], cell: 0.3 }),
  ...[-3.2, -1.06, 1.06, 3.2].map((d) => slab({ at: [mid + d, 239.72], faces: "s", wide: 0.16, y: [16.9, 17.95], deep: 0.17, finish: "limestone", far: false })),
  pierced({ at: [[mid - 3.22, 239.35]], faces: "w", wide: 0.86, y: [16.9, 17.95], cell: 0.3 }),
  pierced({ at: [[mid + 3.22, 239.35]], faces: "e", wide: 0.86, y: [16.9, 17.95], cell: 0.3 }),
  ...[-2.95, -0.98, 0.98, 2.95].map((d) => slab({ at: [mid + d, 238.85], faces: "s", wide: 0.36, y: [16.3, 16.68], deep: 0.85, finish: "limestone", far: false })),
  oval({ at: [mid, 238.9], faces: "s", y: 13.95, wide: 0.95, high: 1.6, out: 0.22 }),
  ...arches.map((x) => slab({ at: arcadeFront(x), faces: "s", wide: 0.36, y: [10.42, 11.12], deep: 0.1, finish: "limestone", far: false })),
  // The string course ends before the stair.
  slab({ at: [-84.95, 245.9], faces: "e", wide: 14.1, y: [14.25, 14.63], deep: 0.05, finish: "limestone" }),
  // Imposts between the arches.
  ...[[arches[0] - 1.83, 0.56], ...arches.slice(1).map((x) => [x - 2.275, 1.45]), [arches[9] + 1.83, 0.56]].map(([x, wide]) => slab({ at: arcadeFront(x), faces: "s", wide, y: [spring - 0.24, spring], deep: 0.07, finish: "limestone", far: false })),
  // Small windows in the two closed arches.
  ...arches.slice(0, 2).flatMap((x) => [-0.6, 0.6].map((d) => slab({ at: [x + d, 238.64], faces: "s", wide: 0.6, y: [8.75, 9.45], deep: 0.09, finish: "glass", far: false }))),
  // Roof plant. Scan: boxes at 10.8 and 9.
  plant({ at: [-20.2, 224], y: 8.08, size: [4.1, 2.7, 8], finish: "metal" }),
  ...[-46, -39, -32].map((x) => plant({ at: [x, 174.6], y: 8.08, size: [5, 0.9, 3.2], kind: "screen", finish: "black" })),
];

/** Hides what stands behind it from anyone south of it at its own width and height. See visibility.ts. The arcade's roof, its
 * back wall and the south tower must cover every line of sight through it. */
export const umcScreen = new Box3(new Vector3(-75, 0, 226), new Vector3(-37, 15, 226.3));

export const umc = hallSite(
  { name: "University Memorial Center", floor, walls: "sandstone", masses: [eastSide, ...range("south"), ...range("north"), ...centre, ...tower, ...spine, ...arcade, ...low, ...core, ...annex], parts },
  // The number is the low annex on the west side.
  { footprints: ["University Memorial Center", 264683976] },
);
