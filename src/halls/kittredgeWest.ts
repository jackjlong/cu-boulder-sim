import {
  balcony, beside, box, columns, curtain, glassDoors, hallSite, punched, row, scanned, storefront, type At, type FaceSpec, type Mass, type Opening, type Part, type Pt, type Row, type ScanPlane,
} from "../kit/index.ts";
import { board, kittredgeStone, paint, whiteEaves } from "./parts/kittredge.ts";

// Kittredge West, 1982, rebuilt 2013. Wings of buff and pink ashlar under tile roofs with white eaves, and two glazed
// links that hang over open passages. Roofs: laser scan, 2020. Windows and links: photographs KITW-kwest-cu (colorado.edu,
// camera to 0.2 m), west-4240 (the architect's, from the east, 0.2 m) and "Kittredge West, intersection of two wings"
// (Wikimedia Commons, 0.3 m). The survey outline runs about half a metre west of the scan, so walls stand one eave inside
// the roof edges of the scan. The west and south sides are in no photograph and repeat the same windows, which is a guess.

const floor = -5.85; // scan: the walk at the doors
const up = (y: number) => y - floor;
const LINK = -3.3; // photo: underside of the glazed links
/** Window sills of the storeys, as scene heights. */
const low = [-5, -2.25, 0.45], high = [...low, 3.15];

const dark = { kind: "sash", finish: "black", frame: 0.05 } as const;
const wide = (w = 2.9, cols = 3): Opening => punched({ w, h: 1.3, deep: 0.16, cols, stone: 0.07, stoneFinish: "black", surround: null, sill: null, fill: dark });
const small: Opening = punched({ w: 0.85, h: 1.3, deep: 0.16, surround: null, sill: null, fill: dark });
const pair: Opening = wide(1.7, 2);
const rows = (at: At, put: Opening, levels: readonly number[] = low): Row => row(levels.map(up), at, put);
const at = (axis: "x" | "z", ...list: number[]): At => beside(...list.map((v) => (axis === "x" ? [v, 0] : [0, v]) as [number, number]));
const door = glassDoors({ w: 1.9, h: 2.35, deep: 0.3, surround: null, doors: { leaf: 2.1, finish: "black" } });
/** A glazed door onto a balcony. */
const french = storefront({ w: 1.9, h: 2.15, cols: 2, deep: 0.2, stoneFinish: "black", fill: { ...dark, lights: [1, 1] } });

/** Two storeys of glass between dark posts, wide and narrow in turn, as in the courtyard photograph. */
const link = (w: number, h: number): Opening => {
  const n = Math.max(1, Math.round((w - 0.6) / 1.75));
  return curtain({ w, h, deep: 0.1, cols: [0.55, ...Array.from({ length: n }, () => [1.15, 0.55]).flat()], rows: h > 3 ? [0.45, 1.05, 0.6, 0.55, 0.45, 1.1] : [0.55, 1.2, 0.5], stone: 0.07, cross: 0.07, stoneFinish: "black", fill: { kind: "sash", finish: "black", glass: "glassOffice", frame: 0.02 } });
};

type Spec = { name: string; at: [number, number, number, number]; planes: ScanPlane[]; faces?: FaceSpec[] } & Partial<Omit<Mass, "outline" | "roof" | "faces" | "name">> & { edges?: object };
const mass = ({ name, at: [w, e, n, s], planes, edges, ...rest }: Spec): Mass => ({ name, outline: box(w, e, n, s), roof: scanned(planes, { ...whiteEaves, ...edges }), ...rest });

// Scan planes that several masses share.
const towerWest: ScanPlane = [555.74, 5.32, 643.11, 22.6, 270], towerEast: ScanPlane = [565.5, 6.41, 652.75, 22.4, 90];
const lowEast: ScanPlane = [567.15, 1.93, 634.86, 22.2, 90];
const wingSouth: ScanPlane = [585.87, 3.53, 654.84, 22.3, 180], wingNorth: ScanPlane = [595.23, 3.39, 647.24, 22.5, 0];
const southN: ScanPlane = [553.66, 6.3, 671.1, 22.5, 0], southS: ScanPlane = [554.66, 6.61, 678.21, 22.3, 180];

