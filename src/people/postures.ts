import { footTurn, gaitPose } from "./gait.ts";
import { ANKLE, blend, bone, flip, LEG, mul, newPlaced, newPose, place, reach, rest, spin, turn, type Pose, type Quat, type Vec } from "./skeleton.ts";

// Held poses: standing about, sitting, riding, holding on, kicking and cheering. Each call returns a fresh Pose, so poses can
// be blended or changed. Everything is in metres and radians around an origin the notes name, with the figure facing -z.

export type Foot = {
  x: number;
  z: number;
  /** Height of the ground or pedal under the foot. */
  y?: number;
  /** Toes out from straight ahead: positive points them outward. */
  out?: number;
  /** Toes up above 0, heel up below 0. */
  pitch?: number;
};
export type Hand =
  | { /** Where the wrist goes. */ at: Vec; /** Which way the elbow points. */ elbow?: Vec; /** World turn of the hand. */ turn?: Quat; curl?: number }
  | { /** Upper arm forward. */ swing: number; /** Upper arm away from the body. */ out?: number; /** Elbow bend. */ bend?: number; /** Turns the forearm in across the belly. */ across?: number; curl?: number };
export type Shape = {
  hips?: Vec;
  /** [lean forward, turn left, tip right] for hips, trunk and head. The head adds to the trunk. */
  pelvis?: Vec;
  trunk?: Vec;
  head?: Vec;
  feet: [Foot, Foot];
  hands: [Hand, Hand];
  /** Which way each knee points. */
  knees?: [Vec, Vec];
  shrug?: number;
  /** Raise or lower the hips until the straighter leg is this share of its full length. */
  straight?: number;
};

const lean = ([x, y, z]: Vec, share = 1): Quat => mul(turn(0, 1, 0, y * share), mul(turn(1, 0, 0, -x * share), turn(0, 0, 1, -z * share)));
const scratch = newPlaced();

/** Build a pose from where hips, feet and hands are. Left comes first in every pair. */
export function shape({ hips = [0, 0.93, 0], pelvis = [0, 0, 0], trunk = [0, 0, 0], head = [0, 0, 0], feet, hands, knees, shrug = 0, straight }: Shape): Pose {
  const pose = newPose();
  pose.pelvis = [...hips];
  pose.turns[bone.pelvis] = lean(pelvis);
  pose.turns[bone.spine] = lean(trunk, 0.45);
  pose.turns[bone.chest] = lean(trunk, 0.55);
  pose.turns[bone.neck] = lean(head, 0.4);
  pose.turns[bone.head] = lean(head, 0.6);
  for (const s of [0, 1]) {
    const k = s ? 1 : -1, clav = s ? bone.clavR : bone.clavL, arm = clav + 1, h = hands[s];
    pose.turns[clav] = turn(0, 0, 1, k * shrug);
    if ("swing" in h) {
      pose.turns[arm] = mul(turn(1, 0, 0, h.swing), turn(0, 0, 1, k * ((h.out ?? 0.12) - 0.61)));
      pose.turns[arm + 1] = mul(turn(0.57 * k, -0.82, 0, -k * (h.across ?? 0.25)), turn(1, 0, 0, h.bend ?? 0.25));
    }
    const curl = h.curl ?? 0.4;
    pose.turns[arm + 3] = turn(0, 0, 1, -k * curl);
    pose.turns[arm + 4] = turn(0, 1, 0, -k * curl * 0.35);
  }
  place(pose, scratch);
  if (straight) {
    let rise = 9;
    for (const s of [0, 1]) {
      const from = scratch.at[s ? bone.thighR : bone.thighL], foot = feet[s];
      const aside = Math.hypot(foot.x - from[0], foot.z + rest[bone.footL * 3 + 2] - from[2]);
      rise = Math.min(rise, (foot.y ?? 0) + ANKLE + Math.sqrt((LEG * straight) ** 2 - aside * aside) - from[1]);
    }
    pose.pelvis[1] += rise;
    place(pose, scratch);
  }
  for (const s of [0, 1]) {
    const k = s ? 1 : -1, foot = feet[s], thigh = s ? bone.thighR : bone.thighL;
    const pitch = foot.pitch ?? 0, y = (foot.y ?? 0) + ANKLE * Math.cos(pitch) + (pitch < 0 ? 0.125 * Math.sin(-pitch) : 0.056 * Math.sin(pitch));
    const goal: Vec = [foot.x, y, foot.z + rest[bone.footL * 3 + 2]];
    reach(pose, scratch, thigh, goal, knees?.[s] ?? [k * 0.2, 0.02, -1], footTurn(-k * (foot.out ?? 0.12), pitch));
    pose.turns[thigh + 3] = turn(1, 0, 0, Math.max(0, -pitch) * 0.8);
  }
  for (const s of [0, 1]) {
    const h = hands[s];
    if ("at" in h) grip(pose, s === 0 ? "left" : "right", h.at, h.elbow, h.turn);
  }
  return pose;
}

