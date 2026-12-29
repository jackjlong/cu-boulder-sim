import type { Finish, Frame, Pt, Sink } from "../kit/index.ts";

// Bend a rectangular strip in a vertical plane. The bends are shared by
// consecutive segments, including those on the underside of the hoods.
export function strip(sink: Sink, finish: Finish, f: Frame, path: readonly Pt[], r: number) {
  const ends = path.map(([u, v], i) => {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)];
    const theta = Math.atan2(b[1] - a[1], b[0] - a[0]);
    return [[-r, -r], [r, -r], [r, r], [-r, r]].map(([d, w]) => f.at(u - d * Math.sin(theta), v + d * Math.cos(theta), w));
  });
  for (let i = 1; i < ends.length; i++) for (let j = 0; j < 4; j++) {
    const k = (j + 1) % 4, a = ends[i - 1], b = ends[i];
    sink.face(finish, [a[j], a[k], b[k], b[j]]);
  }
}

// A few plain, individually mounted metal letters. Gaps between the
// strokes leave the brick, glazing or fluting visible behind the name.
const strokes: Record<string, Pt[][]> = {
  L: [[[0, 1], [0, 0]], [[0, 0], [0.66, 0]]],
  O: [Array.from({ length: 25 }, (_, i) => [0.36 + 0.36 * Math.cos(i * Math.PI / 12), 0.5 + 0.5 * Math.sin(i * Math.PI / 12)])],
  F: [[[0, 0], [0, 1]], [[0, 1], [0.65, 1]], [[0, 0.52], [0.49, 0.52]]],
  T: [[[0, 1], [0.72, 1]], [[0.36, 1], [0.36, 0]]],
  S: [[[0.66, 0.85], [0.55, 0.98], [0.27, 1], [0.08, 0.91], [0.04, 0.74], [0.16, 0.58], [0.56, 0.46], [0.69, 0.31], [0.65, 0.13], [0.48, 0.01], [0.17, 0.02], [0, 0.16]]],
  N: [[[0, 0], [0, 1]], [[0, 1], [0.69, 0]], [[0.69, 0], [0.69, 1]]],
  H: [[[0, 0], [0, 1]], [[0, 0.51], [0.69, 0.51]], [[0.69, 0], [0.69, 1]]],
  E: [[[0, 0], [0, 1]], [[0, 1], [0.65, 1]], [[0, 0.5], [0.5, 0.5]], [[0, 0], [0.65, 0]]],
  I: [[[0.35, 0], [0.35, 1]]],
  X: [[[0, 0], [0.71, 1]], [[0, 1], [0.71, 0]]],
};

export function metalLetters(sink: Sink, finish: Finish, f: Frame, text: string, wide: number, high: number, weight = 0.1) {
  const pitch = wide / text.length;
  for (const [i, c] of [...text].entries()) {
    if (c === " ") continue;
    const g = f.shift(pitch * (i + 0.14) - wide / 2, -high / 2);
    for (const path of strokes[c])
      strip(sink, finish, g, path.map(([x, y]) => [x * pitch, y * high]), high * weight / 2);
  }
}
