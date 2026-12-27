import {
  beside, blocks, box, even, flat, glassDoors, hallSite, panel, punched, row, serviceDoor, storefront,
  type Mass, type Opening, type Part, type Pt, type Row, type ScanPlane, type Surround,
} from "../kit/index.ts";
import { letters, slab, under } from "./parts/south.ts";

// Warner Imig Music Building: the wings of 1955 and the addition of 2020 along Wardenburg Drive.
// Outline: survey, way 46371936, corrected by the scan where the addition stands outside it. Roofs: laser scan, flown while the
// addition was being built, without its crane and scaffolds. Windows: the west front (MUS-imig-music), the north-west corner
// (MUS-pe-2) and the east side (MUS-pe-1), cameras solved to about 0.1, 0.2 and 0.5 m. The first two agree on heights to 0.2 m.
// GUESS marks what no photograph shows: the south side, the wing round the north, and the courtyard.

const floor = 0; // Every height is a scene height. The west pavement is at 1.5, the east field at 0.5, the north lawn at -1.
const stone = "sandstone" as const;
/** The addition is laid in thinner and redder courses. */
const thin = "sandstoneThin" as const;
const redSlab = blocks({ high: 0.9, long: 0.9, gap: 0.006, rough: 0.05, vary: 0.1, joint: [0.3, 0.2, 0.16], mix: [{ color: [0.4, 0.2, 0.15], share: 1 }] });

/** A window whose outer size, with its limestone frame, was read from the photographs. */
const framed = (w: number, h: number, lights: readonly [number, number] = [2, 3], more: Partial<Opening> = {}): Opening =>
  punched({ w: w - 0.36, h: h - 0.36, deep: 0.2, surround: { finish: "limestone", wide: 0.18, out: 0.035 }, sill: { finish: "limestone", high: 0.18, horn: 0.18, out: 0.05 }, fill: { kind: "sash", frame: 0.07, finish: "black", lights }, ...more });
/** Rows are placed by the bottom of the frame. */
const at = (bottom: number, where: Row["at"], put: Opening): Row => row(bottom + 0.18, where, put);
const old = framed(1.3, 1.95, [2, 2]);
/** The tall windows of the addition stand on a limestone panel. */
const tall = (w: number, h: number, apron: number, lights: readonly [number, number]): Opening => {
  const surround: Surround = { finish: "limestone", wide: 0.16, head: 0.45, out: 0.035 };
  return punched({ w: w - 0.32, h: h - 0.45 - apron, deep: 0.25, surround, sill: { finish: "limestone", high: apron, horn: 0.16, out: 0.035 }, fill: { kind: "sash", frame: 0.06, finish: "black", lights } });
};
const tallRow = (bottom: number, apron: number, where: Row["at"], put: Opening): Row => row(bottom + apron, where, put);

const eaves = { over: 0.32, overRake: 0.06, edge: "copper", soffit: "copper", thick: 0.14 } as const;
const newer = (name: string, outline: readonly Pt[], planes: readonly ScanPlane[], more: Parameters<typeof under>[3] = {}): Mass => under(name, outline, planes, { walls: thin, edges: eaves, ...more });

