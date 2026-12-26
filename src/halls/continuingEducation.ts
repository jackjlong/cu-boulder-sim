import {
  beside, blocks, box, even, flat, hallSite, open, punched, railing, row, serviceDoor, steps, wall,
  type FaceSpec, type Mass, type Opening, type Part, type Pt, type ScanPlane,
} from "../kit/index.ts";
import { deck, letters, sconce, slab, under } from "./parts/south.ts";

// Continuing Education Building, 1505 University Avenue, once a fraternity house: white painted brick under grey slate.
// Outline: survey, way 209345513. Roofs, dormers and chimneys: laser scan, 2020. Front on University Avenue: photograph
// CEDU-conted-cu, camera solved to about 0.3 m. It is an older picture, and nothing newer could be checked.
// GUESS: the part of the front behind the tree, and all of the west, north and east sides, which repeat the same windows.

const floor = 0; // Every height is a scene height. The street lawn is at -1.6 and the yard behind at -3.5.

const paintedBrick = blocks({ high: 0.075, long: 0.215, gap: 0.006, rough: 0.12, vary: 0.05, joint: [0.5, 0.49, 0.47], mix: [{ color: [0.62, 0.61, 0.59], share: 3 }, { color: [0.57, 0.56, 0.54], share: 1 }] });
const white = blocks({ high: 4, long: 6, gap: 0, rough: 0, vary: 0.02, joint: [0.75, 0.74, 0.71], mix: [{ color: [0.78, 0.77, 0.74], share: 1 }] });
const darkBrick = blocks({ high: 0.075, long: 0.215, gap: 0.01, rough: 0.2, vary: 0.2, joint: [0.3, 0.27, 0.25], mix: [{ color: [0.16, 0.085, 0.07], share: 3 }, { color: [0.1, 0.065, 0.06], share: 2 }] });

const cornice = { over: 0.62, overRake: 0.1, cover: "slate", edge: white, gutter: white, soffit: white, thick: 0.34 } as const;
const frieze = [{ y: 4.42, high: 0.42, out: 0.07, finish: white }] as const;
const sill = { finish: "brick", high: 0.08, horn: 0.1, out: 0.05 } as const;
/** Two white sashes side by side. */
const sashes = (w: number, h: number, lights: readonly [number, number] = [1, 2], upper?: readonly [number, number]): Opening =>
  punched({ w, h, deep: 0.12, cols: 2, stone: 0.12, stoneFinish: white, surround: null, sill, fill: { kind: "sash", frame: 0.06, finish: white, lights, ...(upper ? { upper } : {}) } });
const upstairs = sashes(1.45, 1.25), tall = sashes(1.35, 2.07, [2, 5]), small = sashes(1.35, 1.3, [2, 3]);

/** A French door under a blind white fan and an arch of brick on edge. */
const french: Opening = {
  w: 1.38, h: 2.7, head: "round", rise: 0.69, deep: 0.16, sill: null, surround: { finish: "brick", wide: 0.24, out: 0.015, stones: 15 },
  fill: { kind: "sash", frame: 0.07, finish: white, lights: [4, 4], transom: 0.7 },
};

const [west, gableW, gableE, east] = [-313.63, -299.85, -295.14, -283.11];
const low = -0.8; // the terrace
const slateAt = 8.45, highAt = 9.5;

/** A dormer with cheeks of wood shingle and a small hipped roof. */
const dormer = (name: string, w: number, e: number, n: number, s: number, eave: number, top: number, faces: readonly FaceSpec[]): Mass =>
  under(name, box(w, e, n, s), [[(w + e) / 2, eave, s, 34, 180], [w, eave, s, 34, 270], [e, eave, s, 34, 90]], {
    foot: 4.9, walls: "shingle", flatAt: top, faces, edges: { over: 0.14, overRake: 0, cover: "slate", flatCover: "slate", edge: white, gutter: null, soffit: white, thick: 0.1 } as never,
  });
const chimney = (name: string, x: number, z: number, wide: number, deep: number, foot: number, top: number): Mass =>
  ({ name, outline: box(x - wide / 2, x + wide / 2, z - deep / 2, z + deep / 2), foot, walls: paintedBrick, roof: flat({ y: top - 0.2, parapet: 0.15, coping: "concrete", copingHigh: 0.1, copingOut: 0.08, wall: 0.2 }) });

