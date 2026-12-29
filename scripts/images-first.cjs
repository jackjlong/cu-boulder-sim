const assert = require("node:assert/strict");

const carFile = /\/assets\/m3-[\w-]+\.bin$/;

// Delay only the M3. Even a cached car must not be needed for the first playable frame.
async function imagesFirst(page, url, whileHeld) {
  let release;
  let requested = false;
  const held = new Promise((resolve) => (release = resolve));
  await page.route(carFile, async (route) => {
    requested = true;
    await held;
    await route.continue();
  });
  try {
    const timeout = 150000;
    await page.goto(url, { waitUntil: "domcontentloaded" });
    // The software WebGPU runner stops animation frames once the campus opens.
    await page.waitForFunction(
      () => window.__campusReady || window.graphicsLost || document.querySelector("#loading").dataset.failure,
      null, { timeout, polling: 100 },
    );
    assert(await page.evaluate(() => window.__campusReady && !document.querySelector("#view").inert &&
      window.campusRides.state.carStatus === "loading"), "The campus must open while the M3 is still loading");
    await whileHeld?.();
  } finally {
    release();
  }
  await page.waitForFunction(() => window.campusRides.state.carStatus !== "loading", null, { polling: 100 });
  assert(requested, "The browser build must request the M3 separately");
  assert.equal(await page.evaluate(() => window.campusRides.state.carStatus), "ready");
  console.log("Opened the campus before releasing the M3 and loaded it afterwards.");
}

module.exports = { imagesFirst, carFile };
