import assert from "node:assert/strict";
import test from "node:test";
import { SurfaceMaterial } from "../surfaces/index.ts";
import { shaderOf } from "../testShader.ts";
import { bridgePoint } from "../varsitySite.ts";
import { campusNodes, leedsNodes, turfMap } from "./paint.ts";

for (const [name, nodes, most] of [["campus", campusNodes, 23], ["Leeds", leedsNodes, 27]] as const)
  test(`the ${name} ground reads few pictures, and none inside a branch`, () => {
    const shader = shaderOf(new SurfaceMaterial("ground", {}, nodes()));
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
