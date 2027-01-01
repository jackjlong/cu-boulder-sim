// Exercise the production shell and the standalone file in the existing WebKit runner.
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { imagesFirst, carFile } = require("./images-first.cjs");

const missing = {
  script: /\/assets\/[^/]+\.js$/,
  style: /\/assets\/[^/]+\.css$/,
  asset: /\/assets\/country-[^/]+\.png$/,
};

async function inject(page, kind, errors) {
  if (missing[kind]) {
    // A real 404 until the retry. Then the same URL must work again.
    const contentType = { script: "application/javascript", style: "text/css", asset: "image/png" }[kind];
    await page.route(missing[kind], (route) => route.fulfill({ status: 404, contentType, body: "" }));
  } else if (kind === "webgl") {
    await page.addInitScript(() => {
      if (sessionStorage.getItem("testedWebGL")) return;
      sessionStorage.setItem("testedWebGL", "yes");
      // WebGPU is tried first and WebGL 2 stands in, so hide both.
      Object.defineProperty(navigator, "gpu", { value: undefined });
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return type === "webgl2" ? null : getContext.call(this, type, ...args);
      };
    });
  } else if (kind === "scene") {
    // WebGPU starts, but refuses the shader of the finished picture. The retry must do without WebGPU.
    await page.addInitScript(() => {
      if (!window.GPUDevice) return;
      const build = GPUDevice.prototype.createRenderPipelineAsync;
      GPUDevice.prototype.createRenderPipelineAsync = function (plan) {
        return /_RenderPipeline_/.test(plan.label) ? Promise.reject(new Error("Refused for this check")) : build.call(this, plan);
      };
    });
  } else {
    await page.route(/^https?:/, (route) => {
      errors.push("Offline request: " + route.request().url());
      return route.abort();
    });
  }
}

async function playable(page) {
  await page.waitForFunction(
    () => window.__campusReady || document.querySelector("#loading")?.dataset.failure,
  );
  assert(await page.evaluate(() => window.__campusReady));
  assert(await page.isHidden("#loading"));
  // Being drawn is not enough: the student must stand in view on the quad.
  const pose = await page.evaluate(() => window.campusSnapshot());
  assert(pose.avatar && pose.triangles > 50000, JSON.stringify(pose));
  assert(pose.headNdc < 1 && pose.feetNdc > -1 && pose.headNdc > pose.feetNdc, JSON.stringify(pose));
  assert(Math.hypot(pose.x + 100.75, pose.z + 1.12) < 0.02, JSON.stringify(pose));
}

// A failed or delayed M3 must leave the student in control of walking and flying.
async function optionalCar(browser, url, output, kind) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  async function explore() {
    await playable(page);
    await page.click("#walk");
    await page.click("#home");
    assert(await page.isDisabled("#menuDrive"));
    assert.equal(await page.innerText("#menuDrive small"), kind === "slow" ? "Loading…" : "Unavailable");
    await page.click("#continue");
    await page.keyboard.press("z");
    await page.keyboard.press("6");
    await page.locator("#hint").getByText(kind === "slow" ? /M3 is still loading/ : /M3 is unavailable/).waitFor();
    assert.equal(await page.evaluate(() => window.campusRides.state.mode), undefined);
    await page.keyboard.down("w");
    await page.waitForFunction(() => window.campusSnapshot().x > -99);
    await page.keyboard.up("w");
    await page.waitForFunction(() => window.campusRides.state.surveyed);
    await page.keyboard.press("z");
    await page.keyboard.press("1");
    const ground = await page.evaluate(() => window.campusSnapshot().y);
    await page.keyboard.down("Space");
    await page.waitForFunction((y) => window.campusRides.state.jetpack.on === "air" && window.campusSnapshot().y > y + 2, ground);
    await page.keyboard.up("Space");
    if (kind === "slow") await page.screenshot({ path: path.join(output, "flight-without-car.jpg") });
    assert.deepEqual(errors, []);
    console.log("Walked and flew with the M3", kind);
  }
  try {
    if (kind !== "slow") {
      await page.route(carFile, (route) => route.fulfill(kind === "missing"
        ? { status: 404, body: "" }
        : { status: 200, body: "not gzip data" }));
      await page.goto(url + "?inspect", { waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => window.campusRides?.state.carStatus === "unavailable");
      await explore();
      return;
    }
    await imagesFirst(page, url + "?inspect", explore);
    assert(await page.isEnabled("#menuDrive"));
    assert.equal(await page.evaluate(() => window.campusRides.state.mode), "jetpack");
    await page.keyboard.press("z");
    await page.waitForFunction(() => !window.campusRides.state.mode);
    await page.keyboard.press("z");
    await page.keyboard.press("6");
    await page.waitForFunction(() => window.campusRides.state.mode === "car");
    await page.keyboard.down("w");
    await page.waitForFunction(() => window.campusRides.state.car.speed > 3);
    await page.keyboard.up("w");
    await page.screenshot({ path: path.join(output, "drive-late-car.jpg") });
    assert.deepEqual(errors, []);
    console.log("Drove the late M3 without a reload.");
  } finally {
    await page.close();
  }
}

