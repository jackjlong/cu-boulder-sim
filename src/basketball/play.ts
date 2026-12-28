import type { Pose, Vec } from "../people/skeleton.ts";
import { blend, bone, copyPose } from "../people/skeleton.ts";
import { fly, foresee, inward, lay, outward, RIM, shoot, start, THREE, type Arena, type Flight, type Hit, type V } from "./ball.ts";
import { createDribble, DUNK, ease, JUMP, LAY, leap, moves, spun } from "./moves.ts";

// One player with one ball: dribbling, shooting and getting the ball back. No scene here, so a test can play.

/** Where the feet are, the way the body faces, and how fast it goes. */
export type Body = { x: number; y: number; z: number; yaw: number; vx: number; vz: number };
export type Kind = "shot" | "lay" | "dunk";
/** What happened, for the sounds, the score and the other players. */
export type News =
  | { type: "loose"; flight: Flight; arena: Arena; kind: Kind; points: 2 | 3; made: boolean; green: boolean; error: number }
  | { type: "scored" | "missed"; points: 2 | 3; clean: boolean; kind: Kind }
  | { type: "hit"; hit: Hit; at: V; arena: Arena }
  | { type: "dribble" | "caught" | "jump" | "land" | "slam" | "called" | "dropped" }
  | { type: "begun"; act: Act };

/** Half of the time in which a release counts as perfect. */
export const GREEN = 0.055;
/** The ball goes by itself this long after the key went down. */
export const LATEST = 0.8;
const TAP = 0.17;
const G = 9.81;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export type Act = {
  kind: Kind; arena: Arena; t: number; yaw: number;
  /** World speed on the ground and in the air. */
  run: readonly [number, number]; air: readonly [number, number];
  rise: number; points: 2 | 3; green: number;
  /** When the key came up, the error that gives, and whether the ball has gone. */
  let?: number; error?: number; gone: boolean;
  /** Seconds of a dunk since the hand let go of the ring, and how high it was. */
  hung: number; dropped?: number; top: number;
};

