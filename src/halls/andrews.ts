import { block, facing, flat, glassDoors, hallSite, row, storefront, type Mass, type Pt, type ScanPlane } from "../kit/index.ts";
import { board, kittredgeStone, pine, residence, roomWindow, slatBridge, spots, stack } from "./parts/kittredge.ts";

// Andrews Hall, 1963. Wings that step down the slope from west to east, a north wing on a bridge, and a common room between
// them. Roofs and chimney: laser scan, 2020. North side of the east wings: the hall's web page header, a stitched panorama,
// so the order of windows and recesses is read from it and their places are spread evenly. Everything else follows the
// sister halls Arnett and Buckingham and is a guess, also the glazed south front of the common room.

const floor = -8.1; // scan: the ground at the common room's south door
const { parts, up, wing, raised, side, gable } = residence(floor);

const westS: ScanPlane = [732.2, -1.92, 629.17, 22.4, 180], eastN: ScanPlane = [755.09, -1.37, 624.78, 22.5, 0], lowS: ScanPlane = [781, -3.01, 633.21, 22.6, 180];
const door = glassDoors({ w: 1.9, h: 2.25, deep: 0.35, surround: null, doors: { leaf: 2.05, finish: "black" } });
const glaze = (w: number, h: number, cols: number) => storefront({ w, h, cols, rows: [0.7, 0.3], stone: 0.09, cross: 0.09, deep: 0.15, stoneFinish: "black", surround: null, fill: { kind: "sash", finish: "black", frame: 0.04, lights: [1, 1] } });

const masses: Mass[] = [
  wing({
    name: "north wing", at: [738.95, 757.55, 587.7, 613.65], planes: [[743.01, 1.38, 601.03, 22.5, 270], [753.13, 1.56, 601.08, 22.6, 90]], edges: { pipes: [[1, 7], [3, 9]] },
    faces: [
      { on: "w", rows: side({ faces: 270, plane: 738.95, sills: [-1.85, -4.2, -6.55], small: [589.3, 592.1, 598.2, 601, 607.2, 610, 612.3], recess: [595.2, 604.1], foot: -8.3, top: -0.75, buried: (z, y) => y < -6 && z < 599 }) },
      { on: "e", rows: side({ faces: 90, plane: 757.55, sills: [-1.85, -4.2, -6.55], small: [589.3, 592.1, 598.2, 601, 607.8, 610.4, 612.4], recess: [595.2], balcony: [604.4], foot: -9.4, top: -0.75, buried: (z, y) => y < -6 && z < 590 }) },
      { on: "n", rows: [...gable({ faces: 0, plane: 587.7, at: 748.1, y: -3, door: -5.45 }), row(up(-1.85), spots("x", [741.6, 754.8]), roomWindow)] },
      { on: "s", rows: [row(up(-1.85), spots("x", [741.6, 754.8]), roomWindow)] },
    ],
  }),
  // The bridge between the north wing and the common room. Its west slope comes down lower, over a closed stair.
  slatBridge({ name: "bridge", at: [739.6, 750.4, 612.6, 622], planes: [[743.42, -2.7, 618.14, 22, 270], [748.27, -2.04, 619.75, 22.3, 90]], along: "z", clear: [613.65, 620.85], under: -5.95, sill: -5.15, head: -3.45, floor }),
  wing({ name: "bridge stair", at: [737.95, 740.2, 612.8, 622], planes: [[743.42, -2.7, 618.14, 22, 270]], edges: { over: 0.9 }, faces: [{ on: "w", rows: [row(up(-6.6), spots("z", [615.2, 619.4]), roomWindow), row(up(-8.05), spots("z", [617.3]), glassDoors({ w: 1.1, h: 2.2, deep: 0.35, surround: null, doors: { leaves: 1, leaf: 2.05, finish: "black" } }))] }] }),

  wing({
    name: "west wing, high end", at: [697.6, 715.5, 612.55, 631.4], planes: [[706.33, 1.4, 617.19, 22.6, 0], [707.62, 1.72, 626.82, 22.5, 180]], edges: { pipes: [[2, 5]] },
    faces: [
      { on: "n", rows: side({ faces: 0, plane: 612.55, sills: [-2, -4.3, -6.6], small: [699.4, 702.2, 708.4, 711.2, 714], recess: [705.3], foot: -7.9, top: -0.95, buried: (x, y) => y < -6 ? x < 713 : y < -4 && x < 706 }) },
      { on: "s", rows: side({ faces: 180, plane: 631.4, sills: [-1.8, -4.15, -6.5], small: [699.2, 702, 708.2, 711, 713.8], recess: [705.1], foot: -8.4, top: -0.7 }) },
      { on: "w", rows: [...gable({ faces: 270, plane: 697.6, at: 622, y: -3.2 }), row(up(-1.9), spots("z", [615.6, 628.4]), roomWindow)] },
    ],
  }),
  wing({
    name: "west wing, low end", at: [714, 734.4, 612.55, 631.75], planes: [[725.57, -1.16, 617.41, 22.5, 0], westS], edges: { pipes: [[0, 8]] },
    faces: [
      { on: "n", rows: side({ faces: 0, plane: 612.55, sills: [-4.7, -7], small: [718.2, 721, 727.2, 733], recess: [724.1], foot: -8, top: -3.55 }) },
      { on: "s", rows: side({ faces: 180, plane: 631.75, sills: [-4.55, -6.9], small: [717.6, 723.6, 726.4, 732.8], recess: [720.6], balcony: [729.6], foot: -8.3, top: -3.4 }) },
      { on: "e", rows: [row([up(-4.7), up(-7)], spots("z", [615, 618.6]), roomWindow)] },
    ],
  }),

  // The common room, glazed to the south under a wide eave.
  wing({ name: "common room roof", at: [735.4, 750.6, 621.4, 634.9], foot: -4.68, soffit: pine, walls: pine, planes: [eastN, westS] }),
  {
    name: "common room", outline: [[735.4, 621.4], [750.6, 621.4], [750.6, 633.7], [735.4, 633.7]], roof: flat({ y: -4.5, parapet: 0 }),
    faces: [{ on: "s", rows: [row(0.05, spots("x", [737.9, 741.3]), glaze(3.2, 3.3, 3)), row(0.05, spots("x", [747.9]), glaze(3.2, 3.3, 3)), row(0.05, spots("x", [744.6]), glaze(3, 3.3, 2))] }, { on: "w", rows: [row(0.05, spots("z", [631.6]), glaze(2.8, 3.3, 2))] }, { on: "n", rows: [row(up(-8.35), spots("x", [745.5]), door)] }],
  },

  wing({
    name: "middle wing", at: [750.5, 767.95, 620.85, 639.65], planes: [eastN, [760.45, -0.67, 633.98, 22.5, 180]],
    faces: [
      { on: "n", rows: side({ faces: 0, plane: 620.85, sills: [-4.55, -6.85, -9.05], small: [766.4, 764.1, 761.5, 756.1, 753.6], recess: [758.8], foot: -9.9, top: -3.5 }) },
      { on: "s", rows: side({ faces: 180, plane: 639.65, sills: [-4.55, -6.85, -9], small: [752.4, 755.2, 761.4, 764.2, 766.6], recess: [758.3], foot: -10, top: -3.45 }) },
      { on: "e", rows: [row(up(-2.4), spots("z", [630.2]), roomWindow)] },
    ],
  }),
  wing({
    name: "east wing", at: [767, 796, 620.85, 639.25], planes: [[792.61, -3.71, 625.49, 22.5, 0], lowS], edges: { pipes: [[0, 13], [2, 12]] },
    faces: [
      // Header photograph: small, small, recess, small, small, recess, small, small, balcony.
      { on: "n", rows: side({ faces: 0, plane: 620.85, sills: [-7.15, -9.4], small: [794.7, 792.2, 786.2, 783.4, 777.4, 774.7], recess: [789.2, 780.4], balcony: [771.4], foot: -10.5, top: -5.95 }) },
      { on: "s", rows: side({ faces: 180, plane: 639.25, sills: [-7.05, -9.3], small: [769.6, 772.4, 778.6, 781.4, 787.6, 790.4, 794.2], recess: [775.5, 784.5], foot: -11, top: -5.85 }) },
      { on: "e", rows: [...gable({ faces: 90, plane: 796, at: 630.2, y: -8.2, door: -11 }), row([up(-7.15), up(-9.4)], spots("z", [623.6, 636.6]), roomWindow)] },
    ],
  }),
  // Scan: only the north slope is raised here. The south slope runs through, so this one lies three centimetres higher.
  raised({ name: "east wing, raised roof", at: [770.9, 785.75, 624.4, 628.9], foot: -4.8, planes: [[777.24, -1.85, 626.22, 22.3, 0], [781, -2.98, 633.21, 22.6, 180]], along: "x", glass: [771.4, 785.2], sill: -3.85 }),
];

