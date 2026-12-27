import { attribute, instanceIndex, float, mix, mx_noise_float, normalLocal, positionLocal, smoothstep, uniform, vec3, vec4 } from "three/tsl";
import { BufferAttribute, DoubleSide, InstancedBufferGeometry, Mesh, MeshStandardMaterial, type Node } from "three/webgpu";

// A running buffalo cow. Proportions and the order of the feet are read from Muybridge's sixteen pictures of a galloping buffalo.
// She faces -z and stands with her middle over the origin. In this file `s` is metres ahead, `y` up, `x` to the side.

type F = Node<"float">;
type P2 = readonly [s: number, y: number];
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (v: number) => { const c = clamp(v); return c * c * (3 - 2 * c); };
const mixed = (a: number, b: number, t: number) => a + (b - a) * t;

/** Seconds of one stride, and the share of it each foot is down. */
export const GALLOP = { seconds: 0.5, speed: 6.4, down: 0.26 };
const TRAVEL = GALLOP.speed * GALLOP.seconds * GALLOP.down;

const bones = ["body", "croup", "head"] as const;
/** Joints at rest from the body down. `lands` is the part of the stride at which the foot comes down, `ahead` where. */
type Leg = { side: number; joints: readonly [P2, P2, P2, P2]; lands: number; ahead: number; fore: boolean };
const foreJoints = [[0.5, 1.0], [0.32, 0.69], [0.42, 0.4], [0.42, 0.12]] as const, hindJoints = [[-0.85, 1.0], [-0.66, 0.68], [-1.02, 0.46], [-0.98, 0.12]] as const;
export const legs: Leg[] = [
  { side: -0.16, joints: hindJoints, lands: 2 / 16, ahead: -0.5, fore: false }, { side: 0.16, joints: hindJoints, lands: 3.4 / 16, ahead: -0.42, fore: false },
  { side: -0.17, joints: foreJoints, lands: 6.6 / 16, ahead: 0.86, fore: true }, { side: 0.17, joints: foreJoints, lands: 9.6 / 16, ahead: 0.94, fore: true },
];
const BONES = bones.length + legs.length * 4;

/** Where a foot's ankle joint is at a part of the stride, against the body, and how far it is into its swing (0 while it is down). */
export function footAt(leg: Leg, part: number) {
  const p = (((part - leg.lands) % 1) + 1) % 1;
  if (p < GALLOP.down) return { s: leg.ahead - (TRAVEL * p) / GALLOP.down, y: 0.12, swing: 0, down: true };
  const u = (p - GALLOP.down) / (1 - GALLOP.down), k = ease(u), high = leg.fore ? 0.27 : 0.2;
  return { s: leg.ahead - TRAVEL * (1 - k) + (leg.fore ? -0.1 : -0.12) * Math.sin(Math.PI * Math.min(1, u * 1.6)) * (1 - u), y: 0.12 + high * Math.sin(Math.PI * Math.pow(u, 0.85)), swing: u, down: false };
}

