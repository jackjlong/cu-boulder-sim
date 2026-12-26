import { Group, MathUtils, type Object3D } from "three";

/** A door the walker goes through. The leaves swing open by themselves and never block. */
export interface DoorSpec {
  /** Middle of the doorway at floor level, in world metres. */
  x: number;
  y: number;
  z: number;
  /** Clear width, with both leaves open. */
  width: number;
  /** `x` when you walk east or west through it, `z` when you walk north or south. */
  way: "x" | "z";
  leaves?: 1 | 2;
  /** Which end a single leaf hangs from: the low or the high coordinate. */
  hinge?: "low" | "high";
  /** Which way it opens: toward higher or lower coordinates, or away from the walker. */
  swing?: "up" | "down" | "both";
  /** Leads outside. The map can send the walker here. */
  name?: string;
  /** The place on the map that this door belongs to, when it differs from the building's name. */
  place?: string;
}

const REACH = 2.7;
const OPEN = 1.5;

/** One moving door. `leaf(width)` draws a single leaf that hangs at x 0, runs along +x and stands on y 0. */
export function createDoor(spec: DoorSpec, leaf: (width: number) => Object3D) {
  const { x, y, z, width, way, leaves = 1, hinge = "low", swing = "both" } = spec;
  const group = new Group();
  group.position.set(x, y, z);
  // Leaves are drawn along x. Turn the frame for a door in a wall that runs north and south.
  if (way === "x") group.rotation.y = -Math.PI / 2;
  const span = width / leaves;
  const pivots: { pivot: Group; sign: number }[] = [];
  for (let i = 0; i < leaves; i++) {
    const pivot = new Group();
    const low = leaves === 2 ? i === 0 : hinge === "low";
    pivot.position.x = low ? -width / 2 : width / 2;
    const drawn = leaf(span);
    if (!low) drawn.rotation.y = Math.PI;
    pivot.add(drawn);
    group.add(pivot);
    pivots.push({ pivot, sign: low ? 1 : -1 });
  }
  let angle = 0;
  let target = 0;
  return {
    group,
    spec,
    get open() {
      return Math.abs(angle) / OPEN;
    },
    /** True while the leaves are moving. */
    update(feet: { x: number; y: number; z: number }, dt: number, held = false) {
      const across = way === "x" ? feet.x - x : feet.z - z;
      const along = way === "x" ? feet.z - z : feet.x - x;
      const near =
        !held && Math.abs(feet.y - y) < 1.2 && Math.abs(across) < REACH && Math.abs(along) < width / 2 + 1.1;
      if (near && !target) {
        // Away from the walker, and it keeps that side until it has closed again.
        const away = swing === "both" ? -Math.sign(across || 1) : swing === "up" ? 1 : -1;
        target = OPEN * away * (way === "x" ? 1 : -1);
        if (Math.sign(angle) === -Math.sign(target) && Math.abs(angle) > 0.05) target = -target;
      } else if (!near) target = 0;
      if (Math.abs(angle - target) < 0.002) {
        if (angle === target) return false;
        angle = target;
      } else angle = MathUtils.damp(angle, target, target ? 6 : 2.6, dt);
      for (const { pivot, sign } of pivots) pivot.rotation.y = angle * sign;
      return true;
    },
  };
}
export type Door = ReturnType<typeof createDoor>;
