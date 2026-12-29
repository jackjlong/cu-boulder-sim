// Front walks of the chapter houses on University Hill, from the sidewalk to the foot of the steps, in campus metres.
// The hall draws the paving with `frontWalk`, and `turfMap` keeps grass off it. A walk already in the ground picture,
// such as the one at Chi Psi, needs no entry.
type Point = readonly [x: number, z: number];
export type HouseWalk = { house: string; path: readonly Point[]; half: number };

export const houseWalks: readonly HouseWalk[] = [
  // Red flagstones on a slant to the front terrace, from the laser survey. The house draws its own slabs.
  { house: "Alpha Phi", path: [[-258.7, 304.1], [-266, 308.4], [-275.64, 313.83], [-278.3, 315.25]], half: 1.05 },
  // Its terrace, in two strips, and the short path from the terrace round to the bay.
  { house: "Alpha Phi", path: [[-282.3, 311.7], [-282.3, 320.5]], half: 1.9 },
  { house: "Alpha Phi", path: [[-281, 319.4], [-276.2, 319.4]], half: 1.6 },
  { house: "Alpha Phi", path: [[-275.6, 319.5], [-272.9, 320.6], [-272.22, 323.8]], half: 0.7 },
  // Keep grass off the diagonal flight between the flagstones and the terrace.
  { house: "Alpha Phi", path: [[-278.3, 315.25], [-280.6, 316.46]], half: 1.45 },
  // The walk to the house, then the pads under the sidewalk steps.
  { house: "Kappa Kappa Gamma", path: [[-587.8, -182.2], [-587.8, -171.6]], half: 1.25 },
  { house: "Kappa Kappa Gamma", path: [[-587.8, -186.4], [-587.8, -181.9]], half: 1.7 },
  { house: "Kappa Kappa Gamma", path: [[-590.6, -187.2], [-585, -187.2]], half: 0.6 },
  // The steps rise almost straight from the sidewalk. The brick anchor lies in the lawn at the corner, and the court is paved.
  { house: "Delta Gamma", path: [[-593.35, 8], [-593.35, 9]], half: 1.35 },
  { house: "Delta Gamma", path: [[-579.9, 12.4], [-575.5, 9.5]], half: 0.42 },
  { house: "Delta Gamma", path: [[-579.77, 11.29], [-578.83, 12.71]], half: 0.42 },
  { house: "Delta Gamma", path: [[-577.19, 8.73], [-576.23, 8.87], [-575.47, 9.5], [-575.21, 10.43], [-575.46, 11.36]], half: 0.42 },
  { house: "Delta Gamma", path: [[-596.5, 29], [-584.6, 29]], half: 2.95 },
  { house: "Theta Xi", path: [[-551.2, 55.33], [-548.8, 55.33]], half: 0.68 },
  { house: "Kappa Alpha Theta", path: [[-356.45, -217.6], [-356.45, -227.6]], half: 1.6 },
  // The 2020 laser shows these pale curves in the lawn: in at the north gate, past the porch to the south door, and out at the south gate.
  { house: "Pi Beta Phi", path: [[-654.6, 573.35], [-652, 574.3], [-650.2, 575.6], [-648.7, 577.3], [-647.8, 579.4], [-647.7, 585], [-647.7, 594], [-647.2, 598.4], [-645.4, 601.6], [-643.4, 605], [-641.6, 608.2], [-639.6, 609.6], [-638.4, 609.6]], half: 0.85 },
  { house: "Pi Beta Phi", path: [[-654.6, 597.2], [-651, 597.6], [-647.3, 598.6]], half: 0.85 },
  { house: "Pi Beta Phi", path: [[-648.1, 579.3], [-644.2, 579.3]], half: 1.7 },
  // The pale strip in the laser returns runs straight out to Broadway. The patio crosses it at the door.
  { house: "Sigma Alpha Epsilon", path: [[-174.65, 284.73], [-172.57, 281.91]], half: 0.9 },
  { house: "Sigma Alpha Epsilon", path: [[-172.01, 288.9], [-179.33, 283.48]], half: 1.88 },
  // On both sides of the steps through the wall, and a strip from there around the porch and along the house.
  { house: "Phi Kappa Psi", path: [[-607.37, -216.9], [-607.37, -219], [-607.09, -220.6], [-607.09, -223.2]], half: 0.85 },
  { house: "Phi Kappa Psi", path: [[-607.4, -220.4], [-608.7, -222], [-610.1, -223.05], [-612.4, -224.15], [-616.6, -224.4]], half: 0.55 },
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