/** One bone: a turn in the side view and a shift. */
type Rig = Float32Array;
const setBone = (rig: Rig, i: number, from: P2, to: P2, turn: number) => {
  const c = Math.cos(turn), n = Math.sin(turn);
  rig[i * 4] = c; rig[i * 4 + 1] = n; rig[i * 4 + 2] = to[0] - (from[0] * c - from[1] * n); rig[i * 4 + 3] = to[1] - (from[0] * n + from[1] * c);
};
const apply = (rig: Rig, i: number, [s, y]: P2): [number, number] => [s * rig[i * 4] - y * rig[i * 4 + 1] + rig[i * 4 + 2], s * rig[i * 4 + 1] + y * rig[i * 4] + rig[i * 4 + 3]];
const angle = (a: P2, b: P2) => Math.atan2(b[1] - a[1], b[0] - a[0]);
const span = (a: P2, b: P2) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** Every bone at a part of the stride. */
export function gallop(part: number, rig: Rig = new Float32Array(BONES * 4)): Rig {
  const turn = (at: number) => Math.cos((part - at) * Math.PI * 2);
  const rise = 0.03 * turn(1.5 / 16) - 0.02, pitch = 0.055 * turn(6.5 / 16), flex = 0.1 * turn(1 / 16);
  setBone(rig, 0, [0, 0.95], [0, 0.95 + rise], pitch);
  // The loins tuck under as the hind feet come forward and stretch as they push.
  setBone(rig, 1, [-0.35, 1.05], apply(rig, 0, [-0.35, 1.05]), pitch + flex);
  setBone(rig, 2, [0.78, 1.15], apply(rig, 0, [0.78, 1.15]), pitch * 0.4 - 0.05 + 0.12 * turn(6 / 16));
  legs.forEach((leg, n) => {
    const [a, b, c, d] = leg.joints, at = bones.length + n * 4, foot = footAt(leg, part), end: P2 = [foot.s, foot.y];
    const top = apply(rig, leg.fore ? 0 : 1, a), rest = angle(d, c);
    // The lower bone leans along the leg. In the swing the fore foot folds back and the hind foot hangs ahead of its hock.
    const line = angle(end, top), fold = Math.sin(Math.PI * Math.pow(foot.swing, 0.8));
    let lean = leg.fore ? mixed(Math.PI / 2, line, 0.75) - 1.15 * fold : mixed(Math.PI / 2, line, 0.8) + 0.2 + 0.32 * fold;
    let hock: P2 = [end[0] + Math.cos(lean) * span(c, d), end[1] + Math.sin(lean) * span(c, d)];
    const l1 = span(a, b), l2 = span(b, c), far = (l1 + l2) * 0.995;
    if (span(top, hock) > far) {
      // Out of reach: straighten the lower bone toward the hip as far as it needs.
      lean = line;
      hock = [end[0] + Math.cos(lean) * span(c, d), end[1] + Math.sin(lean) * span(c, d)];
      const w = span(top, hock);
      if (w > far) hock = [top[0] + ((hock[0] - top[0]) * far) / w, top[1] + ((hock[1] - top[1]) * far) / w];
    }
    const w = Math.max(0.05, span(top, hock)), bend = Math.acos(clamp((l1 * l1 + w * w - l2 * l2) / (2 * l1 * w), -1, 1)), to = angle(top, hock);
    // Elbows point back, stifles ahead.
    const knee: P2 = [top[0] + Math.cos(to + (leg.fore ? -bend : bend)) * l1, top[1] + Math.sin(to + (leg.fore ? -bend : bend)) * l1];
    setBone(rig, at, a, top, angle(top, knee) - angle(a, b));
    setBone(rig, at + 1, b, knee, angle(knee, hock) - angle(b, c));
    const low = angle(end, hock) - rest;
    setBone(rig, at + 2, c, hock, low);
    const ankle = apply(rig, at + 2, d);
    setBone(rig, at + 3, d, ankle, foot.down ? 0 : low * 0.9 - (leg.fore ? 0.5 : 0.7) * fold);
  });
  return rig;
}

type Corner = { x: number; y: number; s: number; n: [number, number, number]; colour: readonly number[]; fur: number; bones: [number, number, number] };
const wool = [0.125, 0.066, 0.036], shoulder = [0.058, 0.031, 0.019], dark = [0.026, 0.0145, 0.01], hide = [0.05, 0.028, 0.0175], horn = [0.2, 0.175, 0.135], black = [0.012, 0.01, 0.009], mop = [0.098, 0.045, 0.024], leather = [0.36, 0.34, 0.3], gold = [0.52, 0.36, 0.12];
const tint = (a: readonly number[], b: readonly number[], t: number) => a.map((v, i) => mixed(v, b[i], clamp(t)));

