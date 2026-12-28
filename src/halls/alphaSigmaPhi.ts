import {
  beside, block, box, chimney, facing, flat, from, gable, hallSite, paintedWood, punched, row, scanned, wallShingles,
  type Mass, type Opening, type Part, type Pt,
} from "../kit/index.ts";
import { chapterLetters, doorway, gardenDoor } from "./parts/alphaSigmaPhiEntry.ts";
import { fireStair, skirts, southChimney } from "./parts/alphaSigmaPhiRear.ts";
import { cornice, frontDormer, red, roofing, shutters, slate, slateWall, stucco, white } from "./parts/alphaSigmaPhiTrim.ts";
import { frontYard, terrace, terraceGrade } from "./parts/alphaSigmaPhiYard.ts";

// Alpha Sigma Phi, 1019 14th Street, a white stucco house of three storeys with its gables to the sides. The 2020 scan
// gives the walls and roofs, and listing photographs with cameras fitted to the scan the openings of the front, north
// and south sides. The rear is known only from a small aerial, so its openings are good to about 30 cm.
const east = -372.9, west = -382.1, north = 302.71, south = 316.45, floor = terrace.floor;
const front = facing(east, floor, 0, 90);
const at = (z: number, v = 0) => front.shift(-z, v);

const sash = (w: number, h: number, more: Partial<Opening> = {}, lights: readonly [number, number] = [1, 2]) => punched({
  w, h, deep: 0.2, surround: null, sill: { finish: slate, high: 0.13, out: 0.06, horn: 0.09 },
  sash: { finish: white, frame: 0.055, lights, bar: 0.022, hung: true }, ...more,
});
// Six panes over six, in flat white frames nearly flush with the stucco.
const face = { deep: 0.08, surround: { finish: white, wide: 0.055, out: 0.025 } };
const upper = sash(0.84, 1.42, { ...face, sill: { finish: slate, high: 0.11, out: 0.08, horn: 0.17 } }, [3, 4]);
const lower = sash(1.92, 1.4, { ...face, sill: { finish: white, high: 0.05, out: 0.04, horn: 0.06 }, cols: 2, stone: 0.24, stoneFinish: white }, [3, 4]);
const hole = (w: number, h: number, head: "flat" | "round", deep: number): Opening => ({ w, h, head, deep, surround: { finish: slate, wide: 0.02, out: 0.004 }, sill: null, fill: { kind: "void" } });
const side = sash(0.95, 1.4), small = sash(1.1, 0.72, {}, [4, 2]), attic = sash(0.7, 0.7, { surround: { finish: white, wide: 0.07, out: 0.02 }, sill: null }, [1, 1]);
const x = (...xs: number[]) => beside(...xs.map((v): Pt => [v, 0])), z = (...zs: number[]) => beside(...zs.map((v): Pt => [0, v]));

