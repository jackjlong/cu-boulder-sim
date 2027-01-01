import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { choose, createCoach, lessons, printed, REST, STAY, type Entry, type Scene } from "./hints.ts";
import { controlsFor } from "./controls.ts";
import { createStore } from "./store.ts";
import { defaults, tidy } from "./settings.ts";

const quad: Scene = { walked: 0, ran: 0, looked: 0, mapped: false, rode: false, bused: false, leeds: 800, game: false, capture: false };

test("the hint area says the most important thing, and shares the line between things to do here", () => {
  const tip: Entry = { rank: "tip", keys: [{ key: "M", does: "Open the map" }] };
  const news: Entry = { rank: "news", words: "The bus is arriving" };
  const ride: Entry = { rank: "ride", keys: [{ key: "B", does: "Step off" }] };
  const scooter: Entry = { rank: "action", keys: [{ key: "E", does: "Ride the scooter" }] };
  const gate: Entry = { rank: "action", keys: [{ key: "G", does: "Start game day" }, { key: "E", does: "Kick" }] };
  const notice: Entry = { rank: "notice", words: "Come down first" };
  assert.equal(choose([]), undefined);
  assert.equal(choose([{ rank: "notice", words: "" }, tip]), tip);
  assert.equal(choose([tip, news]), news);
  assert.equal(choose([news, ride, tip]), ride);
  assert.equal(choose([ride, scooter]), scooter);
  assert.equal(choose([scooter, notice, gate]), notice);
  assert.deepEqual(choose([tip, scooter, gate])!.keys!.map(({ key, does }) => key + " " + does), ["E Ride the scooter", "G Start game day"]);
});

test("a new player who does nothing sees every tip within a minute", () => {
  const seen = new Set<string>();
  const coach = createCoach([], () => assert.fail("nothing was done"));
  const said = (line = coach.update(1 / 60, quad)) => line && seen.add(JSON.stringify(line));
  let seconds = 0;
  // The tip about the doors of Leeds is only for players who stand near them.
  while (seen.size < lessons.length - 1 && seconds < 200) said(), (seconds += 1 / 60);
  assert(seconds < 60, `the last tip came after ${seconds} s`);
  assert(STAY > 4 && REST > 0);
});

test("walk, look, then fly, unless the player already knows rides", () => {
  const coach = createCoach([], () => {});
  const lines = new Set<string>();
  for (let frame = 0; frame < 16 * 60; frame++) {
    const line = coach.update(1 / 60, quad);
    if (line) lines.add([line.words, ...(line.keys ?? []).map(({ key, does }) => key + " " + does)].filter(Boolean).join(", "));
  }
  assert.deepEqual([...lines], ["W A S D Walk", "Drag with the mouse to look around, J L Turn", "Z Pick a ride, 1 Jetpack, Hold Space Fly"]);
  const ready = { ...quad, walked: 4, looked: 1 };
  const first = createCoach([], () => {});
  assert.equal(first.update(0.1, ready)?.keys?.[1].does, "Jetpack");
  const returning = createCoach(["ride"], () => {});
  assert.equal(returning.update(0.1, ready)?.keys?.[0].does, "Hold to run");
});

test("a tip that was followed never comes back, in this visit or the next", () => {
  const known: string[] = [];
  const coach = createCoach([], (id) => known.push(id));
  assert.match(JSON.stringify(coach.update(1, quad)), /Walk/);
  const walked = { ...quad, walked: 9 };
  for (let i = 0; i < 40; i++) coach.update(0.1, walked);
  assert.deepEqual(known, ["walk"]);
  const later = createCoach(known, () => {});
  for (let i = 0; i < 4000; i++) assert.doesNotMatch(JSON.stringify(later.update(0.1, quad) ?? ""), /W A S D/);
  // Nothing goes on for ever: tips that nobody follows stop too.
  assert.equal(later.update(0.1, quad), undefined);
});

test("a tip waits while something more important is on screen, and the doors of Leeds come first beside them", () => {
  const coach = createCoach([], () => {});
  for (let i = 0; i < 1000; i++) assert.match(JSON.stringify(coach.update(0.1, quad, false)), /Walk/);
  const near = createCoach([], () => {});
  assert.match(JSON.stringify(near.update(0.1, { ...quad, leeds: 40 })), /Walk/);
  let line = "";
  for (let i = 0; i < 40; i++) line = JSON.stringify(near.update(0.1, { ...quad, leeds: 36, walked: 4 }) ?? "");
  assert.match(line, /open by themselves/);
});

