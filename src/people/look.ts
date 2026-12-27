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
  /** 0 plain, 1 stripes, 2 checks, 3 a pale lower half, 4 gold bands, 5 varsity number. */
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
const hairs = [0x1b1512, 0x241a14, 0x35241a, 0x4a3122, 0x684730, 0x8d683f, 0xb08c58, 0x7a3f28, 0x503a31, 0x91634e, 0xc5a578, 0x382b29];
// Trim is also the cap, beanie or shirt under an open jacket.
const ink = 0x202126, cream = 0xf2ebdb, gold = 0xcfb87c, navy = 0x23334e;
const ash = 0xbabbb9, pine = 0x254c42, wine = 0x743443, stone = 0xb5a488;
const darkWash = [0x26364b, 0x405875, 0x343539], fadedWash = [0x597695, 0x819bb2, 0x626468];
const basics = [
  { top: ink, trim: ash, cloth: 0x686f59, bag: 0x474942, washes: fadedWash },
  { top: cream, trim: pine, cloth: 0x555c43, bag: 0x78543c, washes: darkWash },
  { top: navy, trim: cream, cloth: stone, bag: 0x464d56, washes: fadedWash },
  { top: ash, trim: wine, cloth: ink, bag: navy, washes: darkWash },
];
const layers = [
  ...basics,
  { top: wine, trim: cream, cloth: ink, bag: 0x493338, washes: fadedWash },
  { top: pine, trim: 0xe3d2ac, cloth: stone, bag: 0x394338, washes: fadedWash },
  { top: 0x85583a, trim: cream, cloth: 0x363732, bag: ink, washes: darkWash },
  { top: 0x596b79, trim: ash, cloth: 0x453d37, bag: navy, washes: darkWash },
  { top: 0x686e50, trim: cream, cloth: ink, bag: 0x51392b, washes: fadedWash },
];
const casual = [
  ...basics,
  { top: 0x8daac6, trim: cream, cloth: navy, bag: 0x374559, washes: darkWash },
  { top: 0xb95c3e, trim: 0xffdeb3, cloth: 0x433932, bag: ink, washes: fadedWash },
  { top: 0xc6b3d6, trim: 0x493955, cloth: ink, bag: 0x52465d, washes: darkWash },
  { top: 0x95aa91, trim: pine, cloth: 0x41453e, bag: pine, washes: darkWash },
  { top: 0xcd9391, trim: wine, cloth: 0x493338, bag: ink, washes: darkWash },
];
const buffs = [
  { top: ink, trim: gold, cloth: 0x454548, bag: ink, washes: fadedWash },
  { top: gold, trim: ink, cloth: ink, bag: ink, washes: darkWash },
  { top: 0x26262a, trim: 0xe2bf65, cloth: stone, bag: 0x393736, washes: fadedWash },
];
const track = [
  { top: 0x207b78, trim: cream, cloth: ink },
  { top: 0xef7157, trim: navy, cloth: navy },
  { top: ink, trim: 0xd4ed74, cloth: 0x34373b },
  { top: 0xc4dbed, trim: navy, cloth: navy },
  { top: 0x594061, trim: 0xdcc8e4, cloth: ink },
  { top: 0xe3e4dd, trim: pine, cloth: 0x344841 },
].map(colors => ({ ...colors, bag: ink, washes: darkWash }));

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
export function someone(seed: number, { bag = true, fan = false, runner = false } = {}): Look {
  const d = dice(seed), pick = <T>(list: readonly T[]) => list[Math.floor(d() * list.length)];
  const build = d() < 0.5 ? "m" : "f", tone = Math.pow(d(), 1.25);
  const skin = skins[Math.min(7, Math.floor(tone * 8))], dark = tone > 0.55;
  // Mostly students, and some who teach them. Crowds at a game are older.
  const old = dice(seed * 13 + 3)(), grown = old > (fan ? 0.55 : 0.88), age = grown ? 0.35 + (((old * 97) % 1) * 0.65) : old * 0.16;
  const natural = dark || d() < 0.35 ? hairs[Math.floor(d() * 4)] : pick(hairs);
  const wears: Wearable[] = [];
  const style = d();
  if (build === "m") wears.push(style < 0.3 ? "short" : style < 0.54 ? "neat" : style < 0.68 ? "buzz" : style < 0.86 ? "curls" : style < 0.9 ? "wavy" : dark ? (style < 0.96 ? "afro" : "braids") : "short");
  else wears.push(style < 0.22 ? "long" : style < 0.4 ? "wavy" : style < 0.54 ? "bob" : style < 0.68 ? "bun" : style < 0.82 ? "tail" : style < 0.91 ? "curls" : dark && style < 0.96 ? "afro" : "braids");
  const hat = d();
  if (hat < (runner ? 0.28 : 0.15)) wears.push("cap");
  else if (!runner && hat < 0.25) wears.push("beanie");
  const extra = dice(seed * 17 + 11);
  if (extra() < 0.2 + age * 0.3) wears.push("glasses");
  if (build === "m" && extra() < 0.1 + age * 0.25) wears.push("beard");
  const hair = age > 0.6 && extra() < age - 0.35 ? (age > 0.85 ? 0xaaa59b : 0x685f56) : natural;
  const tall = (build === "m" ? 1.012 : 0.945) + (d() + d() + d() - 1.5) * 0.055;
  const full = -0.006 + Math.pow(d(), 2) * 0.026 + (grown ? age * 0.008 : 0);
  const school = d() < (fan ? 0.78 : 0.18);
  const palette = d();
  const kind = d();
  const upper: Wearable = runner ? "tee" : kind < 0.32 ? "hoodie" : kind < 0.57 ? "jacket" : kind < 0.8 ? "tee" : "sweater";
  const wardrobe = school ? buffs : runner ? track : upper === "jacket" || upper === "sweater" ? layers : casual;
  const colors = wardrobe[Math.floor(palette * wardrobe.length)];
  wears.push(upper);
  if (upper === "hoodie") wears.push("hood");
  if (upper === "jacket") wears.push("collar");

  // Roomier jeans under layers, shorts or leggings with athletic tops.
  const fit = d();
  const lower: Wearable = runner ? (build === "m" || fit < 0.74 ? "shorts" : "slim")
    : upper === "tee" && fit < 0.48 ? "shorts"
    : upper === "hoodie" && fit < 0.2 ? "shorts"
    : build === "f" && fit > 0.65 ? "slim" : "jeans";
  wears.push(lower);
  const denim = lower === "jeans" && d() < (upper === "hoodie" ? 0.42 : 0.78) ? 1 : 0;
  const carry = d();
  const tote = bag && !runner && carry < (upper === "sweater" ? 0.3 : 0.12);
  if (tote) wears.push("tote");
  else if (bag && !runner && carry < 0.76) wears.push("pack");
  const m = d();
  const pattern = school && (upper === "tee" || upper === "sweater") && m > 0.52 ? 5
    : runner ? (m < 0.3 ? 3 : 0) : upper === "jacket" ? (m < 0.25 ? 2 : 0)
    : upper === "hoodie" ? (m < 0.16 ? 3 : 0) : m < 0.18 ? 1 : m < 0.28 ? 3 : 0;
  // Leggings and gym shorts stay dark even with a khaki or olive trouser palette.
  const athletic = lower === "slim" || (lower === "shorts" && upper === "hoodie");
  const bottom = denim ? pick(colors.washes)
    : athletic && !runner ? pick([ink, 0x38393e, navy]) : colors.cloth;
  return {
    build, tall, full,
    wears: wearing(...wears),
    skin, hair, brow: dark || natural < 0x4a3122 ? 1 : 0.55,
    top: colors.top, trim: colors.trim, pattern,
    bottom, denim,
    shoe: runner ? pick([cream, colors.trim, 0xd6d9dd]) : pick([cream, 0xe3e1db, ink, 0x999893, colors.trim]),
    bag: tote ? pick([0xdecfb3, 0xe8e2d5, 0x92856e]) : pick([colors.bag, colors.bag, ink]),
    face: someFace(seed, build, tone, age),
  };
}

/** The player: black varsity jacket, dark jeans, charcoal pack. */
export const player: Look = {
  build: "m", tall: 1, full: 0, wears: wearing("short", "jacket", "collar", "jeans", "pack"), skin: 0xc58f6c, hair: 0x33231a, brow: 0.9, top: 0x232427, pattern: 4, trim: 0xc39a3c, bottom: 0x33435a, denim: 1, shoe: 0xe6e3dc, bag: 0x34373c,
  face: { ...plainFace, ...faces.m[1], long: 0.3, jaw: 0, width: 0, stubble: 0.3, iris: 2, smile: 0.1 },
};
