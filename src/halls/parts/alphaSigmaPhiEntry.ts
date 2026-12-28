import { block, type Frame, type Pt, type Sink, type Vec } from "../../kit/index.ts";
import { letterBlack, plate, red, slate, stucco, white } from "./alphaSigmaPhiTrim.ts";

// The painted Doric doorway, the garden door and the letters on the front of 1019 14th Street. Widths and heights are
// read from the flattened front photograph to about 2 cm. How far each piece stands out is judged from its shadow.

const ring = (n: number, from: number, to: number, r: number, s = r): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => { const a = ((from + ((to - from) * i) / n) * Math.PI) / 180; return [Math.cos(a) * r, Math.sin(a) * s]; });

// Drawn on a grid of 100 to the height, from the front photograph. Feet at 0, tops at 100.
const letters: { at: number; plates: Pt[][] }[] = [
  { at: 0, plates: [
    [[48, 100], [52, 100], [87, 8], [72, 8]], [[47, 97], [50, 87], [20, 8], [13.5, 8]], [[27.5, 34.5], [62, 34.5], [65, 40], [29.5, 40]],
    [[0, 0], [30, 0], [30, 5], [20, 10], [13, 10], [0, 5]], [[61, 0], [98, 0], [98, 5], [88, 10], [70, 10], [61, 5]],
  ] },
  { at: 109.5, plates: [
    [[0, 97.5], [24, 88.5], [50, 53], [34, 49]], [[0, 97.5], [69, 98], [69, 90], [24, 88.5]], [[60, 90.5], [69, 98], [72, 71], [67.5, 73]],
    [[34, 49], [50, 53], [19.5, 18.5], [0, 3.5]], [[0, 3], [19.5, 18.5], [61, 18.5], [73, 2.5]], [[54, 18], [72.5, 34.5], [76, 34], [73, 2.5]],
  ] },
  { at: 200, plates: [
    ...Array.from({ length: 24 }, (_, i): Pt[] => {
      const [a, b] = ring(24, 0, 360, 37.7, 32.7).slice(i, i + 2), [c, d] = ring(24, 0, 360, 25.2, 25.5).slice(i, i + 2);
      return [a, b, d, c].map(([u, v]) => [37.8 + u, 52.5 + v]);
    }),
    [[33.8, 26], [41.8, 26], [41.8, 78.5], [33.8, 78.5]],
    [[24, 99.8], [49, 99.8], [47, 95], [41.8, 86.5], [33.8, 86.5], [26, 96]], [[33.8, 19], [41.8, 19], [44, 10], [51.5, 7], [51.5, 2.5], [26, 2.5], [25.5, 7.5], [31, 11]],
  ] },
];
/** The raised letters ΑΣΦ. The origin of `f` is the foot of the first. */
export function chapterLetters(sink: Sink, f: Frame) {
  const size = 0.0082;
  for (const { at, plates } of letters) for (const [i, points] of plates.entries()) {
    // Round letters need fewer pieces from afar.
    if (sink.far && plates.length > 12 && i % 2 && i < 24) continue;
    const shape = sink.far && plates.length > 12 && i < 24 ? [points[0], plates[i + 1][1], plates[i + 1][2], points[3]] : points;
    plate(sink, letterBlack, f, shape.map(([u, v]): Pt => [(at + u) * size, v * size]), 0.05);
  }
}

