import { chapterHouses } from "../chapterHouses.ts";
import { houseWalks } from "../houseWalks.ts";
import {
  beside, blocks, box, chimney, flat, gable, hallSite, even, punched, row, scanned, shed, woodDoors,
  type Edges, type Mass, type Pt, type Row,
} from "../kit/index.ts";
import { frontWalk } from "./parts/frontWalk.ts";
import { brickwork, entrance } from "./parts/kappaAlphaThetaFront.ts";
import { entryCourt, terraces } from "./parts/kappaAlphaThetaTerraces.ts";
import { yard } from "./parts/kappaAlphaThetaYard.ts";

// 1333 University Avenue. Wall planes, terraces, roofs and chimneys come from the May 2020 laser scan. Openings are read
// from the chapter's two front views and a street view, each solved to a camera against that scan.
// The right terrace has the stone-capped piers of the chapter views. The older street view shows a plain edge there,
// but the scan already finds the piers.
const floor = -0.17; // the landing in front of the door
/** Heights in this file are scene heights. The kit wants openings above the floor. */
const up = (y: number) => y - floor;

const brick = blocks({
  high: 0.068, long: 0.203, gap: 0.01, rough: 0.05, vary: 0.1, joint: [0.49, 0.39, 0.3],
  mix: [{ color: [0.4, 0.13, 0.066], share: 5 }, { color: [0.29, 0.1, 0.061], share: 3 }, { color: [0.14, 0.074, 0.049], share: 2 }, { color: [0.49, 0.22, 0.11], share: 1 }],
});
const roofing = blocks({
  high: 0.14, long: 0.17, gap: 0.008, rough: 0.05, vary: 0.09, joint: [0.12, 0.071, 0.054],
  mix: [{ color: [0.215, 0.126, 0.095], share: 5 }, { color: [0.245, 0.147, 0.111], share: 3 }, { color: [0.18, 0.103, 0.078], share: 2 }],
});
/** The dark shakes beside the dormer windows. */
const shakes = blocks({
  high: 0.2, long: 0.17, gap: 0.012, rough: 0.2, vary: 0.25, joint: [0.012, 0.01, 0.01],
  mix: [{ color: [0.05, 0.043, 0.04], share: 3 }, { color: [0.034, 0.03, 0.028], share: 2 }],
});
const edges: Edges = { cover: roofing, caps: roofing, thick: 0.15, edge: "metal", soffit: "metal", gutter: "metal" };
const rake: Edges = { ...edges, overRake: 0.17, over: 0.3 };

const sill = { finish: brick, high: 0.075, out: 0.045, horn: 0.03 };
const casement = (w = 0.94, h = 1.28) => punched({
  w, h, cols: 2, deep: 0.13, stone: 0.03, stoneFinish: "black", barsBack: 0.07, surround: null, sill,
  sash: { finish: "black", frame: 0.036, lights: [2, 4], bar: 0.011 },
});
const slit = (h: number, up: number) => punched({ w: 0.49, h, deep: 0.13, surround: null, sill, sash: { finish: "black", frame: 0.035, lights: [2, up], bar: 0.016 } });
const window = casement();
const on = (z: number, ...xs: number[]) => beside(...xs.map((x): Pt => [x, z]));
const along = (x: number, ...zs: number[]) => beside(...zs.map((z): Pt => [x, z]));
/** Window rows on the walls nobody photographed. Their spacing continues the front windows and is a guess. */
const guess = (at: Row["at"], ...sills: number[]): Row[] => sills.map((y) => row(up(y), at, window));

