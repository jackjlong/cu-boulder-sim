import assert from "node:assert/strict";
import test from "node:test";
import { asphaltShingles, blocks, clapboard, fieldstone, isBrick, paintOf, paintedRail, stucco, type Finish } from "./finish.ts";
import { drawHall, type Mass } from "./hall.ts";
import { punched } from "./kinds.ts";
import { Sink } from "./mesh.ts";
import { box } from "./plan.ts";
import { hip } from "./roof.ts";

const window = punched({ w: 1.2, h: 1.8, surround: null, fill: { kind: "sash", finish: "whitePaint", hung: true } });
const house = (plan: Partial<Mass> = {}, sills = [1]) =>
  drawHall({ name: "Test", floor: 0, masses: [{
    outline: box(0, 40, 0, 10), roof: hip({ eave: 9, pitch: 30 }), walls: "brick",
    faces: [{ on: "s", rows: sills.map((sill) => ({ sill, at: Array.from({ length: 12 }, (_, i) => 3 + i * 3), put: window })) }], ...plan,
  }] }, new Sink(), () => 0).sink;
/** Colours stored at the corners of one finish. */
const stored = (sink: Sink, own: Finish) =>
  [...sink.batches.values()].filter(({ finish }) => finish === own).flatMap(({ index }) =>
    [...new Set(index.list.slice(0, index.length))].map((i) => ({ at: [...sink.position.list.slice(i * 3, i * 3 + 3)], tone: [...sink.color.list.slice(i * 4, i * 4 + 3)] })));
const wet = (sink: Sink, own: Finish) => stored(sink, own).filter(({ tone }) => tone[0] < 200);

test("water runs from some sills, on smooth walls only", () => {
  const runs = wet(house(), "brick").length / 2;
  assert.ok(runs > 6 && runs < 24, `${runs} runs under 24 sill ends`);
  assert.equal(wet(house({ walls: "sandstone" }), "sandstone").length, 0);
  assert.equal(wet(house({ walls: "buffAshlar" }), "buffAshlar").length, 0);
});

test("water does not run over another finish or another window", () => {
  assert.equal(wet(house({ bases: [{ to: 0.9, finish: "stucco" }] }), "brick").length, 0);
  // The lower windows end a hand under the upper sills. Runs may pass beside them.
  const runs = wet(house({}, [0.1, 2.0]), "brick");
  assert.ok(runs.length > 0);
  for (const { at: [x, y] } of runs) assert.ok(y >= 1.9 || Array.from({ length: 12 }, (_, i) => Math.abs(x - 3 - i * 3)).every((far) => far > 0.6 - 0.011), `a run at ${x}, ${y} crosses a window`);
});

test("a pane stores its place in the window, and a painted sliding sash gets a bedroom", () => {
  const panes = stored(house(), "glassHome");
  assert.ok(panes.length > 0 && !stored(house(), "glass").length);
  for (const { tone: [first, across, up] } of panes) {
    // How much of it is glass. The rest of the number is the kind of window.
    assert.equal((Math.floor(first / 16) * 16 + 8) / 200, 1);
    assert.ok([0, 200].includes(across) && [0, 200].includes(up));
  }
  assert.ok(new Set(panes.map(({ tone }) => tone[0])).size > 4, "windows differ");
});

test("the ridge follows an asphalt cover", () => {
  const cover = asphaltShingles(0x5a5d61), used = (roof: Mass["roof"]) => [...house({ roof }).batches.values()].map(({ finish }) => finish);
  const corners = (caps?: null) => stored(house({ roof: hip({ eave: 9, pitch: 30, cover, caps }) }), cover).length;
  assert.ok(corners() > corners(null));
  assert.ok(!used(hip({ eave: 9, pitch: 30, cover, edge: "whitePaint", gutter: null })).includes("metal"));
});

test("only small even blocks are brick", () => {
  const brick = { high: 0.068, long: 0.21, gap: 0.01, rough: 0.3, vary: 0.1, joint: [0.4, 0.4, 0.4], mix: [{ color: [0.4, 0.2, 0.1], share: 1 }] } as const;
  assert.ok(isBrick(blocks(brick)));
  for (const other of [blocks({ ...brick, broken: true }), blocks({ ...brick, high: 0.19 }), clapboard(), stucco(), fieldstone(), paintedRail()]) assert.ok(!isBrick(other));
});

test("a paint chart's colour becomes reflectance", () => {
  assert.deepEqual(paintOf(0xffffff), [0.85, 0.85, 0.85]);
  assert.deepEqual(paintOf([0.1, 0.2, 0.3]), [0.1, 0.2, 0.3]);
});
