import { Frame, block, box, type Finish, type Part, type Sink, type Vec } from "../../kit/index.ts";
import { chance, single } from "./kappaAlphaThetaFront.ts";

// Two red barberries beside the front walk and the iron bench before the left terrace of Kappa Alpha Theta.

type Bush = readonly [x: number, z: number, radius: number, height: number];
const paint = (...list: [number, number, number][]) => list.map((color) => single(color, 0.4));
const reds = paint([0.15, 0.028, 0.032], [0.09, 0.018, 0.024], [0.25, 0.055, 0.05], [0.07, 0.05, 0.02]);
export const greens = paint([0.055, 0.12, 0.025], [0.03, 0.075, 0.015], [0.1, 0.18, 0.04]);

/** A small clipped plant: a dark lumpy heart with upright sprigs standing out of it. `foot` is the middle of its underside. */
export function leaves(sink: Sink, [x, y, z]: Vec, radius: number, high: number, sprigs: number, colours: readonly Finish[]) {
  // How far the plant reaches at a share of its height, a little uneven all around.
  const reach = (up: number, turn: number) => radius * Math.sqrt(Math.max(0, 1 - (up - 0.45) ** 2 / 0.36)) * (0.9 + 0.1 * Math.sin(turn * 3 + x) * Math.sin(turn * 5 + up * 6));
  const heart = (i: number, j: number): Vec => { const turn = (i / 12) * 2 * Math.PI, up = j / 6, d = reach(up, turn) * 0.84; return [x + Math.cos(turn) * d, y + up * high * 0.92, z + Math.sin(turn) * d]; };
  sink.quiet = false;
  for (let i = 0; i < 12; i++) for (let j = 0; j < 6; j++) sink.face(colours[1], [heart(i + 1, j), heart(i, j), heart(i, j + 1), heart(i + 1, j + 1)]);
  sink.quiet = true;
  for (let i = 0; i < sprigs; i++) {
    const turn = i * 2.39996, up = 0.02 + 0.96 * chance(i + x), c = Math.cos(turn), s = Math.sin(turn), d = reach(up, turn) * (0.8 + 0.16 * chance(i * 3 + z));
    const at: Vec = [x + c * d, y + up * high * 0.94, z + s * d], long = 0.07 + 0.07 * chance(i * 5), wide = 0.014 + 0.013 * chance(i * 7);
    const lean = 0.25 + 0.6 * chance(i * 11), skew = (chance(i * 13) - 0.5) * 1.8;
    const tip: Vec = [at[0] + (c * lean - s * skew) * long, at[1] + long, at[2] + (s * lean + c * skew) * long];
    const side = (k: number): Vec => [at[0] * 0.55 + tip[0] * 0.45 - s * wide * k, at[1] * 0.55 + tip[1] * 0.45 - skew * wide * k * 0.6, at[2] * 0.55 + tip[2] * 0.45 + c * wide * k];
    sink.face(colours[Math.floor(chance(i * 17) * colours.length)], [at, side(1), tip, side(-1)], [c, 0.6, s]);
  }
  sink.quiet = false;
}

export const yard = (bushes: readonly Bush[], bench: { x: number; z: number }): Part => ({ sink, ground, low }) => {
  for (const [x, z, r] of bushes) low(box(x - r * 0.7, x + r * 0.7, z - r * 0.7, z + r * 0.7));
  low(box(bench.x - 0.72, bench.x + 0.72, bench.z - 0.05, bench.z + 0.5));
  if (sink.far) return;
  for (const [x, z, r, high] of bushes) leaves(sink, [x, ground(x, z) - 0.03, z], r, high, Math.round(2300 * r * high), reds);
  sink.quiet = true;
  const y = ground(bench.x, bench.z), f = new Frame([bench.x, y, bench.z], 0, 1), bar = 0.02;
  for (let i = 0; i < 5; i++) block(sink, "black", f, [-0.68, 0.68], [0.42, 0.44], [0.05 + i * 0.085, 0.11 + i * 0.085], { back: true });
  for (let i = 0; i < 9; i++) block(sink, "black", f, [-0.64 + i * 0.16 - 0.008, -0.64 + i * 0.16 + 0.008], [0.46, 0.8], [0.01, 0.025], { back: true });
  block(sink, "black", f, [-0.7, 0.7], [0.8, 0.84], [0, 0.035], { back: true });
  for (const u of [-0.68, 0.68]) {
    for (const w of [0.02, 0.44]) block(sink, "black", f, [u - bar, u + bar], [0, w < 0.1 ? 0.84 : 0.63], [w, w + bar * 2], { back: true });
    block(sink, "black", f, [u - 0.025, u + 0.025], [0.61, 0.645], [0.02, 0.5], { back: true });
  }
  sink.quiet = false;
};
