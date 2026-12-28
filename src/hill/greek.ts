// Greek capitals as strokes in a box one metre high: from u0, v0 to u1, v1, with u to the right and v up.

export type Stroke = readonly [u0: number, v0: number, u1: number, v1: number, wide?: number];

/** An arc of straight strokes. Angles in degrees, counter-clockwise from the right. */
const arc = (u: number, v: number, ru: number, rv: number, from: number, to: number, steps = 8): Stroke[] =>
  Array.from({ length: steps }, (_, i) => {
    const [a, b] = [i, i + 1].map((k) => ((from + ((to - from) * k) / steps) * Math.PI) / 180);
    return [u + ru * Math.cos(a), v + rv * Math.sin(a), u + ru * Math.cos(b), v + rv * Math.sin(b)];
  });
const M = 0.06, T = 0.94;
const bowl = (v0: number, v1: number, out: number): Stroke[] => [[0.08, v1, 0.32, v1], ...arc(0.32, (v0 + v1) / 2, out, (v1 - v0) / 2, 90, -90), [0.32, v0, 0.08, v0]];

const glyphs: Record<string, readonly Stroke[]> = {
  Α: [[0.02, 0, 0.36, 1], [0.36, 1, 0.7, 0], [0.16, 0.34, 0.56, 0.34]],
  Β: [[0.08, 0, 0.08, 1], ...bowl(0.52, T, 0.24), ...bowl(M, 0.52, 0.3)],
  Γ: [[0.08, 0, 0.08, 1], [0.08, T, 0.58, T]],
  Δ: [[0.02, M, 0.7, M], [0.04, 0.04, 0.36, 1], [0.36, 1, 0.68, 0.04]],
  Ε: [[0.08, 0, 0.08, 1], [0.08, T, 0.58, T], [0.08, 0.52, 0.5, 0.52], [0.08, M, 0.58, M]],
  Ζ: [[0.06, T, 0.62, T], [0.6, T, 0.06, M], [0.04, M, 0.64, M]],
  Η: [[0.08, 0, 0.08, 1], [0.62, 0, 0.62, 1], [0.08, 0.52, 0.62, 0.52]],
  Θ: [...arc(0.36, 0.5, 0.31, 0.45, 0, 360, 18), [0.2, 0.5, 0.52, 0.5]],
  Ι: [[0.12, 0, 0.12, 1]],
  Κ: [[0.08, 0, 0.08, 1], [0.1, 0.44, 0.62, 1], [0.24, 0.56, 0.64, 0]],
  Λ: [[0.02, 0, 0.36, 1], [0.36, 1, 0.7, 0]],
  Μ: [[0.08, 0, 0.08, 1], [0.08, 0.98, 0.4, 0.3], [0.4, 0.3, 0.72, 0.98], [0.72, 0, 0.72, 1]],
  Ν: [[0.08, 0, 0.08, 1], [0.08, 0.96, 0.62, 0.04], [0.62, 0, 0.62, 1]],
  Ξ: [[0.06, T, 0.62, T], [0.14, 0.5, 0.54, 0.5], [0.06, M, 0.62, M]],
  Ο: arc(0.36, 0.5, 0.31, 0.45, 0, 360, 18),
  Π: [[0.08, 0, 0.08, 1], [0.62, 0, 0.62, 1], [0.02, T, 0.68, T]],
  Ρ: [[0.08, 0, 0.08, 1], ...bowl(0.46, T, 0.27)],
  Σ: [[0.62, T, 0.02, T], [0.05, 0.95, 0.4, 0.5], [0.4, 0.5, 0.05, 0.05], [0.02, M, 0.62, M], [0.6, T, 0.6, 0.78], [0.6, M, 0.6, 0.22]],
  Τ: [[0.34, 0, 0.34, 1], [0.02, T, 0.66, T]],
  Υ: [[0.35, 0, 0.35, 0.48], [0.35, 0.46, 0.04, 1], [0.35, 0.46, 0.66, 1]],
  Φ: [[0.38, 0, 0.38, 1], ...arc(0.38, 0.5, 0.32, 0.27, 0, 360, 16)],
  Χ: [[0.04, 0, 0.64, 1], [0.04, 1, 0.64, 0]],
  Ψ: [[0.38, 0, 0.38, 1], [0.06, 1, 0.06, 0.6], ...arc(0.38, 0.6, 0.32, 0.3, 180, 360, 10), [0.7, 0.6, 0.7, 1]],
  Ω: [...arc(0.38, 0.56, 0.32, 0.4, -58, 238, 14), [0.04, M, 0.26, M], [0.5, M, 0.72, M], [0.22, M, 0.215, 0.24], [0.54, M, 0.545, 0.24]],
};

const GAP = 0.2;
const wideOf = (letter: string) => Math.max(...(glyphs[letter] ?? glyphs.Ι).flatMap(([a, , c]) => [a, c])) + 0.08;
/** Width of a word whose letters are one metre high. */
export const greekWidth = (word: string) => [...word].reduce((sum, letter) => sum + wideOf(letter) + GAP, -GAP);
/** The strokes of a word from its left end, one metre high. */
export function greekStrokes(word: string): Stroke[] {
  let u = 0;
  return [...word].flatMap((letter) => {
    const own = (glyphs[letter] ?? []).map(([a, b, c, d]): Stroke => [a + u, b, c + u, d]);
    u += wideOf(letter) + GAP;
    return own;
  });
}
