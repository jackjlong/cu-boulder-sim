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

/** Three's own list of shaders. Given somewhere to put the promise, it builds a new one in the background. */
type Shaders = { getForRender(object: unknown, building?: Promise<void>[] | null): unknown };

/**
 * Draw without waiting for shaders. What needs one that is not built yet is left out of the picture, and the shader is
 * built in the background. Returns those that are being built.
 *
 * A draw that waits builds them one after another, and Safari takes up to a second for each. Asked for this way, it
 * builds as many at a time as the computer has cores.
 */
export function drawAhead(renderer: WebGPURenderer, draw: () => void) {
  const { _pipelines: shaders } = renderer as unknown as { _pipelines: Shaders };
  const { getForRender } = shaders;
  const building: Promise<void>[] = [];
  shaders.getForRender = (object, own) => getForRender.call(shaders, object, own ?? building);
  try {
    draw();
  } finally {
    shaders.getForRender = getForRender;
  }
  return building;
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
