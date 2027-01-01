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

test("three treetops close together do not hold the hoverboard", () => {
  // As they stand on campus. Below them lies water, and the open ground is behind them.
  const water = [{ x: -6, z: -40 }, { x: 40, z: -40 }, { x: 40, z: 40 }, { x: -6, z: 40 }];
  const crowns: Crown[] = [{ x: -0.6, y: 5.5, z: -5.8, wide: 4.9, tall: 5 }, { x: 0.7, y: 8.2, z: 4.1, wide: 4.1, tall: 3.9 }, { x: -2.9, y: 4.8, z: 0.9, wide: 2.2, tall: 2.9 }];
  for (let y = 5; y < 8; y += 0.25) {
    const ride = createHoverboard({ rings: [water], nearTrunks: [], elevationAt: () => 0, crowns });
    Object.assign(ride.state, { x: 4.3, z: -1, y, flying: true });
    ride.land();
    for (let t = 0, last = { ...ride.state }; t < 20 && ride.state.landing; t += 1 / 60, last = { ...ride.state }) {
      ride.update(1 / 60, { go: 0, steer: 0, fast: false, lift: 0 });
      assert(Math.hypot(ride.state.x - last.x, ride.state.y - last.y, ride.state.z - last.z) < 0.5, "thrown out of the leaves");
    }
    assert(!ride.state.flying, `from ${y} m it hangs ${ride.state.y.toFixed(1)} m up`);
    // In the next flight the leaves hold as before.
    Object.assign(ride.state, { x: 0.7, z: 4.1, y: 14, flying: true });
    for (let t = 0; t < 3; t += 1 / 60) {
      ride.update(1 / 60, { go: 0, steer: 0, fast: false, lift: -1 });
      const { x, y: h, z } = ride.state, leaves = crowns[1];
      assert(Math.hypot((x - leaves.x) / leaves.wide, (h + 0.9 - leaves.y) / leaves.tall, (z - leaves.z) / leaves.wide) > 0.95, "in the leaves");
    }
  }
});

test("somebody who stops right below does not hold the hoverboard", () => {
  let there = false;
  const topAt = (x: number, z: number, reach = 0) => (there && Math.hypot(x, z) < reach + 0.4 ? 1.9 : -Infinity);
  const ride = createHoverboard({ rings: [], nearTrunks: [], elevationAt: () => 0, roofs: { topAt } });
  Object.assign(ride.state, { y: 12, flying: true });
  ride.land();
  there = true;
  for (let t = 0; t < 20 && ride.state.landing; t += 1 / 60) ride.update(1 / 60, { go: 0, steer: 0, fast: false, lift: 0 });
  assert(!ride.state.flying && Math.hypot(ride.state.x, ride.state.z) > 1, `hangs ${ride.state.y.toFixed(1)} m up`);
});