/** Move one hand of any pose to a place: a rail, a phone, a pocket. The wrist goes to `at`. */
export function grip(pose: Pose, side: "left" | "right", at: Vec, elbow?: Vec, handTurn?: Quat, curl?: number) {
  const k = side === "right" ? 1 : -1, arm = side === "right" ? bone.armR : bone.armL;
  place(pose, scratch);
  reach(pose, scratch, arm, at, elbow ?? [k * 0.45, -1, 0.35], handTurn);
  if (curl !== undefined) {
    pose.turns[arm + 3] = turn(0, 0, 1, -k * curl);
    pose.turns[arm + 4] = turn(0, 1, 0, -k * curl * 0.6);
  }
  return pose;
}
/** World turn for a hand whose fingers point along `along`, with the palm toward `palm`. */
export function handTurn(side: "left" | "right", along: Vec, palm: Vec): Quat {
  const k = side === "right" ? 1 : -1;
  const from = basis([0.0527 * k, -0.0775, -0.008], [-0.82 * k, -0.57, 0]), to = basis(along, palm);
  return mul(to, flip(from));
}
function basis(a: Vec, b: Vec): Quat {
  const al = Math.hypot(...a), x = a.map((v) => v / al) as Vec;
  const d = b[0] * x[0] + b[1] * x[1] + b[2] * x[2];
  let y = b.map((v, i) => v - x[i] * d) as Vec;
  const yl = Math.hypot(...y) || 1;
  y = y.map((v) => v / yl) as Vec;
  const z: Vec = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
  const m = [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]], t = m[0] + m[4] + m[8];
  let q: Quat;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(m[7] - m[5]) / s, (m[2] - m[6]) / s, (m[3] - m[1]) / s, s / 4]; }
  else if (m[0] > m[4] && m[0] > m[8]) { const s = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2; q = [s / 4, (m[1] + m[3]) / s, (m[2] + m[6]) / s, (m[7] - m[5]) / s]; }
  else if (m[4] > m[8]) { const s = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2; q = [(m[1] + m[3]) / s, s / 4, (m[5] + m[7]) / s, (m[2] - m[6]) / s]; }
  else { const s = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2; q = [(m[2] + m[6]) / s, (m[5] + m[7]) / s, s / 4, (m[3] - m[1]) / s]; }
  return q;
}
/** Turn a whole pose about the upright axis and move it. */
export function shift(pose: Pose, yaw: number, by: Vec = [0, 0, 0]): Pose {
  const q = turn(0, 1, 0, yaw);
  const p = spin(q, pose.pelvis);
  pose.pelvis = [p[0] + by[0], p[1] + by[1], p[2] + by[2]];
  pose.turns[bone.pelvis] = mul(q, pose.turns[bone.pelvis]);
  return pose;
}

const sin = (t: number, period: number, start = 0) => Math.sin((t / period + start) * Math.PI * 2);
const breath = (t: number) => 0.012 * sin(t, 4);

