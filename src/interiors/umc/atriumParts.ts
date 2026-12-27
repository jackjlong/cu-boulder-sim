import { LatheGeometry, Matrix4, Vector2 } from "three";
import type { Builder } from "../build.ts";
import type { P3 } from "../collider.ts";
import { Piece, ball, beam, pane, rail, tube } from "../parts.ts";
import type { Skin } from "../skins.ts";
import { plate } from "../../leeds/interior/common.ts";
import { lettering, S } from "../../leeds/interior/plan.ts";
import { honeyRail } from "./finishes.ts";
import { ATRIUM as A, UP, Y } from "./plan.ts";

// Parts of the atrium, measured from CU's photograph of 2020 (docs/research/umc-norlin.md) with a rough camera solve.
// PHOTO marks what it shows, to about 0.3 m. GUESS marks what it does not.

/** PHOTO: pale maple panels, split-face sandstone in thin uneven courses, and smooth grey stone beside it. */
export const maple: Skin = { color: 0xcb9a62, wood: -0.2, joint: [1.12, 2.36, 0.008], seam: 0.58, vary: 0.05, rough: 0.46 };
/** PHOTO: the balcony's front has upright seams about 1.24 m apart and no level ones. */
export const fascia: Skin = { ...maple, joint: [1.24, 30, 0.008] };
/** PHOTO: courses near 8 cm deep, in buff, pink and brown. Set against the wood in the same picture, the stone is paler and
 * less red than brick. */
const COURSE = 0.08;
export const splitStone: Skin = { color: 0xae917b, rough: 0.95, joint: [0.71, COURSE, 0.008, 0.37], seam: 0.5, vary: 0.34, fiber: 0.6 };
export const greyStone: Skin = { color: 0xb5afa2, rough: 0.82, joint: [9, 1.52, 0.008], seam: 0.68, fiber: 0.16 };
/** PHOTO: polished red-brown slabs, about twice as long as they are deep. */
export const redSlab: Skin = { color: 0x80503f, rough: 0.17, polish: 0.13, joint: [0.92, 0.46, 0.006, 0.5], seam: 0.58, vary: 0.19, fiber: 0.16 };
export const stairTread: Skin = { color: 0x8a6052, rough: 0.45, fiber: 0.45 };
export const stairRiser: Skin = { color: 0x5e4138, rough: 0.75, fiber: 0.45 };
/** PHOTO: solid dark metal under the stair's wooden rails. */
export const iron: Skin = { color: 0x141519, rough: 0.7 };
const stones: Skin[] = [
  { color: 0xc9ab8d, rough: 0.95, fiber: 0.7 },
  { color: 0x94735f, rough: 0.95, fiber: 0.7 },
  { color: 0xb58f7e, rough: 0.95, fiber: 0.7 },
  { color: 0xb39c86, rough: 0.95, fiber: 0.7 },
];
const plaster: Skin = { color: 0xe3d5bb, rough: 0.9 };
const dish: Skin = { color: 0xd9dcda, rough: 0.35, glow: 0.12 };
const bulb: Skin = { color: 0xf3f6ff, glow: 1.5 };
const globe: Skin = { color: 0x9db4d6, rough: 0.12, glow: 0.45 };
const figLeaf: Skin = { color: 0x74935a, rough: 0.65 };
const upholstery: Skin = { color: 0x232a3c, rough: 0.95, fiber: 0.35 };
const gold: Skin = { color: 0xc6a550, fiber: 0.4, rough: 0.95 };
const charcoal: Skin = { color: 0x2a2b2e, fiber: 0.4, rough: 0.95 };

/** Repeatable numbers from 0 to 1, so that every bake sees the same room. */
const dice = (seed: number) => {
  let s = seed * 7919 + 13;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};

/** PHOTO: how far piers stand out from the wall line, and the two widths they are made of. */
export const PIER = { out: 0.45, stone: 1.5, trim: 0.4, half: 1.15 } as const;
/** PHOTO: about 5.5 m apart. GUESS: that the rhythm runs on to the north end. */
export const PIERS = [180.4, 186, 191.6, 197.2, 202.8, 208.4, 214] as const;
/** The backs of the galleries, just inside the shell, and of the shop windows, where the ground has been dug away. */
const GALLERY = -85.98,
  SHOP = A.west - 0.15;