const onFront = (...x: number[]) => beside(...x.map((v): Pt => [v, -230]));
const planes = (...p: ScanPlane[]) => p;
const masses: Mass[] = [
  // The gable over the front door stands a little in front of the wall.
  under("front gable", box(gableW, gableE, -236, -229.7), planes([-297.5, 7.75, -230, 44, 270], [-297.5, 7.75, -230, 44, 90]), {
    edges: { over: 0.1, overRake: 0.14, cover: "slate", edge: white, gutter: null, soffit: white, thick: 0.16 },
    faces: [{ on: 2, rows: [
      // Panelled wood door between narrow lights, in a limestone case with a low arch.
      row(low + 0.02, onFront(-297.3), { w: 1.95, h: 2.95, head: "segment", rise: 0.28, deep: 0.42, sill: null, surround: null, fill: { kind: "sash", frame: 0.06, finish: white, lights: [5, 1], transom: 0.5 } }),
      row(3.5, onFront(-297.3), punched({ w: 1.2, h: 1.42, deep: 0.14, cols: 2, stone: 0.07, stoneFinish: white, surround: { finish: "limestone", wide: 0.24, out: 0.05 }, sill: null, fill: { kind: "sash", frame: 0.05, finish: white, lights: [2, 4] } })),
      { ...row(5.88, onFront(-297.4), { w: 0.62, h: 0.96, head: "round", rise: 0.31, deep: 0.2, sill: null, surround: { finish: "brick", wide: 0.13, out: 0.02 }, fill: { kind: "sash", frame: 0.06, finish: white, lights: [1, 1] } }) },
    ] }],
  }),
  under("east wing", box(-300.4, east, -240.35, -231.31), planes([-288.45, 6.42, -232.83, 40.3, 180], [-292.66, 7.66, -239.07, 40, 0], [-284.3, 6.1, -235, 42, 90]), {
    flatAt: slateAt, edges: cornice, bands: frieze,
    faces: [
      { on: 2, rows: [row(3.18, onFront(-292.6, -288.6, -284.85), upstairs), row(low + 0.02, onFront(-292.6, -288.6, -284.8), french)] },
      { on: 1, rows: [row(3.18, even(2), upstairs), row(0.1, even(2), small)] }, { on: 0, rows: [row(3.18, even(4, 1.5, 6), upstairs), row(-0.2, even(4, 1.5, 6), small)] },
    ],
  }),
  under("back stair", box(-289.2, -283.4, -242.65, -238), planes([-286, 7.15, -242.65, 34, 0], [-289.2, 7.15, -240, 34, 270], [-283.4, 7.15, -240, 34, 90]), {
    flatAt: 8.3, edges: { ...cornice, over: 0.2, thick: 0.16 }, faces: [{ on: 0, rows: [row(4.6, even(2), upstairs), row(1, even(2), small), row(-3.4, [1.4], serviceDoor())] }],
  }),
  dormer("dormer 1", -293.95, -291.7, -235.5, -230.5, 7.15, 8.1, [{ on: 2, rows: [row(5.62, (l) => [l / 2], { ...sashes(1.65, 1.22), sill: null })] }]),
  dormer("dormer 2", -289.95, -287.7, -235.5, -230.5, 7.15, 8.1, [{ on: 2, rows: [row(5.62, (l) => [l / 2], { ...sashes(1.65, 1.22), sill: null })] }]),
  under("south-west wing", box(west, gableW, -241, -230.2), planes([-308, 6.42, -231.5, 42, 180], [-311.5, 6.2, -238, 40, 270]), {
    flatAt: highAt, edges: { ...cornice, over: 0.5 }, bands: frieze,
    faces: [
      { on: 2, rows: [row(2.34, onFront(-301.65, -304.9, -308.3, -311.6), tall), row(-0.5, onFront(-301.65, -304.9, -308.3, -311.6), small)] },
      { on: 3, rows: [row(2.6, even(3), upstairs), row(-0.4, even(3), small)] },
    ],
  }),
  dormer("wide dormer", -307.3, -299.95, -235.5, -230.6, 7.2, 8.6, [{ on: 2, rows: [row(5.55, [1.25, 3.67, 6.1], { ...sashes(1.5, 1.35), sill: null })] }]),
  under("west dormer", box(-313.1, -308.5, -236.9, -233.6), planes([-313.1, 7.3, -235, 34, 270], [-311, 7.3, -236.9, 34, 0], [-311, 7.3, -233.6, 34, 180]), {
    foot: 4.9, walls: "shingle", edges: { over: 0.14, overRake: 0, cover: "slate", edge: white, gutter: null, soffit: white, thick: 0.1 }, faces: [{ on: 3, rows: [row(5.65, (l) => [l / 2], { ...sashes(1.65, 1.22), sill: null })] }],
  }),
  { name: "roof house", outline: box(-311, -308.2, -240.4, -237.6), foot: 5, walls: "shingle", roof: flat({ y: 9.3, parapet: 0.1, coping: "metal" }) },
  under("middle wing", box(-309.6, -300.1, -252.7, -240.5), planes([-308.46, 8.35, -245.45, 43.5, 270], [-301.96, 7.92, -249.42, 42.8, 90]), {
    flatAt: highAt, edges: { ...cornice, over: 0.45 }, faces: [{ on: 1, rows: [row(3.6, [2.2], upstairs), row(0.4, [2.2], small), row(-2.6, [2.2], small)] }, { on: 3, rows: [row(5.1, [3, 6.4], { ...upstairs, h: 1.6 })] }],
  }),
  { name: "west balcony", outline: box(-312.35, -309, -249.4, -240.7), roof: flat({ y: 5.05, parapet: 0.95, coping: "concrete", wall: 0.25 }), faces: [{ on: 3, rows: [row(2.6, even(2), upstairs), row(-0.4, even(2), small)] }] },
  under("north wing", box(west, gableW - 0.2, -256.51, -249.1), planes([-306.5, 7.6, -255, 44.6, 0], [-311.52, 7.62, -251.11, 44.6, 180], [-301.96, 7.92, -249.42, 42.8, 90]), {
    flatAt: highAt, edges: { ...cornice, over: 0.4, thick: 0.2 },
    faces: [
      { on: 0, rows: [row(3.6, even(4), upstairs), row(0.4, even(4), small), row(-2.6, even(4), small)] }, { on: 1, rows: [row(3.6, even(2), upstairs), row(0.4, even(2), small)] },
      { on: 3, rows: [row(3.6, even(2), upstairs), row(0.4, even(2), small)] },
    ],
  }),
  chimney("east chimney", -283.05, -235.3, 1.9, 2.0, -3.5, 9.85), chimney("middle chimney", -297.75, -240.1, 2.2, 0.95, -3.8, 9.95), chimney("inner chimney", -300.5, -245.1, 1.5, 1.7, -3.8, 10.2),
];

