import type { Point, Route } from "./route.ts";

// How a bus drives its loop: speed for the bends, stops, doors and people in the way.

export const bus = {
  length: 12.4,
  width: 2.6,
  height: 3.3,
  /** Front axle to rear axle, and front axle to the nose. */
  wheelbase: 7.2,
  nose: 2.6,
  /** 20 miles an hour, the usual campus limit. */
  top: 8.9,
  pull: 1.0,
  brake: 1.15,
  /** The hardest stop, for someone stepping out. */
  emergency: 4.5,
  dwell: 13,
  doors: 1.5,
} as const;
/** Sideways push a standing rider is comfortable with, in m/s². */
const COMFORT = 1.25;

export type Stop = { name: string; short: string; x: number; z: number; real: boolean };

/**
 * Stops in driving order. `real` ones are Buff Bus or campus shuttle stops,
 * named on CU's pages and the Fall 2026 map, placed to about 20 m by eye.
 * The other two stand where the loop passes the building.
 */
export const busStops: readonly Stop[] = [
  { name: "UMC, Euclid Avenue", short: "UMC", x: 52, z: 305, real: true },
  { name: "Imig Music, 18th Street", short: "Imig Music", x: 115.5, z: 246, real: true },
  { name: "Physics, Colorado Avenue", short: "Physics", x: 158, z: 49, real: true },
  { name: "Folsom Field, Colorado Avenue", short: "Folsom Field", x: 366, z: 50, real: false },
  { name: "Math, Colorado Avenue", short: "Math", x: 606, z: 54, real: true },
  { name: "Engineering, Regent Drive", short: "Engineering", x: 807, z: 196, real: true },
  { name: "Leeds School of Business, Regent Drive", short: "Leeds", x: 741, z: 416, real: false },
  { name: "Center for Community, Regent Drive", short: "C4C", x: 497, z: 530, real: true },
];

/** Distance along the route of each stop, for the front axle. */
export const stopMarks = (route: Route, stops: readonly Stop[] = busStops) =>
  stops.map(({ x, z }) => route.nearest(x, z).distance);

const SAMPLE = 1;

/** The fastest a bus may go at each metre of the loop, already easing down before every bend. */
export function speedLimits(route: Route) {
  const n = Math.round(route.length / SAMPLE);
  const limit = Float64Array.from({ length: n }, (_, i) => {
    let bend = 0;
    // The whole bus has to be round before it speeds up.
    for (let d = -bus.wheelbase; d <= 2; d += 0.8) bend = Math.max(bend, Math.abs(route.at(i * SAMPLE + d).bend));
    return Math.min(bus.top, Math.max(2.4, Math.sqrt(COMFORT / Math.max(1e-6, bend))));
  });
  for (let k = 2 * n; k > 0; k--) {
    const i = k % n,
      j = (i + n - 1) % n;
    limit[j] = Math.min(limit[j], Math.sqrt(limit[i] ** 2 + 2 * bus.brake * 0.75 * SAMPLE));
  }
  return (distance: number) => {
    const f = (((distance / SAMPLE) % n) + n) % n;
    const i = Math.floor(f) % n;
    return limit[i] + (limit[(i + 1) % n] - limit[i]) * (f - Math.floor(f));
  };
}

export type Phase = "driving" | "opening" | "waiting" | "closing";

