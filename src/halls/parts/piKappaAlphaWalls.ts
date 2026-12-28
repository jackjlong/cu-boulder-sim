import { block, blocks, stucco, type Frame, type Opening, type Part, type Pt, type Sink } from "../../kit/index.ts";

// Masonry, steel windows and wall letters of the Pi Kappa Alpha house, 1010 12th Street. Sizes come from the straight view
// of the courtyard wall, scaled on the laser heights of the sills and the roof.

export const white = "whitePaint";
/** The foundation is painted concrete. */
export const plinth = stucco([0.7, 0.69, 0.655], { coarse: 0.6 });
/** One course of the large units. Every change of brick falls on a joint, counted from height 0. */
export const COURSE = 0.1355;
type Mix = Parameters<typeof blocks>[0]["mix"];
const yellow: Mix = [{ color: [0.55, 0.44, 0.235], share: 5 }, { color: [0.5, 0.375, 0.22], share: 3 }, { color: [0.62, 0.51, 0.33], share: 1 }];
const rose = (share: number): Mix => [{ color: [0.56, 0.345, 0.25], share: share * 0.6 }, { color: [0.6, 0.4, 0.29], share: share * 0.4 }];
const laid = (high: number, long: number, mix: Mix) => blocks({ high, long, gap: 0.012, rough: 0.03, vary: 0.07, joint: [0.62, 0.55, 0.44], mix });
/** Mostly yellow above the lower window heads, a third pink between them, and half pink in the thin brick below the sills. */
export const upper = laid(COURSE, 0.33, [...yellow, ...rose(0.35)]);
export const lower = laid(COURSE, 0.33, [...yellow, ...rose(4.4)]);
export const thin = laid(COURSE / 2, 0.305, [...yellow, ...rose(8)]);
/** The stair fronts are nearly all pink. */
export const salmon = laid(COURSE, 0.33, [...rose(9), yellow[1]]);
const pinkRow = laid(COURSE, 0.33, rose(1)), pinkEnd = laid(COURSE, 40, rose(1));

/** Window sills above the main floor, and the height of every window in both storeys. */
export const SILLS = [1.47, 4.17], HIGH = 1.33;
/** White steel casements. `lights` are the panes across one leaf. */
export const casement = (w: number, cols: number, lights = 1): Opening => ({
  w, h: HIGH, deep: 0.1, cols, stone: 0.035, stoneFinish: white, barsBack: 0.045, surround: null,
  sill: { finish: white, high: 0.1, out: 0.06, horn: 0.1 }, fill: { kind: "sash", finish: white, frame: 0.042, bar: 0.022, lights: [lights, 4] },
});

/**
 * Pink bricks toothed into the wall on both sides of each window, with a pink course over the lower heads. The wide windows
 * also have a stout bar between the two leaves of a pair, and most have the blinds of the middle pair down.
 */
export const jambs = (walls: readonly { frame: Frame; windows: readonly (readonly [u: number, w: number])[] }[], floor: number): Part => ({ sink }) => {
  if (sink.far) return;
  sink.quiet = true;
  for (const { frame, windows } of walls)
    for (const [u, w] of windows)
      SILLS.forEach((sill, storey) => {
        const foot = floor + sill, head = foot + HIGH, first = Math.floor(foot / COURSE + 0.5);
        const face = (a: number, b: number, v0: number, v1: number, finish: typeof pinkRow) =>
          sink.face(finish, [frame.at(a, v0, 0.008), frame.at(b, v0, 0.008), frame.at(b, v1, 0.008), frame.at(a, v1, 0.008)]);
        for (let k = first; k * COURSE < head - 0.03; k++) {
          const out = w / 2 + (k % 2 ? 0.285 : 0.142), v0 = Math.max(foot, k * COURSE), v1 = Math.min(head, (k + 1) * COURSE);
          face(u - out, u - w / 2, v0, v1, pinkEnd);
          face(u + w / 2, u + out, v0, v1, pinkEnd);
        }
        if (w > 2) {
          const pair = (w - 0.07) / 3 + 0.035, glass = -0.1;
          for (const n of [-1, 0, 1]) block(sink, white, frame, [u + n * pair - 0.027, u + n * pair + 0.027], [foot, head], [glass, glass + 0.032], { top: false, bottom: false });
          sink.tone = [0.6, 0.65, 0.72];
          for (const s of [-1, 1]) if ((Math.round(u * 7) + storey + s) % 5) block(sink, white, frame, s < 0 ? [u - 0.42, u - 0.027] : [u + 0.027, u + 0.42], [foot + 0.04, head - 0.04], [glass, glass + 0.004], { left: false, right: false, top: false, bottom: false });
          sink.tone = [1, 1, 1];
        }
        if (!storey) face(u - w / 2 - 0.285, u + w / 2 + 0.285, head, (Math.floor(head / COURSE) + 1) * COURSE, pinkRow);
      });
  sink.quiet = false;
};

