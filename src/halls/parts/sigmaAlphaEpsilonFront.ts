import { block, paintedWood, turnedShaft, type Finish, type Frame, type Pt, type Sink } from "../../kit/index.ts";
import { lit } from "../../kit/lit.ts";
import { arch, archWindow, casement, fanlight, front, inArch, iron, oldStone, red, ring, stone, stoneArch, white } from "./sigmaAlphaEpsilonTrim.ts";

// The Broadway front of 1005 Broadway: the stone band of nine windows, the door, and what hangs beside it.

export const band = { at: Array.from({ length: 9 }, (_, i) => (i - 4) * 1.36), wide: 1.04, foot: 16.5, high: 1.66, ends: [-6.28, 6.24] as Pt };
export const second = { at: [-8.46, -5.67, -2.86, -0.02, 2.84, 5.72, 8.57], wide: 1.07, foot: 13.8, high: 1.39 };
export const small = { at: [-2.83, 2.83], wide: 0.58, foot: 10, high: 1.13 };
export const arches = [-7.07, 7.14], door = -0.02;
/** Foot of the door on its stone sill. */
export const doorFoot = 9.2;

/** An upright plate with a bevelled rim, from its outline. */
function plate(sink: Sink, finish: Finish, f: Frame, rim: readonly Pt[], from: number, to: number, inset = 0.012) {
  const u = rim.reduce((a, p) => a + p[0], 0) / rim.length, v = rim.reduce((a, p) => a + p[1], 0) / rim.length;
  const inner = rim.map(([a, b]): Pt => { const d = Math.hypot(a - u, b - v), k = 1 - inset / d; return [u + (a - u) * k, v + (b - v) * k]; });
  for (let i = 1; i < rim.length - 1; i++) sink.face(finish, [inner[0], inner[i], inner[i + 1]].map(([a, b]) => f.at(a, b, to)), f.out);
  if (!sink.far) rim.forEach((p, i) => {
    const j = (i + 1) % rim.length, q = rim[j], c = (p[0] + q[0]) / 2 - u;
    sink.face(finish, [f.at(...p, from), f.at(...q, from), f.at(...inner[j], to), f.at(...inner[i], to)], [f.right[0] * c + f.nx * 0.05, (p[1] + q[1]) / 2 - v, f.right[2] * c + f.nz * 0.05]);
  });
}
const oval = (u: number, v: number, a: number, b: number, n = 20): Pt[] => Array.from({ length: n }, (_, i) => { const t = (i * 2 * Math.PI) / n; return [u + Math.cos(t) * a, v + Math.sin(t) * b]; });

function windowBand(sink: Sink) {
  const f = front, { at, wide, foot, high, ends: [a, b] } = band, top = foot + high, half = wide / 2, out = 0.03;
  const piece = (u0: number, u1: number, v0: number, v1: number, w = out, sides = {}) => block(sink, stone, f, [u0, u1], [v0, v1], [0, w], { top: false, bottom: false, ...sides });
  // Piers with a plain cap, laid in four stones.
  const edges = [a, ...at.flatMap((u) => [u - half, u + half]), b];
  for (let i = 0; i < edges.length; i += 2) {
    const u0 = edges[i], u1 = edges[i + 1];
    if (sink.far) { piece(u0, u1, foot, top, out, { left: false, right: false }); continue; }
    piece(u0, u1, foot, top - 0.02, out - 0.006);
    for (let k = 0; k < 4; k++) {
      const v = foot + 0.05 + k * 0.4, t = 1 + 0.06 * Math.sin(i * 5.1 + k * 2.3);
      sink.tone = [t, t, t];
      piece(u0, u1, v + 0.003, Math.min(v + 0.397, top - 0.16));
    }
    sink.tone = [1, 1, 1];
    piece(u0 - 0.012, u1 + 0.012, top - 0.16, top - 0.135, out + 0.02, { top: true, bottom: true });
    piece(u0, u1, top - 0.135, top, out + 0.008);
  }
  // The ledge under them, rounded in front.
  const lip: Pt[] = [[0, 16.5], [0.03, 16.43], [0.1, 16.42], [0.135, 16.395], [0.14, 16.345], [0.115, 16.3], [0.06, 16.285], [0.05, 16.24], [0, 16.22]];
  const profile = sink.far ? [lip[0], lip[4], lip[8]] : lip, u0 = a - 0.15, u1 = b + 0.11;
  for (let i = 1; i < profile.length; i++) {
    const [w0, v0] = profile[i - 1], [w1, v1] = profile[i], n = v0 - v1, m = w1 - w0;
    sink.face(stone, [f.at(u0, v0, w0), f.at(u1, v0, w0), f.at(u1, v1, w1), f.at(u0, v1, w1)], [f.nx * n, m, f.nz * n]);
  }
  for (const [u, s] of [[u0, -1], [u1, 1]] as const) sink.face(stone, profile.map(([w, v]) => f.at(u, v, w)), [f.right[0] * s, 0, f.right[2] * s]);
  if (!sink.far) at.forEach((u, i) => casement(sink, f.shift(u, foot), wide, high, { kind: [1, 0, 2, 0, 3, 6, 1, 5, 4][i] }));
}

