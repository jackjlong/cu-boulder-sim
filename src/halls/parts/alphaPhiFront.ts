import { block, facing, railing, turnedShaft, type Frame, type Part, type Pt, type Sink } from "../../kit/index.ts";
import { brickTone, chance, cream, herringbone, ivy, lead, strip, timber, tint, tinted } from "./alphaPhiTrim.ts";

// What stands on the entrance front of Alpha Phi. Timbers, panels, letters and lights were placed from the 2023 photograph
// of the door, which fits the laser survey of the gable to about 5 cm.

export const door = { x: -283.13, z: 318.62, width: 1.12, height: 2.15, rise: 0.14 };
const floor = 14.38;
/** The gable over the door: `u` runs north from the middle of the door. */
const gable = facing(door.x, 0, door.z, 90);
const at = (z: number) => door.z - z;
/** Lower edge of the timbers along the roof. */
const under = (z: number) => 24.48 - Math.abs(z - 318.54) * 1.2527 - 0.3;

function halfTimber(sink: Sink) {
  const beam = (a: Pt, b: Pt, wide: number) => strip(sink, timber, gable, [at(a[0]), a[1]], [at(b[0]), b[1]], wide, 0.045);
  beam([320.92, 19.64], [315.2, 19.64], 0.19);
  for (const [z, wide] of [[319.45, 0.2], [317.8, 0.22], [320.3, 0.19], [316.94, 0.2], [316.06, 0.22]]) beam([z, 19.7], [z, under(z) + 0.1], wide);
  beam([318.66, 22.5], [318.66, 24.2], 0.2);
  beam([318.66, 19.7], [318.66, 20.75], 0.19);
  beam([319.4, 22.49], [317.85, 22.49], 0.22);
  beam([319.4, 20.79], [317.85, 20.79], 0.18);
  for (const [foot, side] of [[315.22, -1], [321.2, 1]]) beam([foot, under(foot) + 0.1], [318.54 + side * 0.05, under(318.59) + 0.1], 0.26);
  if (sink.far) return;
  const panel = (south: number, north: number, foot: number, head = Infinity) => {
    // The ridge can fall inside a panel, so its top may have three points.
    const tops = [north, ...(north < 318.54 && south > 318.54 ? [318.54] : []), south].map((z): Pt => [at(z), Math.min(head, under(z))]);
    herringbone(sink, gable, [[at(south), foot], [at(north), foot], ...tops], 0.008);
  };
  panel(319.36, 318.76, 22.59);
  panel(318.56, 317.9, 22.59);
  panel(319.36, 318.76, 19.72, 20.71);
  panel(318.56, 317.9, 19.72, 20.71);
  panel(316.84, 316.17, 19.72);
  panel(320.92, 320.4, 19.72);
}

/** The door's arch: a ring of bricks on end, and a second ring that stands out over it as a hood. */
function hood(sink: Sink) {
  const half = door.width / 2, rise = door.rise, r = (half * half + rise * rise) / (2 * rise), centre = floor + door.height - r;
  const f = gable.shift(0, centre);
  for (const [inner, outer, spread, out, n] of [[r, r + 0.14, 1.02, 0.03, 19], [r + 0.14, r + 0.24, 1.12, 0.1, 23]]) {
    const most = Math.asin(half / r) * spread;
    const p = (i: number, k: number, w: number) => { const a = -most + (2 * most * i) / n; return f.at(Math.sin(a) * k, Math.cos(a) * k, w); };
    tint(sink, [0.38, 0.31, 0.24]);
    for (let i = 0; i < n; i++) {
      sink.face(tinted, [p(i, inner, out - 0.008), p(i + 1, inner, out - 0.008), p(i + 1, outer, out - 0.008), p(i, outer, out - 0.008)], f.out);
      sink.face(tinted, [p(i, outer, 0), p(i, outer, out), p(i + 1, outer, out), p(i + 1, outer, 0)], [0, 1, 0]);
      sink.face(tinted, [p(i, inner, 0), p(i, inner, out), p(i + 1, inner, out), p(i + 1, inner, 0)], [0, -1, 0]);
    }
    for (let i = 0; i < n; i++) {
      brickTone(sink, i * 7 + n);
      sink.face(tinted, [p(i + 0.07, inner, out), p(i + 0.93, inner, out), p(i + 0.93, outer - 0.004, out), p(i + 0.07, outer - 0.004, out)], f.out);
    }
    for (const [i, side] of [[0, -1], [n, 1]]) {
      brickTone(sink, i + 3);
      sink.face(tinted, [p(i, inner, 0), p(i, inner, out), p(i, outer, out), p(i, outer, 0)], [f.right[0] * side, -0.4, f.right[2] * side]);
    }
  }
  sink.tone = [1, 1, 1];
}

