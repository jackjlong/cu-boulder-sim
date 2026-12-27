import type { Object3D, Scene } from "three";
import type { WebGPURenderer } from "three/webgpu";

/**
 * Build every shader before anything is drawn. Otherwise each one is built at
 * its first draw, and the walk stutters when a new building comes into view.
 *
 * The haze, lights, sky and instance colors must exist by now, because they
 * choose the shaders. The reflections share the layout of the main picture, so
 * one pipeline for each material serves them all.
 */
export async function linkPrograms(
  renderer: WebGPURenderer,
  scene: Scene,
  main: { compileAsync(renderer: WebGPURenderer): Promise<void> },
) {
  const restore = showAll(scene);
  // The renderer collects the objects before its first wait, so they can be put back at once.
  const built = main.compileAsync(renderer);
  restore();
  await built;
}

/** Show the whole campus at once. Call the result to put everything back. */
export function showAll(scene: Scene) {
  const before: [Object3D, boolean, boolean][] = [];
  scene.traverse((object) => {
    before.push([object, object.visible, object.frustumCulled]);
    object.visible = true;
    object.frustumCulled = false;
  });
  return () => {
    for (const [object, visible, culled] of before) {
      object.visible = visible;
      object.frustumCulled = culled;
    }
  };
}
