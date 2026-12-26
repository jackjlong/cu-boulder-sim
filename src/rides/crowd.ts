import type { InstancedMesh, Object3D } from "three";
import type { Point } from "./route.ts";

/**
 * Where the people near the player stand, read from the drawn figures. The
 * hips are the one part of each figure with these proportions. Call it between
 * `people.update` and culling, which shuffles the parts.
 */
export function readCrowd(scene: Object3D) {
  const figures = scene.getObjectByName("campus-pedestrians") as InstancedMesh | undefined;
  const crowd: Point[] = [];
  return () => {
    crowd.length = 0;
    if (!figures) return crowd;
    const m = figures.instanceMatrix.array;
    for (let i = 0; i < figures.count; i++) {
      const k = i * 16;
      const w = Math.hypot(m[k], m[k + 1], m[k + 2]),
        h = Math.hypot(m[k + 4], m[k + 5], m[k + 6]);
      if (w < 1.69 * h || w > 1.72 * h) continue;
      const d = Math.hypot(m[k + 8], m[k + 9], m[k + 10]);
      if (w > 0.25 && d > 1.13 * h && d < 1.2 * h) crowd.push({ x: m[k + 12], z: m[k + 14] });
    }
    return crowd;
  };
}
