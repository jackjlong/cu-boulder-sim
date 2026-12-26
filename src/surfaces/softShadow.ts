import { float, Fn, fract, interleavedGradientNoise, screenCoordinate, texture, uniform, vec2, vogelDiskSample } from "three/tsl";
import type { DepthTexture, LightShadow, NodeBuilder } from "three/webgpu";
import { isLeafy } from "./material.ts";
import type { F, V3 } from "./frame.ts";

/** Changes every frame, so the temporal pass averages the shadow samples into a clean soft edge. */
export const frameTick = uniform(0);

/** Soft sun edge: seven taps on a turning disk, or four on leaves, where the sprays hide the grain. `radius` is in shadow map pixels. */
export const softShadow = Fn(({ depthTexture, shadowCoord, shadow }: { depthTexture: DepthTexture; shadowCoord: V3; shadow: LightShadow }, builder: NodeBuilder) => {
  const texel = shadow.radius / shadow.mapSize.width;
  const turn = fract(interleavedGradientNoise(screenCoordinate.xy).add(frameTick.mul(0.61803))).mul(Math.PI * 2);
  const taps = isLeafy(builder.material) ? 4 : 7;
  let sum = float(0) as unknown as F;
  for (let i = 0; i < taps; i++) {
    const at = shadowCoord.xy.add(vogelDiskSample(i, taps, turn).mul(vec2(texel)));
    sum = sum.add(texture(depthTexture, at).compare(shadowCoord.z)) as unknown as F;
  }
  return sum.div(taps);
});
