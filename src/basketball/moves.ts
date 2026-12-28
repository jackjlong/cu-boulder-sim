import { standOn } from "../people/gait.ts";
import { handTurn, shape, type Foot, type Hand } from "../people/postures.ts";
import { blend, bone, copyPose, mul, newPlaced, place, reach, spin, turn, type Pose, type Quat, type Vec } from "../people/skeleton.ts";
import { BALL_R } from "./ball.ts";

// How a body plays basketball. No scene here, so tests and scripts can run it. The figure faces -z and stands at the origin. The path
// of the ball comes first and the hands are fitted to it, so that a palm is always on the leather. Timing and shapes were set by eye.

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (t: number) => { const c = clamp(t, 0, 1); return c * c * (3 - 2 * c); };
/** A path that leaves with speed `u` and arrives after `d` seconds with speed `v`. */
const glide = (a: number, b: number, u: number, v: number, d: number, s: number) => {
  const t = clamp(s / d, 0, 1), t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * d * u + (3 * t2 - 2 * t3) * b + (t3 - t2) * d * v;
};
const placed = newPlaced();
const legs = [bone.thighL, bone.thighR] as const;
type Side = "left" | "right";

/** Put a palm on the ball. `from` points from the middle of the ball to the palm and `along` the way the fingers lie. */
function palm(pose: Pose, side: Side, ball: Vec, from: Vec, along: Vec, share = 1, gap = 0.012) {
  if (share <= 0) return;
  const k = side === "right" ? 1 : -1, arm = side === "right" ? bone.armR : bone.armL, far = Math.hypot(...from), long = Math.hypot(...along);
  const wrist = ball.map((v, i) => v + (from[i] / far) * (BALL_R + gap) - (along[i] / long) * 0.085) as Vec;
  const held = share < 1 ? copyPose(pose) : pose;
  place(held, placed);
  reach(held, placed, arm, wrist, [k * 0.7, -1, 0.35], handTurn(side, along, [-from[0], -from[1], -from[2]]));
  held.turns[arm + 3] = turn(0, 0, 1, -k * 0.3);
  if (share < 1) for (let b = arm; b < arm + 5; b++) pose.turns[b] = blend(pose, held, share).turns[b];
}

/** Bend the knees and lean without moving the feet. */
export function sink(pose: Pose, down: number, lean: number) {
  place(pose, placed);
  const feet = legs.map((thigh) => [...placed.at[thigh + 2]] as Vec), turns = legs.map((thigh) => [...placed.turns[thigh + 2]] as Quat);
  const toes = legs.map((thigh) => 2 * Math.asin(clamp(pose.turns[thigh + 3][0], -1, 1)));
  pose.pelvis[1] -= down;
  pose.pelvis[2] += down * 0.35;
  pose.turns[bone.pelvis] = mul(turn(1, 0, 0, -lean * 0.45), pose.turns[bone.pelvis]);
  pose.turns[bone.spine] = mul(turn(1, 0, 0, -lean * 0.55), pose.turns[bone.spine]);
  pose.turns[bone.neck] = mul(turn(1, 0, 0, lean * 0.7), pose.turns[bone.neck]);
  standOn(pose, placed, feet as [Vec, Vec], turns as [Quat, Quat], toes as [number, number], [[-0.22, 0, -1], [0.22, 0, -1]]);
}

/** Seconds that the palm stays on the ball in one bounce. */
const TOUCH = 0.25;
/** Speed that the floor gives back to a dribble. */
const BACK = 0.8;
const G = 9.81;

