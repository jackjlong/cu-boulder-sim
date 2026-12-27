import data from "./data/gaits.json" with { type: "json" };
import {
  ANKLE, BALL, bone, fromVector, HEEL, LEG, mul, newPlaced, newPose, place, reach, rest, turn,
  type Bone, type Placed, type Pose, type Quat, type Vec,
} from "./skeleton.ts";

// Walking and running at any speed. The body's swing comes from averaged CMU motion capture curves (THIRD_PARTY.md).
// Feet are placed by rule: while a foot carries weight, the part of the sole that touches does not move over the ground.

type Gait = { speed: number; stride: number; turn: number[][]; pelvis: number[][]; foot: number[][] };
const table = data as { keys: string[]; harmonics: number; gaits: Record<"walk" | "brisk" | "jog" | "run", Gait> };
const gaits = [table.gaits.walk, table.gaits.brisk, table.gaits.jog, table.gaits.run];
const keys = table.keys.map((name) => bone[name as Bone]);
/** Share of the cycle a foot carries weight, how far the hips sink from standing, and the pitch the recording calls flat. */
const stances = [0.62, 0.6, 0.38, 0.34];
const sinks = [0.026, 0.04, 0.075, 0.085];
const flats = [-0.33, -0.27, -0.39, -0.43];

const mod = (x: number) => x - Math.floor(x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };

/** Which two recorded gaits a speed falls between, and how much of the swing to use below the slowest and above the fastest. */
function band(speed: number) {
  const v = Math.max(0, speed);
  if (v <= gaits[0].speed) return { i: 0, t: 0, size: Math.pow(v / gaits[0].speed, 0.6), over: 0 };
  for (let i = 0; i < 3; i++) if (v <= gaits[i + 1].speed) return { i, t: (v - gaits[i].speed) / (gaits[i + 1].speed - gaits[i].speed), size: 1, over: 0 };
  return { i: 2, t: 1, size: 1, over: Math.min(1, (v - gaits[3].speed) / 2) };
}

// Beyond the fastest recording, let steps lengthen a little after contact
// duration reaches its minimum. This keeps sprint cadence below 235 steps/min.
const sprint = (speed: number, most: number) => Math.min(most, Math.max(0, speed - gaits[3].speed));

/** Metres covered by one full cycle, two steps. */
export function strideAt(speed: number) {
  const { i, t, size } = band(speed);
  return Math.max(0.35, lerp(gaits[i].stride, gaits[i + 1].stride, t) * size) + sprint(speed, 3.4) * 0.43;
}
export function stanceAt(speed: number) {
  const { i, t, size } = band(speed);
  return lerp(stances[i], stances[i + 1], t) + (1 - size) * 0.1 - sprint(speed, 3) * 0.0375;
}

const wave = (rows: number[][], phase: number, k: number, still: number) => {
  let v = rows[0][k];
  for (let h = 1; h <= table.harmonics; h++) {
    const a = h * phase * Math.PI * 2;
    v += still * (rows[h * 2 - 1][k] * Math.cos(a) + rows[h * 2][k] * Math.sin(a));
  }
  return v;
};
const track = (rows: number[][], phase: number, k: number) => {
  const x = mod(phase) * rows.length, i = Math.floor(x);
  return lerp(rows[i][k], rows[(i + 1) % rows.length][k], x - i);
};

/** Ankle against a sole that lies flat at 0, for a foot pitched toe up (above 0) about its heel or heel up about its ball. */
export function roll(pitch: number): [ahead: number, up: number] {
  const c = Math.cos(pitch), s = Math.sin(pitch);
  return pitch > 0 ? [HEEL * c - ANKLE * s - HEEL, HEEL * s + ANKLE * c] : [BALL - BALL * c - ANKLE * s, -BALL * s + ANKLE * c];
}

export type Step = { down: boolean; /** Ankle ahead of the hips' even motion. */ ahead: number; /** The same for the sole laid flat. Even through a stance. */ flat: number; up: number; pitch: number; toes: number; part: number };

