import assert from "node:assert/strict";
import { test } from "node:test";
import { MeshStandardMaterial } from "three/webgpu";
import { artMaterial } from "../interiors/surface.ts";
import { shaderOf } from "../testShader.ts";
import { createSkyFill } from "./fill.ts";

// Nearly every shader reads one of these two, and there are about 150. Each more kind of picture that a shader reads, such as
// a cube, takes Safari a fifth of a second longer to build.
test("light from the sky and in rooms comes from flat pictures", () => {
  const sky = Object.assign(new MeshStandardMaterial(), { envNode: createSkyFill({} as never).node });
  const room = artMaterial({} as never);
  for (const material of [sky, room]) assert.deepEqual([...new Set(shaderOf(material).match(/texture_\w+/g))], ["texture_2d"]);
});