/** A dribble that goes on while the body does what it likes. `turning` in radians a second, above 0 to the left. */
export function createDribble() {
  let time = 0, side = 1, next = 1, from = 1, low = 0, hit = false;
  let height = 0.72, push = 3.1, ahead = 0.3;
  const timing = () => {
    const fall = height - BALL_R, down = (Math.sqrt(push * push + 2 * G * fall) - push) / G;
    const up = Math.max(0.8, Math.sqrt(Math.max(0, (BACK * (push + G * down)) ** 2 - 2 * G * fall))), rise = (BACK * (push + G * down) - up) / G;
    return { down, rise, up, bounce: BACK * (push + G * down) };
  };
  return {
    /** Seconds until the palm has the ball again, 0 while it has. */
    get away() { const { down, rise } = timing(); return time < TOUCH ? 0 : TOUCH + down + rise - time; },
    get hand(): Side { return side > 0 ? "right" : "left"; },
    /** True during the frame in which the ball meets the floor. */
    get struck() { return hit; },
    start(hand: Side = "right") { side = next = from = hand === "right" ? 1 : -1; time = 0.05; },
    /** Poses arms, trunk and knees over `pose`, and gives the place of the ball. */
    step(pose: Pose, dt: number, speed: number, turning: number): Vec {
      const run = clamp((speed - 1.5) / 4.5, 0, 1), still = 1 - ease(speed / 1.2);
      low += (still - low) * (1 - Math.exp(-dt * 7));
      const was = timing();
      time += dt;
      hit = time - dt < TOUCH + was.down && time >= TOUCH + was.down;
      if (time >= TOUCH + was.down + was.rise) {
        time -= TOUCH + was.down + was.rise;
        side = next;
      }
      if (time < TOUCH) {
        // Heights change only in the hand, so the ball itself never jumps.
        height += (lerp(lerp(0.8, 0.6, low), 0.92, run) - height) * (1 - Math.exp(-dt * 9));
        push += (lerp(3.1, 4.1, run) - push) * (1 - Math.exp(-dt * 9));
        from = side;
        // Sharp turns bring the ball across to the hand on the inside.
        if (Math.abs(turning) > 2.2 && turning * side > 0) next = -side;
      }
      ahead += (lerp(0.27, 0.5, run) - ahead) * (1 - Math.exp(-dt * 6));
      const { down, rise, up, bounce } = timing(), loose = down + rise, s = time - TOUCH;
      const held = time < TOUCH, y = held ? glide(height, height, up, -push, TOUCH, time)
        : s < down ? height - push * s - (G * s * s) / 2 : BALL_R + bounce * (s - down) - (G * (s - down) ** 2) / 2;
      const over = held ? side : lerp(from, next, ease(s / loose)), floor = held ? 0 : Math.sin((Math.PI * s) / loose);
      const ball: Vec = [over * (0.31 + 0.04 * low), y, -ahead - 0.1 * floor * (0.4 + run)];

      sink(pose, 0.11 * low + 0.03, lerp(0.12, 0.26, low) + 0.05 * run);
      pose.turns[bone.head] = mul(turn(1, 0, 0, 0.05 - 0.05 * Math.max(0, (1 - y) * 0.5)), pose.turns[bone.head]);
      const dip = held ? y : glide(height, height, -push, up, loose, s);
      const mine: Side = (held ? side : s < loose * 0.5 ? from : next) > 0 ? "right" : "left";
      const crossing = from !== next && !held, k = mine === "right" ? 1 : -1;
      const reached: Vec = [k * (0.31 + 0.04 * low), Math.max(dip, y), -ahead];
      // The hand rides the ball down and waits for it, fingers spread and pointing ahead.
      palm(pose, mine, reached, [k * 0.22, 1, 0.12], [-k * 0.18, -0.18, -1], crossing ? 0.35 + 0.65 * Math.abs(2 * (s / loose) - 1) : 1);
      const guard: Side = mine === "right" ? "left" : "right";
      // Standing, the other arm keeps people off. On the run it swings with the legs.
      if (low > 0.02 && !crossing) palm(pose, guard, [-k * 0.27, 0.98, -0.27], [0, 1, 0.25], [k * 0.9, 0.2, -1], low * 0.75);
      return ball;
    },
  };
}
export type Dribble = ReturnType<typeof createDribble>;

