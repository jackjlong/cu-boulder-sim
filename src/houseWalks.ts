// Front walks of the chapter houses on University Hill, from the sidewalk to the foot of the steps, in campus metres.
// The hall draws the paving with `frontWalk`, and `turfMap` keeps grass off it. A walk already in the ground picture,
// such as the one at Chi Psi, needs no entry.
type Point = readonly [x: number, z: number];
export type HouseWalk = { house: string; path: readonly Point[]; half: number };

export const houseWalks: readonly HouseWalk[] = [
  { house: "Pi Kappa Phi", path: [[-566.65, -283.51], [-582.57, -282.53]], half: 0.89 },
  { house: "Pi Kappa Phi", path: [[-581.91, -279.07], [-582.07, -281.67]], half: 0.45 },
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
