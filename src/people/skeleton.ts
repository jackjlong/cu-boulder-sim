// The bones every figure shares, for a body 1.75 m tall. Metres, x to the figure's right, y up, -z ahead.
// The rest pose stands upright with the arms 35 degrees off the body. No three.js here, so scripts and tests can use it.

export const boneNames = [
  "pelvis", "spine", "chest", "neck", "head",
  "clavL", "armL", "foreL", "handL", "fingersL", "thumbL",
  "clavR", "armR", "foreR", "handR", "fingersR", "thumbR",
  "thighL", "shinL", "footL", "toesL",
  "thighR", "shinR", "footR", "toesR",
  "bag",
] as const;
export type Bone = (typeof boneNames)[number];
export const BONES = boneNames.length;
export const bone = Object.fromEntries(boneNames.map((name, i) => [name, i])) as Record<Bone, number>;

type Row = [parent: Bone | null, x: number, y: number, z: number];
const side = (s: "L" | "R"): [Bone, Row][] => {
  const k = s === "L" ? -1 : 1;
  const rows: [string, string, number, number, number][] = [
    ["clav", "chest", 0.03, 1.415, 0.0],
    ["arm", "clav", 0.172, 1.408, 0.014],
    ["fore", "arm", 0.3355, 1.1745, 0.016],
    ["hand", "fore", 0.4818, 0.966, -0.006],
    ["fingers", "hand", 0.5345, 0.8885, -0.014],
    ["thumb", "hand", 0.4905, 0.93, -0.035],
    ["thigh", "pelvis", 0.092, 0.915, 0.0],
    ["shin", "thigh", 0.098, 0.497, -0.002],
    ["foot", "shin", 0.102, 0.086, 0.014],
    ["toes", "foot", 0.107, 0.03, -0.116],
  ];
  return rows.map(([name, parent, x, y, z]) => [(name + s) as Bone, [(parent + (parent === "chest" || parent === "pelvis" ? "" : s)) as Bone, x * k, y, z]]);
};
const table = Object.fromEntries([
  ["pelvis", [null, 0, 0.955, 0.0]],
  ["spine", ["pelvis", 0, 1.045, 0.008]],
  ["chest", ["spine", 0, 1.19, 0.014]],
  ["neck", ["chest", 0, 1.465, 0.022]],
  ["head", ["neck", 0, 1.56, 0.006]],
  ...side("L"),
  ...side("R"),
  ["bag", ["chest", 0, 1.4, 0.13]],
]) as Record<Bone, Row>;

export const parent = Int8Array.from(boneNames, (name) => (table[name][0] === null ? -1 : bone[table[name][0]!]));
/** Joint places in the rest pose. */
export const rest = Float32Array.from(boneNames.flatMap((name) => table[name].slice(1) as number[]));
const at = (name: Bone) => [0, 1, 2].map((k) => rest[bone[name] * 3 + k]);
const span = (a: Bone, b: Bone) => Math.hypot(...at(a).map((v, k) => v - at(b)[k]));
export const THIGH = span("thighL", "shinL");
export const SHIN = span("shinL", "footL");
export const LEG = THIGH + SHIN;
export const UPPER_ARM = span("armL", "foreL");
export const FOREARM = span("foreL", "handL");
export const HIP_HEIGHT = at("thighL")[1];
/** Ankle above the ground, and how far the heel and the ball of the foot are from it. */
export const ANKLE = at("footL")[1];
export const HEEL = 0.056;
export const BALL = 0.125;

// Quaternions are stored x, y, z, w in one flat array for a whole pose.
export type Quat = [number, number, number, number];
export type Vec = [number, number, number];

