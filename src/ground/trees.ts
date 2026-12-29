import canopy from "../../data/processed/boulder/districts/hillCanopy.json" with { type: "json" };
import low from "./low.json" with { type: "json" };
import measured from "./treeBases.json" with { type: "json" };
import names from "./treeNames.json" with { type: "json" };
import surveyed from "./trees.json" with { type: "json" };
import type { Species } from "../surfaces/index.ts";
import type { TreeInstance } from "../worlds/boulder/main-campus/landscape/types.ts";

// The trees of the map, chosen by scripts/ground/trees.ts. On campus they stand where the laser scan of 2020 saw them,
// with its height and crown. `mapped` is false for those beyond the scan, including City inventory trees on the Hill.
// `canopy` adds the yard trees of the Hill, in the same packing. scripts/scan/hillCanopy.py measured their places, heights
// and crowns in the scan. They stay out of `mapped`, which means the campus survey.
// scripts/ground/treeNames.py gives a tree its kind where the City inventory has one there. The others' is a guess.
// scripts/scan/treeBases.py gives a tree the height where its leaves begin, where the scan saw it well enough.

const kinds = ["broadleaf", "conifer", "ash", "maple", "locust", "pine", "spruce", "lilac"] as const;

/** Trees that were looked at one by one, by their place. Metres. Sizes are read off the scan. */
const known: [x: number, z: number, own: Partial<TreeInstance>][] = [
  // The gate of Sigma Nu, whose tree its own grounds take care of.
  [-692.1, -92.5, { species: "locust", turned: 0.21, base: undefined }],
  // The street trees before that house, from west to east. They were drawn too big and hid its corner and its sign.
  [-732.5, -92.4, { height: 6.9, base: 4, crown: 2 }],
  [-727.5, -92.4, { height: 7.5, base: 4.1 }],
  [-724.1, -92.5, { height: 8, base: 3.6, crown: 2.4 }],
  [-716.7, -93, { height: 10.5, base: 3.3 }],
  [-708.4, -93, { height: 12.5, base: 4, crown: 2.7 }],
  [-701.1, -93, { height: 5.2, base: 3.6, crown: 1.7 }],
  [-682.7, -92.5, { height: 6.6, base: 3.3, crown: 2.6 }],
  [-675.8, -92.8, { height: 5, base: 3, crown: 1.9 }],
  // The silver maple of Chi Psi. Its boughs hang over the sidewalk and are high on the side of the porch.
  [-340.1, 187.8, { base: 3.3, open: { base: 6.1, x: 1, z: 1 } }],
];

export function groundTrees(): TreeInstance[] {
  const trees: TreeInstance[] = [];
  const packed = [...surveyed, ...canopy];
  for (let i = 0; i < packed.length; i += 5) {
    const name = (names.letters as Record<string, string>)[names.trees[i / 5]];
    const red = name === "red maple";
    const kind = red ? "maple" : ((name as Species | undefined) ?? kinds[packed[i + 4] % 8]);
    const height = packed[i + 2] / 10;
    const base = measured.bases[i / 5] / 10;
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
      ...(base > 0 && { base }),
    });
  }
  for (const [x, z, own] of known)
    Object.assign(trees.find((tree) => tree.x === x && tree.z === z)!, own, own.height && { trunk: 0.05 + own.height * 0.015 });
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
