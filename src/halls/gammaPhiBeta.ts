import { hedges } from "../hedge.ts";
import {
  asphaltShingles, beside, block, blocks, box, chimney, clapboard, facing, flat, hallSite, paintedRail, paintedWood, punched, row, scanned, serviceDoor, shed, stucco,
  wallShingles, type Edges, type Finish, type Mass, type Opening, type Part, type Pt, type Row,
} from "../kit/index.ts";
import { frontWalk } from "./parts/frontWalk.ts";
import { entrance, gammaDoor } from "./parts/gammaDoor.ts";
import { gammaGrounds, sidewalk } from "./parts/gammaGrounds.ts";
import { FLOOR, gammaPortico } from "./parts/gammaPortico.ts";
import { BIG, courses, DOOR, dress, EAST, fittings, NORTH, RIDGE, roofEdges, SMALL, SOUTH, WEST, type GammaPaint } from "./parts/gammaWalls.ts";

// Gamma Phi Beta, 935 16th Street. Walls, roofs and chimneys: 2020 laser scan. The front: three photographs whose cameras were solved
// against that scan. The house really stands 0.7 degrees off the axes used here. A tree hides the small north gable in every
// photograph, so its size is measured and its windows and trim are guesses. The back is known only from one picture from the air.

const mix = [{ color: [0.215, 0.083, 0.05], share: 5 }, { color: [0.25, 0.112, 0.07], share: 3 }, { color: [0.155, 0.056, 0.038], share: 3 }, { color: [0.285, 0.15, 0.1], share: 1 }] as const;
const laid = { gap: 0.0105, rough: 0.03, vary: 0.17, joint: [0.42, 0.35, 0.27], mix } as const;
const white = paintedWood([0.76, 0.75, 0.72]), stone = stucco([0.4, 0.35, 0.27], { coarse: 0.6, worn: 1.3 });
const paint: GammaPaint = {
  brick: blocks({ ...laid, high: 0.0675, long: 0.212 }),
  // Courses of bricks on end. Their heights make whole courses finish at 19.33 and at 19.43 m.
  ends: blocks({ ...laid, high: 0.21707, long: 0.0775, vary: 0.22 }), header: blocks({ ...laid, high: 0.1001, long: 0.0775, vary: 0.22 }),
  white, black: paintedWood([0.02, 0.02, 0.024], { worn: 0.6 }), red: paintedRail([0.2, 0.09, 0.07], { sheen: 0.6 }), grey: paintedWood([0.36, 0.36, 0.35]),
  siding: wallShingles([0.14, 0.143, 0.142], { exposure: 0.135, stain: true }),
  tile: stucco([0.17, 0.09, 0.06], { coarse: 0.6, worn: 0.6 }), joint: stucco([0.46, 0.38, 0.28], { coarse: 0.5, worn: 0.6 }),
  stone,
};
const { brick } = paint, pale = clapboard([0.62, 0.6, 0.55]), membrane = stucco([0.6, 0.59, 0.56], { coarse: 0.3 });
const boards = paintedWood([0.055, 0.057, 0.062], { worn: 0.4 }), leaf = paintedWood([0.022, 0.024, 0.03], { worn: 0.4 });

// Windows. The holes are smaller than the white frames in the photographs by the casing.
const casing = { finish: white, wide: 0.07, out: 0.02, foot: true } as const;
const sash = (w: number, h: number, lights: readonly [number, number], transom?: number, upper?: readonly [number, number]): Opening =>
  punched({ w, h, deep: 0.075, surround: casing, sill: null, sash: { finish: white, frame: 0.05, bar: 0.018, glass: "glassHome", lights, transom, upper } });
const upper = sash(1.2, 1.2, [4, 3], 0.25, [4, 1]), tall = sash(1.2, 1.89, [4, 2], 0.68, [4, 4]), short = sash(1.19, 1.18, [4, 3], 0.25, [4, 1]);
const pane = sash(0.83, 0.88, [2, 2]), cellar = sash(1.21, 0.69, [4, 2]), slim = sash(0.55, 0.85, [2, 2]), dormers = sash(1.3, 0.85, [2, 1]);
const high = 19.6 - FLOOR, low = 16.29 - FLOOR, mid = 16.93 - FLOOR;

const east = (...zs: number[]) => beside(...zs.map((z): Pt => [0, z])), south = (...xs: number[]) => beside(...xs.map((x): Pt => [x, 0]));
/** Upper and lower windows in line, on sides that no photograph shows clearly. */
const guess = (at: Row["at"]): Row[] => [row(high, at, upper), row(mid, at, short)];

