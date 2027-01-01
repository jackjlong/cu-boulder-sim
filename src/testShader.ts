import { DirectionalLight, LightsNode, Mesh, PerspectiveCamera, PlaneGeometry, Scene, WebGPURenderer, type Material } from "three/webgpu";

/** Writes the pixel shader of a material the way the renderer would, without a graphics card. */
export function shaderOf(material: Material): string {
  const canvas = { style: {}, width: 8, height: 8, addEventListener() {}, removeEventListener() {} };
  const renderer = new WebGPURenderer({ canvas: canvas as never }) as any;
  renderer.backend.device = { features: new Set(["core-features-and-limits"]), limits: { maxUniformBufferBindingSize: 65536 } };
  renderer.backend.compatibilityMode = false;
  renderer._bindings = { getSharedBindGroup: (group: unknown) => group };
  renderer._initialized = true;
  const sun = new DirectionalLight();
  const builder = renderer.backend.createNodeBuilder(new Mesh(new PlaneGeometry(), material), renderer);
  Object.assign(builder, { material, scene: new Scene().add(sun), camera: new PerspectiveCamera(), lightsNode: new LightsNode().setLights([sun]), fogNode: null, environmentNode: null, clippingContext: null });
  builder.context.material = material;
  builder.build();
  return builder.fragmentShader;
}
