import type { Group } from "three";
import type { Species } from "./surfaces/index.ts";
import type { Facade } from "./worlds/boulder/main-campus/core/facade.ts";

// What one building or outdoor place adds to the campus. Each lives in its own
// module, and src/sites.ts lists them all. docs/DEVELOPMENT.md has an example.
// A site module must not import campus.ts, terrain.ts, perimeter.ts or sites.ts,
// because those read the list.

/** Ground height at x (east) and z (south), in metres. */
export type Elevation = (x: number, z: number) => number;
/** Height of the drawn step at a place, or null where there is no stair. */
export type Treads = (x: number, z: number) => number | null;
export type Ring = { x: number; z: number }[];

/** Ground to keep free of trees: a box, a circle, or a test of your own. */
export type Area =
  | readonly [west: number, east: number, north: number, south: number]
  | { readonly x: number; readonly z: number; readonly r: number }
  | ((x: number, z: number) => boolean);

/** A tree placed by hand, such as one that frames a doorway in a photograph. */
export interface Specimen {
  x: number;
  z: number;
  height: number;
  /** Crown radius. */
  crown: number;
  form?: "broadleaf" | "conifer";
  species?: Species;
  /** Keep full detail and a shadow however far away the walker is. */
  detailed?: boolean;
}

export interface Model {
  group: Group;
  /** How the group is skipped when out of view. "whole" hides it all at once,
   * "parts" trims its instanced meshes, and "both" is the default. Use "none"
   * for a group that moves or draws a mirror. */
  cull?: "both" | "whole" | "parts" | "none";
  /** Runs before every frame. */
  animate?: () => void;
}

/** Collision outlines. They are plans, so they never depend on ground height. */
export interface Outlines {
  /** Walls that stop the walker and the camera. Trees keep off them too. */
  rings?: Ring[];
  /** Low things that stop the walker only: rails, planters, benches. */
  low?: Ring[];
  /** High things that stop the camera only: lamps, parasols. */
  high?: Ring[];
  /** Outlines with soft shade where they meet the ground. The same as `rings` unless given. */
  shade?: Ring[];
}

export interface Props extends Model, Outlines {
  /** See `Site.walk`. For a surface that is worked out while building. */
  walk?: (base: Elevation) => Elevation;
  /** See `Site.treads`. */
  treads?: (base: Elevation) => Treads;
  /** Runs once the shared halls exist, to borrow one of their materials. */
  finish?: (buildings: Group) => void;
}

export interface Site extends Outlines {
  name: string;
  /** Mapped buildings this site draws, so nothing else does. A core building goes
   * by its name or its id ("way/123"), a district building by its number. */
  footprints?: readonly (string | number)[];
  /** `rings` are all of the walls, so the mapped outlines of `footprints` stop nobody. For a building with open porches. */
  ownWalls?: boolean;
  /** Only the walls as drawn stop people and the camera. The map also closes the open ground under a building's bridges and overhangs. */
  asDrawn?: boolean;
  /** Draws each of the core `footprints` into the shared wall, roof and trim
   * batches. Without it, the site's own `build` or `props` must draw them. */
  facade?: (f: Facade) => void;
  /** Undersides of low outdoor roofs that the walking camera can hit. */
  covers?: readonly (readonly [west: number, east: number, north: number, south: number, underside: number])[];
  /** The same for the porches and overhangs of a hall, worked out from its plan. */
  hoods?: Site["covers"];
  /** Digs or levels the ground. The drawn ground and the walker both follow it. */
  grade?: (base: Elevation) => Elevation;
  /** Lifts the walker over stairs, ramps and decks. The drawn ground stays. */
  walk?: (base: Elevation) => Elevation;
  /** The level steps as they are drawn, for the student's soles, where `walk` is a smooth slope over them. */
  treads?: (base: Elevation) => Treads;
  /** Outline of sports turf. No trees grow on it. */
  field?: number[][];
  /** No tree at all may stand here. */
  clear?: readonly Area[];
  /** No invented tree may stand here. Surveyed trees stay. */
  clearPlanted?: readonly Area[];
  trees?: readonly Specimen[];
  /** Outdoor pieces that need only the ground. Built before the trees are placed. */
  props?: (ground: Elevation) => Props;
  /** The building. `buildings` holds the shared halls, whose materials it can
   * borrow. Its fixed parts are merged into one mesh per material afterwards. */
  build?: (ground: Elevation, buildings: Group) => Model;
}
