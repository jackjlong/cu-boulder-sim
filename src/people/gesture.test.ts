import assert from "node:assert/strict";
import test from "node:test";
import { gesture, gestureWeight, duration, respondent } from "./gesture.ts";
import { gaitPose } from "./gait.ts";
import { bone, place } from "./skeleton.ts";

test("gestures keep the stride and raise the intended hands", () => {
  for (const speed of [1.15, 1.6, 5.4]) for (let i = 0; i < 40; i++) {
    const phase = i / 40, base = gaitPose(phase, speed), before = place(base);
    for (const kind of ["wave", "cheer"] as const) {
      const shown = place(gesture(base, kind, phase));
      for (const joint of [bone.footL, bone.footR, bone.toesL, bone.toesR])
        assert.deepEqual(shown.at[joint], before.at[joint]);
      assert.ok(shown.at[bone.handR][1] > shown.at[bone.armR][1]);
      if (kind === "wave") assert.deepEqual(shown.at[bone.handL], before.at[bone.handL]);
      else assert.ok(shown.at[bone.handL][1] > shown.at[bone.armL][1]);
    }
    assert.deepEqual(place(base), before);
  }
});

test("gestures ease in and release completely", () => {
  assert.equal(gestureWeight(-1), 0);
  assert.equal(gestureWeight(0), 0);
  assert.equal(gestureWeight(0.16), 0.5);
  assert.equal(gestureWeight(1), 1);
  assert.equal(gestureWeight(duration), 0);
});

test("only the nearest approaching walker with a clear view responds", () => {
  const you = { x: 0, y: 0, z: 0 };
  const near = { ...you, z: -3, yaw: Math.PI, on: true, idle: 0, clip: "walk1" };
  const far = { ...near, z: -5 };
  const others = [
    { ...near, z: -2, clip: "phone" }, { ...near, z: -2, yaw: 0 },
    { ...near, z: 2, yaw: 0 }, { ...near, z: -9 }, { ...near, y: 3 },
  ];
  assert.equal(respondent(others, you, 0, () => false), undefined);
  assert.equal(respondent([far, ...others, near], you, 0, () => false), near);
  assert.equal(respondent([near, far], you, 0, (_, z) => Math.abs(z + 1) < 0.1), undefined);
});
