// Whether a name can be read from where the camera is. No page and no scene here.

export type Spot = { x: number; y: number; z: number };
/** Metres between two looks along the line, and the deepest porch or passage that somebody can stand under. */
const STEP = 0.8,
  PORCH = 6;

/** Nothing solid is between two points outdoors. `topAt` is the highest solid thing over a point. A roof over either end does
 * not count, because people do stand under porches. */
export function clearLine(from: Spot, to: Spot, topAt: (x: number, z: number) => number) {
  const length = Math.hypot(to.x - from.x, to.z - from.z),
    steps = Math.ceil(length / STEP);
  const solid = (i: number) => {
    const t = i / steps;
    return topAt(from.x + (to.x - from.x) * t, from.z + (to.z - from.z) * t) > from.y + (to.y - from.y) * t;
  };
  const most = PORCH / STEP;
  let first = 0,
    last = steps;
  while (first < last && first < most && solid(first)) first++;
  while (last > first && steps - last < most && solid(last)) last--;
  for (let i = first; i <= last; i++) if (solid(i)) return false;
  return true;
}
