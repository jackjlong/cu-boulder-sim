import assert from "node:assert/strict";
import test from "node:test";
import { drawHall } from "../kit/hall.ts";
import { Sink, type HallSite } from "../kit/index.ts";
import { advance, BODY_RADIUS, landingPoint, WALK } from "../motion.ts";
import { ringSet } from "../rings.ts";
import { testGround } from "../rides/testRoads.ts";
import { campusWorld } from "../testWorld.ts";
import { sites } from "./east.ts";

test("east 13th draws all four groups of shops near and far", () => {
  const halls = sites.filter((site): site is HallSite => "plan" in site);
  assert.equal(halls.length, 4);
  for (const site of halls) {
    for (const far of [true, false]) {
      const { sink, problems } = drawHall(site.plan, new Sink(far), testGround);
      assert.deepEqual(problems, []);
      assert(sink.triangles > 0 && sink.position.done().every(Number.isFinite));
    }
  }
});

test("walk through each recessed display to its door and back to 13th", () => {
  // These are the door planes at the backs of the recesses.
  for (const [z, x] of [[49.02, -444.27], [54.73, -443.94], [60.5, -444.53], [76.96, -445.36], [89.03, -445.51],
    [97.27, -445.09], [114.66, -445.59], [119.91, -445.29]]) {
    const p = landingPoint(-449.6, z, campusWorld), speed = { x: 0, z: 0 };
    for (const direction of [1, -1]) {
      for (let i = 0; i < 84; i++) {
        const last = testGround(p.x, p.z);
        advance(p, speed, { x: direction * WALK, z: 0 }, 1 / 30, campusWorld);
        assert(Math.abs(testGround(p.x, p.z) - last) < 0.19, `step at ${p.x}, ${z}`);
      }
      if (direction > 0) assert(Math.abs(p.x + BODY_RADIUS - x) < 0.06, `missed door at ${z}, stopped at ${p.x}`);
      else assert(p.x < -449, `stuck leaving ${z}`);
    }
  }
});

test("the corner patio stops a walker at its counters and leaves room at both gates", () => {
  const stop = ringSet(campusWorld.rings);
  for (const [x, z] of [[-448.45, 134], [-439.13, 141], [-447.42, 129.41], [-440.09, 141.01]]) assert(stop(x, z));
  for (const [x, z] of [[-448.45, 131], [-441.71, 142.03], [-445.72, 139.71]]) assert(!stop(x, z, BODY_RADIUS));
});