const S = { main: -232.58, left: -231.25, right: -230.78, rightTerrace: -227.07, leftTerrace: -228.15 };
const ridge = -237.8;
const main: Mass = {
  name: "main block", outline: box(-365.75, -344.1, -242.95, S.main),
  roof: gable({ ...edges, eave: 11.95 - 1.045 * 5.18, ridge: 11.95, along: "e", over: 0.46, overRake: 0.14 }),
  faces: [
    { on: "s", rows: [
      // The stone arch splays back to the door. From afar the kit draws the door itself.
      { ...row(0, on(S.main, -356.3), { w: 1.74, h: up(2.47), head: "round", deep: 0.02, surround: null, sill: null, fill: { kind: "void" } }),
        far: woodDoors({ w: 1.2, h: up(2.2), head: "round", surround: { finish: "buff", wide: 0.44, moulded: false }, doors: { leaves: 1 } }) },
      row(up(4.03), on(S.main, -356.32, -360.7, -363.3), window),
    ] },
    { on: "e", rows: guess(along(-344.1, -240.9, -234.4), 0.7, 4.17).concat(guess(along(-344.1, -240.3, -235.2), 7.3)) },
    { on: "w", rows: guess(along(-365.75, ridge), 7.9) },
    { on: "n", rows: guess(even(6, 6.6, 0.4), 4.17) },
  ],
};
const left: Mass = {
  name: "left front gable", outline: box(-354.65, -350.35, -236, S.left),
  roof: gable({ ...rake, eave: 9.57 - 1.25 * 2.15, ridge: 9.57, along: "n", sideEaves: [["e", 0]] }),
  faces: [{ on: "s", rows: [row(up(1.92), on(S.left, -352.48), slit(1.61, 5)), row(up(4.76), on(S.left, -352.48), slit(1.8, 6))] }],
};
const right: Mass = {
  name: "right front gable", outline: box(-350.85, -344.1, -236.6, S.right),
  roof: gable({ ...rake, eave: 11.45 - 1.366 * 3.375, ridge: 11.45, along: "n" }),
  faces: [
    { on: "s", rows: [row(up(6.87), on(S.right, -347.48), window), row(up(4.22), on(S.right, -348.62, -346.34), window)] },
    { on: "e", rows: guess(along(-344.1, -232.3), 4.17) },
  ],
};
const arch = (w: number, h: number, crossbar: number, lights: readonly [number, number]) => punched({
  w, h, head: "round", deep: 0.15, surround: null, sill,
  sash: { finish: "black", frame: 0.05, lights, bar: 0.03, transom: crossbar, upper: [1, 1] },
});
const rightTerrace: Mass = {
  name: "right terrace", outline: box(-350.6, -344.4, S.right - 0.5, S.rightTerrace),
  roof: flat({ y: 3.21, parapet: 0.24, wall: 0.3, coping: brick, copingHigh: 0.02, copingOut: 0, cover: "gravel" }),
  faces: [
    { on: "s", rows: [row(up(0.73), on(S.rightTerrace, -349.14, -347.55, -345.93), arch(0.95, 2.01, 0.265, [2, 1]))] },
    { on: "w", rows: [row(up(0.02), along(-350.6, -229.5), punched({ w: 1.15, h: 2.18, cols: 2, deep: 0.16, stone: 0.07, stoneFinish: "black", surround: null, sill: null, sash: { finish: "black", frame: 0.085, lights: [2, 4], bar: 0.011 } }))] },
    // The street side of this room repeats around the corner.
    { on: "e", rows: [row(up(0.73), along(-344.4, -228.9), arch(0.95, 2.01, 0.265, [2, 1]))] },
  ],
};
// Three of these arches show. The spruce hides the fourth, which the even spacing calls for.
const leftArches = [-364.1, -362.57, -361.04, -359.51];
const leftTerrace: Mass = {
  name: "left terrace", outline: box(-365.4, -357.9, S.main - 0.5, S.leftTerrace),
  roof: flat({ y: 2.9, parapet: 0.41, wall: 0.3, coping: brick, copingHigh: 0.02, copingOut: 0, cover: "gravel" }),
  faces: [{ on: "s", rows: [row(up(0.83), on(S.leftTerrace, ...leftArches), arch(0.88, 1.78, 0.29, [2, 1])), row(up(-0.2), on(S.leftTerrace, -359.75), punched({ w: 0.62, h: 0.2, deep: 0.1, surround: null, sill: null, fill: { kind: "louvre", finish: "black" } }))] }],
};
const eaveless: Edges = { ...edges, gutter: null, caps: null };
const dormers: Mass[] = [
  {
    name: "front dormer", outline: box(-361.4, -355.45, -236.3, -232.95), foot: 6.6, walls: shakes,
    roof: shed({ ...eaveless, eave: 8.43, pitch: 20, falls: "s", over: 0.24, overRake: 0.1, thick: 0.13 }),
    // One window shows clear of the spruce, and the edge of a second.
    faces: [{ on: "s", rows: [row(up(6.98), on(-232.95, -356.68, -358.42, -360.16), casement(0.94, 1.12))] }],
  },
  {
    name: "rear dormer", outline: box(-359.4, -344.5, -242.45, -238.6), foot: 6.4, walls: shakes,
    roof: shed({ ...eaveless, eave: 8.52, pitch: 20.4, falls: "n", over: 0.5, overRake: 0.1, thick: 0.13 }),
    faces: [{ on: "n", rows: guess(even(6), 7.1).map((r) => ({ ...r, put: casement(0.94, 1.12) })) }],
  },
];
// The north gable falls steeply to the west. A long dormer lifts its east slope.
const north: Mass[] = [
  {
    name: "north gable", outline: box(-367.1, -357.9, -246.5, -240),
    roof: gable({ ...edges, eave: 10.95 - 1.25 * 4.6, ridge: 10.95, along: "n", over: 0.4, overRake: 0.12 }),
    faces: [{ on: "n", rows: guess(on(-246.5, -362.5), 7.4) }, { on: "e", rows: guess(along(-357.9, -244.7), 3.4) }],
  },
  {
    name: "north gable dormer", outline: box(-362.2, -359.05, -246.38, -239.4), foot: 6.4, walls: shakes,
    roof: shed({ ...eaveless, eave: 8.41, pitch: 25.7, falls: "e", over: 0.35, overRake: 0.05, thick: 0.13 }),
    faces: [{ on: "e", rows: guess(along(-359.05, -244.6), 7.05).map((r) => ({ ...r, put: casement(0.94, 1.1) })) }],
  },
  {
    // A flat roof sunk behind a sloped rim.
    name: "north-west block", outline: box(-367.4, -359.3, -253.65, -245.5),
    roof: scanned([[-365.9, 6.72, -250, 46, 270], [-361, 6.72, -250, 48, 90]], { ...edges, flatAt: 6.4, over: 0.4, overRake: 0.3 }),
    faces: [
      { on: "n", rows: guess(even(3), 0.5).concat(guess(on(-253.65, -363.4), 3.7)) },
      { on: ["w", "e"], rows: guess(even(3), 0.5) },
    ],
  },
  {
    name: "low north room", outline: box(-358.2, -350, -253.95, -242.5),
    roof: flat({ y: 2.75, parapet: 0.2, coping: "metal", copingHigh: 0.06, cover: "gravel" }),
    faces: [{ on: "n", rows: guess(even(3), 0.3) }],
  },
  {
    name: "north-east gable", outline: box(-350.65, -343.95, -253.95, -242.5),
    roof: gable({ ...edges, eave: 5.35 - 1.02 * 3.35, ridge: 5.35, along: "n", over: 0.25, overRake: 0.12 }),
    faces: [{ on: "n", rows: guess(even(2), 0.3) }, { on: "e", rows: guess(even(4), 0.35).map((r) => ({ ...r, put: casement(0.94, 1.1) })) }],
  },
];
// The west wing stands behind the trees and no photograph shows it. The scan gives its slopes, the steep spine along the
// ridge and a cross gable every 3.8 m. Brick and windows continue the front.
const gables = [-251.5, -247.7, -243.9, -240.1, -236.3, -232.5];
const wing = { west: -382.85, east: -370.6, north: -253.6, south: -230.4, spine: -376.72 };
const crossGable = (z: number, west: number, east: number, top: number, half: number): Mass => ({
  name: "cross gable", outline: box(west, east, z - half, z + half),
  roof: gable({ ...edges, eave: top - 1.02 * half, ridge: top, along: "e", over: 0.18, overRake: 0.3, gutter: null }),
  faces: [
    { on: ["w", "e"], rows: guess(even(1), 0.75, 3.75) },
    { on: "n", rows: z < -251 ? guess(even(3), 0.75, 3.75) : [] },
    { on: "s", rows: z > -233 ? guess(even(west === wing.west ? 2 : 1), 0.75, 3.75) : [] },
  ],
});
const west: Mass[] = [
  ...gables.map((z, i) => crossGable(z, wing.west, i < 2 ? wing.east : wing.spine, 8, z < -251 || z > -233 ? 2.1 : 1.9)),
  ...[-235, -232].map((z) => crossGable(z, wing.spine, wing.east, 7.45, 1.6)),
  {
    name: "west wing", outline: box(wing.west + 0.04, wing.east - 0.04, -251.4, -232.6),
    roof: gable({ ...edges, eave: 5.92, ridge: 8.2, along: "n", over: 0, overRake: 0, gutter: null }),
  },
  { name: "ridge", outline: box(wing.spine - 1.45, wing.spine + 1.45, -251.7, -232.3), foot: 7, roof: gable({ ...edges, eave: 9.05 - 0.93 * 1.45, ridge: 9.05, along: "n", over: 0.1, overRake: 0.05, gutter: null }) },
  { name: "link", outline: box(wing.east - 0.6, -365.6, -246.35, -238.45), roof: flat({ y: 6.05, parapet: 0.12, coping: "metal", copingHigh: 0.06, cover: "gravel" }), faces: [{ on: "s", rows: guess(even(2, 0.6, 0.2), 0.75, 3.75) }] },
];
// The east stack stands against the gable and runs down to the ground.
const stacks = [
  chimney({ at: [-344.1, -237.18], size: [1.04, 2.1], foot: -1.4, top: 13.2, style: "plain", walls: brick }),
  chimney({ at: [-362.05, -242.7], size: [2.1, 1.15], foot: 9, top: 12.95, style: "plain", walls: brick }),
];

