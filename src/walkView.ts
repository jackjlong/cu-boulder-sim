import { MathUtils } from "three";
import { cameraReach, followCamera, jumpFollow } from "./motion.ts";
import type { Elevation } from "./site.ts";
import { cameraCeiling } from "./sites.ts";

/** How far the lens goes beside the head, and how high it is there. */
const ASIDE = 0.5, SHOULDER = 1.64;

/** Room for the lens to the right of a place behind the student, or below zero to the left. It stays on one side until
 * the other has clearly more. */
export function createShoulder(world: Parameters<typeof cameraReach>[2]) {
  let side = 1;
  return (p: { x: number; z: number }, yaw: number) => {
    const room = (way: number) => cameraReach(p, yaw + (way * Math.PI) / 2, world, ASIDE);
    let free = room(side);
    if (free < 0.3) {
      const other = room(-side);
      if (other > free + 0.1) side = -side, free = other;
    }
    return side * free;
  };
}

/** Clip both ends of the walking camera arm under porch roofs. Without a
 * ceiling a short arm rises above the player and can pass through a balcony. */
export function walkView(
  position: { x: number; z: number }, floor: number, jump: number, yaw: number,
  arm: number, tilt: number, clearance: number, fov: number, ground: Elevation,
  shoulder?: ReturnType<typeof createShoulder>,
) {
  const pose = followCamera(arm, tilt, clearance, fov);
  const x = position.x + Math.sin(yaw) * pose.back;
  const z = position.z + Math.cos(yaw) * pose.back;
  const lift = jumpFollow(pose.back, jump);
  const ceiling = Math.min(cameraCeiling(position.x, position.z), cameraCeiling(x, z));
  const up = Math.max(ground(x, z) + 0.45 - floor, Math.min(pose.up, ceiling - floor - lift));
  const correction = Math.atan2(pose.up, pose.back) - Math.atan2(up, pose.back);
  const eye = { x, z, up: up + lift, pitch: pose.pitch + correction };
  // With a wall behind and a low roof above, the lens would hang right over the hair. Look over a shoulder, as indoors.
  const tight = (1 - MathUtils.smoothstep(pose.back, 0.5, 1.4)) * (1 - MathUtils.smoothstep(ceiling - floor - SHOULDER, 1.1, 1.3));
  if (tight && shoulder) {
    const aside = shoulder(eye, yaw) * tight, part = Math.abs(aside) / ASIDE;
    eye.x += Math.cos(yaw) * aside;
    eye.z -= Math.sin(yaw) * aside;
    eye.up = MathUtils.lerp(eye.up, Math.min(eye.up, SHOULDER + jump), part);
    eye.pitch = MathUtils.lerp(eye.pitch, tilt - 0.12, part);
  }
  return eye;
}
