import { block, facing, flat, glassDoors, hallSite, row, storefront, type Mass, type Pt, type ScanPlane } from "../kit/index.ts";
import { board, kittredgeStone, pine, residence, roomWindow, slatBridge, slopeWall, spots, stack, terraceStone } from "./parts/kittredge.ts";

// Buckingham Hall, 1963. A north wing, a middle wing with the common room, a long south-east wing and a west wing, joined by
// two slatted bridges. Roofs and chimney: laser scan, 2020. East side: photograph "Buckingham Hall, University of Colorado"
// (Wikimedia Commons), camera solved to about 0.15 m. Common room, bridges and the gable of the north wing: the hall's web
// page header, a stitched panorama, by eye. The other sides are in no photograph and repeat the east side's bays (a guess).

const floor = -11.5; // scan: the ground before the common room
const { parts, up, wing, raised, side, gable } = residence(floor);

const naveW: ScanPlane = [854.39, -5.23, 690.55, 22.4, 270], naveE: ScanPlane = [864.15, -5.11, 689.58, 22.5, 90];
const westN: ScanPlane = [832.93, -4.19, 700.17, 22.4, 0], linkS: ScanPlane = [850.24, -5.11, 700.72, 22.4, 180];
const seE: ScanPlane = [869.06, -4.92, 719.28, 22.5, 90], seW: ScanPlane = [858.02, -3.73, 736.85, 22.7, 270];
const door = glassDoors({ w: 1.9, h: 2.25, deep: 0.35, surround: null, doors: { leaf: 2.05, finish: "black" } });
const glaze = (w: number, h: number, cols: number) => storefront({ w, h, cols, rows: 1, stone: 0.09, deep: 0.15, stoneFinish: "black", surround: null, fill: { kind: "sash", finish: "black", frame: 0.04, lights: [1, 1] } });

const masses: Mass[] = [
  wing({
    name: "south-east wing", at: [853.95, 871.75, 699.9, 737.4], planes: [seE, seW], edges: { overRake: 0.9, pipes: [[1, 6], [1, 20]] },
    faces: [
      // Photograph: every window of this side.
      { on: "e", rows: side({ faces: 90, plane: 871.75, sills: [-7.5, -9.85], small: [736.7, 734.7, 732.3, 727.3, 719.4, 716.6, 710.2, 707.4, 704.1, 701.4], recess: [729.9, 722.2], balcony: [713.05], foot: -11.5, top: -6.42 }) },
      { on: "w", rows: side({ faces: 270, plane: 853.95, sills: [-7.1, -9.5], small: [706, 708.8, 715, 717.8, 724.2, 729.6, 732.4, 735.4], recess: [712, 727], balcony: [721], foot: -11.5, top: -6 }) },
      { on: "s", rows: gable({ faces: 180, plane: 737.4, at: 862.2, y: -8.65, door: -11.42 }) },
      { on: "n", rows: [row([up(-7.5), up(-9.85)], spots("x", [870]), roomWindow)] },
    ],
  }),
  raised({ name: "south-east wing, raised roof", at: [857.1, 868.05, 704.35, 734.2], foot: -5.2, planes: [[865.13, -1.62, 719, 22.2, 90], [859.28, -1.54, 718.49, 22.4, 270]], edges: { over: 0.95, overRake: 0.8 }, along: "z", glass: [705.6, 725.1], sill: -3.8 }),

  wing({
    name: "north wing", at: [843.2, 888.4, 653.65, 672.65], planes: [[870.13, -6.17, 655.49, 22.5, 0], [850.24, -5.93, 670.41, 22.4, 180]], edges: { overRake: 0.9, pipes: [[0, 9], [0, 30], [2, 8]] },
    faces: [
      { on: "n", rows: side({ faces: 0, plane: 653.65, sills: [-8.45, -10.8], small: [844.6, 847.4, 853.4, 856.2, 861.6, 868.6, 871.4, 877.6, 880.4, 886.4], recess: [850.4, 874.5], balcony: [865.1], foot: -12.4, top: -7.4 }) },
      { on: "s", rows: side({ faces: 180, plane: 672.65, sills: [-8.45, -10.8], small: [844.8, 847.6, 853.8, 856, 869, 871.8, 878, 880.8, 886.4], recess: [850.7, 875], foot: -12.2, top: -7.35 }) },
      { on: "w", rows: [...gable({ faces: 270, plane: 843.2, at: 663.1, y: -9.6, door: -12.18 }), row([up(-8.45), up(-10.8)], spots("z", [656.5, 669.8]), roomWindow)] },
      { on: "e", rows: [...gable({ faces: 90, plane: 888.4, at: 663.1, y: -9.6, door: -12.3 }), row([up(-8.45), up(-10.8)], spots("z", [656.5, 669.8]), roomWindow)] },
    ],
  }),
  raised({ name: "north wing, raised roof", at: [847.4, 885.1, 657.75, 668.95], foot: -6.2, planes: [[865.92, -2.59, 660.09, 22.3, 0], [864.17, -2.47, 666.08, 22.3, 180]], edges: { over: 0.95, overRake: 0.9 }, along: "x", glass: [850.5, 881.5], sill: -4.72 }),

  // The common room and the wing behind it.
  wing({
    name: "middle wing", at: [852.95, 868.05, 680.95, 703], planes: [naveW, naveE],
    faces: [
      { on: "e", rows: side({ faces: 90, plane: 868.05, sills: [-8.15, -10.4], small: [682.6, 685.4, 691.4, 694.2, 697], recess: [688.4], foot: -11.2, top: -7.05 }) },
      { on: "n", rows: [row(up(-11.85), spots("x", [861.8]), door), row(up(-8.15), spots("x", [867]), roomWindow)] },
      { on: "w", rows: [row(up(-11.4), spots("z", [693.2]), door)] },
    ],
  }),
  wing({ name: "common room roof", at: [848.3, 858, 680.95, 689.6], foot: -8.42, soffit: pine, walls: pine, planes: [naveW], edges: { pipes: [] } }),
  {
    name: "common room", outline: [[849.2, 681.3], [854, 681.3], [854, 689.3], [849.2, 689.3]], roof: flat({ y: -8.3, parapet: 0 }), walls: "black",
    faces: [
      { on: "w", rows: [row(0.45, spots("z", [682.7, 685.3, 687.9]), glaze(2.35, 2.45, 2))] },
      { on: "n", rows: [row(0.45, spots("x", [851.6]), glaze(4, 2.45, 3))] },
      { on: "s", rows: [row(0, spots("x", [851.6]), door)] },
    ],
  },
  slatBridge({ name: "north bridge", at: [858.3, 864.9, 671.5, 682], planes: [[859.61, -6.23, 675.06, 22.8, 270], [863.28, -5.96, 675.04, 22.8, 90]], along: "z", clear: [672.65, 680.95], under: -9.72, sill: -8.95, head: -7.35, floor, edges: { over: 0.9 } }),
  slatBridge({ name: "west bridge", at: [843, 854, 695.95, 702.95], planes: [westN, linkS], along: "x", clear: [844.05, 852.95], under: -8.9, sill: -8.1, head: -6.5, floor, edges: { over: 0.9 } }),

  wing({
    name: "west wing", at: [815.45, 844.05, 695.95, 714.25], planes: [westN, [829.51, -4.06, 710.23, 22.5, 180]], edges: { pipes: [[0, 9], [2, 9]] },
    faces: [
      { on: "n", rows: side({ faces: 0, plane: 695.95, sills: [-7.5, -9.85], small: [817, 819.8, 826, 828.8, 834.4, 841, 842.9], recess: [822.9], balcony: [837.6], foot: -11.5, top: -6.4 }) },
      { on: "s", rows: side({ faces: 180, plane: 714.25, sills: [-7.3, -9.65], small: [817, 819.8, 826, 828.8, 834.4, 840.6, 842.8], recess: [822.9, 837.6], foot: -11.5, top: -6.2 }) },
      { on: "w", rows: [...gable({ faces: 270, plane: 815.45, at: 705.1, y: -8.6, door: -11.15 }), row([up(-7.5), up(-9.85)], spots("z", [698.8, 711.4]), roomWindow)] },
      { on: "e", rows: [row(up(-10.98), spots("z", [699.6]), door), row([up(-7.5), up(-9.85)], spots("z", [709.8]), roomWindow)] },
    ],
  }),
];

