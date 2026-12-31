import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";

// The contest without a page: the keys go to whoever listens on the window, first come first served, as in a browser.

type Key = { code: string; type?: string; target?: unknown; repeat?: boolean };
class Element {}
/** Stands in for the stadium, the student and everything else that is only drawn. */
const drawn: any = new Proxy(() => {}, { get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : key === Symbol.iterator ? () => [][Symbol.iterator]() : drawn), set: () => true, apply: () => drawn });
async function contest(t: TestContext) {
  const page = new EventTarget(), body = new Element(), button = new Element(), heard: string[] = [];
  const scope = { window: page, HTMLElement: Element, addEventListener: page.addEventListener.bind(page), document: { body: { classList: { add() {}, remove() {} } } } };
  for (const [name, value] of Object.entries(scope)) Object.defineProperty(globalThis, name, { value, configurable: true });
  t.after(() => { for (const name of Object.keys(scope)) Reflect.deleteProperty(globalThis, name); });
  const { createPlay } = await import(`./play.ts?${Math.random()}`);
  // The walk and the menu are added later, like this one.
  for (const type of ["keydown", "keyup"]) page.addEventListener(type, (event) => heard.push(type + " " + (event as Event & Key).code));
  let tip = "";
  const hud = { ...Object.fromEntries(["word", "end", "power", "say"].map((name) => [name, () => {}])), contest: (...[, , , words]: string[]) => { tip = words; }, root: { contains: (e: unknown) => e === button } };
  const play = createPlay({ canvas: drawn, walker: drawn, student: drawn, scene: drawn, sound: drawn, hud, show() {}, reduced: () => true });
  /** Press or let go of a key. Says who else heard it, and whether the browser does what it always does with that key. */
  const key = ({ code, type = "keydown", target = body, repeat = false }: Key) => {
    heard.length = 0;
    const event = Object.assign(new Event(type, { cancelable: true }), { code, repeat });
    Object.defineProperty(event, "target", { value: target });
    page.dispatchEvent(event);
    return { others: heard.length > 0, native: !event.defaultPrevented };
  };
  return { play, key, button, tip: () => tip };
}

test("during a kick no shortcut of the walk hears a key, and a stadium button still works with the keyboard", async (t) => {
  const { play, key, button } = await contest(t);
  assert.equal(key({ code: "KeyM" }).others, true, "M opens the map before the contest");
  play.start();
  for (const target of [undefined, button]) for (const code of ["KeyM", "KeyP", "KeyG", "KeyZ", "Space", "Enter"]) assert.equal(key({ code, target }).others, false, code);
  assert.equal(play.stage, "power", "Space gathers power");
  key({ code: "Space", type: "keyup" });
  assert.equal(key({ code: "Tab" }).native, true, "Tab moves on to the button");
  for (const code of ["Space", "Enter"]) for (const type of ["keydown", "keyup"]) assert.equal(key({ code, type, target: button }).native, true, `${type} ${code} presses the button`);
  key({ code: "Escape", target: button });
  assert.equal(play.on, false, "Esc ends the contest from a button too");
  assert.equal(key({ code: "KeyM" }).others, true);
});

test("a tap on Space is not a kick, and holding it is", async (t) => {
  const { play, key } = await contest(t);
  play.start();
  for (const [held, stage] of [[0.05, "aim"], [0.15, "aim"], [0.6, "run"]] as const) {
    key({ code: "Space" });
    for (let time = 0; time < held; time += 1 / 60) play.update(1 / 60);
    assert.equal(play.stage, "power");
    key({ code: "Space", type: "keyup" });
    assert.equal(play.stage, stage, `held for ${held} s`);
  }
});

test("the tip tells how to leave, and never points at a green that is not there", async (t) => {
  const { play, key, tip } = await contest(t);
  play.start();
  play.update(0);
  assert.match(tip(), /Esc to leave/);
  // 34, 59 and 63 yards, each after a kick that was much too weak.
  for (const [made, words] of [[3, /in the green/], [14, /in the red/], [18, /Out of range/]] as const) {
    Object.assign(play.contest, { made, misses: 0 });
    for (const last of [false, true]) {
      key({ code: "Space" });
      play.update(0.3);
      if (last) assert.match(tip(), words, `${play.contest.yards} yards`);
      key({ code: "Space", type: "keyup" });
      for (let i = 0; i < 900 && play.stage !== "aim"; i++) play.update(1 / 60);
      assert.match(tip(), /Esc to leave/);
    }
  }
});
