import { block, blocks, facing, paintedRail, paintedWood, stucco, type Finish, type Frame, type Pt, type Sink, type Vec } from "../../kit/index.ts";

// Finishes, windows and stone of 1005 Broadway. The 2020 scan gives the walls, and two front photographs flattened onto
// them the openings, good to about 5 to 10 cm. Depths off the wall are estimates.

/** The house stands turned. `u` runs along the front toward the northwest, from its middle, and `w` out toward Broadway. */
export const plan = facing(-176.53, 0, 287.69, 36.5);
export const spot = (u: number, w: number): Pt => { const [x, , z] = plan.at(u, 0, w); return [x, z]; };
const turned = (u: number, w: number, by: number) => { const [x, z] = spot(u, w); return facing(x, 0, z, 36.5 + by); };
/** The outer walls in plan. */
export const walls = { front: -0.15, rear: -10.55, northwest: 10.45, southeast: -10.25 };
/** Each wall as a frame at scene height 0. Along the ends `u` counts w, and at the rear it counts u, both mirrored where it reads so. */
export const front = turned(0, walls.front, 0), rear = turned(0, walls.rear, 180), northwest = turned(walls.northwest, 0, -90), southeast = turned(walls.southeast, 0, 90);

// Tan against the white window paint beside it, in the 2014 and 2019 photographs.
const tan = [{ color: [0.481, 0.395, 0.28], share: 6 }, { color: [0.53, 0.44, 0.319], share: 4 }, { color: [0.442, 0.355, 0.247], share: 3 }, { color: [0.481, 0.37, 0.247], share: 1 }] as const;
const mortar = [0.25, 0.22, 0.175] as const;
// Every other course has a half brick between the long ones, which are 22.5 cm with their joint. The kit lays one length, so it gets the mean.
export const brick = blocks({ high: 0.077, long: 0.2, gap: 0.015, rough: 0.05, vary: 0.07, joint: mortar, mix: tan });
/** The same bricks on end, for sills. */
export const onEnd = blocks({ high: 40, long: 0.077, gap: 0.011, rough: 0.05, vary: 0.09, joint: mortar, mix: [{ color: [0.3, 0.24, 0.165], share: 2 }, { color: [0.36, 0.285, 0.19], share: 1 }] });
const header = stucco(tan[0].color, { coarse: 0.3 });
const joints = stucco(mortar, { coarse: 0.3 });
export const stone = stucco([0.5, 0.425, 0.335], { coarse: 0.3 });
/** The mouldings under the parapet have blackened. */
export const oldStone = stucco([0.225, 0.205, 0.175], { coarse: 0.6, worn: 2 });
const carved = stucco([0.36, 0.32, 0.26], { coarse: 0.6, worn: 2 });
export const white = paintedWood([0.72, 0.71, 0.68]);
export const iron = paintedRail([0.026, 0.028, 0.031]);
export const red = paintedWood([0.16, 0.016, 0.022]);

/** Four bars around a rectangle, `side`, `head` and `foot` wide inward. */
export function ring(sink: Sink, finish: Finish, f: Frame, [u0, u1]: Pt, [v0, v1]: Pt, [side, head, foot]: readonly [number, number, number], w: Pt) {
  block(sink, finish, f, [u0, u0 + side], [v0, v1], w, { left: false, top: false, bottom: false });
  block(sink, finish, f, [u1 - side, u1], [v0, v1], w, { right: false, top: false, bottom: false });
  block(sink, finish, f, [u0 + side, u1 - side], [v1 - head, v1], w, { left: false, right: false, top: false });
  if (foot) block(sink, finish, f, [u0 + side, u1 - side], [v0, v0 + foot], w, { left: false, right: false, bottom: false });
}

/** The window a pane belongs to. `kind` says what hangs in it: 0 to 2 nothing, 3 to 5 a blind ever lower, 6 and 7 curtains. */
type Within = { u: Pt; v: Pt; kind: number };
/** Glass that knows its place in the window, as the kit's own sashes do, so that the room and curtains behind it fit. */
function glazed(sink: Sink, f: Frame, rim: readonly Pt[], w: number, { u: [u0, u1], v: [v0, v1], kind }: Within) {
  const start = sink.color.length, place = (at: number, from: number, to: number) => Math.round(Math.min(1, Math.max(0, (at - from) / (to - from))) * 200);
  sink.face("glassHome", rim.map(([u, v]) => f.at(u, v, w)), f.out);
  if (sink.color.length - start === rim.length * 4) rim.forEach(([u, v], i) => sink.color.list.set([192 + kind * 2 + (kind % 3 ? 1 : 0), place(u, u0, u1), place(v, v0, v1)], start + i * 4));
}

