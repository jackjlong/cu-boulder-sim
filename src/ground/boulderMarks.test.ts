import assert from "node:assert/strict";
import test from "node:test";
import { Field } from "../../scripts/ground/field.ts";
import { hillMarks } from "../../scripts/ground/hillMarks.ts";
import hill from "../../scripts/ground/hillPaving.json" with { type: "json" };
import city from "./boulder.json" with { type: "json" };
import baked from "./marks.json" with { type: "json" };

// Only the surveyed asphalt, with the same metre cells as the district bake.
// Nearby parking and footways must not hide a stripe that overshoots a corner.
const street = new Field(-1120, -708, 1, 600, 1775, 4);
for (const [outline, ...holes] of city.asphalt) {
  street.ring(outline);
  for (const ring of holes) street.cut(ring);
}
const { kerbs, stripes } = hillMarks(street);

test("Hill kerbs follow the edge with asphalt on their left, including around islands", () => {
  let metres = 0, lowered = 0;
  for (const { line, low } of kerbs) {
    assert.equal(line.length, low.length);
    for (let i = 1; i < line.length; i++) {
      const [[a, b], [c, d]] = [line[i - 1], line[i]];
      const length = Math.hypot(c - a, d - b);
      const x = (a + c) / 2, z = (b + d) / 2, dx = (c - a) / length, dz = (d - b) / length;
      assert(Math.abs(street.sample(x, z)) < 0.5, `off the edge at ${x}, ${z}`);
      assert(street.sample(x - dz / 2, z + dx / 2) < street.sample(x + dz / 2, z - dx / 2));
      metres += length;
      if (low[i] && low[i - 1]) lowered += length;
    }
  }
  assert(metres > 21000 && lowered > 300);
});

test("the baked paint reaches each marked Hill crossing and lane strokes stay short and on the road", () => {
  const bars = baked.stripes.filter(([kind, width]) => kind === 0 && width === 50);
  for (const crossing of [...hill.marked, ...hill.enhanced]) {
    const [[a, b], [c, d]] = [crossing[0], crossing.at(-1)!];
    assert(bars.some(([, , x, z, u, v]) => Math.hypot((x + u) / 200 - (a + c) / 2, (z + v) / 200 - (b + d) / 2) < 1.5));
  }
  for (const [kind, width, ...coords] of stripes) {
    const count = kind === 3 ? 2 : coords.length; // Bicycle symbols end with a bearing.
    for (let i = 0; i < count; i += 2) {
      const x = coords[i] / 100, z = coords[i + 1] / 100;
      assert(street.sample(x, z) < -width / 200, `stripe off the road at ${x}, ${z}`);
      assert(Math.hypot(x - coords[0] / 100, z - coords[1] / 100) < 25);
    }
  }
});
