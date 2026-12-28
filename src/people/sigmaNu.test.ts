import assert from "node:assert/strict";
import test from "node:test";
import { chapterPaving } from "../sigmaNuWalks.ts";
import { cuff, mantle, necktie, paddle, robe, sword } from "./regalia.ts";
import { bearer, onDeck, present, seated, standing } from "./sigmaNuPoses.ts";
import { bone, place } from "./skeleton.ts";

test("the sword salute keeps the bearer's shoes planted off both branches of the walk", () => {
  const start = place(present(0, -1)).at;
  for (let i = 0; i <= 100; i++) {
    const joints = place(present(i / 10, i / 30)).at;
    for (const foot of [bone.footR, bone.footL]) {
      assert.deepEqual(joints[foot], start[foot]);
      const [u, , v] = joints[foot], { x, z, yaw } = bearer;
      assert(!chapterPaving(x + u * Math.cos(yaw) + v * Math.sin(yaw), z + v * Math.cos(yaw) - u * Math.sin(yaw)));
    }
    assert(joints[bone.handR][2] < -0.44);
  }
  assert(place(present(0, 0.7)).at[bone.handR][1] > start[bone.handR][1] + 0.22);
});

test("deck guests clear the posts and swing their feet beyond the cornice", () => {
  for (let i = 0; i < seated.length + standing.length; i++) {
    for (let t = 0; t < 16; t += 0.25) {
      const joints = place(onDeck(i, t, t - 1)).at;
      assert(joints.flat().every(Number.isFinite));
      if (i >= seated.length) continue;
      assert(Math.abs(Math.abs(seated[i]) - 2.48) > 0.42);
      assert(Math.abs(joints[bone.pelvis][1] - 0.098) < 1e-5);
      assert(joints[bone.footL][1] < -0.28 && joints[bone.footL][2] < -0.26);
    }
  }
});

test("the costume pieces have finite surfaces and the blade rises above the head", () => {
  for (const mesh of [sword(), mantle(), necktie(), robe(), cuff(), paddle(0xb41e3d)]) {
    const geometry = mesh.geometry;
    for (const attribute of Object.values(geometry.attributes)) assert(attribute.array.every(Number.isFinite), mesh.name);
    geometry.computeBoundingBox();
    assert(geometry.boundingBox && !geometry.boundingBox.isEmpty());
    if (mesh.name === "Ceremonial sword") assert(geometry.boundingBox.max.y > 1);
  }
});
