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
  /** For a place under the sky without `paths`: the gates, each with the direction out of it. */
  gates?: readonly { x: number; z: number; nx: number; nz: number }[];
  /** Builds the rooms. It may `yield` between parts, and the walk goes on meanwhile. */
  build(tools: Tools): Generator<void, Rooms>;
}

function inRing(ring: { x: number; z: number }[], x: number, z: number) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[j];
    const b = ring[i];
    if (a.z > z !== b.z > z && x < a.x + ((b.x - a.x) * (z - a.z)) / (b.z - a.z)) inside = !inside;
  }
  return inside;
}

/** True for an outline that the walker passes through: one around the middle of a room or a door. */
export const passes = ({ plan, doors }: Pick<Interior, "plan" | "doors">, ring: { x: number; z: number }[]) =>
  [...plan.map(([w, e, n, s]) => ({ x: (w + e) / 2, z: (n + s) / 2 })), ...doors].some(({ x, z }) => inRing(ring, x, z));
