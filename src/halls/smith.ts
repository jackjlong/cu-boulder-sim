import { glassDoors, hallSite, row, storefront, type Mass, type Pt, type ScanPlane } from "../kit/index.ts";
import { board, kittredgeStone, residence, roomWindow, slatBridge, spots } from "./parts/kittredge.ts";

// Smith Hall, 1963. Five wings on three slatted bridges. Roofs: laser scan, 2020. East side of the north-east wing and the
// bridge at its south end: the hall's web page header, a stitched panorama, so the order of windows is read from it and
// their places are spread evenly. The other sides follow the sister halls Arnett and Buckingham and are a guess, also the
// glazed north end of the middle wing.

const floor = -9.95; // scan: the ground under the bridge by the middle wing
const { parts, up, wing, raised, side, gable } = residence(floor);

const westS: ScanPlane = [726.21, -1.53, 713.07, 22.5, 180], midW: ScanPlane = [745.1, -0.75, 711.2, 22, 270], midE: ScanPlane = [753.68, -2.19, 727.76, 22.5, 90];
const door = glassDoors({ w: 1.9, h: 2.25, deep: 0.35, surround: null, doors: { leaf: 2.05, finish: "black" } });
const glaze = (w: number, h: number, cols: number) => storefront({ w, h, cols, rows: [0.6, 0.4], stone: 0.09, cross: 0.12, deep: 0.15, stoneFinish: "black", surround: null, fill: { kind: "sash", finish: "black", frame: 0.04, lights: [1, 1] } });

