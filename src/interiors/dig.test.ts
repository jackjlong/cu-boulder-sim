import assert from "node:assert/strict";
import test from "node:test";
import { Mesh, PlaneGeometry } from "three/webgpu";
import { SurfaceMaterial } from "../surfaces/index.ts";
import { shaderOf } from "../testShader.ts";
import { dig } from "./dig.ts";
import { interiors } from "./list.ts";

const plans = interiors.flatMap(({ dug }) => dug ?? []);
const ground = new Mesh(new PlaneGeometry(), new SurfaceMaterial("ground"));
dig(ground, plans);
// Where the shader leaves the ground out. These checks read the same in WGSL and in JavaScript.
const [, checks] = shaderOf(ground.material).match(/if \((.*)\) \{\s*discard;/)!;

test("the ground is left out where floors lie below it, and nowhere else", () => {
  const hidden = new Function("at", `const { abs, max, min } = Math; return ${checks.replace(/\w+(?=\.[xz] )/g, "at")}`) as (at: { x: number; z: number }) => boolean;
  // Either side of every edge.
  const beside = (...edges: number[]) => edges.flatMap((edge) => [edge - 0.01, edge + 0.01]);
  const xs = plans.flatMap(([w, e]) => beside(w, e)), zs = plans.flatMap(([, , n, s]) => beside(n, s));
  for (const x of xs) for (const z of zs)
    assert.equal(hidden({ x, z }), plans.some(([w, e, n, s]) => x > w && x < e && z > n && z < s), `at ${x}, ${z}`);
});

test("the checks for dug ground are one sum, without a chain that Safari takes seconds to build", () => {
  assert.doesNotMatch(checks, /&&|\|\|/);
});
