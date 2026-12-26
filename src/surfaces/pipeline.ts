import { dot, exp, float, Fn, luminance, mix, mrt, output, pass, screenUV, smoothstep, step, uniform, vec3, vec4, velocity } from "three/tsl";
import { HalfFloatType, NoToneMapping, RenderPipeline, RenderTarget, type Camera, type PerspectiveCamera, type Scene, type WebGPURenderer } from "three/webgpu";
import { ao } from "three/addons/tsl/display/GTAONode.js";
import { sharpen } from "three/addons/tsl/display/SharpenNode.js";
import { traa } from "three/addons/tsl/display/TRAANode.js";
import type { V3 } from "./frame.ts";

/** Brightness of the picture. Set by eye beside phone pictures, so that a wall facing the sun keeps its color. */
export const exposure = uniform(1.35);

/** Hajime Uchimura's film curve: true mid tones, a soft shoulder for bright clouds and a short toe. */
export const filmCurve = Fn(([x]: [V3]) => {
  const mid = 0.2;
  const straight = 0.32;
  const toe = 1.28;
  const l0 = (1 - mid) * straight;
  const s0 = mid + l0;
  const k = 1 / (1 - s0);
  const c = x.max(0);
  const w0 = float(1).sub(smoothstep(0, mid, c));
  const w2 = step(s0, c);
  const w1 = float(1).sub(w0).sub(w2);
  const low = c.div(mid).pow(vec3(toe)).mul(mid);
  const high = float(1).sub(exp(c.sub(s0).mul(-k)).mul(1 - s0));
  return low.mul(w0).add(c.mul(w1)).add(high.mul(w2));
}) as unknown as (x: V3) => V3;

export type PipelineOptions = { contact?: boolean; smooth?: boolean; crisp?: number };

/** A second view of the scene, such as a reflection. It has the same layout as the main one, so no shader is built twice. */
function sideView(renderer: WebGPURenderer, scene: Scene, layout: ReturnType<typeof mrt>) {
  return (target: RenderTarget, camera: Camera) => {
    const before = renderer.getMRT();
    renderer.setMRT(layout);
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.setMRT(before);
  };
}
export function sideTarget(width: number, height: number) {
  const target = new RenderTarget(width, height, { count: 2, type: HalfFloatType });
  target.textures[0].name = "output";
  target.textures[1].name = "velocity";
  return target;
}

/** Scene, contact shade, temporal smoothing, film curve and a light sharpen. */
export function createPipeline(
  renderer: WebGPURenderer,
  scene: Scene,
  camera: PerspectiveCamera,
  { contact = true, smooth = true, crisp = 0.45 }: PipelineOptions = {},
) {
  renderer.toneMapping = NoToneMapping;
  const pipeline = new RenderPipeline(renderer);
  const main = pass(scene, camera, { type: HalfFloatType, samples: 0 });
  const layout = mrt({ output, velocity });
  main.setMRT(layout);
  const colour = main.getTextureNode("output");
  const depth = main.getTextureNode("depth");

  let picture = colour as unknown as ReturnType<typeof vec4>;
  let shade: ReturnType<typeof ao> | null = null;
  if (contact) {
    shade = ao(depth, null as never, camera);
    shade.resolutionScale = 0.5;
    shade.radius.value = 0.9;
    shade.scale.value = 1.15;
    shade.thickness.value = 1.2;
    shade.samples.value = 12;
    shade.useTemporalFiltering = smooth;
    const open = shade.getTextureNode().sample(screenUV).r;
    // Contact shade belongs to sky light. Sunlit pixels, which are bright, keep most of their light.
    const sunny = smoothstep(0.10, 0.45, luminance(colour.rgb));
    picture = vec4(colour.rgb.mul(mix(1, open, mix(0.95, 0.4, sunny))), 1) as never;
  }
  const steady = smooth ? traa(picture as never, depth, main.getTextureNode("velocity"), camera) : picture;
  const graded = Fn(() => {
    const c = (steady as unknown as ReturnType<typeof vec4>).rgb.mul(exposure);
    const toned = filmCurve(c as V3);
    // Film loses a little colour in its brightest parts.
    const grey = dot(toned, vec3(0.2126, 0.7152, 0.0722));
    return vec4(mix(toned, vec3(grey), smoothstep(0.75, 1.0, grey).mul(0.35)), 1);
  })();
  pipeline.outputNode = crisp < 2 ? (sharpen(graded as never, crisp) as never) : graded;
  return { pipeline, main, shade, render: () => pipeline.render(), drawTo: sideView(renderer, scene, layout) };
}
