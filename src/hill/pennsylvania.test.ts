import assert from "node:assert/strict";
import test from "node:test";
import { Mesh } from "three";
import { onForecourt } from "./forecourts.ts";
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
  clearOfRoads(points);
});

test("the shop paving follows the grade and stays clear of traffic", () => {
  const { group } = streetFurniture.props!(testGround);
  const paving = group.getObjectByName("hill-forecourts");
  assert(paving instanceof Mesh);
  const positions = paving.geometry.getAttribute("position");
  const points = Array.from({ length: positions.count }, (_, i) => {
    const x = positions.getX(i), z = positions.getZ(i);
    assert(Math.abs(positions.getY(i) - testGround(x, z) - 0.018) < 0.001);
    return { x, z };
  });
  assert(onForecourt(-467, -34.5) && onForecourt(-469, 10.4) && !onForecourt(-457, 72));
  clearOfRoads(points, 3); // Public walks meet the front of each shop.
});

function clearOfRoads(points: { x: number; z: number }[], minimumWidth = 0) {
  const xs = points.map(p => p.x), zs = points.map(p => p.z);
  const west = Math.min(...xs), east = Math.max(...xs), north = Math.min(...zs), south = Math.max(...zs);
  for (const [id, { line, width }] of testRoads) {
    if (width < minimumWidth) continue;
    const r = width / 2;
    for (let i = 1; i < line.length; i++) {
      const [a, b] = line[i - 1], [c, d] = line[i], dx = c - a, dz = d - b;
      if (Math.max(a, c) + r < west || Math.min(a, c) - r > east || Math.max(b, d) + r < north || Math.min(b, d) - r > south) continue;
      for (const { x, z } of points) {
        const t = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)));
        assert(Math.hypot(x - a - t * dx, z - b - t * dz) > r, `${x}, ${z} on road ${id}`);
      }
    }
  }
}
