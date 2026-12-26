import { wearing, type Wearable } from "./figure.ts";

/** What one person looks like. Colours are plain hex numbers. */
export type Look = {
  build: "m" | "f";
  /** Height against 1.75 m. */
  tall: number;
  /** Metres added under the clothes, about -0.008 to 0.02. */
  full: number;
  wears: number;
  skin: number;
  hair: number;
  /** 0 fair brows to 1 dark ones. */
  brow: number;
  top: number;
  /** 0 plain, 1 stripes, 2 checks, 3 a pale lower half, 4 the player's gold bands. */
  pattern: number;
  trim: number;
  bottom: number;
  /** 1 for worn denim, 0 for plain cloth. */
  denim: number;
  shoe: number;
  bag: number;
};

/** Steady random numbers from a whole number. */
export function dice(seed: number) {
  let s = (Math.imul(seed + 1, 0x9e3779b1) ^ 0x5bd1e995) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const skins = [0xe8bf9f, 0xdcab88, 0xd29c78, 0xc68c66, 0xb0764f, 0x945d3c, 0x74462d, 0x553222];
const hairs = [0x1b1512, 0x241a14, 0x35241a, 0x4a3122, 0x684730, 0x8d683f, 0xb08c58, 0x7a3a20];
// Ordinary campus clothes: mostly greys, navy, black and earth colours, some gold and black, few brights.
const tops = [0x2b2d31, 0x3a3d43, 0x8d9094, 0xb9b8b2, 0xd9d6cc, 0x27344a, 0x3d556f, 0x6f8aa0, 0x4b5a43, 0x7a7f5c, 0x7d3a33, 0x9c6b4a, 0xb99a6b, 0xc8a04a, 0xc8a04a, 0x5a4a63, 0x9a7f86, 0x2f5a55];
const jeans = [0x2c3b52, 0x37496a, 0x4a607e, 0x67809b, 0x262b36, 0x1f2126];
const cloths = [0x1f2126, 0x3b3a38, 0x6e6353, 0x8d7f67, 0x4a5146, 0x2a3140];
const bags = [0x24272c, 0x33404f, 0x4d5257, 0x5b3a34, 0x4e5a45, 0x6d5a45, 0x1d2a3d];
const shoes = [0xe4e1d9, 0xe4e1d9, 0xbfbbb1, 0x2a2b2e, 0x54565a, 0x9a8a74];

/** A made-up student. The same seed always gives the same person. `fan` dresses them in black and gold more often. */
export function someone(seed: number, { bag = true, fan = false } = {}): Look {
  const d = dice(seed), pick = <T>(list: readonly T[]) => list[Math.floor(d() * list.length)];
  const build = d() < 0.5 ? "m" : "f", tone = Math.pow(d(), 1.25);
  const skin = skins[Math.min(7, Math.floor(tone * 8))], dark = tone > 0.55;
  const hair = dark || d() < 0.35 ? hairs[Math.floor(d() * 3)] : pick(hairs);
  const wears: Wearable[] = [];
  const style = d();
  if (build === "m") wears.push(style < 0.32 ? "short" : style < 0.56 ? "neat" : style < 0.7 ? "buzz" : style < 0.9 ? "curls" : dark ? "afro" : "short");
  else wears.push(style < 0.38 ? "long" : style < 0.54 ? "bob" : style < 0.7 ? "bun" : style < 0.88 ? "tail" : "curls");
  const hat = d();
  if (hat < 0.09 && !wears.includes("afro") && !wears.includes("bun") && !wears.includes("curls")) wears.push("cap");
  else if (hat < 0.14 && !wears.includes("afro") && !wears.includes("bun") && !wears.includes("curls")) wears.push("beanie");
  const kind = d();
  const upper: Wearable = kind < 0.36 ? "tee" : kind < 0.6 ? "hoodie" : kind < 0.8 ? "sweater" : "jacket";
  wears.push(upper);
  if (upper === "hoodie") wears.push("hood");
  if (upper === "jacket") wears.push("collar");
  const lower: Wearable = upper === "tee" && d() < 0.6 ? "shorts" : build === "f" && d() < 0.55 ? "slim" : "jeans";
  wears.push(lower);
  const carry = d();
  if (bag && carry < 0.62) wears.push("pack");
  else if (bag && carry < 0.72 && build === "f") wears.push("tote");
  const denim = lower !== "shorts" && d() < 0.7 ? 1 : 0, m = d();
  const gold = fan && d() < 0.78;
  return {
    build,
    tall: (build === "m" ? 1.012 : 0.945) + (d() + d() + d() - 1.5) * 0.055,
    full: -0.006 + Math.pow(d(), 2) * 0.026,
    wears: wearing(...wears),
    skin, hair, brow: dark || hair < 0x4a3122 ? 1 : 0.55,
    top: gold ? pick([0x1f2023, 0x26272a, 0xc49a3a, 0xc9a24a, 0xd0ab58, 0x8f9194, 0xe0ddd4]) : pick(tops),
    pattern: upper === "tee" || upper === "sweater" ? (m < 0.09 ? 1 : m < 0.17 ? 3 : 0) : upper === "jacket" && m < 0.2 ? 2 : 0,
    trim: pick(tops),
    bottom: denim ? pick(jeans) : pick(cloths),
    denim,
    shoe: pick(shoes),
    bag: pick(bags),
  };
}

/** The player: black jacket over a gold hoodie, dark jeans, charcoal pack. */
export const player: Look = {
  build: "m", tall: 1, full: 0, wears: 0, skin: 0xc58f6c, hair: 0x33231a, brow: 0.9, top: 0x232427, pattern: 4, trim: 0xc39a3c, bottom: 0x33435a, denim: 1, shoe: 0xe6e3dc, bag: 0x34373c,
};
