import { chapterHouses } from "../chapterHouses.ts";
import { houseWalks } from "../houseWalks.ts";
import {
  beside, blocks, box, chimney, even, flat, gable, hallSite, paintedWood, punched, row, scanned, steps, wall, woodDoors,
  type Edges, type Mass, type Pt, type Row,
} from "../kit/index.ts";
import { frontWalk } from "./parts/frontWalk.ts";
import { bigChimney } from "./parts/piBetaPhiChimney.ts";
import { DOOR, eaves, fence, gableStones, lantern, porchFront, soldiers, stone, type Side } from "./parts/piBetaPhiFront.ts";

// 890 11th Street. Walls, roofs, dormers and chimneys come from the May 2020 laser scan. The front openings are read from a
// winter street view solved to a camera against that scan, and the big chimney from the alumni magazine's picture of it.
// No photograph shows the north, east or south walls or the south wing. Their shape is measured and their windows are a guess.
const floor = 42.36; // the porch and main floor
/** Heights in this file are scene heights. The kit wants openings above the floor. */
const up = (y: number) => y - floor;

const brick = blocks({
  high: 0.069, long: 0.207, gap: 0.01, rough: 0.05, vary: 0.13, joint: [0.36, 0.28, 0.23],
  mix: [
    { color: [0.27, 0.089, 0.055], share: 5 }, { color: [0.15, 0.06, 0.04], share: 3 }, { color: [0.058, 0.037, 0.032], share: 2 }, { color: [0.41, 0.19, 0.1], share: 2 },
    // The few green and straw bricks of the chimney picture.
    { color: [0.085, 0.09, 0.05], share: 0.5 }, { color: [0.45, 0.29, 0.13], share: 0.5 },
  ],
});
const roofing = blocks({
  high: 0.14, long: 0.17, gap: 0.008, rough: 0.05, vary: 0.12, joint: [0.03, 0.028, 0.028],
  mix: [{ color: [0.075, 0.068, 0.068], share: 4 }, { color: [0.1, 0.078, 0.074], share: 3 }, { color: [0.072, 0.09, 0.094], share: 3 }, { color: [0.05, 0.045, 0.047], share: 2 }],
});
/** Grey-blue paint of the window frames. */
const paint = paintedWood([0.085, 0.115, 0.13]);

const plain: Edges = { cover: roofing, caps: roofing, thick: 0.16, edge: "metal", soffit: "metal", gutter: null, over: 0, overRake: 0.12 };
const steep = 52.4, pitch = Math.tan((steep * Math.PI) / 180);

const window = punched({
  w: 0.95, h: 1.2, cols: 2, deep: 0.12, stone: 0.05, stoneFinish: paint, surround: null, sill: { finish: brick, high: 0.075, out: 0.05, horn: 0.08 },
  sash: { finish: "black", frame: 0.05, lights: [2, 3], bar: 0.014 },
});
const narrow = punched({
  w: 0.41, h: 1.2, deep: 0.1, surround: { finish: paint, wide: 0.05, out: 0.012, foot: true, moulded: false }, sill: { finish: brick, high: 0.075, out: 0.05, horn: 0.1 },
  sash: { finish: "black", frame: 0.045, lights: [2, 4], bar: 0.014, hung: true },
});
const tall = { ...window, h: 1.55 };
const west = (x: number, ...zs: number[]) => beside(...zs.map((z): Pt => [x, z]));
const north = (z: number, ...xs: number[]) => beside(...xs.map((x): Pt => [x, z]));
const at2 = 46.4, atAttic = 49.07;
/** Rows on walls that no photograph shows. */
const guess = (at: Row["at"], ...sills: number[]): Row[] => sills.map((y) => row(up(y), at, y < 45 ? tall : window));

