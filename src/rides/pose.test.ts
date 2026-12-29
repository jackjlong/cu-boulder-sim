import assert from "node:assert/strict";
import test from "node:test";
import { ANKLE, BALL, HEEL, LEG, bone, place, spin, type Placed, type Vec } from "../people/skeleton.ts";
import { driving, footing, onBoard, onScooter } from "./pose.ts";
import { footrest, grips } from "./scooterModel.ts";

function distance(a: Vec, b: Vec) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

test("both palms follow the tilted M3 wheel through a steering reversal", () => {
  for (const angle of [-0.59, -0.2, 0, 0.2, 0.59]) {
    const frame = place(driving(2, angle));
    for (const [hand, k] of [[bone.handL, -1], [bone.handR, 1]]) {
      const palm = spin(frame.turns[hand], [0.04 * k, -0.062, -0.006]);
      const [x, y, z] = frame.at[hand].map((v, i) => v + palm[i] - [0, 0.572, -0.221][i]);
      assert(Math.abs(Math.hypot(x, y, z) - 0.171) < 0.01);
      assert(Math.abs(0.306 * y + 0.952 * z) < 0.01);
      assert(k * x > 0 && (angle === 0 || k * y * angle > 0));
    }
  }
});

// Check contact at both ends of each sole so a planted ankle cannot hide a lifted heel.
function support(frame: Placed, neutral: Placed, halfWidth: number, front: number, back: number) {
  for (const foot of [bone.footL, bone.footR]) {
    const ankle = frame.at[foot];
    assert(distance(ankle, neutral.at[foot]) < 1e-5);
    for (const end of [HEEL, -BALL]) {
      const [x, y, z] = spin(frame.turns[foot], [0, -ANKLE, end]);
      assert(Math.abs(ankle[1] + y) < 1e-5);
      assert(Math.abs(ankle[0] + x) < halfWidth);
      assert(ankle[2] + z > front && ankle[2] + z < back);
    }
  }
}

function flex(tall: Placed, low: Placed) {
  for (const [hip, ankle] of [[bone.thighL, bone.footL], [bone.thighR, bone.footR]]) {
    const length = distance(tall.at[hip], tall.at[ankle]);
    assert(length < LEG * 0.99);
    assert(distance(low.at[hip], low.at[ankle]) < length - 0.08);
  }
}

test("board riders bend both knees, shift weight and look down the deck in either stance", () => {
  for (const regular of [true, false]) {
    const neutral = place(onBoard({ regular }));
    for (const steer of [-1, 0, 1]) {
      for (const push of [-1, 0, 1]) {
        const frames = [0, 0.5, 1].map(crouch => place(onBoard({ regular, steer, push, crouch, t: crouch * 5 })));
        flex(frames[0], frames[2]);
        for (const frame of frames) {
          support(frame, neutral, 0.128, -0.36, 0.36);
          const [x, y, z] = spin(frame.turns[bone.head], [0, 0, -1]);
          assert(Math.abs(y) < 0.18 && z < -0.88);
          if (steer) assert(x * steer > 0);
          if (push) assert((neutral.at[bone.pelvis][2] - frame.at[bone.pelvis][2]) * push > 0.05);
        }
      }
    }
  }
});

test("scooter riders absorb bumps without sliding off the deck or losing a grip at full lock", () => {
  const neutral = place(onScooter(0, 0, 0));
  for (const angle of [-0.62, -0.3, 0, 0.3, 0.62]) {
    const frames = [0, 0.5, 1].map(c => place(onScooter(c * 4, angle, c)));
    flex(frames[0], frames[2]);
    for (const frame of frames) {
      support(frame, neutral, 0.074, -0.29 - footing, 0.33 - footing);
      for (const [hand, k] of [[bone.handL, -1], [bone.handR, 1]]) {
        // The centre of the curled palm stays just above the rubber grip.
        const [x, y, z] = spin(frame.turns[hand], [0.04 * k, -0.062, -0.006]);
        const wrist = frame.at[hand];
        const half = grips.wide - 0.045;
        const palm: Vec = [wrist[0] + x, wrist[1] + y + footrest, wrist[2] + z + footing];
        const offset = k * half * Math.sin(angle);
        assert(distance(palm, [k * half * Math.cos(angle), grips.y + offset * Math.sin(0.2), grips.z - offset * Math.cos(0.2)]) < 0.04);
      }
    }
  }
});