const windows = { upper: [313.45, 309.69, 305.88], lower: 309.68, arch: 313.52, door: 305.88 };
const main: Mass = {
  name: "house", outline: box(west, east, north, south), bases: [{ to: -0.27, finish: white, out: 0.05 }, { to: 0.02, finish: slateWall, out: 0.025 }],
  roof: scanned([[-376.15, 29.053, 309.5, 43.83, 90], [-378.5, 29.408, 309.5, 42.2, 270], [-382.5, 25.47, 309.5, 46.1, 270]],
    { cover: roofing, over: 0.36, overRake: 0.13, thick: 0.2, edge: white, soffit: white, gutter: null, caps: null }),
  faces: [
    { on: "e", rows: [
      row(3.87, z(...windows.upper), upper), row(0.74, z(windows.lower), lower),
      row(0, z(windows.arch), hole(1.88, 3.11, "round", 0.25)), row(0, z(windows.door), hole(0.94, 2.68, "flat", 0.2)),
    ] },
    { on: "s", rows: [row([0.73, 3.83], x(-374.95, -379.85), side), row(6.75, x(-375.9, -378.9), side)] },
    { on: "n", bases: [{ to: -0.57, finish: white, out: 0.05 }, { to: -0.27, finish: slateWall, out: 0.025 }], rows: [
      row([1.63, 4.6], x(-373.85), small), row(3.85, x(-377.3, -379.2, -380.85), side), row(0.7, x(-379.1, -380.8), side),
      row(6.75, x(-377.4), side), { ...row(9.63, x(-377.5), attic), far: false },
      row(-0.3, x(-377.5), punched({ w: 0.95, h: 2.18, deep: 0.12, surround: { finish: white, wide: 0.08, out: 0.03 }, sill: null, fill: { kind: "doors", finish: white, leaves: 1, style: "panelled" } })),
      { ...row(-1.05, x(-373.6), sash(0.7, 0.42, { sill: null }, [2, 1])), far: false },
    ] },
    // The strip between the rear roofs and the south corner.
    { on: "w", rows: [row([0.9, 3.83], z(314.6), side), row(3.83, z(312.95), sash(0.7, 1.4))] },
  ],
};
const membrane = paintedWood([0.6, 0.595, 0.57], { worn: 2 });
// The two rear wings. The north one is two storeys, and a one-storey part fills the corner behind the house.
const wing: Mass = {
  name: "north wing", outline: box(-392.72, west + 0.6, 303.19, 308.1), bases: [{ to: -0.27, finish: slateWall, out: 0.02 }], roof: flat({ y: 25.97, coping: membrane, cover: membrane, wall: 0.2 }),
  faces: [
    { on: "n", rows: [row([0.75, 3.75], x(-384, -386, -387.05, -391), sash(0.86, 1.4))] },
    { on: "w", rows: [row(1.03, z(305.25), sash(0.8, 1)), row(3.58, z(305.25), sash(0.8, 1.35))] },
    { on: "s", rows: [row(3.75, x(-390.6), sash(0.9, 1.55)), row(3.45, x(-386.9), punched({ w: 0.9, h: 2, deep: 0.1, surround: { finish: white, wide: 0.08, out: 0.03 }, sill: null, fill: { kind: "doors", finish: white, leaves: 1, style: "panelled" } }))] },
  ],
};
const middle: Mass = {
  name: "middle", outline: box(-385, west + 0.6, 307.5, 312.2), roof: flat({ y: 26.0, coping: membrane, cover: membrane, wall: 0.2 }),
  faces: [{ on: "s", rows: [row(3.83, x(-384.1), sash(0.8, 1.4))] }],
};
// Nobody photographed the walls of the low part. Its windows are a guess.
const lowWing: Mass = {
  name: "low wing", outline: box(-392.7, -384.78, 307.6, 317.3), bases: [{ to: 0, finish: slateWall, out: 0.02 }], roof: flat({ y: 22.68, coping: membrane, cover: membrane, wall: 0.2 }),
  faces: [{ on: "s", rows: [row(0.75, x(-386.4, -388.7, -391), side)] }, { on: "w", rows: [row(0.75, z(309.4, 314, 316), side)] }],
};

// The rear dormers: red boards beside brown shingles, with a flat-topped stair head between them.
const brown = wallShingles([0.2, 0.145, 0.11], { worn: 2 });
const rearRoof = { cover: roofing, over: 0.16, overRake: 0.14, thick: 0.13, edge: white, gutter: null, caps: null };
const pane = (w: number, h: number) => sash(w, h, { deep: 0.06, surround: { finish: white, wide: 0.08, out: 0.03 }, sill: null });
const dormers: Mass[] = [
  { name: "north rear dormer", outline: box(-381.9, -378, 303.45, 306.25), walls: red, roof: gable({ eave: 27.75, ridge: 28.8, along: 90, ...rearRoof }), faces: [{ on: "w", rows: [row(0, z(304.65), pane(0.85, 1.1))] }] },
  { name: "long rear dormer", outline: box(-381.85, -378.2, 306, 310.62), walls: red, roof: scanned([[-380.75, 28.141, 308, 22.6, 270]], rearRoof), faces: [{ on: "w", rows: [row(0.05, z(307.55, 308.85), pane(1, 0.95))] }] },
  { name: "stair head", outline: box(-381.95, -378.8, 310.4, 311.8), walls: stucco, roof: flat({ y: 28.75, coping: white }), faces: [{ on: "w", rows: [row(-0.45, z(311.05), punched({ w: 0.85, h: 2, deep: 0.06, surround: { finish: white, wide: 0.07, out: 0.03 }, sill: null, fill: { kind: "doors", finish: white, leaves: 1, style: "flush" } }))] }] },
  { name: "shed rear dormer", outline: box(-381.85, -378.2, 311.7, 313.4), walls: brown, roof: scanned([[-381, 28.06, 312.7, 22.1, 270]], rearRoof), faces: [{ on: "w", rows: [row(0, z(312.62), pane(0.8, 1))] }] },
  { name: "south rear dormer", outline: box(-381.9, -378, 313.2, 315.6), walls: brown, roof: gable({ eave: 27.75, ridge: 28.85, along: 90, ...rearRoof }), faces: [{ on: "w", rows: [row(0, z(314.3), pane(0.85, 1.05))] }] },
].map((mass) => from(26.5, mass));
const stack = chimney({ at: [-382.38, 311.98], size: [1.36, 0.8], foot: 24.5, top: 31.2, style: "plain", walls: stucco });

