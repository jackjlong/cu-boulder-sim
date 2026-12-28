import {
  beside, block, box, facing, flat, gable, hallSite, middle, paintedWood, punched, row, scanned, serviceDoor, woodDoors,
  type Band, type Edges, type Finish, type Mass, type Opening, type Part, type Pt, type Sash,
} from "../kit/index.ts";
import { back, carport } from "./parts/alphaPhiBack.ts";
import { door, front } from "./parts/alphaPhiFront.ts";
import { grounds, planting, underTerrace } from "./parts/alphaPhiGrounds.ts";
import { skirts } from "./parts/alphaPhiRoof.ts";
import { brick, brickOnEdge, cheek, lead, roofing, timber } from "./parts/alphaPhiTrim.ts";

// 1015 15th Street. Walls, roofs, dormers and chimneys follow the 2020 laser survey. Windows on the street side were placed from two
// photographs with solved cameras, and those at the back from the 2024 aerials. The entrance photographs show the
// letters on the gable. A comment marks every wall that no photograph shows.

const floor = 14.38;
const west = -293.45, east = -284.25, north = 303.15, south = 338.95;
const roof: Edges = { cover: roofing, over: 0, overRake: 0.2, thick: 0.14, edge: timber, gutter: null, caps: roofing };
const long = gable({ ...roof, eave: 20.87, ridge: 26.8, along: 0 });
/** The part over the carport shares the planes of the long roof. */
const ridge = (west + east) / 2, tilt = (Math.atan((26.8 - 20.87) / (east - ridge)) * 180) / Math.PI;

/** Stained boards of the front door. */
const oak = paintedWood([0.095, 0.047, 0.028]);
const casement = (w: number, h: number, cols: number, lights: readonly [number, number] = [2, 4], sash: Omit<Sash, "kind"> = {}): Opening => punched({
  w, h, cols, deep: 0.1, stone: 0.075, stoneFinish: timber, surround: { finish: timber, wide: 0.07, out: 0.012 },
  sill: { finish: brickOnEdge, high: 0.085, out: 0.045, horn: 0.05 },
  sash: { finish: lead, frame: 0.02, bar: 0.016, lights, ...sash },
});
/** Newer windows at the back have plain dark sashes. */
const plain = (w: number, h: number, cols = 1): Opening => casement(w, h, cols, [1, 1], { finish: timber, frame: 0.05 });
const e = (z: number) => beside([0, z]);
const n = (x: number) => beside([x, 0]);
const y = (scene: number) => scene - floor;
const plankDoor = (w: number, h: number) => serviceDoor({ w, h, deep: 0.12, surround: { finish: timber, wide: 0.07, out: 0.015 }, doors: { finish: timber } });

const main: Mass = {
  name: "long range", roof: long,
  outline: [
    [west, north], [east, north], [east, south], [carport.east, south], [carport.east, carport.north], [west, carport.north],
    [west, 329.35], [-292.2, 329.35], [-292.2, 327.4], [west, 327.4],
  ],
  faces: [
    { on: 1, rows: [
      row(y(18.08), e(307.87), casement(1.38, 1.31, 2)), row(y(18.08), e(304.95), casement(1.38, 1.31, 2)),
      row(y(14.8), e(305.45), casement(0.8, 1.6, 1, [3, 5])), { ...row(y(13.2), e(305.2), plain(0.9, 0.4)), far: false },
      row(y(14.92), e(314.65), casement(0.8, 1.35, 1, [3, 4])),
      row(y(14.23), e(312.78), woodDoors({ w: 0.95, h: 2, deep: 0.12, surround: { finish: timber, wide: 0.07, out: 0.012 }, doors: { leaves: 1, style: "glazed", finish: timber } })),
      row(y(18), e(312.77), casement(0.94, 1.25, 1, [3, 4])),
      row(y(17.22), e(314.44), { w: 1.08, h: 2.08, deep: 0.1, cols: 2, stone: 0.05, stoneFinish: timber, surround: { finish: timber, wide: 0.06, out: 0.02 }, fill: { kind: "louvre", finish: timber, pitch: 0.075 } }),
      row(y(18.1), e(331.45), casement(1.4, 1.27, 2)), row(y(18.1), e(335.2), casement(1.4, 1.27, 2)),
    ] },
    // Nobody photographed the north end. The doors must stand at the measured landings of the fire stair. The windows beside them are a guess.
    { on: 0, rows: [
      row([y(17.52), y(20.32)], n(-289), plankDoor(0.95, 1.98)), row([y(18.1), y(21.1)], n(-286.4), casement(1.35, 1.15, 2)),
      row(y(14.85), n(-286.4), casement(1.35, 1.35, 2)),
    ] },
    // Upper windows of the south end are in the southwest aerial. Trees hide its ground floor, so that window is a guess.
    { on: 2, rows: [row([y(18.1), y(20.95)], n(-286.75), plain(1.05, 1.15)), row(y(14.9), n(-286.75), plain(1.05, 1.35)), { ...row(y(24.5), n(-288.9), plain(0.36, 1.1)), far: false }] },
    { on: 9, rows: [
      row(y(18.05), beside([0, 305.31], [0, 309.72]), plain(1.35, 1.15, 2)), row(y(18.05), beside([0, 317.7], [0, 319.4], [0, 321.4], [0, 323.3], [0, 325.2]), plain(0.95, 1.15)),
      { ...row(y(18.2), e(315.3), plain(0.55, 0.85)), far: false },
      row(y(14.4), e(308.58), plankDoor(0.98, 2.05)), row(y(14.84), e(310.73), plain(1.6, 1)),
      row(y(14.95), beside([0, 316.2], [0, 320.7], [0, 325]), plain(1.1, 1)),
      row(y(14.9), e(318.85), casement(1.7, 1.15, 3, [1, 1], { finish: "whitePaint", frame: 0.06 })),
      { ...row(y(15.35), beside([0, 321.72], [0, 322.2], [0, 322.68], [0, 323.16]), plain(0.32, 0.6)), far: false },
    ] },
  ],
};
const overCarport: Mass = {
  name: "over the carport", outline: box(west, carport.east, carport.north, south), foot: carport.head, soffit: "boarding",
  roof: scanned([[west, 20.87, 330, tilt, 270]], roof),
  faces: [
    { on: "w", rows: [row(y(18.05), e(332.8), plain(0.5, 1.15)), row(y(18.05), e(335.4), plain(1.45, 1.15, 2))] },
    { on: "s", rows: [row([y(18.1), y(20.95)], n(-291.05), plain(1.05, 1.15))] },
  ],
};

