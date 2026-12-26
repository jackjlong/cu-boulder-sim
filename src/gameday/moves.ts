import { gaitPose, stanceAt, strideAt } from "../people/gait.ts";
import { cheer, grip, handTurn, kick, KICK, phone, shape, shift, stand, talk } from "../people/postures.ts";
import { blend, bone, mul, turn, type Pose, type Vec } from "../people/skeleton.ts";

// Poses of game day: players who warm up, officials, the band and the cheer squad. Everyone faces -z.

const ease = (v: number) => { const c = Math.max(0, Math.min(1, v)); return c * c * (3 - 2 * c); };
const wave = (part: number, start = 0) => Math.sin((part + start) * Math.PI * 2);
/** A path through values at given times, eased between them. */
function through<T extends number | Vec>(t: number, keys: readonly (readonly [number, T])[]): T {
  let i = 0;
  while (i < keys.length - 2 && keys[i + 1][0] <= t) i++;
  const [[t0, a], [t1, b]] = [keys[i], keys[i + 1]], k = ease((t - t0) / (t1 - t0));
  if (typeof a === "number") return (a + ((b as number) - a) * k) as T;
  return (a as Vec).map((v, j) => v + ((b as Vec)[j] - v) * k) as T;
}

/** Hands on hips, watching. */
export function watch(t = 0, hip = 1): Pose {
  const pose = stand(t, { hip });
  grip(pose, "left", [-0.215, 1.03, 0.0], [-1, 0, 0.35], handTurn("left", [0.75, -0.45, -0.45], [1, 0.2, 0.4]), 0.5);
  return grip(pose, "right", [0.215, 1.03, 0.0], [1, 0, 0.35], handTurn("right", [-0.75, -0.45, -0.45], [-1, 0.2, 0.4]), 0.5);
}
/** Down on one knee. */
export function kneel(t = 0): Pose {
  const pose = shape({
    hips: [0.02, 0.52, 0.06], pelvis: [0.02, 0.05, 0], trunk: [0.12 + 0.012 * wave(t / 4), 0, 0], head: [-0.08, 0.25 * wave(t / 16), 0],
    feet: [{ x: -0.13, z: -0.34, out: 0.1 }, { x: 0.12, z: 0.5, pitch: -1.15 }], knees: [[-0.1, 0.6, -1], [0.05, -1, -0.9]],
    hands: [{ swing: 0.4 }, { swing: 0.2, bend: 0.5 }],
  });
  return grip(pose, "left", [-0.12, 0.63, -0.33], [-1, 0, 0.4], handTurn("left", [0.35, -0.25, -1], [0, -1, 0.2]), 0.4);
}
/** A jumping jack. `part` runs 0 to 1. */
export function jack(part: number): Pose {
  const open = 0.5 - 0.5 * Math.cos(part * Math.PI * 2), hop = 0.09 * Math.pow(Math.sin(part * Math.PI * 2), 2), wide = 0.1 + 0.23 * open;
  const heel = -0.55 * Math.min(1, hop * 14);
  const pose = shape({
    hips: [0, 0.94 - 0.055 * open + hop, 0.01], trunk: [0.03, 0, 0], shrug: 0.3 * open,
    feet: [{ x: -wide, z: 0, y: hop, out: 0.25, pitch: heel }, { x: wide, z: 0, y: hop, out: 0.25, pitch: heel }],
    hands: [{ swing: 0.1 }, { swing: 0.1 }],
  });
  const a = -1.25 + open * 2.55, at = (k: number): Vec => [k * (0.17 + 0.47 * Math.cos(a)), 1.4 + hop + 0.53 * Math.sin(a), -0.05];
  grip(pose, "left", at(-1), [-0.4, -0.2, 0.6], undefined, 0.15);
  return grip(pose, "right", at(1), [0.4, -0.2, 0.6], undefined, 0.15);
}
/** Bend to the toes and up again. */
export function reachDown(part: number): Pose {
  const d = ease(1 - Math.abs(part * 2 - 1) * 1.35), pose = shape({
    hips: [0, 0.93, 0.02 + 0.13 * d], pelvis: [0.55 * d, 0, 0], trunk: [0.03 + 1.15 * d, 0, 0], head: [0.25 * d, 0, 0],
    feet: [{ x: -0.17, z: 0, out: 0.12 }, { x: 0.17, z: 0, out: 0.12 }], hands: [{ swing: 0.1 }, { swing: 0.1 }],
  });
  const at = (k: number): Vec => [k * (0.26 - 0.1 * d), 0.92 - 0.6 * d, -0.06 - 0.3 * d];
  grip(pose, "left", at(-1), [-0.6, 0.2, 0.7], undefined, 0.25);
  return grip(pose, "right", at(1), [0.6, 0.2, 0.7], undefined, 0.25);
}

