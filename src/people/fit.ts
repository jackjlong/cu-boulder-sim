// Distances along the arm and above the floor in the unposed figure, in metres.
export const teeCuff = 0.168;
export const hems = { tee: 0.948, sweater: 0.944, hoodie: 0.963, jacket: 0.934 } as const;

const ramp = (start: number, end: number, value: number) => {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
};

/** Share of the wearer's extra girth to add along a vertex normal. Fit sleeves and skin
 * together, fading into the fixed sizes of the hands, socks, shoes and collar. */
export function fullness(zone: string, x: number, y: number, z: number) {
  if (zone !== "skin" && zone !== "top" && zone !== "bottom" && zone !== "under") return 0;
  x = Math.abs(x);
  if (x >= 0.43) return 0; // Wrists and hands, including fingertips below the hips.
  if (y < 0.85) {
    const knee = ramp(0.44, 0.5, y) * (1 - ramp(0.5, 0.6, y));
    return ramp(0.19, 0.36, y) * (0.25 + 0.55 * ramp(0.51, 0.85, y) - 0.16 * knee);
  }
  const arm = ramp(0.17, 0.28, x);
  const sleeve = 0.4 * (1 - ramp(0.34, 0.43, x));
  const trunk = 0.8 - 0.35 * ramp(1.08, 1.35, y);
  return (trunk + (sleeve - trunk) * arm) * (1 - ramp(1.33, 1.42, y) * (1 - ramp(0.095, 0.14, Math.hypot(x, z))));
}
