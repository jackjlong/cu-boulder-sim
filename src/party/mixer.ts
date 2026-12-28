import { settings } from "../screens/settings.ts";
import { BAR, LEVEL, RATE } from "./music.ts";
import Bars from "./worker.ts?worker&inline";

// Plays the endless set in time with the clock that everybody shares. Nothing starts before a click or a key, because browsers
// allow sound only then, and nothing is worked out while nobody is near.

export type Ear = { /** 0 on the dance floor to 1 out of hearing. */ away: number; /** Which side the speakers are on, -1 to 1. */ side: number };

export function createMixer() {
  let context: AudioContext | undefined, worker: Worker | undefined, wall: BiquadFilterNode, body: BiquadFilterNode, pan: StereoPannerNode, out: GainNode;
  let muted = false, offset: number | undefined;
  const bars = new Map<number, AudioBuffer>(), asked = new Set<number>(), playing = new Map<number, AudioBufferSourceNode>();

  function build() {
    context = new AudioContext();
    const c = context, sum = c.createGain(), round = c.createWaveShaper(), size = 4096;
    // The same rounding off as in music.ts, for sums up to 3.
    sum.gain.value = 1 / 3;
    round.curve = Float32Array.from({ length: size }, (_, i) => Math.tanh((i / (size - 1) * 2 - 1) * 3 * 1.05) * LEVEL);
    wall = c.createBiquadFilter(); wall.type = "lowpass"; wall.Q.value = 0.4;
    body = c.createBiquadFilter(); body.type = "lowpass"; body.Q.value = 0.3;
    pan = c.createStereoPanner(); out = c.createGain(); out.gain.value = 0;
    sum.connect(round).connect(wall).connect(body).connect(pan).connect(out).connect(c.destination);
    worker = new Bars();
    worker.onmessage = ({ data }: MessageEvent<{ bar: number; left: Float32Array<ArrayBuffer>; right: Float32Array<ArrayBuffer> }>) => {
      asked.delete(data.bar);
      const buffer = c.createBuffer(2, data.left.length, RATE);
      buffer.copyToChannel(data.left, 0); buffer.copyToChannel(data.right, 1);
      bars.set(data.bar, buffer);
    };
    const into = sum;
    play = (bar) => {
      const buffer = bars.get(bar), start = bar * BAR + offset!, now = c.currentTime;
      if (!buffer || playing.has(bar) || now > start + buffer.duration - 0.05) return;
      const source = c.createBufferSource(); source.buffer = buffer; source.connect(into);
      // Somebody who comes in the middle of a bar hears the rest of it.
      source.start(Math.max(now + 0.01, start), Math.max(0, now + 0.01 - start));
      source.onended = () => { playing.delete(bar); };
      playing.set(bar, source);
    };
  }
  let play: (bar: number) => void = () => {};
  function silence() {
    for (const source of playing.values()) { source.onended = null; source.stop(); }
    playing.clear();
  }

  return {
    get muted() { return muted; },
    toggle() { muted = !muted; },
    /** Seconds between a sound being sent and being heard, so the lights can wait for it. */
    get late() { return context?.outputLatency || 0; },
    /** `time` is the shared clock in seconds. Without `ear` the player is out of hearing. */
    update(time: number, ear?: Ear) {
      if (!ear || muted || settings.volume === 0) {
        if (context?.state === "running") { silence(); offset = undefined; void context.suspend(); }
        return;
      }
      if (!context) { if (!navigator.userActivation?.hasBeenActive) return; build(); }
      const c = context!;
      if (c.state !== "running") { void c.resume(); return; }
      // Where the shared clock is in the time of the sound card. A few milliseconds of drift are left alone.
      const now = c.currentTime - time;
      if (offset === undefined || Math.abs(now - offset) > 0.06) { silence(); offset = now; }
      const bar = Math.floor(time / BAR);
      for (const b of [bar, bar - 1, bar + 1, bar + 2]) if (!bars.has(b) && !asked.has(b)) { asked.add(b); worker!.postMessage(b); }
      for (const b of bars.keys()) if (b < bar - 3 || b > bar + 3) bars.delete(b);
      for (let b = bar - 2; b <= bar + 1; b++) play(b);
      const set = (p: AudioParam, v: number) => p.setTargetAtTime(v, c.currentTime, 0.15), open = 1 - ear.away;
      set(wall.frequency, 130 * (19000 / 130) ** (open ** 1.5));
      set(body.frequency, 420 * (19000 / 420) ** open);
      set(pan.pan, ear.side * 0.55 * Math.min(1, ear.away * 2.5));
      set(out.gain, 1.5 * settings.volume ** 2 * (0.03 + 0.97 * open ** 1.7) * Math.min(1, open * 12));
    },
  };
}
