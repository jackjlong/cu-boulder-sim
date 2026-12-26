import packed from "./trees.json" with { type: "json" };
import type { TreeInstance } from "../worlds/boulder/main-campus/landscape/types.ts";

// The trees of the map, chosen by scripts/ground/trees.ts. On campus they stand where the laser scan of 2020 saw them,
// with its height and crown. `mapped` is false for those beyond the scan, which are invented.

const kinds = ["broadleaf", "conifer", "ash", "maple", "locust", "pine", "spruce", "lilac"] as const;

export function groundTrees(): TreeInstance[] {
  const trees: TreeInstance[] = [];
  for (let i = 0; i < packed.length; i += 5) {
    const kind = kinds[packed[i + 4] % 8];
    const height = packed[i + 2] / 10;
    const form = kind === "conifer" || kind === "pine" || kind === "spruce" ? "conifer" : "broadleaf";
    trees.push({
      x: packed[i] / 10,
      z: packed[i + 1] / 10,
      height,
      crown: packed[i + 3] / 10,
      trunk: 0.05 + height * 0.015,
      mapped: packed[i + 4] >= 8,
      form,
      ...(kind !== "broadleaf" && kind !== "conifer" && { species: kind }),
    });
  }
  return trees;
}
