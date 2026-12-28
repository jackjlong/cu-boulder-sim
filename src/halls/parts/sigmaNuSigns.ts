import { block, facing, type Finish, type Frame, type Part, type Pt, type Sink, type Vec } from "../../kit/index.ts";
import { bearingOf } from "../../kit/plan.ts";
import { board, gold, toned, white } from "./sigmaNuTrim.ts";
import { letters } from "./south.ts";

// Letters, badge and plaques of the Sigma Nu house, from the 2014, 2015 and 2025 photographs.

const digits: Record<string, readonly (readonly [number, number, number, number])[]> = {
  "1": [[0.2, 0, 0.2, 1], [0.05, 0, 0.35, 0], [0.06, 0.86, 0.2, 1]],
  "0": [[0.05, 0.2, 0.05, 0.8], [0.45, 0.2, 0.45, 0.8], [0.05, 0.8, 0.2, 1], [0.2, 1, 0.3, 1], [0.3, 1, 0.45, 0.8], [0.05, 0.2, 0.2, 0], [0.2, 0, 0.3, 0], [0.3, 0, 0.45, 0.2]],
  "4": [[0.36, 0, 0.36, 1], [0.36, 1, 0.02, 0.32], [0.02, 0.32, 0.5, 0.32]],
  "3": [[0.06, 0.92, 0.3, 1], [0.3, 1, 0.42, 0.78], [0.42, 0.78, 0.18, 0.55], [0.18, 0.55, 0.44, 0.3], [0.44, 0.3, 0.3, 0], [0.3, 0, 0.04, 0.08]],
};

/** A gold plaque with a thin black border and black capitals or figures. `y` is its foot, in scene height. */
export const plaque = (o: { text: string; at: Pt; faces: "s" | "n"; y: number; wide: number; high: number }): Part => (site) => {
  const { sink } = site, f = facing(o.at[0], o.y, o.at[1], bearingOf(o.faces)), w = o.wide / 2;
  block(sink, "black", f, [-w, w], [0, o.high], [0, 0.03], { back: false });
  toned(sink, gold, () => sink.face(white, [f.at(-w + 0.022, 0.022, 0.032), f.at(w - 0.022, 0.022, 0.032), f.at(w - 0.022, o.high - 0.022, 0.032), f.at(-w + 0.022, o.high - 0.022, 0.032)], f.out));
  if (sink.far) return;
  const high = o.high * 0.62, foot = o.high * 0.19;
  if (/\d/.test(o.text)) {
    const step = high * 0.72, from = -(step * (o.text.length - 1) + high * 0.45) / 2;
    [...o.text].forEach((c, i) => { for (const [u, v, x, y] of digits[c]) board(sink, f, from + i * step + u * high, foot + v * high, from + i * step + x * high, foot + y * high, high * 0.17, "black", 0.036); });
    return;
  }
  letters({ text: o.text, at: [f.at(0, 0, 0.036)[0], f.at(0, 0, 0.036)[2]], faces: o.faces, y: o.y + foot, high, wide: o.wide - 0.2, stroke: 0.2, finish: "black", out: 0 })(site);
};

// Outlines of the two letters, traced from the 2025 photograph: slanted serifs, and heavier diagonals than bars.
const outlines: readonly Outline[] = [
  [[0, 0.625], [0.65, 0.63], [0.64, 0.465], [0.52, 0.535], [0.23, 0.53], [0.435, 0.315], [0.23, 0.1], [0.52, 0.095], [0.64, 0.165], [0.65, 0], [0, 0.005], [0.26, 0.315]],
  [[0, 0.605], [0.552, 0.23], [0.545, 0.55], [0.466, 0.625], [0.655, 0.63], [0.665, 0.02], [0.645, 0.015], [0.115, 0.415], [0.125, 0.08], [0.2, 0], [0, 0]],
];
type Outline = readonly (readonly [number, number])[];
// The same corners by number, as shapes without hollows.
const pieces = [
  [[0, 1, 3, 4], [1, 2, 3], [0, 4, 5, 11], [11, 5, 6, 10], [6, 7, 9, 10], [7, 8, 9]],
  [[10, 8, 7, 0], [10, 9, 8], [0, 1, 6, 7], [1, 2, 4, 5, 6], [2, 3, 4]],
];
const slate: Vec = [0.075, 0.08, 0.088], rim: Vec = [0.85, 0.52, 0.2];