/** PHOTO: the second floor. GUESS: the two above it. */
export const LEVELS = [UP, 11.4, 15.1] as const;
export const PIER_TOP = 18.4;

/** Stones that stand out of a split-face wall. They sit in the courses that `splitStone` draws, one to a stretch, so none
 * overlap. PHOTO: long thin slabs of uneven depth, some only half a course high. */
export function relief(b: Builder, axis: "x" | "z", at: number, face: 1 | -1, from: number, to: number, low: number, high: number, seed: number, share = 0.4, clear: (s: number, y: number) => boolean = () => true) {
  const random = dice(seed);
  for (let line = Math.ceil(low / COURSE); (line + 1) * COURSE < high; line++) {
    const y = line * COURSE + 0.004;
    for (let s = from; s < to; s += 0.75) {
      const [pick, start, length, out, tone, thin] = [random(), random(), random(), random(), random(), random()];
      const end = Math.min(to, s + 0.75);
      const long = Math.min(0.2 + 0.5 * length, end - s);
      const s0 = s + (end - s - long) * start;
      if (pick > share || !clear(s0 + long / 2, y)) continue;
      const d = 0.014 + 0.046 * out;
      const tall = y + (thin < 0.28 ? COURSE / 2 : COURSE - 0.008);
      const skin = stones[Math.floor(tone * stones.length)];
      const [p, q] = face > 0 ? [at, at + d] : [at - d, at];
      if (axis === "x") b.box(skin, p, q, y, tall, s0, s0 + long, { skip: face > 0 ? "w" : "e" });
      else b.box(skin, s0, s0 + long, y, tall, p, q, { skip: face > 0 ? "n" : "s" });
    }
  }
}

/** A tall pier: rough stone between two smooth grey edges. A lamp on it washes the lower stone. Where a `cased` pier is boxed
 * in, its loose stones and its lamp are left out. */
export function pier(b: Builder, side: 1 | -1, z: number, back: number, seed: number, cased = false) {
  const wall = side > 0 ? A.west : A.east;
  const front = wall + side * PIER.out;
  const stone = front - side * 0.12;
  const h = PIER.stone / 2;
  b.wall(splitStone, "x", stone, side, z - h, z + h, Y, PIER_TOP, [], { stop: null });
  if (!cased) relief(b, "x", stone, side, z - h, z + h, Y + 0.16, LEVELS[1], seed);
  for (const s of [-1, 1] as const) {
    const [a, c] = [z + s * h, z + s * PIER.half];
    b.wall(greyStone, "x", front, side, Math.min(a, c), Math.max(a, c), Y, PIER_TOP, [], { stop: null });
    b.wall(greyStone, "z", c, s, Math.min(back, front), Math.max(back, front), Y, PIER_TOP, [], { stop: null });
    b.wall(greyStone, "z", a, s > 0 ? -1 : 1, Math.min(stone, front), Math.max(stone, front), Y, PIER_TOP, [], { stop: null });
  }
  b.box(greyStone, Math.min(wall, front), Math.max(wall, front), PIER_TOP - 0.02, PIER_TOP + 0.1, z - PIER.half, z + PIER.half);
  b.box(S.stoneBase, Math.min(wall, front + side * 0.015), Math.max(wall, front + side * 0.015), Y, Y + 0.15, z - PIER.half - 0.015, z + PIER.half + 0.015, { skip: "d" });
  b.shapes.box("wall", wall, front, Y, PIER_TOP, z - PIER.half, z + PIER.half);
  if (cased) return;
  // PHOTO: a strong cool wash starts just under four metres, and no dark fitting shows. GUESS: a slim lamp as pale as the
  // trim. Its power is a guess too, set so that the stone below it comes out near white.
  const y = Y + 3.95,
    x = stone + side * 0.17;
  b.box(greyStone, x - 0.035, x + 0.035, y, y + 0.045, z - 0.6, z + 0.6);
  for (const s of [-0.5, 0.5]) b.box(greyStone, Math.min(stone, x), Math.max(stone, x), y + 0.012, y + 0.034, z + s - 0.012, z + s + 0.012, { skip: "ew" });
  b.lamp(S.tube, [x, y - 0.006, z], [0.055, 0, 0], [0, 0, 1.15], 2.4, [1, 0.97, 0.95]);
}

