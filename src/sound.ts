import { dice } from "./people/dice.ts";
import { settings } from "./screens/settings.ts";

// Short sounds of things that hit each other. All are worked out here from tones and noise: no recordings. A browser allows sound only
// after a key or a click, so call `wake` from one.

type Place = { gain: number; pan: number };

export function createClatter() {
  let context: AudioContext | undefined, out: GainNode, hall: GainNode, hiss: AudioBuffer;
  const roll = dice(41);

  function build() {
    context = new AudioContext();
    const { sampleRate: rate } = context, squeeze = context.createDynamicsCompressor(), room = context.createConvolver();
    const noise = (seconds: number, sides: number, fade: number) => {
      const b = context!.createBuffer(sides, seconds * rate, rate);
      for (let side = 0; side < sides; side++) {
        const data = b.getChannelData(side);
        let soft = 0;
        for (let i = 0; i < data.length; i++) {
          const t = i / rate, v = roll() * 2 - 1;
          // The echo of a hall loses its high tones first.
          soft += (v - soft) * (fade ? 0.12 + 0.6 * Math.exp(-t * 5) : 1);
          data[i] = fade ? (t < 0.012 ? 0 : soft * Math.exp(-t * fade)) : v;
        }
      }
      return b;
    };
    hiss = noise(1.5, 1, 0);
    room.buffer = noise(1.7, 2, 3.6);
    out = context.createGain();
    hall = context.createGain();
    hall.gain.value = 0;
    out.connect(squeeze);
    out.connect(hall).connect(room).connect(squeeze);
    squeeze.connect(context.destination);
  }

  /** Where the next sounds come from. */
  let to: AudioNode | undefined;
  function at({ gain, pan }: Place) {
    if (!context || context.state !== "running" || gain < 0.01 || !settings.volume) return (to = undefined);
    out.gain.value = settings.volume ** 2 * 2.4;
    const g = context.createGain(), p = context.createStereoPanner();
    g.gain.value = gain;
    p.pan.value = pan;
    g.connect(p).connect(out);
    return (to = g);
  }
  function fade(length: number, loud: number, attack: number) {
    const g = context!.createGain(), t = context!.currentTime;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(loud, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + length);
    g.connect(to!);
    return g;
  }
  return {
    wake() {
      if (!context) build();
      if (context!.state === "suspended") void context!.resume();
    },
    at,
    /** How much a hall answers, 0 outdoors. */
    set echo(amount: number) { if (context) hall.gain.setTargetAtTime(amount, context.currentTime, 0.1); },
    /** A tone that falls from one pitch to another. */
    tone(from: number, till: number, length: number, loud: number) {
      if (!to) return;
      const o = context!.createOscillator(), t = context!.currentTime;
      o.frequency.setValueAtTime(from, t);
      o.frequency.exponentialRampToValueAtTime(till, t + length * 0.6);
      o.connect(fade(length, loud, 0.0015));
      o.start(t);
      o.stop(t + length + 0.05);
    },
    /** A burst of noise round one pitch. */
    puff(pitch: number, q: number, length: number, loud: number, attack = 0.001) {
      if (!to) return;
      const s = context!.createBufferSource(), f = context!.createBiquadFilter(), t = context!.currentTime;
      s.buffer = hiss;
      f.type = "bandpass";
      f.frequency.value = pitch;
      f.Q.value = q;
      s.connect(f).connect(fade(length, loud, attack));
      s.start(t, roll(), length + attack + 0.05);
    },
  };
}
export type Clatter = ReturnType<typeof createClatter>;
/** Loudness and side of something at `x`, `z` for ears at `ear` that look along `yaw`. */
export function heard(ear: { x: number; z: number }, yaw: number, x: number, z: number): Place {
  const dx = x - ear.x, dz = z - ear.z, far = Math.hypot(dx, dz);
  return { gain: 1 / (1 + (far / 9) ** 2), pan: (0.7 * (dx * Math.cos(yaw) - dz * Math.sin(yaw))) / Math.max(3, far) };
}
