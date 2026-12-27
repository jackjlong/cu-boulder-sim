import { beside, box, chimney, even, flat, gable, hallSite, middle, pier, plant, punched, railing, row, steps, woodDoors, type Mass, type Pt, type Row } from "../kit/index.ts";
import { blocks } from "../kit/finish.ts";
import { paint, slab } from "./parts/west.ts";

// Two small houses on Grandview Avenue. Outlines: survey. Roof shapes and the stack: laser scan, May 2020.
// No photograph was found: boards, windows, doors and porch are a guess.

const xs = (...list: number[]) => beside(...list.map((x) => [x, 0] as const)), zs = (...list: number[]) => beside(...list.map((z) => [0, z] as const));
const white = paint(0.66, 0.65, 0.61);
/** Boards laid level, 15 cm each. */
const boards = (r: number, g: number, b: number) => blocks({ high: 0.15, long: 5, gap: 0.012, rough: 0, vary: 0.04, joint: [r * 0.45, g * 0.45, b * 0.45], mix: [{ color: [r, g, b], share: 1 }] });
const sage = boards(0.27, 0.31, 0.25), grey = boards(0.36, 0.36, 0.34);
const sash = { finish: white, frame: 0.07, lights: [1, 1], hung: true } as const;
const trim = { finish: white, wide: 0.13, out: 0.035 } as const;
const light = punched({ w: 0.95, h: 1.5, deep: 0.08, surround: trim, sill: { finish: white, high: 0.08, out: 0.07, horn: 0.04 }, sash });
const twin = punched({ ...light, w: 1.9, cols: 2, stone: 0.12, stoneFinish: white });
const door = woodDoors({ w: 1.0, h: 2.1, deep: 0.12, surround: trim, doors: { finish: paint(0.16, 0.05, 0.035), leaves: 1, leaf: 2.05 } });

const low = -0.65, at = (y: number) => y - low;
const shingles = { cover: "shingle", edge: white, soffit: white, gutter: white, caps: "shingle" } as const;
const windows = (place: Row["at"], put = light) => row(at(0.35), place, put);
const stone = [{ to: at(-0.75), finish: "buffRock" as const, out: 0.05 }];
const house: Mass[] = [
  { name: "house", outline: box(-399.3, -389.75, -300.95, -282.2), bases: stone, roof: gable({ along: 0, eave: 2.85, ridge: 6.1, over: 0.45, overRake: 0.45, ...shingles }), faces: [{ on: "w", rows: [windows(zs(-299.3, -287.4, -284.2))] }, { on: "e", rows: [windows(zs(-298.4, -287, -284))] }, { on: "s", rows: [windows(xs(-397, -392), twin), row(at(3.1), middle(), { ...light, h: 1.1 })] }, { on: "n", rows: [row(at(3.75), middle(), { ...light, w: 0.8, h: 0.85 })] }] },
  { name: "east cross gable", outline: box(-394, -387.95, -296.0, -289.9), bases: stone, roof: gable({ along: 90, eave: 3.05, ridge: 5.0, over: 0.35, overRake: 0.3, ...shingles }), faces: [{ on: "e", rows: [windows(middle(), twin)] }, { on: "s", rows: [windows(xs(-388.9), { ...light, w: 0.7 })] }] },
  { name: "west cross gable", outline: box(-399.85, -394, -296.0, -289.9), bases: stone, roof: gable({ along: 270, eave: 3.05, ridge: 5.0, over: 0.35, overRake: 0.3, ...shingles }), faces: [{ on: "w", rows: [windows(zs(-294.3), { ...light }), row(0.02, zs(-291.6), door)] }] },
  // The porch towards the street: a floor on a stone foot, posts and a gable.
  { name: "porch roof", outline: box(-399.0, -390.4, -303.2, -300.8), foot: 2.0, soffit: white, walls: white, roof: gable({ along: 0, eave: 2.72, ridge: 4.62, over: 0.3, overRake: 0.25, ...shingles }), faces: [] },
  { name: "porch floor", outline: box(-399.0, -390.4, -303.2, -300.8), walls: "buffRock", roof: flat({ y: low, parapet: 0, cover: "wood", coping: "wood" }), faces: [] },
  { name: "house front", outline: box(-399.25, -389.8, -301.0, -300.0), bases: stone, roof: flat({ y: 2.3, parapet: 0 }), faces: [{ on: "n", rows: [windows(xs(-397.4, -392), twin), row(0.02, xs(-394.7), door)] }] },
  chimney({ at: [-398.15, -297.5], size: [0.8, 0.9], foot: 1, top: 5.95, style: "plain", walls: "brick" }),
];
const posts: Pt[] = [[-398.8, -303.0], [-396.0, -303.0], [-393.4, -303.0], [-390.6, -303.0]];