const masses: Mass[] = [
  wing({
    name: "west wing", at: [710.4, 737.25, 699.05, 718], planes: [[724.28, -1.87, 703.47, 22.6, 0], westS], edges: { pipes: [[0, 9], [2, 9]] },
    faces: [
      { on: "n", rows: side({ faces: 0, plane: 699.05, sills: [-5.25, -7.55], small: [712, 714.8, 720.8, 723.6, 729.8, 732.6, 735.6], recess: [717.8, 726.7], foot: -9.1, top: -4.15 }) },
      { on: "s", rows: side({ faces: 180, plane: 718, sills: [-5.15, -7.5], small: [712, 714.8, 720.8, 723.6, 730.6, 733.4, 735.8], recess: [717.8], balcony: [727.2], foot: -8.9, top: -4 }) },
      { on: "w", rows: [...gable({ faces: 270, plane: 710.4, at: 706.6, y: -6.4, door: -8.68 }), row([up(-5.25), up(-7.55)], spots("z", [701.6, 715.4]), roomWindow)] },
      { on: "e", rows: [row([up(-5.25), up(-7.55)], spots("z", [702.4, 706.2]), roomWindow), row(up(-8.72), spots("z", [714.3]), door)] },
    ],
  }),
  slatBridge({ name: "west bridge", at: [736, 745, 710.6, 717.4], planes: [[740.03, -3.04, 712.29, 22, 0], westS], along: "x", clear: [737.25, 743.35], under: -6.5, sill: -5.7, head: -4.05, floor }),

  wing({
    name: "middle wing", at: [743.35, 756.3, 702.95, 722], planes: [midW, midE],
    faces: [
      { on: "n", rows: [row(0.75, spots("x", [747, 752.6]), glaze(4.8, 5, 4))] },
      { on: "w", rows: [row([up(-3), up(-5.35), up(-7.6)], spots("z", [704.4, 707.4]), roomWindow), row(up(-8.68), spots("z", [714]), door)] },
      { on: "e", rows: [row([up(-4.85), up(-7.2)], spots("z", [704.4, 707, 718.6]), roomWindow), row(up(-9.95), spots("z", [712.7]), door)] },
    ],
  }),
  wing({ name: "middle wing, roof vent", at: [750.6, 755.9, 709.4, 712.6], foot: -3.4, planes: [[754.34, -1.27, 710.85, 21.8, 90]], edges: { over: 0.12, overRake: 0.05, thick: 0.12, gutter: null, caps: null } }),
  slatBridge({ name: "east bridge", at: [755, 763, 709.4, 716], planes: [[759.9, -4.51, 710.93, 22.3, 0], [759.85, -4.53, 714.52, 22.1, 180]], along: "x", clear: [756.3, 761.95], under: -7.85, sill: -7.05, head: -5.45, floor }),

  wing({
    name: "south-west wing", at: [737.95, 757.3, 721.75, 759.2], planes: [[739.53, -3.08, 740.41, 21.9, 270], midE], edges: { pipes: [[1, 7], [1, 24], [3, 7]] },
    faces: [
      { on: "w", rows: side({ faces: 270, plane: 737.95, sills: [-5.2, -7.5], small: [723.4, 726.2, 732.4, 735.2, 741.8, 744.6, 750.6, 753.4, 757.6], recess: [729.3, 747.6], balcony: [738.4], foot: -9.2, top: -4.1 }) },
      { on: "e", rows: side({ faces: 90, plane: 757.3, sills: [-5.2, -7.5], small: [723.4, 726.2, 732.4, 735.2, 741.8, 744.6, 750.6, 753.4, 757.6], recess: [729.3, 747.6], balcony: [738.4], foot: -9.4, top: -4.1 }) },
      { on: "s", rows: [...gable({ faces: 180, plane: 759.2, at: 747.8, y: -6.35, door: -9.08 }), row([up(-5.2), up(-7.5)], spots("x", [741.2, 754.4]), roomWindow)] },
    ],
  }),
  raised({ name: "south-west wing, raised roof", at: [742.35, 753.1, 722.2, 754.7], foot: -3, planes: [[744.46, 0.65, 738.34, 22.2, 270], [750.72, 0.73, 738.35, 22.5, 90]], along: "z", glass: [725, 751.5], sill: -1.6, h: 0.85 }),

  wing({
    name: "north-east wing", at: [761.95, 779.75, 672.95, 718.9], planes: [[765.5, -3.47, 717.78, 22.5, 270], [777.53, -3.61, 692.91, 22.5, 90]], edges: { pipes: [[1, 9], [1, 30], [3, 9]] },
    faces: [
      // Header photograph, from the bridge northward: recess, small, small, recess, small, small, recess.
      { on: "e", rows: side({ faces: 90, plane: 779.75, sills: [-6.1, -8.45], small: [713.6, 710.7, 704.6, 701.8, 695.6, 692.8, 686.4, 683.6, 677.4, 674.8], recess: [716.8, 707.6, 698.7, 680.5], balcony: [689.6], foot: -10.5, top: -5 }) },
      { on: "w", rows: side({ faces: 270, plane: 761.95, sills: [-6.4, -8.7], small: [674.8, 677.6, 683.6, 686.4, 692.6, 695.4, 701.6, 704.4, 707.2], recess: [680.6, 698.5], balcony: [689.5], foot: -10.4, top: -5.35 }) },
      { on: "n", rows: [...gable({ faces: 0, plane: 672.95, at: 771.3, y: -7.35, door: -10.1 }), row([up(-6.2), up(-8.5)], spots("x", [765, 777.4]), roomWindow)] },
      { on: "s", rows: [row(up(-10.12), spots("x", [776]), door), row([up(-6.2), up(-8.5)], spots("x", [765.4, 769.2]), roomWindow)] },
    ],
  }),
  raised({ name: "north-east wing, raised roof", at: [765.95, 776.65, 677.95, 715], foot: -4.4, planes: [[768.64, -0.48, 697.72, 22.4, 270], [774.47, -0.64, 696.69, 22.3, 90]], along: "z", glass: [680.5, 712.5], sill: -2.9, h: 0.85 }),
  slatBridge({ name: "south bridge", at: [773, 779, 717.8, 728], planes: [[773.5, -4.37, 723.01, 20.3, 270], [777.04, -4.17, 722.89, 22.1, 90]], along: "z", clear: [718.9, 726.65], under: -7.7, sill: -6.9, head: -5.2, floor }),

  wing({
    name: "south wing", at: [769.2, 803, 726.65, 747.35], planes: [[785.99, 0.2, 731.53, 22.6, 0], [784.78, 0.15, 742.8, 22.5, 180]], edges: { pipes: [[0, 9], [2, 10]] },
    faces: [
      { on: "n", rows: side({ faces: 0, plane: 726.65, sills: [-3.4, -5.7, -8.05], small: [770.6, 784.4, 787.2, 793.4, 796.2, 801.4], recess: [781.3, 790.3, 798.8], foot: -10.6, top: -2.25 }) },
      { on: "s", rows: side({ faces: 180, plane: 747.35, sills: [-3.3, -5.6, -7.95], small: [771, 773.8, 780, 782.8, 789.6, 792.4, 798.6, 800.6], recess: [776.9, 795.5], balcony: [786.2], foot: -10.1, top: -2.2 }) },
      { on: "w", rows: [...gable({ faces: 270, plane: 769.2, at: 737.1, y: -4.6, door: -9.45 }), row([up(-3.4), up(-5.7)], spots("z", [729.4, 744.6]), roomWindow)] },
    ],
  }),
  wing({
    name: "south-east wing", at: [802.4, 824.45, 730.65, 750.85], planes: [[814.44, 0.2, 735.02, 22.5, 0], [813.21, 0.08, 746.45, 22.6, 180]], edges: { pipes: [[0, 7], [2, 8]] },
    faces: [
      { on: "n", rows: side({ faces: 0, plane: 730.65, sills: [-3.3, -5.6, -7.95], small: [806, 808.8, 815, 817.8, 822.8], recess: [811.9, 820.4], foot: -11, top: -2.1 }) },
      { on: "s", rows: side({ faces: 180, plane: 750.85, sills: [-3.4, -5.7, -8.05], small: [804, 806.8, 813, 815.8, 822.8], recess: [809.9], balcony: [819.4], foot: -10.6, top: -2.3 }) },
      { on: "e", rows: [...gable({ faces: 90, plane: 824.45, at: 740.7, y: -4.6, door: -10.15 }), row([up(-3.3), up(-5.6), up(-7.95)], spots("z", [733.6, 747.8]), roomWindow)] },
    ],
  }),
];

export const smith = hallSite(
  {
    name: "Smith Hall",
    floor,
    walls: kittredgeStone,
    masses,
    parts: [...parts, board({ at: [779.75, 712.2], faces: 90, y: -7.4, wide: 0.9, high: 0.3, frame: "copper", deep: 0.03 })],
  },
  {
    footprints: [216535335],
    ownWalls: true,
    // The ground floor only, so that people can walk under the three bridges.
    rings: ([
      [[710.4, 699.05], [737.25, 699.05], [737.25, 718], [710.4, 718]],
      [[743.35, 702.95], [756.3, 702.95], [756.3, 721.75], [757.3, 721.75], [757.3, 759.2], [737.95, 759.2], [737.95, 721.75], [743.35, 721.75]],
      [[761.95, 672.95], [779.75, 672.95], [779.75, 718.9], [761.95, 718.9]],
      [[769.2, 726.65], [803, 726.65], [803, 730.65], [824.45, 730.65], [824.45, 750.85], [802.4, 750.85], [802.4, 747.35], [769.2, 747.35]],
    ] as Pt[][]).map((ring) => ring.map(([x, z]) => ({ x, z }))),
  },
);
