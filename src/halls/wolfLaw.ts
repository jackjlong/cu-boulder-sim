import {
  arc, arched, beside, block, box, curtain, facing, flat, glassDoors, hallSite, loggia, louvred, panel, punched, row, scanned, steps, storefront, vent, type At, type FaceSpec, type Mass, type Opening, type Part, type Row, type ScanPlane,
} from "../kit/index.ts";
import { drum, lantern, lawStone, lawUprights, letters, slopeWall } from "./parts/kittredge.ts";

// Wolf Law Building, 2006. Two library wings that step up in tiers around a south-west court, gabled towers at their ends,
// and offices outside them. Roofs, court walls and seats: laser scan, 2020. Windows: four photographs on Wikimedia Commons
// (refs wolf-540000, wolf-sw, wolf-529539 and wolf-527077), cameras solved to about 0.2 m. The name over the east door:
// wolf-2023. No photograph shows the north side, the round west bay or the low east halls, so they repeat the same parts.

const floor = -5; // scan: the paving at the court door. The lawn is at -5.6 and the east side near -8.6.
const up = (y: number) => y - floor;
const EAST = -9.15; // scan: the drive under the east towers

const eaves = { over: 0.4, overRake: 0.3, thick: 0.26, edge: "copper", soffit: "boarding", gutter: "copper", caps: "tiles", tails: 0 } as const;
const dark = { kind: "sash", finish: "black", frame: 0.05 } as const;
const at = (axis: "x" | "z", ...list: number[]): At => beside(...list.map((v) => (axis === "x" ? [v, 0] : [0, v]) as [number, number]));
const run = (from: number, step: number, count: number) => Array.from({ length: count }, (_, i) => from + step * i);
const glass = (w: number, h: number, lights: [number, number] = [2, 2], more: object = {}): Opening => punched({ w, h, deep: 0.2, surround: null, sill: null, fill: { ...dark, lights }, ...more });
/** A window under a flat arch of upright stones, with a stone sill. */
const sash = (w: number, h: number): Opening => glass(w, h, [2, 3], { sill: { high: 0.1, out: 0.06 }, lintel: { finish: lawUprights, high: 0.36, horn: 0.04, out: 0.02 } });
const stone = (w: number, h: number): Opening => panel({ w, h, deep: 0.05, fill: { kind: "blind", finish: "limestone" } });
const iron = (w: number, h: number): Opening => panel({ w, h, deep: 0.13, fill: { kind: "blind", finish: "black", panel: true } });
const frame = (w: number, h: number, more: object = {}): Opening => punched({ w, h, relief: true, sill: null, surround: { finish: "limestone", wide: 0.15, head: 0.42, out: 0.03 }, ...more });
/** Limestone round a group of openings. From afar it is left out. */
const trim = (sill: number, where: At, o: Opening): Row => ({ ...row(sill, where, o), far: false });
const curved = (w: number, h: number): Opening => arched({ w, h, head: "segment", rise: w * 0.16, deep: 0.2, surround: { finish: "limestone", wide: 0.13, out: 0.02 }, sill: { high: 0.1 }, fill: { ...dark, lights: [2, 3] } });

const irons: Part[] = [];
/**
 * A library bay: one opening from the ground to the eave, with an iron panel at each floor. Heights run from the foot up,
 * glass and iron in turn. `plane` is the wall and `faces` its bearing. The panels are a part of their own, so that the
 * far version stays one opening.
 */
const bays = (faces: number, plane: number, places: readonly number[], w: number, y: readonly number[]): Row[] => {
  const axis = faces % 180 ? "z" : "x", last = y.length - 1;
  irons.push(({ sink }) => {
    if (sink.far) return;
    for (const v of places) {
      const f = axis === "x" ? facing(v, 0, plane, faces) : facing(plane, 0, v, faces);
      // A short transom at the top of the tall ground-floor lights (wolf-sw).
      if (y === COURT) {
        block(sink, "black", f, [-w / 2, w / 2], [-1.68, -1.62], [-0.2, -0.045], { left: false, right: false });
        block(sink, "limestone", f, [-w / 2 - 0.16, w / 2 + 0.16], [-5.06, -4.86], [-0.2, 0.09], { bottom: false });
      }
      for (let i = 1; i < last; i += 2) {
        block(sink, "black", f, [-w / 2, w / 2], [y[i], y[i + 1]], [-0.24, -0.11], { left: false, right: false, top: false });
        for (const u of [-w / 4, w / 4]) block(sink, "black", f, [u - 0.17 * w, u + 0.17 * w], [y[i] + 0.28, y[i + 1] - 0.28], [-0.11, -0.06]);
      }
    }
  });
  const h = y[last] - y[0];
  return [row(up(y[0]), at(axis, ...places), storefront({ w, h, cols: 2, rows: y.slice(1).map((v, i) => (v - y[i]) / h), stone: 0.05, cross: 0.08, stoneFinish: "black", deep: 0.2, surround: { finish: "limestone", wide: 0.145, head: 0.42, out: 0.03 }, fill: { ...dark, frame: 0.04, lights: [1, 1] } }))];
};
const COURT = [-5.05, -0.97, 0.53, 3.43, 4.93, 6.19], LOWER = [-8.3, -5.6, -4.1, -1.22, 0.28, 1.54];
/** The gabled halls have two storeys of glass with one iron panel. */
const hallBays = (faces: number, plane: number, places: readonly number[], w: number, foot: number) => bays(faces, plane, places, w, [foot, -2.1, -0.7, 0.85]);
/** Small lights in a limestone band under the third eave, in one long opening with stone piers between them. */
const band = (axis: "x" | "z", from: number, step: number, count: number, w = 0.95): FaceSpec["rows"] =>
  [row(up(8.42), at(axis, from + (step * (count - 1)) / 2), curtain({ w: step * (count - 1) + w, h: 1.4, cols: count, rows: 1, stone: step - w, deep: 0.18, stoneFinish: lawStone, fill: { ...dark, lights: [2, 2] } }))];
