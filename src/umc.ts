import type { Site } from "./site.ts";

// Keep the entrance walks clear of trees. The halls own their geometry.
export const umcSite: Site = {
  name: "UMC entrance walks",
  clear: [
    // The limestone bay and balcony on the west front.
    [-145, -98, 195, 235],
    // The south-west colonnade and terrace stand behind low shrubs in every photograph.
    [-114, -58, 240, 294],
    // South arcade from the terrace photographs.
    [-78, -18, 242, 278],
  ],
  clearPlanted: [
    [-104, -84, 160, 178],
    [-84, -20, 238, 296],
  ],
};
