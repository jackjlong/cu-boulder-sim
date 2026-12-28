import {
  beside, flat, hallSite, open, punched, row, scanned,
  type FaceSpec, type Finish, type Mass, type Opening, type Part, type Row, type ScanPlane,
} from "../kit/index.ts";
import { houseWalks } from "../houseWalks.ts";
import { frontWalk } from "./parts/frontWalk.ts";
import { at, cream, fall, plot, pt, redBrick, roofing, shingles, trim, white, whiteBlock, whiteBrick, type Span } from "./parts/piKappaFrame.ts";
import { gable, streetFront, wall } from "./parts/piKappaFront.ts";
import { kitchen, porch, rear } from "./parts/piKappaRear.ts";
import { mainRoof, passage } from "./parts/piKappaRoof.ts";
import { terraces } from "./parts/piKappaTerrace.ts";

// Pi Kappa Phi, 1441 Broadway: a white-painted brick house under a wide hipped roof. Roof planes, eaves and terrace levels are
// from the laser scan of 2020. Walls and openings are solved from five photographs whose cameras agree with it: the front in
// 2017 and 2025, and the front, south side and back before the chapter moved in. The north side shows only in two partial
// photographs, so its windows are a guess.
const { floor } = wall, soffit = 6.97;
const edge = { cover: roofing, flatCover: roofing, edge: trim, soffit: cream, gutter: null, caps: null, thick: 0.14 } as const;

const casing = { finish: trim, wide: 0.09, head: 0.1, out: 0.025 } as const;
const sash = (w: number, h: number, more: Parameters<typeof punched>[0] = {}) => punched({
  w, h, deep: 0.085, surround: casing, sill: null, sash: { finish: white, frame: 0.06, lights: [1, 1], hung: true }, ...more,
});
const upper = sash(1.08, 1.64), lower = sash(1.3, 1.85), side = sash(1, 1.85), rearSash = sash(1, 1.53);
const small = sash(0.6, 1.01);
const darkFrame: Finish = trim;
/** A row at a scene height, with the middles given along the wall. */
const line = (y: number, put: Opening, ...spots: (readonly [u: number, w: number])[]): Row => row(y - floor, beside(...spots.map(([u, w]) => pt(u, w))), put);

const street = (y: number, put: Opening, ...us: number[]) => line(y, put, ...us.map((u) => [u, wall.front] as const));
const flank = (u: number) => (y: number, put: Opening, ...ws: number[]) => line(y, put, ...ws.map((w) => [u, w] as const));
const south = flank(wall.south), north = flank(wall.north), rearSouth = flank(-2.7), rearNorth = flank(6.65);

