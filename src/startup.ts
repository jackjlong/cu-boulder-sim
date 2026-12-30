import { title } from "./title.ts";
import { loadProgress } from "./loadProgress.ts";

const offline = location.protocol === "file:";
const failures = {
  webgl: [
    "3D graphics unavailable",
    "The campus needs WebGPU or WebGL 2 to draw the scene. Close other graphics-heavy tabs or try a current version of Chrome, Edge or Safari.",
  ],
  asset: [
    "Missing campus image",
    offline
      ? "A terrain or texture image could not be read. If retrying fails, open a fresh copy of the standalone file."
      : "A terrain or texture image did not load. Check your connection and try again.",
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

export function startupScreen(canvas: HTMLCanvasElement) {
  const screen = document.getElementById("loading")!;
  const hud = document.getElementById("hud")!;
  const panel = document.querySelector<HTMLDialogElement>("#panel")!;
  let ready = false, preparing = false;
  const progress = loadProgress((percent) => {
    if (ready || screen.dataset.failure) return;
    title.progress(percent / 100);
    if (percent >= 90 && !preparing) {
      preparing = true;
      document.getElementById("slowMessage")!.textContent = "Preparing graphics for this computer. You can wait or try again.";
    }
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
    document.querySelector<HTMLVideoElement>("#film")!.pause();
    document.getElementById("slow")!.hidden = true;
    [document.getElementById("loadingTitle")!.textContent, document.getElementById("loadingMessage")!.textContent] = failures[reason];
    screen.hidden = false;
    document.getElementById("retry")!.focus();
  }

  canvas.addEventListener("webglcontextlost", () => fail("context"));
  return {
    fail,
    /** The page's own script may have failed the start already, over a missing stylesheet. */
    get failed() {
      return !!screen.dataset.failure;
    },
    get ready() {
      return ready;
    },
    progress,
    reveal() {
      if (screen.dataset.failure) return;
      canvas.inert = hud.inert = panel.inert = false;
      document.getElementById("slow")!.hidden = true;
      ready = true;
      Object.assign(window, { __campusReady: true });
      title.ready();
    },
  };
}