/** One foot at `phase`, where 0 is its heel strike. Level ground, seen from a body moving at an even speed. */
export function footAt(phase: number, speed: number): Step {
  const { i, t, size, over } = band(speed);
  const p = mod(phase), stride = strideAt(speed), stance = stanceAt(speed);
  // Recorded phases are stretched so the recorded lift-off meets ours.
  const own = lerp(stances[i], stances[i + 1], t);
  const q = p < stance ? (p / stance) * own : own + ((p - stance) / (1 - stance)) * (1 - own);
  const read = (k: number, at = q) => lerp(track(gaits[i].foot, at, k), track(gaits[i + 1].foot, at, k), t);
  const flat = lerp(flats[i], flats[i + 1], t);
  const tilt = (at: number) => {
    const v = (read(3, at) - flat) * size;
    // Settle the small wobble of a planted foot to truly flat.
    return Math.sign(v) * Math.max(0, Math.abs(v) - 0.05);
  };
  // Runners land nearly flat. The foot sits a little ahead of the hips at strike.
  const front = stride * stance * lerp([0.5, 0.49, 0.38, 0.36][i], [0.5, 0.49, 0.38, 0.36][i + 1], t);
  const pitch = tilt(q);
  if (p < stance) {
    const [a, u] = roll(pitch);
    return { down: true, ahead: front - stride * p + a, flat: front - stride * p, up: u, pitch, toes: Math.max(0, Math.min(0.85, -pitch)), part: p / stance };
  }
  const part = (p - stance) / (1 - stance);
  const scale = stride / lerp(gaits[i].stride, gaits[i + 1].stride, t);
  const [offA, offU] = roll(tilt(own - 1e-4)), [onA, onU] = roll(tilt(0));
  const from = [front - stride * stance + offA, offU], to = [front + onA, onU];
  const raw = (at: number) => [read(0, at) * scale, read(1, at) * size * (1 + over * 0.25)];
  const a = raw(own), b = raw(0.99999), here = raw(q), w = ease(part);
  const ahead = here[0] + lerp(from[0] - a[0], to[0] - b[0], w);
  let up = here[1] + lerp(from[1] - a[1], to[1] - b[1], w);
  // The sole's lowest point clears the ground through the swing.
  const low = pitch > 0 ? HEEL * Math.sin(pitch) + ANKLE * Math.cos(pitch) : (BALL + 0.07) * -Math.sin(pitch) + ANKLE * Math.cos(pitch);
  up = Math.max(up, low * Math.min(1, 0.82 + part) + 0.014 * Math.sin(part * Math.PI));
  return { down: false, ahead, flat: ahead, up, pitch, toes: Math.max(0, Math.min(0.85, -tilt(own - 1e-4))) * (1 - ease(part * 3)), part };
}

/** Half the gap between the feet. */
export const footGap = (speed: number) => lerp(0.085, 0.045, Math.min(1, speed / 4));

/**
 * How far the upper body has gone from walking to running, and from a jog's swing to a run's. The legs change over
 * quickly because they must. The arms and shoulders take a wider range of speeds, so a burst into a run does not whip them.
 */
const style = (speed: number) => ({ running: ease((speed - gaits[1].speed) / 2.1), fast: ease((speed - gaits[2].speed) / 2.2) });
/** Turn of the hips, against the shoulders, that a run adds at each heel strike. */
const COUNTER = 0.075;
/** Share of the shoulders' turn that the neck and head take back out, to keep the eyes ahead. */
const STEADY = 0.6;

