import assert from "node:assert/strict";
import test from "node:test";
import { Group } from "three";
import { WALK, RUN, advance, createJump } from "./motion.ts";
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

// Drive the real acceleration and braking through one change of direction or speed.
function drive(hz: number, seconds: number, command: (t: number) => [x: number, z: number]) {
  const group = new Group(), stride = createStride(group, () => 0, () => null);
  const v = { x: 0, z: 0 }, empty = { rings: [], nearTrunks: [] };
  let before: { hip: number; feet: { at: number[]; sole: number[]; plant: ReturnType<typeof stride.feet>[0] }[] } | undefined;
  const worst = { ankle: 0, tilt: 0, hip: 0, low: 9, lifted: 0 };
  for (let i = 0; i < hz * seconds; i++) {
    const [x, z] = command(i / hz);
    advance(group.position, v, { x, z }, 1 / hz, empty);
    const { pose, facing } = stride.animate(1 / hz, Math.hypot(v.x, v.z));
    const rig = place(pose), c = Math.cos(facing), s = Math.sin(facing), hip = pose.pelvis[1];
    const world = ([x, y, z]: readonly number[]) => [x * c + z * s, y, z * c - x * s];
    const planted = stride.feet();
    const feet = [bone.footL, bone.footR].map((joint, k) => {
      const at = world(rig.at[joint]);
      return { at: [at[0] + group.position.x, at[1], at[2] + group.position.z], sole: world(spin(rig.turns[joint], [0, 0, -1])), plant: planted[k] };
    });
    if (before && i > 1) feet.forEach((foot, k) => {
      const old = before!.feet[k];
      worst.ankle = Math.max(worst.ankle, Math.hypot(...foot.at.map((n, j) => n - old.at[j])));
      worst.tilt = Math.max(worst.tilt, Math.acos(Math.min(1, foot.sole.reduce((sum, n, j) => sum + n * old.sole[j], 0))));
      if (foot.plant.down && old.plant.down) assert.deepEqual(foot.plant, old.plant, `foot slid at frame ${i}`);
    });
    if (before) worst.hip = Math.max(worst.hip, Math.abs(hip - before.hip));
    worst.low = Math.min(worst.low, hip);
    if (planted.some((foot) => !foot.down)) worst.lifted = i / hz;
    before = { hip, feet };
  }
  return { ...worst, group, stride };
}
// Every part of the cycle a key could be pressed or let go in.
const moments = Array.from({ length: 16 }, (_, i) => 1 + i * 0.05);

for (const speed of [WALK, RUN]) {
  test(`${speed} m/s stops, restarts and turns without a foot or hip snapping`, () => {
    // Leg speed of the steady gait at 60 Hz, with a little room.
    const reach = speed === RUN ? 0.23 : 0.15;
    for (const t of moments) {
      const stop = drive(60, 3.2, (now) => [0, now < t ? -speed : 0]);
      assert.ok(stop.ankle < reach && stop.tilt < 0.45 && stop.hip < 0.1, `stop at ${t}: ${stop.ankle} ${stop.tilt} ${stop.hip}`);
      assert.ok(stop.lifted < t + 1, `still stepping ${stop.lifted - t} s after a stop`);
      assert.ok(stop.stride.feet().every((foot) => foot.down && foot.y === 0));
      const again = drive(60, 3, (now) => [0, now < t || now > t + 0.25 ? -speed : 0]);
      assert.ok(again.ankle < reach && again.tilt < 0.5 && again.hip < 0.1, `restart at ${t}: ${again.ankle} ${again.tilt} ${again.hip}`);
      for (const angle of [Math.PI / 4, Math.PI / 2, Math.PI]) {
        const turn = drive(60, 3, (now) => now < t ? [0, -speed] : [Math.sin(angle) * speed, -Math.cos(angle) * speed]);
        assert.ok(turn.ankle < reach && turn.tilt < 0.6 && turn.hip < 0.1, `turn ${angle} at ${t}: ${turn.ankle} ${turn.tilt} ${turn.hip}`);
        assert.ok(turn.low > 0.72, `hips at ${turn.low} in a turn`);
      }
    }
  });
}

test("a first step answers at once and opens toward the turn", () => {
  for (const hz of [30, 60, 144]) for (const side of [-1, 1]) {
    const group = new Group(), stride = createStride(group, () => 0, () => null);
    stride.animate(1 / hz, 0);
    group.position.x += side * WALK / hz;
    stride.animate(1 / hz, WALK);
    assert.deepEqual(stride.feet().map((foot) => foot.down), side < 0 ? [false, true] : [true, false]);
  }
});