// West front of the addition.
const face = 123.6, [front0, front1] = [316.2, 332.8];
const lightsZ = [324.2, 326.5, 328.85, 331.1];
const recess = (w: number, h: number, back: Opening | null): Opening => ({
  w, h, surround: null, fill: { kind: "room", deep: 2.4, walls: "limestone", ceiling: "limestone", floor: "concrete", back: back ? [{ at: w / 2, sill: 0, put: back }] : [] },
});
const west: Mass[] = [
  newer("west front", box(face, 136.4, front0, front1), [[126, 20.3, 320, 19.8, 270], [131.28, 20.26, 329.68, 22.6, 89.1]], {
    faces: [
      { on: 3, rows: [
        at(14.9, beside(...lightsZ.map((z): Pt => [face, z])), framed(1.08, 2.28)), at(9.3, beside(...lightsZ.map((z): Pt => [face, z])), framed(1.08, 2.4)),
        row(1.62, beside([face, 319.75]), recess(4.4, 3.95, glassDoors({ w: 4.2, h: 3.6, surround: null, fill: { kind: "doors", leaves: 2, finish: "black" } }))),
        row(1.66, beside([face, 325.3], [face, 329.95]), recess(3.3, 3.0, null)),
        // The glass stands inside a limestone box that is drawn as a part.
        row(6.83, beside([face, 319.92]), storefront({ w: 4.25, h: 10.95, cols: 4, rows: [0.95, 0.95, 0.95, 0.95, 0.95, 0.95, 1.45, 0.95, 0.95, 0.95, 0.95], stone: 0.06, stoneFinish: "black", deep: 0.1, surround: null, fill: { kind: "sash", frame: 0.03, finish: "black", lights: [1, 1] } })),
      ] },
      { on: 0, rows: [at(14.6, beside([125.5, 0], [128.9, 0], [132.2, 0], [135.2, 0]), framed(1.15, 2.4))] },
    ],
  }),
  newer("south range, upper", box(129.4, 188, front0, front1), [[137.74, 20.09, 321.25, 22.6, 0.2], [153.49, 19.35, 329.07, 22.5, 180]], {
    faces: [{ on: 2, rows: [at(14.6, even(9, 8, 6), framed(1.08, 2.28))] }], // GUESS
  }),
  newer("two-window block", box(128, 142.3, 309.3, front0 + 0.2), [[131.97, 13.21, 312.94, 23, 270], [137.41, 13.64, 311.79, 22.7, 91.1]], {
    faces: [
      { on: 3, rows: [at(8.35, beside([0, 311.55], [0, 314.4]), framed(1.65, 2.45))] },
      { on: 0, rows: [at(8.65, beside([130.1, 0], [132.7, 0], [135.2, 0], [137.6, 0], [139.8, 0]), framed(1.05, 1.7))] },
    ],
  }),
  newer("strip behind it", box(135.3, 145.4, 309.3, front0 + 0.2), [[142.18, 12.83, 312.23, 22.6, 0]]),
  newer("low west block", [[126.4, 302.9], [133.9, 302.9], [133.9, 309.5], [128.2, 309.5], [128.2, 316.4], [126.4, 316.4]], [[130, 7.05, 305, 23, 270]], {
    bands: [{ y: 2.12, high: 0.28, out: 0.05, finish: "limestone" }],
    faces: [{ on: 5, rows: [at(2.55, beside([0, 305.7], [0, 308.5], [0, 311.3], [0, 314.1]), framed(1.05, 1.8, [1, 3]))] }],
  }),
  { name: "link roof", outline: box(133.8, 178, 304.2, 310), foot: 4, roof: flat({ y: 8.5, parapet: 0.1, coping: "metal" }) },
];

// The recital hall: two gables across the ends of a third.
const slotted: Part[] = [312, 314.85, 317.7].flatMap((z) => [
  slab({ at: [145.21, z], faces: "w", wide: 0.5, y: [14.7, 20.7], deep: 0.03, finish: redSlab }),
  slab({ at: [145.21, z], faces: "w", wide: 0.56, y: [20.7, 21.3], deep: 0.05, finish: "limestone" }),
]);
const hall: Mass[] = [
  newer("hall, west gable", box(145.2, 157.5, 308, 326.3), [[147.57, 25.4, 316.88, 21.7, 270], [152.99, 25.02, 323.1, 22.7, 90]], {
    faces: [{ on: 0, rows: [tallRow(13.7, 1.65, beside([147.2, 0], [150.2, 0], [153.2, 0]), tall(1.35, 6.8, 1.65, [2, 6]))] }],
  }),
  newer("hall, east gable", box(174, 190.4, 305.6, 326.6), [[178.34, 24.74, 324, 22.6, 270], [184.53, 25.26, 317.03, 21.9, 90]], {
    faces: [{ on: 1, rows: [at(14.1, beside([0, 312.6], [0, 308.7]), framed(1.6, 2.45))] }],
  }),
  newer("hall, middle", box(150, 182, 308, 325.8), [[165.56, 24.65, 312.69, 22.4, 0], [165.65, 24.68, 320.63, 22.6, 180]]),
  { name: "hall, north box", outline: box(161.5, 174.2, 306.1, 308.2), foot: 8, walls: thin, roof: flat({ y: 20.7, parapet: 0.2, coping: "copper" }) },
];

