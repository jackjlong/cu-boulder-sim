import { block, blocks, paintedWood, stucco as plaster, type Finish, type Frame, type Pt, type Sink, type Vec } from "../../kit/index.ts";

// Paint colours and wooden trim of the Alpha Sigma Phi house, 1019 14th Street. Sizes come from the straightened front
// photograph, flattened onto the wall with a camera fitted to the 2020 scan. Depths off the wall are estimates.

export const white = paintedWood([0.72, 0.71, 0.68]);
export const stucco = plaster([0.7, 0.68, 0.635]);
/** The blue-grey of the shutters and doorway, and the same paint on plaster and rock. */
export const slate = paintedWood([0.185, 0.198, 0.228]);
export const slateWall = plaster([0.22, 0.232, 0.255], { worn: 2 });
export const red = paintedWood([0.335, 0.084, 0.055]);
/** The dormers have faded. */
const fadedRed = paintedWood([0.36, 0.135, 0.108], { worn: 2 });
export const letterBlack = paintedWood([0.055, 0.05, 0.047]);
export const stepBrown = plaster([0.26, 0.19, 0.145], { coarse: 0.3, worn: 2 });
export const roofing = blocks({
  high: 0.14, long: 0.24, gap: 0.012, rough: 0, vary: 0.1, joint: [0.085, 0.083, 0.08],
  mix: [{ color: [0.215, 0.208, 0.2], share: 5 }, { color: [0.245, 0.237, 0.228], share: 3 }, { color: [0.18, 0.174, 0.168], share: 3 }],
});

export type Profile = readonly (readonly [out: number, y: number, finish?: Finish])[];
/** Runs a moulding along the lines `ring` gives at each distance out. The profile goes from the top outward and down. */
export function sweep(sink: Sink, ring: (out: number) => Pt[], profile: Profile) {
  const wide = ring(1), core = ring(0);
  for (let i = 1; i < wide.length; i++) {
    const [ax, az] = wide[i - 1], [bx, bz] = wide[i], long = Math.hypot(bx - ax, bz - az);
    let nx = (bz - az) / long, nz = -(bx - ax) / long;
    if (nx * (ax + bx - core[i - 1][0] - core[i][0]) + nz * (az + bz - core[i - 1][1] - core[i][1]) < 0) { nx = -nx; nz = -nz; }
    for (let k = 1; k < profile.length; k++) {
      const [d0, y0] = profile[k - 1], [d1, y1, finish = white] = profile[k];
      const p = ring(d0), q = ring(d1), at = ([x, z]: Pt, y: number): Vec => [x, y, z];
      sink.face(finish, [at(p[i - 1], y0), at(p[i], y0), at(q[i], y1), at(q[i - 1], y1)], [nx * (y0 - y1), d1 - d0, nz * (y0 - y1)]);
    }
  }
}

/** A flat convex plate standing `out` from the wall. */
export function plate(sink: Sink, finish: Finish, f: Frame, points: readonly Pt[], out: number, back = 0) {
  sink.face(finish, points.map(([u, v]) => f.at(u, v, out)), f.out);
  if (sink.far) return;
  const cu = points.reduce((a, [u]) => a + u, 0) / points.length, cv = points.reduce((a, [, v]) => a + v, 0) / points.length;
  points.forEach(([u, v], i) => {
    const [s, t] = points[(i + 1) % points.length];
    let a = t - v, b = u - s;
    if (a * ((u + s) / 2 - cu) + b * ((v + t) / 2 - cv) < 0) { a = -a; b = -b; }
    sink.face(finish, [f.at(u, v, back), f.at(s, t, back), f.at(s, t, out), f.at(u, v, out)], [f.right[0] * a, b, f.right[2] * a]);
  });
}

