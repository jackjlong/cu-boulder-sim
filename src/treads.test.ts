import { test } from "node:test";
import assert from "node:assert/strict";
import { steps as leedsSteps } from "./leeds/koelbel.ts";
import { buildProps, drawnTreads, walkingSurface } from "./sites.ts";
import { withBlankCanvas } from "./testWorld.ts";

// The student's soles rest on the drawn steps, while the walker may follow a slope over them.

const ground = () => 0;
const built = withBlankCanvas(() => buildProps(ground));
const surface = walkingSurface(ground, built);
const treads = drawnTreads(ground, built);

test("every outdoor stair with known steps gives them, close to the walking surface", () => {
  // The middle of each stair, from its foot upward.
  const stairs: Record<string, [from: [number, number], to: [number, number], steps: number]> = {
    Norlin: [[-34.6, 0], [-31, 0], 6],
    // The wing door. Macky's front doors open on level ground.
    Macky: [[-121.4, -121.5], [-126.2, -121.5], 15],
    Leeds: [[631.77, 384.5], [631.77, 377.5], leedsSteps.count],
  };
  for (const [name, [from, to, steps]] of Object.entries(stairs)) {
    const levels = new Set<string>();
    for (let i = 0; i <= 400; i++) {
      const x = from[0] + ((to[0] - from[0]) * i) / 400;
      const z = from[1] + ((to[1] - from[1]) * i) / 400;
      const y = treads(x, z);
      if (y === null) continue;
      levels.add(y.toFixed(2));
      assert(Math.abs(y - surface(x, z)) < 0.2, `${name}: the step at ${x.toFixed(2)}, ${z.toFixed(2)} is ${(y - surface(x, z)).toFixed(2)} off`);
    }
    assert(levels.size >= steps, `${name} has ${levels.size} steps`);
  }
});

test("open ground has no steps", () => {
  for (const [x, z] of [[0, 0], [-100, 60], [560, 400], [300, 200]]) assert.equal(treads(x, z), null, `${x}, ${z}`);
});
