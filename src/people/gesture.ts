import { grip, handTurn } from "./postures.ts";
import { blend, copyPose, type Pose } from "./skeleton.ts";

export type Gesture = "wave" | "cheer";
export const duration = 1.65;

export function gestureWeight(seconds: number) {
  const t = Math.max(0, Math.min(1, seconds / 0.32, (duration - seconds) / 0.38));
  return t * t * (3 - 2 * t);
}

/** Keep the walking pose underneath, including the other arm during a greeting. */
export function gesture(base: Pose, kind: Gesture, cycle: number, weight = 1) {
  const pose = copyPose(base);
  const beat = Math.sin(2 * Math.PI * cycle);
  const height = base.pelvis[1] - 0.955;
  if (kind === "wave") {
    grip(pose, "right", [0.39 + beat * 0.075, 1.64 + height, -0.21], [1, -0.8, 0.1],
      handTurn("right", [0.48 * beat, 1, 0], [0, 0, -1]), 0.04);
  } else {
    for (const k of [-1, 1]) {
      const side = k < 0 ? "left" : "right";
      grip(pose, side, [k * 0.4, 1.79 + height + 0.07 * beat, -0.13], [k, -0.4, 0.35],
        handTurn(side, [k * 0.15, 1, -0.1], [-k, 0, -0.4]), 1.1);
    }
  }
  return weight === 1 ? pose : blend(base, pose, weight);
}

type Position = { x: number; y: number; z: number };
type Walker = Position & { yaw: number; on: boolean; idle: number; clip: string };

/** Only the closest free walker who can see the greeting responds. */
export function respondent<T extends Walker>(people: T[], you: Position, facing: number,
  blocked: (x: number, z: number, radius: number) => boolean) {
  let closest = 8, reply: T | undefined;
  for (const p of people) {
    if (!p.on || !p.clip.startsWith("walk") || p.idle > 0.02 || Math.abs(you.y - p.y) > 1.2) continue;
    const dx = you.x - p.x, dz = you.z - p.z, distance = Math.hypot(dx, dz);
    if (distance < 0.6 || distance >= closest) continue;
    if (dx * Math.sin(facing) + dz * Math.cos(facing) < distance * 0.25) continue;
    if (-dx * Math.sin(p.yaw) - dz * Math.cos(p.yaw) < distance * 0.45) continue;
    let clear = true;
    for (let d = 0.15; d < distance; d += 0.15) {
      if (blocked(p.x + dx * d / distance, p.z + dz * d / distance, 0.08)) {
        clear = false;
        break;
      }
    }
    if (clear) {
      closest = distance;
      reply = p;
    }
  }
  return reply;
}
