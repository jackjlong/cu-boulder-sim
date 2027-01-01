import assert from "node:assert/strict";
import test from "node:test";
import type { Material, Mesh, Node } from "three/webgpu";
import { withBlankCanvas } from "../testWorld.ts";
import { finishSamples } from "./finishes.ts";
import { drawHall, type HallPlan } from "./hall.ts";
import { Sink, turnedShaft } from "./mesh.ts";
import { loggia, middle, portal, punched, tall } from "./kinds.ts";
import { steps } from "./parts.ts";
import { box, sidesOf } from "./plan.ts";
import { flat, hip, scanned, shellOf } from "./roof.ts";
import { hallSite } from "./site.ts";

const drawn = (plan: Partial<HallPlan["masses"][number]>, far = false) =>
  drawHall({ name: "Test", floor: 0, masses: [{ outline: box(0, 20, 0, 10), roof: hip({ eave: 6, pitch: 20 }), ...plan }] }, new Sink(far), () => 0);
const used = (sink: Sink) => [...sink.batches.values()].map(({ finish }) => finish);

test("downpipes take a finish of their own", () => {
  const roof = { eave: 6, pitch: 20, gutter: "limestone", pipes: [[2, 1]] } as const;
  assert.ok(!used(drawn({ roof: hip({ ...roof, edge: "limestone" }) }).sink).includes("copper"));
  assert.ok(used(drawn({ roof: hip({ ...roof, edge: "limestone", pipe: "copper" }) }).sink).includes("copper"));
});

test("sides can have eaves of their own depth", () => {
  const outline = box(0, 20, 0, 10), over = (sideEaves?: readonly (readonly [string | number, number])[]) => {
    const { over } = shellOf(outline, hip({ eave: 6, pitch: 20, over: 1, sideEaves }));
    return sidesOf(outline).map(({ index }, i) => [index, over[i]]).sort(([a], [b]) => a - b).map(([, o]) => o);
  };
  assert.deepEqual(over(), [1, 1, 1, 1]);
  assert.deepEqual(over([["s", 2.1], [1, 0.4]]), [1, 0.4, 2.1, 1]);
});

test("a row can look simpler from afar, or show only there", () => {
  const near = tall({ w: 1.2, h: 2 }), far = punched({ w: 1.2, h: 2, surround: null, sill: null });
  const count = (row: object, away: boolean) => drawn({ faces: [{ on: "s", rows: [{ at: [5, 10], sill: 1, put: near, ...row }] }] }, away).sink.triangles;
  assert.equal(count({ far }, false), count({}, false));
  assert.equal(count({ far }, true), count({ put: far }, true));
  assert.equal(count({ near: false }, false), drawn({}).sink.triangles);
  assert.equal(count({ near: false }, true), count({}, true));
});

test("a porch as wide as Norlin's keeps its back wall from afar, and a small one is a dark field", () => {
  const far = (w: number) => used(drawn({ faces: [{ on: "s", rows: [{ at: middle(), sill: 0, put: loggia({ w, h: 5, bays: 1, room: { walls: "limestone" } }) }] }] }, true).sink);
  assert.ok(far(4).includes("dark") && !far(4).includes("limestone"));
  assert.ok(far(16).includes("limestone") && !far(16).includes("dark"));
});

test("round shafts of laid stone have flat faces, and smooth ones stay round", () => {
  const normals = (finish: "sandstone" | "limestone") => {
    const sink = new Sink();
    turnedShaft(sink, finish, [0, 0, 0], [[0, 1], [3, 1]], 12);
    const seen = new Set<string>();
    for (let i = 0; i < sink.normal.length; i += 3) seen.add([0, 1, 2].map((k) => sink.normal.list[i + k].toFixed(4)).join());
    const { index } = [...sink.batches.values()][0], p = sink.position.list, [a, b, c] = [0, 1, 2].map((k) => index.list[k] * 3);
    const x = (p[b + 1] - p[a + 1]) * (p[c + 2] - p[a + 2]) - (p[b + 2] - p[a + 2]) * (p[c + 1] - p[a + 1]);
    return { faces: seen.size, triangles: sink.triangles, outward: x * sink.normal.list[a] > 0 };
  };
  const laid = normals("sandstone"), smooth = normals("limestone");
  assert.equal(laid.faces, 12);
  assert.equal(laid.triangles, smooth.triangles);
  assert.ok(laid.outward && smooth.outward);
});

/** Corners of every triangle of one finish. */
const trianglesOf = (sink: Sink, own: string) =>
  [...sink.batches.values()].filter(({ finish }) => finish === own).flatMap(({ index }) =>
    Array.from({ length: index.length / 3 }, (_, t) => [0, 1, 2].map((k) => { const i = index.list[t * 3 + k] * 3; return [0, 1, 2].map((d) => sink.position.list[i + d]); })));