export const turn = (x: number, y: number, z: number, angle: number): Quat => {
  const s = Math.sin(angle / 2) / (Math.hypot(x, y, z) || 1);
  return [x * s, y * s, z * s, Math.cos(angle / 2)];
};
export const mul = (a: Quat, b: Quat): Quat => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
export const flip = (q: Quat): Quat => [-q[0], -q[1], -q[2], q[3]];
export const spin = (q: Quat, v: Vec): Vec => {
  const tx = 2 * (q[1] * v[2] - q[2] * v[1]), ty = 2 * (q[2] * v[0] - q[0] * v[2]), tz = 2 * (q[0] * v[1] - q[1] * v[0]);
  return [v[0] + q[3] * tx + q[1] * tz - q[2] * ty, v[1] + q[3] * ty + q[2] * tx - q[0] * tz, v[2] + q[3] * tz + q[0] * ty - q[1] * tx];
};
/** The shortest turn that carries direction `a` to `b`. */
export const between = (a: Vec, b: Vec): Quat => {
  const d = (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (Math.hypot(...a) * Math.hypot(...b) || 1);
  if (d < -0.99999) return [1, 0, 0, 0];
  const l = Math.hypot(...a) * Math.hypot(...b) || 1;
  const q: Quat = [(a[1] * b[2] - a[2] * b[1]) / l, (a[2] * b[0] - a[0] * b[2]) / l, (a[0] * b[1] - a[1] * b[0]) / l, 1 + d];
  const n = Math.hypot(...q);
  return q.map((v) => v / n) as Quat;
};
/** From a rotation vector: axis times angle. */
export const fromVector = (x: number, y: number, z: number): Quat => {
  const a = Math.hypot(x, y, z);
  return a < 1e-7 ? [x / 2, y / 2, z / 2, 1] : turn(x, y, z, a);
};
export const toVector = (q: Quat): Vec => {
  const s = q[3] < 0 ? -1 : 1, l = Math.hypot(q[0], q[1], q[2]);
  const k = l < 1e-7 ? 2 : (2 * Math.atan2(l, q[3] * s)) / l;
  return [q[0] * s * k, q[1] * s * k, q[2] * s * k];
};
export const mix = (a: Quat, b: Quat, t: number): Quat => {
  const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -t : t;
  const q: Quat = [a[0] * (1 - t) + b[0] * s, a[1] * (1 - t) + b[1] * s, a[2] * (1 - t) + b[2] * s, a[3] * (1 - t) + b[3] * s];
  const n = Math.hypot(...q);
  return [q[0] / n, q[1] / n, q[2] / n, q[3] / n];
};

/** One posture: where the pelvis is and how each bone turns against its parent. At rest every turn is none. */
export type Pose = { pelvis: Vec; turns: Quat[] };
export const newPose = (): Pose => ({ pelvis: at("pelvis") as Vec, turns: boneNames.map(() => [0, 0, 0, 1] as Quat) });
export const copyPose = (from: Pose, to = newPose()): Pose => {
  for (let k = 0; k < 3; k++) to.pelvis[k] = from.pelvis[k];
  for (let i = 0; i < BONES; i++) for (let k = 0; k < 4; k++) to.turns[i][k] = from.turns[i][k];
  return to;
};
export const blend = (a: Pose, b: Pose, t: number, to = newPose()): Pose => {
  for (let k = 0; k < 3; k++) to.pelvis[k] = a.pelvis[k] + (b.pelvis[k] - a.pelvis[k]) * t;
  for (let i = 0; i < BONES; i++) to.turns[i] = mix(a.turns[i], b.turns[i], t);
  return to;
};

/** World turn and place of every bone. */
export type Placed = { turns: Quat[]; at: Vec[] };
export const newPlaced = (): Placed => ({ turns: boneNames.map(() => [0, 0, 0, 1] as Quat), at: boneNames.map(() => [0, 0, 0] as Vec) });
export function place(pose: Pose, out = newPlaced(), from = 0): Placed {
  for (let i = from; i < BONES; i++) {
    const p = parent[i];
    if (p < 0) {
      out.turns[i] = pose.turns[i];
      out.at[i] = [...pose.pelvis];
      continue;
    }
    const q = out.turns[p], a = out.at[p];
    const o = spin(q, [rest[i * 3] - rest[p * 3], rest[i * 3 + 1] - rest[p * 3 + 1], rest[i * 3 + 2] - rest[p * 3 + 2]]);
    out.at[i] = [a[0] + o[0], a[1] + o[1], a[2] + o[2]];
    out.turns[i] = mul(q, pose.turns[i]);
  }
  return out;
}

/** Rows of the skinning matrices, 12 numbers a bone: three rows of a 3 by 4 matrix that moves a rest point to its place. */
export function matrices({ turns, at: places }: Placed, out: Float32Array, offset = 0) {
  for (let i = 0; i < BONES; i++) {
    const [x, y, z, w] = turns[i], p = places[i], o = offset + i * 12;
    const rx = rest[i * 3], ry = rest[i * 3 + 1], rz = rest[i * 3 + 2];
    const m = [
      1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w),
      2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w),
      2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y),
    ];
    for (let r = 0; r < 3; r++) {
      out[o + r * 4] = m[r * 3];
      out[o + r * 4 + 1] = m[r * 3 + 1];
      out[o + r * 4 + 2] = m[r * 3 + 2];
      out[o + r * 4 + 3] = p[r] - (m[r * 3] * rx + m[r * 3 + 1] * ry + m[r * 3 + 2] * rz);
    }
  }
}

