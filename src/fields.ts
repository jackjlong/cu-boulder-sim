import farrand from "../data/processed/boulder/main-campus/core/farrand.json" with { type: "json" };
import perimeter from "../data/processed/boulder/main-campus/core/perimeter.json" with { type: "json" };
import type { Site } from "./site.ts";

// Open turf with no building of its own.

export const farrandFieldSite: Site = {
  name: "Farrand Field",
  field: farrand.ring,
  // Keep a window between groves from the lawn to Farrand Hall.
  clearPlanted: [[350, 399, 274, 306]],
};

export const franklinFieldSite: Site = { name: "Franklin Field", field: perimeter.field.ring };
