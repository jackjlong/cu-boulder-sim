import {
  beside, box, columns, curtain, flat, glassDoors, hallSite, lamp, panel, punched, railing, row, scanned, steps, storefront, type At, type FaceSpec, type Mass, type Opening, type Part, type Pt, type Row, type ScanPlane,
} from "../kit/index.ts";
import { blinds, board, centralStone, ladderRail, paint, slab, slopeWall, whiteEaves } from "./parts/kittredge.ts";

// Kittredge Central, 2013. Rose and tan ashlar under tile roofs, a stair tower, and a glazed bridge over the walk between
// the two halves. Roofs and terraces: laser scan, 2020. West side: "Kittredge Central Hall" (Wikimedia Commons, 2025, camera
// to 0.2 m), and the architect's front, terrace and walk pictures (0.3 m). The north, east and south sides are in no
// photograph: they repeat the windows of the west side and of the walk, which is a guess.

const floor = -8.45; // scan: the walk between the halves. The west path is at -7.8.
const up = (y: number) => y - floor;
const TERRACE = -4.15, SEAT = -6.45;

const dark = { kind: "sash", finish: "black", frame: 0.05 } as const;
const cut = (w: number, h: number, lights: [number, number] = [2, 2]): Opening => punched({ w, h, deep: 0.18, surround: null, sill: { high: 0.1 }, fill: { ...dark, lights } });
const stone = (w: number, h: number): Opening => panel({ w, h, deep: 0.03, fill: { kind: "blind", finish: "limestone" } });
const at = (axis: "x" | "z", ...list: number[]): At => beside(...list.map((v) => (axis === "x" ? [v, 0] : [0, v]) as [number, number]));
/** Two storeys of windows with a limestone panel between them. Photo: heads at 4.5 and 1.4. */
const stack = (where: At, w: number, lights: [number, number] = [2, 2]): Row[] => [row(up(2.6), where, cut(w, 1.9, lights)), row(up(1.42), where, stone(w, 1.08)), row(up(-0.5), where, cut(w, 1.88, lights))];
/** The third storey down, and the ground storey. */
const lower = (where: At, w: number): Row[] => [row(up(-3.45), where, cut(w, 1.65)), row(up(-6.75), where, cut(w, 1.7))];
const slim = (h = 1.9) => cut(0.85, h, [1, 1]);
/** The lower halves have three storeys. Heads from the tower's south part: 1.47, -1.57 and -4.6. */
const three = (where: At, put: (h: number) => Opening = slim): Row[] => [row(up(-0.4), where, put(1.85)), row(up(-3.5), where, put(1.9)), row(up(-6.9), where, put(2.2))];
const wide = (h: number) => cut(1.72, h, [2, 2]);
const doors = (w = 1.9, h = 2.4) => glassDoors({ w, h, deep: 0.3, surround: null, doors: { leaf: 2.15, finish: "black" } });
const tallGlass = (w: number, h: number, cols = 1): Opening => storefront({ w, h, cols, rows: [0.62, 0.38], deep: 0.25, stoneFinish: "black", fill: { ...dark, lights: [1, 1] } });
/** Tall windows in a limestone frame on the walk and on the west pavilion. */
const framed = (w: number, h: number, cols: number): Opening => storefront({ w, h, cols, stone: 0.3, deep: 0.22, surround: { finish: "limestone", wide: 0.28, out: 0.04, foot: true }, stoneFinish: "limestone", fill: { ...dark, lights: [1, 1], transom: 0.24 } });

type Spec = { name: string; at: [number, number, number, number]; planes: ScanPlane[]; faces?: FaceSpec[]; edges?: object } & Partial<Omit<Mass, "outline" | "roof" | "faces" | "name">>;
const mass = ({ name, at: [w, e, n, s], planes, edges, ...rest }: Spec): Mass => ({ name, outline: box(w, e, n, s), roof: scanned(planes, { ...whiteEaves, ...edges }), ...rest });

