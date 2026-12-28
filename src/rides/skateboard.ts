import { advance, landingPoint } from "../motion.ts";
import { along, type Edge } from "./edges.ts";
import type { RideInput, RideWorld } from "./hoverboard.ts";

export const skate = { cruise: 6.2, fast: 9, axle: 0.206, wheel: 0.029, deck: 0.092 };
/**
 * `flips` and `spins` are whole turns about the length of the deck and half turns about its middle. `gap` is how far
 * the shoes leave it, as a share of the room a flip needs: none in an ollie, where the board stays against the soles.
 */
export const tricks = {
  kickflip: { name: "Kickflip", flips: 1, spins: 0, flight: 0.72, points: 100, pace: 0, gap: 1 },
  ollie: { name: "Ollie", flips: 0, spins: 0, flight: 0.72, points: 50, pace: 0, gap: 0 },
  heelflip: { name: "Heelflip", flips: -1, spins: 0, flight: 0.72, points: 100, pace: 0, gap: 1 },
  shove: { name: "Shove-it", flips: 0, spins: 1, flight: 0.72, points: 120, pace: 0, gap: 0.55 },
  tre: { name: "360 flip", flips: 1, spins: 2, flight: 0.8, points: 250, pace: 3.5, gap: 1 },
} as const;
export type Trick = keyof typeof tricks;
export type SkateInput = RideInput & { /** Hold the nose up. `go` then shifts the weight. */ manual?: boolean };

/** The physics always runs at this step, whatever the frame rate. */
const STEP = 1 / 120;
/** The part of the flight in which a second press catches the board. */
const CATCH = [0.74, 0.97] as const;
/** Seconds of plain rolling that end a line of tricks. */
const LINK = 1.6;
const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};
const ease = (rate: number) => 1 - Math.exp(-rate * STEP);
const soft = { steer: ease(9), lead: ease(14), load: ease(12), brake: ease(14), foot: 1 - ease(30), manual: ease(13), slope: ease(9) };
/** How quickly the knees give back a bump, in 1/s. */
const SPRING = 9;
/** Pull of the ground in flight, in m/s2. A pop that lasts 0.72 s goes 0.68 m up, and the hardest one 1.15 m. */
const FALL = 10.5, HARDEST = 4.9;
/** Seconds of lying down after a bail, and the speed lost at once against a wall that makes one. */
export const BAIL = 1.35;
const CRASH = 5.5;
export type SkateWorld = RideWorld & {
  pavedAt?: (x: number, z: number) => number;
  /** What can be ground, and the walls without the low things a board can fly over. */
  edges?: { around(x: number, z: number): readonly Edge[] };
  tall?: RideWorld["rings"];
};

const resting = () => ({
  speed: 0, pitch: 0, lean: 0, steer: 0, roll: 0, push: 0, sweep: 0, brake: 0, braking: false,
  airborne: false, airTime: 0, flip: 0, pop: 0, tuck: 0, impact: 0,
  /** Turn of the board under the feet in flight, and -1 while it rolls tail first. */
  spin: 0, facing: 1,
  /** Shoulders that turn before the board does, and 0 to 1 for the force of the carve. */
  lead: 0, load: 0,
  /** Shoes off the deck from 0 to 1, then the signed flick of the front foot and scoop of the back one. */
  clear: 0, kick: 0, scoop: 0,
  /** Metres the ground has risen under the board that the body has not followed yet, and the slope the body feels. */
  bump: 0, slope: 0,
  /** Shake of an uncaught landing, in radians. */
  wobble: 0,
  /** 0 to 1 for a raised nose, its angle, and the balance from -1 (nose drops) to 1 (falls back). */
  manual: 0, tilt: 0, balance: 0, balancing: false,
  /** On a rail: 0 to 1 as the body settles on it, and 0 to 1 for a deck that lies across it. */
  grinding: false, grind: 0, slide: 0,
  /** Seconds since a fall, 0 on the board. */
  bail: 0,
});

