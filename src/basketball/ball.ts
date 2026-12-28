// The flight of a basketball. Plain numbers, so tests can run it and every computer flies the same ball from the same start.
// The frame is the hoop's: the middle of the ring is over 0, 0, `x` runs to the right of a shooter in front of it, `y` up from the
// floor and `z` out of the backboard toward the court. Metres and seconds.

export type V = [x: number, y: number, z: number];

/** A regulation ring and the face of its backboard. */
export const RIM = { y: 3.048, r: 0.2286, tube: 0.009 };
export const BOARD = { z: -0.381, low: 2.9, high: 3.97, half: 0.915 };
export const BALL_R = 0.12;
export const NET = 0.42;
/** The three point line round the ring, as painted in the Rec. */
export const THREE = 6.02;

const G = 9.81;
const STEP = 1 / 480;
/** A hollow ball: its spin weighs two thirds as much as its travel. */
const HOLLOW = 2 / 3;

export type Hoop = {
  x: number;
  z: number;
  /** World height of the floor under the ring. */
  floor: number;
  /** The way somebody faces who shoots from straight ahead, 0 north. */
  yaw: number;
};
/** What the ball can bounce on besides the goal. */
export type Arena = {
  hoop: Hoop;
  /** World height of the ground at a world place. */
  ground: (x: number, z: number) => number;
  /** Speed kept by a bounce: 0.82 on wood, less on grass. */
  spring: number;
  /** Walls of a room in the world: west, east, north, south. */
  walls?: readonly [number, number, number, number];
};

/** From the hoop's frame to the world and back. */
export function outward({ x, z, floor, yaw }: Hoop, [a, b, c]: V): V {
  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  return [x + a * cos + c * sin, floor + b, z - a * sin + c * cos];
}
export function inward({ x, z, floor, yaw }: Hoop, [a, b, c]: V): V {
  const cos = Math.cos(yaw), sin = Math.sin(yaw), dx = a - x, dz = c - z;
  return [dx * cos - dz * sin, b - floor, dx * sin + dz * cos];
}

export type Hit = { what: "rim" | "glass" | "floor" | "wall" | "net"; speed: number };
export type Flight = {
  p: V;
  v: V;
  /** Turning speed about each axis. */
  w: V;
  seconds: number;
  owed: number;
  /** Known once the ball drops through the ring or can no longer do so. */
  result?: "made" | "missed";
  /** Whether it met iron or glass on the way. */
  touched: boolean;
  /** Everything it met during the last call of `fly`. */
  hits: Hit[];
  /** Where a made ball rolls back to. */
  home: V;
  done: boolean;
};

const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** The speed and rise that drop a ball from the hand into the middle of the ring. */
export function aim([x, y, z]: V) {
  const far = Math.max(0.05, Math.hypot(x, z)), up = RIM.y - y;
  // A little over the easiest angle, as players are taught: about 52 degrees from far out and steeper close in.
  const rise = Math.min(1.45, Math.PI / 4 + Math.atan2(up, far) / 2 + 0.11);
  const speed = Math.sqrt((G * far * far) / (2 * Math.cos(rise) ** 2 * (far * Math.tan(rise) - up)));
  return { far, rise, speed };
}

/** Let the ball go at `from`. `error` runs from -1, far too soon, over 0, a clean swish, to 1. `luck` from -1 to 1 pushes a bad one sideways. */
export function shoot(from: V, error = 0, luck = 0): Flight {
  const { far, rise, speed } = aim(from);
  const miss = Math.min(1, Math.abs(error)), quick = speed * (1 + Math.sign(error) * miss * 0.13);
  const turn = luck * miss * Math.min(0.09, 0.5 / far), c = Math.cos(turn), s = Math.sin(turn);
  const dx = -from[0] / far, dz = -from[2] / far, level = quick * Math.cos(rise);
  const ahead: V = [dx * c - dz * s, 0, dx * s + dz * c];
  return start(from, [ahead[0] * level, quick * Math.sin(rise), ahead[2] * level], ahead, 13);
}
/** A soft finish from close in: the lowest arc that drops in without touching iron. */
export function lay(from: V, arena: Arena): Flight {
  const far = Math.max(0.05, Math.hypot(from[0], from[2])), up = RIM.y - from[1], ahead: V = [-from[0] / far, 0, -from[2] / far];
  let ball: Flight | undefined;
  for (let rise = 1.05; rise < 1.52; rise += 0.04) {
    const reach = far * Math.tan(rise) - up;
    if (reach <= 0) continue;
    const speed = Math.sqrt((G * far * far) / (2 * Math.cos(rise) ** 2 * reach)), level = speed * Math.cos(rise);
    ball = start(from, [ahead[0] * level, speed * Math.sin(rise), ahead[2] * level], ahead, 5);
    if (foresee(ball, arena, true) === "made") break;
  }
  return ball ?? shoot(from);
}
/** Any other way to let go of a ball, turning backwards by `spin` about its way ahead. */
export function start(from: V, v: V, ahead: V = [0, 0, -1], spin = 0): Flight {
  return { p: [...from], v: [...v], w: [-ahead[2] * spin, 0, ahead[0] * spin], seconds: 0, owed: 0, touched: false, hits: [], home: [...from], done: false };
}

