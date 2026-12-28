import { box, type Part, type Pt, type Vec } from "../../kit/index.ts";
import { aluminium } from "./fijiFinishes.ts";
import { porch } from "./fijiPorch.ts";
import { bar, solid } from "./fijiShapes.ts";

// The aluminium ramp of August 2022, solved from the Daily Camera photograph: a landing level with the porch at its south end,
// then three sections toward 12th Street, turned about nine degrees from the house. The end near the sidewalk is out of the
// picture. The lawn of the game lies higher there, so the slope is gentler than the real one.
const { floor, front, south } = porch;
const start: Pt = [-545.08, 121.62], angle = (9.3 * Math.PI) / 180, along: Pt = [-Math.cos(angle), Math.sin(angle)], across: Pt = [Math.sin(angle), Math.cos(angle)];
const wide = 1.2, joints = [0, 2.2, 4.35, 6.05], long = joints[3];
const at = (t: number, s: number): Pt => [start[0] + along[0] * t + across[0] * s, start[1] + along[1] * t + across[1] * s];

export const ramp: Part = ({ sink, ground, step, low }) => {
  const end = Math.max(ground(...at(long, 0)), ground(...at(long, wide))) + 0.035;
  const height = (t: number) => floor + ((end - floor) * Math.min(long, Math.max(0, t))) / long;
  const p = (t: number, s: number, y = 0): Vec => [at(t, s)[0], height(t) + y, at(t, s)[1]];
  const east = -543.06, far = 122.84;
  // Landing. The plate runs on over the edge of the porch floor.
  const rim: Pt[] = [[front, south - 0.02], [east, south - 0.02], [east, far], [at(0, wide)[0], far], at(0, 0)];
  sink.face(aluminium, rim.map(([x, z]): Vec => [x, floor + 0.006, z]), [0, 1, 0]);
  if (!sink.far) solid(sink, aluminium, [front, east], [floor - 0.12, floor], [south + 0.03, far], { top: false });
  step(rim, () => floor);
  step([at(0, 0), at(long, 0), at(long, wide), at(0, wide)], (x, z) => height((x - start[0]) * along[0] + (z - start[1]) * along[1]));

  sink.face(aluminium, [p(0, 0), p(long, 0), p(long, wide), p(0, wide)], [0, 1, 0]);
  const guard = (a: Vec, b: Vec) => {
    const up = (q: Vec, y: number): Vec => [q[0], q[1] + y, q[2]];
    for (const y of [0.9, 0.46]) bar(sink, aluminium, up(a, y), up(b, y), 0.04);
    if (sink.far) return;
    for (const q of [a, b]) bar(sink, aluminium, up(q, -0.12), up(q, 0.92), 0.05);
    bar(sink, aluminium, up(a, 0.02), up(b, 0.02), 0.02, 0.05);
  };
  for (let i = 1; i < joints.length; i++)
    for (const s of [0.02, wide - 0.02]) {
      // Each section has its own pair of posts, a hand apart at the joints.
      guard(p(joints[i - 1] + (i > 1 ? 0.05 : 0), s), p(joints[i] - 0.05, s));
      if (sink.far) continue;
      const [a, b] = [p(joints[i - 1], s, -0.05), p(joints[i], s, -0.05)];
      bar(sink, aluminium, a, b, 0.03, 0.09);
      const [x, z] = at(joints[i - 1], s);
      bar(sink, aluminium, [x, ground(x, z) - 0.05, z], [x, height(joints[i - 1]) - 0.05, z], 0.04);
    }
  guard([at(0, wide)[0] + 0.04, floor, far - 0.02], [east, floor, far - 0.02]);
  guard([east - 0.02, floor, far - 0.02], [east - 0.02, floor, 121.05]);
  if (!sink.far) solid(sink, aluminium, [east - 0.04, east], [ground(east, far) - 0.05, floor], [far - 0.04, far]);

  const strip = (a: Pt, b: Pt) => {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n: Pt = [((b[1] - a[1]) / d) * 0.04, ((a[0] - b[0]) / d) * 0.04];
    low([[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]]);
  };
  strip(at(0, 0), at(long, 0));
  strip(at(0, wide), at(long, wide));
  low(box(at(0, wide)[0], east, far - 0.06, far + 0.02));
  low(box(east - 0.06, east + 0.02, south - 0.1, far));
};