export const grandview1320 = hallSite(
  {
    name: "1320 Grandview Avenue", floor: low, walls: sage, masses: house,
    parts: [
      pier({ at: posts, size: 0.18, foot: low, top: 2.05, finish: white }),
      railing({ path: [[-398.8, low, -303], [-396, low, -303]], high: 0.8, finish: white }), railing({ path: [[-393.4, low, -303], [-390.6, low, -303]], high: 0.8, finish: white }),
      steps({ at: [-394.7, -303.2], faces: "n", wide: 1.9, top: low, landing: 0, cheeks: null, rails: null }), steps({ at: [-399.85, -291.6], faces: "w", wide: 1.5, top: low, landing: 1, cheeks: null, rails: null }),
    ],
  },
  { footprints: ["1320 Grandview Avenue"] },
);

const foot = -1.75, on = (y: number) => y - foot;
const strip = punched({ w: 1.8, h: 1.15, deep: 0.08, surround: trim, sill: { finish: white, high: 0.07, out: 0.06 }, sash: { finish: white, frame: 0.06, lights: [2, 1] } });

/** Scan: a flat building, its roof only 0.3 higher in the middle, with a lower part on the north. */
export const grandview1338 = hallSite(
  {
    name: "1338 Grandview Avenue", floor: foot, walls: grey,
    masses: [
      { name: "main part", outline: box(-367.35, -355.5, -300.25, -288.2), bases: [{ to: 0.12, finish: "concrete", out: 0.04 }], bands: [{ y: on(2.02), high: 0.3, out: 0.07, finish: white }], roof: gable({ along: 0, eave: 2.55, ridge: 2.92, over: 0.3, overRake: 0.3, cover: "metal", edge: white, soffit: white, gutter: white, caps: "metal" }), faces: [{ on: ["e", "w"], rows: [row(on(-0.4), even(4), strip)] }, { on: "s", rows: [row(on(-0.4), xs(-365, -357.9), strip), row(0.02, xs(-361.4), door)] }, { on: "n", rows: [row(on(-0.4), xs(-357.8), strip)] }] },
      { name: "north part", outline: box(-366.55, -359.88, -302.35, -300.15), bases: [{ to: 0.12, finish: "concrete", out: 0.04 }], roof: flat({ y: 1.6, parapet: 0.1, coping: white }), faces: [{ on: "n", rows: [row(on(-0.4), xs(-365.1), { ...strip, w: 1.3 }), row(0.02, xs(-361.6), door)] }] },
    ],
    parts: [
      ...([[-367.35, -300.25], [-355.5, -300.25], [-355.5, -288.2], [-367.35, -288.2]] as const).flatMap(([x, z]) => [0, 180].map((f) => slab({ at: [x, z], faces: f, u: [-0.1, 0.1], y: [-2, 2.3], out: [-0.12, 0.04], finish: white, far: false }))),
      slab({ at: [-361.6, -302.35], faces: 0, u: [-0.9, 0.9], y: [0.62, 0.74], out: [0, 1.0], finish: white }), slab({ at: [-361.4, -288.2], faces: 180, u: [-0.9, 0.9], y: [0.62, 0.74], out: [0, 1.0], finish: white }),
      steps({ at: [-361.6, -302.35], faces: "n", wide: 1.8, top: foot, landing: 1.2, cheeks: null, rails: "sides" }), steps({ at: [-361.4, -288.2], faces: "s", wide: 1.8, top: foot, landing: 1.2, cheeks: null, rails: "sides" }),
      plant({ at: [-363.4, -292.3], y: 2.8, size: [1.2, 0.9, 1.2] }),
    ],
  },
  { footprints: ["1338 Grandview Avenue"] },
);