/** The arched garden door in its hole 1.88 m wide and 3.11 m high. It is drawn closed. */
export function gardenDoor(sink: Sink, f: Frame) {
  const back = sink.far ? 0.02 : -0.24, r = 0.94, spring = 2.17;
  sink.face(slate, [[-r, 1.95], [r, 1.95], ...ring(sink.far ? 8 : 16, 0, 180, r).map(([u, v]): Pt => [u, spring + v])].map(([u, v]) => f.at(u, v, back)), f.out);
  if (sink.far) {
    block(sink, white, f, [-0.88, 0.88], [0, 1.95], [0, back]);
    for (const s of [-1, 1]) sink.face("glass", [f.at(s * 0.44 - 0.27, 0.3, 0.03), f.at(s * 0.44 + 0.27, 0.3, 0.03), f.at(s * 0.44 + 0.27, 1.8, 0.03), f.at(s * 0.44 - 0.27, 1.8, 0.03)], f.out);
    return;
  }
  block(sink, slate, f, [-r, r], [1.95, 2.09], [back, back + 0.06], { left: false, right: false });
  block(sink, slate, f, [-r, r], [0, 0.04], [back, 0], { left: false, right: false, bottom: false });
  for (const s of [-1, 1]) {
    block(sink, white, f, s < 0 ? [-r, -0.87] : [0.87, r], [0.04, 1.95], [back, back + 0.07]);
    const a = s < 0 ? -0.87 : 0.005, b = a + 0.865, g = 0.13, foot = 0.3, head = 1.83;
    sink.face("glass", [f.at(a + g, foot, back + 0.02), f.at(b - g, foot, back + 0.02), f.at(b - g, head, back + 0.02), f.at(a + g, head, back + 0.02)], f.out);
    for (const u of [a, b - g]) block(sink, white, f, [u, u + g], [0.05, 1.95], [back, back + 0.045]);
    for (const [v0, v1] of [[0.05, foot], [head, 1.95]]) block(sink, white, f, [a + g, b - g], [v0, v1], [back, back + 0.043], { left: false, right: false });
    block(sink, white, f, [(a + b) / 2 - 0.013, (a + b) / 2 + 0.013], [foot, head], [back, back + 0.036], { top: false, bottom: false });
    for (let i = 1; i < 5; i++) {
      const v = foot + ((head - foot) * i) / 5;
      block(sink, white, f, [a + g, b - g], [v - 0.013, v + 0.013], [back, back + 0.034], { left: false, right: false });
    }
  }
  block(sink, "steel", f, [-0.075, -0.035], [0.93, 0.97], [back + 0.045, back + 0.1]);
}

// Italic figures of the house number, as lines on a height of 1.
const oval = (u: number, v: number, a: number, b: number, from = 90, to = 450): Pt[] => ring(12, from, to, a, b).map(([x, y]) => [u + x, v + y]);
const figures: Record<string, Pt[][]> = {
  1: [[[0.12, 0.78], [0.3, 1], [0.3, 0]]], 0: [oval(0.3, 0.5, 0.24, 0.46)],
  9: [oval(0.3, 0.7, 0.22, 0.27), [[0.52, 0.7], [0.5, 0.35], [0.36, 0.08], [0.14, 0.04]]],
};
function number(sink: Sink, f: Frame, text: string, high: number, pitch: number) {
  [...text].forEach((c, k) => figures[c].forEach((line) => line.forEach(([u, v], i) => {
    if (!i) return;
    const lean = ([x, y]: Pt): Pt => [(k - (text.length - 1) / 2) * pitch + (x - 0.3 + y * 0.2 - 0.1) * high, y * high];
    const [a, b] = [lean(line[i - 1]), lean([u, v])], long = Math.hypot(b[0] - a[0], b[1] - a[1]), t = 0.0085;
    const dx = ((b[1] - a[1]) / long) * t, dy = (-(b[0] - a[0]) / long) * t, ex = (-dy / t) * 0.004, ey = (dx / t) * 0.004;
    plate(sink, "black", f, [[a[0] - dx - ex, a[1] - dy - ey], [a[0] + dx - ex, a[1] + dy - ey], [b[0] + dx + ex, b[1] + dy + ey], [b[0] - dx + ex, b[1] - dy + ey]], 0.012 + i * 0.0002);
  })));
}

