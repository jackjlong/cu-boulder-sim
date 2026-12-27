import assert from "node:assert/strict";
import test from "node:test";
import { DirectionalLight, LightsNode, Mesh, PerspectiveCamera, PlaneGeometry, Scene, WebGPURenderer } from "three/webgpu";
import { SurfaceMaterial } from "../surfaces/index.ts";
import { bridgePoint } from "../varsitySite.ts";
import { campusNodes, leedsNodes, turfMap } from "./paint.ts";

/** Writes the pixel shader of a ground the way the renderer would, without a graphics card. */
function shaderOf(nodes: ReturnType<typeof campusNodes>): string {
  const canvas = { style: {}, width: 8, height: 8, addEventListener() {}, removeEventListener() {} };
  const renderer = new WebGPURenderer({ canvas: canvas as never }) as any;
  renderer.backend.device = { features: new Set(["core-features-and-limits"]), limits: { maxUniformBufferBindingSize: 65536 } };
  renderer.backend.compatibilityMode = false;
  renderer._bindings = { getSharedBindGroup: (group: unknown) => group };
  const material = new SurfaceMaterial("ground", {}, nodes);
  const sun = new DirectionalLight();
  const builder = renderer.backend.createNodeBuilder(new Mesh(new PlaneGeometry(), material), renderer);
  Object.assign(builder, { material, scene: new Scene().add(sun), camera: new PerspectiveCamera(), lightsNode: new LightsNode().setLights([sun]), fogNode: null, environmentNode: null, clippingContext: null });
  builder.context.material = material;
  builder.build();
  return builder.fragmentShader;
}

for (const [name, nodes, most] of [["campus", campusNodes, 23], ["Leeds", leedsNodes, 27]] as const)
  test(`the ${name} ground reads few pictures, and none inside a branch`, () => {
    const shader = shaderOf(nodes());
    const main = shader.slice(shader.indexOf("fn main("));
    assert.match(main, /if \(.*-0\.36/, "the verge skips ground away from an edge");
    let depth = 0;
    for (const line of main.split("\n")) {
      // WebGPU refuses a shader that does this, because neighbouring pixels may not take the same branch.
      if (depth > 1) assert.doesNotMatch(line, /textureSample(Grad|Level)?\(/);
      depth += line.split("{").length - line.split("}").length;
    }
    assert.ok(main.match(/textureSample\w*\(/g)!.length <= most);
  });

test("grass stays off the Varsity Lake bridge and its paved approaches", () => {
  const cover = turfMap();
  for (let u = -18.75; u <= 18.75; u += 0.25) {
    const width = Math.abs(u) <= 14.5 ? 1.9 : 2 - (Math.abs(u) - 14.5) * 1.12 / 4.5;
    for (const v of [-width, 0, width]) {
      const { x, z } = bridgePoint(u, v);
      assert.equal(cover(x, z), 0, `grass at ${u}, ${v}`);
    }
  }
});
