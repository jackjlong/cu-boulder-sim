import { box, block, lamp, type Finish, type Frame, type Part, type Sink, type Vec } from "../../kit/index.ts";
import { columnMiddle, columnOffsets, DEEP, HALF, SHAFT } from "./alphaChiOmegaPortico.ts";

// What hangs on the brick front of Alpha Chi Omega, and its porch floor. The 2019 photographs give the shutters, brick
// lintels and buff keystone. The entry sits in deep shade in the only view of it, so its door leaves are estimated.

const white: Finish = "paintedWood";

/** A louvred shutter in a flat frame. The frame stands in the middle of its foot. */
export function shutter(sink: Sink, f: Frame, wide: number, high: number, paint: Finish) {
  const h = wide / 2, t = 0.055;
  if (sink.far) return sink.face(paint, [f.at(-h, 0, 0.03), f.at(h, 0, 0.03), f.at(h, high, 0.03), f.at(-h, high, 0.03)]);
  sink.quiet = true;
  for (const [a, b] of [[-h, t - h], [h - t, h]] as const) block(sink, paint, f, [a, b], [0, high], [0, 0.045]);
  for (const [a, b] of [[0, 0.075], [high / 2 - 0.03, high / 2 + 0.03], [high - t, high]] as const) block(sink, paint, f, [t - h, h - t], [a, b], [0, 0.045], { left: false, right: false });
  sink.tone = [0.35, 0.35, 0.35];
  sink.face(paint, [f.at(t - h, 0, 0.008), f.at(h - t, 0, 0.008), f.at(h - t, high, 0.008), f.at(t - h, high, 0.008)]);
  sink.tone = [0.8, 0.8, 0.8];
  const n = Math.round((high - 0.2) / 0.042);
  for (let i = 0; i < n; i++) {
    const v = 0.08 + ((high - 0.14) * i) / n;
    sink.face(paint, [f.at(t - h, v, 0.036), f.at(h - t, v, 0.036), f.at(h - t, v + 0.036, 0.012), f.at(t - h, v + 0.036, 0.012)]);
  }
  sink.tone = [1, 1, 1];
  sink.quiet = false;
}

/** Bricks on end over an opening, on a bed of mortar. `skip` leaves room for a keystone. */
export function soldiers(sink: Sink, f: Frame, half: number, { brick, mortar }: { brick: Finish; mortar: Finish }, skip = 0) {
  if (sink.far) return;
  sink.quiet = true;
  sink.face(mortar, [f.at(-half, 0, 0.004), f.at(half, 0, 0.004), f.at(half, 0.21, 0.004), f.at(-half, 0.21, 0.004)]);
  const n = Math.round((half * 2) / 0.068), pitch = (half * 2) / n;
  for (let i = 0; i < n; i++) {
    const u = -half + pitch * (i + 0.5);
    if (Math.abs(u) < skip) continue;
    const k = 0.72 + 0.6 * (Math.abs(Math.sin(i * 127.1 + half * 311 + f.origin[2] * 7.3) * 43758.5) % 1);
    sink.tone = [k, k * 0.97, k * 0.95];
    sink.face(brick, [f.at(u - pitch / 2 + 0.005, 0.006, 0.008), f.at(u + pitch / 2 - 0.005, 0.006, 0.008), f.at(u + pitch / 2 - 0.005, 0.203, 0.008), f.at(u - pitch / 2 + 0.005, 0.203, 0.008)]);
  }
  sink.tone = [1, 1, 1];
  sink.quiet = false;
}

/** Small louvred vent with a pale lip, as under the upper windows. */
export function wallVent(sink: Sink, f: Frame) {
  if (sink.far) return;
  sink.quiet = true;
  block(sink, "steel", f, [-0.17, 0.17], [0.13, 0.15], [0, 0.035]);
  block(sink, "metal", f, [-0.15, 0.15], [0, 0.13], [0, 0.012]);
  for (const v of [0.025, 0.06, 0.095]) block(sink, "steel", f, [-0.14, 0.14], [v, v + 0.012], [0.012, 0.022], { left: false, right: false });
  sink.quiet = false;
}

export const ENTRY = { wide: 3.66, high: 1.98 };
/** Glazed doors between two wide side lights, in dark metal, at the back of the reveal. */
export function entry(sink: Sink, f: Frame) {
  const half = ENTRY.wide / 2, back = -0.2, high = ENTRY.high;
  // White board over the doors, up to the balcony.
  block(sink, white, f, [-1.92, 1.92], [high, 2.62], [0, 0.05]);
  sink.tone = [0.6, 0.6, 0.6];
  sink.face("glass", [f.at(-half, 0, back), f.at(half, 0, back), f.at(half, high, back), f.at(-half, high, back)], f.out);
  sink.tone = [1, 1, 1];
  if (sink.far) return;
  const bar = (u: number, wide: number, v0 = 0, v1 = high, w = 0.06) => block(sink, "metal", f, [u - wide / 2, u + wide / 2], [v0, v1], [back, back + w], { top: false, bottom: false });
  const rail = (u0: number, u1: number, v0: number, v1: number, w = 0.05) => block(sink, "metal", f, [u0, u1], [v0, v1], [back, back + w], { left: false, right: false });
  for (const u of [-half + 0.04, half - 0.04, -1, 1]) bar(u, 0.08);
  rail(-half, half, high - 0.08, high, 0.06);
  for (const s of [-1, 1]) {
    rail(Math.min(s, s * half), Math.max(s, s * half), 0, 0.12);
    // Two leaves with a stile all round and a long pull.
    for (const u of [s * 0.05, s * 0.91]) bar(u, 0.09, 0, high - 0.08, 0.045);
    rail(Math.min(0, s * 0.96), Math.max(0, s * 0.96), 0, 0.22, 0.045);
    rail(Math.min(0, s * 0.96), Math.max(0, s * 0.96), high - 0.18, high - 0.08, 0.045);
    block(sink, "steel", f, [s * 0.13 - 0.012, s * 0.13 + 0.012], [0.85, 1.2], [back + 0.08, back + 0.1], { back: true });
    for (const v of [0.87, 1.17]) block(sink, "steel", f, [s * 0.13 - 0.01, s * 0.13 + 0.01], [v, v + 0.02], [back + 0.045, back + 0.08]);
  }
  block(sink, "concrete", f, [-half, half], [-0.05, 0.015], [back, 0.02]);
}