export const buckingham = hallSite(
  {
    name: "Buckingham Hall",
    floor,
    walls: kittredgeStone,
    masses,
    parts: [
      ...parts,
      stack({ at: [855.6, 857.95, 679.9, 681.6], foot: -12.4, top: -1.1 }),
      board({ at: [857, 737.4], faces: 180, y: -7.6, wide: 0.85, high: 0.3, frame: "copper", deep: 0.03 }),
      // Scan: a low wall in front of the common room, with the terrace behind it.
      slopeWall({ path: [[849.2, -10.85, 681.6], [843.1, -10.8, 681.6], [843.1, -10.8, 690.6]], thick: 0.45, finish: terraceStone, cap: "limestone", high: 0.12 }),
      ({ sink }) => { for (const z of [681.2, 689.4]) block(sink, "black", facing(848.4, 0, z, 270), [-0.06, 0.06], [floor - 0.3, -8.4], [-0.06, 0.06], { back: true, top: false, bottom: false }); },
    ],
  },
  {
    footprints: [46938897],
    ownWalls: true,
    // The ground floor only, so that people can walk under both bridges.
    rings: ([
      [[843.2, 653.65], [888.4, 653.65], [888.4, 672.65], [843.2, 672.65]],
      [[849.2, 681.3], [852.95, 681.3], [852.95, 680.95], [855.6, 680.95], [855.6, 679.9], [857.95, 679.9], [857.95, 680.95], [868.05, 680.95], [868.05, 699.9], [871.75, 699.9], [871.75, 737.4], [853.95, 737.4], [853.95, 703], [852.95, 703], [852.95, 689.3], [849.2, 689.3]],
      [[815.45, 695.95], [844.05, 695.95], [844.05, 714.25], [815.45, 714.25]],
    ] as Pt[][]).map((ring) => ring.map(([x, z]) => ({ x, z }))),
  },
);
