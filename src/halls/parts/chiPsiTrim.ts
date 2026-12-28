import { block, type Finish, type Frame, type Pt, type Sink } from "../../kit/index.ts";

// White woodwork that runs round the Chi Psi lodge: both cornices, the pipes and the small things under windows.
// The 2020 scan gives the heights of the cornice lips, and the oblique photographs give the rest.

const white: Finish = "whitePaint";
/** [out from the wall, up] */
export type Outline = readonly (readonly [out: number, up: number])[];

/**
 * Pulls a side outline along a path of [u, w] points on a frame, with mitred corners. Out is to the left of the way the path
 * runs, so a path from left to right along a wall faces the viewer. The ends stay open.
 */
export function sweep(sink: Sink, finish: Finish, f: Frame, path: readonly Pt[], outline: Outline) {
  const unit = (a: Pt, b: Pt): Pt => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  const n = path.length, closed = Math.hypot(path[0][0] - path[n - 1][0], path[0][1] - path[n - 1][1]) < 1e-6;
  const away = path.map((_, i): Pt => {
    const after = i < n - 1 ? unit(path[i], path[i + 1]) : closed ? unit(path[0], path[1]) : null;
    const before = i ? unit(path[i - 1], path[i]) : closed ? unit(path[n - 2], path[n - 1]) : null;
    const p = before ?? after!, q = after ?? before!, k = 1 + p[0] * q[0] + p[1] * q[1];
    return [(p[0] + q[0]) / k, (p[1] + q[1]) / k];
  });
  const at = (i: number, [out, up]: Outline[number]) => f.at(path[i][0] + away[i][0] * out, up, path[i][1] + away[i][1] * out);
  for (let i = 1; i < n; i++) for (let k = 1; k < outline.length; k++)
    sink.face(finish, [at(i - 1, outline[k - 1]), at(i, outline[k - 1]), at(i, outline[k]), at(i - 1, outline[k])]);
}

// Heights above the main floor, 15.23. The corners of both cornices were read in two photographs taken from opposite sides.
// Both put the lips about half a metre out. The scan reads wider, because its beam is half a metre across.
// Each has a thin lip, a moulding that curves back under it, a small upright face and a short underside.
// The lower one stands on a tall plain frieze. The top boards slope back to the brick.
const lower: Outline = [
  [0, 6.19], [0.05, 6.19], [0.05, 6.265], [0.065, 6.27], [0.065, 6.345], [0.095, 6.36], [0.095, 6.385], [0.05, 6.395], [0.05, 6.64],
  [0.07, 6.67], [0.12, 6.69], [0.13, 6.71], [0.27, 6.715], [0.27, 6.775], [0.29, 6.78], [0.315, 6.825], [0.38, 6.85], [0.45, 6.865], [0.48, 6.87], [0.48, 6.89], [0, 7.12],
];
const upper: Outline = [
  [0, 9.18], [0.06, 9.18], [0.06, 9.255], [0.08, 9.26], [0.08, 9.34], [0.16, 9.345], [0.19, 9.37], [0.36, 9.375], [0.36, 9.435],
  [0.38, 9.44], [0.4, 9.485], [0.46, 9.51], [0.53, 9.525], [0.55, 9.53], [0.55, 9.55], [0, 9.83],
];
const farLower: Outline = [[0, 6.19], [0.05, 6.67], [0.27, 6.715], [0.48, 6.88], [0, 7.12]];
const farUpper: Outline = [[0, 9.18], [0.1, 9.34], [0.36, 9.375], [0.55, 9.54], [0, 9.83]];
export const lowerCornice = (sink: Sink, f: Frame, path: readonly Pt[]) => sweep(sink, white, f, path, sink.far ? farLower : lower);
export const upperCornice = (sink: Sink, f: Frame, path: readonly Pt[]) => sweep(sink, white, f, path, sink.far ? farUpper : upper);

/** Small square blocks below the upper cornice, on a wall of this length. `f` stands at its left end. */
export function dentils(sink: Sink, f: Frame, long: number) {
  if (sink.far) return;
  sink.quiet = true;
  const count = Math.round(long / 0.13);
  for (let i = 0; i < count; i++) {
    const u = ((i + 0.5) * long) / count;
    block(sink, white, f, [u - 0.038, u + 0.038], [9.263, 9.343], [0.08, 0.15], { top: false });
  }
  sink.quiet = false;
}

/** A pipe from the roof to the lawn, `f` standing on the wall at the floor line. It widens into a cast box below the dentils. */
export function downpipe(sink: Sink, f: Frame) {
  if (sink.far) { block(sink, white, f, [-0.07, 0.07], [-1.1, 9.1], [0.03, 0.1], { top: false, bottom: false }); return; }
  const box = (half: number, v0: number, v1: number, out: number) => block(sink, white, f, [-half, half], [v0, v1], [0, out]);
  block(sink, white, f, [-0.058, 0.058], [-1.1, 8.72], [0.03, 0.145], { back: true, top: false, bottom: false });
  block(sink, white, f, [-0.058, 0.058], [9.05, 9.35], [0.03, 0.145], { back: true, top: false, bottom: false });
  block(sink, white, f, [-0.058, 0.058], [9.7, 10.2], [0.01, 0.13], { bottom: false });
  // The foot turns out over the bed.
  block(sink, white, f, [-0.058, 0.058], [-1.16, -1.05], [0.03, 0.3], { back: true });
  box(0.085, 8.66, 8.71, 0.17);
  box(0.105, 8.71, 8.76, 0.2);
  box(0.125, 8.76, 8.96, 0.225);
  box(0.095, 8.8, 8.92, 0.235);
  box(0.15, 8.96, 9.0, 0.255);
  box(0.17, 9.0, 9.05, 0.28);
  for (const v of [0.62, 2.83, 5.04, 7.54]) box(0.085, v, v + 0.035, 0.16);
}

/** A small louvred cooler standing on a window sill, off to one side. `f` stands on the sill in the middle of the window. */
export function windowUnit(sink: Sink, f: Frame, side: number) {
  if (sink.far) return;
  const u = side * 0.24;
  sink.quiet = true;
  block(sink, "concrete", f, [u - 0.25, u + 0.25], [0.02, 0.36], [-0.1, 0.2]);
  sink.tone = [0.6, 0.6, 0.6];
  block(sink, "concrete", f, [u - 0.22, u + 0.22], [0.05, 0.33], [0.2, 0.205], { left: false, right: false, top: false, bottom: false });
  sink.tone = [1, 1, 1];
  for (let i = 0; i < 9; i++) block(sink, "concrete", f, [u - 0.22, u + 0.22], [i * 0.032 + 0.055, i * 0.032 + 0.07], [0.205, 0.218], { left: false, right: false });
  block(sink, white, f, side > 0 ? [-0.59, u - 0.25] : [u + 0.25, 0.59], [0.02, 0.36], [-0.1, -0.05], { left: false, right: false, bottom: false });
  sink.quiet = false;
}

/** A thin board that closes the top of a window frame below a blind arch. */
export const headBoard = (sink: Sink, f: Frame, half: number, deep: number) => {
  if (!sink.far) block(sink, white, f, [-half, half], [-0.022, 0.014], [-deep, -0.022], { left: false, right: false });
};