/** The name stone and shield. The photographs show the owner's letters cut here, not this chapter's, so both stay blank. */
function nameStone(sink: Sink) {
  const f = front;
  block(sink, stone, f, [-1.96, 1.88], [15.74, 16.15], [0, 0.028], { bottom: true });
  if (!sink.far) ring(sink, stone, f, [-1.96, 1.88], [15.74, 16.15], [0.025, 0.025, 0.025], [0.028, 0.038]);
  plate(sink, stone, f, oval(-0.04, 16.12, 0.255, 0.37), 0.03, 0.15, 0.03);
  if (sink.far) return;
  plate(sink, oldStone, f, oval(-0.04, 16.12, 0.205, 0.315), 0.15, 0.155, 0.008);
  plate(sink, stone, f, oval(-0.04, 16.12, 0.185, 0.29), 0.152, 0.185, 0.05);
}

/** The 2019 door detail puts 1005 on the white transom, about a fifth of the door width. The dark finish is a guess. */
function streetNumber(sink: Sink, f: Frame) {
  // Both edges of each stroke in millimetres. Adjacent faces share the cut at each bend.
  const at = ([u, v]: Pt, w = 0.006) => f.at(u / 1000, v / 1000, w);
  const edge = (p: Pt, q: Pt) => sink.face("metal", [at(p), at(p, 0), at(q, 0), at(q)]);
  const stroke = (left: Pt[], right: Pt[], closed = false) => {
    const n = left.length;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const j = (i + 1) % n;
      sink.face("metal", [at(left[i]), at(right[i]), at(right[j]), at(left[j])], f.out);
      edge(right[i], right[j]);
      edge(left[j], left[i]);
    }
    if (!closed) { edge(left[0], right[0]); edge(right[n - 1], left[n - 1]); }
  };
  sink.quiet = true;
  stroke([[-165, 76], [-128, 96], [-128, 0]], [[-158, 64], [-142, 73], [-142, 0]]);
  for (const u of [-67, 29]) stroke(oval(u, 48, 24, 35, 16), oval(u, 48, 38, 48, 16), true);
  stroke(
    [[160, 83], [111, 83], [109, 60], [127, 64], [147, 60], [161, 47], [165, 31], [160, 15], [145, 4], [125, 0], [105, 5], [92, 16]],
    [[160, 96], [98, 96], [94, 41], [126, 51], [140, 47], [149, 40], [151, 31], [148, 22], [139, 15], [126, 13], [112, 17], [103, 25]],
  );
  sink.quiet = false;
}

