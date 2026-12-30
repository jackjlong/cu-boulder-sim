// Front edge of the shops to the public walk. Widths rounded from Boulder
// Impervious Surfaces (Sidewalk), trimmed at the parking entrances and alleys.
// The private thresholds and square planting wells are estimates.
export const aprons = [
  // West on 13th, including the foot of the Ellwood steps and The Sink corner.
  [-469.1, -464.6, -42.6, -11.9], [-496, -464.6, -11.9, -6.2],
  [-474.85, -469.1, -27.41, -25.4],
  [-508.5, -462.9, 3.9, 7.5], [-473, -462.9, 7.5, 140],
  [-495, -462.9, 140, 145.9], [-508, -462.9, 162.3, 164.5], [-470.2, -462.9, 164.5, 187],
  // East on 13th and the plaza opposite The Sink.
  [-453.4, -450.5, -39, -11.3], [-452.6, -437.4, -11.3, -6.3],
  [-451.2, -444.5, 4.4, 12.9], [-450.2, -445.6, 17.8, 30.2],
  [-450.3, -445.1, 41, 63.7], [-450.3, -446.1, 69.9, 139.8],
  // College Avenue. Keep the service lane open at both ends.
  [-450.3, -408.4, 139.8, 146.4], [-400, -370.5, 142, 146.3],
  [-451.6, -407.6, 158.5, 164.5], [-402.6, -366, 160, 164.3],
] as const;

/** Keep the lawn from sprouting through the shop paving. */
export function onForecourt(x: number, z: number) {
  if (x < -510 || x > -365 || z < -43 || z > 188) return false;
  return aprons.some(([west, east, north, south]) => x >= west && x <= east && z >= north && z <= south);
}