const solid = [main, left, right, rightTerrace, leftTerrace, ...north.filter(({ foot }) => foot === undefined), west[west.length - 1]];
const rings = [...solid.map(({ outline }) => outline), box(wing.west, wing.east, wing.north, wing.south), stacks[0].outline];
const walk = houseWalks.find(({ house }) => house === "Kappa Alpha Theta")!;
/** Trunk of the blue spruce in front of the left terrace. The scan has its height and crown but takes it for a broadleaf.
 * The real boughs start 2.5 m up. This one reaches the ground, so it is drawn narrower to keep the entrance in view. */
const spruce = { x: -361.2, z: -224.2 };

export const kappaAlphaTheta = hallSite({
  name: "Kappa Alpha Theta", floor, walls: brick,
  masses: [main, left, right, rightTerrace, leftTerrace, ...dormers, ...north, ...west, ...stacks],
  parts: [
    entrance({ x: -356.3, z: S.main, foot: floor, spring: 1.6 }),
    brickwork({ leftGable: { x: -352.48, z: S.left }, rightGable: { x: -347.475, z: S.right } }),
    terraces({ brick, right: [-350.6, -344.4, S.right, S.rightTerrace], left: [-365.4, -357.9, S.main, S.leftTerrace], leftArches }),
    entryCourt({ brick, floor, west: -357.9, east: -354.65, back: S.main, edge: -228.3, walk }),
    frontWalk({ ...walk, half: 0.83 }),
    yard([[-354, -221.8, 0.98, 1.2], [-359.4, -223, 0.72, 1.1]], { x: -360.1, z: -227.55 }),
  ],
}, {
  footprints: [chapterHouses.find(({ name }) => name === "Kappa Alpha Theta")!.id], ownWalls: true,
  rings: rings.map((ring) => ring.map(([x, z]) => ({ x, z }))),
  // The spruce, and two scanned shrubs where the hedge stands.
  clear: [{ x: -360.8, z: -223.3, r: 1 }, { x: -353.5, z: -229.4, r: 1.6 }],
  trees: [
    { ...spruce, height: 19.2, crown: 3.6, form: "conifer" },
    // The low hedge beside the landing, the junipers along the right terrace and the small tree at its corner. Places and
    // sizes are read from the front views.
    ...[-354.1, -353.1, -352.1, -351.3].map((x, i) => ({ x, z: -229.5 + (i % 2) * 0.25, height: 0.95 + (i % 3) * 0.1, crown: 0.68, species: "lilac" as const })),
    ...[-347.7, -346.6, -345.4, -344.1].map((x) => ({ x, z: -225.85, height: 1.3, crown: 1.0, species: "lilac" as const })),
    { x: -350.3, z: -226.4, height: 2.6, crown: 0.68, species: "lilac" },
    { x: -358.7, z: -221.7, height: 0.85, crown: 0.6, species: "lilac" },
  ],
});
