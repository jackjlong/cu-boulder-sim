import {
  beside, box, flat, hallSite, middle, open, punched, row, scanned, serviceDoor,
  type Band, type Edges, type Finish, type Mass, type Opening, type Pt, type Row,
} from "../kit/index.ts";
import { back, carport, skylights } from "./parts/chiOmegaBack.ts";
import { dormerHoods, dormers } from "./parts/chiOmegaDormers.ts";
import { front } from "./parts/chiOmegaFront.ts";
import { grounds, planting } from "./parts/chiOmegaGrounds.ts";
import { roofwork } from "./parts/chiOmegaRoof.ts";
import { brick, brickOnEdge, brown, buffStone, darkBrick, newerBrick, roofing, white } from "./parts/chiOmegaTrim.ts";

// 1011 16th Street. Walls, roofs, dormers and chimneys follow the 2020 laser survey. Everything on the front was placed from two
// photographs with solved cameras, and the back from two aerials. The lead's list of current chapters agrees with the letters on
// the house and on the sign wall. A comment marks every wall that no photograph shows.

const floor = 11.15;
const y = (scene: number) => scene - floor;
const e = (...z: number[]) => beside(...z.map((v) => [0, v] as const));
const n = (...x: number[]) => beside(...x.map((v) => [v, 0] as const));

/** White wooden windows. Sizes are over the white frame, as read from the photographs. */
type Changes = Omit<NonNullable<Parameters<typeof punched>[0]>, "w" | "h" | "cols">;
const casement = (w: number, h: number, cols: number, { sash, ...more }: Changes = {}): Opening => punched({
  w: w - 0.13, h: h - 0.065, cols, deep: 0.11, stone: 0.085, stoneFinish: white, barsBack: 0.04, surround: { finish: white, wide: 0.065, out: 0.025 },
  sill: { finish: brickOnEdge, high: 0.1, out: 0.05, horn: 0.07 },
  sash: { finish: white, glass: "glassHome", frame: 0.045, bar: 0.018, lights: [2, 4], ...sash }, ...more,
});
/** Tall window under a flat arch, with a row of small panes over the casements. */
const archWindow = casement(1.87, 1.83, 3, { head: "segment", rise: 0.3, sash: { transom: 0.24, upper: [2, 1], lights: [2, 4] } });
const upstairs = (w = 1.66) => casement(w, 1.46, 3);
const plainLights = (w: number, h: number, cols: number) => casement(w, h, cols, { sash: { lights: [1, 1], frame: 0.05 } });
const door = (w: number, h: number): Opening => serviceDoor({ w, h, deep: 0.12, surround: { finish: white, wide: 0.06, out: 0.02 }, doors: { finish: brown } });
const near = (r: Row): Row => ({ ...r, far: false });

const roof: Edges = { cover: roofing, over: 0.42, overRake: 0, thick: 0.16, edge: white, soffit: white, gutter: null, caps: roofing };
const base = [{ to: y(10.86), finish: darkBrick, out: 0.02 }];
const north = 313.68, south = 337.7;
const eastFalls = (x: number, at: number) => [x, at, 325, 53, 90] as const;
const northFalls = [-170, 17.98, north, 53.1, 0] as const, southFalls = [-172, 18.09, south, 53, 180] as const;