// Set moves. A key holds the body, the ball, and how much each hand has of it. What a key leaves out stays as in the one before.
type Free = [swing: number, out: number, bend: number];
type Key = {
  t: number;
  hips?: Vec; pelvis?: Vec; trunk?: Vec; head?: Vec;
  left?: [x: number, z: number, y: number, pitch: number]; right?: [x: number, z: number, y: number, pitch: number];
  ball?: Vec;
  /** From the ball to the palm, the way its fingers lie, and 1 while it is on the ball. */
  r?: [from: Vec, along: Vec, on: number]; l?: [from: Vec, along: Vec, on: number];
  armR?: Free; armL?: Free; shrug?: number;
};
type Full = Required<Omit<Key, "t">>;
const plain: Full = {
  hips: [0, 0.93, 0], pelvis: [0, 0, 0], trunk: [0, 0, 0], head: [0, 0, 0], left: [-0.13, 0.03, 0, 0], right: [0.13, -0.05, 0, 0],
  ball: [0.05, 1.05, -0.32], r: [[0.75, -0.25, 0.6], [-0.1, 0.5, -1], 1], l: [[-0.9, -0.1, 0.35], [0.1, 0.5, -1], 1],
  armR: [0.3, 0.2, 0.5], armL: [0.3, 0.2, 0.5], shrug: 0,
};
const names = Object.keys(plain) as (keyof Full)[];
function move(keys: Key[]) {
  let last = plain;
  const rows = keys.map(({ t, ...key }) => ({ t, row: names.flatMap((name) => ((last = { ...last, ...key })[name] as unknown as number[] | number[][]) instanceof Array ? (last[name] as number[]).flat(2) : [last[name] as number]) }));
  const at = (t: number) => {
    let i = 0;
    while (i < rows.length - 2 && rows[i + 1].t <= t) i++;
    const [p, a, b, n] = [rows[Math.max(0, i - 1)], rows[i], rows[i + 1], rows[Math.min(rows.length - 1, i + 2)]], h = b.t - a.t;
    return a.row.map((va, k) => {
      const vb = b.row[k];
      // Through every key without a stop, but never past it: a turn in the numbers is a level place in the curve.
      const before = p === a ? 0 : (va - p.row[k]) / (a.t - p.t), here = (vb - va) / h, after = n === b ? 0 : (n.row[k] - vb) / (n.t - b.t);
      const soft = (u: number, v: number) => (u * v <= 0 ? 0 : (2 * u * v) / (u + v));
      return glide(va, vb, soft(before, here), soft(here, after), h, t - a.t);
    });
  };
  return (t: number) => {
    const v = at(t);
    let i = 0;
    const take = (n: number) => v.slice(i, (i += n));
    const [hips, pelvis, trunk, head] = [0, 0, 0, 0].map(() => take(3) as Vec);
    const foot = ([x, z, y, pitch]: number[]): Foot => ({ x, z, y: Math.max(-0.2, y), pitch });
    const left = foot(take(4)), right = foot(take(4)), ball = take(3) as Vec;
    const hand = () => [take(3) as Vec, take(3) as Vec, clamp(take(1)[0], 0, 1)] as const;
    const r = hand(), l = hand(), arm = ([swing, out, bend]: number[]): Hand => ({ swing, out, bend, curl: 0.35 });
    const armR = arm(take(3)), armL = arm(take(3)), pose = shape({ hips, pelvis, trunk, head, feet: [left, right], hands: [armL, armR], shrug: v[i] });
    palm(pose, "right", ball, r[0], r[1], r[2]);
    palm(pose, "left", ball, l[0], l[1], l[2]);
    return { pose, ball };
  };
}