/** Iron lantern on a bracket, with a curled arm and a small cup on each side. */
function lantern(sink: Sink) {
  const f = gable.shift(at(318.64), 0, 0.02), y = 17.18;
  const [x, , z] = f.at(0, 0, 0.2);
  strip(sink, "black", f, [0, y - 0.36], [0, y + 0.66], 0.05, 0.03);
  strip(sink, "black", f.turned(90).shift(-0.1, 0, -0.02), [-0.1, y - 0.3], [0.1, y - 0.02], 0.035, 0.04);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + 0.5;
    block(sink, "black", facing(x + Math.cos(a) * 0.135, 0, z + Math.sin(a) * 0.135, 90), [-0.011, 0.011], [y, y + 0.36], [-0.011, 0.011], { back: true });
  }
  tint(sink, [0.5, 0.33, 0.14]);
  turnedShaft(sink, tinted, [x, y, z], [[0, 0.075], [0.36, 0.125]], 6);
  sink.tone = [1, 1, 1];
  turnedShaft(sink, "black", [x, y, z], [[-0.09, 0.012], [-0.05, 0.03], [0, 0.1]], 6);
  turnedShaft(sink, "black", [x, y, z], [[0.36, 0.17], [0.4, 0.17], [0.52, 0.05], [0.56, 0.03], [0.6, 0.045], [0.68, 0.006]], 6);
  for (const s of [-1, 1]) {
    const arm: Pt[] = [[0, 0.32], [0.16, 0.4], [0.3, 0.36], [0.38, 0.24], [0.36, 0.14]];
    for (let i = 1; i < arm.length; i++) strip(sink, "black", f, [arm[i - 1][0] * s, y + arm[i - 1][1]], [arm[i][0] * s, y + arm[i][1]], 0.026, 0.14, 0.115);
    const [cx, , cz] = f.at(0.36 * s, 0, 0.13);
    turnedShaft(sink, "black", [cx, y, cz], [[-0.01, 0.02], [0.05, 0.06], [0.14, 0.065]], 8, true);
  }
}

/** The black serif letters between the first-floor windows. */
function chapter(sink: Sink) {
  const out = 0.035, high = 0.44;
  const line = (f: Frame, u: number, v: number, x: number, y: number, wide: number) => strip(sink, "black", f, [u, v], [x, y], wide, out);
  const a = gable.shift(at(318.92), 18.58);
  line(a, -0.155, 0.01, 0.012, high, 0.036);
  line(a, 0.155, 0.01, -0.012, high, 0.074);
  line(a, -0.095, 0.15, 0.1, 0.15, 0.03);
  for (const u of [-0.155, 0.155]) line(a, u - 0.066, 0.012, u + 0.066, 0.012, 0.024);
  const p = gable.shift(at(318.435), 18.58);
  line(p, 0, 0, 0, high, 0.07);
  for (const v of [0.012, high - 0.012]) line(p, -0.08, v, 0.08, v, 0.024);
  const n = 22, ring = (i: number, k: number) => {
    // The bowl is heavy at its sides and thin where it meets the stem.
    const t = (i / n) * 2 * Math.PI;
    return p.at(Math.cos(t) * (k ? 0.215 : 0.15), 0.22 + Math.sin(t) * (k ? 0.135 : 0.112), out);
  };
  for (let i = 0; i < n; i++) sink.face("black", [ring(i, 0), ring(i, 1), ring(i + 1, 1), ring(i + 1, 0)], p.out);
}

/** House number on an arched black plate beside the door. */
function plate(sink: Sink) {
  const f = gable.shift(at(317.63), 15.72), arch: Pt[] = [[-0.25, 0], [0.25, 0], [0.25, 0.2], [0.13, 0.27], [0, 0.295], [-0.13, 0.27], [-0.25, 0.2]];
  sink.face("black", arch.map(([u, v]) => f.at(u, v, 0.02)), f.out);
  tint(sink, [0.6, 0.47, 0.24]);
  const digits: Record<string, readonly Pt[]> = {
    1: [[0.02, 0.1], [0.045, 0.13], [0.045, 0]], 0: [[0, 0], [0.07, 0], [0.07, 0.13], [0, 0.13], [0, 0]],
    5: [[0.07, 0.13], [0, 0.13], [0, 0.075], [0.07, 0.075], [0.07, 0], [0, 0]],
  };
  [..."1015"].forEach((c, i) => digits[c].forEach((p, k, list) => k && strip(sink, tinted, f.shift(-0.185 + i * 0.1, 0.06), list[k - 1], p, 0.016, 0.024, 0.02)));
  sink.tone = [1, 1, 1];
}

