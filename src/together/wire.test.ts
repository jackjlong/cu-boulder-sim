import assert from "node:assert/strict";
import { test } from "node:test";
import { ALIASES, acts, CHAT_LENGTH, doings, games, madeUpName, modes, MOMENT_BYTES, NAME_LENGTH, NEWS_LENGTH, packMoment, packPlaces, phrases, readToServer, STYLE_LENGTH, tidyChat, tidyName, unpackMoment, unpackPlaces, type Moment } from "./wire.ts";

const here: Moment = { x: -88.123, y: 1634.27, z: 412.5, yaw: 1.2345, speed: 11.53, pitch: 0.21, lean: -0.4, steer: 0.33, power: -0.5, jump: 0.42, mode: "board", doing: "nothing" };
const style = Array.from({ length: STYLE_LENGTH }, (_, i) => i % 3);
const near = (a: number, b: number, slack: number, what: string) => assert(Math.abs(a - b) <= slack, `${what}: ${a} is not ${b}`);

test("a place survives the trip", () => {
  const bytes = packMoment(here);
  assert.equal(bytes.byteLength, MOMENT_BYTES);
  const there = unpackMoment(bytes)!;
  for (const key of ["x", "y", "z"] as const) near(there[key], here[key], 0.001, key);
  near(there.yaw, here.yaw, 0.0001, "yaw");
  near(there.speed, here.speed, 0.006, "speed");
  for (const key of ["pitch", "lean", "steer", "power"] as const) near(there[key], here[key], 0.007, key);
  near(there.jump, here.jump, 0.011, "jump");
  for (const mode of modes) for (const doing of doings) assert.deepEqual((({ mode, doing }) => ({ mode, doing }))(unpackMoment(packMoment({ ...here, mode, doing }))!), { mode, doing });
});

test("numbers out of range are held at the edge, and a turn wraps", () => {
  const wild = unpackMoment(packMoment({ ...here, yaw: 1.2345 + 6 * Math.PI, speed: 9999, pitch: 50, lean: -50, jump: 80 }))!;
  near(wild.yaw, 1.2345, 0.0001, "yaw");
  assert.equal(wild.speed, 300);
  near(wild.pitch, 1.5875, 1e-6, "pitch");
  near(wild.lean, -1.5875, 1e-6, "lean");
  near(wild.jump, 5.1, 1e-6, "jump");
});

test("a place that cannot be is refused", () => {
  for (const wrong of [{ x: NaN }, { y: Infinity }, { z: 1e7 }]) assert.equal(unpackMoment(packMoment({ ...here, ...wrong })), null);
  for (const at of [21, 22]) {
    const bytes = packMoment(here);
    new DataView(bytes).setUint8(at, 200);
    assert.equal(unpackMoment(bytes), null);
  }
  assert.equal(unpackMoment(new ArrayBuffer(MOMENT_BYTES - 1)), null);
  assert.equal(unpackMoment(new ArrayBuffer(MOMENT_BYTES + 1)), null);
});

test("everyone's places come back in order, and one bad entry spoils only itself", () => {
  const bytes = packPlaces(1798400000123, [[1, here], [65535, { ...here, mode: "jetpack" }]]);
  const all = unpackPlaces(bytes)!;
  assert.equal(all.clock, 1798400000123);
  assert.deepEqual(all.places.map(([id, { mode }]) => [id, mode]), [[1, "board"], [65535, "jetpack"]]);
  new DataView(bytes).setUint8(8 + 2 + 21, 99);
  assert.deepEqual(unpackPlaces(bytes)!.places.map(([id]) => id), [65535]);
  assert.deepEqual(unpackPlaces(packPlaces(5, []))!.places, []);
  for (const length of [0, 7, 9, 8 + 24]) assert.equal(unpackPlaces(new ArrayBuffer(length)), null);
});