/** Passing in pairs, over four seconds. The ball leaves the right hand at `THROW.off` and arrives in both at `THROW.on`. The
 * partner runs two seconds later, so one's throw is the other's catch. */
export const THROW = { length: 4, off: 0.7, on: 3.55 };
export const flightTime = THROW.length / 2 - THROW.off + (THROW.on - THROW.length / 2) - THROW.length / 2;
/** Where the ball is against the thrower while it is held. */
export function held(t: number): Vec {
  if (t > THROW.on || t < 0.02) return through(t < 1 ? t + THROW.length : t, [[THROW.on, [0, 1.42, -0.46]], [3.8, [0.04, 1.25, -0.3]], [4.05, [0.1, 1.36, -0.22]]]);
  return through(t, [[0, [0.1, 1.36, -0.22]], [0.32, [0.33, 1.66, 0.2]], [0.48, [0.36, 1.74, 0.14]], [THROW.off, [0.24, 1.86, -0.42]]]);
}
export function pass(t: number): Pose {
  const step = through(t, [[0, 0], [0.5, 0.0], [0.68, 1], [1.3, 1], [2.2, 0], [4, 0]]), twist = through(t, [[0, 0], [0.42, -0.75], [0.74, 0.5], [1.4, 0.2], [2.2, 0], [4, 0]]);
  const ready = through(t, [[0, 0], [2.4, 0], [3.2, 1], [3.7, 0.8], [4, 0]]);
  const pose = shape({
    hips: [0, 0.93 - 0.03 * step - 0.05 * ready, 0.02 - 0.16 * step], pelvis: [0.04, twist * 0.45, 0], trunk: [0.05 + 0.16 * step + 0.08 * ready, twist * 0.75, 0], head: [0.02, -twist * 0.95, 0],
    feet: [{ x: -0.14, z: -0.02 - 0.42 * step, out: 0.1 }, { x: 0.15, z: 0.12, out: 0.35, pitch: -0.5 * step }], hands: [{ swing: 0.3, bend: 0.6 }, { swing: 0.3, bend: 0.6 }],
  });
  const holding = t < THROW.off || t > THROW.on;
  const [bx, by, bz] = holding ? held(t) : through(t, [[THROW.off, [0.24, 1.86, -0.42]], [0.95, [-0.08, 1.1, -0.5]], [1.5, [0.26, 0.95, -0.12]], [2.6, [0.26, 0.95, -0.14]], [3.2, [0.07, 1.4, -0.42]], [THROW.on, [0.06, 1.42, -0.42]]] as [number, Vec][]);
  grip(pose, "right", [bx + 0.07, by - 0.03, bz + 0.07], [0.7, -0.75, 0.35], handTurn("right", [-0.25, 0.75, -0.6], [-0.9, -0.1, -0.4]), 0.6);
  const left: Vec = through(t, [[0, [0.0, 1.32, -0.24]], [0.18, [0.02, 1.4, -0.22]], [0.42, [-0.32, 1.44, -0.4]], [0.74, [-0.24, 1.12, -0.1]], [1.5, [-0.26, 0.95, -0.12]], [2.6, [-0.26, 0.95, -0.14]], [3.2, [-0.07, 1.4, -0.42]], [3.55, [-0.06, 1.42, -0.42]], [4, [0.0, 1.32, -0.24]]]);
  return grip(pose, "left", left, [-0.7, -0.75, 0.3], handTurn("left", [0.25, 0.75, -0.6], [0.9, -0.1, -0.4]), 0.5);
}

