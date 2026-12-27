import type { Skin } from "../skins.ts";

// Colors read from public photographs. The dates and links are in docs/research/umc-norlin.md. Joint sizes are guesses.
export const redTile: Skin = { color: 0x8a5545, rough: 0.24, polish: 0.09, joint: [0.61, 0.61, 0.005], seam: 0.62, vary: 0.13, fiber: 0.14 };
export const redStone: Skin = { color: 0x915d4b, rough: 0.38, fiber: 0.2 };
export const honey: Skin = { color: 0xb9813f, wood: -0.35, joint: [1.2, 2.35, 0.01], seam: 0.5, vary: 0.06, rough: 0.5 };
export const honeyRail: Skin = { color: 0xc99a5c, wood: 0.35, rough: 0.42 };
export const ledgestone: Skin = { color: 0xb68a6b, rough: 0.93, joint: [0.52, 0.085, 0.01, 0.5], seam: 0.55, vary: 0.3, fiber: 0.55 };
export const limestone: Skin = { color: 0xd8cdb6, rough: 0.8, fiber: 0.14 };
export const plank: Skin = { color: 0xb5703f, wood: 0.6, joint: [1.2, 0.18, 0.003, 0.37], seam: 0.6, vary: 0.14, rough: 0.42 };
export const orange: Skin = { color: 0xb8552a, rough: 0.85 };
export const lime: Skin = { color: 0x9da83e, rough: 0.88 };
export const daylight: Skin = { color: 0x93abc4, glow: 0.48, fiber: 0.28 };
export const office: Skin = { color: 0x8f8a78, rough: 0.2, glow: 0.1 };
