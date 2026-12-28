import { block, type Finish, type Part, type Pt, type Vec } from "../../kit/index.ts";
import { onWall, plate, single, stone, stroke, toned } from "./piBetaPhiFront.ts";

// The big front chimney of Pi Beta Phi: a wide stack with two stone shoulders, a pair of shafts that step out at the top,
// and the chapter's letters. Sizes are counted in brick courses on the alumni magazine's picture and set to the scan's top.

const pot = single([0.42, 0.16, 0.1], 0.2), wash = single([0.3, 0.27, 0.25], 0.4);
const course = 0.069;

export const bigChimney = ({ brick, x, z, back }: { brick: Finish; x: number; z: number; back: number }): Part => ({ sink, ground }) => {
  const f = onWall("w", x).shift(z), wall = -0.45, deep = back - x, top = 55.92;
  const low = 1.25, mid = 1.04, half = 0.86, slot = 0.1, face = -0.12, foot = [46.1, 46.4], neck = [50.55, 50.82];
  block(sink, brick, f, [-low, low], [ground(x, z) - 0.4, foot[0]], [wall, 0], { bottom: false });
  block(sink, brick, f, [-mid, mid], [foot[0], neck[0]], [wall, 0], { bottom: false, top: false });
  for (const s of [-1, 1]) {
    const ring: Pt[] = [[s * mid, foot[0]], [s * (low + 0.02), foot[0]], [s * (low + 0.02), foot[0] + 0.05], [s * mid, foot[1]]];
    toned(sink, s + 5, 0.1);
    plate(sink, stone, f, s > 0 ? ring : ring.reverse(), 0.02, wall);
  }
  // The upper shoulder slopes back on three sides, in three stones.
  const at = (u: number, v: number, w: number): Vec => f.at(u, v, w), lip = mid + 0.035, cut = [-1, -0.3, 0.35, 1];
  for (let i = 1; i < cut.length; i++) {
    const [a, b] = [cut[i - 1], cut[i]];
    toned(sink, i + 20, 0.1);
    sink.face(stone, [at(a * lip, neck[0], 0.04), at(b * lip, neck[0], 0.04), at(b * half, neck[1], face), at(a * half, neck[1], face)], [f.nx, 0.6, f.nz]);
    sink.face(stone, [at(a * lip, neck[0], 0), at(b * lip, neck[0], 0), at(b * lip, neck[0], 0.04), at(a * lip, neck[0], 0.04)], [0, -1, 0]);
  }
  for (const s of [-1, 1]) sink.face(stone, [at(s * lip, neck[0], wall), at(s * lip, neck[0], 0.04), at(s * half, neck[1], face), at(s * half, neck[1], wall)], [f.right[0] * s, 0.6, f.right[2] * s]);
  sink.tone = [1, 1, 1];

  if (sink.far) return block(sink, brick, f, [-half, half], [neck[0], top], [-deep, face], { back: true, bottom: false });
  const band = top - course * 9;
  for (const s of [-1, 1]) {
    const shaft = (v0: number, v1: number, out: number, cap: boolean) =>
      block(sink, brick, f, [s < 0 ? -half - out : slot - out, s < 0 ? -slot + out : half + out], [v0, v1], [-deep - out, face + out], { back: true, top: cap, bottom: out > 0 });
    shaft(neck[0], top - course * 4, 0, false);
    shaft(band, band + course, 0.022, true);
    [0.014, 0.03, 0.046, 0.068].forEach((out, i) => shaft(top - course * (4 - i), top - course * (3 - i), out, i === 3));
    const mid = (s * (slot + half)) / 2, high = s < 0 ? 0.65 : 0.5; // read from the street, allowing for what the cap hides
    {
      const w = (face - deep) / 2;
      block(sink, pot, f, [mid - 0.135, mid + 0.135], [top, top + high], [w - 0.135, w + 0.135], { back: true, bottom: false });
      block(sink, "dark", f, [mid - 0.1, mid + 0.1], [top + high, top + high + 0.003], [w - 0.1, w + 0.1], { bottom: false });
    }
    block(sink, wash, f, [mid - 0.32, mid + 0.32], [top, top + 0.03], [-deep + 0.05, face - 0.05], { back: true, bottom: false });
  }
  block(sink, brick, f, [-slot, slot], [neck[0], top - 0.05], [-deep + 0.12, face - 0.12], { back: true, bottom: false, left: false, right: false });
  toned(sink, 3, 0.1);
  block(sink, stone, f, [-slot, slot], [neck[1] - 0.05, neck[1] + 0.17], [face - 0.12, face + 0.005], { left: false, right: false });
  sink.tone = [1, 1, 1];

  // Pi, Beta and Phi run down the stack.
  const letter = (foot: number, high: number, lines: readonly (readonly [Pt, Pt, number])[]) => lines.forEach(([a, b, wide], i) => {
    const p = ([u, v]: Pt): Pt => [u * high, foot + v * high];
    stroke(sink, "black", f, p(a), p(b), wide * high, 0.05 + i * 0.0008, 0.01);
  });
  const arc = (cu: number, cv: number, ru: number, rv: number, from: number, to: number, n: number, wide: number) => Array.from({ length: n }, (_, i): [Pt, Pt, number] => {
    const p = (k: number): Pt => { const a = ((from + ((to - from) * k) / n) * Math.PI) / 180; return [cu + Math.cos(a) * ru, cv + Math.sin(a) * rv]; };
    return [p(i - 0.06), p(i + 1.06), wide];
  });
  const serif = (u: number, v: number, half = 0.13): [Pt, Pt, number] => [[u - half, v], [u + half, v], 0.06];
  letter(47.34, 0.58, [[[-0.26, 0], [-0.26, 1], 0.15], [[0.26, 0], [0.26, 1], 0.15], [[-0.4, 0.95], [0.4, 0.95], 0.1], serif(-0.26, 0.03), serif(0.26, 0.03)]);
  letter(46.62, 0.6, [[[-0.2, 0], [-0.2, 1], 0.16], [[-0.34, 0.965], [0.06, 0.965], 0.07], [[-0.34, 0.035], [0.1, 0.035], 0.07], [[-0.2, 0.52], [0.08, 0.52], 0.07], ...arc(0.05, 0.745, 0.21, 0.22, -90, 90, 7, 0.12), ...arc(0.09, 0.28, 0.24, 0.245, -90, 90, 7, 0.12)]);
  letter(45.9, 0.6, [[[0, 0], [0, 1], 0.14], serif(0, 0.03), serif(0, 0.97), ...arc(0, 0.5, 0.33, 0.27, 0, 360, 16, 0.12)]);
};
