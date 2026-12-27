import type { Object3D } from "three";
import { RUN } from "./motion.ts";

const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
const limit = (value: number) => Math.max(-1, Math.min(1, value));

/** Small visual offsets around the soles. The gait owns the underlying heading and foot placement. */
export function createTurn() {
  let x = 0, z = 0, heading = 0, pace = 0;
  let lead = 0, bank = 0, brake = 0, tracking = false;

  return function turn(body: Object3D, dt: number, speed: number, enabled: boolean) {
    const dx = body.position.x - x, dz = body.position.z - z;
    x = body.position.x;
    z = body.position.z;
    const yaw = body.rotation.y;
    const distanceSq = dx * dx + dz * dz;
    // Match the gait's teleport cutoff. Never carry momentum across a change of mode.
    if (!enabled || !tracking || distanceSq > 1 || (!speed && distanceSq > 1e-8)) {
      tracking = enabled;
      heading = yaw;
      pace = speed;
      lead = bank = brake = 0;
      return;
    }

    const moving = speed > 0.12 && distanceSq > 1e-8;
    const error = moving ? wrap(Math.atan2(-dx, -dz) - heading) : 0;
    heading = wrap(heading + error * (1 - Math.exp(-11 * dt)));
    // Lead into corners, but keep a tight pivot over the feet on a reversal.
    const effort = Math.min(1, speed / RUN);
    lead += (0.15 * limit(error * 1.6) - lead) * (1 - Math.exp(-22 * dt));
    bank += (0.055 * effort * limit(2 * Math.sin(error)) - bank) * (1 - Math.exp(-14 * dt));
    // A brief backward weight shift as the runner sheds speed, then settle upright.
    pace += (speed - pace) * (1 - Math.exp(-7 * dt));
    brake += (0.085 * Math.max(0, (pace - speed) / RUN) - brake) * (1 - Math.exp(-18 * dt));

    if (Math.abs(lead) + Math.abs(bank) + brake < 1e-5) return;
    // Tilt in the travel frame even when the camera is looking sideways.
    body.rotation.set(brake, heading, bank, "YXZ");
    body.rotateY(yaw - heading + lead);
  };
}
