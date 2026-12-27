import { handTurn, shape, shift } from "../people/postures.ts";
import { blend, type Pose } from "../people/skeleton.ts";

const ease = (t: number) => {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
};

// Both students aim just short of their shared midpoint to leave room for the knuckles.
export function dap(base: Pose, time: number, yaw: number, distance: number, rise: number) {
  const weight = ease(time / 0.38) * ease((1.65 - time) / 0.45);
  const reach = ease((time - 0.32) / 0.36) * ease((1.15 - time) / 0.32);
  const pose = shape({
    hips: [0, 0.93, -0.025 * reach], straight: 0.976,
    trunk: [0.12 * reach, 0.19 * reach, 0],
    head: [0.13 * Math.sin(5 * time), -0.15 * reach, 0],
    feet: [{ x: -0.15, z: 0.08 }, { x: 0.15, z: -0.08 }],
    hands: [
      { swing: -0.14, bend: 0.38 },
      { at: [0.23 * (1 - reach), 1.12 + (0.09 + rise / 2) * reach, -0.22 + (0.33 - distance / 2) * reach],
        elbow: [0.65, -1, 0.14], turn: handTurn("right", [0, 0, -1], [-1, 0, 0]), curl: 1.48 },
    ],
  });
  return blend(base, shift(pose, yaw), weight);
}
