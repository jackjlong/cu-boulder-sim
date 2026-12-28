// The music of the party, worked out from nothing: no recordings. Three house tracks at one tempo that a DJ mixes into one
// another, without end. Every bar is a pure function of its number, so everybody hears the same thing at the same moment.

export const RATE = 44100;
export const TEMPO = 124;
export const BEAT = 60 / TEMPO;
export const BAR = BEAT * 4;
/** Bars from the start of one track to the start of the next. The last 16 of each lie under the first 16 of the next. */
export const STEP = 64;
const LONG = STEP + 16;
export const LOOP = STEP * 3;
/** A bar rings on into the ones after it for this long. */
const TAIL = Math.ceil(BAR * 2.6 * RATE);
const TAU = Math.PI * 2;

/** What a track does in each of its bars. Drops start at 24 and 48. */
export const DROPS = [24, 48] as const;
export type Part = "mix" | "groove" | "break" | "build" | "drop" | "out";
export const partOf = (bar: number): Part => (bar < 12 ? "mix" : bar < 16 ? "groove" : bar < 20 ? "break" : bar < 24 ? "build" : bar < 40 ? "drop" : bar < 44 ? "break" : bar < 48 ? "build" : bar < 64 ? "drop" : "out");
/** Bars until the next drop, from a place in the endless set. */
export function untilDrop(bar: number) {
  const at = ((bar % STEP) + STEP) % STEP, next = DROPS.find((drop) => drop > at);
  return (next ?? STEP + DROPS[0]) - at;
}

type Sound = "keys" | "strings" | "piano";
export type Track = {
  name: string; sound: Sound;
  /** One chord a bar, as notes of the MIDI scale, and the root of the bass. */
  chords: readonly (readonly number[])[]; roots: readonly number[];
  /** Sixteenths where the chord is struck: place, length, strength. */
  stabs: readonly (readonly [at: number, long: number, loud: number])[];
  /** Bass: sixteenth, semitones over the root, length, strength. */
  bass: readonly (readonly [at: number, up: number, long: number, loud: number])[];
  /** The tune of the second drop, over four bars: sixteenth, note, length. */
  tune: readonly (readonly [at: number, note: number, long: number])[];
  swing: number;
};
export const tracks: readonly Track[] = [
  {
    name: "Porch Light", sound: "keys", swing: 0.12,
    chords: [[57, 60, 64, 67, 71], [53, 57, 60, 64, 67], [60, 64, 67, 71, 74], [55, 59, 62, 64, 69]], roots: [33, 29, 36, 31],
    stabs: [[0, 1.6, 0.8], [3, 1.4, 1], [6, 2.4, 0.9], [11, 1.2, 0.7], [14, 1.5, 0.95]],
    bass: [[2, 0, 1.6, 1], [5, 0, 0.8, 0.7], [6, 12, 1, 0.75], [10, 0, 1.6, 1], [13, 7, 0.8, 0.7], [14, 10, 1.5, 0.85]],
    tune: [[0, 76, 2], [3, 79, 2], [6, 76, 1.5], [10, 74, 3], [16, 72, 2], [19, 76, 2], [22, 72, 4], [32, 79, 2], [35, 83, 2], [38, 79, 1.5], [42, 76, 3], [48, 74, 2], [51, 71, 2], [54, 69, 6]],
  },
  {
    name: "Pleasant Street", sound: "strings", swing: 0.06,
    chords: [[52, 59, 62, 66, 67], [48, 55, 59, 64, 67], [57, 60, 64, 67, 71], [50, 57, 62, 66, 69]], roots: [28, 36, 33, 38],
    stabs: [[0, 2.7, 1], [3, 2.7, 0.9], [6, 1.7, 0.95], [8, 2.7, 0.9], [11, 2.7, 1], [14, 1.8, 0.9]],
    bass: [[0, 0, 0.9, 0.5], [2, 0, 1.3, 1], [4, 0, 0.7, 0.5], [6, 0, 1.3, 1], [8, 0, 0.7, 0.5], [10, 12, 1.3, 0.9], [12, 0, 0.7, 0.5], [14, 7, 1, 0.9], [15, 10, 0.8, 0.7]],
    tune: [[2, 71, 1.5], [4, 74, 1.5], [6, 76, 3], [12, 74, 1.5], [14, 71, 3], [18, 67, 1.5], [20, 71, 1.5], [22, 74, 5], [34, 72, 1.5], [36, 76, 1.5], [38, 79, 3], [44, 76, 1.5], [46, 74, 3], [50, 69, 1.5], [52, 74, 1.5], [54, 78, 6]],
  },
  {
    name: "Hands Up on the Hill", sound: "piano", swing: 0.04,
    chords: [[50, 57, 62, 65, 69], [46, 53, 58, 62, 65], [55, 58, 62, 65, 70], [48, 55, 60, 64, 67]], roots: [38, 34, 31, 36],
    stabs: [[0, 2, 1], [3, 2, 0.9], [6, 2, 1], [10, 1.6, 0.85], [12, 2, 1], [15, 1.4, 0.8]],
    bass: [[2, 0, 1.4, 1], [6, 0, 1.4, 1], [7, 12, 0.7, 0.6], [10, 0, 1.4, 1], [14, 0, 1.4, 1], [15, 12, 0.7, 0.65]],
    tune: [[0, 81, 2.5], [3, 77, 2.5], [6, 74, 3.5], [10, 77, 1.5], [12, 79, 3], [16, 77, 2.5], [19, 74, 2.5], [22, 70, 5], [32, 74, 2.5], [35, 77, 2.5], [38, 79, 3.5], [42, 81, 1.5], [44, 82, 3], [48, 79, 2.5], [51, 76, 2.5], [54, 72, 6]],
  },
];