const door = -297.3, front = -229.7;
const golden = [0.95, 1.35, 0.9] as const;
/** Limestone case of the front door, with a balcony ledge, two urns and three Greek letters. */
const doorcase: Part[] = [
  ...[-1, 1].map((d) => slab({ at: [door + d * 1.29, front], faces: "s", wide: 0.62, y: [-1.2, 2.62], deep: 0.12, finish: "limestone" })),
  slab({ at: [door, front], faces: "s", wide: 1.96, y: [2.16, 2.62], deep: 0.12, finish: "limestone" }),
  slab({ at: [door, front], faces: "s", wide: 3.45, y: [2.62, 2.78], deep: 0.32, finish: "limestone" }),
  slab({ at: [door, front], faces: "s", wide: 3.2, y: [2.78, 3.0], deep: 0.2, finish: "limestone" }),
  ...[-1, 1].map((d) => slab({ at: [door + d * 1.3, front], faces: "s", wide: 0.5, y: [3.0, 3.42], deep: 0.24, finish: "limestone" })),
  slab({ at: [door, front], faces: "s", wide: 2.1, y: [3.0, 3.36], deep: 0.12, finish: "limestone" }),
  ...[-1, 1].flatMap((d) => [
    slab({ at: [door + d * 1.3, front + 0.04], faces: "s", wide: 0.16, y: [3.42, 3.56], deep: 0.16, finish: "limestone", far: false }),
    slab({ at: [door + d * 1.3, front + 0.01], faces: "s", wide: 0.32, y: [3.56, 3.92], deep: 0.24, finish: "limestone", far: false }),
  ]),
  slab({ at: [door, front - 0.38], faces: "s", wide: 0.98, y: [low + 0.02, 1.62], deep: 0.1, finish: "wood", tone: golden }),
  ...[-0.22, 0.22].flatMap((d) => [[-0.62, 0.1], [0.24, 0.98], [1.1, 1.48]].map(([y0, y1]) => slab({ at: [door + d, front - 0.28], faces: "s", wide: 0.3, y: [y0, y1], deep: 0.025, finish: "wood", tone: golden, far: false }))),
  letters({ text: "\u0394 T \u0394", at: [door, front + 0.12], faces: "s", y: 2.26, high: 0.24, finish: "dark" }),
];