export const andrews = hallSite(
  {
    name: "Andrews Hall",
    floor,
    walls: kittredgeStone,
    masses,
    parts: [
      ...parts,
      stack({ at: [734.9, 737.3, 625.9, 628.2], foot: -8.6, top: 2 }),
      board({ at: [763, 620.85], faces: 0, y: -5.35, wide: 0.85, high: 0.3, frame: "copper", deep: 0.03 }),
      ({ sink }) => { for (const x of [735.6, 749.2]) block(sink, "black", facing(x, 0, 635.2, 180), [-0.07, 0.07], [floor - 0.4, -4.7], [-0.07, 0.07], { back: true, top: false, bottom: false }); },
    ],
  },
  {
    footprints: [46938896],
    ownWalls: true,
    // The ground floor only: the east side of the bridge is open underneath.
    rings: ([
      [[738.95, 587.7], [757.55, 587.7], [757.55, 613.65], [740.2, 613.65], [740.2, 621.4], [750.5, 621.4], [750.5, 620.85], [796, 620.85], [796, 639.25], [767.95, 639.25], [767.95, 639.65], [750.5, 639.65], [750.5, 633.7], [735.4, 633.7], [735.4, 631.75], [715.5, 631.75], [715.5, 631.4], [697.6, 631.4], [697.6, 612.55], [734.4, 612.55], [734.4, 621.4], [737.95, 621.4], [737.95, 612.8], [738.95, 612.8]],
    ] as Pt[][]).map((ring) => ring.map(([x, z]) => ({ x, z }))),
  },
);
