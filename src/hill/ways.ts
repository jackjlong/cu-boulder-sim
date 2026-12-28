import { extent } from "../districts.ts";
import { hillBox } from "./box.ts";
import map from "./map.json" with { type: "json" };

// The streets, walks and houses of the Hill as lines, for the map, the walking routes and the rides.

type Way = { line: number[][]; width: number };
const pairs = (flat: number[]) => Array.from({ length: flat.length / 2 }, (_, i) => [flat[i * 2] / 100, flat[i * 2 + 1] / 100]);
const of = (...kinds: number[]): Way[] => map.ways.filter(([kind]) => kinds.includes(kind)).map(([, width, ...line]) => ({ width: width / 100, line: pairs(line) }));

export const hillRoads = of(0, 1);
export const hillPaths = of(2);
export const hillCrossings = of(3);
export const hillRings = map.houses.map(({ ring }) => pairs(ring));

/** What the picture of the map covers: the painted land and the Hill. */
export const mapArea = { ...extent, left: hillBox.x0 };
export const mapWide = mapArea.right - mapArea.left,
  mapDeep = mapArea.bottom - mapArea.top;