const wing: Mass = {
  name: "bay wing", outline: box(-288.6, -276.11, 320.92, 327.5), roof: gable({ ...roof, eave: 20.93, ridge: 25.33, along: 90, overRake: 0.46 }),
  faces: [
    { on: "n", rows: [
      row(y(18.28), n(-277.51), casement(0.97, 1.28, 1, [4, 4])), row(y(18.21), n(-281.15), casement(0.95, 1.19, 1, [3, 4])),
      row(y(15.56), n(-277.76), casement(1.4, 0.99, 2, [2, 3])),
      row(y(14.22), n(-281.16), woodDoors({ w: 1.64, h: 2.22, deep: 0.12, surround: { finish: timber, wide: 0.07, out: 0.012 }, fill: { kind: "sash", finish: timber, frame: 0.1, lights: [4, 5], bar: 0.025 } })),
    ] },
    { on: "e", rows: [row(y(21.39), e(324.3), casement(1.43, 1.23, 2, [1, 1], { finish: timber, frame: 0.05 }))] },
    // The south side of the wing stands behind trees in every photograph. One window on each floor is a guess.
    { on: "s", rows: [row([y(14.9), y(18.1)], n(-278.3), casement(0.97, 1.28, 1, [4, 4]))] },
  ],
};

const band = (at: number, high: number, out: number, finish: Finish = brick): Band => ({ y: y(at), high, out, finish });
const bayLights = (w: number, lights: readonly [number, number], head: number, cols = 1) => casement(w, head, cols, lights, { finish: lead });
const bay: Mass = {
  name: "bay", outline: [[-276.7, 322.45], [-276.11, 322.45], [-275.05, 323.1], [-275.05, 325.4], [-276.11, 326.05], [-276.7, 326.05]],
  roof: flat({ y: 21.05, cover: brickOnEdge, coping: brickOnEdge }),
  bands: [band(19.98, 0.08, 0.03, brickOnEdge), band(20.5, 0.08, 0.035), band(20.58, 0.08, 0.07), band(20.66, 0.24, 0.11)],
  faces: [
    { on: "e", rows: [
      row(y(14.48), e(324.27), bayLights(1.86, [3, 5], 2.05, 3)), { ...row(y(16.57), e(324.27), { ...bayLights(1.86, [1, 1], 0.49, 3), sill: null }), far: false },
      row(y(18.35), e(324.27), bayLights(1.74, [2, 4], 1.33, 3)),
    ] },
    { on: [1, 3], rows: [row(y(14.48), middle(), bayLights(0.65, [3, 6], 2.58)), row(y(18.35), middle(), bayLights(0.65, [2, 4], 1.33))] },
  ],
};