const ends = [489.08, 486.18, 483.12], porch = [480.03, 476.69, 473.38], gableAt = [469.35, 466.3], recess = [461.87, 457.95];
const cover = asphaltShingles([0.1, 0.095, 0.088]);
const roofing = { cover, thick: 0.1, edge: white, soffit: white, gutter: null, caps: null } satisfies Edges;
const long = (sideEaves: Edges["sideEaves"]) => scanned([[RIDGE, 24.26, 470, 25.4, 90], [RIDGE, 24.26, 470, 28.23, 270]], { ...roofing, over: 0, overRake: 0, sideEaves });

const masses: Mass[] = [
  {
    name: "house", outline: box(WEST, EAST, SMALL.south, SOUTH), roof: long([[1, 0.6], [2, 0.8], [3, 0.93]]),
    faces: [
      { on: 1, rows: [
        row(high, east(...ends, ...porch, ...recess), upper), row(low, east(...ends), tall), row(mid, east(...recess), short), row(14.66 - FLOOR, east(...recess), cellar),
        row(17.18 - FLOOR, east(480.06, 473.39), pane), row(0, east(DOOR), entrance),
      ] },
      { on: 2, rows: guess(south(-162.9, -166)) }, // guess
      { on: 3, rows: guess(east(486.2, 489.1)) }, // guess
    ],
  },
  { name: "north end", outline: box(WEST, EAST, NORTH, SMALL.south), roof: long([[0, 0.9], [1, 0.3], [3, 0.6]]), faces: [{ on: 0, rows: guess(south(-163.2, -166.3)) }] }, // guess
  {
    name: "front gable", outline: box(RIDGE, BIG.x, BIG.north, BIG.south),
    roof: scanned([[RIDGE, BIG.top, BIG.ridge, 23, 0], [RIDGE, BIG.top, BIG.ridge, 23, 180]], { ...roofing, over: 0.72, overRake: BIG.front, sideEaves: [[2, 0.83], [3, 0]] }),
    faces: [{ on: 1, rows: [row(high, east(...gableAt), { ...upper, w: 1.17 }), row(low, east(...gableAt), { ...tall, w: 1.17 })] }],
  },
  {
    name: "north gable", outline: box(-164.4, SMALL.x, SMALL.north, SMALL.south),
    roof: scanned([[RIDGE, SMALL.top, SMALL.ridge, 23.65, 0], [RIDGE, SMALL.top, SMALL.ridge, 23.65, 180]], { ...roofing, over: 0.7, overRake: SMALL.front, sideEaves: [[3, 0]] }),
    faces: [{ on: 1, rows: [...guess(east(SMALL.ridge)), row(14.66 - FLOOR, east(SMALL.ridge), cellar)] }], // guess
  },
  {
    name: "rear bay", outline: box(-169.55, -166, 476.4, 484), walls: pale, bases: [{ to: 21.9 - FLOOR, finish: brick, out: 0.02 }],
    roof: shed({ eave: 23.88, pitch: 3.7, falls: "w", ...roofing, cover: membrane, over: 0.7, overRake: 0.25 }),
    faces: [{ on: 3, rows: [row(22.55 - FLOOR, east(479.7, 483.1), dormers), ...guess(east(480, 482.7))] }],
  },
  {
    name: "rear wing", outline: box(-184.1, -167.6, 466.05, 477.35), roof: flat({ y: 21.6, parapet: 0.08, wall: 0.25, cover: "gravel", coping: stone, copingHigh: 0.06, copingOut: 0.03 }),
    faces: [{ on: 2, rows: guess(south(-181.3, -177.2, -173.6)) }, { on: 3, rows: guess(east(468.6, 471.7, 474.8)) }, { on: 0, rows: [row(high, south(-181.3, -177.2), upper)] }],
  },
  {
    name: "rear strip", outline: box(-184.15, -172, 460.1, 466.3), roof: flat({ y: 19, parapet: 0.62, wall: 0.25, cover: "gravel", coping: stone, copingHigh: 0.08, copingOut: 0.03 }),
    faces: [{ on: 3, rows: [row(15.55 - FLOOR, east(461.4), serviceDoor({ doors: { finish: white } })), row(mid, east(464), slim)] }, { on: 0, rows: [row(mid, south(-181.5, -178.4, -175.3), short)] }],
  },
  {
    name: "north-west block", outline: box(-172.75, -167.6, 450.2, 466.2), roof: flat({ y: 21.55, parapet: 0.72, wall: 0.25, cover: "gravel", coping: stone, copingHigh: 0.08, copingOut: 0.03 }),
    faces: [{ on: 3, rows: [row([16.3, 17.7, 19.1, 20.5].map((y) => y - FLOOR), east(452.7), slim), row(high, east(456.6), upper), row(mid, east(456.6), short)] }, { on: 0, rows: guess(south(-170.4)) }],
  },
  chimney({ at: [-163.7, 468.45], size: [1, 0.9], foot: 20, top: 24.88, style: "plain", walls: brick }),
  chimney({ at: [-164.55, 490.75], size: [1.1, 0.7], foot: 20, top: 24.85, style: "plain", walls: brick }),
];

