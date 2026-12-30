import assert from "node:assert/strict";
import test from "node:test";
import { Group, LOD, Mesh, OrthographicCamera, PerspectiveCamera } from "three";
import { empties } from "./empties.ts";
import { mergeStatic } from "./landmarkMesh.ts";
import { advance, WALK } from "./motion.ts";
import { westDoor } from "./sigmaNuWalks.ts";
import { testGround } from "./rides/testRoads.ts";
import { ringSet } from "./rings.ts";
import { backlotSolids } from "./sigmaNuBacklot.ts";
import { sigmaNuParty } from "./sigmaNuParty.ts";
import { campusWorld, withBlankCanvas } from "./testWorld.ts";

test("bottles, cups and crushed cans rest on the table even on their sides", () => {
  for (const kind of ["can", "bottle", "cup"] as const) {
    for (const fallen of [true, false]) {
      let lo = Infinity, hi = -Infinity;
      const put = empties((_, corners) => {
        for (const [x, y, z] of corners) {
          assert(Math.hypot(x - 2, z - 3) < 0.15);
          lo = Math.min(lo, y);
          hi = Math.max(hi, y);
        }
      }, 1015);
      put(kind, 2, 7.9, 3, 0.82, fallen);
      assert(Math.abs(lo - 7.9) < 0.0005, kind + " foot " + lo);
      assert(hi > 7.95 && hi <= (fallen ? 8 : 8.14));
    }
  }
});

test("the bar, bins and bags leave a passage behind the house and up to the side door", () => {
  const solid = ringSet(campusWorld.rings);
  for (const [x, z] of backlotSolids) assert(solid(x, z));
  for (let x = -702.5; x < -693; x += 0.2) assert(!solid(x, -128.5, 0.42), "behind the bins " + x);
  for (let z = -121; z < -115; z += 0.2) assert(!solid(-702.01, z, 0.42), "beside the bar " + z);
  // Approach diagonally from the court. The walker should slide around the
  // corner of the post instead of wedging between the grill and the post.
  const p = { x: -705.76, z: -113 }, v = { x: 0, z: 0 };
  for (let i = 0; i < 200; i++) {
    const dx = westDoor.x - p.x, dz = westDoor.z - p.z, speed = WALK / Math.hypot(dx, dz);
    advance(p, v, { x: dx * speed, z: dz * speed }, 1 / 60, campusWorld);
  }
  assert(Math.hypot(westDoor.x - p.x, westDoor.z - p.z) < 0.6, "past the grill " + [p.x, p.z]);
  for (let x = -702; x < -701; x += 0.1) assert(!solid(x, -115.09, 0.42), "door " + x);
});

test("the outdoor party props share five draws", () => {
  const { group } = withBlankCanvas(() => sigmaNuParty.build!(testGround, new Group()));
  const detail = group.children[0];
  assert(detail instanceof LOD);
  const camera = new PerspectiveCamera();
  group.updateMatrixWorld();
  camera.updateMatrixWorld();
  detail.update(camera);
  assert(!detail.children[0].visible, "distant party props");
  camera.position.set(-693, 11, -96);
  camera.updateMatrixWorld();
  detail.update(camera);
  detail.update(new OrthographicCamera());
  assert(detail.children[0].visible, "props visible from the gate, even after a shadow pass");
  let draws = 0, triangles = 0;
  mergeStatic(group).traverse(mesh => {
    if (!(mesh instanceof Mesh)) return;
    const p = mesh.geometry.getAttribute("position");
    assert(p.array.every(Number.isFinite), mesh.name);
    assert(mesh.geometry.getAttribute("color").count === p.count);
    triangles += (mesh.geometry.index?.count ?? p.count) / 3;
    draws++;
  });
  assert(draws > 0 && draws <= 5 && triangles < 95000, draws + " draws, " + triangles + " triangles");
});