const lintel = [{ y: up(9.82), high: 0.36, out: 0.05 }, { y: up(8.3), high: 0.12, out: 0.05 }];
/** Three slots under a gable. */
const slots = (axis: "x" | "z", v: number, y: number): Row[] => [{ ...row(up(y), at(axis, v - 0.42, v + 0.42), vent({ w: 0.17, h: 0.8, deep: 0.12 })), far: false }, { ...row(up(y + 0.35), at(axis, v), vent({ w: 0.17, h: 0.8, deep: 0.12 })), far: false }];

// In wolf-540000 the two south-facing bays have paired glazed leaves under
// the iron panels. Keep the same continuous stone surround as the side bays.
const hallDoors = at("x", 693.3, 696.3);
const hallFront = [
  trim(0, hallDoors, frame(1.6, 5.85)),
  row(0, hallDoors, glassDoors({ w: 1.6, h: 2.9, deep: 0.2, surround: null, doors: { leaf: 2.25, finish: "black" } })),
  row(up(-2.1), hallDoors, iron(1.6, 1.4)),
  row(up(-0.7), hallDoors, glass(1.6, 1.55, [2, 1])),
];

// The raised outer bead follows the segmental head and returns down both jambs.
const courtArch = (where: At, foot: number, w: number, top: number, rise: number, wide: number, out: number) => {
  const course = (inset: number, width: number, depth: number) =>
    trim(up(foot), where, frame(w + 2 * inset, top - foot + inset, {
      head: "segment", rise, surround: { finish: "limestone", wide: width, head: width * 1.25, out: depth },
    }));
  return [course(0, wide, out), course(wide * 0.58, wide * 0.26, out + 0.055)];
};

// Projecting sill and drip above the recessed doors, stepped jamb feet,
// and the dark corner stiles of the suspended yellow lantern.
const courtTrim = (x: number, z: number, faces: number, foot: number, niche: number): Part => ({ sink }) => {
  if (sink.far) return;
  const f = facing(x, 0, z, faces);
  block(sink, "limestone", f, [-1.16, 1.16], [0.36, 0.5], [-0.06, 0.1]);
  block(sink, "limestone", f, [-1.16, 1.16], [-2.15, -2.02], [-0.06, 0.12]);
  for (const side of [-1, 1]) {
    const jamb = f.shift(side * 1.32);
    block(sink, "limestone", jamb, [-0.17, 0.17], [foot, foot + 0.43], [0, 0.15], { bottom: false });
    block(sink, "limestone", jamb, [-0.18, 0.18], [foot + 0.43, foot + 0.51], [0, 0.17]);
    const u = niche + side * 0.19;
    for (const depth of [0.11, 0.51]) {
      block(sink, "black", f, [u - 0.018, u + 0.018], [-1.78, -1.03], [depth - 0.018, depth + 0.018], { back: true });
    }
  }
  block(sink, "steel", f, [niche - 0.07, niche + 0.07], [-0.76, -0.38], [-0.06, 0.025]);
};

