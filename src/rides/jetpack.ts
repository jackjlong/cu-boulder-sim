import { advance, landingPoint } from "../motion.ts";
import { leaveCrown } from "./ground.ts";
import { createWatch, edge, openSpot, type RideInput, type RideWorld } from "./hoverboard.ts";
import type { Point } from "./route.ts";

// How the jetpack flies. Pure maths, so the tests can fly it.

export const jet = {
  /** Metres a second. */
  cruise: 14,
  boost: 30,
  /** Backwards, and sideways as a share of the pace ahead. */
  back: 7,
  aside: 0.6,
  climb: 10,
  climbFast: 15,
  sink: 14,
  sinkFast: 22,
  /** Highest it climbs over the ground below. */
  ceiling: 120,
  /** The most it keeps ahead when the feet touch down. */
  run: 5.5,
} as const;
/** Room for the body, and how far a step up it takes in its stride. */
const RADIUS = 0.55,
  STEP = 0.45;
/** Seconds the engines take to lift a standing wearer, and how long until they pull in full. */
const SPOOL = 0.42,
  HEAVE = 0.85;
/** Something this far over the feet is a roof overhead, not a floor. */
const OVERHEAD = 1.2;
/** Height it keeps over the ground while it moves and is not asked to land. */
const SKIM = 0.8;

