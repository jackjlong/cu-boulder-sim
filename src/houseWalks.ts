// Front walks of the chapter houses on University Hill, from the sidewalk to the foot of the steps, in campus metres.
// The hall draws the paving with `frontWalk`, and `turfMap` keeps grass off it. A walk already in the ground picture,
// such as the one at Chi Psi, needs no entry.
type Point = readonly [x: number, z: number];
export type HouseWalk = { house: string; path: readonly Point[]; half: number };

export const houseWalks: readonly HouseWalk[] = [
  { house: "Kappa Alpha Theta", path: [[-356.45, -217.6], [-356.45, -227.6]], half: 1.6 },
  // The 2020 laser shows these pale curves in the lawn: in at the north gate, past the porch to the south door, and out at the south gate.
  { house: "Pi Beta Phi", path: [[-654.6, 573.35], [-652, 574.3], [-650.2, 575.6], [-648.7, 577.3], [-647.8, 579.4], [-647.7, 585], [-647.7, 594], [-647.2, 598.4], [-645.4, 601.6], [-643.4, 605], [-641.6, 608.2], [-639.6, 609.6], [-638.4, 609.6]], half: 0.85 },
  { house: "Pi Beta Phi", path: [[-654.6, 597.2], [-651, 597.6], [-647.3, 598.6]], half: 0.85 },
  { house: "Pi Beta Phi", path: [[-648.1, 579.3], [-644.2, 579.3]], half: 1.7 },
  // The ground picture has no sidewalk on this side of 16th Street. The curve to the steps is in both photographs from the sidewalk.
  { house: "Gamma Phi Beta", path: [[-151.9, 447.5], [-151.9, 494]], half: 0.7 },
  { house: "Gamma Phi Beta", path: [[-152.5, 463.5], [-153.6, 463.5], [-154.7, 463.95], [-155.5, 465.1], [-155.85, 467], [-155.9, 470], [-155.95, 473.5], [-155.95, 478.2]], half: 0.575 },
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
