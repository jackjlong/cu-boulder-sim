import loop from "./loop.json" with { type: "json" };

// The bus loop as one smooth closed line. scripts/bus-loop.ts works it out from
// the mapped streets and writes loop.json. Pure maths, so the tests can drive it.

export type Point = { x: number; z: number };

/** Spacing of the finished line, in metres. */
export const STEP = 0.5;

export type Route = {
  length: number;
  /** Position, heading (radians, 0 north, as the player's yaw) and curvature at a distance along the loop. */
  at: (distance: number) => { x: number; z: number; yaw: number; bend: number };
  /** Distance along the loop nearest to a point. */
  nearest: (x: number, z: number) => { distance: number; away: number };
  xs: Float64Array;
  zs: Float64Array;
};

export const wrap = (i: number, n: number) => ((i % n) + n) % n;

export function resample(points: Point[], step: number): Point[] {
  const lengths = [0];
  for (let i = 1; i <= points.length; i++) {
    const a = points[i - 1],
      b = points[i % points.length];
    lengths.push(lengths[i - 1] + Math.hypot(b.x - a.x, b.z - a.z));
  }
  const total = lengths[points.length];
  const count = Math.max(8, Math.round(total / step));
  const out: Point[] = [];
  let i = 1;
  for (let k = 0; k < count; k++) {
    const d = (k * total) / count;
    while (lengths[i] < d) i++;
    const a = points[i - 1],
      b = points[i % points.length];
    const t = (d - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1);
    out.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
  }
  return out;
}

/** A route from points that already lie evenly on a closed line. */
export function routeFrom(line: Point[]): Route {
  const n = line.length;
  const xs = Float64Array.from(line, (p) => p.x);
  const zs = Float64Array.from(line, (p) => p.z);
  let length = 0;
  for (let i = 0; i < n; i++) length += Math.hypot(xs[(i + 1) % n] - xs[i], zs[(i + 1) % n] - zs[i]);
  const step = length / n;
  const heading = (i: number, reach: number) =>
    Math.atan2(-(xs[wrap(i + reach, n)] - xs[wrap(i - reach, n)]), -(zs[wrap(i + reach, n)] - zs[wrap(i - reach, n)]));
  const yaws = Float64Array.from(line, (_, i) => heading(i, 2));
  const turn = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  const bends = Float64Array.from(line, (_, i) => turn(yaws[wrap(i - 4, n)], yaws[wrap(i + 4, n)]) / (8 * step));
  return {
    length,
    xs,
    zs,
    at(distance) {
      const f = wrap(distance / step, n);
      const i = Math.floor(f) % n,
        j = (i + 1) % n,
        t = f - Math.floor(f);
      return {
        x: xs[i] + (xs[j] - xs[i]) * t,
        z: zs[i] + (zs[j] - zs[i]) * t,
        yaw: yaws[i] + turn(yaws[i], yaws[j]) * t,
        bend: bends[i] + (bends[j] - bends[i]) * t,
      };
    },
    nearest(x, z) {
      let best = Infinity,
        at = 0;
      for (let i = 0; i < n; i++) {
        const d = (xs[i] - x) ** 2 + (zs[i] - z) ** 2;
        if (d < best) {
          best = d;
          at = i;
        }
      }
      return { distance: at * step, away: Math.sqrt(best) };
    },
  };
}

/** The tightest turn the bus takes, in metres, at the middle of its front axle. */
export const TIGHTEST = 9.5;

/** The loop in the game: down the right-hand lane of the mapped streets. */
export const busLoop = () => routeFrom(resample(loop.line.map(([x, z]) => ({ x, z })), STEP));

let loopLine: Route | undefined;
/** False for a tree whose trunk stands where the buses drive. Three street trees by Broadway do. */
export function clearOfBuses({ x, z }: Point) {
  loopLine ??= busLoop();
  return loopLine.nearest(x, z).away > 2.3;
}
