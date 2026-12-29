import assert from "node:assert/strict";
import test from "node:test";
import { advance, cameraReach, CHASE, WALK } from "../motion.ts";
import { testGround } from "../rides/testRoads.ts";
import { ringSet } from "../rings.ts";
import { walkView } from "../walkView.ts";
import { claims } from "../sites.ts";
import { campusWorld } from "../testWorld.ts";
import { farWestAnnex, northAnnex, westAnnex, westCoastAnnex } from "./sigmaNuAnnexes.ts";

const houses = [
  { house: northAnnex, id: -2000943590, start: { x: -674.4, z: -131.7 }, way: { x: -WALK, z: 0 }, wall: -679.8 },
  { house: westAnnex, id: -2000942610, start: { x: -729, z: -97 }, way: { x: 0, z: -WALK }, wall: -102.1 },
  { house: farWestAnnex, id: -2000942870, start: { x: -746.6, z: -97 }, way: { x: 0, z: -WALK }, wall: -104.1 },
  { house: westCoastAnnex, id: -2000943110, start: { x: -755.1, z: -96.6 }, way: { x: 0, z: -WALK }, wall: -101.9 },
];

test("every annex takes over its own City footprint", () => {
  for (const { house, id } of houses) {
    assert.equal(claims().get(id), house);
    assert.deepEqual(house.footprints, [id]);
  }
});

test("the front steps of every annex lead onto its open porch and end at the house wall", () => {
  for (const { house, start, way, wall } of houses) {
    const p = { ...start }, v = { ...way };
    let y = testGround(p.x, p.z);
    assert(y < house.plan.floor - 0.4, house.name + " starts below the porch");
    for (let i = 0; i < 260; i++) {
      advance(p, v, way, 1 / 60, campusWorld);
      const next = testGround(p.x, p.z);
      assert(Math.abs(next - y) < 0.25, `${house.name} jumps at ${p.x}, ${p.z}`);
      y = next;
    }
    assert.equal(y, house.plan.floor, house.name);
    const gap = Math.abs((way.x ? p.x : p.z) - wall);
    assert(gap > 0.2 && gap < 0.7, `${house.name} stops ${gap} m from its wall`);
  }
});

test("the porches are open between their piers and the houses are solid", () => {
  const solid = ringSet(campusWorld.rings);
  for (const [x, z] of [[-678.4, -129], [-726, -100.9], [-741, -101], [-760, -100.6]]) assert(!solid(x, z, 0.3), `porch at ${x}, ${z}`);
  for (const [x, z] of [[-684, -132], [-728, -107], [-743, -112], [-758, -110], [-755, -121]]) assert(solid(x, z), `house at ${x}, ${z}`);
});

test("the follow camera stays under the porch roof wherever a walker turns", () => {
  const blocked = ringSet(campusWorld.cameraRings);
  for (const { house, start, way, wall } of houses) {
    const east = !!way.x, front = east ? -677.1 : house === westAnnex ? -99.65 : house === farWestAnnex ? -99.45 : -99.1;
    const line = (east ? start.z : start.x), solid = ringSet(campusWorld.rings);
    for (let out = 0.45; out < Math.abs(front - wall) - 0.3; out += 0.4)
      for (let along = -9; along <= 9; along += 0.4) {
        const p = east ? { x: wall + out, z: line + along } : { x: line + along, z: wall + out };
        if (testGround(p.x, p.z) !== house.plan.floor || solid(p.x, p.z, 0.4)) continue;
        for (let yaw = 0; yaw < 6.28; yaw += Math.PI / 8) {
          const reach = cameraReach(p, yaw, campusWorld, CHASE);
          for (const tilt of [0, -0.4, 0.3]) {
            const { x, up, z } = walkView(p, house.plan.floor, 0, yaw, CHASE, tilt, reach, 55, testGround);
            assert(up < 2.75, `${house.name}: camera ${up} m over ${p.x}, ${p.z} at ${yaw}`);
            assert(house.plan.floor + up < house.covers![0][4] - 0.16);
            assert(!blocked(x, z, 0.16), `${house.name}: lens at ${x}, ${z}`);
          }
        }
      }
  }
});

test("a step up onto an annex always has a stair at the exposed sides", () => {
  const solid = ringSet(campusWorld.rings);
  for (const [x, z] of [[-723.25, -101.4], [-747.75, -105], [-761.85, -118.7], [-760.55, -118.7]])
    assert(solid(x, z), "porch edge at " + [x, z]);
  assert(!solid(-761.2, -118.7, 0.42), "rear steps between rails");
});