const X = { main: -637.5, east: -628.1, middle: -636.6, stair: -640, stack: -641, wing: -644.5, porch: -645.1, south: -645.5 };
const ridge = -632.55;
/** Roof planes that fall west, east, north and south from their ridge heights. */
const slopes = (top: number, from: number, to: number) => [[ridge, top, 600, steep, 270], [ridge, top, 600, steep, 90], [ridge, top, from, 51.5, 0], [ridge, top, to, 51.5, 180]] as const;
const eaveWest = 55.5 - pitch * (ridge - X.main), eaveEast = 55.5 - pitch * (X.east - ridge), eaveMiddle = 53.6 - pitch * (ridge - X.middle);

const northBlock: Mass = {
  name: "north block", outline: box(X.main, X.east, 571.5, 590.2), roof: scanned(slopes(55.5, 576.5, 588.8), { ...plain, sideEaves: [["n", 0.6]] }),
  faces: [
    { on: "w", rows: [row(up(at2), west(X.main, 579.75), window)] },
    { on: "e", rows: guess(west(X.east, 581.2, 585.7), at2) },
    { on: "n", rows: guess(north(571.5, -631.2), 43.3, at2) },
  ],
};
const middle: Mass = {
  name: "middle", outline: box(X.middle, X.east, 588.6, 600), roof: gable({ ...plain, eave: 53.6 - pitch * 4.25, ridge: 53.6, along: "n" }),
  // The front window shows between the chimney gable and the south block. The one under it is a guess.
  faces: [{ on: "w", rows: [row(up(at2), west(X.middle, 596.4), { ...window, w: 1.35 }), ...guess(west(X.middle, 595.4), 43.3)] }],
};
const southBlock: Mass = {
  name: "south block", outline: box(X.main, X.east, 597.5, 621), roof: scanned(slopes(55.5, 602.2, 619), { ...plain, sideEaves: [["n", 0.75]] }),
  faces: [
    { on: "w", rows: [
      row(up(at2 - 0.12), west(X.main, 599.75, 604.75), window),
      row(up(42.82), west(X.main, 609.6), woodDoors({ w: 1.2, h: 2.2, surround: { finish: paint, wide: 0.08, moulded: false }, doors: { leaves: 1, leaf: 2.05 } })),
      ...guess(west(X.main, 599.75, 602.6, 606.2), 43.35),
    ] },
    { on: "e", rows: guess(west(X.east, 599.9, 602.6, 605.3, 608.4), 43.35, at2).concat(guess(west(X.east, 614.5, 619.25), 47.2)) },
  ],
};
const southEnd: Mass = {
  name: "south end", outline: box(-636.6, -628.5, 618, 623.2), roof: gable({ ...plain, eave: 53.45 - 1.12 * 4.05, ridge: 53.45, along: "n", over: 0.5 }),
  faces: [{ on: "s", rows: guess(even(1), 49.75) }],
};
const northWestWing: Mass = {
  name: "north-west wing", outline: box(X.wing, -636, 572.6, 578.3), roof: gable({ ...plain, eave: 52.55 - 1.3 * 2.85, ridge: 52.55, along: "e", over: 0.35 }),
  // The street view starts just south of these windows.
  faces: [{ on: "w", rows: guess(west(X.wing, 575.3), 43.3, at2).concat(row(up(49.2), west(X.wing, 575.45), narrow)) }],
};
const northGable: Mass = {
  name: "north gable", outline: box(-640.6, -635, 571.1, 577), roof: gable({ ...plain, eave: 53.4 - 1.26 * 2.8, ridge: 53.4, along: "n", over: 0.35 }),
  faces: [{ on: "n", rows: guess(north(571.1, -637.8), atAttic).concat(guess(north(571.1, -639.1, -636.5), 43.3, at2)) }],
};
const stairGable: Mass = {
  name: "stair gable", outline: box(X.stair, -634, 581.25, 586.75), roof: gable({ ...plain, eave: 51.7 - 1.29 * 2.75, ridge: 51.7, along: "e", over: 0.3 }),
  // The tall arched window of the stair. How it is divided does not show.
  faces: [{ on: "w", rows: [row(up(44.81), west(X.stair, 584.06), punched({
    w: 1.98, h: 3.85, head: "round", deep: 0.24, surround: null, sill: { finish: stone, high: 0.12, out: 0.07, horn: 0.1 },
    sash: { finish: "black", frame: 0.07, lights: [4, 6], bar: 0.022, transom: 0.34, upper: [4, 3] },
  }))] }],
};
const chimneyGable: Mass = {
  name: "chimney gable", outline: box(X.stack, -633.5, 586.15, 593.15), roof: gable({ ...plain, eave: 53.4 - 1.3 * 3.55, ridge: 53.4, along: "e", over: 0.3 }),
  faces: [
    { on: "w", rows: [
      row(up(49.2), west(X.stack, 588, 591.5), narrow), row(up(at2), west(X.stack, 587.55, 592.05), window),
      // The head of the left one shows over the shrub.
      row(up(43.25), west(X.stack, 587.55, 592.05), tall),
    ] },
    { on: "s", rows: guess(even(1), 43.3) },
  ],
};
const southWing: Mass = {
  name: "south wing", outline: box(X.south, -636.5, 611.6, 620.7),
  roof: scanned([[-638, 54.95, 616.15, 51.9, 0], [-638, 54.95, 616.15, 51.7, 180], [-640.65, 54.95, 616.15, 49.2, 270]], plain),
  faces: [
    { on: "w", rows: guess(even(3, 1.1), 43.95, 46.9).map((r) => ({ ...r, put: window })) },
    { on: ["n", "s"], rows: guess(north(611.6, -642.25, -638.95), 43.95, 46.9).map((r) => ({ ...r, put: window })) },
  ],
};
const northEastWing: Mass = {
  name: "north-east wing", outline: box(-631, -624.7, 572.65, 580.05), roof: gable({ ...plain, eave: 53.1 - 1.32 * 3.7, ridge: 53.1, along: "e", over: 0.4 }),
  faces: [{ on: ["n", "s"], rows: guess(even(2, 0.5, 0.8), 43.3, at2) }, { on: "e", rows: guess(west(-624.7, 574.3, 579), 43.3, at2) }],
};
const eastWing: Mass = {
  name: "east wing", outline: box(-630, -620, 593.2, 597.2),
  roof: scanned([[-625, 51.15, 595.2, 52.4, 0], [-625, 51.15, 595.2, 52, 180], [-622, 51.15, 595.2, 51.2, 90]], { ...plain, over: 0.4 }),
  faces: [{ on: "s", rows: guess(even(3, 2), 43.3, at2 - 0.15) }, { on: "e", rows: guess(even(1), 43.3, at2 - 0.15) }],
};
const low = (name: string, outline: readonly Pt[], y: number, rim: number, faces: Mass["faces"]): Mass => ({ name, outline, faces, roof: flat({ y, parapet: rim, wall: 0.3, coping: stone, copingHigh: 0.09, copingOut: 0.04, cover: "gravel" }) });
const rooms: Mass[] = [
  low("north-east room", box(X.east - 0.1, -619.3, 583.1, 593.4), 45.45, 0.75, [{ on: "e", rows: guess(even(4, 0.6), 43.1) }, { on: "n", rows: guess(even(3, 0.6), 43.1) }]),
  low("south-east room", box(X.east - 0.1, -623.7, 611, 624.6), 46.25, 0.45, [{ on: "e", rows: guess(even(5, 0.6), 43.95) }]),
  low("south room", box(-637.2, -628, 623, 628.1), 48.85, 0.6, [{ on: ["w", "s"], rows: guess(even(2, 0.6), 46.9).map((r) => ({ ...r, put: window })) }]),
];

