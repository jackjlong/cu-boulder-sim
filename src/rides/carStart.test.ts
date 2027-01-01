import assert from "node:assert/strict";
import test from "node:test";
import { coloradoAvenue, nearestCarStart } from "./carStart.ts";
import { pavedDepth } from "./ground.ts";
import type { RoadLine } from "./roads.ts";
import { testGround, testRoads } from "./testRoads.ts";

const world = { rings: [], trunks: [], streetAt: () => 4, elevationAt: () => 0 };
const east = { x: 8, z: 0, yaw: -Math.PI / 2 };
const road: RoadLine = { width: 7, line: [[-50, 10], [50, 10]], traffic: "both" };

test("project onto the closest road segment, ignoring walks and parking aisles", () => {
  const walk = { width: 4, line: [[7, 0], [9, 0]] };
  const other = { ...road, line: [[8, 15], [18, 15]] };
  const start = nearestCarStart(east, [walk, other, road], world);
  assert.deepEqual(start, { x: 8, z: 11.75, yaw: -Math.PI / 2 });
  const west = nearestCarStart({ ...east, yaw: Math.PI / 2 }, [road], world);
  assert.deepEqual(west, { x: 8, z: 8.25, yaw: Math.PI / 2 });
});

test("one-way travel overrides the viewing direction and avoids occupied or unpaved spots", () => {
  const line: RoadLine = { ...road, traffic: "reverse" };
  const start = nearestCarStart(east, [line], {
    ...world, trunks: [{ x: 8, z: 10, r: 1.3 }], streetAt: (x) => x > 10 ? -1 : 4,
  });
  assert(start && start.x < 5 && start.z === 10 && start.yaw === Math.PI / 2);
  assert.equal(nearestCarStart(east, [line], { ...world, streetAt: () => -1 }), undefined);
});

test("an obstruction at a bumper can make the next road closer than moving down the first", () => {
  const next = { ...road, line: [[-40, -11], [40, -11]] };
  const start = nearestCarStart(east, [{ ...road, traffic: "forward" }, next], {
    ...world, trunks: [{ x: 9.6, z: 10, r: 1.4 }, { x: 6.4, z: 10, r: 1.4 }],
  });
  assert(start && start.x === 8 && start.z < 0);
});

test("Norlin starts west on Pleasant Street and other districts use their own streets", () => {
  const ground = { ...world, streetAt: pavedDepth(testRoads.values()), elevationAt: testGround };
  const drive = (x: number, z: number) => {
    const spot = nearestCarStart({ x, z, yaw: east.yaw }, testRoads.values(), ground);
    assert(spot && ground.streetAt(spot.x, spot.z) > 1);
    return spot;
  };
  const norlin = drive(-100.75, -1.12);
  assert(Math.hypot(norlin.x + 101.7, norlin.z + 83.7) < 1 && Math.sin(norlin.yaw) > 0.99);
  const hill = drive(-646, -233);
  assert(Math.abs(hill.x + 666) < 3 && Math.abs(hill.z + 233) < 1);
  const basemar = drive(802, 1036);
  assert(basemar.z < 955 && basemar.z > 920, "Baseline Road, outside the practice lot");
});

test("from the library side of the Quad the car looks along a street, not across one at a hall", () => {
  const ground = { ...world, streetAt: pavedDepth(testRoads.values()), elevationAt: testGround };
  for (const [x, z] of [[-30.4, 0.6], [-52, 0], [-80, -1.2], [-90, -20]]) {
    const start = nearestCarStart({ x: x!, z: z!, yaw: east.yaw }, testRoads.values(), ground);
    assert(start && Math.hypot(start.x - x!, start.z - z!) < 110);
    for (let d = 0; d <= 20; d++) {
      assert(ground.streetAt(start.x - Math.sin(start.yaw) * d, start.z - Math.cos(start.yaw) * d) > 0, `${d} m ahead of ${x}, ${z}`);
    }
  }
});

test("a car that can only stand at a dead end still comes", () => {
  const start = nearestCarStart(east, [{ ...road, traffic: "forward" }], { ...world, streetAt: (x) => x > 14 ? -1 : 4 });
  assert(start && start.z === 10);
});

test("the Colorado Avenue shortcut keeps the whole car clear of a passing bus", () => {
  const ground = { ...world, streetAt: pavedDepth(testRoads.values()), elevationAt: testGround };
  const start = nearestCarStart(coloradoAvenue, testRoads.values(), ground);
  assert(start && Math.sin(start.yaw) < -0.99);
  const bus = Array.from({ length: 7 }, (_, i) => ({ x: start.x - 6 + 2 * i, z: start.z, r: 1.29 }));
  const clear = nearestCarStart(coloradoAvenue, testRoads.values(), { ...ground, trunks: bus });
  assert(clear && Math.hypot(clear.x - start.x, clear.z - start.z) < 18);
  for (const p of bus) assert(Math.hypot(clear.x - p.x, clear.z - p.z) > p.r + 1);
});
