import assert from "node:assert/strict";
import { test } from "node:test";
import { invitedTo, linkTo, newCode, serverFor } from "./address.ts";
import { createLine, type Why } from "./line.ts";
import { STYLE_LENGTH, VERSION } from "./wire.ts";

/** A line to a server that the test plays. */
function setup() {
  let time = 0,
    able = true;
  const calls: { url: string; sent: unknown[]; closed: boolean; answer(message: object): void; end(code: number): void; opens(): void }[] = [],
    gone: [Why, boolean][] = [],
    heard: string[] = [];
  const line = createLine({
    address: new URL("ws://127.0.0.1:8787/together"),
    hello: () => ({ type: "hello", version: VERSION, name: "", alias: 1, style: Array(STYLE_LENGTH).fill(0) }),
    welcome: ({ room }) => heard.push(room),
    news: ({ type }) => heard.push(type),
    places: ({ byteLength }) => heard.push("places " + byteLength),
    gone: (why, was) => gone.push([why, was]),
    able: () => able,
    now: () => time,
    open(url) {
      type Socket = ReturnType<NonNullable<Parameters<typeof createLine>[0]["open"]>>;
      const call = { url: url.href, sent: [] as unknown[], closed: false, answer: (m: object) => on("onmessage", { data: m instanceof ArrayBuffer ? m : JSON.stringify(m) }), end: (code: number) => on("onclose", { code }), opens: () => ((socket.readyState = 1), on("onopen", {})) };
      const socket = { readyState: 0, binaryType: "", onopen: null, onmessage: null, onclose: null, send: (data: unknown) => void call.sent.push(data), close: () => (call.closed = true) } as unknown as { -readonly [K in keyof Socket]: Socket[K] };
      const on = (name: "onopen" | "onmessage" | "onclose", event: object) => (socket[name] as ((event: object) => void) | null)?.(event);
      calls.push(call);
      return socket;
    },
  });
  return { line, calls, gone, heard, wait: (seconds: number, company = false) => { for (let i = 0; i < seconds * 10; i++) (time += 100), line.tick(company); }, set able(on: boolean) { able = on; } };
}
const welcome = { type: "welcome", id: 1, room: "abcdef", open: true, clock: 0, people: [] };

test("the page looks for a server only where there can be one", () => {
  const at = (page: string) => serverFor(page)?.href ?? null;
  assert.equal(at("https://sim.example/"), "wss://sim.example/together");
  assert.equal(at("http://sim.example/play/index.html?room=abcdef#x"), "ws://sim.example/together");
  assert.equal(at("https://sim.example/?together=ws://127.0.0.1:8787"), "wss://sim.example/together");
  for (const page of ["file:///Users/x/CU%20Boulder%20Sim.html", "https://someone.github.io/cu-boulder-sim/", "http://localhost:5173/", "http://127.0.0.1:4173/?together=wss://elsewhere.example", "http://localhost:5173/?together=nonsense", "http://localhost:5173/?together=http://127.0.0.1:1"]) assert.equal(at(page), null, page);
  assert.equal(at("http://localhost:5173/?together=ws://127.0.0.1:8787"), "ws://127.0.0.1:8787/together");
});

test("an invite link leads to its room and carries nothing else", () => {
  for (let i = 0; i < 50; i++) assert.match(newCode(), /^[a-hjkmnp-z2-9]{6}$/);
  assert.equal(linkTo("https://sim.example/?inspect&room=old234#there", "abc234"), "https://sim.example/?room=abc234");
  assert.equal(linkTo("https://sim.example/?room=abc234", null), "https://sim.example/");
  assert.equal(invitedTo(linkTo("http://localhost:1/?together=ws://127.0.0.1:2", "abc234")), "abc234");
  assert.equal(invitedTo("https://sim.example/?room=ABC234"), "abc234");
  for (const bad of ["abc23", "abc2345", "abc2l4", "a%20b234", ""]) assert.equal(invitedTo("https://sim.example/?room=" + bad), null, bad);
});

