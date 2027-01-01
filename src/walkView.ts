import { MathUtils } from "three";
import { cameraReach, followCamera, jumpFollow } from "./motion.ts";
import type { Elevation } from "./site.ts";
import { cameraCeiling, lowRoof } from "./sites.ts";

/** How far the lens goes beside the head, and the height of the shoulders that it swings about, as in a room. */
const ASIDE = 0.5, PIVOT = 1.52;

/** Room for the lens to the right of a place behind the student, or below zero to the left. It stays on one side until
 * the other has clearly more. */
export function createShoulder(world: Parameters<typeof cameraReach>[2]) {
  let side = 1;
  return (p: { x: number; z: number }, yaw: number) => {
    // From a little nearer than the lens, which already touches the wall behind and would find no way along it.
    const from = { x: p.x - Math.sin(yaw) * 0.15, z: p.z - Math.cos(yaw) * 0.15 };
    const room = (way: number) => cameraReach(from, yaw + (way * Math.PI) / 2, world, ASIDE);
    let free = room(side);
    if (free < 0.3) {
      const other = room(-side);
      if (other > free + 0.1) side = -side, free = other;
    }
    return side * free;
  };
}

/** Clip both ends of the walking camera arm under porch roofs. Without a
 * ceiling a short arm rises above the player and can pass through a balcony. Rides that fly pass no `roofs`. */
export function walkView(
  position: { x: number; z: number }, floor: number, jump: number, yaw: number,
  arm: number, tilt: number, clearance: number, fov: number, ground: Elevation,
  shoulder?: ReturnType<typeof createShoulder>, roofs?: Parameters<typeof cameraCeiling>[2],
) {
  const pose = followCamera(arm, tilt, clearance, fov);
  const { back } = pose;
  let x = position.x + Math.sin(yaw) * back;
  let z = position.z + Math.cos(yaw) * back;
  const lift = jumpFollow(back, jump);
  const ceiling = Math.min(cameraCeiling(position.x, position.z, roofs), cameraCeiling(x, z, roofs)) - floor;
  // Under a low roof there is no room to rise over the head as a wall closes in behind. The lens then slides along its
  // arm toward the shoulders and past one of them, as indoors. Either end counts from its own floor, so that nothing
  // changes on the steps in front of the door.
  const low = Math.max(lowRoof(position.x, position.z, ground(position.x, position.z), roofs), lowRoof(x, z, ground(x, z), roofs));
  let aside = 0;
  if (low) {
    const whole = followCamera(arm, tilt, arm, fov), close = 1 - MathUtils.smoothstep(back, 0.6, 1.9);
    aside = low * close && shoulder ? shoulder({ x, z }, yaw) * low * close : 0;
    pose.up = MathUtils.lerp(pose.up, PIVOT + (whole.up - PIVOT) * (back / whole.back) + Math.abs(aside) * 0.24, low);
    pose.pitch = MathUtils.lerp(pose.pitch, MathUtils.lerp(whole.pitch, tilt - 0.12, close), low);
    x += Math.cos(yaw) * aside;
    z -= Math.sin(yaw) * aside;
  }
  const up = Math.max(ground(x, z) + 0.45 - floor, Math.min(pose.up, ceiling - lift));
  const correction = Math.atan2(pose.up, back) - Math.atan2(up, back);
  return { x, z, up: up + lift, pitch: pose.pitch + correction };
}