/** The white cornice turns the corner on to the gable for half a metre. */
const returns: Part[] = [gableW + 0.2, gableE - 0.2].flatMap((x) => [
  slab({ at: [x, front], faces: "s", wide: 0.95, y: [4.86, 5.3], deep: 0.55, finish: white }), slab({ at: [x, front], faces: "s", wide: 0.6, y: [4.45, 4.86], deep: 0.16, finish: white }),
]);

/** A course of brick on edge under the slopes of the gable. */
const rake: Part = ({ sink }) => {
  const z = front + 0.012, t = Math.tan((44 * Math.PI) / 180), top = 7.52;
  for (const d of [-1, 1]) {
    const p = (u: number, drop: number): [number, number, number] => [-297.5 + d * u, top - u * t - drop, z];
    const face = [p(0, 0.22), p(2.1, 0.22), p(2.1, 0), p(0, 0)];
    sink.face("brick", d > 0 ? face : face.reverse(), [0, 0, 1]);
  }
};

const edge = -227.6; // face of the terrace wall
const terrace: Part[] = [
  deck({ patches: [[[-306.5, low, edge - 0.3], [-291.4, low, edge - 0.3], [-291.4, low, -231.4], [-306.5, low, -231.4]]], finish: "concrete", skirt: "concrete" }),
  // Dark brick piers under one long stone, with lower stones between them.
  wall({ from: [-306.5, edge], to: [-293.7, edge], thick: 0.34, top: -0.66, foot: -2.2, finish: darkBrick, cap: "buff" }),
  slab({ at: [-300.1, edge - 0.23], faces: "s", wide: 13, y: [-0.24, -0.12], deep: 0.46, finish: "buff", stops: true }),
  ...Array.from({ length: 7 }, (_, i) => slab({ at: [-306.2 + i * 2.033, edge - 0.19], faces: "s", wide: 0.6, y: [-0.7, -0.24], deep: 0.38, finish: darkBrick })),
  steps({ at: [-292.4, edge - 0.3], faces: "s", wide: 2.1, top: low, bottom: -1.62, landing: 0.02, tread: 0.32, finish: "concrete", cheeks: null, rails: "sides" }),
  // Each of the two garden doors to the east has its own steps.
  ...[-288.6, -284.8].map((x) => steps({ at: [x, -231.31], faces: "s", wide: 1.7, top: low, bottom: -1.62, landing: 0.9, tread: 0.3, finish: "concrete", cheeks: null, rails: "sides" })),
  wall({ from: [-290.9, edge], to: [-283.1, edge], thick: 0.35, top: -1.05, foot: -2.4, finish: darkBrick, cap: "buff" }),
];

export const continuingEducation = hallSite(
  {
    name: "Continuing Education Building", floor, walls: paintedBrick, masses,
    parts: [
      ...doorcase, ...returns, rake, ...terrace,
      sconce({ at: [[-299.35, front], [-295.6, front]], faces: "s", y: 1.45, high: 0.8 }), sconce({ at: [[-290.6, -231.31], [-286.7, -231.31]], faces: "s", y: 1.3, high: 0.7 }),
      railing({ path: [[-312.2, 6.0, -249.2], [-312.2, 6.0, -240.9]], high: 0.35 }),
    ],
  },
  { footprints: ["Continuing Education Building"] },
);
