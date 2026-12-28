import assert from "node:assert/strict";
import { test } from "node:test";
import { roughly } from "./people.ts";

test("a distance is rough enough to stay still while somebody walks", () => {
  assert.deepEqual([2, 12, 97, 143, 996, 1240].map(roughly), ["right here", "10 m", "95 m", "140 m", "1000 m", "1.2 km"]);
});
