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
  /**
   * What is not laid in courses of blocks: "lapped" boards or shingles, whose lower edge stands out over the course below, a
   * "coat" of paint or plaster, round "fieldstone", or "enamel" on metal. The makers below fill in the rest, so a hall file
   * need not.
   */
  lay?: "lapped" | "coat" | "fieldstone" | "enamel";
  /** Thickness of the lower edge of a lapped piece, and how unevenly the edges are cut, in metres. */
  butt?: number;
  ragged?: number;
  /** Gloss, from 0 for a mirror to 1 for chalk. */
  sheen?: number;
  /** Grain in the tone and in the relief, and the size of its picture in metres. */
  grain?: number;
  relief?: number;
  grainWide?: number;
  grainHigh?: number;
  /** How far the tone wanders over a few metres, how much paler the worn edges are, and how unevenly the pieces lie. */
  drift?: number;
  worn?: number;
  warp?: number;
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
  "tileQuiet", // the same, duller and more even, for houses on University Hill
  "clay", // single ridge and eave tiles
  "clayDark", // the mouth of a tile
  "slate",
  "shingle",
  "asphalt", // asphalt roof shingles, weathered grey-brown. asphaltShingles(colour) for another
  "gravel", // flat roofs
  "metal", // dark bronze: frames, rails, gutters
  "black",
  "paintedRail", // black gloss paint on iron: handrails, balustrades, fire stairs. paintedRail(colour) for another
  "steel",
  "copper",
  "verdigris",
  "wood", // varnished doors
  "boarding", // red-brown stained boards: soffits and porch ceilings
  "whitePaint", // painted wood, off-white
  "fieldstone", // round stones in mortar, as in the base of Sigma Nu. fieldstone({ ... }) for another mix
  "clapboard", // painted lap siding, white. clapboard(colour) for another
  "wallShingles", // painted cedar shingles, white. wallShingles(colour) for another
  "stucco", // plaster, off-white. stucco(colour) for another
  "paintedWood", // trim in satin paint, bright white. paintedWood(colour) for another
  "glass",
  "glassHome", // the same with bedrooms, curtains and blinds behind it. Painted sashes with `hung` get it by themselves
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

/** Blocks the size of a brick in even courses. Whatever `rough` says, a brick has a flat face, sharp edges and mortar a little behind it. */
export const isBrick = (o: Blocks) => !o.lay && !o.broken && o.gap > 0 && o.high >= 0.05 && o.high <= 0.09 && o.long <= 0.32;

export const blocks = (options: Omit<Blocks, "kind">): Blocks => ({ kind: "blocks", ...options });

/** A colour as a paint chart shows it on a screen, 0xrrggbb, or red, green and blue in linear reflectance. */
export type Paint = number | readonly [number, number, number];
const linear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
/** Paint reflects about a sixth less than its chart. The palette in src/palette.ts is read the same way. */
export const paintOf = (paint: Paint): readonly [number, number, number] =>
  typeof paint === "number" ? ([16, 8, 0].map((shift) => +(linear(((paint >> shift) & 255) / 255) * 0.85).toFixed(4)) as [number, number, number]) : paint;
const darker = (paint: Paint, by: number) => paintOf(paint).map((v) => +(v * by).toFixed(4)) as [number, number, number];

const WHITE: Paint = [0.72, 0.71, 0.68];
type Wear = { /** 0 for fresh paint, 1 for the usual, 2 for paint long overdue. */ worn?: number };

/** Painted clapboard. `exposure` is the height of a board that shows: 0.10 to 0.15 m on old houses. */
export const clapboard = (paint: Paint = WHITE, { exposure = 0.115, worn = 1 }: Wear & { exposure?: number } = {}) =>
  blocks({
    lay: "lapped", high: exposure, long: 3.4, gap: 0.0016, rough: 0, vary: 0.018, joint: darker(paint, 0.45), mix: [{ color: paintOf(paint), share: 1 }],
    butt: 0.011, sheen: 0.62, grain: 0.05, relief: 0.1, grainWide: 2.4, grainHigh: 0.17, drift: 0.1 * worn, worn: 0.03 * worn, warp: 0.006,
  });

