// Street end of the existing 1.8 m paved path, and surveyed centre of the lodge entrance.
// The mapped walk aims at the old estimated porch, slightly north of the measured steps.
const sidewalk = { x: -341.1, z: 203.36 };
export const lodgeDoor = { x: -326.2, z: 202.35 };
export const lodgeStop = { ...sidewalk, yaw: Math.atan2(sidewalk.x - lodgeDoor.x, sidewalk.z - lodgeDoor.z) };
export const apron = { west: -332.2, east: -331.14, half: 1.65 };

type Spot = readonly [x: number, z: number];
// Pairs of points, one on the edge of the lawn and one just inside a wall. The bed runs from the north bay to the steps.
// Its edge was read from the newest photograph. The south side is hidden there and repeats the north one.
const north: readonly (readonly [Spot, Spot])[] = [
  [[-321.6, 184.35], [-321.6, 186.1]], [[-323.4, 184.4], [-322.4, 186.4]], [[-325.3, 184.75], [-323.6, 187.2]], [[-327.2, 185.5], [-323.6, 190.4]],
  [[-329.1, 186.6], [-326, 190.4]], [[-330.4, 188.1], [-326, 190.7]], [[-330.75, 190.1], [-326, 191.4]], [[-330.3, 192.3], [-326, 192.6]],
  [[-329.75, 194], [-326, 194.2]], [[-329.95, 195.2], [-326, 196.3]], [[-330.75, 196], [-329.3, 196.4]], [[-331.7, 196.7], [-329.3, 197]],
  [[-332.05, 198], [-329.3, 198.1]], [[-332.1, 199.4], [-329.3, 199.5]], [[-332.02, 200.66], [-329.3, 201]],
];
export const bedStrips = [north, north.map(([a, b]) => [a, b].map(([x, z]): Spot => [x, 2 * lodgeDoor.z - z]) as unknown as readonly [Spot, Spot])];
const outlines = bedStrips.map((strip) => [...strip.map(([edge]) => edge), ...strip.map(([, wall]) => wall).reverse()]);

export function inLodgeBed(x: number, z: number) {
  if (x < -332.2 || x > -321.5 || Math.abs(z - lodgeDoor.z) > 18.1) return false;
  const ring = outlines[z < lodgeDoor.z ? 0 : 1];
  let within = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[j];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) within = !within;
  }
  return within;
}

/** Ground without grass: the walk, its pad and the beds beside it. */
export function onLodgeWalk(x: number, z: number) {
  if (inLodgeBed(x, z)) return true;
  if (x < sidewalk.x || x > lodgeDoor.x || Math.abs(z - lodgeDoor.z) > 2.2) return false;
  if (x >= apron.west - 0.1) return Math.abs(z - lodgeDoor.z) < apron.half + 0.1;
  const center = sidewalk.z - (x - sidewalk.x) * 1.55 / 12.46;
  return Math.abs(z - center) < 1;
}