/** Tower front to the court: loggia, tall curved window, doors, and a narrow niche on one side with a lantern. */
const court = (axis: "x" | "z", c: number, niche: number, foot = floor): Row[] => {
  const mid = at(axis, c), side = at(axis, niche);
  return [
    ...slots(axis, c, 13),
    trim(up(9.05), mid, frame(3.6, 1.9, { surround: { finish: "limestone", wide: 0.16, head: 0.3, out: 0.06, foot: true } })), row(up(9.05), mid, loggia({ w: 1.04, h: 1.9, bays: 3, pier: 0.24, columns: { radius: 0.11, base: 0.08, capital: 0.12 }, deep: 1.5, rail: 0 })),
    ...courtArch(mid, foot, 2.3, 6.6, 0.4, 0.34, 0.06),
    row(up(4.4), mid, arched({ w: 2.3, h: 2.2, head: "segment", rise: 0.4, deep: 0.2, surround: null, sill: null, fill: { ...dark, lights: [3, 1] } })),
    row(up(2.4), mid, axis === "x" ? stone(2.3, 2) : iron(2.3, 2)),
    row(up(0.5), mid, glass(2.3, 1.9, [2, 1])),
    row(up(-2.15), mid, stone(2.3, 2.65)),
    row(up(foot), mid, glassDoors({ w: 2.3, h: -2.15 - foot, deep: 0.35, surround: null, doors: { leaf: 2.3, finish: "black" } })),
    ...courtArch(side, foot, 0.95, 3.25, 0.2, 0.24, 0.04),
    row(up(0.45), side, arched({ w: 0.95, h: 2.8, head: "segment", rise: 0.2, deep: 0.2, surround: null, sill: null, fill: { ...dark, lights: [1, 1] } })), row(up(-2.15), side, stone(0.95, 2.6)), row(up(foot), side, glass(0.95, -2.15 - foot, [1, 1])),
  ];
};
/** Tower front to the east, one storey lower at the foot. Photo wolf-2023. */
const eastFront = (c: number, door: number, niche: number, w: number): Row[] => {
  const mid = at("z", door), side = at("z", niche);
  return [
    ...slots("z", c, 13), trim(up(9.05), at("z", c), frame(3.6, 1.9, { surround: { finish: "limestone", wide: 0.16, head: 0.3, out: 0.06, foot: true } })), row(up(9.05), at("z", c), loggia({ w: 1.04, h: 1.9, bays: 3, pier: 0.24, columns: { radius: 0.11, base: 0.08, capital: 0.12 }, deep: 1.5 })),
    row(up(4.4), at("z", w), sash(1.35, 1.35)),
    trim(up(EAST), mid, frame(2.56, 3.8 - EAST, { head: "segment", rise: 0.4, surround: { finish: "limestone", wide: 0.36, head: 0.42, out: 0.06 } })),
    row(up(1.35), mid, arched({ w: 2.56, h: 2.45, head: "segment", rise: 0.4, deep: 0.22, surround: null, sill: null, fill: { ...dark, lights: [3, 1] } })), row(up(-0.6), mid, stone(2.56, 1.95)), row(up(-3.55), mid, glass(2.56, 2.95, [3, 1])), row(up(-5.7), mid, stone(2.56, 2.15)),
    row(up(EAST), mid, glassDoors({ w: 2.56, h: -5.7 - EAST, deep: 0.35, surround: null, doors: { leaf: 2.75, finish: "black" } })),
    trim(up(EAST), side, frame(1.1, -1.85 - EAST, { head: "segment", rise: 0.2, surround: { finish: "limestone", wide: 0.3, head: 0.34, out: 0.06 } })),
    row(up(-3.55), side, arched({ w: 1.1, h: 1.7, head: "segment", rise: 0.2, deep: 0.22, surround: null, sill: null, fill: { ...dark, lights: [1, 1] } })), row(up(-5.75), side, stone(1.1, 2.2)), row(up(EAST), side, glass(1.1, -5.75 - EAST, [1, 1])),
  ];
};
const belt = [{ y: up(8.72), high: 0.2, out: 0.05 }];

type Spec = { name: string; at: [number, number, number, number]; planes: ScanPlane[]; faces?: FaceSpec[]; edges?: object } & Partial<Omit<Mass, "outline" | "roof" | "faces" | "name">>;
const mass = ({ name, at: [w, e, n, s], planes, edges, ...rest }: Spec): Mass => ({ name, outline: box(w, e, n, s), roof: scanned(planes, { ...eaves, ...edges }), ...rest });
const deck = (name: string, w: number, e: number, n: number, s: number, y: number): Mass => ({ name, outline: box(w, e, n, s), roof: flat({ y }) });

const ew = { w: [738.99, 16.07, 836.46, 21.9, 270], e: [744.31, 16.05, 832.88, 21.7, 90] } as { w: ScanPlane; e: ScanPlane };
const southS: ScanPlane = [743.1, 12.74, 869.9, 21.4, 180];
const northLean: ScanPlane = [760.96, 3.79, 808.71, 22.2, 0], southHallN: ScanPlane = [762.49, 3.79, 863.22, 22.4, 0], southHallS: ScanPlane = [759.83, 4.38, 867.16, 22.8, 180];

