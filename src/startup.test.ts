import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";

const parts: Record<string, any> = {};
const part = (id: string) => (parts[id] ??= { id, dataset: {}, style: {}, hidden: id === "loading", addEventListener() {}, close() {}, pause() {}, hasAttribute: () => false, focus: () => (focus = id) });
let focus = "", state: { webgl: boolean } | null = null;
Object.assign(globalThis, {
  window: globalThis,
  location: { protocol: "https:" },
  document: { documentElement: { dataset: { motion: "less" } }, getElementById: part, querySelector: (name: string) => part(name.slice(1)) },
  history: { get state() { return state; }, replaceState: (next: typeof state) => (state = next) },
});
const { startupScreen } = await import("./startup.ts");

/** Loads the page as `location.reload()` does. The history entry stays. */
function load(t: TestContext) {
  let now = 0;
  t.mock.method(performance, "now", () => now);
  for (const id in parts) delete parts[id];
  const startup = startupScreen(part("view"));
  startup.webgpu = !startup.webgl;
  return { startup, wait: (seconds: number) => (now += seconds * 1000) };
}

test("WebGPU that fails at the start is not tried a second time", (t) => {
  for (const reason of ["scene", "context"] as const) {
    state = null;
    const { startup, wait } = load(t);
    assert.equal(startup.webgl, false);
    wait(8);
    startup.fail(reason);
    assert.equal(focus, "retry");
    assert.equal(part("loading").hidden, false);
    assert.match(part("loadingMessage").textContent, /another way/);
    const next = load(t).startup;
    assert.equal(next.webgl, true);
    next.fail(reason);
    assert.doesNotMatch(part("loadingMessage").textContent, /another way/, "there is no third way");
    assert.equal(load(t).startup.webgl, true);
  }
});

test("WebGPU that has drawn the campus gets another chance", (t) => {
  const after = (seconds: number, reason: "scene" | "context") => {
    state = null;
    const { startup, wait } = load(t);
    wait(8);
    startup.reveal();
    wait(seconds);
    startup.fail(reason);
    return load(t).startup.webgl;
  };
  assert.equal(after(59, "context"), true, "lost in the first minute");
  assert.equal(after(61, "context"), false, "a computer that slept");
  assert.equal(after(5, "scene"), false, "a mistake in the game");
});

test("a failed download changes nothing about the graphics, and missing WebGL 2 leads back to WebGPU", (t) => {
  state = null;
  load(t).startup.fail("asset");
  assert.equal(state, null);
  state = { webgl: true };
  const { startup } = load(t);
  startup.fail("webgl");
  startup.fail("scene");
  assert.equal(part("loading").dataset.failure, "webgl", "the first reason stays");
  assert.equal(load(t).startup.webgl, false);
});

test("somebody whose browser draws without a graphics chip hears why it is slow", (t) => {
  const { startup } = load(t);
  part("slow").hidden = true;
  startup.crawl();
  assert.equal(part("slow").hidden, false);
  assert.match(part("slow span").textContent, /Graphics acceleration is off/);
  startup.reveal();
  assert.equal(part("slow").hidden, false, "it stays on the title");
  startup.fail("context");
  assert.equal(part("slow").hidden, true, "a failure has words of its own");
  delete document.documentElement.dataset.crawl;
});
