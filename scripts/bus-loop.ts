// Works out the line the campus bus drives and writes src/rides/loop.json.
// Run it again after the mapped streets change:
//   node --experimental-strip-types scripts/bus-loop.ts
import { writeFileSync } from "node:fs";
import { bus, createBus } from "../src/rides/busDriver.ts";
import { pavedDepth } from "../src/rides/ground.ts";
import { type Point, resample, routeFrom, STEP, TIGHTEST, wrap } from "../src/rides/route.ts";
import { testRoads } from "../src/rides/testRoads.ts";

type Line = readonly (readonly number[])[];

/**
 * OSM ways of the loop, in driving order, with how far right of the mapped line
 * the lane runs. A minus sign drives the way backwards.
 *
 * Euclid Avenue, 18th Street, Colorado Avenue and the west leg of Broadway are
 * on the published Fall 2026 Buff Bus map (Routes W and S), in this direction.
 * Regent Drive had Buff Bus stops until 2025 and still has the campus shuttle.
 * One public bus does not make this exact circle today.
 */
const loopWays: readonly (readonly [id: number, right: number])[] = [
  // The slip lane from Broadway, then Euclid Avenue east past the UMC
  [194213827, -1.1],
  [1217975200, -0.8],
  [1217975188, 0.2],
  [17024893, 1.9],
  // 18th Street, north
  [17026164, 1.9],
  // Colorado Avenue, east past Folsom Field
  [46493415, 0.7],
  [1105817286, 2.2],
  [1105817287, 2.2],
  [474293772, 2.2],
  [628385201, 2.2],
  [1455360645, 1.9],
  [105107197, 2.4],
  [37998527, 2.6],
  [1528017406, 2.6],
  [395201961, 2.6],
  [1528017407, 2.6],
  [1342590214, 1.8],
  [1425728078, -1.2],
  // Regent Drive, south and then west past Leeds and C4C
  [628385211, -0.2],
  [1342588031, 3.4],
  [17020517, 2.9],
  [194216328, 1.9],
  [477227306, 1.9],
  [194216322, 1.9],
  [477227305, 1.9],
  [628385209, 3.2],
  [628385207, 3.4],
  [1217975217, 3.4],
  [212055818, 3.4],
  [1547826228, 3.4],
  [1217975218, 2.4],
  [400523690, -0.6],
  // Broadway, north-west
  [43337683, 1.9],
  [1428235475, 1.9],
  [212055812, 1.9],
  [217913344, 1.9],
];

/** Gaussian blur around a closed line. It turns the corners of a map into the curve a bus can steer. */
function soften(points: Point[], sigma: number): Point[] {
  const reach = Math.ceil((sigma * 3) / STEP);
  const weights = Array.from({ length: reach * 2 + 1 }, (_, i) =>
    Math.exp((-0.5 * ((i - reach) * STEP) ** 2) / sigma ** 2),
  );
  const sum = weights.reduce((a, b) => a + b);
  const n = points.length;
  return points.map((_, i) => {
    let x = 0,
      z = 0;
    for (let k = -reach; k <= reach; k++) {
      const p = points[wrap(i + k, n)];
      x += p.x * weights[k + reach];
      z += p.z * weights[k + reach];
    }
    return { x: x / sum, z: z / sum };
  });
}

/** Join mapped ways into a closed line, shift it into the right-hand lane and round the corners. */
function buildRoute(
  lineOf: (id: number) => Line | undefined,
  ways: readonly (readonly [number, number])[] = loopWays,
  sigma = 5.5,
): Point[] {
  const centre: (Point & { right: number })[] = [];
  for (const [signed, right] of ways) {
    const line = lineOf(Math.abs(signed));
    if (!line) throw new Error("No mapped road " + Math.abs(signed));
    const points = signed < 0 ? [...line].reverse() : line;
    for (const [x, z] of points) {
      const last = centre.at(-1);
      if (last && Math.hypot(last.x - x, last.z - z) < 0.6) continue;
      centre.push({ x, z, right });
    }
  }
  // Even steps first, so a long straight and a short kink count the same.
  const even = resample(centre, STEP);
  const n = even.length;
  // The lane offset of the nearest mapped vertex, blurred with the line below.
  const lane = even.map((p) => {
    let best = Infinity,
      right = 0;
    for (let i = 0; i < centre.length; i++) {
      const a = centre[i],
        b = centre[(i + 1) % centre.length];
      const dx = b.x - a.x,
        dz = b.z - a.z;
      const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
      const d = Math.hypot(p.x - a.x - t * dx, p.z - a.z - t * dz);
      if (d < best) {
        best = d;
        right = a.right + (b.right - a.right) * t;
      }
    }
    return right;
  });
  const smooth = soften(even, sigma);
  const shifted = smooth.map((p, i) => {
    const a = smooth[wrap(i - 2, n)],
      b = smooth[wrap(i + 2, n)];
    const dx = b.x - a.x,
      dz = b.z - a.z,
      l = Math.hypot(dx, dz) || 1;
    // Right of travel, with x east and z south.
    return { x: p.x - (dz / l) * lane[i], z: p.z + (dx / l) * lane[i] };
  });
  return relax(soften(shifted, 2.5));
}