/** A brick dormer flush with the wall below it. `at` is the middle of its front. */
function wallDormer([x, z]: Pt, faces: Side, top: number, half = 0.95, deep = 4): Mass {
  const across = faces === "w" || faces === "e", into = faces === "w" || faces === "n" ? deep : -deep;
  return {
    name: "wall dormer", foot: top - 4.15, outline: across ? box(Math.min(x, x + into), Math.max(x, x + into), z - half, z + half) : box(x - half, x + half, Math.min(z, z + into), Math.max(z, z + into)),
    roof: gable({ ...plain, eave: top - 1.3 * half, ridge: top, along: across ? "e" : "n", over: 0.3 }),
    faces: [{ on: faces, rows: [row(up(top - 2.8), beside([x, z]), window)] }],
  };
}
const frontDormers = [579.75, 599.9, 604.75, 609.6].map((z) => wallDormer([X.main, z], "w", 51.87));
const dormers: Mass[] = [
  ...frontDormers, wallDormer([X.middle, 595.25], "w", 52.05), wallDormer([X.main + 0.9, 620.95], "w", 51.9, 0.95, 3),
  ...[581.2, 585.7, 589.9, 599.9, 605.3, 619.25].map((z) => wallDormer([X.east, z], "e", 51.95)),
  ...[609.9, 614.5].map((z) => wallDormer([X.east, z], "e", 52.87, 1.35, 3.4)),
  ...[-642.25, -638.95].flatMap((x) => [wallDormer([x, 611.6], "n", 52.15, 0.95, 3), wallDormer([x, 620.7], "s", 52.15, 0.95, 3)]),
  wallDormer([X.south, 616.15], "w", 52.4, 1.1, 3.5), wallDormer([-631.2, 571.5], "n", 51.75, 0.95, 3),
];

