import { Group } from "three";
import { chapterHouseSite } from "../chapterHouse.ts";
import { partySite } from "../party/site.ts";
import type { Site } from "../site.ts";
import { HILL_EDGE, inHill } from "./box.ts";
import { createCars } from "./cars.ts";
import { createFurniture } from "./furniture.ts";
import { houseSites } from "./houses.ts";
import { hillTrees } from "./trees.ts";

// University Hill west of campus: the land and its paint (box.ts, ground.ts), the neighbours (houses.ts), and what
// stands along the streets. src/chapterHouse.ts has the house that people come for.

const streetSite: Site = {
  name: "Hill streets",
  // These take the place of the invented trees that the district map had here.
  clear: [(x, z) => x < HILL_EDGE && inHill(x, z)],
  replant: [
    [-565.1, -212.6], [-568.9, 171.7], [-547.9, -227.9], [-549.9, -75.1], [-545.3, -54.6], [-546.7, -37.8], [-548.3, 112.5], [-522.3, 81.7],
    [-525, 92.2], [-525.4, 133.8], [-508, 112.1],
  ],
  trees: hillTrees,
  props: (ground) => {
    const group = new Group(), [things, cars] = [createFurniture(ground), createCars(ground)];
    group.name = "hill-streets";
    group.add(things.group, cars.group);
    return { group, cull: "parts", low: [...things.low, ...cars.low] };
  },
};

export const hillSites: readonly Site[] = [streetSite, ...houseSites, chapterHouseSite, partySite];
