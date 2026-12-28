// Front walks of the chapter houses on University Hill, from the sidewalk to the foot of the steps, in campus metres.
// The hall draws the paving with `frontWalk`, and `turfMap` keeps grass off it. A walk already in the ground picture,
// such as the one at Chi Psi, needs no entry.
type Point = readonly [x: number, z: number];
export type HouseWalk = { house: string; path: readonly Point[]; half: number };

export const houseWalks: readonly HouseWalk[] = [
  // A paved court inside the wall, the steps up from it, and flagstones along the terrace to the door.
  { house: "Delta Delta Delta", path: [[-258.5, 273.45], [-261.93, 273.45]], half: 1.1 },
  { house: "Delta Delta Delta", path: [[-260.45, 274.5], [-260.45, 276.6]], half: 1.45 },
  { house: "Delta Delta Delta", path: [[-260.5, 276.4], [-261.3, 280.5], [-261.3, 286.1]], half: 0.75 },
  { house: "Delta Delta Delta", path: [[-262, 285.38], [-263.75, 285.38]], half: 1.8 },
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