/** A pair of louvred shutters beside a window. `half` is the distance from its middle to their inner edges. */
export function shutters(sink: Sink, f: Frame, half: number, high: number, wide = 0.36) {
  for (const side of [-1, 1]) {
    const a = side < 0 ? -half - wide : half, b = a + wide;
    if (sink.far) { block(sink, slate, f, [a, b], [0, high], [0, 0.03], { top: false, bottom: false }); continue; }
    const rail = 0.045, mid = high * 0.47;
    block(sink, "dark", f, [a, b], [0, high], [0, 0.012]);
    for (const u of [a, b - rail]) block(sink, slate, f, [u, u + rail], [0, high], [0, 0.045]);
    const frames = [[0, 0.1], [mid - 0.035, mid + 0.035], [high - 0.07, high]] as const;
    for (const [v0, v1] of frames) block(sink, slate, f, [a + rail, b - rail], [v0, v1], [0, 0.043], { left: false, right: false });
    sink.quiet = true;
    for (const [v0, v1] of [[0.1, mid - 0.035], [mid + 0.035, high - 0.07]]) {
      const count = Math.round((v1 - v0) / 0.042), step = (v1 - v0) / count;
      for (let i = 0; i < count; i++) {
        const v = v0 + i * step, u0 = a + rail, u1 = b - rail;
        sink.face(slate, [f.at(u0, v, 0.036), f.at(u1, v, 0.036), f.at(u1, v + step * 0.78, 0.014), f.at(u0, v + step * 0.78, 0.014)], f.out);
      }
    }
    sink.quiet = false;
  }
}

/** The cornice of one long wall, with the short returns that turn the corners of the gable ends. `core` is the wall line it wraps. */
export function cornice(sink: Sink, ring: (out: number) => Pt[], edge: number, out: number, slope: number) {
  const roof: Profile = [[0, edge + out * slope], [out, edge, roofing]];
  if (sink.far) return sweep(sink, ring, [...roof, [out - 0.08, edge - 0.14], [0.05, edge - 0.14], [0.05, edge - 0.39]]);
  sweep(sink, ring, [
    ...roof, [out, edge - 0.018], [out - 0.03, edge - 0.028], [out - 0.05, edge - 0.052], [out - 0.1, edge - 0.078],
    [out - 0.12, edge - 0.08], [out - 0.12, edge - 0.14], [0.14, edge - 0.14], [0.115, edge - 0.165],
    [0.055, edge - 0.165], [0.055, edge - 0.262], [0.065, edge - 0.262], [0.065, edge - 0.272], [0.035, edge - 0.28], [0.035, edge - 0.39],
    [0.06, edge - 0.395], [0.06, edge - 0.415], [0, edge - 0.44],
  ]);
  sink.quiet = true;
  const line = ring(0.055), away = ring(1.055);
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i], long = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / long, dz = (bz - az) / long;
    let nx = dz, nz = -dx;
    if (nx * (away[i][0] - bx) + nz * (away[i][1] - bz) < 0) { nx = -nx; nz = -nz; }
    const n = Math.round(long / 0.0975);
    if (n < 4) continue;
    for (let k = 0; k < n; k++) {
      const at = (s: number, y: number, w: number): Vec => [ax + dx * s + nx * w, edge + y, az + dz * s + nz * w];
      const s0 = (long * (k + 0.16)) / n, s1 = (long * (k + 0.84)) / n, v = [-0.262, -0.165];
      sink.face(white, [at(s0, v[0], 0.05), at(s1, v[0], 0.05), at(s1, v[1], 0.05), at(s0, v[1], 0.05)], [nx, 0, nz]);
      for (const [s, d] of [[s0, -1], [s1, 1]]) sink.face(white, [at(s, v[0], 0), at(s, v[1], 0), at(s, v[1], 0.05), at(s, v[0], 0.05)], [dx * d, 0, dz * d]);
      sink.face(white, [at(s0, v[0], 0), at(s1, v[0], 0), at(s1, v[0], 0.05), at(s0, v[0], 0.05)], [0, -1, 0]);
    }
  }
  sink.quiet = false;
}

