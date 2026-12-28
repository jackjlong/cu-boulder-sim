import { box, turnedShaft, type Part, type Pt, type Sink, type Vec } from "../../kit/index.ts";
import { decking, red, roofing, white, whiteBlock } from "./fijiFinishes.ts";
import { bar, solid, sweep, type Cut } from "./fijiShapes.ts";

// The porch, solved from six photographs whose cameras agree with the laser scan to 4 cm. The floor, the beam and the gutter
// are levels of the scan's frame. Plan: x runs back from the street, z from the north end to the south end.
export const porch = {
  floor: 16.76, front: -545.08, wall: -542.42, north: 113.33, south: 121.15,
  beam: 19.35, eave: 19.95, columns: [113.6, 117.27, 120.9], row: -544.95, stairs: [114.52, 116.33],
} as const;
const { floor, front, wall, north, south, beam, columns, row } = porch;
const [stairNorth, stairSouth] = porch.stairs;
/** Going of a step. The two treads and the ground make three risers. The real walk lies 0.25 m lower and has four. */
const going = 0.3, risers = 3;
export const stairFoot = front - going * risers;

/** Round wooden column with a square cap: a ring under the neck and a flat base block. */
function column(sink: Sink, x: number, z: number) {
  if (sink.far) return solid(sink, white, [x - 0.08, x + 0.08], [floor, beam], [z - 0.08, z + 0.08], { top: false, bottom: false });
  solid(sink, white, [x - 0.155, x + 0.155], [floor, floor + 0.05], [z - 0.155, z + 0.155], { bottom: false });
  solid(sink, white, [x - 0.12, x + 0.12], [beam - 0.062, beam], [z - 0.12, z + 0.12], { top: false });
  turnedShaft(sink, white, [x, floor, z], [
    [0.05, 0.124], [0.07, 0.134], [0.095, 0.132], [0.112, 0.112], [0.125, 0.092], [0.15, 0.087], [0.95, 0.085], [2.36, 0.074],
    [2.363, 0.083], [2.388, 0.083], [2.392, 0.075], [2.455, 0.075], [2.46, 0.086], [2.5, 0.1], [2.53, 0.108],
  ], 20);
}

/** Square pickets between two rails, along the porch edge from one point to another. */
function rail(sink: Sink, a: Vec, b: Vec, high: number, gap: number, finish = white, thick = 0.032) {
  const lift = (p: Vec, y: number): Vec => [p[0], p[1] + y, p[2]];
  bar(sink, finish, lift(a, high), lift(b, high), 0.07, 0.05);
  if (sink.far) return;
  bar(sink, finish, lift(a, 0.045), lift(b, 0.045), 0.045, 0.045);
  const n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / gap);
  sink.quiet = true;
  for (let i = 1; i < n; i++) {
    const p = [0, 1, 2].map((k) => a[k] + ((b[k] - a[k]) * i) / n) as unknown as Vec;
    solid(sink, finish, [p[0] - thick / 2, p[0] + thick / 2], [p[1] + 0.05, p[1] + high - 0.02], [p[2] - thick / 2, p[2] + thick / 2], { top: false, bottom: false });
  }
  sink.quiet = false;
}

const gutter: Cut[] = [[0, -0.095], [0.05, -0.095], [0.1, -0.045], [0.1, 0], [0.084, 0], [0.084, -0.015], [0, -0.015]];
/** A white box gutter with its top at `y`. */
export const hang = (sink: Sink, line: readonly Pt[], y: number) =>
  sweep(sink, white, line, sink.far ? [[0, y - 0.095], [0.1, y - 0.095], [0.1, y], [0, y]] : gutter.map(([out, v]): Cut => [out, y + v]));

/** A square downpipe through the points given. */
export function downpipe(sink: Sink, path: readonly Vec[]) {
  if (!sink.far) for (let i = 1; i < path.length; i++) bar(sink, white, path[i - 1], path[i], 0.075, 0.06);
}

