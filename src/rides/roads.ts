import { boulderRoads, districtParts } from "../ground/boulderRoads.ts";
import type { GeoCollection, LineProps } from "../worlds/boulder/main-campus/grounds/types.ts";

type Street = { id: number; kind: string; width: number; line: number[][] };

export type RoadLine = { line: number[][]; width: number; survey?: { ring: number[][]; depthAt: (x: number, z: number) => number } };

/**
 * City street IDs are negative. The three older OSM sources overlap, and the ground is
 * painted from the first one that has a street: the campus edge, the campus
 * survey, then the wider districts.
 */
export function mappedRoads(edge: Street[], survey: GeoCollection<LineProps>, districts: Street[]) {
  const roads = new Map<number, RoadLine>();
  for (const { id, kind, width, line } of districts) if (kind === "road") roads.set(id, { line, width });
  for (const { geometry, properties: p } of survey.features) {
    if (p.tunnel || p.class === "path" || p.class === "cycle") continue;
    roads.set(Number(p.osm_id.slice(4)), { line: geometry.coordinates as number[][], width: p.width_m });
  }
  for (const { id, width, line } of edge.flatMap(districtParts)) roads.set(id, { line, width });
  for (const road of boulderRoads) roads.set(road.id, road);
  return roads;
}
