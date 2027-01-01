import farrand from "../data/processed/boulder/main-campus/core/farrand.json" with { type: "json" };
import perimeter from "../data/processed/boulder/main-campus/core/perimeter.json" with { type: "json" };
import type { Site } from "./site.ts";

// Open turf with no building of its own.

export const farrandFieldSite: Site = {
  name: "Farrand Field",
  field: farrand.ring,
  // Keep a window between groves from the lawn to Farrand Hall.
  clearPlanted: [[350, 399, 274, 306]],
  // The laser scan has two boxes at the kerb of Wardenburg Drive, 14 m long and 0.9 m high, most likely parked buses.
  grade: (base) => (x, z) => {
    // South of Baker Hall the walk ends 1.5 m above the street. The scan caught its edge now high and now low, and the kerb
    // went up and down with it. An even bank joins the two levels.
    if (x > 211.5 && x < 253 && z > 246 && z < 248) return base(x, 246) + ((base(x, 248) - base(x, 246)) * (z - 246)) / 2;
    if (x < 230 || x > 272 || z < 338 || z > 347) return base(x, z);
    const [lawn, street] = [base(x, 338), base(x, 347)];
    return Math.min(base(x, z), lawn + ((street - lawn) * (z - 338)) / 9);
  },
};

export const franklinFieldSite: Site = { name: "Franklin Field", field: perimeter.field.ring };