/** A railing between two points of a level floor. PHOTO: a deep wooden cap, two dark rails under it with a gap between them,
 * and bars from the lower one down. */
export function balustrade(b: Builder, from: P3, to: P3) {
  const [low, high] = [0.09, 0.8];
  rail(b, { line: [from, to], high: 1.07, post: S.frameBlack, cap: honeyRail, capSize: [0.13, 0.08], every: 1.65 });
  for (const [lift, wide, tall] of [[low, 0.035, 0.03], [high, 0.03, 0.03], [0.95, 0.045, 0.04]]) beam(b, S.frameBlack, from, to, wide, tall, lift);
  const count = Math.max(1, Math.round(Math.hypot(to[0] - from[0], to[2] - from[2]) / 0.12));
  for (let k = 1; k < count; k++) {
    const [x, y, z] = from.map((v, i) => v + ((to[i] - v) * k) / count);
    b.box(S.frameBlack, x - 0.008, x + 0.008, y + low, y + high, z - 0.008, z + 0.008, { skip: "ud" });
  }
}

/** The open galleries above one bay of the west wall. `first` is the lowest level that has one. */
export function galleries(b: Builder, z0: number, z1: number, first: number, seed: number) {
  const line = A.west + 0.3;
  const middle = (z0 + z1) / 2;
  for (let i = first; i < LEVELS.length; i++) {
    const y = LEVELS[i];
    const high = i + 1 < LEVELS.length ? LEVELS[i + 1] - 1 : PIER_TOP;
    b.wall(plaster, "x", GALLERY, 1, z0, z1, y, high, [], { stop: null });
    b.panel(plaster, [0, high, 0], [1, 0, 0], [0, 0, 1], [[GALLERY, z0], [line, z0], [line, z1], [GALLERY, z1]], [], { density: 5 });
    b.panel(charcoal, [0, y, 0], [1, 0, 0], [0, 0, -1], [[GALLERY, -z1], [line, -z1], [line, -z0], [GALLERY, -z0]], [], { density: 4 });
    // PHOTO: a wood front hides each floor, with a cap under the bars.
    b.wall(maple, "x", line, 1, z0, z1, y - 1, y, [], { stop: null });
    b.box(honeyRail, line - 0.04, line + 0.035, y - 0.01, y + 0.045, z0, z1);
    b.box(honeyRail, line - 0.01, line + 0.012, y - 1.02, y - 0.94, z0, z1);
    balustrade(b, [line - 0.05, y + 0.03, z0], [line - 0.05, y + 0.03, z1]);
    // GUESS: what stands on the back wall. A door in some bays, a plain board in the others.
    const door = (seed + i) % 2 === 0;
    const s = middle + (seed % 3 - 1) * 0.5;
    const box = (skin: Skin, a: number, c: number, low: number, top: number, d: number) => b.box(skin, GALLERY, GALLERY + d, y + low, y + top, s + a, s + c, { skip: "w" });
    if (door) {
      box(S.frameBlack, -0.53, 0.53, 0, 2.2, 0.03);
      box(S.mapleUp, -0.47, 0.47, 0.01, 2.14, 0.045);
      box(S.brightPane, 0.18, 0.34, 1.1, 1.95, 0.05);
      box(S.steel, 0.36, 0.41, 0.95, 1.12, 0.07);
    } else {
      box(S.edge, -0.85, 0.85, 0.95, 2.05, 0.02);
      box(S.grey, -0.81, 0.81, 0.99, 2.01, 0.026);
    }
    b.lamp(S.tube, [A.west - 0.05, high - 0.01, middle], [0.12, 0, 0], [0, 0, 2], 1.1, [1, 0.92, 0.8]);
  }
}

const folded: readonly Skin[] = [charcoal, gold, { color: 0x9a9c9e, fiber: 0.5, rough: 1 }, { color: 0xe7e4dc, fiber: 0.3, rough: 1 }];
export type Goods = "clothes" | "books" | "shades" | "bank";