/** Boards of the front door, its strap hinges and handle. */
function planks(sink: Sink) {
  const f = gable.shift(0, floor, -0.33);
  sink.quiet = true;
  sink.tone = [0.45, 0.45, 0.45];
  for (let i = -3; i <= 3; i++) block(sink, timber, f, [i * 0.145 - 0.004, i * 0.145 + 0.004], [0.03, 1.94], [0, 0.004], { left: false, right: false, top: false, bottom: false });
  sink.tone = [1, 1, 1];
  for (const v of [0.35, 1.62]) strip(sink, "black", f, [-0.49, v], [-0.08, v], 0.045, 0.014);
  sink.quiet = false;
}

/** Stone balcony with an iron rail, and the plastered wall behind it. */
function balcony(sink: Sink, rail: (path: [number, number, number][]) => void) {
  const f = facing(-284.25, 0, 313.62, 90), v = 17.2;
  const w = (z: number) => 313.62 - z;
  for (const [z0, z1, y0, y1] of [[315.25, 315.0, v, 19.75], [313.88, 313.26, v, 19.75], [312.28, 312.05, v, 19.75], [315.0, 313.88, 19.32, 19.75], [313.26, 312.28, 19.27, 19.75], [313.26, 312.28, v, 17.98]])
    block(sink, cream, f, [w(z0), w(z1)], [y0, y1], [0, 0.012], { top: false });
  // Behind the slats of the balcony door.
  if (!sink.far) block(sink, "dark", f, [w(315.05), w(313.82)], [v, 19.4], [-0.2, -0.17], { left: false, right: false, top: false, bottom: false });
  sink.tone = [0.72, 0.66, 0.6];
  block(sink, "concrete", f, [-1.6, 1.58], [v - 0.16, v], [0, 1.5]);
  for (const u of [-1.2, 0, 1.2])
    for (const [y0, y1, out] of [[v - 0.28, v - 0.16, 1.2], [v - 0.4, v - 0.28, 0.85], [v - 0.52, v - 0.4, 0.45]] as const) block(sink, "concrete", f, [u - 0.11, u + 0.11], [y0, y1], [0, out]);
  sink.tone = [1, 1, 1];
  if (sink.far) return;
  rail([f.at(-1.54, v, 0.02), f.at(-1.54, v, 1.42), f.at(1.52, v, 1.42), f.at(1.52, v, 0.02)].map((p) => [...p]));
}

/** Clay pots of petunias on short stands, one each side of the door. */
function pots(sink: Sink, y: number, stops: (x: number, z: number) => void) {
  for (const z of [319.86, 317.36]) {
    const x = door.x + 0.5;
    stops(x, z);
    if (sink.far) continue;
    tint(sink, [0.3, 0.15, 0.1]);
    turnedShaft(sink, tinted, [x, y, z], [[0, 0.2], [0.06, 0.2], [0.1, 0.11], [0.24, 0.1], [0.3, 0.17], [0.46, 0.29], [0.6, 0.31], [0.63, 0.34], [0.68, 0.34], [0.68, 0.28]], 14);
    sink.quiet = true;
    for (let i = 0; i < 230; i++) {
      // A mound of leaves, with the flowers on its outside.
      const a = chance(i + z) * 2 * Math.PI, up = chance(i * 3 + z), r = 0.44 * Math.sqrt(1 - up * up * 0.9), flower = i % 3 === 0;
      const f = facing(x + Math.cos(a) * r, y + 0.62 + up * 0.36, z + Math.sin(a) * r, 90 + (a * 180) / Math.PI).turned((chance(i * 7) - 0.5) * 70);
      const s = flower ? 0.032 : 0.05 + chance(i) * 0.03, w = flower ? 0.03 : 0;
      tint(sink, flower ? [0.66, 0.24, 0.42] : [0.07, 0.14, 0.04], 0.6 + chance(i * 11) * 0.55);
      sink.face(tinted, [f.at(-s, -s * 0.6, w), f.at(0, -s, w + 0.01), f.at(s, -s * 0.4, w), f.at(s * 0.6, s, w - 0.03), f.at(-s * 0.6, s, w - 0.03)], [f.nx, 0.5, f.nz]);
    }
    sink.quiet = false;
    sink.tone = [1, 1, 1];
  }
}

