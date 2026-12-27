import {
  beside, box, chimney, columns, even, flat, gable, hallSite, hip, plant, punched, railing, row, scanned, steps, woodDoors,
  type Mass, type Pt, type Row,
} from "../kit/index.ts";
import { blocks } from "../kit/finish.ts";
import { paint, slab } from "./parts/west.ts";

// Koenig Alumni Center: a red brick house with a hipped roof, a corner porch and a one-storey room on the east.
// Outline: survey. Roofs, stacks and dormers: laser scan, May 2020. North and west sides: photograph "koenig-cu", camera
// solved on the scan to about 0.25 m. South and east sides are a guess that repeats the same windows.

const floor = 3.95, up = (y: number) => y - floor;
const xs = (...list: number[]) => beside(...list.map((x) => [x, 0] as const)), zs = (...list: number[]) => beside(...list.map((z) => [0, z] as const));
const ring = (...a: Parameters<typeof box>) => box(...a).map(([x, z]) => ({ x, z }));
const red = blocks({ high: 0.075, long: 0.22, gap: 0.009, rough: 0, vary: 0.12, joint: [0.42, 0.24, 0.17], mix: [{ color: [0.42, 0.115, 0.05], share: 5 }, { color: [0.36, 0.095, 0.045], share: 3 }, { color: [0.48, 0.155, 0.075], share: 2 }] });
const brown = paint(0.14, 0.115, 0.1), white = paint(0.72, 0.71, 0.67), cream = paint(0.55, 0.53, 0.47);
const roofing = { cover: "shingle", edge: brown, soffit: brown, gutter: brown, caps: "shingle" } as const;

const pane = { finish: brown, frame: 0.08, lights: [1, 1], hung: true } as const;
const stone = { lintel: { finish: "limestone", high: 0.36, horn: 0.16, out: 0.03 }, sill: { finish: "limestone", high: 0.13, horn: 0.06, out: 0.05 } } as const;
const lower = punched({ w: 0.92, h: 2.25, deep: 0.16, surround: null, ...stone, sash: pane }), upper = punched({ w: 0.92, h: 2.0, deep: 0.16, surround: null, ...stone, sash: pane });
const twin = punched({ w: 1.5, h: 2.05, deep: 0.16, cols: 2, stone: 0.14, stoneFinish: brown, surround: null, ...stone, sash: pane });
const both = (place: Row["at"]): Row[] => [row(up(4.4), place, lower), row(up(7.9), place, upper)];

/** Photo: a brown frieze under the eave, with brackets. */
const frieze = [{ y: up(10.55), high: 0.62, out: 0.05, finish: brown }];
const brackets = (a: Pt, b: Pt, faces: number, count: number) => Array.from({ length: count }, (_, i) => { const t = (i + 0.4) / (count - 0.2); return slab({ at: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], faces, u: [-0.09, 0.09], y: [10.62, 11.1], out: [0.03, 0.42], finish: brown, far: false }); });
const porchPosts: Pt[] = [[-446.75, -147.6], [-446.75, -151.75], [-444.2, -151.75], [-441.55, -151.75], [-438.7, -151.75], [-436.75, -151.75]];
const W0 = -444.75, E0 = -425.7, N0 = -149.95, S0 = -137;

