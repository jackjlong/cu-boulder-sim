import { landingPoint, SPAWN } from "../motion.ts";
import type { Point } from "./route.ts";

// Where the parked scooters stand.

/** Metres from the start of the game. Any closer and the first thing a new player reads is how to ride a scooter. */
const FIRST_STEPS = 6;

/** Rough places by well-known doors and squares. Each one moves to the edge of the nearest walk. */
const places: readonly [name: string, x: number, z: number, count: number][] = [
  ["Norlin Quad", -112, -8, 2],
  ["Old Main", -205, -8, 1],
  ["UMC", -118, 218, 2],
  ["Hellems", -158, 92, 1],
  ["Sewall Hall", -15, -132, 1],
  ["Recreation Center", 112, -74, 2],
  ["Folsom Field", 340, 66, 2],
  ["Engineering Center", 580, 158, 2],
  ["Farrand Field", 312, 290, 1],
  ["Center for Community", 500, 432, 2],
  ["Leeds School of Business", 636, 414, 2],
  ["Fiske Planetarium", 590, 560, 1],
];

export type Spot = Point & { yaw: number; near: string };

export interface ParkingGround {
  rings: Point[][];
  trunks: { x: number; z: number; r: number }[];
  elevationAt: (x: number, z: number) => number;
  /** Metres inside the edge of a walk or square, and of a street. Negative is outside. */
  walkAt: (x: number, z: number) => number;
  streetAt: (x: number, z: number) => number;
}

export function parkingSpots({ rings, trunks, elevationAt, walkAt, streetAt }: ParkingGround): Spot[] {
  const spots: Spot[] = [];
  for (const [near, px, pz, count] of places) {
    const world = { rings, nearTrunks: trunks.filter((t) => Math.hypot(t.x - px, t.z - pz) < 70) };
    const clear = (x: number, z: number) => {
      const p = landingPoint(x, z, world);
      return Math.hypot(p.x - x, p.z - z) < 0.01;
    };
    const free = (x: number, z: number) => {
      const depth = walkAt(x, z);
      if (Math.hypot(x - SPAWN.x, z - SPAWN.z) < FIRST_STEPS) return;
      if (depth < 0.3 || depth > 0.75 || streetAt(x, z) > -0.6 || !clear(x, z)) return;
      // Stand along the edge, on the level.
      const gx = walkAt(x + 0.1, z) - walkAt(x - 0.1, z),
        gz = walkAt(x, z + 0.1) - walkAt(x, z - 0.1);
      if (Math.hypot(gx, gz) < 0.1) return;
      const yaw = Math.atan2(-gz, gx);
      const sin = -Math.sin(yaw),
        cos = -Math.cos(yaw);
      const ends = [-0.75, 0.75].map((d) => ({ x: x + sin * d, z: z + cos * d }));
      if (ends.some((p) => walkAt(p.x, p.z) < 0.2 || !clear(p.x, p.z))) return;
      const heights = [...ends, { x: x - cos, z: z + sin }, { x: x + cos, z: z - sin }].map((p) => elevationAt(p.x, p.z));
      if (Math.max(...heights) - Math.min(...heights) > 0.14) return;
      if (spots.some((s) => Math.hypot(s.x - x, s.z - z) < 2)) return;
      return { x, z, yaw, near };
    };
    let left = count;
    for (let r = 0; r < 45 && left; r += 0.4)
      for (let i = 0; i < 24 && left; i++) {
        const a = (i * Math.PI) / 12;
        const spot = free(px + Math.cos(a) * r, pz + Math.sin(a) * r);
        if (!spot) continue;
        spots.push(spot);
        left--;
      }
  }
  return spots;
}
