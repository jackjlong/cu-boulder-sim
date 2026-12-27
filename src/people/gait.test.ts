import assert from "node:assert/strict";
import test from "node:test";
import { RUN, WALK } from "../motion.ts";
import { gaitPose } from "./gait.ts";
import { bone, place } from "./skeleton.ts";

test("each arm swings back with its own heel strike and forward with the opposite foot", () => {
  for (const speed of [WALK, RUN]) {
    for (const [phase, hand] of [[0, bone.handL], [0.5, bone.handR]] as const) {
      const back = place(gaitPose(phase, speed)).at;
      const front = place(gaitPose(phase + 0.5, speed)).at;
      assert.ok(back[hand][2] - back[bone.pelvis][2] > (speed === RUN ? 0.06 : 0.15));
      assert.ok(front[bone.pelvis][2] - front[hand][2] > 0.2);
      if (speed === RUN) assert.ok(front[hand][1] - front[bone.pelvis][1] > 0.24);
    }
  }
});

test("running wrists stay above the waistband through recovery", () => {
  for (let i = 0; i < 100; i++) {
    const at = place(gaitPose(i / 100, RUN)).at;
    for (const hand of [bone.handL, bone.handR]) {
      assert.ok(at[hand][1] - at[bone.pelvis][1] > 0.085, `low wrist at phase ${i / 100}`);
    }
  }
});

test("hands close gradually through the walk to jog transition", () => {
  const curl = (speed: number) => gaitPose(0, speed).turns[bone.fingersL][2];
  assert.ok(curl(WALK) < curl(2.5) && curl(2.5) < curl(RUN));
  assert.ok(Math.abs(curl(2.21) - curl(2.19)) < 0.01);
});