/** One leaf with panes. `w` is the plane of its glass. */
export function leaf(sink: Sink, f: Frame, [u0, u1]: Pt, [v0, v1]: Pt, [across, up]: Pt, w: number, within: Within, frame = 0.05, finish = white) {
  glazed(sink, f, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], w, within);
  ring(sink, finish, f, [u0, u1], [v0, v1], [frame, frame, frame], [w, w + 0.032]);
  const a = u0 + frame, b = u1 - frame, c = v0 + frame, d = v1 - frame, t = 0.0085;
  for (let i = 1; i < up; i++) { const v = c + ((d - c) * i) / up; block(sink, finish, f, [a, b], [v - t, v + t], [w, w + 0.018], { left: false, right: false }); }
  for (let i = 1; i < across; i++) { const u = a + ((b - a) * i) / across; block(sink, finish, f, [u - t, u + t], [c, d], [w, w + 0.018], { top: false, bottom: false }); }
}

/** A white casement window in its wooden casing. The origin of `f` is the middle of its foot on the wall. */
export function casement(sink: Sink, f: Frame, wide: number, high: number, { leaves = 2, rows = 3, back = -0.1, kind = 0 } = {}) {
  sink.quiet = true;
  const half = wide / 2, side = 0.07, head = 0.1, foot = 0.085;
  ring(sink, white, f, [-half, half], [0, high], [side, head, foot], [back - 0.01, back + 0.062]);
  const a = -half + side, each = (wide - 2 * side) / leaves, v: Pt = [foot, high - head];
  sink.face("dark", [f.at(a, v[0], back - 0.005), f.at(-a, v[0], back - 0.005), f.at(-a, v[1], back - 0.005), f.at(a, v[1], back - 0.005)], f.out);
  for (let i = 0; i < leaves; i++) leaf(sink, f, [a + each * i + 0.004, a + each * (i + 1) - 0.004], [v[0] + 0.004, v[1] - 0.004], [1, rows], back, { u: [a, -a], v, kind });
  sink.quiet = false;
}

// The pointed stone arches around round-headed openings. Heights are scene heights.
export const arch = { half: 0.935, spring: 11.56, crown: 12.495 };
const outer = { half: 1.37, spring: 11.5, apex: 13.25 };
const rise = outer.apex - outer.spring, bend = (rise ** 2 + outer.half ** 2) / (2 * outer.half), aside = bend - outer.half;
/** Where a ray from the middle of the round arch meets the pointed line, moved out by `more`. */
function pointed(angle: number, more = 0): Pt {
  const c = Math.cos(angle), s = Math.sin(angle), r = bend + more;
  // The centre of each half lies on the spring line, across the middle.
  const x = c < 0 ? aside : -aside, y = outer.spring - arch.spring, dot = c * x + s * y;
  const t = dot + Math.sqrt(dot * dot - x * x - y * y + r * r);
  return [c * t, arch.spring + s * t];
}

