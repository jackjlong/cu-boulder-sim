import type { Camera, Object3D, Scene } from "three";
import type { WebGPURenderer } from "three/webgpu";
import type { quadView } from "./reflections.ts";

/**
 * Build every shader before anything is drawn. Otherwise each one is built at
 * its first draw, and the walk stutters when a new building comes into view.
 *
 * The haze, lights, sky and instance colors must exist by now, because they
 * choose the shaders. Each material needs one pipeline for the screen and one
 * for the library and lake reflections, which draw to a texture.
 */
export async function linkPrograms(
  renderer: WebGPURenderer,
  scene: Scene,
  camera: Camera,
  view: ReturnType<typeof quadView>,
) {
  // The renderer only prepares what is in view, so show it everything. It
  // collects the objects before its first wait, and they can be put back at once.
  const all = (hidden?: Object3D) => {
    const before: [Object3D, boolean, boolean][] = [];
    scene.traverse((object) => {
      before.push([object, object.visible, object.frustumCulled]);
      object.visible = object !== hidden;
      object.frustumCulled = false;
    });
    return () => {
      for (const [object, visible, culled] of before) {
        object.visible = visible;
        object.frustumCulled = culled;
      }
    };
  };
  let restore = all();
  const screen = renderer.compileAsync(scene, camera);
  restore();
  await screen;
  restore = all(view.glass);
  renderer.setRenderTarget(view.target);
  const picture = renderer.compileAsync(scene, view.probe);
  renderer.setRenderTarget(null);
  restore();
  await picture;
}