/** Marching on the spot, two steps a second, with something held. `part` covers one second. */
function mark(part: number, lean = 0): Pose {
  const lift = (k: number) => Math.max(0, wave(part, k > 0 ? 0.5 : 0)), l = lift(-1), r = lift(1);
  return shape({
    hips: [0.012 * (l - r), 0.945, 0], pelvis: [-0.02, 0, 0.02 * (r - l)], trunk: [0.0 - lean, 0, 0], head: [-0.02, 0, 0],
    feet: [{ x: -0.1, z: -0.05 * l, y: 0.19 * l, pitch: -0.4 * l }, { x: 0.1, z: -0.05 * r, y: 0.19 * r, pitch: -0.4 * r }], hands: [{ swing: 0.5, bend: 1 }, { swing: 0.5, bend: 1 }],
  });
}
export function horn(part: number): Pose {
  const pose = mark(part);
  grip(pose, "left", [-0.075, 1.5, -0.29], [-1, -0.55, 0], handTurn("left", [0.55, 0.45, -0.7], [0.9, 0.1, 0.3]), 1.1);
  return grip(pose, "right", [0.085, 1.5, -0.31], [1, -0.55, 0], handTurn("right", [-0.45, 0.6, -0.65], [-0.9, 0.1, 0.3]), 0.9);
}
export function bigHorn(part: number): Pose {
  const pose = mark(part);
  grip(pose, "left", [-0.3, 1.12, -0.24], [-1, -0.7, 0.2], handTurn("left", [0.5, 0.5, -0.6], [0.8, 0, 0.5]), 1.1);
  return grip(pose, "right", [0.16, 1.26, -0.3], [0.8, -1, 0], handTurn("right", [-0.7, 0.3, -0.5], [-0.3, -0.5, 1]), 0.9);
}
export function snare(part: number): Pose {
  const pose = mark(part), beat = (n: number, start: number) => 0.055 * Math.pow(Math.max(0, wave(part * n, start)), 2);
  grip(pose, "left", [-0.16, 1.17 + beat(4, 0), -0.24], [-1, -0.8, 0.3], handTurn("left", [0.45, -0.25, -0.9], [0.4, -1, 0]), 1.2);
  return grip(pose, "right", [0.16, 1.17 + beat(4, 0.5), -0.24], [1, -0.8, 0.3], handTurn("right", [-0.45, -0.25, -0.9], [-0.4, -1, 0]), 1.2);
}
export function bassDrum(part: number): Pose {
  const pose = mark(part, 0.06), hit = 0.09 * Math.pow(Math.max(0, wave(part * 2)), 2);
  grip(pose, "left", [-0.38 - hit, 1.16, -0.38], [-1, -0.7, 0.4], handTurn("left", [0.2, 0.1, -1], [1, 0, 0]), 1.2);
  return grip(pose, "right", [0.38 + hit, 1.16, -0.38], [1, -0.7, 0.4], handTurn("right", [-0.2, 0.1, -1], [-1, 0, 0]), 1.2);
}

/** The cheer squad's round over eight seconds: arms in a V, down, out to the sides, one up, clap, clap. */
export function routine(t: number): Pose {
  const high: [Vec, Vec] = [[-0.5, 1.82, -0.06], [0.5, 1.82, -0.06]], low: [Vec, Vec] = [[-0.46, 0.98, -0.12], [0.46, 0.98, -0.12]], out: [Vec, Vec] = [[-0.66, 1.42, -0.04], [0.66, 1.42, -0.04]];
  const hips: [Vec, Vec] = [[-0.23, 1.02, -0.02], [0.23, 1.02, -0.02]], front: [Vec, Vec] = [[-0.09, 1.3, -0.34], [0.09, 1.3, -0.34]], wide: [Vec, Vec] = [[-0.26, 1.3, -0.34], [0.26, 1.3, -0.34]];
  const keys: [number, [Vec, Vec]][] = [[0, high], [0.7, high], [1, low], [1.7, low], [2, out], [2.7, out], [3, [high[0], hips[1]]], [3.7, [high[0], hips[1]]], [4, [hips[0], high[1]]], [4.7, [hips[0], high[1]]], [5, front], [5.25, wide], [5.5, front], [5.75, wide], [6, front], [6.3, hips], [7, hips], [7.6, high], [8, high]];
  const at = (k: 0 | 1) => through(t, keys.map(([s, h]) => [s, h[k]] as [number, Vec]));
  const bob = 0.5 + 0.5 * Math.cos(t * Math.PI * 2), side = Math.sin((t * Math.PI) / 2) * 0.05;
  const pose = shape({
    hips: [side, 0.93 - 0.05 * bob, 0.01], pelvis: [0, 0, side], trunk: [-0.02, 0.1 * Math.sin((t * Math.PI) / 2), 0], head: [-0.06, 0, 0],
    feet: [{ x: -0.16, z: 0, out: 0.25 }, { x: 0.16, z: 0, out: 0.25 }], hands: [{ swing: 0.3 }, { swing: 0.3 }],
  });
  grip(pose, "left", at(0), [-0.7, -0.8, 0.3], undefined, 1.3);
  return grip(pose, "right", at(1), [0.7, -0.8, 0.3], undefined, 1.3);
}

