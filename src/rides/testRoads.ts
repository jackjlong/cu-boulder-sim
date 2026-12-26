import { readFileSync } from "node:fs";
import perimeter from "../../data/processed/boulder/main-campus/core/perimeter.json" with { type: "json" };
import { surfaces } from "../districts.ts";
import { buildProps, gradedGround, walkingSurface } from "../sites.ts";
import { layLand, measured } from "../ground/land.ts";
import { withBlankCanvas } from "../testWorld.ts";
import type { GeoCollection, LineProps } from "../worlds/boulder/main-campus/grounds/types.ts";
import { mappedRoads } from "./roads.ts";

// For the tests, which have no browser: the mapped roads and the ground the walker stands on.
const read = (name: string) =>
  JSON.parse(readFileSync(new URL(`../../data/processed/boulder/main-campus/grounds/${name}.geojson`, import.meta.url), "utf8"));
const roads: GeoCollection<LineProps> = read("roads");

export const testRoads = mappedRoads(perimeter.roads, roads, surfaces.streets);

/** The ground of the game, as campus.ts lays it. */
const drawn = layLand(gradedGround(measured)).elevationAt;
export const testGround = withBlankCanvas(() => walkingSurface(drawn, buildProps(drawn)));