/** PHOTO: a shop front between two piers. Dark frames, a bar at 2.55 m, panes above it and dark slats at the top. */
export function shopFront(b: Builder, z0: number, z1: number, goods: Goods, { high = 3.2, slats = 0.6, doors = false, seed = 1 } = {}) {
  const x = A.west + 0.28;
  const top = Y + high;
  const middle = (z0 + z1) / 2;
  // The lit space behind the glass.
  b.wall(plaster, "x", SHOP, 1, z0, z1, Y, top, [], { stop: null });
  b.panel(plaster, [0, top, 0], [1, 0, 0], [0, 0, 1], [[SHOP, z0], [x, z0], [x, z1], [SHOP, z1]]);
  b.panel(S.stone, [0, Y + 0.004, 0], [1, 0, 0], [0, 0, -1], [[SHOP, -z1], [x, -z1], [x, -z0], [SHOP, -z0]]);
  b.lamp(S.tube, [x - 0.14, top - 0.012, middle], [0.07, 0, 0], [0, 0, z1 - z0 - 0.5], 1.7, [1, 0.94, 0.84]);
  // Frame, posts, sill and the bar over the doors.
  const post = (z: number, wide = 0.065) => b.box(S.frameBlack, x - 0.06, x + 0.06, Y, top, z - wide / 2, z + wide / 2);
  const bar = (y: number, tall = 0.065) => b.box(S.frameBlack, x - 0.055, x + 0.055, y - tall / 2, y + tall / 2, z0, z1);
  const cuts = doors ? [middle - 0.95, middle + 0.95] : [z0 + (z1 - z0) / 3, z1 - (z1 - z0) / 3];
  for (const z of [z0 + 0.035, ...cuts, z1 - 0.035]) post(z);
  const split = Y + Math.min(2.55, high - 0.45);
  bar(split);
  bar(top - 0.035, 0.07);
  bar(Y + 0.07, 0.14);
  pane(b, S.glass, "x", x, z0, z1, Y + 0.1, top);
  if (doors)
    for (const s of [-1, 1]) {
      post(middle + s * 0.035, 0.06);
      b.box(S.frameBlack, x - 0.03, x + 0.03, Y + 0.12, Y + 0.32, middle + s * 0.06, middle + s * 0.93);
      tube(b, S.steel, [[x + 0.03, Y + 0.85, middle + s * 0.13], [x + 0.1, Y + 0.85, middle + s * 0.13], [x + 0.1, Y + 1.35, middle + s * 0.13], [x + 0.03, Y + 1.35, middle + s * 0.13]], 0.012, 6);
    }
  if (slats) {
    b.wall(S.dark, "x", x - 0.02, 1, z0, z1, top, top + slats, [], { stop: null });
    for (let y = top + 0.05; y < top + slats - 0.03; y += 0.075) b.box(S.frameBlack, x - 0.02, x + 0.05, y, y + 0.03, z0, z1);
    for (const z of [z0 + 0.02, middle, z1 - 0.02]) b.box(S.frameBlack, x, x + 0.065, top, top + slats, z - 0.02, z + 0.02);
  }
  // GUESS: what is shown. No names, marks or covers are copied.
  const random = dice(seed);
  const back = SHOP + 0.01;
  const free = (z: number, wide: number) => !doors || Math.abs(z - middle) > 0.95 + wide / 2;
  if (goods === "clothes" || goods === "books") {
    const shelves = goods === "books" ? [0.42, 0.82, 1.22, 1.62, 2.02] : [0.42, 0.86, 1.3];
    for (const h of shelves) b.box(S.oak, back, back + 0.27, Y + h - 0.03, Y + h, z0 + 0.08, z1 - 0.08, { skip: "w" });
    for (const h of shelves)
      for (let z = z0 + 0.14; z < z1 - 0.3; ) {
        if (goods === "books") {
          const thick = 0.035 + 0.045 * random();
          if (random() > 0.1) b.box(folded[Math.floor(random() * 4)], back + 0.03, back + 0.2 + 0.05 * random(), Y + h, Y + h + 0.2 + 0.1 * random(), z, z + thick, { skip: "dw" });
          z += thick + 0.004;
        } else {
          const cloth = folded[Math.floor(random() * 4)];
          const layers = 3 + Math.floor(random() * 4);
          for (let k = 0; k < layers; k++) b.box(cloth, back + 0.02, back + 0.24 + 0.012 * (k % 2), Y + h + k * 0.042, Y + h + 0.036 + k * 0.042, z, z + 0.29 - 0.008 * (k % 3), { skip: "dw" });
          z += 0.38;
        }
      }
    if (goods === "clothes") {
      // Shirts on a rail over the shelves.
      tube(b, S.steel, [[back + 0.14, Y + 2.3, z0 + 0.1], [back + 0.14, Y + 2.3, z1 - 0.1]], 0.012, 6);
      for (let z = z0 + 0.5; z < z1 - 0.4; z += 0.78) {
        if (!free(z, 0.5) && random() < 0.5) continue;
        const cloth = folded[Math.floor(random() * 4)];
        const d = back + 0.15;
        for (const [skin, out, face] of [[cloth, 0.012, 1], [cloth, -0.012, -1]] as const) {
          const outline: [number, number][] = [[-0.2, 1.52], [0.2, 1.52], [0.2, 1.95], [0.33, 1.86], [0.38, 2.0], [0.2, 2.2], [0.08, 2.23], [-0.08, 2.23], [-0.2, 2.2], [-0.38, 2.0], [-0.33, 1.86], [-0.2, 1.95]];
          // Two convex halves and the sleeves, so that a fan of triangles fills them.
          for (const part of [[0, 1, 2, 5, 6, 7, 8, 11], [2, 3, 4, 5], [8, 9, 10, 11]]) {
            const corners = part.map((i): P3 => [d + out, Y + outline[i][1], z - outline[i][0]]);
            b.face(skin, face > 0 ? corners : corners.reverse());
          }
        }
        tube(b, S.steel, [[d, Y + 2.23, z], [d, Y + 2.3, z]], 0.005, 4);
      }
    }
  } else if (goods === "shades") {
    // A closed office: roller shades, each drawn a little differently.
    const edges = [z0 + 0.07, ...cuts, z1 - 0.07];
    for (let i = 1; i < edges.length; i++) {
      const low = Y + 0.95 + 0.5 * random();
      b.box(S.cream, x - 0.13, x - 0.12, low, split, edges[i - 1] + 0.05, edges[i] - 0.05);
      b.box(S.edge, x - 0.135, x - 0.115, low - 0.025, low, edges[i - 1] + 0.05, edges[i] - 0.05);
    }
    b.box(S.oak, back, back + 0.28, Y + 0.7, Y + 0.74, z0 + 0.1, z1 - 0.1);
  } else {
    // A cash machine beside a counter.
    b.box(S.bin, back, back + 0.3, Y, Y + 1.95, z0 + 0.35, z0 + 1.05);
    b.box(S.screen, back + 0.3, back + 0.306, Y + 1.15, Y + 1.5, z0 + 0.48, z0 + 0.92);
    b.box(S.edge, back + 0.3, back + 0.33, Y + 0.9, Y + 1.05, z0 + 0.5, z0 + 0.9);
    b.box(S.mapleUp, back, back + 0.26, Y, Y + 1.02, z0 + 1.35, z1 - 0.15);
    b.box(S.quartz, back, back + 0.3, Y + 1.02, Y + 1.06, z0 + 1.3, z1 - 0.12);
  }
}

