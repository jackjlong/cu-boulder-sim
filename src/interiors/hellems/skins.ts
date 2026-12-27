import type { Skin } from "../skins.ts";

// Colors judged from the photographs of 2025 and 2026.
export const H = {
  plaster: { color: 0xe6e1d4 },
  slab: { color: 0xdedacf, rough: 0.95, fiber: 0.15 },
  concrete: { color: 0xbab8b0, rough: 0.9, fiber: 0.55, vary: 0.05, joint: [3.1, 0.31, 0.004], seam: 0.86 },
  oak: { color: 0xc99a63, wood: 0.55, joint: [1.35, 0.057, 0.0016, 0.41], seam: 0.62, vary: 0.13, rough: 0.34, polish: 0.05 },
  border: { color: 0xc08f57, wood: 0.6, joint: [2.2, 0.075, 0.002, 0.5], seam: 0.62, vary: 0.08, rough: 0.34, polish: 0.05 },
  terrazzo: { color: 0xc4beb2, fiber: 0.75, rough: 0.2, polish: 0.075, joint: [1.5, 1.5, 0.004], seam: 0.75 },
  terrazzoDark: { color: 0x8b8985, fiber: 0.8, rough: 0.22, polish: 0.07 },
  stone: { color: 0xcbbfa9, rough: 0.8, fiber: 0.18 },
  walnut: { color: 0x74432a, wood: -0.5, rough: 0.48 },
  walnutDark: { color: 0x4b2a1b, wood: -0.4, rough: 0.6 },
  top: { color: 0xded9cc, fiber: 0.12, rough: 0.3 },
  shutter: { color: 0x9c9b95, metal: 0.5, rough: 0.42, joint: [9, 0.05, 0.012], seam: 0.5 },
  black: { color: 0x17181a, rough: 0.45, metal: 0.3 },
  navy: { color: 0x1b2530, rough: 0.4, metal: 0.35 },
  steel: { color: 0xdad8d0, rough: 0.5 },
  deck: { color: 0xa9602f, wood: 0.6, joint: [2.6, 0.14, 0.004, 0.37], seam: 0.45, vary: 0.16, rough: 0.6 },
  purlin: { color: 0x8a4a24, wood: 0.5, rough: 0.6 },
  porcelain: { color: 0xf3efe6, rough: 0.4 },
  thread: { color: 0xb9b7b0, rough: 0.5 },
  rug: { color: 0xb3b2a8, fiber: 1.3, vary: 0.16, joint: [0.42, 0.06, 0.02, 0.37], seam: 0.86, rough: 1 },
  hide: { color: 0x4a312b, rough: 0.5, fiber: 0.12 },
  moss: { color: 0x35412b, rough: 1, fiber: 0.7 },
  tableTop: { color: 0xc9a273, wood: 0.35, rough: 0.42 },
  shell: { color: 0xd2c19f, wood: 0.25, rough: 0.5 },
  rose: { color: 0x9b6a66, fiber: 0.45, rough: 0.95 },
  sage: { color: 0x76877a, fiber: 0.45, rough: 0.95 },
  /** Milk glass. At 1.15 it burned out to a flat white disc. This level is a guess until it is seen in a render. */
  globe: { color: 0xfff1da, glow: 0.7, rough: 0.35 },
  skirt: { color: 0x7f7a70, rough: 0.6 },
  /** Glass in front of rooms that are not built. */
  shut: { color: 0x39444a, rough: 0.14, polish: 0.25 },
} satisfies Record<string, Skin>;
