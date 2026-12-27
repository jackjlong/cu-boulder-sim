const test = require("node:test");
const assert = require("node:assert/strict");
const quiet = require("./quiet.cjs");

// Model the shared HUD used by both the capture and benchmark runners.
function hud(rank, locked = false) {
  let tips = true;
  return {
    click: async () => {},
    uncheck: async () => { if (!locked) tips = false; },
    isChecked: async () => tips,
    waitForSelector: async (selector, options) => {
      assert.equal(options.state, "hidden");
      if (selector === "#hint" || selector === '#hint[data-rank="' + rank + '"]') throw Error("HUD still visible");
    },
  };
}
test("the scooter action can remain visible while tips are off", async () => {
  await quiet(hud("action"));
});
test("a lingering coaching tip or an unchanged preference fails the benchmark", async () => {
  await assert.rejects(quiet(hud("tip")), /HUD still visible/);
  await assert.rejects(quiet(hud("action", true)), assert.AssertionError);
});