/** The swing of trunk, head and arms at `phase`, where 0 is the left heel strike. Leaves the legs alone. */
export function trunkAt(phase: number, speed: number, pose: Pose, arms = 1) {
  const { i, t, size, over } = band(speed);
  const { running, fast } = style(speed);
  const drive = running * (0.55 + 0.45 * over) * arms;
  const swing = Math.cos(2 * Math.PI * phase);
  const walk = (1 - running) * size * arms;
  // Up to a brisk walk the recordings follow the legs. Beyond it they follow the upper body's own, slower change.
  const mixed = (read: (gait: Gait) => number) => i === 0 ? lerp(read(gaits[0]), read(gaits[1]), t)
    : lerp(read(gaits[1]), lerp(read(gaits[2]), read(gaits[3]), fast), running);
  const get = (k: number, still = size) => mixed((gait) => wave(gait.turn, phase, k, still));
  const counter = running * COUNTER * swing;
  let shoulders = 0;
  for (let n = 0; n < keys.length; n++) {
    const b = keys[n], arm = n > 4;
    let x = get(n * 3, arm ? size * arms : size), y = get(n * 3 + 1, arm ? size * arms : size), z = get(n * 3 + 2, arm ? size * arms : size);
    // Marker offsets in the recordings bend every neck the same wrong way, so only the movement is kept there.
    if (b === bone.neck) x += -mixed((gait) => gait.turn[0][n * 3]) - 0.1;
    if (b === bone.head) x += -mixed((gait) => gait.turn[0][n * 3]) + 0.1 + over * 0.08;
    if (b === bone.pelvis) x = x * 0.7 - over * 0.05;
    if (b === bone.spine) x -= over * 0.06;
    // Hips turn against the shoulders. The spine and chest give the turn back, so the shoulders keep their recorded swing.
    if (b === bone.pelvis) y -= counter;
    if (b === bone.spine || b === bone.chest) y += counter / 2;
    if (b === bone.pelvis || b === bone.spine || b === bone.chest) shoulders += y - mixed((gait) => gait.turn[0][n * 3 + 1]);
    if (b === bone.neck || b === bone.head) y -= shoulders * STEADY / 2;
    pose.turns[b] = fromVector(x, y, z);
    // Drive the elbow back at same-side heel strike, then lift the hand on recovery.
    if (b === bone.armL || b === bone.armR) {
      const side = b === bone.armL ? -1 : 1;
      // Clear the hips on the backswing and let the wrist trail the shoulder.
      const pitch = -0.17 + running * (0.1 + over * 0.02) + side * swing * (drive * 0.31 + walk * 0.055);
      const away = side * walk * (0.04 - side * swing * 0.018);
      pose.turns[b] = mul(mul(turn(0, 0, 1, away), turn(1, 0, 0, pitch)), pose.turns[b]);
    }
    if (b === bone.foreL || b === bone.foreR) {
      const side = b === bone.foreL ? -1 : 1;
      // Open at the back, then tuck through the low point. The rest arm is 35° off vertical.
      const back = Math.max(0, -side * swing);
      const bend = drive * (0.23 - 0.32 * back * back) + walk * (0.055 + side * 0.045 * Math.sin(2 * Math.PI * phase));
      pose.turns[b] = mul(turn(0.82, side * 0.57, 0, bend), pose.turns[b]);
    }
  }
  pose.pelvis[0] = lerp(wave(gaits[i].pelvis, phase, 0, size), wave(gaits[i + 1].pelvis, phase, 0, size), t) * 0.8;
  const lift = lerp(wave(gaits[i].pelvis, phase, 1, size) - gaits[i].pelvis[0][1], wave(gaits[i + 1].pelvis, phase, 1, size) - gaits[i + 1].pelvis[0][1], t);
  pose.pelvis[1] = rest[1] - lerp(sinks[i], sinks[i + 1], t) * (0.35 + 0.65 * size) - over * 0.02 + lift;
  pose.pelvis[2] = rest[2] - lerp(wave(gaits[i].pelvis, phase, 2, size), wave(gaits[i + 1].pelvis, phase, 2, size), t);
}

/** Loose hands: fingers a little curled. */
export function looseHands(pose: Pose, curl = 0.4) {
  for (const s of [-1, 1]) {
    const f = s < 0 ? bone.fingersL : bone.fingersR, h = s < 0 ? bone.thumbL : bone.thumbR;
    // Fingers close toward the palm, which faces the thigh.
    pose.turns[f] = turn(0, 0, 1, -s * curl);
    pose.turns[h] = turn(0, 1, 0, -s * curl * 0.35);
  }
}

/** World turn of a foot: heading `yaw`, toes out by `out`, pitched toe up by `pitch`, tipped by `bank`. */
export function footTurn(yaw: number, pitch: number, bank = 0): Quat {
  return mul(turn(0, 1, 0, yaw), mul(turn(1, 0, 0, pitch), turn(0, 0, 1, bank)));
}

/** Set both legs to reach their ankles. The hips drop just enough if a leg is too short. */
export function standOn(pose: Pose, placed: Placed, ankles: [Vec, Vec], turns: [Quat, Quat], toes: [number, number], poles: [Vec, Vec]) {
  place(pose, placed);
  // Lower the hips until both feet can be reached.
  let drop = 0;
  for (const [k, thigh] of [bone.thighL, bone.thighR].entries()) {
    const h = placed.at[thigh], a = ankles[k];
    const flat = Math.hypot(a[0] - h[0], a[2] - h[2]);
    const tall = Math.sqrt(Math.max(0, (LEG * 0.994) ** 2 - flat * flat));
    drop = Math.max(drop, h[1] - a[1] - tall);
  }
  if (drop > 0) {
    pose.pelvis[1] -= drop;
    for (const p of placed.at) p[1] -= drop;
  }
  for (const [k, thigh] of [bone.thighL, bone.thighR].entries()) {
    reach(pose, placed, thigh, ankles[k], poles[k], turns[k]);
    pose.turns[thigh + 3] = turn(1, 0, 0, toes[k]);
  }
  place(pose, placed, bone.thighL);
  return drop;
}