const masses: Mass[] = [
  // North wing.
  mass({
    name: "north pavilion", at: [550.4, 568.7, 614.1, 624.7], planes: [[557.87, 5.29, 617.11, 22.3, 270], [565.02, 3.73, 618.83, 22.4, 90]], edges: { pipes: [[1, 10.2]] },
    faces: [{ on: "e", rows: [rows(at("z", 620.1), wide())] }, { on: "n", rows: [rows(at("x", 552.9, 566.6), small)] }, { on: "w", rows: [rows(at("z", 619.6), wide())] }, { on: "s", rows: [rows(at("x", 567.7), small, [-2.25, 0.45])] }],
  }),
  mass({
    name: "north gable", at: [555.9, 564.5, 612.1, 615], planes: [[557.3, 2.97, 612.65, 21, 270], [562.82, 2.97, 612.65, 21, 90]],
    faces: [{ on: "n", rows: [row([up(-5.75), up(-3.05), up(-0.35)], at("x", 560.2), french)] }],
  }),
  mass({ name: "north nave, west slope", at: [550.4, 558, 621.2, 628.1], planes: [towerWest], faces: [{ on: "w", rows: [rows(at("z", 624.6), wide())] }, { on: "s", rows: [rows(at("x", 551.6), small)] }] }),
  mass({
    name: "north nave", at: [555.9, 563.8, 621.2, 646], planes: [towerWest, [562.05, 5.88, 632.11, 22, 90]],
    faces: [
      { on: "e", rows: [row(up(3.45), at("z", 634.6), curtain({ w: 17.4, h: 1.05, cols: 13, rows: 1, stone: 0.07, deep: 0.1, stoneFinish: "black", fill: { ...dark, frame: 0.03 } }))] },
      { on: "w", rows: [row(up(3.45), at("z", 637), curtain({ w: 14, h: 1.05, cols: 10, rows: 1, stone: 0.07, deep: 0.1, stoneFinish: "black", fill: { ...dark, frame: 0.03 } }))] },
    ],
  }),
  mass({ name: "north wing, low west side", at: [553, 557, 628, 649], planes: [[553.41, 2.55, 638.16, 20.1, 270]], edges: { over: 0.45 }, faces: [{ on: "w", rows: [rows(at("z", 632.4, 638.2, 644), wide(), [-2.25, 0.45]), rows(at("z", 644), wide(), [-5]), row(0, at("z", 634), door)] }] }),
  mass({ name: "west porch roof", at: [550.4, 553.5, 630.1, 641.3], foot: -3.66, soffit: "boarding", walls: paint, planes: [[551.3, -3.01, 634.86, 16.7, 270]], edges: { over: 0.7, overRake: 0.6 } }),
  mass({
    name: "north wing, low east side", at: [562, 566.7, 624, 646], planes: [lowEast], edges: { pipes: [[1, 14.5]] },
    faces: [{ on: "e", rows: [rows(at("z", 629.8), small), row(up(-2.1), at("z", 625.8), storefront({ w: 1.5, h: 2, cols: 2, deep: 0.45, stoneFinish: "black", fill: dark })), row(up(0.35), at("z", 625.8), storefront({ w: 1.5, h: 1.35, cols: 2, deep: 0.45, stoneFinish: "black", fill: dark })), row(0, at("z", 625.8), door), row([up(-3.05), up(-0.35)], at("z", 642.4), french), row(up(-5), at("z", 642.4), pair)] }],
  }),
  mass({
    name: "lobby", at: [562, 570, 632, 639.9], planes: [lowEast],
    faces: [
      { on: "e", rows: [row(up(-5.65), at("z", 637.55), link(4.1, 4.75)), row([up(-5.15), up(-2.2)], at("z", 633.9), small)] },
      { on: "n", rows: [row(up(-2.25), at("x", 568), small), row(0, at("x", 568.2), door)] },
    ],
  }),
  mass({ name: "entrance hood", at: [566, 568.3, 624.4, 626.7], foot: -2.95, soffit: "boarding", walls: paint, planes: [[567.2, -2.2, 625.5, 22, 90]], edges: { over: 0.3, overRake: 0.3, thick: 0.2, gutter: null } }),

  // The tall middle, where the wings meet.
  mass({ name: "lantern", at: [556.4, 562, 650.2, 656.3], foot: 5, planes: [[558.02, 7.28, 653.27, 22.1, 270], towerEast], faces: [{ on: "w", rows: [] }] }),
  mass({
    name: "tower", at: [555.9, 566.4, 644.7, 659], planes: [towerWest, towerEast],
    faces: [{ on: "e", rows: [row([up(-5.6)], at("z", 656), door)] }],
  }),
  mass({
    name: "tower head", at: [558, 568.6, 644.7, 659], foot: 2.2, soffit: "boarding", planes: [towerWest, towerEast],
    faces: [
      // Photo: a window that turns the south-east corner under the eave.
      { on: "e", rows: [row(up(3.3), at("z", 656.4), wide(3.6, 3)), rows(at("z", 649), wide(), [3.15])] },
      { on: "s", rows: [row(up(3.3), [-1.15], wide(2, 2))] },
      { on: "n", rows: [row(up(3.15), at("x", 566.9), small)] },
    ],
  }),
  mass({ name: "tower, south end", at: [555.9, 566.4, 658, 661.4], planes: [towerWest, towerEast], faces: [{ on: "s", rows: [row(0, at("x", 559.7), door)] }] }),
  mass({
    name: "tower, west slope", at: [550.4, 557, 648.3, 661.4], planes: [towerWest],
    faces: [{ on: "w", rows: [rows(at("z", 651.5, 657.5), wide(), [-0.2])] }, { on: "s", rows: [rows(at("x", 553.2), pair)] }],
  }),
  mass({ name: "west lean-to", at: [545.8, 551, 648.6, 659.1], planes: [[547, -2.12, 653.68, 21.5, 270]], faces: [{ on: "w", rows: [row(up(-4.9), at("z", 651, 656.6), wide(3.2))] }] }),

  // South link and south wing.
  mass({ name: "south link, clerestory", at: [560.2, 563.9, 660.4, 669], foot: 1.6, planes: [[563.15, 5.44, 665.51, 20.5, 90], [560.51, 5.37, 665.51, 20.2, 270]], faces: [{ on: ["e", "w"], rows: [row(up(3.4), at("z", 664.8), curtain({ w: 6, h: 1.1, cols: 5, rows: 1, stone: 0.07, deep: 0.1, stoneFinish: "black", fill: { ...dark, frame: 0.03 } }))] }] }),
  mass({
    name: "south link", at: [557.9, 566.4, 660.6, 669], foot: LINK, soffit: "concrete", walls: "limestone", planes: [[566.04, 2.37, 664.96, 21.5, 90], [558.23, 2.55, 665.11, 18.9, 270]],
    faces: [{ on: ["e", "w"], bands: [{ y: up(-2.98), high: 0.03, out: 0.015 }], rows: [row(up(-2.5), at("z", 664.8), link(6.5, 4.25))] }],
  }),
  mass({
    name: "south wing", at: [538, 568.6, 668.2, 681.9], planes: [southN, southS], edges: { pipes: [[2, 1], [2, 17]] },
    faces: [
      { on: "n", rows: [rows(at("x", 547.4, 552.6), wide(), high), rows(at("x", 567.6), small, high)] },
      { on: "s", rows: [rows(at("x", 543.4, 549.6, 563.6), wide(), high)] },
      { on: "e", rows: [rows(at("z", 671.4, 678.7), wide(), high), rows(at("z", 675.05), small, high)] },
    ],
  }),
  mass({ name: "south bay", at: [553.4, 559.6, 676.8, 684.1], planes: [[556.47, 6.65, 680.39, 22.3, 180]], faces: [{ on: "s", rows: [rows(at("x", 556.5), wide(), high)] }] }),
  mass({ name: "stair bay", at: [540.8, 543, 665.3, 669], planes: [southN], edges: { overRake: 0.6 }, faces: [{ on: "n", rows: [row(up(-5.2) + 0.55, at("x", 541.9), storefront({ w: 1.1, h: 2.2, cols: 1, deep: 0.2, fill: dark })), row(up(-0.4), at("x", 541.9), small)] }] }),
  mass({
    name: "west pavilion", at: [527.9, 539.1, 666.2, 684.1], planes: [[533.51, 6.84, 670.03, 22.4, 0], [533.36, 7, 679.52, 22.5, 180]],
    faces: [{ on: ["n", "s"], rows: [rows(at("x", 533.5), wide(), high.slice(1)), rows(at("x", 529.4, 537.4), small, high.slice(1))] }, { on: "w", rows: [rows(at("z", 667.8, 682.4), small, high.slice(1))] }],
  }),
  mass({
    name: "west gable", at: [525.9, 529, 670, 680.4], planes: [[526.33, 6.14, 672.08, 22.7, 0], [526.4, 6, 678.25, 22.1, 180]],
    faces: [{ on: "w", rows: [row([up(-3.05), up(-0.35), up(2.35)], at("z", 675.2), french)] }],
  }),

  // East link and east wing.
  mass({
    name: "east link", at: [566, 577, 646, 658.05], foot: LINK, soffit: "concrete", walls: "limestone", planes: [[572.59, 2.23, 649.1, 22.6, 0], wingSouth],
    faces: [
      { on: "s", bands: [{ y: up(-2.98), high: 0.03, out: 0.015 }], rows: [row(up(-2.5), at("x", 571.65), link(10.1, 4.25))] },
      { on: "n", bands: [{ y: up(-2.98), high: 0.03, out: 0.015 }], rows: [row(up(-2.4), at("x", 572.6), link(6.9, 2.75))] },
    ],
  }),
  mass({ name: "east wing, west end", at: [576.9, 582.4, 645.9, 658], planes: [wingNorth, wingSouth], faces: [{ on: "n", rows: [row([up(-3.05), up(-0.35)], at("x", 579.6), french), rows(at("x", 579.6), pair, [-5])] }] }),
  mass({
    name: "east wing", at: [581.5, 603, 644.8, 658], planes: [wingNorth, wingSouth], edges: { pipes: [[0, 6.3], [2, 7]] },
    faces: [{ on: "n", rows: [rows(at("x", 592.7), pair), rows(at("x", 596.6), small)] }, { on: "s", rows: [rows(at("x", 583.8, 590.3, 596.8), wide())] }],
  }),
  mass({ name: "east wing, north bay", at: [581.7, 587.8, 642.4, 650.2], planes: [[584.64, 3.85, 646.02, 22.3, 0]], faces: [{ on: "n", rows: [rows(at("x", 584.7), wide())] }] }),
  mass({ name: "north stair", at: [598.1, 603.4, 641.5, 647], planes: [wingNorth], edges: { overRake: 0.6 }, faces: [{ on: "n", rows: [row([up(-4.5), up(-1.5)], at("x", 600.15), small)] }, { on: "w", rows: [row(up(-5.05), at("z", 643.3), glassDoors({ w: 1.05, h: 2.3, surround: null, doors: { leaves: 1, leaf: 2.1, finish: "black" } }))] }] }),
  mass({
    name: "east pavilion", at: [602.3, 612.9, 642.4, 660], planes: [[607.6, 4.01, 655.96, 22.4, 180], [607.59, 4.07, 646.59, 22.5, 0]],
    faces: [{ on: ["n", "s"], rows: [rows(at("x", 606.1), wide()), rows(at("x", 610.9), small)] }, { on: "e", rows: [rows(at("z", 644.2, 658.2), small)] }],
  }),
  mass({
    name: "east gable", at: [612, 615.2, 646.1, 656.3], planes: [[614.9, 3.15, 648.14, 22.6, 0], [614.83, 3.23, 654.13, 22.6, 180]],
    faces: [{ on: "e", rows: [row([up(-5.75), up(-3.05), up(-0.35)], at("z", 651.2), french)] }],
  }),
];