const entry: Mass = {
  name: "entrance gable", outline: box(-287.5, -283.13, 315.25, 321.3),
  roof: scanned([[-283, 24.48, 318.54, 51.4, 0], [-283, 24.48, 318.54, 51.4, 180]], { ...roof, over: 0.5, overRake: 0.48 }),
  faces: [{ on: "e", rows: [
    row(0, e(door.z), serviceDoor({ w: door.width, h: door.height, head: "segment", rise: door.rise, deep: 0.35, doors: { finish: oak } })),
    row(y(15.45), beside([0, 320.35], [0, 316.97]), casement(0.42, 1, 1, [2, 4])),
    row(y(18.15), beside([0, 319.84], [0, 317.42]), casement(0.9, 1.37, 1, [3, 4])),
    row(y(20.92), e(318.64), casement(1.36, 1.42, 2, [2, 4])),
  ] }],
};

/** Hipped dormer on the street side, with shingled sides. The front plane is flatter than the two at its ends. */
const hipped = (z0: number, z1: number): Mass => ({
  name: "front dormer", outline: box(-287, east, z0 + 0.22, z1 - 0.22), foot: 20.55, walls: cheek,
  roof: scanned([[-283.95, 22.55, z0, 31.3, 90], [-284, 22.55, z0, 46, 0], [-284, 22.55, z1, 46, 180]], { ...roof, over: 0.22, overRake: 0, sideEaves: [["e", 0.3]], thick: 0.1 }),
  faces: [{ on: "e", rows: [row(y(20.98), middle(), { ...casement(1.45, 1.3, 2), sill: { finish: timber, high: 0.07, out: 0.05, horn: 0.05 } })] }],
});
const wingDormer: Mass = {
  name: "wing dormer", outline: box(-281.78, -279.42, 320.98, 324), foot: 20.6, walls: cheek,
  roof: scanned([[-280.6, 22.55, 320.72, 32, 0], [-282, 22.55, 321, 32, 270], [-279.2, 22.55, 321, 32, 90]], { ...roof, over: 0.22, overRake: 0, sideEaves: [["n", 0.26]], thick: 0.1 }),
  faces: [{ on: "n", rows: [row(y(21.05), middle(-0.6, 0.6), { ...casement(0.72, 1.2, 1, [3, 4]), sill: { finish: timber, high: 0.07, out: 0.05, horn: 0.05 } })] }],
};
// Hidden from every photograph but the survey: a shed on the south slope, with the wing's chimney in front of it.
const wingShed: Mass = {
  name: "wing shed dormer", outline: box(-284.1, -280.35, 324.9, 327.5), foot: 20.6, walls: cheek, roof: scanned([[-282, 22.5, 327.9, 28, 180]], { ...roof, over: 0.35, thick: 0.1 }),
};
const shedRoof = scanned([[-294.05, 22.35, 315, 29, 270]], { ...roof, over: 0.6, overRake: 0.12, thick: 0.11 });
const sheds: Mass[] = [
  { name: "back dormer", outline: box(west, -290.4, 303.95, 326.6), foot: 20.5, walls: cheek, roof: shedRoof, faces: [{ on: "w", rows: [
    row(y(20.98), beside([0, 306.1], [0, 309.7]), plain(1.35, 1.1, 2)), row(y(20.98), e(314.55), plain(0.6, 1.1)),
    row(y(20.98), beside([0, 317.7], [0, 319.4], [0, 321.4], [0, 323.3], [0, 325.2]), plain(0.95, 1.1)),
  ] }] },
  { name: "south back dormer", outline: box(west, -290.4, 329.45, 338.1), foot: 20.5, walls: cheek, roof: shedRoof, faces: [{ on: "w", rows: [
    row(y(20.98), e(332.85), plain(0.5, 1.1)), row(y(20.98), e(335.4), plain(1.45, 1.1, 2)),
  ] }] },
];

const sunroom: Mass = {
  name: "sunroom", outline: box(-284.6, -281.35, 327.3, south), roof: flat({ y: 17.45, coping: brickOnEdge }), bands: [band(17.05, 0.08, 0.03, brickOnEdge)],
  faces: [
    { on: "e", rows: [
      row(y(15.3), beside([0, 335], [0, 333.12], [0, 331.33]), casement(1.2, 1.6, 2, [2, 4], { finish: "whitePaint", frame: 0.05, transom: 0.28, upper: [2, 1] })),
      row(y(14.45), e(329.4), plankDoor(0.95, 2.05)),
    ] },
    // A guess: the end wall repeats one of the front windows.
    { on: "s", rows: [row(y(15.3), middle(), casement(1.2, 1.6, 2, [2, 4], { finish: "whitePaint", frame: 0.05, transom: 0.28, upper: [2, 1] }))] },
  ],
};
const sunroomPosts = [328.05, 330, 332.3, 334.3, 336.5, 338.7].map((z): Mass => ({ name: "sunroom post", outline: box(-281.77, -281.33, z - 0.22, z + 0.22), foot: 16.9, roof: flat({ y: 18.6, coping: brickOnEdge }), far: false }));

