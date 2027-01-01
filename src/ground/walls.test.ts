import assert from "node:assert/strict";
import test from "node:test";
import { inside } from "../kit/plan.ts";
import { gradedGround } from "../sites.ts";
import { layLand, measured } from "./land.ts";
import { wallSite } from "./walls.ts";

const land = layLand(gradedGround(measured));

test("between Regent Drive and the service road at Fiske a wall covers the step in the ground", () => {
  // Places on the edge of the street, and the direction down to the service road.
  for (const [x, z, dx, dz] of [[605, 530.8, 0.35, 0.94], [615.5, 526.6, 0.41, 0.91], [625.4, 521.4, 0.5, 0.87], [635.5, 514.7, 0.6, 0.8], [647, 505.6, 0.64, 0.77]]) {
    const wall = wallSite.low!.find((ring) => inside(ring.map((p) => [p.x, p.z]), x, z));
    assert(wall, `no wall at ${x}, ${z}`);
    const [street, road] = [land.elevationAt(x - dx * 3, z - dz * 3), land.elevationAt(x + dx * 3, z + dz * 3)];
    assert(street - road > 0.8, `no step at ${x}, ${z}`);
    for (const [by, level] of [[-1.3, street], [1.3, road]] as const) {
      const off = land.elevationAt(x + dx * by, z + dz * by) - level;
      assert(Math.abs(off) < 0.45, `${off.toFixed(2)} m beside the wall at ${x}, ${z}`);
    }
  }
});
