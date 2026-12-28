import assert from "node:assert/strict";
import test from "node:test";
import { Group, InstancedMesh, Mesh } from "three";
import { turfMap } from "./ground/paint.ts";
import { sigmaNuApproaches } from "./halls/sigmaNu.ts";
import { mergeStatic } from "./landmarkMesh.ts";
import { walkView } from "./walkView.ts";
import { advance, cameraReach, CHASE, landingPoint, WALK } from "./motion.ts";
import { testGround } from "./rides/testRoads.ts";
import { ringSet } from "./rings.ts";
import { sigmaNuGrounds } from "./sigmaNu.ts";
import { corner } from "./sigmaNuSign.ts";
import { gate, gateView, sidewalk, walkEdges } from "./sigmaNuWalks.ts";
import { campusWorld, withBlankCanvas } from "./testWorld.ts";

test("the map arrival passes through the Pleasant gate and both paved branches reach the stairs", () => {
  const p = landingPoint(gateView.x, gateView.z, campusWorld);
  const velocity = { x: -WALK * Math.sin(gateView.yaw), z: -WALK * Math.cos(gateView.yaw) };
  advance(p, velocity, velocity, 1.2, campusWorld);
  assert(p.z < -97 && Math.abs(p.x - gate) < 0.7);
  const turf = turfMap();
  for (const start of sigmaNuApproaches) {
    let y = testGround(gate, sidewalk);
    for (let i = 0; i <= 100; i++) {
      const t = i / 100, z = sidewalk + (start.z - sidewalk) * t;
      const { center, inner, outer } = walkEdges(z);
      const middle = center + Math.sign(start.x - gate) * (inner + outer) / 2;
      const x = middle + Math.max(0, (t - 0.8) * 5) * (start.x - middle);
      assert.deepEqual(landingPoint(x, z, campusWorld), { x, z });
      assert.equal(turf(x, z), 0);
      const next = testGround(x, z);
      assert(Math.abs(next - y) < 0.08);
      y = next;
    }
  }
  const solid = ringSet(campusWorld.rings);
  assert(solid(-692.27, -100.78) && solid(corner.x, corner.z));
  assert(solid(-683, -95.1) && !solid(-683, -94.2, 0.42));
  assert(solid(-673.5, -106) && !solid(-672.48, -106, 0.42));
});

test("the memorial, flag cloths and fence stay finite and batched", () => {
  const { group } = withBlankCanvas(() => sigmaNuGrounds.build!(testGround, new Group()));
  let draws = 0, triangles = 0;
  mergeStatic(group).traverse(mesh => {
    if (!(mesh instanceof Mesh)) return;
    const position = mesh.geometry.getAttribute("position");
    assert(position.array.every(Number.isFinite), mesh.name);
    triangles += (mesh.geometry.index?.count ?? position.count) / 3 * (mesh instanceof InstancedMesh ? mesh.count : 1);
    draws++;
  });
  assert(draws > 0 && draws <= 22 && triangles < 55000, draws + " draws, " + triangles + " triangles");
});

test("turning or jumping under the front balcony never puts the lens on the deck", () => {
  const p = { x: -694.8, z: -107.1 }, floor = testGround(p.x, p.z);
  for (let yaw = -Math.PI; yaw < Math.PI; yaw += Math.PI / 16) {
    const reach = cameraReach(p, yaw, campusWorld, CHASE);
    for (const tilt of [-0.4, 0, 0.35]) for (const jump of [0, 0.6]) {
      const eye = walkView(p, floor, jump, yaw, CHASE, tilt, reach, 55, testGround);
      assert(eye.up + floor <= 12.83);
    }
  }
});