const masses: Mass[] = [
  // Towers.
  mass({
    name: "court tower", at: [697.2, 705.55, 826.85, 841.95], planes: [[699.01, 14.29, 834.73, 22.2, 270], [703.36, 14.44, 833.97, 22.2, 90]], bands: belt,
    faces: [{ on: "s", rows: court("x", 701.3, 703.15) }, { on: "w", rows: [{ ...row(up(8.9), at("z", 838.4), curved(1, 1.75)), far: false }] }],
  }),
  mass({
    name: "south tower", at: [723.65, 738.6, 853.15, 861.65], planes: [[731.41, 14.49, 855.49, 22.2, 0], [730.89, 14.24, 859.87, 22.2, 180]], bands: belt, edges: { pipes: [[2, 14.45]] },
    faces: [{ on: "w", rows: court("z", 857.45, 855.5, -5.65) }, { on: "s", rows: [{ ...row(up(8.6), at("x", 727.05), curved(1.15, 1.9)), far: false }] }],
  }),
  mass({
    name: "north-west tower", at: [697.2, 705.55, 805.75, 821.5], planes: [[699.02, 14.27, 813.29, 22, 270], [703.72, 14.31, 813.49, 21.7, 90]], bands: belt,
    faces: [{ on: "n", rows: [...slots("x", 701.4, 13), row(up(8.9), at("x", 699.9, 702.9), curved(1.1, 1.8)), row([up(4.4), up(0.1)], at("x", 699.9, 702.9), sash(1.3, 1.6)), row(up(-5.05), at("x", 701.4), glassDoors({ w: 2, h: 2.9, surround: { finish: "limestone", wide: 0.3 }, doors: { leaf: 2.3, finish: "black" } }))] }],
  }),
  mass({
    name: "south-east tower", at: [744.35, 760.45, 853.15, 861.65], planes: [[752.31, 14.7, 855.3, 21.9, 0], [751.58, 14.54, 859.9, 22.2, 180]], bands: belt,
    faces: [
      { on: "e", rows: eastFront(857.4, 858.15, 855.75, 855.4) },
      { on: "n", rows: [row(up(10.95), at("x", 752, 754.5, 757, 759.4), louvred({ w: 1.55, h: 1.55, surround: null, sill: null, fill: { kind: "louvre", finish: "black" } })), { ...row(up(7.7), at("x", 751.4), sash(0.9, 1.3)), far: false }] },
    ],
  }),
  mass({
    name: "north-east tower", at: [744, 760.45, 815.95, 824.1], planes: [[754, 14.1, 817.1, 22, 0], [753.72, 14.35, 822.11, 22.2, 180]], bands: belt,
    faces: [{ on: "e", rows: eastFront(820.05, 819.25, 821.65, 822.05) }, { on: "s", rows: [{ ...row(up(7.7), at("x", 751.4), sash(0.9, 1.3)), far: false }] }],
  }),
  mass({
    name: "north gable", at: [741.75, 750.4, 805.75, 820], planes: [[743.6, 14.27, 812.63, 21.7, 270], [748.06, 14.43, 811.28, 21.8, 90]], bands: belt,
    faces: [{ on: "n", rows: [...slots("x", 746, 13), row(up(8.9), at("x", 744.4, 747.6), curved(1.1, 1.8)), row([up(4.4), up(0.1), up(-4.3)], at("x", 744.4, 747.6), sash(1.3, 1.6))] }],
  }),

  // The library: the top storey, the lookout, then the tiers from the top down.
  mass({ name: "lookout", at: [733.85, 742.15, 824, 828.8], foot: 14.4, planes: [[737.67, 19.5, 827.62, 21.3, 180], [737.76, 19.57, 824.97, 21.4, 0]], faces: [{ on: "s", rows: [row(up(14.5), at("x", 735.1), arched({ w: 0.75, h: 4, deep: 0.15, surround: { finish: "limestone", wide: 0.1 }, sill: null, fill: { ...dark, lights: [1, 1] } })), row(up(16.9), at("x", 737.3, 739.6), arched({ w: 0.9, h: 1.65, surround: null, fill: { ...dark, lights: [2, 2] } }))] }, { on: ["w", "e"], rows: [row(up(17.6), at("z", 826.4), arched({ w: 1.15, h: 1.5, surround: null, fill: { ...dark, lights: [2, 2] } }))] }] }),
  mass({ name: "south wing, top", at: [717.95, 745, 819.75, 828.95], planes: [[737.97, 15.53, 820.28, 22.8, 0], [725.27, 16.2, 826.43, 22.1, 180]] }),
  mass({
    name: "east wing, top", at: [737.1, 746.5, 821, 844.2], planes: [ew.w, ew.e],
    faces: [{ on: "e", rows: [row(up(12.55), at("z", ...run(826.05, 1.68, 10)), louvred({ w: 1.15, h: 1.35, surround: null, sill: null, fill: { kind: "louvre", finish: "black" } }))] }, { on: "s", rows: [row(up(12.45), at("x", 741.8), curtain({ w: 8.3, h: 2.5, cols: 8, rows: 2, stone: 0.08, stoneFinish: "black", fill: { ...dark, frame: 0.02 } }))] }],
  }),
  mass({ name: "south wing, band", at: [705, 735, 827, 832.15], planes: [[720.13, 11.69, 830.64, 22.2, 180]], faces: [{ on: "s", bands: lintel, rows: band("x", 706.5, 1.6, 15) }] }),
  mass({ name: "south wing, court", at: [705, 731, 830, 836.05], planes: [[719.48, 7.57, 833.92, 20.4, 180]], edges: { pipes: [[2, 6.6], [2, 16.8]] }, faces: [{ on: "s", rows: bays(180, 836.05, [707.2, 710.5, 713.8, 717.1, 720.4, 723.7, 727], 1.75, COURT) }] }),
  mass({ name: "south wing, north band", at: [705, 742.5, 816.45, 821], planes: [[723.04, 11.7, 817.57, 21.8, 0]], faces: [{ on: "n", bands: lintel, rows: band("x", 706.7, 1.6, 22) }] }),
  mass({ name: "south wing, north tier", at: [705, 742.5, 812.35, 818], planes: [[723.71, 7.39, 813.81, 21.6, 0]], faces: [{ on: "n", rows: [row(up(4.4), at("x", ...run(707.6, 3.3, 11)), sash(1.35, 1.35))] }] }),
  mass({ name: "south wing, north foot", at: [705, 742.5, 808.95, 814], planes: [[723.02, 3.16, 810.23, 21.6, 0]], faces: [{ on: "n", rows: bays(0, 808.95, run(707.6, 3.3, 11), 1.75, [-5.3, -1.22, 0.28, 1.54]) }] }),
  mass({ name: "east wing, band", at: [746.8, 749.95, 823, 853.3], planes: [[748.23, 11.66, 839.44, 21.4, 90]], faces: [{ on: "e", bands: lintel, rows: band("z", 826, 1.69, 16, 1.15) }] }),
  mass({ name: "east wing, upper tier", at: [746, 753.6, 823, 853.3], planes: [[751.97, 7.37, 838.65, 21.3, 90]], faces: [{ on: "e", rows: [row(up(4.4), at("z", ...run(827.05, 3.3, 8)), sash(1.4, 1.35))] }] }),
  mass({ name: "east wing, foot", at: [750, 757.35, 823, 853.3], planes: [[755.29, 3.24, 839.51, 21.4, 90]], edges: { pipes: [[1, 0.8], [1, 29.5]] }, faces: [{ on: "e", rows: bays(90, 757.35, run(827, 3.31, 8), 1.9, LOWER) }] }),
  mass({ name: "east wing, court band", at: [733.4, 736.9, 829, 853.3], planes: [[734.99, 11.67, 842.63, 21.8, 270]], faces: [{ on: "w", bands: lintel, rows: band("z", 833.4, 1.58, 13) }] }),
  mass({ name: "east wing, court", at: [729.75, 737, 832, 853.3], planes: [[731.72, 7.56, 842.38, 21.3, 270]], edges: { pipes: [[3, 6]] }, faces: [{ on: "w", rows: bays(270, 729.75, [837.8, 841.1, 844.4, 847.7, 851], 1.75, COURT) }] }),
  deck("west roof", 692.4, 700, 814.8, 829.8, 12.23), deck("middle roof", 699, 719, 819, 829, 12.23), deck("east roof", 736.7, 747, 843.5, 862, 12.21), deck("south roof", 734.2, 752.8, 860.5, 867.4, 12.21),

  // West offices.
  mass({
    name: "west offices", at: [687.1, 693.3, 808.4, 835.4], planes: [[688.6, 12.63, 823.84, 20.3, 270], [691.54, 12.7, 834.12, 22.8, 90]],
    faces: [
      { on: "s", rows: [row(up(8.93), at("x", 689.4, 691.1), curved(1.05, 1.5)), row(up(4.47), at("x", 688.8, 690.6, 692.4), sash(1.25, 1.65))] },
      { on: "n", rows: [row(up(8.93), at("x", 689.4, 691.1), curved(1.05, 1.5)), row(up(4.47), at("x", 688.9, 691.4), sash(1.3, 1.65))] },
      { on: "w", rows: [row(up(8.75), at("z", ...run(810.6, 3.6, 7)), sash(1.3, 1.6)), row([up(4.4), up(0.6)], at("z", 820.4, 824.6), sash(1.3, 1.65))] },
    ],
  }),
  mass({ name: "west offices, south link", at: [692, 698, 829.3, 835.35], planes: [[693.76, 12.12, 833.21, 22, 180], [694, 12.6, 830.2, 22, 0]], faces: [{ on: "s", bands: [{ y: up(10.36), high: 0.32, out: 0.05 }], rows: [row(up(8.95), at("x", 694.1, 695.55, 697), glass(1.12, 1.4))] }] }),
  mass({ name: "west offices, north link", at: [692, 698, 808.45, 815.3], planes: [[693.68, 12.14, 811.23, 21.5, 0], [694, 12.6, 814.4, 22, 180]], faces: [{ on: "n", bands: [{ y: up(10.36), high: 0.32, out: 0.05 }], rows: [row(up(8.95), at("x", 694.1, 695.55, 697), glass(1.12, 1.4))] }] }),
  mass({ name: "west skirt, south", at: [683.3, 690, 827, 834.9], planes: [[684.78, 7.35, 831.59, 21.2, 270]], faces: [{ on: "w", rows: [row([up(4.4), up(0.6)], at("z", 829, 832.6), sash(1.3, 1.65)), { ...row(up(-3.7), at("z", 829, 832.6), sash(1.3, 1.65)), far: false }] }] }),
  mass({ name: "west skirt, north", at: [683.3, 690, 808.95, 817.9], planes: [[685.43, 7.58, 813.16, 21.9, 270]], faces: [{ on: "w", rows: [row([up(4.4), up(0.6)], at("z", 810.4, 813.6), sash(1.3, 1.65)), { ...row(up(-3.7), at("z", 810.4, 813.6), sash(1.3, 1.65)), far: false }] }] }),
  {
    // Survey and scan: one round storey with a flat roof.
    name: "west bay", outline: [[690, 814.5], [690, 831], [682, 831], [679.7, 828.2], [678.65, 826.7], [677.75, 824.2], [677.75, 821.3], [678.55, 818.5], [679.45, 816.6], [680.55, 815.3], [680.55, 814.5]],
    roof: flat({ y: -0.7, parapet: 0.35, wall: 0.35, copingHigh: 0.14 }),
    faces: [{ on: [3, 4, 5, 6, 7], rows: [row(up(-4.2), [-1.2], glass(1.15, 2.2, [2, 2], { surround: { finish: "limestone", wide: 0.14 } }))] }, { on: 2, rows: [row(up(-4.2), [1.8], glass(1.3, 2.2))] }],
  },
  mass({
    name: "south-west foot", at: [683.9, 692, 832, 838.9], planes: [[688.13, 3.12, 837.52, 21.9, 180]],
    faces: [{ on: "s", rows: [row(up(-0.17), at("x", 684.75, 686.8, 689.6), sash(1.2, 1.65)), row(0, at("x", 690.0), glassDoors({ w: 1.1, h: 2.3, surround: null, doors: { leaves: 1, leaf: 2.15, finish: "black" } }))] }, { on: "w", rows: [{ ...row(up(-0.17), at("z", 837.2), sash(1.2, 1.65)), far: false }] }],
  }),
  mass({
    name: "court hall", at: [690.55, 698.55, 834, 846.2], planes: [[693.27, 3.58, 841.29, 22, 270], [696.97, 3.22, 843.89, 21.2, 90]],
    faces: [{ on: "s", rows: [...slots("x", 694.7, 2.45), ...hallFront] }, { on: "w", rows: hallBays(270, 690.55, [841.2, 843.9], 1.2, -4.95) }],
  }),
  mass({ name: "north foot", at: [683.3, 697.5, 805.8, 811], planes: [[685.69, 3.13, 806.9, 22.1, 0]], faces: [{ on: "n", rows: [row(up(-5.75), at("x", 685.2), glassDoors({ w: 1.9, h: 2.6, surround: { finish: "limestone", wide: 0.25 }, doors: { leaf: 2.2, finish: "black" } }))] }, { on: "w", rows: [{ ...row([up(-0.17), up(-4.1)], at("z", 807.2), sash(1.2, 1.65)), far: false }] }] }),
  mass({ name: "north hall", at: [687.45, 698.6, 802.25, 808], planes: [[691.26, 4.19, 805.17, 22.4, 270], [696.19, 3.59, 803.68, 21.9, 90]], faces: [{ on: "n", rows: [...slots("x", 693, 2.7), ...hallBays(0, 802.25, [690.2, 693, 695.8], 1.5, -4.8)] }] }),

  // South offices.
  mass({
    name: "south offices, west gable", at: [730.45, 734.3, 866.2, 871.9], planes: [southS, [731.47, 12.41, 866.46, 22.6, 0]],
    faces: [{ on: "s", rows: [row(up(8.75), at("x", 732.5), sash(1.45, 1.65))] }, { on: "w", rows: [row(up(8.95), at("z", 867.3, 869), curved(1, 1.95)), row(up(4.5), at("z", 867.5, 869.4), sash(1, 2.05))] }],
  }),
  mass({
    name: "south offices, east gable", at: [753.4, 757.45, 866.2, 871.9], planes: [southS, [755.2, 12.64, 867.06, 22.7, 0]],
    faces: [{ on: "s", rows: [row(up(8.75), at("x", 755.7), sash(1.45, 1.65))] }, { on: "e", rows: [row(up(8.95), at("z", 868.2, 870), curved(1, 1.95)), row(up(4.4), at("z", 868.2, 870.2), sash(1.2, 1.6))] }],
  }),
  mass({
    name: "south offices", at: [733, 755, 868.4, 871.9], planes: [southS], edges: { pipes: [[2, 5.8]] },
    faces: [{ on: "s", rows: [row(up(8.75), at("x", 736.2, 740, 743.8, 751.6), sash(1.45, 1.65)), row(up(-3.9), at("x", 743.6), glass(1.7, 9.7, [2, 7], { surround: { finish: "limestone", wide: 0.18, head: 0.42 } }))] }],
  }),
  mass({ name: "south offices, west link", at: [730.9, 734.6, 860.5, 867], planes: [[732.72, 12.24, 864.13, 21.8, 270]], faces: [{ on: "w", bands: [{ y: up(10.36), high: 0.32, out: 0.05 }], rows: [row(up(8.95), at("z", 862.6, 863.9, 865.2), glass(1, 1.4)), { ...row(up(4.5), at("z", 865.3), sash(1, 2.05)), far: false }] }] }),
  mass({ name: "south offices, east link", at: [752.4, 757.05, 860.5, 867], planes: [[754.55, 12.02, 864.25, 21.7, 90]], faces: [{ on: "e", bands: [{ y: up(10.36), high: 0.32, out: 0.05 }], rows: [row(up(8.95), at("z", 863.1, 864.5, 865.8), glass(1, 1.4))] }] }),
  mass({ name: "south skirt, west", at: [730.45, 737.75, 868, 875.1], planes: [[732.9, 7.42, 873.76, 22.2, 180]], faces: [{ on: "s", rows: [row(up(4.5), at("x", 733.3, 735.6), sash(1.2, 1.5)), row(up(0.1), at("x", 733.2, 735.5), sash(1.2, 1.8)), row(up(-4.3), at("x", 733.1, 735.4), sash(1.2, 2.5))] }] }),
  mass({ name: "south skirt, east", at: [749.25, 757.45, 868, 875.1], planes: [[752.98, 7.46, 873.72, 21.9, 180]], faces: [{ on: "s", rows: [row(up(4.35), at("x", 753.2, 755.6), sash(1.05, 1.45)), row(up(-0.1), at("x", 753, 755.4), sash(1.05, 1.85)), row(up(-4.5), at("x", 752.8, 755.2), sash(1.05, 2.6))] }] }),
  mass({ name: "south-west skirt", at: [726.65, 732, 866.5, 875.1], planes: [[727.72, 2.99, 871.44, 20.3, 270]], faces: [{ on: "w", rows: [row(up(-0.1), at("z", 869.05, 870.8, 872.55), sash(1, 1.6))] }] }),
  mass({
    name: "south hall", at: [719.05, 732, 860.3, 868.1], planes: [[720.88, 3.21, 861.7, 22.1, 0], [724.14, 3.6, 865.37, 22.4, 180]],
    faces: [{ on: "w", rows: [...slots("z", 864.1, 2.45), ...hallBays(270, 719.05, [863, 865.7], 1.35, -4.6)] }, { on: "s", rows: hallBays(180, 868.1, [721.3, 723.95], 1.55, -4.6) }],
  }),
  mass({ name: "south-east skirt", at: [755, 760.1, 868, 875.1], planes: [[758.18, 3.27, 872.74, 21, 90]], faces: [{ on: "s", rows: [{ ...row([up(0.1)], at("x", 758.8), sash(1.05, 1.5)), far: false }] }, { on: "e", rows: [{ ...row([up(-0.1), up(-4.4)], at("z", 873.4), sash(1.05, 1.65)), far: false }] }] }),
  mass({ name: "south-east hall", at: [755, 763.85, 860.65, 871.5], planes: [southHallN, southHallS], faces: [{ on: "e", rows: [row([up(-0.3), up(-3.9)], at("z", 862.7, 866.1, 869.5), sash(1.3, 1.7)), row(up(-8.3), at("z", 862.7, 866.1, 869.5), sash(1.3, 2.4))] }] }),

  // North-east offices. The survey has a door on the north side, one storey below the court.
  mass({
    name: "north-east offices", at: [749.5, 758.9, 808, 811.6], planes: [[754.08, 11.66, 808.94, 21.5, 0], [756.69, 11.76, 811.89, 21.3, 90]],
    faces: [{ on: "n", rows: [row(up(8.75), at("x", 752.6, 756.2), sash(1.45, 1.6)), row(up(5.4), at("x", 752.6, 756.2), sash(1.3, 1.5))] }, { on: "e", rows: [row(up(8.75), at("z", 809.9), sash(1.3, 1.6))] }],
  }),
  { name: "north-east roof", outline: box(749.5, 758.6, 811, 817), roof: flat({ y: 11.84, parapet: 0.15, wall: 0.3, copingHigh: 0.12 }), faces: [{ on: "e", rows: [{ ...row([up(8.75)], at("z", 814), sash(1.3, 1.6)), far: false }] }] },
  mass({ name: "north-east hall", at: [749.25, 760.45, 802.25, 810], planes: [[751.39, 3.63, 803.75, 21.9, 270], [756.77, 3.96, 804.59, 22.1, 90]], faces: [{ on: "n", rows: [...slots("x", 754.1, 2.7), row([up(-0.6), up(-4.6)], at("x", 751.4, 754.1, 756.8), sash(1.3, 1.9)), row(up(-9.1), at("x", 753.7), glassDoors({ w: 2, h: 2.7, surround: { finish: "limestone", wide: 0.3 }, doors: { leaf: 2.3, finish: "black" } }))] }] }),
  mass({ name: "north-east lean-to", at: [752, 760.9, 806.3, 817], planes: [northLean] }),
  mass({ name: "north-east porch", at: [757, 763.7, 806.3, 816.9], planes: [northLean, [762, 3.5, 814.2, 22, 180]], faces: [{ on: "e", rows: [...slots("z", 811.4, 2.6), row([up(-0.6), up(-4.6)], at("z", 809, 813.8), sash(1.3, 1.8)), row(up(-8.6), at("z", 809, 813.8), sash(1.3, 2.4))] }] }),
];

