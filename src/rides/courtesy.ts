import type { Point } from "./route.ts";

// How a ride behaves among people: it eases around them, and slows down when
// somebody is right in front. They step aside too, so nobody is ever hit.

/** Room between the middle of a person and the middle of a ride that passes. */
const ROOM = 0.9;
/** Slowest it goes while somebody makes way. A little more than a walk, so it gets past people going the same way. */
export const CREEP = 2.4;
/** How hard it slows for somebody, in metres a second squared. Every ride can brake harder than this. */
const BRAKE = 8;

/** Farther than this from the rider's own line it does not turn for anybody, and waits until they have stepped aside. */
const ASTRAY = 0.8;

type Ride = Point & { yaw: number; speed: number };
export type Courtesy = { steer: number; most: number };

/**
 * What the rider should do about the people ahead. Far off, `steer` helps only
 * while the player goes straight on. Close by it always does. `blocked` tells
 * of walls and trees.
 */
export function courtesy(ride: Ride, people: Iterable<Point>, steer: number, blocked?: (x: number, z: number) => boolean): Courtesy {
  const pace = Math.max(0, ride.speed);
  // Far enough to slow down in, even at full speed.
  const reach = Math.max(2.6 + pace * 0.95, 2 + (pace * pace) / (2 * BRAKE));
  const sin = Math.sin(ride.yaw),
    cos = Math.cos(ride.yaw);
  const near: { ahead: number; right: number }[] = [];
  let first = Infinity,
    most = Infinity;
  for (const p of people) {
    const dx = p.x - ride.x,
      dz = p.z - ride.z;
    const ahead = -dx * sin - dz * cos,
      right = dx * cos - dz * sin;
    if (ahead < 0.1 || ahead > reach || Math.abs(right) > 3.4) continue;
    near.push({ ahead, right });
    if (Math.abs(right) < ROOM) first = Math.min(first, ahead);
    if (Math.abs(right) < 0.55 && ahead > 0.25) most = Math.min(most, Math.max(CREEP, Math.sqrt(2 * BRAKE * Math.max(0, ahead - 0.9))));
  }
  if (first === Infinity || (steer && first > 1.8 + pace * 0.4)) return { steer, most };
  // The smallest step to a side that clears everybody. The right comes first, as for people on a walk.
  for (let aside = 0.15; aside <= 2.4; aside += 0.15)
    for (const to of [aside, -aside]) {
      if (near.some((p) => Math.abs(p.right - to) < ROOM)) continue;
      const x = ride.x - sin * first + cos * to,
        z = ride.z - cos * first - sin * to;
      if (blocked?.(x, z)) continue;
      return { steer: Math.max(-1, Math.min(1, Math.atan2(to, Math.max(1.2, first)) * 3.2)), most };
    }
  return { steer, most };
}

/**
 * Cares for the people ahead and remembers the line that the rider was on. Once everybody is passed, the ride turns back
 * to it. Otherwise a few people in a row would send it off to a side where nobody steered it.
 */
export function createCourtesy() {
  let line: number | undefined;
  return <Input extends { go: number; steer: number }>(input: Input, ride: Ride, people: Iterable<Point>, blocked?: (x: number, z: number) => boolean): Input & Partial<Courtesy> => {
    // Whoever steers or stops chooses a new line.
    if (input.go <= 0 || input.steer) line = undefined;
    if (input.go <= 0) return input;
    const help = courtesy(ride, people, input.steer, blocked);
    if (!input.steer && help.steer) line ??= ride.yaw;
    if (line === undefined) return { ...input, ...help };
    // To the left of the line this is more than zero.
    const astray = Math.atan2(Math.sin(ride.yaw - line), Math.cos(ride.yaw - line));
    if (help.steer) {
      const farther = Math.abs(astray) > ASTRAY && Math.sign(help.steer) !== Math.sign(astray);
      return { ...input, ...(farther ? { steer: 0, most: Math.min(help.most, CREEP) } : help) };
    }
    // By now a wall or a tree can stand where the line goes on.
    if ([0.8, 1.6, 2.4].some((d) => blocked?.(ride.x - Math.sin(line!) * d, ride.z - Math.cos(line!) * d))) {
      line = undefined;
      return { ...input, ...help };
    }
    return { ...input, steer: Math.max(-1, Math.min(1, astray * 1.6)), most: help.most };
  };
}

/** Finds the people who sit or stand still. They cannot step aside for boards, bikes and scooters. */
export function createStillness() {
  const seen = new Map<Point, { x: number; z: number; time: number }>();
  return (person: Point, dt: number) => {
    const last = seen.get(person);
    if (!last || Math.hypot(person.x - last.x, person.z - last.z) > 0.002) {
      seen.set(person, { x: person.x, z: person.z, time: 0 });
      return false;
    }
    last.time += dt;
    return last.time > 0.3;
  };
}