/** Outlines turned around an upright axis, from the middle of the underside outward, or from the rim inward for a top. */
const lathe = (line: readonly (readonly [radius: number, y: number])[]) => new LatheGeometry(line.map(([r, y]) => new Vector2(r, y)), 28).toNonIndexed();
const saucerTop = lathe([[0.335, 0.012], [0.3, 0.034], [0.2, 0.072], [0.11, 0.108], [0.07, 0.15]]);
const saucerUnder = lathe([[0.05, 0.062], [0.17, 0.05], [0.29, 0.022], [0.335, 0.012]]);

/** PHOTO: a finned black can over a wide shallow saucer, with a clear bluish globe hanging under it, on a cord from an arm on
 * the wall. GUESS: the fins' number. */
export function dishLamp(b: Builder, x: number, y: number, z: number, wall: number, arm: number) {
  const p = new Piece(b, x, y, z).drum(S.steel, 0, 0, 0.14, 0.2, 0.066, 16).drum(S.frameBlack, 0, 0, 0.2, 0.5, 0.074, 14);
  for (let i = 0; i < 10; i++) new Piece(b, x, y, z, (i * Math.PI) / 5).box(S.frameBlack, -0.004, 0.004, 0.21, 0.49, 0.07, 0.096, "n");
  const place = new Matrix4().setPosition(x, y, z);
  b.add(dish, saucerTop, place);
  b.add(bulb, saucerUnder, place);
  p.drum(S.steel, 0, 0, 0.02, 0.07, 0.056, 14).drum(bulb, 0, 0, -0.142, -0.136, 0.03, 12);
  b.add(globe, ball, new Matrix4().makeScale(0.088, 0.092, 0.088).setPosition(x, y - 0.05, z));
  tube(b, S.frameBlack, [[x, y + 0.5, z], [x, arm, z]], 0.008, 5);
  tube(b, S.edge, [[wall, arm, z], [x + Math.sign(x - wall) * 0.06, arm, z]], 0.018, 8);
  b.lamp(bulb, [x, y - 0.18, z], [0.45, 0, 0], [0, 0, 0.45], 2.3, [1, 0.94, 0.85], false);
}