const block: Mass = {
  name: "front block", outline: plot([wall.south, wall.north], [wall.back, wall.front]), roof: open(soffit), walls: whiteBrick,
  faces: [
    { on: "e", rows: [
      street(4.77, upper, -3.03, 4.5),
      street(5.44, sash(0.52, 0.92, { surround: { ...casing, wide: 0.08 }, sash: { finish: darkFrame, frame: 0.06, lights: [1, 1] } }), -0.44),
      street(4.77, sash(0.95, 1.7, { surround: null, sash: { finish: white, frame: 0.09, lights: [1, 1] } }), 0.73),
      street(5.41, small, 1.875),
      street(1.39, lower, -3.07, 4.56),
    ] },
    { on: "s", rows: [
      south(4.78, upper, -9.48, -2.15),
      south(3.81, sash(1.2, 2.05, { sash: { finish: darkFrame, frame: 0.07, lights: [2, 1], hung: true } }), -6.2),
      south(2.22, sash(1.96, 1.28, { surround: null, sash: { finish: white, frame: 0.07, lights: [2, 2], bar: 0.07 } }), -9.4),
      south(2.01, sash(0.42, 1.03, { surround: null, sash: { finish: darkFrame, frame: 0.05, lights: [1, 3] } }), -6.17),
      south(1.39, side, -2.15),
    ] },
    { on: "w", rows: [line(4.86, rearSash, [-4.15, wall.back])] },
    // A guess: the photographs show a large window under a rough lintel near the street, and farther back a sash with a small one over it.
    { on: "n", rows: [north(4.78, upper, -3.15), north(1.39, lower, -3.15), north(1.55, sash(0.95, 1.6), -8.35), north(5.05, sash(0.65, 1.2), -8.35)] },
  ],
};
const back: Mass = {
  name: "rear block", outline: plot([-2.7, 6.65], [porch.front, -10.5]), roof: open(soffit), walls: whiteBrick,
  faces: [
    { on: "s", rows: [rearSouth(4.88, rearSash, -18.8, -14.17), rearSouth(4.88, sash(0.56, 1.53, { sash: { finish: darkFrame, frame: 0.06, lights: [1, 1], hung: true } }), -12.6)] },
    { on: "n", rows: [rearNorth(4.88, rearSash, -18.6, -14.2), rearNorth(1.5, sash(0.95, 1.6), -18.6, -14.2)] },
  ],
};
const plane = (u: number, y: number, w: number, slope: number, way: keyof typeof fall): ScanPlane => {
  const [x, , z] = at(u, 0, w);
  return [x, y, z, slope, fall[way]];
};
const wing: Mass = {
  name: "kitchen wing", outline: plot([kitchen.south, -2.2], [kitchen.back, -10.9]), walls: whiteBlock,
  roof: scanned([plane(-5.83, 4.18, -16, 9.6, "south")], { ...edge, cover: "gravel", over: 0.13, overRake: 0.08 }),
  faces: [{ on: "s", rows: [flank(kitchen.south)(2.28, punched({ w: 1.28, h: 1.3, deep: 0.08, surround: null, sill: null, sash: { finish: darkFrame, frame: 0.07, lights: [2, 1] } }), -18.8)] }],
};
const pane = (finish: Finish, hung = false) => punched({ w: 0.53, h: 0.62, deep: 0.05, surround: null, sill: null, sash: { finish, frame: 0.05, lights: [1, 1], hung } });
const brickBelow: FaceSpec["bases"] = [{ to: porch.sill - floor, finish: whiteBrick }];
const behind = (put: Opening, ...us: number[]) => line(5.42, put, ...us.map((u) => [u, porch.back] as const));
const sunPorch: Mass = {
  name: "upstairs porch", outline: plot([porch.south, porch.north], [porch.back, -21]), foot: porch.foot, soffit: white, walls: trim, bases: brickBelow,
  roof: scanned([plane(0, 6.3, -24.25, 9.65, "back")], { ...edge, cover: "gravel", over: 0.38, overRake: 0.5, thick: 0.13 }),
  faces: [
    { on: "w", rows: [behind(pane(trim), 6.05, 5.32, 4.6, 3.87, 3.2, 0.7, 0.01, -1.42, -2.08), behind(pane(white, true), -0.71)] },
    { on: "s", rows: [flank(porch.south)(5.42, pane(trim), -23.48, -21.98), flank(porch.south)(5.42, pane(white, true), -22.67)] },
    { on: "n", rows: [flank(porch.north)(5.42, pane(trim), -23.4, -22.65, -21.9)] },
  ],
};

