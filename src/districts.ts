import { districtParts } from "./ground/boulderRoads.ts";
import hill from "../data/processed/boulder/districts/hill.json" with { type: "json" };
import heights from "../data/processed/boulder/districts/hillHeights.json" with { type: "json" };
import existing from "../data/processed/boulder/districts/sites.json" with { type: "json" };
import survey from "../data/processed/boulder/districts/surfaces.json" with { type: "json" };

// Whatever has a height is drawn as a home by hillHomes.ts. The window layout and floor count are inferred.
const floors = (height: number) => Math.max(1, Math.round((height - 2) / 3.1));
const scanned: Record<string, number[]> = heights;
export const sites = [
  // The older outlines had no heights. scripts/scan/hillHeights.py measured those from campus to Baseline Road.
  ...existing.map((b) => {
    const roof = scanned[b.id];
    return roof ? { ...b, height: roof[0], roof, levels: floors(roof[0]) } : b;
  }),
  ...hill.map(({ id, ring, height }) => ({ id, ring, height, district: 0, name: "", entrances: [], levels: floors(height) })),
];
export const surfaces = { ...survey, streets: survey.streets.flatMap(districtParts) };

// The mapped area. Its paint covers this much.
export const extent = { left: -1216, top: -1170, right: 2781, bottom: 1818 };
export const width = extent.right - extent.left,
  depth = extent.bottom - extent.top;
export const works = [
  [
    [378, 254],
    [474, 254],
    [474, 343],
    [378, 343],
  ],
  // Business field. The fence keeps clear of the Leeds yard, its drive and the sidewalk along Regent Drive.
  [
    [684, 280],
    [792, 273],
    [792, 343],
    [768, 387],
    [715, 434],
    [700, 420],
    [690, 410],
    [684, 405.5],
  ],
];
export const ringOf = (ring: number[][]) => ring.map(([x, z]) => ({ x, z }));
// The level-one connector between ITLL and the Discovery Learning
// Center spans Regent's west walkway. OSM way 242655942 continues below.
export const engineeringBridge = 706728928;
/** Mapped walls and work fences. `left` are buildings that bring walls of their own. */
export const wallsWithout = (left: Set<string | number>) =>
  [...sites.filter((b) => b.id !== engineeringBridge && !left.has(b.id)).map((b) => b.ring), ...works].map(ringOf);
export const districtWalls = wallsWithout(new Set());
// Short independent rail sections leave the bridge heads open. The 19th Street way runs down the bank before it
// becomes a bridge. src/ground/bridges.ts draws the two bridges by the campus, and perimeter.ts the rails of the third.
export const rails: number[][][] = [];
export const eastRails: number[][][] = [];
const bridgeFrom = new Map([[896855306, 9], [665208361, 1], [663976513, 1]]);
for (const { id, line } of surfaces.streets) {
  for (let i = bridgeFrom.get(id) ?? Infinity; i < line.length; i++) {
    const [x, z] = line[i - 1],
      [a, b] = line[i],
      dx = a - x,
      dz = b - z,
      length = Math.hypot(dx, dz);
    for (const side of [-1, 1]) {
      const at = (u: number, r: number) => [
        x + dx * u + (side * r * dz) / length,
        z + dz * u - (side * r * dx) / length,
      ];
      rails.push([at(0, 1.85), at(1, 1.85), at(1, 1.99), at(0, 1.99)]);
      if (id === 663976513) eastRails.push(rails[rails.length - 1]);
    }
  }
}
export const banks = surfaces.water.map(ringOf);

// ---- Lines of the map, for the plan on the screen ----
export function pathLength(line: number[][]) {
  let length = 0;
  for (let i = 1; i < line.length; i++)
    length += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
  return length;
}

export function osmNumber(id: string) {
  return Number(id.slice(4));
}

function distToPolyline(x: number, z: number, line: number[][]) {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const ax = line[i - 1][0],
      az = line[i - 1][1],
      bx = line[i][0],
      bz = line[i][1];
    const dx = bx - ax,
      dz = bz - az,
      span2 = dx * dx + dz * dz;
    const t = span2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / span2)) : 0;
    best = Math.min(best, Math.hypot(x - (ax + t * dx), z - (az + t * dz)));
  }
  return best;
}

// Keep only the off-campus tail of a district continuation. The surveyed
// clip already owns the Main Campus vertices, and several district copies
// drift several metres off that clip.
export function continuationTails(line: number[][], surveys: number[][][]) {
  const tails: number[][][] = [];
  let current: number[][] = [];
  const far = (x: number, z: number) => surveys.every((survey) => distToPolyline(x, z, survey) > 1.25);
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1],
      b = line[i];
    if (far(a[0], a[1]) || far(b[0], b[1]) || far((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) {
      if (!current.length) current.push(a);
      current.push(b);
    } else if (current.length) {
      tails.push(current);
      current = [];
    }
  }
  if (current.length) tails.push(current);
  return tails;
}
