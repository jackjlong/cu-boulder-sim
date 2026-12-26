import { Vector3 } from "three";

/**
 * One look for the whole campus: painterly Boulder, late afternoon.
 *
 * Every shared color, light and distance lives here. Builders may still mix
 * their own tints, but `applyLook` pulls each one toward its palette family
 * before the first frame. This file has no shader code. src/atmosphere.ts turns
 * these numbers into sky, haze and tone, and src/surfaces.ts into materials.
 */
export const palette = {
  sandstone: 0xb28d75,
  brick: 0x8e4232,
  limestone: 0xd8ceb8,
  concrete: 0xbba18a,
  tile: 0xa46351,
  bark: 0x86684f,
  path: 0xc9c0ae,
  asphalt: 0x5e6468,
  grass: 0x68813c,
  dryGrass: 0x8ca46d,
  leaf: 0x4e7037,
  pine: 0x3b5847,
  shade: 0x5c6c93,
  gold: 0xcfb87c,
  /** The darkest value in the world. Frames, doors and iron, never black. */
  ink: 0x2e3138,
  glass: 0x43566c,
  water: 0x3f8a94,
} as const;

export const sky = {
  zenith: 0x3b7ec4,
  middle: 0x7fb4e3,
  /** Shared by the lowest sky and by the haze, so distance ends in the sky. */
  horizon: 0xcbdaec,
  glow: 0xffe2b8,
  cloud: 0xfff5e6,
  cloudShade: 0xb3bfdc,
} as const;

export const light = {
  sun: 0xffeed3,
  sunIntensity: 3,
  /** Open shade is skylight: blue-violet above, warm bounce from below. */
  skyFill: 0xb7c8e6,
  groundFill: 0xcdb89c,
  fillIntensity: 1.3,
  exposure: 1,
  environment: 0.16,
} as const;

/** Low in the west-southwest, the same for the light, the sky and the water. */
export const sunOffset = new Vector3(-120, 70, 53);

export const air = {
  /** Haze per metre. */
  density: 1 / 4200,
  /** Haze separates layers and never erases them. */
  most: 0.86,
} as const;

/** How far each kind of thing is drawn, in metres. Mountains have no limit. */
export const massingReach = (mobile: boolean) => (mobile ? 1700 : 3000);
