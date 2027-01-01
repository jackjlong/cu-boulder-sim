type Point = { x: number; z: number };

/** Fans sit closer together than a player is wide, so they stop only somebody who walks up to them. Whoever came down among them from
 * the air, or started the game there, walks out freely. `loose` is true while that happens, and it lasts until nobody is close. */
export function createRows() {
  let free = false;
  return (fans: Point[], { x, z }: Point, loose: boolean) => {
    if (loose) free = true;
    else if (!fans.some((f) => Math.hypot(f.x - x, f.z - z) < 0.56)) free = false;
    return free ? [] : fans.map((f) => ({ ...f, r: 0.18 }));
  };
}