/** Lumps that melt together: middle, half sizes, and a lean in the side view. */
const lumps: readonly (readonly [s: number, y: number, x: number, along: number, high: number, wide: number, lean?: number])[] = [
  [-0.88, 1.06, 0, 0.36, 0.3, 0.27], [-0.82, 0.94, 0.12, 0.25, 0.29, 0.175, 0.15], [-0.33, 0.95, 0, 0.62, 0.36, 0.33, -0.1], [-0.42, 1.17, 0, 0.55, 0.19, 0.19, 0.13], [0.2, 0.96, 0, 0.55, 0.46, 0.335],
  [0.42, 0.98, 0.13, 0.32, 0.42, 0.21, -0.2], [0.18, 1.36, 0, 0.55, 0.27, 0.15, 0.06], [0.42, 1.4, 0, 0.34, 0.25, 0.15], [0.74, 1.12, 0, 0.34, 0.37, 0.24, -0.35],
  // The mane under the throat.
  [0.76, 0.84, 0, 0.2, 0.27, 0.16, -0.1],
  // Head: skull, the mop in three lobes, the ridge over the eyes, bridge, cheeks, the broad muzzle, lip and beard.
  [1.03, 1.19, 0, 0.19, 0.25, 0.165, 0.28], [1.04, 1.38, 0, 0.17, 0.15, 0.15], [1.08, 1.31, 0.075, 0.12, 0.13, 0.09], [1.12, 1.165, 0.098, 0.07, 0.045, 0.05], [1.155, 1.03, 0, 0.105, 0.21, 0.088, 0.3], [1.05, 0.99, 0.058, 0.15, 0.17, 0.08, 0.4],
  [1.215, 0.862, 0, 0.09, 0.088, 0.112, 0.25], [1.17, 0.79, 0, 0.08, 0.036, 0.062], [1.05, 0.72, 0, 0.095, 0.2, 0.07, -0.08],
];
function distance(s: number, y: number, x: number) {
  let d = 9;
  const ax = Math.abs(x);
  for (const [cs, cy, cx, a, h, w, lean = 0] of lumps) {
    const u = s - cs, v = y - cy, c = Math.cos(lean), n = Math.sin(lean), p = (u * c + v * n) / a, q = (v * c - u * n) / h, r = (ax - cx) / w;
    const k0 = Math.hypot(p, q, r), k1 = Math.hypot(p / a, q / h, r / w), e = k1 < 1e-6 ? -Math.min(a, h, w) : (k0 * (k0 - 1)) / k1;
    const melt = cs > 0.95 ? 0.036 : 0.09, t = clamp(0.5 + (0.5 * (d - e)) / melt);
    d = d * (1 - t) + e * t - melt * t * (1 - t);
  }
  return d;
}
const outward = (s: number, y: number, x: number): [number, number, number] => {
  const e = 0.012, g = [distance(s, y, x + e) - distance(s, y, x - e), distance(s, y + e, x) - distance(s, y - e, x), distance(s + e, y, x) - distance(s - e, y, x)], l = Math.hypot(...g) || 1;
  return [g[0] / l, g[1] / l, g[2] / l];
};
/** Colour and length of the coat at a place: long and shaggy ahead of a line behind the shoulder, short behind it. */
function coatAt(s: number, y: number) {
  const cape = ease((s + 0.12 + (1.35 - y) * 0.32) / 0.2), head = ease((s - 0.8 - (1.1 - y) * 0.1) / 0.14), top = ease((y - 0.95) / 0.45), crown = head * ease((y - 1.17) / 0.1), beard = head * ease((0.83 - y) / 0.06) * ease((1.17 - s) / 0.05);
  const face = head * ease((s - 1.1) / 0.07) * ease((1.2 - y) / 0.08) * (1 - beard), muzzle = ease((s - 1.17) / 0.05) * ease((0.95 - y) / 0.05) * ease((y - 0.72) / 0.03);
  const bare = ease((0.115 - Math.hypot(s - 1.23, y - 1.2)) / 0.06);
  // Pressed down under the cheek strap of the halter.
  const t = clamp(((s - 1.17) * -0.17 + (y - 0.955) * 0.245) / 0.0889), press = 1 - 0.72 * ease((0.062 - Math.hypot(s - 1.17 + 0.17 * t, y - 0.955 - 0.245 * t)) / 0.03);
  let colour = tint(tint(hide, [0.078, 0.044, 0.026], top), tint(shoulder, wool, top), cape);
  colour = tint(tint(tint(colour, dark, ease((0.72 - y) / 0.2) * 0.6), [0.04, 0.021, 0.013], head), mop, crown);
  return { colour: tint(colour, black, muzzle), fur: mixed(mixed(0.006, mixed(mixed(0.045, 0.05, head), 0.066, Math.max(crown, beard)), cape), 0.0065, Math.max(face, muzzle, bare * 0.9)) * (1 - muzzle * 0.85) * press };
}