// A slow image must not cause a forced reload or leave a retry button over play.
async function slowLoad(browser, url, output) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  let release;
  const held = new Promise((resolve) => (release = resolve));
  const waiting = new Set();
  page.on("request", (request) => /\/assets\/.*\.(png|jpe?g|webp)$/.test(request.url()) && waiting.add(request.url()));
  page.on("requestfinished", (request) => waiting.delete(request.url()));
  await page.route(missing.asset, async (route) => {
    await held;
    await route.continue();
  });
  try {
    await page.goto(url + "?inspect", { waitUntil: "domcontentloaded" });
    // Play has the focus at once. Pressed early, it says how far the campus is.
    await page.keyboard.press("Enter");
    // WebKit waits for all resources before screenshots. Inspect the live
    // status instead while the terrain request is deliberately pending.
    // Every image arrives except the one held back.
    await page.waitForFunction(() => /^[4-9]\d%$/.test(document.querySelector("#walk").innerText));
    for (let quiet = 0; quiet < 5; quiet = waiting.size === 1 ? quiet + 1 : 0) await page.waitForTimeout(100);
    assert.match(await page.innerText("#walk"), /^6\d%$/);
    assert(await page.isHidden("#slow") && await page.isHidden("#loading"));
    await page.keyboard.press("m");
    assert(!(await page.isVisible("#panel")));
    await page.waitForSelector("#slow", { timeout: 25000 });
    // Many first visits take this long. Somebody who starts again then only waits longer.
    assert(await page.isHidden("#slowRetry"));
    await page.waitForSelector("#slowRetry", { timeout: 40000 });
    assert.equal(await page.getAttribute("#loading", "data-failure"), null);
    // Graphics can finish while the image is held. Record the final step even
    // when it goes by between two frames on a fast computer.
    await page.evaluate(() => {
      const label = document.querySelector("#playLabel");
      const changes = new MutationObserver(() => {
        if (window.__campusReady) return changes.disconnect();
        window.lastStep = label.textContent;
      });
      changes.observe(label, { childList: true });
    });
    release();
    // The press is remembered, so the game starts by itself.
    await page.waitForFunction(() => document.body.classList.contains("playing"));
    await playable(page);
    assert.equal(await page.evaluate(() => window.lastStep), "99%");
    assert(await page.isHidden("#slowRetry"));
    await page.screenshot({ path: path.join(output, "resumed.jpg"), quality: 95 });
    console.log("Slow download resumed without reload.");
    // The opening tip offers flight before the rooftops have finished loading.
    // A single hold must work even when the player starts it on the first walk.
    await page.keyboard.press("z");
    await page.keyboard.press("1");
    assert.equal(await page.evaluate(() => window.campusRides.state.mode), "jetpack");
    await page.keyboard.down("Space");
    await page.waitForFunction(() => window.campusRides.state.surveyed, null, { timeout: 90000 });
    await page.waitForFunction(() => window.campusRides.state.jetpack.on === "air", null, { timeout: 5000 });
    await page.keyboard.up("Space");
    console.log("Took off on the first hold of Space.");
  } finally {
    release();
    await page.close();
  }
}

// A frozen frame cannot rely on later animation updates to upload the
// visible tree instances. The top-left canopy should obscure the blue sky.
async function openingFrame(browser, url, output) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  try {
    await page.goto(url + "?shot=quad&inspect");
    await playable(page);
    const png = await page.screenshot({ path: path.join(output, "opening.png") });
    const canopy = await page.evaluate(async (data) => {
      const image = new Image();
      image.src = data;
      await image.decode();
      const ctx = document.createElement("canvas").getContext("2d");
      ctx.drawImage(image, 0, 0, 300, 150, 0, 0, 300, 150);
      const pixels = ctx.getImageData(0, 0, 300, 150).data;
      let leaves = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i + 1] > pixels[i + 2] + 10) leaves++;
      }
      return leaves / (pixels.length / 4);
    }, "data:image/png;base64," + png.toString("base64"));
    console.log("Opening canopy fraction", canopy);
    assert(canopy > 0.4, "Missing foreground canopy in the first campus frame");
  } finally {
    await page.close();
  }
}