/** At ease. Origin: the ground between the feet. Weight rests on one leg and shifts slowly. `t` in seconds, loops every 16 s. */
export function stand(t = 0, { hip = 1, look = 0 } = {}): Pose {
  const sway = sin(t, 8), w = hip * (0.75 + 0.25 * sway);
  return shape({
    hips: [0.043 * w, 0.95, 0.006],
    straight: 0.996,
    pelvis: [-0.02, 0.05 * hip, -0.069 * w],
    trunk: [0.033 + breath(t), -0.07 * hip, 0.11 * w],
    head: [0.05 - breath(t), look + 0.1 * sin(t, 16, 0.2), -0.02 * w],
    feet: [{ x: -0.115, z: hip > 0 ? -0.085 : 0.02, out: 0.15 }, { x: 0.115, z: hip > 0 ? 0.02 : -0.085, out: 0.15 }],
    hands: [
      { swing: 0.02 * sway, out: 0.135, bend: 0.19, across: 0.15, curl: 0.09 },
      { swing: -0.04 - 0.02 * sway, out: 0.135, bend: 0.21, across: 0.15, curl: 0.12 },
    ],
  });
}
/** Talking in a group. Origin: the ground between the feet. Loops every 8 s. */
export function talk(t = 0, { hip = 1, lively = 1 } = {}): Pose {
  // One hand at a time comes up to make a point, palm half turned in, and sinks again. The other hangs.
  const rest = stand(t, { hip }), ease = (v: number) => { const c = Math.max(0, Math.min(1, v)); return c * c * (3 - 2 * c); };
  const right = ease(0.35 + sin(t, 8)) * Math.min(1, lively + 0.25), left = lively > 0.6 ? ease(-0.25 - sin(t, 8)) : 0;
  const beat = Math.max(right, left), small = sin(t, 1.6) * beat;
  const raised = stand(t, { hip });
  grip(raised, "right", [0.19 + 0.02 * small, 1.1 + 0.03 * small, -0.27], [0.6, -1, 0.35], handTurn("right", [-0.45, 0.5, -0.9], [-0.95, 0.35, 0.1]), 0.5);
  grip(raised, "left", [-0.2, 1.05 - 0.03 * small, -0.24], [-0.6, -1, 0.35], handTurn("left", [0.45, 0.4, -0.95], [0.95, 0.35, 0.1]), 0.5);
  const pose = blend(rest, raised, right), other = blend(rest, raised, left);
  for (const b of [bone.clavL, bone.armL, bone.foreL, bone.handL, bone.fingersL, bone.thumbL]) pose.turns[b] = other.turns[b];
  pose.turns[bone.head] = mul(pose.turns[bone.head], lean([0.06 * small, 0.12 * sin(t, 8, 0.3), 0.05 * beat]));
  return pose;
}
/** Looking at a phone. Origin: the ground between the feet. Loops every 16 s. */
export function phone(t = 0, { hip = -1 } = {}): Pose {
  const pose = stand(t, { hip });
  pose.turns[bone.neck] = lean([0.2, 0.02, 0]);
  pose.turns[bone.head] = lean([0.3, 0.04 + 0.03 * sin(t, 8), 0.03]);
  return grip(pose, "right", [0.075, 1.15 + 0.005 * sin(t, 4), -0.27], [0.5, -1, 0.3], handTurn("right", [-0.3, 0.75, -0.6], [-0.35, 0.35, 1]), 0.75);
}

export type Seat = { /** Height of the seat above the floor. */ height?: number; /** How far the back leans, 0 upright. */ back?: number; doing?: "rest" | "phone" | "read" | "talk" | "wheel"; legs?: "even" | "ahead" | "crossed" };
/**
 * Sitting on a bench, chair or bus seat. Origin: the floor straight below the hips. The seat's front edge should be 0.2 to 0.3 m ahead.
 * Loops every 16 s, and every 8 s for "talk". Hands stay clear of a table top 0.26 to 0.29 m over the seat with its edge 0.24 m ahead or more.
 */
