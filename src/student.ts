import { Group } from "three";
import { createCast } from "./people/cast.ts";
import { footAt, footGap, footTurn, looseHands, roll, standOn, stanceAt, strideAt, trunkAt } from "./people/gait.ts";
import { player } from "./people/look.ts";
import { shape, stand } from "./people/postures.ts";
import { ANKLE, blend, bone, copyPose, mul, newPlaced, newPose, rest, turn, type Pose, type Quat, type Vec } from "./people/skeleton.ts";

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => { const c = clamp(t, 0, 1); return c * c * (3 - 2 * c); };
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const HIP = rest[bone.footL * 3 + 2];

type Foot = {
  side: -1 | 1;
  /** Where the flat sole stands in the world, and the way it points. */
  x: number; z: number; y: number; yaw: number;
  mode: "down" | "swing" | "step";
  /** For a small step on the spot: where it began and how far along it is. */
  from: { x: number; z: number; y: number; yaw: number };
  time: number;
  /** What the swing still has to make up from where the foot really left the ground. */
  slack: { x: number; z: number; y: number };
  /** Metres ahead of the even stride the next landing moves, so the sole lies on one tread. */
  shift: number;
};

/**
 * The player. `grade` is the height of the ground. Move and turn `group`, then call `animate` each frame. A foot that carries
 * weight is fixed to its spot in the world, so it neither slides nor sinks on turns and banks.
 *
 * On stairs `grade` is usually a smooth slope while the drawn treads are level. Give `treads`, the height of the drawn tread at a
 * place (or null where there is no stair), and each foot lands flat on one. Without it feet follow the slope and can sit up to
 * a riser too high or low.
 */
