import { shape } from "./postures.ts";
import { blend, bone, copyPose, mix, type Pose } from "./skeleton.ts";

// Match createJump's flight. The group already follows the ballistic arc.
export const flightSeconds = 0.72;

function ease(t: number) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

/**
 * Supply the last solved pose before takeoff and seconds since launch, including
 * recovery. On the ground, apply to the fresh gait before standOn solves the legs.
 */
export function jumpPose(pose: Pose, takeoff: Pose, seconds: number, pace: number) {
  const run = Math.min(1, Math.max(0, pace / 4));
  const landed = seconds - flightSeconds;
  const recovery = 0.41 - 0.12 * run;
  if (landed >= recovery) return;

  // Drive up off the left toes, gather the trailing heel, then reach down
  // with the right foot. Close the split to match the two landing plants.
  const drive = 1 - ease((seconds - 0.1) / 0.23);
  const gather = ease((seconds - 0.075) / 0.26) * (1 - ease((seconds - 0.39) / 0.31));
  const split = run * (1 - ease((seconds - 0.42) / 0.3));
  const plant = 0.06 * Math.min(2, Math.max(0, pace));
  const brace = ease((seconds - 0.42) / 0.3);
  const bottom = 0.105 - 0.03 * run;
  const load = ease(landed / bottom) * (1 - ease((landed - bottom) / (recovery - bottom)));
  const spread = 0.24 + 0.42 * gather + 0.23 * brace + 0.16 * load;
  const swing = 0.24 + 0.43 * drive + 0.18 * gather - 0.44 * load;
  const lean = 0.12 + 0.12 * run + 0.16 * gather + 0.26 * load;
  const target = shape({
    hips: [0, 0.93 + 0.027 * drive - 0.047 * gather - 0.022 * brace, 0],
    pelvis: [lean * 0.36, 0, 0],
    trunk: [lean * 0.64, 0.17 * split, 0],
    head: [-lean * 0.7, -0.14 * split, 0],
    feet: [
      { x: -0.1, z: -plant + split * 0.41 + 0.07 * gather, y: (0.12 + 0.13 * run) * gather, pitch: -0.58 * drive - 0.67 * gather },
      { x: 0.1, z: plant - split * 0.39 - 0.09 * gather, y: 0.05 * split + 0.19 * gather, pitch: -0.4 * drive + 0.12 * gather },
    ],
    hands: [
      { swing: swing + 0.48 * split, out: spread, bend: 0.55 + 0.38 * split },
      { swing: swing - 0.95 * split, out: spread, bend: 0.55 + 0.2 * split },
    ],
  });

  if (landed < 0) {
    if (seconds <= 0) copyPose(takeoff, pose);
    else if (seconds >= 0.115) copyPose(target, pose);
    else blend(takeoff, target, ease(seconds / 0.115), pose);
    return;
  }

  // Give the arms time to brake while the hips yield quickly. Leave the
  // lower body rotations to terrain IK and keep the gait's ground offset.
  const weight = 1 - ease(landed / recovery);
  for (let i = bone.pelvis; i < bone.thighL; i++) pose.turns[i] = mix(pose.turns[i], target.turns[i], weight);
  const contact = 1 - ease(landed / bottom);
  for (let i = 0; i < 3; i++) pose.pelvis[i] += (target.pelvis[i] - pose.pelvis[i]) * contact;
  pose.pelvis[1] -= (0.135 - 0.045 * run) * load;
  pose.pelvis[2] += 0.046 * load;
}
