import { boulderRoads, districtParts } from "../ground/boulderRoads.ts";
import type { GeoCollection, LineProps } from "../worlds/boulder/main-campus/grounds/types.ts";

type Street = { id: number; kind: string; width: number; line: number[][] };

export type RoadLine = {
  line: number[][];
  width: number;
  /** Direction along the line. Omitted for paving unsuitable for spawning a car. */
  traffic?: "both" | "forward" | "reverse";
  survey?: { ring: number[][]; depthAt: (x: number, z: number) => number };
};

/**
 * City street IDs are negative. The three older OSM sources overlap, and the ground is
 * painted from the first one that has a street: the campus edge, the campus
 * survey, then the wider districts.
 */
export function mappedRoads(edge: Street[], survey: GeoCollection<LineProps>, districts: Street[]) {
  const roads = new Map<number, RoadLine>();
  // The older district extract drops tags but assigns service ways (including
  // parking aisles) a 5 m width. Prefer through streets for a new drive.
  for (const { id, kind, width, line } of districts)
    if (kind === "road") roads.set(id, { line, width, traffic: width > 5 ? "both" : undefined });
  for (const { geometry, properties: p } of survey.features) {
    const id = Number(p.osm_id.slice(4));
    if (p.tunnel || p.class === "path" || p.class === "cycle") {
      const district = roads.get(id);
      if (district) delete district.traffic;
      continue;
    }
    const access = p.highway !== "service" && p.access !== "private" && p.access !== "no";
    const traffic = p.oneway === "yes" ? "forward" : p.oneway === "-1" ? "reverse" : "both";
    roads.set(id, { line: geometry.coordinates as number[][], width: p.width_m, traffic: access ? traffic : undefined });
  }
  for (const { id, kind, width, line } of edge.flatMap(districtParts)) {
    // The edge also contains walks and crossings. Broadway's two carriageways
    // are drawn as separate lines, in the direction of travel.
    let traffic: RoadLine["traffic"];
    if (kind === "broadway") traffic = "forward";
    else if (kind === "street") traffic = roads.has(id) ? roads.get(id)?.traffic : "both";
    roads.set(id, { line, width, traffic });
  }
  for (const road of boulderRoads) {
    const traffic = road.class === "Alley" ? undefined : road.oneway ? "forward" : "both";
    roads.set(road.id, { ...road, traffic });
  }
  return roads;
}