/** Three sashes in one dark frame, and the dark band under the eaves of every dormer. */
const trio = (w: number, h: number) => punched({
  w, h, deep: 0.07, cols: 3, stone: 0.13, stoneFinish: trim, barsBack: 0.01, surround: { finish: trim, wide: 0.12, head: 0.04, out: 0.03 },
  sill: { finish: trim, high: 0.08, out: 0.05, horn: 0.1 }, sash: { finish: white, frame: 0.055, lights: [1, 1], hung: true },
});
const slope = 23.3;
type Box = { name: string; u: Span; w: Span; foot: number; band: number; planes: ScanPlane[]; over: readonly (readonly [string, number])[]; faces?: FaceSpec[] };
const dormer = ({ name, u, w, foot, band, planes, over, faces }: Box): Mass => ({
  name, outline: plot(u, w), foot, walls: shingles, faces, bands: [{ y: band - floor, high: 0.24, out: 0.03, finish: trim }],
  roof: scanned(planes, { ...edge, over: 0, overRake: 0, sideEaves: over }),
});
const dormers = [
  dormer({
    name: "south dormer", u: [-5.38, -0.4], w: [-7.65, -5.04], foot: 7.3, band: 9.03, over: [["s", 0.48], ["e", 0.84], ["w", 0.84]],
    planes: [plane(-3.9, 10.28, -6.345, slope, "south"), plane(-3.9, 10.28, -6.345, slope, "street"), plane(-3.9, 10.28, -6.345, slope, "back")],
    faces: [{ on: "s", rows: [flank(-5.38)(7.84, trio(2.16, 1.15), -6.345)] }],
  }),
  dormer({
    name: "rear south dormer", u: [-2.72, 2], w: [-14.14, -11.44], foot: 7.1, band: 9, over: [["s", 0.55], ["e", 0.47], ["w", 0.47]],
    planes: [plane(-1.45, 10.2, -12.79, slope, "south"), plane(-1.45, 10.2, -12.79, slope, "street"), plane(-1.45, 10.2, -12.79, slope, "back")],
    faces: [{ on: "s", rows: [flank(-2.72)(7.82, trio(2.2, 1.14), -12.79)] }],
  }),
  // A level box beside the south dormer, with one small window.
  dormer({
    name: "small south dormer", u: [-3.87, -0.6], w: [-9.75, -7.2], foot: 8, band: 9.2, over: [["s", 0.2], ["w", 0.19]],
    planes: [plane(-2, 9.57, -9.7, 1.5, "back")],
    faces: [{ on: "s", rows: [flank(-3.87)(8.72, punched({ w: 0.85, h: 0.46, deep: 0.05, surround: { finish: trim, wide: 0.06, out: 0.02 }, sill: null, sash: { finish: trim, frame: 0.05, lights: [2, 1] } }), -8.72)] }],
  }),
  // Seen by the laser alone. Its windows are a guess after the south dormer.
  dormer({
    name: "north dormer", u: [2.4, 6.52], w: [-7.75, -5.15], foot: 7.3, band: 9.02, over: [["n", 0.48], ["e", 0.85], ["w", 0.85]],
    planes: [plane(5.05, 10.24, -6.45, slope, "north"), plane(5.05, 10.24, -6.45, slope, "street"), plane(5.05, 10.24, -6.45, slope, "back")],
    faces: [{ on: "n", rows: [flank(6.52)(7.84, trio(2.16, 1.15), -6.45)] }],
  }),
  dormer({
    name: "rear dormer", u: [1.1, 3.08], w: [passage.wall, -16.4], foot: passage.floor - 0.05, band: 9.12, over: [["w", 0.41], ["s", 0.41], ["n", 0.41]],
    planes: [plane(2.09, 10.05, -19.74, slope, "back"), plane(2.09, 10.05, -19.74, slope, "north"), plane(2.09, 10.05, -19.74, slope, "south")],
    faces: [{ on: "w", rows: [line(passage.floor, punched({ w: 0.88, h: 2.14, deep: 0.06, surround: { finish: trim, wide: 0.15, head: 0.09, out: 0.03 }, sill: null, fill: { kind: "blind", finish: white } }), [2.09, passage.wall])] }],
  }),
  dormer({
    name: "street dormer", u: [-0.92, 2.36], w: [-5.9, gable.face], foot: 7.6, band: 0, over: [["n", 0.5], ["s", 0.59], ["e", gable.front - gable.face]],
    planes: [plane(gable.ridge, gable.peak, -3, slope, "north"), plane(gable.ridge, gable.peak, -3, slope, "south")],
    faces: [
      { on: "e", rows: [line(8.03, punched({
        w: 2.66, h: 0.98, deep: 0.07, cols: 3, stone: 0.14, stoneFinish: trim, barsBack: 0.01, surround: { finish: trim, wide: 0.1, head: 0.05, out: 0.03 },
        sill: { finish: trim, high: 0.07, out: 0.05, horn: 0.1 }, sash: { finish: white, frame: 0.055, lights: [1, 1], hung: true },
      }), [0.718, gable.face])] },
      { on: ["n", "s"], bands: [{ y: 9.06 - floor, high: 0.24, out: 0.03, finish: trim }] },
    ],
  }),
];
const stack: Mass = { name: "chimney", outline: plot([2.05, 2.95], [-6.5, -5.55]), foot: 9.8, walls: redBrick, roof: flat({ y: 11.2, parapet: 0.08, wall: 0.18, coping: "concrete", copingHigh: 0.07, copingOut: 0.04 }) };

/** The eaves of the dormers are level underneath. */
const levelEaves: Part = ({ sink }) => {
  for (const [[u0, u1], [w0, w1], y] of [
    [[-5.85, -3], [-8.48, -4.21], 9.235], [[-3.26, 0], [-14.6, -10.98], 9.29], [[4, 6.99], [-8.59, -4.31], 9.255], [[0.7, 3.48], [-21.13, -18.4], 9.32],
  ] as [Span, Span, number][]) sink.face(cream, [at(u0, y, w0), at(u1, y, w0), at(u1, y, w1), at(u0, y, w1)], [0, -1, 0]);
  if (!sink.far) sink.face("glass", [2.25, 1.95].flatMap((u, i) => (i ? [8.82, 8.55] : [8.55, 8.82]).map((y) => at(u, y, passage.wall - 0.055))), [-1, 0, 0]);
};

const outlines = [block, back, wing].map(({ outline }) => outline.map(([x, z]) => ({ x, z })));
export const piKappaPhi = hallSite({
  name: "Pi Kappa Phi", floor, walls: whiteBrick,
  masses: [block, back, wing, sunPorch, ...dormers, stack],
  parts: [mainRoof, levelEaves, streetFront, terraces, rear, ...houseWalks.filter(({ house }) => house === "Pi Kappa Phi").map((path) => frontWalk(path))],
}, { footprints: [-2000949610], ownWalls: true, rings: outlines });