export function stoneArch(sink: Sink, f: Frame, foot: number) {
  const inner = (a: number): Pt => [Math.cos(a) * arch.half, arch.spring + Math.sin(a) * arch.half];
  const p = ([u, v]: Pt, w: number): Vec => f.at(u, v, w);
  const quad = (finish: Finish, a: Pt, b: Pt, c: Pt, d: Pt, w: number) => sink.face(finish, [p(a, w), p(b, w), p(c, w), p(d, w)], f.out);
  if (sink.far) {
    for (const s of [-1, 1]) quad(stone, [s * arch.half, foot], [s * outer.half, foot], [s * outer.half, arch.spring], [s * arch.half, arch.spring], 0.02);
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 8, b = ((i + 1) * Math.PI) / 8; quad(stone, inner(a), pointed(a), pointed(b), inner(b), 0.02); }
    return;
  }
  const field = 0.022, gap = 0.0035;
  let n = 0;
  // A moulding runs along the outer edge, up one side and down the other.
  const edge = (a: Pt, b: Pt, c: Pt, d: Pt) => {
    const mix = (s: Pt, t: Pt, k: number): Pt => [s[0] + (t[0] - s[0]) * k, s[1] + (t[1] - s[1]) * k];
    const steps = [[0, 0], [0, 0.045], [0.11, 0.05], [0.15, 0.03], [0.2, field]] as const;
    for (let i = 1; i < steps.length; i++) {
      const [k0, w0] = steps[i - 1], [k1, w1] = steps[i];
      sink.face(stone, [p(mix(a, c, k0), w0), p(mix(b, d, k0), w0), p(mix(b, d, k1), w1), p(mix(a, c, k1), w1)], i === 1 ? [p(a, 0)[0] - p(c, 0)[0], a[1] - c[1] + 0.001, p(a, 0)[2] - p(c, 0)[2]] : f.out);
    }
  };
  const tone = () => { const k = 1 + 0.07 * Math.sin(++n * 7.3); sink.tone = [k, k, k * (1 - 0.02 * Math.sin(n * 3.1))]; };
  for (const s of [-1, 1]) {
    const count = Math.round((arch.spring - foot) / 0.52), high = (arch.spring - foot) / count;
    for (let i = 0; i < count; i++) {
      const v0 = foot + i * high + (i ? gap : 0), v1 = foot + (i + 1) * high - gap, k = arch.half + (outer.half - arch.half) * 0.8;
      tone();
      quad(stone, [s * arch.half, v0], [s * k, v0], [s * k, v1], [s * arch.half, v1], field);
      edge([s * outer.half, v0], [s * outer.half, v1], [s * arch.half, v0], [s * arch.half, v1]);
    }
    sink.tone = [0.55, 0.53, 0.5];
    quad(stone, [s * arch.half, foot], [s * (outer.half - 0.02), foot], [s * (outer.half - 0.02), arch.spring], [s * arch.half, arch.spring], 0.012);
  }
  // Eleven stones in the arch, the middle one a narrow key.
  const cuts = [0, 0.19, 0.38, 0.57, 0.76, 0.93].map((t) => (t * Math.PI) / 2), angles = [...cuts, ...cuts.map((a) => Math.PI - a).reverse()];
  for (let i = 1; i < angles.length; i++) {
    const a = angles[i - 1] + gap, b = angles[i] - gap, parts = i === 6 ? 2 : 3;
    tone();
    for (let k = 0; k < parts; k++) {
      const c = a + ((b - a) * k) / parts, d = a + ((b - a) * (k + 1)) / parts, [s, t, q, r] = [inner(c), inner(d), pointed(c), pointed(d)];
      const in80 = (x: Pt, y: Pt): Pt => [x[0] + (y[0] - x[0]) * 0.8, x[1] + (y[1] - x[1]) * 0.8];
      quad(stone, s, in80(s, q), in80(t, r), t, field);
      edge(q, r, s, t);
    }
    sink.tone = [0.55, 0.53, 0.5];
    quad(stone, inner(angles[i - 1]), pointed(angles[i - 1], -0.02), pointed(angles[i], -0.02), inner(angles[i]), 0.012);
  }
  sink.tone = [1, 1, 1];
  // A ring of bricks on end follows the point.
  const line = (more: number, k: number, side: number): Pt => {
    const most = Math.asin(rise / bend), a = most * k, r = bend + more;
    return [side * (Math.cos(a) * r - aside), outer.spring + Math.sin(a) * r];
  };
  const wide = 0.115, count = 30;
  sink.quiet = true;
  for (const s of [-1, 1]) for (let i = 0; i < count; i++) {
    const a = i / count, b = (i + 1) / count, e = 0.09 / count;
    quad(joints, line(0, a, s), line(wide + 0.008, a, s), line(wide + 0.008, b, s), line(0, b, s), 0.006);
    const k = 1 + 0.16 * Math.sin(i * 12.9 + s);
    sink.tone = [k, k, k];
    quad(header, line(0.008, a + e, s), line(wide, a + e, s), line(wide, b - e, s), line(0.008, b - e, s), 0.013);
    sink.tone = [1, 1, 1];
  }
  sink.quiet = false;
}

