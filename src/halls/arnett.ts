import { block, facing, flat, glassDoors, hallSite, punched, row, steps, storefront, type Mass, type Pt, type ScanPlane } from "../kit/index.ts";
import { board, kittredgeStone, ladderRail, paint, pine, residence, roomWindow, slatBridge, slopeWall, spots, stack, terraceStone } from "./parts/kittredge.ts";

// Arnett Hall, 1963. Three residence wings round a glazed common room, joined by two slatted bridges over open passages.
// Roofs, chimney, terrace walls and stairs: laser scan, 2020. South front, bridges and the west wing's gable: photograph
// ARNT-arnett-cu (colorado.edu), camera solved to about 0.3 m, and the hall's web page header. The other sides are in no
// photograph. They repeat the window bays that the sister halls Andrews, Smith and Buckingham show, which is a guess.

const floor = -10.85; // scan: the terrace at the glazed front
const PASSAGE = -9.9; // scan: the ground under both bridges

const door = glassDoors({ w: 1.9, h: 2.3, deep: 0.35, surround: null, doors: { leaf: 2.1, finish: "black" } });
const { parts, up, wing: mass, side, gable } = residence(floor);

const hallW: ScanPlane = [829.19, -3.38, 587.02, 22.4, 270], hallE: ScanPlane = [836.57, -3.42, 586.53, 22.6, 90], hallS: ScanPlane = [832.84, -4.11, 596.14, 22.9, 180];
/** Window sills by storey. The top one sits 1.15 m under the eave, as measured on Buckingham and on this hall's gable. */
const HIGH = [-3.7, -6.05, -8.4], MID = [-6.25, -8.6, -10.95], LOW = [-8.65, -11];