/**
 * Bend a two-bone limb so its end reaches `goal`, with the middle joint toward `pole` (a world direction). Changes the turns
 * of `upper` and `lower` in `pose` and in `placed`, and returns how far short it fell. `end` keeps its world turn if given.
 */
export function reach(pose: Pose, placed: Placed, upper: number, goal: Vec, pole: Vec, endTurn?: Quat): number {
  const lower = upper + 1, end = upper + 2, p = parent[upper];
  const A = placed.at[upper];
  const u: Vec = [rest[lower * 3] - rest[upper * 3], rest[lower * 3 + 1] - rest[upper * 3 + 1], rest[lower * 3 + 2] - rest[upper * 3 + 2]];
  const l: Vec = [rest[end * 3] - rest[lower * 3], rest[end * 3 + 1] - rest[lower * 3 + 1], rest[end * 3 + 2] - rest[lower * 3 + 2]];
  const a = Math.hypot(...u), b = Math.hypot(...l);
  const d: Vec = [goal[0] - A[0], goal[1] - A[1], goal[2] - A[2]];
  const far = Math.hypot(...d) || 1e-6;
  const c = Math.min(far, (a + b) * 0.9995);
  const dir: Vec = [d[0] / far, d[1] / far, d[2] / far];
  const along = (a * a + c * c - b * b) / (2 * c);
  const off = Math.sqrt(Math.max(0, a * a - along * along));
  const k = pole[0] * dir[0] + pole[1] * dir[1] + pole[2] * dir[2];
  const n: Vec = [pole[0] - dir[0] * k, pole[1] - dir[1] * k, pole[2] - dir[2] * k];
  const nl = Math.hypot(...n) || 1;
  const mid: Vec = [A[0] + dir[0] * along + (n[0] / nl) * off, A[1] + dir[1] * along + (n[1] / nl) * off, A[2] + dir[2] * along + (n[2] / nl) * off];
  const tip: Vec = [A[0] + dir[0] * c, A[1] + dir[1] * c, A[2] + dir[2] * c];
  // Swing each bone from where it already points, so its own twist is kept.
  const wu = placed.turns[upper];
  const tu = mul(between(spin(wu, u), [mid[0] - A[0], mid[1] - A[1], mid[2] - A[2]]), wu);
  pose.turns[upper] = mul(flip(placed.turns[p]), tu);
  const wl = mul(tu, pose.turns[lower]);
  const tl = mul(between(spin(wl, l), [tip[0] - mid[0], tip[1] - mid[1], tip[2] - mid[2]]), wl);
  pose.turns[lower] = mul(flip(tu), tl);
  if (endTurn) pose.turns[end] = mul(flip(tl), endTurn);
  placed.turns[upper] = tu;
  placed.turns[lower] = tl;
  placed.at[lower] = mid;
  placed.at[end] = tip;
  placed.turns[end] = mul(tl, pose.turns[end]);
  return far - c;
}
