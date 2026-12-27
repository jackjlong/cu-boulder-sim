import test from "node:test";
import assert from "node:assert/strict";
import { advance, WALK } from "./motion.ts";
import { lodgeLocation, lodgeView } from "./lodge.ts";
import { campusWorld } from "./testWorld.ts";
import { destination } from "./wayfinding/destination.ts";
import { walkingGrid } from "./wayfinding/routes.ts";

test("the Lodge courtyard is reachable from campus and the pool edge stops walking", () => {
  const start = { x: 632, z: 408 };
  const goal = destination(lodgeLocation, start)!;
  assert.equal(goal.x, lodgeView.x);
  assert.equal(goal.z, lodgeView.z);
  const grid = walkingGrid(campusWorld);
  assert.ok(grid.route(start, goal));
  assert.ok(grid.clear({ x: 1408.4, z: 561 }, goal));
  const p = { x: goal.x, z: goal.z },
    v = { x: 0, z: 0 };
  for (let i = 0; i < 180; i++) advance(p, v, { x: 0, z: WALK }, 1 / 30, campusWorld);
  assert.ok(p.z > 605 && p.z < 608, JSON.stringify(p));
});