export function sit(t = 0, { height = 0.45, back = 0.12, doing = "rest", legs = "even" }: Seat = {}): Pose {
  const wheel = doing === "wheel", talking = doing === "talk", reading = doing === "read", crossed = legs === "crossed";
  const ease = (v: number) => { const c = Math.max(0, Math.min(1, v)); return c * c * (3 - 2 * c); };
  // Up from `from`, held, and down again by `to`, in seconds of a loop. `soft` is how long each way takes.
  const during = (from: number, to: number, soft: number, loop = 16, at = t) => {
    const s = (((at - from) % loop) + loop) % loop;
    return Math.max(0, Math.min(1, s / soft, (to - from - s) / soft));
  };
  // Someone with crossed legs talks while a neighbour with both feet down listens.
  const said = crossed ? t + 2.3 : t, lift = talking ? during(0.2, 5, 1.5, 8, said) : 0, speaks = ease(lift);
  const nod = talking ? ease(during(5.5, 6.5, 0.5, 8, said)) + 0.6 * ease(during(6.6, 7.4, 0.4, 8, said)) : 0;
  const glance = reading ? ease(during(10.5, 13.5, 0.8)) : doing === "phone" ? ease(during(6, 8.6, 0.6)) : 0;
  // Weight goes slowly from one hip to the other. The trunk leans back over it, so the head stays about level.
  const w = wheel ? sin(t, 16) * 0.03 : talking ? 0.035 * sin(said, 8, 0.1) : 0.032 * sin(t, 16) + 0.012 * sin(t, 8, 0.3);
  const side = wheel ? 0 : -0.3 * w, engage = talking ? 0.05 * speaks + 0.02 * nod : -0.03 * glance;
  const forward = reading || doing === "phone" ? 0.16 : 0;
  // Feet stay flat unless the seat is too high for them.
  const hang = Math.max(0, height - 0.47), ahead = legs === "ahead" ? 0.62 : 0.46;
  const feet: [Foot, Foot] = [{ x: -0.13, z: -ahead + 0.02, y: hang, out: 0.18 }, { x: 0.13, z: -ahead - (legs === "ahead" ? 0.08 : 0.04), y: hang, out: 0.18, pitch: legs === "ahead" ? 0.2 : 0 }];
  let knees: [Vec, Vec] = [[-0.12, 0.8, -1], [0.12, 0.8, -1]];
  // The knee on top stays low enough for a table, and the foot passes to the left of its post.
  if (crossed) { feet[1] = { x: -0.14, z: -0.68, y: height - 0.24, out: -0.08, pitch: -0.45 }; knees = [[-0.1, 0.8, -1], [0.3, 1, -0.8]]; }
  let look: Vec = [0, 0.04 * sin(t, 8), 0];
  if (doing === "rest") look = [0.02 * sin(t, 8, 0.2), 0.24 * sin(t, 16, 0.1) + 0.08 * sin(t, 16 / 3, 0.4), 0.025 * sin(t, 16, 0.35)];
  // Eyes stay on whoever speaks. The speaker looks away for a moment and stresses a word here and there.
  if (talking) look = [0.09 * nod + 0.03 * speaks * sin(said, 1.6), 0.1 + 0.24 * ease(during(1, 3.4, 0.7, 8, said)), 0.07 * (1 - speaks) - 0.02];
  if (reading) look = [0.36 - 0.3 * glance, 0.045 * sin(t, 4) * (1 - glance) + 0.22 * glance, 0.02 * sin(t, 16, 0.3)];
  if (doing === "phone") look = [0.3 - 0.24 * glance, 0.04 * sin(t, 8) - 0.2 * glance, 0.02 * sin(t, 16, 0.3)];
  const lap = height + 0.17, pose = shape({
    hips: [side, height + 0.098, 0.0], pelvis: [-back - 0.06, 0, w * 0.5], trunk: [-back * 0.2 + 0.1 + forward + engage + breath(t), w, -w * (wheel ? 0.4 : 0.8)],
    head: [back * 0.9 + look[0] - engage * 0.6, look[1], look[2]],
    feet, knees, hands: [{ at: [-0.135, lap, -0.26], elbow: [-1, -0.4, 0.5], turn: handTurn("left", [0.15, -0.12, -1], [0, -1, 0]), curl: 0.35 }, { at: [0.135, lap, -0.25], elbow: [1, -0.4, 0.5], turn: handTurn("right", [-0.15, -0.12, -1], [0, -1, 0]), curl: 0.35 }],
  });
  const up = height + 0.42;
  if (doing === "phone") grip(pose, "right", [0.07, up + 0.006 * sin(t, 4) - 0.02 * glance, -0.29], [0.6, -1, 0.2], handTurn("right", [-0.3, 0.75, -0.6], [-0.35, 0.35, 1]), 0.75);
  if (reading) {
    const y = up - 0.025 + 0.005 * sin(t, 8);
    grip(pose, "right", [0.13, y, -0.3], [0.8, -1, 0.2], handTurn("right", [-0.35, 0.35, -1], [-0.6, 0.8, 0]), 0.6);
    grip(pose, "left", [-0.13, y, -0.3], [-0.8, -1, 0.2], handTurn("left", [0.35, 0.35, -1], [0.6, 0.8, 0]), 0.6);
  }
  if (talking) {
    // The hand slides back to the hip, rises beside the body and only then reaches out, so it goes round a table's edge.
    const aside = ease(lift / 0.4), rise = ease((lift - 0.25) / 0.5), out = ease((lift - 0.6) / 0.4), beat = out * sin(said, 1.6);
    const from: Vec = [0.135, lap, -0.25], mix = (a: number, b: number, c: number) => a + (b - a) * aside + (c - b) * out;
    grip(pose, "right", [mix(from[0], 0.27, 0.2), lap + 0.3 * rise + 0.025 * beat, mix(from[2], -0.03, -0.24)], [mix(1, 0.7, 0.6), -0.4 - 0.6 * rise, mix(0.5, 0.6, 0.3)],
      handTurn("right", [-0.15 - 0.15 * out, -0.12 + 1.1 * rise - 0.4 * out, -1 + 0.6 * rise - 0.3 * out], [-0.6 * rise, -1 + 1.3 * rise, -0.2 * rise * (1 - out)]), 0.35);
  }
  if (wheel) {
    grip(pose, "right", [0.2, up - 0.05, -0.42], [0.8, -1, 0.1], handTurn("right", [-0.25, 0.7, -0.6], [-0.5, 0, -1]), 1.1);
    grip(pose, "left", [-0.2, up - 0.05, -0.42], [-0.8, -1, 0.1], handTurn("left", [0.25, 0.7, -0.6], [0.5, 0, -1]), 1.1);
  }
  return pose;
}
/** Sitting on grass. Origin: the ground under the hips. Loops every 16 s. */
export function lawn(t = 0, { doing = "rest" as "rest" | "read" | "lounge" } = {}): Pose {
  if (doing === "lounge") {
    const pose = shape({
      hips: [0, 0.105, 0], pelvis: [-0.42, 0, 0], trunk: [-0.04 + breath(t), 0.04, 0], head: [0.34, 0.25 * sin(t, 16), 0],
      feet: [{ x: -0.1, z: -0.86, pitch: 0.95, out: 0.35 }, { x: 0.13, z: -0.58, out: 0.2 }], knees: [[-0.2, 1, -0.2], [0.15, 1, -0.3]],
      hands: [{ swing: 0 }, { swing: 0 }], shrug: 0.12,
    });
    grip(pose, "left", [-0.27, 0.05, 0.4], [-0.4, 0.2, 1], handTurn("left", [-0.4, -0.1, 1], [0, -1, 0]), 0.1);
    return grip(pose, "right", [0.27, 0.05, 0.4], [0.4, 0.2, 1], handTurn("right", [0.4, -0.1, 1], [0, -1, 0]), 0.1);
  }
  const read = doing === "read", pose = shape({
    hips: [0, 0.115, 0], pelvis: [0.02, 0, 0], trunk: [0.24 + breath(t), 0, 0], head: [read ? 0.4 : -0.1, read ? 0 : 0.35 * sin(t, 16), 0],
    feet: [{ x: 0.13, z: -0.3, y: 0.0, out: -1.0, pitch: -0.1 }, { x: -0.13, z: -0.38, y: 0.0, out: -1.0, pitch: -0.1 }], knees: [[-1, 0.45, -0.5], [1, 0.45, -0.5]],
    hands: [{ swing: 0.4 }, { swing: 0.4 }],
  });
  const y = read ? 0.3 : 0.245, x = read ? 0.12 : 0.27, z = read ? -0.32 : -0.24;
  grip(pose, "left", [-x, y, z], [-0.8, -0.5, 0.4], handTurn("left", [read ? 0.4 : -0.1, read ? 0.1 : -0.35, -1], [0.1, read ? 1 : -1, 0]), 0.45);
  return grip(pose, "right", [x, y, z], [0.8, -0.5, 0.4], handTurn("right", [read ? -0.4 : 0.1, read ? 0.1 : -0.35, -1], [-0.1, read ? 1 : -1, 0]), 0.45);
}