// The film fills the title screen, and the campus is not drawn behind it. With reduced motion there is only its first
// picture. The standalone file has no film and shows the live campus.
async function film(browser, url, reducedMotion) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion });
  try {
    await page.goto(url + "?inspect");
    await playable(page);
    await page.waitForTimeout(1500);
    const state = () => page.evaluate(() => ({
      film: document.querySelector("#film").currentTime,
      poster: document.querySelector("#cover img").naturalWidth > 0,
      cover: getComputedStyle(document.querySelector("#cover")).opacity,
      live: "live" in document.documentElement.dataset,
    }));
    const front = await state();
    const offline = url.startsWith("file:");
    assert(front.poster);
    assert.equal(front.film > 0, !offline && reducedMotion !== "reduce", JSON.stringify(front));
    assert.equal(front.live, offline, JSON.stringify(front));
    assert.equal(front.cover, offline ? "0" : "1");
    await page.keyboard.press("Enter");
    await page.waitForSelector("#cover", { state: "hidden" });
    assert(await page.isVisible("#map") && await page.isHidden("#walk"));
    console.log("Title screen passed:", new URL(url).protocol, reducedMotion);
  } finally {
    await page.close();
  }
}

// Many open a link in a tab behind the others and come to it later. Everything loads there, and the last step waits for them.
// Opened like a player's page, which also times the graphics chip then.
async function behindOthers(browser, url) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.setDefaultTimeout(120000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  try {
    // No tab is ever hidden here, so the page is told that it is: no animation frames, and timers once a second.
    await page.addInitScript(() => {
      const frame = window.requestAnimationFrame.bind(window), timer = window.setTimeout.bind(window), held = [];
      const listen = document.addEventListener;
      let hidden = true;
      Object.defineProperty(Document.prototype, "hidden", { get: () => hidden });
      window.requestAnimationFrame = (draw) => (hidden ? held.push(draw) : frame(draw));
      window.setTimeout = (run, ms = 0, ...rest) => timer(run, hidden ? Math.max(ms, 1000) : ms, ...rest);
      // Only the start listens for this once.
      document.addEventListener = function (type, run, options) {
        window.waits ||= type === "visibilitychange" && !!options?.once;
        listen.call(this, type, run, options);
      };
      window.comeToIt = () => {
        hidden = false;
        document.dispatchEvent(new Event("visibilitychange"));
        held.splice(0).forEach(frame);
      };
    });
    await page.goto(url + "?inspect&fit");
    await page.waitForFunction(() => window.waits || window.__campusReady, null, { polling: 500 });
    await page.waitForTimeout(1000);
    assert(!(await page.evaluate(() => window.__campusReady)), "The start did not wait for somebody to look");
    await page.evaluate(() => window.comeToIt());
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => document.body.classList.contains("playing"));
    await playable(page);
    assert.deepEqual(errors, []);
    console.log("A tab behind the others started once somebody came to it.");
  } finally {
    await page.close();
  }
}

// The campus is for computers. A device with only a touchscreen gets a page
// of its own and must not fetch or run the game.
async function touchOnly(browser, url, output) {
  const offline = url.startsWith("file:");
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const requests = [];
  page.on("request", (request) => /^(https?|file):/.test(request.url()) && requests.push(request.url()));
  try {
    await page.goto(url + "?inspect", { waitUntil: "load" });
    assert(await page.isVisible("#computerOnly"));
    assert.match(await page.textContent("#computerOnly"), /on a computer/);
    // The film moves behind the words. The standalone file has only its first picture.
    if (!offline) await page.waitForFunction(() => document.querySelector("video").currentTime > 0.2);
    assert.equal(await page.isVisible("#computerOnly button"), !offline);
    // Nothing else may be on the page, not even hidden behind the note.
    const game = await page.evaluate(() => [
      document.querySelectorAll("canvas, dialog, #loading").length,
      "campusSnapshot" in window,
      document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight,
    ]);
    assert.deepEqual(game, [0, false, false]);
    await page.screenshot({ path: path.join(output, "computer-only.jpg"), quality: 95 });
    const fetched = requests.filter((address) => !/\/(logo\.svg|mark\.svg|poster\.jpg|loop\.mp4|favicon\.ico)$/.test(address));
    assert.deepEqual(fetched, [url + "?inspect"], "The game was fetched on a touch-only device");
    console.log("Touch-only device shown its page, game not loaded.", new URL(url).protocol);
  } finally {
    await page.close();
  }
}

