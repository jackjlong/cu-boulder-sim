import type { CampusWorld } from "../campus.ts";
import { cameraReach, CHASE, resolve } from "../motion.ts";

// Where a jump on the map sets the player down: facing a front of the building, with room behind for the camera and no tree or
// other wall in between.

type Point = { x: number; z: number };
export type View = Point & { yaw: number; pitch: number };
export type Surroundings = Pick<CampusWorld, "rings" | "cameraRings" | "trunks" | "trees">;
/** A place to look at a building from: a door or the middle of a side, and the way straight out from there. */
export type Front = Point & { out: Point; /** How much less it is wanted than the main door. */ less: number };

/** Views picked by eye, for buildings that no spot before a door shows well: across a fence, past a wing or from farther off. */
export const picked: Record<string, readonly [x: number, z: number, yaw: number, pitch?: number]> = {
  "Administration Wing": [728, 164, 1.45],
  "Armory Building": [-277, -269, -2.02],
  "Arnett Hall": [858.2, 564.4, 1.57],
  "ATLAS Center": [60, 86, -2.6, 0.2],
  "Champions Center": [389, -237, -2.82, 0.18],
  "Civil & Environmental Wing": [744.3, 188, 1.75],
  "Code Talker Hall": [106, -439, 0, 0.27],
  "Department of Economics": [-298, 107, 0.9],
  "Duane Physics and Astrophysics": [299.9, 111.9, 0.59, 0.18],
  "East District Energy Plant": [940, 306, -2.69, 0.18],
  "Environmental Health and Safety Center": [925, 305, -0.45, 0.14],
  "Farrand Hall": [431, 250, 3.14, 0.22],
  "Imig Music": [121, 298, -1.12, 0.14],
  "Indoor Practice Facility and Parking Garage": [520.6, -53.2, 0.15],
  "Mathematics Building": [561, 70, 2.69],
  "Muenzinger Psychology": [164.9, 40.6, 0],
  "The Center for Academic Success and Engagement": [26, 301, -0.67, 0.18],
  "University Admin Center": [223, 516, -0.45],
  "Sewall Field": [-15, -142, 0, 0.06],
  // The two towers stand between the other wings of the Engineering Center, over yards without a way out.
  "North Tower": [710, 103.8, 1.6, 0.2],
  "South Tower": [582.4, 164.3, -1.57, 0.2],
  // Bus stops: on the pavement by the sign, looking the way the bus comes from.
  "UMC bus stop": [52.9, 308.3, 0.6, 0.1],
  "Imig Music bus stop": [119.1, 245.2, 2.4, 0.1],
  "Physics bus stop": [158.7, 52.2, 0.65, 0.1],
  "Folsom Field bus stop": [364.5, 53.5, 0.15, 0.1],
  "Math bus stop": [606.9, 57.9, 0.6, 0.1],
  "Engineering bus stop": [803.6, 201.5, -1.43, 0.1],
  "Leeds bus stop": [738.6, 414.1, -0.85, 0.1],
  "C4C bus stop": [495, 526, -1.35, 0.1],
};

/** The picture is judged along rays: so many on each side of the middle, so many radians apart. */
const RAYS = 8;
const APART = 0.085;
/** Height of the lens, and how much of a front counts, in metres. Leaves above that hide little. */
const LENS = 2.2;
const FRONT = 9;
/** Nothing farther from a door than this can stand in the way, in metres. */
const REACH = 48;
const PITCH = 0.16;

/** Metres along a ray to the first edge of a ring, or `most`. */
function along(ring: Point[], from: Point, dx: number, dz: number, most: number) {
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const ax = ring[j].x - from.x,
      az = ring[j].z - from.z;
    const ex = ring[i].x - ring[j].x,
      ez = ring[i].z - ring[j].z;
    const cross = dx * ez - dz * ex;
    if (!cross) continue;
    const d = (ax * ez - az * ex) / cross;
    const t = (ax * dz - az * dx) / cross;
    if (d >= 0 && d < most && t >= 0 && t <= 1) most = d;
  }
  return most;
}

