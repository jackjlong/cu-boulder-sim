import { title } from "./title.ts";
import { loadProgress } from "./loadProgress.ts";

const offline = location.protocol === "file:";
const failures = {
  webgl: [
    "3D graphics unavailable",
    "Turn on graphics acceleration in the settings of this browser and restart it, or open this page in a current version of Chrome, Edge or Safari.",
  ],
  asset: [
    "The campus did not arrive completely",
    offline ? "A picture in this file could not be read. If retrying fails, open a fresh copy." : "Check your connection and try again.",
  ],
  context: [
    "Graphics interrupted",
    "The browser lost its connection to the graphics processor. Try again to restart the simulator.",
  ],
  scene: [
    "Campus unavailable",
    "The scene could not be drawn. Try again to restart the simulator.",
  ],
};

/** Milliseconds of play after which WebGPU counts as working on this computer. */
const HELD = 60_000;

export function startupScreen(canvas: HTMLCanvasElement) {
  const screen = document.getElementById("loading")!;
  const hud = document.getElementById("hud")!;
  const panel = document.querySelector<HTMLDialogElement>("#panel")!;
  let ready = false;
  /** When the campus opened. */
  let opened = Infinity;
  const progress = loadProgress((percent) => {
    if (!ready && !screen.dataset.failure) title.progress(percent / 100);
  });
  document.documentElement.dataset.started = "";

  function fail(reason: keyof typeof failures) {
    // LoadingManager still reports completion after an asset error. Only a
    // fresh page may restart the scene, even if the GPU later recovers.
    if (screen.dataset.failure) return;
    screen.dataset.failure = reason;
    ready = false;
    Object.assign(window, { __campusReady: false });
    panel.close();
    canvas.inert = hud.inert = panel.inert = true;
    document.getElementById("title")!.inert = true;
    document.querySelector<HTMLVideoElement>("#film")?.pause();
    document.getElementById("slow")!.hidden = true;
    // WebGPU that fails this early would fail again, so the next try draws with WebGL 2. When that is missing, WebGPU gets
    // its turn again.
    const webgl = startup.webgpu && (reason === "context" ? performance.now() - opened < HELD : reason === "scene" && opened === Infinity);
    const [heading, message] = failures[reason];
    document.getElementById("loadingTitle")!.textContent = heading;
    document.getElementById("loadingMessage")!.textContent = message + (webgl ? " The next start draws the campus another way and takes longer." : "");
    screen.hidden = false;
    document.getElementById("retry")!.focus();
    // The history keeps this for the reload. In the address it would travel to everybody who gets the link.
    if (webgl || reason === "webgl") history.replaceState({ webgl }, "");
  }

  canvas.addEventListener("webglcontextlost", () => fail("context"));
  const startup = {
    fail,
    /** The last start failed with WebGPU, so this one does without it. */
    webgl: !!history.state?.webgl,
    /** Whether WebGPU draws this time. */
    webgpu: false,
    /** The page's own script may have failed the start already, over a missing stylesheet. */
    get failed() {
      return !!screen.dataset.failure;
    },
    get ready() {
      return ready;
    },
    progress,
    /** The processor draws, a picture or two a second. Nobody can play like that, and nothing else would say why. */
    crawl() {
      document.documentElement.dataset.crawl = "";
      document.querySelector("#slow span")!.textContent =
        "Graphics acceleration is off or missing, so the campus will be very slow. Turn it on in the settings of this browser.";
      document.getElementById("slow")!.hidden = false;
    },
    reveal() {
      if (screen.dataset.failure) return;
      canvas.inert = hud.inert = panel.inert = false;
      document.getElementById("slow")!.hidden = !("crawl" in document.documentElement.dataset);
      ready = true;
      opened = performance.now();
      Object.assign(window, { __campusReady: true });
      title.ready();
    },
  };
  return startup;
}
