import type { Skin } from "../../interiors/skins.ts";
import { axis, floors } from "../openings.ts";

// Measured levels and lines of the Koelbel and Rustandy buildings, in world metres. x is east, y up, z south.
// "Solved" means fitted to a photo with a camera solve. "Guess" is marked wherever nothing shows the real thing.

/** Floors, from the outside model: library and tables, main floor, offices, faculty offices, and the Rustandy entry. */
export const L1 = floors.one;
export const L2 = floors.two;
export const L3 = floors.three;
export const L4 = floors.four;
export const HALL = floors.rustandy;

/** Middle line of the Koelbel Building, and the middle of the dome. */
export const AXIS = axis;
export const DOME_Z = 355.84;

/** Ordinary rooms are this high. Solved in the entry hall. */
export const CEILING = 2.75;

const cream = 0xe0d6c3;
export const S = {
  // Walls and ceilings
  white: { color: 0xe1e1dc },
  /** The UMC uses this one too. */
  cream: { color: cream, joint: [1.25, 1.22, 0.012], seam: 0.72 },
  /** Atrium panels. Their joints are almost lost in the photos; the clear ones are drawn by `atrium.ts`. */
  panel: { color: cream, joint: [1.25, 1.22, 0.01], seam: 0.93 },
  seam: { color: 0x9c9383, rough: 0.9 },
  creamPlain: { color: cream },
  grey: { color: 0xa3aba4 },
  base: { color: 0x23262a, rough: 0.5 },
  stoneBase: { color: 0x7d7a74, rough: 0.35, fiber: 0.2 },
  ceilingTile: { color: 0xededea, joint: [1.2, 0.6, 0.02], seam: 0.74, rough: 0.95 },
  bigTile: { color: 0xeae9e7, joint: [1.2, 1.2, 0.022], seam: 0.55, rough: 0.95 },
  honey: { color: 0xc08a4c, wood: -0.35, joint: [1.2, 2.4, 0.012], seam: 0.5, rough: 0.5 },
  navy: { color: 0x27476b },
  /** Navy tile under the undergraduate counters, from the 2025 suite photos. */
  navyTile: { color: 0x1c3348, joint: [0.15, 0.075, 0.006, 0.5], seam: 0.55, rough: 0.35 },
  /** Living wall of the graduate suite. Fibre stands in for the moss clumps. */
  moss: { color: 0x3d6a32, fiber: 0.85, rough: 0.95 },
  mossDark: { color: 0x2a4a24, fiber: 0.9, rough: 1 },
  felt: { color: 0x202226, rough: 1, fiber: 0.5 },
  dark: { color: 0x0b0b0c, rough: 1 },
  slatBack: { color: 0x16110d, rough: 1 },
  // Floors
  stone: { color: 0xa59b8c, joint: [0.61, 0.61, 0.005], seam: 0.62, vary: 0.05, fiber: 0.1, rough: 0.2, polish: 0.075 },
  plank: { color: 0x6b6664, joint: [0.61, 0.305, 0.006, 0.5], seam: 1.9, vary: 0.13, fiber: 0.1, rough: 0.24, polish: 0.15 },
  plankTurned: { color: 0x74706c, joint: [0.61, 0.305, 0.005, 0.5], seam: 1.7, turned: true, vary: 0.1, fiber: 0.1, rough: 0.34, polish: 0.045 },
  step: { color: 0x6a6765, fiber: 0.2, rough: 0.4 },
  stepDark: { color: 0x36363a, fiber: 0.3, rough: 0.8 },
  lounge: { color: 0x6b6765, fiber: 1.5, rough: 1 },
  charcoal: { color: 0x4e4b49, joint: [0.61, 0.61, 0.004], seam: 0.72, vary: 0.05, fiber: 0.95, rough: 1 },
  rust: { color: 0x74382a, joint: [0.61, 0.61, 0.004], seam: 0.78, vary: 0.04, fiber: 0.75, rough: 1 },
  path: { color: 0x5f5f60, fiber: 0.6, rough: 1 },
  /** The main stair in the 2025 photo: near black, with pale edges. */
  stairDark: { color: 0x3a3a3c, fiber: 0.8, rough: 1 },
  stairEdge: { color: 0x7f7c76, rough: 0.6 },
  stairCarpet: { color: 0x67625f, fiber: 0.8, rough: 1 },
  libraryCarpet: { color: 0x6a6c6f, joint: [0.61, 0.61, 0.004], seam: 0.75, vary: 0.05, fiber: 1.1, rough: 1 },
  mat: { color: 0x141416, fiber: 0.5, rough: 1 },
  // Wood
  maple: { color: 0xd9a763, wood: 0.3, rough: 0.42 },
  mapleUp: { color: 0xd39b52, wood: -0.35, rough: 0.42 },
  oak: { color: 0xc3905a, wood: 0.8, rough: 0.5 },
  oakUp: { color: 0xbf8c54, wood: -0.8, rough: 0.5 },
  oakDeck: { color: 0xbb8650, wood: 0.75, joint: [1.8, 0.14, 0.003, 0.37], seam: 0.55, vary: 0.09, rough: 0.5 },
  slat: { color: 0x68503a, wood: 0.22, rough: 0.55 },
  walnut: { color: 0x74452a, wood: 0.4, rough: 0.5 },
  paleTop: { color: 0xe8ddc9, wood: 0.12, rough: 0.4 },
  // Metal, plastic and stone
  /** Rails, stringers and plates of the atrium stairs: blue-grey, between the 2007 and 2025 photos. */
  teal: { color: 0x465763, rough: 0.4, metal: 0.2 },
  frameBlack: { color: 0x17181a, rough: 0.42, metal: 0.3 },
  frameWhite: { color: 0xeceae4, rough: 0.5 },
  frameCream: { color: 0xd8cfb4, rough: 0.5 },
  steel: { color: 0xc4c7c9, rough: 0.3, metal: 0.85 },
  rail: { color: 0xc8cbca, rough: 0.45, metal: 0.25 },
  quartz: { color: 0xe9e8e5, fiber: 0.1, rough: 0.25 },
  tableTop: { color: 0xf1f0ec, rough: 0.35 },
  /** Glass over the Rustandy doors. It shows the room again, with a green tint. */
  mirrorGlass: { color: 0x2f454b, rough: 0.12, polish: 0.4 },
  /** Glass of a door in front of a lit room. */
  brightPane: { color: 0x9da097, rough: 0.2 },
  /** A window in the drum of the dome with sky behind it. */
  drumPane: { color: 0x3d6fae, rough: 0.15, glow: 0.35 },
  screen: { color: 0x0c0d10, rough: 0.16 },
  cabinet: { color: 0xe4e4e2, rough: 0.45 },
  grille: { color: 0xb9b2a6, joint: [9, 0.05, 0.018], seam: 0.45, rough: 0.7 },
  bin: { color: 0x3c4146, rough: 0.5 },
  /** White metal slats over a dark duct. */
  louvre: { color: 0xdad9d5, joint: [9, 0.032, 0.013], seam: 0.22, rough: 0.55 },
  /** The same with dark slats, as on the atrium columns. */
  darkLouvre: { color: 0x7d7a75, joint: [9, 0.032, 0.013], seam: 0.4, rough: 0.6 },
  /** Aluminium edge of boards and frames. */
  edge: { color: 0xaeb1b2, rough: 0.4, metal: 0.4 },
  // Cloth and leather
  blue: { color: 0x1f3f63, rough: 0.6 },
  blueCushion: { color: 0x2a5577, fiber: 0.35, rough: 0.95 },
  taupe: { color: 0x6a625e, fiber: 0.35, rough: 0.95 },
  sky: { color: 0x3c8fb8, fiber: 0.2, rough: 0.7 },
  tealHide: { color: 0x1f86a5, rough: 0.55 },
  hide: { color: 0x8d6a4d, rough: 0.5 },
  /** Patterned cloth in blue, grey and white. */
  weave: { color: 0x7f97a8, joint: [0.16, 0.11, 0.03, 0.5], seam: 1.7, vary: 0.45, rough: 0.95 },
  slate: { color: 0x4a5a70, fiber: 0.5, rough: 1 },
  mesh: { color: 0x2c3440, fiber: 0.3, rough: 0.9 },
  greyShell: { color: 0xb4b8b9, rough: 0.55 },
  // Plants
  leaf: { color: 0x4f7a35, rough: 0.6 },
  pot: { color: 0xe6e3dc, rough: 0.6 },
  soil: { color: 0x33271d, rough: 1 },
  // Light
  tube: { color: 0xfff6e6, glow: 2.2 },
  cool: { color: 0xfdfaf2, glow: 1.9 },
  bulb: { color: 0xfff0d6, glow: 2.4 },
  bowl: { color: 0xffe9c4, glow: 1.3 },
  exit: { color: 0x35d07a, glow: 0.9 },
  glass: { color: 0xffffff },
  ink: { color: 0xffffff },
} satisfies Record<string, Skin>;