function near({ rings, cameraRings, trunks, trees }: Surroundings, { x, z }: Point) {
  const close = (p: Point) => Math.abs(p.x - x) < REACH && Math.abs(p.z - z) < REACH;
  const walls = cameraRings.filter((ring) => {
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    for (const p of ring) (left = Math.min(left, p.x)), (right = Math.max(right, p.x)), (top = Math.min(top, p.z)), (bottom = Math.max(bottom, p.z));
    return left < x + REACH && right > x - REACH && top < z + REACH && bottom > z - REACH;
  });
  return { rings, cameraRings, walls, nearTrunks: trunks.filter(close), trees: trees.filter(close) };
}

/** How well a building shows from a view: 1 when it fills the middle of the picture and nothing hides it, and less for every
 * wall or trunk right beside the lens. Below 0 there is no room to stand or for the camera. */
function rate(view: View, ring: Point[], world: ReturnType<typeof near>) {
  if (resolve({ x: view.x, z: view.z }, world, 0.6) || cameraReach(view, view.yaw, world, CHASE) < CHASE) return -1;
  const lens = { x: view.x + Math.sin(view.yaw) * CHASE, z: view.z + Math.cos(view.yaw) * CHASE };
  // The leaves of a tree are an egg. The lens must not be in one.
  if (world.trees.some(({ x, z, height, crown }) => (Math.hypot(x - lens.x, z - lens.z) / crown) ** 2 + ((LENS / height - 0.64) / 0.38) ** 2 < 1)) return -1;
  let seen = 0,
    all = 0;
  for (let i = -RAYS; i <= RAYS; i++) {
    const dx = -Math.sin(view.yaw + i * APART),
      dz = -Math.cos(view.yaw + i * APART);
    // The middle counts for more than the edges, where only a wall close by does harm.
    const weight = Math.max(0, 1.2 - Math.abs(i) / 6);
    all += weight;
    const front = along(ring, lens, dx, dz, 90);
    let wall = 90;
    for (const other of world.walls) wall = along(other, lens, dx, dz, wall);
    let clear = front < 90 && wall > front - 2.5 ? 1 : 0;
    let beside = wall;
    for (const { x, z, height, crown } of world.trees) {
      const ahead = (x - lens.x) * dx + (z - lens.z) * dz,
        side = Math.abs((x - lens.x) * dz - (z - lens.z) * dx);
      if (ahead < 1 || ahead > front || side > crown) continue;
      if (side < 0.35) {
        beside = Math.min(beside, ahead);
        clear = 0;
      }
      // The part of the front that the leaves cover from here.
      const half = height * 0.38 * Math.sqrt(1 - (side / crown) ** 2);
      const at = (y: number) => Math.min(FRONT, Math.max(0, LENS + ((y - LENS) * front) / ahead));
      clear *= 1 - (at(height * 0.64 + half) - at(height * 0.64 - half)) / FRONT;
    }
    seen += weight * clear;
    if (beside < 9) seen -= 0.35 * (1 - beside / 9);
  }
  return seen / all;
}

/** The first front that shows the building well, or the best there is. `usual` is kept where it is good. */
export function standBefore(ring: Point[], fronts: Front[], usual: View, world: Surroundings): View {
  let best = usual;
  let most = -Infinity;
  for (const { x, z, out, less } of fronts) {
    const around = near(world, { x, z });
    if (most === -Infinity) {
      most = rate(usual, ring, around);
      if (most > 0.4) return usual;
    }
    for (const turn of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9]) {
      const dx = out.x * Math.cos(turn) + out.z * Math.sin(turn),
        dz = out.z * Math.cos(turn) - out.x * Math.sin(turn);
      for (const far of [8, 10, 12, 14, 16, 18, 20, 22, 24, 27, 30]) {
        const view = { x: x + dx * far, z: z + dz * far, yaw: Math.atan2(dx, dz), pitch: PITCH };
        const worth = rate(view, ring, around) - less - 0.06 * Math.abs(turn) - 0.006 * Math.abs(far - 18);
        if (worth > most) (most = worth), (best = view);
      }
    }
    if (most > 0.8) break;
  }
  return best;
}