/** The half-round light over a window or door, with its spokes, in a moulded casing. */
export function fanlight(sink: Sink, f: Frame, back: number, within: Within) {
  const at = (r: number, a: number, w: number) => f.at(Math.cos(a) * r, arch.spring + Math.sin(a) * r, w), n = 20, h = arch.half;
  const band = (r0: number, w0: number, r1: number, w1: number) => {
    for (let i = 0; i < n; i++) { const a = (i * Math.PI) / n, b = ((i + 1) * Math.PI) / n; sink.face(white, [at(r0, a, w0), at(r1, a, w1), at(r1, b, w1), at(r0, b, w0)], r0 === r1 ? [-(at(1, (a + b) / 2, 0)[0] - at(0, 0, 0)[0]), -Math.sin((a + b) / 2), -(at(1, (a + b) / 2, 0)[2] - at(0, 0, 0)[2])] : f.out); }
  };
  glazed(sink, f, Array.from({ length: n + 1 }, (_, i): Pt => { const a = (i * Math.PI) / n; return [Math.cos(a) * (h - 0.09), arch.spring + Math.sin(a) * (h - 0.09)]; }), back, within);
  sink.quiet = true;
  for (const [r0, w0, r1, w1] of [[h, 0.09, h - 0.03, 0.09], [h - 0.03, 0.09, h - 0.04, 0.07], [h - 0.04, 0.07, h - 0.075, 0.065], [h - 0.075, 0.065, h - 0.075, 0.035], [h - 0.075, 0.035, h - 0.115, 0.035], [h - 0.115, 0.035, h - 0.115, 0], [0.47, 0.022, 0.445, 0.022]]) band(r0, back + w0, r1, back + w1);
  const spoke = (degrees: number, r0: number, r1: number) => {
    const a = (degrees * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), t = 0.011;
    sink.face(white, [[r0, -t], [r1, -t], [r1, t], [r0, t]].map(([r, d]) => f.at(c * r - s * d, arch.spring + s * r + c * d, back + 0.024)), f.out);
  };
  for (const a of [30, 61, 119, 150]) spoke(a, 0.46, h - 0.105);
  for (const a of [45, 135]) spoke(a, 0.05, 0.45);
  spoke(90, 0.02, h - 0.105);
  sink.face(white, Array.from({ length: 7 }, (_, i) => at(0.075, (i * Math.PI) / 6, back + 0.027)), f.out);
  sink.quiet = false;
  // The transom under it.
  block(sink, white, f, [-h, h], [11.47, arch.spring], [back, back + 0.075], { left: false, right: false });
  block(sink, white, f, [-h, h], [11.37, 11.47], [back, back + 0.095], { left: false, right: false });
  block(sink, white, f, [-h, h], [11.43, 11.45], [back + 0.095, back + 0.115], { left: false, right: false });
}

/** How deep doors and windows stand in the arches, from how far they slide sideways between the two photographs. */
export const inArch = -0.17;
/** A tall round-headed window in its stone arch, down to a white panel and a basement light. */
export function archWindow(sink: Sink, f: Frame, foot: number, kind = 0) {
  stoneArch(sink, f, foot - 0.15);
  const back = inArch, h = arch.half, side = h - 0.1;
  if (sink.far) {
    // White wood around two dark lights.
    for (const [u0, u1, v0, v1] of [[-h, h, foot, 9.65], [-h, h, 11.34, arch.spring], [-0.08, 0.08, 9.65, 11.34], [-h, 0.12 - h, 9.65, 11.34], [h - 0.12, h, 9.65, 11.34]]) sink.face(white, [f.at(u0, v0, 0.025), f.at(u1, v0, 0.025), f.at(u1, v1, 0.025), f.at(u0, v1, 0.025)], f.out);
    return;
  }
  const within: Within = { u: [-h, h], v: [9.62, arch.crown], kind };
  fanlight(sink, f, back, within);
  for (const s of [-1, 1]) block(sink, white, f, s < 0 ? [-h, -side] : [side, h], [foot, 11.38], [back, back + 0.09], { top: false, bottom: false });
  block(sink, white, f, [-0.045, 0.045], [9.63, 11.38], [back, back + 0.075], { top: false, bottom: false });
  for (const s of [-1, 1]) leaf(sink, f, s < 0 ? [-side, -0.045] : [0.045, side], [9.62, 11.37], [2, 4], back, within, 0.05);
  block(sink, white, f, [-h, h], [9.55, 9.63], [back, back + 0.12], { left: false, right: false });
  block(sink, white, f, [-side, side], [9.09, 9.55], [back, back + 0.045], { left: false, right: false, bottom: false });
  block(sink, white, f, [-side, side], [9.05, 9.11], [back, back + 0.07], { left: false, right: false });
  for (const s of [-1, 1]) sink.face("glass", [[s * 0.03, foot], [s * side, foot], [s * side, 9.05], [s * 0.03, 9.05]].map(([u, v]) => f.at(u, v, back)), f.out);
  block(sink, white, f, [-0.03, 0.03], [foot, 9.05], [back, back + 0.03], { top: false, bottom: false });
}

