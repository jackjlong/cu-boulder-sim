import { fract, interleavedGradientNoise, mix, positionWorld, screenCoordinate, smoothstep, vec3 } from "three/tsl";
import { near, type F, type Frame, type V3 } from "./frame.ts";
import { topOver } from "./shelter.ts";
import { frameTick } from "./softShadow.ts";

/**
 * Rain throws dirt from the ground against the foot of a wall. The height picture gives the ground, the step or the low roof a
 * metre in front of the wall, so the dirt follows a slope, and a wall under a porch or a deep eave stays clean. `uneven` is
 * any slow noise around 0.5.
 */
export const splash = (f: Frame, uneven: F) => {
  // At the edge of a roof the picture passes through every height within one of its cells, and a stripe of dirt would run up the
  // wall there. Two places further apart than a cell tell such an edge from the ground. Their distance varies, which softens the end.
  const spread = fract(interleavedGradientNoise(screenCoordinate.xy).add(frameTick.mul(0.61803))).mul(0.5).add(0.3);
  const at = positionWorld.xz.add(f.n.xz.mul(1.1)), aside = f.t.xz.mul(spread), one = topOver(at.add(aside)).toVar(), two = topOver(at.sub(aside)).toVar();
  const level = smoothstep(0.8, 0.4, one.sub(two).abs());
  const above = positionWorld.y.sub(one.min(two)).toVar(), reach = uneven.mul(0.6).add(0.03).max(0.06).toVar();
  const wet = smoothstep(reach, reach.mul(0.15), above).mul(smoothstep(-0.5, -0.25, above)).mul(level).mul(smoothstep(0.5, 0.2, f.n.y.abs())).mul(near(f, 0.2));
  return mix(vec3(1), vec3(0.82, 0.775, 0.71), wet) as V3;
};