// The court: a round pier at the gate, the garden wall, three curved seats and the steps to the lawn. All from the scan.
const ring = (x: number, z: number, r: number, from: number, to: number, n: number, y: number) => arc(x, z, r, from, to, n).map(([a, b]) => [a, y, b] as const);

const seat = (x: number, z: number, r: number, from: number, to: number, n: number, y: number, thick: number, high: number): Part => (s) =>
  slopeWall({ path: ring(x, z, r, from, to, s.sink.far ? 3 : n, y), thick, finish: lawStone, high })(s);

export const wolfLaw = hallSite(
  {
    name: "Wolf Law Building",
    floor,
    walls: lawStone,
    masses,
    parts: [
      ...irons,
      courtTrim(701.3, 841.95, 180, floor, 1.85),
      courtTrim(723.65, 857.45, 270, -5.65, -1.95),
      drum({ at: [680.5, 861.1], radius: 1.25, top: -2.25, finish: lawStone }), drum({ at: [680.4, 852.7], radius: 1.05, top: -2.36, finish: lawStone }),
      // The flue on the court hall.
      ({ sink }) => { if (!sink.far) { const f = facing(690.9, 0, 838, 180); block(sink, "copper", f, [-0.34, 0.34], [2.5, 2.95], [-0.34, 0.34], { back: true }); block(sink, "copper", f, [-0.21, 0.21], [2.95, 3.95], [-0.21, 0.21], { back: true }); } },
      slopeWall({ path: [[679.75, -4.08, 862.2], [679.75, -4.12, 877.7], [703, -4.15, 877.65], [727.35, -4.15, 877.5]], thick: 0.48, finish: lawStone, cap: lawStone, lip: 0.03 }),
      seat(700.8, 857.2, 6.05, 32, 160, 14, -4.42, 1, 0.16),
      seat(700.8, 857.2, 5.4, 190, 238, 6, -4.5, 0.5, 0.14),
      seat(688.6, 858, 5.9, -47, 47, 10, -4.5, 0.45, 0.14),
      steps({ at: [701.6, 862.7], faces: "s", wide: 2.6, top: -5, bottom: -5.62, landing: 0.02, tread: 0.4, riser: 0.155, finish: "panels", cheeks: null, rails: null }),
      steps({ at: [690.4, 860.8], faces: "s", wide: 11.6, top: -5.06, bottom: -5.58, landing: 0.02, tread: 0.75, riser: 0.17, finish: "panels", cheeks: null, rails: null }),
      letters({ text: "WOLF", at: [760.4, 819.25], faces: 90, y: -4.55, high: 0.26 }), letters({ text: "LAW BUILDING", at: [760.4, 819.25], faces: 90, y: -4.88, high: 0.19 }),
      lantern({ at: [760.4, 821.65], faces: 90, y: -5.4 }), lantern({ at: [760.4, 855.75], faces: 90, y: -5.4 }),
      lantern({ at: [703.15, 841.9], faces: 180, y: -1.75 }), lantern({ at: [723.7, 855.5], faces: 270, y: -1.75 }),
    ],
  },
  { footprints: [-12098405], asDrawn: true },
);
