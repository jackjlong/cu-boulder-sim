import assert from "node:assert/strict";
import test from "node:test";
import { bone, place, ANKLE } from "../people/skeleton.ts";
import { danceMove } from "./moves.ts";
import { dap } from "./dap.ts";

test("every dance has a support foot throughout the cycle", () => {
  for (let style = 0; style < 7; style++) {
    for (const move of [0, 1, 2]) {
      for (let i = 0; i < 80; i++) {
        const { at } = place(danceMove(i / 18, style, move));
        assert.ok(at.flat().every(Number.isFinite));
        assert.ok(Math.abs(Math.min(at[bone.footL][1], at[bone.footR][1]) - ANKLE) < 0.005);
      }
    }
  }
});

test("both sides of a dap reach the same height and leave space for knuckles", () => {
  const distance = Math.hypot(0.66, 0.94);
  for (const rise of [-0.05, 0, 0.05]) {
    const pose = dap(danceMove(0, 0, 0), 0.8, 0, distance, rise);
    const [x, y, z] = place(pose).at[bone.fingersR];
    assert.ok(Math.abs(x) < 0.005);
    assert.ok(Math.abs(y - rise / 2 - 1.21) < 0.005);
    assert.ok(Math.abs(distance / 2 + z - 0.016) < 0.005);
  }
});
