// Finishes by name. This file is plain data, so halls can be read and tested without a renderer. finishes.ts turns the
// names into materials.

/** Laid blocks with joints: ashlar, brick, slates or shingles. Sizes in metres, colours in linear reflectance. */
export type Blocks = {
  kind: "blocks";
  high: number;
  long: number;
  /** Colours a block can take, and how often. */
  mix: readonly { color: readonly [number, number, number]; share: number }[];
  joint: readonly [number, number, number];
  /** Joint width. */
  gap: number;
  /** 0 for sawn stone or brick, 1 for a rough split face. */
  rough: number;
  /** Change in tone from block to block, 0 to 1. */
  vary: number;
  /** Courses of unequal height, as in old ashlar. */
  broken?: boolean;
};

export const namedFinishes = [
  "sandstone", // Lyons sandstone, the campus wall
  "sandstoneRose", // the cooler Koelbel mix
  "sandstoneThin", // long thin rose slabs with cream ones between, as on halls from about 2000 on
  "limestone",
  "buff", // sawn buff sandstone, warmer than limestone
  "concrete", // smooth
  "boards", // board-marked concrete
  "panels", // dressed red stone slabs
  "brick",
  "redAshlar", // Hale's coursed red sandstone
  "buffAshlar", // rough buff blocks, as in Hale's base
  "buffRock", // the same without joints, for single stones: arches, piers, copings
  "tile", // barrel tile, on roof planes only
  "tileMixed", // the same in many colours, as on Aden, Brackett and Crosman
  "clay", // single ridge and eave tiles
  "clayDark", // the mouth of a tile
  "slate",
  "shingle",
  "gravel", // flat roofs
  "metal", // dark bronze: frames, rails, gutters
  "black",
  "steel",
  "copper",
  "verdigris",
  "wood", // varnished doors
  "boarding", // red-brown stained boards: soffits and porch ceilings
  "whitePaint", // painted wood, off-white
  "glass",
  "glassOffice",
  "dark", // the inside of a vent
] as const;
export type Finish = (typeof namedFinishes)[number] | Blocks;

const keys = new WeakMap<object, string>();
export function keyOf(finish: Finish) {
  if (typeof finish === "string") return finish;
  let key = keys.get(finish);
  if (!key) keys.set(finish, (key = JSON.stringify(finish)));
  return key;
}

export const blocks = (options: Omit<Blocks, "kind">): Blocks => ({ kind: "blocks", ...options });