const northWing: Mass = {
  name: "north wing", outline: box(-174, -164.85, north, 321.92), bases: base,
  roof: scanned([eastFalls(-164.85, 17.95), northFalls, [-168, 21.06, 319.63, 53.6, 180]], { ...roof, sideEaves: [["w", 0]] }),
  faces: [
    { on: "e", rows: [row(y(11.7), e(319.75, 315.61), archWindow), row(y(14.95), e(319.76, 315.61), upstairs())] },
    { on: "s", rows: [
      row(y(14.62), n(-168.78), casement(0.72, 1.78, 1, { sill: null, sash: { lights: [2, 5], frame: 0.07 } })),
      row(y(14.87), n(-167.25), casement(0.55, 1.48, 1)), row(y(12), n(-167.35), casement(0.53, 1.12, 1)),
    ] },
    // Nobody photographed the north side. The dormers over it are measured. These windows repeat the pattern of the south side.
    { on: "n", rows: [row([y(11.95), y(14.95)], n(-167.35, -171.4), casement(1.5, 1.46, 3))] },
  ],
};
/** Runs from the street to the addition. Its south slope carries on over the main range. */
const southWing: Mass = {
  name: "south wing", outline: box(-182.3, -167.27, 331, south), bases: base,
  roof: scanned([eastFalls(-167.27, 17.93), southFalls, [-172, 22.47, 334.4, 53, 0], [-180.2, 21.2, 334, 53, 270]], { ...roof, sideEaves: [["n", 0], ["w", 0], ["s", 0.52]] }),
  faces: [
    { on: "e", rows: [row(y(11.7), e(335.8, 332.66), archWindow), row(y(14.95), e(335.79, 332.66), upstairs())] },
    { on: "s", rows: [
      row(y(14.95), n(-170.8, -173.05, -175.3), upstairs(1.65)), row(y(14.95), n(-169), casement(0.6, 1.46, 1)), row(y(14.95), n(-176.85), casement(0.5, 1.46, 1)),
      row(y(11.95), n(-169.5, -171.2, -172.9, -174.5, -176), casement(1.24, 1.46, 2)),
      near(row(y(15.2), n(-181.25, -179.8), casement(0.45, 1.15, 1))),
      row(y(10.8), n(-180.6), casement(2.35, 2.1, 3, { sill: null, sash: { lights: [2, 4] } })),
    ] },
  ],
};
const main: Mass = {
  name: "main range", outline: box(-177, -170, north, south), bases: base,
  roof: scanned([[-172.55, 21.92, 325, 54.2, 90], [-175.63, 22.47, 325, 53.9, 270], northFalls, southFalls], { ...roof, sideEaves: [["e", 0.72], ["w", 0], ["s", 0.52]] }),
  faces: [
    { on: "e", rows: [row(y(14.93), e(326.35, 324.58), upstairs()), row(y(14.93), e(322.72), upstairs(1.5))] },
    // A guess, like the rest of the north side.
    { on: "n", rows: [row([y(11.95), y(14.95)], n(-176.35), casement(0.6, 1.46, 1))] },
  ],
};
/** The roof runs flatter toward the light well at the back. No photograph shows the walls of the well, so its windows are a guess. */
const rearSlope: Mass = {
  name: "rear slope", outline: box(-179.16, -176.9, 321.62, 332.5), roof: scanned([[-177.99, 19.97, 326, 32.2, 270]], { ...roof, over: 0.34 }),
  faces: [{ on: "w", rows: [near(row(y(15.4), e(324.2, 328.6), casement(1.2, 1.3, 2)))] }],
};
const northShoulder: Mass = { name: "north shoulder", outline: box(-178.75, -176.9, north, 315.4), bases: base, roof: scanned([northFalls], { ...roof, sideEaves: [["s", 0]] }), far: false };
const entry: Mass = {
  name: "entrance", outline: box(-170.5, -168.2, 321.5, 327.8), bases: base, roof: flat({ y: 14.52, cover: "concrete", coping: buffStone }),
  faces: [{ on: "e", rows: [
    row(0, e(324.57), { w: 1.42, h: 2.83, head: "round", deep: 0.3, surround: { finish: buffStone, wide: 0.245, out: 0.05 }, fill: { kind: "blind", finish: white } }),
    row(y(11.69), e(322.52, 326.52), casement(0.45, 1.66, 1, { sill: { finish: white, high: 0.06, out: 0.03, horn: 0.03 }, sash: { lights: [1, 1], frame: 0.05 } })),
  ] }],
};

const X = { front: -166.1, back: -170.6 }, Z = { north: 327.45, south: 331.15 }, cut = 0.52;
const towerFoot: Mass = {
  name: "tower foot", outline: box(X.back, X.front, Z.north, Z.south), bases: base, roof: flat({ y: 12.92, coping: brick }),
  faces: [{ on: "e", rows: [row(y(10.7), e(329.25), casement(1.12, 0.85, 4, { head: "round", sash: { lights: [1, 1], frame: 0.03 } }))] }],
};
const tower: Mass = {
  name: "tower", foot: 12.9, roof: open(18.05),
  outline: [[X.back, Z.north], [X.front - cut, Z.north], [X.front, Z.north + cut], [X.front, Z.south - cut], [X.front - cut, Z.south], [X.back, Z.south]],
  faces: [{ on: 2, rows: [row(y(13.27), e(329.305), casement(1.1, 1.75, 2, { sill: null, surround: { finish: white, wide: 0.065, out: 0.05 }, sash: { lights: [3, 1], frame: 0.06, bar: 0.014 } }))] }],
};
const towerDormer: Mass = {
  name: "tower dormer", outline: box(-166.9, -166.06, 328.76, 329.84), foot: 17.3, walls: white, roof: open(18.62),
  faces: [{ on: "e", rows: [row(y(17.5), middle(), punched({
    w: 0.44, h: 1, head: "segment", rise: 0.1, deep: 0.1, surround: { finish: white, wide: 0.05, out: 0.02 }, sill: null, sash: { finish: white, glass: "glassHome", frame: 0.035, bar: 0.016, lights: [2, 4] },
  }))] }],
};

