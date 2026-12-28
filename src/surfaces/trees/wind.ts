import { float, positionLocal, positionPrevious, renderGroup, sin, uniform, vec3, Fn } from "three/tsl";
import type { F, V3 } from "../frame.ts";

/** Seconds, now and one frame ago. The second one keeps moving leaves sharp in the temporal pass. */
export const windNow = uniform(0).setGroup(renderGroup);
export const windBefore = uniform(0).setGroup(renderGroup);
/** 0 still air, 1 a gentle breeze, 3 a gusty afternoon. */
export const windStrength = uniform(1).setGroup(renderGroup);

const push = (p: V3, time: F, amount: F, flutter: F) => {
  const phase = p.x.mul(0.13).add(p.z.mul(0.17));
  const gust = sin(time.mul(0.53).add(phase.mul(0.6))).mul(0.5).add(0.5);
  const lean = sin(time.mul(1.25).add(phase)).mul(0.6).add(sin(time.mul(2.1).add(phase.mul(2.3))).mul(0.3)).add(0.35);
  const bend = lean.mul(gust.mul(0.7).add(0.3)).mul(amount.mul(amount)).mul(0.06);
  const shake = sin(time.mul(5.3).add(p.x.mul(3.1)).add(p.y.mul(4.7)).add(p.z.mul(2.3))).mul(flutter).mul(gust.mul(0.8).add(0.2)).mul(0.011);
  return vec3(bend.add(shake), shake.mul(0.8), bend.mul(0.45).sub(shake.mul(0.6))).mul(windStrength);
};

/** Vertex position moved by wind, and first of all up by `lift` metres. Works on instances because their place is already applied
 * to `positionLocal`. */
export const windy = (amount: F, flutter: F, lift: F = float(0) as unknown as F) =>
  Fn(() => {
    const rest = positionLocal.add(vec3(0, lift, 0)).toVar() as V3;
    // Plants stay where they stand. Their place in the batch changes, so last frame's matrix may belong to another tree.
    positionPrevious.assign(rest.add(push(rest, windBefore as F, amount, flutter)));
    return rest.add(push(rest, windNow as F, amount, flutter));
  })();