// Scan planes that several masses share.
const mainS: ScanPlane = [656.14, 6.8, 622.87, 22.5, 180], mainN: ScanPlane = [654.33, 7.89, 615.41, 22.5, 0];
const towerW: ScanPlane = [631.94, 12.52, 649.23, 21.4, 270], towerE: ScanPlane = [636.71, 12.38, 649, 21.4, 90];
const midN: ScanPlane = [664.08, 3.34, 651.76, 22.6, 0], midS: ScanPlane = [661.54, 3.6, 659.52, 22.5, 180];
const westW: ScanPlane = [636.85, 3.59, 668.97, 22.4, 270], westE: ScanPlane = [644.42, 3.45, 671.94, 22.5, 90];
const blockN: ScanPlane = [685.5, 0.81, 622.29, 22.6, 0], blockS: ScanPlane = [683.68, 0.49, 631.49, 22.5, 180];
const eastW: ScanPlane = [670.67, 3.31, 672.33, 22.4, 270];
const southN: ScanPlane = [641.37, 3.44, 684.14, 22.5, 0], southS: ScanPlane = [641.24, 3.36, 692.3, 22.4, 180];

const loft = storefront({ w: 4.05, h: 1.75, cols: 4, deep: 0.35, stoneFinish: "black", fill: { ...dark, glass: "glassOffice", lights: [1, 1] } });
const niche = (w: number): Opening => storefront({ w, h: 6, cols: 1, rows: [0.42, 0.29, 0.29], deep: 1.1, stoneFinish: "black", surround: null, lintel: { finish: "limestone", high: 0.3, out: 0.05, horn: 0.2 }, fill: { ...dark, lights: [1, 1] } });

/** Photo: seven lights of the bridge with a frosted panel beside each. */
const BRIDGE = [633.93, 635.62, 637.32, 639.02, 640.72, 642.42, 644.12];
const bridgeRows: Row[] = [
  row(up(-0.68), at("z", ...BRIDGE), punched({ w: 1.1, h: 1.72, rows: [0.27, 0.73], stone: 0.07, cross: 0.07, stoneFinish: "black", deep: 0.12, surround: null, sill: null, fill: { ...dark, lights: [1, 1] } })),
  row(up(-0.68), at("z", ...BRIDGE.slice(1).map((z) => z - 0.85)), punched({ w: 0.52, h: 1.72, deep: 0.06, surround: null, sill: null, fill: { kind: "blind", finish: blinds } })),
];

