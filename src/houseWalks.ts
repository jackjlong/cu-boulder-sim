// Front walks of the chapter houses on University Hill, from the sidewalk to the foot of the steps, in campus metres.
// The hall draws the paving with `frontWalk`, and `turfMap` keeps grass off it. A walk already in the ground picture,
// such as the one at Chi Psi, needs no entry.
type Point = readonly [x: number, z: number];
export type HouseWalk = { house: string; path: readonly Point[]; half: number };

export const houseWalks: readonly HouseWalk[] = [
  // Red flagstones on a slant to the front terrace, from the laser survey. The house draws its own slabs.
  { house: "Alpha Phi", path: [[-258.7, 304.1], [-266, 308.4], [-275.64, 313.83], [-277.85, 315.01]], half: 1.05 },
  // Its terrace, in two strips, and the short path from the terrace round to the bay.
  { house: "Alpha Phi", path: [[-282.3, 311.7], [-282.3, 320.5]], half: 1.9 },
  { house: "Alpha Phi", path: [[-281, 319.4], [-276.2, 319.4]], half: 1.6 },
  { house: "Alpha Phi", path: [[-275, 319.5], [-272.9, 320.6], [-272.3, 323.4]], half: 0.7 },
];

const strips = houseWalks.map(({ path, half }) => {
  const xs = path.map(([x]) => x), zs = path.map(([, z]) => z);
  return { path, half, west: Math.min(...xs) - half, east: Math.max(...xs) + half, north: Math.min(...zs) - half, south: Math.max(...zs) + half };
});

/** Metres from a point to the nearest part of a path. */
export function fromPath(path: readonly Point[], x: number, z: number) {
  let near = Infinity;
  for (let i = 1; i < path.length; i++) {
    const [ax, az] = path[i - 1], dx = path[i][0] - ax, dz = path[i][1] - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    near = Math.min(near, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }
  return near;
}

export function onHouseWalk(x: number, z: number) {
  for (const { path, half, west, east, north, south } of strips)
    if (x >= west && x <= east && z >= north && z <= south && fromPath(path, x, z) <= half) return true;
  return false;
}
