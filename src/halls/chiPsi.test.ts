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
import { chiPsi } from "./chiPsi.ts";

const close = (got: number, expected: number, tolerance = 0.05) =>
  assert(Math.abs(got - expected) < tolerance, `got ${got}, expected ${expected} within ${tolerance} m`);

test("the mapped Chi Psi arrival leads up seven steps between the columns to the door", () => {
  const stop = chapterHouses.find(house => house.name === "Chi Psi")!;
  assert.equal(claims().get(stop.id), chiPsi);
  const p = landingPoint(stop.x, stop.z, campusWorld), velocity = { x: 0, z: 0 };
  const target = { x: -Math.sin(stop.yaw) * WALK, z: -Math.cos(stop.yaw) * WALK };
  const turf = turfMap(), sole = chiPsi.treads!(testGround);
  const levels = new Set<number>();
  let last = testGround(p.x, p.z);
  for (let i = 0; i < 210; i++) {
    advance(p, velocity, target, 1 / 30, campusWorld);
    const y = testGround(p.x, p.z), tread = sole(p.x, p.z);
    assert.equal(turf(p.x, p.z), 0, `grass on the walk at ${p.x}`);
    assert(Math.abs(y - last) < 0.19, `disconnected walk at ${p.x}`);
    if (tread !== null && tread > 14.17) levels.add(tread);
    last = y;
  }
  assert.equal(levels.size, 7);
  close(last, 15.23);
  close(p.x, -326.2 - BODY_RADIUS);
  close(p.z, 202.35, 0.16);
  close(cameraReach(p, stop.yaw, campusWorld, 6.2), 6.2);
});

test("the porch is open but its columns and the side bays stop the player and camera", () => {
  const p = { x: -329.05, z: 202.35 }, velocity = { x: 0, z: 0 };
  assert.deepEqual(landingPoint(p.x, p.z, campusWorld), p);
  close(cameraReach(p, 0, campusWorld), 0.88);
  for (let i = 0; i < 30; i++) advance(p, velocity, { x: 0, z: WALK }, 1 / 30, campusWorld);
  close(p.z, 203.83 - 0.34 - BODY_RADIUS);
  for (const z of [185.7, 218.6]) assert.notEqual(landingPoint(-320, z, campusWorld).z, z);
});

test("the door porch stands on columns that stop the player and leave the door open", () => {
  // Beside the front pair, 1.34 m out from the brick, and through the middle to the door.
  const aside = { x: -327.54, z: 202.35 }, velocity = { x: 0, z: 0 };
  for (let i = 0; i < 30; i++) advance(aside, velocity, { x: 0, z: WALK }, 1 / 30, campusWorld);
  close(aside.z, 202.35 + 1.24 - 0.18 - BODY_RADIUS);
  const door = { x: -329.05, z: 202.35 }, still = { x: 0, z: 0 };
  for (let i = 0; i < 60; i++) advance(door, still, { x: WALK, z: 0 }, 1 / 30, campusWorld);
  close(door.x, -326.2 - BODY_RADIUS);
});

test("the bed runs from both bays to the steps without grass and leaves the lawn alone", () => {
  const turf = turfMap();
  for (const z of [187.5, 193, 199, 205.7, 211.7, 217.2]) assert.equal(turf(-329.6, z), 0, `grass in the bed at ${z}`);
  for (const z of [187.5, 193, 211.7, 217.2]) assert.notEqual(turf(-333.5, z), 0, `no lawn at ${z}`);
});

// Compare the tops actually drawn inside the survey boxes in both versions of the hall.
for (const far of [false, true]) test(`Chi Psi keeps both ridges, the portico rail and five chimney heights ${far ? "far" : "near"}`, () => {
  const { sink } = drawHall(chiPsi.plan, new Sink(far), () => 14);
  const { list, length } = sink.position;
  const top = (x: number, z: number, dx: number, dz: number) => {
    let high = -Infinity;
    for (let i = 0; i < length; i += 3)
      if (Math.abs(list[i] - x) <= dx && Math.abs(list[i + 2] - z) <= dz) high = Math.max(high, list[i + 1]);
    return high;
  };
  close(top(-320.15, 202, 0.2, 7), 28.3);
  close(top(-314.1, 207.6, 4.4, 0.35), 27.1);
  close(top(-329.05, 202.35, 1, 6.6), 23.65);
  for (const [x, z, high] of [
    [-322.5, 190.22, 28.65], [-317.95, 190.25, 28.75], [-322.35, 214.37, 28.8],
    [-317.82, 214.3, 28.85], [-313.7, 203.58, 28.75],
  ]) close(top(x, z, 1.4, 1), high);
});
