import assert from "node:assert/strict";
import { test } from "node:test";
import { DirectionalLight, LightsNode, MeshStandardMaterial, type Node, type WebGPURenderer } from "three/webgpu";
import { drawAhead, keepNames } from "./programs.ts";
import { tint, withNodes } from "./surfaces/material.ts";
import { shaderOf } from "./testShader.ts";

/** A renderer that knows no shaders yet. Three waits for a new one unless it is given a list for the promise. */
function renderer() {
  const waited: string[] = [];
  const shaders = {
    getForRender(object: string, building: Promise<void>[] | null = null) {
      if (building) building.push(Promise.resolve());
      else waited.push(object);
    },
  };
  return { waited, shaders, renderer: { _pipelines: shaders } as unknown as WebGPURenderer };
}

test("a draw builds its shaders in the background and hands them back", () => {
  const { waited, shaders, renderer: r } = renderer();
  const own: Promise<void>[] = [];
  const building = drawAhead(r, () => {
    shaders.getForRender("wall");
    shaders.getForRender("shadow of the wall", null);
    // Three's own precompiling keeps its own list.
    shaders.getForRender("roof", own);
  });
  assert.equal(building.length, 2);
  assert.equal(own.length, 1);
  assert.deepEqual(waited, []);
});

test("later draws wait again, even after one that failed", () => {
  const { waited, shaders, renderer: r } = renderer();
  assert.throws(() => drawAhead(r, () => { throw new Error("lost"); }), /lost/);
  shaders.getForRender("sky");
  assert.deepEqual(waited, ["sky"]);
});

test("the first build of a shader does not change its name, and a new light does", () => {
  keepNames();
  const material = withNodes(new MeshStandardMaterial(), { colorNode: tint() });
  const name = (node: Node) => node.getCacheKey(true);
  const before = name(material.colorNode as Node);
  shaderOf(material);
  assert.equal(name(material.colorNode as Node), before);

  const lights = new LightsNode().setLights([new DirectionalLight()]);
  const one = name(lights);
  assert.notEqual(name(lights.setLights([new DirectionalLight(), new DirectionalLight()])), one);
});
