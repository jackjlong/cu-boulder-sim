import type { Group } from "three";
import { easePlayer, footAt, footGap, footTurn, looseHands, roll, standOn, stanceAt, strideAt, trunkAt } from "./people/gait.ts";
import { flightSeconds, jumpPose } from "./people/jumpPose.ts";
import { stand } from "./people/postures.ts";
import { ANKLE, BALL, HEEL, LEG, blend, bone, copyPose, mul, newPlaced, newPose, turn, type Quat, type Vec } from "./people/skeleton.ts";

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => { const c = clamp(t, 0, 1); return c * c * (3 - 2 * c); };
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));


type Foot = {
  side: -1 | 1;
  /** Where the flat sole stands in the world, and the way it points. */
  x: number; z: number; y: number; yaw: number;
  mode: "down" | "swing" | "step" | "release";
  /** Slope of the ground along the sole, as an angle. It only changes off the ground, so a planted sole never tips. */
  lean: number;
  /** For a small step on the spot: where it began and how far along it is. */
  from: { x: number; z: number; y: number; yaw: number; lean: number };
  time: number;
  /** What the swing still has to make up from where the foot really left the ground. */
  slack: { x: number; z: number; y: number };
  /** A step that catches a foot already in the air keeps its speed instead of lifting off anew. */
  caught: boolean;
  /** Where the foot last was in its cycle, and how far through its swing. */
  phase: number; part: number;
  /** How much further out than a bent leg reaches it was when it left the ground. */
  over: number;
  /** Toes turned out by this much. It only changes off the ground. */
  out: number;
  /** The pitch, toe bend and ankle height last shown, and what is left to fade after the gait changes. */
  pitch: number; toe: number; lift: number;
  fade: { pitch: number; toe: number; lift: number };
};

/** `roll` on sloping ground: the ankle against the point of the slope the flat sole stands on. */
function rollOn(pitch: number, lean: number): [ahead: number, up: number] {
  if (lean === 0) return roll(pitch);
  const pivot = pitch > 0 ? -HEEL : BALL, tip = pitch + lean;
  return [
    pivot * (Math.cos(lean) - Math.cos(tip)) - ANKLE * Math.sin(tip),
    pivot * (Math.sin(lean) - Math.sin(tip)) + ANKLE * Math.cos(tip),
  ];
}