/** A front dormer. The origin of `f` is the middle of its sill board, on the roof just above the eave. */
export function frontDormer(sink: Sink, f: Frame) {
  const half = 0.865, deep = -2.7, eave = 1.52, over = 0.95, peak = eave + over;
  const slabs = [-1, 1].map((s) => ({ s, foot: [s * over, eave] as Pt }));
  // Cheeks and front.
  for (const s of [-1, 1]) sink.face(fadedRed, [f.at(s * half, -0.1, 0), f.at(s * half, eave + 0.02, 0), f.at(s * half, eave + 0.02, deep), f.at(s * half, -0.1, deep)], [f.right[0] * s, 0, f.right[2] * s]);
  sink.face(fadedRed, [[-half, 0], [half, 0], [half, eave + 0.05], [0, peak - 0.12], [-half, eave + 0.05]].map(([u, v]) => f.at(u, v, 0)), f.out);
  for (const { s, foot } of slabs) {
    const top = f.at(0, peak, 0.2), low = f.at(foot[0], foot[1], 0.2), backTop = f.at(0, peak, deep), backLow = f.at(foot[0], foot[1], deep);
    sink.face(roofing, [top, low, backLow, backTop], [f.right[0] * s, 1, f.right[2] * s]);
    // Two steps of white rake board, and the soffit behind them.
    plate(sink, white, f, [[0, peak - 0.015], [s * over, eave - 0.015], [s * (over - 0.02), eave - 0.09], [0, peak - 0.115]], 0.2, 0.14);
    if (sink.far) continue;
    plate(sink, white, f, [[0, peak - 0.1], [s * (over - 0.01), eave - 0.08], [s * (over - 0.05), eave - 0.25], [s * (over - 0.1), eave - 0.24], [0, peak - 0.25]], 0.15, 0);
    sink.face(white, [f.at(0, peak - 0.03, 0.18), f.at(s * over, eave - 0.03, 0.18), f.at(s * over, eave - 0.03, deep), f.at(0, peak - 0.03, deep)], [-f.right[0] * s, -1, -f.right[2] * s]);
    sink.face(white, [f.at(s * over, eave, 0.2), f.at(s * over, eave, deep), f.at(s * over, eave - 0.05, deep), f.at(s * over, eave - 0.05, 0.2)], [f.right[0] * s, 0, f.right[2] * s]);
  }
  const wide = 0.435, w0 = 0.1, w1 = 1.41;
  for (const s of [-1, 1]) block(sink, white, f, s < 0 ? [-half - 0.012, -half + 0.085] : [half - 0.085, half + 0.012], [-0.06, eave - 0.05], [-0.09, 0.022], { top: false, bottom: false });
  block(sink, white, f, [-half, half], [1.43, 1.555], [0, 0.024], { left: false, right: false });
  if (sink.far) {
    block(sink, white, f, [-wide, wide], [w0, w1], [0, 0.02]);
    sink.face("glass", [f.at(-0.37, w0 + 0.06, 0.025), f.at(0.37, w0 + 0.06, 0.025), f.at(0.37, w1 - 0.06, 0.025), f.at(-0.37, w1 - 0.06, 0.025)], f.out);
    return;
  }
  block(sink, white, f, [-half + 0.02, half - 0.02], [1.545, 1.57], [0, 0.045]);
  // The sill board leans out over the shingles.
  block(sink, white, f, [-half + 0.02, half - 0.02], [-0.035, 0.035], [-0.05, 0.085]);
  // Joints of the upright boards.
  sink.quiet = true;
  sink.tone = [0.45, 0.4, 0.4];
  for (const u of [-0.62, 0.62]) block(sink, fadedRed, f, [u - 0.005, u + 0.005], [0.035, 1.43], [0, 0.002], { left: false, right: false, top: false, bottom: false });
  for (let k = -3; k <= 3; k++) block(sink, fadedRed, f, [k * 0.2 - 0.005, k * 0.2 + 0.005], [1.57, peak - 0.2 - Math.abs(k * 0.2)], [0, 0.002], { left: false, right: false, top: false, bottom: false });
  sink.tone = [1, 1, 1];
  sink.quiet = false;
  // One pane over one, the upper sash in front.
  const mid = (w0 + w1) / 2, pane = 0.37;
  for (const s of [-1, 1]) block(sink, white, f, s < 0 ? [-wide, -pane] : [pane, wide], [w0, w1], [0, 0.04]);
  for (const [v, h, w] of [[w0, 0.05, 0.03], [w1 - 0.05, 0.05, 0.04], [mid - 0.025, 0.05, 0.036]]) block(sink, white, f, [-pane, pane], [v, v + h], [0, w], { left: false, right: false });
  sink.face("glass", [f.at(-pane, w0, 0.008), f.at(pane, w0, 0.008), f.at(pane, w1, 0.008), f.at(-pane, w1, 0.008)], f.out);
}
