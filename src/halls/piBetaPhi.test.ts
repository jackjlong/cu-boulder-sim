import assert from "node:assert/strict";
import test from "node:test";
import { chapterHouses } from "../chapterHouses.ts";
import { turfMap } from "../ground/paint.ts";
import { houseWalks } from "../houseWalks.ts";
import { drawHall } from "../kit/hall.ts";
import { Sink } from "../kit/index.ts";
import { advance, BODY_RADIUS, cameraReach, landingPoint, WALK } from "../motion.ts";
import { testGround } from "../rides/testRoads.ts";
import { claims } from "../sites.ts";
import { campusWorld } from "../testWorld.ts";
import { piBetaPhi } from "./piBetaPhi.ts";

const close = (got: number, expected: number, tolerance = 0.05) =>
  assert(Math.abs(got - expected) < tolerance, `got ${got}, expected ${expected} within ${tolerance} m`);

/** Walks straight at each point in turn and calls back after every step. */
function follow(p: { x: number; z: number }, path: readonly (readonly [number, number])[], each: () => void) {
  const velocity = { x: 0, z: 0 };
  for (const [x, z] of path) {
    let left = Infinity;
    for (let i = 0; i < 240 && left > 0.12; i++) {
      const dx = x - p.x, dz = z - p.z;
      left = Math.hypot(dx, dz);
      advance(p, velocity, { x: (dx / left) * WALK, z: (dz / left) * WALK }, 1 / 30, campusWorld);
      each();
    }
  }
}

test("the mapped Pi Beta Phi arrival leads through the gate, up the steps and into the porch", () => {
  const stop = chapterHouses.find(house => house.name === "Pi Beta Phi")!;
  assert.equal(claims().get(stop.id), piBetaPhi);
  const p = landingPoint(stop.x, stop.z, campusWorld);
  close(p.x, stop.x);
  close(p.z, stop.z);
  close(cameraReach(p, stop.yaw, campusWorld, 6.2), 6.2);
  // The first leg is the way the player faces on arrival.
  const reach = 9.9, turn = [stop.x - Math.sin(stop.yaw) * reach, stop.z - Math.cos(stop.yaw) * reach] as const;
  const turf = turfMap(), sole = piBetaPhi.treads!(testGround), levels = new Set<number>();
  let last = testGround(p.x, p.z);
  follow(p, [turn, [-643, 579.3]], () => {
    const y = testGround(p.x, p.z), tread = sole(p.x, p.z);
    assert.equal(turf(p.x, p.z), 0, `grass on the walk at ${p.x}, ${p.z}`);
    assert(Math.abs(y - last) < 0.19, `disconnected walk at ${p.x}`);
    if (tread !== null && p.x > -646.2) levels.add(Math.round(tread * 100));
    last = y;
  });
  assert(levels.size >= 3, `treads ${[...levels]}`);
  close(last, 42.36);
  close(p.x, -643.4 - BODY_RADIUS);
  close(p.z, 579.3, 0.15);
});

test("the curved walk joins the porch to the south door", () => {
  const curve = houseWalks.filter(({ house }) => house === "Pi Beta Phi")[0].path, p = { x: -647.8, z: 579.4 };
  const turf = turfMap();
  let last = testGround(p.x, p.z);
  follow(p, [...curve.slice(5), [-637.9, 609.6]], () => {
    const y = testGround(p.x, p.z);
    assert.equal(turf(p.x, p.z), 0, `grass on the walk at ${p.x}, ${p.z}`);
    assert(Math.abs(y - last) < 0.19, `disconnected walk at ${p.x}, ${p.z}`);
    last = y;
  });
  close(last, 42.82);
});

test("the fence, the porch walls, a shrub and the chimney stop the player", () => {
  for (const [x, z, way, stop] of [[-655, 585, 1, -653.95 - BODY_RADIUS], [-645.8, 589.5, 1, -644.274 - BODY_RADIUS], [-642.5, 589.5, 1, -641.45 - BODY_RADIUS], [-645.9, 577.4, 1, -645.22 - BODY_RADIUS]]) {
    const p = { x, z }, velocity = { x: 0, z: 0 };
    for (let i = 0; i < 90; i++) advance(p, velocity, { x: way * WALK, z: 0 }, 1 / 30, campusWorld);
    close(p.x, stop);
  }
  for (const [x, z] of [[-633, 580], [-633, 594], [-633, 612], [-642, 616], [-642, 575], [-624, 588], [-626, 618]]) {
    const out = landingPoint(x, z, campusWorld);
    assert(Math.hypot(out.x - x, out.z - z) > 0.3, `inside the house at ${x}, ${z}`);
  }
});

// Compare the tops actually drawn inside the survey boxes in both versions of the hall.
for (const far of [false, true]) test(`Pi Beta Phi keeps its ridges and three chimneys ${far ? "far" : "near"}`, () => {
  const { list, length } = drawHall(piBetaPhi.plan, new Sink(far), testGround).sink.position;
  const top = (x: number, z: number, dx: number, dz: number) => {
    let high = -Infinity;
    for (let i = 0; i < length; i += 3)
      if (Math.abs(list[i] - x) <= dx && Math.abs(list[i + 2] - z) <= dz) high = Math.max(high, list[i + 1]);
    return high;
  };
  close(top(-632.55, 576.5, 0.3, 0.4), 55.5, 0.12);
  close(top(-632.55, 619, 0.3, 0.4), 55.5, 0.12);
  close(top(-644.5, 575.45, 0.3, 0.3), 52.55, 0.12);
  close(top(-640, 584, 0.3, 0.3), 51.7, 0.12);
  close(top(-640.65, 616.15, 0.3, 0.3), 54.95, 0.12);
  close(top(-622, 595.2, 0.3, 0.3), 51.15, 0.12);
  close(top(-641, 589.72, 0.6, 1), far ? 55.92 : 56.57, 0.05); // near, the taller pot stands on it
  close(top(-624.55, 577, 0.9, 1.3), 55.95, 0.08);
  close(top(-628.2, 611.35, 0.9, 1), 56.05, 0.08);
});
