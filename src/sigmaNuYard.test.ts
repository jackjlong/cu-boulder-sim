import assert from "node:assert/strict";
import test from "node:test";
import { Group, Mesh } from "three";
import { turfMap } from "./ground/paint.ts";
import { mergeStatic } from "./landmarkMesh.ts";
import { testGround } from "./rides/testRoads.ts";
import { ringSet } from "./rings.ts";
import { court, green, sand } from "./sigmaNuPlot.ts";
import { sigmaNuYard } from "./sigmaNuYard.ts";
import { claims } from "./sites.ts";
import { campusWorld, withBlankCanvas } from "./testWorld.ts";

test("the west lawn, courts and putting green have a continuous walking route", () => {
  const solid = ringSet(campusWorld.rings);
  const points = [[-705.76, -106], [-705.76, -115], [court.x, -115], [court.x, -124.2],
    [-722.05, -124.2], [-727, -122], [-735, -122], [-735, -123.6], [-748.63, -123.6], [-748.63, green.z]];
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1], [u, v] = points[i];
    const count = Math.ceil(Math.hypot(x - u, z - v) * 5);
    let foot = testGround(x, z);
    for (let j = 0; j <= count; j++) {
      const a = x + (u - x) * j / count, b = z + (v - z) * j / count;
      assert(!solid(a, b, 0.42), "blocked at " + [a, b]);
      const next = testGround(a, b);
      assert(Math.abs(next - foot) < 0.13, "step at " + [a, b]);
      foot = next;
    }
  }
  assert(solid(sand.x, sand.z));
  assert(solid(court.x, court.z - 9.47));
  assert(solid(-719.6, -116));
  assert(solid(-697, -134.5));
  assert(solid(-717, -134.67), "parking behind the north hoop");
  for (let x = -755; x < -674; x += 1) assert(!solid(x, -141.7, 0.9), "clear alley at " + x);
  assert.equal(claims().get(-2000723730), sigmaNuYard);
});

test("no grass grows on the playing surfaces and the equipment shares draws", () => {
  const turf = turfMap();
  for (const p of [court, sand, green]) {
    for (const k of [-0.45, 0, 0.45])
      for (const j of [-0.45, 0, 0.45]) assert.equal(turf(p.x + k * p.w, p.z + j * p.d), 0);
  }
  const { group } = withBlankCanvas(() => sigmaNuYard.build!(testGround, new Group()));
  let draws = 0;
  mergeStatic(group).traverse(mesh => {
    if (!(mesh instanceof Mesh)) return;
    assert(mesh.geometry.getAttribute("position").array.every(Number.isFinite));
    draws++;
  });
  assert(draws > 0 && draws <= 24, "yard meshes " + draws);
});
