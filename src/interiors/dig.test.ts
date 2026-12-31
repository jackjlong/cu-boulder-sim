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
  const hidden = new Function("at", `return ${checks.replace(/\w+(?=\.[xz] )/g, "at")}`) as (at: { x: number; z: number }) => boolean;
  // Either side of every edge.
  const beside = (...edges: number[]) => edges.flatMap((edge) => [edge - 0.01, edge + 0.01]);
  const xs = plans.flatMap(([w, e]) => beside(w, e)), zs = plans.flatMap(([, , n, s]) => beside(n, s));
  for (const x of xs) for (const z of zs)
    assert.equal(hidden({ x, z }), plans.some(([w, e, n, s]) => x > w && x < e && z > n && z < s), `at ${x}, ${z}`);
});

test("Safari can read the checks for dug ground", () => {
  let depth = 0, deepest = 0;
  for (const mark of checks) deepest = Math.max(deepest, (depth += mark === "(" ? 1 : mark === ")" ? -1 : 0));
  // Safari 27 reads the left side of every && twice, so each step deeper can double its work. At 34 the campus never opened.
  assert.ok(deepest <= 16, `the checks are nested ${deepest} deep`);
});
