import test from "node:test";
import assert from "node:assert/strict";
import { interiors } from "../interiors/list.ts";
import { indoorFrame } from "./indoorMap.ts";

test("every indoor route and public exit fits the map on first open", () => {
  for (const room of interiors) {
    const frame = indoorFrame(room);
    if (!room.paths?.length) {
      assert.equal(frame, undefined);
      continue;
    }
    assert.ok(frame, room.name);
    const visible = (x: number, z: number) => {
      assert.ok(Math.abs(x - frame.x) < frame.wide / 2 - 10, room.name);
      assert.ok(Math.abs(z - frame.z) < frame.high / 2 - 10, room.name);
    };
    for (const path of room.paths) for (const [x, , z] of path) visible(x, z);
    for (const door of room.doors) if (door.name) visible(door.x, door.z);
  }
});
