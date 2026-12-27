const assert = require("node:assert/strict");

// The same HUD row carries optional coaching and required contextual controls.
module.exports = async function quiet(page) {
  await page.click("#home");
  await page.click('#pause [data-screen="settings"]');
  await page.uncheck("#set-tips");
  await page.click(".close");
  assert.equal(await page.isChecked("#set-tips"), false);
  await page.waitForSelector('#hint[data-rank="tip"]', { state: "hidden" });
};
