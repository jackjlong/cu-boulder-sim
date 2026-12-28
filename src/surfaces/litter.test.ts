import { test } from "node:test";
import assert from "node:assert/strict";
import { fallen } from "./litter.ts";
import type { Planting } from "./trees/forest.ts";

const tree = (species: string, turned: number) => ({ x: 40, z: -12, y: 0, height: 14, radius: 5, species, turned }) as unknown as Planting;
const lawn = { height: () => 2, cover: (x: number) => (x > 40 ? 1 : 0) };

test("leaves lie under broadleaf trees, more of them under a turning crown, and never under a roof", () => {
  const green = fallen(tree("ash", 0), lawn), gold = fallen(tree("ash", 1), lawn);
  assert(green.length > 0 && gold.length > green.length * 3);
  assert.equal(fallen(tree("pine", 1), lawn).length, 0);
  assert.equal(fallen(tree("maple", 1), { ...lawn, roofed: () => true }).length, 0);
  // The same tree drops the same leaves each time the player comes back.
  assert.deepEqual(fallen(tree("ash", 1), lawn), gold);
  for (let i = 0; i < gold.length; i += 8) {
    assert(Math.hypot(gold[i] - 40, gold[i + 2] + 12) < 5 * 1.67 + 1.3, "a leaf far from its tree");
    // On top of the blades, or flat on the paving.
    assert(Math.abs(gold[i + 1] - (gold[i] > 40 ? 2.03 : 2.003)) < 1e-4);
    assert(gold[i + 7] > 0.03 && gold[i + 7] < 0.12, "a leaf of the wrong size");
  }
});