export const front: Part = (site) => {
  const { sink, low } = site;
  halfTimber(sink);
  balcony(sink, (path) => railing({ path, high: 0.92, gap: 0.13, finish: "black", stops: false })(site));
  pots(sink, 14.2, (x, z) => low([[x - 0.3, z - 0.3], [x + 0.3, z - 0.3], [x + 0.3, z + 0.3], [x - 0.3, z + 0.3]]));
  // Dark downpipes at the corner of the gable and of the wing.
  for (const [f, u] of [[facing(-283.13, 0, 315.25, 90), -0.12], [facing(-276.11, 0, 320.92, 0), 0.22]] as const) {
    block(sink, timber, f, [u - 0.045, u + 0.045], [14.1, 19.75], [0.02, 0.11], { top: false, bottom: false });
    if (!sink.far) for (const v of [14.6, 16.4, 18.2]) block(sink, timber, f, [u - 0.065, u + 0.065], [v, v + 0.05], [0, 0.12]);
  }
  chapter(sink);
  if (sink.far) return;
  hood(sink);
  lantern(sink);
  plate(sink);
  planks(sink);
  // The door below the balcony has a solid lower panel and three bands of glass.
  const side = facing(-284.25, 14.23, 312.78, 90);
  for (const [bottom, top] of [[0.14, 0.69], [1.07, 1.13], [1.49, 1.55]])
    block(sink, timber, side, [-0.41, 0.41], [bottom, top], [-0.11, -0.07], { back: false });
  // Diamond panes in the top lights of the bay's tall windows.
  const bay = facing(-275.05, 0, 324.27, 90);
  for (let i = 0; i < 3; i++) {
    const u = -0.62 + i * 0.62;
    for (const s of [-1, 1]) for (const k of [-1, 0, 1]) {
      const run = cutLine([u + k * 0.19 - s * 0.24, 16.57], [u + k * 0.19 + s * 0.24, 17.05], u - 0.27, u + 0.27);
      if (run) strip(sink, lead, bay, run[0], run[1], 0.014, -0.072, -0.08);
    }
  }
  // Ivy as in the summer pictures. It climbs the chimney and its shoulder in strands with the brick showing between them.
  const stack = facing(-283.4, 0, 310.95, 90), shoulder = facing(-283.4, 0, 308.6, 90), n = facing(-277.2, 0, 320.92, 0);
  const strand = (u: number, v: number) => Math.abs(Math.sin(u * 3.6 + 0.9 * Math.sin(v * 1.3))) < 0.42 - 0.05 * (v - 14.2);
  ivy(sink, stack, [-1.08, 1.1], [14.2, 20.6], 0.85, 11, strand);
  ivy(sink, shoulder, [-1.2, 1.3], [14.1, 18.8], 0.75, 501, (u, v) => strand(u + 0.4, v) && v < 18.3 - (u + 1.2) * 1.4 && !(Math.abs(u + 0.22) < 0.5 && v > 14.7 && v < 16.5));
  ivy(sink, facing(-275.58, 0, 322.775, 31.5), [-0.58, 0.6], [14, 21], 0.55, 1301, (u, v) => Math.abs(u) > 0.36 + 0.1 * Math.sin(v * 3) || v > 19.9 || (v > 17.2 && v < 18.2));
  ivy(sink, n, [-1.05, -0.35], [14, 19.6], 0.5, 2203, (u, v) => u < -0.6 + 0.25 * Math.sin(v * 2.3));
  ivy(sink, facing(-276.11, 0, 321.7, 90), [-0.72, 0.72], [14, 20.8], 0.4, 3301, (u, v) => u < 0.1 + 0.3 * Math.sin(v * 1.9));
};

/** A line cut to an upright strip, or nothing. */
function cutLine([u0, v0]: Pt, [u1, v1]: Pt, left: number, right: number): [Pt, Pt] | null {
  const t = (u: number) => (u - u0) / (u1 - u0);
  const a = Math.max(0, Math.min(t(left), t(right))), b = Math.min(1, Math.max(t(left), t(right)));
  return a < b ? [[u0 + (u1 - u0) * a, v0 + (v1 - v0) * a], [u0 + (u1 - u0) * b, v0 + (v1 - v0) * b]] : null;
}