const spot = (x: number, zs: readonly number[]) => zs.map((z): Pt => [x, z]);

/** Boxes on the roofs, as measured from the air, and the two taller parapets of the rear wing. */
const roofTop: Part = ({ sink }) => {
  const set = (x: number, z: number, wide: number, deep: number, foot: number, top: number, finish: Finish = white) => block(sink, finish, facing(x, 0, z, 90), [-deep / 2, deep / 2], [foot, top], [-wide / 2, wide / 2], { back: true, bottom: false });
  set(-166, 465.35, 1.4, 1.5, 23, 25.05);
  set(-166.3, 485.6, 1.8, 1.4, 23, 24.6);
  set(-175, 472, 1.6, 1.2, 21.5, 22.75);
  set(-173.7, 469.6, 0.8, 0.8, 21.5, 22.45);
  set(-171.3, 467.8, 1.5, 0.9, 21.5, 22.6);
  set(-172.7, 459.8, 0.9, 1, 21, 23.05, brick);
  for (const [z, x0, x1] of [[466.18, -184.1, -172.6], [477.22, -184.1, -169.6]]) {
    const f = facing((x0 + x1) / 2, 0, z, 180), half = (x1 - x0) / 2;
    block(sink, brick, f, [-half, half], [21.6, 22.29], [-0.13, 0.13], { back: true, bottom: false });
    block(sink, stone, f, [-half - 0.03, half + 0.03], [22.29, 22.35], [-0.16, 0.16], { back: true });
  }
  if (sink.far) return;
  for (const [x, z] of [[-166.1, 458.6], [-166.2, 461.8]]) set(x, z, 0.35, 0.35, 23, 24.1);
};

const street = facing(EAST, 0, DOOR, 90);
const solid = masses.filter(({ name }) => name !== "chimney");

// Loose shrubs along the front. Sizes and places are read from the two photographs taken on the sidewalk.
const shrubs: readonly (readonly [x: number, z: number, wide: number, high: number])[] = [
  [-158.9, 470.0, 0.55, 0.85], [-158.95, 468.7, 0.6, 0.95], [-158.95, 467.3, 0.5, 0.7], [-158.9, 466.0, 0.55, 0.85],
  [-159.7, 462.9, 0.6, 1.3], [-159.55, 461.2, 0.65, 1.15], [-159.75, 459.4, 0.6, 1.25], [-159.6, 457.6, 0.5, 0.9], [-159.3, 455, 0.6, 1.1], [-159.3, 452, 0.6, 1],
  [-156.9, 480.7, 0.6, 0.9], [-157.1, 482.2, 0.7, 1.2], [-159.8, 484.6, 0.55, 0.9], [-159.8, 487.6, 0.6, 1], [-159.8, 490, 0.5, 0.8],
  [-153.05, 466.6, 0.38, 0.6], [-153.05, 467.7, 0.42, 0.7], [-153.05, 468.9, 0.4, 0.62], [-153.05, 470.1, 0.42, 0.72], [-153.05, 471.3, 0.4, 0.62],
  [-153.05, 474.2, 0.38, 0.5], [-153.05, 475.4, 0.42, 0.62], [-153.05, 476.6, 0.4, 0.55], [-153.05, 477.8, 0.42, 0.6], [-153.05, 479, 0.38, 0.5],
  [-154.6, 466.5, 0.35, 0.35], [-154.55, 475.3, 0.45, 0.5], [-154.55, 476.4, 0.45, 0.6], [-154.55, 477.5, 0.45, 0.5],
];

export const gammaPhiBeta = hallSite({
  name: "Gamma Phi Beta", floor: FLOOR, walls: brick, masses,
  parts: [
    courses(paint), dress(paint, [...spot(EAST, [...ends, ...porch, ...recess]), ...spot(BIG.x, gableAt), [SMALL.x, SMALL.ridge]], [...spot(EAST, ends), ...spot(BIG.x, gableAt)], [...spot(EAST, recess), [SMALL.x, SMALL.ridge]], spot(EAST, [480.06, 473.39])),
    roofEdges(paint, pale), fittings(paint), roofTop, gammaPortico(street, paint, boards), gammaDoor(street, paint, leaf), gammaGrounds(street, stone), frontWalk(sidewalk),
  ],
}, {
  footprints: ["way/215708857"], ownWalls: true,
  rings: solid.map(({ outline }) => outline.map(([x, z]) => ({ x, z }))),
  covers: [[EAST, EAST + 1.86, DOOR - 4.7, DOOR + 4.7, 21.44]],
  props: (ground) => ({ group: hedges(shrubs.map(([x, z, r, tall]) => ({ west: x - r, east: x + r, north: z - r, south: z + r, top: ground(x, z) + tall, foot: ground(x, z) + 0.05 }))) }),
});
