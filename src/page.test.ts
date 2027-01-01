import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
/** The scripts that are part of the page itself: which device it is, and the one that works before the game has arrived. */
const [device, own] = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(([, code]) => code);

/** Runs the page's own script in a page that has just enough parts, and returns what can happen to it next. */
function open({ search = "", styled = true, film = true, refuse = false, browser = "Chrome/159.0" } = {}) {
  const heard: Record<string, ((event: any) => void)[]> = {}, waiting: { call(): void; ms: number }[] = [], parts: Record<string, any> = {};
  const hear = (name: string, call: (event: any) => void) => void (heard[name] ??= []).push(call);
  const page: { focus?: string } = {};
  const part = (id: string) => {
    if (id === "film" && !film) return null;
    return (parts[id] ??= { id, dataset: {}, style: {}, hidden: /^(loading|slow|slowRetry)$/.test(id), textContent: "", addEventListener: hear, focus: () => (page.focus = id), pause() {}, play: async () => {}, closest: () => part(id) });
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
    setTimeout: (call: () => void, ms: number) => void waiting.push({ call, ms }),
    navigator: { userAgent: "Mozilla/5.0 " + browser },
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
    /** So many milliseconds after the page opened. */
    later: (time = Infinity) => waiting.forEach(({ call, ms }) => ms <= time && call()),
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

test("the note about missing graphics acceleration does not wait and does not go away", () => {
  const { root, press, later, part, window } = open();
  // What src/startup.ts does.
  root.dataset.crawl = "";
  press();
  assert.equal(part("slow").hidden, false);
  window.__campusReady = true;
  later();
  assert.equal(part("slow").hidden, false);
});

test("Firefox says at once that a first visit takes a while, other browsers only when it does", () => {
  for (const [browser, at] of [["Firefox/162.0", 0], ["Chrome/159.0", 15000]] as const) {
    const { press, later, part } = open({ browser });
    later(at - 1);
    press();
    assert.equal(part("slow").hidden, true, `${browser} before ${at} ms`);
    later(at);
    assert.equal(part("slow").hidden, false, `${browser} after ${at} ms`);
    assert.equal(part("slowRetry").hidden, true, "a reload is offered only later");
  }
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

test("a browser that cannot read the game is told so, instead of being sent to check its connection", () => {
  const says = (error?: Error) => {
    const { complete, part } = open();
    complete({ started: false, error });
    return part("loadingMessage").textContent;
  };
  assert.match(says(), /connection/);
  assert.match(says(new TypeError("x is undefined")), /connection/);
  assert.match(says(new SyntaxError("Unexpected token")), /too old/);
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

/** Runs the script that decides between the game and the page for phones. `main` is the pointer that the device puts first. */
function visit({ main = "coarse", less = false, search = "?s=20", nav = {} as object } = {}) {
  const parts: Record<string, any> = {};
  const part = (name: string) => (parts[name] ??= { style: {}, play: async () => {} });
  let page = "", copied = "", selected = { textContent: "" };
  vm.runInNewContext(device, {
    navigator: nav,
    // Whatever it puts first, it may also claim to have a mouse or a pen.
    matchMedia: (query: string) => ({ matches: query.includes("motion") ? less : query.includes("any-") || query === `(pointer: ${main})` }),
    location: { origin: "https://sim.example", pathname: "/campus/", protocol: "https:", search },
    document: { title: "CU Boulder Sim", write: (text: string) => (page += text), querySelector: part, execCommand: () => ((copied = selected.textContent), true) },
    getSelection: () => ({ selectAllChildren: (what: { textContent: string }) => (selected = what) }),
  });
  return { game: page === "<!--", part, copied: () => copied };
}

test("phones and tablets get their own page, and every computer gets the game", () => {
  assert.equal(visit({ main: "fine" }).game, true, "a laptop, with a touchscreen or without");
  assert.equal(visit({ main: "none" }).game, true, "a computer without a mouse");
  assert.equal(visit({ main: "coarse" }).game, false, "a phone or tablet, with a pen or without");
});

test("a phone shows the film, unless its owner wants less motion or less data", () => {
  const film = (options: object) => visit(options).part("video").src;
  assert.equal(film({}), "./loop.mp4");
  assert.equal(film({ less: true }), undefined);
  assert.equal(film({ nav: { connection: { saveData: true } } }), undefined);
});

test("the button on a phone hands on the plain link, by whatever way the browser allows", async () => {
  const link = "https://sim.example/campus/", no = (name: string) => async () => { throw new DOMException("", name); };
  const press = async (nav: object) => {
    const visitor = visit({ nav });
    await visitor.part("button").onclick();
    return visitor;
  };
  const got: unknown[] = [], take = async (what: unknown) => void got.push(what);
  await press({ share: take });
  assert.equal((got[0] as { url: string }).url, link);
  assert.equal((await press({ clipboard: { writeText: take } })).part("button").textContent, "Link copied");
  assert.equal(got[1], link);
  await press({ share: no("NotAllowedError"), clipboard: { writeText: take } });
  assert.equal(got[2], link);
  await press({ share: no("AbortError"), clipboard: { writeText: take } });
  assert.equal(got.length, 3, "a closed list of apps is an answer too");
  for (const nav of [{ clipboard: { writeText: no("NotAllowedError") } }, {}]) assert.equal((await press(nav)).copied(), "sim.example/campus");
});