/** PHOTO: small weeping figs in dark tubs. */
export function fig(b: Builder, x: number, y: number, z: number, high: number, wide: number, seed: number, leaves = 420) {
  const p = new Piece(b, x, y, z);
  const random = dice(seed);
  p.drum(S.bin, 0, 0, 0, 0.42, 0.24, 20).drum(S.soil, 0, 0, 0.4, 0.425, 0.21, 16);
  const crown = high - wide * 0.72;
  for (let i = 0; i < 3; i++) p.tube(S.walnut, [[0.05 * Math.cos(i * 2.1), 0.4, 0.05 * Math.sin(i * 2.1)], [0.03 * Math.cos(i * 2.1 + 2), crown * 0.7, 0.03 * Math.sin(i * 2.1 + 2)], [wide * 0.3 * Math.cos(i * 2.1), crown + 0.1, wide * 0.3 * Math.sin(i * 2.1)]], 0.016, 6);
  for (let i = 0; i < leaves; i++) {
    const h = 2 * random() - 1,
      turn = random() * Math.PI * 2,
      r = wide * (0.55 + 0.45 * random()) * (0.85 + 0.15 * Math.sin(turn * 3 + h * 4));
    const flat = Math.sqrt(1 - h * h) * r;
    const [cx, cy, cz] = [Math.cos(turn) * flat, crown + h * r * 0.75, Math.sin(turn) * flat];
    const [lx, lz] = [Math.cos(turn + random() - 0.5), Math.sin(turn + random() - 0.5)];
    const [long, half] = [0.075 + 0.05 * random(), 0.022 + 0.014 * random()];
    const drop = 0.4 + 0.7 * random();
    const at = (s: number, t: number): P3 => [x + cx + lx * long * s - lz * half * t, y + cy - long * drop * s, z + cz + lz * long * s + lx * half * t];
    const leaf = [at(0, 0), at(0.5, 1), at(1.2, 0), at(0.5, -1)];
    b.face(figLeaf, leaf);
    b.face(figLeaf, leaf.reverse());
  }
  p.block(-0.24, 0.24, -0.24, 0.24);
}

/** PHOTO: posters in black frames on floor stands. The words here are our own. */
export function easel(b: Builder, x: number, z: number, lines: readonly string[], back: string, ink: string) {
  const p = new Piece(b, x, Y, z);
  p.box(S.frameBlack, -0.39, 0.39, 0.72, 1.86, -0.02, 0.02);
  for (const s of [-1, 1]) p.box(S.frameBlack, s * 0.33 - 0.015, s * 0.33 + 0.015, 0.03, 0.72, -0.015, 0.015).box(S.frameBlack, s * 0.33 - 0.02, s * 0.33 + 0.02, 0, 0.035, -0.26, 0.26);
  p.box(S.frameBlack, -0.33, 0.33, 0.5, 0.53, -0.012, 0.012);
  for (const s of [-1, 1] as const) plate(b, "z", z + s * 0.02, s, x, Y + 1.29, lines, 0.71, 1.07, { back, ink, size: 0.5, weight: 700 }, 170);
  p.block(-0.4, 0.4, -0.26, 0.26);
}