const masses: Mass[] = [
  // North half, four storeys on the street side.
  mass({
    name: "west gable", at: [627.4, 634, 617.5, 625.55], planes: [[627, 6.3, 618.25, 22.5, 0], mainS], edges: { pipes: [[2, 4.0]] },
    faces: [
      { on: "w", rows: [row([up(3.4), up(0.45)], at("z", 619.25), cut(0.72, 1.45, [1, 1])), row(up(2.9), at("z", 622.3), cut(2.4, 2.12, [3, 2])), row(up(1.76), at("z", 622.3), stone(2.4, 1.06)), row(up(-0.35), at("z", 622.3), cut(2.4, 2.03, [3, 2]))] },
      { on: "s", rows: [row(up(2.52), at("x", 629.35), cut(2.4, 2.0, [3, 2])), row(up(1.4), at("x", 629.35), stone(2.4, 1.05)), row(up(-0.72), at("x", 629.35), cut(2.4, 2.06, [3, 2])), row(up(TERRACE), at("x", 628.7, 630.1), glassDoors({ w: 1.02, h: 2.35, surround: null, doors: { leaves: 1, leaf: 2.15, finish: "black" } }))] },
    ],
  }),
  mass({
    name: "south-west block", at: [631.9, 644.25, 620, 632.55], planes: [[635.39, 6.48, 628.15, 22.5, 270], [640.73, 6.46, 628.12, 22.4, 90]], edges: { pipes: [[3, 0.35], [1, 10.8]] },
    faces: [
      { on: "w", rows: [...stack(at("z", 628.3, 631.5), 1.18), row(up(TERRACE), at("z", 628.42), doors(1.4, 2.35)), row(up(-3.45), at("z", 631.6), cut(1.44, 1.68, [2, 1]))] },
      { on: "s", rows: [row(up(2.6), at("x", 634.6), cut(1.05, 1.8)), row([up(2.6), up(-0.5)], at("x", 642.6), slim()), row(up(-7.75), at("x", 633.6, 635.4, 637.2), tallGlass(1.0, 3.6))] },
      { on: "e", rows: stack(at("z", 629.6), 1.18) },
    ],
  }),
  mass({
    name: "north wing, west end", at: [629.3, 637, 611.35, 625.4], planes: [[631.9, 6.45, 614.75, 22.5, 0], mainS],
    faces: [{ on: "n", rows: stack(at("x", 632.2, 635.1), 1.18) }],
  }),
  mass({
    name: "north wing", at: [635.9, 672, 614.4, 627.25], planes: [mainN, mainS], edges: { over: 0.65, pipes: [[2, 1.2], [2, 13]] },
    faces: [
      { on: "n", rows: [row(up(6.2), at("x", 641, 645, 649, 653, 657, 661), curtain({ w: 1.9, h: 0.62, cols: 2, rows: 1, stone: 0.07, deep: 0.1, stoneFinish: "black", fill: { ...dark, frame: 0.03 } }))] },
      { on: "s", rows: [row([up(2.6), up(-0.05)], at("x", 647.4, 650.1, 652.8, 655.5, 658.2, 660.9, 663.6, 666.3, 669), slim(1.65))] },
    ],
  }),
  mass({
    name: "north wing, low roof", at: [636, 665.5, 611.35, 616], planes: [[651.35, 5.23, 611.88, 21, 0]], edges: { pipes: [[0, 1], [0, 28.5]] },
    faces: [{ on: "n", rows: [...stack(at("x", 640, 644.2, 648.4, 652.6, 656.8, 661), 1.7), ...lower(at("x", 640, 644.2, 648.4, 656.8, 661), 1.7).slice(0, 1)] }],
  }),
  mass({ name: "north bay", at: [664.6, 670.2, 611.35, 618], planes: [mainN], faces: [{ on: "n", rows: [...stack(at("x", 667.4), 1.7), row(up(-4.16), at("x", 667.4), doors())] }] }),
  mass({
    name: "north wing, east end", at: [670, 682.15, 611.35, 617.3], planes: [[676.61, 6.4, 614.79, 22.5, 0], mainS],
    faces: [
      { on: "n", rows: [...stack(at("x", 673.4, 678.6), 1.7), row(up(-3.45), at("x", 673.4, 678.6), cut(1.7, 1.65))] },
      { on: "e", rows: [row([up(3), up(-0.1)], at("z", 614.6), slim())] },
    ],
  }),
  // Scan: south of there the wall steps in, with a lower roof in the corner.
  mass({ name: "north wing, east end, south half", at: [670, 680.7, 616, 627.25], planes: [[676.61, 6.4, 614.79, 22.5, 0], mainS], faces: [{ on: "s", rows: [row([up(2.6)], at("x", 671.7, 674.4), slim(1.65))] }] }),
  mass({ name: "north wing, corner roof", at: [679.5, 681.8, 616.5, 622], planes: [[682, 5.42, 620.5, 18, 180]] }),
  mass({
    name: "west pavilion", at: [621.5, 629.5, 609.55, 621.4], planes: [[625.56, -0.6, 611.71, 22.3, 0], [623.6, -0.47, 620.11, 22.4, 180]],
    faces: [
      { on: "w", rows: [row(up(-4.35), at("z", 612.8, 618), framed(2.2, 2.75, 2)), row(up(-5.1), at("z", 612.8, 618), stone(2.7, 0.45)), row(up(-6.25), at("z", 612.8, 618), storefront({ w: 2.2, h: 0.85, cols: 3, stone: 0.14, deep: 0.2, stoneFinish: "limestone", surround: { finish: "limestone", wide: 0.28, foot: true, out: 0.04 }, fill: { ...dark, lights: [1, 1] } }))] },
      { on: "n", rows: [row(up(-4.3), at("x", 624.4), framed(2.2, 2.4, 2))] },
      { on: "s", rows: [row(up(TERRACE), at("x", 623.6, 625.4), glassDoors({ w: 1.1, h: 2.25, surround: null, doors: { leaves: 1, leaf: 2.1, finish: "black" } }))] },
    ],
  }),
  // Its roof reaches over the terrace.
  mass({ name: "terrace porch", at: [621.5, 629, 621, 622.5], foot: -1.72, soffit: "boarding", walls: paint, planes: [[623.6, -0.47, 620.11, 22.4, 180]], edges: { pipes: [[3, 0.5]] } }),

  // Dining hall between the wing and the walk.
  mass({
    name: "east block", at: [679.3, 689, 625.4, 636.4], planes: [blockN, blockS],
    faces: [
      { on: "s", rows: [row(up(-8.2), at("x", 681, 686.4), framed(2.4, 4.6, 2)), row(0, at("x", 683.7), doors())] },
      { on: "e", rows: [row(up(-7.4), at("z", 628, 632.6), framed(2.2, 4.4, 2))] },
    ],
  }),
  mass({
    name: "east block, north end", at: [679.3, 687.6, 618.5, 626.4], planes: [blockN, blockS],
    faces: [{ on: "e", rows: [row(up(-7.4), at("z", 622), framed(2.2, 4.4, 2))] }, { on: "n", rows: [row(up(-4.2), at("x", 685.4), framed(2, 2.4, 2))] }],
  }),
  mass({ name: "step shed", at: [676.1, 680, 626, 636.05], planes: [[676.5, -2.4, 632.25, 22.5, 180]], faces: [{ on: "s", rows: [row(0, at("x", 677.2), doors(1.7))] }] }),
  mass({
    name: "dining, upper roof", at: [644.6, 677, 626, 630.05], planes: [[667.38, -1.85, 630.48, 22.5, 180]], edges: { over: 0.7 },
    faces: [{ on: "s", rows: [row(up(-3.3), at("x", 663, 665.6, 668.2, 670.8, 673.4), curtain({ w: 1.9, h: 0.72, cols: 2, rows: 1, stone: 0.07, deep: 0.1, stoneFinish: "black", fill: { ...dark, frame: 0.03 } }))] }],
  }),
  mass({
    name: "dining, lower roof", at: [660.6, 676.4, 629, 633.05], planes: [[668.13, -5.09, 632.49, 21.6, 180]],
    faces: [{ on: "s", rows: [row(up(-8.2), at("x", 663.4, 667.2, 671), framed(2.4, 2.35, 2)), row(0, at("x", 674.3), doors(1.7, 2.35))] }],
  }),
  mass({ name: "terrace shed", at: [644.2, 650.6, 626, 633.2], planes: [[648.33, -0.72, 630.84, 22.3, 180]], edges: { over: 0.9 }, faces: [{ on: "s", rows: [row(up(-4.1), at("x", 647.4), storefront({ w: 3.4, h: 2.1, cols: 3, deep: 0.2, stoneFinish: "black", fill: { ...dark, lights: [1, 1] } }))] }] }),
  {
    // Scan: a walled roof terrace at -4.15 with its parapet at -3.5.
    name: "roof terrace", outline: box(641.8, 659.4, 628, 635.6), roof: flat({ y: -4.15, parapet: 0.62, wall: 0.45, copingHigh: 0.14, copingOut: 0.06, cover: "concrete", coping: "limestone" }),
    faces: [{ on: "s", rows: [row(up(-8.15), at("x", 645, 649.6, 654.2), framed(2.9, 3.35, 3))] }, { on: "w", rows: [row(up(-8.15), at("z", 634), framed(1.3, 3.35, 1))] }],
  },
  {
    name: "court porch", outline: box(658.4, 661.3, 629, 636.2), roof: flat({ y: -3.3, parapet: 0.12, wall: 0.4, copingHigh: 0.16, copingOut: 0.07, cover: "concrete", coping: "limestone" }),
    faces: [{ on: "s", rows: [row(0, at("x", 659.85), storefront({ w: 1.5, h: 3.3, cols: 1, rows: [0.7, 0.3], deep: 1, stoneFinish: "black", lintel: { finish: "limestone", high: 0.3, out: 0.05, horn: 0.2 }, fill: { ...dark, lights: [1, 1] } }))] }],
  },

  // The bridge and the tower.
  mass({
    name: "bridge", at: [632.9, 641.2, 631, 648], foot: -1.86, soffit: "boarding", walls: "limestone", planes: [[635.31, 2.91, 639.79, 22.4, 270], [639.62, 3.39, 639.41, 21.4, 90]], edges: { over: 0.6, tails: 0 },
    faces: [{ on: ["w", "e"], walls: "black", bases: [{ to: up(-0.72), finish: "limestone" }], bands: [{ y: up(-1.28), high: 0.025, out: 0.012 }], rows: bridgeRows }],
  }),
  mass({
    name: "tower", at: [630.35, 638.7, 646.65, 651.8], planes: [towerW, towerE], edges: { tails: 0.85, pipes: [[3, 0.15]] },
    faces: [
      { on: "w", rows: [row(up(9.05), at("z", 648.95), loft), row(up(2.4), at("z", 647.9), panel({ w: 1.8, h: 5.58, deep: 0.03, fill: { kind: "blind", finish: "limestone" } })), row(up(-0.55), at("z", 647.85), cut(1.8, 2.02)), row(up(-7.85), at("z", 647.85), niche(2))] },
      { on: "e", rows: [row(up(9.05), at("z", 648.95), loft), row(up(7.05), at("z", 648.95), panel({ w: 1.8, h: 1.2, deep: 0.03, fill: { kind: "blind", finish: "limestone" } }))] },
      { on: "n", rows: [row(up(8.9), at("x", 633.1), cut(0.5, 2, [1, 1])), row(up(-7.85), at("x", 631.75), niche(1.35)), row(up(-7.7), at("x", 635.2, 637.2), tallGlass(0.9, 3.6))] },
      { on: "s", rows: [row(up(8.9), at("x", 635.4), cut(0.5, 2, [1, 1]))] },
    ],
  }),
  {
    name: "tower wing", outline: [[638, 646.15], [644.6, 646.15], [644.6, 658.4], [630.55, 658.4], [630.55, 651.75], [638, 651.75]],
    roof: scanned([[633.4, 5.04, 655.71, 22.7, 270], [641.36, 4.75, 650.67, 22.6, 90]], { ...whiteEaves, pipes: [[3, 0.2]] }),
    faces: [
      { on: 3, rows: [row([up(-0.55), up(-3.57), up(-6.6)], at("z", 652.8), cut(1.75, 2.02)), row([up(1.42), up(-1.62), up(-4.77)], at("z", 656.9), cut(0.6, 1.2, [1, 1]))] },
      { on: 0, rows: [row(up(-7.7), at("x", 640.4, 642.6), tallGlass(1.2, 3.6))] },
      { on: 1, rows: [row([up(-0.4), up(-3.5)], at("z", 647.3), slim(1.7))] },
    ],
  },

  // South half, three storeys around a court that opens to the south.
  mass({
    name: "middle wing", at: [642, 679, 648.5, 664], planes: [midN, midS], edges: { pipes: [[0, 4], [0, 35], [2, 5]] },
    faces: [
      { on: "n", rows: [row([up(-0.4), up(-3.5)], at("x", ...Array.from({ length: 12 }, (_, i) => 647.4 + i * 2.65)), slim(1.85)), row(up(-7.95), at("x", 648, 651.6, 655.2, 662.4, 666, 669.6, 673.2, 676.6), tallGlass(1.2, 2.9)), row(0, at("x", 658.8), doors(1.9, 2.9))] },
      { on: "s", rows: [...three(at("x", 650.6, 653.4, 656.2, 659, 661.8, 664.6)).slice(0, 2), row(up(-6.9), at("x", 650.6, 653.4, 656.2, 664.6), slim(2.2)), row(0, at("x", 660.8), doors())] },
    ],
  }),
  mass({
    name: "middle wing, east end", at: [678, 683.95, 649.75, 658.6], planes: [midN, midS],
    faces: [{ on: "e", rows: [row([up(-0.4), up(-3.5)], at("z", 652.4), wide(1.85)), row(up(-6.9), at("z", 652), wide(2.2)), row(0, at("z", 655.6), doors())] }, { on: "n", rows: three(at("x", 681.2)) }],
  }),
  mass({
    name: "west wing", at: [632.4, 648.15, 656, 679.4], planes: [westW, westE], edges: { pipes: [[3, 6], [1, 12]] },
    faces: [
      { on: "w", rows: [row([up(-0.4), up(-3.5)], at("z", 660.4, 663.2, 666, 668.8, 671.6, 674.4, 677.2), slim(1.7)), row(up(-6.7), at("z", 669.4, 672, 674.6, 677.2), slim(1.8)), row(up(-7.05), at("z", 662.2), doors())] },
      { on: "e", rows: three(at("z", 666.4, 669.2, 672, 674.8, 677.6)) },
    ],
  }),
  // Scan: from here its west slope lies 0.6 m lower, down to the south wing.
  mass({ name: "west wing, south end", at: [632.4, 648.15, 678.6, 688], planes: [[638, 3.48, 682, 22.4, 270], westE] }),
  // Scan and photo: a tiled hood over the west door.
  mass({ name: "west hood", at: [630.6, 632.5, 660.4, 666.2], foot: -4.8, soffit: "boarding", walls: paint, planes: [[631, -4.6, 663, 22, 270]], edges: { over: 0.35, overRake: 0.35, thick: 0.2, gutter: null } }),
  mass({
    name: "east wing", at: [667.3, 682.95, 666.1, 683.4], planes: [eastW, [678.87, 3.45, 675.05, 22.4, 90]], edges: { pipes: [[1, 8], [3, 8]] },
    faces: [
      { on: "w", rows: three(at("z", 666.6, 669.4, 672.2, 675, 677.8, 680.6)) },
      { on: "e", rows: three(at("z", 669.4, 672.2, 675, 677.8, 680.6)) },
      { on: "s", rows: [row([up(-0.4), up(-3.5)], at("x", 671.4), wide(1.85))] },
    ],
  }),
  mass({ name: "east wing, south end", at: [673.9, 682.95, 682.5, 684.6], planes: [[675, 2.72, 684.5, 22.7, 270], [678.87, 3.45, 675.05, 22.4, 90]], faces: [{ on: "s", rows: [row(up(-0.55), at("x", 678.2), wide(1.85))] }] }),
  // Scan: north of z 665.6 the east slope is 0.6 m lower, and the middle wing's south slope runs on over the corner.
  mass({
    name: "east wing, north end", at: [667.3, 682.4, 655, 666.8], planes: [eastW, [677, 3.68, 662, 22.4, 90]],
    faces: [{ on: "e", rows: [row(up(-0.55), at("z", 661, 663.8), slim(1.4)), ...three(at("z", 661, 663.8)).slice(1)] }],
  }),
  mass({ name: "middle wing, south-east corner", at: [677, 682.4, 657, 663.7], planes: [midS] }),
  mass({
    name: "south-east porch", at: [674.2, 683.5, 683, 692.6], planes: [[676.62, -4.25, 689.11, 22.3, 270], [681.67, -3.88, 688.98, 22.4, 90]],
    faces: [{ on: "s", rows: [row(0, at("x", 678.8), doors()), row(up(-7.6), at("x", 676.1, 681.5), cut(1.2, 1.6, [2, 1]))] }, { on: ["e", "w"], rows: [row(up(-7.6), at("z", 687.2, 690.2), cut(1.2, 1.6, [2, 1]))] }],
  }),
  mass({
    name: "south wing", at: [628.6, 655.4, 680.3, 696], planes: [southN, southS], edges: { pipes: [[2, 2], [2, 14]] },
    faces: [
      { on: "s", rows: three(at("x", 631.4, 635.6, 639.8, 644, 648.2, 652.4), wide) },
      { on: "n", rows: three(at("x", 650.6, 654.2)) },
      { on: "e", rows: three(at("z", 693.4)) },
      { on: "w", rows: [row([up(-0.4), up(-3.5)], at("z", 681.6), slim(1.7))] },
    ],
  }),
  // Scan: a lower piece along its east end.
  mass({ name: "south wing, east end", at: [654, 656.9, 680.3, 690.9], planes: [southN, [656.7, 2.78, 688, 22.4, 180]], faces: [{ on: "e", rows: [...three(at("z", 684)), row(up(-7.4), at("z", 688), doors())] }] }),
  mass({ name: "south wing, west end", at: [626.15, 630, 689.5, 694.4], planes: [southN, southS], faces: [{ on: "w", rows: [row([up(-0.4), up(-3.5)], at("z", 691.9), wide(1.85))] }] }),
];

