/**
 * The campus palette. Builders may still mix their own tints, but `applyLook`
 * pulls each one toward its palette family before the first frame.
 *
 * Sun, sky, haze, tone and the measured colors of stone, tile, glass and
 * ground are in src/surfaces/.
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

/** How far each kind of thing is drawn, in metres. Mountains have no limit. */
export const massingReach = 3000;