const masses: Mass[] = [
  mass({
    name: "north wing", at: [822.75, 841.85, 552.2, 577.9], planes: [[826.79, -0.53, 564.89, 22.5, 270], [837.57, -0.46, 564.99, 22.4, 90]], edges: { pipes: [[1, 8], [3, 8]] },
    faces: [
      { on: "w", rows: side({ faces: 270, plane: 822.75, sills: HIGH, small: [553.6, 556.8, 563.4, 566.6, 573.2, 576.2], recess: [560.1], balcony: [569.9], foot: -10.4, top: -2.6, buried: (z, s) => (s < -8 && z < 562) || (s < -6 && z < 555) }) },
      { on: "e", rows: side({ faces: 90, plane: 841.85, sills: HIGH, small: [553.6, 556.8, 563.4, 566.6, 573.2, 576.2], recess: [560.1], balcony: [569.9], foot: -10.4, top: -2.6 }) },
      { on: "n", rows: [row(up(-8), spots("x", [832.1]), door), ...gable({ faces: 0, plane: 552.2, at: 832.1, y: -5.2 }), row(up(-3.7), spots("x", [825.6, 838.6]), roomWindow), row(up(-6.25), spots("x", [838.6]), roomWindow)] },
      { on: "s", rows: [row(up(-1.6), spots("x", [832.3]), punched({ w: 0.8, h: 1, surround: null, sill: null, deep: 0.14, fill: { kind: "louvre", finish: "black" } }))] },
    ],
  }),
  mass({ name: "north wing, roof vent", at: [829.2, 831.9, 559.8, 563.8], foot: 0.2, planes: [[829.96, 1.68, 561.67, 20.5, 270]], edges: { over: 0.1, overRake: 0.05, thick: 0.12, gutter: null, caps: null }, far: false }),

  // The common room: a wide roof on slim posts, and the glazed room set back under it.
  mass({ name: "common room roof", at: [826.3, 839.5, 577.6, 597.4], foot: -4.9, soffit: pine, walls: pine, planes: [hallW, hallE, hallS], edges: { over: 1.1, thick: 0.22, edge: "limestone" } }),
  {
    name: "common room", outline: [[826.3, 577.6], [839.4, 577.6], [839.4, 596.3], [838.5, 596.3], [829.75, 596.3], [829.1, 596.3], [829.1, 590.8], [826.3, 590.8]], roof: flat({ y: -4.7, parapet: 0 }),
    faces: [
      {
        // One black frame between two stone ends.
        on: 3, walls: "black",
        rows: [
          ...([[831.5, 3.25], [834.72, 2.95]] as const).flatMap(([x, w]) => [
            row(up(-6.98), spots("x", [x]), storefront({ w, h: 2, cols: 3, rows: 1, stone: 0.07, deep: 0.2, stoneFinish: "black", surround: null, fill: { kind: "sash", finish: "black", glass: "glassOffice", frame: 0.04, lights: [1, 1] } })),
            row(0.05, spots("x", [x]), storefront({ w, h: 3.6, cols: 3, rows: [0.62, 0.38], stone: 0.07, cross: 0.09, deep: 0.2, stoneFinish: "black", surround: null, fill: { kind: "sash", finish: "black", glass: "glassOffice", frame: 0.04, lights: [1, 1] } })),
          ]),
          row(0, spots("x", [837.35]), glassDoors({ w: 1.95, h: 2.4, deep: 1.5, surround: null, doors: { leaf: 2.15, finish: "black" } })),
          row(up(-8.4), spots("x", [837.35]), storefront({ w: 1.95, h: 3.42, cols: 2, rows: [0.4, 0.6], stone: 0.07, cross: 0.14, deep: 1.5, stoneFinish: "black", surround: null, fill: { kind: "sash", finish: "black", glass: "glassOffice", frame: 0.04, lights: [1, 1] } })),
        ],
      },
      { on: 1, rows: [row(up(PASSAGE), spots("z", [585.8]), door)] },
      { on: 7, rows: [row(up(PASSAGE), spots("z", [585.8]), door)] },
    ],
  },
  slatBridge({ name: "east bridge", at: [838.5, 847.5, 582.6, 590.1], planes: [[843, -4.25, 584.05, 22.7, 0], [843.2, -4.17, 588.2, 23, 180]], along: "x", clear: [839.4, 846.9], under: -7.68, sill: -6.88, head: -5.2, floor }),
  slatBridge({ name: "west bridge", at: [818, 827.5, 582.6, 590.1], planes: [[822.55, -4.19, 584.17, 22.9, 0], [822.7, -4.21, 588.38, 22.6, 180]], along: "x", clear: [819.05, 826.3], under: -7.68, sill: -6.88, head: -5.2, floor }),

  mass({
    name: "west wing", at: [789.15, 819.05, 580.9, 599.65], planes: [[805.24, -2.88, 585.59, 22.5, 0], [803.1, -2.78, 594.83, 22.5, 180]], edges: { pipes: [[2, 9.3], [0, 7]] },
    faces: [
      { on: "s", rows: side({ faces: 180, plane: 599.65, sills: MID.slice(0, 2), small: [815.2, 812.5, 806.4, 803.6, 797.4, 794.6, 791.2], recess: [817.75, 809.5], balcony: [800.5], foot: -11.2, top: -5.15 }) },
      { on: "n", rows: side({ faces: 0, plane: 580.9, sills: MID.slice(0, 2), small: [815.2, 812.5, 806.4, 803.6, 797.4, 794.6, 791.2], recess: [809.5, 800.5], foot: -10.4, top: -5.15 }) },
      {
        on: "e",
        rows: [
          row([up(-6.3), up(-8.65)], spots("z", [592.2]), punched({ w: 1.85, h: 1.2, cols: 2, stone: 0.06, stoneFinish: "black", deep: 0.14, surround: null, sill: null, fill: { kind: "sash", finish: "black", frame: 0.05 } })),
          row(up(-4.15), spots("z", [591.2]), punched({ w: 0.62, h: 0.95, deep: 0.1, surround: null, sill: null, fill: { kind: "louvre", finish: "black" } })), { ...row(up(-4.1), spots("z", [593.5]), punched({ w: 0.6, h: 0.24, deep: 0.08, surround: null, sill: null, fill: { kind: "louvre", finish: "black" } })), far: false },
          row(up(PASSAGE), spots("z", [585.6]), door),
        ],
      },
      { on: "w", rows: [row(up(PASSAGE), spots("z", [588.5]), door), ...gable({ faces: 270, plane: 789.15, at: 590.4, y: -7.2 }), row([up(-6.25), up(-8.6)], spots("z", [584, 596.4]), roomWindow)] },
    ],
  }),

  mass({
    name: "east wing", at: [846.95, 865.9, 579, 604.8], planes: [[851.39, -2.69, 592.66, 22.5, 270], [861.76, -2.85, 592.11, 22.5, 90]], edges: { pipes: [[3, 6.5]] },
    faces: [
      { on: "w", rows: [...side({ faces: 270, plane: 846.95, sills: MID.slice(0, 2), small: [580.7, 593.4, 596.2, 602.6], recess: [599.4], foot: -11.4, top: -5.1 }), row(up(PASSAGE), spots("z", [586]), door)] },
      { on: "e", rows: side({ faces: 90, plane: 865.9, sills: MID, small: [580.8, 583.6, 590.2, 593, 599.6, 602.4], recess: [586.9], balcony: [596.3], foot: -13, top: -5.1 }) },
      { on: "n", rows: [row([up(-6.3), up(-8.65)], spots("x", [850, 862.6]), roomWindow), row([up(-6.3), up(-8.65)], spots("x", [856.4]), roomWindow)] },
      { on: "s", rows: [row(up(-3.2), spots("x", [856.5]), punched({ w: 0.8, h: 1, surround: null, sill: null, deep: 0.14, fill: { kind: "louvre", finish: "black" } }))] },
    ],
  }),
  mass({ name: "east wing, roof vent", at: [856.9, 860, 587.3, 591.3], foot: -2, planes: [[858.49, -0.7, 588.95, 24.6, 90]], edges: { over: 0.1, overRake: 0.05, thick: 0.12, gutter: null, caps: null }, far: false }),
  mass({
    name: "east wing, lower end", at: [846.95, 865.9, 602.5, 625], planes: [[851.74, -5.22, 615.83, 22.5, 270], [861.21, -5.28, 616.33, 22.5, 90]], edges: { pipes: [[3, 4]] },
    faces: [
      { on: "w", rows: side({ faces: 270, plane: 846.95, sills: LOW, small: [607, 609.8, 616.2, 619, 622.6], recess: [613], foot: -12.4, top: -7.55 }) },
      { on: "e", rows: side({ faces: 90, plane: 865.9, sills: LOW, small: [607, 609.8, 616.2, 619, 622.6], recess: [613], foot: -12.9, top: -7.55 }) },
      {
        on: "s",
        rows: [
          ...gable({ faces: 180, plane: 625, at: 855.8, y: -9.6, door: -12.35 }), row([up(-8.65), up(-11)], spots("x", [850, 862.6]), roomWindow),
        ],
      },
    ],
  }),
];