// The terrace in front of the west gables, its stair, and the stone seats at its foot. Photo and scan.
const wallTop = -3.4;
const terrace: Part[] = [
  slab({ outline: [[621.05, 621.2], [628, 621.2], [628, 627.65], [621.05, 627.65]], top: TERRACE, finish: centralStone }),
  slab({ outline: [[627.9, 625.4], [631.7, 625.4], [631.7, 629.75], [629.2, 629.75], [629.2, 627.65], [627.9, 627.65]], top: TERRACE, finish: centralStone }),
  slopeWall({ path: [[621.25, wallTop, 621.3], [621.25, wallTop, 627.5], [629.2, wallTop, 627.5]], thick: 0.4, finish: centralStone }),
  railing({ path: [[621.25, wallTop, 621.4], [621.25, wallTop, 627.5], [629.1, wallTop, 627.5]], high: 0.36, gap: 0.12, finish: "black", stops: false }),
  // Three small lights in one limestone frame, on the south face.
  ({ sink }) => {
    const face = (finish: "limestone" | "dark", x0: number, x1: number, y0: number, y1: number, z: number) => sink.face(finish, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [0, 0, 1]);
    face("limestone", 622.55, 625.05, -6.3, -5.02, 627.73);
    if (sink.far) return;
    for (const x of [622.72, 623.5, 624.28]) face("dark", x, x + 0.6, -6.18, -5.3, 627.74);
  },
  // Upper flight along the terrace wall, then a landing, then the lower flight to the path.
  steps({ at: [629.2, 628.6], faces: "w", wide: 1.75, top: TERRACE, bottom: SEAT, landing: 0.02, tread: 0.29, riser: 0.165, cheeks: null, rails: null }),
  slopeWall({ path: [[631.4, wallTop, 629.75], [629.2, wallTop, 629.75], [625.1, -5.45, 629.75], [625.1, -5.45, 630.2], [625.1, -6.75, 635], [625.1, -6.75, 635.7]], thick: 0.45, finish: centralStone, foot: -8.3 }),
  steps({ at: [623.85, 631.4], faces: "s", wide: 2, top: SEAT, bottom: -7.78, landing: 0.02, tread: 0.36, riser: 0.166, cheeks: null, rails: null }),
  ladderRail({ path: [[624.75, SEAT, 631.2], [624.75, -7.75, 634.4]] }),
  // The seats run north from the stair along the planting.
  slab({ outline: [[625.1, 627.7], [625.1, 631.4], [622.85, 631.4], [621.8, 630.9], [619.6, 628], [618.2, 625.6], [617.2, 622.6], [621, 622.6], [621, 627.7]], top: SEAT + 0.03, finish: centralStone, cap: 0.13 }),
  slab({ outline: [[622.85, 631.3], [622.85, 632.7], [621.8, 632.4], [620.4, 630.7], [618.8, 628.7], [617.6, 626.4], [616.6, 623.6], [617.6, 623.4], [618.3, 625.6], [619.7, 627.9], [621.9, 630.8]], top: -6.86, finish: centralStone, cap: 0.13 }),
  slab({ outline: [[622.85, 632.6], [622.85, 634.2], [621.6, 634.1], [619.3, 631.3], [620.3, 630.5], [621.9, 632.3]], top: -7.33, finish: centralStone, cap: 0.13 }),
  lamp({ at: [623, 627.72], style: "wall", y: -4.75, faces: 180 }), lamp({ at: [624.7, 627.72], style: "wall", y: -4.75, faces: 180 }),
  lamp({ at: [628, 625.57], style: "wall", y: -2.2, faces: 180 }), lamp({ at: [631.88, 627.2], style: "wall", y: -2.2, faces: 270 }), lamp({ at: [631.88, 630.2], style: "wall", y: -2.2, faces: 270 }),
];