/** Small letters on a plate, or straight on the wall when `back` is missing. */
export function lettering(lines: readonly string[], { ink = "#f2efe6", back, size = 0.62, weight = 600, align = "center" }: { ink?: string; back?: string; size?: number; weight?: number; align?: CanvasTextAlign } = {}) {
  return (ctx: CanvasRenderingContext2D, wide: number, high: number) => {
    if (back) {
      ctx.fillStyle = back;
      ctx.fillRect(0, 0, wide, high);
    }
    ctx.fillStyle = ink;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    const row = high / lines.length;
    lines.forEach((line, i) => {
      let px = row * size;
      ctx.font = `${weight} ${px}px Helvetica, Arial, sans-serif`;
      const room = wide * 0.92;
      const need = ctx.measureText(line).width;
      if (need > room) ctx.font = `${weight} ${(px *= room / need)}px Helvetica, Arial, sans-serif`;
      ctx.fillText(line, align === "left" ? wide * 0.05 : wide / 2, row * (i + 0.53));
    });
  };
}

/** Repeatable numbers from 0 to 1. */
const dice = (seed: number) => {
  let s = seed * 7919 + 13;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};

/** The Flatirons in flat colors, inside a white mount. */
export const print = (seed: number) => (ctx: CanvasRenderingContext2D, wide: number, high: number) => {
  const random = dice(seed + 1);
  for (let i = 0; i < 4; i++) random();
  const [sky, far, slab, shade, field] = [
    ["#cfdce2", "#9db0bb", "#a3745f", "#7d5747", "#6f7a5a"],
    ["#eadcc0", "#c0a997", "#8d6657", "#664a44", "#8b8059"],
    ["#28486a", "#1f3a57", "#7d8fa0", "#4b6076", "#16293e"],
    ["#e6e4dc", "#b8bdb9", "#5f6f72", "#434f53", "#a89a6c"],
  ][seed % 4];
  ctx.fillStyle = "#f3f1ea";
  ctx.fillRect(0, 0, wide, high);
  const m = high * 0.09;
  const [w, h] = [wide - 2 * m, high - 2 * m];
  ctx.beginPath();
  ctx.rect(m, m, w, h);
  ctx.clip();
  const shape = (color: string, points: number[][]) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(m + x * w, m + y * h);
    ctx.fill();
  };
  shape(sky, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  shape(far, [[0, 0.62], [0.2, 0.42], [0.42, 0.55], [0.7, 0.36], [1, 0.56], [1, 1], [0, 1]]);
  // Leaning slabs with broken tops, the tallest in the middle, on a wooded ridge.
  shape(shade, [[0, 0.8], [0.15, 0.6], [0.38, 0.36], [0.55, 0.33], [0.8, 0.52], [1, 0.74], [1, 1], [0, 1]]);
  for (let i = 0; i < 5; i++) {
    const x = 0.1 + i * 0.165 + random() * 0.03;
    const top = 0.24 + Math.abs(i - 1.6) * 0.09 + random() * 0.05;
    shape(slab, [[x - 0.07, 0.86], [x + 0.035, top + 0.09], [x + 0.075, top], [x + 0.1, top + 0.03], [x + 0.115, 0.86]]);
  }
  shape(field, [[0, 0.76], [0.35, 0.7], [0.7, 0.78], [1, 0.71], [1, 1], [0, 1]]);
};

