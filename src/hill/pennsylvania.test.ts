import assert from "node:assert/strict";
import test from "node:test";
import { drawHall } from "../kit/hall.ts";
import { Sink, type HallSite } from "../kit/index.ts";
import { stops } from "../map.ts";
import { advance, BODY_RADIUS, landingPoint, WALK } from "../motion.ts";
import { testGround, testRoads } from "../rides/testRoads.ts";
import { ringSet } from "../rings.ts";
import { claims } from "../sites.ts";
import { campusWorld } from "../testWorld.ts";
import { pennsylvania } from "./pennsylvania.ts";
import { streetFurniture } from "./furniture.ts";

test("the north corners replace their district shells in both levels of detail", () => {
  for (const [i, id] of [167319533, 167319539].entries()) {
    const site = pennsylvania[i] as HallSite;
    assert.equal(claims().get(id), site);
    for (const far of [true, false]) {
      const { problems, sink } = drawHall(site.plan, new Sink(far), testGround);
      assert.deepEqual(problems, []);
      const positions = sink.position.list.subarray(0, sink.position.length);
      assert(positions.length > 0 && positions.every(Number.isFinite));
    }
  }
});

test("the arcade stairs reach the landing and the terrace rails stop the walker", () => {
  const p = landingPoint(-465.5, -33.65, campusWorld), speed = { x: 0, z: 0 };
  let last = testGround(p.x, p.z);
  for (let i = 0; i < 155; i++) {
    advance(p, speed, { x: -WALK, z: 0 }, 1 / 30, campusWorld);
    const y = testGround(p.x, p.z);
    assert(Math.abs(y - last) < 0.2, `step at ${p.x} from ${last} to ${y}`);
    last = y;
  }
  assert(Math.abs(last - 9.04) < 0.02);
  assert(Math.abs(p.x - (-476.85 + BODY_RADIUS)) < 0.08);
  const blocked = ringSet(campusWorld.rings);
  assert(blocked(-468.47, -39.5) && blocked(-468.47, -29.4));
  assert(blocked(-440, -9.2) && !blocked(-444.2, -9.2, BODY_RADIUS));
});

test("The Sink arrival has room to stand and faces west across 13th", () => {
  const { x, z, yaw } = stops.find(stop => stop.id === "sink")!;
  assert.deepEqual(landingPoint(x, z, campusWorld), { x, z });
  assert.equal(yaw, Math.PI / 2);
});

test("the stop, street furniture and tree trunks clear the streets and parking aisles", () => {
  const { low } = streetFurniture.props!(testGround);
  const at = stops.find(stop => stop.id === "sink")!;
  const points = [at, ...streetFurniture.trees!, ...low!.flat()];
  for (const { x, z } of points) {
    for (const [id, { line, width }] of testRoads) {
      for (let i = 1; i < line.length; i++) {
        const [a, b] = line[i - 1], dx = line[i][0] - a, dz = line[i][1] - b;
        const t = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)));
        assert(Math.hypot(x - a - t * dx, z - b - t * dz) > width / 2, `${x}, ${z} on road ${id}`);
      }
    }
  }
});
