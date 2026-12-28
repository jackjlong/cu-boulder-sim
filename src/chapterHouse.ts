import { chapterHouse } from "./halls/chapterHouse.ts";
import { yardTrees } from "./halls/parts/houseYard.ts";
import type { Site } from "./site.ts";

// The party house on University Hill with its yard: the building is halls/chapterHouse.ts, the things in the yard are
// halls/parts/houseYard.ts, the ground is scripts/ground/hill.ts, and the name is hill/chapter.ts.

export { houseArrival, westLawn } from "./halls/parts/houseYard.ts";
export const chapterHouseSite: Site = { ...chapterHouse, trees: yardTrees };
