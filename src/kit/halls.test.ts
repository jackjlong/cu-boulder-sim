import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import test from "node:test";
import { drawHall } from "./hall.ts";
import { Sink } from "./mesh.ts";
import type { HallSite } from "./site.ts";

// Every hall in src/halls has to build without complaints and stay inside the budget.

const folder = new URL("../halls/", import.meta.url);
for (const file of readdirSync(folder).filter((name) => name.endsWith(".ts") && !name.endsWith(".test.ts"))) {
  const found: Record<string, unknown> = await import(new URL(file, folder).href);
  const halls = Object.values(found).filter((value): value is HallSite => typeof value === "object" && !!value && "plan" in value);
  test(file, () => {
    assert.ok(halls.length, "exports no hallSite");
    for (const { plan, name } of halls) {
      // Rough ground, because walls that follow it take more triangles than walls on a level.
      const ground = (x: number, z: number) => plan.floor - 0.4 + 0.3 * Math.sin(x / 7) * Math.cos(z / 9);
      const near = drawHall(plan, new Sink(), ground), far = drawHall(plan, new Sink(true), ground);
      assert.deepEqual(near.problems, [], name);
      assert.ok(near.sink.triangles < 60000, `${name} has ${near.sink.triangles} triangles near`);
      assert.ok(far.sink.triangles < 5000, `${name} has ${far.sink.triangles} triangles far`);
      const { position } = near.sink;
      for (let i = 0; i < position.length; i++) assert.ok(Number.isFinite(position.list[i]), name + " has a broken point");
    }
  });
}