const cap = "limestone";
const rail = (x: number, z0: number, z1: number, y0: number, y1: number) => ladderRail({ path: [[x, y0, z0 - 0.35], [x, y0, z0], [x, y1, z1], [x, y1, z1 + 0.35]] });

export const arnett = hallSite(
  {
    name: "Arnett Hall",
    floor,
    walls: kittredgeStone,
    masses,
    parts: [
      ...parts,
      stack({ at: [837.85, 839.42, 591.1, 592.65], foot: -5.2, top: -1.05 }),
      // Posts under the corners of the roof, and the thin canopy over the doors.
      ({ sink }) => {
        for (const [x, z] of [[828.2, 597.5], [839.35, 597.5], [826.4, 591.6]]) block(sink, "black", facing(x, 0, z, 180), [-0.07, 0.07], [floor - 0.3, -4.85], [-0.07, 0.07], { back: true, top: false, bottom: false });
        // Its front edge is black; the white shows underneath and over the entrance.
        const f = facing(829, 0, 596.3, 180);
        for (const [u0, u1, out] of [[-0.1, 6.95, 0.75], [6.95, 9.55, 1.25]] as const) {
          block(sink, "black", f, [u0, u1], [-7.24, -7.06], [0, out], { bottom: false });
          sink.face(paint, [f.at(u0, -7.24, 0), f.at(u1, -7.24, 0), f.at(u1, -7.24, out), f.at(u0, -7.24, out)], [0, -1, 0]);
        }
      },
      board({ at: [838.8, 596.3], faces: 180, y: -5.75, wide: 0.75, high: 0.32, frame: "copper", deep: 0.03 }),
      board({ at: [843.6, 590.1], faces: 180, y: -7.42, wide: 0.95, high: 0.24, frame: "copper", deep: 0.03 }),
      // Steps from the terrace up to the passages.
      steps({ at: [841.6, 590.7], faces: "s", wide: 4.2, top: -9.92, bottom: -10.65, landing: 0.1, tread: 0.32, riser: 0.15, cheeks: null, rails: null }),
      steps({ at: [824.75, 590.7], faces: "s", wide: 2.1, top: -9.92, bottom: -10.65, landing: 0.1, tread: 0.32, riser: 0.15, cheeks: null, rails: null }),
      rail(839.75, 590.8, 592.2, -9.92, -10.65), rail(842.3, 590.8, 592.2, -9.92, -10.65),
      // Terrace walls: beside the east wing, round the west planter, and the curve down to the lower walk.
      slopeWall({ path: [[844.75, -8.9, 590.9], [844.75, -9.4, 594.4], [844.75, -9.6, 602], [844.75, -9.65, 609.3], [844.75, -10.42, 611], [844.75, -10.48, 612.4]], thick: 1.5, finish: terraceStone, cap, high: 0.16, lip: 0.05 }),
      slopeWall({ path: [[820.2, -8.8, 590.9], [820.2, -9.15, 596.5], [820.2, -9.3, 600.4], [822.6, -9.5, 603.9], [825.2, -9.62, 605.1], [828.4, -9.8, 606.2], [831, -10.1, 608.2], [833.4, -10.3, 610.2], [836, -10.42, 611.9], [839.55, -10.5, 612.6]], thick: 0.45, finish: terraceStone, cap, high: 0.13 }),
      slopeWall({ path: [[823.6, -8.8, 590.9], [823.6, -9.15, 596.5], [823.8, -9.45, 601.2], [825.2, -9.6, 604.8]], thick: 0.4, finish: terraceStone, cap, high: 0.13 }),
      slopeWall({ path: [[839.55, -9.68, 607.4], [839.55, -9.72, 609.1], [839.55, -10.42, 611], [839.55, -10.5, 612.8]], thick: 0.95, finish: terraceStone, cap, high: 0.13 }),
      slopeWall({ path: [[828.4, -10.1, 608.1], [831.2, -10.3, 610.6], [834.4, -10.4, 613], [838.6, -10.52, 615]], thick: 0.45, finish: terraceStone, cap, high: 0.13 }),
      steps({ at: [842.05, 609.25], faces: "s", wide: 3.9, top: -11.03, bottom: -11.8, landing: 0.1, tread: 0.36, riser: 0.155, cheeks: null, rails: null }),
      rail(840.3, 609.3, 611.1, -11.03, -11.8), rail(842.05, 609.3, 611.1, -11.03, -11.8),
    ],
  },
  {
    footprints: [-11964909],
    ownWalls: true,
    // The ground floor only, so that people can walk under both bridges.
    rings: ([
      [[822.75, 552.2], [841.85, 552.2], [841.85, 577.9], [839.4, 577.9], [839.4, 596.3], [829.1, 596.3], [829.1, 590.8], [826.3, 590.8], [826.3, 577.9], [822.75, 577.9]],
      [[789.15, 580.9], [819.05, 580.9], [819.05, 599.65], [789.15, 599.65]],
      [[846.95, 579], [865.9, 579], [865.9, 625], [846.95, 625]],
    ] as Pt[][]).map((ring) => ring.map(([x, z]) => ({ x, z }))),
  },
);