const masses: Mass[] = [
  {
    name: "house", outline: box(W0, -433.9, N0, -137.5), bands: frieze, bases: [{ to: up(4.05), finish: "sandstone", out: 0.06 }],
    roof: scanned([[-436.04, 12.46, -147.43, 27.4, 0], [-437.85, 13.35, -138.5, 23.6, 180], [-443.29, 11.98, -146.25, 27, 270]], { flatAt: 14.0, over: 0.45, ...roofing, flatCover: "gravel" }),
    faces: [
      { on: "n", rows: [row(up(7.9), xs(-442.55), twin), row(up(7.9), xs(-434.75), upper), row(up(4.4), xs(-434.75), lower), row(up(4.45), xs(-442.55), { ...twin, h: 2.3 })] },
      { on: "w", rows: [row(up(7.9), zs(-147.8, -142.5, -139.65), upper), row(up(4.4), zs(-147.8, -142.5), lower)] },
    ],
  },
  {
    name: "house, east part", outline: box(-434, E0, N0, S0), bands: frieze, bases: [{ to: up(4.05), finish: "sandstone", out: 0.06 }],
    roof: scanned([[-436.04, 12.46, -147.43, 27.4, 0], [-427.26, 12.0, -143.93, 27.4, 90], [-430.78, 12.2, -140.24, 28, 180]], { flatAt: 14.0, over: 0.45, overRake: 0, ...roofing, flatCover: "gravel" }),
    faces: [{ on: "n", rows: [row(up(7.9), xs(-431.2, -427.5), upper), row(up(4.4), xs(-431.2, -427.5), lower)] }, { on: "e", rows: [row(up(8.6), zs(-147, -143.5, -140), { ...upper, h: 1.5 })] }],
  },
  {
    // Photo: a bay under its own gable, with the front door beside it in the porch.
    name: "north bay", outline: box(-440.15, -437.0, -150.65, -146), roof: gable({ along: 0, eave: 11.55, ridge: 13.35, over: 0.4, overRake: 0.4, ...roofing }), bases: [{ to: up(4.05), finish: "sandstone", out: 0.06 }],
    faces: [{ on: "n", rows: [row(up(7.9), xs(-438.55), twin), row(up(11.15), xs(-438.55), punched({ w: 1.3, h: 1.0, cols: 2, stone: 0.12, stoneFinish: brown, surround: null, sill: stone.sill, sash: pane })), row(0.02, xs(-438.55), woodDoors({ w: 1.35, h: 2.5, deep: 0.3, surround: { finish: white, wide: 0.2 }, doors: { finish: brown } }))] }],
  },
  { name: "south rooms", outline: box(W0, -433.9, -138.2, -132.75), bands: frieze, roof: flat({ y: 11.2, parapet: 0.1, coping: "metal" }), faces: [{ on: "w", rows: [row(up(7.9), zs(-137.2, -134.75), upper), row(up(4.65), zs(-134.75), { ...lower, h: 1.95 })] }, { on: "s", rows: [...both(xs(-443, -435.6)), row(up(7.9), xs(-440.5, -438), upper), row(up(4.5), xs(-440.9), lower), row(0.02, xs(-437.2), woodDoors({ w: 1.3, h: 2.3, surround: { finish: white, wide: 0.16 }, doors: { finish: brown } }))] }] },
  { name: "south rooms, east", outline: box(-434, -427, S0 - 0.1, -134.05), bands: [{ ...frieze[0], y: up(9.8), high: 0.5 }], roof: flat({ y: 10.35, parapet: 0.1, coping: "metal" }), faces: [{ on: "s", rows: [row(up(7.6), xs(-432.6, -430.4, -428.4), { ...upper, h: 1.7 })] }] },
  // Scan: a one-storey room on the east side, and beams over a walk along it.
  { name: "east room", outline: box(E0 - 0.1, -421.9, -147, -134), walls: red, roof: scanned([[-423.15, 7.16, -140.68, 17.1, 90]], { over: 0.3, ...roofing }), faces: [{ on: "e", rows: [row(up(4.35), zs(-145.2, -142.7, -140.2, -137.7, -135.3), punched({ w: 1.5, h: 2.0, surround: null, sill: stone.sill, sash: { ...pane, finish: white, lights: [3, 4], hung: false } }))] }, { on: "n", rows: [row(up(4.5), even(1), lower)] }] },
  { name: "south-east room", outline: box(-432.1, -419.35, -134.1, -131.9), roof: flat({ y: 6.7, parapet: 0.12, coping: "metal" }), faces: [{ on: "s", rows: [row(up(4.4), even(5), { ...lower, h: 1.8, w: 1.2 })] }] },
  // Photo: the corner porch on round white columns.
  { name: "porch roof", outline: box(-447.15, -436.4, -152.15, -149.8), foot: 6.75, soffit: white, walls: brown, roof: scanned([[-442.5, 7.49, -151.41, 16, 0], [-446.4, 7.45, -149.45, 17, 270]], { over: 0.3, ...roofing }), faces: [] },
  { name: "porch roof, west", outline: box(-447.15, W0 + 0.1, -149.9, -147.2), foot: 6.75, soffit: white, walls: brown, roof: scanned([[-446.4, 7.45, -149.45, 17, 270]], { over: 0.3, ...roofing }), faces: [] },
  { name: "porch floor", outline: box(-447.1, -436.4, -152.1, -149.8), walls: "sandstone", roof: flat({ y: floor, parapet: 0, cover: "concrete", coping: "concrete" }), faces: [] },
  { name: "porch floor, west", outline: box(-447.1, W0 + 0.1, -149.9, -147.2), walls: "sandstone", roof: flat({ y: floor, parapet: 0, cover: "concrete", coping: "concrete" }), faces: [] },
  {
    name: "bay window", outline: box(W0 - 0.75, W0 + 0.1, -140.05, -136.6), walls: brown, bases: [{ to: up(4.55), finish: red }], roof: hip({ eave: 7.05, pitch: 30, over: 0.15, cover: "copper", edge: brown, soffit: brown, gutter: null, caps: null }),
    faces: [{ on: "w", rows: [row(up(4.65), even(1), punched({ w: 3.1, h: 1.95, deep: 0.1, cols: 2, stone: 0.18, stoneFinish: cream, surround: null, sash: { finish: cream, frame: 0.07, lights: [4, 5] } }))] }],
  },
  {
    name: "west dormer", outline: box(-444.3, -440, -143.8, -141.55), foot: 11, walls: white, roof: gable({ along: 270, eave: 13.0, ridge: 13.85, over: 0.25, overRake: 0.25, ...roofing, gutter: null }),
    faces: [{ on: "w", rows: [row(up(11.95), even(1), punched({ w: 1.45, h: 1.05, deep: 0.08, cols: 2, stone: 0.12, stoneFinish: white, surround: null, sash: pane }))] }],
  },
  ...([[-443.85, -145.1, 14.35], [-428.9, -149.45, 14.35], [-437.6, -146.2, 14.9], [-436, -140.6, 15.7]] as const).map(([x, z, top]) => chimney({ at: [x, z], size: [0.95, 0.95], foot: 10, top, style: "plain", walls: red })),
];

