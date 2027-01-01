import { advance, landingPoint, WALK_LIMITS } from "../motion.ts";
import { type Crown, leaveCrown, type Roofs } from "./ground.ts";
import type { Point } from "./route.ts";

// How the hoverboard moves. Pure maths, so the tests can ride it.

export const board = {
  /** Metres a second. */
  cruise: 16,
  boost: 24,
  /** A little slower in the air, for positioning over roofs. */
  flightCruise: 15,
  flightBoost: 22,
  reverse: 2,
  /** Height of the deck's underside over the ground. */
  hover: 0.26,
  /** Highest it climbs over the ground below. */
  ceiling: 34,
  rise: 8.5,
  sink: 10,
  hop: 4.4,
} as const;
const GRAVITY = 11;
/** Space kept over a roof. A rider can cross one but not land on it. */
const OVER_ROOF = 1.1;
const RADIUS = 0.75;

export interface RideWorld {
  rings: Point[][];
  nearTrunks: { x: number; z: number; r: number }[];
  elevationAt: (x: number, z: number) => number;
  roofs?: Pick<Roofs, "topAt">;
  crowns?: Iterable<Crown>;
  /** True on a floor under the open sky inside a building's outline, such as the field at Folsom. */
  yard?: (x: number, z: number) => boolean;
}

export interface RideInput {
  /** 1 forward, -1 back. */
  go: number;
  /** 1 right, -1 left. */
  steer: number;
  fast: boolean;
  /** 1 climbs, -1 comes down. */
  lift: number;
  /** The fastest it may go now, with people about. */
  most?: number;
}

/** The nearest spot open to the sky and clear of walls and trees. */
export function openSpot(world: RideWorld, x: number, z: number, reach = 90): Point | undefined {
  for (let r = 0; r <= reach; r += r < 12 ? 1.5 : 4)
    for (let i = 0; i < (r ? 16 : 1); i++) {
      const a = (Math.PI * i) / 8;
      const p = { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r };
      if (world.yard?.(p.x, p.z)) return p;
      if ((world.roofs?.topAt(p.x, p.z, 1.6) ?? -Infinity) > -Infinity) continue;
      let leaves = false;
      for (const c of world.crowns ?? []) if (Math.hypot(c.x - p.x, c.z - p.z) < c.wide + 1.3) leaves = true;
      if (leaves) continue;
      const walk = landingPoint(p.x, p.z, world);
      if (Math.hypot(walk.x - p.x, walk.z - p.z) < 0.05) return p;
    }
}

/** Watches a landing. `hangs` is true once it has come no closer, higher or lower for a second. */
export function createWatch() {
  let closest = Infinity,
    highest = -Infinity,
    lowest = Infinity,
    still = 0;
  return {
    reset() {
      closest = lowest = Infinity;
      highest = -Infinity;
      still = 0;
    },
    hangs(dt: number, away: number, y: number) {
      still += dt;
      if (away < closest - 0.1 || y > highest + 0.1 || y < lowest - 0.1) {
        closest = Math.min(closest, away);
        highest = Math.max(highest, y);
        lowest = Math.min(lowest, y);
        still = 0;
      }
      return still > 1;
    },
  };
}

