import canopy from "../../data/processed/boulder/districts/hillCanopy.json" with { type: "json" };
import low from "./low.json" with { type: "json" };
import names from "./treeNames.json" with { type: "json" };
import surveyed from "./trees.json" with { type: "json" };
import type { Species } from "../surfaces/index.ts";
import type { TreeInstance } from "../worlds/boulder/main-campus/landscape/types.ts";

// The trees of the map, chosen by scripts/ground/trees.ts. On campus they stand where the laser scan of 2020 saw them,
// with its height and crown. `mapped` is false for those beyond the scan, including City inventory trees on the Hill.
// `canopy` adds the yard trees of the Hill, in the same packing. scripts/scan/hillCanopy.py measured their places, heights
// and crowns in the scan. They stay out of `mapped`, which means the campus survey.
// scripts/ground/treeNames.py gives a tree its kind where the City inventory has one there. The others' is a guess.

const kinds = ["broadleaf", "conifer", "ash", "maple", "locust", "pine", "spruce", "lilac"] as const;

/** Trees that were looked at one by one, by their place. */
const known: [x: number, z: number, own: Partial<TreeInstance>][] = [
  // Beside the gate of Sigma Nu.
  [-692.1, -92.5, { species: "locust", turned: 0.21 }],
];

export function groundTrees(): TreeInstance[] {
  const trees: TreeInstance[] = [];
  const packed = [...surveyed, ...canopy];
  for (let i = 0; i < packed.length; i += 5) {
    const name = (names.letters as Record<string, string>)[names.trees[i / 5]];
    const red = name === "red maple";
    const kind = red ? "maple" : ((name as Species | undefined) ?? kinds[packed[i + 4] % 8]);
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
      ...(red && { red }),
    });
  }
  for (const [x, z, own] of known) Object.assign(trees.find((tree) => tree.x === x && tree.z === z)!, own);
  return trees;
}

/** Shrubs and hedges that the scan saw, by place, height and width. Their kind is a guess. */
export function groundShrubs(): TreeInstance[] {
  const { shrubs } = low;
  const out: TreeInstance[] = [];
  for (let i = 0; i < shrubs.length; i += 4) {
    const [x, z, height, crown] = [0, 1, 2, 3].map((k) => shrubs[i + k] / 10);
    out.push({ x, z, height, crown, trunk: 0.05, mapped: true, form: "broadleaf", species: "lilac" });
  }
  return out;
}
