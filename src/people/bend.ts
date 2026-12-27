import { bone, rest, type Vec } from "./skeleton.ts";

// Keeps sleeves and bare arms full where they bend. Averaging the turns of two bones pulls the points between them in toward
// the joint, so an elbow bent as far as a runner's goes flat. One formula, for the shader in figure.ts and for scripts and tests.

/** How much of the lost fullness to give back. All of it would stretch the point of the elbow. */
export const FULL = 0.9;
/** Smallest volume the blend is taken to have, so an arm folded shut does not blow up. */
export const LEAST = 0.04;

/** The arithmetic the formula needs, for plain numbers here and for shader nodes in figure.ts. */
export type Maths<V, S> = {
  cross(a: V, b: V): V;
  dot(a: V, b: V): S;
  /** Square root of a volume, no smaller than that of `LEAST`. */
  root(volume: S): S;
  /** (line + turned / size) / (1 + size) - line, times `FULL`. */
  gain(line: S, turned: S, size: S): S;
};

/**
 * What to add to a blended point. `a`, `b` and `c` are the rows of the blended turn and `arm` runs from the joint to the point
 * at rest. A blend of two turns keeps lengths along the hinge and shrinks those across it by the root of its volume. Its rows
 * and their cross products together undo exactly that, with no need to know the hinge.
 */
export function refill<V, S>({ cross, dot, root, gain }: Maths<V, S>, a: V, b: V, c: V, arm: V): [S, S, S] {
  const bc = cross(b, c), size = root(dot(a, bc));
  return [gain(dot(a, arm), dot(bc, arm), size), gain(dot(b, arm), dot(cross(c, a), arm), size), gain(dot(c, arm), dot(cross(a, b), arm), size)];
}

/** The joints that get this. The last bone of the arm that holds a point says which one it bends about. */
export const joints = (["armL", "foreL", "armR", "foreR"] as const).map((name) => bone[name]);

export const plain: Maths<Vec, number> = {
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  root: (volume) => Math.sqrt(Math.max(volume, LEAST)),
  gain: (line, turned, size) => ((line + turned / size) / (1 + size) - line) * FULL,
};

type Skin = { position: ArrayLike<number>; bones: ArrayLike<number>; weights: ArrayLike<number> };
/** Point `i` of a piece in a pose, as the shader places it. `turns` comes from `matrices`. `full` off leaves the plain blend. */
export function bend(l: Skin, i: number, turns: ArrayLike<number>, full = true): Vec {
  const p: Vec = [l.position[i * 3], l.position[i * 3 + 1], l.position[i * 3 + 2]], m = new Array<number>(12).fill(0);
  let last = 0;
  for (let k = 0; k < 3; k++) {
    const b = l.bones[i * 4 + k], w = l.weights[i * 4 + k] / 255;
    last = Math.max(last, b);
    for (let j = 0; j < 12; j++) m[j] += turns[b * 12 + j] * w;
  }
  const out = [0, 1, 2].map((r) => m[r * 4] * p[0] + m[r * 4 + 1] * p[1] + m[r * 4 + 2] * p[2] + m[r * 4 + 3]) as Vec;
  if (!full || !joints.includes(last) || l.weights[i * 4] === 255) return out;
  const row = (r: number) => m.slice(r * 4, r * 4 + 3) as Vec;
  const more = refill(plain, row(0), row(1), row(2), p.map((v, k) => v - rest[last * 3 + k]) as Vec);
  return out.map((v, k) => v + more[k]) as Vec;
}
