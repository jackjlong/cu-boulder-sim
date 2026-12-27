import type { Site } from "./site.ts";

// Keep the entrance walks clear of trees. The halls own their geometry.
export const artsSite: Site = {
  name: "Visual Arts Complex, art museum, ATLAS and CASE",
  // The exhibition entrances and the walks beside them.
  clear: [
    [25, 49, 162, 194],
    [34, 50, 278, 309],
  ],
  clearPlanted: [
    [23, 57, 158, 197],
    [81, 109, 82, 115],
    [48, 61, 109, 126],
    [33, 58, 217, 252],
    [42, 70, 285, 319],
  ],
};
