const assert = require("node:assert/strict");

// createRides awaits the decompressed car while the campus images load. Make the
// images finish first, even on a warm cache, without changing the model or game.
module.exports = async function imagesFirst(page, url) {
  await page.addInitScript(() => {
    const read = Response.prototype.arrayBuffer;
    Response.prototype.arrayBuffer = async function () {
      const data = await read.call(this);
      // carModel reads a local gzip stream with a length-prefixed JSON header.
      if (this.url || data.byteLength < 4) return data;
      const size = new DataView(data).getUint32(0, true);
      if (size > data.byteLength - 4) return data;
      const header = new TextDecoder().decode(new Uint8Array(data, 4, size));
      if (!header.includes('"parts"') || !header.includes('"colors"')) return data;
      Response.prototype.arrayBuffer = read;
      await new Promise((resolve) => (window.releaseCar = resolve));
      return data;
    };
  });
  await page.goto(url, { waitUntil: "domcontentloaded" });
  // Image progress reaches 75% even if the slow-load prompt has replaced the text.
  await page.waitForFunction(
    () => window.__campusReady || window.graphicsLost || document.querySelector("#loading").dataset.failure ||
      (window.releaseCar && document.querySelector("#loadingBar i").style.transform === "scaleX(0.75)"),
    null,
    { timeout: 60000 },
  );
  // Let the caller report startup errors as usual.
  if (await page.evaluate(() => window.graphicsLost || document.querySelector("#loading").dataset.failure)) return;
  assert(
    await page.evaluate(() => !window.__campusReady && !window.campusRides && document.querySelector("#view").inert),
    "The campus opened before the test released the car",
  );
  await page.evaluate(() => window.releaseCar());
  console.log("Released the car after all campus images loaded.");
};