function frontDoor(sink: Sink) {
  const f = front.shift(door), back = inArch, foot = doorFoot, h = arch.half, leafs = 0.875;
  stoneArch(sink, f, 9.1);
  if (sink.far) {
    sink.face(red, [f.at(-0.88, foot, 0.025), f.at(0.88, foot, 0.025), f.at(0.88, 11.37, 0.025), f.at(-0.88, 11.37, 0.025)], f.out);
    return sink.face(white, [f.at(-h, 11.37, 0.025), f.at(h, 11.37, 0.025), f.at(h, 11.55, 0.025), f.at(-h, 11.55, 0.025)], f.out);
  }
  fanlight(sink, f, back, { u: [-h, h], v: [foot, arch.crown], kind: 0 });
  streetNumber(sink, f.shift(0, 11.386, back + 0.115));
  for (const s of [-1, 1]) block(sink, white, f, s < 0 ? [-h, -leafs] : [leafs, h], [foot, 11.38], [back, back + 0.08], { top: false, bottom: false });
  // The worn stone sill.
  block(sink, oldStone, f, [-1.39, 1.39], [9.08, 9.17], [0, 0.07]);
  block(sink, stone, f, [-h, h], [9.08, foot], [back - 0.05, 0.05]);
  block(sink, "steel", f, [-leafs, leafs], [foot, foot + 0.02], [back - 0.02, back + 0.06], { left: false, right: false, bottom: false });
  // Close the narrow joint at the back of the two leaves.
  const joint = 0.004;
  sink.face("dark", [[-joint, foot + 0.02], [joint, foot + 0.02], [joint, 11.37], [-joint, 11.37]].map(([u, v]) => f.at(u, v, back - 0.02)), f.out);
  for (const s of [-1, 1]) {
    const a = s < 0 ? -leafs : joint, b = s < 0 ? -joint : leafs;
    block(sink, red, f, [a, b], [foot + 0.02, 11.37], [back - 0.02, back + 0.02], { left: s > 0, right: s < 0, top: false, bottom: false });
    // Six pressed panels: a groove around a raised field.
    for (const u of [a + 0.255, b - 0.255]) for (const [v0, v1] of [[foot + 0.2, foot + 0.92], [foot + 1.12, foot + 1.72], [foot + 1.86, foot + 2.04]]) {
      const o = [u - 0.125, u + 0.125] as const, w = back + 0.02, quad = (e: number): Pt[] => [[o[0] + e, v0 + e], [o[1] - e, v0 + e], [o[1] - e, v1 - e], [o[0] + e, v1 - e]];
      sink.quiet = true;
      for (const [e0, w0, e1, w1] of [[-0.012, 0.0005, 0, 0.007], [0, 0.007, 0.012, 0.001], [0.012, 0.001, 0.034, 0.011]]) {
        const p = quad(e0), q = quad(e1);
        for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; sink.face(red, [f.at(...p[k], w + w0), f.at(...p[j], w + w0), f.at(...q[j], w + w1), f.at(...q[k], w + w1)]); }
      }
      sink.face(red, quad(0.034).map((p) => f.at(...p, w + 0.011)), f.out);
      sink.quiet = false;
    }
  }
  // A short spindle joins the right-hand lever to the lock plate.
  block(sink, "steel", f, [0.02, 0.095], [foot + 0.96, foot + 1.16], [back + 0.02, back + 0.05]);
  block(sink, "metal", f, [0.032, 0.083], [foot + 1.04, foot + 1.145], [back + 0.05, back + 0.053]);
  block(sink, "steel", f, [0.048, 0.067], [foot + 0.99, foot + 1.01], [back + 0.05, back + 0.06], { front: false });
  block(sink, "steel", f, [0.04, 0.19], [foot + 0.987, foot + 1.013], [back + 0.06, back + 0.08], { back: true });
  // The heart above the door had the owner's letters on it. Only its gilt rim and dark field are drawn.
  const heart = (k: number): Pt[] => Array.from({ length: 24 }, (_, i) => {
    const t = (i * Math.PI) / 12, x = 16 * Math.sin(t) ** 3, y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    return [(x / 16) * 0.235 * k, 12.88 + ((y + 2.5) / 14.5) * 0.255 * k];
  });
  plate(sink, paintedWood([0.3, 0.2, 0.07]), f, heart(1), 0.02, 0.07, 0.012);
  plate(sink, paintedWood([0.03, 0.022, 0.022]), f, heart(0.74), 0.07, 0.085, 0.02);
}

/** A black carriage lamp on its bracket. */
function lantern(sink: Sink, u: number) {
  const f = front.shift(u, 11.2, 0.19), [x, y, z] = f.at(0, 0, 0);
  lit.lamps.push({ x, y: y + 0.22, z, style: "wall" });
  turnedShaft(sink, "black", [x, y, z], [[-0.03, 0.004], [0, 0.016], [0.03, 0.012], [0.06, 0.045], [0.08, 0.075]], 8);
  turnedShaft(sink, "glass", [x, y, z], [[0.08, 0.07], [0.3, 0.092]], 8);
  turnedShaft(sink, "black", [x, y, z], [[0.3, 0.112], [0.325, 0.112], [0.38, 0.07], [0.4, 0.055], [0.43, 0.04], [0.45, 0.012], [0.5, 0.004]], 8);
  sink.quiet = true;
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; block(sink, "black", f.turned((a * 180) / Math.PI), [-0.006, 0.006], [0.08, 0.3], [0.07, 0.094], { top: false, bottom: false }); }
  sink.quiet = false;
  block(sink, "black", f, [-0.012, 0.012], [0.03, 0.055], [-0.19, 0], { back: false });
  block(sink, "black", f, [-0.045, 0.045], [-0.02, 0.16], [-0.19, -0.165]);
}