/** Cedar shingles on a wall, painted or stained. Unpainted cedar: `wallShingles(0x8a6d50, { stain: true })`. */
export const wallShingles = (paint: Paint = WHITE, { exposure = 0.13, stain = false, worn = 1 }: Wear & { exposure?: number; stain?: boolean } = {}) =>
  blocks({
    lay: "lapped", high: exposure, long: 0.145, gap: 0.004, rough: 0, vary: stain ? 0.13 : 0.035, joint: darker(paint, stain ? 0.22 : 0.3), mix: [{ color: paintOf(paint), share: 1 }],
    butt: 0.012, ragged: 0.005, sheen: stain ? 0.86 : 0.74, grain: stain ? 0.45 : 0.14, relief: 0.3, grainWide: 0.13, grainHigh: 1.9, drift: 0.14 * worn, worn: 0.06 * worn, warp: 0.05,
  });

/** Sand-finished plaster. `coarse` is 1 for the usual, 2 for pebbledash and 0.3 for smooth plaster. */
export const stucco = (paint: Paint = [0.62, 0.6, 0.55], { coarse = 1, worn = 1 }: Wear & { coarse?: number } = {}) =>
  blocks({
    lay: "coat", high: 30, long: 30, gap: 0, rough: 0.02, vary: 0, joint: darker(paint, 1), mix: [{ color: paintOf(paint), share: 1 }],
    sheen: 0.93, grain: 0.3 * coarse, relief: 0.4 * coarse, grainWide: 0.28, drift: 0.24 * worn,
  });

/** Wood trim in satin paint: casings, cornices, columns, porch posts. */
export const paintedWood = (paint: Paint = [0.78, 0.775, 0.75], { worn = 1 }: Wear = {}) =>
  blocks({
    lay: "coat", high: 30, long: 30, gap: 0, rough: 0.02, vary: 0, joint: darker(paint, 1), mix: [{ color: paintOf(paint), share: 1 }],
    sheen: 0.56, grain: 0.12, relief: 0.08, grainWide: 0.4, drift: 0.09 * worn,
  });

/** Round fieldstones in mortar, without courses. The usual mix is the plum, tan and buff of the Sigma Nu base. `size` is the
 * height of the usual stone in metres, and the longest are twice that. */
export const fieldstone = ({ size = 0.24, gap = 0.028, joint = [0.33, 0.27, 0.215], mix = [
  { color: [0.40, 0.235, 0.165], share: 3 }, { color: [0.31, 0.185, 0.155], share: 3 }, { color: [0.49, 0.345, 0.215], share: 3 }, { color: [0.46, 0.36, 0.28], share: 1 },
] }: Partial<Pick<Blocks, "gap" | "joint" | "mix">> & { size?: number } = {}) =>
  blocks({ lay: "fieldstone", high: size, long: +(size * 1.35).toFixed(3), gap, rough: 1, vary: 0.13, joint, mix });

/** Asphalt roof shingles with mineral grit. The usual grey-brown is a roof some years old. Ridges are capped with the same.
 * One colour gives a pale and a dark tab beside it. `mix` sets the tabs one by one, for a roof of several colours. */
export const asphaltShingles = (paint: Paint = [0.215, 0.185, 0.165], { exposure = 0.143, worn = 1, mix }: Wear & { exposure?: number; mix?: Blocks["mix"] } = {}) => {
  const [r, g, b] = paintOf(paint), tab = (by: number, warm: number, share: number) => ({ color: [r * by * warm, g * by, (b * by) / warm].map((v) => +v.toFixed(4)) as [number, number, number], share });
  return blocks({
    lay: "lapped", high: exposure, long: 0.2, gap: 0.003, rough: 0, vary: 0.08, joint: darker(paint, 0.4), mix: mix ?? [tab(1, 1, 5), tab(1.2, 1.03, 3), tab(0.76, 0.98, 2)],
    butt: 0.006, ragged: 0.0015, sheen: 0.94, grain: 0.55, relief: 0.45, grainWide: 0.33, grainHigh: 0.33, drift: 0.24 * worn, worn: -0.12, warp: 0.02,
  });
};

/** Gloss paint on iron: handrails, balustrades and fire stairs. `sheen` 0.36 suits a grip polished by hands. */
export const paintedRail = (paint: Paint = [0.017, 0.017, 0.019], { sheen = 0.48 }: { sheen?: number } = {}) =>
  blocks({ lay: "enamel", high: 30, long: 30, gap: 0, rough: 0.02, vary: 0, joint: darker(paint, 1), mix: [{ color: paintOf(paint), share: 1 }], sheen });
