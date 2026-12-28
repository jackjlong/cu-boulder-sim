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
import { alphaSigmaPhi } from "./alphaSigmaPhi.ts";

const close = (got: number, expected: number, tolerance = 0.05) =>
  assert(Math.abs(got - expected) < tolerance, `got ${got}, expected ${expected} within ${tolerance} m`);

test("the Alpha Sigma Phi arrival leads from the sidewalk up both flights to the door", () => {
  const stop = chapterHouses.find(house => house.name === "Alpha Sigma Phi")!;
  assert.equal(claims().get(stop.id), alphaSigmaPhi);
  const p = landingPoint(stop.x, stop.z, campusWorld), velocity = { x: 0, z: 0 };
  close(p.x, stop.x);
  close(p.z, stop.z);
  const target = { x: -Math.sin(stop.yaw) * WALK, z: -Math.cos(stop.yaw) * WALK }, turf = turfMap(), sole = alphaSigmaPhi.treads!(testGround);
  const levels = new Set<string>();
  let last = testGround(p.x, p.z);
  for (let i = 0; i < 240; i++) {
    advance(p, velocity, target, 1 / 30, campusWorld);
    const y = testGround(p.x, p.z), tread = sole(p.x, p.z);
    if (p.x < -364.1 && p.x > -369) assert.equal(turf(p.x, p.z), 0, `grass on the walk at ${p.x}`);
    assert(Math.abs(y - last) < 0.2, `disconnected walk at ${p.x}`);
    if (tread !== null) levels.add(tread.toFixed(2));
    last = y;
  }
  assert(levels.size >= 8, `${levels.size} treads`);
  close(last, 19.27);
  close(p.x, -372.9 + BODY_RADIUS);
});

test("the terrace walls stop the player beside the open steps", () => {
  const p = { x: -368, z: 311 }, velocity = { x: 0, z: 0 };
  for (let i = 0; i < 60; i++) advance(p, velocity, { x: -WALK, z: 0 }, 1 / 30, campusWorld);
  close(p.x, -370 + BODY_RADIUS);
});

// Compare the tops drawn near and far with the scan.
for (const far of [false, true]) test(`Alpha Sigma Phi keeps its ridge, dormers, wings and chimneys ${far ? "far" : "near"}`, () => {
  const { sink } = drawHall(alphaSigmaPhi.plan, new Sink(far), () => 18.4);
  assert(sink.triangles < (far ? 3500 : 45000), `${sink.triangles} triangles`);
  const { list, length } = sink.position;
  const top = (x: number, z: number, dx: number, dz: number) => {
    let high = -Infinity;
    for (let i = 0; i < length; i += 3)
      if (Math.abs(list[i] - x) <= dx && Math.abs(list[i + 2] - z) <= dz) high = Math.max(high, list[i + 1]);
    return high;
  };
  close(top(-377.5, 302.7, 0.3, 0.4), 30.33);
  for (const z of [305.85, 309.63, 313.3]) close(top(-372.8, z, 0.4, 0.3), 28.47);
  close(top(-377.45, 316.7, 0.8, 0.3), 30.86);
  close(top(-382.4, 312, 0.9, 0.6), 31.2, 0.15);
  close(top(-390, 306, 3.5, 3.5), 26.03);
});