type Profile = readonly (readonly [out: number, y: number, finish?: Finish])[];
/** Runs a moulding along the line `ring` gives at each distance out. The profile goes from the top outward and down. */
export function sweep(sink: Sink, along: (out: number) => Pt[], profile: Profile) {
  const wide = along(1), core = along(0);
  for (let i = 1; i < wide.length; i++) {
    const [ax, az] = wide[i - 1], [bx, bz] = wide[i], long = Math.hypot(bx - ax, bz - az);
    let nx = (bz - az) / long, nz = -(bx - ax) / long;
    if (nx * (ax + bx - core[i - 1][0] - core[i][0]) + nz * (az + bz - core[i - 1][1] - core[i][1]) < 0) { nx = -nx; nz = -nz; }
    for (let k = 1; k < profile.length; k++) {
      const [d0, y0] = profile[k - 1], [d1, y1, finish = oldStone] = profile[k], p = along(d0), q = along(d1), at = ([x, z]: Pt, y: number): Vec => [x, y, z];
      sink.face(finish, [at(p[i - 1], y0), at(p[i], y0), at(q[i], y1), at(q[i - 1], y1)], [nx * (y0 - y1), d1 - d0, nz * (y0 - y1)]);
    }
  }
}

/** The moulded course under the parapet, with a band of carved leaves. It turns both rear corners. */
export function cornice(sink: Sink) {
  const { front: a, rear: b, northwest: c, southeast: d } = walls;
  const line = (o: number): Pt[] => [spot(c - 0.35, b - o), spot(c + o, b - o), spot(c + o, a + o), spot(d - o, a + o), spot(d - o, b - o), spot(d + 0.35, b - o)];
  if (sink.far) return sweep(sink, line, [[0, 18.8], [0.27, 18.72], [0.25, 18.56], [0.1, 18.55], [0.1, 18.35, carved], [0, 18.19]]);
  sweep(sink, line, [
    [0, 18.8], [0.28, 18.72], [0.28, 18.68], [0.25, 18.67], [0.235, 18.63], [0.2, 18.61], [0.2, 18.59], [0.13, 18.57], [0.095, 18.55],
    [0.095, 18.35, carved], [0.125, 18.345], [0.125, 18.32], [0.07, 18.29], [0.06, 18.24], [0.075, 18.235], [0.075, 18.21], [0, 18.18],
  ]);
  // Curled leaves, each pair leaning the other way.
  sink.quiet = true;
  const runs = [[northwest, -a, -b], [front, d, c], [southeast, b, a]] as const;
  for (const [f, from, to] of runs) {
    const n = Math.round((to - from) / 0.21), step = (to - from) / n;
    for (let i = 0; i < n; i++) {
      const u = from + step * (i + 0.5), s = i % 2 ? 1 : -1;
      for (const [x, y, wide, high] of [[-0.045, 18.405, 0.05, 0.05], [0.05, 18.49, 0.055, 0.045]]) {
        const mid = f.at(u + s * x, y, 0.135), rim = [[-wide, -high * 0.6], [wide * 0.5, -high], [wide, high * 0.6], [-wide * 0.5, high]].map(([p, q]) => f.at(u + s * (x + p), y + q, 0.096));
        for (let k = 0; k < 4; k++) sink.face(carved, [rim[k], rim[(k + 1) % 4], mid], f.out);
      }
    }
  }
  sink.quiet = false;
}
