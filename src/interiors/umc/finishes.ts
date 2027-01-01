import type { Skin } from "../skins.ts";

// Colors read from public photographs. The dates and links are in docs/research/umc-norlin.md. Joint sizes are guesses.
export const redTile: Skin = { color: 0x8a5545, rough: 0.24, polish: 0.09, joint: [0.61, 0.61, 0.005], seam: 0.62, vary: 0.13, fiber: 0.14 };
export const redStone: Skin = { color: 0x915d4b, rough: 0.38, fiber: 0.2 };
export const honey: Skin = { color: 0xb9813f, wood: -0.35, joint: [1.2, 2.35, 0.01], seam: 0.5, vary: 0.06, rough: 0.5 };
export const honeyRail: Skin = { color: 0xc99a5c, wood: 0.35, rough: 0.42 };
export const ledgestone: Skin = { color: 0xb68a6b, rough: 0.93, joint: [0.52, 0.085, 0.01, 0.5], seam: 0.55, vary: 0.3, fiber: 0.55 };
export const limestone: Skin = { color: 0xd8cdb6, rough: 0.8, fiber: 0.14 };
// PHOTO: umc-grill-ref.jpg, May 2025, before the 2026 work. Warm room light is discounted toward even light.
// ESTIMATE: boards about 12 cm wide, running east and west along the servery.
export const plank: Skin = { color: 0xc4964a, wood: 0.74, joint: [1.18, 0.12, 0.003, 0.41], seam: 0.52, vary: 0.17, rough: 0.36, polish: 0.055 };
// PHOTO: burnt orange soffits and the round column in the same picture.
export const orange: Skin = { color: 0xc45a28, rough: 0.82 };
// PHOTO: lime walls behind the counters. The picture reads more yellow under the warm lamps.
export const lime: Skin = { color: 0xa8b83c, rough: 0.86 };
export const daylight: Skin = { color: 0x93abc4, glow: 0.48, sky: true, fiber: 0.28 };
export const office: Skin = { color: 0x8f8a78, rough: 0.2, glow: 0.1 };
