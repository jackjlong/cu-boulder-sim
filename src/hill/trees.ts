import type { Specimen } from "../site.ts";
import map from "./map.json" with { type: "json" };

// Street trees stand where the City of Boulder's inventory has them, with a size guessed from the trunk. Trees in the
// yards and shrubs along the houses are invented. scripts/ground/hill.ts chooses them all.

const kinds = ["ash", "maple", "locust", "pine", "spruce", "lilac"] as const;

export const hillTrees: readonly Specimen[] = Array.from({ length: map.trees.length / 5 }, (_, i) => {
  const [x, z, height, crown, kind] = map.trees.slice(i * 5, i * 5 + 5);
  return { x: x / 10, z: z / 10, height: height / 10, crown: crown / 10, species: kinds[kind], form: kind === 3 || kind === 4 ? "conifer" : "broadleaf" };
});
