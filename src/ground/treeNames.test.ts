import assert from "node:assert/strict";
import test from "node:test";
import canopy from "../../data/processed/boulder/districts/hillCanopy.json" with { type: "json" };
import { asPlanting } from "../worlds/boulder/main-campus/landscape/species.ts";
import measured from "./treeBases.json" with { type: "json" };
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

test("measured crowns belong to the trees as they stand now and begin at believable heights", () => {
  assert.equal(measured.bases.length, packed.length / 5);
  // After the trees change, run scripts/scan/treeBases.py again.
  assert.deepEqual(measured.sums, names.sums);
  const known = trees.filter(({ base }) => base);
  assert(known.length > 3000, `${known.length} are measured`);
  for (const { x, z, base, height } of known) assert(base! >= 1 && base! < height, `tree at ${x}, ${z}`);
  // Street trees before Sigma Nu, with the sizes that the scan gives them.
  const row = trees.filter(({ x, z }) => x > -735 && x < -670 && z > -94 && z < -91 && x !== -692.1);
  assert.equal(row.length, 8);
  assert(row.every(({ height, base }) => base! >= 3 && base! <= 4.1 && height <= 12.5));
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
