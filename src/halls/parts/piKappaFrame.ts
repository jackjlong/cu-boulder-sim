import { block, blocks, facing, paintedWood, wallShingles, type Finish, type Pt, type Sink, type Vec } from "../../kit/index.ts";

// Pi Kappa Phi stands a little off the compass. Its files use the survey's own frame: `u` runs along the street front to the
// north, `w` out to Broadway, and heights are the scene's. The front wall is near w = -1 and the front door near u = 0.7.
const turn = 86.47, x0 = -584.835, z0 = -284.25;
export const house = facing(x0, 0, z0, turn);
export type Span = readonly [from: number, to: number];
export type Spot = readonly [u: number, w: number];

export const at = (u: number, y: number, w: number): Vec => house.at(u, y, w);
export const pt = (u: number, w: number): Pt => {
  const [x, , z] = house.at(u, 0, w);
  return [x, z];
};
/** A rectangle with the sides of the kit's `box`: 0 north, 1 street, 2 south, 3 back. */
export const plot = ([u0, u1]: Span, [w0, w1]: Span): Pt[] => [pt(u1, w0), pt(u1, w1), pt(u0, w1), pt(u0, w0)];
/** A direction, for the way a face looks. */
export const way = (u: number, y: number, w: number): Vec => at(u, y, w).map((v, i) => v - at(0, 0, 0)[i]) as unknown as Vec;
/** Frames of walls that face south, north and back. On the first `u` is the survey's w, and on the other two it is reversed. */
export const southOf = (u: number) => { const [x, y, z] = at(u, 0, 0); return facing(x, y, z, turn + 90); };
export const northOf = (u: number) => { const [x, y, z] = at(u, 0, 0); return facing(x, y, z, turn + 270); };
export const backOf = (w: number) => { const [x, y, z] = at(0, 0, w); return facing(x, y, z, turn + 180); };
export const fall = { north: turn + 270, street: turn, south: turn + 90, back: turn + 180 };

/** A block between two values of u, y and w. */
export const put = (sink: Sink, finish: Finish, u: Span, y: Span, w: Span, sides: Parameters<typeof block>[6] = {}) =>
  block(sink, finish, house, u, y, w, { back: true, ...sides });

// Colours from evenly lit parts of the photographs, against the white paint in the same light.
/** Brick under many coats of white paint. */
export const whiteBrick = blocks({
  high: 0.068, long: 0.208, gap: 0.009, rough: 0.05, vary: 0.05, joint: [0.6, 0.58, 0.53],
  mix: [{ color: [0.75, 0.735, 0.69], share: 3 }, { color: [0.72, 0.705, 0.655], share: 2 }],
});
export const whiteBlock = blocks({
  high: 0.2, long: 0.4, gap: 0.009, rough: 0.08, vary: 0.05, joint: [0.56, 0.54, 0.5], mix: [{ color: [0.72, 0.71, 0.67], share: 1 }],
});
export const redBrick = blocks({
  high: 0.068, long: 0.208, gap: 0.011, rough: 0.2, vary: 0.16, joint: [0.36, 0.31, 0.26],
  mix: [{ color: [0.27, 0.075, 0.05], share: 4 }, { color: [0.215, 0.055, 0.04], share: 3 }, { color: [0.31, 0.105, 0.07], share: 1 }],
});
/** The same bricks on end, along the top of the terrace wall. */
export const soldiers = blocks({ ...redBrick, high: 0.21, long: 0.079 });
export const trim = paintedWood([0.031, 0.034, 0.043]);
/** Rough stone lintels and sills under the same dark paint. */
export const darkStone = blocks({ high: 0.5, long: 4, gap: 0, rough: 1, vary: 0, joint: [0.03, 0.033, 0.04], mix: [{ color: [0.034, 0.037, 0.046], share: 1 }] });
export const white = paintedWood([0.74, 0.74, 0.72]);
export const cream = paintedWood([0.66, 0.62, 0.52]);
export const shingles = wallShingles([0.72, 0.71, 0.67], { exposure: 0.13 });
/** Dark grey asphalt shingles. Switch to `asphaltShingles` when that finish is on this branch. */
export const roofing = blocks({
  lay: "lapped", high: 0.143, long: 0.25, gap: 0.003, rough: 0, vary: 0.13, joint: [0.02, 0.02, 0.021],
  mix: [{ color: [0.062, 0.063, 0.068], share: 4 }, { color: [0.045, 0.046, 0.05], share: 3 }, { color: [0.084, 0.084, 0.088], share: 2 }],
  butt: 0.005, ragged: 0.001, sheen: 0.95, grain: 0.5, relief: 0.35, grainWide: 0.16, drift: 0.1, worn: 0, warp: 0.02,
});
/** Grey paint of the roof deck, worn redwood of the ramp, and rust on the steel stair. */
export const deckGrey = paintedWood([0.13, 0.135, 0.145], { worn: 2 });
export const redwood = paintedWood([0.17, 0.075, 0.042], { worn: 2 });
export const rust = paintedWood([0.24, 0.1, 0.045], { worn: 2 });
export const letterBlue = paintedWood([0.012, 0.075, 0.27], { worn: 0.3 });