export type Board = { /** Seconds, for small balancing moves. */ t?: number; /** -1 hard left to 1 hard right. */ steer?: number; /** 0 standing tall to 1 deep. */ crouch?: number; /** -1 braking to 1 speeding up. */ push?: number; /** Left foot forward. */ regular?: boolean };
/** Riding a hoverboard or skateboard that travels toward -z. Origin: the top of the deck at its middle. The feet need 0.5 m of deck. */
export function hoverboard({ t = 0, steer = 0, crouch = 0.35, push = 0, regular = true }: Board = {}): Pose {
  const c = Math.max(0, Math.min(1, crouch)), sway = 0.02 * sin(t, 2.6) + 0.012 * sin(t, 1.1), tip = steer * 0.2;
  // Built facing +x-ward, sideways on the board, then turned: the front shoulder leads and the eyes look where the board goes.
  const yaw = regular ? -1.12 : 1.12, k = regular ? 1 : -1;
  const pose = shape({
    hips: [0.0, 0.905 - 0.2 * c, 0.05 + 0.05 * c], pelvis: [0.14 + 0.24 * c + tip * k, 0.12 * k, 0.03 * push * k],
    trunk: [0.12 + 0.18 * c + tip * k * 0.4 + sway, 0.32 * k, -0.06 * push * k], head: [-0.16 - 0.22 * c, 0.72 * k, 0.05 * k],
    feet: [{ x: -0.235, z: 0.0, out: 0.34 }, { x: 0.235, z: 0.0, out: 0.34 }], knees: [[-0.35, 0.1, -1], [0.35, 0.1, -1]],
    hands: [{ swing: 0.32 + 0.14 * c + sway * 4, out: 0.72 + 0.16 * Math.abs(steer) + 0.14 * c, bend: 0.62, curl: 0.3 }, { swing: 0.3 + 0.14 * c - sway * 4, out: 0.7 + 0.16 * Math.abs(steer) + 0.14 * c, bend: 0.66, curl: 0.3 }],
  });
  return shift(pose, yaw);
}
export type Bar = { t?: number; steer?: number; crouch?: number; /** Grips above the deck, ahead of the feet's middle, and half their distance apart. */ bar?: { height: number; ahead: number; half: number } };
/** Standing on a kick or electric scooter that travels toward -z. Origin: the top of the deck between the feet. */
export function scooter({ t = 0, steer = 0, crouch = 0, bar = { height: 0.94, ahead: 0.42, half: 0.23 } }: Bar = {}): Pose {
  const pose = shape({
    hips: [0.012 * sin(t, 3) + steer * 0.03, 0.925 - 0.16 * crouch, 0.05], pelvis: [0.07 + 0.2 * crouch, -0.22, 0], trunk: [0.09 + 0.2 * crouch, 0.2, steer * 0.07], head: [-0.06 - 0.3 * crouch, 0.02 - steer * 0.25, 0],
    feet: [{ x: -0.035, z: -0.17, out: 0.12 }, { x: 0.045, z: 0.17, out: 0.5 }], knees: [[-0.12, 0, -1], [0.35, 0, -1]], hands: [{ swing: 0.6 }, { swing: 0.6 }],
  });
  for (const k of [-1, 1]) {
    // The bar turns with the steering, so one grip comes back as the other goes out.
    const x = k * bar.half * Math.cos(steer * 0.35), z = -bar.ahead + k * bar.half * Math.sin(steer * 0.35), name = k < 0 ? "left" : "right";
    grip(pose, name, [x + k * 0.01, bar.height + 0.045, z + 0.075], [k * 0.8, -1, 0.4], handTurn(name, [-k * 0.18, -0.12, -1], [0, -1, -0.25]), 1.25);
  }
  return pose;
}
export type Rail = { t?: number; /** The point on the rail or pole the palm closes on. */ at?: Vec; side?: "left" | "right"; /** An upright pole instead of a level rail. */ upright?: boolean; /** Sideways push of the vehicle, in g. */ sway?: number };
/** Standing and holding a bus rail or pole. Origin: the floor between the feet. */
export function holdRail({ t = 0, at = [0.24, 1.78, -0.16], side = "right", upright = false, sway = 0 }: Rail = {}): Pose {
  const pose = stand(t, { hip: side === "right" ? 1 : -1 }), k = side === "right" ? 1 : -1;
  pose.pelvis[0] += sway * 0.12;
  pose.turns[bone.spine] = mul(pose.turns[bone.spine], turn(0, 0, 1, sway * 0.18));
  const high = at[1] > 1.5;
  const along: Vec = upright ? [-k * 0.5, 0.15, -1] : high ? [0, 0.55, -1] : [0, -0.2, -1], palm: Vec = upright ? [-k, 0, 0.5] : high ? [0, 0.6, 0.8] : [0, -1, 0];
  const l = Math.hypot(...along);
  // The palm is about 8 cm past the wrist.
  return grip(pose, side, at.map((v, i) => v - (along[i] / l) * 0.08) as Vec, high ? [k, -0.2, 0.25] : [k * 0.6, -1, 0.5], handTurn(side, along, palm), 1.25);
}

