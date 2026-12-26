import { grip, handTurn, holdRail, hoverboard, scooter as standOnScooter, sit } from "../people/postures.ts";
import { footrest, grips } from "./scooterModel.ts";

// The poses of the people module, fitted to the board, the scooter and the bus.

/** Top of a bus seat over its floor, and the rail along the ceiling over the ground. */
export const seatHeight = 0.45,
  railHeight = 2.34;
/** Where the feet are centred on the scooter, behind the middle of its wheels. */
export const footing = 0.08;
const bar = { height: grips.y - footrest, ahead: footing - grips.z, half: grips.wide - 0.045 };
/** The pose turns the bar by this much for a whole unit of steering. */
const TURN = 0.35;

/** Feet across the board. `steer` runs from -1 at the left to 1. */
export const onBoard = hoverboard;
/** `angle` is the turn of the bar in radians, positive to the left. */
export const onScooter = (t: number, angle: number, crouch: number) => standOnScooter({ t, steer: -angle / TURN, crouch, bar });

/** Passengers rest, look at a phone or read. */
export const onSeat =
  (who = 0) =>
  (t: number) =>
    sit(t, { height: seatHeight, doing: (["rest", "phone", "read", "rest", "phone"] as const)[who % 5], legs: who % 3 === 1 ? "ahead" : "even" });

/** Standing in the aisle with a hand on the ceiling rail. `sway` is the sideways push of the bus in g. */
export const atRail = (t: number, floor: number, sway: number) => holdRail({ t, at: [0.45, railHeight - floor, -0.08], sway });

/** The driver, with both palms on the rim of this bus's wheel. */
export function atWheel(t: number) {
  const pose = sit(t, { height: 0.49, back: 0.1, doing: "wheel" });
  for (const [side, k] of [["left", -1], ["right", 1]] as const)
    grip(pose, side, [k * 0.235, 0.79, -0.44], [k * 0.8, -1, 0.1], handTurn(side, [-k * 0.3, 0.25, -1], [-k * 0.35, -1, -0.3]), 1.1);
  return pose;
}
