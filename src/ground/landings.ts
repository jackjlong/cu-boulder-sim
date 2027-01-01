import type { Elevation } from "./tin.ts";

// Landings and floors that the measured ground would come up through. The scan smooths over a low slab, so a walk or a
// flower bed can lie across it. The ground goes under each of these instead, and in a gentle slope back up around it.
// A test in land.test.ts goes over the landings of every hall. Where a walk covers a whole landing, it stays.

/** The west, east, north and south edge of a level floor, and its height. */
type Floor = readonly [w: number, e: number, n: number, s: number, top: number];
const floors: readonly Floor[] = [
  [-84, -76.95, 89.1, 91.2, 2.85], // Ekeley, main door
  [91.6, 92.35, 67, 70.4, -2.05], // Ketchum, east door
  [-37.5, -29.5, 170.6, 176.8, 2.72], // UMC, east end of the north arcade
  [-226.3, -223.6, 163.15, 166.6, 6.82], // Buchanan, south porch
  [-228, -226.45, 192.1, 194.3, 7.98], // Denison, west door
  [778.8, 782.4, 212.9, 217.8, -14.28], // Teaching and Learning Laboratory, bridge to the south door
  [-29.2, -27.8, -203.7, -200.85, -3.95], // Sewall, court
  [422.8, 425.4, 225.8, 227.1, -5.29], // Libby
  [422.8, 425.4, 179.1, 180.4, -3.87],
  [488, 490.4, 180.35, 182, -6.9], // Brackett
  [535.1, 536.25, 169.6, 171.3, -8.6],
  [549.1, 550.3, 227.5, 229.3, -8.6], // Cockerell
  [542.2, 543.9, 177, 178.15, -8.95],
  [216.55, 218.15, 365.05, 366.15, 2], // Cheyenne Arapaho
  [298.5, 300.1, 365.05, 366.15, 2],
  [216.55, 218.15, 411.7, 412.8, 2.14],
  [298.5, 300.1, 411.7, 412.8, 1.42],
  [230.4, 231.6, 387.65, 389.55, 2.2],
  [419.5, 421.1, 358.75, 359.9, -2.7], // Willard
  [364.05, 365.7, 358.75, 359.9, -1.5],
  [526.7, 527.9, 281.8, 283.6, -7.2], // Crosman
  [459.55, 461.05, 369.8, 370.9, -4.68], // Hallett
  [-312, -310.6, 130.95, 133.95, 11.4], // Bruce Curtis, landing
  [-312.45, -312, 130.95, 133.95, 11.16], // Bruce Curtis, lowest step
  [458.1, 459.2, 226.2, 227.8, -6.85], // Aden
];
/** Metres of ground round a floor that are level with it, how steeply it rises from there, and how far that goes. */
const LEVEL = 0.7, RISE = 0.3, REACH = 3;
/** How far the ground lies under the floor, and under its edges. */
const DEEP = 0.12, EDGE = 0.03;

/** Only corners of the net in one of these squares of 8 m are near a floor. */
const square = (x: number, z: number) => Math.floor(x / 8) * 4096 + Math.floor(z / 8);
const near = new Map<number, Floor[]>();
for (const floor of floors) {
  const [w, e, n, s] = floor;
  for (let x = Math.floor((w - REACH) / 8) * 8; x < e + REACH; x += 8)
    for (let z = Math.floor((n - REACH) / 8) * 8; z < s + REACH; z += 8) near.set(square(x, z), [...(near.get(square(x, z)) ?? []), floor]);
}

/** True on one of these floors, where no blades of grass may stand. */
export const onLanding = (x: number, z: number) => near.get(square(x, z))?.some(([w, e, n, s]) => x > w - 0.1 && x < e + 0.1 && z > n - 0.1 && z < s + 0.1) ?? false;

export const underLandings =
  (base: Elevation): Elevation =>
  (x, z) => {
    let y = base(x, z);
    for (const [w, e, n, s, top] of near.get(square(x, z)) ?? []) {
      const away = Math.hypot(Math.max(w - x, x - e, 0), Math.max(n - z, z - s, 0));
      if (away < REACH) y = Math.min(y, top - (away ? EDGE : DEEP) + Math.max(0, away - LEVEL) * RISE);
    }
    return y;
  };