/** Holding a pole upright in front with both hands, swaying it. */
export function bearer(part: number): Pose {
  const pose = stand(part * 8, { hip: 1 }), sway = 0.05 * wave(part);
  grip(pose, "right", [0.05 + sway * 0.6, 1.34, -0.3], [0.8, -0.7, 0.2], handTurn("right", [-0.8, 0.2, -0.5], [-0.3, 0, 1]), 1.3);
  return grip(pose, "left", [-0.01 + sway * 0.2, 1.02, -0.29], [-0.9, -0.7, 0.2], handTurn("left", [0.8, 0.1, -0.5], [0.3, 0, 1]), 1.3);
}

/** Behind a camera on a tripod, one hand on its arm and one at the lens. */
export function film(part: number): Pose {
  const pan = 0.05 * wave(part), pose = shape({
    hips: [0.02, 0.94, 0.03], trunk: [0.12, pan, 0], head: [0.1, pan, 0.04], feet: [{ x: -0.15, z: -0.12, out: 0.1 }, { x: 0.16, z: 0.12, out: 0.25 }], hands: [{ swing: 0.4 }, { swing: 0.4 }],
  });
  grip(pose, "left", [-0.1 + pan, 1.4, -0.5], [-1, -0.7, 0.2], undefined, 0.8);
  return grip(pose, "right", [0.17 + pan, 1.2, -0.34], [1, -0.7, 0.2], undefined, 1.1);
}
/** Referee: both arms straight up. `part` runs once from standing to the full sign. */
export function good(part: number): Pose {
  const k = ease(part / 0.16), pose = stand(1, { hip: 1 });
  const up = shape({ hips: [0, 0.95, 0], trunk: [-0.03, 0, 0], head: [-0.08, 0, 0], shrug: 0.4, feet: [{ x: -0.13, z: 0, out: 0.12 }, { x: 0.13, z: 0, out: 0.12 }], hands: [{ swing: 0.3 }, { swing: 0.3 }] });
  grip(up, "left", [-0.2, 1.98, -0.05], [-0.6, 0, -0.8], handTurn("left", [0, 1, 0], [1, 0, 0]), 0.05);
  grip(up, "right", [0.2, 1.98, -0.05], [0.6, 0, -0.8], handTurn("right", [0, 1, 0], [-1, 0, 0]), 0.05);
  // Hands rise in front of the body, not through it.
  const half = shape({ hips: [0, 0.95, 0], feet: [{ x: -0.13, z: 0, out: 0.12 }, { x: 0.13, z: 0, out: 0.12 }], hands: [{ swing: 0.3 }, { swing: 0.3 }] });
  grip(half, "left", [-0.2, 1.35, -0.42], [-0.7, -0.8, 0], undefined, 0.1);
  grip(half, "right", [0.2, 1.35, -0.42], [0.7, -0.8, 0], undefined, 0.1);
  return k < 0.5 ? blend(pose, half, k * 2) : blend(half, up, k * 2 - 1);
}
/** Referee: arms swept across each other, level, twice and a half. */
export function noGood(part: number): Pose {
  const on = ease(part / 0.1) * (1 - ease((part - 0.86) / 0.14)), s = Math.cos(part * Math.PI * 5), pose = stand(1, { hip: 1 });
  const sweep = shape({ hips: [0, 0.94, 0], trunk: [0.05, 0, 0], feet: [{ x: -0.15, z: 0, out: 0.15 }, { x: 0.15, z: 0, out: 0.15 }], hands: [{ swing: 0.4 }, { swing: 0.4 }] });
  const x = 0.17 + 0.33 * s;
  grip(sweep, "left", [-x, 1.17, -0.38 - 0.04 * s], [-1, -0.45, 0.2], handTurn("left", [-0.2 * s + 0.35, 0, -1], [0, -1, 0]), 0.05);
  grip(sweep, "right", [x, 1.1, -0.43 + 0.04 * s], [1, -0.45, 0.2], handTurn("right", [0.2 * s - 0.35, 0, -1], [0, -1, 0]), 0.05);
  return blend(pose, sweep, on);
}