const wide = tall(3.0, 7.1, 1.5, [3, 6]);
const south: Mass[] = [
  newer("east block, upper", box(178.7, 191.9, 316.3, 334.7), [[189.02, 20.34, 329.59, 21.9, 90], [183.93, 20.13, 330.42, 22.2, 270]], {
    faces: [{ on: 1, rows: [
      at(15.3, beside([0, 332], [0, 328.4]), framed(1.2, 1.6, [2, 2])), at(14.8, beside([0, 324.8]), framed(1.2, 2.1)), at(14.5, beside([0, 320.9]), framed(1.8, 2.45)),
      at(10, beside([0, 317.9]), framed(1.6, 1.5, [2, 2])),
    ] }],
  }),
  newer("south-west gable", box(127.8, 143.5, 332.6, 339.1), [[132.21, 13.31, 336.74, 22.5, 270.7], [140.48, 12.56, 338.16, 22.5, 89.6]], {
    faces: [
      { on: 3, rows: [tallRow(4.07, 1.45, beside([0, 336.05]), tall(2.7, 6.25, 1.45, [3, 5]))] },
      { on: 2, rows: [tallRow(4.07, 1.45, beside([132.2, 0], [138.6, 0]), tall(2.7, 6.25, 1.45, [3, 5]))] }, // GUESS
    ],
  }),
  newer("south range, lower", box(135.6, 192, 332.6, 338.8), [[161.67, 12.49, 335.75, 22.3, 180]], {
    faces: [{ on: 2, rows: [at(7.9, even(9, 12, 6), framed(1.6, 2.3)), at(3.3, even(9, 12, 6), framed(1.6, 2.3))] }], // GUESS
  }),
  newer("south-east wing", box(188.5, 199.4, 319.5, 339), [[198.17, 13.43, 330.56, 22.4, 90.2], [192.5, 13.41, 335.95, 22.6, 270.4]], {
    faces: [{ on: 1, rows: [tallRow(3.75, 1.5, beside([0, 334.8], [0, 330.15], [0, 325.4]), wide)] }, { on: 2, rows: [tallRow(3.75, 1.5, beside([195.4, 0]), wide)] }], // south: GUESS
  }),
  newer("south-east porch", box(191.7, 199.1, 315.4, 319.7), [[196.07, 7.2, 317.76, 22.5, 90]], {
    faces: [{ on: 1, rows: [row(1.15, (l) => [l / 2], {
      w: 3.3, h: 4.0, surround: { finish: "limestone", wide: 0.12, head: 0.6, out: 0.04 },
      fill: { kind: "room", deep: 3.2, walls: thin, ceiling: "metal", floor: "concrete", back: [{ at: 1.65, sill: 0, put: glassDoors({ w: 3, h: 3.1, surround: null, fill: { kind: "doors", leaves: 2, finish: "black" } }) }] },
    })] }],
  }),
  newer("stair strip", box(187.5, 192, 308.8, 316.4), [[191.2, 12.3, 312, 21, 90]], {
    faces: [{ on: 1, rows: [at(9.5, beside([0, 313.7], [0, 310.55]), framed(1.5, 1.55, [2, 2]))] }],
  }),
  { name: "service yard", outline: box(191.8, 196, 310.4, 315.6), walls: thin, roof: flat({ y: 4.55, parapet: 0.65, wall: 0.35 }), faces: [{ on: 1, rows: [row(1.02, beside([0, 313]), serviceDoor({ w: 1.6, h: 2.3 }))] }] },
];

// The rehearsal wing toward the field. Its blank bay holds four panels of red slabs between piers.
const bayZ = [299.3, 296.95, 294.6, 292.25], bayFace = 199.4;
const slabs: Opening = panel({ w: 1.6, h: 3.3, deep: 0.16, surround: null, sill: null, fill: { kind: "blind", finish: "sandstoneRose" } });
const slats: Opening = { w: 1.6, h: 0.75, deep: 0.16, surround: null, sill: null, fill: { kind: "louvre", finish: "boarding" } };
const grille = framed(2.05, 3.4, [4, 4]);
const belt = { y: 2.95, high: 0.22, out: 0.05, finish: "limestone" } as const;
const east: Mass[] = [
  { name: "blank bay", outline: box(198.4, bayFace, 290.6, 300.9), walls: stone, roof: flat({ y: 8.75, parapet: 0, coping: "limestone", copingHigh: 0.12, copingOut: 0.08 }), bands: [belt, { y: 8.0, high: 0.12, out: 0.05, finish: "limestone" }],
    faces: [{ on: 1, rows: [row(3.2, beside(...bayZ.map((z): Pt => [bayFace, z])), slabs), row(6.72, beside(...bayZ.map((z): Pt => [bayFace, z])), slats)] }] },
  under("rehearsal wing", box(177.9, 198.6, 286.3, 309), [[193.22, 13, 296.53, 22.6, 90], [183.42, 12.82, 295.16, 22.5, 270]], {
    bands: [belt],
    faces: [
      { on: 1, rows: [
        at(7.95, beside([0, 303.5], [0, 288.05]), framed(1.5, 2.2, [2, 3])), at(9.12, beside([0, 299.4], [0, 296.9], [0, 294.4], [0, 291.9]), framed(1.05, 1.33, [2, 2])),
        at(3.2, beside([0, 303.6], [0, 288.3]), grille),
      ] },
      { on: 0, rows: [at(8, beside([194.8, 0]), framed(1.5, 2.2))] }, // GUESS
    ],
  }),
  under("office wing", box(178.3, 191.5, 274.7, 286.5), [[181.02, 9.87, 280.57, 22.2, 270], [188.1, 10.43, 280.21, 21.9, 90]], {
    faces: [
      { on: 1, rows: [at(6.75, beside([0, 283.2], [0, 278.3]), framed(1.4, 2.1)), at(2.2, beside([0, 278.3]), old)] },
      { on: 0, rows: [at(6.2, beside([188.6, 0], [184.6, 0]), framed(1.4, 2.1)), at(2.2, beside([188.6, 0], [184.6, 0]), old)] }, // GUESS
    ],
  }),
  under("arched porch", box(191.3, 197.1, 282.7, 286.4), [[195.09, 5.5, 284.87, 22, 0]], {
    faces: [{ on: 1, rows: [row(0.55, beside([0, 284.45]), { w: 1.85, h: 3.5, head: "round", rise: 0.92, surround: null, fill: { kind: "room", deep: 3.5, walls: stone, ceiling: "concrete", floor: "concrete", back: [{ at: 0.92, sill: 0, put: serviceDoor({ w: 1.1, h: 2.3 }) }] } })] }],
  }),
];