export function createBus(route: Route, limits: (d: number) => number, marks: number[], start: number) {
  const L = route.length;
  const gap = (from: number, to: number) => (((to - from) % L) + L) % L;
  const first = route.at(start),
    back = route.at(start - bus.wheelbase);
  const state = {
    /** Distance of the front axle along the loop. */
    distance: gap(0, start),
    speed: 0,
    push: 0,
    /** Middle of each axle on the ground. */
    front: { x: first.x, z: first.z } as Point,
    rear: { x: back.x, z: back.z } as Point,
    yaw: first.yaw,
    /** Angle of the front wheels. */
    steer: 0,
    roll: 0,
    door: 0,
    phase: "driving" as Phase,
    timer: 0,
    /** Index of the stop it is at or driving to. */
    next: 0,
    /** Braking for somebody ahead. */
    yielding: false,
  };
  state.next = marks.reduce((best, m, i) => (gap(state.distance, m) < gap(state.distance, marks[best]) ? i : best), 0);

  /** Metres of clear road past the nose before the nearest of these people, or Infinity. */
  function clearAhead(people: Iterable<Point>, spread = 0.7) {
    let clear = Infinity;
    // Most people are nowhere near, so test the circle first.
    const reach = 34;
    for (const p of people) {
      const dx = p.x - state.front.x,
        dz = p.z - state.front.z;
      if (dx * dx + dz * dz > reach * reach) continue;
      // Behind the axle line is not ahead.
      if (-dx * Math.sin(state.yaw) - dz * Math.cos(state.yaw) < -1.5) continue;
      for (let d = 0; d < 30; d += 1) {
        const q = route.at(state.distance + d);
        const ex = p.x - q.x,
          ez = p.z - q.z;
        const along = -ex * Math.sin(q.yaw) - ez * Math.cos(q.yaw);
        if (along < -0.6 || along > 0.6) continue;
        const across = Math.abs(ex * Math.cos(q.yaw) - ez * Math.sin(q.yaw));
        if (across < bus.width / 2 + spread) clear = Math.min(clear, d + along - bus.nose);
        break;
      }
    }
    return clear;
  }

  function update(dt: number, people: Iterable<Point> = [], queue = Infinity) {
    const steps = Math.max(1, Math.ceil(dt / 0.034));
    for (let i = 0; i < steps; i++) step(dt / steps, people, queue);
  }

  function step(dt: number, people: Iterable<Point>, queue: number) {
    if (state.phase !== "driving") {
      state.speed = state.push = 0;
      state.timer += dt;
      if (state.phase === "opening") {
        state.door = Math.min(1, state.timer / bus.doors);
        if (state.door === 1) enter("waiting");
      } else if (state.phase === "waiting") {
        if (state.timer >= bus.dwell) enter("closing");
      } else {
        state.door = Math.max(0, 1 - state.timer / bus.doors);
        // A beat after the doors shut, as a driver checks the mirror.
        if (state.timer > bus.doors + 0.8) {
          state.next = (state.next + 1) % marks.length;
          enter("driving");
        }
      }
      return;
    }
    const toStop = gap(state.distance, marks[state.next]);
    // Just past the mark counts as there.
    const left = toStop > L - 3 ? 0 : toStop;
    const clear = Math.min(clearAhead(people), queue);
    state.yielding = clear < 14;
    const stopping = Math.sqrt(2 * bus.brake * 0.8 * Math.max(0, left - 0.1));
    const cautious = clear === Infinity ? Infinity : Math.sqrt(2 * 2 * Math.max(0, clear - 3));
    const wish = Math.min(limits(state.distance), stopping, cautious);
    // Ease the push itself, so nobody standing is jerked.
    const hard = clear < 9 ? bus.emergency : bus.brake * 1.5;
    const push = Math.max(-hard, Math.min(bus.pull, (wish - state.speed) * 2.2));
    const jerk = (clear < 9 ? 14 : 2.4) * dt;
    state.push += Math.max(-jerk, Math.min(jerk, push - state.push));
    state.speed = Math.max(0, state.speed + state.push * dt);
    if (wish < 0.05 && state.speed < 0.15) state.speed = state.push = 0;
    // Creep the last hand's breadth, or it would wait for ever.
    if (left > 0.25 && clear > 4 && state.speed < 0.28) state.speed = Math.min(0.28, state.speed + 0.8 * dt);
    if (left <= 0.3 && state.speed < 0.32) {
      state.speed = state.push = 0;
      enter("opening");
      return;
    }
    roll(state.speed * dt);
  }

  function enter(phase: Phase) {
    state.phase = phase;
    state.timer = 0;
  }

  /** Move the front axle along the line and drag the rear axle after it, as a real chassis does. */
  function roll(distance: number) {
    if (!distance) return;
    state.distance = gap(0, state.distance + distance);
    const f = route.at(state.distance);
    state.front.x = f.x;
    state.front.z = f.z;
    const dx = state.front.x - state.rear.x,
      dz = state.front.z - state.rear.z;
    const pull = 1 - bus.wheelbase / Math.hypot(dx, dz);
    state.rear.x += dx * pull;
    state.rear.z += dz * pull;
    state.yaw = Math.atan2(-(state.front.x - state.rear.x), -(state.front.z - state.rear.z));
    state.steer = Math.atan2(Math.sin(f.yaw - state.yaw), Math.cos(f.yaw - state.yaw));
    state.roll += distance / 0.49;
  }

  /** Put the bus somewhere on the loop, already straightened out behind its nose. */
  function put(distance: number) {
    state.distance = gap(0, distance - 30);
    const f = route.at(state.distance),
      r = route.at(state.distance - bus.wheelbase);
    Object.assign(state.front, { x: f.x, z: f.z });
    Object.assign(state.rear, { x: r.x, z: r.z });
    for (let i = 0; i < 300; i++) roll(0.1);
    state.next = marks.reduce((best, m, i) => (gap(state.distance, m) < gap(state.distance, marks[best]) ? i : best), 0);
    state.speed = state.push = 0;
    state.door = 0;
    enter("driving");
  }
  put(start);

  return {
    state,
    update,
    put,
    /** Metres to another bus in front, from this nose to its tail. */
    gapTo: (other: number) => gap(state.distance, other) - bus.length,
  };
}
export type Bus = ReturnType<typeof createBus>;

/** Lowest edge of the body over the road, less a little for the springs. */
const CLEAR = 0.25;

/**
 * How the road holds the bus up: the height of each axle and the roll. Where a
 * dip is so sharp that the nose or the tail would dig in, that end rides higher.
 */
export function roadUnder({ front, yaw }: { front: Point; yaw: number }, elevationAt: (x: number, z: number) => number) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const at = (x: number, z: number) => elevationAt(front.x + x * c + z * s, front.z - x * s + z * c);
  const fl = at(-1.05, 0),
    fr = at(1.05, 0),
    rl = at(-1.05, bus.wheelbase),
    rr = at(1.05, bus.wheelbase);
  let a = (fl + fr) / 2,
    b = (rl + rr) / 2;
  const roll = (fr + rr - fl - rl) / 4.2;
  for (const z of [3.6, -1.5, 5.4, 1.8, -bus.nose + 0.1, bus.length - bus.nose - 0.1]) {
    let high = -Infinity;
    for (const x of [-1.2, 0, 1.2]) high = Math.max(high, at(x, z) - roll * x);
    const t = z / bus.wheelbase;
    const short = high - CLEAR - (a + (b - a) * t);
    if (short <= 0) continue;
    if (t <= 0) a += short / (1 - t);
    else if (t >= 1) b += short / t;
    else {
      a += short;
      b += short;
    }
  }
  return { front: a, rear: b, roll: Math.atan(roll) };
}
