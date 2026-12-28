import { Group } from "three";
import { chapterHouseSite } from "../chapterHouse.ts";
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
  trees: hillTrees,
  props: (ground) => {
    const group = new Group(), [things, cars] = [createFurniture(ground), createCars(ground)];
    group.name = "hill-streets";
    group.add(things.group, cars.group);
    return { group, cull: "parts", low: [...things.low, ...cars.low] };
  },
};

export const hillSites: readonly Site[] = [streetSite, ...houseSites, chapterHouseSite];