/** Seconds of the kick, and when the foot meets the ball. */
export const KICK = { length: 1.5, contact: 0.74 };
/**
 * A place kick with the right foot toward -z, `t` seconds in. Origin: the ground under the ball. It starts a stride and a half back
 * and to the left, plants beside the ball, swings through at `KICK.contact` and hops to a stop.
 */
export function kick(t: number): Pose {
  const keys: { t: number; s: Shape }[] = [
    { t: 0, s: { hips: [-0.42, 0.9, 1.16], pelvis: [0.12, -0.35, 0], trunk: [0.12, 0.1, 0], head: [0.3, 0.1, 0], feet: [{ x: -0.5, z: 1.32, out: 0, pitch: -0.4 }, { x: -0.36, z: 0.92, out: 0 }], hands: [{ swing: 0.35, bend: 0.5, out: 0.3 }, { swing: -0.4, bend: 0.4, out: 0.25 }] } },
    { t: 0.3, s: { hips: [-0.34, 0.86, 0.62], pelvis: [0.02, -0.45, 0.05], trunk: [0.06, 0.25, 0], head: [0.38, 0.12, 0], feet: [{ x: -0.3, z: 0.22, y: 0.09, pitch: 0.25, out: 0.1 }, { x: -0.34, z: 0.92, pitch: -0.65, out: 0 }], hands: [{ swing: 0.3, bend: 0.4, out: 0.8 }, { swing: -0.55, bend: 0.5, out: 0.4 }] } },
    { t: 0.46, s: { hips: [-0.24, 0.85, 0.3], pelvis: [-0.12, -0.6, 0.1], trunk: [0.0, 0.5, 0.05], head: [0.5, 0.15, 0], feet: [{ x: -0.27, z: 0.04, out: 0.05 }, { x: -0.06, z: 0.98, y: 0.36, pitch: -1.15, out: 0 }], hands: [{ swing: 0.2, bend: 0.35, out: 1.35 }, { swing: -0.75, bend: 0.6, out: 0.5 }] } },
    { t: 0.62, s: { hips: [-0.2, 0.86, 0.16], pelvis: [-0.16, -0.15, 0.12], trunk: [0.12, 0.1, 0.05], head: [0.55, 0, 0], feet: [{ x: -0.27, z: 0.04, out: 0.05 }, { x: 0.03, z: 0.42, y: 0.12, pitch: -1.0, out: 0.1 }], hands: [{ swing: 0.35, bend: 0.4, out: 1.1 }, { swing: -0.3, bend: 0.5, out: 0.5 }] } },
    { t: 0.74, s: { hips: [-0.18, 0.89, 0.08], pelvis: [-0.22, 0.15, 0.1], trunk: [0.3, -0.15, 0], head: [0.5, 0, 0], feet: [{ x: -0.27, z: 0.04, out: 0.05 }, { x: 0.02, z: 0.03, y: 0.05, pitch: -0.75, out: 0.15 }], hands: [{ swing: 0.75, bend: 0.4, out: 0.7 }, { swing: -0.1, bend: 0.5, out: 0.5 }] } },
    { t: 0.94, s: { hips: [-0.18, 0.93, -0.06], pelvis: [-0.4, 0.4, 0.05], trunk: [0.42, -0.4, 0], head: [0.1, 0, 0], feet: [{ x: -0.27, z: 0.02, out: 0.05, pitch: -0.45 }, { x: -0.1, z: -0.72, y: 0.72, pitch: 0.55, out: 0 }], hands: [{ swing: 1.15, bend: 0.5, out: 0.35 }, { swing: -0.55, bend: 0.4, out: 0.55 }] } },
    { t: 1.2, s: { hips: [-0.16, 0.89, -0.34], pelvis: [-0.06, 0.2, 0], trunk: [0.24, -0.15, 0], head: [-0.05, 0, 0], feet: [{ x: -0.26, z: 0.0, pitch: -0.75, out: 0 }, { x: -0.05, z: -0.66, y: 0.1, pitch: 0.15, out: 0.1 }], hands: [{ swing: 0.5, bend: 0.6, out: 0.4 }, { swing: -0.15, bend: 0.5, out: 0.4 }] } },
    { t: 1.5, s: { hips: [-0.13, 0.925, -0.56], pelvis: [0, 0.05, 0], trunk: [0.06, 0, 0], head: [-0.08, 0, 0], feet: [{ x: -0.25, z: -0.5, out: 0.15 }, { x: -0.02, z: -0.66, out: 0.15 }], hands: [{ swing: 0.12, bend: 0.35, out: 0.18 }, { swing: 0.1, bend: 0.35, out: 0.18 }] } },
  ];
  const c = Math.max(0, Math.min(KICK.length, t));
  let i = 0;
  while (i < keys.length - 2 && keys[i + 1].t < c) i++;
  // Numbers run through every key without stopping at any of them.
  const [p, a, b, n] = [keys[Math.max(0, i - 1)], keys[i], keys[i + 1], keys[Math.min(keys.length - 1, i + 2)]];
  const h = b.t - a.t, u = (c - a.t) / h, u2 = u * u, u3 = u2 * u;
  const run = (path: (s: Shape) => number) => {
    const [vp, va, vb, vn] = [p, a, b, n].map((key) => path(key.s));
    const ma = p === a ? 0 : ((vb - vp) / (b.t - p.t)) * h, mb = n === b ? 0 : ((vn - va) / (n.t - a.t)) * h;
    return (2 * u3 - 3 * u2 + 1) * va + (u3 - 2 * u2 + u) * ma + (3 * u2 - 2 * u3) * vb + (u3 - u2) * mb;
  };
  const vec = (get: (s: Shape) => Vec) => [0, 1, 2].map((k) => run((s) => get(s)[k])) as Vec;
  const foot = (k: 0 | 1): Foot => ({ x: run((s) => s.feet[k].x), z: run((s) => s.feet[k].z), y: Math.max(0, run((s) => s.feet[k].y ?? 0)), pitch: run((s) => s.feet[k].pitch ?? 0), out: run((s) => s.feet[k].out ?? 0) });
  type Swing = Extract<Hand, { swing: number }>;
  const arm = (k: 0 | 1): Hand => { const g = (s: Shape) => s.hands[k] as Swing; return { swing: run((s) => g(s).swing), bend: run((s) => g(s).bend ?? 0), out: run((s) => g(s).out ?? 0) }; };
  const planted = c > 0.46 && c < 0.8, left = foot(0);
  if (planted) Object.assign(left, { x: -0.27, z: 0.04, y: 0, pitch: Math.min(0, left.pitch ?? 0) * 0.3 });
  return shape({ hips: vec((s) => s.hips!), pelvis: vec((s) => s.pelvis!), trunk: vec((s) => s.trunk!), head: vec((s) => s.head!), feet: [left, foot(1)], hands: [arm(0), arm(1)] });
}