// The wings of 1955.
const turret = (z: number): Mass =>
  under("turret", box(136.4, 138.7, z - 1.1, z + 1.1), [[137.5, 11.75, z - 0.6, 22, 0], [137.5, 11.75, z + 0.6, 22, 180]], {
    foot: 8.5, edges: { over: 0.16, overRake: 0.1, gutter: null, thick: 0.12 },
    bases: [{ to: 9.7, finish: "metal", out: 0.03 }], faces: [{ on: [0, 1, 2, 3], rows: [row(10.65, (l) => [l / 2], { w: 0.6, h: 0.6, deep: 0.2, surround: null, sill: null, fill: { kind: "blind", finish: "dark" } })] }],
  });
const low = framed(1.0, 1.85, [1, 2]), slot = framed(1.0, 0.68, [2, 1]);
const foyer: Opening = storefront({ w: 4.7, h: 2.6, cols: 4, stone: 0.1, stoneFinish: "black", deep: 0.5, surround: null, fill: { kind: "doors", leaves: 2, finish: "black" } });
const wings: Mass[] = [
  // The porch of the old front door keeps its lettering.
  under("old porch", box(128, 129.5, 293.8, 300.5), [[130.86, 5.8, 297, 23.3, 270]], { edges: { over: 0.3, overRake: 0.05 }, faces: [{ on: 3, rows: [row(1.22, beside([0, 297.3]), foyer)] }] }),
  under("foyer, upper", box(132.1, 139.5, 291.3, 303), [[136.23, 9.43, 297.12, 23.3, 270]], { edges: { overRake: 0.05 }, faces: [{ on: 3, rows: [at(6.1, beside([0, 301.75], [0, 297.2], [0, 292.7]), slot)] }] }),
  turret(292.6), turret(302.6),
  under("foyer, lower", box(128.6, 132.3, 291.3, 303), [[130.86, 5.8, 282.81, 23.3, 270]], { edges: { overRake: 0.02 }, faces: [{ on: 3, rows: [at(2.1, beside([0, 301.75], [0, 292.6]), low)] }] }),
  under("west wing", box(128.6, 138.5, 266.9, 291.5), [[130.86, 5.8, 282.81, 23.3, 270], [134.92, 6.42, 276.8, 22.9, 90.2]], {
    faces: [{ on: 3, rows: [at(2.0, even(7, 2.2, 2), low)] }, { on: 0, rows: [] }], // GUESS after the window beside the porch
  }),
  { name: "north entrance", outline: box(133.2, 146, 261.3, 267.2), roof: flat({ y: 5.3, parapet: 0.15, coping: "limestone" }), faces: [{ on: 3, rows: [row(1.52, (l) => [l / 2], glassDoors({ w: 3.6, h: 2.8, fill: { kind: "doors", leaves: 2 } }))] }] },
  { name: "practice rooms, north", outline: box(138.3, 168.6, 267.2, 287.6), roof: flat({ y: 5.05, parapet: 0.1, coping: "metal" }), faces: [{ on: 0, rows: [at(2.1, even(7, 9, 2), old)] }] }, // GUESS
  { name: "practice rooms, south", outline: box(133.6, 168.8, 287.4, 304.4), foot: 3, roof: flat({ y: 7.05, parapet: 0.1, coping: "metal" }) },
  under("gallery", box(168.3, 176.4, 267, 287.6), [[170.74, 6.01, 276.63, 23.6, 270], [174.8, 6.12, 276, 22, 90]], { faces: [{ on: 0, rows: [at(2.1, even(2), old)] }] }),
  under("gallery, south", box(168.6, 176.4, 287.4, 304.8), [[172.87, 7.02, 290.06, 23.2, 90]], { edges: { overRake: 0 } }),
  under("east door", box(176.2, 181.3, 267.3, 275), [[178.64, 6, 272.95, 21.8, 90]], { faces: [{ on: 0, rows: [row(0.2, beside([178.81, 0]), glassDoors({ w: 1.9, h: 2.6, surround: { wide: 0.2, out: 0.04 } }))] }] }),
  { name: "gallery gutter", outline: box(176.2, 178.6, 274.6, 305), foot: 3, roof: flat({ y: 6.2 }) },
  // The recital hall of 1955, a flat roof inside a band of tile.
  under("north wing", [[159.86, 229.05], [164.5, 229], [164.5, 252.1], [152.9, 252.12], [149.6, 261.5], [124, 261.8], [124, 240.5], [128.8, 240.5], [128.8, 231.75], [159.86, 231.4]], [[148.05, 9.3, 234.41, 26.5, 0], [128.29, 8.98, 249.51, 26.6, 270]], {
    flatAt: 11.25, faces: [ // GUESS
      { on: 8, rows: [at(4.6, even(9), old), at(0.9, even(9), old)] }, { on: 5, rows: [at(3.9, even(5), old), at(0.9, even(5), old)] }, { on: 7, rows: [at(4.6, even(2), old), at(0.9, even(2), old)] },
    ],
  }),
  under("north-east wing", [[164.3, 238], [186.9, 238], [187, 256.5], [167.3, 256.8], [164.3, 252.1]], [[181.95, 4.78, 247.49, 26.9, 90]], {
    flatAt: 7.35, faces: [{ on: 0, rows: [at(1.2, beside([176.5, 0], [180, 0]), old)] }, { on: 2, rows: [at(2.4, beside([170.5, 0], [174, 0], [177.5, 0]), old)] }, { on: 1, rows: [at(-0.2, even(6), framed(1.2, 1.5, [2, 2]))] }], // GUESS
  }),
  under("north-east lean-to", [[164.4, 233.9], [167.7, 233.9], [167.7, 235.7], [173.7, 235.7], [173.7, 238.2], [164.4, 238.2]], [[169.47, 4.35, 236.25, 25.8, 0]], { faces: [{ on: 2, rows: [at(0.9, even(2), framed(1.2, 1.6, [2, 2]))] }] }), // GUESS
];