export function createPlayer(tell: (news: News) => void, { tall = () => 1, luck = Math.random, guest = false }: { tall?: () => number; luck?: () => number; guest?: boolean } = {}) {
  const dribble = createDribble();
  let has = true, act: Act | undefined, holding = false;
  let flight: Flight | undefined, flown: Extract<News, { type: "loose" }> | undefined;
  /** A ball on its way to the hands: from where, how long ago, how long it takes. */
  let pass: { from: V; t: number; takes: number } | undefined;
  /** Where the ball was in the world when a hand reached for it. */
  let reach: { from: V; t: number } | undefined;
  let facing = 0, turning = 0, ball: V = [0, -9, 0], spinning = 0;
  dribble.start();

  const where = (body: Body, p: Vec): V => {
    const [x, y, z] = spun(facing, p), k = tall();
    return [body.x + x * k, body.y + y * k, body.z + z * k];
  };

  /** Begin whatever suits the place and the speed. `look` is the way the player looks, 0 north. */
  function press(body: Body, arenas: readonly Arena[], look: number) {
    holding = true;
    if (act) return;
    if (!has) return call();
    let best: Arena | undefined, least = 19;
    for (const arena of arenas) {
      const { hoop } = arena, far = Math.hypot(hoop.x - body.x, hoop.z - body.z), off = wrap(Math.atan2(body.x - hoop.x, body.z - hoop.z) - look);
      const [, , z] = inward(hoop, [body.x, body.y, body.z]);
      const cost = far * (1 + 0.8 * (1 - Math.cos(off))) + (z < 0 ? 6 : 0);
      if (cost < least && Math.abs(body.y - hoop.floor) < 1.5) [best, least] = [arena, cost];
    }
    if (!best) return;
    const { hoop } = best, dx = hoop.x - body.x, dz = hoop.z - body.z, far = Math.hypot(dx, dz) || 1e-3, ux = dx / far, uz = dz / far;
    const closing = body.vx * ux + body.vz * uz, front = inward(hoop, [body.x, 0, body.z])[2] / far;
    const points = far > THREE ? 3 : 2, yaw = Math.atan2(-dx, -dz);
    const common = { arena: best, yaw, points, gone: false, hung: 0, top: 0 } as const;
    const kind: Kind = closing > 4.4 && far > 2 && far < 7.6 && front > 0.12 ? "dunk" : closing > 1.3 && far > 1.5 && far < 4.6 && front > -0.1 ? "lay" : "shot";
    if (kind === "shot") {
      const speed = Math.hypot(body.vx, body.vz), drift = Math.min(1, 1.1 / (speed || 1)) * 0.6;
      act = { ...common, kind, t: 0, run: [body.vx, body.vz], air: [body.vx * drift, body.vz * drift], rise: JUMP.rise, green: GREEN * (far > 7.6 ? 0.7 : 1) * (speed > 1 ? 0.75 : 1) };
    } else {
      const { from, reach: near } = kind === "dunk" ? DUNK : LAY, flies = kind === "dunk" ? DUNK.slam : LAY.go;
      // Run on to the place from which the leap ends at the ring. Too close for that, the leap goes higher and less far.
      const air = Math.min(kind === "dunk" ? 4.4 : 2.7, Math.max(0.3, (far - near) / (flies + 0.18))), run = Math.max(0, far - near - air * flies);
      const steps = Math.max(-from, run / closing), pace = run / steps;
      const rise = kind === "dunk" ? (RIM.y + 0.19 - 2.05 * tall() + hoop.floor - body.y + (G / 2) * flies ** 2) / flies : LAY.rise;
      act = { ...common, kind, points: 2, t: -steps, run: [ux * pace, uz * pace], air: [ux * air, uz * air], rise, green: 1 };
    }
    tell({ type: "begun", act });
  }
  function release() {
    holding = false;
    if (act?.kind === "shot" && act.let === undefined && !act.gone) act.let = act.t;
  }
  /** Have the ball thrown back. */
  function call() {
    if (has || act || pass || !flight?.result) return;
    pass = { from: [...ball], t: 0, takes: 0 };
    flight = undefined;
    tell({ type: "called" });
  }

  function let_go(a: Act, body: Body, from: V) {
    const { arena } = a, p = inward(arena.hoop, from), chance = luck() * 2 - 1;
    if (a.kind === "dunk") flight = start([0, Math.max(p[1], RIM.y + 0.14), 0], [0, -5.2, 0], [0, 0, -1], -4);
    else {
      // A tap leaves the timing to luck.
      if (a.kind === "lay") a.error = 0;
      else if (a.let !== undefined && a.let < TAP) a.error = chance * 0.16;
      else {
        const off = (a.let ?? LATEST) - JUMP.best;
        a.error = Math.sign(off) * clamp((Math.abs(off) - a.green) / 0.3, 0, 1);
      }
      flight = a.kind === "lay" ? lay(p, arena) : shoot(p, a.error, chance);
    }
    if (a.kind === "dunk") flight.home = inward(arena.hoop, [body.x, body.y, body.z]);
    flown = { type: "loose", flight, arena, kind: a.kind, points: a.points, made: foresee(flight, arena) === "made", green: a.kind === "shot" && a.error === 0, error: a.error ?? 0 };
    a.gone = true;
    has = false;
    tell(flown);
  }

  /** Height of the feet and speed of the body while a move has them, or nothing while the keys do. */
  function drive(dt: number) {
    if (!act || !dt) return act && { vx: 0, vz: 0, lift: act.top };
    const a = act;
    a.t += dt;
    const { t, kind } = a;
    if (kind === "shot") {
      const s = t - JUMP.up, off = s > 0 && s < (2 * a.rise) / G;
      if (off && s <= dt) tell({ type: "jump" });
      if (!off && s > 0 && a.top > 0) tell({ type: "land" });
      a.top = off ? leap(s, a.rise) : 0;
      const k = ease(t / JUMP.up), left = s > 0 && !off ? Math.exp(-(s - (2 * a.rise) / G) * 14) : 1;
      if (t >= JUMP.end) act = undefined;
      return { vx: (a.run[0] * (1 - k) + a.air[0] * k) * left, vz: (a.run[1] * (1 - k) + a.air[1] * k) * left, lift: a.top };
    }
    if (t < 0) return { vx: a.run[0], vz: a.run[1], lift: 0 };
    if (t <= dt) tell({ type: "jump" });
    if (kind === "lay") {
      const lands = (2 * a.rise) / G;
      if (t < lands) return { vx: a.air[0], vz: a.air[1], lift: (a.top = leap(t, a.rise)) };
      if (a.top) tell({ type: "land" });
      a.top = 0;
      if (t >= LAY.end) act = undefined;
      const left = Math.exp(-(t - lands) * 9);
      return { vx: a.air[0] * left, vz: a.air[1] * left, lift: 0 };
    }
    if (t < DUNK.slam) return { vx: a.air[0], vz: a.air[1], lift: (a.top = leap(t, a.rise)) };
    const s = t - DUNK.slam, hold = RIM.y - 1.99 * tall();
    if (a.dropped === undefined) {
      a.hung = s;
      a.top += (hold - a.top) * (1 - Math.exp(-dt * 12));
      if (!guest && s > DUNK.hang && (!holding || s > 1.5)) { a.dropped = 0; tell({ type: "dropped" }); }
      // News of the drop can get lost.
      if (guest && s > 2) a.dropped = 0;
      return { vx: 0, vz: 0, lift: a.top };
    }
    const was = a.dropped, lands = Math.sqrt((2 * a.top) / G);
    a.dropped += dt;
    if (was < lands && a.dropped >= lands) tell({ type: "land" });
    if (a.dropped >= lands + DUNK.end) act = undefined;
    return { vx: 0, vz: 0, lift: Math.max(0, a.top - (G / 2) * a.dropped ** 2) };
  }

  /** Pose the body over its walk and put the ball in its place. The ball flies on here too. */
  function animate(walk: Pose, body: Body, dt: number): Pose {
    const base = copyPose(walk);
    const now = act ? act.yaw : body.yaw, speed = Math.hypot(body.vx, body.vz), old: V = [...ball];
    turning += ((dt ? wrap(now - facing) / dt : 0) - turning) * (1 - Math.exp(-dt * 10));
    facing = act ? facing + wrap(now - facing) * (1 - Math.exp(-dt * 13)) : now;
    let pose = base, held: Vec | undefined;
    if (has) {
      held = dribble.step(base, dt, speed, act ? 0 : turning);
      if (dribble.struck && !act) tell({ type: "dribble" });
    }
    if (act) {
      const a = act, { t, kind } = a, from = kind === "shot" ? 0 : kind === "lay" ? LAY.from : DUNK.from;
      if (t >= from) {
        const lands = Math.sqrt((2 * a.top) / G);
        const k = kind === "shot" ? moves.shot(t) : kind === "lay" ? moves.lay(t) : t < DUNK.slam ? moves.fly(t)
          : a.dropped === undefined ? { pose: moves.hanging(a.hung, spun(0, [0.03, (RIM.y - a.top) / tall(), -DUNK.reach + RIM.r])), ball: undefined }
          : { pose: moves.down(a.dropped - lands), ball: undefined }.pose;
        const shown = "ball" in k ? k : { pose: k as Pose, ball: undefined };
        const left = kind === "shot" ? JUMP.end - t : kind === "lay" ? LAY.end - t : a.dropped === undefined ? 1 : lands + DUNK.end - a.dropped;
        const w = Math.min(ease((t - from) / 0.14), ease(left / 0.22));
        pose = w < 1 ? blend(base, shown.pose, w) : shown.pose;
        if (a.dropped !== undefined && a.dropped < 0.12) pose = blend(moves.hanging(a.hung, [0.03, (RIM.y - a.top) / tall(), -DUNK.reach + RIM.r]), pose, ease(a.dropped / 0.12));
        if (held && shown.ball) {
          const b = shown.ball, share = ease((t - from) / 0.2), h = held;
          held = h.map((v, i) => v + (b[i] - v) * share) as Vec;
          const due = kind === "dunk" ? DUNK.slam - dt : kind === "lay" ? LAY.go : Math.max(JUMP.best, a.let ?? LATEST);
          if (t >= due && !guest) {
            if (kind === "dunk") tell({ type: "slam" });
            let_go(a, body, where(body, held));
            held = undefined;
          }
        }
      }
    }
    if (held) {
      ball = where(body, held);
      if (reach) {
        reach.t += dt;
        const w = ease(reach.t / 0.18), from = reach.from;
        ball = ball.map((v, i) => from[i] + (v - from[i]) * w) as V;
        if (w >= 1) reach = undefined;
      }
    } else if (flight && flown) {
      const was = flight.result;
      fly(flight, flown.arena, dt);
      ball = outward(flown.arena.hoop, flight.p);
      for (const hit of flight.hits) tell({ type: "hit", hit, at: ball, arena: flown.arena });
      if (!was && flight.result) tell({ type: flight.result === "made" ? "scored" : "missed", points: flown.points, clean: !flight.touched, kind: flown.kind });
      const near = Math.hypot(ball[0] - body.x, ball[2] - body.z), up = ball[1] - body.y;
      if (!act && !guest && flight.result && near < 1 && up < 1.9 && up > -0.8) caught();
    }
    if (pass) {
      const to = where(body, [0.05, 1.15, -0.4]), far = Math.hypot(to[0] - pass.from[0], to[2] - pass.from[2]);
      pass.takes ||= 0.32 + Math.min(0.6, far * 0.055);
      pass.t += dt;
      const s = Math.min(1, pass.t / pass.takes), high = (G / 8) * pass.takes ** 2;
      ball = to.map((v, i) => pass!.from[i] + (v - pass!.from[i]) * s + (i === 1 ? 4 * high * s * (1 - s) : 0)) as V;
      if (s === 1) caught();
    }
    pose.turns[bone.bag] = walk.turns[bone.bag];
    spinning = Math.hypot(ball[0] - old[0], ball[2] - old[2]);
    return pose;
  }
  function caught() {
    if (has) return;
    has = true;
    reach = { from: [...ball], t: 0 };
    flight = flown = pass = undefined;
    dribble.start();
    tell({ type: "caught" });
  }

  /** What a friend's computer says this player did, instead of the keys. */
  const told = {
    act(a: Pick<Act, "kind" | "arena" | "t" | "yaw" | "run" | "air" | "rise">) {
      act = { ...a, points: 2, green: 0, gone: false, hung: 0, top: 0 };
      pass = undefined;
      if (!has) caught();
    },
    loose(news: Extract<News, { type: "loose" }>) {
      if (act) act.gone = true;
      if (news.kind === "dunk") tell({ type: "slam" });
      ({ flight } = (flown = news));
      has = false;
      pass = reach = undefined;
    },
    drop() { if (act?.kind === "dunk" && act.gone) act.dropped ??= 0; },
    caught,
    called() { if (!has && !pass) { pass = { from: [...ball], t: 0, takes: 0 }; flight = undefined; } },
  };

  return {
    guest: told,
    press, release, drive, animate, call,
    /** Forget a shot that was only begun. */
    settle() { if (act && !act.gone && act.kind === "shot" && act.t < JUMP.up) act = undefined; holding = false; },
    get has() { return has; },
    get act() { return act; },
    get flight() { return flight; },
    get flown() { return flown; },
    get ball() { return ball; },
    /** Metres the ball rolled over since the last frame. */
    get rolled() { return spinning; },
    get facing() { return facing; },
    /** Seconds the shot key has been down, for the meter. */
    get meter() { return act?.kind === "shot" && !act.gone && act.let === undefined ? act.t : undefined; },
  };
}
export type Player = ReturnType<typeof createPlayer>;
