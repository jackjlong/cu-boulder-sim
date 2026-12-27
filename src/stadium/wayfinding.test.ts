import assert from "node:assert/strict";
import { test } from "node:test";
import { Collider } from "../interiors/collider.ts";
import { stadiumShapes } from "./access.ts";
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
