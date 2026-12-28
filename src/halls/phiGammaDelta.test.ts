import assert from "node:assert/strict";
import test from "node:test";
import { chapterHouses } from "../chapterHouses.ts";
import { turfMap } from "../ground/paint.ts";
import { drawHall } from "../kit/hall.ts";
import { Sink } from "../kit/index.ts";
import { advance, BODY_RADIUS, landingPoint, WALK } from "../motion.ts";
import { testGround } from "../rides/testRoads.ts";
import { claims } from "../sites.ts";
import { campusWorld } from "../testWorld.ts";
import { phiGammaDelta } from "./phiGammaDelta.ts";

const close = (got: number, expected: number, tolerance = 0.05) =>
  assert(Math.abs(got - expected) < tolerance, `got ${got}, expected ${expected} within ${tolerance} m`);
/** Walks for so many seconds and returns the largest change of height in one frame. */
function walk(p: { x: number; z: number }, dx: number, dz: number, seconds: number) {
  const velocity = { x: 0, z: 0 };
  let last = testGround(p.x, p.z), jump = 0;
  for (let i = 0; i < seconds * 30; i++) {
    advance(p, velocity, { x: dx * WALK, z: dz * WALK }, 1 / 30, campusWorld);
    const y = testGround(p.x, p.z);
    jump = Math.max(jump, Math.abs(y - last));
    last = y;
  }
  return jump;
}

test("the mapped Phi Gamma Delta arrival leads up the front steps to the door", () => {
  const stop = chapterHouses.find((house) => house.name === "Phi Gamma Delta")!;
  assert.equal(claims().get(stop.id), phiGammaDelta);
  const p = landingPoint(stop.x, stop.z, campusWorld), turf = turfMap();
  for (let x = stop.x; x < -546; x += 0.25) assert.equal(turf(x, stop.z), 0, `grass on the walk at ${x}`);
  assert(walk(p, -Math.sin(stop.yaw), -Math.cos(stop.yaw), 7) < 0.17);
  close(testGround(p.x, p.z), 16.76);
  close(p.x, -542.42 - BODY_RADIUS);
  close(p.z, 115.42, 0.1);
});

test("the ramp leads up from the sidewalk onto the porch", () => {
  const p = { x: -551.4, z: 123.27 };
  assert(walk(p, Math.cos(0.162), -Math.sin(0.162), 5.5) < 0.07);
  close(testGround(p.x, p.z), 16.76);
  walk(p, 0, -1, 3);
  close(testGround(p.x, p.z), 16.76);
  assert(p.z < 120.5, `stopped on the landing at ${p.z}`);
});

test("columns, rails and walls stop the player", () => {
  const post = { x: -545.8, z: 117.27 };
  walk(post, 1, 0, 2);
  assert(post.x < -545.1, "through the middle column");
  const rail = { x: -544, z: 118.5 };
  walk(rail, -1, 0, 2);
  assert(rail.x > -545.1, "through the porch rail");
  for (const [x, z] of [[-536, 117], [-539.6, 121.7], [-535.4, 121.9], [-539, 112.8]]) assert.notDeepEqual(landingPoint(x, z, campusWorld), { x, z });
});

for (const far of [false, true]) test(`Phi Gamma Delta keeps its gambrel, front gable, porch roof and chimneys ${far ? "far" : "near"}`, () => {
  const { sink } = drawHall(phiGammaDelta.plan, new Sink(far), () => 16.4);
  assert(sink.triangles < (far ? 3500 : 45000), `${sink.triangles} triangles`);
  const { list, length } = sink.position;
  const top = (x: number, z: number, dx: number, dz: number) => {
    let high = -Infinity;
    for (let i = 0; i < length; i += 3)
      if (Math.abs(list[i] - x) <= dx && Math.abs(list[i + 2] - z) <= dz) high = Math.max(high, list[i + 1]);
    return high;
  };
  close(top(-536.34, 121.8, 0.2, 0.2), 26.44);
  close(top(-543.1, 117.21, 0.2, 0.2), 26.54, 0.06);
  close(top(-545.3, 117, 0.2, 5), 19.95);
  close(top(-539.6, 121.6, 0.7, 0.3), 26.54, 0.1);
  close(top(-536.7, 115.55, 0.8, 0.8), 27.5, 0.1);
});