/** Ease any corner that is still too tight, and only there. */
function relax(points: Point[]): Point[] {
  let line = points;
  for (let pass = 0; pass < 600; pass++) {
    // Smoothing bunches the points up, so space them out again.
    line = resample(line, STEP);
    const n = line.length;
    const { at, length } = routeFrom(line);
    const tight = new Set<number>();
    for (let i = 0; i < n; i++)
      if (Math.abs(at((i * length) / n).bend) > 1 / TIGHTEST) for (let k = -20; k <= 20; k++) tight.add(wrap(i + k, n));
    if (!tight.size) break;
    for (let k = 0; k < 10; k++) {
      const next = [...line];
      for (const i of tight) {
        const a = line[wrap(i - 1, n)],
          b = line[wrap(i + 1, n)];
        next[i] = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
      }
      line = next;
    }
  }
  return line;
}


/**
 * Where the wheels would cut a corner, swing out before it, as a driver does.
 * Each lap finds how far the wheels leave the paving and moves the line away.
 */
function swingWide(points: Point[]): Point[] {
  const paved = pavedDepth(testRoads.values());
  let line = points;
  for (let lap = 0; lap < 150; lap++) {
    const route = routeFrom(line);
    const n = line.length,
      step = route.length / n;
    const shift = new Float64Array(n);
    let worst = 0;
    const { state, put } = createBus(route, () => bus.top, [0], 0);
    for (let i = 0; i < n; i += 4) {
      put(i * step);
      const cos = Math.cos(state.yaw),
        sin = Math.sin(state.yaw);
      for (const back of [0, bus.wheelbase / 2, bus.wheelbase])
        for (const side of [-1, 1]) {
          const x = state.front.x + side * 1.1 * cos + back * sin,
            z = state.front.z - side * 1.1 * sin + back * cos;
          const over = 0.15 - paved(x, z);
          if (over <= 0) continue;
          worst = Math.max(worst, over);
          // Charge it to the stretch the bus drove just before.
          for (let k = -30; k <= 30; k++) {
            const j = wrap(i - Math.round(back / step / 2) + k, n);
            const push = -side * over * 0.3 * Math.exp(-0.5 * ((k * step) / 6) ** 2);
            if (Math.abs(push) > Math.abs(shift[j])) shift[j] = push;
          }
        }
    }
    if (worst < 0.05) break;
    line = relax(
      soften(
        line.map((p, i) => {
          const { yaw } = route.at(i * step);
          return { x: p.x + shift[i] * Math.cos(yaw), z: p.z - shift[i] * Math.sin(yaw) };
        }),
        1.5,
      ),
    );
    if (lap % 30 === 0) console.log(`lap ${lap}: wheels ${worst.toFixed(2)} m over`);
  }
  return line;
}

const finished = resample(swingWide(buildRoute((id) => testRoads.get(id)?.line)), 2);
const line = finished.map(({ x, z }) => [Math.round(x * 100) / 100, Math.round(z * 100) / 100]);
writeFileSync(
  new URL("../src/rides/loop.json", import.meta.url),
  JSON.stringify({ source: "scripts/bus-loop.ts, from streets \u00a9 OpenStreetMap contributors, ODbL", line }) + "\n",
);
console.log(`${line.length} points, ${(routeFrom(finished).length / 1000).toFixed(2)} km`);
