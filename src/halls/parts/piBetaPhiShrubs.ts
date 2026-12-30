import { box, type Part, type Vec } from "../../kit/index.ts";
import { chance, single } from "./piBetaPhiFront.ts";

// The two low clipped shrubs before the big chimney of Pi Beta Phi, from the street view. They are drawn here because the
// planting leaves out anything a house puts within four metres of a tree the scan found, and two stand beside them.

const greens = ([[0.04, 0.08, 0.02], [0.016, 0.034, 0.01], [0.062, 0.114, 0.028], [0.05, 0.095, 0.022]] as const).map((color) => single(color, 0.4));

/** Each shrub is `[x, z, radius, height]`: a dark uneven heart under many small leaves. */
export const shrubs = (list: readonly (readonly [number, number, number, number])[]): Part => ({ sink, ground, low }) => {
  for (const [x, z, r] of list) low(box(x - r * 0.7, x + r * 0.7, z - r * 0.7, z + r * 0.7));
  if (sink.far) return;
  for (const [x, z, radius, high] of list) {
    const y = ground(x, z) - 0.04;
    const reach = (up: number, turn: number) => radius * Math.sqrt(Math.max(0, 1 - (up - 0.42) ** 2 / 0.35)) * (0.92 + 0.08 * Math.sin(turn * 3 + x) * Math.sin(turn * 5 + up * 6));
    const at = (turn: number, up: number, share: number): Vec => { const d = reach(up, turn) * share; return [x + Math.cos(turn) * d, y + up * high, z + Math.sin(turn) * d]; };
    const heart = (i: number, j: number) => at((i / 12) * 2 * Math.PI, j / 6, 0.88);
    for (let i = 0; i < 12; i++) for (let j = 0; j < 6; j++) sink.face(greens[1], [heart(i + 1, j), heart(i, j), heart(i, j + 1), heart(i + 1, j + 1)]);
    sink.quiet = true;
    for (let i = 0; i < 2600 * radius * high; i++) {
      const turn = i * 2.39996, up = 0.02 + 0.97 * chance(i + x), c = Math.cos(turn), s = Math.sin(turn), p = at(turn, up, 0.86 + 0.14 * chance(i * 3 + z));
      // Leaves near the top point up and those lower down point out.
      const rise = 0.35 + up, skew = (chance(i * 13) - 0.5) * 1.6, long = 0.06 + 0.05 * chance(i * 5), wide = 0.022 + 0.014 * chance(i * 7);
      const go = (a: number, b: number): Vec => [p[0] + (c * (1.1 - up) - s * skew) * long * a - s * wide * b, p[1] + rise * long * a - skew * wide * b * 0.5, p[2] + (s * (1.1 - up) + c * skew) * long * a + c * wide * b];
      sink.face(greens[Math.floor(chance(i * 17) * greens.length)], [go(0, 0), go(0.5, 1), go(1, 0), go(0.5, -1)], [c * (1.1 - up), 0.3 + up, s * (1.1 - up)]);
    }
    sink.quiet = false;
  }
};