const guard = (p: Pt, faces: string, y: number[], width = 3.4, deep = 1.25): Part[] => y.map((level) => balcony({ at: p, faces, y: level, wide: width, deep, finish: "concrete", guard: "rail", high: 1.05 }));

export const kittredgeWest = hallSite(
  {
    name: "Kittredge West Hall",
    floor,
    walls: kittredgeStone,
    masses,
    parts: [
      ...guard([566.7, 642.3], "e", [-3.1, -0.4], 4.4, 1.7),
      ...guard([560.2, 612.1], "n", [-3.1, -0.4]),
      ...guard([615.2, 651.2], "e", [-3.1, -0.4]),
      ...guard([525.9, 675.2], "w", [-3.1, -0.4, 2.3]),
      ...guard([579.6, 645.9], "n", [-3.1, -0.4], 3.2, 1),
      columns({ at: [[568.75, 657.5], [568.75, 646.6]], foot: floor - 0.6, top: LINK + 0.02, radius: 0.5, square: true, finish: kittredgeStone }),
      columns({ at: [[550.7, 630.6], [550.7, 635.7], [550.7, 640.8]], foot: floor - 0.6, top: -3.6, radius: 0.14, square: true, finish: "boarding" }),
      columns({ at: [[568.1, 624.95], [568.1, 626.45]], foot: floor - 0.6, top: -2.9, radius: 0.08, square: true, finish: "black" }),
      board({ at: [566.4, 661], faces: 90, y: -1.15, wide: 0.95, high: 0.36, frame: "limestone", deep: 0.03 }),
    ],
  },
  {
    footprints: [46938908],
    ownWalls: true,
    // The ground floor only, so that people can walk under both links.
    rings: ([
      [[550.4, 614.1], [555.9, 614.1], [555.9, 612.1], [564.5, 612.1], [564.5, 614.1], [568.7, 614.1], [568.7, 624.7], [566.7, 624.7], [566.7, 632], [570, 632], [570, 639.9], [566.7, 639.9], [566.4, 644.7], [566.4, 661.4], [550.4, 661.4], [550.4, 659.1], [545.8, 659.1], [545.8, 648.6], [553, 648.6], [553, 628.1], [550.4, 628.1]],
      [[525.9, 670], [527.9, 670], [527.9, 666.2], [539.1, 666.2], [540.8, 665.3], [543, 665.3], [543, 668.2], [568.6, 668.2], [568.6, 681.9], [559.6, 681.9], [559.6, 684.1], [553.4, 684.1], [553.4, 681.9], [539.1, 681.9], [539.1, 684.1], [527.9, 684.1], [527.9, 680.4], [525.9, 680.4]],
      [[576.9, 645.9], [581.7, 645.9], [581.7, 642.4], [587.8, 642.4], [587.8, 644.8], [598.1, 644.8], [598.1, 641.5], [602.3, 641.5], [602.3, 642.4], [612.9, 642.4], [612.9, 646.1], [615.2, 646.1], [615.2, 656.3], [612.9, 656.3], [612.9, 660], [602.3, 660], [602.3, 658], [576.9, 658]],
    ] as Pt[][]).map((ring) => ring.map(([x, z]) => ({ x, z }))),
  },
);
