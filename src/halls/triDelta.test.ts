import assert from "node:assert/strict";
import test from "node:test";
import { chapterHouses } from "../chapterHouses.ts";
import { drawHall } from "../kit/hall.ts";
import { Sink } from "../kit/index.ts";
import { advance, BODY_RADIUS, landingPoint, WALK } from "../motion.ts";
import { testGround } from "../rides/testRoads.ts";
import { ringSet } from "../rings.ts";
import { claims } from "../sites.ts";
import { campusWorld } from "../testWorld.ts";
import { triDelta } from "./triDelta.ts";

const close = (got: number, expected: number, tolerance = 0.05) =>
  assert(Math.abs(got - expected) < tolerance, `got ${got}, expected ${expected} within ${tolerance} m`);

test("the mapped Tri Delta arrival leads through the wall, up two flights of steps and to the door", () => {
  const stop = chapterHouses.find(house => house.name === "Delta Delta Delta")!;
  assert.equal(claims().get(stop.id), triDelta);
  const p = landingPoint(stop.x, stop.z, campusWorld), velocity = { x: 0, z: 0 };
  assert.deepEqual(p, { x: stop.x, z: stop.z });
  const target = { x: -Math.sin(stop.yaw) * WALK, z: -Math.cos(stop.yaw) * WALK };
  const sole = triDelta.treads!(testGround), levels = new Set<string>();
  let last = testGround(p.x, p.z);
  assert(last < 11.1, "starts on the sidewalk");
  for (let i = 0; i < 300 && p.z < 285.38; i++) {
    advance(p, velocity, target, 1 / 30, campusWorld);
    const y = testGround(p.x, p.z), tread = sole(p.x, p.z);
    assert(Math.abs(y - last) < 0.19, `abrupt step at ${p.x}, ${p.z}`);
    if (tread !== null) levels.add(tread.toFixed(2));
    last = y;
  }
  assert(levels.size >= 6, `only ${levels.size} steps`);
  close(p.z, 285.38, 0.1);
  close(p.x, -263.75 + BODY_RADIUS);
  close(last, 12.57);
});

test("the bay, the window stacks and the terrace wall stop the player, and the gap in the wall is open", () => {
  const stops = ringSet(campusWorld.rings), camera = ringSet(campusWorld.cameraRings);
  for (const [x, z] of [[-262.4, 276.1], [-266.6, 264.2], [-263.9, 285.4], [-288, 278]]) assert(stops(x, z) && camera(x, z), `open at ${x}, ${z}`);
  for (const z of [268, 280, 290]) assert(stops(-258.7, z) && !camera(-258.7, z), `no low wall at ${z}`);
  assert(!stops(-258.7, 273.5, BODY_RADIUS));
});

// Compare the tops actually drawn with the heights in the scan, in both versions of the house.
for (const far of [false, true]) test(`Tri Delta keeps its ridges, flat top and both chimneys ${far ? "far" : "near"}`, () => {
  const { sink } = drawHall(triDelta.plan, new Sink(far), () => 12);
  const { list, length } = sink.position;
  const top = (x: number, z: number, dx: number, dz: number) => {
    let high = -Infinity;
    for (let i = 0; i < length; i += 3)
      if (Math.abs(list[i] - x) <= dx && Math.abs(list[i + 2] - z) <= dz) high = Math.max(high, list[i + 1]);
    return high;
  };
  close(top(-267.6, 292.7, 0.6, 0.4), 24.15, 0.12);
  close(top(-263.6, 276.13, 0.2, 0.6), 24.71, 0.12);
  // North of the rooftop unit.
  close(top(-274, 262, 4, 4), 24.49, 0.12);
  close(top(-267, 272.3, 1.1, 0.6), 25.6);
  close(top(-285.5, 275.05, 0.9, 1.2), 25.7);
  // The white flat roofs along the alley, and the wall round the sun deck.
  close(top(-291.25, 284.75, 0.2, 0.2), 18.6, 0.12);
  close(top(-287.3, 291.2, 0.3, 0.2), 16.1, 0.12);
  close(top(-278.05, 290.95, 0.2, 0.2), 16.85, 0.12);
});
