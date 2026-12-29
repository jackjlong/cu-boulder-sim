import { followCamera, jumpFollow } from "./motion.ts";
import type { Elevation } from "./site.ts";
import { cameraCeiling } from "./sites.ts";

/** Clip both ends of the walking camera arm under porch roofs. Without a
 * ceiling a short arm rises above the player and can pass through a balcony. */
export function walkView(
  position: { x: number; z: number }, floor: number, jump: number, yaw: number,
  arm: number, tilt: number, clearance: number, fov: number, ground: Elevation,
) {
  const pose = followCamera(arm, tilt, clearance, fov);
  const x = position.x + Math.sin(yaw) * pose.back;
  const z = position.z + Math.cos(yaw) * pose.back;
  const lift = jumpFollow(pose.back, jump);
  const ceiling = Math.min(cameraCeiling(position.x, position.z), cameraCeiling(x, z));
  const up = Math.max(ground(x, z) + 0.45 - floor, Math.min(pose.up, ceiling - floor - lift));
  const correction = Math.atan2(pose.up, pose.back) - Math.atan2(up, pose.back);
  return { x, z, up: up + lift, pitch: pose.pitch + correction };
}
