import { bankFoot, bankY } from "../stadium/field.ts";
import { centre, lower, lowerR, lowerY, midfield, pitch, southWalk, turfAt } from "../stadium/plan.ts";

// Flight of a kicked football and what it can hit. Plain numbers in world metres and seconds, so tests can run it.

export type V = { x: number; y: number; z: number };

/** The south goal: one bar 3.05 m up and two uprights, where `furniture` in src/stadium/field.ts draws them. */
export const goal = {
  x: midfield.x, z: pitch.south, bar: turfAt(midfield.x) + 3.05, half: 2.87, top: turfAt(midfield.x) + 13.75, barR: 0.08, postR: 0.05,
};
/** Net raised between the two poles on the bank for a kick. It stops the ball. */
export const net = { x0: 329.15, x1: 343.4, z: -11.5, y0: -17.2, y1: -3.5 };

/** Half the length of a football and half its width. */
export const size = { long: 0.142, wide: 0.086 };
const GRAVITY = 9.81;
/** Air drag per metre: air at 1,650 m, a ball that tumbles end over end, 0.41 kg. */
const DRAG = 0.0098;
/** Lift of the backspin and sideways pull of a hooked ball, as shares of drag. */
const LIFT = 0.1;
const STEP = 1 / 480;
/** Slowest and fastest a kick leaves the foot, and how steeply it rises. */
export const strike = { slow: 13, fast: 31, rise: (38 * Math.PI) / 180 };

export type Outcome = "good" | "wide left" | "wide right" | "short" | "no good";
export type Hit = "bar" | "post" | "net" | "turf" | "crowd";
export type Flight = {
  p: V;
  v: V;
  /** Turn end over end so far, and its speed in radians a second. */
  turn: number;
  spin: number;
  /** Sideways curl, positive to the kicker's right. */
  curl: number;
  seconds: number;
  /** Direction the kick started in, level: 0 is due south at the goal, positive to the kicker's right (west). */
  aim: number;
  outcome?: Outcome;
  /** When the outcome was known. */
  settled?: number;
  /** What the ball touched in the last step, for sound and pictures. */
  hits: { what: Hit; speed: number }[];
  /** It has met the bar or an upright. */
  rang: boolean;
  /** Nothing moves any more, or the crowd has the ball. */
  done: boolean;
  caught: boolean;
};

/** Metres from the goal for a field goal of so many yards. */
export const YARD = 0.9144;
export const spotFor = (yards: number, side = 0): V => {
  const x = goal.x + side * 6.1;
  return { x, y: turfAt(x), z: goal.z - yards * YARD };
};

/** `power` 0 to 1. `aim` in radians, positive to the kicker's right. `curl` is a pull to the right, or to the left below 0. */
export function kickOff(spot: V, power: number, aim: number, curl = 0): Flight {
  const speed = strike.slow + (strike.fast - strike.slow) * Math.max(0, Math.min(1, power));
  // The kicker looks south, so right is west.
  const flat = speed * Math.cos(strike.rise);
  return {
    p: { x: spot.x, y: spot.y + size.long, z: spot.z },
    v: { x: -Math.sin(aim) * flat, y: speed * Math.sin(strike.rise), z: Math.cos(aim) * flat },
    turn: 0, spin: 26 + 12 * power, curl, seconds: 0, aim, hits: [], rang: false, done: false, caught: false,
  };
}

/** Radius of the ball toward a direction, given where its long axis points. */
function radiusToward(turn: number, aim: number, nx: number, ny: number, nz: number) {
  const s = Math.sin(turn);
  const along = nx * -Math.sin(aim) * s + ny * Math.cos(turn) + nz * Math.cos(aim) * s;
  return Math.hypot(size.long * along, size.wide * Math.sqrt(Math.max(0, 1 - along * along)));
}

/** Ground, bank or the slope of heads above the rows behind the goal. */
export function floorUnder(x: number, z: number): { y: number; what: Hit } {
  const dx = x - centre.x, dz = z - centre.z;
  const r = dz > 0 ? Math.hypot(dx, dz) : Math.abs(dx);
  if (r < southWalk.wall) {
    if (dz > 0) {
      const degrees = (Math.atan2(dx, dz) * 180) / Math.PI;
      if (Math.abs(degrees) < 58 && r > bankFoot(degrees)) return { y: bankY(degrees, r), what: "turf" };
    }
    return { y: turfAt(x), what: "turf" };
  }
  const row = Math.max(0, Math.min(lower.rows - 1, (r - lowerR(0)) / lower.tread));
  const i = Math.floor(row);
  return { y: lowerY(i) + (lowerY(i + 1) - lowerY(i)) * (row - i) + 1.1, what: "crowd" };
}

/** Share of the wind that reaches down into the bowl. */
export const gust = (height: number) => 0.55 + 0.45 * Math.max(0, Math.min(1, height / 14));

function bounce(f: Flight, n: V, depth: number, spring: number, grip: number, what: Hit) {
  const { v, p } = f;
  const into = v.x * n.x + v.y * n.y + v.z * n.z;
  p.x += n.x * depth; p.y += n.y * depth; p.z += n.z * depth;
  if (into >= 0) return;
  if (into < -0.6) f.hits.push({ what, speed: -into });
  if (what === "bar" || what === "post") f.rang = true;
  for (const k of ["x", "y", "z"] as const) {
    const along = v[k] - into * n[k];
    v[k] = along * grip - into * n[k] * spring;
  }
  f.spin *= 0.55;
  f.curl *= 0.3;
}

