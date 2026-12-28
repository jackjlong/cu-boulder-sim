import { asphaltShingles, blocks, paintedRail, paintedWood, stucco } from "../../kit/index.ts";

// Colours of the Phi Kappa Psi house, 1131 University Avenue, read from its three photographs against the brick.

export const red = blocks({
  high: 0.068, long: 0.203, gap: 0.009, rough: 0.04, vary: 0.065, joint: [0.35, 0.25, 0.18],
  mix: [{ color: [0.32, 0.114, 0.063], share: 6 }, { color: [0.26, 0.086, 0.049], share: 3 }, { color: [0.37, 0.148, 0.085], share: 1 }],
});
/** Asphalt shingles, brown in the two later views. */
export const shingles = asphaltShingles([0.13, 0.086, 0.074], {
  mix: [{ color: [0.13, 0.086, 0.074], share: 5 }, { color: [0.165, 0.112, 0.096], share: 3 }, { color: [0.098, 0.064, 0.056], share: 2 }],
});
/** The split-faced concrete blocks of the wall along the sidewalk. */
export const yardBlocks = blocks({
  high: 0.2, long: 0.4, gap: 0.009, rough: 0.45, vary: 0.12, joint: [0.1, 0.075, 0.058],
  mix: [{ color: [0.19, 0.145, 0.11], share: 4 }, { color: [0.15, 0.108, 0.082], share: 3 }, { color: [0.25, 0.195, 0.15], share: 2 }],
});
export const tan = stucco([0.355, 0.222, 0.172], { coarse: 0.7 });
/** The porch base and its beam. */
export const creamWall = stucco([0.44, 0.355, 0.21], { coarse: 0.5 }), cream = paintedWood([0.44, 0.355, 0.21]);
/** Eaves, gutters and the edge of the porch roof. */
export const green = paintedWood([0.036, 0.058, 0.059]);
/** The same paint in the shade of the eaves, nearly black in all three views. */
export const shade = paintedWood([0.016, 0.026, 0.024]);
/** Grey-brown frames, the brown panels under the slit windows, and the red-brown door and bench. */
export const trim = paintedWood([0.2, 0.165, 0.135]), brown = paintedWood([0.207, 0.121, 0.091]), leaf = paintedWood([0.17, 0.062, 0.04]);
export const white = paintedWood();
/** Weathered fence boards. */
export const paling = paintedWood([0.17, 0.145, 0.105], { worn: 2 });
export const rust = paintedWood([0.08, 0.03, 0.017]), rail = paintedRail();
