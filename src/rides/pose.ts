import { grip, handTurn, holdRail, shape, sit, type Board, type Hand } from "../people/postures.ts";
import { mul, spin, turn } from "../people/skeleton.ts";
import { skate, type SkateState } from "./skateboard.ts";
import { footrest, grips } from "./scooterModel.ts";

// The poses of the people module, fitted to the board, the scooter and the bus.

/** Top of a bus seat over its floor, and the rail along the ceiling over the ground. */
export const seatHeight = 0.45,
  railHeight = 2.34;
/** Where the feet are centred on the scooter, behind the middle of its wheels. */
export const footing = 0.08;
const bar = { height: grips.y - footrest, ahead: footing - grips.z, half: grips.wide - 0.045 };
/** Feet across the board. `steer` runs from -1 at the left to 1. */
export function onBoard({ t = 0, steer = 0, crouch = 0.35, push = 0, regular = true }: Board = {}) {
  const c = Math.max(0, Math.min(1, crouch));
  const side = regular ? 1 : -1;
  const sway = 0.008 * Math.sin(2.6 * t) + 0.005 * Math.sin(1.1 * t);
  const spread = 0.37 + 0.33 * c + 0.28 * Math.abs(steer);
  // Sit back over the heels as the knees flex. The lead shoulder opens toward
  // travel and the arms balance each other as weight shifts along the deck.
  const lead = { swing: 0.18 + sway * 5, out: spread + 0.1 * push, bend: 0.48 + 0.2 * c, curl: 0.32 };
  const trail = { swing: -0.16 - sway * 5, out: spread + 0.12 - 0.1 * push, bend: 0.36 + 0.2 * c, curl: 0.3 };
  const front = { x: -0.034 * side, z: -0.245, out: -0.98 };
  const back = { x: -0.045 * side, z: 0.225, out: 1.52 };
  return shape({
    hips: [steer * 0.065 + sway - side * (0.035 + 0.095 * c), 0.91, -0.025 - 0.075 * push],
    straight: 0.974 - 0.19 * c,
    pelvis: [0.09 + 0.16 * c, -1.17 * side + 0.08 * steer, -0.06 * push * side],
    trunk: [0.13 + 0.22 * c + 0.12 * steer * side, 0.51 * side - 0.23 * steer, 0.09 * push * side],
    head: [-0.13 - 0.22 * c - 0.16 * steer * side, 0.66 * side - 0.11 * steer, -0.08 * side],
    feet: regular ? [front, back] : [back, front],
    knees: [[side, 0, regular ? -0.7 : 0.15], [side, 0, regular ? 0.15 : -0.7]],
    hands: regular ? [lead, trail] : [trail, lead],
  });
}

/** The right foot sweeps alongside the deck. Both feet lift clear for the flip. */
export function onSkateboard(s: SkateState, still = false) {
  const push = still ? 0 : s.push;
  const brake = still ? 0 : s.brake;
  const reach = push + (1 - push) * brake;
  const tuck = s.tuck;
  // Reduced motion keeps the stance but not the swings of the upper body.
  const lead = still ? 0 : s.lead, load = still ? 0 : s.load, balance = still ? 0 : s.balance * s.manual;
  const bend = 0.29 + 0.12 * Math.abs(s.steer) + 0.24 * load + 0.2 * brake + 0.41 * s.impact + 0.43 * tuck + 0.16 * s.manual;
  const spread = 0.42 + 0.38 * Math.abs(s.steer) + 0.72 * tuck + 0.3 * s.impact + 0.5 * s.manual;
  return shape({
    hips: [-0.068 - 0.06 * s.steer + 0.08 * push, 0.91, -0.14 * push - 0.05 * balance],
    straight: 0.98 - 0.22 * bend,
    pelvis: [0.09 + 0.16 * bend, -1.16 + 0.68 * push, -0.09 * push],
    // The shoulders open into a turn first, fold over a landing and counter a raised nose.
    trunk: [0.16 + 0.24 * bend + 0.1 * s.impact, 0.5 - 0.25 * push + 0.19 * s.steer + 0.34 * lead, 0.12 * push - 0.9 * s.tilt],
    head: [-0.2 - 0.26 * bend, 0.66 - 0.43 * push + 0.1 * s.steer + 0.22 * lead, -0.06],
    feet: [
      { x: -0.04 + 0.115 * tuck, y: 0.184 * tuck, z: -0.214 - 0.06 * tuck, out: -0.96 + 0.74 * push, pitch: -0.18 * tuck },
      { x: -0.044 + 0.27 * reach, y: 0.035 * Math.sin(Math.PI * reach) - skate.deck * reach ** 3 + 0.15 * tuck, z: 0.218 - 0.07 * push + (still ? 0 : 0.24 * s.sweep), out: 1.49 - 1.38 * reach },
    ],
    knees: [[1, 0, -0.74], [1, 0, 0.22 - push]],
    hands: [
      { swing: 0.26 + 0.55 * push + 0.3 * lead + 0.35 * balance, out: spread, bend: 0.54, curl: 0.32 },
      { swing: -0.18 - 0.39 * push - 0.3 * lead + 0.35 * balance, out: spread + 0.12, bend: 0.41, curl: 0.3 },
    ],
  });
}

/** `angle` is the turn of the bar in radians, positive to the left. */
export function onScooter(t: number, angle: number, crouch: number) {
  const c = Math.max(0, Math.min(1, crouch));
  // Rotate the wrist offset and palm together around the model's raked column.
  const rake = 0.2;
  const steering = turn(0, Math.cos(rake), Math.sin(rake), angle);
  function hand(side: "left" | "right"): Hand {
    const k = side === "left" ? -1 : 1;
    const [x, y, z] = spin(steering, [k * (bar.half + 0.01), 0.045, 0.075]);
    return {
      at: [x, bar.height + y, z - bar.ahead],
      elbow: [k * (0.7 + 0.3 * c), -1, 0.42],
      turn: mul(steering, handTurn(side, [-k * 0.18, -0.12, -1], [0, -1, -0.25])),
      curl: 1.25,
    };
  }
  // The hips follow the staggered stance while the shoulders follow the bars.
  return shape({
    hips: [-0.012 - 0.065 * angle + 0.006 * Math.sin(3 * t), 0.92, 0.025 + 0.095 * c],
    straight: 0.97 - 0.145 * c,
    pelvis: [0.08 + 0.18 * c, -0.33 - 0.1 * angle, 0],
    trunk: [0.12 + 0.19 * c, 0.33 + 0.68 * angle, -0.085 * angle],
    head: [-0.16 - 0.32 * c, 0.12 * angle, 0.05 * angle],
    feet: [{ x: -0.012, z: -0.145, out: 0.06 }, { x: 0.01, z: 0.145, out: 0.32 }],
    knees: [[-0.15, 0, -1], [0.45, 0, -1]],
    hands: [hand("left"), hand("right")],
  });
}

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
