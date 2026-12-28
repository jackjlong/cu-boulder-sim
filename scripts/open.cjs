// Opens the built game and fails if a shader breaks, or if the ground or the walls are not drawn.
// node scripts/open.cjs [folder for pictures] [built site]. Without a built site it builds one in a folder of its own.
// Needs the separate Playwright installation, like verify.cjs, but with Chromium. Chromium can run WebGPU on the
// processor alone, so this gives the same answer on a laptop and on GitHub.
const { chromium } = require("playwright");
const path = require("node:path");
const fs = require("node:fs");
const os = require("node:os");

const software = ["--enable-unsafe-webgpu", "--use-webgpu-adapter=swiftshader", "--use-angle=swiftshader", "--disable-gpu-watchdog"];
// Name, x, z and yaw.
const views = [
  ["quad", -100.75, -1.12, -1.57],
  ["umc", -128, 214, 0],
  ["engineering", 583, 151, -1.57],
];
// The least share of the picture each must cover. On 27 December 2026 the ground covered half and walls at least 19%.
const least = { ground: 0.25, walls: 0.08 };

/** Runs in the page before the game. On a processor alone the whole campus takes minutes to draw, so this builds every
 * shader as usual, then draws only what is measured, one frame at a time. */
function prepare() {
  const frame = window.requestAnimationFrame.bind(window);
  let waiting = [],
    parts,
    shown;
  window.requestAnimationFrame = (call) => (window.__campusReady ? waiting.push(call) : frame(call));
  Object.defineProperty(window, "campusParts", {
    get: () => parts,
    set(value) {
      parts = value;
      const { picture, renderer, world } = parts;
      const { render } = picture;
      // The first call comes once every shader is built, to draw everything in a hidden frame. Leave that one out.
      picture.render = () => {
        shown = new Set();
        picture.render = render;
      };
      const inside = (object, tops) => !!object && (tops.has(object) || inside(object.parent, tops));
      const campus = new Set([world.scene]);
      const list = renderer.drawingPipeline;
      const push = list.pushRenderItem;
      list.pushRenderItem = function (items, object, ...rest) {
        if (!shown || shown.has(object) || !inside(object, campus)) push.call(this, items, object, ...rest);
      };
    },
  });

  // On GitHub's machines headless Chromium cannot make the texture behind a WebGPU canvas, and cuts the page off. So the
  // game gets an ordinary texture to draw on, and the pixels are read straight from it.
  let device, screen;
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
    if (kind !== "webgpu") return getContext.call(this, kind, ...rest);
    let texture, settings;
    return {
      canvas: this,
      configure: (value) => (settings = value),
      unconfigure() {},
      getCurrentTexture: () => {
        if (texture?.width !== this.width || texture.height !== this.height)
          texture = device.createTexture({ size: [this.width, this.height], format: settings.format, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC | GPUTextureUsage.TEXTURE_BINDING });
        if (this.id === "view") screen = texture;
        return texture;
      },
    };
  };
  if (navigator.gpu) {
    navigator.gpu.getPreferredCanvasFormat = () => "rgba8unorm";
    const requestDevice = GPUAdapter.prototype.requestDevice;
    GPUAdapter.prototype.requestDevice = async function (...options) {
      device = await requestDevice.apply(this, options);
      device.lost.then(({ message, reason }) => (window.graphicsLost = message || reason));
      return device;
    };
  }

  async function draw(objects) {
    shown = new Set(objects);
    const calls = waiting;
    waiting = [];
    for (const call of calls) call(performance.now());
    // A row must fill a multiple of 256 bytes, so the window is 512 pixels wide.
    const { width, height } = screen;
    const buffer = device.createBuffer({ size: width * height * 4, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
    const encoder = device.createCommandEncoder();
    encoder.copyTextureToBuffer({ texture: screen }, { buffer, bytesPerRow: width * 4 }, [width, height]);
    device.queue.submit([encoder.finish()]);
    await buffer.mapAsync(GPUMapMode.READ);
    return new Uint8ClampedArray(buffer.getMappedRange());
  }
  function png(pixels) {
    const sheet = document.createElement("canvas");
    sheet.width = screen.width;
    sheet.height = screen.height;
    sheet.getContext("2d").putImageData(new ImageData(pixels, screen.width), 0, 0);
    return sheet.toDataURL();
  }
  /** The share of the picture that changes when each kind of thing is added to an empty sky. */
  window.measure = async (x, z, yaw) => {
    window.campusVisit(x, z, yaw, 0.06);
    // The halls near the camera are built during this frame.
    await draw([]);
    const found = { ground: [], walls: [] };
    for (const solid of parts.world.solids)
      solid.traverse((object) => {
        if (/^(core|leeds)-ground$/.test(object.name)) found.ground.push(object);
        else if (/^kit-(sandstone|sandstoneThin|boards)$/.test(object.material?.name)) found.walls.push(object);
      });
    const sky = await draw([]);
    const share = async (objects) => {
      const pixels = await draw(objects);
      let changed = 0;
      for (let i = 0; i < pixels.length; i += 4)
        if (Math.abs(pixels[i] - sky[i]) + Math.abs(pixels[i + 1] - sky[i + 1]) + Math.abs(pixels[i + 2] - sky[i + 2]) > 24) changed++;
      return changed / (pixels.length / 4);
    };
    const missing = Object.keys(found).filter((kind) => !found[kind].length);
    const shares = { ground: await share(found.ground), walls: await share(found.walls) };
    return { missing, shares, picture: png(await draw(Object.values(found).flat())) };
  };
}

(async () => {
  const output = path.resolve(process.argv[2] || "checks.local/open");
  fs.mkdirSync(output, { recursive: true });
  const start = performance.now();
  const say = (...words) => console.log(((performance.now() - start) / 1000).toFixed(1).padStart(6) + " s ", ...words);
  const { build, preview } = await import("vite");
  // Checkouts can share one node_modules, so a build kept in there could be another agent's.
  const outDir = process.argv[3] ? path.resolve(process.argv[3]) : fs.mkdtempSync(path.join(os.tmpdir(), "open-"));
  if (!process.argv[3]) await build({ logLevel: "warn", build: { outDir, emptyOutDir: true, chunkSizeWarningLimit: Infinity } });
  const server = await preview({ logLevel: "warn", build: { outDir }, preview: { host: "127.0.0.1", port: 5287, open: false } });
  const problems = new Set();
  let browser, page;
  try {
    browser = await chromium.launch({ args: software });
    page = await browser.newPage({ viewport: { width: 512, height: 320 }, reducedMotion: "reduce" });
    page.on("pageerror", (error) => problems.add(error.message));
    page.on("console", (message) => message.type() === "error" && problems.add(message.text().slice(0, 1500)));
    await page.addInitScript(prepare);
    // A room link must never activate the development client in a release.
    const origin = server.resolvedUrls.local[0];
    page.on("websocket", () => problems.add("The solo build opened a socket"));
    await page.goto(origin + "?inspect&room=abc234&together=" + encodeURIComponent(origin.replace(/^http/, "ws")));
    const ended = () => window.__campusReady || window.graphicsLost || document.querySelector("#loading")?.dataset.failure;
    await page.waitForFunction(ended, null, { timeout: 150000, polling: 100 });
    const state = await page.evaluate(() => [window.__campusReady ? "ready" : document.querySelector("#loadingTitle").textContent, window.campusSnapshot?.().backend]);
    say("Opened:", ...state);
    if (await page.evaluate(() => !!window.campusTogether || !!document.querySelector("#set-together, #set-chat, #chat")))
      problems.add("The solo build exposed rooms or chat");
    if (state[0] !== "ready") problems.add("The game stopped at its own error screen: " + state[0]);
    if (state[1] !== "WebGPU") {
      const possible = await page.evaluate(async () => !!(await navigator.gpu?.requestAdapter()));
      problems.add(possible ? "The game is not drawing with WebGPU, so this is not what most players see." : "TEST MACHINE, not the game: this browser has no WebGPU here, so nothing was measured.");
    }
    for (const [name, x, z, yaw] of problems.size ? [] : views) {
      const { missing, shares, picture } = await page.evaluate((place) => window.measure(...place), [x, z, yaw]);
      fs.writeFileSync(path.join(output, name + ".png"), Buffer.from(picture.split(",")[1], "base64"));
      say(name, ...Object.entries(shares).map(([kind, share]) => `${kind} ${(share * 100).toFixed(1)}%`));
      for (const [kind, share] of Object.entries(shares))
        if (missing.includes(kind)) problems.add(`${name}: found no ${kind} to measure. If the name changed, change it in scripts/open.cjs too. If not, nothing builds it any more.`);
        else if (share < least[kind]) problems.add(`${name}: ${kind} ${(share * 100).toFixed(1)}% of the picture, expected at least ${least[kind] * 100}%.`);
    }
  } catch (error) {
    problems.add(error.message);
  } finally {
    // A lost device makes every later call fail. Report the cause once and drop its echoes, but keep what the game itself raised.
    const lost = await page?.evaluate(() => new Promise((done) => setTimeout(() => done(window.graphicsLost), 500))).catch(() => "");
    if (lost) {
      for (const problem of problems) if (/Instance (dropped|reference)|Graphics interrupted/.test(problem)) problems.delete(problem);
      problems.add(`TEST MACHINE, not the game: its graphics stopped, so the game was not measured. Run this again, and look at the change only if it keeps happening. (${lost})`);
    }
    await browser?.close();
    server.httpServer.closeAllConnections();
    server.httpServer.close();
    if (!process.argv[3]) fs.rmSync(outDir, { recursive: true, force: true });
  }
  // GitHub shows a line that starts with ::error:: beside the red mark.
  for (const problem of problems) console.log((process.env.GITHUB_ACTIONS ? "\n::error::" : "\nPROBLEM ") + problem);
  say(problems.size ? `FAILED with ${problems.size} problems.` : "The game opens and draws its ground and walls.");
  process.exitCode = problems.size ? 1 : 0;
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
