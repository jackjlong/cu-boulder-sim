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
import { alphaChiOmega } from "./alphaChiOmega.ts";

const close = (got: number, expected: number, tolerance = 0.05) =>
  assert(Math.abs(got - expected) < tolerance, `got ${got}, expected ${expected} within ${tolerance} m`);

test("the mapped Alpha Chi Omega arrival leads up three steps and under the balcony to the door", () => {
  const stop = chapterHouses.find(house => house.name === "Alpha Chi Omega")!;
  assert.equal(claims().get(stop.id), alphaChiOmega);
  const p = landingPoint(stop.x, stop.z, campusWorld), velocity = { x: 0, z: 0 };
  const target = { x: -Math.sin(stop.yaw) * WALK, z: -Math.cos(stop.yaw) * WALK };
  const turf = turfMap(), sole = alphaChiOmega.treads!(testGround), levels = new Set<number>();
  let last = testGround(p.x, p.z);
  for (let i = 0; i < 180; i++) {
    advance(p, velocity, target, 1 / 30, campusWorld);
    const y = testGround(p.x, p.z), tread = sole(p.x, p.z);
    assert.equal(turf(p.x, p.z), 0, `grass on the walk at ${p.x}`);
    assert(Math.abs(y - last) < 0.19, `disconnected walk at ${p.x}`);
    if (tread !== null && tread > 12.5) levels.add(tread);
    last = y;
  }
  assert.equal(levels.size, 3);
  close(last, 12.94);
  close(p.x, -543.46 - BODY_RADIUS);
  close(p.z, 23.08, 0.1);
});

test("the portico is open but its columns and the brick stop the player and camera", () => {
  const p = { x: -544.84, z: 23.08 }, velocity = { x: 0, z: 0 };
  assert.deepEqual(landingPoint(p.x, p.z, campusWorld), p);
  assert(cameraReach(p, 0, campusWorld) < 1.6);
  for (let i = 0; i < 40; i++) advance(p, velocity, { x: 0, z: WALK }, 1 / 30, campusWorld);
  close(p.z, 23.08 + 1.79 - 0.25 - BODY_RADIUS);
  for (const [x, z] of [[-540, 10.2], [-540, 36], [-520.3, 30], [-518.2, 16.5]]) assert.notDeepEqual(landingPoint(x, z, campusWorld), { x, z });
});

// Compare the tops actually drawn inside the survey boxes in both versions of the hall.
for (const far of [false, true]) test(`Alpha Chi Omega keeps its measured roof heights ${far ? "far" : "near"}`, () => {
  const { sink } = drawHall(alphaChiOmega.plan, new Sink(far), testGround);
  const { list, length } = sink.position;
  const top = (x: number, z: number, dx: number, dz: number) => {
    let high = -Infinity;
    for (let i = 0; i < length; i += 3)
      if (Math.abs(list[i] - x) <= dx && Math.abs(list[i + 2] - z) <= dz) high = Math.max(high, list[i + 1]);
    return high;
  };
  close(top(-544.6, 23.08, 0.9, 4.7), 20.63); // portico ridge
  close(top(-532, 36.2, 12, 0.1), 20.97); // parapet
  close(top(-522.65, 16.7, 2.7, 1.6), 22.74); // roof stair
  close(top(-518.5, 16.5, 0.9, 2.4), 14.87); // back porch
  assert(sink.triangles < (far ? 3500 : 45000));
});