/** Player motion independent of the renderer. The pose is reused on the next frame. */
export function createStride(group: Group, grade: (x: number, z: number) => number, treads: (x: number, z: number) => number | null) {
  const feet: Foot[] = ([-1, 1] as const).map((side) => ({ side, x: 0, z: 0, y: 0, yaw: 0, lean: 0, mode: "down", from: { x: 0, z: 0, y: 0, yaw: 0, lean: 0 }, time: 0, slack: { x: 0, z: 0, y: 0 }, caught: false, phase: 0, part: 0, over: 0, out: 0.15, pitch: 0, toe: 0, lift: ANKLE, fade: { pitch: 0, toe: 0, lift: 0 } }));
  const pose = newPose(), takeoff = newPose(), placed = newPlaced();
  let upperPace = 0;
  let phase = 0, time = 0, facing = 0, pace = 0, moving = false, landed = 9, launch = 0, high = 0, bank = 0, climb = 0, stairs = 0, dip = 0, sink = 0, look = 0, gaze = 0;
  // The pack hangs from the shoulders and lags behind the body.
  const pack = { tip: 0, tipSpeed: 0, roll: 0, rollSpeed: 0, height: 0, rise: 0 };
  const last = group.position.clone();

  function spot(ahead: number, aside: number) {
    const c = Math.cos(facing), s = Math.sin(facing);
    return { x: group.position.x + aside * c - ahead * s, z: group.position.z - aside * s - ahead * c };
  }
  const restSpot = (foot: Foot) => settle(spot(foot.side < 0 ? 0.045 : -0.02, foot.side * 0.112));
  function plant(foot: Foot, at: { x: number; z: number }, yaw = facing) {
    foot.x = at.x; foot.z = at.z; foot.yaw = yaw;
    foot.y = under(at.x, at.z);
    foot.lean = slope(foot, at);
    foot.mode = "down";
  }
  /** Forget how the foot was held, after a teleport or a flight. */
  function level(foot: Foot) {
    foot.pitch = foot.toe = foot.fade.pitch = foot.fade.toe = foot.fade.lift = 0;
    foot.lift = foot.y + ANKLE;
  }
  /** Move no faster than a leg can swing, so a sharp turn never throws a foot across the body. */
  function toward(foot: Foot, at: { x: number; z: number }, most: number) {
    const x = at.x - foot.x, z = at.z - foot.z, far = Math.hypot(x, z);
    return far <= most ? at : { x: foot.x + x * most / far, z: foot.z + z * most / far };
  }
  /** How high above the floor a straight leg lets the hips stand over a planted foot. */
  function hipsOver(foot: { x: number; z: number; y: number }, floor: number) {
    const far = Math.hypot(foot.x - group.position.x, foot.z - group.position.z);
    return foot.y - floor + ANKLE + Math.sqrt(Math.max(0, LEG ** 2 - far ** 2));
  }
  /** Turn toward the heading, no faster than a leg can swivel. */
  const swivel = (foot: Foot, share: number, dt: number) => foot.yaw + clamp(wrap(facing - foot.yaw) * share, -20 * dt, 20 * dt);
  const under = (x: number, z: number) => treads(x, z) ?? grade(x, z);
  /** The angle of the ground from heel to ball. Treads are level, and an edge steeper than a hillside is not a slope. */
  function slope(foot: Foot, at: { x: number; z: number }, yaw = foot.yaw) {
    const direction = yaw - foot.side * foot.out, sin = Math.sin(direction), cos = Math.cos(direction);
    const ends = [-HEEL, BALL].map((d) => ({ x: at.x - sin * d, z: at.z - cos * d }));
    if ([at, ...ends].some(({ x, z }) => treads(x, z) !== null)) return 0;
    const steep = (grade(ends[1].x, ends[1].z) - grade(ends[0].x, ends[0].z)) / (HEEL + BALL);
    return Math.abs(steep) > 0.5 ? 0 : Math.atan(clamp(steep, -0.3, 0.3));
  }
  /** Search outwards from the predicted ankle for the closest level shoe length. */
  function settle(at: { x: number; z: number }) {
    const c = Math.cos(facing), s = Math.sin(facing);
    const step = (d: number) => treads(at.x - s * d, at.z - c * d);
    const heel = HEEL + 0.005, toe = BALL + 0.075;
    if (step(-heel) === null && step(toe) === null) return at;
    const height = (d: number) => step(d) ?? grade(at.x - s * d, at.z - c * d);
    for (let i = 0; i <= 20; i++) {
      const d = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.02;
      if (Math.abs(height(d - heel) - height(d + toe)) < 0.01) return { x: at.x - s * d, z: at.z - c * d };
    }
    return at;
  }
  function reset() {
    facing = group.rotation.y;
    phase = pace = upperPace = bank = climb = stairs = dip = 0;
    landed = 9;
    launch = high = 0;
    moving = false;
    for (const foot of feet) { plant(foot, restSpot(foot)); level(foot); }
  }

  function animate(dt: number, speed: number, jumpHeight = 0) {
    const dx = group.position.x - last.x, dz = group.position.z - last.z;
    const moved = Math.hypot(dx, dz), sudden = moved > 1 || time === 0;
    last.copy(group.position);
    time += dt;
    if (sudden) reset();
    let touched = false;
    const floor = group.position.y - jumpHeight, air = jumpHeight > 0;
    if (air && high === 0) {
      copyPose(pose, takeoff);
      launch = 0;
    }
    if (air || high > 0) launch += dt;
    if (!air && high > 0) {
      landed = Math.max(0, launch - flightSeconds);
      for (const foot of feet) {
        plant(foot, settle(spot(foot.side * -0.06 * clamp(pace, 0, 2), foot.side * 0.1)));
        level(foot);
      }
      touched = true;
    } else if (!air) landed += dt;
    high = jumpHeight;

    // Heading follows the way the body really moves. Standing still, it stays.
    const go = speed > 0.12 && moved > 1e-4 && !sudden;
    const heading = go ? Math.atan2(-dx, -dz) : facing, off = wrap(heading - facing);
    const turned = off * (1 - Math.exp(-dt * 11));
    if (!sudden) facing = wrap(facing + turned);
    bank += (clamp((dt > 0 ? turned / dt : 0) * Math.min(speed, 4) * 0.03, -0.2, 0.2) - bank) * (1 - Math.exp(-dt * 8));
    pace += (speed - pace) * (1 - Math.exp(-dt * (speed > pace ? 9 : 12)));
    const v = Math.max(pace, 0.5);
    const cos = Math.cos(facing), sin = Math.sin(facing);
    const reachAhead = 0.42;
    const rise = (grade(group.position.x - sin * reachAhead, group.position.z - cos * reachAhead) - grade(group.position.x + sin * reachAhead, group.position.z + cos * reachAhead)) / (2 * reachAhead);
    climb += (clamp(rise, -0.8, 0.8) - climb) * (1 - Math.exp(-dt * 9));
    // Anything steeper than a ramp is a stair.
    stairs = clamp((Math.abs(climb) - 0.17) * 6, 0, 1);

    // Shorter steps and earlier toe-off keep the trailing leg in reach on a flight.
    // A walk takes no more than two treads a step, and a jog lengthens from there.
    const long = strideAt(v), hurried = ease((v - 2.4) / 0.6);
    const scale = lerp(0.94, lerp(Math.min(0.76, 1.36 / long), 0.76, hurried), stairs), stride = long * scale;
    const recorded = stanceAt(v);
    const short = recorded * lerp(0.92, 0.79, ease((v - 2) / 0.8));
    // A walk keeps a foot on the flight at all times. Only a jog leaves it.
    const stance = lerp(recorded, Math.max(short, lerp(0.52, short, hurried)), stairs);
    const recordedFront = footAt(0, v).flat;
    // On descent, reach less far forward to avoid dropping onto a distant tread.
    const front = lerp(recordedFront * scale, stride * stance * (0.5 + climb * (climb < 0 ? 0.65 : 0.34)), stairs);
    const shifted = go !== moving && (go || !air);
    if (go && !moving) {
      phase = begin(off, stance, dx / moved, dz / moved);
      moving = true;
    } else if (!go && moving && !air) {
      moving = false;
    }
    // Steps follow the distance covered. Braking hard, the legs still finish the step they are in, rather than hang in the air.
    const braking = clamp((pace - speed) / 1.5, 0, 1);
    if (moving && !air) phase = (phase + Math.max(moved / stride, braking * 2 * dt)) % 1;
    // The cycle stood still in the air. Pick it up where the leading left foot now is, so that foot carries on
    // through its stance and the right one leaves from where it landed.
    if (touched && moving) phase = clamp((front - 0.06 * clamp(pace, 0, 2)) / stride, 0, stance * 0.9);

    // Trunk, head and arms
    const still = stand(time, { look: 0 });
    // The arms take a fraction of a second to catch up with a burst of acceleration.
    // Keep the feet on the distance-driven phase so the shoulders still oppose the legs.
    upperPace += (pace - upperPace) * (1 - Math.exp(-dt * 7));
    trunkAt(phase, Math.max(upperPace, 0.5), pose);
    looseHands(pose, lerp(0.42, 0.95, clamp((upperPace - 2) / 1.5, 0, 1)));
    const amount = ease(pace / 0.95);
    blend(still, pose, amount, pose);
    // Ease the base pose before jump recovery and mounted poses blend over it.
    easePlayer(pose, upperPace);
    const glance = moving ? clamp(off * 0.5, -0.5, 0.5) : clamp(wrap(group.rotation.y - facing), -0.75, 0.75);
    // The eyes get there before the head. Left alone they wander a little.
    gaze += ((moving ? 0 : Math.sin(time * 0.37) * 0.35) - glance * 1.6 - gaze) * (1 - Math.exp(-dt * 12));
    look += (glance - look) * (1 - Math.exp(-dt * 5));
    pose.turns[bone.neck] = mul(turn(0, 1, 0, look * 0.45), pose.turns[bone.neck]);
    pose.turns[bone.head] = mul(turn(0, 1, 0, look * 0.55), pose.turns[bone.head]);
    pose.turns[bone.pelvis] = mul(turn(0, 0, 1, bank * 0.6), pose.turns[bone.pelvis]);
    pose.turns[bone.spine] = mul(mul(turn(1, 0, 0, -clamp(climb, -0.35, 0.7) * 0.32 * amount), turn(0, 0, 1, bank * 0.4)), pose.turns[bone.spine]);

    // Feet
    const fading = Math.exp(-dt * 16), most = lerp(1.65 * v + 2.7, 2.2 * v + 2.5, stairs) * dt;
    const ankles: Vec[] = [], turns: Quat[] = [], toes: number[] = [];
    let low = 0, above = 0;
    for (const foot of feet) {
      const p = (phase + (foot.side > 0 ? 0.5 : 0) + 1) % 1;
      // Contact lengthens as the pace drops, which would put a foot in mid-swing back into the stance it has left,
      // or back where it took off. It only goes forward, and comes down once the cycle has passed heel strike.
      const swinging = foot.mode === "swing" && p >= foot.phase && !shifted && !touched;
      const part = Math.max(swinging ? foot.part : 0, (p - stance) / (1 - stance));
      foot.phase = p; foot.part = Math.max(0, part);
      const sample = p < stance && !swinging ? p / stance * recorded : recorded + foot.part * (1 - recorded);
      const f = footAt(sample, v);
      if (foot.mode !== "down") foot.out += (lerp(0.15, 0.1, amount) - foot.out) * (1 - fading);
      let x: number, z: number, y: number, yaw: number, pitch = 0, up = ANKLE, toe = 0;
      if (moving) {
        pitch = f.pitch * (1 - 0.75 * stairs);
        toe = Math.min(f.toes, Math.max(0, -pitch));
        [pitch, toe] = carry(foot, pitch, toe, shifted || touched, fading);
        let [a, u] = rollOn(pitch, foot.lean);
        // A pivot can carry the hips away from a locked heel before normal toe-off.
        // The further the body has turned over it, the sooner the foot comes away.
        const twisted = ease((Math.abs(wrap(facing - foot.yaw)) - 0.35) / 0.65) * (1 - stairs);
        const stretched = foot.mode === "down" && Math.hypot(foot.x - group.position.x, foot.z - group.position.z) > 0.61 + 0.12 * stairs - 0.15 * twisted;
        // Climbing away from a foot, or backing off a flight, can leave it too far below to stand on.
        const below = foot.mode === "down" && floor - foot.y > 0.02 && hipsOver(foot, floor) < 0.68;
        // Nor may a planted foot the body has left behind pull the hips far down.
        const aim = foot.yaw - foot.side * foot.out;
        const hung = foot.mode === "down" && foot.y - floor + u
          + Math.sqrt(Math.max(0, LEG ** 2 - Math.hypot(foot.x - Math.sin(aim) * a - group.position.x, foot.z - Math.cos(aim) * a - group.position.z) ** 2)) < lerp(0.76, 0.68, stairs);
        // Braking can also bring a swing down where the leg no longer reaches.
        const landing = f.down && foot.mode !== "down" && foot.mode !== "release" ? settle(toward(foot, spot(front - p * stride, foot.side * footGap(v)), most)) : null;
        const missed = landing !== null && hipsOver({ ...landing, y: under(landing.x, landing.z) }, floor) < 0.68;
        if (f.down && (stretched || below || hung || missed || foot.mode === "release")) {
          const at = spot(-0.32, foot.side * footGap(v));
          const t = 1 - Math.exp(-dt * 16);
          const drawn = toward(foot, { x: lerp(foot.x, at.x, t), z: lerp(foot.z, at.z, t) }, most);
          foot.x = drawn.x; foot.z = drawn.z;
          // Stay up on the toes, as the foot was on the ground.
          x = foot.x - Math.sin(aim) * a; z = foot.z - Math.cos(aim) * a;
          foot.y = y = lerp(foot.y, floor + 0.13, t);
          yaw = foot.yaw;
          up = u;
          foot.mode = "release";
        } else if (f.down) {
          // Subtract travel since contact, even when the frame straddled heel strike.
          if (landing) {
            plant(foot, landing, swivel(foot, 1, dt));
            [a, u] = rollOn(pitch, foot.lean);
          }
          const direction = foot.yaw - foot.side * foot.out;
          x = foot.x - Math.sin(direction) * a; z = foot.z - Math.cos(direction) * a;
          y = foot.y; yaw = foot.yaw; up = u;
        } else {
          const t = f.part, w = ease(t);
          let joined = 0;
          const next = spot(front + (1 - p) * stride, foot.side * footGap(v));
          const target = settle(next);
          // Retain the recorded recovery curve, matching the new takeoff and landing.
          const ahead = (f.ahead - roll(f.pitch)[0] - recordedFront + (1 - w) * recorded * strideAt(v)) * scale
            + front - (1 - w) * stance * stride;
          const at = spot(ahead, foot.side * footGap(v));
          if (foot.mode !== "swing") {
            foot.from = { x: foot.x, z: foot.z, y: foot.y, yaw: foot.yaw, lean: foot.lean };
            // A foot caught in the middle of a small step joins the swing part way.
            const left = Math.max(0.4, 1 - w);
            foot.slack = { x: (foot.x - at.x) / left, z: (foot.z - at.z) / left, y: 0 };
            // An ordinary toe-off already starts at the right height.
            if (foot.mode !== "down" || touched) joined = left;
            foot.mode = "swing";
          }
          const sx = at.x + foot.slack.x * (1 - w) + (target.x - next.x) * w;
          const sz = at.z + foot.slack.z * (1 - w) + (target.z - next.z) * w;
          // Do not sweep backwards into the riser behind the heel on descent.
          const swung = toward(foot, {
            x: lerp(sx, lerp(foot.from.x, target.x, w), stairs),
            z: lerp(sz, lerp(foot.from.z, target.z, w), stairs),
          }, most);
          foot.x = swung.x; foot.z = swung.z;
          foot.yaw = swivel(foot, 1 - Math.exp(-dt * 14), dt);
          yaw = foot.yaw;
          foot.lean = lerp(foot.from.lean, slope(foot, target), w);
          [a, u] = rollOn(pitch, foot.lean);
          const direction = yaw - foot.side * foot.out;
          x = foot.x - Math.sin(direction) * a; z = foot.z - Math.cos(direction) * a;
          const goal = under(target.x, target.z);
          // Follow the slope between risers, meeting the drawn heights at both ends.
          const arc = Math.sin(Math.PI * t);
          const line = lerp(foot.from.y, goal, w);
          const floorHere = grade(foot.x, foot.z);
          const path = Math.max(line, lerp(line, floorHere + 0.12, ease(arc * 2)));
          y = lerp(Math.max(line, floorHere), path, stairs) + 0.105 * stairs * arc;
          if (stairs > 0) {
            for (const d of [-HEEL, BALL + 0.07]) {
              const step = treads(foot.x - Math.sin(direction) * d, foot.z - Math.cos(direction) * d);
              if (step !== null) y = Math.max(y, step);
            }
          }
          // Keep the knee up over the last descending riser.
          y += stairs * clamp(-climb, 0, 0.5) * 0.17 * ease(t * 2) * ease((1 - t) * 5);
          up = u + Math.max(0, f.up - roll(f.pitch)[1]) * (1 - 0.5 * stairs);
          // Joining the swing part way, the foot starts from the height it already has.
          if (joined) foot.slack.y = (foot.lift - y - up) / joined;
          up += foot.slack.y * (1 - w);
          // Preserve swing clearance when a stop interrupts the recovery.
          foot.y = y + up - ANKLE;
        }
      } else {
        const want = restSpot(foot), other = feet[foot.side < 0 ? 1 : 0];
        if (foot.mode === "swing" || foot.mode === "release") startStep(foot);
        if (foot.mode === "down" && other.mode === "down" && !air) {
          const away = Math.hypot(want.x - foot.x, want.z - foot.z), twist = Math.abs(wrap(facing - foot.yaw));
          const worse = away + twist * 0.2 >= Math.hypot(restSpot(other).x - other.x, restSpot(other).z - other.z) + Math.abs(wrap(facing - other.yaw)) * 0.2 - 1e-6;
          if ((away > 0.055 || twist > 0.45) && worse) startStep(foot);
        }
        if (foot.mode === "step") {
          foot.time += dt / (foot.caught ? 0.26 : 0.3);
          const part = clamp(foot.time, 0, 1), t = foot.caught ? 1 - (1 - part) ** 2 : ease(part);
          const raised = Math.sin(Math.PI * part) * (foot.caught ? 0.4 : 1);
          x = lerp(foot.from.x, want.x, t); z = lerp(foot.from.z, want.z, t);
          y = lerp(foot.from.y, under(want.x, want.z), t) + 0.055 * raised;
          yaw = foot.from.yaw + wrap(facing - foot.from.yaw) * t;
          foot.lean = lerp(foot.from.lean, slope(foot, want, facing), t);
          pitch = -0.3 * raised * (1 - t);
          foot.x = x; foot.z = z; foot.y = y; foot.yaw = yaw;
          if (foot.time >= 1) plant(foot, want);
        } else { foot.y += (under(foot.x, foot.z) - foot.y) * (1 - Math.exp(-dt * 12)); x = foot.x; z = foot.z; y = foot.y; yaw = foot.yaw; }
        [pitch, toe] = carry(foot, pitch, toe, shifted, fading);
        // Let a raised heel down about the ball that is still on the ground.
        const [a, u] = rollOn(pitch, foot.lean), direction = yaw - foot.side * foot.out;
        x -= Math.sin(direction) * a; z -= Math.cos(direction) * a;
        up = u;
      }
      if (foot.mode === "down") foot.fade.lift = 0;
      else {
        if (shifted) foot.fade.lift = Math.max(0, foot.lift - y - up);
        else foot.fade.lift *= fading;
        up += foot.fade.lift;
      }
      foot.lift = y + up;
      // Into the figure's own frame: it stands at the group's place and faces `facing`.
      let wx = x - group.position.x, wz = z - group.position.z;
      const ground = y - floor;
      const radius = Math.hypot(wx, wz), reach = clamp(0.48 + (ground + up - ANKLE) * 0.8, 0.36, 0.68);
      // A foot leaves the ground from wherever it stood, then draws in to a bent leg's reach.
      if (foot.mode === "down") foot.over = Math.max(0, radius - reach);
      else {
        foot.over *= fading;
        if (radius > reach + foot.over) {
          const cut = (reach + foot.over) / radius - 1;
          // Keep the foot where it is drawn, so that it also lands from there.
          foot.x += wx * cut; foot.z += wz * cut;
          wx += wx * cut; wz += wz * cut;
        }
        // Only a foot that carries weight may pull the hips down.
        const raise = 0.72 - Math.sqrt(Math.max(0, LEG ** 2 - wx * wx - wz * wz)) - ground - up;
        if (raise > 0) { up += raise; foot.lift += raise; }
      }
      ankles.push([wx * cos - wz * sin, ground + up, wx * sin + wz * cos]);
      turns.push(footTurn(wrap(yaw - facing) - foot.side * foot.out, pitch + foot.lean));
      toes.push(toe);
      low = Math.min(low, ground);
      if (foot.mode === "down") above = Math.max(above, foot.y - grade(foot.x, foot.z));
    }
    // On stairs the hips settle toward the lower foot.
    dip += (low * 0.35 + clamp(above, 0, 0.18) * 0.6 * stairs - dip) * (1 - Math.exp(-dt * 10));
    pose.pelvis[1] += dip;
    jumpPose(pose, takeoff, air ? launch : flightSeconds + landed, pace);
    if (air || sudden) sink = 0;
    else {
      // Hips pulled down hard by a stretched leg come back up over a few frames.
      sink *= Math.exp(-dt * 14);
      pose.pelvis[1] -= sink;
      const drop = standOn(pose, placed, ankles as [Vec, Vec], turns as [Quat, Quat], toes as [number, number], [[-0.13, 0, -1], [0.13, 0, -1]]);
      sink = Math.max(sink, (sink + drop - 0.045) * (1 - stairs));
    }
    swingPack(dt, amount, sudden);

    return { pose, sudden, facing, gaze: clamp(gaze, -1, 1) };
  }

  /** The phase to set off at: finish a step already in the air, open toward a turn, or bring the rear foot through. */
  function begin(off: number, stance: number, dx: number, dz: number) {
    const [left, right] = feet;
    const caught = feet.filter((foot) => foot.mode === "step").sort((a, b) => a.time - b.time)[0];
    const along = (foot: Foot) => foot.x * dx + foot.z * dz;
    const first = caught ?? (Math.abs(off) > 0.5 ? (off > 0 ? left : right) : along(left) < along(right) - 0.02 ? left : right);
    const part = caught ? clamp(caught.time, 0, 1) * 0.5 : 0;
    return (stance + part * (1 - stance) + (first.side > 0 ? 0.5 : 0)) % 1;
  }

  /** Fade from the way the foot was held into the new gait, rather than snapping flat or onto the toes. */
  function carry(foot: Foot, pitch: number, toe: number, shifted: boolean, fading: number): [pitch: number, toe: number] {
    const { fade } = foot;
    if (shifted) { fade.pitch = foot.pitch - pitch; fade.toe = foot.toe - toe; }
    fade.pitch = Math.abs(fade.pitch) < 1e-4 ? 0 : fade.pitch * fading;
    fade.toe = Math.abs(fade.toe) < 1e-4 ? 0 : fade.toe * fading;
    foot.pitch = pitch + fade.pitch;
    foot.toe = Math.max(0, toe + fade.toe);
    return [foot.pitch, foot.toe];
  }

  function startStep(foot: Foot) {
    foot.caught = foot.mode !== "down";
    // Height of the sole's contact point, without the lift its pitch already gives the ankle.
    const y = foot.caught ? Math.max(under(foot.x, foot.z), foot.lift - roll(foot.pitch)[1]) : foot.y;
    foot.from = { x: foot.x, z: foot.z, y, yaw: foot.yaw, lean: foot.lean };
    foot.time = 0;
    foot.mode = "step";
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
    animate,
    get facing() { return facing; },
    /** Turn the body. The feet step round after it. */
    set facing(yaw: number) { facing = yaw; },
    /** For checks: where each foot is and whether it carries weight. */
    feet: () => feet.map(({ x, y, z, mode }) => ({ x, y, z, down: mode === "down" })),
  };
}