/** The contest kick: a few running steps, then the kick from `postures.ts`. Origin: the ground under the ball. */
const FROM: Vec = [-1.7, 0, 3.05], TO: Vec = [-0.4, 0, 1.12], PACE = 2.5;
const RUN = Math.hypot(TO[0] - FROM[0], TO[2] - FROM[2]) / PACE, MELT = 0.2;
export const SWING = { length: RUN + KICK.length, contact: RUN + KICK.contact };
const heading = Math.atan2(FROM[0] - TO[0], FROM[2] - TO[2]);
/** The run ends as the left foot leaves the ground behind, which is how the kick begins. */
const endPhase = stanceAt(PACE) - 0.03;
export function waiting(t: number): Pose {
  return shift(stand(t, { hip: -1 }), heading, FROM);
}
export function place(t: number): Pose {
  const run = (s: number) => {
    const go = Math.min(1, s / 0.28), far = PACE * (s < 0.28 ? (s * s) / 0.56 : s - 0.14), k = Math.min(1.12, far / (PACE * (RUN - 0.14)));
    const at: Vec = [FROM[0] + (TO[0] - FROM[0]) * k, 0, FROM[2] + (TO[2] - FROM[2]) * k];
    const pose = gaitPose(endPhase - (PACE * (RUN - 0.14) - far) / strideAt(PACE) + 4, PACE);
    pose.turns[bone.head] = mul(turn(1, 0, 0, -0.2 * go), pose.turns[bone.head]);
    return shift(pose, heading, at);
  };
  if (t < 0.22) return blend(waiting(0), run(t), ease(t / 0.22));
  if (t < RUN) return run(t);
  const s = t - RUN;
  return s < MELT ? blend(run(t), kick(s), ease(s / MELT)) : kick(s);
}

/** A handler who runs beside the buffalo with a rope in both hands. `HAUL` says where the hands are when she is on the right. */
export const HAUL = { speed: 6.4, near: [0.3, 1.1, -0.34], other: [-0.06, 1.0, -0.33] } as const;
export function haul(part: number, side: 1 | -1): Pose {
  const pose = gaitPose(part, HAUL.speed), [n, o] = [HAUL.near, HAUL.other], bob = 0.02 * wave(part * 2);
  const [near, other] = side > 0 ? (["right", "left"] as const) : (["left", "right"] as const);
  grip(pose, near, [side * n[0], n[1] + bob, n[2]], [side, -0.75, 0.35], handTurn(near, [-side * 0.1, 0.1, -1], [-side * 0.8, -0.4, 0]), 1.3);
  return grip(pose, other, [side * o[0], o[1] + bob, o[2]], [-side, -0.75, 0.35], handTurn(other, [side * 0.7, 0.1, -0.7], [side * 0.4, -0.6, 0.4]), 1.3);
}

type Loop = { seconds: number; frames: number; pose: (part: number) => Pose };
const loop = (seconds: number, frames: number, pose: (t: number) => Pose): Loop => ({ seconds, frames, pose: (part) => pose(part * seconds) });
const parts = (seconds: number, frames: number, pose: (part: number) => Pose): Loop => ({ seconds, frames, pose });
/** Speeds the walking and running loops are worked out at. */
export const paces = { walk: 1.3, stroll: 1.05, jog: 3, run: 5 } as const;
export type Pace = keyof typeof paces;
/** Every loop the field and the concourse use. */
export const moves = {
  stand0: loop(16, 32, (t) => stand(t, { hip: 1 })), stand1: loop(16, 32, (t) => stand(t, { hip: -1 })),
  talk0: loop(8, 32, (t) => talk(t, { hip: 1 })), talk1: loop(8, 32, (t) => talk(t, { hip: -1, lively: 0.45 })),
  phone: loop(16, 24, (t) => phone(t)), watch0: loop(16, 24, (t) => watch(t, 1)), watch1: loop(16, 24, (t) => watch(t, -1)), kneel: loop(16, 24, kneel),
  clap: loop(1, 16, (t) => cheer(t, { doing: "clap" })), arms: loop(2, 24, (t) => cheer(t, { doing: "arms" })), jump: loop(2, 32, (t) => cheer(t, { doing: "jump" })),
  jack: parts(1.15, 28, jack), bend: parts(5, 32, reachDown), pass: loop(THROW.length, 96, pass),
  horn: parts(1, 24, horn), bigHorn: parts(1, 24, bigHorn), snare: parts(1, 32, snare), bass: parts(1, 24, bassDrum),
  routine: loop(8, 128, routine), bearer: parts(8, 32, bearer), film: parts(12, 24, film),
  haulL: parts(1, 40, (part) => haul(part, 1)), haulR: parts(1, 40, (part) => haul(part, -1)),
  good: parts(2.6, 48, good), noGood: parts(2.6, 64, noGood),
  ...(Object.fromEntries(Object.entries(paces).map(([name, v]) => [name, parts(1, 40, (part) => gaitPose(part, v))])) as Record<Pace, Loop>),
};
export type Move = keyof typeof moves;