/** Skin over the lumps: one corner in every small box the surface passes through. */
function trunk(corners: Corner[], index: number[]) {
  const size = 0.036, from = [-1.36, 0.42, -0.468], n = [78, 36, 26], at = (i: number, j: number, k: number) => i + (n[0] + 1) * (j + (n[1] + 1) * k);
  const field = new Float32Array((n[0] + 1) * (n[1] + 1) * (n[2] + 1)), corner = new Int32Array(field.length).fill(-1);
  // Both sides are the same.
  for (let k = 0; k <= n[2] / 2; k++) for (let j = 0; j <= n[1]; j++) for (let i = 0; i <= n[0]; i++) field[at(i, j, k)] = field[at(i, j, n[2] - k)] = distance(from[0] + i * size, from[1] + j * size, from[2] + k * size);
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) {
    let count = 0, a = 0, b = 0, c = 0;
    for (const [p, q, r] of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) for (const u of [0, 1]) for (const v of [0, 1]) {
      const o = p ? [0, u, v] : q ? [u, 0, v] : [u, v, 0], f = field[at(i + o[0], j + o[1], k + o[2])], g = field[at(i + o[0] + p, j + o[1] + q, k + o[2] + r)];
      if (f < 0 === g < 0) continue;
      const t = f / (f - g); count++; a += o[0] + p * t; b += o[1] + q * t; c += o[2] + r * t;
    }
    if (!count) continue;
    const s = from[0] + (i + a / count) * size, y = from[1] + (j + b / count) * size, x = from[2] + (k + c / count) * size;
    corner[at(i, j, k)] = corners.length;
    corners.push({ x, y, s, n: outward(s, y, x), ...coatAt(s, y), bones: s > 0.55 ? [0, 2, ease((s - 0.62) / 0.32)] : [0, 1, ease((-0.1 - s) / 0.5)] });
  }
  for (let k = 1; k < n[2]; k++) for (let j = 1; j < n[1]; j++) for (let i = 1; i < n[0]; i++) {
    const f = field[at(i, j, k)] < 0;
    const four = (a: number, b: number, c: number, d: number, flip: boolean) => { if (Math.min(a, b, c, d) >= 0) index.push(...(flip ? [a, b, c, a, c, d] : [a, c, b, a, d, c])); };
    const q = (di: number, dj: number, dk: number) => corner[at(i - di, j - dj, k - dk)];
    if (f !== field[at(i + 1, j, k)] < 0) four(q(0, 1, 1), q(0, 0, 1), q(0, 0, 0), q(0, 1, 0), f);
    if (f !== field[at(i, j + 1, k)] < 0) four(q(1, 0, 1), q(1, 0, 0), q(0, 0, 0), q(0, 0, 1), f);
    if (f !== field[at(i, j, k + 1)] < 0) four(q(1, 1, 0), q(0, 1, 0), q(0, 0, 0), q(1, 0, 0), f);
  }
}

