import type { Part, Sink, Vec } from "../../kit/index.ts";
import { at, cream, deckGrey, pt, roofing, shingles, trim, way, white, type Spot } from "./piKappaFrame.ts";
import { bar, sweep, type Cut } from "./fijiShapes.ts";

// The main roof, from the planes of the laser scan. Over the wide eaves every slope flattens from 30 to 20 degrees.
const kick = { y: 7.5, south: -5.56, north: 6.885, front: -0.6, back: -21.2, inner: -11.49, rearSouth: -2.35 };
const edge = { y: 7.11, south: -6.8, north: 8.15, front: 0.47, back: -22.28, inner: -12.53, rearSouth: -3.72 };
const soffit = 6.97;
/** The door of the rear dormer opens on a passage cut through the eave. */
export const passage = { u: [1.5, 2.7], floor: 6.9, wall: -20.73 } as const;

type Edge = typeof kick;
const corners = (r: Edge): Vec[] => ([
  [r.south, r.front], [r.north, r.front], [r.north, r.back], [r.rearSouth, r.back], [r.rearSouth, r.inner], [r.south, r.inner],
] as Spot[]).map(([u, w]) => [u, r.y, w]);
const up: Vec = [0, 1, 0], down: Vec = [0, -1, 0];
const world = (points: readonly Vec[]) => points.map(([u, y, w]) => at(u, y, w));

function slopes(sink: Sink) {
  const roof = (...points: Vec[]) => sink.face(roofing, world(points), up);
  const [fs, fn, bn, bs, valley, is] = corners(kick), outer = corners(edge), [n, s] = [passage.u[1], passage.u[0]];
  const inner = corners(kick);
  inner.forEach((p, i) => {
    const q = inner[(i + 1) % 6], [a, b] = [outer[i], outer[(i + 1) % 6]];
    if (i !== 2) return roof(p, q, b, a);
    // The back eave stops on both sides of the passage.
    roof(p, [n, kick.y, kick.back], [n, edge.y, edge.back], a);
    roof([s, kick.y, kick.back], q, b, [s, edge.y, edge.back]);
  });
  const peakS: Vec = [-0.17, 10.42, -6.02], peakN: Vec = [2.27, 10.42, -6.02], end: Vec = [2.27, 10.42, -16.3];
  roof(fs, fn, peakN, peakS);
  roof(is, fs, peakS);
  roof(valley, is, peakS, peakN);
  roof(bs, valley, peakN, end);
  roof(fn, bn, end, peakN);
  // The hip at the back, with the notch.
  const y = 7.781, left: Vec = [6.442, y, passage.wall], right: Vec = [-1.907, y, passage.wall];
  roof(left, right, end);
  roof(bn, [n, kick.y, kick.back], [n, y, passage.wall], left);
  roof([s, kick.y, kick.back], bs, right, [s, y, passage.wall]);
  // A short higher ridge joins the two blocks.
  const top = 10.74, a: Vec = [1.78, top, -6.67], b: Vec = [1.78, top, -12.2], low: Vec = [-1.9, 8.59, -12.2], foot: Vec = [1.23, 10.42, -5.98];
  roof(foot, peakN, a);
  roof(a, b, low, [-1.9, 8.59, -9.43], foot);
  roof(peakN, [2.27, 10.42, -12.2], b, a);
  sink.face(roofing, world([b, low, [-1.9, 7.7, -12.2], [2.27, 10.42, -12.2]]), way(0, 0, -1));
}

function eaves(sink: Sink) {
  const under = (u0: number, u1: number, w0: number, w1: number) =>
    sink.face(cream, [at(u0, soffit, w0), at(u1, soffit, w0), at(u1, soffit, w1), at(u0, soffit, w1)], down);
  const [s, n] = passage.u;
  under(edge.south, edge.north, edge.inner, edge.front);
  under(edge.rearSouth, edge.north, -21.31, edge.inner);
  under(edge.rearSouth, s, edge.back, -21.31);
  under(n, edge.north, edge.back, -21.31);
  // Gutter and board along the whole edge, open at the passage.
  const line = ([[s, edge.back], [edge.rearSouth, edge.back], [edge.rearSouth, edge.inner], [edge.south, edge.inner], [edge.south, edge.front],
    [edge.north, edge.front], [edge.north, edge.back], [n, edge.back]] as Spot[]).map(([u, w]) => pt(u, w));
  const gutter: Cut[] = sink.far ? [[-0.06, 6.9], [0, 6.98], [0, 7.12], [-0.12, 7.12]]
    : [[-0.12, 6.9], [-0.08, 6.9], [-0.08, 6.98], [-0.03, 6.99], [0, 7.03], [0, 7.12], [-0.015, 7.12], [-0.015, 7.09], [-0.12, 7.09]];
  sweep(sink, trim, line, gutter);
  // Two boards under the soffit, down to the heads of the upper windows.
  const wall = ([[-2.7, -21.3], [-2.7, -11.19], [-5.7, -11.19], [-5.7, -0.96], [7.1, -0.96], [7.1, -11.19], [6.65, -11.19], [6.65, -21.3]] as Spot[]).map(([u, w]) => pt(u, w));
  sweep(sink, trim, wall, sink.far ? [[0, 6.51], [0.03, 6.51], [0.03, soffit]] : [[0, 6.51], [0.025, 6.51], [0.025, 6.735], [0.04, 6.735], [0.04, soffit]]);
}

/** Sides and floor of the passage. */
function cut(sink: Sink) {
  const [s, n] = passage.u, floor = passage.floor;
  for (const [u, side] of [[s, 1], [n, -1]])
    sink.face(shingles, world([[u, floor - 0.2, passage.wall], [u, 7.78, passage.wall], [u, kick.y, kick.back], [u, edge.y, edge.back], [u, floor - 0.2, edge.back]]), way(side, 0, 0));
  sink.face(deckGrey, world([[s, floor, passage.wall], [n, floor, passage.wall], [n, floor, edge.back], [s, floor, edge.back]]), up);
}

/** Dark leaders from the gutter to the wall, and white pipes to the ground. */
function pipes(sink: Sink) {
  if (sink.far) return;
  const run = (finish: typeof white, ...path: Vec[]) => path.slice(1).forEach((p, i) => bar(sink, finish, at(...path[i]), at(...p), 0.075, 0.06));
  run(trim, [-6.7, 6.95, 0.35], [-6.5, 6.8, 0.1], [-5.78, 6.3, -1.1]);
  run(white, [-5.76, 6.3, -1.12], [-5.76, 0.3, -1.12]);
  run(trim, [-6.7, 6.95, -12.4], [-6.45, 6.75, -12.1], [-5.78, 6.25, -11.05]);
  run(white, [-5.76, 6.25, -11.05], [-5.76, 0.45, -11.05]);
  run(trim, [-3.65, 6.95, -21.9], [-3.4, 6.75, -21.75], [-2.78, 6.2, -21.05]);
  run(white, [-2.76, 6.2, -21.05], [-2.76, 0.5, -21.05]);
}

export const mainRoof: Part = ({ sink }) => {
  slopes(sink);
  eaves(sink);
  cut(sink);
  pipes(sink);
};
