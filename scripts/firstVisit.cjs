// Opt-in Chromium timing run against the Vite preview of the browser build.
// A fresh context starts with an empty HTTP cache. The GPU and OS caches may be warm.
const assert = require("node:assert/strict");
const { writeFileSync } = require("node:fs");
const { join } = require("node:path");

const profiles = [
  { name: "local" },
  { name: "broadband", mbps: 50, latency: 40, repeat: true },
  { name: "slow", mbps: 10, latency: 80 },
  { name: "cpu", mbps: 50, latency: 40, cpu: 4 },
  { name: "webgl", webgl: true },
];

async function measure(page, url) {
  await page.goto(url, { waitUntil: "commit" });
  await page.waitForFunction(() => window.__campusReady || document.querySelector("#loading")?.dataset.failure);
  const loading = await page.evaluate(() => {
    if (!window.__campusReady) throw new Error(document.getElementById("loadingTitle").textContent);
    const files = [...performance.getEntriesByType("navigation"), ...performance.getEntriesByType("resource")]
      .map(({ name, startTime, responseEnd, transferSize, encodedBodySize, decodedBodySize }) =>
        ({ name: new URL(name).pathname, startTime, responseEnd, transferSize, encodedBodySize, decodedBodySize }));
    const view = document.getElementById("view");
    return { files, ...window.visitTiming, backend: window.campusSnapshot().backend, canvas: [view.width, view.height] };
  });
  await page.click("#walk");
  await page.keyboard.down("w");
  const walk = await page.evaluate(async () => {
    const next = () => new Promise(requestAnimationFrame);
    const start = window.campusSnapshot();
    let firstMove, flightReady, last, end;
    const frames = [];
    const until = performance.now() + 6500;
    do {
      const at = await next();
      end = window.campusSnapshot();
      if (end.x - start.x > 0.01) firstMove ??= at;
      if (window.campusRides.state.surveyed) flightReady ??= at;
      if (last !== undefined) frames.push(at - last);
      last = at;
    } while (last < until);
    const view = document.getElementById("view");
    return { firstMove, flightReady, frames, distance: end.x - start.x, canvasAfter: [view.width, view.height], triangles: end.triangles };
  });
  await page.keyboard.up("w");
  assert(loading.ready > 0 && walk.firstMove && walk.distance > 1 && walk.triangles > 50000, "Campus never became playable");
  return { ...loading, ...walk };
}

module.exports = async function firstVisit(browser, url, output) {
  assert.equal(browser.browserType().name(), "chromium", "Set CHROME_PATH for network and CPU throttling");
  const results = [];
  for (const profile of profiles) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    try {
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      page.on("console", message => {
        if (message.type() === "error") errors.push(message.text().slice(0, 500));
      });
      page.on("crash", () => errors.push("Tab crashed"));
      page.on("websocket", socket => errors.push("Unexpected connection to " + socket.url()));
      page.setDefaultTimeout(120000);
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Performance.enable");
      if (profile.mbps) {
        await cdp.send("Network.enable");
        await cdp.send("Network.emulateNetworkConditions", {
          offline: false, latency: profile.latency, downloadThroughput: profile.mbps * 1e6 / 8, uploadThroughput: -1,
        });
      }
      if (profile.cpu) await cdp.send("Emulation.setCPUThrottlingRate", { rate: profile.cpu });
      await page.addInitScript(() => {
        const timing = window.visitTiming = {};
        // The title screen stands over the campus from the start, so the campus is ready when its canvas takes input.
        const observer = new MutationObserver(() => {
          const view = document.getElementById("view");
          if ("started" in document.documentElement.dataset) timing.started ??= performance.now();
          if (document.getElementById("slow")?.hidden === false) timing.retry ??= performance.now();
          if (view && !view.inert) {
            timing.ready = performance.now();
            observer.disconnect();
          }
        });
        observer.observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ["hidden", "inert", "data-started"] });
      });
      for (const repeat of profile.repeat ? [false, true] : [false]) {
        // Keep normal automatic resolution scaling while exposing the read-only pose counters.
        const data = await measure(page, url + "?inspect&fit" + (profile.webgl ? "&webgl" : ""));
        const { metrics } = await cdp.send("Performance.getMetrics");
        const heap = metrics.find(m => m.name === "JSHeapUsedSize").value;
        const times = [...data.frames].sort((a, b) => a - b);
        const fps = times.length * 1000 / times.reduce((a, b) => a + b);
        const p95 = times[Math.ceil(times.length * 0.95) - 1];
        const bytes = data.files.reduce((sum, file) => sum + file.transferSize, 0);
        const name = profile.name + (repeat ? "-repeat" : "");
        console.log(name, data.backend, Math.round(data.ready), "ms to ready,", bytes, "bytes,", fps.toFixed(1), "fps, p95", p95.toFixed(1), "ms");
        results.push({ name, profile, repeat, bytes, fps, p95, heap, ...data });
        writeFileSync(join(output, "visits.json"), JSON.stringify({ chrome: browser.version(), results }, null, 2));
        assert.deepEqual(errors, []);
      }
    } finally {
      await page.close();
    }
  }
};