/** PHOTO: a banner stand by the west piers, black over gold over black. The words here are our own. */
export function rollUp(b: Builder, x: number, z: number, bands: readonly (readonly string[])[]) {
  const p = new Piece(b, x, Y, z);
  p.box(S.edge, -0.45, 0.45, 0, 0.07, -0.09, 0.09, "d").box(S.frameBlack, -0.425, 0.425, 0.07, 2.02, -0.008, 0.008);
  for (const s of [-1, 1])
    b.picture(S.ink, [x, Y + 1.045, z + s * 0.02], [s * 0.85, 0, 0], [0, 1.95, 0], 170, (g, wide, high) => {
      const row = high / bands.length;
      bands.forEach((lines, i) => {
        g.save();
        g.translate(0, i * row);
        lettering(lines, i % 2 ? { back: "#d8bf83", ink: "#17181a", size: 0.5, weight: 700 } : { back: "#17181a", ink: "#ecd9a6", size: 0.5, weight: 700 })(g, wide, row + 1);
        g.restore();
      });
    });
  p.block(-0.45, 0.45, -0.2, 0.2);
}

/** PHOTO: navy seats with their backs to the balcony rail, slatted wood between them and a slatted settle at the west end.
 * ESTIMATE: widths, from the rail's height. GUESS: their fronts, which the photo hides. */
export function balconySeats(b: Builder, y: number, z: number) {
  for (const x of [-80.6, -81.85]) {
    const p = new Piece(b, x, y, z, Math.PI);
    p.box(iron, -0.38, 0.38, 0, 0.08, -0.3, 0.32, "ud")
      .box(upholstery, -0.42, 0.42, 0.08, 0.32, -0.36, 0.38)
      .box(upholstery, -0.29, 0.29, 0.32, 0.45, -0.37, 0.2, "d")
      .box(upholstery, -0.42, 0.42, 0.32, 0.84, 0.2, 0.38, "d");
    for (const s of [-1, 1]) p.box(upholstery, s * 0.355 - 0.065, s * 0.355 + 0.065, 0.32, 0.6, -0.36, 0.2, "ds");
    p.block(-0.42, 0.42, -0.37, 0.38, 1);
  }
  const slatted = (x: number, wide: number, high: number, seat: number) => {
    const p = new Piece(b, x, y, z, Math.PI);
    const h = wide / 2;
    const count = Math.round(wide / 0.085);
    for (let i = 0; i < count; i++) {
      const a = -h + (i * wide) / count;
      p.box(S.oakUp, a, a + 0.055, 0.03, high, 0.3, 0.325);
    }
    p.box(S.oak, -h, h, seat - 0.035, seat, -0.2, 0.3);
    for (const s of [-1, 1]) p.box(S.oakUp, s < 0 ? -h : h - 0.03, s < 0 ? -h + 0.03 : h, 0, seat - 0.035, -0.18, 0.3, "ud");
    p.block(-h, h, -0.2, 0.33, 1);
  };
  slatted(-81.225, 0.38, 0.45, 0.45);
  slatted(-82.52, 0.42, 0.45, 0.45);
  slatted(-84.4, 0.84, 0.8, 0.43);
}

/** GUESS: a plain wooden bench against a pier, or along another wall with a different `turn`. */
export function bench(b: Builder, x: number, z: number, turn = Math.PI / 2) {
  const p = new Piece(b, x, Y, z, turn);
  p.box(S.oak, -0.72, 0.72, 0.41, 0.46, -0.21, 0.21);
  for (const s of [-1, 1]) p.box(S.oakUp, s * 0.62 - 0.035, s * 0.62 + 0.035, 0, 0.41, -0.19, 0.19, "ud");
  p.box(S.oak, -0.585, 0.585, 0.14, 0.19, -0.03, 0.03);
  p.block(-0.72, 0.72, -0.21, 0.21, 0.6);
}
