import assert from "node:assert/strict";
import { test } from "node:test";
import { Collider } from "../interiors/collider.ts";
import { throughRooms } from "../interiors/guide.ts";
import { campusWorld } from "../testWorld.ts";
import { followRoute, walkingGrid } from "../wayfinding/routes.ts";
import { stadiumShapes } from "./access.ts";
import { folsomRooms } from "./folsomRooms.ts";
import { wallGates } from "./gates.ts";
import { concourse, lowerSections, portals, portalSections, spotAt, upper, upperSections } from "./plan.ts";
import { exitSign, portalSign, signedPortals } from "./wayfinding.ts";

test("every upper section is signed at one portal, and the lower ones lie on both sides of it", () => {
  assert.deepEqual(portals.flatMap((u) => portalSections(u).upper), upperSections.map((s) => s.number));
  for (const u of portals) {
    const [left, right] = portalSections(u).lower.map((n) => lowerSections.find((s) => s.number === n)!);
    assert.equal(left.to, right.from);
    assert(Math.abs(left.to - u) < 4, `portal ${u} is ${left.to - u} from its joint`);
  }
  assert.deepEqual(portalSections(0), { lower: [111, 112], upper: [208, 209, 210] });
});

test("the signs hang between the walker and the ceiling", () => {
  const bowl = new Collider(stadiumShapes());
  for (const [u, { r, y0 }] of [...signedPortals.map((u) => [u, portalSign] as const), ...wallGates.map((g) => [g.u, exitSign] as const)]) {
    const [x, z] = spotAt(u, r), floor = bowl.floorAt(x, concourse.y, z);
    assert(floor !== undefined && y0 - 0.03 - floor > 2.4, `${y0} over ${floor} at ${u}`);
  }
  const soffit = upper.foot + ((portalSign.r - 0.08 - upper.start) * upper.rise) / upper.tread - 0.42;
  assert(portalSign.y1 + 0.03 < soffit);
});

test("directions lead round the stadium on the walks beside it, and out of it by a gate", () => {
  const grid = walkingGrid(campusWorld), rec = { x: 106.7, z: -94 }, way = (x: number, z: number) => throughRooms(followRoute(grid, rec), rec, () => folsomRooms).update({ x, z });
  // Past the bronze buffalo and behind Dal Ward. Straight on from there stands Balch.
  for (const [x, z] of [[268, 27], [262, 0], [336, -202]]) assert(!way(x, z).direct, `a straight arrow at ${x}, ${z}`);
  // Between the stands, from where a jump into the stadium lands and from the walk in the west: through the nearest gate and on, without turning back.
  for (const [x, z] of [[336.3, 20], [290, 10]]) {
    const at = { x, z }, course = throughRooms(followRoute(grid, rec), rec, () => (at.z < 36.5 ? folsomRooms : undefined));
    let steps = 0;
    for (let seen = course.update(at); seen.direct; seen = course.update(at)) {
      assert(steps++ < 60, `still no way outside at ${at.x}, ${at.z}`);
      assert(seen.next.z > at.z, `the arrow turns back at ${at.x}, ${at.z}`);
      const far = Math.hypot(seen.next.x - at.x, seen.next.z - at.z);
      at.x += (seen.next.x - at.x) / far;
      at.z += (seen.next.z - at.z) / far;
    }
  }
});
