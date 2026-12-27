// How much ground the maps show: the distance bar of the campus map and the reach of the small round map.

/** Pixels of the small map for each metre, on foot and at the full speed of a ride. */
export const radarScale = { walk: 1.65, ride: 0.95 };
/** Rides slower than this, in metres a second, keep the close view. From the second speed on the view is widest. */
const SLOW = 2,
  FULL = 9;

/** The longest round distance, 1, 2 or 5 times a power of ten, whose bar fits in `most` pixels. */
export function distanceBar(scale: number, most = 110) {
  const room = most / scale;
  const power = 10 ** Math.floor(Math.log10(room));
  const metres = ([5, 2, 1].find((n) => n * power <= room) ?? 1) * power;
  return { metres, pixels: metres * scale, label: metres >= 1000 ? `${metres / 1000} km` : `${metres} m` };
}

/** The next scale of the small map. A ride sees further ahead as it speeds up, and walking always settles on the same view. */
export function radarStep(scale: number, riding: boolean, speed: number, dt: number, reduced = false) {
  const { walk, ride } = radarScale;
  // Less motion: one steady wide view for the whole ride.
  if (reduced) return riding ? ride : walk;
  const t = riding ? Math.min(1, Math.max(0, (speed - SLOW) / (FULL - SLOW))) : 0;
  const target = walk + (ride - walk) * t * t * (3 - 2 * t);
  const next = target + (scale - target) * Math.exp(-1.6 * dt);
  return Math.abs(next - target) < 0.002 ? target : next;
}
