import assert from "node:assert/strict";
import test from "node:test";
import { Group } from "three";
import { advance, RUN, WALK } from "../motion.ts";
import { createStride } from "../stride.ts";
import { easePlayer, footAt, gaitPose, stanceAt, strideAt } from "./gait.ts";
import { stand } from "./postures.ts";
import { bone, flip, mul, place, spin, toVector, type Bone, type Quat, type Vec } from "./skeleton.ts";

const degrees = 180 / Math.PI;
/** Turn about the vertical, above 0 with the right side ahead. */
const yaw = (q: Quat) => { const v = spin(q, [1, 0, 0]); return Math.atan2(-v[2], v[0]) * degrees; };
/** Half the swing from least to most over one cycle, of whatever `read` takes from the figure. */
function sway(speed: number, read: (turns: Quat[]) => number) {
  const all = Array.from({ length: 80 }, (_, i) => read(place(gaitPose(i / 80, speed)).turns));
  return (Math.max(...all) - Math.min(...all)) / 2;
}

test("the player's relaxed stance and arm swing leave planted feet unchanged", () => {
  for (const speed of [0, WALK, RUN]) for (let i = 0; i < 16; i++) {
    const pose = speed ? gaitPose(i / 16, speed) : stand(i / 16);
    const before = place(pose);
    easePlayer(pose, speed);
    const after = place(pose);
    for (const joint of [bone.pelvis, bone.footL, bone.footR, bone.toesL, bone.toesR]) {
      assert.deepEqual(after.at[joint], before.at[joint]);
      assert.deepEqual(after.turns[joint], before.turns[joint]);
    }
    if (!speed) for (const hand of [bone.handL, bone.handR]) {
      assert(after.at[hand][2] < before.at[hand][2], "hands rest forward of the hips");
    }
  }
});

test("stride, stance and foot placement keep their values", () => {
  // Read from the gait before the upper body changed.
  const kept: [speed: number, stride: number, stance: number, ahead: number, up: number][] = [
    [0.6, 0.9055013, 0.6535855, -0.089891, 0.1755922],
    [1.35, 1.4525303, 0.6144552, -0.0755612, 0.1962473],
    [1.95, 1.7678449, 0.5683317, -0.0726588, 0.1905605],
    [2.95, 2.2432072, 0.3869095, -0.0463817, 0.2097676],
    [4.5, 2.823496, 0.3109045, -0.1151177, 0.272504],
    [6.6, 3.726496, 0.2321545, -0.1441362, 0.2597602],
  ];
  for (const [speed, stride, stance, ahead, up] of kept) {
    const foot = footAt(0.8, speed);
    [[strideAt(speed), stride], [stanceAt(speed), stance], [foot.ahead, ahead], [foot.up, up]].forEach(([is, was]) => assert.ok(Math.abs(is - was) < 1e-6, `${speed} m/s: ${is}, was ${was}`));
  }
});

test("shoulders turn against the hips at every pace, and no less in a run than in a walk", () => {
  const twist = (speed: number) => sway(speed, (turns) => yaw(turns[bone.chest]) - yaw(turns[bone.pelvis]));
  for (const speed of [1.4, WALK, 2.5, 3, 3.7, 5, RUN]) {
    const left = place(gaitPose(0, speed)).turns, right = place(gaitPose(0.5, speed)).turns;
    const [a, b] = [left, right].map((turns) => yaw(turns[bone.chest]) - yaw(turns[bone.pelvis]));
    assert.ok(a > 4 && b < -4, `${speed} m/s: ${a} at the left heel, ${b} at the right`);
  }
  assert.ok(twist(3) > twist(WALK) * 0.95 && twist(RUN) > twist(WALK) * 0.95);
});

test("the head stays steadier than the shoulders", () => {
  for (const speed of [WALK, 3, RUN]) {
    const head = sway(speed, (turns) => yaw(turns[bone.head])), chest = sway(speed, (turns) => yaw(turns[bone.chest]));
    assert.ok(head < chest * 0.5 && head < 3, `${speed} m/s: head ${head}, chest ${chest}`);
  }
});

test("both arms swing alike, half a cycle apart", () => {
  const reach = (phase: number, speed: number, hand: Bone) => { const at = place(gaitPose(phase, speed)).at; return at[bone.pelvis][2] - at[bone[hand]][2]; };
  for (const speed of [WALK, 3, RUN]) for (let i = 0; i < 20; i++) {
    assert.ok(Math.abs(reach(i / 20, speed, "handL") - reach(i / 20 + 0.5, speed, "handR")) < 0.02, `${speed} m/s at ${i / 20}`);
  }
});

for (const [name, from, to] of [["walk to run", WALK, RUN], ["run to walk", RUN, WALK]] as const) {
  test(`${name} turns the shoulders and arms without a jolt`, () => {
    // Largest change of turning rate from one frame to the next, in degrees a second.
    const limits = { 30: { chest: 200, armL: 540, foreL: 1080 }, 60: { chest: 140, armL: 350, foreL: 700 }, 120: { chest: 90, armL: 210, foreL: 420 } };
    for (const hz of [30, 60, 120] as const) for (let k = 0; k < 16; k++) {
      const change = 1 + k * 0.05, group = new Group(), stride = createStride(group, () => 0, () => null), v = { x: 0, z: 0 };
      const names = Object.keys(limits[hz]) as (keyof (typeof limits)[60])[];
      let before: Quat[] | undefined, rates: Vec[] | undefined;
      for (let i = 0; i < hz * (change + 0.7); i++) {
        const t = i / hz;
        advance(group.position, v, { x: 0, z: -(t < change ? from : to) }, 1 / hz, { rings: [], nearTrunks: [] });
        const { turns } = place(stride.animate(1 / hz, Math.hypot(v.x, v.z)).pose);
        const now = names.map((n) => [...turns[bone[n]]] as Quat);
        const rate = before && now.map((q, j) => toVector(mul(q, flip(before![j]))).map((n) => n * degrees * hz) as Vec);
        // A smooth change of rate can still swing through the whole bend too quickly.
        if (rate && t >= change) {
          const peak = Math.hypot(...rate[names.indexOf("foreL")]);
          assert.ok(peak < 1500, `forearm reaches ${peak} deg/s at ${hz} Hz`);
        }
        if (rate && rates && t >= change - 0.02) names.forEach((n, j) => {
          const jolt = Math.hypot(...rate[j].map((x, m) => x - rates![j][m]));
          assert.ok(jolt < limits[hz][n], `${n} jolts by ${jolt} deg/s at ${hz} Hz`);
        });
        before = now;
        rates = rate;
      }
    }
  });
}
