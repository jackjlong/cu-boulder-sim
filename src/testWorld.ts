import { readFileSync } from "node:fs";
import { surfaces } from "./districts.ts";
import { buildProps, collisionRings } from "./sites.ts";
import type { GeoCollection, LineProps } from "./worlds/boulder/main-campus/grounds/types.ts";

/** Runs a builder that letters or paints a canvas, which Node does not have. The picture stays blank. */
export function withBlankCanvas<T>(build: () => T): T {
  const blank: unknown = new Proxy(() => {}, {
    get: (_, key) => (key === Symbol.toPrimitive ? () => 1 : blank),
    set: () => true,
    apply: () => blank,
  });
  const scope = globalThis as { document?: unknown };
  scope.document = { createElement: () => ({ getContext: () => blank }) };
  try {
    return build();
  } finally {
    delete scope.document;
  }
}

const source = new URL("../data/processed/boulder/main-campus/grounds/roads.geojson", import.meta.url);
const roads: GeoCollection<LineProps> = JSON.parse(readFileSync(source, "utf8"));
// Rings are plans, so they do not depend on the ground height.
const { camera, walker } = collisionRings(withBlankCanvas(() => buildProps(() => 0)));

/** The rings and walks createCampus returns, which needs a browser. Only the trees are missing. */
export const campusWorld = {
  cameraRings: camera,
  rings: walker,
  walks: [
    ...roads.features
      .filter((f) => !f.properties.tunnel && ["path", "cycle"].includes(f.properties.class))
      .map((f) => f.geometry.coordinates as number[][]),
    ...surfaces.streets.filter((s) => s.kind !== "road").map((s) => s.line),
  ],
  trunks: [],
  nearTrunks: [],
};
