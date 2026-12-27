import type { Builder } from "../build.ts";
import { Piece, strip } from "../parts.ts";
import type { Skin } from "../skins.ts";
import { plate } from "../../leeds/interior/common.ts";
import { S } from "../../leeds/interior/plan.ts";
import { type CounterPlace, COUNTER_STEP, top, Y } from "./plan.ts";
import { lime } from "./finishes.ts";

const rust: Skin = { color: 0xb4532a, rough: 0.7 };
const laminate: Skin = { color: 0xb3a893, rough: 0.6, fiber: 0.35, joint: [1.04, 3, 0.004], seam: 0.7 };
const ledge: Skin = { color: 0xd9cbb0, rough: 0.4, fiber: 0.12 };
const stainless: Skin = { color: 0xb3b7b9, rough: 0.36, metal: 0.7 };
const caseWhite: Skin = { color: 0xf1f4f4, glow: 0.3, rough: 0.5 };
const crust: Skin = { color: 0xb9793b, rough: 0.8, fiber: 0.4 };
const rice: Skin = { color: 0xeadfc4, rough: 0.8, fiber: 0.8 };
const squash: Skin = { color: 0xd58a2e, rough: 0.6, fiber: 0.6 };
const greens: Skin = { color: 0x55803a, rough: 0.7, fiber: 0.9 };
const tomato: Skin = { color: 0xb4402b, rough: 0.5, fiber: 0.5 };
const beans: Skin = { color: 0x6b4030, rough: 0.6, fiber: 0.9 };
const black: Skin = { color: 0x1d1f21, rough: 0.55 };
const navy = "#24395c";

/** Repeatable numbers from 0 to 1, so that every bake sees the same room. */
const dice = (seed: number) => {
  let s = seed * 7919 + 13;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};

