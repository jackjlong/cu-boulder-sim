import { someFace, type Look } from "./look.ts";
import { wearing, type Wearable } from "./pieces.ts";

// What a player looks like, as one number for each choice below: its place in the list. Players in a room send one another
// these numbers, so keep the order. New colours and clothes go at the end of their list.

const colors = [0x18191d, 0xf5eee0, 0xe1bb68, 0x6b8caf, 0x35466a, 0x576444, 0x8e292d, 0xd288a3, 0x9f8dbd, 0x774938, 0x586784, 0x36363c, 0xa85941, 0x627d99];
const cuts = ["short", "neat", "buzz", "curls", "afro", "long", "wavy", "bob", "bun", "tail", "braids"] as const;
const choices = {
  frame: ["broad", "narrow"],
  face: ["01", "02", "03", "04", "05", "06"],
  skin: [0xf1ceaf, 0xdfb08e, 0xc68c66, 0xa46948, 0x77482e, 0x533324],
  cut: cuts,
  hair: [0x1b1512, 0x40271c, 0x775033, 0xab7747, 0xdbb477, 0x8c392a],
  eyes: ["natural", "espresso", "brown", "hazel", "green", "gray", "blue"],
  freckles: ["natural", "none", "light", "full"],
  facialHair: ["natural", "clean shave", "stubble", "beard"],
  top: ["varsity tee", "T-shirt", "hoodie", "jacket", "crewneck"],
  shirt: colors,
  fit: ["shorts", "jeans", "slim pants"],
  pants: colors,
  shoes: colors,
  headwear: ["none", "cap", "beanie"],
  carry: ["none", "backpack", "tote"],
  glasses: ["off", "on"],
};
type Key = keyof typeof choices;
type Style = Record<Key, number>;
const order = Object.keys(choices) as Key[];

function outfit(s: Style): Look {
  const build = s.frame ? "f" : "m";
  const gear: Wearable[] = [
    cuts[s.cut],
    (["tee", "tee", "hoodie", "jacket", "sweater"] as const)[s.top],
    (["shorts", "jeans", "slim"] as const)[s.fit],
  ];
  if (s.top === 2) gear.push("hood");
  if (s.top === 3) gear.push("collar");
  if (s.headwear) gear.push(s.headwear === 1 ? "cap" : "beanie");
  if (s.carry) gear.push(s.carry === 1 ? "pack" : "tote");
  if (s.glasses) gear.push("glasses");
  if (s.facialHair === 3) gear.push("beard");
  const face = someFace(s.face * 173 + 31, build, s.skin / 5, 0.08);
  if (s.eyes) face.iris = s.eyes - 1;
  if (s.freckles) face.freckles = [0, 0, 0.4, 0.95][s.freckles];
  if (s.facialHair) face.stubble = s.facialHair === 2 ? 0.85 : 0;
  return {
    build,
    wears: wearing(...gear),
    tall: 1,
    full: s.frame ? 0 : 0.009,
    skin: choices.skin[s.skin],
    hair: choices.hair[s.hair],
    brow: s.hair > 2 ? 0.65 : 1,
    face,
    top: colors[s.shirt],
    trim: s.shirt === 0 ? 0xe2b763 : 0x202125,
    pattern: [5, 0, 0, 4, 0][s.top],
    bottom: colors[s.pants],
    denim: Number(s.fit === 1),
    shoe: colors[s.shoes],
    bag: 0x28272a,
  };
}

/** Campus casual, which every player wears. */
const casual: Style = {
  frame: 0, face: 0, skin: 1, cut: 3, hair: 1, eyes: 0, freckles: 0, facialHair: 0,
  top: 1, shirt: 10, fit: 0, pants: 11, shoes: 1, headwear: 0, carry: 0, glasses: 0,
};
export const player = outfit(casual);
/** The player's own numbers, in the order above. Other players are sent this. */
export const wornStyle = order.map((key) => casual[key]);
/** What somebody who sent such a list looks like. A choice that this page does not know is left at the first one. */
export const lookOf = (list: number[]) => outfit(Object.fromEntries(order.map((key, i) => [key, list[i] in choices[key] ? list[i] : 0])) as Style);
