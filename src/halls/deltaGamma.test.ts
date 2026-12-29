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
import { deltaGamma } from "./deltaGamma.ts";

const close = (got: number, expected: number, tolerance = 0.05) =>
  assert(Math.abs(got - expected) < tolerance, `got ${got}, expected ${expected} within ${tolerance} m`);

/** Walks straight on and returns where the player stops, and how many treads were underfoot. */
function walk(p: { x: number; z: number }, yaw: number, frames = 300) {
  const velocity = { x: 0, z: 0 }, target = { x: -Math.sin(yaw) * WALK, z: -Math.cos(yaw) * WALK };
  const sole = deltaGamma.treads!(testGround), levels = new Set<string>();
  let y = testGround(p.x, p.z);
  for (let i = 0; i < frames; i++) {
    advance(p, velocity, target, 1 / 30, campusWorld);
    const next = testGround(p.x, p.z), tread = sole(p.x, p.z);
    assert(Math.abs(next - y) < 0.19, `abrupt step at ${p.x}, ${p.z}`);
    if (tread !== null) levels.add(tread.toFixed(2));
    y = next;
  }
  return { ...p, y, treads: levels.size };
}

test("the mapped Delta Gamma arrival leads from the sidewalk up the steps to the front door", () => {
  const stop = chapterHouses.find(house => house.name === "Delta Gamma")!;
  assert.equal(claims().get(stop.id), deltaGamma);
  const p = landingPoint(stop.x, stop.z, campusWorld);
  assert.deepEqual(p, { x: stop.x, z: stop.z });
  assert(testGround(p.x, p.z) < 12.2, "starts on the sidewalk");
  const end = walk(p, stop.yaw);
  close(end.x, -593.35, 0.1);
  close(end.z, 12.62 - BODY_RADIUS);
  close(end.y, 13.6);
  assert(end.treads >= 6, `only ${end.treads} steps`);
});

test("the garden steps lead from the court to its door", () => {
  const end = walk({ x: -588, z: 31 }, 0);
  close(end.z, 25.35 + BODY_RADIUS);
  close(end.y, 13.55);
});

test("the wings and bays of Delta Gamma stop the player, and the court is open", () => {
  const stops = ringSet(campusWorld.rings), camera = ringSet(campusWorld.cameraRings);
  for (const [x, z] of [[-584.4, 17.5], [-584.4, 22.6], [-593.35, 12.8], [-594, 25.2], [-596.7, 26.4], [-596.7, 31], [-592, 36], [-611.5, 36], [-612, 17], [-611.8, 29]]) assert(stops(x, z) && camera(x, z), `open at ${x}, ${z}`);
  for (const [x, z] of [[-592, 29], [-594.5, 30.5], [-583, 22]]) assert(!stops(x, z, BODY_RADIUS), `closed at ${x}, ${z}`);
});

// Compare the tops actually drawn with the heights in the scan, in both versions of the house.
for (const far of [false, true]) test(`Delta Gamma keeps its ridges, gables and chimneys ${far ? "far" : "near"}`, () => {
  const { sink } = drawHall(deltaGamma.plan, new Sink(far), () => 13);
  assert(sink.triangles <= (far ? 3500 : 45000), `${sink.triangles} triangles`);
  const { list, length } = sink.position;
  const top = (x: number, z: number, dx: number, dz: number) => {
    let high = -Infinity;
    for (let i = 0; i < length; i += 3)
      if (Math.abs(list[i] - x) <= dx && Math.abs(list[i + 2] - z) <= dz) high = Math.max(high, list[i + 1]);
    return high;
  };
  close(top(-583.6, 19.2, 0.2, 0.3), 26.13, 0.15);
  close(top(-593.35, 12, 0.3, 0.4), 23.1, 0.15);
  close(top(-586.9, 13.1, 0.3, 0.3), 22.95, 0.12);
  close(top(-587.8, 25.8, 0.3, 0.3), 22.7, 0.15);
  close(top(-596.05, 26.37, 0.3, 0.3), 25.05, 0.12);
  close(top(-590.9, 36.25, 0.3, 0.4), 24.6, 0.12);
  close(top(-601.48, 36.2, 0.25, 0.3), 25.03, 0.08);
  // Measure the masonry clear of the clay chimney pot.
  close(top(-590.5, 25.34, 0.55, 0.1), 25.25, 0.1);
  close(top(-605.5, 17.85, 0.9, 0.7), 26.4, 0.12);
  close(top(-605.85, 30.55, 0.8, 0.8), 25.2, 0.12);
});
