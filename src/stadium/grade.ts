import { centre, dalStand, fan, radiusAt, upEast, type P2 } from "./plan.ts";
import { ramps } from "./field.ts";
import { courtLimit } from "./plaza.ts";

type Elevation = (x: number, z: number) => number;

function within(ring: readonly P2[], x: number, z: number) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = [ring[j], ring[i]];
    if (a[1] > z !== b[1] > z && x < a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1])) inside = !inside;
  }
  return inside;
}
/** Height of a paved ramp beside Dal Ward, or nothing beside it. `grow` widens it. */
export function rampAt(x: number, z: number, grow = 0) {
  for (const { rows } of [ramps.west, ramps.east])
    for (let i = 1; i < rows.length; i++) {
      const [p, q] = [rows[i - 1], rows[i]];
      if (z > p.z || z < q.z) continue;
      const t = (z - p.z) / (q.z - p.z);
      if (x < p.x0 + (q.x0 - p.x0) * t - grow || x > p.x1 + (q.x1 - p.x1) * t + grow) continue;
      return p.y + (q.y - p.y) * t;
    }
  return undefined;
}
const fanRing: P2[] = [...fan.low, ...fan.high.slice().reverse()];

/** Highest the ground may stand here, so that it stays out of the field and the rooms under the stands. */
function limit(x: number, z: number) {
  let most = courtLimit(x, z);
  if (x > 456) return most;
  const dx = x - centre.x;
  const s = z > centre.z ? Math.hypot(dx, z - centre.z) : Math.abs(dx);
  const u = z > centre.z ? 0 : dx > 0 ? upEast(z) : -upEast(z);
  const r = z > centre.z ? s : radiusAt(u, s);
  const north = dx > 0 ? -139 : -167;
  if (z > north) {
    // The pit under the field and the lower rows.
    if (r < 53 && s < 58) most = -21.4;
    // The back rows are just above the ground of the walk behind them.
    else if (r < 61) most = -12.5;
    // Under the walk between the tiers, the concourse and the upper rows.
    else if (dx < 0 && z < -36 ? s < 66 : z > centre.z ? r < 76.5 : r < 86) most = -8.7;
  }
  if (x > dalStand.west - 14 && x < 372 && z > -169 && z <= -139) most = Math.min(most, Math.abs(dx) < 25 || z > -150 ? -21.4 : Infinity);
  // The paving behind the north-west rows.
  if (x > 268 && x < 276 && z > -169 && z < -143) most = Math.min(most, -7.3);
  // The stair from the street beside Champions.
  if (x > 402 && x < 416 && z > -141 && z < -128) most = Math.min(most, -11.35);
  const ramp = rampAt(x, z, 2.2);
  if (ramp !== undefined) most = Math.min(most, ramp - 0.5);
  if (within(fanRing, x, z)) most = Math.min(most, -15.4);
  return most;
}

/** The survey smooths the hillside across the bowl. Lower the ground under the stands. The edges lie inside walls. */
export function gradeBowl(base: Elevation): Elevation {
  const known = new Map<number, number>();
  const corner = (x: number, z: number) => {
    const key = x * 4096 + z;
    let y = known.get(key);
    if (y === undefined) known.set(key, (y = Math.min(base(x, z), limit(x, z))));
    return y;
  };
  return (x, z) => {
    if (x < 255 || x > 483 || z < -210 || z > 36 || (x > 459 && z > -132)) return base(x, z);
    // Follow the same 3 m triangles as the drawn ground, so the two agree on the steep edges as well.
    const a = Math.floor(x / 3) * 3, b = Math.floor(z / 3) * 3;
    if (![[a, b], [a + 3, b], [a, b + 3], [a + 3, b + 3]].some(([p, q]) => limit(p, q) < Infinity)) return base(x, z);
    const f = (x - a) / 3, g = (z - b) / 3;
    return f + g < 1
      ? corner(a, b) * (1 - f - g) + corner(a + 3, b) * f + corner(a, b + 3) * g
      : corner(a + 3, b + 3) * (f + g - 1) + corner(a, b + 3) * (1 - f) + corner(a + 3, b) * (1 - g);
  };
}
