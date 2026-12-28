import type { CampusWorld } from "../campus.ts";
import { BOARD_IN, COURT, F, GYM } from "../interiors/rec/plan.ts";
import { ringSet } from "../rings.ts";
import { BOARD, type Arena, type Hoop } from "./ball.ts";
import type { Floor } from "./sound.ts";

// Where there is a goal to play at: six in the upper gym of the Rec, and one that can be called up on level ground outdoors.

export type Court = Arena & { floorKind: Floor };

const walls = [GYM.w, GYM.e, GYM.n, GYM.s] as const;
export const gymCourts: readonly Court[] = COURT.x.flatMap((x) =>
  [-1, 1].map((d) => ({
    hoop: { x, z: COURT.z + d * (COURT.long - BOARD_IN + BOARD.z), floor: F, yaw: d < 0 ? 0 : Math.PI },
    ground: () => F, spring: 0.82, walls, floorKind: "wood" as const,
  })),
);
export const inGym = ({ x, y, z }: { x: number; y: number; z: number }, more = 0) =>
  x > GYM.w - more && x < GYM.e + more && z > GYM.n - more && z < GYM.s + more && Math.abs(y - F) < 2.5;

/** From the free throw line to the middle of the ring, and to the back of the goal's foot. */
const AHEAD = 4.19, BACK = 6.3;

/** A goal in front of somebody who stands at a place and looks along `yaw`, or nothing where the ground is not level and open. */
export function callUp(world: CampusWorld, indoors: (x: number, z: number) => unknown, { x, y, z }: { x: number; y: number; z: number }, yaw: number): Court | undefined {
  const c = Math.cos(yaw), s = Math.sin(yaw), blocked = ringSet(world.rings);
  const at = (f: number, side: number) => [x + side * c - f * s, z - side * s - f * c] as const;
  for (const tree of world.trunks) {
    const dx = tree.x - x, dz = tree.z - z, f = -dx * s - dz * c;
    if (f > -0.4 && f < BACK && Math.abs(dx * c - dz * s) < tree.r + 1) return;
  }
  const [hx, hz] = at(AHEAD, 0), floor = world.elevationAt(hx, hz);
  if (Math.abs(floor - y) > 0.18) return;
  for (let f = 0; f <= BACK; f += 0.3) for (const side of [-0.7, 0, 0.7]) {
    const [a, b] = at(f, side), high = Math.abs(world.elevationAt(a, b) - floor);
    if (high > (f > 5 ? 0.09 : 0.2) || blocked(a, b, 0.18) || indoors(a, b) || world.treadAt(a, b) !== null) return;
  }
  return goalAt(world, { x: hx, z: hz, floor, yaw });
}
/** The court round a goal outdoors. */
export function goalAt(world: CampusWorld, hoop: Hoop): Court {
  const lawn = world.turf(hoop.x, hoop.z) > 0.3;
  return { hoop, ground: world.elevationAt, spring: lawn ? 0.55 : 0.78, floorKind: lawn ? "grass" : "stone" };
}
