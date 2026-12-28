import city from "./boulder.json" with { type: "json" };

const tails = new Map(city.tails.map(({ id, parts }) => [id, parts]));

/** Keep only the portions of district ways outside the new survey. */
export function districtParts<T extends { id: number; line: number[][] }>(road: T): T[] {
  return tails.get(road.id)?.map((line) => ({ ...road, line })) ?? [road];
}

export const hillArea = city.area;
export const streetOutlines = city.asphalt;

/** Signed distance to the mapped edges, including traffic islands. Each row
 * keeps enough neighbouring edges to measure across even the widest junction. */
function streetDepth(polygons: number[][][][]) {
  const rows = new Map<number, number[][]>();
  const row = (z: number) => Math.floor(z / 16);
  for (const ring of polygons.flat()) {
    for (let i = 1; i < ring.length; i++) {
      const [[x, z], [u, v]] = [ring[i - 1], ring[i]];
      const edge = [x, z, u - x, v - z];
      for (let j = row(Math.min(z, v)) - 1; j <= row(Math.max(z, v)) + 1; j++) {
        const list = rows.get(j);
        if (list) list.push(edge);
        else rows.set(j, [edge]);
      }
    }
  }
  return (x: number, z: number) => {
    let odd = false, best = 16 ** 2;
    for (const [a, b, dx, dz] of rows.get(row(z)) ?? []) {
      const u = x - a, v = z - b;
      if (b > z !== b + dz > z && u < dx * v / dz) odd = !odd;
      // A cut across a continuing street is not a kerb.
      if (a === -546 && dx === 0) continue;
      if (Math.abs(u) > Math.abs(dx) + 16) continue;
      const t = Math.min(1, Math.max(0, (u * dx + v * dz) / (dx * dx + dz * dz || 1)));
      best = Math.min(best, (u - t * dx) ** 2 + (v - t * dz) ** 2);
    }
    return (odd ? 1 : -1) * Math.sqrt(best);
  };
}

// The lane count and median width describe a street. A wheel uses its actual outline.
const survey = { ring: hillArea, depthAt: streetDepth(streetOutlines) };
export const boulderRoads = city.roads.map((road) => ({ ...road, kind: "road" as const, survey }));
