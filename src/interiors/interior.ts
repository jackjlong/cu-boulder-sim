import type { Group } from "three";
import type { P3, Shapes } from "./collider.ts";
import type { createExtras } from "../people/extras.ts";
import type { DoorSpec } from "./doors.ts";

/** An area seen from above: west, east, north and south edges, in metres. */
export type Plan = readonly [west: number, east: number, north: number, south: number];
/** A solid block of space: west, east, bottom, top, north, south. */
export type Space = readonly [x0: number, x1: number, y0: number, y1: number, z0: number, z1: number];

/** What a building's `build` returns. */
export interface Rooms {
  group: Group;
  shapes: Shapes;
  /** Makes this building's light grid the one that lights people and furniture. */
  light?: () => void;
  /** Hides the parts that cannot be seen from this eye. */
  show?: (x: number, y: number, z: number) => void;
  /** An optional action at the player's position, shared by the hint and F key. */
  prompt?: (x: number, z: number) => string | undefined;
  action?: (x: number, z: number) => { does: string; run: () => void } | undefined;
  /** Runs before each frame while the rooms are drawn. */
  animate?: (seconds: number, dt: number, feet: { x: number; y: number; z: number }, locked: boolean) => void;
}

/** Parts of the game that rooms may use. They come from the game, so that a building's plan can be read without a page. */
export interface Tools {
  createExtras: typeof createExtras;
}

/** One building that can be entered. `src/interiors/list.ts` lists them. See docs/DEVELOPMENT.md. */
export interface Interior {
  name: string;
  /** Rooms are built when the walker is this close to the plan, and drawn within `far`. */
  near?: number;
  far?: number;
  /** Every room and every open doorway, right through the outer wall and about 0.6 m beyond it.
   * Here the building's own outline no longer stops the walker, so the outer walls must be in `shapes`. */
  plan: readonly Plan[];
  /** Names for parts of the plan, first match first, where they differ from `name`. The place label shows them. */
  parts?: readonly { name: string; plan: Plan }[];
  /** The floor a map jump lands on, in world height. */
  entry: number;
  doors: readonly DoorSpec[];
  /** The building has other entrances that lead nowhere yet. The map keeps those that are not beside one of `doors`. */
  partial?: boolean;
  /** Names of the campus groups that draw the outside. */
  shell: readonly string[];
  /** Space to empty when the rooms are drawn: the rooms themselves, and each door and window through the wall. */
  hollow: readonly Space[];
  /** Ground that must not be drawn, because rooms are below it. Keep it inside the outer walls. */
  dug?: readonly Plan[];
  /** Lines to walk along, floor by floor, for the guide. They join wherever a corner of one touches another. */
  paths?: readonly (readonly P3[])[];
  /** Builds the rooms. It may `yield` between parts, and the walk goes on meanwhile. */
  build(tools: Tools): Generator<void, Rooms>;
}