// ---- Small tools ----
const clamp = (t: number) => Math.max(0, Math.min(1, t));
const ease = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));
const hertz = (note: number) => 440 * 2 ** ((note - 69) / 12);
const samples = (sixteenths: number) => Math.round(sixteenths * (BEAT / 4) * RATE);
function noise(seed: number) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 2147483648 - 1; };
}
/** A saw without the hard edge that would ring. */
const saw = (p: number, d: number) => { let v = 2 * p - 1; if (p < d) { const t = p / d; v -= t + t - t * t - 1; } else if (p > 1 - d) { const t = (p - 1) / d; v -= t * t + t + t + 1; } return v; };
/** How far everything but the drums ducks under the kick, `t` seconds after the beat. */
const duck = (t: number, deep: number) => 1 - deep * (1 - ease((t - 0.03) / 0.24));

type Bus = [Float32Array, Float32Array];
const bus = (): Bus => [new Float32Array(TAIL), new Float32Array(TAIL)];

// ---- Drums, each worked out once ----
const cache = new Map<string, Float32Array>();
const once = (name: string, seconds: number, make: (t: number, i: number) => number) => {
  let data = cache.get(name);
  if (!data) cache.set(name, (data = Float32Array.from({ length: Math.round(seconds * RATE) }, (_, i) => make(i / RATE, i))));
  return data;
};
function kick() {
  let p = 0; const n = noise(3);
  return once("kick", 0.42, (t) => { p += (47 + 118 * Math.exp(-t * 34) + 210 * Math.exp(-t * 190)) / RATE; return Math.tanh(1.9 * Math.sin(p * TAU) * Math.exp(-t * 6.2)) * ease((0.42 - t) / 0.1) + n() * 0.16 * Math.exp(-t * 420); });
}
/** Noise through a band, with its own fall. */
function hiss(name: string, seconds: number, seed: number, low: number, high: number, fall: (t: number) => number) {
  const n = noise(seed), a = 1 - Math.exp((-TAU * low) / RATE), b = 1 - Math.exp((-TAU * high) / RATE);
  let x = 0, x2 = 0, y = 0;
  return once(name, seconds, (t) => { const v = n(); x += (v - x) * a; x2 += (v - x - x2) * a; y += (v - x - x2 - y) * b; return y * fall(t); });
}
const clap = () => hiss("clap", 0.34, 11, 850, 5200, (t) => 1.5 * ((t < 0.034 ? Math.exp(-((t % 0.0115) * 210)) * 0.8 : 0) + (t >= 0.034 ? Math.exp(-(t - 0.034) * 19) : 0)));
const hat = () => hiss("hat", 0.09, 7, 7500, 15000, (t) => Math.exp(-t * 62));
const open = () => hiss("open", 0.3, 8, 6200, 14000, (t) => Math.exp(-t * 13) * ease((0.3 - t) / 0.08));
const shaker = () => hiss("shaker", 0.1, 9, 5200, 11000, (t) => ease(t / 0.022) * Math.exp(-t * 34));
const crash = () => hiss("crash", 3, 10, 3800, 14000, (t) => Math.exp(-t * 1.7));
const snare = () => { const n = hiss("snare", 0.2, 12, 1300, 9000, (t) => Math.exp(-t * 24)); return once("snare2", 0.2, (t, i) => n[i] + 0.4 * Math.sin(TAU * (186 * t + 2 * (1 - Math.exp(-t * 40)))) * Math.exp(-t * 28)); };
const conga = (high: boolean) => { let p = 0; const f = high ? 318 : 214; return once("conga" + high, 0.2, (t) => { p += (f * (1 + 0.24 * Math.exp(-t * 60))) / RATE; return Math.sin(p * TAU) * Math.exp(-t * 23) * ease(t / 0.002); }); };

