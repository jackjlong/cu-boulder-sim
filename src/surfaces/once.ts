import { DepthTexture, type Camera, type RenderTarget, type Scene, type WebGPURenderer } from "three/webgpu";

/** Draws a picture that is made once and kept. Its depth is as large as the picture and is let go straight after. */
export function drawOnce(renderer: WebGPURenderer, target: RenderTarget, scene: Scene, camera: Camera) {
  // A new one for each draw, because three finds the pass it set up earlier by the depth's id.
  const depth = new DepthTexture(target.width, target.height);
  target.depthTexture = depth;
  renderer.setRenderTarget(target);
  renderer.render(scene, camera);
  // While it still belongs to the target, or the WebGL framebuffer would go on holding it.
  depth.dispose();
  target.depthTexture = null;
}
