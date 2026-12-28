import { westDoor } from "../../sigmaNuWalks.ts";
import type { P3 } from "../collider.ts";
import type { Hole } from "../build.ts";

// The lower level lies half under the ground, so its ceiling stays below the main floor at 10.23 m.
// The posts, the podium and its fireplace follow the chapter's photographs. No floor plan is known: the room's
// size, and the steps down from the west service door, are guesses that fit the outer walls.
export const FLOOR = 7.44, CEILING = 10.08;
export const ROOM = { w: -697.2, e: -684.3, n: -119.3, s: -110.3 };
export const DOOR = westDoor;
export const opening: Hole = [DOOR.z - 0.5, DOOR.z + 0.5, DOOR.y, DOOR.head];
/** The steps inside the door. */
export const WELL = { w: -700.2, e: ROOM.w, n: DOOR.z - 0.9, s: DOOR.z + 0.9, top: 10.78 };
export const STAGE = { x: -688.4, z: -114.8, step: 1.1 };
export const DESK = { w: -686.75, e: -686.05, z: STAGE.z, half: 3.3, high: 0.98 };
export const tables = [-117.45, -112.15].flatMap((z) => [-695, -692.35].map((x) => [x, z] as const));
export const TABLE = { long: 2.4, deep: 0.95 };

type Seat = { x: number; z: number; yaw: number };
/** Chairs on the aisle, turned to the show. */
export const audience: Seat[] = tables.flatMap(([x, z]) => {
  const side = z < STAGE.z ? 1 : -1;
  return [-0.6, 0.6].map((d) => ({ x: x + d, z: z + side * 0.92, yaw: -Math.PI / 2 - side * 0.22 }));
});
/** The free chairs, along the walls. */
export const spare: Seat[] = tables.flatMap(([x, z]) => {
  const side = z < STAGE.z ? 1 : -1;
  return [-0.7, 0, 0.7].map((d) => ({ x: x + d, z: z - side * 0.7, yaw: side > 0 ? Math.PI : 0 }));
});

const at = (x: number, z: number): P3 => [x, FLOOR, z];
const front = -689.55, behind = -687.35;
export const paths: P3[][] = [
  [[-701.05, DOOR.y, DOOR.z], [-699.4, DOOR.y, DOOR.z], at(-696.9, DOOR.z), at(front, DOOR.z)],
  // Round both ends of the show to the podium.
  [at(front, DOOR.z), at(front, -118.35), at(behind, -118.35), at(behind, DOOR.z)],
  [at(front, DOOR.z), at(front, -111.25), at(behind, -111.25), at(behind, DOOR.z)],
];