test("the controls sheet lists the keys that the game listens for, and no others", () => {
  const files = ["src/walk.ts", "src/navigation.ts", "src/rides/index.ts", "src/gameday/index.ts", "src/gameday/play.ts", "src/screens/photo.ts"];
  for (const rooms of [false, true]) {
    const active = rooms ? [...files, "src/together/acting.ts"] : files;
    const code = active.map((file) => readFileSync(file, "utf8")).join("\n");
    const used = new Set(code.match(/\b(Key[A-Z]|Digit[0-9]|Arrow(Up|Down|Left|Right)|Shift(Left|Right)|Space|Escape|Enter)\b/g));
    for (const [, key] of code.matchAll(/event\.key === "([^"]+)"/g)) used.add(key);
    const controls = controlsFor(rooms);
    assert(controls.some(({ rows }) => rows.some(({ does, keys }) => does === "Controls" && keys.includes("?"))));
    const listed = new Set(controls.flatMap(({ rows }) => rows.flatMap(({ codes }) => codes)));
    assert.deepEqual([...listed].sort(), [...used].sort());
    assert.equal(JSON.stringify(controls).includes("other players"), rooms);
  }
});

test("keys are called what the player's own keyboard has in that place", () => {
  const french = new Map([["KeyW", "z"], ["KeyA", "q"], ["KeyS", "s"], ["KeyD", "d"], ["KeyZ", "w"], ["KeyM", ","]]), german = new Map([["KeyZ", "y"], ["KeyY", "z"]]);
  assert.deepEqual(["W A S D", "Z", "M", "Hold Space", "Shift", "1"].map((keys) => printed(keys, french)), ["Z Q S D", "W", ",", "Hold Space", "Shift", "1"]);
  assert.deepEqual(["Z", "Y", "Let go of C"].map((keys) => printed(keys, german)), ["Y", "Z", "Let go of C"]);
  // Firefox and Safari don't tell.
  assert.equal(printed("W A S D"), "W A S D");
});

test("tips and settings survive storage that is blocked, damaged or full", () => {
  const throws = () => {
    throw new Error("blocked");
  };
  for (const box of [undefined, { getItem: throws, setItem: throws }, { getItem: () => "{oops", setItem: throws }]) {
    const store = createStore(box);
    assert.equal(store.get("tips"), undefined);
    store.set("tips", ["walk"]);
    assert.deepEqual(store.get("tips"), ["walk"]);
  }
  assert.deepEqual(tidy({ mouse: "fast", view: 900, motion: "odd", tips: 3 }), { ...defaults, view: 72 });
  assert.deepEqual(tidy(null), defaults);
  // Golden hour is for people who never chose. An hour that was chosen stays.
  assert.deepEqual([tidy({}).hour, tidy({ hour: "afternoon" }).hour], ["golden", "afternoon"]);
});

test("two tabs keep each other's settings", () => {
  let saved: string | null = null, full = false;
  const box = {
    getItem: () => saved,
    setItem(_: string, text: string) {
      if (full) throw new Error("full");
      saved = text;
    },
  };
  const first = createStore(box), second = createStore(box);
  first.set("settings", { motion: "less" });
  second.set("dots", 2);
  assert.deepEqual(JSON.parse(saved!), { settings: { motion: "less" }, dots: 2 });
  // The later change to the same thing counts, and an older one does not come back with the next.
  first.set("dots", 1);
  second.set("dots", 3);
  first.set("tips", ["walk"]);
  assert.deepEqual(JSON.parse(saved!), { settings: { motion: "less" }, dots: 3, tips: ["walk"] });
  // What did not fit goes along once there is room.
  full = true;
  first.set("tips", ["walk", "ride"]);
  assert.deepEqual(first.get("tips"), ["walk", "ride"]);
  full = false;
  first.set("dots", 0);
  assert.deepEqual(JSON.parse(saved!), { settings: { motion: "less" }, dots: 0, tips: ["walk", "ride"] });
});

test("the words in Controls name no letter, because the keys beside them change with the keyboard", () => {
  for (const { rows } of controlsFor(true)) for (const { does } of rows) assert.doesNotMatch(does, /\b[A-Z]\b/, does);
});