/** The jump shot, in seconds after the key goes down. The feet leave the floor at `UP` and the best moment to let go is `BEST`. */
export const JUMP = { up: 0.36, best: 0.6, rise: 2.75, end: 1.3 };
/** Height of a jump `t` seconds after its feet left the floor. */
export const leap = (t: number, rise: number) => Math.max(0, t * (rise - (G / 2) * t));
const under: Vec = [0.12, -0.75, 0.66], back: Vec = [-0.02, 0.45, 1];
const shot = move([
  { t: 0, hips: [0, 0.86, 0.03], pelvis: [0.14, 0, 0], trunk: [0.16, 0, 0], head: [-0.2, 0, 0], ball: [0.1, 0.98, -0.34] },
  { t: 0.17, hips: [0, 0.76, 0.07], pelvis: [0.24, 0, 0], trunk: [0.12, -0.08, 0], head: [-0.32, 0, 0], ball: [0.09, 0.98, -0.31], r: [[0.5, -0.7, 0.5], [-0.1, 0.35, -1], 1] },
  { t: 0.36, hips: [0, 1.03, 0], pelvis: [0.02, 0, 0], trunk: [0.02, -0.1, 0], head: [-0.2, 0.06, 0], left: [-0.12, 0.04, 0, -0.62], right: [0.12, -0.02, 0, -0.62], ball: [0.115, 1.5, -0.3], r: [under, [0.05, 0.25, -1], 1], l: [[-1, 0.05, 0.12], [0.05, 0.8, -0.6], 1], shrug: 0.08 },
  { t: 0.5, hips: [0, 1.0, -0.01], pelvis: [-0.04, 0, 0], trunk: [-0.04, -0.1, 0], head: [-0.16, 0.06, 0], left: [-0.11, 0.1, 0.04, -0.7], right: [0.11, 0.06, 0.03, -0.7], ball: [0.13, 1.82, -0.17], r: [under, back, 1], l: [[-1, 0.05, 0.05], [0.05, 1, -0.35], 1], shrug: 0.2 },
  // The wrist snaps and the ball leaves the fingertips.
  { t: 0.6, trunk: [-0.02, -0.12, 0], ball: [0.12, 2.02, -0.4], r: [[0, -0.6, 0.8], [0, 0.95, -0.2], 1], l: [[-1, 0, 0.05], [0.05, 1, -0.25], 0.9], shrug: 0.32, armR: [2.75, 0.12, 0.1], armL: [2.3, 0.2, 0.65] },
  { t: 0.7, ball: [0.1, 2.05, -0.5], r: [[0, 0.35, 0.95], [0, -0.3, -1], 0.9], l: [[-1, 0, 0.05], [0.05, 1, -0.25], 0], armL: [2.0, 0.28, 0.8], shrug: 0.3 },
  { t: 0.88, hips: [0, 0.95, 0], left: [-0.12, 0.05, 0.02, -0.5], right: [0.12, 0, 0.02, -0.5], ball: [0.1, 2.0, -0.5], r: [[0, 0.6, 0.8], [0, -0.7, -0.8], 0.8], armR: [2.5, 0.14, 0.25], armL: [1.3, 0.3, 0.85], shrug: 0.18 },
  { t: 1.02, hips: [0, 0.82, 0.05], pelvis: [0.14, 0, 0], trunk: [0.1, -0.04, 0], left: [-0.13, 0.04, 0, 0], right: [0.13, -0.03, 0, 0], r: [[0, 0.6, 0.8], [0, -0.7, -0.8], 0], armR: [1.4, 0.2, 0.6], armL: [0.8, 0.3, 0.8], shrug: 0.05 },
  { t: 1.3, hips: [0, 0.93, 0.01], pelvis: [0.03, 0, 0], trunk: [0.04, 0, 0], head: [-0.05, 0, 0], armR: [0.35, 0.2, 0.6], armL: [0.3, 0.2, 0.5], shrug: 0 },
]);

/** The layup: off the left foot, right knee up. Zero is the moment the foot leaves the floor. */
export const LAY = { from: -0.3, go: 0.31, rise: 3.5, end: 1.12, reach: 1.02 };
const lay = move([
  { t: -0.3, hips: [0, 0.88, 0], pelvis: [0.12, 0, 0], trunk: [0.14, 0.1, 0], head: [-0.1, 0, 0], left: [-0.08, 0.36, 0.1, -0.7], right: [0.09, -0.28, 0, 0.1], ball: [0.22, 1.0, -0.26] },
  { t: -0.1, hips: [0, 0.83, 0.06], pelvis: [0.05, 0, 0], left: [-0.06, -0.3, 0, 0.15], right: [0.1, 0.3, 0.12, -0.7], ball: [0.22, 1.08, -0.28] },
  { t: 0, hips: [0, 1.02, 0], pelvis: [-0.04, 0.1, 0], trunk: [0, 0.1, 0], head: [-0.3, 0, 0], left: [-0.07, 0.12, 0, -0.75], right: [0.1, -0.26, 0.42, -0.2], ball: [0.18, 1.45, -0.34], r: [[0.4, -0.7, 0.45], [0, 0.6, -0.8], 1], shrug: 0.15 },
  { t: 0.18, pelvis: [-0.06, 0.16, 0], left: [-0.08, 0.26, 0.05, -0.85], right: [0.1, -0.28, 0.44, -0.35], ball: [0.16, 1.92, -0.36], r: [[0.05, -1, 0.25], [0, 0.35, -1], 1], l: [[-0.95, -0.2, 0.2], [0.1, 0.8, -0.6], 0.6], armL: [1.4, 0.4, 0.9], shrug: 0.3 },
  { t: 0.31, ball: [0.14, 2.08, -0.42], r: [[0, -1, 0.1], [0, 0.45, -1], 1], l: [[-0.95, -0.2, 0.2], [0.1, 0.8, -0.6], 0], armR: [2.8, 0.1, 0.1], armL: [0.9, 0.5, 0.8], shrug: 0.34 },
  { t: 0.45, right: [0.11, -0.12, 0.2, -0.4], ball: [0.14, 2.1, -0.46], r: [[0, -0.9, 0.4], [0, 0.8, -0.7], 0.5], armR: [2.6, 0.14, 0.2], shrug: 0.22 },
  { t: 0.7, hips: [0, 0.95, 0], pelvis: [0.04, 0, 0], left: [-0.12, 0.04, 0.02, -0.5], right: [0.12, -0.06, 0.02, -0.45], r: [[0, -0.9, 0.4], [0, 0.8, -0.7], 0], armR: [1.5, 0.3, 0.6], armL: [0.7, 0.5, 0.7], shrug: 0.08 },
  { t: 0.84, hips: [0, 0.78, 0.08], pelvis: [0.24, 0, 0], trunk: [0.2, 0, 0], head: [-0.3, 0, 0], left: [-0.13, 0.05, 0, 0], right: [0.13, -0.08, 0, 0], armR: [0.9, 0.4, 0.7], armL: [0.7, 0.45, 0.7], shrug: 0 },
  { t: 1.12, hips: [0, 0.93, 0.01], pelvis: [0.04, 0, 0], trunk: [0.04, 0, 0], head: [-0.05, 0, 0], armR: [0.3, 0.2, 0.5], armL: [0.3, 0.2, 0.5] },
]);