const scratch = newPlaced();
/**
 * Soften the player's idle arms and give walking or running a less locked upper body.
 * Hips, legs and the pack stay as they were, so foot planting and bag swing do not change.
 */
export function easePlayer(pose: Pose, speed: number) {
  const still = 1 - ease(Math.max(0, speed) / 0.95);
  const moving = 1 - still;
  const run = ease((speed - 2.4) / 1.6);
  if (still > 0.001) {
    // Open the arms off the jacket, carry the hands a little forward, and keep a soft elbow.
    for (const s of [-1, 1] as const) {
      const clav = s < 0 ? bone.clavL : bone.clavR, arm = clav + 1, fore = clav + 2;
      pose.turns[clav] = mul(turn(0, 0, 1, -s * 0.035 * still), pose.turns[clav]);
      pose.turns[arm] = mul(mul(turn(0, 0, 1, s * 0.07 * still), turn(1, 0, 0, 0.08 * still)), pose.turns[arm]);
      pose.turns[fore] = mul(turn(0.82, s * 0.57, 0, 0.1 * still), pose.turns[fore]);
    }
    pose.turns[bone.spine] = mul(turn(1, 0, 0, 0.016 * still), pose.turns[bone.spine]);
  }
  if (moving > 0.001) {
    const placed = place(pose, scratch);
    const swing = Math.tanh((placed.at[bone.handL][2] - placed.at[bone.handR][2]) / 0.52);
    const walk = moving * (1 - run), drive = moving * run;
    for (const s of [-1, 1] as const) {
      const clav = s < 0 ? bone.clavL : bone.clavR, arm = clav + 1, fore = clav + 2;
      // Same-side heel strike already sends that hand back. Add a little more of that swing, and keep the elbow off the pack.
      const back = s < 0 ? swing : -swing;
      pose.turns[clav] = mul(mul(turn(0, 1, 0, -back * (walk * 0.03 + drive * 0.028)), turn(0, 0, 1, -s * 0.018 * moving)), pose.turns[clav]);
      pose.turns[arm] = mul(mul(turn(0, 0, 1, s * walk * 0.025), turn(1, 0, 0, -back * (walk * 0.065 + drive * 0.012))), pose.turns[arm]);
      pose.turns[fore] = mul(turn(0.82, s * 0.57, 0, walk * 0.035 + drive * 0.015), pose.turns[fore]);
    }
    // Chest follows the shoulders a little. The neck and head take most of that turn back so the view stays quiet.
    const twist = swing * (walk * 0.028 + drive * 0.024);
    pose.turns[bone.chest] = mul(turn(0, 1, 0, twist), pose.turns[bone.chest]);
    pose.turns[bone.neck] = mul(turn(0, 1, 0, -twist * 0.45), pose.turns[bone.neck]);
    pose.turns[bone.head] = mul(turn(0, 1, 0, -twist * 0.4), pose.turns[bone.head]);
  }
}

/** A whole walking or running figure on level ground, moving toward -z while it stays at the origin. For clips baked ahead. */
export function gaitPose(phase: number, speed: number, { arms = 1, pose = newPose() } = {}): Pose {
  trunkAt(phase, speed, pose, arms);
  looseHands(pose, lerp(0.42, 0.9, ease((speed - 2) / 1.5)));
  const ankles: Vec[] = [], turns: Quat[] = [], toes: number[] = [];
  for (const s of [-1, 1]) {
    const f = footAt(phase + (s > 0 ? 0.5 : 0), speed);
    ankles.push([s * footGap(speed), f.up, -f.ahead + rest[bone.footL * 3 + 2]]);
    turns.push(footTurn(-s * 0.1, f.pitch));
    toes.push(f.toes);
  }
  standOn(pose, scratch, ankles as [Vec, Vec], turns as [Quat, Quat], toes as [number, number], [[-0.12, 0, -1], [0.12, 0, -1]]);
  return pose;
}
