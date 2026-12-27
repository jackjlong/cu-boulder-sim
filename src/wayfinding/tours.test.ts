import assert from "node:assert/strict";
import test from "node:test";
import { advance, RUN } from "../motion.ts";
import { campusWorld } from "../testWorld.ts";
import { bearing } from "./destination.ts";
import { followRoute, walkingGrid } from "./routes.ts";
import { tours } from "./tours.ts";

for (const [name, stops] of Object.entries(tours))
  test(name + " walk reaches every stop from the quad", () => {
    const grid = walkingGrid(campusWorld);
    const p = { x: -100.75, z: -1.12 },
      v = { x: 0, z: 0 };
    for (const stop of stops) {
      const route = followRoute(grid, stop);
      for (let frame = 0; !bearing(p, stop, 0).arrived; frame++) {
        assert.ok(frame < 8000, stop.name + " stalled at " + JSON.stringify(p));
        const { next, direct } = route.update(p);
        assert.ok(!direct, "no route to " + stop.name + " from " + JSON.stringify(p));
        const dx = next.x - p.x,
          dz = next.z - p.z;
        const speed = RUN / Math.hypot(dx, dz);
        advance(p, v, { x: dx * speed, z: dz * speed }, 1 / 30, campusWorld);
      }
    }
  });