test("kit stairs give the soles the steps as drawn", () => {
  const site = hallSite({ name: "Test", floor: 1.6, masses: [], parts: [steps({ at: [0, 0], faces: "s", wide: 3, top: 1.6 })] });
  const ground = () => 0, treads = site.treads!(ground), walk = site.walk!(ground), levels = new Set<string>();
  for (let z = 0.01; z < 4; z += 0.01) {
    const y = treads(0, z);
    if (y === null) continue;
    levels.add(y.toFixed(3));
    assert.ok(Math.abs(y - walk(0, z)) < 0.17, `the step at ${z.toFixed(2)} is ${(y - walk(0, z)).toFixed(2)} off`);
  }
  assert.equal(levels.size, 10);
  assert.equal(treads(0, 8), null);
  assert.equal(treads(5, 1), null);
  // Every level is one that is drawn.
  const { sink } = drawHall(site.plan, new Sink(), ground);
  const drawnLevels = new Set(trianglesOf(sink, "concrete").filter((t) => t.every(([, y]) => Math.abs(y - t[0][1]) < 1e-5)).map((t) => t[0][1].toFixed(3)));
  for (const y of levels) assert.ok(drawnLevels.has(y), `no step is drawn at ${y}`);
});

test("a course that stands out at the foot of a hanging mass is closed from below", () => {
  const under = (out: number) => trianglesOf(drawn({ foot: 3, soffit: "concrete", bases: [{ to: 4, finish: "buff", out }] }).sink, "concrete").filter((t) => t.every(([, y]) => Math.abs(y - 3) < 1e-5));
  const size = (list: number[][][]) => list.reduce((sum, [a, b, c]) => sum + Math.abs((b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0])) / 2, 0);
  assert.ok(Math.abs(size(under(0)) - 200) < 0.01);
  assert.ok(Math.abs(size(under(0.1)) - 20.2 * 10.2) < 0.01);
});

test("an opening whose ends lie behind other masses is named", () => {
  const masses = [
    { name: "hall", outline: box(0, 20, 0, 10), roof: flat({ y: 6 }), faces: [{ on: "s", rows: [{ at: middle(), sill: 1, put: punched({ w: 6 }) }] }] },
    ...[[2, 8], [12, 18]].map(([w, e]) => ({ outline: box(w, e, 8, 14), roof: flat({ y: 6 }) })),
  ];
  const { problems, notes } = drawHall({ name: "Test", floor: 0, masses }, new Sink(), () => 0);
  assert.deepEqual(problems, []);
  assert.match(notes.join(), /both ends/);
});

test("a raised loggia floor ends where the wall under it starts", () => {
  const put = loggia({ w: 2.4, h: 3, bays: 2, room: { floor: "panels" } });
  const { sink } = drawHall({ name: "Test", floor: 0, masses: [{ outline: box(0, 20, 0, 10), roof: flat({ y: 6 }), faces: [{ on: "s", rows: [{ at: middle(), sill: 0, put }] }] }] }, new Sink(), () => 0.2);
  const lows = trianglesOf(sink, "panels").flat().map(([, y]) => y);
  assert.ok(lows.length && Math.min(...lows) > -1e-4, `reaches down to ${Math.min(...lows)}`);
});

test("the floor of a porch is alone in its plane, up to the edge", () => {
  for (const change of [{}, { surround: null }]) {
    const put = portal({ w: 6, h: 3, head: "flat", room: { deep: 3, floor: "panels" }, ...change });
    const { sink } = drawHall({ name: "Test", floor: 1, masses: [{ outline: box(0, 20, 0, 10), roof: flat({ y: 6 }), faces: [{ on: "s", rows: [{ at: middle(), sill: 0, put }] }] }] }, new Sink(), () => 0);
    const edge = (corners: number[][]) => corners.every(([x, y]) => x > 6.99 && x < 13.01 && Math.abs(y - 1) < 1e-4) && corners.some(([, , z]) => z > 9.99);
    assert.deepEqual(used(sink).filter((finish) => trianglesOf(sink, finish as string).some(edge)), ["panels"]);
  }
});

test("level planes of a scan can take a finish of their own", () => {
  const roof = (flatCover?: "gravel") => used(drawn({ roof: scanned([[10, 6, 5, 1, 180]], { flatCover }) }).sink);
  assert.ok(roof().includes("tile") && !roof().includes("gravel"));
  assert.ok(!roof("gravel").includes("tile") && roof("gravel").includes("gravel"));
});

test("block finishes share their shaders", () => {
  const samples = withBlankCanvas(() => finishSamples()).children as Mesh[];
  type Shader = Material & Record<"colorNode" | "normalNode" | "maskNode", Node | null | undefined>;
  // Each finish comes in three: plain, leaving and arriving.
  const of = (name: string) => samples.map((mesh) => mesh.material as Shader).filter((material) => material.name === "kit-" + name);
  const nodes = (material: Shader) => [material.colorNode, material.normalNode, material.maskNode];
  for (const [a, b] of [["brick", "slate"], ["slate", "shingle"], ["redAshlar", "buffAshlar"]]) {
    assert.equal(of(a).length, 3);
    of(a).forEach((material, i) => nodes(material).forEach((node, k) => assert.ok(node === nodes(of(b)[i])[k], `${a} and ${b} differ`)));
  }
  assert.ok(of("brick")[0].colorNode !== of("redAshlar")[0].colorNode);
});
