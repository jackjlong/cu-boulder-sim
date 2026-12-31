import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import type { InstancedBufferGeometry, Mesh } from "three/webgpu";

// Vite writes the carved pieces into the page as text. Do the same here.
registerHooks({
  load(url, context, next) {
    if (!url.endsWith(".bin?url&inline")) return next(url, context);
    const text = readFileSync(new URL(url.slice(0, url.indexOf("?")))).toString("base64");
    return { format: "module", shortCircuit: true, source: `export default "data:;base64,${text}"` };
  },
});
const { createCast } = await import("./cast.ts");
const { figureGeometry, wearing } = await import("./figure.ts");
const { someone } = await import("./look.ts");
const { player } = await import("./style.ts");

const triangles = (mesh: Mesh) => mesh.geometry.index!.count / 3;
/** The things that the pieces in a mesh belong to. 0 is what everybody has. */
const things = (mesh: Mesh) => {
  const { index } = mesh.geometry, kind = mesh.geometry.getAttribute("kind"), found = new Map<number, number>();
  for (let i = 0; i < index!.count; i += 3) { const thing = Math.round(kind.getZ(index!.getX(i)) * 255); found.set(thing, (found.get(thing) ?? 0) + 1); }
  return found;
};
/** How many people a mesh draws, and how many shadows it throws. */
const drawn = (mesh: Mesh) => {
  const geometry = mesh.geometry as InstancedBufferGeometry, seen = geometry.instanceCount;
  mesh.onBeforeShadow(...([] as unknown as Parameters<Mesh["onBeforeShadow"]>));
  const shade = mesh.castShadow ? geometry.instanceCount : 0;
  mesh.onAfterShadow(...([] as unknown as Parameters<Mesh["onAfterShadow"]>));
  assert.equal(geometry.instanceCount, seen);
  return [seen, shade];
};

test("a small cast has every piece its people wear and no other", () => {
  const cast = createCast({ capacity: 2, builds: ["m"], details: [0] }), [[mesh]] = cast.meshes;
  const whole = { geometry: figureGeometry("m", 0, 1) } as unknown as Mesh, all = things(whole);
  const has = (wears: number) => new Set([...all.keys()].filter((thing) => !thing || (wears >>> (thing - 1)) & 1));
  const check = (wears: number) => {
    const found = things(mesh);
    assert.deepEqual(new Set(found.keys()), has(wears));
    for (const [thing, count] of found) assert.equal(count, all.get(thing));
  };
  const first = wearing("short", "tee", "jeans"), second = wearing("curls", "hoodie", "shorts", "pack");
  cast.dress(0, { ...someone(3), build: "m", wears: first });
  cast.show([[[0]]]);
  check(first);
  const [lean] = [triangles(mesh)], kept = mesh.geometry.index;
  assert(lean < triangles(whole) * 0.45, `${lean} of ${triangles(whole)} triangles`);
  cast.show([[[0]]]);
  assert.equal(mesh.geometry.index, kept, "nothing new to make room for");
  // Somebody else comes, and then the first one changes.
  cast.dress(1, { ...someone(4), build: "m", wears: second });
  cast.show([[[0, 1]]]);
  check(first | second);
  cast.dress(0, { ...someone(3), build: "m", wears: wearing("cap", "jacket", "slim") });
  cast.show([[[0, 1]]]);
  check(first | second | wearing("cap", "jacket", "slim"));
});

test("a crowd keeps the shared shape with all clothes", () => {
  const cast = createCast({ capacity: 40, builds: ["m", "f"], details: [0, 1, 2] });
  for (let i = 0; i < 40; i++) cast.dress(i, someone(i));
  cast.show([[[0, 2], [4], [6]], [[1], [3], [5]]]);
  for (const [b, build] of (["m", "f"] as const).entries())
    for (const detail of [0, 1, 2]) assert.equal(cast.meshes[b][detail].geometry.index, figureGeometry(build, detail, 1).index);
});

test("whoever is drawn throws one shadow, with a simpler shape close by", () => {
  const cast = createCast({ capacity: 1, builds: ["m"], details: [-1, 0] }), [[fine, plain]] = cast.meshes;
  cast.dress(0, player);
  cast.show([[[0]]]);
  assert.deepEqual([drawn(fine), drawn(plain)], [[1, 0], [0, 1]]);
  assert(triangles(plain) * 2.5 < triangles(fine), `${triangles(plain)} and ${triangles(fine)} triangles`);
  // Farther off the plain shape does both. One that only its shadow gives away stays out of the picture.
  cast.show([[[], [0]]]);
  assert.deepEqual([drawn(fine), drawn(plain)], [[0, 0], [1, 1]]);
  cast.show([[[], []]], [[[], [0]]]);
  assert.deepEqual([drawn(fine), drawn(plain)], [[0, 0], [0, 1]]);
  // Without a plainer shape the finest one throws its own.
  const alone = createCast({ capacity: 1, builds: ["m"], details: [-1] });
  alone.dress(0, player);
  alone.show([[[0]]]);
  assert.deepEqual(drawn(alone.meshes[0][0]), [1, 1]);
  // Indoors nobody throws one.
  const inside = createCast({ capacity: 1, builds: ["m"], details: [-1, 0], shadowsTo: -2 });
  inside.dress(0, player);
  inside.show([[[0]]]);
  assert.deepEqual(inside.meshes[0].map(drawn), [[1, 0], [0, 0]]);
});