/** A stack whose faces carry upright pointed ribs, under a crown that steps out. `ribs` counts them on the long and short faces. */
function stack(name: string, [w, e, n, s]: readonly [number, number, number, number], foot: number, top: number, ribs: readonly [ns: number, ew: number]): Mass {
  const corners = box(w, e, n, s), outline: Pt[] = [];
  corners.forEach(([x, z], i) => {
    const [x1, z1] = corners[(i + 1) % 4], long = Math.hypot(x1 - x, z1 - z), dx = (x1 - x) / long, dz = (z1 - z) / long, count = ribs[i % 2];
    outline.push([x, z]);
    for (let k = 1; k <= count; k++)
      for (const [d, out] of [[-0.13, 0], [0, 0.12], [0.13, 0]]) outline.push([x + dx * ((long * k) / (count + 1) + d) + dz * out, z + dz * ((long * k) / (count + 1) + d) - dx * out]);
  });
  return {
    name, outline, foot, roof: flat({ y: top - 0.05, cover: "concrete", coping: brickOnEdge }), far: false,
    bands: [band(top - 1.05, 0.08, 0.04), band(top - 0.97, 0.08, 0.08), band(top - 0.89, 0.34, 0.12), band(top - 0.55, 0.3, 0.05), band(top - 0.25, 0.09, 0.09), band(top - 0.16, 0.09, 0.12)],
  };
}
/** From afar the ribbed stacks are plain blocks with a wider top. */
const farStacks: Part = ({ sink }) => {
  if (!sink.far) return;
  for (const [w, e, n, s, foot, top] of [[-284.9, -283.52, 309.95, 312, 22.6, 27.1], [-282.92, -281.28, 326.88, 328.07, 24.1, 27]] as const) {
    const f = facing((w + e) / 2, 0, (n + s) / 2, 90), u = (s - n) / 2, d = (e - w) / 2;
    block(sink, brick, f, [-u, u], [foot, top - 0.9], [-d, d], { back: true, top: false, bottom: false });
    block(sink, brick, f, [-u - 0.1, u + 0.1], [top - 0.9, top], [-d - 0.1, d + 0.1], { back: true });
  }
};
const ledge = (y: number) => flat({ y, cover: brickOnEdge, coping: brickOnEdge });
const chimneys: Mass[] = [
  { name: "front chimney foot", outline: box(-285.2, -283.4, 309.85, 312.1), roof: ledge(22.92) },
  { name: "chimney shoulder", outline: box(-284.6, -283.4, 307.3, 309.95), roof: scanned([[-284, 15.9, 307.3, 53.1, 0]], { cover: brickOnEdge, over: 0.04, overRake: 0.03, thick: 0.08, edge: brickOnEdge, gutter: null, caps: null }),
    faces: [{ on: "e", rows: [row(y(14.8), e(308.82), casement(0.78, 1.6, 1, [3, 5]))] }] },
  stack("front chimney", [-284.9, -283.52, 309.95, 312], 22.6, 27.1, [1, 2]),
  { name: "back chimney foot", outline: box(-294.24, -292.9, 311.8, 314.7), roof: scanned([[-294, 16.1, 314.7, 55, 180]], { cover: brickOnEdge, over: 0, thick: 0.08, edge: brickOnEdge, gutter: null, caps: null }) },
  { name: "back chimney", outline: box(-294.3, -292.84, 311.8, 313.85), roof: ledge(27.45), bands: [band(26.75, 0.08, 0.04), band(26.83, 0.08, 0.08), band(26.91, 0.4, 0.13)] },
  { name: "wing chimney foot", outline: box(-283.05, -281.15, 326.75, 328.2), foot: 17.2, roof: ledge(24.4) },
  stack("wing chimney", [-282.92, -281.28, 326.88, 328.07], 24.1, 27, [2, 1]),
];

const solid = [main, wing, bay, entry, sunroom, chimneys[0], chimneys[1], chimneys[3]];
export const alphaPhi = hallSite({
  name: "Alpha Phi", floor, walls: brick,
  masses: [
    main, overCarport, wing, entry, bay, sunroom, ...chimneys, ...sunroomPosts,
    ...[[304, 306.9], [306.95, 309.65], [312.3, 314.9], [330, 333], [334, 337]].map(([a, b]) => hipped(a, b)), wingDormer, wingShed, ...sheds,
  ],
  parts: [skirts, front, grounds, back, farStacks],
}, {
  footprints: ["way/215705007"], ownWalls: true,
  rings: solid.map(({ outline }) => outline.map(([x, z]) => ({ x, z }))),
  covers: [[carport.west, carport.east, carport.north, carport.south, carport.head]],
  props: planting,
  grade: underTerrace,
});
