import assert from "node:assert/strict";
import test from "node:test";
import { Group } from "three";
import { WALK, RUN, createJump } from "./motion.ts";
import { ANKLE, BALL, HEEL, bone, place, spin } from "./people/skeleton.ts";
import { createStride } from "./stride.ts";

// Extend the people lab flight so both speeds can settle into several cycles.
for (const speed of [WALK, RUN]) for (const direction of [0, 1, -1]) {
  test(`${speed} m/s on ${["descent", "level ground", "ascent"][direction + 1]}`, () => {
    for (const hz of [30, 60, 120]) {
      const group = new Group();
      const grade = (_x: number, z: number) => -z * direction * 0.155 / 0.34;
      const tread = (_x: number, z: number) => direction ? Math.ceil(-z * direction / 0.34) * 0.155 : null;
      const stride = createStride(group, grade, tread);
      let last = stride.feet(), contacts = 0, flight = 0, previous = 0, peak = 0;
      for (let i = 0; i < hz * 6; i++) {
        group.position.z = -i * speed / hz;
        group.position.y = grade(0, group.position.z);
        const { pose } = stride.animate(1 / hz, speed);
        const feet = stride.feet();
        if (i > hz) {
          assert.ok(pose.pelvis[1] > 0.74, `hip height ${pose.pelvis[1]} at ${hz} Hz`);
          peak = Math.max(peak, Math.abs(pose.pelvis[1] - previous));
          if (!feet.some(f => f.down)) flight++;
          const rig = place(pose);
          feet.forEach((foot, k) => {
            if (!foot.down) {
              const joint = k ? bone.footR : bone.footL;
              for (const d of [-HEEL, BALL]) {
                const offset = spin(rig.turns[joint], [0, -ANKLE, -d]);
                const z = rig.at[joint][2] + offset[2] + group.position.z;
                const y = rig.at[joint][1] + offset[1] + group.position.y;
                assert.ok(y >= (tread(0, z) ?? 0) - 0.001, `swing clearance ${y - (tread(0, z) ?? 0)} at ${i} / ${hz}`);
              }
              return;
            }
            if (last[k].down) assert.deepEqual(foot, last[k]);
            else contacts++;
            assert.equal(tread(foot.x, foot.z + HEEL) ?? 0, foot.y);
            assert.equal(tread(foot.x, foot.z - BALL - 0.07) ?? 0, foot.y);
            // Check the actual support point after inverse kinematics, including heel and toe roll.
            const joint = k ? bone.footR : bone.footL;
            const q = rig.turns[joint], ankle = rig.at[joint];
            const pivot = spin(q, [0, 0, -1])[1] > 0 ? -HEEL : BALL;
            const offset = spin(q, [0, -ANKLE, -pivot]);
            const yaw = k ? -0.1 : 0.1;
            const error = Math.hypot(
              ankle[0] + offset[0] - foot.x + Math.sin(yaw) * pivot,
              ankle[1] + offset[1] + group.position.y - foot.y,
              ankle[2] + offset[2] + group.position.z - foot.z + Math.cos(yaw) * pivot,
            );
            assert.ok(error < 0.001, `support error ${error} m`);
          });
        }
        last = feet;
        previous = pose.pelvis[1];
      }
      assert.ok(contacts >= 10 && contacts <= 25);
      assert.equal(flight > 0, speed === RUN);
      assert.ok(peak < (direction ? 0.12 : 0.055), `hip displacement ${peak} m`);
    }
  });
}

test("abrupt reversals, braking, and returning to rest", () => {
  for (const speed of [WALK, RUN]) {
    const group = new Group();
    const stride = createStride(group, () => 0, () => null);
    for (let i = 0; i < 300; i++) {
      const v = i >= 210 ? 0 : i < 92 ? speed : -speed;
      group.position.z -= v / 60;
      const { pose } = stride.animate(1 / 60, Math.abs(v));
      assert.ok(pose.pelvis[1] > 0.62, `hips at frame ${i}: ${pose.pelvis[1]}`);
    }
    assert.ok(stride.feet().every(f => f.down && f.y === 0 && Math.abs(f.z - group.position.z) < 0.12));
  }
});

test("a standing jump absorbs impact without sliding either foot", () => {
  for (const hz of [30, 60, 120]) {
    const group = new Group();
    const stride = createStride(group, () => 0, () => null);
    const jump = createJump();
    const dt = 1 / hz;
    const rest = stride.animate(dt, 0).pose.pelvis[1];
    jump.begin();
    while (jump.airborne) {
      jump.update(dt);
      group.position.y = jump.height;
      stride.animate(dt, 0, jump.height);
    }
    const plants = stride.feet();
    assert.ok(plants.every(f => f.down && f.y === 0));
    let lowest = rest, height = rest;
    for (let i = 0; i < hz; i++) {
      height = stride.animate(dt, 0).pose.pelvis[1];
      lowest = Math.min(lowest, height);
      assert.deepEqual(stride.feet(), plants);
    }
    assert.ok(lowest < rest - 0.05);
    assert.ok(Math.abs(height - rest) < 0.02);
  }
});