/** Cheering on your feet. Origin: the ground between the feet. Loops every 2 s, or 1 s for clapping. */
export function cheer(t = 0, { doing = "arms" as "arms" | "clap" | "fist" | "jump" } = {}): Pose {
  const beat = 0.5 + 0.5 * sin(t, 1), hop = doing === "jump" ? Math.max(0, sin(t, 1)) * 0.13 : 0, dip = doing === "jump" ? Math.max(0, -sin(t, 1)) * 0.07 : 0.012 * beat;
  const heel = hop > 0 ? -0.6 * Math.min(1, hop * 9) : 0;
  const pose = shape({
    hips: [0.01 * sin(t, 2), 0.946 + hop - dip, 0.02], pelvis: [0.02, 0, 0], trunk: [0.0 - 0.05 * beat, 0.05 * sin(t, 2), 0.03 * sin(t, 2)], head: [-0.12, 0.06 * sin(t, 2), 0],
    feet: [{ x: -0.13, z: 0, out: 0.2, y: hop, pitch: heel }, { x: 0.13, z: -0.02, out: 0.2, y: hop, pitch: heel }], hands: [{ swing: 0.3, bend: 0.5 }, { swing: 0.3, bend: 0.5 }], shrug: doing === "clap" ? 0 : 0.28,
  });
  if (doing === "clap") {
    const gap = 0.03 + 0.12 * beat;
    grip(pose, "left", [-gap, 1.24, -0.31], [-0.7, -1, 0.1], handTurn("left", [0.35, 0.6, -0.8], [1, 0, 0]), 0.15);
    return grip(pose, "right", [gap, 1.24, -0.31], [0.7, -1, 0.1], handTurn("right", [-0.35, 0.6, -0.8], [-1, 0, 0]), 0.15);
  }
  const y = 1.87 + hop + 0.06 * beat;
  if (doing !== "fist") grip(pose, "left", [-0.27 - 0.04 * beat, y, -0.1], [-1, -0.2, -0.2], handTurn("left", [-0.15, 1, -0.05], [0, 0.1, -1]), 0.2);
  return grip(pose, "right", [0.25 + 0.05 * beat, y + (doing === "fist" ? 0.04 : 0), -0.12], [1, -0.2, -0.2], handTurn("right", [0.12, 1, -0.05], [0, 0.1, -1]), doing === "fist" ? 1.5 : 0.2);
}

