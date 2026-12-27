import type { Extra } from "../../people/extras.ts";
import { sit, stand, talk } from "../../people/postures.ts";
import type { Tools } from "../interior.ts";
import { DESK, F, L1 } from "./plan.ts";

// A few people at rest. Who stands where is a guess. Each seat is one that lobby.ts or climb.ts puts there, so move them together.
const arc = (x: number, z: number, yaw: number, off: number, seed: number, doing: "talk" | "phone" | "rest"): Extra => {
  // On a curved bench: 2 m from the middle of its circle, looking at it.
  const a = Math.PI / 2 + off - yaw;
  const [dx, dz] = [Math.cos(a), Math.sin(a)];
  return { x: x + 1.98 * dx, y: F, z: z + 1.98 * dz, yaw: Math.atan2(dx, dz), seed, pose: (t) => sit(t, { height: 0.445, back: 0.16, doing, legs: seed % 2 ? "even" : "crossed" }) };
};
const staff = (degrees: number, seed: number): Extra => {
  const a = (degrees * Math.PI) / 180;
  return { x: DESK.x + 3.75 * Math.cos(a), y: F, z: DESK.z + 3.75 * Math.sin(a), yaw: Math.atan2(-Math.cos(a), -Math.sin(a)), seed, pose: (t) => stand(t, { look: 0.15 * Math.sin(t * 0.6) }) };
};
export const people: Extra[] = [
  staff(20, 1904),
  staff(-22, 2605),
  { x: 97.43, y: F, z: -102.95, yaw: -Math.PI / 2, seed: 10264, pose: (t) => sit(t, { height: 0.45, doing: "talk" }) },
  { x: 98.91, y: F, z: -102.95, yaw: Math.PI / 2, seed: 371, pose: (t) => sit(t, { height: 0.45, doing: "read" }) },
  arc(119.8, -172.6, 0.35, 0.2, 1203, "talk"),
  arc(119.8, -172.6, 0.35, -0.22, 834, "talk"),
  arc(119.8, -172.6, 1.95, 0, 540, "phone"),
  arc(119.8, -159.6, 3.6, 0.1, 10265, "rest"),
  { x: 117.6, y: L1, z: -190.6, yaw: -Math.PI / 2, seed: 611, pose: (t) => talk(t, { lively: 0.5 }) },
  { x: 116.7, y: L1, z: -190.9, yaw: Math.PI / 2, seed: 722, pose: (t) => stand(t, { hip: -1 }) },
];

export function createVisitors(createExtras: Tools["createExtras"]) {
  const cast = createExtras(people, { shadows: false });
  return {
    group: cast.group,
    /** They hold still for anyone who is not close to the building. */
    update({ x, z }: { x: number; z: number }, dt: number) {
      if (x > 70 && x < 145 && z > -230 && z < -70) cast.update(dt);
    },
  };
}
