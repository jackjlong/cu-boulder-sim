import { dice } from "./dice.ts";
import { faces, plainFace, type Face } from "./face.ts";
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
  /** Shape of the face. Without one, everyone gets the plain one. */
  face?: Face;
  /**
   * Height of the rim of what they have on their head, on the body at rest: 1.688 for a cap. Hair above it is pressed flat inside.
   * A cap or beanie among `wears` sets it. Set it yourself for hats that are drawn separately.
   */
  brim?: number;
};

const skins = [0xe9c3a6, 0xdfb08e, 0xd49f7c, 0xc68c66, 0xb0764f, 0x945d3c, 0x74462d, 0x583626];
const hairs = [0x1b1512, 0x241a14, 0x35241a, 0x4a3122, 0x684730, 0x8d683f, 0xb08c58, 0x7a3f28];
// Ordinary campus clothes: mostly greys, navy, black and earth colours, some gold and black, few brights.
const tops = [0x2b2d31, 0x3a3d43, 0x8d9094, 0xb9b8b2, 0xd9d6cc, 0x27344a, 0x3d556f, 0x6f8aa0, 0x4b5a43, 0x7a7f5c, 0x7d3a33, 0x9c6b4a, 0xb99a6b, 0xc8a04a, 0xc8a04a, 0x5a4a63, 0x9a7f86, 0x2f5a55];
const jeans = [0x2c3b52, 0x37496a, 0x4a607e, 0x67809b, 0x262b36, 0x1f2126];
const cloths = [0x1f2126, 0x3b3a38, 0x6e6353, 0x8d7f67, 0x4a5146, 0x2a3140];
const bags = [0x24272c, 0x33404f, 0x4d5257, 0x5b3a34, 0x4e5a45, 0x6d5a45, 0x1d2a3d];
const shoes = [0xe4e1d9, 0xe4e1d9, 0xbfbbb1, 0x2a2b2e, 0x54565a, 0x9a8a74];

/** A face of someone's own: one of the ordinary ones, changed a little. `tone` is 0 for the palest skin to 1 for the darkest. */
export function someFace(seed: number, build: "m" | "f", tone = 0.4, age = 0.1): Face {
  const d = dice(seed * 31 + 7), start = { ...plainFace, ...faces[build][Math.floor(d() * faces[build].length)] }, shake = (v: number) => Math.max(-1.1, Math.min(1.1, v + (d() + d() - 1) * 0.55));
  const roll = d(), stubble = d(), freckled = d();
  return {
    ...start,
    jaw: shake(start.jaw), chin: shake(start.chin), noseWide: shake(start.noseWide), noseLong: shake(start.noseLong), cheek: shake(start.cheek), lips: shake(start.lips), eyes: shake(start.eyes), long: shake(start.long), width: shake(start.width), brow: shake(start.brow),
    age,
    stubble: build === "m" && stubble < 0.6 ? 0.12 + stubble * 0.75 : 0,
    freckles: tone < 0.3 && freckled < 0.35 ? 0.3 + freckled * 1.6 : 0,
    iris: tone > 0.5 ? (roll < 0.75 ? 0 : 1) : tone > 0.3 ? (roll < 0.4 ? 0 : roll < 0.85 ? 1 : 2) : Math.floor(1 + roll * 4.99),
    smile: d() < 0.4 ? 0.35 + d() * 0.6 : -0.1 + d() * 0.25,
  };
}

/** A made-up student. The same seed always gives the same person. `fan` dresses them in black and gold more often. */
export function someone(seed: number, { bag = true, fan = false } = {}): Look {
  const d = dice(seed), pick = <T>(list: readonly T[]) => list[Math.floor(d() * list.length)];
  const build = d() < 0.5 ? "m" : "f", tone = Math.pow(d(), 1.25);
  const skin = skins[Math.min(7, Math.floor(tone * 8))], dark = tone > 0.55;
  // Mostly students, and some who teach them. Crowds at a game are older.
  const old = dice(seed * 13 + 3)(), grown = old > (fan ? 0.55 : 0.88), age = grown ? 0.35 + (((old * 97) % 1) * 0.65) : old * 0.16;
  const hair = dark || d() < 0.35 ? hairs[Math.floor(d() * 3)] : pick(hairs);
  const wears: Wearable[] = [];
  const style = d();
  if (build === "m") wears.push(style < 0.3 ? "short" : style < 0.54 ? "neat" : style < 0.68 ? "buzz" : style < 0.86 ? "curls" : style < 0.9 ? "wavy" : dark ? (style < 0.96 ? "afro" : "braids") : "short");
  else wears.push(style < 0.22 ? "long" : style < 0.4 ? "wavy" : style < 0.54 ? "bob" : style < 0.68 ? "bun" : style < 0.82 ? "tail" : style < 0.91 ? "curls" : dark && style < 0.96 ? "afro" : "braids");
  const hat = d();
  if (hat < 0.09) wears.push("cap");
  else if (hat < 0.14) wears.push("beanie");
  const extra = dice(seed * 17 + 11);
  if (extra() < 0.2 + age * 0.3) wears.push("glasses");
  if (build === "m" && extra() < 0.1 + age * 0.25) wears.push("beard");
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
    full: -0.006 + Math.pow(d(), 2) * 0.026 + (grown ? age * 0.008 : 0),
    wears: wearing(...wears),
    skin, hair, brow: dark || hair < 0x4a3122 ? 1 : 0.55,
    top: gold ? pick([0x1b1c1f, 0x222326, 0x2b2c2f, 0xc79c3e, 0xc9ab62, 0xcdb57a, 0x8f9194, 0xdedbd2, 0xdedbd2]) : pick(tops),
    pattern: upper === "tee" || upper === "sweater" ? (m < 0.09 ? 1 : m < 0.17 ? 3 : 0) : upper === "jacket" && m < 0.2 ? 2 : 0,
    trim: pick(tops),
    bottom: denim ? pick(jeans) : pick(cloths),
    denim,
    shoe: pick(shoes),
    bag: pick(bags),
    face: someFace(seed, build, tone, age),
  };
}

/** The player: black jacket over a gold hoodie, dark jeans, charcoal pack. */
export const player: Look = {
  build: "m", tall: 1, full: 0, wears: 0, skin: 0xc58f6c, hair: 0x33231a, brow: 0.9, top: 0x232427, pattern: 4, trim: 0xc39a3c, bottom: 0x33435a, denim: 1, shoe: 0xe6e3dc, bag: 0x34373c,
  face: { ...plainFace, ...faces.m[1], long: 0.3, jaw: 0, width: 0, stubble: 0.3, iris: 2, smile: 0.1 },
};
