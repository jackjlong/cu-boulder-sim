import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
/** The scripts that are part of the page itself: which device it is, and the one that works before the game has arrived. */
const [, own] = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(([, code]) => code);

/** Runs the page's own script in a page that has just enough parts, and returns what can happen to it next. */
function open({ search = "", styled = true, film = true, refuse = false } = {}) {
  const heard: Record<string, ((event: any) => void)[]> = {}, waiting: (() => void)[] = [], parts: Record<string, any> = {};
  const hear = (name: string, call: (event: any) => void) => void (heard[name] ??= []).push(call);
  const page: { focus?: string } = {};
  const part = (id: string) => {
    if (id === "film" && !film) return null;
    return (parts[id] ??= { id, dataset: {}, style: {}, hidden: /^(loading|slow)$/.test(id), textContent: "", addEventListener: hear, focus: () => (page.focus = id), pause() {}, play: async () => {}, closest: () => part(id) });
  };
  class Worker {
    asked: unknown[] = [];
    constructor() {
      if (refuse) throw new DOMException("Workers are switched off", "SecurityError");
    }
    postMessage(message: unknown) {
      this.asked.push(message);
    }
  }
  const root = { dataset: {} as Record<string, string> };
  const window: Record<string, any> = {};
  const world = {
    window, Worker, Blob, URLSearchParams,
    URL: Object.assign(function (...args: [string, string]) { return new URL(...args); }, { createObjectURL: () => "blob:" }),
    document: { documentElement: root, baseURI: "https://sim.example/", getElementById: part, addEventListener: hear },
    location: { protocol: "https:", search },
    localStorage: { getItem: () => null },
    matchMedia: () => ({ matches: false }),
    addEventListener: hear,
    getComputedStyle: () => ({ position: styled ? "fixed" : "static" }),
    setTimeout: (call: () => void) => void waiting.push(call),
  };
  vm.runInNewContext(own.replace("[/* pictures */]", '["./assets/wall.jpg"]'), world);
  const tell = (name: string, event: object = {}) => heard[name]?.forEach((call) => call(event));
  return {
    root, window, page, part,
    press: () => tell("click", { target: part("walk"), stopPropagation() {} }),
    /** The document is complete. The game has started by then, unless its script is missing or broken. */
    complete: ({ started = true, error }: { started?: boolean; error?: Error } = {}) => {
      if (started) root.dataset.started = "";
      if (error) tell("error", { error });
      tell("DOMContentLoaded");
    },
    later: () => waiting.forEach((call) => call()),
  };
}

test("an early press on Play is kept, and a long wait can be cut short", () => {
  const { root, press, complete, later, part, window } = open();
  assert.equal(typeof window.earlyPictures, "function");
  press();
  assert.equal(root.dataset.wanted, "walk");
  assert.equal(part("playLabel").textContent, "Loading");
  complete();
  assert.equal(part("slow").hidden, true);
  later();
  assert.equal(part("slow").hidden, false);
  assert.equal(part("loading").dataset.failure, undefined);
});

test("a browser that refuses workers loses only the head start on the pictures", () => {
  const { root, press, complete, later, part, window } = open({ refuse: true });
  assert.equal(window.earlyPictures, undefined);
  press();
  assert.equal(root.dataset.wanted, "walk");
  complete();
  later();
  assert.equal(part("slow").hidden, false);
  for (const [visit, reason] of [[{ styled: false }, "style"], [{}, "script"]] as const) {
    const { complete, part, page } = open({ refuse: true, ...visit });
    complete({ started: false });
    assert.equal(part("loading").dataset.failure, reason);
    assert.equal(page.focus, "retry");
  }
});

test("a page without its film can still offer another try", () => {
  const { complete, part, page, press, root } = open({ film: false });
  press();
  assert.equal(root.dataset.wanted, "walk");
  complete({ started: false });
  assert.equal(part("loading").dataset.failure, "script");
  assert.equal(page.focus, "retry");
});

test("only a named still hides the title", () => {
  assert.equal(open({ search: "?shot=quad" }).part("title").hidden, true);
  for (const search of ["", "?shot", "?shot=", "?inspect"]) assert.equal(open({ search }).part("title").hidden, false, search);
});