export function createSkateboard(world: SkateWorld, tell: (words: string) => void = () => {}) {
  // `s` is the simulation. `state` is what is shown, between its last two steps.
  const s = { x: 0, y: 0, z: 0, yaw: 0, ...resting() };
  const before = { ...s }, state = { ...s };
  type Amount = { [K in keyof typeof s]: (typeof s)[K] extends number ? K : never }[keyof typeof s];
  const amounts = (Object.keys(s) as (keyof typeof s)[]).filter((key): key is Amount => typeof s[key] === "number");
  const p = { x: 0, z: 0 }, velocity = { x: 0, z: 0 }, wish = { x: 0, z: 0 };
  let owed = 0, stride = 0, landed = Infinity, leaning = 0, ground = 0, giving = 0;
  let trick: Trick = "kickflip", caught: boolean | undefined, weight = 1, shake = 0;
  // A manual: how fast the balance moves, its length, and what must be let go first.
  let sway = 0, held = 0, side = 1, spent = false, armed = false, first = 0;
  // The flight: where it left the ground, how fast it went up, the length of a hop on the level, and the edge it is meant for.
  let from = 0, up = 0, lasts = 0.72, aim: Edge | undefined, dropped = false;
  // The edge under the board, the metres along it, the way it is ridden and how far it has been ridden.
  let edge: Edge | undefined, at = 0, way = 1, ridden = 0, across = false, falls = 0;
  const over = world.tall && { ...world, rings: world.tall };
  const line = { points: 0, count: 0, idle: 0, done: new Set<Trick>() };
  let best = 0;

  function clearLine() {
    line.points = line.count = line.idle = 0;
    line.done.clear();
  }
  function score(words: string, points: number) {
    line.points += points;
    line.count++;
    line.idle = 0;
    tell(`${words} +${points}${line.count > 1 ? `, line ×${line.count}` : ""}`);
  }
  function endLine() {
    const total = line.points * line.count;
    if (line.count > 1) tell(`${total > best ? "Best line" : "Line"}: ${total} points`);
    best = Math.max(best, total);
    clearLine();
  }

  function surface() {
    const dx = Math.sin(s.yaw) * skate.axle, dz = Math.cos(s.yaw) * skate.axle;
    const nose = world.elevationAt(s.x - dx, s.z - dz);
    const tail = world.elevationAt(s.x + dx, s.z + dz);
    s.pitch = Math.atan2(nose - tail, 2 * skate.axle);
    return Math.max((nose + tail) / 2, world.elevationAt(s.x, s.z));
  }
  function place(x: number, z: number, yaw: number) {
    Object.assign(s, resting(), landingPoint(x, z, world), { yaw });
    owed = stride = leaning = giving = shake = sway = held = 0;
    landed = Infinity;
    spent = false;
    clearLine();
    s.y = ground = surface();
    s.slope = s.pitch;
    Object.assign(before, s);
    Object.assign(state, s);
  }

  /** Pop a trick. In the air, any trick key is the one try at catching the board. */
  function hop(next: Trick = "kickflip") {
    if (s.airborne) {
      const t = s.airTime / tricks[trick].flight;
      caught ??= t >= CATCH[0] && t <= CATCH[1];
      return;
    }
    if (s.speed < tricks[next].pace) return tell(`Roll faster for a ${tricks[next].name}`);
    if (s.bail) return;
    if (s.balancing) setDown();
    const off = s.grinding;
    if (off) leave();
    trick = next;
    launch(tricks[next].flight, off ? 0 : Math.tan(s.pitch) * s.speed);
    caught = undefined;
    s.airborne = state.airborne = true;
    s.braking = state.braking = false;
    stride = 0;
  }
  /** Leave the ground or a rail for a hop that would last `flight` seconds on the level. */
  function launch(flight: number, climb: number) {
    from = s.y;
    lasts = flight;
    up = (FALL * flight) / 2;
    aim = undefined;
    dropped = false;
    // Pop harder for a rail straight ahead, as somebody who has seen it would.
    const dx = -Math.sin(s.yaw), dz = -Math.cos(s.yaw);
    for (let t = 0.14; t < 0.8 && !aim && s.speed > 1.5; t += 0.04) {
      const x = s.x + dx * s.speed * t, z = s.z + dz * s.speed * t;
      for (const e of world.edges?.around(x, z) ?? []) {
        const { s: far, side: beside, y } = along(e, x, z), need = (y - from + 0.07) / t + (FALL / 2) * t;
        if (e === edge || far < 0 || far > e.long || Math.abs(beside) > 0.35 || y < from - 2.5 || need > HARDEST || need < 0) continue;
        aim = e;
        if (need > up) lasts = (2 * (up = need)) / FALL;
        break;
      }
    }
    up += climb;
    edge = undefined;
  }
  /** Meet a rail from above with the wheels down. */
  function catchEdge(sink: number) {
    if (sink < -0.7) return;
    for (const e of world.edges?.around(s.x, s.z) ?? []) {
      const { s: far, side: beside, y, ux, uz } = along(e, s.x, s.z);
      if (e === edge || far < 0 || far > e.long || Math.abs(beside) > 0.2 || s.y > y + 0.05 || s.y < y - 0.12) continue;
      const cos = -Math.sin(s.yaw) * ux - Math.cos(s.yaw) * uz;
      if (s.speed * Math.max(0.55, Math.abs(cos)) < 1.3) continue;
      // The deck has to be round before it lands on anything.
      if (s.airTime / lasts < 0.7 && (tricks[trick].flips || tricks[trick].spins)) return bail();
      edge = e;
      at = far;
      way = cos < 0 ? -1 : 1;
      across = Math.abs(cos) < 0.8;
      s.speed *= Math.max(0.55, Math.abs(cos));
      if (!dropped) land(true);
      s.airborne = false;
      s.grinding = true;
      side = -side;
      s.balance = 0.1 * side;
      sway = ridden = held = 0;
      return;
    }
  }
  function leave() {
    s.grinding = false;
    score(`${across ? "Boardslide" : "50-50"} ${ridden.toFixed(1)} m`, 50 + Math.round(ridden * 3) * 10);
  }
  function bail() {
    s.airborne = s.grinding = s.balancing = s.braking = false;
    s.airTime = s.flip = s.pop = s.spin = 0;
    before.airTime = before.flip = before.pop = before.spin = 0;
    s.bail = STEP;
    edge = aim = undefined;
    stride = 0;
    clearLine();
    tell(["Slammed", "Walk it off", "The ground wins", "Nobody saw that"][falls++ % 4]);
  }
  /** Slide along the edge, faster downhill, and keep upright with A and D. */
  function grind(e: Edge, steer: number) {
    const { ux, uz } = along(e, s.x, s.z), slope = ((e.by - e.ay) / e.long) * way;
    s.speed = Math.min(11, s.speed - ((e.round ? 0.7 : 1.5) + 6.5 * slope) * STEP);
    at += way * s.speed * STEP;
    ridden += s.speed * STEP;
    held += STEP;
    s.x = e.ax + ux * at;
    s.z = e.az + uz * at;
    s.y = ground = e.ay + (e.by - e.ay) * Math.max(0, Math.min(1, at / e.long));
    const turn = Math.atan2(-ux * way, -uz * way) - s.yaw;
    s.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * soft.load;
    s.pitch = Math.atan(slope);
    sway += ((3.4 + 0.8 * held) * s.balance - 1.1 * sway + 7.5 * steer) * STEP;
    s.balance += sway * STEP;
    if (Math.abs(s.balance) >= 1) return bail();
    if (at > 0 && at < e.long && s.speed > 0.6) return;
    leave();
    trick = "ollie";
    launch(0.24, slope * s.speed);
    dropped = true;
    edge = e;
    s.airborne = true;
  }

  function land(onRail = false) {
    const { name, spins, points, flips } = tricks[trick];
    if (dropped) {
      s.airborne = dropped = false;
      s.airTime = before.airTime = landed = 0;
      weight = 0.5;
      return;
    }
    const clean = !!caught;
    if (spins % 2) s.facing = -s.facing;
    s.airborne = false;
    s.airTime = s.flip = s.pop = s.spin = 0;
    // A whole turn looks like none, so do not blend back through it.
    before.airTime = before.flip = before.pop = before.spin = 0;
    landed = 0;
    weight = onRail ? 0.45 : clean ? 0.72 : 1;
    // A board that spins and flips at once must be caught.
    const loose = !clean && !onRail && !!spins && !!flips;
    shake = loose ? 0.16 : 0;
    if (loose) s.speed *= 0.85;
    const again = line.done.has(trick);
    line.done.add(trick);
    score(clean ? `Clean ${name[0].toLowerCase()}${name.slice(1)}` : loose ? `Sketchy ${name}` : name, points * (clean ? 1.5 : 1) * (again ? 0.5 : 1));
  }

  function setDown() {
    s.balancing = false;
    if (held > 0.6) score(`Manual ${held.toFixed(1)} s`, Math.round(held * 8) * 10);
  }
  function balance(go: number, manual: boolean, most: number) {
    if (!manual) spent = false;
    if (!s.balancing) {
      if (!manual || spent || s.speed < 1.5 || s.speed > most) return;
      s.balancing = true;
      side = -side;
      s.balance = 0.16 * side;
      sway = held = stride = 0;
      // The push or brake that led into it is not a shift of weight.
      armed = false;
      first = go;
    }
    if (!manual || s.speed < 0.8 || s.speed > most) {
      spent = manual;
      return setDown();
    }
    armed ||= go !== first || go === 0;
    held += STEP;
    // An upside-down pendulum: it falls the way it leans until the rider shifts.
    sway += (5 * s.balance - 1.2 * sway - (armed ? 7 * go : 0)) * STEP;
    s.balance += sway * STEP;
    if (Math.abs(s.balance) < 1) return;
    const back = s.balance > 0;
    s.balancing = false;
    spent = true;
    s.speed *= back ? 0.55 : 0.85;
    landed = 0;
    weight = 0.7;
    shake = 0.1;
    clearLine();
    tell(back ? "Fell back, tap W sooner" : "Nose dropped, tap S sooner");
  }

  /** Whether everything low about here is under the wheels. */
  function clears() {
    for (const e of world.edges?.around(s.x, s.z) ?? []) {
      const { s: far, side: beside, y } = along(e, s.x, s.z);
      if (far > -0.4 && far < e.long + 0.4 && Math.abs(beside) < 0.45 && s.y < y - 0.12) return false;
    }
    return s.y > ground + 0.05;
  }
  /** Drift onto the line of the rail that the pop was meant for. */
  function reach(e: Edge) {
    const { s: far, side: beside, ux, uz } = along(e, s.x, s.z);
    if (far < -3 || far > e.long || Math.abs(-Math.sin(s.yaw) * ux - Math.cos(s.yaw) * uz) < 0.8) return;
    const move = Math.max(-1.4 * STEP, Math.min(1.4 * STEP, beside));
    s.x += uz * move;
    s.z -= ux * move;
  }
  function step({ go, steer, fast, manual = false, most = Infinity }: SkateInput) {
    // Knees absorb the landing over the first tenth of a second, then extend.
    landed += STEP;
    s.impact = weight * smooth(landed / 0.095) * smooth((0.42 - landed) / 0.325);
    s.wobble = landed < 1.2 ? shake * Math.sin(21 * landed) * Math.exp(-4.5 * landed) * smooth((1.2 - landed) / 0.3) : 0;
    s.grind += (Number(s.grinding) - s.grind) * soft.lead;
    s.slide += (Number(s.grinding && across) - s.slide) * soft.lead;
    if (s.airborne && aim) reach(aim);
    s.lead += (-steer - s.steer - s.lead) * soft.lead;
    s.steer += (-steer - s.steer) * soft.steer;
    let force = 0;
    if (s.bail) {
      s.speed = Math.max(0, s.speed - 5.5 * STEP);
      if ((s.bail += STEP) > BAIL) s.bail = s.speed = before.bail = 0;
    } else if (s.grinding) grind(edge!, steer);
    else if (!s.airborne) {
      balance(go, manual, most);
      if (s.balancing) go = 0;
      const paved = (world.pavedAt?.(s.x, s.z) ?? 1) > -0.1;
      const top = paved ? fast ? skate.fast : skate.cruise : 3;
      s.braking = go < 0 || s.speed > most;
      if (!s.balancing && (stride || (!s.braking && go > 0 && s.speed < top - 0.25 && landed > 0.18))) {
        stride += STEP / (fast ? 0.55 : 0.72);
        if (stride >= 1) stride = 0;
      }
      // Reach forward, plant, drive backwards, then lift the foot onto the tail.
      const push = smooth(stride / 0.32) * smooth((1 - stride) / 0.33);
      s.push = s.balancing ? s.push * soft.foot : push;
      const drive = smooth((stride - 0.28) / 0.44);
      s.sweep = (2 * drive - 1) * s.push;
      if (s.braking) s.speed = Math.max(go < 0 ? 0 : most, s.speed - 9 * STEP);
      else {
        const thrust = 4 * drive * (1 - drive);
        if (go > 0 && s.speed < top) s.speed = Math.min(top, most, s.speed + (2 * s.push + 16 * thrust) * STEP);
        const drag = (paved ? 0.52 : 2.3 + Math.max(0, s.speed - top)) + 0.014 * s.speed ** 2 + 0.48 * s.steer ** 2;
        if (s.speed > 0) s.speed = Math.max(0, Math.min(11, s.speed - (drag + 5 * Math.sin(s.pitch)) * STEP));
      }
      // Limit curvature at walking pace and lateral acceleration at speed.
      // A planted foot can also pivot the nose away from a dead stop at a wall.
      const pivot = go > 0 && !s.braking ? 2.15 * s.push : 0;
      const turn = s.steer * (1 - 0.4 * s.manual) * Math.min(Math.max(pivot, 0.8 * s.speed), 2.15, 6.5 / Math.max(1, s.speed));
      s.yaw += turn * STEP;
      force = turn * s.speed;
      if (line.count && !s.balancing && (line.idle += STEP) > LINK) endLine();
    }
    // The body falls into a carve and swings slightly past upright out of it. In the air it levels.
    leaning += (120 * (Math.atan(force / 9.81) * 0.68 - s.lean) - 16 * leaning) * STEP;
    s.lean += leaning * STEP;
    s.load += (Math.min(1, Math.abs(force) / 6.5) - s.load) * soft.load;
    s.manual += (Number(s.balancing) - s.manual) * soft.manual;
    s.tilt = s.manual * (0.23 + 0.07 * s.balance);
    s.brake += ((s.braking ? smooth(s.speed / 1.2) : 0) - s.brake) * soft.brake;
    const dx = -Math.sin(s.yaw), dz = -Math.cos(s.yaw);
    const vx = dx * s.speed, vz = dz * s.speed;
    velocity.x = wish.x = vx;
    velocity.z = wish.z = vz;
    p.x = s.x;
    p.z = s.z;
    if (s.grinding) return void (s.roll -= s.speed * STEP / skate.wheel * 0.2);
    advance(p, velocity, wish, STEP, over && s.airborne && clears() ? over : world);
    s.x = p.x;
    s.z = p.z;
    // Preserve momentum exactly on a clear run, including during a flip.
    if (velocity.x !== vx || velocity.z !== vz)
      s.speed = Math.max(0, velocity.x * dx + velocity.z * dz);
    if (Math.hypot(vx, vz) - s.speed > CRASH && !s.bail) bail();
    s.roll -= s.speed * STEP / skate.wheel;
    s.y = surface();
    // The body keeps its height and tilt over a bump, then follows. On a steady slope the knees feel nothing.
    const rise = s.y - ground;
    ground = s.y;
    giving += SPRING * (2 * rise + (SPRING * s.bump - 2 * giving) * STEP);
    s.bump += rise - giving * STEP;
    s.slope += (s.pitch - s.slope) * soft.slope;
    if (s.airborne) {
      const { flips, spins, gap } = tricks[trick];
      s.push *= soft.foot;
      s.sweep *= soft.foot;
      s.airTime += STEP;
      const t = Math.min(1, s.airTime / lasts);
      // Pop the nose, flick, then catch the grip tape before touchdown.
      const high = from + s.airTime * (up - (FALL / 2) * s.airTime), low = s.y;
      s.y = Math.max(low, high);
      s.pop = (dropped ? 0.06 : 0.32) * smooth(t / 0.14) * smooth((0.42 - t) / 0.28);
      const flick = smooth((t - 0.16) / 0.62);
      s.flip = 2 * Math.PI * flips * flick;
      s.spin = Math.PI * spins * flick;
      s.tuck = smooth(t / 0.23) * smooth((0.94 - t) / 0.26);
      s.clear = gap * s.tuck;
      const snap = smooth((t - 0.06) / 0.14) * smooth((0.48 - t) / 0.24);
      s.kick = Math.sign(flips) * snap;
      s.scoop = Math.sign(spins) * snap;
      catchEdge(FALL * s.airTime - up);
      // Down when the ground comes up to the wheels: later off a drop, sooner up a bank.
      if (s.airborne && t > 0.45 && high <= low + 1e-6) {
        const fall = FALL * s.airTime - up;
        land();
        weight = Math.min(1.25, weight * Math.max(1, fall / 4.2));
      }
    }
  }
  function update(dt: number, input: SkateInput) {
    owed += dt;
    // Step just past the present and show the moment between, so nothing lags or judders.
    while (owed > 1e-9) {
      Object.assign(before, s);
      step(input);
      owed -= STEP;
    }
    if (Math.abs(owed) < 1e-9) owed = 0;
    const back = -owed / STEP;
    Object.assign(state, s);
    if (back) for (const key of amounts) if (key !== "facing") state[key] += (before[key] - s[key]) * back;
  }
  return {
    state, place, hop, update,
    /** The trick in the air now, for other players. */
    get trick() { return s.airborne && !dropped ? trick : undefined; },
    /** The line so far: its points, the tricks in it, and what the rail or the manual under the wheels adds. */
    get line() { return { points: line.points, count: line.count, live: s.grinding ? 50 + Math.round(ridden * 3) * 10 : s.balancing ? Math.round(held * 8) * 10 : 0 }; },
  };
}
export type SkateState = ReturnType<typeof createSkateboard>["state"];