export interface JetInput extends RideInput {
  /** Where the camera looks. The keys push along it. */
  heading: number;
}
export interface JetWorld extends RideWorld {
  /** A roof to stand on under a point, smoother than `topAt`. */
  standAt?: (x: number, z: number) => number;
  /** Heads of the people at a point. It flies over them. */
  headsAt?: (x: number, z: number) => number;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export function createJetpack(world: JetWorld) {
  const state = {
    x: 0,
    /** Height of the feet when the body hangs upright. */
    y: 0,
    z: 0,
    /** Heading in radians, 0 north, as the walker's yaw. */
    yaw: 0,
    /** Metres a second ahead, to the right and up. */
    speed: 0,
    slide: 0,
    rise: 0,
    /** Head back above 0 and forward below. */
    pitch: 0,
    /** Tilt to the left. */
    lean: 0,
    /** -1 left to 1 right, evened out. */
    steer: 0,
    /** How fast the view should come round with the keys, in radians a second. */
    turn: 0,
    /** 0 on the feet to 1 at full power. */
    thrust: 0,
    on: "ground" as "ground" | "roof" | "air",
    /** Knees bent under the weight before the feet leave the ground, 0 to 1. */
    load: 0,
    /** 0 high up to 1 just over the floor. */
    low: 1,
    /** Height of what is under the feet. */
    floor: 0,
    /** How hard the last landing was, fading to 0. */
    impact: 0,
    /** Coming down by itself to let the wearer off. */
    landing: undefined as Point | undefined,
    /** Set while a roof overhead holds back a climb. */
    blocked: false,
  };
  /** Velocity on the map. */
  const v = { x: 0, z: 0 };
  let quiet = 0;
  /** Seconds until the feet leave the ground, and since they did. */
  let spool = 0,
    aired = HEAVE;
  const watch = createWatch();
  /** Set once a landing hangs still. From then on trees and bushes let the wearer through, until clear of the leaves. */
  let through = false,
    /** The body is among leaves. */
    leaves = false,
    /** How often this landing has hung. */
    hung = 0;

  const roof = (x: number, z: number, reach = 0) => world.roofs?.topAt(x, z, reach) ?? -Infinity;
  const solid = (x: number, z: number) => roof(x, z, RADIUS) > state.y + STEP;
  /** Inside the thing itself, and not only close to it. */
  const within = (x: number, z: number) => roof(x, z) > state.y + STEP;

  function place(x: number, z: number, yaw: number) {
    Object.assign(state, { x, z, yaw, speed: 0, slide: 0, rise: 0, pitch: 0, lean: 0, steer: 0, turn: 0, thrust: 0, load: 0, on: "ground", low: 1, impact: 0, landing: undefined, blocked: false });
    state.y = state.floor = world.elevationAt(x, z);
    v.x = v.z = 0;
  }
  /** Stand where walking with the pack is not possible, as on a roof. */
  function perch(x: number, z: number, yaw: number) {
    place(x, z, yaw);
    state.on = "roof";
  }
  /** Leave the ground, keeping the pace of a run. */
  function lift(vx = 0, vz = 0) {
    if (state.on === "air") return;
    state.on = "air";
    state.impact = 0;
    v.x = vx;
    v.z = vz;
    state.rise = 0;
    // A run carries the wearer off sooner.
    spool = SPOOL * (1 - 0.65 * Math.min(1, Math.hypot(vx, vz) / 6));
    aired = 0;
  }
  function aim(spot = openSpot(world, state.x, state.z) ?? { x: state.x, z: state.z }) {
    state.landing = spot;
    watch.reset();
  }
  /** Come down on open ground, however high and wherever this is. */
  function land() {
    if (state.on === "ground") return;
    state.on = "air";
    hung = 0;
    aim();
  }
  /** Take over again on the way down. */
  const stay = () => (state.landing = undefined);

  function update(dt: number, input: JetInput) {
    // A new picture behind an open panel takes no time.
    if (!dt) return;
    // Long frames are cut up, so a slow computer flies the same line.
    const steps = Math.max(1, Math.ceil(dt / 0.02));
    for (let i = 0; i < steps; i++) step(dt / steps, input);
  }

  function step(dt: number, input: JetInput) {
    state.impact *= Math.exp(-5 * dt);
    if (state.on === "roof" && !state.landing && (input.lift > 0 || input.go || input.steer)) lift();
    if (state.on !== "air") return rest(dt, input.heading);
    let { go, steer, lift: up, fast } = input;
    const { landing } = state;
    const sin = Math.sin(input.heading),
      cos = Math.cos(input.heading);
    // Ahead is (-sin, -cos) and its right is (cos, -sin).
    const goal = { x: 0, z: 0 };
    let grip = 1.3;
    if (landing) {
      const dx = landing.x - state.x,
        dz = landing.z - state.z,
        away = Math.hypot(dx, dz);
      const pace = Math.min(jet.cruise, away * 1.5) / (away || 1);
      goal.x = dx * pace;
      goal.z = dz * pace;
      grip = 3;
      go = steer = 0;
      fast = away < 1;
      // Climb over whatever stands in the next six metres, also a chimney close by, and glide level just above it.
      let top = -Infinity;
      if (away > 0.8)
        for (let d = 0.5; d <= Math.min(away, 6); d += 0.5) top = Math.max(top, roof(state.x + (dx / away) * d, state.z + (dz / away) * d, RADIUS));
      // On its way through leaves it stays level, or it would set down in a gap that bushes close. Right here it comes down in any case.
      const here = hung > 0 && hung % 2 === 0;
      up = top > state.y + STEP ? 1 : top > state.y - SKIM || (through && leaves && !here) ? 0 : -1;
      if (watch.hangs(dt, away, state.y)) {
        // Treetops or bushes close together, a porch roof, a rail or a parapet can hold it for good.
        // Then it goes through the leaves to a spot picked anew. If that hangs too, the ground right here will do, and so on in turn.
        through = true;
        hung++;
        aim(hung % 2 ? undefined : { x: state.x, z: state.z });
      }
    } else if (go || steer) {
      const top = fast ? jet.boost : jet.cruise;
      const ahead = go > 0 ? top : go < 0 ? -jet.back : 0,
        right = steer * top * jet.aside * (go ? 0.6 : 1);
      goal.x = -sin * ahead + cos * right;
      goal.z = -cos * ahead - sin * right;
      grip = goal.x * v.x + goal.z * v.z < 0 ? 2.6 : 1.7;
    }
    const height = state.y - state.floor;
    if (up < 0 && !landing) {
      // Slow to a run for the last few metres.
      const most = jet.run + Math.max(0, height - 1) * 3,
        pace = Math.hypot(goal.x, goal.z);
      if (pace > most) {
        goal.x *= most / pace;
        goal.z *= most / pace;
      }
      if (Math.hypot(v.x, v.z) > most) grip = 3.4;
    }
    const lifting = spool > 0;
    if (lifting) {
      spool -= dt;
      grip = 0;
    } else aired += dt;
    state.load += ((lifting ? 1 : 0) - state.load) * (1 - Math.exp(-(lifting ? 11 : 6) * dt));
    const before = { x: v.x, z: v.z };
    const part = 1 - Math.exp(-grip * dt);
    v.x += (goal.x - v.x) * part;
    v.z += (goal.z - v.z) * part;
    const pushed = { x: (v.x - before.x) / dt, z: (v.z - before.z) / dt };

    move(dt);
    vertical(dt, up, fast);

    // The body faces where the camera looks and tilts into its motion.
    const turned = landing ? 0 : wrap(input.heading - state.yaw) * (1 - Math.exp(-9 * dt));
    state.yaw += turned;
    const s = Math.sin(state.yaw),
      c = Math.cos(state.yaw);
    state.speed = -v.x * s - v.z * c;
    state.slide = v.x * c - v.z * s;
    const surge = -pushed.x * s - pushed.z * c,
      shove = pushed.x * c - pushed.z * s;
    const flare = up < 0 ? 0.2 * state.low : 0;
    const pitch = clamp(-0.033 * state.speed - 0.01 * surge, -1.05, 0.42) * (1 - 0.6 * flare) + flare;
    const lean = clamp(-0.03 * state.slide - 0.012 * shove + 0.012 * state.turn * state.speed, -0.6, 0.6);
    state.pitch += (pitch - state.pitch) * (1 - Math.exp(-5.5 * dt));
    state.lean += (lean - state.lean) * (1 - Math.exp(-5.5 * dt));
    state.steer += (steer - state.steer) * (1 - Math.exp(-6 * dt));
    // Flying ahead with a side key down carves round, for players without a mouse.
    state.turn += ((go > 0 ? -steer * (fast ? 0.7 : 0.95) : 0) - state.turn) * (1 - Math.exp(-4 * dt));
    if (lifting) {
      // It catches, coughs once and builds.
      const q = 1 - Math.max(0, spool) / SPOOL;
      state.thrust = clamp(0.1 + 0.9 * q ** 1.5 + 0.14 * Math.sin(q * 16) * (1 - q), 0, 1);
      return;
    }
    const work = up > 0 ? 0.95 : up < 0 ? 0.2 + 0.45 * state.low : go || steer ? (fast ? 1 : 0.68) : 0.45;
    state.thrust += (work - state.thrust) * (1 - Math.exp(-7 * dt));
    settle(dt, up);
  }

  /** The nozzles go out after a landing. The walker moves the feet from there. */
  const cool = (dt: number) => {
    const { speed, yaw } = state;
    rest(dt, yaw);
    state.speed = speed;
  };

  /** On the feet: nothing burns, and the body stands up straight. */
  function rest(dt: number, heading: number) {
    const fade = Math.exp(-9 * dt);
    state.thrust *= fade;
    if (state.thrust < 0.01) state.thrust = 0;
    state.load *= fade;
    state.pitch *= fade;
    state.lean *= fade;
    state.steer *= fade;
    state.speed = state.slide = state.rise = state.turn = v.x = v.z = 0;
    state.low = 1;
    if (state.on === "roof") state.yaw += wrap(heading - state.yaw) * (1 - Math.exp(-6 * dt));
  }

  /** Which way is out of the walls close by, or nothing. */
  function outward() {
    let x = 0,
      z = 0;
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * i) / 4;
      if (!within(state.x + Math.cos(a) * 1.1, state.z + Math.sin(a) * 1.1)) continue;
      x -= Math.cos(a);
      z -= Math.sin(a);
    }
    const l = Math.hypot(x, z);
    return l > 0.01 ? { x: x / l, z: z / l } : undefined;
  }
  const blunt = (n: { x: number; z: number }) => {
    const into = v.x * n.x + v.z * n.z;
    if (into >= 0) return;
    v.x -= n.x * into;
    v.z -= n.z * into;
  };

  function move(dt: number) {
    leaves = false;
    if (within(state.x, state.z)) {
      // Under an eave or a bridge the roof map knows no walls, so keep to those of the walker.
      const p = { x: state.x, z: state.z },
        pace = { ...v };
      advance(p, pace, v, dt, world);
      // Low over the rows of a stadium this is no eave, and its outline would throw the wearer out across the stands.
      if (Math.hypot(p.x - state.x, p.z - state.z) < 1) {
        Object.assign(state, p);
        Object.assign(v, pace);
        return;
      }
    }
    const count = Math.ceil((Math.hypot(v.x, v.z) * dt) / 0.3) || 1;
    for (let i = 0; i < count; i++) {
      const nx = state.x + (v.x * dt) / count,
        nz = state.z + (v.z * dt) / count;
      if (!solid(nx, nz)) {
        state.x = nx;
        state.z = nz;
        continue;
      }
      // Slide along whatever it met, and keep the rest of the pace.
      const out = outward();
      if (out) blunt(out);
      const sx = state.x + (v.x * dt) / count,
        sz = state.z + (v.z * dt) / count;
      if (!within(sx, sz) && (!solid(sx, sz) || solid(state.x, state.z))) {
        state.x = sx;
        state.z = sz;
      } else if (!solid(nx, state.z)) {
        state.x = nx;
        v.z *= 0.5;
      } else if (!solid(state.x, nz)) {
        state.z = nz;
        v.x *= 0.5;
      } else v.x = v.z = 0;
      if (out && solid(state.x, state.z)) {
        state.x += (out.x * 2 * dt) / count;
        state.z += (out.z * 2 * dt) / count;
      }
    }
    const ground = world.elevationAt(state.x, state.z);
    if (state.y - ground < 3 && !through)
      for (const trunk of world.nearTrunks) {
        const dx = state.x - trunk.x,
          dz = state.z - trunk.z,
          d = Math.hypot(dx, dz),
          least = trunk.r + 0.42;
        if (d >= least || !d) continue;
        state.x = trunk.x + (dx / d) * least;
        state.z = trunk.z + (dz / d) * least;
        blunt({ x: dx / d, z: dz / d });
      }
    // Treetops push the body round or over them.
    const body = { x: state.x, y: state.y + 1, z: state.z };
    for (const crown of world.crowns ?? []) {
      const out = leaveCrown(through ? { ...body } : body, crown, 0.7);
      if (!out) continue;
      leaves = true;
      if (through) continue;
      const into = v.x * out.x + state.rise * out.y + v.z * out.z;
      if (into >= 0) continue;
      v.x -= out.x * into;
      state.rise -= out.y * into;
      v.z -= out.z * into;
    }
    if (!leaves && !state.landing) through = false;
    if (!within(body.x, body.z)) {
      state.x = body.x;
      state.z = body.z;
      state.y = Math.max(body.y - 1, ground);
    }
    state.x = clamp(state.x, edge.left, edge.right);
    state.z = clamp(state.z, edge.top, edge.bottom);
  }

  function vertical(dt: number, up: number, fast: boolean) {
    const ground = world.elevationAt(state.x, state.z);
    const top = roof(state.x, state.z);
    const covered = top > state.y + OVERHEAD;
    state.floor = covered ? ground : Math.max(ground, world.standAt?.(state.x, state.z) ?? top);
    const limit = Math.max(ground + jet.ceiling, state.floor);
    const height = state.y - state.floor;
    state.low = clamp(1 - height / 3, 0, 1);
    state.blocked = covered && up > 0;
    if (spool > 0) {
      state.y = state.floor;
      state.rise = 0;
      return;
    }
    let wish = up > 0 ? (fast ? jet.climbFast : jet.climb) : up < 0 ? -Math.min(fast ? jet.sinkFast : jet.sink, 1.1 + height * 1.35) : 0;
    if (up >= 0) {
      // Rise by itself over people, a roof or a bank ahead that is not much higher.
      const pace = Math.hypot(v.x, v.z);
      if (pace > 2)
        for (let d = 1.5; d <= pace * 1.3; d += 1.5) {
          const x = state.x + (v.x / pace) * d,
            z = state.z + (v.z / pace) * d;
          const over = Math.max(roof(x, z, RADIUS), world.elevationAt(x, z), world.headsAt?.(x, z) ?? -Infinity) + SKIM - state.y;
          if (over > 0 && over < 9) wish = Math.max(wish, Math.min(14, (over / d) * pace * 1.4 + 1));
        }
      wish = Math.max(wish, (SKIM - height) * 4);
    }
    if (covered) {
      wish = Math.min(wish, (ground + SKIM - state.y) * 4);
      // Ease out into the open to climb.
      const open = up > 0 && nearestOpen();
      if (open) {
        const d = Math.hypot(open.x - state.x, open.z - state.z) || 1;
        v.x += (((open.x - state.x) / d) * 4 - v.x) * (1 - Math.exp(-5 * dt));
        v.z += (((open.z - state.z) / d) * 4 - v.z) * (1 - Math.exp(-5 * dt));
      }
    }
    // Where the ground fell away the limit lies far below, and Space must not throw anybody down to it.
    if (wish > 0) wish = clamp((limit - state.y) * 1.5, -0.5, wish);
    // Heavy at first: the pull grows over the first second.
    const pull = 3.6 * Math.min(1, 0.12 + aired / HEAVE);
    state.rise += (wish - state.rise) * (1 - Math.exp(-(wish > 0 ? pull : 4.5 + 4 * state.low) * dt));
    state.y += state.rise * dt;
    if (state.y < state.floor) {
      state.y = state.floor;
      if (state.rise < 0) quiet = -state.rise;
      state.rise = Math.max(0, state.rise);
    }
  }

  function nearestOpen(): Point | undefined {
    for (let r = 0.5; r <= 5; r += 0.5)
      for (let i = 0; i < 16; i++) {
        const a = (Math.PI * i) / 8,
          x = state.x + Math.cos(a) * r,
          z = state.z + Math.sin(a) * r;
        if (roof(x, z, RADIUS) > state.y + OVERHEAD) continue;
        const p = landingPoint(x, z, world);
        if (Math.hypot(p.x - x, p.z - z) < 0.3) return { x, z };
      }
  }

  /** Touch down, if this is a place to stand. */
  function settle(dt: number, up: number) {
    if (up >= 0 || state.y - state.floor > 0.05) return void (quiet = 0);
    const ground = world.elevationAt(state.x, state.z);
    const yard = world.yard?.(state.x, state.z) ?? false;
    const roofed = state.floor > ground + 0.5 || yard;
    if (state.landing && roofed && !yard) return;
    if (!roofed) {
      const p = landingPoint(state.x, state.z, world);
      const d = Math.hypot(p.x - state.x, p.z - state.z);
      if (d > 0.02) {
        // Over a bench, a bed or the lake: slide off it before setting down.
        const part = Math.min(d, 4 * dt) / d;
        state.x += (p.x - state.x) * part;
        state.z += (p.z - state.z) * part;
        return;
      }
    }
    state.on = roofed ? "roof" : "ground";
    state.y = state.floor;
    state.impact = clamp(quiet / 3, 0.25, 1);
    state.landing = undefined;
    state.rise = quiet = 0;
  }

  return { state, velocity: v, place, perch, lift, land, stay, cool, update };
}
export type JetState = ReturnType<typeof createJetpack>["state"];
