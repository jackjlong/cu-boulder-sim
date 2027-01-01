import { S as base } from "../../leeds/interior/plan.ts";
import type { Skin } from "../skins.ts";
import type { GridBox } from "../surface.ts";

// The Center for Community, second floor: the level of the north plaza.
//
// Plan: the architects' second-floor plan, published with the building (ArchDaily 153447, Centerbrook with Davis Partnership).
// It was read at 0.25 m a pixel and laid over the surveyed outline in halls/c4c.ts: the three north doors fix x, and the north and
// south walls fix z. Walls are good to about 0.4 m.
// Heights: the storeys, the core roof at 10.95 and the raised roofs come from the 2020 laser scan. Photograph C4C_Atrium_2929, scaled
// by the width of the room, puts the floor above and the arches within 0.2 m of them.
// Finishes: the architects' photographs of 2010 to 2013. What has changed since is not known.
// GUESS marks what neither shows. The evidence is listed in docs/MAIN_CAMPUS_REFERENCES.md.

/** The floor, level with the plaza at the north door. */
export const Y = -2.47;
/** Middle of the entrance, the rotunda and the atrium. */
export const X = 502.5;
/** The three pairs of doors, as in halls/c4c.ts. */
export const entry = [499.5, 502.5, 505.5] as const;
/** Clear width of each pair. */
export const CLEAR = 1.46;
/** Underside of the ordinary ceiling, below the next floor at about 2.35. */
export const TOP = 1.05;

/** Outer face of the north wall, its inner face, and the inner doors. */
export const NORTH = 447.05, HALL_N = 447.42, INNER = 451.2;
export const HALL_W = 490.35, HALL_E = 514.85, HALL_S = 461.5;
/** The rotunda: half a drum on the plan, and a straight back with the doors of the dining center. */
export const DRUM = { r: 4.3, z: 461.2, back: 464.1, top: 13.6 } as const;
/** The passage from those doors to the atrium. */
export const PASS = { w: 500, e: 505.25, s: 466.5 } as const;
export const ATRIUM = { w: 498.1, e: 506.9, n: 466.5, s: 480.3, lift: 470.45, back: 482.1, flat: 10.6, eave: 14.1, ridge: 15.7 } as const;
/** Bays of the side walls. The middle one is open on both sides. */
export const bays = [[466.5, 471.1], [471.1, 475.5], [475.5, 480.3]] as const;
/** How thick the walls round the atrium are. */
export const THICK = 0.4;
/** The dining level round the atrium. Its east wall is the pent wall of the east court. */
export const MARKET = { w: 492.9, e: 528.6, n: 470.45, s: 487.6, nook: 516, far: 465.3, face: 528.95 } as const;
/** Windows on the east court, as in halls/c4c.ts: three arches and a narrow light at each end. */
export const court = { arches: [472.75, 475.85, 478.95], w: 1.72, sill: -2.35, apex: 0.6, lights: [470.25, 481.45], lw: 0.76, lh: 1.95 } as const;
/** The two floors of rooms behind the atrium's windows: where they start and end behind the wall face, and each floor and ceiling.
 * The depth is a GUESS. They are seen through glass and cannot be entered. */
export const gallery = { near: 0.26, deep: 1.7, floors: [[2.4, 5.5], [7, 8.75]] } as const;
/** The two groups of clerestory lights in the south gable of the atrium. */
export const clerestory = { at: [500.3, 504.7], w: 3.5, sill: 11.45, head: 13.55 } as const;
/** The stair down to the first floor. It is roped off, because the floor below is not built. */
export const STAIR = { w: 509.7, e: 514.6, n: 456, s: 458.9, deep: 2.7 } as const;

export const grid: GridBox = { min: [489.6, -3.2, 446], cells: [57, 28, 61], step: 0.7 };