export function facade(sink: Sink) {
  const f = front;
  windowBand(sink);
  nameStone(sink);
  frontDoor(sink);
  for (const u of arches) archWindow(sink, f.shift(u), 8.86, u > 0 ? 5 : 3);
  if (sink.far) return;
  // Blinds and curtains as they hung in the 2019 photograph.
  second.at.forEach((u, i) => casement(sink, f.shift(u, second.foot), second.wide, second.high, { kind: [0, 1, 4, 5, 3, 6, 5][i] }));
  for (const u of small.at) casement(sink, f.shift(u, small.foot), small.wide, small.high, { leaves: 1 });
  for (const u of [-1.86, 1.74]) lantern(sink, u);
  // Letter box, keypad and the two leaflet boxes.
  block(sink, "black", f, [1.65, 2.12], [10.33, 10.63], [0, 0.17]);
  block(sink, "black", f, [1.62, 2.15], [10.61, 10.65], [0, 0.2]);
  block(sink, "steel", f, [1.7, 2.07], [10.53, 10.575], [0.17, 0.178]);
  block(sink, "black", f, [1.68, 2.09], [10.06, 10.32], [0, 0.12]);
  block(sink, "black", f, [1.67, 1.79], [10.78, 10.92], [0, 0.04]);
  for (const u of [-1.78, -1.58]) block(sink, white, f, [u - 0.085, u + 0.085], [10, 10.2], [0, 0.07]);
  // Two vents, and the alarm beside the right arch.
  for (const [u, v, wide, high] of [[-4.83, 12.27, 0.3, 0.23], [-5.45, 9.3, 0.3, 0.2]]) {
    block(sink, "metal", f, [u - wide / 2, u + wide / 2], [v, v + high], [0, 0.012]);
    sink.quiet = true;
    for (let i = 1; i < 5; i++) block(sink, "dark", f, [u - wide / 2 + 0.015, u + wide / 2 - 0.015], [v + (i * high) / 5 - 0.012, v + (i * high) / 5 + 0.012], [0.012, 0.016]);
    sink.quiet = false;
  }
  block(sink, paintedWood([0.35, 0.03, 0.02]), f, [8.19, 8.31], [11.98, 12.1], [0.02, 0.08]);
  block(sink, "steel", f, [8.24, 8.26], [9.85, 11.98], [0.02, 0.042], { top: false });
  // Downpipes are only at the rear, so the front ends in its two flagpoles.
  for (const u of [-8.4, 8.5]) flagpole(sink, u);
}

function flagpole(sink: Sink, u: number) {
  const f = front.shift(u), w = 0.39, [x, , z] = f.at(0, 0, w);
  turnedShaft(sink, iron, [x, 0, z], [[16.2, 0.03], [16.24, 0.062], [19.05, 0.062], [19.05, 0.072], [19.2, 0.072], [19.2, 0.055], [20.9, 0.05], [20.9, 0.056], [20.98, 0.056], [20.98, 0.036], [23.2, 0.024], [23.24, 0.045], [23.3, 0.045], [23.34, 0.01]], 10);
  for (const v of [16.72, 17.68, 19.36]) {
    block(sink, iron, f, [-0.02, 0.02], [v - 0.03, v + 0.03], [v > 19 ? 0.04 : 0, w], { back: false });
    if (v > 19) { block(sink, iron, f, [-0.03, 0.26], [v - 0.03, v + 0.02], [0.05, 0.09], { back: true }); continue; }
    // A cross arm with turned-up ends.
    block(sink, iron, f, [-0.32, 0.32], [v - 0.028, v + 0.028], [0.06, 0.1], { back: true });
    for (const s of [-1, 1]) block(sink, iron, f, s < 0 ? [-0.36, -0.3] : [0.3, 0.36], [v - 0.04, v + 0.075], [0, 0.1], { back: true });
  }
}
