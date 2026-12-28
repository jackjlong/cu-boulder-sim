import type { Object3D } from "three";
import { bicycleSize, grip, handTurn, holdRail, shape, sit, stand, type Board, type Foot, type Hand } from "../people/postures.ts";
import { LEG, blend, bone, flip, mix, mul, place, reach, spin, turn, type Pose, type Quat } from "../people/skeleton.ts";
import { rock, type Legs } from "./bike.ts";
import { bars, column, soleTilt } from "./bikeModel.ts";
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

/** Pitch, then roll, as the ride and the student are turned once both face the same way. */
const tip = (pitch: number, roll: number): Quat => mul(turn(1, 0, 0, pitch), turn(0, 0, 1, roll));

/**
 * The shoes keep to the deck, or to the ground while one pushes or brakes, and the body balances over them.
 * The student is drawn about the middle of the deck with a tilt of its own (`pose` in index.ts), so each part is
 * turned from that tilt to the one it belongs to.
 */
export function onSkateboard(s: SkateState, still = false) {
  const push = still ? 0 : s.push;
  const brake = still ? 0 : s.brake;
  const off = push + (1 - push) * brake;
  const { tuck, clear } = s;
  // Reduced motion keeps the stance but not the swings of the upper body.
  const lead = still ? 0 : s.lead, load = still ? 0 : s.load, balance = still ? 0 : s.balance * s.manual;
  const kick = still ? 0 : s.kick, scoop = still ? 0 : s.scoop, wobble = still ? 0 : s.wobble;
  // The knees take up a bump, the pop and the height of the shoes, so the hips travel a smoother path than the board.
  const bump = Math.max(-0.04, Math.min(0.16, s.bump)) / (0.22 * LEG);
  const flex = 0.29 + 0.12 * Math.abs(s.steer) + 0.24 * load + 0.2 * brake + 0.41 * s.impact + 0.16 * s.manual;
  const bend = Math.min(1.55, flex + 0.7 * tuck + 0.35 * clear + bump);
  const fold = Math.min(1, bend);
  const spread = 0.42 + 0.38 * Math.abs(s.steer) + 0.72 * tuck + 0.3 * s.impact + 0.5 * s.manual + 1.5 * Math.abs(wobble);
  const pose = shape({
    hips: [-0.068 - 0.06 * s.steer + 0.08 * push - 0.03 * s.impact, 0.91, -0.14 * push - 0.05 * balance],
    straight: 0.98 - 0.22 * bend,
    pelvis: [0.09 + 0.16 * fold, -1.16 + 0.68 * push, -0.09 * push],
    // The shoulders open into a turn first, fold over a landing, counter a raised nose and wind against a scoop.
    trunk: [0.16 + 0.24 * fold + 0.1 * s.impact, 0.5 - 0.25 * push + 0.19 * s.steer + 0.34 * lead - 0.14 * scoop, 0.12 * push - 0.9 * s.tilt],
    head: [-0.2 - 0.26 * fold, 0.66 - 0.43 * push + 0.1 * s.steer + 0.22 * lead + 0.1 * scoop, -0.06],
    feet: [
      // The front foot flicks off the edge that sends the board round, forward and out.
      { x: -0.04 + 0.05 * clear - 0.07 * kick, y: 0.184 * clear, z: -0.214 - 0.06 * clear - 0.03 * Math.abs(kick), out: -0.96 + 0.74 * push, pitch: -0.18 * clear },
      { x: -0.044 + 0.27 * off + 0.05 * scoop, y: 0.035 * Math.sin(Math.PI * off) - skate.deck * off ** 3 + 0.15 * clear, z: 0.218 - 0.07 * push + (still ? 0 : 0.24 * s.sweep), out: 1.49 - 1.38 * off },
    ],
    knees: [[1, 0, -0.74], [1, 0, 0.22 - push]],
    hands: [
      { swing: 0.26 + 0.55 * push + 0.3 * lead + 0.35 * balance + 1.2 * wobble, out: spread, bend: 0.54, curl: 0.32 },
      { swing: -0.18 - 0.39 * push - 0.3 * lead + 0.35 * balance - 1.2 * wobble, out: spread + 0.12, bend: 0.41, curl: 0.3 },
    ],
  });

  const drawn = flip(tip(s.pitch + 0.35 * s.pop + s.tilt, s.lean * 0.65 + s.wobble * 0.5));
  const deck = mul(drawn, tip(s.pitch + s.pop + s.tilt, s.lean * 0.35 + s.wobble));
  const ground = mul(drawn, tip(s.pitch, 0));
  // Stand nearly upright on a hill and lean far enough into a carve to balance its force.
  const body = mul(drawn, tip(0.3 * s.slope + 0.35 * s.pop + s.tilt, s.lean * (still ? 0.65 : 0.95) + s.wobble * 0.2));
  const planted = place(pose);
  const legs = ([[bone.thighL, 0], [bone.thighR, off]] as const).map(([thigh, away]) => {
    const hold = mix(deck, ground, away);
    return { thigh, at: spin(hold, planted.at[thigh + 2]), turn: mul(hold, planted.turns[thigh + 2]) };
  });
  pose.pelvis = spin(body, pose.pelvis);
  pose.turns[bone.pelvis] = mul(body, pose.turns[bone.pelvis]);
  const placed = place(pose);
  // Sink the hips if a tilt has carried them out of reach of a shoe.
  let sink = 0;
  for (const { thigh, at } of legs) {
    const [x, y, z] = placed.at[thigh];
    sink = Math.max(sink, y - at[1] - Math.sqrt(Math.max(0, (0.985 * LEG) ** 2 - (x - at[0]) ** 2 - (z - at[2]) ** 2)));
  }
  pose.pelvis[1] -= sink;
  place(pose, placed);
  for (const { thigh, at, turn } of legs) reach(pose, placed, thigh, at, thigh === bone.thighL ? [1, 0, -0.74] : [1, 0, 0.22 - push], turn);
  return pose;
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

/**
 * On the bike, in the frame of the bike itself: origin on the ground under the pedals. `steer` is the turn of the bar in
 * radians, positive to the left. The rider sits, stands up to sprint, and puts a foot down at rest.
 */
export function onBike(s: Legs & { steer: number; speed: number; airborne?: boolean }) {
  const { crank, axle, pedals, saddle } = bicycleSize;
  const a = s.phase * Math.PI * 2,
    foot = tall(s.foot, 0, 1),
    up = Math.max(s.standing * (1 - foot), s.airborne ? 0.8 : 0),
    tuck = Math.min(1, Math.max(0, s.speed) / 12);
  const turned = turn(0, Math.cos(column.rake), Math.sin(column.rake), s.steer);
  const hand = (side: "left" | "right"): Hand => {
    const k = side === "left" ? -1 : 1;
    const [x, y, z] = spin(turned, [k * (bars.half + 0.01), bars.y + 0.045 - column.y, bars.z + 0.082 - column.z]);
    return { at: [x, column.y + y, column.z + z], elbow: [k * (0.75 + 0.2 * tuck), -1, 0.3], turn: mul(turned, handTurn(side, [-k * 0.12, -0.18, -1], [0, -1, -0.22])), curl: 1.25 };
  };
  const pedal = (k: number): Foot => {
    const w = a + (k > 0 ? Math.PI : 0);
    const pitch = soleTilt(w);
    // The ball of the foot is on the pedal, behind the tip of the shoe.
    const on = { x: k * 0.11, z: pedals + 0.055 - Math.sin(w) * crank, y: axle + Math.cos(w) * crank + 0.008 + 0.1 * Math.sin(pitch), pitch, out: 0.05 };
    // The left foot goes down beside the bike.
    if (k > 0 || !foot) return on;
    return { x: on.x - 0.12 * foot, z: on.z + (-0.02 - on.z) * foot, y: on.y + (0.016 - on.y) * foot, pitch: on.pitch * (1 - foot), out: 0.05 + 0.15 * foot };
  };
  const mixed = (sit: number, high: number, still: number) => (sit + (high - sit) * up) * (1 - foot) + still * foot;
  // Up on the pedals the bike rocks and the body stays over the wheels.
  const sway = rock({ ...s, foot: 0 }) * (1 - foot);
  return shape({
    hips: [mixed(0.008 * Math.sin(a), 1.05 * sway + 0.012 * Math.sin(a), -0.035), mixed(saddle.y + 0.088, 1.035 + 0.012 * Math.cos(2 * a), 0.925), mixed(saddle.z - 0.01, 0.0, -0.05)],
    pelvis: [mixed(0.28 + 0.12 * tuck, 0.5, 0.12), 0.1 * s.steer * (1 - foot), mixed(0.03 * Math.sin(a), sway, 0.04)],
    trunk: [mixed(0.24 + 0.14 * tuck, 0.3, 0.14), 0.3 * s.steer, mixed(-0.02 * Math.sin(a), -0.3 * sway, -0.08)],
    head: [mixed(-0.36 - 0.2 * tuck, -0.58, -0.14), 0.25 * s.steer, 0],
    feet: [pedal(-1), pedal(1)],
    knees: [[-0.06, 0.3, -1], [0.06, 0.3, -1]],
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

/** The M3's low bucket and 342 mm steering rim. The wheel tilts back 18°
 * from vertical. Keep both palms on the rim as the front wheels turn. */
export function driving(t: number, steer: number) {
  const pose = sit(t, { height: 0.225, back: 0.29, doing: "wheel", legs: "ahead" });
  const angle = steer * 1.65;
  for (const [side, k] of [["left", -1], ["right", 1]] as const) {
    const up = 0.171 * k * Math.sin(angle);
    const hand = mul(turn(0, 0.306, 0.952, angle), handTurn(side, [-k * 0.3, 0.25, -1], [-k * 0.35, -1, -0.3]));
    const [x, y, z] = spin(hand, [0.04 * k, -0.062, -0.006]);
    grip(pose, side, [0.171 * k * Math.cos(angle) - x, 0.572 + up * 0.952 - y, -0.221 - up * 0.306 - z],
      [k * 0.65, -1, 0.2], hand, 1.1);
  }
  return pose;
}

export type Flight = { x: number; y: number; z: number; yaw: number; pitch: number; lean: number; steer: number; thrust: number; /** 0 high up to 1 just over the ground. */ low?: number; /** A landing just made, 1 fading to 0. */ impact?: number; /** Knees bent for a takeoff, 0 to 1. */ load?: number };
/** The body swings about a point this far over the feet. */
export const PIVOT = 1.05;
const tall = (v: number, a: number, b: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Put a figure where its jetpack is. `y` is the height of the feet when the body hangs upright. Turn order is YXZ. */
export function hang(figure: Object3D, s: Flight) {
  figure.rotation.order = "YXZ";
  figure.rotation.set(s.pitch, s.yaw, s.lean);
  figure.updateMatrix();
  const { elements: m } = figure.matrix;
  figure.position.set(s.x - m[4] * PIVOT, s.y + PIVOT - m[5] * PIVOT, s.z - m[6] * PIVOT);
}

/** Hanging in the straps of a jetpack. `t` in seconds moves the limbs a little. Without thrust the wearer stands. */
export function onJetpack(t: number, s: Flight) {
  const { low = 0, impact = 0, load = 0 } = s;
  const flying = tall(s.thrust, 0.03, 0.2) * (1 - tall(load, 0, 0.75));
  const upright = stand(t);
  const bent = Math.max(impact, load);
  const settled = bent > 0.01 ? landed(upright, bent) : upright;
  if (flying === 0) return settled;
  // Head first at speed: legs together and straight, arms swept back. In a hover the legs hang and the arms balance.
  const dive = tall(-s.pitch, 0.18, 0.95),
    reared = tall(s.pitch, 0.08, 0.4);
  const reaching = low * (1 - dive);
  const sway = Math.sin(t * 1.7) * (1 - dive),
    kick = Math.sin(t * 1.1 + 1) * (1 - dive);
  const shake = 0.004 * Math.sin(t * 37) * s.thrust;
  const hands = [-1, 1].map((k): Hand => ({
    swing: 0.14 - 0.5 * dive + 0.2 * reared + 0.06 * reaching + 0.05 * sway * k,
    // The arm on the inside of a turn drops and the other one rises.
    out: 0.6 - 0.3 * dive + 0.2 * reaching + 0.3 * k * s.lean - 0.12 * k * s.steer * (1 - dive) + 0.03 * kick,
    bend: 0.52 - 0.3 * dive + 0.1 * reaching,
    across: 0.1,
    curl: 0.55 + 0.5 * dive,
  })) as [Hand, Hand];
  const fly = shape({
    hips: [0.012 * sway, 0.955 + shake, 0.01 + 0.02 * dive],
    pelvis: [-0.02 - 0.05 * dive + 0.1 * reared, -0.05 * s.steer, 0.03 * sway],
    trunk: [0.06 - 0.17 * dive + 0.12 * reared, -0.1 * s.steer, 0.16 * s.lean],
    // Eyes stay on what lies ahead.
    head: [0.04 - 0.62 * dive - 0.1 * reared, -0.24 * s.steer, -0.4 * s.lean],
    feet: [
      { x: -0.1 + 0.025 * dive, y: 0.07 - 0.16 * dive + 0.02 * reaching + 0.012 * kick, z: 0.1 - 0.02 * dive - 0.13 * reaching - 0.08 * reared, pitch: -0.75 - 0.35 * dive + 0.7 * reaching, out: 0.1 },
      { x: 0.1 - 0.025 * dive, y: 0.14 - 0.22 * dive - 0.08 * reaching - 0.012 * kick, z: 0.02 + 0.09 * dive - 0.06 * reaching - 0.14 * reared, pitch: -0.55 - 0.5 * dive + 0.5 * reaching, out: 0.12 },
    ],
    hands,
  });
  return flying < 1 ? blend(settled, fly, flying) : fly;
}
/** The knees take up a landing. */
function landed(upright: Pose, impact: number) {
  const crouch = shape({
    hips: [0, 0.93, 0.05],
    straight: 0.86,
    pelvis: [0.3, 0, 0],
    trunk: [0.32, 0, 0],
    head: [-0.3, 0, 0],
    feet: [{ x: -0.13, z: -0.09, out: 0.16 }, { x: 0.13, z: 0.06, out: 0.2 }],
    hands: [{ swing: 0.35, out: 0.55, bend: 0.6 }, { swing: 0.2, out: 0.6, bend: 0.55 }],
  });
  return blend(upright, crouch, Math.min(1, impact));
}