function add([l, r]: Bus, sound: Float32Array, at: number, loud: number, pan = 0) {
  const a = loud * Math.min(1, 1 - pan), b = loud * Math.min(1, 1 + pan), n = Math.min(sound.length, l.length - at);
  for (let i = 0; i < n; i++) { l[at + i] += sound[i] * a; r[at + i] += sound[i] * b; }
}

// ---- Notes ----
/** A soft filter that can move while a note sounds. */
function filter() {
  let low = 0, band = 0;
  return (x: number, f: number, q: number) => { const g = Math.tan(Math.PI * Math.min(0.45, f / RATE)), h = 1 / (1 + g * (g + q)), v3 = x - low, v1 = h * (band + g * v3), v2 = low + g * v1; band = 2 * v1 - band; low = 2 * v2 - low; return v2; };
}
function chord(to: Bus, sound: Sound, notes: readonly number[], at: number, long: number, loud: number, bright: (t: number) => number, sway: (i: number) => number) {
  const ring = sound === "piano" ? 0.5 : sound === "keys" ? 0.28 : 0.1, n = Math.min(to[0].length - at, samples(long) + Math.round(ring * RATE)), held = long * (BEAT / 4);
  const [fl, fr] = [filter(), filter()], q = sound === "strings" ? 0.75 : 1.1;
  const [l, r] = [new Float32Array(n), new Float32Array(n)];
  notes.forEach((note, k) => {
    const f = hertz(note), part = loud * (sound === "strings" ? 0.1 : 0.17);
    if (sound === "strings") for (let v = 0; v < 4; v++) {
      const d = (f * 2 ** ((v - 1.5) * 0.0075)) / RATE, pan = (v - 1.5) / 2.2; let p = (k * 0.37 + v * 0.29) % 1;
      const [a, b] = [part * (1 - Math.max(0, pan)), part * (1 + Math.min(0, pan))];
      for (let i = 0; i < n; i++) { p += d; if (p >= 1) p -= 1; const s = saw(p, d); l[i] += s * a; r[i] += s * b; }
    } else {
      // Struck strings and tines: a few tones that die away faster the higher they are.
      const tones = sound === "piano" ? [[1, 1, 3], [2, 0.62, 4.2], [3, 0.4, 5.6], [4, 0.3, 7], [5, 0.17, 9], [6, 0.13, 11], [8, 0.07, 15]] : [[1, 1, 3.4], [2, 0.32, 5], [3, 0.16, 7], [4, 0.1, 10], [7, 0.12, 24]];
      const pan = (k / (notes.length - 1) - 0.5) * 0.7, [a, b] = [part * (1 - Math.max(0, pan)), part * (1 + Math.min(0, pan))];
      for (const [m, w, fall] of tones) for (const side of sound === "piano" ? [-1, 1] : [0]) {
        const step = (TAU * f * m * (1 + side * 0.0009 + m * m * 0.00006)) / RATE, w1 = (w * (side ? 0.6 : 1)) as number, c = 2 * Math.cos(step); let y1 = -Math.sin(step + k), y2 = -Math.sin(2 * step + k), e = w1; const drop = Math.exp(-fall / RATE);
        for (let i = 0; i < n; i++) { const y = c * y1 - y2; y2 = y1; y1 = y; e *= drop; l[i] += y * e * a * (side < 0 ? 1.25 : 0.9); r[i] += y * e * b * (side > 0 ? 1.25 : 0.9); }
      }
    }
  });
  for (let i = 0; i < n; i++) {
    const t = i / RATE, e = ease(t / 0.004) * (t < held ? 1 : Math.exp((-(t - held) * 5) / ring)) * ease((n - i) / 400) * sway(at + i), f = bright(t);
    to[0][at + i] += fl(l[i], f, q) * e; to[1][at + i] += fr(r[i], f, q) * e;
  }
}
function low(to: Bus, note: number, at: number, long: number, loud: number, open: number, sway: (i: number) => number) {
  const f = hertz(note), n = Math.min(to[0].length - at, samples(long) + 1400), held = samples(long), d = f / RATE, run = filter(); let p = 0, s = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE; p += d; if (p >= 1) p -= 1; s += d;
    const e = ease(t / 0.004) * (i < held ? 1 : ease((n - i) / 1400));
    const y = (run(saw(p, d) * 0.62 + saw((p * 1 + 0.5) % 1, d) * 0.18, open * (0.45 + Math.exp(-t * 11)), 0.85) * 0.75 + Math.sin(s * TAU) * 0.62) * e * loud * sway(at + i);
    to[0][at + i] += y; to[1][at + i] += y;
  }
}
/** The tune: a round whistle of a synth with a little shake. */
function lead(to: Bus, note: number, at: number, long: number, loud: number, sway: (i: number) => number) {
  const f = hertz(note), n = Math.min(to[0].length - at, samples(long) + 5000), held = samples(long), run = filter(); let p = 0, p2 = 0.3;
  for (let i = 0; i < n; i++) {
    const t = i / RATE, d = (f * (1 + 0.004 * Math.sin(t * 34) * ease(t / 0.25))) / RATE; p += d; p2 += d * 1.006; if (p >= 1) p -= 1; if (p2 >= 1) p2 -= 1;
    const e = ease(t / 0.008) * (i < held ? 1 : ease((n - i) / 5000)), y = run(saw(p, d) + saw(p2, d * 1.006), 900 + 2600 * Math.exp(-t * 6), 0.8) * e * loud * sway(at + i);
    to[0][at + i] += y; to[1][at + i] += y;
  }
}

