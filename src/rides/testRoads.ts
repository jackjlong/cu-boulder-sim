import { readFileSync } from "node:fs";
import perimeter from "../../data/processed/boulder/main-campus/core/perimeter.json" with { type: "json" };
import { surfaces } from "../districts.ts";
import { buildProps, gradedGround, walkingSurface } from "../sites.ts";
import { continuousHeight, interpolateCells } from "../terrain.ts";
import { withBlankCanvas } from "../testWorld.ts";
import type { GeoCollection, GreenProps, LineProps } from "../worlds/boulder/main-campus/grounds/types.ts";
import { mappedRoads } from "./roads.ts";

// For the tests, which have no browser: the mapped roads and the ground the walker stands on.
const read = (name: string) =>
  JSON.parse(readFileSync(new URL(`../../data/processed/boulder/main-campus/grounds/${name}.geojson`, import.meta.url), "utf8"));
const roads: GeoCollection<LineProps> = read("roads");
const greens: GeoCollection<GreenProps> = read("greens");

export const testRoads = mappedRoads(perimeter.roads, roads, surfaces.streets);

/** The same sampled ground as campus.ts, which needs a browser to load. */
function sampledGround() {
  const cell = 12;
  const slots = new Map<string, { sum: number; n: number }>();
  const add = ([x, z, y]: number[]) => {
    const key = `${Math.floor(x / cell)},${Math.floor(z / cell)}`;
    const slot = slots.get(key) ?? { sum: 0, n: 0 };
    slot.sum += y;
    slot.n += 1;
    slots.set(key, slot);
  };
  for (const { geometry } of roads.features) (geometry.coordinates as number[][]).forEach(add);
  for (const { geometry } of greens.features) (geometry.coordinates as number[][][])[0].forEach(add);
  const height = new Map([...slots].map(([key, { sum, n }]) => [key, sum / n]));
  return gradedGround(continuousHeight(interpolateCells(height, cell), cell));
}

const drawn = sampledGround();
export const testGround = withBlankCanvas(() => walkingSurface(drawn, buildProps(drawn)));