test("nothing is opened before the player joins, and only news of a room that was entered is passed on", () => {
  const { line, calls, heard, wait } = setup();
  wait(60);
  assert.equal(calls.length, 0);
  line.join(null);
  wait(0.1);
  assert.equal(calls[0].url, "ws://127.0.0.1:8787/together");
  assert(!line.send(new ArrayBuffer(23)));
  calls[0].opens();
  assert.equal(JSON.parse(String(calls[0].sent[0])).type, "hello");
  calls[0].answer({ type: "join", person: {} });
  calls[0].answer(welcome);
  calls[0].answer({ type: "leave", id: 3 });
  calls[0].answer(new ArrayBuffer(8));
  assert.deepEqual(heard, ["abcdef", "leave", "places 8"]);
  assert(line.send(new ArrayBuffer(23)));
});

test("a line that drops is tried again after 1, 2, 5, 10 and then every 30 seconds, in the same room", () => {
  const { line, calls, gone, wait } = setup();
  line.join("abc234");
  wait(0.1);
  for (const [i, seconds] of [1, 2, 5, 10, 30, 30, 30].entries()) {
    assert.equal(calls.length, i + 1);
    calls[i].end(1006);
    wait(seconds - 0.2);
    assert.equal(calls.length, i + 1, `came back before ${seconds} s`);
    wait(0.3);
  }
  assert(calls.every(({ url }) => url.endsWith("?room=abc234")));
  assert(gone.every(([why, was]) => why === "lost" && !was));
  calls.at(-1)!.opens();
  calls.at(-1)!.answer(welcome);
  wait(20);
  calls.at(-1)!.end(1006);
  assert.deepEqual(gone.at(-1), ["lost", true]);
  const before = calls.length;
  wait(1.2);
  assert.equal(calls.length, before + 1);
});

test("a hidden page waits, and comes back at once when it is seen", () => {
  const all = setup();
  all.line.join(null);
  all.wait(0.1);
  all.calls[0].end(4003);
  all.able = false;
  all.wait(100);
  assert.equal(all.calls.length, 1);
  all.able = true;
  all.line.hurry();
  all.wait(0.1);
  assert.equal(all.calls.length, 2);
});

test("an old page or a reported player stays alone, a full room of friends leads to everyone, and a silent server is given up", () => {
  for (const [code, why] of [[4000, "old"], [4004, "reported"]] as const) {
    const { line, calls, gone, wait } = setup();
    line.join(null);
    wait(0.1);
    calls[0].end(code);
    wait(100);
    assert.deepEqual([calls.length, gone[0][0]], [1, why]);
  }

  const full = setup();
  full.line.join("abc234");
  full.wait(0.1);
  full.calls[0].end(4001);
  full.wait(1.1);
  assert.equal(full.gone[0][0], "full");
  assert(!full.calls[1].url.includes("room"));

  // It opens and never says welcome.
  const mute = setup();
  mute.line.join(null);
  mute.wait(0.1);
  mute.calls[0].opens();
  mute.wait(14);
  assert(mute.calls[0].closed);
  assert.equal(mute.calls.length, 2);
  // It said welcome, and then the network went away without a word. Alone that is quiet, with others it is not.
  mute.calls[1].opens();
  mute.calls[1].answer(welcome);
  mute.wait(300);
  assert.equal(mute.calls.length, 2);
  mute.calls[1].answer({ type: "join", person: {} });
  mute.wait(55, true);
  assert.equal(mute.calls.length, 2);
  mute.wait(7, true);
  assert.equal(mute.calls.length, 3);
});

test("a server that says nonsense, or a browser that refuses, does no harm", () => {
  const { line, calls, wait } = setup();
  line.join(null);
  wait(0.1);
  calls[0].opens();
  calls[0].answer("not a message" as unknown as object);
  calls[0].answer([]);
  calls[0].answer(welcome);
  assert(line.here);
  line.leave();
  assert(calls[0].closed && !line.here);
  wait(100);
  assert.equal(calls.length, 1);
  const broken = createLine({ address: new URL("ws://127.0.0.1:1/"), hello: () => assert.fail(), welcome() {}, news() {}, places() {}, gone() {}, open: () => { throw new Error("refused"); }, now: () => 0 });
  broken.join(null);
  broken.tick();
});