type Ring = { s: number; y: number; x: number; /** Half sizes across and along the side view. */ wide: number; deep: number; colour: readonly number[]; fur?: number; bones: [number, number, number] };
/** A round limb through rings. */
function limb(corners: Corner[], index: number[], rings: readonly Ring[], around = 10) {
  const first = corners.length;
  rings.forEach((r, i) => {
    const a = rings[Math.max(0, i - 1)], b = rings[Math.min(rings.length - 1, i + 1)], l = Math.hypot(b.s - a.s, b.y - a.y, b.x - a.x) || 1, d = [(b.x - a.x) / l, (b.y - a.y) / l, (b.s - a.s) / l];
    // Two directions across the limb.
    let e = Math.abs(d[0]) > 0.8 ? [0, 0, 1] : [1, 0, 0];
    const dot = e[0] * d[0] + e[1] * d[1] + e[2] * d[2]; e = e.map((v, k) => v - dot * d[k]); const m = Math.hypot(...e); e = e.map((v) => v / m);
    const f = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]];
    for (let k = 0; k < around; k++) {
      const t = (k / around) * Math.PI * 2, c = Math.cos(t), n = Math.sin(t), nx = e.map((v, j) => (v * c) / r.wide + (f[j] * n) / r.deep), w = Math.hypot(...nx);
      corners.push({ x: r.x + e[0] * c * r.wide + f[0] * n * r.deep, y: r.y + e[1] * c * r.wide + f[1] * n * r.deep, s: r.s + e[2] * c * r.wide + f[2] * n * r.deep, n: [nx[0] / w, nx[1] / w, nx[2] / w], colour: r.colour, fur: r.fur ?? 0.004, bones: r.bones });
    }
    if (i) for (let k = 0; k < around; k++) { const p = first + (i - 1) * around + k, q = first + (i - 1) * around + ((k + 1) % around); index.push(p, p + around, q, q, p + around, q + around); }
  });
}