// The serving line faces north. Locations are relative to the edge of the counter.
export function counters(b: Builder, { x: X, z: front }: CounterPlace) {
  const west = X - 4.76, east = X + 4.76, rear = front + 2.65;
  /** A steel pan of food let into the counter. */
  function pan(p: Piece, x: number, z: number, food: Skin, seed: number, wide = 0.27, deep = 0.42) {
    const random = dice(seed);
    const [w, d] = [wide / 2, deep / 2];
    p.box(S.steel, x - w, x + w, 1.05, 1.062, z - d, z + d, "d").box(food, x - w + 0.018, x + w - 0.018, 1.062, 1.068, z - d + 0.018, z + d - 0.018, "d");
    for (let i = 0; i < 26; i++) {
      const [u, v, r] = [x + (random() - 0.5) * (wide - 0.09), z + (random() - 0.5) * (deep - 0.09), 0.016 + 0.018 * random()];
      p.drum(food, u, v, 1.066, 1.074 + 0.022 * random(), r, 6, 0.7 + 0.6 * random());
    }
    p.tube(S.steel, [[x + w * 0.3, 1.085, z], [x + w * 0.5, 1.17, z + d + 0.05]], 0.007, 5);
  }

  /** A glass guard on steel posts, between the guests and the food. */
  function guard(b: Builder, x0: number, x1: number, posts: number) {
    const box = (y0: number, y1: number, z0: number, z1: number) => b.box(S.glass, x0, x1, Y + y0, Y + y1, z0, z1, { into: "glass" });
    box(1.17, 1.49, front + 0.17, front + 0.178);
    box(1.5, 1.508, front + 0.15, front + 0.53);
    b.box(S.steel, x0, x1, Y + 1.488, Y + 1.502, front + 0.155, front + 0.185);
    for (let i = 0; i < posts; i++) {
      const p = new Piece(b, x0 + 0.02 + ((x1 - x0 - 0.04) * i) / (posts - 1), Y, front + 0.2);
      p.drum(S.steel, 0, 0, 1.05, 1.5, 0.015, 10).drum(S.steel, 0, 0, 1.05, 1.062, 0.034, 12).tube(S.steel, [[0, 1.49, 0], [0, 1.49, 0.31]], 0.009, 6);
    }
  }

  /** A sign that hangs on two rods under the soffit, over its own counter. */
  function hung(b: Builder, x: number, lines: string[], wide: number, high: number, back: string, skin: Skin, ink = "#f4efe2") {
    const y = Y + 2.395 - high / 2;
    b.box(skin, x - wide / 2, x + wide / 2, y - high / 2, y + high / 2, front + 0.05, front + 0.075);
    plate(b, "z", front + 0.05, -1, x, y, lines, wide, high, { back, ink, size: 0.68, weight: 700 }, 230);
    for (const s of [-1, 1]) new Piece(b, x + s * wide * 0.4, Y, front + 0.062).drum(S.steel, 0, 0, 2.39, 2.48, 0.005, 5);
  }

  /** A register: a tilted touch screen, a card reader and a receipt slot. */
  function register(p: Piece, x: number) {
    p.box(black, x - 0.12, x + 0.12, 1.05, 1.075, -0.03, 0.17)
      .drum(black, x, 0.07, 1.075, 1.2, 0.022, 10)
      .box(black, x - 0.17, x + 0.17, 1.18, 1.41, 0.03, 0.055)
      .box(S.screen, x - 0.16, x + 0.16, 1.19, 1.4, 0.055, 0.058)
      .box(black, x - 0.045, x + 0.045, 1.05, 1.11, -0.29, -0.15)
      .box(S.brightPane, x - 0.034, x + 0.034, 1.11, 1.113, -0.22, -0.165);
  }

  /** Gameplay coffee station: a pastry case in front, the espresso bar behind. */
  function cafe(b: Builder, p: Piece, x: number) {
    // Pastry case with a sloped front, two shelves and what CU says the cafe bakes: pastries and breads.
    p.box(black, -1.42, -0.3, 1.05, 1.09, -0.32, 0.22).box(black, -1.42, -0.3, 1.5, 1.53, -0.14, 0.22).box(S.edge, -1.4, -0.32, 1.28, 1.29, -0.2, 0.2);
    for (const v of [-1.41, -0.86, -0.31]) p.tube(S.steel, [[v, 1.09, -0.31], [v, 1.3, -0.29], [v, 1.5, -0.13]], 0.008, 5);
    b.face(S.glass, [[x - 0.31, Y + 1.09, front + 0.14], [x - 1.41, Y + 1.09, front + 0.14], [x - 1.41, Y + 1.5, front + 0.31], [x - 0.31, Y + 1.5, front + 0.31]], "glass");
    b.lamp(S.tube, [x - 0.86, Y + 1.495, front + 0.5], [1.0, 0, 0], [0, 0, 0.03], 0.12);
    for (const [shelf, y] of [1.095, 1.295].entries())
      for (let k = 0; k < 7; k++) {
        const v = -1.3 + k * 0.148;
        for (const d of shelf ? [-0.06, 0.1] : [-0.17, 0, 0.14]) {
          if ((k * 3 + shelf + Math.round(d * 20)) % 8 === 1) continue;
          if ((k < 3) !== (shelf === 1)) p.tube(crust, [[v - 0.05, y + 0.02, d + 0.025], [v - 0.02, y + 0.03, d - 0.01], [v + 0.02, y + 0.03, d - 0.01], [v + 0.05, y + 0.02, d + 0.025]], 0.021, 7);
          else if (k < 5) p.drum(S.white, v, d, y, y + 0.035, 0.032, 10).drum(k % 2 ? crust : beans, v, d, y + 0.035, y + 0.066, 0.042, 10);
          else p.box(k % 2 ? squash : crust, v - 0.048, v + 0.048, y, y + 0.045, d - 0.05, d + 0.05, "d");
        }
      }
    register(p, 0.55);
    for (const [k, h] of [0.24, 0.33, 0.19].entries()) p.drum(S.white, 0.92 + k * 0.13, 0.12, 1.05, 1.05 + h, 0.043, 14).drum(S.quartz, 0.92 + k * 0.13, 0.12, 1.05 + h, 1.058 + h, 0.048, 14);
    // The back bar: two-group machine, grinders, brewer and syrups.
    p.box(laminate, -1.46, 1.46, 0.1, 0.87, 1.62, 2.18, "d").box(ledge, -1.48, 1.48, 0.87, 0.91, 1.58, 2.18);
    p.box(stainless, -1.2, -0.4, 0.95, 1.02, 1.6, 2.1).box(stainless, -1.2, -0.4, 1.02, 1.38, 1.86, 2.1).box(stainless, -1.22, -0.38, 1.28, 1.42, 1.62, 2.1).box(black, -1.16, -0.44, 1.02, 1.026, 1.62, 1.84);
    for (const v of [-1.14, -0.46]) for (const d of [1.65, 2.05]) p.drum(black, v, d, 0.91, 0.95, 0.022, 8);
    for (const v of [-0.99, -0.61]) {
      p.drum(S.steel, v, 1.74, 1.2, 1.28, 0.042, 16).drum(S.steel, v, 1.74, 1.165, 1.2, 0.036, 16).tube(black, [[v, 1.18, 1.71], [v, 1.165, 1.56]], 0.014, 7);
      p.drum(S.white, v, 1.74, 1.026, 1.09, 0.032, 12);
    }
    for (const v of [-1.17, -0.43]) p.tube(S.steel, [[v, 1.28, 1.66], [v, 1.2, 1.6], [v, 1.04, 1.61]], 0.006, 5);
    for (let k = 0; k < 9; k++) p.drum(S.white, -1.14 + (k % 5) * 0.16, k < 5 ? 1.74 : 1.92, 1.42, 1.49, 0.04, 12);
    for (const v of [-0.2, 0.06]) p.box(black, v - 0.085, v + 0.085, 0.91, 1.22, 1.74, 2.02).drum(S.steel, v, 1.72, 1.03, 1.07, 0.035, 12).drum(beans, v, 1.88, 1.22, 1.4, 0.075, 14).drum(black, v, 1.88, 1.4, 1.42, 0.08, 14);
    p.box(stainless, 0.34, 0.74, 0.91, 1.5, 1.86, 2.12).box(stainless, 0.34, 0.74, 1.36, 1.5, 1.64, 1.86);
    for (const v of [0.44, 0.64]) p.drum(S.steel, v, 1.74, 0.91, 1.2, 0.075, 16).drum(black, v, 1.74, 1.2, 1.25, 0.06, 14);
    for (let k = 0; k < 6; k++) p.drum([squash, beans, crust, tomato, rice, greens][k], 0.9 + k * 0.09, 2.02, 0.91, 1.13, 0.032, 10).drum(black, 0.9 + k * 0.09, 2.02, 1.13, 1.19, 0.01, 6);
    p.box(S.oak, 0.3, 1.44, 1.62, 1.66, 1.92, 2.18);
    for (let k = 0; k < 7; k++) p.drum(k % 3 === 1 ? S.quartz : S.white, 0.4 + k * 0.155, 2.05, 1.66, 1.72 + 0.045 * ((k * 2) % 4), 0.045, 12);
  }

  /** The hot line: pans under a guard, trays, bowls, and steel cooking equipment behind. */
  function dailyDish(b: Builder, p: Piece, x: number) {
    p.box(stainless, -1.42, 0.22, 1.05, 1.054, -0.2, 0.34, "d");
    for (const [k, food] of [rice, squash, greens, beans, tomato].entries()) pan(p, -1.24 + k * 0.32, 0.07, food, 31 + k);
    guard(b, x - 1.44, x + 0.24, 3);
    register(p, 0.6);
    for (let k = 0; k < 8; k++) p.drum(S.quartz, 1.0, 0.1, 1.05 + k * 0.024, 1.085 + k * 0.024, 0.075 + 0.004 * (k % 2), 18);
    // Prep table with a rice warmer, a steam kettle and a tall reach-in refrigerator.
    p.box(stainless, -1.46, 0.42, 0.86, 0.9, 1.56, 2.18).box(stainless, -1.42, 0.38, 0.24, 0.27, 1.6, 2.16);
    for (const v of [-1.42, -0.52, 0.38]) for (const d of [1.6, 2.14]) p.drum(S.steel, v, d, 0, 0.86, 0.019, 8);
    p.drum(stainless, -1.12, 1.86, 0.9, 1.16, 0.19, 24).drum(black, -1.12, 1.86, 1.16, 1.2, 0.17, 24).drum(black, -1.12, 1.86, 1.2, 1.235, 0.03, 10);
    p.drum(S.steel, -0.62, 1.88, 0.9, 1.13, 0.15, 24).tube(S.steel, [[-0.77, 1.07, 1.88], [-0.83, 1.09, 1.88], [-0.83, 1.04, 1.88]], 0.008, 5);
    for (let k = 0; k < 3; k++) p.box(S.steel, -0.3, 0.16, 0.9 + k * 0.05, 0.94 + k * 0.05, 1.72, 2.02);
    for (const [k, h] of [0.2, 0.26, 0.16, 0.23].entries()) p.drum(S.white, -1.25 + k * 0.17, 1.98, 0.36, 0.36 + h, 0.075, 14);
    reachIn(p, 0.56, 1.46);
  }

  /** A two-door steel refrigerator, vent on top. */
  function reachIn(p: Piece, x0: number, x1: number) {
    const mid = (x0 + x1) / 2;
    p.box(stainless, x0, x1, 0.12, 2.0, 1.52, 2.18);
    p.box(S.louvre, x0 + 0.04, x1 - 0.04, 1.86, 1.97, 1.512, 1.52).box(black, mid - 0.004, mid + 0.004, 0.16, 1.83, 1.514, 1.52);
    for (const s of [-1, 1]) p.tube(S.steel, [[mid + s * 0.05, 0.95, 1.52], [mid + s * 0.05, 0.95, 1.47], [mid + s * 0.05, 1.32, 1.47], [mid + s * 0.05, 1.32, 1.52]], 0.009, 6);
    for (const v of [x0 + 0.07, x1 - 0.07]) for (const d of [1.6, 2.1]) p.drum(black, v, d, 0, 0.12, 0.03, 10);
  }

  /** Al's Lodge: cold pans and bread in front, two ribbed presses behind. */
  function panini(b: Builder, p: Piece, x: number) {
    p.box(stainless, -1.08, 0.24, 1.05, 1.054, -0.2, 0.34, "d");
    for (const [k, food] of [greens, tomato, rice, squash].entries()) pan(p, -0.9 + k * 0.32, 0.07, food, 61 + k, 0.27, 0.34);
    guard(b, x - 1.1, x + 0.26, 3);
    register(p, 0.55);
    // Bread in a wire basket.
    for (const [y, w] of [[1.06, 0.2], [1.17, 0.25]]) p.tube(black, [[1.1 - w, y, -0.12], [1.1 + w, y, -0.12], [1.1 + w, y, 0.2], [1.1 - w, y, 0.2], [1.1 - w, y, -0.12]], 0.005, 4);
    for (let k = 0; k < 5; k++) p.tube(crust, [[0.92 + k * 0.09, 1.11 + 0.02 * (k % 2), -0.09], [0.93 + k * 0.09, 1.14 + 0.02 * (k % 2), 0.04], [0.92 + k * 0.09, 1.11 + 0.02 * (k % 2), 0.17]], 0.037, 8);
    p.box(stainless, -1.46, 1.46, 0.86, 0.9, 1.56, 2.18).box(stainless, -1.42, 1.42, 0.12, 0.84, 1.62, 2.16, "ud");
    for (let k = 0; k < 4; k++) p.box(S.edge, -1.38 + k * 0.7, -0.74 + k * 0.7, 0.16, 0.8, 1.608, 1.62).box(S.steel, -1.2 + k * 0.7, -0.92 + k * 0.7, 0.7, 0.72, 1.58, 1.608);
    for (const v of [-1.0, -0.38]) {
      p.box(black, v - 0.22, v + 0.22, 0.9, 0.98, 1.66, 2.06).box(stainless, v - 0.2, v + 0.2, 0.98, 0.99, 1.68, 2.02);
      // The lid leans open.
      p.sheet(black, [[1.0, 2.02], [1.36, 2.1]].map(([y, d]) => [v - 0.2, v + 0.2].map((u) => [u, y, d] as const)), 0.06);
      for (let k = 0; k < 9; k++) p.tube(S.steel, [[v - 0.16 + k * 0.04, 1.02, 1.985], [v - 0.16 + k * 0.04, 1.33, 2.055]], 0.006, 4);
      p.tube(S.steel, [[v - 0.13, 1.34, 2.05], [v - 0.13, 1.39, 1.98], [v + 0.13, 1.39, 1.98], [v + 0.13, 1.34, 2.05]], 0.011, 6);
    }
    p.box(S.white, 0.12, 0.62, 0.9, 0.918, 1.68, 1.98);
    for (const [k, food] of [crust, greens, rice, crust].entries()) p.box(food, 0.24, 0.4, 0.918 + k * 0.018, 0.936 + k * 0.018, 1.76, 1.9);
    // Hand sink and towels.
    p.box(stainless, 0.86, 1.34, 0.9, 0.93, 1.7, 2.1).box(black, 0.91, 1.29, 0.93, 0.932, 1.75, 2.02).tube(S.steel, [[1.1, 0.93, 2.07], [1.1, 1.24, 2.07], [1.1, 1.27, 1.98], [1.1, 1.2, 1.91]], 0.011, 7);
    p.box(black, 0.97, 1.23, 1.42, 1.76, 2.08, 2.2).box(S.white, 1.02, 1.18, 1.39, 1.42, 2.1, 2.14);
  }

  b.wall(lime, "z", rear, -1, west, east, Y, top);
  b.wall(laminate, "z", front + 0.11, -1, west, east, Y, Y + 0.98);
  b.box(ledge, west, east, Y + 0.98, Y + 1.05, front, front + 1.01, { stop: "wall" });
  b.box(S.frameBlack, west, east, Y, Y + 0.09, front + 0.07, front + 0.15);
  // White splash panels, then lime paint, then the burnt orange soffit that steps out over the middle counter.
  b.box(S.cabinet, west, east, Y + 0.9, Y + 1.5, rear - 0.012, rear, { skip: "s" });
  b.box(rust, west, east, Y + 2.48, top, front - 0.02, front + 2.6);
  b.box(rust, X - 1.56, X + 1.56, Y + 2.48, top, front - 0.2, front - 0.02, { skip: "s" });
  b.box(S.cream, west, east, Y + 2.474, Y + 2.482, front - 0.015, front + 2.6);
  const stations = [
    { sign: ["COFFEE", "& PASTRIES"], wide: 1.3, high: 0.34, back: "#1670ab", skin: { color: 0x1670ab }, menu: ["ESPRESSO", "COFFEE", "PASTRIES"], fit: cafe },
    { sign: ["DAILY DISH"], wide: 1.62, high: 0.28, back: "#3f7a34", skin: { color: 0x3f7a34 }, menu: ["QUINOA WITH VEGETABLES", "SPANISH RICE", "PINTO BEANS"], fit: dailyDish },
    { sign: ["PANINI"], wide: 1.2, high: 0.28, back: navy, skin: { color: 0x24395c }, menu: ["COPPER", "PURGATORY", "VEGETARIAN"], fit: panini },
  ];
  for (const [i, { sign, wide, high, back, skin, menu, fit }] of stations.entries()) {
    const x = X + (i - 1) * COUNTER_STEP,
      p = new Piece(b, x, Y, front + 0.45);
    hung(b, x, sign, wide, high, back, skin);
    fit(b, p, x);
    // Menu screens turn up at a different place over every counter.
    const at = x + [0.85, -0.55, 0.1][i];
    b.box(black, at - 0.54, at + 0.54, Y + 1.8, Y + 2.42, rear - 0.07, rear);
    plate(b, "z", rear - 0.07, -1, at, Y + 2.11, menu, 1.02, 0.56, { back: ["#123a55", "#23301f", "#2b2348"][i], ink: "#f3efe4", size: 0.5 }, 150);
    // The oak frame on the tan front, its uprights running past the rails.
    const oak = (x0: number, x1: number, y0: number, y1: number) => b.box(S.oak, x0, x1, Y + y0, Y + y1, front + 0.09, front + 0.11, { skip: "s" });
    const f = x + [0.35, -0.4, 0.45][i];
    for (const h of [0.27, 0.69]) oak(f - 0.62, f + 0.62, h, h + 0.035);
    for (const s of [-1, 1]) oak(f + s * 0.6 - 0.02, f + s * 0.6 + 0.02, 0.3, 0.7);
    for (const d of [-0.06, 0.06]) oak(f + d - 0.016, f + d + 0.016, 0.19, 0.8);
    if (i === 0) {
      strip(b, S.tube, x, Y + 2.47, front + 0.7, 2.65, "x", 1.4);
    } else {
      // Trays wait in a dark slot under the ledge.
      const t = x + (i === 1 ? 0.78 : -0.85);
      b.box(S.dark, t - 0.27, t + 0.27, Y + 0.56, Y + 0.93, front + 0.102, front + 0.11, { skip: "s" });
      for (let k = 0; k < 11; k++) b.box(black, t - 0.24, t + 0.24, Y + 0.575 + k * 0.022, Y + 0.588 + k * 0.022, front + 0.075, front + 0.105);
      strip(b, S.tube, x, Y + 2.47, front + 0.7, 2.65, "x", 1.4);
    }
    b.lamp(S.tube, [x, Y + 2.33, front + 0.19], [2.32, 0, 0], [0, 0.12, 0], 0.52, [1, 0.91, 0.83], false);
    b.lamp(S.tube, [x, Y + 3.58, front - 0.4], [2.7, 0, 0], [0, -0.26, 0], 0.42, [1, 0.88, 0.72], false);
    // Long lamps lean toward the soffit and wash it.
    b.box(S.frameWhite, x - 1.1, x + 1.1, Y + 3.6, Y + 3.66, front - 0.69, front - 0.62);
    for (const s of [-1, 1]) b.box(S.frameWhite, x + s * 0.8 - 0.012, x + s * 0.8 + 0.012, Y + 3.66, top, front - 0.665, front - 0.64);
    b.lamp(S.tube, [x, Y + 3.595, front - 0.625], [2.16, 0, 0], [0, 0.03, 0.05], 0.75, [1, 0.94, 0.84]);
  }
  // The separate Baby Doe’s storefront stays closed in the corridor.
  plate(b, "z", front + 0.15, -1, X - 2.08, Y + 1.18, ["PICK UP", "DRINKS HERE"], 0.42, 0.2, { back: "#f2ecdc", ink: "#1670ab", size: 0.6 });
  b.box(S.edge, X - 2.29, X - 1.87, Y + 1.05, Y + 1.285, front + 0.15, front + 0.162);
  // One round column stands in the counter line. The ledge wraps it, and a screen hangs on it.
  const post = new Piece(b, X + 1.56, Y, front + 0.31);
  post.drum(rust, 0, 0, 0.12, 2.5, 0.31, 32).drum(S.edge, 0, 0, 0, 0.12, 0.318, 32).drum(ledge, 0, 0, 0.981, 1.051, 0.47, 32);
  b.box(black, X + 1.33, X + 1.79, Y + 1.72, Y + 2.38, front - 0.05, front + 0.01);
  plate(b, "z", front - 0.05, -1, X + 1.56, Y + 2.05, ["ALFERD", "PACKER", "GRILL"], 0.42, 0.62, { back: "#dfeaf0", ink: "#26465c", size: 0.5 }, 200);
  // Belt posts part the three lines. They end short of the aisle along the counter.
  for (const s of [-1, 1]) {
    const x = X + s * 1.56;
    for (const z of [front - 0.75, front - 0.21]) new Piece(b, x, Y, z).drum(black, 0, 0, 0, 0.025, 0.16, 24).drum(black, 0, 0, 0.025, 0.96, 0.026, 12).drum(black, 0, 0, 0.96, 1.0, 0.034, 12);
    b.box(black, x - 0.002, x + 0.002, Y + 0.9, Y + 0.95, front - 0.73, front - 0.23);
    b.box(black, x - 0.11, x + 0.11, Y + 1.0, Y + 1.3, front - 0.758, front - 0.742);
    plate(b, "z", front - 0.758, -1, x, Y + 1.15, ["ORDER", "HERE"], 0.19, 0.27, { back: s < 0 ? "#1670ab" : "#3f7a34", size: 0.5 });
    b.shapes.box("block", x - 0.05, x + 0.05, Y, Y + 1.3, front - 0.85, front);
  }
}
