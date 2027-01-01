import { dice } from "../people/dice.ts";

// Every sound of game day is worked out here: no recordings. Nothing plays, and nothing is worked out, until the player turns
// sound on. The crowd is made of a few dozen simple voices that talk in one loop and shout in another.

const RATE = 22050;
/** Average loudness of every loop of voices. */
const LOUD = 0.16;
/** Where the band's drums stand. */
export type Ear = { /** 0 far away to 1 in the bowl. */ inside: number; /** Under the stands or behind a wall, 0 to 1. */ muffled: number; /** Metres to the drums, and which side of the ears they are on, -1 to 1. */ drums: number; side: number };

/** One loop of voices. Each voice is a buzz through two throat tones. */
export function voices(seed: number, seconds: number, count: number, sing: (d: () => number) => { start: number; length: number; from: number; to: number; a: number; b: number; loud: number }[]) {
  const n = Math.round(seconds * RATE), left = new Float32Array(n), right = new Float32Array(n), d = dice(seed);
  for (let v = 0; v < count; v++) {
    const pan = d(), far = 0.3 + 0.7 * d(), gl = Math.sqrt(1 - pan) * far, gr = Math.sqrt(pan) * far;
    for (const s of sing(d)) {
      const m = Math.round(s.length * RATE), at = Math.round(s.start * RATE);
      let phase = d(), y1 = 0, y2 = 0, z1 = 0, z2 = 0;
      const ra = Math.exp((-Math.PI * 110) / RATE), rb = Math.exp((-Math.PI * 160) / RATE), ca = 2 * ra * Math.cos((2 * Math.PI * s.a) / RATE), cb = 2 * rb * Math.cos((2 * Math.PI * s.b) / RATE);
      for (let i = 0; i < m; i++) {
        const t = i / m, f = s.from + (s.to - s.from) * t;
        phase += f / RATE; if (phase >= 1) phase -= 1;
        const buzz = (phase < 0.12 ? 1 - phase / 0.12 : 0) - 0.06 + (d() - 0.5) * 0.18;
        const y = buzz + ca * y1 - ra * ra * y2; y2 = y1; y1 = y;
        const z = buzz + cb * z1 - rb * rb * z2; z2 = z1; z1 = z;
        const e = Math.min(1, t * 7) * Math.min(1, (1 - t) * 3.5), out = (y * 0.055 + z * 0.045) * e * s.loud, k = (at + i) % n;
        left[k] += out * gl; right[k] += out * gr;
      }
    }
  }
  // Even out the loudness, and round off the few peaks that stand out.
  let sum = 0;
  for (let i = 0; i < n; i++) sum += left[i] ** 2 + right[i] ** 2;
  const k = LOUD / Math.sqrt(sum / (2 * n) || 1);
  for (const side of [left, right]) for (let i = 0; i < n; i++) side[i] = Math.tanh(side[i] * k * 1.2) / 1.2;
  return [left, right] as const;
}
export const talk = (seconds: number) => (d: () => number) => {
  const out = [], base = d() < 0.5 ? 95 + d() * 50 : 165 + d() * 70;
  for (let t = d() * 0.6; t < seconds; ) {
    const length = 0.09 + d() * 0.16, from = base * (0.9 + d() * 0.3);
    out.push({ start: t, length, from, to: from * (0.86 + d() * 0.2), a: 320 + d() * 420, b: 950 + d() * 900, loud: 0.5 + d() * 0.5 });
    t += length * 0.92 + (d() < 0.14 ? 0.3 + d() * 1.1 : 0.02);
  }
  return out;
};
export const shout = (seconds: number) => (d: () => number) => {
  const out = [], base = d() < 0.55 ? 210 + d() * 90 : 340 + d() * 160;
  for (let t = d() * 0.9; t < seconds; ) {
    const length = 0.55 + d() * 1.1, woo = d() < 0.4;
    out.push({ start: t, length, from: base * (woo ? 0.8 : 1.05), to: base * (woo ? 1.35 : 0.82), a: woo ? 420 : 760, b: woo ? 900 : 1250 + d() * 250, loud: 0.8 + d() * 0.6 });
    t += length * 0.8 + d() * 0.3;
  }
  return out;
};
export const groan = (d: () => number) => { const base = d() < 0.6 ? 150 + d() * 60 : 230 + d() * 80, start = d() * 0.22; return [{ start, length: 1.1 + d() * 0.9, from: base * 1.18, to: base * 0.66, a: 470, b: 830, loud: 0.7 + d() * 0.5 }]; };