function shape() {
  const corners: Corner[] = [], index: number[] = [];
  trunk(corners, index);
  legs.forEach((leg, n) => {
    const [a, b, c, d] = leg.joints, at = bones.length + n * 4, k = Math.sign(leg.side), between = (p: P2, q: P2, t: number): P2 => [mixed(p[0], q[0], t), mixed(p[1], q[1], t)];
    const ring = ([s, y]: P2, x: number, wide: number, deep: number, which: [number, number, number], colour: readonly number[] = dark, fur = 0.004): Ring => ({ s, y, x: leg.side + k * x, wide, deep, bones: which, colour, fur });
    const [u, m, l, f] = [at, at + 1, at + 2, at + 3];
    limb(corners, index, leg.fore
      // Long hair hangs from the forelegs down to the knee.
      ? [ring(between(a, b, 0.1), 0, 0.02, 0.05, [u, u, 0], shoulder, 0.02), ring(between(a, b, 0.35), 0.01, 0.115, 0.17, [u, u, 0], shoulder, 0.026), ring(between(a, b, 0.8), 0.005, 0.11, 0.15, [u, m, 0.25], tint(shoulder, dark, 0.5), 0.034), ring(between(b, c, 0.25), 0, 0.1, 0.13, [u, m, 0.8], dark, 0.036), ring(between(b, c, 0.6), 0, 0.086, 0.104, [m, m, 0], dark, 0.034), ring(between(b, c, 0.9), 0, 0.062, 0.07, [m, l, 0.35], dark, 0.016),
        ring(between(c, d, 0.08), 0, 0.05, 0.055, [m, l, 0.75]), ring(between(c, d, 0.35), 0, 0.037, 0.041, [l, l, 0]), ring(between(c, d, 0.75), 0, 0.036, 0.041, [l, l, 0]), ring(d, 0, 0.044, 0.05, [l, f, 0.5]),
        ring([d[0] + 0.03, 0.075], 0, 0.042, 0.048, [f, f, 0]), ring([d[0] + 0.05, 0.055], 0, 0.05, 0.06, [f, f, 0], black, 0), ring([d[0] + 0.062, 0.002], 0, 0.058, 0.072, [f, f, 0], black, 0), ring([d[0] + 0.062, 0.0], 0, 0.004, 0.004, [f, f, 0], black, 0)]
      : [ring(between(a, b, 0.05), 0, 0.02, 0.05, [u, u, 0], hide, 0.006), ring(between(a, b, 0.35), 0.015, 0.125, 0.23, [u, u, 0], hide, 0.007), ring(between(a, b, 0.85), 0.012, 0.118, 0.19, [u, m, 0.3], hide, 0.007), ring(between(b, c, 0.35), 0.004, 0.09, 0.135, [m, m, 0], tint(hide, dark, 0.4), 0.007), ring(between(b, c, 0.7), 0, 0.06, 0.084, [m, m, 0], dark, 0.006), ring(between(b, c, 0.95), 0, 0.047, 0.066, [m, l, 0.4], dark),
        ring(between(c, d, 0.12), 0, 0.043, 0.056, [m, l, 0.8]), ring(between(c, d, 0.4), 0, 0.035, 0.043, [l, l, 0]), ring(between(c, d, 0.8), 0, 0.034, 0.041, [l, l, 0]), ring(d, 0, 0.042, 0.049, [l, f, 0.5]),
        ring([d[0] + 0.03, 0.075], 0, 0.04, 0.046, [f, f, 0]), ring([d[0] + 0.05, 0.055], 0, 0.048, 0.057, [f, f, 0], black, 0), ring([d[0] + 0.06, 0.002], 0, 0.055, 0.068, [f, f, 0], black, 0), ring([d[0] + 0.06, 0.0], 0, 0.004, 0.004, [f, f, 0], black, 0)], 12);
  });
  for (const k of [-1, 1]) {
    const part = (s: number, y: number, x: number, r: number, colour: readonly number[], deep = r, fur = 0): Ring => ({ s, y, x: k * x, wide: r, deep, colour, fur, bones: [2, 2, 0] });
    // Horns leave the side of the brow, go out and then turn up and a little in.
    limb(corners, index, [part(1.05, 1.29, 0.1, 0.042, black), part(1.055, 1.285, 0.19, 0.04, tint(horn, black, 0.75)), part(1.06, 1.3, 0.26, 0.035, tint(horn, black, 0.35)), part(1.065, 1.35, 0.312, 0.028, horn), part(1.06, 1.42, 0.332, 0.02, horn), part(1.05, 1.485, 0.318, 0.012, tint(horn, black, 0.5)), part(1.04, 1.535, 0.292, 0.003, black)], 9);
    limb(corners, index, [part(1.0, 1.27, 0.12, 0.012, dark, 0.03, 0.01), part(0.99, 1.262, 0.18, 0.016, dark, 0.045, 0.014), part(0.975, 1.245, 0.235, 0.012, dark, 0.036, 0.014), part(0.965, 1.235, 0.265, 0.002, dark, 0.006, 0.008)], 8);
    // Nostrils: dark ovals that look out to the side.
    let tip = 1.2;
    while (distance(tip, 0.885, 0.05) < 0) tip += 0.003;
    limb(corners, index, [part(tip - 0.02, 0.885, 0.052, 0.018, black), part(tip - 0.004, 0.886, 0.053, 0.018, [0.03, 0.024, 0.021]), part(tip - 0.001, 0.886, 0.053, 0.012, [0.002, 0.002, 0.002]), part(tip - 0.004, 0.886, 0.053, 0.001, [0.001, 0.001, 0.001])], 9);
    // Eyes, on the skin.
    let out = 0.05;
    while (distance(1.17, 1.1, out) < 0) out += 0.004;
    limb(corners, index, [part(1.17, 1.1, out - 0.012, 0.002, black), part(1.172, 1.1, out + 0.002, 0.02, black), part(1.175, 1.1, out + 0.013, 0.013, [0.03, 0.02, 0.014]), part(1.176, 1.1, out + 0.016, 0.001, black)], 8);
  }
  halter(corners, index);
  const tail = (s: number, y: number, r: number, colour: readonly number[], fur = 0.004): Ring => ({ s, y, x: 0, wide: r, deep: r, colour, fur, bones: [1, 1, 0] });
  // She carries her tail up as she runs.
  limb(corners, index, [tail(-1.16, 1.17, 0.035, hide), tail(-1.27, 1.24, 0.024, hide), tail(-1.38, 1.2, 0.018, dark), tail(-1.46, 1.08, 0.016, dark), tail(-1.49, 0.96, 0.03, dark, 0.03), tail(-1.5, 0.84, 0.022, dark, 0.03), tail(-1.5, 0.74, 0.002, dark, 0.02)], 8);
  return { corners, index };
}

