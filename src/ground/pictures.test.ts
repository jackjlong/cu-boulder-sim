import { test } from "node:test";
import assert from "node:assert/strict";
import type { Node, Texture } from "three/webgpu";
import { campusNodes, leedsNodes } from "./paint.ts";

// A shader may read sixteen pictures. With more, WebGPU draws nothing and says so only in the console. Light takes
// nine of them on the ground: the shadow maps, the fill, the shelter and the lamps among others.
const LIGHT = 9;

test("the ground leaves room for the pictures that its light needs", () => {
  for (const [name, nodes] of [["campus", campusNodes()], ["leeds", leedsNodes()]] as const) {
    const pictures = new Set<string>();
    for (const node of Object.values(nodes)) (node as Node | undefined)?.traverse?.((part) => {
      const { isTextureNode, value } = part as unknown as { isTextureNode?: boolean; value?: Texture };
      if (isTextureNode && value) pictures.add(value.uuid);
    });
    assert(pictures.size > 4, `found only ${pictures.size} pictures on ${name}`);
    assert(pictures.size + LIGHT <= 16, `${name} reads ${pictures.size} pictures`);
  }
});