export const S = {
  ...base,
  /** White panels between timber battens. */
  panel: { color: 0xe9e7df, rough: 0.7 },
  timber: { color: 0xc98a3c, wood: -0.45, rough: 0.45 },
  timberLevel: { color: 0xc98a3c, wood: 0.45, rough: 0.45 },
  wainscot: { color: 0xa9622b, wood: -0.5, joint: [0.62, 9, 0.008], seam: 0.6, rough: 0.45 },
  soffit: { color: 0xeccb86, rough: 0.8 },
  marl: { color: 0x82705f, joint: [0.91, 0.455, 0.004, 0.5], seam: 0.7, vary: 0.09, fiber: 0.35, rough: 0.3, polish: 0.07 },
  inlay: { color: 0xc56a35, fiber: 0.2, rough: 0.35 },
  paver: { color: 0xa39a8e, joint: [0.91, 0.23, 0.005, 0.5], seam: 0.62, vary: 0.12, fiber: 0.15, rough: 0.35, polish: 0.05 },
  carpet: { color: 0x3f4a3a, fiber: 1.3, rough: 1 },
  bronze: { color: 0x5b5045, metal: 0.45, rough: 0.42 },
  iron: { color: 0x1c1a1a, rough: 0.55, metal: 0.3 },
  galleryOrange: { color: 0xb9562a, rough: 0.8, glow: 0.1 },
  galleryCream: { color: 0xd9cda6, glow: 0.12 },
  galleryCeiling: { color: 0xd6d1c2, joint: [0.61, 0.61, 0.015], seam: 0.7, glow: 0.16 },
  galleryFloor: { color: 0x4c4a40, fiber: 0.8, rough: 1, glow: 0.04 },
  office: { color: 0x8a6846, rough: 0.6, glow: 0.05 },
  branch: { color: 0xa9c4bb, rough: 0.35, glow: 0.1 },
  sky: { color: 0xdfe8f2, glow: 0.75, sky: true },
  lilac: { color: 0xa38be6, glow: 0.62 },
  amberLamp: { color: 0xffd873, glow: 0.8 },
  amber: { color: 0xd99a2c, joint: [0.6, 2.8, 0.004], seam: 0.8, rough: 0.35 },
  amberGlow: { color: 0xffc23c, glow: 1.1 },
  lime: { color: 0x9aba2c, rough: 0.7 },
  tiles: { color: 0x949181, joint: [0.61, 0.61, 0.02], seam: 0.45, vary: 0.34, fiber: 0.25, rough: 0.95 },
  tileRose: { color: 0x94766a, fiber: 0.3, rough: 0.95 },
  tileSage: { color: 0x99935a, fiber: 0.3, rough: 0.95 },
  tileGrey: { color: 0x85868a, fiber: 0.3, rough: 0.95 },
  butter: { color: 0xeadfbd },
  brown: { color: 0x4a3128 },
  mosaic: { color: 0x9c9a62, joint: [0.075, 0.022, 0.003, 0.5], seam: 0.5, vary: 0.4, rough: 0.25, polish: 0.04 },
  silver: { color: 0xa9aba6, joint: [0.12, 0.05, 0.012, 0.5], seam: 0.45, vary: 0.5, rough: 0.35, metal: 0.4 },
  blueGlow: { color: 0x43a7e0, glow: 0.7 },
  wave: { color: 0x3f7fb8, joint: [0.05, 0.05, 0.012, 0.5], seam: 1.25, rough: 0.5 },
  waveLilac: { color: 0xa48fd2, joint: [0.08, 0.08, 0.02, 0.5], seam: 1.2, rough: 0.5 },
  disc: { color: 0xe6d8bd, wood: 0.12, rough: 0.6 },
  aqua: { color: 0x7fc0c6, rough: 0.5 },
  tealGlow: { color: 0x37b9a8, rough: 0.5, glow: 0.12 },
  red: { color: 0xb3281e, rough: 0.3 },
  urn: { color: 0x85796a, fiber: 0.5, rough: 0.95 },
  ivy: { color: 0x24391d, rough: 0.9 },
  ivyLight: { color: 0x6f9348, rough: 0.7 },
  charcoal: { color: 0x25272b, rough: 0.5 },
  yellowTile: { color: 0xe6b41c, joint: [0.1, 0.3, 0.004], seam: 0.78, rough: 0.3, glow: 0.04 },
  brick: { color: 0x8b4a36, joint: [0.2, 0.068, 0.01, 0.5], seam: 1.35, vary: 0.2, rough: 0.9 },
  ringBlue: { color: 0x7389b8, rough: 0.55 },
  stalk: { color: 0x8d6a38, rough: 0.6 },
  salad: { color: 0x5f8f2c, vary: 0.4, joint: [0.06, 0.06, 0.004, 0.5], rough: 0.8 },
} satisfies Record<string, Skin>;
