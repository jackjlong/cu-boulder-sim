import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { change, defaults, reducedMotion, settings, tidy, type Settings } from "./settings.ts";
import { store } from "./store.ts";

// What the browser gives back on the next visit.
const later = (saved: object) => tidy(JSON.parse(JSON.stringify(saved)));

test("every setting that a player changed is still changed on the next visit", () => {
  const chosen: Settings = {
    mouse: 1.6, invert: true, capture: true, view: 60, volume: 0.15, hour: "night", picture: "sharp", motion: "less",
    labels: false, tips: false, together: false, chat: "off",
  };
  // Each one differs from what a new player gets. Otherwise a forgotten one would not show.
  for (const key of Object.keys(defaults) as (keyof Settings)[]) assert.notEqual(chosen[key], defaults[key], key);
  assert.deepEqual(later(chosen), chosen);
});

test("every choice in the lists of the settings menu is kept", () => {
  const lists = [...readFileSync("index.html", "utf8").matchAll(/<select id="set-(\w+)">(.*?)<\/select>/gs)];
  assert.deepEqual(lists.map(([, key]) => key), ["hour", "picture", "motion"]);
  for (const [, key, options] of lists) {
    const values = [...options.matchAll(/value="(\w+)"/g)].map(([, value]) => value);
    assert(values.length > 2, key);
    for (const value of values) assert.equal(later({ [key]: value })[key as keyof Settings], value, `${key} ${value}`);
  }
});

test("a saved number beyond its slider comes back to the nearest end", () => {
  assert.deepEqual([9, 1.2, 0.85, 0, -3].map((volume) => later({ volume }).volume), [1, 1, 0.85, 0, 0]);
  assert.deepEqual([40, 2.5, 0.3, 0].map((mouse) => later({ mouse }).mouse), [2.5, 2.5, 0.3, 0.3]);
  assert.deepEqual([900, 72, 44, 3].map((view) => later({ view }).view), [72, 72, 44, 44]);
});

test("Motion takes effect at once and is saved", () => {
  const before = settings.motion;
  for (const [motion, less] of [["less", true], ["full", false]] as const) {
    change("motion", motion);
    assert.equal(reducedMotion.matches, less);
    assert.equal(tidy(store.get("settings")).motion, motion);
  }
  change("motion", before);
});