// The door stands in a recess behind the porch opening.
const porch = { north: 576.95, south: 581.85, from: 577.85, to: 580.75, deep: 1.7 };
const doorway = (porch.from + porch.to) / 2;
const porchMass: Mass = {
  name: "porch", outline: box(X.porch, -636.8, porch.north, porch.south),
  roof: flat({ y: 45.5, parapet: 0.79, wall: 0.3, coping: stone, copingHigh: 0.1, copingOut: 0.05, cover: "gravel" }),
  faces: [{ on: "w", rows: [row(0, west(X.porch, doorway), punched({
    w: porch.to - porch.from, h: up(45.08), deep: 0.02, surround: null, sill: null,
    fill: { kind: "room", deep: porch.deep, walls: brick, ceiling: "boarding", floor: "concrete", back: [
      { at: 1.45, put: woodDoors({ w: 0.95, h: 2.1, deep: DOOR.deep, surround: { finish: paint, wide: 0.07, moulded: false }, doors: { style: "flush", finish: "wood", leaves: 1, leaf: 2.02 } }) },
      ...[0.5, 2.4].map((at) => ({ at, sill: 0.75, put: punched({ w: 0.55, h: 1.25, deep: 0.08, surround: { finish: paint, wide: 0.05, moulded: false }, sill: null, sash: { finish: "black", frame: 0.04, lights: [2, 3], bar: 0.014 } }) })),
    ] },
  }))] }],
};

const stacks = [
  chimney({ at: [-624.55, 577], size: [1.5, 2.2], foot: 41, top: 55.95, style: "plain", walls: brick }),
  chimney({ at: [-628.2, 611.35], size: [1.5, 1.8], foot: 42, top: 56.05, style: "plain", walls: brick }),
];
const bigStack = { x: X.stack - 0.45, z: 589.72 };

const solid = [northBlock, middle, southBlock, southEnd, northWestWing, northGable, stairGable, chimneyGable, southWing, northEastWing, eastWing, ...rooms, ...stacks];
const door = X.porch + porch.deep;
const rings: (readonly Pt[])[] = [
  ...solid.map(({ outline }) => outline), box(bigStack.x, X.stack, bigStack.z - 1.25, bigStack.z + 1.25),
  // The porch without its recess.
  box(X.porch, X.main, porch.north, porch.from), box(X.porch, X.main, porch.to, porch.south), box(door, X.main, porch.from, porch.to),
];
const walks = houseWalks.filter(({ house }) => house === "Pi Beta Phi");

