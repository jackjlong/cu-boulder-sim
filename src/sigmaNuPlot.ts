import type { Elevation } from "./site.ts";

// Surveyed fence runs and roof edges in local metres. Heights fit the slight
// drainage fall of the playing surfaces rather than the bank down to the alley.
export const court = { x: -712.1, z: -120.06, w: 14.42, d: 19.6 };
export const sand = { x: -727.64, z: -125.64, w: 12.24, d: 21.7 };
export const green = { x: -742.35, z: -127.67, w: 15.24, d: 5.9 };
export const paving = [
  { x: -703.04, z: -107.84, w: 3.42, d: 7.6 }, // beneath the pergola
  { x: -702.68, z: -119.31, w: 4.32, d: 15.34 }, // west porch and back walk
  { x: -697.77, z: -128.22, w: 14.14, d: 2.48 },
  { x: -720.415, z: -118.78, w: 2.21, d: 19.06 },
  { x: -727.64, z: -114.13, w: 12.24, d: 1.32 },
  { x: -741.97, z: -124.08, w: 15.98, d: 1.22 },
  { x: -677.38, z: -123.65, w: 3.12, d: 2.88 }, // North Annex patio
];
const patches = [court, sand, green, ...paving];
export const rise = 0.035;
export function onYardSurface(x: number, z: number) {
  if (x < -751 || x > -675 || z < -137 || z > -103) return false;
  return patches.some(p => Math.abs(x - p.x) <= p.w / 2 && Math.abs(z - p.z) <= p.d / 2);
}

export function courtGrade(base: Elevation): Elevation {
  return (x, z) => {
    const y = base(x, z);
    if (x < -751 || x > -702 || z > -108 || z < -138) return y;
    const pad = x > -720.45 ? court : x > -734.24 ? sand : green;
    const edge = Math.max(Math.abs(x - pad.x) - pad.w / 2, Math.abs(z - pad.z) - pad.d / 2);
    const level = pad === court ? 8.29 + (z - pad.z) * 0.014 : 8.06 + (z - sand.z) * 0.006;
    return y + (level - y) * Math.max(0, Math.min(1, 1 - edge / 1.5));
  };
}
