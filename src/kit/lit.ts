/** Where halls have lamps and doors, in scene metres. The kit notes them while it draws, and src/ground/lamps.ts makes them shine. */
export const lit = {
  lamps: [] as { x: number; y: number; z: number; style: "pole" | "gooseneck" | "globe" | "wall" }[],
  /** The middle of a doorway's head, a little way out from the wall. `wide` is the width of the door. */
  doors: [] as { x: number; y: number; z: number; wide: number }[],
};