/** Push the ball out along `n`, turn back the speed that goes in, and let the surface grip the spin. */
function bounce(s: Flight, n: V, depth: number, spring: number, grip: number, what: Hit["what"]) {
  const { p, v, w } = s;
  for (let k = 0; k < 3; k++) p[k] += n[k] * depth;
  const into = dot(v, n);
  if (into >= 0) return;
  if (into < -0.35) s.hits.push({ what, speed: -into });
  const arm: V = [-BALL_R * n[0], -BALL_R * n[1], -BALL_R * n[2]], turn = cross(w, arm);
  const slip = v.map((a, k) => a + turn[k]) as V, along = dot(slip, n);
  for (let k = 0; k < 3; k++) slip[k] -= n[k] * along;
  const fast = Math.hypot(...slip), push = -(1 + (into < -0.35 ? spring : 0)) * into;
  const drag = fast ? Math.min(grip * push, fast / (1 + 1 / HOLLOW)) / fast : 0;
  const change = slip.map((a) => -a * drag) as V, twist = cross(arm, change);
  for (let k = 0; k < 3; k++) {
    v[k] += n[k] * push + change[k];
    w[k] += twist[k] / (HOLLOW * BALL_R * BALL_R);
  }
}

function step(s: Flight, { hoop, ground, spring, walls }: Arena) {
  const { p, v } = s, was = p[1];
  v[1] -= G * STEP;
  for (let k = 0; k < 3; k++) p[k] += v[k] * STEP;
  s.seconds += STEP;
  const out = Math.hypot(p[0], p[2]);

  // The ring: its nearest point, as a small ball.
  if (out < 0.6 && Math.abs(p[1] - RIM.y) < 0.2) {
    const [nx, nz] = out ? [p[0] / out, p[2] / out] : [1, 0], d: V = [p[0] - nx * RIM.r, p[1] - RIM.y, p[2] - nz * RIM.r];
    const gap = Math.hypot(...d) || 1e-6, near = BALL_R + RIM.tube;
    if (gap < near) {
      s.touched = true;
      bounce(s, [d[0] / gap, d[1] / gap, d[2] / gap], near - gap, 0.5, 0.35, "rim");
    }
  }
  // The board, with its edges.
  const bx = Math.max(-BOARD.half, Math.min(BOARD.half, p[0])), by = Math.max(BOARD.low, Math.min(BOARD.high, p[1])), bz = Math.max(BOARD.z - 0.03, Math.min(BOARD.z, p[2]));
  const off: V = [p[0] - bx, p[1] - by, p[2] - bz], gap = Math.hypot(...off);
  if (gap < BALL_R && gap > 1e-6) {
    s.touched = true;
    bounce(s, [off[0] / gap, off[1] / gap, off[2] / gap], BALL_R - gap, 0.68, 0.3, "glass");
  }
  // Down through the ring. The net slows it and lets it out at the bottom.
  if (!s.result && v[1] < 0 && was >= RIM.y && p[1] < RIM.y && out < RIM.r) {
    s.result = "made";
    s.hits.push({ what: "net", speed: Math.hypot(...v) });
  }
  if (s.result === "made" && s.seconds < 9 && p[1] < RIM.y && p[1] > RIM.y - NET && out < RIM.r) {
    const hold = Math.exp(-STEP * 14), narrow = RIM.r - BALL_R - 0.06 * ((RIM.y - p[1]) / NET);
    v[0] *= hold; v[2] *= hold;
    if (v[1] < -2.4) v[1] += (-2.4 - v[1]) * STEP * 9;
    if (out > narrow) { p[0] *= narrow / out; p[2] *= narrow / out; }
    // The way out leans toward the shooter, so nobody has to run after a basket.
    if (p[1] - v[1] * -STEP < RIM.y - NET) {
      const x = s.home[0] - p[0], z = s.home[2] - p[2], far = Math.hypot(x, z) || 1, pace = Math.min(1.9, far * 0.42);
      v[0] = (x / far) * pace; v[2] = (z / far) * pace;
    }
  }
  const place = outward(hoop, p), low = ground(place[0], place[2]) - hoop.floor;
  if (p[1] < low + BALL_R) {
    bounce(s, [0, 1, 0], low + BALL_R - p[1], spring, 0.6, "floor");
    s.result ??= "missed";
    const roll = Math.exp(-STEP * (spring > 0.7 ? 0.45 : 1.6));
    v[0] *= roll; v[2] *= roll;
    if (Math.hypot(...v) < 0.06) s.done = true;
  }
  if (walls) for (const [axis, at, side] of [[0, walls[0], 1], [0, walls[1], -1], [2, walls[2], 1], [2, walls[3], -1]] as const) {
    const depth = BALL_R - (place[axis] - at) * side;
    if (depth <= 0) continue;
    const n = inward({ ...hoop, x: 0, z: 0, floor: 0 }, axis ? [0, 0, side] : [side, 0, 0]);
    bounce(s, n, depth, 0.6, 0.3, "wall");
  }
  // Well below the ring and falling, it cannot go in any more.
  if (!s.result && v[1] < 0 && p[1] < RIM.y - 0.3) s.result = "missed";
  if (s.seconds > 20) s.done = true;
}

/** Move the ball on. `hits` holds what it touched during this call. */
export function fly(s: Flight, arena: Arena, dt: number) {
  s.hits.length = 0;
  s.owed += dt;
  while (s.owed >= STEP && !s.done) {
    step(s, arena);
    s.owed -= STEP;
  }
  return s;
}

/** How a shot will end, before it has flown. With `clean`, iron and glass spoil it. */
export function foresee(from: Flight, arena: Arena, clean = false) {
  const s: Flight = { ...from, p: [...from.p], v: [...from.v], w: [...from.w], home: [...from.home], hits: [] };
  while (!s.result && !s.done && !(clean && s.touched)) step(s, arena);
  return s.result ?? "missed";
}
