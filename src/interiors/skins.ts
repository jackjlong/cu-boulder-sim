/** One surface of a room. All rooms share one shader, and a skin is a row of numbers in it. Patterns are in metres. */
export interface Skin {
  /** Screen color of the real thing in even light. */
  color: number;
  /** 0 is a mirror, 1 is chalk. */
  rough?: number;
  metal?: number;
  /** Joint grid: along, up (on floors: east, north), joint width, and how far every other row is shifted, 0 to 1. */
  joint?: readonly [along: number, up: number, width: number, shift?: number];
  /** Brightness of a joint against the surface. Above 1 it is lighter. */
  seam?: number;
  /** Tiles run north and south. */
  turned?: boolean;
  /** Difference in tone from tile to tile. */
  vary?: number;
  /** Speckle and thread of carpet and cloth. */
  fiber?: number;
  /** Wood figure. Above 0 the grain runs level (on floors: east), below 0 upright (north). */
  wood?: number;
  /** Mirror image of the room, for polished floors. 0.04 is stone with a clean wax. */
  polish?: number;
  /** Own light, for lamps. 1 is white paper in the sun. */
  glow?: number;
  /** The sky behind a window, which goes dark at night. */
  sky?: boolean;
}

/** The rows of the shader's table: color and roughness, joints, texture, light. */
export const ROWS = 4;
export const MOST_SKINS = 96;

export function skinRow({ color, rough = 0.85, metal = 0, joint, seam = 0.6, turned = false, vary = 0, fiber = 0, wood = 0, polish = 0, glow = 0, sky = false }: Skin) {
  const linear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const [r, g, b] = [color >> 16, color >> 8, color].map((v) => linear((v & 255) / 255));
  const [along, up, width, shift = 0] = joint ?? [0, 0, 0];
  return [
    [r, g, b, rough],
    // A negative length marks tiles that run north and south.
    [turned ? -along : along, up, width, shift],
    [fiber, wood, vary, seam],
    [metal, glow, polish, +sky],
  ] as const;
}
