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
import { kappaAlphaTheta } from "./kappaAlphaTheta.ts";

const close = (got: number, expected: number, tolerance = 0.05) =>
  assert(Math.abs(got - expected) < tolerance, `got ${got}, expected ${expected} within ${tolerance} m`);

test("the mapped Kappa Alpha Theta arrival leads up two steps to the stone doorway", () => {
  const stop = chapterHouses.find(house => house.name === "Kappa Alpha Theta")!;
  assert.equal(claims().get(stop.id), kappaAlphaTheta);
  const p = landingPoint(stop.x, stop.z, campusWorld), velocity = { x: 0, z: 0 };
  close(p.x, stop.x);
  close(p.z, stop.z);
  close(cameraReach(p, stop.yaw, campusWorld, 6.2), 6.2);
  const turf = turfMap(), sole = kappaAlphaTheta.treads!(testGround), levels = new Set<number>();
  let last = testGround(p.x, p.z);
  for (let i = 0; i < 230; i++) {
    advance(p, velocity, { x: -Math.sin(stop.yaw) * WALK, z: -Math.cos(stop.yaw) * WALK }, 1 / 30, campusWorld);
    const y = testGround(p.x, p.z), tread = sole(p.x, p.z);
    assert.equal(turf(p.x, p.z), 0, `grass on the walk at ${p.z}`);
    assert(Math.abs(y - last) < 0.19, `disconnected walk at ${p.z}`);
    if (tread !== null && p.z < -227.6) levels.add(Math.round(tread * 100));
    last = y;
  }
  assert(levels.size >= 2, `treads ${[...levels]}`);
  close(last, -0.17);
  close(p.z, -232.58 + BODY_RADIUS);
});

test("the left terrace and the front gable stop the player beside the entry", () => {
  for (const [side, x, z] of [[-1, -357.9 + BODY_RADIUS, -230.4], [1, -354.65 - BODY_RADIUS, -231.9]]) {
    const p = { x: -356.3, z }, velocity = { x: 0, z: 0 };
    assert.deepEqual(landingPoint(p.x, p.z, campusWorld), p);
    for (let i = 0; i < 40; i++) advance(p, velocity, { x: side * WALK, z: 0 }, 1 / 30, campusWorld);
    close(p.x, x);
  }
  for (const [x, z] of [[-347.5, -228], [-361.5, -230], [-347.5, -240], [-376.7, -242]]) {
    const out = landingPoint(x, z, campusWorld);
    assert(Math.hypot(out.x - x, out.z - z) > 0.3, `inside the house at ${x}, ${z}`);
  }
});

// Compare the tops actually drawn inside the survey boxes in both versions of the hall.
for (const far of [false, true]) test(`Kappa Alpha Theta keeps its four ridges, both chimneys and the terrace piers ${far ? "far" : "near"}`, () => {
  const { list, length } = drawHall(kappaAlphaTheta.plan, new Sink(far), testGround).sink.position;
  const top = (x: number, z: number, dx: number, dz: number) => {
    let high = -Infinity;
    for (let i = 0; i < length; i += 3)
      if (Math.abs(list[i] - x) <= dx && Math.abs(list[i + 2] - z) <= dz) high = Math.max(high, list[i + 1]);
    return high;
  };
  close(top(-366, -237.8, 0.6, 0.4), 11.95, 0.12);
  close(top(-347.47, -230.7, 0.4, 0.5), 11.45, 0.12);
  close(top(-352.5, -231.2, 0.4, 0.5), 9.57, 0.12);
  close(top(-362.5, -246.6, 0.4, 0.4), 10.95, 0.12);
  close(top(-344.1, -237.18, 0.7, 1.2), 13.2, 0.08);
  close(top(-362.05, -242.7, 1.2, 0.7), 12.95, 0.08);
  close(top(-344.55, -227.25, 0.3, 0.3), 4.22);
});