export const kittredgeCentral = hallSite(
  {
    name: "Kittredge Central Hall",
    floor,
    walls: centralStone,
    masses,
    parts: [
      ...terrace,
      columns({ at: [[630.9, 660.7], [630.9, 665.9]], foot: -8, top: -4.75, radius: 0.12, square: true, finish: "boarding" }),
      railing({ path: [[642.1, -3.53, 635.35], [658.3, -3.53, 635.35]], high: 0.42, finish: "black", stops: false }),
      ...[658.75, 660.95].map((x) => lamp({ at: [x, 636.22], style: "wall", y: -5.6, faces: 180 })),
      board({ at: [630.33, 650.3], faces: 270, y: -2.6, wide: 0.95, high: 0.36, frame: "limestone", deep: 0.03 }),
    ],
  },
  {
    footprints: [-12097289],
    ownWalls: true,
    // The ground floor only, so that people can walk under the bridge.
    rings: ([
      [[621.5, 609.55], [629.3, 609.55], [629.3, 611.35], [682.15, 611.35], [682.15, 618.5], [687.6, 618.5], [687.6, 625.4], [689, 625.4], [689, 636.4], [679.3, 636.4], [679.3, 636.05], [676.1, 636.05], [676.1, 633.05], [661.3, 633.05], [661.3, 636.2], [658.4, 636.2], [658.4, 635.6], [641.8, 635.6], [641.8, 632.55], [631.9, 632.55], [631.9, 625.55], [627.4, 625.55], [627.4, 621.4], [621.5, 621.4]],
      [[630.35, 646.65], [638, 646.65], [638, 646.15], [644.6, 646.15], [644.6, 648.5], [678, 648.5], [678, 649.75], [683.95, 649.75], [683.95, 658.6], [682.4, 658.6], [682.4, 665.6], [682.95, 665.6], [682.95, 683], [683.5, 683], [683.5, 692.6], [674.2, 692.6], [674.2, 683.4], [667.3, 683.4], [667.3, 664], [648.15, 664], [648.15, 680.3], [656.9, 680.3], [656.9, 690.9], [655.4, 690.9], [655.4, 696], [628.6, 696], [628.6, 694.4], [626.15, 694.4], [626.15, 689.5], [628.6, 689.5], [628.6, 680.3], [632.4, 680.3], [632.4, 658.4], [630.55, 658.4], [630.55, 651.8], [630.35, 651.8]],
    ] as Pt[][]).map((ring) => ring.map(([x, z]) => ({ x, z }))),
  },
);
