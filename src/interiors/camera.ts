import { MathUtils, Vector3 } from "three";
import { followCamera } from "../motion.ts";

/** Longest arm indoors, in metres. The close view uses less. */
export const ROOM_CHASE = 3.5;
/** The ball that must fit wherever the camera goes. It covers the corners of the near plane. */
const LENS = 0.17;
/** The arm swings about this point, near the shoulders. */
const PIVOT = 1.52;

type Sweeper = {
  sweep(from: Vector3, to: Vector3, radius: number): number;
};

/** The third person camera inside a building. It keeps the outdoor pose and slides along its arm toward the shoulders
 * when something is in the way. Where there is no room behind, it looks over one shoulder. */
export function createRoomCamera() {
  const pivot = new Vector3();
  const tip = new Vector3();
  const aside = new Vector3();
  let arm = 0;
  let side = 1;
  let shoulder = 0;
  let fresh = true;

  return {
    /** Forget the last pose, after a jump on the map or while outdoors. */
    reset() {
      fresh = true;
    },
    /** Place `eye` and return its pitch. `groundY` is the smoothed floor height, and `lift` the height of a jump. */
    place(
      eye: Vector3,
      rooms: Sweeper,
      feet: { x: number; z: number },
      groundY: number,
      lift: number,
      yaw: number,
      tilt: number,
      distance: number,
      fov: number,
      dt: number,
    ) {
      const { back, up, pitch } = followCamera(distance, tilt, distance, fov);
      const sin = Math.sin(yaw);
      const cos = Math.cos(yaw);
      pivot.set(feet.x, groundY + lift * 0.8 + PIVOT, feet.z);
      tip.set(feet.x + sin * back, groundY + lift * 0.8 + up, feet.z + cos * back);
      const full = pivot.distanceTo(tip);
      let free = rooms.sweep(pivot, tip, LENS) * full;
      // A jump can raise a clear arm into the lintel and pull the lens
      // abruptly to the player's back. Keep the highest clear sweep below it.
      if (lift > 0 && free < full) {
        const sweepAt = (rise: number) => {
          pivot.y = groundY + PIVOT + rise;
          tip.y = groundY + up + rise;
          return rooms.sweep(pivot, tip, LENS);
        };
        let low = 0, high = lift * 0.8;
        if (sweepAt(0) === 1) {
          for (let i = 0; i < 6; i++) {
            const mid = (low + high) / 2;
            if (sweepAt(mid) === 1) low = mid;
            else high = mid;
          }
          free = full;
        } else low = high;
        pivot.y = groundY + PIVOT + low;
        tip.y = groundY + up + low;
      }
      // In at once, out gently.
      arm = fresh ? free : Math.min(free, MathUtils.damp(arm, free, 5, dt));
      eye.lerpVectors(pivot, tip, arm / full);

      // Slide to a shoulder as the arm gets short, so the head never fills the picture.
      const tight = 1 - MathUtils.smoothstep(arm, 0.5, 1.35);
      const room = (way: number) => {
        aside.set(eye.x + cos * way * 0.5, eye.y + 0.12, eye.z - sin * way * 0.5);
        // A little smaller than the ball of the arm, which already touches the wall behind and would find no way along it.
        return rooms.sweep(eye, aside, LENS - 0.02) * 0.5;
      };
      let gap = 0;
      if (tight > 0) {
        gap = room(side);
        if (gap < 0.3) {
          const other = room(-side);
          if (other > gap + 0.1) {
            side = -side;
            gap = other;
            shoulder = 0;
          }
        }
      }
      const want = Math.min(gap, 0.5 * tight);
      shoulder = fresh ? want : Math.min(gap, MathUtils.damp(shoulder, want, 9, dt));
      eye.x += cos * side * shoulder;
      eye.z -= sin * side * shoulder;
      eye.y += shoulder * 0.24;
      fresh = false;
      return MathUtils.lerp(pitch, tilt - 0.12, tight);
    },
    /** Length of the arm now, for hiding the student when the lens is at their back. */
    get arm() {
      return arm;
    },
  };
}
