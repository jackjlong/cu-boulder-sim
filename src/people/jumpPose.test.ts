import assert from "node:assert/strict";
import test from "node:test";
import { createJump, RUN, WALK } from "../motion.ts";
import { gaitPose } from "./gait.ts";
import { flightSeconds, jumpPose } from "./jumpPose.ts";
import { stand } from "./postures.ts";
import { bone, copyPose, place, type Pose } from "./skeleton.ts";

function sample(start: Pose, seconds: number, speed: number) {
  const pose = copyPose(start);
  jumpPose(pose, start, seconds, speed);
  return pose;
}

for (const speed of [0, WALK, RUN]) {
  const start = speed ? gaitPose(0.18, speed) : stand(0);
  test(`jump at ${speed} m/s extends, gathers and reaches both landing spots`, () => {
    const drive = place(sample(start, 0.12, speed)).at;
    const apex = place(sample(start, 0.36, speed)).at;
    const reach = place(sample(start, flightSeconds - 0.001, speed)).at;
    assert.ok(drive[bone.pelvis][1] > apex[bone.pelvis][1] + 0.05);
    for (const foot of [bone.footL, bone.footR]) {
      assert.ok(apex[foot][1] > drive[foot][1] + 0.08);
      assert.ok(Math.abs(reach[foot][1] - 0.086) < 0.003);
    }
    assert.ok(Math.abs(reach[bone.footR][2] - reach[bone.footL][2] - 0.12 * Math.min(2, speed)) < 0.003);
    assert.ok(apex[bone.handR][0] - apex[bone.handL][0] > 0.7);
    if (speed) {
      assert.ok(apex[bone.shinR][2] < apex[bone.shinL][2]);
      assert.ok(apex[bone.handL][2] < apex[bone.handR][2]);
    }
  });

  test(`landing at ${speed} m/s yields, leaves legs for IK and releases into another jump`, () => {
    const loaded = sample(start, flightSeconds + 0.09, speed);
    const rising = sample(start, flightSeconds + 0.22, speed);
    assert.ok(loaded.pelvis[1] < start.pelvis[1] - 0.08);
    assert.ok(rising.pelvis[1] > loaded.pelvis[1]);
    assert.deepEqual(loaded.turns.slice(bone.thighL), start.turns.slice(bone.thighL));
    assert.deepEqual(sample(start, flightSeconds + 0.42, speed), start);
    const next = copyPose(start);
    jumpPose(next, loaded, 0, speed);
    assert.deepEqual(next, loaded);
    jumpPose(next, loaded, 0.36, speed);
    assert.deepEqual(next, sample(start, 0.36, speed));
  });
}

test("pose follows elapsed time through contact at different frame rates", () => {
  const start = gaitPose(0.3, RUN);
  function play(hz: number) {
    const jump = createJump();
    jump.begin();
    let elapsed = 0;
    const frames = [];
    for (let i = 1; i <= hz; i++) {
      elapsed += 1 / hz;
      jump.update(1 / hz);
      assert.equal(jump.airborne, elapsed < flightSeconds);
      if (i % (hz / 10) === 0) frames.push(place(sample(start, elapsed, RUN)).at.flat());
    }
    return frames.flat();
  }
  const expected = play(30);
  for (const hz of [60, 120]) play(hz).forEach((x, i) => assert.ok(Math.abs(x - expected[i]) < 1e-8));
});
