import { chapterRoom } from "./sigmaNu/index.ts";
import { roofCourts } from "./rec/roof.ts";
import { recCenterRooms } from "./rec/index.ts";
import { hellemsRooms } from "./hellems/index.ts";
import { c4c } from "./c4c/index.ts";
import { foodCourt } from "./foodCourt.ts";
import { norlinLibrary } from "./norlinLibrary.ts";
import { leeds } from "../leeds/interior/index.ts";
import { folsomRooms } from "../stadium/folsomRooms.ts";
import type { Interior, Plan } from "./interior.ts";

/** Every building that can be entered. Add a building with one line. */
export const interiors: readonly Interior[] = [leeds, folsomRooms, foodCourt, norlinLibrary, c4c, hellemsRooms, recCenterRooms, roofCourts, chapterRoom];

const within = ([west, east, north, south]: Plan, x: number, z: number) => x > west && x < east && z > north && z < south;
/** The name of the building or part of it that a point is inside of, if any. */
export function roomName(x: number, z: number) {
  const building = interiors.find(({ plan }) => plan.some((p) => within(p, x, z)));
  return building && (building.parts?.find(({ plan }) => within(plan, x, z))?.name ?? building.name);
}

/** Blades of grass lean this far, so none may stand closer to a room than this. */
const LEAN = 0.4;
const plans = interiors.flatMap(({ plan }) => plan.map(([w, e, n, s]): Plan => [w - LEAN, e + LEAN, n - LEAN, s + LEAN]));
/** True inside any building that can be entered, and right beside its rooms. */
export const underRoof = (x: number, z: number) =>
  plans.some((plan) => within(plan, x, z));