export const koenig = hallSite(
  {
    name: "Koenig Alumni Center",
    floor,
    walls: red,
    masses,
    parts: [
      slab({ at: [-428.9, N0], faces: 0, u: [-0.47, 0.47], y: [3, 11], out: [0, 0.35], finish: red }), slab({ at: [W0, -145.1], faces: 270, u: [-0.47, 0.47], y: [10.9, 12.2], out: [-0.6, -0.1], finish: red, far: false }),
      ...brackets([W0, N0], [-440, N0], 0, 3), ...brackets([-436.2, N0], [E0, N0], 0, 5), ...brackets([W0, N0], [W0, -132.75], 270, 9),
      columns({ at: porchPosts, foot: floor, top: 6.78, radius: 0.17, finish: white }),
      railing({ path: [[-446.75, floor, -151.75], [-444.2, floor, -151.75]], high: 0.8, finish: white }), railing({ path: [[-441.55, floor, -151.75], [-438.7, floor, -151.75]], high: 0.8, finish: white }),
      // Beams over the walk on the east side.
      ...[-145.9, -142.75, -139.4, -135.8].map((z) => slab({ at: [-420.6, z], faces: 0, u: [-1.35, 1.35], y: [6.45, 6.72], out: [-0.45, 0.45], finish: brown })), slab({ at: [-419.6, -139.5], faces: 90, u: [-7.5, 7.5], y: [6.3, 6.72], out: [-0.15, 0.15], finish: brown }),
      columns({ at: [-146.6, -142.75, -139.4, -135.8, -134.2].map((z): Pt => [-419.6, z]), foot: 2.4, top: 6.32, radius: 0.13, finish: white }),
      plant({ at: [-433.5, -142.3], y: 14, size: [2.6, 0.9, 2.0] }),
      steps({ at: [-447.1, -148.6], faces: "w", wide: 1.9, top: floor, landing: 0, cheeks: null, rails: null }), steps({ at: [-442.9, -152.1], faces: "n", wide: 2.2, top: floor, landing: 0, cheeks: null, rails: null }), steps({ at: [-437.2, -132.75], faces: "s", wide: 1.9, top: floor, landing: 1, cheeks: null, rails: null }),
    ],
  },
  // The porch and the walk under the beams are open, so the walls stop people and not the mapped outline.
  { footprints: ["Koenig Alumni Center"], ownWalls: true, rings: [ring(W0, E0, N0, S0), ring(-440.15, -437.0, -150.65, -149), ring(W0, -427, S0, -134.05), ring(W0, -433.9, -134.1, -132.75), ring(E0, -421.9, -147, -134), ring(-432.1, -419.35, -134.1, -131.9), ring(W0 - 0.75, W0, -140.05, -136.6)] },
);
