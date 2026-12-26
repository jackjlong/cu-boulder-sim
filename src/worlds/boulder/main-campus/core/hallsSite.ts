import type { Area, Ring, Site } from "../../../../site.ts";
import { regentPlanters, regentTreads, regentWalk } from "./halls.ts";

// The grounds of the halls in this folder, which are drawn into shared batches
// and have no site of their own yet. When a hall moves to its own file, its
// rows here move with it.

type Openings = Record<string, readonly Area[]>;

/** Approaches and doorways with no trees at all. */
const clear: Openings = {
  // The open lawn and steps on Regent's axis, from the north photograph.
  "Regent Administrative Building": [[312, 342, 376, 454]],
  // One tree lands on the front steps.
  "Carlson Gymnasium": [{ x: 174.7, z: -82.6, r: 1.5 }],
  "Duane Physics and Astrophysics": [[244, 268, 38, 56]],
  "Farrand Hall": [[393, 427, 293, 303]],
  "Imig Music": [
    [145, 188, 338, 355],
    [194, 219, 290, 337],
  ],
  // Open a central sightline through the mature trees around the entrances.
  // The rows outside the pedestrian approaches stay.
  "Hale Science": [
    [-363, -338, -49, -9],
    [-363, -338, -99, -65],
  ],
  "Museum of Natural History - Henderson Building": [[-174, -151, 205, 234]],
  "Ramaley Biology": [[71, 95, -11, 6]],
  "Ekeley Sciences Building": [[-91, -74, 90, 108]],
  "Wardenburg Health Center": [[181, 191, 418, 430]],
  "Cristol Chemistry and Biochemistry": [[-91, -43, 136, 169]],
  "Cheyenne Arapaho Hall": [[247, 270, 340, 374]],
  "Willard Hall": [[360, 386, 377, 401]],
  "Hallett Hall": [[492, 513, 367, 402]],
  "Libby Hall": [
    [372, 394, 156, 188],
    [365, 388, 215, 255],
  ],
  "Benson Earth Sciences": [
    [433, 448, 52, 65],
    [435, 447, 91, 116],
  ],
  "McKenna Languages": [
    [-219, -194, -104.54, -98.34],
    [-238, -207, -128, -118],
  ],
  "Lucile Berkeley Buchanan Building": [[-228, -196, 161.78, 167.98]],
  "Ketchum Arts and Sciences Building": [
    [91, 117, 65.93, 72.13],
    [48, 62, 44, 61],
  ],
  "Muenzinger Psychology": [[160, 170, 30, 55]],
  "Gold Biosciences Building": [[222, 230, 32, 47]],
  "Porter Biosciences": [[139, 150, -62, -40]],
  "Joint Institute for Lab Astrophysics": [[172, 185, 218.73, 224.73]],
  "University Theatre": [[-222, -209, 25, 46]],
};

/** The same, but surveyed trees stay. */
const clearPlanted: Openings = {
  "Lucile Berkeley Buchanan Building": [[-229, -204, 154, 165]],
  "Wardenburg Health Center": [[152, 178, 351, 364]],
};

// Freestanding globes flanking the north portal of Benson. labs.ts draws them.
const bensonGlobes: Ring[] = [436.2, 445.4].map((x) =>
  [
    [-0.6, -0.6],
    [0.6, -0.6],
    [0.6, 0.6],
    [-0.6, 0.6],
  ].map(([dx, dz]) => ({ x: x + dx, z: 60.8 + dz })),
);

export const hallsSite: Site = {
  name: "Core halls",
  rings: bensonGlobes,
  low: regentPlanters,
  walk: regentWalk,
  treads: regentTreads,
  clear: Object.values(clear).flat(),
  clearPlanted: Object.values(clearPlanted).flat(),
};