// On the reduced WebGPU that a browser may give an older graphics chip, the campus stays black. WebGL 2 must draw there.
async function reducedGraphics(browser, url) {
  const page = await browser.newPage();
  await page.addInitScript(() => {
    if (window.GPU) {
      const ask = GPU.prototype.requestAdapter;
      GPU.prototype.requestAdapter = async function (wish) {
        return wish?.featureLevel === "compatibility" ? ask.call(this, wish) : null;
      };
    }
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (this.id === "view") window.drawsWith ??= type;
      return getContext.call(this, type, ...args);
    };
  });
  try {
    await page.goto(url + "?inspect", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => window.drawsWith);
    assert.equal(await page.evaluate(() => window.drawsWith), "webgl2");
    console.log("WebGL 2 draws where WebGPU is reduced.");
  } finally {
    await page.close();
  }
}

module.exports = async function recovery(browser, url, output, snapshot, together) {
  const failure = async (kind) => {
    // This case runs in the standalone file, with the map open and the mouse in use.
    const offline = kind === "context";
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    // These two start again with WebGL 2, which can take more than a minute.
    page.setDefaultTimeout(kind === "scene" || offline ? 150000 : 60000);
    const errors = [];
    let retrying = false;
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() !== "error") return;
      const text = message.text();
      if (!retrying && missing[kind]) {
        const source = message.location().url;
        if ((!source || missing[kind].test(source)) && /Failed to load resource.*404/.test(text)) return;
        if (kind === "script" && /module script|importing a module/i.test(text)) return;
      }
      if (!retrying && kind === "scene" && /pipeline/i.test(text)) return;
      errors.push(text.slice(0, 500));
    });
    try {
      await inject(page, kind, errors);
      await page.goto((offline ? pathToFileURL(path.resolve(snapshot)).href : url) + "?inspect");
      if (offline) {
        await playable(page);
        await page.click("#walk");
        await page.click("#map");
        await page.waitForSelector("#panel[open]");
        // Exercise the loss handler without interfering with the host GPU.
        await page.dispatchEvent("#view", "webglcontextlost", { cancelable: true });
      }
      await page.waitForFunction(() => window.__campusReady || document.querySelector("#loading").dataset.failure);
      assert.equal(await page.getAttribute("#loading", "data-failure"), kind);
      assert(!(await page.evaluate(() => window.__campusReady)));
      for (const id of ["loadingTitle", "loadingMessage", "retry"]) {
        assert(await page.isVisible("#" + id));
        assert((await page.textContent("#" + id)).trim());
      }
      await page.keyboard.press("m");
      assert(await page.evaluate(() => document.querySelector("#panel").open === false));
      assert(
        await page.evaluate(() => ["title", "hud", "view", "panel"].every((id) => document.getElementById(id).inert)),
      );
      await page.screenshot({ path: path.join(output, "recovery-" + kind + ".jpg"), quality: 95 });

      retrying = true;
      if (missing[kind]) await page.unroute(missing[kind]);
      if (!offline) assert.equal(await page.evaluate(() => document.activeElement.id), "retry");
      await Promise.all([
        page.waitForEvent("framenavigated", (frame) => frame === page.mainFrame()),
        offline ? page.click("#retry") : page.keyboard.press("Enter"),
      ]);
      await playable(page);
      if (kind === "scene") {
        assert.equal(await page.evaluate(() => window.campusSnapshot().backend), "WebGL 2");
        assert(!/webgl/.test(page.url()), "The address must stay as it was");
      }
      if (offline) {
        await page.click("#walk");
        await page.click("#map");
      } else await page.keyboard.press("m");
      await page.waitForSelector("#panel[open] #plan");
      assert.deepEqual(errors, []);
      console.log("Recovery passed:", kind);
    } finally {
      await page.close();
    }
  };
  // The slow download waits 15 seconds, so start it first.
  await together([
    () => slowLoad(browser, url, output),
    ...["slow", "missing", "malformed"].map((kind) => () => optionalCar(browser, url, output, kind)),
    () => openingFrame(browser, url, output),
    () => film(browser, url, "no-preference"),
    () => film(browser, url, "reduce"),
    () => film(browser, pathToFileURL(path.resolve(snapshot)).href, "no-preference"),
    () => behindOthers(browser, url),
    () => reducedGraphics(browser, url),
    () => touchOnly(browser, url, output),
    () => touchOnly(browser, pathToFileURL(path.resolve(snapshot)).href, output),
    ...["style", "script", "webgl", "asset", "scene", "context"].map((kind) => () => failure(kind)),
  ]);
};