export function createHoverboard(world: RideWorld) {
  const state = {
    x: 0,
    y: 0,
    z: 0,
    /** Heading in radians, 0 north, as the walker's yaw. */
    yaw: 0,
    turn: 0,
    /** Speed along the heading, and the sideways slide of a carve. */
    speed: 0,
    slide: 0,
    rise: 0,
    /** Tilt into a turn, and nose up or down. */
    lean: 0,
    pitch: 0,
    flying: false,
    airborne: false,
    /** Coming down by itself to let the rider off. */
    landing: undefined as Point | undefined,
    /** Set when a roof overhead stops a climb. */
    blocked: false,
  };
  let hopped = false;
  /** The landing spot was picked from far away. */
  let distant = false;
  const watch = createWatch();
  /** Set once a landing hangs still. From then on leaves let the rider through, until clear of them. */
  let through = false;

  /** The surface it floats over: the highest of a few points under and just ahead of it, so stairs pass below. */
  function surface() {
    const sin = -Math.sin(state.yaw),
      cos = -Math.cos(state.yaw);
    let top = -Infinity;
    for (const d of [-0.6, 0, 0.6, 0.6 + Math.max(0, state.speed) * 0.1])
      top = Math.max(top, world.elevationAt(state.x + sin * d, state.z + cos * d));
    return top;
  }
  const roof = (x: number, z: number, reach = RADIUS) => world.roofs?.topAt(x, z, reach) ?? -Infinity;
  const solid = (x: number, z: number) => roof(x, z) > state.y - OVER_ROOF * 0.9;

  function place(x: number, z: number, yaw: number) {
    const spot = landingPoint(x, z, world);
    Object.assign(state, { x: spot.x, z: spot.z, yaw, turn: 0, speed: 0, slide: 0, rise: 0, lean: 0, pitch: 0 });
    state.flying = state.airborne = state.blocked = false;
    state.landing = undefined;
    state.y = surface() + board.hover;
  }

  function hop() {
    if (state.flying || state.airborne) return;
    state.rise = board.hop;
    state.airborne = hopped = true;
  }

  /** Come down on open ground, however high the board is. */
  function land() {
    // From the middle of Folsom Field it is more than 100 m to open ground.
    state.landing = openSpot(world, state.x, state.z, 200) ?? { x: state.x, z: state.z };
    distant = Math.hypot(state.landing.x - state.x, state.landing.z - state.z) > 20;
    watch.reset();
  }

  function update(dt: number, input: RideInput) {
    // Only the trees round the rider are known, so a distant spot is looked at again from close by.
    const spot = state.landing;
    if (spot && distant && Math.hypot(spot.x - state.x, spot.z - state.z) < 20) {
      distant = false;
      state.landing = openSpot(world, spot.x, spot.z) ?? spot;
    }
    // Long frames are cut up, so a slow computer rides the same line.
    const steps = Math.max(1, Math.ceil(dt / 0.02));
    for (let i = 0; i < steps; i++) step(dt / steps, input);
  }

  function step(dt: number, input: RideInput) {
    let { go, steer, lift } = input;
    const { landing } = state;
    if (landing) {
      // Glide over the spot, then straight down.
      const dx = landing.x - state.x,
        dz = landing.z - state.z,
        away = Math.hypot(dx, dz);
      const vx = dx * 1.6,
        vz = dz * 1.6,
        limit = Math.min(1, 9 / Math.max(0.001, Math.hypot(vx, vz)));
      go = steer = 0;
      // Rise over whatever stands in the next six metres, also a parapet close by.
      lift = away < 0.8 ? -1 : 0;
      if (!lift) for (let d = 0.5; d <= Math.min(away, 6); d += 0.5) if (solid(state.x + (dx / away) * d, state.z + (dz / away) * d)) lift = 1;
      const sin = -Math.sin(state.yaw),
        cos = -Math.cos(state.yaw);
      const ease = 1 - Math.exp(-3 * dt);
      state.speed += ((vx * sin + vz * cos) * limit - state.speed) * ease;
      state.slide += ((vx * -cos + vz * sin) * limit - state.slide) * ease;
      if (watch.hangs(dt, away, state.y)) {
        // Treetops close together or somebody standing below can hold it for good. Then it goes through the leaves, to a spot picked anew.
        through = true;
        land();
      }
    }
    const top = state.flying ? (input.fast ? board.flightBoost : board.flightCruise) : input.fast ? board.boost : board.cruise;
    if (!landing) {
      const wish = go > 0 ? top * go : go < 0 ? -board.reverse : 0;
      const braking = go && Math.sign(wish) !== Math.sign(state.speed) && Math.abs(state.speed) > 0.3;
      // Brakes this strong stop it in the same few metres as before it was made faster.
      const pull = braking ? 24 : go ? 13 * Math.max(0.25, 1 - Math.max(0, state.speed) / (top * 1.35)) : state.flying ? 7 : 4;
      state.speed += Math.max(-pull * dt, Math.min(pull * dt, wish - state.speed));
      if (input.most !== undefined && state.speed > input.most) state.speed = Math.max(input.most, state.speed - 18 * dt);
      // The faster it goes, the wider it carves. It still turns on the spot.
      const rate = 2.5 / (1 + (Math.abs(state.speed) / 13.5) ** 1.5);
      state.turn += (-steer * rate - state.turn) * (1 - Math.exp(-7 * dt));
    } else state.turn *= Math.exp(-6 * dt);
    const turned = state.turn * dt;
    state.yaw += turned;
    // Momentum keeps its old direction for a moment, which is the carve.
    const kept = state.speed;
    state.speed = kept * Math.cos(turned) + state.slide * Math.sin(turned) * -1;
    state.slide = (state.slide * Math.cos(turned) + kept * Math.sin(turned)) * (landing ? 1 : Math.exp(-3.6 * dt));

    move(dt);
    vertical(dt, lift);

    const carve = Math.max(-0.5, Math.min(0.5, (state.turn * state.speed) / 24));
    state.lean += (carve - state.lean) * (1 - Math.exp(-6 * dt));
  }

  function move(dt: number) {
    const sin = -Math.sin(state.yaw),
      cos = -Math.cos(state.yaw);
    // Forward is (sin, cos). Its right is (-cos, sin).
    const v = { x: state.speed * sin - state.slide * cos, z: state.speed * cos + state.slide * sin };
    if (!state.flying) {
      const p = { x: state.x, z: state.z };
      advance(p, v, { ...v }, dt, world);
      state.x = p.x;
      state.z = p.z;
    } else {
      // Start round a tree before reaching it.
      const sight = Math.max(13, state.speed * 1.2);
      if (state.speed > 3)
        for (const c of world.crowns ?? []) {
          const dx = c.x - state.x,
            dz = c.z - state.z;
          const along = dx * sin + dz * cos,
            across = -dx * cos + dz * sin;
          if (along < 0 || along > sight || Math.abs(across) > c.wide + 1.2 || Math.abs(state.y + 0.9 - c.y) > c.tall + 0.6) continue;
          state.yaw += (across > 0 ? 1 : -1) * 1.9 * (1 - along / sight) * dt;
          break;
        }
      const count = Math.ceil((Math.hypot(v.x, v.z) * dt) / 0.3) || 1;
      for (let i = 0; i < count; i++) {
        const nx = state.x + (v.x * dt) / count,
          nz = state.z + (v.z * dt) / count;
        if (!solid(nx, nz) || solid(state.x, state.z)) {
          state.x = nx;
          state.z = nz;
        } else if (!solid(nx, state.z)) {
          state.x = nx;
          v.z = 0;
        } else if (!solid(state.x, nz)) {
          state.z = nz;
          v.x = 0;
        } else v.x = v.z = 0;
      }
      const body = { x: state.x, y: state.y + 0.9, z: state.z };
      let leaves = false;
      for (const crown of world.crowns ?? []) {
        const out = leaveCrown(through ? { ...body } : body, crown, 0.9);
        if (!out) continue;
        leaves = true;
        if (through) continue;
        // Swing round the leaves and keep most of the pace.
        const pace = Math.hypot(v.x, v.z);
        const flat = Math.hypot(out.x, out.z);
        const into = flat ? (v.x * out.x + v.z * out.z) / flat : 0;
        if (into >= 0) continue;
        const nx = out.x / flat,
          nz = out.z / flat;
        const along = -v.x * nz + v.z * nx;
        const keep = (Math.sign(along) || 1) * Math.max(Math.abs(along), pace * 0.8);
        v.x = -nz * keep;
        v.z = nx * keep;
        // Turn the nose along the edge too, or the board would lose its way sideways.
        const off = Math.atan2(-v.x, -v.z) - state.yaw;
        const swing = Math.atan2(Math.sin(off), Math.cos(off));
        state.yaw += Math.max(-3 * dt, Math.min(3 * dt, swing));
      }
      if (!leaves && !state.landing) through = false;
      if (body.x !== state.x || body.z !== state.z || body.y !== state.y + 0.9) {
        // Leaves never push a rider into a wall.
        if (!solid(body.x, body.z)) {
          state.x = body.x;
          state.z = body.z;
        }
        state.y = Math.max(body.y - 0.9, surface() + board.hover);
      }
      // Keep to the mapped ground, as the walker does.
      const inside = landingEdge(state);
      state.x = inside.x;
      state.z = inside.z;
    }
    state.speed = v.x * sin + v.z * cos;
    state.slide = -v.x * cos + v.z * sin;
  }

  function vertical(dt: number, lift: number) {
    const ground = surface();
    const rest = ground + board.hover;
    state.blocked = false;
    if (!state.flying) {
      if (lift > 0) {
        const top = roof(state.x, state.z);
        if (top > ground + 1.2) {
          // Under an eave or beside a wall. Ease out into the open first.
          const open = nearestOpen();
          if (open) {
            const p = { x: state.x, z: state.z },
              d = Math.hypot(open.x - p.x, open.z - p.z) || 1;
            const v = { x: ((open.x - p.x) / d) * 3, z: ((open.z - p.z) / d) * 3 };
            advance(p, v, { ...v }, dt, world);
            state.x = p.x;
            state.z = p.z;
          } else state.blocked = true;
        } else {
          state.flying = true;
          state.airborne = false;
        }
      }
      if (!state.flying) {
        if (state.airborne) {
          state.rise -= GRAVITY * dt;
          state.y += state.rise * dt;
          if (state.y <= rest && state.rise < 0) state.airborne = hopped = false;
        }
        if (!state.airborne) {
          // A cushion of air: quick to lift over a step, soft to settle.
          const gap = rest - state.y;
          const stiff = gap > 0 ? 260 : 90;
          state.rise += (gap * stiff - state.rise * (gap > 0 ? 30 : 17)) * dt;
          state.y += state.rise * dt;
          // Drive off a ledge and it falls.
          if (state.y - rest > 0.5) state.airborne = true;
        }
        if (state.y < ground + 0.1) {
          state.y = ground + 0.1;
          state.rise = Math.max(0, state.rise);
        }
        tip(dt, hopped ? 0.16 : 0);
        return;
      }
    }
    // Flying: hold the height it was left at, and never sink into a roof.
    const above = roof(state.x, state.z);
    const floor = Math.max(rest, above + OVER_ROOF);
    // On the way down to open ground it climbs over anything.
    const limit = state.landing ? Infinity : Math.max(ground + board.ceiling, above + OVER_ROOF);
    let wish = lift > 0 ? board.rise : lift < 0 ? -Math.min(board.sink, 1.2 + (state.y - floor) * 1.5) : 0;
    // Rise by itself to clear a roof ahead, when that roof is within reach.
    const reach = Math.max(0, state.speed) * 1.4;
    let ahead = -Infinity;
    for (let d = 1.5; d <= reach; d += 1.5)
      ahead = Math.max(ahead, roof(state.x - Math.sin(state.yaw) * d, state.z - Math.cos(state.yaw) * d));
    if (ahead + OVER_ROOF > state.y && ahead + OVER_ROOF < ground + board.ceiling) wish = board.rise;
    if (wish > 0) wish = Math.min(wish, (limit - state.y) * 2);
    else if (state.y > limit) wish = Math.min(wish, (limit - state.y) * 1.5);
    state.rise += (wish - state.rise) * (1 - Math.exp(-5 * dt));
    state.y += state.rise * dt;
    if (state.y < floor) {
      state.y = floor;
      state.rise = Math.max(0, state.rise);
    }
    if (state.y - rest < 0.06 && state.rise <= 0) {
      const p = landingPoint(state.x, state.z, world);
      const d = Math.hypot(p.x - state.x, p.z - state.z);
      if (d < 0.02) {
        state.flying = false;
        state.rise = 0;
        if (state.landing) state.landing = undefined;
      } else {
        // Over a bench, a bed or the lake: slide off it before setting down.
        const move = Math.min(d, 4 * dt) / d;
        state.x += (p.x - state.x) * move;
        state.z += (p.z - state.z) * move;
        state.y = rest + 0.05;
      }
    }
    tip(dt, 0);
  }

  function tip(dt: number, extra: number) {
    const sin = -Math.sin(state.yaw),
      cos = -Math.cos(state.yaw);
    const high = state.y - board.hover - world.elevationAt(state.x, state.z);
    const near = Math.max(0, 1 - Math.max(0, high) / 1.5);
    const slope =
      Math.atan2(
        world.elevationAt(state.x + sin * 0.8, state.z + cos * 0.8) - world.elevationAt(state.x - sin * 0.8, state.z - cos * 0.8),
        1.6,
      ) * near;
    const climb = Math.max(-0.22, Math.min(0.22, state.rise * 0.035)) * (1 - near);
    const wish = Math.max(-0.5, Math.min(0.5, slope)) + climb + extra;
    state.pitch += (wish - state.pitch) * (1 - Math.exp(-9 * dt));
  }

  function nearestOpen(): Point | undefined {
    for (let r = 0.5; r <= 4; r += 0.5)
      for (let i = 0; i < 16; i++) {
        const a = (Math.PI * i) / 8,
          x = state.x + Math.cos(a) * r,
          z = state.z + Math.sin(a) * r;
        if (roof(x, z) > state.y + 1) continue;
        const p = landingPoint(x, z, world);
        if (Math.hypot(p.x - x, p.z - z) < 0.3) return { x, z };
      }
  }

  return { state, place, hop, land, update };
}

/** The mapped ground, as the walker keeps to it. */
export const edge = {
  left: WALK_LIMITS.left + 5, right: WALK_LIMITS.right - 5,
  top: WALK_LIMITS.top + 5, bottom: WALK_LIMITS.bottom - 5,
};
const landingEdge = ({ x, z }: Point) => ({
  x: Math.max(edge.left, Math.min(edge.right, x)),
  z: Math.max(edge.top, Math.min(edge.bottom, z)),
});
