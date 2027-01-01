import { resolve, WALK_LIMITS } from "../motion.ts";
import type { RoadLine } from "./roads.ts";
import type { Point } from "./route.ts";

type Start = Point & { yaw: number };
/** Eastbound on Colorado Avenue by Folsom Field. */
export const coloradoAvenue = { x: 255, z: 50, yaw: -Math.PI / 2 };
type Street = {
  rings: Point[][];
  trunks: (Point & { r: number })[];
  streetAt(x: number, z: number): number;
  elevationAt(x: number, z: number): number;
};

/** Project onto through streets, once when the player calls the car. The walker
 * can be far enough away that their current obstacle list misses the whole street. */
export function nearestCarStart(from: Start, roads: Iterable<RoadLine>, world: Street): Start | undefined {
  const segments = [];
  for (const { traffic, width, line } of roads) {
    if (!traffic || width < 3) continue;
    for (let i = 1; i < line.length; i++) {
      const [[x, z], [u, v]] = [line[i - 1], line[i]];
      const length = Math.hypot(u - x, v - z);
      if (!length) continue;
      const dx = (u - x) / length, dz = (v - z) / length;
      const t = Math.max(0, Math.min(length, (from.x - x) * dx + (from.z - z) * dz));
      const away = Math.hypot(x + t * dx - from.x, z + t * dz - from.z);
      segments.push({ x, z, dx, dz, t, length, away, width, traffic });
    }
  }
  segments.sort((a, b) => a.away - b.away);

  const { left, right, top, bottom } = WALK_LIMITS;
  function clear(x: number, z: number, dx: number, dz: number) {
    if (x < left + 3 || x > right - 3 || z < top + 3 || z > bottom - 3) return false;
    const y = world.elevationAt(x, z);
    // Check both bumpers, the cabin and a little room to pull away. Use the
    // street alone here, even where parking lots count as asphalt for driving.
    const ground = { rings: world.rings, nearTrunks: world.trunks };
    for (const d of [-1.6, 0, 1.6, 3.2]) {
      const p = { x: x + dx * d, z: z + dz * d };
      if (world.streetAt(p.x, p.z) < 1.1 || Math.abs(world.elevationAt(p.x, p.z) - y) > 0.3 + Math.abs(d) * 0.2) return false;
      if (resolve(p, ground, 1.15)) return false;
    }
    return true;
  }

  /** Whether somebody who only holds W stays on the street for a moment, instead of crossing a junction into a wall. */
  function open(x: number, z: number, dx: number, dz: number) {
    for (let d = 4; d <= 20; d += 2) if (world.streetAt(x + dx * d, z + dz * d) < 0) return false;
    return true;
  }

  let best: Start | undefined, distance = Infinity;
  for (const { x, z, dx, dz, t, length, away, width, traffic } of segments) {
    if (away > distance) break;
    // Follow the player's gaze where both directions are legal. The right
    // lane lies toward +z when travelling east. Single lanes use the centre.
    const forward = dx * Math.sin(from.yaw) + dz * Math.cos(from.yaw) <= 0;
    const directions = traffic === "both" ? (forward ? [1, -1] : [-1, 1]) : [traffic === "forward" ? 1 : -1];
    const offset = traffic === "both" && width >= 5.5 ? Math.min(1.9, width / 4) : 0;
    // If a bus, pedestrian or traffic island occupies the projection, search
    // along this segment before moving the player to a more distant street.
    for (let step = 0; step <= 12; step++) {
      const at = t + (step % 2 ? 1 : -1) * Math.ceil(step / 2) * 3;
      if (at < 0 || at > length) continue;
      const a = x + dx * at, b = z + dz * at;
      const awayAt = Math.hypot(from.x - a, from.z - b);
      if (awayAt >= distance) continue;
      for (const sign of directions) {
        const px = a - sign * dz * offset, pz = b + sign * dx * offset;
        if (!clear(px, pz, sign * dx, sign * dz)) continue;
        // A dead end ahead counts like 30 more metres of way.
        const cost = awayAt + (open(px, pz, sign * dx, sign * dz) ? 0 : 30);
        if (cost >= distance) continue;
        distance = cost;
        best = { x: px, z: pz, yaw: Math.atan2(-sign * dx, -sign * dz) };
        if (cost === awayAt) break;
      }
      if (distance === away) return best;
    }
  }
  return best;
}
