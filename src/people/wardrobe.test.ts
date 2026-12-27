import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { readPieces } from "./pieces.ts";

test("both student builds have every selectable garment at all four viewing distances", () => {
  const { pieces } = readPieces(readFileSync(new URL("./data/pieces.bin", import.meta.url)));
  for (const build of ["m", "f"]) {
    for (const item of ["tee", "jacket", "sweater", "hoodie", "shorts", "jeans", "slim"]) {
      const name = build + "-" + item;
      const levels = pieces.get(name)?.levels;
      assert.equal(levels?.length, 4, name);
      assert.ok(levels?.every(level => level && level.index.length > 0), name);
    }
  }
});