/** The limestone box round the great window, which stands out over the door, and its two dark mullions. */
const box0: Part[] = [
  slab({ at: [face, 317.48], faces: "w", wide: 0.56, y: [6.8, 17.8], deep: 0.45, finish: "limestone" }),
  slab({ at: [face, 322.37], faces: "w", wide: 0.6, y: [6.8, 17.8], deep: 0.45, finish: "limestone" }),
  slab({ at: [face, 319.93], faces: "w", wide: 5.46, y: [17.8, 18.45], deep: 0.45, finish: "limestone" }),
  slab({ at: [face, 319.93], faces: "w", wide: 5.46, y: [5.68, 6.82], deep: 0.45, finish: "limestone" }),
  ...[318.87, 320.98].map((z) => slab({ at: [face - 0.02, z], faces: "w", wide: 0.2, y: [6.83, 17.8], deep: 0.16, finish: "black" })),
  letters({ text: "WARNER IMIG MUSIC", at: [face - 0.45, 319.93], faces: "w", y: 6.08, high: 0.32, finish: "limestone", tone: [0.62, 0.6, 0.56] }),
  ...[325.3, 329.95].map((z) => slab({ at: [face, z], faces: "w", wide: 3.6, y: [4.68, 5.2], deep: 0.03, finish: redSlab })),
];

export const imig = hallSite(
  {
    name: "Imig Music", floor, walls: stone,
    masses: [...west, ...hall, ...south, ...east, ...wings],
    parts: [
      ...box0, ...slotted,
      letters({ text: "WARNER IMIG MUSIC", at: [128, 297.3], faces: "w", y: 3.98, high: 0.22, finish: "black" }),
      slab({ at: [128, 297.3], faces: "w", wide: 5.1, y: [3.84, 4.3], deep: 0.03, finish: "limestone" }),
    ],
  },
  { footprints: ["Imig Music"] },
);
