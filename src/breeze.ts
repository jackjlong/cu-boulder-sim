import type { Node } from "three/webgpu";
import { Fn, dot, renderGroup, sin, smoothstep, uniform, vec2 } from "three/tsl";

/** Elapsed animation seconds. Leave at zero for reduced motion and stills. */
export const breezeTime = uniform(0).setGroup(renderGroup);

// Travel eastward across campus. The phase depends only on world position
// and time, so camera movement and tree rebatching never restart a gust.
export const campusBreeze = Fn(([p]: [Node<"vec2">]) => {
  const wave = sin(dot(p, vec2(0.31, 0.14)).sub(breezeTime.mul(1.37)));
  const ripple = sin(dot(p, vec2(0.94, -0.38)).sub(breezeTime.mul(3.42)));
  const wind = vec2(wave.mul(0.58).add(ripple.mul(0.19)).add(0.22), wave.mul(0.24).sub(ripple.mul(0.22)));
  return wind.mul(smoothstep(0, 0.8, breezeTime));
});
