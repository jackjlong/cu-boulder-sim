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
import { phiKappaPsi } from "./phiKappaPsi.ts";

const close = (got: number, expected: number, tolerance = 0.05) =>
  assert(Math.abs(got - expected) < tolerance, `got ${got}, expected ${expected} within ${tolerance} m`);
const push = (x: number, z: number, dx: number, dz: number) => {
  const p = { x, z }, velocity = { x: 0, z: 0 };
  assert.deepEqual(landingPoint(x, z, campusWorld), p);
  for (let i = 0; i < 60; i++) advance(p, velocity, { x: dx * WALK, z: dz * WALK }, 1 / 30, campusWorld);
  return p;
};

test("the mapped Phi Kappa Psi arrival leads through the yard wall and up both flights to the door", () => {
  const stop = chapterHouses.find(house => house.name === "Phi Kappa Psi")!;
  assert.equal(claims().get(stop.id), phiKappaPsi);
  const p = landingPoint(stop.x, stop.z, campusWorld), velocity = { x: 0, z: 0 };
  assert.deepEqual(p, { x: stop.x, z: stop.z });
  const turf = turfMap(), sole = phiKappaPsi.treads!(testGround), levels = new Set<number>();
  let last = testGround(p.x, p.z);
  for (let i = 0; i < 210; i++) {
    advance(p, velocity, { x: -Math.sin(stop.yaw) * WALK, z: -Math.cos(stop.yaw) * WALK }, 1 / 30, campusWorld);
    const y = testGround(p.x, p.z), tread = sole(p.x, p.z);
    // North of this line the porch floor covers the ground.
    if (p.z > -223) assert.equal(turf(p.x, p.z), 0, `grass on the walk at ${p.z}`);
    assert(Math.abs(y - last) < 0.23, `disconnected walk at ${p.z}`);
    if (tread !== null) levels.add(Math.round(tread * 1000));
    last = y;
  }
  // Four treads and the top of the lower flight, then five treads and the porch floor.
  assert.equal([...levels].filter(y => y <= 3820).length, 5);
  assert.equal([...levels].filter(y => y > 4000 && y < 4870).length, 5);
  close(last, 4.87);
  close(p.z, -224.75 + BODY_RADIUS);
  // The door leaf spans x = -607.40 to -606.51. The wider frame includes a glass side light.
  close(p.x, -606.955, 0.15);
  close(cameraReach(p, stop.yaw, campusWorld, 6.2), 6.2);
});

test("the yard wall, the porch edge, a column and the brick stop the player", () => {
  // From the sidewalk beside the steps, and off the porch on both sides of them.
  close(push(-612, -216, 0, -1).z, -217.55 + BODY_RADIUS);
  for (const [x, z] of [[-609.4, -224.2], [-604.4, -224.2]]) {
    const p = push(x, z, 0, 1);
    assert(testGround(p.x, p.z) > 4.8, `off the porch at ${p.x}, ${p.z}`);
  }
  assert.notEqual(landingPoint(-605.8, -223.1, campusWorld).z, -223.1);
  for (const x of [-614, -600]) close(push(x, -222.5, 0, -1).z, -224.95 + BODY_RADIUS);
});

// Compare the tops actually drawn inside the survey boxes in both versions of the hall.
for (const far of [false, true]) test(`Phi Kappa Psi keeps its three hips, the curved porch and the flat roof behind ${far ? "far" : "near"}`, () => {
  const { sink } = drawHall(phiKappaPsi.plan, new Sink(far), () => 3.8);
  const { list, length } = sink.position;
  const top = (x: number, z: number, dx: number, dz: number) => {
    let high = -Infinity;
    for (let i = 0; i < length; i += 3)
      if (Math.abs(list[i] - x) <= dx && Math.abs(list[i + 2] - z) <= dz) high = Math.max(high, list[i + 1]);
    return high;
  };
  close(top(-612.22, -231, 0.4, 2), 13.1);
  close(top(-601.47, -231, 0.4, 2), 13.31);
  close(top(-607, -226.9, 0.5, 0.8), 12.6, 0.1);
  close(top(-607, -222.6, 1, 0.3), 7.87);
  close(top(-611, -248.5, 5, 0.4), 10.6);
});