/** A flat strap laid over the coat through a few points, as [s, y, x]. */
function strap(corners: Corner[], index: number[], way: readonly (readonly [number, number, number])[], wide: number, colour: readonly number[]) {
  const line: [number, number, number][] = [], steps = 5;
  for (let i = 0; i + 1 < way.length; i++) for (let k = 0; k < steps + (i + 2 === way.length ? 1 : 0); k++) {
    let p = way[i].map((v, j) => mixed(v, way[i + 1][j], k / steps)) as [number, number, number];
    // Onto the hair, which it presses down.
    for (let r = 0; r < 5; r++) { const [x, y, s] = outward(...p), d = distance(...p) - 0.006 - coatAt(p[0], p[1]).fur * 0.8; p = [p[0] - s * d, p[1] - y * d, p[2] - x * d]; }
    line.push(p);
  }
  const first = corners.length;
  line.forEach((p, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], d = [b[2] - a[2], b[1] - a[1], b[0] - a[0]], n = outward(...p), c = [d[1] * n[2] - d[2] * n[1], d[2] * n[0] - d[0] * n[2], d[0] * n[1] - d[1] * n[0]], l = Math.hypot(...c) || 1;
    for (const k of [-0.5, 0.5]) corners.push({ x: p[2] + (c[0] / l) * wide * k, y: p[1] + (c[1] / l) * wide * k, s: p[0] + (c[2] / l) * wide * k, n, colour, fur: 0, bones: [2, 2, 0] });
    if (i) { const q = first + i * 2; index.push(q - 2, q, q - 1, q - 1, q, q + 1); }
  });
}
/** Pale straps down the face to a band round the muzzle, a round plate on the forehead, and straps back behind the horns. */
function halter(corners: Corner[], index: number[]) {
  strap(corners, index, Array.from({ length: 13 }, (_, i): [number, number, number] => { const a = (i / 12) * Math.PI * 2; return [1.15 + Math.cos(a) * 0.17, 0.95 + Math.cos(a) * 0.075, Math.sin(a) * 0.17]; }), 0.026, leather);
  for (const k of [-1, 1]) {
    strap(corners, index, [[1.24, 1.2, k * 0.012], [1.255, 1.1, k * 0.045], [1.24, 0.985, k * 0.085]], 0.024, leather);
    strap(corners, index, [[1.17, 0.955, k * 0.14], [1.09, 1.06, k * 0.17], [1.0, 1.2, k * 0.2]], 0.024, leather);
  }
  let at = 1.4;
  while (distance(at, 1.2, 0) > 0.03) at -= 0.004;
  const plate = (s: number, r: number, colour: readonly number[]): Ring => ({ s, y: 1.2 - (at - s) * 0.2, x: 0, wide: r, deep: r * 1.12, colour, fur: 0, bones: [2, 2, 0] });
  limb(corners, index, [plate(at - 0.012, 0.046, leather), plate(at, 0.046, leather), plate(at + 0.003, 0.04, gold), plate(at + 0.006, 0.026, gold), plate(at + 0.005, 0.001, gold)], 16);
}

