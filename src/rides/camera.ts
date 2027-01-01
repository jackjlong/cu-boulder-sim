import { MathUtils, Quaternion, Vector3, type PerspectiveCamera } from "three";
import { cameraReach } from "../motion.ts";
import { createShoulder, walkView } from "../walkView.ts";
import type { Point } from "./route.ts";

// The follow camera for the boards and the bus. On the ground it frames the
// rider as the walk does. In the air it looks out for roofs instead of walls.

type Focus = Point & { y: number };
export interface RideView {
  focus: Focus;
  yaw: number;
  tilt: number;
  /** Length of the arm the player chose, and 0 to 1 for how fast the ride goes. */
  arm: number;
  pace: number;
  /** Height over the ground. */
  high: number;
  /** Stays on the ground and fits in under a porch, where the lens then keeps below the roof, as on foot. */
  low?: boolean;
  /** Inside the outline of a building with no roof, where only what is drawn is in the way. */
  open?: boolean;
  lean: number;
}
interface Surroundings {
  rings: Point[][];
  cameraRings: Point[][];
  nearTrunks: { x: number; z: number; r: number }[];
  elevationAt: (x: number, z: number) => number;
  topAt: (x: number, z: number, reach: number) => number;
}

/** How far back an arm can go before it meets a roof or a wall. It rises by `slope` for each metre. */
export function openReach({ x, y, z }: Focus, yaw: number, slope: number, arm: number, topAt: Surroundings["topAt"], from = 0) {
  for (let s = from + 0.4; s <= arm; s += 0.4)
    if (topAt(x + Math.sin(yaw) * s, z + Math.cos(yaw) * s, 0.5) > y + slope * s - 0.35) return Math.max(from, s - 0.8);
  return arm;
}

export function createRideCamera(world: Surroundings, reduced: { readonly matches: boolean }) {
  let yaw = 0,
    tilt = 0,
    y = 0,
    clearance = 8,
    above = false,
    slack = 0,
    fresh = true;
  const damp = (value: number, target: number, rate: number, dt: number) =>
    fresh || reduced.matches ? target : MathUtils.damp(value, target, rate, dt);
  const shoulder = createShoulder(world);
  const aim = new Quaternion(),
    up = new Vector3(0, 1, 0),
    side = new Vector3(1, 0, 0);

  return {
    /** Start again from where the next view is. */
    cut() {
      fresh = true;
    },
    follow(camera: PerspectiveCamera, dt: number, view: RideView) {
      yaw = damp(yaw, view.yaw, 27, dt);
      // From high up, look down on the roofs a little more.
      tilt = damp(tilt, view.tilt - 0.2 * MathUtils.smoothstep(view.high, 4, 24), 20, dt);
      y = damp(y, view.focus.y, 14, dt);
      const arm = view.arm * (reduced.matches ? 1 : 1 + 0.32 * view.pace);
      const slope = Math.tan(MathUtils.clamp(0.274 - tilt, -0.16, 1.22));
      const aloft = view.open || view.high > 2.2;
      const reach = aloft ? openReach({ ...view.focus, y: y + 1 }, yaw, slope, arm, world.topAt) : cameraReach(view.focus, yaw, world, arm);
      // A roof is kept at more distance than a wall. Come in gently where one takes over from the other, or the picture leaps.
      if (aloft !== above) slack = Math.max(0, clearance - reach);
      above = aloft;
      slack = damp(slack, 0, 7, dt);
      clearance = Math.min(reach + slack, damp(clearance, reach, 5, dt));
      fresh = false;
      const eye = walkView(view.focus, y, 0, yaw, arm, tilt, clearance, camera.fov, world.elevationAt, shoulder, view.low ? undefined : []);
      camera.position.set(eye.x, y + eye.up, eye.z);
      // A little lower than the walk, so the board shows above the hint.
      camera.rotation.set(eye.pitch - 0.045, yaw, reduced.matches ? 0 : view.lean * 0.14, "YXZ");
    },
    /** Through the rider's own eyes, tilting with the bus. */
    eyes(camera: PerspectiveCamera, at: Vector3, tiltOf: Quaternion, look: number, nod: number) {
      camera.position.copy(at);
      camera.quaternion.copy(tiltOf).multiply(aim.setFromAxisAngle(up, look)).multiply(aim.setFromAxisAngle(side, nod));
      fresh = true;
    },
    /** Round a whole bus. `clear` is how much of the arm lies inside it. */
    orbit(camera: PerspectiveCamera, dt: number, focus: Focus, heading: number, nod: number, arm: number) {
      yaw = damp(yaw, heading, 12, dt);
      const rise = MathUtils.clamp(0.24 - nod, -0.02, 1.2);
      y = damp(y, focus.y, 8, dt);
      const reach = openReach({ ...focus, y }, yaw, Math.tan(rise), arm * Math.cos(rise), world.topAt, 9.5) / Math.cos(rise);
      clearance = Math.min(reach, damp(clearance, reach, 3, dt));
      fresh = false;
      const back = clearance * Math.cos(rise);
      const x = focus.x + Math.sin(yaw) * back,
        z = focus.z + Math.cos(yaw) * back;
      const eye = Math.max(y + clearance * Math.sin(rise), world.elevationAt(x, z) + 0.6);
      camera.position.set(x, eye, z);
      camera.rotation.set(Math.atan2(y + 0.3 - eye, back), yaw, 0, "YXZ");
    },
  };
}