export const frontPorch: Part = ({ sink, ground, step, low, wall: stop }) => {
  const foot = ground(stairFoot, 115.4), rise = (floor - foot) / risers;
  // Painted block to the ground, a white board over it, and the dark ends of the floor boards.
  const under = Math.min(ground(front, north), ground(front, south)) - 0.35;
  solid(sink, whiteBlock, [front + 0.02, wall], [under, floor - 0.21], [north + 0.02, south - 0.02], { back: false, top: false, bottom: false });
  solid(sink, white, [front + 0.01, wall], [floor - 0.21, floor - 0.035], [north + 0.01, south - 0.01], { back: false, top: false, bottom: false });
  solid(sink, decking, [front - 0.02, wall], [floor - 0.035, floor], [north - 0.02, south + 0.02], { back: false, bottom: false });
  step(box(front, wall, north, south), () => floor);

  for (let i = 1; i < risers; i++)
    solid(sink, "concrete", [front - going * i, front - going * (i - 1) + 0.02], [foot - 0.3, floor - rise * i], [stairNorth, stairSouth], { back: false, bottom: false });
  const climb = (x: number) => Math.min(risers, Math.max(0, (front - x) / going));
  step(box(stairFoot, front, stairNorth, stairSouth), (x) => floor - rise * climb(x), (x) => floor - rise * Math.min(risers, Math.floor(climb(x) + 1)));

  for (const z of columns) {
    column(sink, row, z);
    stop(box(row - 0.12, row + 0.12, z - 0.12, z + 0.12));
  }
  // The two at the back stand against the wall.
  for (const z of [113.57, 120.9]) {
    column(sink, wall - 0.16, z);
    stop(box(wall - 0.28, wall, z - 0.12, z + 0.12));
  }

  // Beam, ceiling, the slanted underside of the eave, and the gutter.
  const [n0, s0] = [north + 0.13, south - 0.11];
  solid(sink, white, [front, front + 0.27], [beam, 19.8], [n0, s0], { top: false });
  for (const z of [n0, s0 - 0.26]) solid(sink, white, [front + 0.27, wall], [beam, 19.8], [z, z + 0.26], { top: false, front: false, back: false });
  sink.face(white, [[front + 0.27, 19.74, n0 + 0.26], [wall, 19.74, n0 + 0.26], [wall, 19.74, s0 - 0.26], [front + 0.27, 19.74, s0 - 0.26]], [0, -1, 0]);
  const outer: Pt[] = [[-542.9, 112.95], [-545.32, 112.95], [-545.32, 121.51], [-542.9, 121.51]];
  const inner: Pt[] = [[-542.9, n0], [front, n0], [front, s0], [-542.9, s0]];
  if (!sink.far) {
    for (let i = 0; i < 3; i++)
      sink.face(white, [inner[i], inner[i + 1]].map(([x, z]): Vec => [x, 19.79, z]).concat([outer[i + 1], outer[i]].map(([x, z]): Vec => [x, 19.865, z])), [0, -1, 0]);
    sweep(sink, white, inner, [[0, 19.67], [0.018, 19.67], [0.018, 19.7], [0.045, 19.75], [0.045, 19.79]]);
  }
  // The gutter turns outward again at the house and catches the curved foot of the main roof on both sides.
  const main = -543.1;
  hang(sink, [[main, 112.6], [main, 112.95], outer[1], outer[2], [main, 121.51], [main, 121.8]], porch.eave);
  const y = 20.2, lip = porch.eave - 0.02, a: Pt[] = [[wall, 113.8], [-544.45, 113.8], [-544.45, 120.66], [wall, 120.66]], b: Pt[] = [[wall, 112.95], outer[1], outer[2], [wall, 121.51]];
  for (let i = 0; i < 3; i++) sink.face(roofing, [b[i], b[i + 1]].map(([x, z]): Vec => [x, lip, z]).concat([a[i + 1], a[i]].map(([x, z]): Vec => [x, y, z])), [0, 1, 0]);
  sink.face(roofing, a.map(([x, z]): Vec => [x, y, z]), [0, 1, 0]);
  downpipe(sink, [[-543.05, 19.86, 121.66], [-542.66, 19.5, 121.5], [-542.47, 19.42, 121.5], [-542.47, floor + 0.05, 121.5], [-542.6, floor - 0.1, 121.56]]);
  downpipe(sink, [[-543.05, 19.86, 112.8], [-542.66, 19.5, 113.03], [-542.47, 19.42, 113.03], [-542.47, floor - 0.25, 113.03], [-542.6, floor - 0.38, 113]]);

  // White rails. The south end is open to the ramp of 2022.
  const edge = front + 0.05, side = north + 0.09;
  for (const [p, q] of [
    [[edge, floor, 113.7], [edge, floor, stairNorth]], [[edge, floor, stairSouth], [edge, floor, 117.18]], [[edge, floor, 117.36], [edge, floor, 120.8]],
    [[row + 0.08, floor, side], [wall - 0.24, floor, side]],
  ] as [Vec, Vec][]) {
    rail(sink, p, q, 0.665, 0.13);
    low(box(Math.min(p[0], q[0]) - 0.04, Math.max(p[0], q[0]) + 0.04, Math.min(p[2], q[2]) - 0.04, Math.max(p[2], q[2]) + 0.04));
  }
  for (const z of [stairNorth + 0.01, stairSouth - 0.01]) {
    const x = front - 0.95, top = ground(x, z) + 0.8;
    if (!sink.far) {
      solid(sink, white, [x - 0.05, x + 0.05], [top - 1, top], [z - 0.05, z + 0.05]);
      solid(sink, white, [edge - 0.05, edge + 0.05], [floor, floor + 0.84], [z - 0.05, z + 0.05]);
      rail(sink, [x, top - 0.76, z], [edge, floor + 0.06, z], 0.78, 0.125);
    }
    low(box(x - 0.05, front + 0.1, z - 0.05, z + 0.05));
  }
};