export function createStudent(grade: (x: number, z: number) => number, treads: (x: number, z: number) => number | null = () => null) {
  const group = new Group();
  group.name = "student";
  const cast = createCast({ capacity: 1, builds: ["you"], details: [0] });
  cast.dress(0, player);
  cast.show([[[0]]]);
  group.add(cast.group);

  const feet: Foot[] = ([-1, 1] as const).map((side) => ({ side, x: 0, z: 0, y: 0, yaw: 0, mode: "down", from: { x: 0, z: 0, y: 0, yaw: 0 }, time: 0, slack: { x: 0, z: 0, y: 0 }, shift: 0 }));
  const pose = newPose(), placed = newPlaced();
  let phase = 0, time = 0, facing = 0, pace = 0, moving = false, landed = 9, launch = 0, high = 0, bank = 0, climb = 0, stairs = 0, dip = 0, look = 0, gaze = 0;
  // The pack hangs from the shoulders and lags behind the body.
  const pack = { tip: 0, tipSpeed: 0, roll: 0, rollSpeed: 0, height: 0, rise: 0 };
  let held: ((seconds: number) => Pose) | null = null, holding = 0, holdTime = 0, holdRate = 1 / 0.35, lastHeld: Pose | null = null;
  const last = group.position.clone();

  function spot(foot: Foot, ahead: number, aside: number) {
    const c = Math.cos(facing), s = Math.sin(facing);
    return { x: group.position.x + aside * c - ahead * s, z: group.position.z - aside * s - ahead * c };
  }
  const restSpot = (foot: Foot) => spot(foot, foot.side < 0 ? 0.045 : -0.02, foot.side * 0.112);
  function plant(foot: Foot, at: { x: number; z: number }, yaw = facing) {
    foot.x = at.x; foot.z = at.z; foot.yaw = yaw;
    foot.y = under(at.x, at.z);
    foot.mode = "down";
  }
  /** What the sole rests on. */
  const under = (x: number, z: number) => treads(x, z) ?? grade(x, z) + 0.03 * stairs;
  /** How far to move a landing along the way ahead, so heel and toe share a tread. */
  function settle(at: { x: number; z: number }) {
    const c = Math.cos(facing), s = Math.sin(facing);
    const step = (d: number) => treads(at.x - s * d, at.z - c * d);
    if (step(-0.07) === null && step(0.17) === null) return 0;
    const level = (d: number) => step(d) ?? grade(at.x - s * d, at.z - c * d);
    for (let i = 0; i <= 12; i++) {
      const d = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.03, a = level(d - 0.07), b = level(d + 0.05), e = level(d + 0.17);
      if (Math.abs(a - b) + Math.abs(b - e) < 0.03) return d;
    }
    return 0;
  }
  function reset() {
    facing = group.rotation.y;
    phase = pace = bank = climb = stairs = 0;
    moving = false;
    for (const foot of feet) plant(foot, restSpot(foot));
  }

  function animate(dt: number, speed: number, jumpHeight = 0) {
    const dx = group.position.x - last.x, dz = group.position.z - last.z;
    const moved = Math.hypot(dx, dz), sudden = moved > 1 || time === 0;
    last.copy(group.position);
    time += dt;
    if (sudden) reset();
    const floor = group.position.y - jumpHeight, air = jumpHeight > 0;
    if (air && high === 0) launch = 0;
    if (air) launch += dt;
    if (!air && high > 0) { landed = 0; for (const foot of feet) plant(foot, spot(foot, foot.side * -0.06 * clamp(pace, 0, 2), foot.side * 0.1)); }
    high = jumpHeight;
    landed += dt;

    // Heading follows the way the body really moves. Standing still, it stays.
    const go = speed > 0.12 && moved > 1e-4 && !sudden;
    const heading = go ? Math.atan2(-dx, -dz) : facing, off = wrap(heading - facing);
    const turned = off * (1 - Math.exp(-dt * 11));
    if (!sudden) facing = wrap(facing + turned);
    bank += (clamp((dt > 0 ? turned / dt : 0) * Math.min(speed, 4) * 0.03, -0.2, 0.2) - bank) * (1 - Math.exp(-dt * 8));
    pace += (speed - pace) * (1 - Math.exp(-dt * (speed > pace ? 9 : 12)));
    const v = Math.max(pace, 0.5);
    if (go && !moving) {
      // Begin with the right foot, whichever way the feet stand.
      phase = stanceAt(v) - 0.5 - 0.02;
      moving = true;
    } else if (!go && moving && speed < 0.12) {
      moving = false;
      for (const foot of feet) if (foot.mode === "swing") startStep(foot);
    }
    if (moving && !air) phase = (phase + moved / strideAt(v)) % 1;

    const cos = Math.cos(facing), sin = Math.sin(facing);
    const reachAhead = 0.42;
    const rise = (grade(group.position.x - sin * reachAhead, group.position.z - cos * reachAhead) - grade(group.position.x + sin * reachAhead, group.position.z + cos * reachAhead)) / (2 * reachAhead);
    climb += (clamp(rise, -0.8, 0.8) - climb) * (1 - Math.exp(-dt * 9));
    // Anything steeper than a ramp is a stair, where the foot lands flat.
    const ramp = Math.abs(climb) < 0.17 ? climb : 0;
    stairs = clamp((Math.abs(climb) - 0.17) * 6, 0, 1);

    // Trunk, head and arms
    const still = stand(time, { look: 0 });
    trunkAt(phase, v, pose);
    looseHands(pose, lerp(0.42, 0.95, clamp((v - 2) / 1.5, 0, 1)));
    const amount = ease(pace / 0.95);
    blend(still, pose, amount, pose);
    const glance = moving ? clamp(off * 0.5, -0.5, 0.5) : clamp(wrap(group.rotation.y - facing), -0.75, 0.75);
    // The eyes get there before the head. Left alone they wander a little.
    gaze += ((moving ? 0 : Math.sin(time * 0.37) * 0.35) - glance * 1.6 - gaze) * (1 - Math.exp(-dt * 12));
    cast.mind(0, clamp(gaze, -1, 1), 0);
    look += (glance - look) * (1 - Math.exp(-dt * 5));
    pose.turns[bone.neck] = mul(turn(0, 1, 0, look * 0.45), pose.turns[bone.neck]);
    pose.turns[bone.head] = mul(turn(0, 1, 0, look * 0.55), pose.turns[bone.head]);
    pose.turns[bone.pelvis] = mul(turn(0, 0, 1, bank * 0.6), pose.turns[bone.pelvis]);
    pose.turns[bone.spine] = mul(mul(turn(1, 0, 0, -clamp(climb, -0.35, 0.7) * 0.32 * amount), turn(0, 0, 1, bank * 0.4)), pose.turns[bone.spine]);
    const squash = landed < 0.42 ? Math.sin(Math.PI * Math.pow(landed / 0.42, 0.6)) : 0;
    pose.pelvis[1] -= squash * 0.115;
    pose.turns[bone.spine] = mul(turn(1, 0, 0, -squash * 0.16), pose.turns[bone.spine]);

    // Feet
    const ankles: Vec[] = [], turns: Quat[] = [], toes: number[] = [];
    let low = 0, above = 0;
    for (const foot of feet) {
      const f = footAt(phase + (foot.side > 0 ? 0.5 : 0), v);
      let x: number, z: number, y: number, yaw: number, pitch = 0, up = ANKLE, toe = 0;
      if (moving) {
        if (f.down) {
          if (foot.mode !== "down") {
            plant(foot, spot(foot, f.flat + foot.shift, foot.side * footGap(v)));
            foot.shift = 0;
          }
          // Sharp turns drag a planted foot too far away. Let it go early.
          const far = Math.hypot(foot.x - group.position.x, foot.z - group.position.z);
          if (far > 0.85) plant(foot, spot(foot, f.flat, foot.side * footGap(v)));
          const [a, u] = roll(f.pitch);
          foot.yaw += wrap(facing - foot.yaw) * (f.part > 0.65 ? 1 - Math.exp(-dt * 10) : 0);
          x = foot.x - Math.sin(foot.yaw) * a; z = foot.z - Math.cos(foot.yaw) * a;
          y = foot.y; yaw = foot.yaw; pitch = f.pitch; up = u; toe = f.toes;
        } else {
          const at = spot(foot, f.ahead, foot.side * footGap(v));
          const lift = 0.13 * stairs * Math.sin(Math.PI * Math.min(1, f.part * 1.15));
          if (foot.mode !== "swing") {
            const [a] = roll(f.pitch);
            foot.slack = { x: foot.x - Math.sin(foot.yaw) * a - at.x, z: foot.z - Math.cos(foot.yaw) * a - at.z, y: foot.y };
            foot.mode = "swing";
          }
          // Where it will land, if the body keeps on as it goes.
          const next = spot(foot, footAt(0, v).flat + (1 - f.part) * (1 - stanceAt(v)) * strideAt(v), foot.side * footGap(v));
          if (f.part < 0.6) foot.shift = settle(next);
          const push = foot.shift * ease(f.part);
          const left = 1 - ease(f.part * 1.05);
          x = at.x + foot.slack.x * left - sin * push; z = at.z + foot.slack.z * left - cos * push;
          foot.x = x; foot.z = z; foot.yaw += wrap(facing - foot.yaw) * (1 - Math.exp(-dt * 14));
          // Up early and down late, so the sole clears the edges between.
          const goal = under(next.x - sin * foot.shift, next.z - cos * foot.shift), way = stairs > 0.5 ? goal - foot.slack.y : 0;
          const line = lerp(foot.slack.y, goal, ease(way < 0 ? (f.part - 0.25) / 0.75 : f.part * (1 + 0.35 * stairs)));
          y = Math.max(line, grade(x, z) - 0.02 * stairs) + lift;
          foot.y = y; yaw = foot.yaw; pitch = f.pitch * (1 - 0.6 * stairs); up = f.up; toe = f.toes;
        }
      } else {
        const want = restSpot(foot), other = feet[foot.side < 0 ? 1 : 0];
        if (foot.mode === "swing") startStep(foot);
        if (foot.mode === "down" && other.mode === "down" && !air) {
          const away = Math.hypot(want.x - foot.x, want.z - foot.z), twist = Math.abs(wrap(facing - foot.yaw));
          const worse = away + twist * 0.2 >= Math.hypot(restSpot(other).x - other.x, restSpot(other).z - other.z) + Math.abs(wrap(facing - other.yaw)) * 0.2 - 1e-6;
          if ((away > 0.055 || twist > 0.45) && worse) startStep(foot);
        }
        if (foot.mode === "step") {
          foot.time += dt / 0.3;
          const t = ease(foot.time), raised = Math.sin(Math.PI * clamp(foot.time, 0, 1));
          x = lerp(foot.from.x, want.x, t); z = lerp(foot.from.z, want.z, t);
          y = lerp(foot.from.y, under(want.x, want.z), t) + 0.055 * raised;
          yaw = foot.from.yaw + wrap(facing - foot.from.yaw) * t;
          pitch = -0.3 * raised * (1 - t);
          foot.x = x; foot.z = z; foot.y = y; foot.yaw = yaw;
          if (foot.time >= 1) plant(foot, want);
        } else { foot.y += (under(foot.x, foot.z) - foot.y) * (1 - Math.exp(-dt * 12)); x = foot.x; z = foot.z; y = foot.y; yaw = foot.yaw; }
        up = pitch ? roll(pitch)[1] : ANKLE;
      }
      // Into the figure's own frame: it stands at the group's place and faces `facing`.
      const wx = x - group.position.x, wz = z - group.position.z, ground = y - floor;
      ankles.push([wx * cos - wz * sin, ground + up, wx * sin + wz * cos + HIP]);
      const lean = foot.mode === "down" ? ramp : ramp * 0.5;
      turns.push(footTurn(wrap(yaw - facing) - foot.side * (moving ? 0.1 : 0.15), pitch + Math.atan(lean)));
      toes.push(toe);
      low = Math.min(low, ground);
      if (foot.mode === "down") above = Math.max(above, foot.y - grade(foot.x, foot.z));
    }
    // On stairs the hips settle toward the lower foot.
    dip += (low * 0.35 + clamp(above, 0, 0.18) * 0.6 * stairs - dip) * (1 - Math.exp(-dt * 10));
    pose.pelvis[1] += dip;
    if (air) leap(pose, jumpHeight);
    if (!air) standOn(pose, placed, ankles as [Vec, Vec], turns as [Quat, Quat], toes as [number, number], [[-0.13, 0, -1], [0.13, 0, -1]]);
    swingPack(dt, amount, sudden);

    let shown = pose;
    if (held || holding > 0) {
      holding = clamp(holding + (held ? dt : -dt) * holdRate, 0, 1);
      if (held) { holdTime += dt; lastHeld = held(holdTime); }
      if (lastHeld && holding > 0) shown = blend(pose, lastHeld, ease(holding));
      shown.turns[bone.bag] = pose.turns[bone.bag];
    }
    cast.stand(0, 0, 0, 0, held ? 0 : wrap(facing - group.rotation.y) * (1 - ease(holding)));
    cast.pose(0, shown, sudden);
    cast.touch();
    last.copy(group.position);
  }

  function startStep(foot: Foot) {
    foot.from = { x: foot.x, z: foot.z, y: foot.y, yaw: foot.yaw };
    foot.time = 0;
    foot.mode = "step";
  }

  /** In the air: push off, gather the knees, then reach for the ground. A running jump keeps one leg ahead of the other. */
  function leap(into: Pose, height: number) {
    const t = clamp(launch / 0.72, 0, 1), run = clamp(pace / 3, 0, 1), up = ease(t / 0.3) * (1 - ease((t - 0.62) / 0.38));
    const near = Math.min(height, 0.1);
    const jump = shape({
      hips: [0, 0.9 - near * 0.2, 0], pelvis: [0.1 + 0.12 * run, 0, 0], trunk: [0.1 + 0.18 * up + 0.08 * run, 0.12 * run, 0], head: [-0.08, -0.08 * run, 0],
      feet: [
        { x: -0.1, z: 0.05 + 0.3 * run * (1 - up * 0.4), y: 0.2 * up + 0.22 * run * up - near * (1 - t) * 0.6, pitch: -0.75 * (1 - ease((t - 0.7) / 0.3)) },
        { x: 0.1, z: -0.06 - 0.26 * run, y: 0.24 * up - near * (1 - t) * 0.5, pitch: lerp(-0.7, 0.05, ease((t - 0.25) / 0.5)) },
      ],
      hands: [{ swing: 0.35 + 0.35 * up + 0.3 * run, out: 0.35 + 0.25 * up, bend: 0.8 }, { swing: 0.25 * up - 0.35 * run, out: 0.35 + 0.25 * up, bend: 0.8 }],
    });
    blend(copyPose(into), jump, ease(launch / 0.09), into);
  }

  function swingPack(dt: number, amount: number, sudden: boolean) {
    const height = pose.pelvis[1];
    if (sudden || dt <= 0) { pack.height = height; pack.rise = pack.tipSpeed = pack.rollSpeed = 0; return; }
    const rise = (height - pack.height) / dt, jolt = clamp((rise - pack.rise) / dt, -40, 40);
    pack.height = height; pack.rise = rise;
    const steps = Math.ceil(dt / 0.008), h = dt / steps;
    for (let i = 0; i < steps; i++) {
      pack.tipSpeed += (-190 * (pack.tip + 0.012) - 15 * pack.tipSpeed - jolt * 0.55 * amount) * h;
      pack.tip = clamp(pack.tip + pack.tipSpeed * h, -0.13, 0.012);
      pack.rollSpeed += (-150 * pack.roll - 12 * pack.rollSpeed + Math.sin(phase * Math.PI * 2) * 6 * amount) * h;
      pack.roll = clamp(pack.roll + pack.rollSpeed * h, -0.07, 0.07);
    }
    pose.turns[bone.bag] = mul(turn(1, 0, 0, pack.tip), turn(0, 0, 1, pack.roll));
  }

  reset();
  return {
    group,
    animate,
    /**
     * Take a held pose, such as `() => hoverboard({ steer })` from src/people/postures.ts, and keep asking for it each frame.
     * The figure then faces the group's own -z. `null` lets go. The change takes `seconds`.
     */
    hold(next: ((seconds: number) => Pose) | null, seconds = 0.35) {
      if (next && !held) holdTime = 0;
      held = next;
      holdRate = 1 / Math.max(0.01, seconds);
    },
    /** For checks: where each foot is and whether it carries weight. */
    feet: () => feet.map(({ x, y, z, mode }) => ({ x, y, z, down: mode === "down" })),
  };
}
