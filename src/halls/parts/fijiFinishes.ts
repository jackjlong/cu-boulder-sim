import { blocks, paintedWood, wallShingles } from "../../kit/index.ts";

// Colours from evenly lit parts of the 2021 and 2022 photographs, against the white paint in the same light.
export const white = paintedWood([0.74, 0.735, 0.7]);
export const red = paintedWood([0.255, 0.056, 0.044]);
export const shingles = wallShingles([0.72, 0.715, 0.685], { exposure: 0.122, worn: 1.4 });
/** Painted brick: the mortar has the same coat. */
export const redBrick = blocks({
  high: 0.068, long: 0.208, gap: 0.009, rough: 0.03, vary: 0.07, joint: [0.19, 0.041, 0.031],
  mix: [{ color: [0.245, 0.053, 0.04], share: 3 }, { color: [0.218, 0.046, 0.035], share: 2 }],
});
/** Painted concrete block under the porch, weathered at the foot. */
export const whiteBlock = blocks({
  high: 0.2, long: 0.41, gap: 0.008, rough: 0.12, vary: 0.09, joint: [0.36, 0.34, 0.31],
  mix: [{ color: [0.6, 0.59, 0.56], share: 3 }, { color: [0.5, 0.48, 0.44], share: 1 }],
});
export const stone = blocks({
  high: 0.19, long: 0.4, gap: 0.02, rough: 1, broken: true, vary: 0.2, joint: [0.3, 0.25, 0.2],
  mix: [{ color: [0.4, 0.27, 0.19], share: 3 }, { color: [0.34, 0.19, 0.13], share: 2 }, { color: [0.44, 0.34, 0.24], share: 1 }],
});
/** Laminated asphalt shingles in four browns. */
export const roofing = blocks({
  lay: "lapped", high: 0.143, long: 0.2, gap: 0.003, rough: 0, vary: 0.12, joint: [0.03, 0.022, 0.019],
  mix: [
    { color: [0.105, 0.069, 0.055], share: 4 }, { color: [0.07, 0.046, 0.039], share: 3 },
    { color: [0.15, 0.095, 0.07], share: 2 }, { color: [0.05, 0.037, 0.033], share: 2 },
  ],
  butt: 0.005, ragged: 0.001, sheen: 0.95, grain: 0.5, relief: 0.35, grainWide: 0.16, drift: 0.1, worn: 0, warp: 0.02,
});
export const timber = paintedWood([0.055, 0.032, 0.023], { worn: 2 });
export const doorWood = paintedWood([0.085, 0.048, 0.029]);
/** Boards of the porch floor, painted dark red-brown. */
export const decking = blocks({
  high: 0.09, long: 3, gap: 0.004, rough: 0.05, vary: 0.12, joint: [0.03, 0.02, 0.017],
  mix: [{ color: [0.13, 0.075, 0.058], share: 1 }],
});
export const aluminium = paintedWood([0.52, 0.53, 0.54], { worn: 0.4 });
