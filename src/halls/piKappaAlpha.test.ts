import assert from "node:assert/strict";
import test from "node:test";
import { chapterHouses } from "../chapterHouses.ts";
import { turfMap } from "../ground/paint.ts";
import { drawHall } from "../kit/hall.ts";
import { Sink } from "../kit/index.ts";
import { advance, BODY_RADIUS, cameraReach, landingPoint, WALK } from "../motion.ts";
import { testGround } from "../rides/testRoads.ts";
import { claims } from "../sites.ts";
import { campusWorld } from "../testWorld.ts";
import { piKappaAlpha } from "./piKappaAlpha.ts";

const close = (got: number, expected: number, tolerance = 0.05) =>
  assert(Math.abs(got - expected) < tolerance, `got ${got}, expected ${expected} within ${tolerance} m`);

test("the mapped Pi Kappa Alpha arrival leads along the walk and up the landing to the middle door", () => {
  const stop = chapterHouses.find(house => house.name === "Pi Kappa Alpha")!;
  assert.equal(claims().get(stop.id), piKappaAlpha);
  const p = landingPoint(stop.x, stop.z, campusWorld), velocity = { x: 0, z: 0 };
  close(cameraReach(p, stop.yaw, campusWorld, 6.2), 6.2);
  const target = { x: -Math.sin(stop.yaw) * WALK, z: -Math.cos(stop.yaw) * WALK };
  const turf = turfMap();
  let last = testGround(p.x, p.z);
  for (let i = 0; i < 420; i++) {
    advance(p, velocity, target, 1 / 30, campusWorld);
    const y = testGround(p.x, p.z);
    // The landing covers the last stretch.
    if (p.x < -529.4) assert.equal(turf(p.x, p.z), 0, `grass on the walk at ${p.x}`);
    assert(Math.abs(y - last) < 0.19, `disconnected walk at ${p.x}`);
    last = y;
  }
  close(last, 24.96);
  close(p.x, -527.9 - BODY_RADIUS);
  // The middle of the door, on the right half of this stair.
  close(p.z, 320.155, 0.2);
});

test("the court is level with its foundation and its walls, stone and low walls stop the player", () => {
  for (const [x, z] of [[-528, 326], [-528, 316], [-540, 313]]) close(testGround(x, z), 24.8, 0.12);
  // The garage doors stand on the parking lot, a storey lower on the other side.
  for (const z of [310, 317, 323]) close(testGround(-517.6, z), 23.1, 0.12);
  for (const [x, z, dx, dz, end] of [
    [-530, 327, 1, 0, -527.4], [-540, 315, 0, -1, 312.4], [-515, 327, -1, 0, -518.35], [-529.5, 340, 0, 1, 342.15],
  ]) {
    const p = { x, z }, velocity = { x: 0, z: 0 };
    assert.deepEqual(landingPoint(x, z, campusWorld), p);
    for (let i = 0; i < 90; i++) advance(p, velocity, { x: dx * WALK, z: dz * WALK }, 1 / 30, campusWorld);
    close(dx ? p.x : p.z, end - (dx + dz) * BODY_RADIUS, 0.12);
  }
  assert.notDeepEqual(landingPoint(-543.9, 345, campusWorld), { x: -543.9, z: 345 });
});

// Compare the tops actually drawn inside the survey boxes in both versions of the hall.
for (const far of [false, true]) test(`Pi Kappa Alpha keeps its flat roof, three raised slabs and three chimneys ${far ? "far" : "near"}`, () => {
  const { sink } = drawHall(piKappaAlpha.plan, new Sink(far), () => 24);
  const { list, length } = sink.position;
  const top = (x: number, z: number, dx: number, dz: number) => {
    let high = -Infinity;
    for (let i = 0; i < length; i += 3)
      if (Math.abs(list[i] - x) <= dx && Math.abs(list[i + 2] - z) <= dz) high = Math.max(high, list[i + 1]);
    return high;
  };
  for (const [x, z] of [[-542.85, 303.55], [-518.35, 342.75], [-518.35, 307.15]]) close(top(x, z, 0.4, 0.4), 31.9);
  for (const [x, z] of [[-537.95, 312.4], [-527.3, 316.25], [-527.3, 338.35]]) close(top(x, z, 0.3, 0.3), 33.65);
  for (const [x, z, high] of [[-522.8, 319.9, 34.3], [-522.8, 334.8, 34.1], [-534.75, 307.55, 34.35]]) close(top(x, z, 0.4, 0.7), high, far ? 0.05 : z === 334.8 ? 0.6 : 0.05);
});