test("names are plain, short and never empty in an open room", () => {
  assert.equal(tidyName("  Ada   Lovelace "), "Ada Lovelace");
  assert.equal(tidyName("Zoë O'Neil-Žižek"), "Zoë O'Neil-Žižek");
  assert.equal(tidyName("<b>x</b>\u202e\u0000\n"), "bxb");
  assert.equal([...tidyName("界".repeat(90))].length, NAME_LENGTH);
  assert.equal(tidyName("a" + "\u0489".repeat(50)).length, 3);
  for (const other of [undefined, null, 5, {}, []]) assert.equal(tidyName(other), "");
  const names = new Set(Array.from({ length: ALIASES }, (_, i) => madeUpName(i)));
  assert.equal(names.size, ALIASES);
  for (const name of names) assert(name === tidyName(name), name);
  for (const alias of [-1, 0.5, NaN, ALIASES]) assert.equal(madeUpName(alias), madeUpName(0));
});

test("a typed line is one line, with nothing hidden in it", () => {
  assert.equal(tidyChat("  who's   up for\n\ta race?  "), "who's up for a race?");
  assert.equal(tidyChat("<img src=x onerror=1> ok"), "<img src=x onerror=1> ok");
  assert.equal(tidyChat("a\u202eb\u200bc\u0000d\ufeffe\u00adf"), "abcdef");
  assert.equal(tidyChat("\u2028x\u00a0\u3000y"), "x y");
  assert.equal(tidyChat("Zoë 界 🎉"), "Zoë 界 🎉");
  assert.equal(tidyChat("a" + "\u0489".repeat(50))!.length, 3);
  assert.equal([...tidyChat("🎉".repeat(400))!].length, CHAT_LENGTH);
  for (const nothing of ["", "   ", "\u200b\u202e", 5, null, {}, ["hi"]]) assert.equal(tidyChat(nothing), null);
});

test("only listed messages get through, and only with their listed parts", () => {
  const read = (value: unknown) => readToServer(JSON.stringify(value));
  const hello = { type: "hello", version: 1, name: "Ada", alias: 7, style };
  assert.deepEqual(read({ ...hello, id: 3, admin: true }), hello);
  assert.deepEqual(read({ type: "style", style, name: "x" }), { type: "style", style });
  for (const act of acts) assert.deepEqual(read(act === "dap" ? { type: "act", act, to: 4 } : { type: "act", act }), act === "dap" ? { type: "act", act, to: 4 } : { type: "act", act });
  for (const phrase of phrases.keys()) assert.deepEqual(read({ type: "say", phrase, text: "hello" }), { type: "say", phrase });
  assert.deepEqual(read({ type: "chat", text: " hi ", id: 3 }), { type: "chat", text: "hi" });
  assert.deepEqual(read({ type: "report", id: 9, why: "x" }), { type: "report", id: 9 });
  for (const game of games) assert.deepEqual(read({ type: "game", game, data: [1, -2.5], clock: 5 }), { type: "game", game, data: [1, -2.5] });
  assert.deepEqual(read({ type: "game", game: "race", data: [], keep: true }), { type: "game", game: "race", data: [], keep: true });
  const bad = [
    { type: "chat" }, { type: "chat", text: "  " }, { type: "report", id: -1 }, { type: "report", id: "1" }, { type: "game", game: "chess", data: [] }, { type: "game", game: "race" },
    { type: "game", game: "race", data: ["1"] }, { type: "game", game: "race", data: [null] }, { type: "game", game: "race", data: Array(NEWS_LENGTH + 1).fill(0) }, { type: "game", game: "race", data: [1e15] },
    null, 5, "hello", [], {}, { type: "welcome" }, { type: "say", phrase: phrases.length }, { type: "say", phrase: "0" }, { type: "say", phrase: 0.5 },
    { type: "act", act: "dap" }, { type: "act", act: "dap", to: -1 }, { type: "act", act: "wave", to: 4 }, { type: "act", act: "constructor" },
    { ...hello, style: style.slice(1) }, { ...hello, style: style.map(String) }, { ...hello, style: [...style.slice(1), 64] }, { ...hello, alias: ALIASES }, { ...hello, version: "1" },
  ];
  for (const value of bad) assert.equal(read(value), null, JSON.stringify(value));
  assert.equal(readToServer("{"), null);
  assert.equal(readToServer(JSON.stringify({ ...hello, name: "x".repeat(2000) })), null);
});
