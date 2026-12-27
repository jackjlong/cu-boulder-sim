import { leeds } from "../leeds/interior/index.ts";
import { folsomRooms } from "../stadium/folsomRooms.ts";
import type { Interior, Plan } from "./interior.ts";

/** Every building that can be entered. Add a building with one line. */
export const interiors: readonly Interior[] = [leeds, folsomRooms];

const within = ([west, east, north, south]: Plan, x: number, z: number) => x > west && x < east && z > north && z < south;
/** The name of the building or part of it that a point is inside of, if any. */
export function roomName(x: number, z: number) {
  const building = interiors.find(({ plan }) => plan.some((p) => within(p, x, z)));
  return building && (building.parts?.find(({ plan }) => within(plan, x, z))?.name ?? building.name);
}

const plans = interiors.flatMap(({ plan }) => plan);
/** True inside any building that can be entered. */
export const underRoof = (x: number, z: number) =>
  plans.some((plan) => within(plan, x, z));