/** Black carriage lamps on the middle columns. */
function lantern(sink: Sink, f: Frame) {
  sink.quiet = true;
  block(sink, "black", f, [-0.05, 0.05], [0.08, 0.36], [0, 0.02]);
  block(sink, "black", f, [-0.015, 0.015], [0.3, 0.33], [0, 0.14]);
  const ring = (half: number, v: number): Vec[] => [[-half, 0.15 - half], [half, 0.15 - half], [half, 0.15 + half], [-half, 0.15 + half]].map(([u, w]) => f.at(u, v, w));
  const skin = (finish: Finish, a: Vec[], b: Vec[]) => a.forEach((p, i) => {
    const j = (i + 1) % 4, mid = f.at(0, 0, 0.15), face: Vec = [(p[0] + a[j][0]) / 2 - mid[0], 0.01, (p[2] + a[j][2]) / 2 - mid[2]];
    sink.face(finish, [p, a[j], b[j], b[i]], face);
  });
  sink.tone = [1.25, 1.2, 1.05];
  skin("limestone", ring(0.055, 0.02), ring(0.085, 0.25));
  sink.tone = [1, 1, 1];
  skin("black", ring(0.075, -0.01), ring(0.06, 0.03));
  skin("black", ring(0.11, 0.25), ring(0.025, 0.36));
  sink.face("black", ring(0.11, 0.25), [0, -1, 0]);
  sink.face("black", ring(0.075, -0.01), [0, -1, 0]);
  for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const a = f.at(s * 0.055, 0.02, 0.15 + t * 0.055), b = f.at(s * 0.085, 0.25, 0.15 + t * 0.085), k = 0.009;
    for (const d of [f.right, f.out]) for (const sign of [-1, 1]) sink.face("black", [a, b].flatMap((p, i) => { const q = [-k, k].map((x): Vec => [p[0] + (d === f.right ? f.out : f.right)[0] * x + d[0] * k * sign, p[1], p[2] + (d === f.right ? f.out : f.right)[2] * x + d[2] * k * sign]); return i ? q.reverse() : q; }), [d[0] * sign, 0, d[2] * sign]);
  }
  sink.quiet = false;
}

const LANDING = 1.95, TREAD = 0.32, HALF_STAIR = 2.05;
/** How far the lowest step stands from the brick. */
const stairFoot = LANDING + TREAD * 2;

/** Porch slab on a brick base, with three risers between the hedges. */
export const porch = (f: Frame, brick: Finish): Part => (site) => {
  const { sink, ground, step, wall, low } = site, [x, floor, z] = f.origin;
  const wide = HALF + 0.12;
  const plan = (u0: number, u1: number, w0: number, w1: number) => box(x - w1, x - w0, z + u0, z + u1);
  block(sink, brick, f, [-wide + 0.03, wide - 0.03], [-1.1, -0.1], [0, LANDING - 0.03], { bottom: false, top: false });
  block(sink, "concrete", f, [-wide, wide], [-0.1, 0], [0, LANDING], { bottom: true });
  step(plan(-wide, wide, -0.3, LANDING), () => floor);
  const foot = ground(x - stairFoot - 0.1, z), rise = Math.max(0.05, (floor - foot) / 3);
  for (let i = 1; i < 3; i++) {
    const w = LANDING + TREAD * i;
    block(sink, "concrete", f, [-HALF_STAIR, HALF_STAIR], [-1.1, -rise * i], [w - TREAD, w], { bottom: false });
  }
  // The walking slope runs on over the first tread's length of path, so the last riser is no jump.
  step(plan(-HALF_STAIR, HALF_STAIR, LANDING, stairFoot + TREAD), (px) => Math.max(foot, floor - (rise * (x - px - LANDING)) / TREAD),
    (px) => floor - rise * Math.min(3, Math.floor((x - px - LANDING) / TREAD) + 1));
  for (const u of columnOffsets) wall(plan(u - SHAFT - 0.05, u + SHAFT + 0.05, columnMiddle - SHAFT - 0.05, columnMiddle + SHAFT + 0.05));
  for (const u of [columnOffsets[0], columnOffsets[3]]) wall(plan(u - SHAFT, u + SHAFT, 0, SHAFT));
  // The slab ends in a drop beside the steps, behind the hedges.
  for (const s of [-1, 1]) {
    low(plan(Math.min(s * HALF_STAIR, s * wide), Math.max(s * HALF_STAIR, s * wide), LANDING - 0.06, LANDING));
    low(plan(s * wide - 0.03, s * wide + 0.03, 0, LANDING));
  }
  if (sink.far) return;
  for (const u of [columnOffsets[1], columnOffsets[2]]) {
    const g = f.shift(u, 1.38, DEEP);
    lantern(sink, g);
    const [lx, , lz] = g.origin;
    // The kit's own wall lamp is hidden inside the column. It carries the light at night.
    lamp({ at: [lx + 0.25, lz], faces: "w", y: floor + 1.45, style: "wall" })(site);
  }
};