/** The red balcony over the porch: a deep top board, square pickets and posts with kickers down to the roof. */
export const balcony: Part = ({ sink }) => {
  const x = -544.78, [z0, z1] = [113.82, 120.68], back = -542.62, base = 20.18, top = 21.23, roof = 20.05;
  const boards = (a: Vec, b: Vec, across: 0 | 2) => {
    const long = b[across] - a[across];
    const put = (t0: number, t1: number, y: readonly [number, number], thick: number, out = 0) => {
      const s = [a[across] + t0, a[across] + t1].sort((p, q) => p - q) as [number, number];
      const w = [a[2 - across] - thick / 2 + out, a[2 - across] + thick / 2 + out] as [number, number];
      if (across) solid(sink, red, w, y, s);
      else solid(sink, red, s, y, w);
    };
    put(0, long, [top - 0.2, top - 0.035], 0.045);
    put(0, long, [top - 0.035, top], 0.13);
    put(0, long, [base, base + 0.11], 0.045);
    if (sink.far) return;
    const n = Math.round(Math.abs(long) / 0.13);
    sink.quiet = true;
    for (let i = 1; i < n; i++) put((long * i) / n - 0.018, (long * i) / n + 0.018, [base + 0.08, top - 0.18], 0.036, across ? 0.03 : 0);
    sink.quiet = false;
  };
  boards([x, 0, z0], [x, 0, z1], 2);
  for (const z of [z0 + 0.04, z1 - 0.04]) boards([x, 0, z], [back, 0, z], 0);
  for (const [i, z] of [z0 + 0.05, 115.57, 117.27, 118.99, z1 - 0.05].entries()) {
    solid(sink, red, [x - 0.045, x + 0.05], [roof, top - 0.035], [z - 0.047, z + 0.047], { bottom: false });
    if (!sink.far && i % 4) bar(sink, red, [x - 0.04, 20.56, z], [x - 0.24, roof + 0.02, z + 0.02], 0.04, 0.085);
  }
};
