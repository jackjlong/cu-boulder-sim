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

function walkFrom(x: number, z: number, dx: number, dz: number, distance: number) {
  const p = landingPoint(x, z, campusWorld), velocity = { x: 0, z: 0 };
  let y = testGround(p.x, p.z);
  for (let i = 0; i < Math.ceil(30 * distance / WALK) + 2; i++) {
    advance(p, velocity, { x: dx * WALK, z: dz * WALK }, 1 / 30, campusWorld);
    const next = testGround(p.x, p.z);
    assert(Math.abs(next - y) < 0.2, `at ${p.x}, ${p.z} from ${y} to ${next}`);
    y = next;
  }
  return { ...p, y };
}

test("both lanes of the Ellwood stairs clear the rails, and the middle stops a walker", () => {
  const middle = walkFrom(-465.5, -34.45, -1, 0, 8);
  assert(Math.abs(middle.x - (-474.8 + 6.33 + BODY_RADIUS)) < 0.05);
  for (const z of [-35.35, -33.55]) {
    const top = walkFrom(-465.5, z, -1, 0, 12);
    assert(Math.abs(top.x - (-476.85 + BODY_RADIUS)) < 0.08);
    assert.equal(top.y, 9.04);
    const bottom = walkFrom(top.x, top.z, 1, 0, 10);
    assert(bottom.x > -467 && bottom.y < 8.3);
  }
});

test("a walker can turn off the landing, pass the chairs and reach Half Fast", () => {
  const landing = walkFrom(-465.5, -35.35, -1, 0, 8.5);
  const door = walkFrom(landing.x, landing.z, 0, -1, 4.55);
  assert(Math.abs(door.z + 39.94) < 0.15);
  const threshold = walkFrom(door.x, door.z, -1, 0, 1);
  assert(Math.abs(threshold.x - (-474.82 + BODY_RADIUS)) < 0.06);
  assert.equal(threshold.y, 9.04);
  const aisle = walkFrom(-471.65, -35.35, 0, -1, 6.2);
  assert(aisle.z < -41.4);
});

test("the rear Ellwood stair follows the wall to the upper door beside the stack", () => {
  const landing = walkFrom(-501, -44, 0, 1, 9);
  assert(Math.abs(landing.z + 35.61) < 0.05);
  assert.equal(landing.y, 13.16);
});

test("the two Pennsylvania patios leave a route to each street door", () => {
  const south = walkFrom(-444.2, -6.6, 0, -1, 6);
  assert(Math.abs(south.z + 10.95) < 0.07);
  assert.equal(south.y, 9.15);
  const cafe = walkFrom(-478.58, -7, 0, -1, 6);
  assert(Math.abs(cafe.z - (-11.13 + BODY_RADIUS)) < 0.08);
  const blocked = ringSet(campusWorld.rings);
  for (const [x, z] of [[-449.02, -10.28], [-439.38, -10.28], [-485.88, -9.39]])
    assert(blocked(x, z));
});

test("the west ramp at 1301 joins the side entrance to the upper stair", () => {
  const top = walkFrom(-451.76, -11.75, 0, -1, 13);
  assert(Math.abs(top.z + 24.22) < 0.05);
  assert.equal(top.y, 11.82);
  const bottom = walkFrom(top.x, top.z, 0, 1, 13);
  assert(bottom.z > -12 && bottom.y < 9.1);
});

test("both pairs of glass doors are reachable behind the three projecting piers", () => {
  for (const z of [-22.5, -21.5, -15.78, -14.78]) {
    const door = walkFrom(-466.4, z, -1, 0, 3);
    assert(Math.abs(door.x - (-468.82 + BODY_RADIUS)) < 0.05, `door at ${z} stopped at ${door.x}`);
    const out = walkFrom(door.x, door.z, 1, 0, 2);
    assert(out.x > -466.7);
  }
  const pier = walkFrom(-466.4, -18.64, -1, 0, 3);
  const stools = walkFrom(-466.4, -24.1, -1, 0, 3);
  assert(Math.abs(pier.x - (-468.33 + BODY_RADIUS)) < 0.06);
  assert(Math.abs(stools.x - (-468.01 + BODY_RADIUS)) < 0.06);
  const walk = walkFrom(-467.2, -25.8, 0, 1, 14.5);
  assert(walk.z > -11.6);
});
