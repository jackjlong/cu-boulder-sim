import assert from "node:assert/strict";
import test from "node:test";
import { STYLE_LENGTH } from "../together/wire.ts";
import { wearing } from "./pieces.ts";
import { lookOf, player, wornStyle } from "./style.ts";

test("the player wears Campus casual, and other players are sent the same look", () => {
  const { build, wears, skin, hair, top, bottom, shoe } = player;
  assert.deepEqual(
    { build, wears, skin, hair, top, bottom, shoe },
    { build: "m", wears: wearing("curls", "tee", "shorts"), skin: 0xdfb08e, hair: 0x40271c, top: 0x586784, bottom: 0x36363c, shoe: 0xf5eee0 },
  );
  // Other pages read these by their place, and the server refuses a list of another length.
  assert.deepEqual(wornStyle, [0, 0, 1, 3, 1, 0, 0, 0, 1, 10, 0, 11, 1, 0, 0, 0]);
  assert.equal(wornStyle.length, STYLE_LENGTH);
  assert.deepEqual(lookOf(wornStyle), player);
});

test("a choice that this page does not know is left at the first one", () => {
  assert.deepEqual(lookOf([2, 6, 6, 11, 6, 7, 4, 4, 5, 14, 3, 14, 14, 3, 3, 2]), lookOf(Array(STYLE_LENGTH).fill(0)));
});
