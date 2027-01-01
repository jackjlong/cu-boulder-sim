import assert from "node:assert/strict";
import { test } from "node:test";
import { createHoverboard, type RideWorld } from "./hoverboard.ts";
import type { Crown } from "./ground.ts";

/** Roofs 3 m high all round the rider, with open ground only east of `open`. */
function stands(open: number, tower = false): RideWorld {
  const topAt = (x: number) => (x > open ? -Infinity : tower && x > open - 10 ? 50 : 3);
  return { rings: [], nearTrunks: [], elevationAt: () => 0, roofs: { topAt } };
}
function comeDown(ride: ReturnType<typeof createHoverboard>) {
  Object.assign(ride.state, { x: 0, z: 0, y: 20, flying: true });
  ride.land();
  for (let t = 0; t < 30 && ride.state.landing; t += 1 / 60) ride.update(1 / 60, { go: 0, steer: 0, fast: false, lift: 0 });
  return ride.state;
}

test("the hoverboard brings its rider down far away, over a wall higher than it can fly", () => {
  const { landing, flying, x } = comeDown(createHoverboard(stands(120, true)));
  assert(!landing && !flying && x > 120, `hangs at ${x.toFixed(1)}`);
});

test("the hoverboard finds open ground beside a tree that it did not know from afar", () => {
  const tree: Crown = { x: 63, y: 5, z: 0, wide: 4, tall: 4 };
  let rider = { x: 0, z: 0 };
  const world = stands(60);
  Object.defineProperty(world, "crowns", { get: () => (Math.abs(tree.x - rider.x) < 42 ? [tree] : []) });
  const ride = createHoverboard(world);
  rider = ride.state;
  const { x, z, landing } = comeDown(ride);
  assert(!landing && Math.hypot(x - tree.x, z - tree.z) > tree.wide, `hangs at ${x.toFixed(1)}, ${z.toFixed(1)}`);
});