/** The dunk. Zero is takeoff, `slam` is when the ball goes through, and then the hand has the ring until it lets go. */
export const DUNK = { from: -0.34, rise: 4.82, slam: 0.52, hang: 0.34, reach: 0.47, drop: 0.47, end: 0.5 };
const fly = move([
  { t: -0.34, hips: [0, 0.86, 0], pelvis: [0.2, 0, 0], trunk: [0.2, 0.1, 0], head: [-0.25, 0, 0], left: [-0.08, 0.4, 0.12, -0.7], right: [0.09, -0.3, 0, 0.12], ball: [0.2, 0.92, -0.3] },
  { t: -0.12, hips: [0, 0.76, 0.12], pelvis: [0.06, 0.15, 0], trunk: [0.12, 0.2, 0], left: [-0.06, -0.38, 0, 0.18], right: [0.1, 0.3, 0.12, -0.7], ball: [0.26, 0.86, -0.12] },
  { t: 0, hips: [0, 1.03, 0], pelvis: [-0.06, 0.05, 0], trunk: [0, 0.05, 0], head: [-0.35, 0, 0], left: [-0.07, 0.14, 0, -0.8], right: [0.1, -0.3, 0.42, -0.2], ball: [0.2, 1.4, -0.36], r: [[0.7, -0.5, 0.4], [0, 0.6, -0.8], 1], shrug: 0.12 },
  // Knees up, back arched, and the ball goes behind the head.
  { t: 0.2, hips: [0, 0.95, 0.02], pelvis: [-0.16, -0.22, 0], trunk: [-0.18, -0.3, 0], head: [-0.2, 0.3, 0], left: [-0.1, 0.42, 0.34, -1], right: [0.12, -0.2, 0.46, -0.4], ball: [0.3, 1.9, -0.06], r: [[0.25, -0.3, 1], [0, 1, 0.25], 1], l: [[-0.95, -0.2, 0.2], [0.1, 0.8, -0.6], 0.4], armL: [1.9, 0.35, 0.5], shrug: 0.25 },
  { t: 0.33, pelvis: [-0.2, -0.2, 0], trunk: [-0.24, -0.36, 0], ball: [0.3, 2.03, 0.1], r: [[0.1, 0.1, 1], [0.05, 1, 0.1], 1], l: [[-0.95, -0.2, 0.2], [0.1, 0.8, -0.6], 0], armL: [1.8, 0.45, 0.4], shrug: 0.34 },
  // Everything folds forward behind the ball.
  { t: 0.44, pelvis: [0, -0.05, 0], trunk: [0.04, -0.05, 0], head: [-0.12, 0.05, 0], left: [-0.12, 0.34, 0.36, -0.9], right: [0.13, 0.05, 0.3, -0.6], ball: [0.12, 2.17, -0.24], r: [[0, 0.55, 0.85], [0, 0.75, -0.65], 1], armL: [1.2, 0.6, 0.5], shrug: 0.4 },
  { t: 0.52, pelvis: [0.12, 0, 0], trunk: [0.2, 0.05, 0], head: [-0.02, 0, 0], left: [-0.12, 0.16, 0.26, -0.8], right: [0.13, -0.05, 0.22, -0.6], ball: [0.03, 2.05, -0.46], r: [[0, 1, 0.3], [0, 0.1, -1], 1], armL: [0.7, 0.8, 0.6] },
]);
/** Hanging from the ring by the right hand: legs swing on under it and back. `t` from the slam, `free` once the hand lets go, `ring` where it holds. */
const hanging = (t: number, ring: Vec) => {
  const swing = Math.exp(-t * 1.1) * Math.sin(t * 5.4), tuck = 1 - ease(t / 0.5);
  const pose = shape({
    hips: [0, 0.95, -0.24 * swing], pelvis: [-0.62 * swing + 0.05, 0.1, 0.05], trunk: [0.18 * tuck - 0.1 * swing, 0.12, 0.08], head: [-0.1 + 0.2 * swing, 0.1, 0],
    feet: [{ x: -0.13, z: -0.62 * swing + 0.16 * tuck, y: 0.05 + 0.2 * tuck + 0.18 * Math.abs(swing), pitch: -0.75 }, { x: 0.13, z: -0.7 * swing - 0.04 * tuck, y: 0.1 + 0.18 * tuck + 0.22 * Math.abs(swing), pitch: -0.65 }],
    hands: [{ swing: 0.5 + 0.5 * tuck, out: 0.75, bend: 0.6 }, { swing: 2.9, bend: 0.1 }], shrug: 0.42,
  });
  place(pose, placed);
  // Fingers over the front of the ring, wrist outside it.
  reach(pose, placed, bone.armR, [ring[0], ring[1] - 0.02, ring[2] + 0.055], [0.7, -0.4, 0.5], handTurn("right", [0, 0.75, -0.65], [0, -0.5, -0.85]));
  pose.turns[bone.fingersR] = turn(0, 0, 1, -1.35);
  return pose;
};
/** Down from the ring and into the knees. Zero is the moment the feet are back on the floor. */
const down = move([
  { t: -0.45, hips: [0, 0.95, 0], pelvis: [-0.05, 0, 0], trunk: [0.05, 0, 0], head: [0.05, 0, 0], left: [-0.14, 0.04, 0.08, -0.7], right: [0.14, -0.04, 0.08, -0.7], r: [plain.r[0], plain.r[1], 0], l: [plain.l[0], plain.l[1], 0], armR: [2.5, 0.3, 0.3], armL: [1.0, 0.8, 0.5], shrug: 0.3 },
  { t: -0.12, pelvis: [0.05, 0, 0], head: [0.15, 0, 0], left: [-0.17, 0.03, 0, -0.45], right: [0.17, -0.05, 0, -0.45], armR: [1.3, 0.7, 0.6], armL: [0.9, 0.8, 0.6], shrug: 0.12 },
  { t: 0, hips: [0, 0.9, 0.04], pelvis: [0.14, 0, 0], trunk: [0.12, 0, 0], left: [-0.18, 0.03, 0, -0.05], right: [0.18, -0.05, 0, -0.05] },
  { t: 0.13, hips: [0, 0.62, 0.16], pelvis: [0.5, 0, 0], trunk: [0.34, 0, 0], head: [-0.5, 0, 0], left: [-0.19, 0.03, 0, 0], right: [0.19, -0.05, 0, 0], armR: [0.4, 0.65, 0.7], armL: [0.3, 0.7, 0.7], shrug: 0 },
  { t: 0.5, hips: [0, 0.93, 0.01], pelvis: [0.04, 0, 0], trunk: [0.05, 0, 0], head: [-0.05, 0, 0], left: [-0.14, 0.03, 0, 0], right: [0.14, -0.05, 0, 0], armR: [0.25, 0.25, 0.5], armL: [0.25, 0.25, 0.5] },
]);

export const moves = { shot, lay, fly, hanging, down };
/** Turn a point of the figure's frame by its heading. */
export const spun = (yaw: number, p: Vec): Vec => spin(turn(0, 1, 0, yaw), p);