/** Sheets pinned to grey felt. The lines stand for text and say nothing. */
export const notices = (seed: number) => (ctx: CanvasRenderingContext2D, wide: number, high: number) => {
  const random = dice(seed + 40);
  ctx.fillStyle = "#8b8f8e";
  ctx.fillRect(0, 0, wide, high);
  const step = high * 0.36;
  for (let x = step * 0.25; x + step * 0.75 < wide; x += step * 0.98)
    for (const y of [high * 0.07, high * 0.54]) {
      if (random() < 0.22) continue;
      const [w, h] = [step * 0.75, high * (0.34 + random() * 0.06)];
      const [px, py] = [x + random() * step * 0.12, y + random() * high * 0.03];
      ctx.fillStyle = ["#f4f3ee", "#f4f3ee", "#e9dcb0", "#c9d8e2", "#f4f3ee"][Math.floor(random() * 5)];
      ctx.fillRect(px, py, w, h);
      ctx.fillStyle = ["#27476b", "#a8583f", "#2b4a55", "#c8a24a"][Math.floor(random() * 4)];
      ctx.fillRect(px + w * 0.1, py + h * 0.08, w * 0.8, h * (random() < 0.5 ? 0.12 : 0.34));
      ctx.fillStyle = "#8d8f90";
      for (let t = 0.52; t < 0.92; t += 0.1) ctx.fillRect(px + w * 0.1, py + h * t, w * (0.45 + random() * 0.35), Math.max(1, h * 0.03));
    }
};