const SHELLS = 14;
export function createBuffalo() {
  const { corners, index } = shape(), n = corners.length, geometry = new InstancedBufferGeometry();
  const position = new Float32Array(n * 3), normal = new Float32Array(n * 3), rest = new Float32Array(n * 3), colour = new Float32Array(n * 4);
  corners.forEach((c, i) => { rest.set([c.x, c.y, c.s], i * 3); colour.set([...c.colour, c.fur], i * 4); });
  geometry.setAttribute("position", new BufferAttribute(position, 3)); geometry.setAttribute("normal", new BufferAttribute(normal, 3));
  geometry.setAttribute("rest", new BufferAttribute(rest, 3)); geometry.setAttribute("coat", new BufferAttribute(colour, 4));
  geometry.setIndex(index); geometry.instanceCount = SHELLS;

  // The coat is the skin drawn many times, each a little farther out, with fewer hairs left in each.
  const layer = float(instanceIndex).div(SHELLS - 1).toVarying("vCoatLayer") as unknown as F, coat = attribute<"vec4">("coat", "vec4"), place = attribute<"vec3">("rest", "vec3");
  const droop = uniform(0.45);
  const material = Object.assign(new MeshStandardMaterial({ name: "buffalo", roughness: 0.92, side: DoubleSide, alphaTest: 0.5 }), {});
  const up = float(instanceIndex).div(SHELLS - 1), long = coat.w;
  material.positionNode = positionLocal.add(normalLocal.mul(up.mul(long))).sub(vec3(0, up.mul(up).mul(long).mul(droop), 0));
  // Locks hang down, so the pattern is stretched along the height.
  const lock = mx_noise_float(place.mul(vec3(34, 13, 34))) as unknown as F, hair = mx_noise_float(place.mul(vec3(150, 42, 150))) as unknown as F, patch = mx_noise_float(place.mul(vec3(5, 4, 5))) as unknown as F;
  const left = lock.mul(0.42).add(hair.mul(0.62)).add(0.62);
  const lit = mix(0.42, 1.28, layer).mul(lock.mul(0.35).add(1)).mul(patch.mul(0.3).add(1)).mul(hair.mul(0.3).add(1));
  const smooth = smoothstep(0.001, 0.006, coat.w) as unknown as F;
  material.colorNode = vec4(coat.xyz.mul(mix(float(1), lit, smooth)), 1);
  material.opacityNode = mix(float(1), smoothstep(-0.02, 0.02, left.sub(layer)), layer.greaterThan(0.01).select(float(1), float(0)));
  const mesh = new Mesh(geometry, material);
  mesh.name = "buffalo"; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  const rig = new Float32Array(BONES * 4);

  function pose(part: number) {
    gallop(part, rig);
    for (let i = 0; i < n; i++) {
      const c = corners[i], [a, b, t] = c.bones;
      const p = a * 4, q = b * 4, r0 = mixed(rig[p], rig[q], t), r1 = mixed(rig[p + 1], rig[q + 1], t);
      position[i * 3] = c.x; position[i * 3 + 1] = c.s * r1 + c.y * r0 + mixed(rig[p + 3], rig[q + 3], t); position[i * 3 + 2] = -(c.s * r0 - c.y * r1 + mixed(rig[p + 2], rig[q + 2], t));
      normal[i * 3] = c.n[0]; normal[i * 3 + 1] = c.n[2] * r1 + c.n[1] * r0; normal[i * 3 + 2] = -(c.n[2] * r0 - c.n[1] * r1);
    }
    geometry.getAttribute("position").needsUpdate = geometry.getAttribute("normal").needsUpdate = true;
  }
  pose(0);
  return { mesh, pose, triangles: index.length / 3, /** Where the ropes are tied: her jaw, against the ground under her. */ jaw: () => { const [s, y] = apply(rig, 2, [1.12, 0.88]); return { ahead: s, y }; } };
}
export type Buffalo = ReturnType<typeof createBuffalo>;