const cream: Finish = buffStone;
const deck = { y: 20.2, cover: "gravel" as const, parapet: 0.36, coping: cream, copingHigh: 0.09, copingOut: 0.05, wall: 0.3 };
const twos = plainLights(1.3, 1.15, 2), threes = plainLights(1.5, 1.17, 3);
const addition: Mass = {
  name: "addition", walls: newerBrick, roof: flat(deck),
  outline: [[-190.49, 311.86], [-178.6, 311.86], [-178.6, 315.6], [-176.5, 315.6], [-176.5, 321.62], [carport.east, 321.62], [carport.east, carport.north], [-190.49, carport.north]],
  faces: [
    // Nobody photographed the north end. Heights of its sills are measured. Widths and places are a guess.
    { on: 0, rows: [row([y(11.7), y(15.2), y(18.1)], n(-188.9, -184.8, -180.6), twos)] },
    { on: 5, rows: [near(row([y(15.4), y(18.2)], e(324.2, 328.6), twos))] },
    { on: 7, rows: [
      row([y(15.47), y(18.25)], e(320.55, 325.35, 330.1), threes),
      row(y(17.3), e(317.45), door(1, 2.05)), row(y(14.6), e(317.3), { ...door(1.05, 1.95), fill: { kind: "doors", style: "flush", leaves: 1, finish: white } }),
      near(row(y(12.45), e(327), plainLights(1.7, 1, 3))), near(row(y(12), e(329.4), plainLights(1.8, 1.45, 3))), near(row(y(12.5), e(318.7), plainLights(1.8, 1.2, 3))),
    ] },
  ],
};
const overCarport: Mass = {
  name: "over the carport", walls: newerBrick, roof: flat(deck), foot: carport.head, soffit: "concrete", outline: box(carport.west, carport.east, carport.north, carport.south),
  faces: [
    { on: "w", rows: [row([y(15.47), y(18.25)], e(334.75), threes)] },
    { on: "s", rows: [row([y(15.45), y(18.22)], n(-188.9, -184.8), twos)] },
    { on: "e", rows: [near(row(y(18.4), e(335.6), plainLights(0.6, 1, 1)))] },
  ],
};
const well: Mass = { name: "light well", outline: box(-182.3, -179.16, 321.62, 331), roof: flat({ y: 14.28, cover: "gravel" }) };
const link: Mass = { name: "flat strip over the link", outline: box(-182.3, -179.16, 330.95, 332.55), foot: 17, roof: flat({ y: 20, cover: "gravel", coping: white }), far: false };

const band = (at: number, high: number, out: number, finish: Finish = brickOnEdge): Band => ({ y: y(at), high, out, finish });
const chimneys: Mass[] = [
  { name: "south chimney", outline: box(-179.05, -177.47, 336.9, 338.02), roof: flat({ y: 23.1, cover: "concrete", coping: white }), bands: [band(22.05, 0.09, 0.035), band(22.14, 0.09, 0.07), band(22.86, 0.14, 0.05)] },
  { name: "north chimney", outline: box(-175.25, -173.6, 313.4, 314.55), roof: flat({ y: 24.3, cover: "concrete", coping: "concrete" }), bands: [band(23.2, 0.09, 0.06), band(23.29, 0.09, 0.12), band(23.38, 0.85, 0.17, brick)] },
];

const carportPier: Mass = { name: "carport pier", walls: newerBrick, outline: box(carport.west, carport.west + 0.6, carport.south - 0.6, carport.south), roof: open(carport.head + 0.02) };
const solid = [northWing, southWing, main, northShoulder, entry, towerFoot, addition, well, ...chimneys, carportPier];
export const chiOmega = hallSite({
  name: "Chi Omega", floor, walls: brick,
  masses: [northWing, southWing, main, rearSlope, northShoulder, entry, towerFoot, tower, towerDormer, addition, overCarport, well, link, ...chimneys, carportPier, ...dormers(floor), ...skylights],
  parts: [roofwork, dormerHoods, front, grounds, back],
}, {
  footprints: ["way/210147267"], ownWalls: true,
  rings: solid.map(({ outline }) => outline.map(([x, z]: Pt) => ({ x, z }))),
  covers: [[carport.west, carport.east, carport.north, carport.south, carport.head]],
  props: planting,
  // The scan does not know that the tree before the south wing is a conifer.
  clear: [{ x: -162.4, z: 335.7, r: 0.6 }],
  trees: [{ x: -163.2, z: 335.4, height: 5.4, crown: 1.45, form: "conifer" }],
});