export type Sound = ReturnType<typeof createSound>;
export function createSound() {
  let context: AudioContext | undefined, volume = 0.5, wanted = false, near = false;
  type Loop = { gain: GainNode };
  let out: GainNode, room: BiquadFilterNode, drumGain: GainNode, drumPan: StereoPannerNode, crowd: Loop, roar: Loop, noise: AudioBuffer, moan: AudioBuffer;
  let excite = 0, level = 0, beat = 0, ready = false;

  function buffer(parts: readonly Float32Array[]) {
    const b = context!.createBuffer(parts.length, parts[0].length, RATE);
    parts.forEach((p, i) => b.copyToChannel(p as Float32Array<ArrayBuffer>, i));
    return b;
  }
  function loop(b: AudioBuffer): Loop {
    const source = context!.createBufferSource(), gain = context!.createGain();
    source.buffer = b; source.loop = true; gain.gain.value = 0;
    source.connect(gain).connect(room); source.start();
    return { gain };
  }
  async function build() {
    context = new AudioContext();
    document.addEventListener("visibilitychange", hush);
    const squeeze = context.createDynamicsCompressor();
    squeeze.threshold.value = -20; squeeze.ratio.value = 6; squeeze.attack.value = 0.004;
    out = context.createGain(); out.gain.value = 0;
    room = context.createBiquadFilter(); room.type = "lowpass"; room.frequency.value = 9000;
    drumGain = context.createGain(); drumGain.gain.value = 0; drumPan = context.createStereoPanner();
    room.connect(out); drumGain.connect(drumPan).connect(room); out.connect(squeeze).connect(context.destination);
    const d = dice(5), hiss = Float32Array.from({ length: RATE * 2 }, () => d() * 2 - 1);
    noise = buffer([hiss]);
    // A pause between the parts keeps the picture moving while they are worked out.
    const rest = () => new Promise((done) => setTimeout(done, 30));
    await rest(); const low = buffer(voices(11, 5.3, 16, talk(5.3)));
    await rest(); const low2 = buffer(voices(12, 4.1, 14, talk(4.1)));
    await rest(); const high = buffer(voices(13, 4.7, 18, shout(4.7)));
    await rest(); const high2 = buffer(voices(15, 3.9, 14, shout(3.9)));
    await rest(); moan = buffer(voices(14, 2.4, 34, groan));
    crowd = loop(low); roar = loop(high);
    // Second loops of other lengths, so the ear finds no repeat.
    for (const [b, to] of [[low2, crowd], [high2, roar]] as const) { const s = context.createBufferSource(); s.buffer = b; s.loop = true; s.connect(to.gain); s.start(); }
    // Air and feet under the voices: soft noise around 500 Hz.
    for (const [to, tone, amount] of [[crowd, 480, 0.16], [roar, 1100, 0.3]] as const) {
      const s = context.createBufferSource(), band = context.createBiquadFilter(), g = context.createGain();
      s.buffer = noise; s.loop = true; band.type = "bandpass"; band.frequency.value = tone; band.Q.value = 0.55; g.gain.value = amount;
      s.connect(band).connect(g).connect(to.gain); s.start();
    }
    beat = context.currentTime + 0.1;
    ready = true;
  }
  const live = () => ready && wanted && near && context!.state === "running";
  /** The sound engine rests while the sound is off, far from the stadium and behind another tab. */
  function hush() {
    if (!context) return;
    if (wanted && near && !document.hidden) void context.resume();
    else void context.suspend();
  }
  const loudness = () => out.gain.setTargetAtTime(volume * volume * 1.1, context!.currentTime, 0.12);
  /** A burst of filtered noise. */
  function puff(at: number, length: number, tone: number, q: number, loud: number, to: AudioNode, type: BiquadFilterType = "bandpass") {
    const s = context!.createBufferSource(), f = context!.createBiquadFilter(), g = context!.createGain();
    s.buffer = noise; f.type = type; f.frequency.value = tone; f.Q.value = q;
    g.gain.setValueAtTime(loud, at); g.gain.exponentialRampToValueAtTime(0.0008, at + length);
    s.connect(f).connect(g).connect(to); s.start(at, (at * 7.31) % 1.5, length + 0.02);
  }
  function tone(at: number, length: number, from: number, to: number, loud: number, into: AudioNode, wave: OscillatorType = "sine") {
    const o = context!.createOscillator(), g = context!.createGain();
    o.type = wave; o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + length * 0.7);
    g.gain.setValueAtTime(loud, at); g.gain.exponentialRampToValueAtTime(0.0008, at + length);
    o.connect(g).connect(into); o.start(at); o.stop(at + length + 0.02);
  }
  /** Four bars of a street beat. The band marches two steps a second. */
  function drums(until: number) {
    const snare = "x.xxx.x.x.xxx.xxx.xxx.x.xxxxx.x.", bass = "x...x...x..xx...x...x...x.x.x...";
    // Beats that went by behind an open menu are left out.
    if (beat < context!.currentTime) beat = Math.ceil(context!.currentTime * 8) / 8;
    while (beat < until) {
      const step = Math.round((beat * 8)) % 32, at = beat;
      if (snare[step] === "x") { const hard = step % 4 === 0 ? 1 : 0.45; puff(at, 0.09, 3200, 0.7, 0.32 * hard, drumGain); tone(at, 0.06, 260, 190, 0.12 * hard, drumGain); }
      if (bass[step] === "x") tone(at, 0.24, 112, 52, 0.75, drumGain);
      if (step % 16 === 8) puff(at, 0.5, 6500, 0.4, 0.07, drumGain, "highpass");
      beat = (Math.round(beat * 8) + 1) / 8;
    }
  }

  return {
    get on() { return wanted; },
    get volume() { return volume; },
    set volume(v: number) { volume = Math.max(0, Math.min(1, v)); if (ready) loudness(); },
    /** Call from a click or a key: browsers allow sound only then. */
    toggle() { wanted = !wanted; if (wanted && !context) void build(); hush(); return wanted; },
    /** Whether the player is close enough to hear anything. Far away the sound engine rests. */
    near(on: boolean) { if (on !== near) { near = on; hush(); } },
    /** Raise the crowd for some seconds, 0 to 1. */
    cheer(size: number) { excite = Math.max(excite, size); },
    groan() { excite *= 0.2; if (live()) { const s = context!.createBufferSource(), g = context!.createGain(); s.buffer = moan; g.gain.value = 1.5; s.connect(g).connect(room); s.start(); } },
    kick(power: number) { if (!live()) return; const t = context!.currentTime; tone(t, 0.13, 175, 58, 0.5 + 0.35 * power, out); puff(t, 0.035, 1500, 0.8, 0.4, out); },
    post(speed: number) { if (!live()) return; const t = context!.currentTime, k = Math.min(1, speed / 14); for (const [f, a, l] of [[311, 0.3, 0.9], [858, 0.2, 0.6], [1683, 0.1, 0.35], [2780, 0.05, 0.2]]) tone(t, l, f, f * 0.998, a * k, out); },
    thud(speed: number) { if (live()) tone(context!.currentTime, 0.09, 120, 60, Math.min(0.25, speed * 0.02), out); },
    net() { if (live()) puff(context!.currentTime, 0.3, 2400, 0.5, 0.12, out); },
    whistle(long = false) {
      if (!live()) return;
      const t = context!.currentTime, length = long ? 0.75 : 0.32, g = context!.createGain(), pea = context!.createOscillator(), depth = context!.createGain();
      pea.frequency.value = 38; depth.gain.value = 0.02; pea.connect(depth).connect(g.gain);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.045, t + 0.02); g.gain.setValueAtTime(0.045, t + length); g.gain.linearRampToValueAtTime(0, t + length + 0.05); g.connect(out);
      for (const f of [2870, 3015]) { const o = context!.createOscillator(); o.frequency.value = f; o.connect(g); o.start(t); o.stop(t + length + 0.08); }
      pea.start(t); pea.stop(t + length + 0.08);
      depth.gain.setValueAtTime(0, t + length);
    },
    update(dt: number, ear: Ear, tension: number) {
      excite *= Math.exp(-dt * 0.33);
      if (!live()) return;
      level += (excite - level) * (1 - Math.exp(-dt * (excite > level ? 5 : 1.2)));
      const t = context!.currentTime, set = (p: AudioParam, v: number) => p.setTargetAtTime(v, t, 0.12);
      loudness();
      set(crowd.gain.gain, ear.inside * (0.3 + 0.22 * tension));
      set(roar.gain.gain, ear.inside * (0.02 + 0.09 * tension + 0.62 * level));
      set(room.frequency, 700 + 8300 * (1 - ear.muffled) ** 2);
      set(drumGain.gain, (0.5 * (1 - 0.75 * tension)) / (1 + (ear.drums / 26) ** 2));
      set(drumPan.pan, ear.side * 0.7);
      drums(t + 0.25);
    },
  };
}
