import { block, facing, type Finish, type Part, type Sink, type Vec } from "../../kit/index.ts";
import { white } from "./piKappaAlphaWalls.ts";

// The working side of the Pi Kappa Alpha house: the power lines, conduits and meters over the garage doors. Read from the two
// photographs taken in the parking lot. South of the service the lower conduits are partly behind trees and cars.

/** The east wall. */
const WALL = -518.35;

/** A square pipe through a list of points [z, height], this far out from the wall. */
function pipe(sink: Sink, finish: Finish, out: number, half: number, path: readonly (readonly [z: number, y: number])[]) {
  for (let i = 1; i < path.length; i++) {
    const [z0, y0] = path[i - 1], [z1, y1] = path[i], long = Math.hypot(z1 - z0, y1 - y0);
    const dz = (-(y1 - y0) / long) * half, dy = ((z1 - z0) / long) * half;
    const p = (z: number, y: number, s: number, w: number): Vec => [WALL + w, y + dy * s, z + dz * s];
    const a = out - half, b = out + half;
    sink.face(finish, [p(z0, y0, -1, b), p(z1, y1, -1, b), p(z1, y1, 1, b), p(z0, y0, 1, b)], [1, 0, 0]);
    for (const s of [-1, 1]) sink.face(finish, [p(z0, y0, s, a), p(z1, y1, s, a), p(z1, y1, s, b), p(z0, y0, s, b)], [0, dy * s, dz * s]);
  }
}

export const services: Part = ({ sink }) => {
  if (sink.far) return;
  const f = facing(WALL, 0, 0, 90), at = (z0: number, z1: number): readonly [number, number] => [-Math.max(z0, z1), -Math.min(z0, z1)];
  // Eight conduits run south from the meters and end one after another. Six more run to the north corner.
  const ends = [337, 333.4, 330, 327.2, 323.6, 320.4, 317.2, 315];
  sink.quiet = true;
  ends.forEach((end, i) => {
    const y = 26.27 - i * 0.07, down = 311.95 + i * 0.085;
    pipe(sink, "steel", 0.05, 0.024, [[end, y], [down + 0.3, y], [down + 0.08, y - 0.1], [down, y - 0.32], [down, 25.3]]);
  });
  for (let i = 0; i < 6; i++) {
    const y = 26.32 - i * 0.07, down = 310.62 - i * 0.085;
    pipe(sink, "steel", 0.05, 0.024, [[307.02, y], [down - 0.3, y], [down - 0.08, y - 0.1], [down, y - 0.32], [down, 25.3]]);
  }
  // Risers to the upper rooms, and the dark downpipe.
  for (const [z, top, foot] of [[337.4, 30.2, 26.2], [333.6, 28.7, 26.1], [322, 30.1, 25.9], [316.9, 29.9, 26.2]])
    pipe(sink, "steel", 0.05, 0.03, [[z, top], [z, foot + 0.2], [z - 0.2, foot]]);
  sink.quiet = false;
  pipe(sink, "copper", 0.07, 0.05, [[319.5, 31.75], [319.5, 25.65]]);
  // Meter cabinets, and the two masts that bring in the lines.
  for (const [z0, z1, y0, y1, out] of [[311.35, 312.75, 24.45, 25.32, 0.24], [310.05, 310.75, 23.95, 25.32, 0.24], [310.75, 311.35, 23.85, 24.9, 0.3]])
    block(sink, "steel", f, at(z0, z1), [y0, y1], [0, out]);
  sink.quiet = true;
  for (const y of [24.2, 24.6, 25]) block(sink, white, f, at(310.25, 310.5), [y - 0.11, y + 0.11], [0.24, 0.34]);
  sink.quiet = false;
  for (const z of [311.04, 310.82]) pipe(sink, "steel", 0.17, 0.045, [[z, 28.1], [z, 24.8]]);
  block(sink, "metal", f, at(310.6, 311.5), [28.05, 28.12], [0.05, 0.22]);
  // The gooseneck lamp by the north door, two flood lights and the window air conditioner.
  pipe(sink, "steel", 0.3, 0.02, [[308.9, 25.95], [308.25, 26], [308.15, 25.85]]);
  block(sink, white, f, at(307.95, 308.35), [25.72, 25.86], [0.12, 0.52]);
  for (const y of [27.05, 29.75]) block(sink, white, f, at(319.95, 320.1), [y, y + 0.14], [0, 0.16]);
  block(sink, "steel", f, at(314.95, 315.6), [26.5, 26.92], [-0.05, 0.36]);
  block(sink, "dark", f, at(315, 315.45), [26.55, 26.87], [0.36, 0.364]);
};

// Ivy over the south end of the wall. The corner photograph shows where it leaves the windows free.
const panes = [[341.42, 0.86], [338.87, 0.36], [336.49, 0.82]];
const vines = [[342.45, 0.7, 25.5, 5.9], [341.3, 1.9, 25.3, 1.1], [341.4, 1.7, 28, 1.05], [340.15, 1.3, 25.4, 6.2], [339.5, 0.8, 25.6, 5.2], [338.1, 0.9, 27.6, 3.9], [339.2, 3, 30.6, 1.1], [337.5, 0.5, 26.4, 3]];
export const ivy: Part = ({ sink }) => {
  if (sink.far) return;
  const f = facing(WALL, 0, 0, 90);
  let seed = 7177;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  sink.quiet = true;
  for (const [middle, wide, foot, high] of vines) for (let i = 0; i < wide * high * 78; i++) {
    const up = random(), z = middle + (random() + random() - 1) * wide * 0.72 * (1.1 - 0.4 * up) + 0.12 * Math.sin(up * high * 3), y = foot + up * high;
    const r = 0.06 + random() * 0.07;
    if (z > 342.7 || y > 31.95 || panes.some(([at, half]) => Math.abs(z - at) < half + r && [26.36, 29.06].some((sill) => y > sill - r && y < sill + 1.45 + r))) continue;
    const leaf = f.shift(-z, y, 0.03 + random() * 0.13).turned((random() - 0.5) * 90), light = 0.35 + random() * 0.85, lean = (random() - 0.5) * r;
    sink.tone = i % 9 ? [0.13 * light, 0.23 * light, 0.065 * light] : [0.27 * light, 0.17 * light, 0.075 * light];
    sink.face(white, [leaf.at(-r, -lean), leaf.at(lean, -1.4 * r, 0.6 * r), leaf.at(r, lean), leaf.at(0, 0.7 * r)], leaf.out);
  }
  sink.tone = [1, 1, 1];
  sink.quiet = false;
};