/** Weathered black Greek letters with a raised gold rim. The frame is at the foot of the letters. */
export function greek(sink: Sink, f: Frame, gap: number, high = 0.63) {
  const k = high / 0.63;
  for (const [i, line] of outlines.entries()) {
    const at = line.map(([u, v]) => [((i ? gap : -gap - 0.65) + u) * k, v * k] as const);
    toned(sink, slate, () => { for (const piece of pieces[i]) sink.face(white, piece.map((n) => f.at(at[n][0], at[n][1], 0.05)), f.out); });
    toned(sink, rim, () => at.forEach(([u, v], n) => { const [x, y] = at[(n + 1) % at.length]; board(sink, f, u, v, x, y, 0.024 * k, white, 0.058); }));
  }
}

/** The chapter's five-armed badge: white arms edged in gold on a black plate, around a black disc with a white ring and a gold serpent. */
export function badge(sink: Sink, f: Frame) {
  const at = (r: number, a: number, w: number): Vec => f.at(r * Math.sin(a), r * Math.cos(a), w);
  const disc = (r: number, w: number, finish: Finish, tone: Vec = [1, 1, 1]) => toned(sink, tone, () => sink.face(finish, Array.from({ length: 24 }, (_, i) => at(r, (i * Math.PI) / 12, w)), f.out));
  for (let i = 0; i < 5; i++) {
    const a = Math.PI / 5 + (i * Math.PI * 2) / 5;
    for (const [inner, outer, notch, half, w, finish, tone] of [
      [0.15, 0.56, 0.5, 0.36, 0.04, "black", [1, 1, 1]],
      [0.2, 0.465, 0.415, 0.285, 0.046, white, rim],
      [0.2, 0.445, 0.395, 0.26, 0.052, white, [0.9, 0.9, 0.92]],
    ] as [number, number, number, number, number, Finish, Vec][])
      toned(sink, tone, () => {
        for (const s of [-1, 1]) sink.face(finish, [at(inner, a, w), at(inner, a + s * half * 1.1, w), at(outer, a + s * half, w), at(notch, a, w)], f.out);
      });
  }
  disc(0.265, 0.056, "black");
  disc(0.24, 0.06, white, [1.15, 1.15, 1.15]);
  disc(0.21, 0.064, "black");
  // The serpent: a thick oval coil, with the neck curling up over it to a small head.
  toned(sink, [0.66, 0.45, 0.24], () => {
    for (const [v, wide, tall, thick, from, to, w] of [[-0.05, 0.12, 0.078, 0.05, 0, 360, 0.068], [0.03, 0.095, 0.062, 0.045, 225, 30, 0.071], [0.1, 0.055, 0.03, 0.04, 200, -25, 0.074]]) {
      const at = (i: number, out: number) => {
        const a = ((from + ((to - from) * i) / 16) * Math.PI) / 180;
        return f.at((wide + out * thick) * Math.cos(a), v + (tall + out * thick) * Math.sin(a), w);
      };
      for (let i = 0; i < 16; i++) sink.face(white, [at(i, -0.5), at(i, 0.5), at(i + 1, 0.5), at(i + 1, -0.5)], f.out);
    }
  });
  // Crossed swords on every arm.
  for (let i = 0; i < 5; i++) {
    const a = Math.PI / 5 + (i * Math.PI * 2) / 5;
    for (const s of [-1, 1]) sink.face("black", [at(0.3, a - s * 0.2, 0.055), at(0.3, a - s * 0.24, 0.055), at(0.4, a + s * 0.2, 0.055), at(0.4, a + s * 0.17, 0.055)], f.out);
  }
}

/** Raised letters and badge. `gap` is half the room left between the two letters. */
export const crest = (o: { at: Pt; faces: number; y: number; gap: number; badge?: boolean; high?: number }): Part => ({ sink }) => {
  if (sink.far) return;
  const f = facing(o.at[0], o.y, o.at[1], o.faces);
  greek(sink, f, o.gap, o.high);
  if (o.badge) badge(sink, f.shift(0, 0.26));
};

/** Two small brass plates beside a door. */
export const plates = (x: number, z: number, ys: readonly number[]): Part => ({ sink }) => {
  if (sink.far) return;
  toned(sink, [0.8, 0.45, 0.16], () => { for (const y of ys) block(sink, white, facing(x, y, z, 180), [-0.2, 0.2], [-0.07, 0.07], [0, 0.015]); });
};