// ---- Room ----
/** Echoes that cross from side to side, three sixteenths apart. */
function echo([l, r]: Bus, amount: number) {
  const gap = samples(3), n = l.length, a = new Float32Array(n), b = new Float32Array(n);
  let x = 0, y = 0;
  for (let i = gap; i < n; i++) { const il = l[i - gap] * 0.7 + b[i - gap] * 0.42, ir = r[i - gap] * 0.35 + a[i - gap] * 0.42; x += (il - x) * 0.3; y += (ir - y) * 0.3; a[i] = x; b[i] = y; }
  for (let i = 0; i < n; i++) { l[i] += a[i] * amount; r[i] += b[i] * amount; }
}
function room([l, r]: Bus, to: Bus, amount: number) {
  [[l, to[0], 0], [r, to[1], 23]].forEach(([from, out, shift]) => {
    const input = from as Float32Array, target = out as Float32Array, n = input.length, wet = new Float32Array(n);
    for (const size of [1557, 1617, 1491, 1422, 1277, 1356]) {
      const long = Math.round(size * 1.35) + (shift as number), line = new Float32Array(long); let at = 0, soft = 0;
      for (let i = 0; i < n; i++) { const y = line[at]; soft += (y - soft) * 0.55; line[at] = input[i] + soft * 0.8; if (++at === long) at = 0; wet[i] += y; }
    }
    for (const size of [225, 556]) {
      const long = size + (shift as number), line = new Float32Array(long); let at = 0;
      for (let i = 0; i < n; i++) { const y = line[at], x = wet[i]; line[at] = x + y * 0.5; wet[i] = y - x * 0.5; if (++at === long) at = 0; }
    }
    // No mud: the room starts at 250 Hz.
    let deep = 0;
    for (let i = 0; i < n; i++) { deep += (wet[i] - deep) * 0.035; target[i] += (wet[i] - deep) * amount; }
  });
}