/** The ribs of the white metal cap along the top of the walls, as shadows between them. */
export const capRibs = (walls: readonly { frame: Frame; length: number }[], y: number): Part => ({ sink }) => {
  if (sink.far) return;
  sink.quiet = true;
  sink.tone = [0.6, 0.6, 0.62];
  for (const { frame, length } of walls) for (let u = 0.1; u < length; u += 0.12)
    sink.face(white, [frame.at(u, y + 0.03, 0.054), frame.at(u + 0.018, y + 0.03, 0.054), frame.at(u + 0.018, y + 0.1, 0.054), frame.at(u, y + 0.1, 0.054)]);
  sink.tone = [1, 1, 1];
  sink.quiet = false;
};

/** A flat piece with thickness. The outline is convex and runs counter-clockwise seen from the front. */
export function plate(sink: Sink, f: Frame, outline: readonly Pt[], [w0, w1]: readonly [number, number]) {
  sink.face(white, outline.map(([u, v]) => f.at(u, v, w1)));
  outline.forEach(([u, v], i) => {
    const [p, q] = outline[(i + 1) % outline.length];
    sink.face(white, [f.at(u, v, w0), f.at(p, q, w0), f.at(p, q, w1), f.at(u, v, w1)]);
  });
}

// Pi, kappa and alpha on a square of 1, traced by eye from the chapter's 2021 group picture in the council guide.
const bar = (a: number, b: number, v: number): Pt[] => [[a, v], [b, v], [b, v + 0.055], [a, v + 0.055]];
const stem = (a: number, b: number): Pt[] => [[a, 0.03], [b, 0.03], [b, 0.97], [a, 0.97]];
const letters: Pt[][][] = [
  [bar(0, 1, 0.945), bar(0.02, 0.43, 0), bar(0.6, 1, 0), stem(0.165, 0.29), stem(0.755, 0.87)],
  [bar(0.02, 0.45, 0.945), bar(0, 0.43, 0), bar(0.62, 0.98, 0.945), bar(0.57, 1, 0), stem(0.19, 0.33),
    [[0.33, 0.44], [0.38, 0.4], [0.82, 0.95], [0.74, 0.95]], [[0.73, 0.05], [0.89, 0.05], [0.53, 0.56], [0.44, 0.49]]],
  [bar(0, 0.33, 0), bar(0.57, 1, 0), bar(0.28, 0.66, 0.31), [[0.13, 0.05], [0.2, 0.05], [0.51, 0.97], [0.47, 0.97]],
    [[0.7, 0.05], [0.86, 0.05], [0.57, 1], [0.46, 1]]],
];
/** The three letters one above another, from the top left corner of the frame. */
export const chapterLetters = (f: Frame, wide: number, high: number, pitch: number): Part => ({ sink }) => {
  sink.tone = [0.105, 0.022, 0.013];
  letters.forEach((strokes, n) => strokes.forEach((outline, i) =>
    plate(sink, f, outline.map(([u, v]): Pt => [u * wide, v * high - high - n * pitch]), [0.015, 0.05 + i * 0.0015])));
  sink.tone = [1, 1, 1];
};
