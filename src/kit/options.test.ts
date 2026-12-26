import assert from "node:assert/strict";
import test from "node:test";
import { drawHall, type HallPlan } from "./hall.ts";
import { Sink, turnedShaft } from "./mesh.ts";
import { punched, tall } from "./kinds.ts";
import { box, sidesOf } from "./plan.ts";
import { hip, shellOf } from "./roof.ts";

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