/** One bar of one track, `bar` counted from its own start, with everything that rings on after it. */
function drawTrack(track: Track, bar: number, out: Bus) {
  const part = partOf(bar), last = bar >= STEP ? bar - STEP : -1, second = bar >= DROPS[1] && bar < STEP;
  const at = (s: number) => samples(s + (s % 2 ? track.swing * 2 : 0));
  const beating = part !== "break" && !(part === "build" && (bar === 23 || bar === 47));
  const sway = beating ? (i: number) => duck((i / RATE) % BEAT, part === "drop" ? 0.78 : 0.6) : () => 1;
  const drums = bus(), wet = bus(), tones = bus();
  // Kick. In the last bar before a drop it stops, and the bass goes at the start of every build.
  if (beating) for (let b = 0; b < 4; b++) add(drums, kick(), samples(b * 4), last >= 8 ? 0 : part === "build" ? 0.62 : 0.95);
  const busy = part === "drop" || part === "groove" || (part === "mix" && bar >= 8) || (last >= 0 && last < 8);
  if (busy) for (const b of [1, 3]) { add(drums, clap(), samples(b * 4), 0.62); add(wet, clap(), samples(b * 4), 0.3); }
  if (part !== "break" || bar % 4 >= 2) {
    const fade = part === "mix" ? ease((bar + 2) / 8) : last >= 0 ? 1 - last / 16 : part === "break" ? 0.5 : 1;
    for (let b = 0; b < 4; b++) if (part !== "build") add(drums, open(), samples(b * 4 + 2), 0.66 * fade, 0.12);
    for (let s = 0; s < 16; s++) add(drums, shaker(), at(s), fade * [0.2, 0.1, 0.27, 0.13][s % 4], -0.3);
    if (part === "drop") for (const [s, w] of [[1, 0.26], [3, 0.34], [7, 0.34], [9, 0.26], [12, 0.2], [15, 0.36]]) add(drums, hat(), at(s), w, 0.3);
  }
  if (part === "drop" || part === "groove" || part === "mix") for (const [s, high, w] of [[3, 1, 0.13], [6, 0, 0.16], [11, 1, 0.12], [13, 0, 0.13], [14, 1, 0.1]]) if (part !== "mix" || bar >= 4) add(drums, conga(!!high), at(s), w * (part === "drop" ? 1 : 0.8), high ? 0.45 : -0.45);
  // A small turn at the end of every eight bars.
  if (bar % 8 === 7 && part !== "build") for (const [s, w] of [[13, 0.16], [14, 0.22], [15, 0.3]]) add(drums, snare(), at(s), w);

  const chordNow = track.chords[bar % 4], root = track.roots[bar % 4];
  const place = (t: number) => bar + t / BAR;
  // How open the chords are: closed in the mix, opening through the build, wide in the drop.
  const wide = (b: number) => {
    if (b < 16) return 260 + 900 * ease((b - 6) / 10);
    for (const drop of DROPS) if (b >= drop - 8 && b < drop) return 520 * 2 ** (3.6 * ease((b - drop + 8) / 8));
    if (b < STEP) return (b >= DROPS[1] ? 4200 : 3000) + 900 * Math.sin((b / 8) * TAU);
    return 1500 * 2 ** (-2.6 * ease((b - STEP) / 9));
  };
  const heard = bar < 6 ? 0 : bar < 16 ? 0.75 * ease((bar - 5) / 6) : last >= 0 ? 0.8 * (1 - ease(last / 9)) : part === "drop" ? 1 : part === "groove" ? 0.9 : 0.62;
  if (heard > 0.02) {
    for (const [s, long, loud] of track.stabs) {
      const start = at(s), t0 = start / RATE;
      chord(tones, track.sound, chordNow, start, part === "break" ? long * 1.25 : long, loud * heard * 1.05, (t) => wide(place(t0 + t)) * (track.sound === "strings" ? 1 : 1.7) * (0.75 + 0.9 * Math.exp(-t * 9)), sway);
    }
    // Under the breaks a held chord, so that the floor does not drop away.
    if (part === "break" || part === "build") chord(tones, "strings", chordNow.map((n) => n - (n > 62 ? 12 : 0)), 0, 16, part === "build" ? 0.26 : 0.4, (t) => wide(place(t)) * 0.55, (i) => ease(i / 5000));
  }
  if (part === "drop" || part === "groove" || (last >= 0 && last < 4)) for (const [s, up, long, loud] of track.bass) low(drums, root + up, at(s), long, loud * (part === "groove" ? 0.34 : 0.42), part === "drop" ? (second ? 620 : 480) : 260, sway);
  if (second || (part === "break" && bar >= DROPS[0])) {
    const four = bar % 4;
    for (const [s, note, long] of track.tune) if (s >> 4 === four) lead(tones, note, at(s % 16), long, second ? 0.082 : 0.055, sway);
  }
  if (part === "build") {
    const first = bar - (bar % 4) , t0 = (bar - first) * BAR, whole = 4 * BAR, n = noise(77 + bar), [run, side] = [filter(), filter()], size = Math.round(BAR * RATE);
    for (let i = 0; i < size; i++) {
      const u = (t0 + i / RATE) / whole, v = n(), f = 500 * 2 ** (4.2 * u), gone = bar % 4 === 3 ? ease((size - i) / 900) : 1, y = (v - run(v, f, 0.5)) * 0.13 * u * u * gone;
      wet[0][i] += y; wet[1][i] += (n() - side(n(), f, 0.5)) * 0.1 * u * u * gone;
    }
    const roll = bar % 4 === 0 ? 4 : bar % 4 === 1 ? 4 : bar % 4 === 2 ? 2 : 1;
    for (let s = 0; s < (bar % 4 === 3 ? 14 : 16); s += roll) add(drums, snare(), samples(s), 0.1 + 0.24 * ((bar % 4) * 16 + s) / 64);
  }
  if (DROPS.some((drop) => bar === drop) || bar === 0 || bar === 16 || bar === 40) { add(wet, crash(), 0, bar === 0 ? 0.08 : 0.2, -0.15); add(drums, crash(), 0, bar === 0 ? 0.05 : 0.16, 0.2); }

  echo(tones, part === "drop" ? 0.32 : 0.5);
  const air = part === "break" || part === "build" ? 0.085 : 0.045;
  room(tones, out, air); room(wet, out, 0.09);
  for (let c = 0; c < 2; c++) for (let i = 0; i < TAIL; i++) out[c][i] += drums[c][i] * 0.8 + tones[c][i] * 0.95 + wet[c][i] * 0.3;
}

/** One bar of the endless set, not yet rounded off, with what rings on after it. Bars overlap: add each at its own time. */
export function drawBar(bar: number): Bus {
  const out = bus(), at = ((bar % LOOP) + LOOP) % LOOP, own = Math.floor(at / STEP), into = at % STEP;
  drawTrack(tracks[own], into, out);
  if (into < LONG - STEP) drawTrack(tracks[(own + tracks.length - 1) % tracks.length], into + STEP, out);
  return out;
}
/** The last step for the sum of all bars: rounds off the peaks, as the DJ's mixer does. */
export const LEVEL = 0.92;
export const roundOff = (x: number) => Math.tanh(x * 1.05) * LEVEL;