function step(f: Flight, wind: { x: number; z: number }) {
  const { p, v } = f, oldZ = p.z, oldX = p.x, oldY = p.y;
  const blow = gust(p.y - goal.bar + 3.05);
  const rx = v.x - wind.x * blow, ry = v.y, rz = v.z - wind.z * blow, fast = Math.hypot(rx, ry, rz);
  const k = DRAG * fast, flat = Math.hypot(rx, rz) || 1;
  // Backspin lifts, and a hooked ball is pulled sideways. Right of the flight is (-rz, rx) when it heads south.
  const side = f.curl * k;
  const lift = k * LIFT * Math.min(1, f.spin / 20);
  v.x += (-k * rx + (-rz / flat) * side * flat - lift * ry * (rx / flat)) * STEP;
  v.y += (-GRAVITY - k * ry + lift * flat) * STEP;
  v.z += (-k * rz + (rx / flat) * side * flat - lift * ry * (rz / flat)) * STEP;
  p.x += v.x * STEP; p.y += v.y * STEP; p.z += v.z * STEP;
  f.turn += f.spin * STEP;
  f.seconds += STEP;

  // Crossbar and uprights, as round bars.
  if (Math.abs(p.z - goal.z) < 0.4) {
    if (Math.abs(p.x - goal.x) < goal.half + 0.2) {
      const y = p.y - goal.bar, z = p.z - goal.z, d = Math.hypot(y, z) || 1e-6, r = goal.barR + radiusToward(f.turn, f.aim, 0, y / d, z / d);
      if (d < r) bounce(f, { x: 0, y: y / d, z: z / d }, r - d, 0.52, 0.86, "bar");
    }
    if (p.y > goal.bar - 0.1 && p.y < goal.top)
      for (const s of [-1, 1]) {
        const x = p.x - goal.x - s * goal.half, z = p.z - goal.z, d = Math.hypot(x, z) || 1e-6, r = goal.postR + radiusToward(f.turn, f.aim, x / d, 0, z / d);
        if (d < r) bounce(f, { x: x / d, y: 0, z: z / d }, r - d, 0.52, 0.88, "post");
      }
  }

  // The moment the ball passes the goal. Once it is through, nothing after can change it.
  if (!f.outcome && oldZ < goal.z && p.z >= goal.z) {
    const t = (goal.z - oldZ) / (p.z - oldZ), x = oldX + (p.x - oldX) * t - goal.x, y = oldY + (p.y - oldY) * t;
    // Above the uprights the ball has to pass inside their outer edges.
    const inside = Math.abs(x) < goal.half + (y > goal.top ? goal.postR : 0);
    f.outcome = inside && y > goal.bar ? "good" : f.rang ? "no good" : y <= goal.bar && Math.abs(x) < goal.half + 3 ? "short" : x > 0 ? "wide left" : "wide right";
    f.settled = f.seconds;
  }

  // The net behind the goal.
  if (oldZ < net.z && p.z >= net.z && p.x > net.x0 && p.x < net.x1 && p.y > net.y0 && p.y < net.y1) {
    f.hits.push({ what: "net", speed: Math.hypot(v.x, v.y, v.z) });
    p.z = net.z - 0.05;
    v.z *= -0.06; v.x *= 0.15; v.y *= 0.2;
    f.spin *= 0.15;
  }

  const floor = floorUnder(p.x, p.z);
  if (floor.what === "crowd") {
    if (p.y < floor.y) {
      f.hits.push({ what: "crowd", speed: Math.hypot(v.x, v.y, v.z) });
      f.caught = f.done = true;
    }
  } else {
    const rest = radiusToward(f.turn, f.aim, 0, 1, 0);
    if (p.y - floor.y < rest) {
      // A football never bounces straight: how far its point leans decides where it goes.
      const lean = Math.sin(f.turn * 2) * 0.22;
      bounce(f, { x: 0, y: 1, z: 0 }, rest - (p.y - floor.y), 0.46, 0.74, "turf");
      if (Math.abs(v.y) > 1) v.z += lean * Math.abs(v.y);
      if (Math.abs(v.y) < 0.35) v.y = 0;
      if (Math.hypot(v.x, v.z) < 0.25 && v.y === 0) {
        v.x = v.z = f.spin = 0;
        f.done = true;
      }
      if (!f.outcome) { f.outcome = f.rang ? "no good" : "short"; f.settled = f.seconds; }
    }
  }
  if (!f.outcome && v.z < -0.5 && p.z < goal.z) { f.outcome = f.rang ? "no good" : "short"; f.settled = f.seconds; }
  if (f.seconds > 14) f.done = true;
}

/** Move the ball on. `hits` holds what it touched during this call. */
export function fly(f: Flight, wind: { x: number; z: number }, dt: number) {
  f.hits.length = 0;
  for (let left = dt; left > 1e-9 && !f.done; left -= STEP) step(f, wind);
  return f;
}

/** Least power that clears the bar by half a metre in still air, straight at the goal. Undefined when out of reach. */
export function powerFor(yards: number, side = 0): number | undefined {
  const spot = spotFor(yards, side), aim = Math.atan2(spot.x - goal.x, goal.z - spot.z);
  const clears = (power: number) => {
    const f = kickOff(spot, power, aim);
    while (!f.outcome && !f.done) { if (f.p.z + f.v.z * STEP >= goal.z) return f.p.y > goal.bar + 0.5; step(f, { x: 0, z: 0 }); f.hits.length = 0; }
    return false;
  };
  if (!clears(1)) return undefined;
  let [lo, hi] = [0, 1];
  for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (clears(m)) hi = m; else lo = m; }
  return hi;
}
/** The aim, in radians, that points straight at the middle of the goal. */
export const straightAt = (spot: V) => Math.atan2(spot.x - goal.x, goal.z - spot.z);