export const piBetaPhi = hallSite({
  name: "Pi Beta Phi", floor, walls: brick,
  masses: [...dormers, porchMass, chimneyGable, stairGable, northWestWing, northGable, northBlock, middle, southBlock, southEnd, southWing, northEastWing, eastWing, ...rooms, ...stacks],
  parts: [
    eaves({ roofing, runs: [
      ["w", X.main, eaveWest, [580.7, 581.4]], ["w", X.middle, eaveMiddle, [593, 594.3], [596.2, 597.6]],
      ["w", X.main, eaveWest, [596.75, 598.95], [600.85, 603.8], [605.7, 608.65], [610.55, 611.7]],
      ["e", X.east, eaveEast, [579.9, 580.25], [582.15, 584.75], [586.65, 588.95], [590.85, 593.4], [597, 598.95], [600.85, 604.35], [606.25, 608.55], [615.85, 618.3], [620.2, 621.4]],
      ["n", 611.6, 54.95 - 1.275 * 4.55, [-646.2, -643.2], [-641.3, -639.9], [-638, -637.4]], ["s", 620.7, 54.95 - 1.266 * 4.55, [-646.2, -643.2], [-641.3, -639.9], [-638, -636.6]],
      ["w", X.south, 54.95 - 1.158 * 4.85, [610.9, 615.05], [617.25, 621.4]],
    ] }),
    gableStones([
      { x: X.wing, from: 572.6, to: 578.3, y: 48.68, out: 0.32 }, { x: X.stair, from: 581.25, to: 587.4, y: 47.95, out: 0.27, right: false }, { x: X.stack, from: 586.15, to: 593.15, y: 48.62, out: 0.28 },
      ...frontDormers.map(({ outline }) => ({ x: X.main, from: outline[0][1], to: outline[2][1], y: 50.6, out: 0.24 })),
    ]),
    soldiers({ brick, x: X.stack, heads: [[588, 50.4, 0.41], [591.5, 50.4, 0.41], [587.55, 47.6, 0.95], [592.05, 47.6, 0.95]] }),
    bigChimney({ brick, ...bigStack, back: -640.5 }),
    porchFront({ brick, x: X.porch, floor, ...porch, head: 45.08, key: 48.66, stairX: X.stair, stairZ: 584.06 }),
    ...[577.4, 581.3].map((z) => lantern({ x: X.porch, z, y: 44.42 })), lantern({ x: X.porch, z: doorway, y: 44.62, ceiling: 45.08, into: 0.8 }),
    lantern({ x: X.stair, z: 585.93, y: 45.5 }), ...[608.5, 610.7].map((z) => lantern({ x: X.main, z, y: 44.35 })),
    steps({ at: [X.porch, doorway], faces: "w", wide: porch.to - porch.from, top: floor, landing: 0.12, tread: 0.34, finish: stone, cheeks: null, rails: null }),
    steps({ at: [X.main, 609.6], faces: "w", wide: 2, top: 42.82, landing: 0.9, finish: "concrete", cheeks: null, rails: null }),
    ...walks.map((walk) => frontWalk(walk)),
    // A low wall with a stone cap closes the bed under the stair window.
    wall({ from: [-641.5, 581.9], to: [-641.5, 586.1], thick: 0.3, top: 42.92, finish: brick, cap: stone }),
    // The street view shows the fence unbroken from z 576 to 593. The laser has a walk on each side of that. Its ends are a guess.
    fence({ x: -653.9, runs: [[567, 572.1], [574.3, 596.1], [598.3, 627]] }),
  ],
}, {
  footprints: [chapterHouses.find(({ name }) => name === "Pi Beta Phi")!.id], ownWalls: true,
  rings: rings.map((ring) => ring.map(([x, z]) => ({ x, z }))),
  // The scan takes the front spruce for a broadleaf.
  clear: [{ x: -639.8, z: 602.2, r: 1 }],
  trees: [
    { x: -640.6, z: 602.2, height: 10.6, crown: 2.6, form: "conifer" },
    // Round clipped shrubs under the two gables, placed from the street view.
    { x: -643.6, z: 584.3, height: 2.3, crown: 1.45, species: "lilac" }, { x: -643.6, z: 587, height: 1.6, crown: 1, species: "lilac" },
    { x: -643.7, z: 589.4, height: 1.05, crown: 0.8, species: "lilac" }, { x: -644.4, z: 592.9, height: 0.8, crown: 0.65, species: "lilac" },
  ],
});
