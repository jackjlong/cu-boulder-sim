import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { createSound, groan, shout, talk, voices } from "./sound.ts";

test("the voices of the crowd are even and never clip", () => {
  for (const [name, seconds, count, sing] of [["talk", 2, 8, talk(2)], ["shout", 2, 8, shout(2)], ["groan", 2.4, 12, groan]] as const)
    for (const side of voices(11, seconds, count, sing)) {
      let peak = 0, sum = 0;
      for (const v of side) { peak = Math.max(peak, Math.abs(v)); sum += v * v; }
      const loud = Math.sqrt(sum / side.length);
      assert(peak < 0.9 && loud > 0.05 && loud < 0.25, `${name}: peak ${peak}, loudness ${loud}`);
    }
});

test("sound is off until the player asks for it", () => {
  const sound = createSound();
  assert.equal(sound.on, false);
  // None of these may start anything: there is no audio in this test, so a try would throw.
  sound.near(true); sound.kick(1); sound.groan(); sound.whistle(); sound.net(); sound.post(9);
  sound.update(0.016, { inside: 1, muffled: 0, drums: 20, side: 0 }, 0);
  assert.equal(sound.on, false);
  sound.volume = 4;
  assert.equal(sound.volume, 1);
});

/** The stadium sound with a sound engine that only remembers whether it runs, how loud it is and how much was planned. */
async function playing(t: TestContext) {
  const page = Object.assign(new EventTarget(), { hidden: false }), planned = { nodes: 0 }, gains: { value: number }[] = [];
  const param = () => ({ value: 0, setValueAtTime() {}, setTargetAtTime(v: number) { this.value = v; }, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {} });
  const node = () => { planned.nodes++; return { gain: param(), frequency: param(), Q: param(), pan: param(), threshold: param(), ratio: param(), attack: param(), copyToChannel() {}, connect: (to: unknown) => to, start() {}, stop() {} }; };
  class Engine {
    state = "suspended"; currentTime = 0;
    async resume() { this.state = "running"; }
    async suspend() { this.state = "suspended"; }
    createGain() { const made = node(); gains.push(made.gain); return made; }
    createBuffer = node; createBufferSource = node; createBiquadFilter = node; createOscillator = node; createStereoPanner = node; createDynamicsCompressor = node;
  }
  let engine!: Engine;
  const scope = { document: page, AudioContext: class extends Engine { constructor() { super(); engine = this; } } };
  for (const [name, value] of Object.entries(scope)) Object.defineProperty(globalThis, name, { value, configurable: true });
  t.after(() => { for (const name of Object.keys(scope)) Reflect.deleteProperty(globalThis, name); });
  const sound = createSound(), frame = () => sound.update(0.016, { inside: 1, muffled: 0, drums: 20, side: 0 }, 0);
  sound.near(true); sound.toggle();
  for (let i = 0; i < 400 && !gains[0].value; i++) { await new Promise((done) => setTimeout(done, 20)); frame(); }
  assert(gains[0].value > 0, "the crowd is heard");
  const turn = (hidden: boolean) => { page.hidden = hidden; page.dispatchEvent(new Event("visibilitychange")); };
  return { sound, engine, frame, turn, planned, loud: () => gains[0].value };
}

test("stadium sound stops when it is turned off, far away and behind another tab", async (t) => {
  const { sound, engine, frame, turn, planned, loud } = await playing(t);
  assert.deepEqual([sound.on, engine.state], [true, "running"]);
  sound.toggle();
  assert.deepEqual([sound.on, engine.state], [false, "suspended"], "turned off");
  turn(true); turn(false);
  assert.equal(engine.state, "suspended", "still off after a look at another tab");
  sound.toggle();
  assert.deepEqual([sound.on, engine.state], [true, "running"], "turned on again");
  turn(true);
  assert.equal(engine.state, "suspended", "behind another tab");
  turn(false);
  assert.equal(engine.state, "running", "back at the tab");
  sound.near(false);
  assert.equal(engine.state, "suspended", "far away");
  sound.near(true);
  // No frame is drawn while the menu is open.
  sound.volume = 0;
  assert.equal(loud(), 0, "the slider in the menu is heard at once");
  engine.currentTime += 600; planned.nodes = 0; frame();
  assert(planned.nodes < 40, `${planned.nodes} sounds were made at once after ten minutes in the menu`);
});