const facade: Part = ({ sink }) => {
  doorway(sink, at(windows.door));
  gardenDoor(sink, at(windows.arch));
  chapterLetters(sink, at(310.98, 2.5));
  for (const v of windows.upper) shutters(sink, at(v, 3.88), 0.49, 1.58);
  shutters(sink, at(windows.lower, 0.74), 1.03, 1.49);
  for (const v of [305.85, 309.63, 313.3]) frontDormer(sink, at(v, 6.73).shift(0, 0, -0.03));
  // The front eave turns both corners. At the rear the wing hides all but the south end. The returns stand out less.
  const core = east - 0.2, back = west + 0.2, turn = 0.68;
  cornice(sink, (d) => [[core - d, north], [core - d, north - d * turn], [east + d, north - d * turn], [east + d, south + d * turn], [core - d, south + d * turn], [core - d, south]], 25.385, 0.78, 0.44);
  cornice(sink, (d) => [[west - d, 312.3], [west - d, south + d * turn], [back + d, south + d * turn], [back + d, south]], 25.23, 0.75, 0.68);
  cornice(sink, (d) => [[west - 0.9, north - d * turn], [back + d, north - d * turn], [back + d, north]], 25.23, 0.75, 0.68);
  if (sink.far) return;
  // Downpipes with their necks under the cornice.
  for (const v of [303.03, 316.12]) {
    const f = at(v);
    block(sink, white, f, [-0.05, 0.05], [-0.35, 5.62], [0.02, 0.1], { back: true });
    for (const [a, b] of [[0.06, 0.66]]) {
      const p = (u: number, w: number, y: number) => f.at(u, y, w);
      for (const s of [-1, 1]) {
        sink.face(white, [p(s * 0.05, a - 0.04, 5.6), p(s * 0.05, a + 0.04, 5.6), p(s * 0.05, b + 0.05, 5.92), p(s * 0.05, b - 0.04, 5.98)], [0, 0, -s]);
        sink.face(white, [p(-0.05, a + s * 0.04, 5.6), p(0.05, a + s * 0.04, 5.6), p(0.05, b + s * 0.045, 5.95 - s * 0.03), p(-0.05, b + s * 0.045, 5.95 - s * 0.03)], [s, -s, 0]);
      }
    }
    for (const y of [1.6, 3.6]) block(sink, white, f, [-0.065, 0.065], [y, y + 0.03], [0, 0.105]);
  }
  // A small floodlight under the frieze.
  for (const s of [-1, 1]) block(sink, white, at(309.82 + s * 0.07, 5.67), [-0.045, 0.045], [0, 0.09], [0.1, 0.19], { back: true });
  block(sink, white, at(309.82, 5.72), [-0.05, 0.05], [0, 0.07], [0, 0.1]);
  // Four small vents near the ridge at the rear.
  for (const v of [304.9, 308, 312.2, 315.2]) block(sink, "metal", facing(-379.1, 28.86, v, 270), [-0.14, 0.14], [-0.2, 0.16], [-0.14, 0.14], { back: true, bottom: false });
};

export const alphaSigmaPhi = hallSite({
  name: "Alpha Sigma Phi", floor, walls: stucco, masses: [main, wing, middle, lowWing, ...dormers, stack],
  parts: [facade, southChimney, skirts, frontYard, fireStair],
}, {
  footprints: ["way/215333059"], ownWalls: true, grade: terraceGrade,
  rings: [main, wing, middle, lowWing].map(({ outline }) => outline.map(([px, pz]) => ({ x: px, z: pz }))),
  // The two green shrubs beside the sidewalk flight.
  trees: [{ x: -366.9, z: 308.2, height: 0.95, crown: 0.45, species: "lilac" }, { x: -367.2, z: 311.9, height: 0.9, crown: 0.42, species: "lilac" }],
});
