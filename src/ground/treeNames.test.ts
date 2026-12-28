import assert from "node:assert/strict";
import test from "node:test";
import canopy from "../../data/processed/boulder/districts/hillCanopy.json" with { type: "json" };
import { asPlanting } from "../worlds/boulder/main-campus/landscape/species.ts";
import names from "./treeNames.json" with { type: "json" };
import surveyed from "./trees.json" with { type: "json" };
import { groundTrees } from "./trees.ts";

const packed = [...surveyed, ...canopy];
const trees = groundTrees();

test("the city's names belong to the trees as they stand now", () => {
  const sum = (from: number) => packed.reduce((total, value, i) => total + (i % 5 === from ? value : 0), 0);
  assert.equal(names.trees.length, packed.length / 5);
  // After the trees change, run scripts/ground/treeNames.py again.
  assert.deepEqual(names.sums, [sum(0), sum(1)]);
  const known = [...names.trees].filter((letter) => letter !== ".").length;
  assert(known > 2000, `${known} trees have a name`);
  // The silver maple by the porch of Chi Psi.
  assert.equal(trees.find(({ x, z }) => Math.hypot(x + 340.1, z - 187.8) < 0.1)?.species, "maple");
  // The tree by the gate of Sigma Nu keeps the look it was given.
  assert.equal(trees.find(({ x, z }) => x === -692.1 && z === -92.5)?.species, "locust");
});

test("in late September the trees are mostly green, some gold, and red only where a red maple is known", () => {
  const planted = trees.map((tree) => asPlanting(tree, 0)).filter(({ species }) => !["pine", "spruce", "lilac"].includes(species));
  const turning = planted.filter(({ turned }) => turned! > 0.3).length / planted.length;
  assert(turning > 0.03 && turning < 0.1, `${turning} have turned`);
  assert(planted.every(({ turned }) => turned! >= 0 && turned! < 0.7));
  const red = planted.filter((plant) => plant.red);
  assert(red.length > 20 && red.length < 120 && red.every(({ species }) => species === "maple"));
  for (const kind of ["ash", "maple", "locust", "elm", "oak", "linden"])
    assert(planted.filter(({ species }) => species === kind).length > planted.length * 0.06, kind);
});
