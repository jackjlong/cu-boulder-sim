import assert from "node:assert/strict";
import test from "node:test";
import { drawHall } from "../kit/hall.ts";
import { Sink } from "../kit/mesh.ts";
import { macky } from "./macky.ts";

// Heights come from the 2020 laser scan. Edges of the merlons come from two photographs with solved cameras, named in macky.ts.

const draw = (far: boolean) => drawHall(macky.plan, new Sink(far), () => macky.plan.floor - 0.4).sink;
const sinks = { near: draw(false), far: draw(true) };

/** Highest surface straight above a point. */
function top(sink: Sink, x: number, z: number) {
  const p = sink.position.list;
  let best = -Infinity;
  for (const { index } of sink.batches.values())
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => index.list[i + k] * 3);
      const d = (p[b + 2] - p[c + 2]) * (p[a] - p[c]) + (p[c] - p[b]) * (p[a + 2] - p[c + 2]);
      if (Math.abs(d) < 1e-9) continue;
      const u = ((p[b + 2] - p[c + 2]) * (x - p[c]) + (p[c] - p[b]) * (z - p[c + 2])) / d;
      const v = ((p[c + 2] - p[a + 2]) * (x - p[c]) + (p[a] - p[c]) * (z - p[c + 2])) / d;
      if (u < 0 || v < 0 || u + v > 1) continue;
      best = Math.max(best, u * p[a + 1] + v * p[b + 1] + (1 - u - v) * p[c + 1]);
    }
  return best;
}
const near = (got: number, want: number, slack: number, what: string) => assert.ok(Math.abs(got - want) < slack, `${what}: ${got.toFixed(2)}, expected ${want.toFixed(2)}`);

for (const [name, sink] of Object.entries(sinks)) {
  // The stage loft rises just behind the north gable, so that one is measured at its outer face.
  test(`both hall gables have sloped merlons with gaps between them, ${name}`, () => {
    for (const [x, z] of [[-162.2, -123.4], [-162.5, -178.66]])
      for (const s of [-1, 1]) {
        const roof = (u: number) => 23.5 - u * 0.4964;
        for (const u of [2.3, 3.0, 4.6, 5.2, 6.8, 7.4, 9.0, 9.7]) near(top(sink, x + s * u, z), roof(u) + 1.65, 0.05, `merlon ${s * u} at z ${z}`);
        for (const u of [1.5, 3.75, 6.0, 8.2]) near(top(sink, x + s * u, z), roof(u) + 0.65, 0.05, `gap ${s * u} at z ${z}`);
      }
  });

  test(`every wing gable has battlements, on the north as on the south, ${name}`, () => {
    for (const x of [-189.75, -135.45])
      for (const z of [-113.4, -134.3])
        for (const s of [-1, 1]) {
          const roof = (u: number) => 15.4 - u * 0.489;
          for (const u of [0.5, 1.9, 2.5, 3.7, 4.3, 5.6]) near(top(sink, x + s * u, z), roof(u) + 1.0, 0.05, `merlon ${s * u} of the wing at ${x}, ${z}`);
          for (const u of [1.3, 3.1, 4.9]) near(top(sink, x + s * u, z), roof(u) + 0.45, 0.05, `gap ${s * u} of the wing at ${x}, ${z}`);
          near(top(sink, x + s * 6.6, z), 13.46, 0.05, `level corner of the wing at ${x}, ${z}`);
        }
  });
}

test("each tower parapet steps down twice from its corner piers and rises again in the middle", () => {
  const pitch = (10.24 - 2.5) / 11;
  // North side of the east tower, clear of the turrets.
  const heights = [27.75, 27.5, 27.05, 26.6, 26.6, 27.05, 27.5, 27.05, 26.6, 26.6, 27.05, 27.5, 27.75];
  heights.forEach((y, i) => near(top(sinks.near, -145.45 + (i - 6) * pitch, -128.7), y, 0.02, `step ${i}`));
});
