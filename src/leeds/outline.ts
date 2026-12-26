import type { Ring } from "../site.ts";
import { steps } from "./koelbel.ts";
import { axis, flip } from "./openings.ts";
import { bridge, tower } from "./rustandy.ts";
import { arch, lowEast, lowNorth, lowSouth, lowWest } from "./wing.ts";

// What stops the walker: the walls at ground level as they are drawn, with the porches and the passage left open.

type P = [number, number];
const ring = (points: P[]): Ring => points.map(([x, z]) => ({ x, z }));
const box = (x0: number, x1: number, z0: number, z1: number) => ring([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
const round = (x: number, z: number, r: number) =>
  ring(Array.from({ length: 8 }, (_, i): P => [x + Math.sin((i * Math.PI) / 4) * r, z + Math.cos((i * Math.PI) / 4) * r]));

const front: P[] = [[602, 369.8], [608.15, 370], [617.52, 370], [617.52, 376], [627.76, 376], [627.76, 371.5]];
const walls = ring([
  ...front,
  ...front.slice(1).reverse().map(([x, z]): P => [flip(x), z]),
  [661.8, 369.8], [661.8, 350.5], [648.3, 350.5], [648.3, lowSouth], [lowEast + 0.62, lowSouth], [lowEast + 0.62, lowNorth], [641.3, lowNorth],
  [641.3, tower.z1], [tower.x1, tower.z1], [tower.x1, tower.z0], [tower.x0, tower.z0], [tower.x0, tower.z1],
  [617.2, tower.z1], [617.2, lowNorth], [lowWest, lowNorth], [lowWest, lowSouth], [615.45, lowSouth], [615.45, arch.north], [611.28, arch.north], [611.28, arch.north + 0.5], [arch.back, arch.north + 0.5], [arch.back, arch.south], [arch.x, arch.south], [602, 350.5],
]);

export const outline: Ring[] = [
  walls,
  // The arched porch: its corner, the wall beside the doorway and two columns.
  ring([[arch.x, arch.north], [609.42, arch.north], [609.42, 344.7], [608.7, 344.7], [608.7, 344.85], [arch.x, 344.85]]),
  round(arch.x + 0.24, arch.middle - 1.4, 0.36),
  round(arch.x + 0.24, arch.middle + 1.4, 0.36),
  // Piers of the west canopy.
  box(606.42, 607.42, 293.85, 294.3),
  box(606.42, 607.42, 300.95, 301.4),
  // Under the bridge, north of the passage, and the two sheds.
  box(bridge.glass + 0.7, bridge.x1 - 0.7, bridge.z0, bridge.passage),
  box(610.1, 614, 246, 251.4),
  box(646.2, 651, 254.5, 258.9),
  // Porch columns and the stones beside the steps.
  ...[-92, -30, 30, 92].map((angle) => round(axis + Math.sin((angle * Math.PI) / 180) * 3.72, 376.6 + Math.cos((angle * Math.PI) / 180) * 3.72, 0.66)),
  ...[-1, 1].map((s) => box(axis + s * 2.46 - 0.33, axis + s * 2.46 + 0.33, steps.top - 0.75, steps.top + (steps.count - 1) * steps.tread + 0.62)),
];