/** A bicycle that fits `cycle`, in metres. `pedals`, `rear` and `front` are where the crank and the wheels' axles are along z. */
export const bicycleSize = { wheel: 0.34, crank: 0.17, axle: 0.28, pedals: 0.1, rear: 0.55, front: -0.56, saddle: { y: 0.93, z: 0.2 }, grips: { y: 1.02, z: -0.5, half: 0.25 } };
/** Riding a bicycle toward -z. Origin: the ground under the pedals. `phase` 0 to 1 is one turn of the pedals. Matches `bicycleSize`. */
export function cycle(phase = 0, { steer = 0 } = {}): Pose {
  const { crank, axle, pedals, saddle, grips } = bicycleSize, a = phase * Math.PI * 2;
  const pedal = (k: number): Foot => { const w = a + (k > 0 ? Math.PI : 0); return { x: k * 0.105, z: -Math.sin(w) * crank + pedals, y: axle + Math.cos(w) * crank + 0.01, pitch: -0.18 - 0.14 * Math.sin(w), out: 0.03 }; };
  const pose = shape({
    hips: [0.008 * Math.sin(a), saddle.y + 0.085, saddle.z - 0.01], pelvis: [0.3, 0, 0.03 * Math.sin(a)], trunk: [0.3, 0, -0.02 * Math.sin(a)], head: [-0.42, -steer * 0.3, 0],
    feet: [pedal(-1), pedal(1)], knees: [[-0.04, 0.3, -1], [0.04, 0.3, -1]], hands: [{ swing: 0.6 }, { swing: 0.6 }],
  });
  for (const k of [-1, 1]) {
    const name = k < 0 ? "left" : "right";
    grip(pose, name, [k * grips.half, grips.y + 0.045, grips.z + 0.08], [k * 0.7, -1, 0.2], handTurn(name, [0, -0.15, -1], [0, -1, -0.2]), 1.2);
  }
  return pose;
}

/** Walking while looking at a phone, or with a hand on the bag's strap. */
export function walkHolding(phase: number, speed: number, what: "phone" | "strap"): Pose {
  const pose = gaitPose(phase, speed), bob = 0.012 * Math.cos(phase * Math.PI * 4);
  if (what === "strap") return grip(pose, "left", [-0.125, 1.2 + bob, -0.2], [-0.8, -1, 0.1], handTurn("left", [0.5, 0.8, -0.1], [0.2, -0.1, 1]), 0.9);
  pose.turns[bone.neck] = lean([0.18, 0, 0]);
  pose.turns[bone.head] = lean([0.26, 0, 0]);
  return grip(pose, "right", [0.08, 1.14 + bob, -0.29], [0.5, -1, 0.3], handTurn("right", [-0.3, 0.75, -0.6], [-0.35, 0.35, 1]), 0.75);
}
