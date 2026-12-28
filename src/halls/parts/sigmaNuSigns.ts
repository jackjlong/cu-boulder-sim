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

/** Greek letters as two layers: a gold plate and a slightly smaller face on it. The frame is at the foot of the badge line. */
export function greek(sink: Sink, f: Frame, gap: number, face: Finish = "black", high = 0.63) {
  const k = high / 0.63;
  for (const [grow, depth, finish] of [[0.018, 0.05, white], [0, 0.062, face]] as const)
    toned(sink, finish === white ? gold : [1, 1, 1], () => {
      const fill = (ring: readonly (readonly [number, number])[]) => sink.face(finish, ring.map(([u, v]) => f.at(u * k, v * k, depth)), f.out);
      const bar = (u: number, v: number, x: number, y: number, wide = 0.1) => {
        const l = Math.hypot(x - u, y - v), dx = ((x - u) / l) * grow, dy = ((y - v) / l) * grow;
        board(sink, f, (u - dx) * k, (v - dy) * k, (x + dx) * k, (y + dy) * k, (wide + 2 * grow) * k, finish, depth);
      };
      // Sigma, with a serif at the open end of each bar.
      const l = -gap - 0.63, r = -gap;
      bar(l, 0.58, r, 0.58);
      bar(l, 0.05, r, 0.05);
      bar(l + 0.07, 0.58, l + 0.33, 0.315, 0.13);
      bar(l + 0.33, 0.315, l + 0.07, 0.05, 0.13);
      fill([[r - 0.1 - grow, 0.55], [r + grow, 0.55], [r + grow, 0.46 - grow * 2.4]]);
      fill([[r - 0.1 - grow, 0.08], [r + grow, 0.08], [r + grow, 0.17 + grow * 2.4]]);
      // Nu.
      bar(gap + 0.05, 0, gap + 0.05, 0.63);
      bar(gap + 0.61, 0, gap + 0.61, 0.63);
      bar(gap + 0.07, 0.56, gap + 0.59, 0.07, 0.13);
      fill([[gap + 0.08, -grow], [gap + 0.19 + grow * 2, -grow], [gap + 0.08, 0.1 + grow]]);
      fill([[gap + 0.58, 0.63 + grow], [gap + 0.47 - grow * 2, 0.63 + grow], [gap + 0.58, 0.53 - grow]]);
    });
}

/** The chapter's five-armed badge: white arms edged in gold on a black plate, around a black disc with a white ring and a gold serpent. */
export function badge(sink: Sink, f: Frame) {
  const at = (r: number, a: number, w: number): Vec => f.at(r * Math.sin(a), r * Math.cos(a), w);
  const disc = (r: number, w: number, finish: Finish, tone: Vec = [1, 1, 1]) => toned(sink, tone, () => sink.face(finish, Array.from({ length: 24 }, (_, i) => at(r, (i * Math.PI) / 12, w)), f.out));
  for (let i = 0; i < 5; i++) {
    const a = Math.PI / 5 + (i * Math.PI * 2) / 5;
    for (const [inner, outer, notch, half, w, finish, tone] of [
      [0.15, 0.56, 0.5, 0.36, 0.03, "black", [1, 1, 1]],
      [0.2, 0.475, 0.425, 0.3, 0.045, white, gold],
      [0.2, 0.445, 0.395, 0.26, 0.052, white, [1.1, 1.1, 1.12]],
    ] as [number, number, number, number, number, Finish, Vec][])
      toned(sink, tone, () => {
        for (const s of [-1, 1]) sink.face(finish, [at(inner, a, w), at(inner, a + s * half * 1.1, w), at(outer, a + s * half, w), at(notch, a, w)], f.out);
      });
  }
  disc(0.265, 0.056, "black");
  disc(0.24, 0.06, white, [1.15, 1.15, 1.15]);
  disc(0.21, 0.064, "black");
  toned(sink, [0.72, 0.5, 0.2], () => {
    const coil = [[-0.1, -0.09], [-0.02, -0.14], [0.08, -0.1], [0.09, -0.03], [0.0, 0.0], [-0.08, 0.04], [-0.07, 0.11], [0.02, 0.14], [0.09, 0.09]];
    for (let i = 1; i < coil.length; i++) board(sink, f, coil[i - 1][0], coil[i - 1][1], coil[i][0], coil[i][1], 0.042, white, 0.07);
  });
}

/** Raised letters and badge. `gap` is half the room left between the two letters. */
export const crest = (o: { at: Pt; faces: number; y: number; gap: number; badge?: boolean; high?: number }): Part => ({ sink }) => {
  if (sink.far) return;
  const f = facing(o.at[0], o.y, o.at[1], o.faces);
  greek(sink, f, o.gap, "black", o.high);
  if (o.badge) badge(sink, f.shift(0, 0.26));
};

/** Two small brass plates beside a door. */
export const plates = (x: number, z: number, ys: readonly number[]): Part => ({ sink }) => {
  if (sink.far) return;
  toned(sink, [0.8, 0.45, 0.16], () => { for (const y of ys) block(sink, white, facing(x, y, z, 180), [-0.2, 0.2], [-0.07, 0.07], [0, 0.015]); });
};
