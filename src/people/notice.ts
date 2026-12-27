import { bone, copyPose, mul, turn, type Pose } from "./skeleton.ts";

// What people outdoors pay attention to: who comes toward them, the corner ahead and the friend they talk with. No three.js here.

/** How far a head turns to look aside, and how far the eyes go beyond that, in radians. */
export const HEAD = 0.55, EYES = 0.39;
/** Seconds a head takes to turn or come back. */
export const HEAD_TIME = 0.38;

export const ease = (v: number) => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t); };
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** The same number from 0 to 1 every time for one pair of whole numbers. */
export function chance(a: number, b: number) {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x3c6ef372, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 13), 0x297a2d39);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** The same stride with the head turned to one side: -1 left, 1 right. Arms and legs stay as they were. */
export function lookAside(base: Pose, side: number): Pose {
  const pose = copyPose(base);
  pose.turns[bone.neck] = mul(turn(0, 1, 0, -side * HEAD * 0.4), pose.turns[bone.neck]);
  pose.turns[bone.head] = mul(turn(0, 1, 0, -side * HEAD * 0.6), pose.turns[bone.head]);
  return pose;
}
/** Eyes up from a phone, which stays in the hand. `level` is the same moment of a plain walk. */
export function lookUp(base: Pose, level: Pose): Pose {
  const pose = copyPose(base);
  for (const b of [bone.neck, bone.head]) pose.turns[b] = [...level.turns[b]];
  return pose;
}

type Place = { x: number; z: number };
export type Notice = {
  /** Which way the head is turned, and how far, 0 to 1. */
  side: -1 | 0 | 1; turned: number;
  /** Where the eyes point within the head, -1 left to 1 right. */
  gaze: number;
  /** Whom they glance at, and until when. */
  who: Place | null; until: number;
  /** Whom they last came across, and whether they have noticed the player this time. */
  met: Place | null; seen: boolean; count: number;
};
export const unaware = (): Notice => ({ side: 0, turned: 0, gaze: 0, who: null, until: 0, met: null, seen: false, count: 0 });

export type Scene = {
  time: number; dt: number;
  x: number; z: number; yaw: number;
  /** A number of their own, for habits. */
  own: number;
  /** The player, and the next person coming the other way. */
  you: Place; met: Place | null;
  /** The turn of the walk just ahead, in radians, positive to the right. */
  bend: number;
  /** The side a friend is on, when they are looking at them. */
  friend: -1 | 0 | 1;
  /** Keep the head ahead: they stop, or are about to wave. */
  ahead: boolean;
  /** A phone in hand: the head comes up instead of turning. */
  phone: boolean;
};

/** Radians from straight ahead to a place, positive to the right. */
export const bearing = (x: number, z: number, yaw: number, to: Place) => {
  const c = Math.cos(yaw), s = Math.sin(yaw), dx = to.x - x, dz = to.z - z;
  return Math.atan2(dx * c - dz * s, -dx * s - dz * c);
};

/** One step of someone's attention. They glance at whoever comes near and then look on, rather than stare. */
export function attend(n: Notice, s: Scene) {
  const near = Math.hypot(s.you.x - s.x, s.you.z - s.z), front = bearing(s.x, s.z, s.yaw, s.you);
  if (near > 9) n.seen = false;
  if (!n.seen && near < 6 && Math.abs(front) < 1.2) {
    n.seen = true;
    n.who = s.you;
    n.until = s.time + 1.1 + 0.7 * chance(s.own, 7);
  }
  if (s.met && s.met !== n.met) {
    n.count++;
    if (s.time > n.until && chance(s.own, n.count) < 0.45) { n.who = s.met; n.until = s.time + 0.8 + 0.5 * chance(n.count, s.own); }
  }
  n.met = s.met ?? n.met;
  let to = 0, looks = false;
  if (n.who && s.time < n.until) {
    to = bearing(s.x, s.z, s.yaw, n.who);
    looks = Math.abs(to) < 1.4 && Math.hypot(n.who.x - s.x, n.who.z - s.z) < 8;
  }
  // Someone right in front of them is always looked at.
  if (!looks && near < 1.8 && Math.abs(front) < 1) { to = front; looks = true; }
  if (!looks) n.who = null;
  if (!looks && Math.abs(s.bend) > 0.5) { to = clamp(s.bend, -1, 1); looks = true; }
  if (!looks && s.friend) { to = s.friend * 1.2; looks = true; }
  const goal = !looks || s.ahead ? 0 : s.phone ? 1 : Math.abs(to) > (n.side ? 0.22 : 0.34) ? (to > 0 ? 1 : -1) : 0;
  // The head comes back to the front before it goes to the other side.
  if (n.side !== goal) {
    n.turned = Math.max(0, n.turned - s.dt / HEAD_TIME);
    if (!n.turned) n.side = goal;
  } else if (goal) n.turned = Math.min(1, n.turned + s.dt / HEAD_TIME);
  const eyes = looks ? clamp((to - (s.phone ? 0 : n.side * ease(n.turned) * HEAD)) / EYES, -1, 1) : 0;
  n.gaze += (eyes - n.gaze) * (1 - Math.exp(-s.dt * 8));
}

/** Which of two friends on a walk speaks, or -1 while neither does. `pair` is the same for both. */
export const strollSpeaker = (time: number, pair: number) => { const c = chance(Math.floor(time / 4.7 + chance(pair, 1)), pair); return c < 0.18 ? -1 : c < 0.59 ? 0 : 1; };
/** Whether friend `who` looks at the other now. Listeners do so more than the one who speaks. */
export const strollLook = (time: number, pair: number, who: 0 | 1) => {
  const speaker = strollSpeaker(time, pair), often = speaker < 0 ? 0.12 : speaker === who ? 0.3 : 0.55;
  return chance(Math.floor(time / 1.9 + chance(pair, 2 + who)), pair * 2 + who) < often;
};

/** Seconds of a turn to speak, and where in the 8 s talking loops both hands are down, so turns start and end there. */
export const TURN = 8, HANDS_DOWN = 7.6;
/** Who speaks in turn number `n` of a group that stands together. Always one of them, and rarely the same one three times. */
export function speaker(n: number, group: number, many: number) {
  if (many < 2) return -1;
  const pick = (k: number) => Math.min(many - 1, Math.floor(chance(k, group) * many)), now = pick(n);
  return now === pick(n - 1) && chance(n, group + 1) < 0.75 ? (now + 1) % many : now;
}
/** How much of the talking pose someone shows at `t` seconds of their own loop: 0 listening, 1 speaking. */
export function speaking(t: number, who: number, group: number, many: number) {
  const at = (t - HANDS_DOWN) / TURN, n = Math.floor(at), now = speaker(n, group, many) === who, before = speaker(n - 1, group, many) === who;
  if (now === before) return now ? 1 : 0;
  const w = ease(((at - n) * TURN) / 0.5);
  return now ? w : 1 - w;
}