const PIER = 0.822;
/** The doorway around a hole 0.94 m wide and 2.68 m high. The origin of `f` is the middle of the threshold. */
export function doorway(sink: Sink, f: Frame) {
  const slab = (finish: typeof red, half: number, v0: number, v1: number, w1: number, w0 = 0) => block(sink, finish, f, [-half, half], [v0, v1], [w0, w1]);
  const far = sink.far, hole = 0.465, face = 0.25;
  if (far) {
    for (const s of [-1, 1]) {
      block(sink, slate, f, s < 0 ? [-1.17, -hole] : [hole, 1.17], [0, 2.68], [0, face], { bottom: false, top: false });
      block(sink, red, f, [s * PIER - 0.13, s * PIER + 0.13], [0.2, 2.68], [face, 0.33], { bottom: false, top: false });
    }
    block(sink, red, f, [-hole, hole], [0, 2.16], [0, 0.04]);
    block(sink, slate, f, [-hole, hole], [2.16, 2.83], [0, face], { left: false, right: false });
    slab(red, 1.18, 2.83, 3.4, 0.29);
    slab(slate, 1.43, 3.38, 3.56, 0.62);
    slab(slate, 1.17, 3.56, 4.06, 0.3);
    return;
  }
  // The grey field, with the door set deep in it and its red edge strips.
  for (const s of [-1, 1]) {
    const side = (a: number, b: number): [number, number] => (s < 0 ? [-b, -a] : [a, b]);
    block(sink, slate, f, side(hole, 1.12), [0, 2.85], [0, face], { bottom: false, top: false, left: false, right: false });
    sink.face(slate, [f.at(s * hole, 0, face), f.at(s * hole, 2.2, face), f.at(s * hole, 2.2, -0.2), f.at(s * hole, 0, -0.2)], [-s * f.right[0], 0, -s * f.right[2]]);
    block(sink, red, f, side(1.11, 1.17), [0, 2.85], [0, face + 0.02], { bottom: false, top: false });
    // Pilaster: plinth, fluted shaft, neck and capital.
    const q = (finish: typeof red, half: number, v0: number, v1: number, w: number) => block(sink, finish, f, [s * PIER - half, s * PIER + half], [v0, v1], [face, w]);
    q(slate, 0.205, 0, 0.125, 0.37);
    q(slate, 0.185, 0.125, 0.16, 0.355);
    q(slate, 0.17, 0.16, 0.21, 0.345);
    q(slate, 0.158, 0.21, 2.7, 0.325);
    // Dark grooves between raised fillets.
    sink.tone = [0.42, 0.36, 0.36];
    block(sink, red, f, [s * PIER - 0.128, s * PIER + 0.128], [0.24, 2.66], [0.32, 0.327], { bottom: false });
    sink.tone = [1, 1, 1];
    sink.quiet = true;
    for (let i = 0; i <= 7; i++) {
      const u = s * PIER - 0.128 + i * 0.0366;
      block(sink, red, f, [u - 0.011, u + 0.011], [0.24, 2.66], [0.327, 0.345], { bottom: false });
    }
    sink.quiet = false;
    q(slate, 0.175, 2.7, 2.735, 0.36);
    q(red, 0.162, 2.735, 2.755, 0.347);
    const cup: Pt[] = [[0.165, 2.755], [0.175, 2.79], [0.2, 2.83], [0.207, 2.87]];
    for (let i = 1; i < cup.length; i++) {
      const [[a, v0], [b, v1]] = [cup[i - 1], cup[i]], w = (h: number) => h + 0.19;
      const row = (h: number, v: number): Vec[] => [f.at(s * PIER - h, v, face), f.at(s * PIER - h, v, w(h)), f.at(s * PIER + h, v, w(h)), f.at(s * PIER + h, v, face)];
      const [p, r] = [row(a, v0), row(b, v1)];
      for (const k of [0, 1, 2]) sink.face(slate, [p[k], p[k + 1], r[k + 1], r[k]], k === 1 ? f.out : [f.right[0] * (k - 1), 0, f.right[2] * (k - 1)]);
    }
    q(slate, 0.212, 2.87, 2.915, 0.41);
    q(red, 0.216, 2.915, 2.935, 0.415);
    // The moulded red casing of the door.
    block(sink, red, f, side(hole, 0.525), [0, 2.335], [face, 0.285], { bottom: false });
    block(sink, red, f, side(0.5, 0.525), [0, 2.335], [0.285, 0.3], { bottom: false });
  }
  block(sink, red, f, [-hole, hole], [2.155, 2.335], [-0.2, 0.284], { left: false, right: false });
  block(sink, red, f, [-0.525, 0.525], [2.31, 2.335], [0.284, 0.3]);
  number(sink, f.shift(0.06, 2.172, 0.284), "1019", 0.15, 0.125);
  block(sink, slate, f, [-hole, hole], [2.335, 2.85], [0, face], { left: false, right: false });
  // The light over the door, with the bare bulb seen through it left out.
  for (const v of [2.36, 2.645]) block(sink, red, f, [-0.43, 0.43], [v, v + 0.035], [face, 0.28]);
  for (const s of [-1, 1]) block(sink, red, f, [s * 0.4125 - 0.0175, s * 0.4125 + 0.0175], [2.36, 2.68], [face, 0.28]);
  sink.face("glass", [f.at(-0.395, 2.395, 0.256), f.at(0.395, 2.395, 0.256), f.at(0.395, 2.645, 0.256), f.at(-0.395, 2.645, 0.256)], f.out);
  // One steel door, painted red, with its light, lever and keypad.
  const back = -0.17;
  block(sink, red, f, [-hole, hole], [0.02, 2.155], [back - 0.02, back], { left: false, right: false, top: false, bottom: false });
  block(sink, slate, f, [-hole, hole], [2.07, 2.155], [back, back + 0.05], { left: false, right: false });
  block(sink, slate, f, [-hole, -hole + 0.03], [0, 2.1], [back, back + 0.05]);
  block(sink, "steel", f, [-hole, hole], [0, 0.03], [back, 0.02], { bottom: false });
  for (const [u0, u1, v0, v1] of [[-0.26, 0.26, 1.255, 1.295], [-0.26, 0.26, 1.925, 1.965], [-0.26, -0.22, 1.295, 1.925], [0.22, 0.26, 1.295, 1.925]]) block(sink, red, f, [u0, u1], [v0, v1], [back, back + 0.014]);
  sink.face("glass", [f.at(-0.22, 1.295, back + 0.005), f.at(0.22, 1.295, back + 0.005), f.at(0.22, 1.925, back + 0.005), f.at(-0.22, 1.925, back + 0.005)], f.out);
  block(sink, "steel", f, [0.35, 0.41], [1, 1.23], [back, back + 0.025]);
  block(sink, "black", f, [0.36, 0.4], [1.09, 1.19], [back + 0.025, back + 0.032]);
  block(sink, "steel", f, [0.3, 0.38], [1.045, 1.065], [back + 0.05, back + 0.065], { back: true });
  block(sink, "steel", f, [0.385, 0.4], [1.27, 1.42], [back, back + 0.045]);
  block(sink, "black", f, [0.99, 1.09], [1.47, 1.61], [face, face + 0.035]);
  block(sink, "steel", f, [1.01, 1.07], [1.55, 1.59], [face + 0.035, face + 0.038]);
  // Architrave, triglyphs with their drops, and the deep cornice.
  slab(red, 1.17, 2.83, 2.905, 0.27);
  slab(red, 1.175, 2.905, 2.985, 0.285);
  slab(red, 1.205, 2.985, 3.015, 0.325);
  slab(slate, 1.165, 3.015, 3.29, 0.26);
  for (let i = -2; i <= 2; i++) {
    const g = f.shift(i * 0.44);
    block(sink, red, g, [-0.086, 0.086], [3.015, 3.29], [0.26, 0.283], { top: false, bottom: false });
    for (const u of [-0.066, 0, 0.066]) block(sink, red, g, [u - 0.019, u + 0.019], [3.015, 3.265], [0.283, 0.302], { bottom: false });
    sink.quiet = true;
    for (let k = -2; k <= 2; k++) block(sink, red, g, [k * 0.034 - 0.011, k * 0.034 + 0.011], [2.955, 2.985], [0.285, 0.315]);
    sink.quiet = false;
    block(sink, red, g, [-0.1, 0.1], [3.29, 3.345], [0.28, 0.35]);
  }
  for (const s of [-1, 1]) block(sink, red, f, [s * 1.125 - 0.045, s * 1.125 + 0.045], [3.27, 3.29], [0.26, 0.28]);
  slab(red, 1.185, 3.29, 3.34, 0.3);
  slab(red, 1.21, 3.34, 3.385, 0.345);
  slab(slate, 1.4, 3.38, 3.49, 0.58);
  slab(slate, 1.415, 3.49, 3.515, 0.6);
  slab(slate, 1.435, 3.515, 3.54, 0.62);
  slab(red, 1.45, 3.54, 3.558, 0.635);
  slab(slate, 1.16, 3.558, 3.97, 0.27);
  for (const s of [-1, 1]) block(sink, slate, f, [s * 1.045 - 0.12, s * 1.045 + 0.12], [3.62, 3.92], [0.27, 0.295]);
  slab(slate, 1.17, 3.558, 3.62, 0.3);
  slab(red, 0.92, 3.7, 3.88, 0.277);
  slab(slate, 1.19, 3.92, 3.97, 0.31);
  slab(slate, 1.215, 3.97, 4.03, 0.345);
  slab(red, 1.235, 4.03, 4.055, 0.365);
  sink.face(stucco, [f.at(-1.235, 4.057, 0.365), f.at(1.235, 4.057, 0.365), f.at(1.235, 4.075, 0), f.at(-1.235, 4.075, 0)], [0, 1, 0]);
}
