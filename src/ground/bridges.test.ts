import assert from "node:assert/strict";
import { test } from "node:test";
import { gradedGround } from "../sites.ts";
import { bridgeDecks } from "./bridges.ts";
import { layLand, measured } from "./land.ts";

test("no grass comes up through the decks of the creek footbridges, and the ground meets them at both ends", () => {
  const { elevationAt } = layLand(gradedGround(measured)), deck = bridgeDecks(() => -1000);
  const ends = [[451.5, -232.4], [362.2, -313.7], [144.7, -252.5], [76.3, -347.1]];
  let n = 0;
  for (let x = 74; x < 455; x += 0.5)
    for (let z = -350; z < -229; z += 0.5) {
      const y = deck(x, z);
      if (y === -1000 || ends.some(([u, w]) => Math.hypot(x - u, z - w) < 2)) continue;
      n++;
      assert(elevationAt(x, z) < y, `${(elevationAt(x, z) - y).toFixed(2)} m above the deck at ${x}, ${z}`);
    }
  assert(n > 3900);
  for (const [x, z] of ends) assert(Math.abs(elevationAt(x, z) - deck(x, z)) < 0.12, `a step of ${(elevationAt(x, z) - deck(x, z)).toFixed(2)} m at ${x}, ${z}`);
});
